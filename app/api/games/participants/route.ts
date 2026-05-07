import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const game_id = searchParams.get('game_id');
  if (!game_id) return NextResponse.json({ error: 'game_id required' }, { status: 400 });

  try {
    const participants = await sql`
      SELECT 
        gp.id, gp.result, gp.scanned_at, gp.prize_description, gp.prize_distributed, gp.notes,
        COALESCE(gp.guest_name, r.full_name, 'Unknown') as full_name,
        COALESCE(gp.guest_phone, r.phone, '—') as phone,
        COALESCE(r.reg_id, 'GUEST') as reg_id,
        COALESCE(t.name, 'Guest') as ticket_name,
        COALESCE(gp.is_guest, FALSE) as is_guest
      FROM game_participants gp
      LEFT JOIN registrations r ON r.id = gp.registration_id
      LEFT JOIN ticket_types t ON t.id = r.ticket_type_id
      WHERE gp.game_id = ${game_id}
      ORDER BY gp.scanned_at ASC
    `;
    return NextResponse.json({ participants });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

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

export async function PATCH(req: NextRequest) {
  try {
    const { participant_id, result, prize_description, prize_distributed } = await req.json();
    const [updated] = await sql`
      UPDATE game_participants
      SET result = ${result || 'participating'}, prize_description = ${prize_description || null}, prize_distributed = ${prize_distributed ?? false}
      WHERE id = ${participant_id}
      RETURNING *
    `;
    return NextResponse.json({ participant: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
