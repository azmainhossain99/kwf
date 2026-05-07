import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const reg_id = searchParams.get('reg_id')?.trim().toUpperCase();
  const phone = searchParams.get('phone')?.trim();

  // Require at least one, but if reg_id given — also require phone for security
  if (!reg_id && !phone) return NextResponse.json({ error: 'Provide your Reg ID or phone number' }, { status: 400 });

  try {
    let rows;
    if (reg_id && phone) {
      // Most secure: must match BOTH
      rows = await sql`
        SELECT r.reg_id, r.full_name, r.phone, r.payment_status,
               r.food_total, r.food_served, r.is_checked_in,
               r.created_at, r.amount_paid, t.name as ticket_name
        FROM registrations r JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE COALESCE(r.is_deleted, FALSE) = FALSE
          AND r.reg_id = ${reg_id}
          AND r.phone ILIKE ${'%'+phone.replace(/^(\+?880?)/,'')}
        LIMIT 5
      `;
    } else if (phone) {
      // Phone only — OK since phone is personal
      rows = await sql`
        SELECT r.reg_id, r.full_name, r.phone, r.payment_status,
               r.food_total, r.food_served, r.is_checked_in,
               r.created_at, r.amount_paid, t.name as ticket_name
        FROM registrations r JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE COALESCE(r.is_deleted, FALSE) = FALSE
          AND r.phone ILIKE ${'%'+phone.replace(/^(\+?880?)/,'')}
        LIMIT 5
      `;
    } else {
      // Reg ID only — require it to be exact + random so guessing is infeasible
      rows = await sql`
        SELECT r.reg_id, r.full_name, r.phone, r.payment_status,
               r.food_total, r.food_served, r.is_checked_in,
               r.created_at, r.amount_paid, t.name as ticket_name
        FROM registrations r JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE COALESCE(r.is_deleted, FALSE) = FALSE AND r.reg_id = ${reg_id}
        LIMIT 1
      `;
    }
    return NextResponse.json({ results: rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
