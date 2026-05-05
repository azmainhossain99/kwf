import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');
  if (!query) return NextResponse.json({ error: 'Query required' }, { status: 400 });

  try {
    const rows = await sql`
      SELECT r.reg_id, r.full_name, r.phone, r.payment_status,
             r.food_total, r.food_served, r.is_checked_in,
             r.created_at, r.amount_paid, t.name as ticket_name
      FROM registrations r
      JOIN ticket_types t ON r.ticket_type_id = t.id
      WHERE r.reg_id ILIKE ${query}
         OR r.phone ILIKE ${'%' + query + '%'}
      LIMIT 5
    `;
    return NextResponse.json({ results: rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
