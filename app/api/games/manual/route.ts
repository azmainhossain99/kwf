import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// POST — manually add a guest to a game by name (no ticket needed)
export async function POST(req: NextRequest) {
  try {
    const { game_id, guest_name, guest_phone, notes } = await req.json();
    if (!game_id || !guest_name) return NextResponse.json({ error: 'game_id and guest_name required' }, { status: 400 });

    const [game] = await sql`SELECT * FROM games WHERE id = ${game_id}`;
    if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });

    // Insert as a guest participant (no registration_id)
    await sql`
      ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS guest_name VARCHAR(200);
      ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(30);
      ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS is_guest BOOLEAN DEFAULT FALSE;
    `;

    const [participant] = await sql`
      INSERT INTO game_participants (game_id, registration_id, guest_name, guest_phone, is_guest, notes)
      VALUES (${game_id}, NULL, ${guest_name}, ${guest_phone || null}, TRUE, ${notes || 'Manual guest entry'})
      RETURNING *
    `;

    return NextResponse.json({ success: true, participant });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
