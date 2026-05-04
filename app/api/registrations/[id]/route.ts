import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const { action, confirmed_by } = body;
    const id = params.id;

    if (action === 'confirm') {
      await sql`
        UPDATE registrations
        SET payment_status = 'confirmed',
            payment_confirmed_at = NOW(),
            payment_confirmed_by = ${confirmed_by || 'admin'},
            updated_at = NOW()
        WHERE id = ${id}
      `;
      return NextResponse.json({ success: true });
    }

    if (action === 'reject') {
      await sql`
        UPDATE registrations
        SET payment_status = 'rejected', updated_at = NOW()
        WHERE id = ${id}
      `;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const [reg] = await sql`
      SELECT r.*, t.name as ticket_name
      FROM registrations r
      JOIN ticket_types t ON r.ticket_type_id = t.id
      WHERE r.id = ${params.id}
    `;
    if (!reg) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ registration: reg });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
