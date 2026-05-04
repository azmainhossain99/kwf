import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// GET /api/scanner/[token] — look up a registration by QR token
export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  try {
    const [reg] = await sql`
      SELECT r.*, t.name as ticket_name
      FROM registrations r
      JOIN ticket_types t ON r.ticket_type_id = t.id
      WHERE r.qr_token = ${params.token}
    `;

    if (!reg) return NextResponse.json({ error: 'Invalid QR code' }, { status: 404 });

    // Get food log
    const logs = await sql`
      SELECT * FROM food_logs
      WHERE registration_id = ${reg.id}
      ORDER BY served_at ASC
    `;

    return NextResponse.json({ registration: reg, food_logs: logs });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/scanner/[token] — serve food portions
export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  try {
    const body = await req.json();
    const { qty_to_serve, served_by } = body;

    if (!qty_to_serve || qty_to_serve < 1) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    const [reg] = await sql`
      SELECT * FROM registrations WHERE qr_token = ${params.token}
    `;

    if (!reg) return NextResponse.json({ error: 'Invalid QR code' }, { status: 404 });

    if (reg.payment_status !== 'confirmed') {
      return NextResponse.json({ error: 'Payment not confirmed for this ticket' }, { status: 400 });
    }

    const remaining = reg.food_total - reg.food_served;
    if (remaining <= 0) {
      return NextResponse.json({ error: 'All food portions already served for this ticket' }, { status: 400 });
    }

    const actualServe = Math.min(qty_to_serve, remaining);

    // Log it
    await sql`
      INSERT INTO food_logs (registration_id, qty_served, served_by)
      VALUES (${reg.id}, ${actualServe}, ${served_by || 'scanner'})
    `;

    // Update registration
    const newServed = reg.food_served + actualServe;
    await sql`
      UPDATE registrations
      SET food_served = ${newServed},
          is_checked_in = true,
          checked_in_at = COALESCE(checked_in_at, NOW()),
          updated_at = NOW()
      WHERE id = ${reg.id}
    `;

    return NextResponse.json({
      success: true,
      served_now: actualServe,
      food_served: newServed,
      food_total: reg.food_total,
      remaining: reg.food_total - newServed,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
