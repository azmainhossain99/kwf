import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// POST — scan a ticket QR to register into a game
export async function POST(req: NextRequest) {
  try {
    const { qr_token, game_id } = await req.json();
    if (!qr_token || !game_id) return NextResponse.json({ error: 'Missing qr_token or game_id' }, { status: 400 });

    // Look up registration
    const [reg] = await sql`
      SELECT r.*, t.name as ticket_name, t.id as ticket_type_id
      FROM registrations r
      JOIN ticket_types t ON t.id = r.ticket_type_id
      WHERE r.qr_token = ${qr_token}
    `;
    if (!reg) return NextResponse.json({ error: 'Invalid QR code' }, { status: 404 });
    if (reg.payment_status !== 'confirmed') return NextResponse.json({ error: 'Ticket payment not confirmed' }, { status: 400 });

    // Check game exists and is active
    const [game] = await sql`SELECT * FROM games WHERE id = ${game_id}`;
    if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    if (game.status === 'completed') return NextResponse.json({ error: 'This game has already ended' }, { status: 400 });

    // Check ticket game access
    const [access] = await sql`
      SELECT max_games FROM ticket_game_access WHERE ticket_type_id = ${reg.ticket_type_id}
    `;
    const maxGames = access?.max_games || 1;

    // Count how many games this registration is already in
    const [{ count: gamesJoined }] = await sql`
      SELECT COUNT(*) as count FROM game_participants WHERE registration_id = ${reg.id}
    `;
    if (parseInt(gamesJoined) >= maxGames) {
      return NextResponse.json({
        error: `This ticket has used all ${maxGames} game access${maxGames > 1 ? 'es' : ''}`,
        games_used: parseInt(gamesJoined),
        max_games: maxGames,
      }, { status: 400 });
    }

    // Check not already in this specific game
    const [existing] = await sql`
      SELECT * FROM game_participants WHERE game_id = ${game_id} AND registration_id = ${reg.id}
    `;
    if (existing) {
      return NextResponse.json({
        error: 'Already registered in this game',
        already_in: true,
        registration: reg,
        game,
      }, { status: 400 });
    }

    // Register!
    const [participant] = await sql`
      INSERT INTO game_participants (game_id, registration_id)
      VALUES (${game_id}, ${reg.id})
      RETURNING *
    `;

    return NextResponse.json({
      success: true,
      participant,
      registration: reg,
      game,
      games_used: parseInt(gamesJoined) + 1,
      max_games: maxGames,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
