import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// GET — get all participants for a game
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const game_id = searchParams.get('game_id');
  if (!game_id) return NextResponse.json({ error: 'game_id required' }, { status: 400 });

  try {
    const participants = await sql`
      SELECT 
        gp.*,
        r.reg_id, r.full_name, r.phone, r.ticket_name,
        r.food_total, r.food_served
      FROM game_participants gp
      JOIN (
        SELECT r.*, t.name as ticket_name 
        FROM registrations r JOIN ticket_types t ON t.id = r.ticket_type_id
      ) r ON r.id = gp.registration_id
      WHERE gp.game_id = ${game_id}
      ORDER BY gp.scanned_at ASC
    `;
    return NextResponse.json({ participants });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE — remove a participant (frees up their game slot)
export async function DELETE(req: NextRequest) {
  try {
    const { participant_id } = await req.json();
    if (!participant_id) return NextResponse.json({ error: 'participant_id required' }, { status: 400 });

    await sql`DELETE FROM game_participants WHERE id = ${participant_id}`;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH — mark a participant's result (winner, runner_up, etc.)
export async function PATCH(req: NextRequest) {
  try {
    const { participant_id, result, prize_description, prize_distributed } = await req.json();

    const [updated] = await sql`
      UPDATE game_participants
      SET 
        result = ${result || 'participating'},
        prize_description = ${prize_description || null},
        prize_distributed = ${prize_distributed ?? false}
      WHERE id = ${participant_id}
      RETURNING *
    `;
    return NextResponse.json({ participant: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
