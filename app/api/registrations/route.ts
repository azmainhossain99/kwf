import { NextRequest, NextResponse } from 'next/server';
import sql, { generateQrToken, generateRegId } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ticket_type_id, full_name, phone, email, payment_method, payment_number, transaction_id, quantity, received_by } = body;

    if (!ticket_type_id || !full_name || !phone || !payment_method) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const [ticket] = await sql`SELECT * FROM ticket_types WHERE id = ${ticket_type_id} AND is_active = true`;
    if (!ticket) return NextResponse.json({ error: 'Invalid ticket type' }, { status: 400 });

    // Generate unique random reg_id (retry if collision)
    let reg_id = generateRegId();
    let attempts = 0;
    while (attempts < 5) {
      const [existing] = await sql`SELECT id FROM registrations WHERE reg_id = ${reg_id}`;
      if (!existing) break;
      reg_id = generateRegId();
      attempts++;
    }

    const qr_token = generateQrToken();

    const [reg] = await sql`
      INSERT INTO registrations (
        reg_id, ticket_type_id, full_name, phone, email,
        payment_method, payment_number, transaction_id,
        amount_paid, qr_token, food_total, quantity, received_by
      ) VALUES (
        ${reg_id}, ${ticket_type_id}, ${full_name}, ${phone}, ${email || null},
        ${payment_method}, ${payment_number || null}, ${transaction_id || null},
        ${ticket.price}, ${qr_token}, ${ticket.food_qty}, ${quantity || 1},
        ${received_by || null}
      )
      RETURNING id, reg_id, qr_token
    `;

    return NextResponse.json({
      reg_id: reg.reg_id, qr_token: reg.qr_token,
      full_name, ticket_name: ticket.name,
      amount_paid: ticket.price, food_total: ticket.food_qty,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const search = searchParams.get('search');

  try {
    let rows;
    if (search) {
      rows = await sql`
        SELECT r.*, t.name as ticket_name FROM registrations r
        JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE r.is_deleted IS NOT TRUE AND (
          r.reg_id ILIKE ${'%'+search+'%'} OR
          r.full_name ILIKE ${'%'+search+'%'} OR
          r.phone ILIKE ${'%'+search+'%'}
        )
        ORDER BY r.created_at DESC LIMIT 100
      `;
    } else if (status && status !== 'all') {
      rows = await sql`
        SELECT r.*, t.name as ticket_name FROM registrations r
        JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE r.is_deleted IS NOT TRUE AND r.payment_status = ${status}
        ORDER BY r.created_at DESC LIMIT 100
      `;
    } else {
      rows = await sql`
        SELECT r.*, t.name as ticket_name FROM registrations r
        JOIN ticket_types t ON r.ticket_type_id = t.id
        WHERE r.is_deleted IS NOT TRUE
        ORDER BY r.created_at DESC LIMIT 100
      `;
    }
    return NextResponse.json({ registrations: rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
