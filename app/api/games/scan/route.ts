import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// GET — look up ticket game history without registering (for admin review)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const qr_token = searchParams.get('qr_token');
  if (!qr_token) return NextResponse.json({ error: 'qr_token required' }, { status: 400 });

  try {
    const [reg] = await sql`
      SELECT r.*, t.name as ticket_name, t.id as ticket_type_id
      FROM registrations r
      JOIN ticket_types t ON t.id = r.ticket_type_id
      WHERE r.qr_token = ${qr_token}
    `;
    if (!reg) return NextResponse.json({ error: 'Invalid QR code' }, { status: 404 });

    // Get all games this registration has joined
    const gameHistory = await sql`
      SELECT gp.id as participant_id, gp.result, gp.scanned_at, gp.prize_description,
             g.id as game_id, g.name as game_name, g.status as game_status
      FROM game_participants gp
      JOIN games g ON g.id = gp.game_id
      WHERE gp.registration_id = ${reg.id}
      ORDER BY gp.scanned_at DESC
    `;

    return NextResponse.json({ registration: reg, game_history: gameHistory });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST — confirm and register into game (admin decision after reviewing history)
export async function POST(req: NextRequest) {
  try {
    const { qr_token, game_id, action } = await req.json();
    if (!qr_token || !game_id) return NextResponse.json({ error: 'Missing qr_token or game_id' }, { status: 400 });

    // If action is 'reject', just return success (admin chose to not register)
    if (action === 'reject') return NextResponse.json({ rejected: true });

    const [reg] = await sql`
      SELECT r.*, t.name as ticket_name, t.id as ticket_type_id
      FROM registrations r JOIN ticket_types t ON t.id = r.ticket_type_id
      WHERE r.qr_token = ${qr_token}
    `;
    if (!reg) return NextResponse.json({ error: 'Invalid QR code' }, { status: 404 });
    if (reg.payment_status !== 'confirmed') return NextResponse.json({ error: 'Ticket payment not confirmed' }, { status: 400 });

    const [game] = await sql`SELECT * FROM games WHERE id = ${game_id}`;
    if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    if (game.status === 'completed') return NextResponse.json({ error: 'This game has already ended' }, { status: 400 });

    // Check not already in this specific game
    const [existing] = await sql`
      SELECT * FROM game_participants WHERE game_id = ${game_id} AND registration_id = ${reg.id}
    `;
    if (existing) return NextResponse.json({ error: 'Already registered in this game', already_in: true }, { status: 400 });

    const [participant] = await sql`
      INSERT INTO game_participants (game_id, registration_id)
      VALUES (${game_id}, ${reg.id})
      RETURNING *
    `;

    // Get updated game history count
    const [{ count: gamesJoined }] = await sql`
      SELECT COUNT(*) as count FROM game_participants WHERE registration_id = ${reg.id}
    `;

    return NextResponse.json({ success: true, participant, registration: reg, game, total_games_joined: parseInt(gamesJoined) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
