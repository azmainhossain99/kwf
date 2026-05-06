import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// GET all games with participant counts
export async function GET() {
  try {
    const games = await sql`
      SELECT 
        g.*,
        COUNT(gp.id) as participant_count,
        COUNT(CASE WHEN gp.result = 'winner' THEN 1 END) as winner_count
      FROM games g
      LEFT JOIN game_participants gp ON gp.game_id = g.id
      GROUP BY g.id
      ORDER BY g.created_at DESC
    `;
    
    // Get ticket game access config
    const access = await sql`
      SELECT tga.*, t.name as ticket_name
      FROM ticket_game_access tga
      JOIN ticket_types t ON t.id = tga.ticket_type_id
      ORDER BY t.price ASC
    `;

    return NextResponse.json({ games, access });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST — create a new game
export async function POST(req: NextRequest) {
  try {
    const { name, description, game_date } = await req.json();
    if (!name) return NextResponse.json({ error: 'Game name required' }, { status: 400 });

    const [game] = await sql`
      INSERT INTO games (name, description, game_date)
      VALUES (${name}, ${description || null}, ${game_date || null})
      RETURNING *
    `;
    return NextResponse.json({ game });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH — update game status or ticket access config
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.type === 'game_status') {
      const [game] = await sql`
        UPDATE games SET status = ${body.status} WHERE id = ${body.game_id} RETURNING *
      `;
      return NextResponse.json({ game });
    }

    if (body.type === 'ticket_access') {
      await sql`
        INSERT INTO ticket_game_access (ticket_type_id, max_games)
        VALUES (${body.ticket_type_id}, ${body.max_games})
        ON CONFLICT (ticket_type_id) DO UPDATE SET max_games = ${body.max_games}
      `;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown type' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE — delete a game (superadmin only, requires password confirmation)
export async function DELETE(req: NextRequest) {
  try {
    const { game_id, username, password } = await req.json();
    
    // Verify superadmin
    const [admin] = await sql`
      SELECT * FROM admin_users WHERE username = ${username} AND password_hash = ${password} AND role = 'superadmin'
    `;
    if (!admin) return NextResponse.json({ error: 'Superadmin credentials incorrect' }, { status: 401 });

    // Delete participants first, then game
    await sql`DELETE FROM game_participants WHERE game_id = ${game_id}`;
    await sql`DELETE FROM games WHERE id = ${game_id}`;
    
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
