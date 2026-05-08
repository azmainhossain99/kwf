import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// Verify superadmin from cookie header (basic check)
function getUser(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader.match(/kwf_admin=([^;]+)/);
  if (!match) return null;
  try { return JSON.parse(decodeURIComponent(match[1])); } catch { return null; }
}

export async function GET(req: NextRequest) {
  try {
    // Per-staff money they collected (confirmed registrations with received_by)
    const staffCollections = await sql`
      SELECT 
        received_by as username,
        COUNT(*) as reg_count,
        COALESCE(SUM(amount_paid), 0) as total_collected,
        json_agg(json_build_object(
          'reg_id', reg_id, 'full_name', full_name, 
          'amount', amount_paid, 'method', payment_method,
          'created_at', created_at
        ) ORDER BY created_at DESC) as registrations
      FROM registrations
      WHERE received_by IS NOT NULL 
        AND is_deleted IS NOT TRUE
      GROUP BY received_by
      ORDER BY total_collected DESC
    `;

    const handovers = await sql`
      SELECT * FROM money_handovers ORDER BY created_at DESC
    `;

    // Compute balance per staff: collected - handed_over (confirmed only)
    const balances: Record<string, { 
      collected: number; handed_over: number; balance: number; 
      reg_count: number; registrations: any[];
    }> = {};

    for (const s of staffCollections) {
      balances[s.username] = {
        collected: parseInt(s.total_collected),
        handed_over: 0,
        balance: parseInt(s.total_collected),
        reg_count: parseInt(s.reg_count),
        registrations: s.registrations || [],
      };
    }

    for (const h of handovers) {
      if (h.status === 'confirmed') {
        if (balances[h.from_user]) {
          balances[h.from_user].handed_over += h.amount;
          balances[h.from_user].balance = Math.max(0, balances[h.from_user].balance - h.amount);
        }
      }
    }

    const totalCollected = Object.values(balances).reduce((s, b) => s + b.collected, 0);
    const totalHandedOver = handovers.filter(h => h.status === 'confirmed').reduce((s, h) => s + h.amount, 0);

    return NextResponse.json({ staffCollections, handovers, balances, totalCollected, totalHandedOver });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUser(req);
    if (!user || user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Superadmin access required' }, { status: 403 });
    }

    const { from_user, to_user, amount, period_from, period_to, notes } = await req.json();
    if (!from_user || !to_user || !amount) {
      return NextResponse.json({ error: 'from_user, to_user, and amount required' }, { status: 400 });
    }

    // Validate: from_user must not be handing over more than they hold
    const collections = await sql`
      SELECT COALESCE(SUM(amount_paid), 0) as collected
      FROM registrations WHERE received_by = ${from_user} AND is_deleted IS NOT TRUE
    `;
    const prevHandovers = await sql`
      SELECT COALESCE(SUM(amount), 0) as handed_over
      FROM money_handovers WHERE from_user = ${from_user} AND status = 'confirmed'
    `;
    const collected = parseInt((collections[0] as any).collected);
    const alreadyHandedOver = parseInt((prevHandovers[0] as any).handed_over);
    const maxHandover = collected - alreadyHandedOver;

    if (parseInt(amount) > maxHandover) {
      return NextResponse.json({ 
        error: `${from_user} can only hand over up to ৳${maxHandover.toLocaleString()} (they currently hold that amount)` 
      }, { status: 400 });
    }

    const [handover] = await sql`
      INSERT INTO money_handovers (from_user, to_user, amount, period_from, period_to, notes)
      VALUES (${from_user}, ${to_user}, ${parseInt(amount)}, ${period_from || null}, ${period_to || null}, ${notes || null})
      RETURNING *
    `;
    return NextResponse.json({ handover });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = getUser(req);
    if (!user || user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Superadmin access required' }, { status: 403 });
    }
    const { handover_id } = await req.json();
    const [updated] = await sql`
      UPDATE money_handovers SET status = 'confirmed', confirmed_by = ${user.username}, confirmed_at = NOW()
      WHERE id = ${handover_id} RETURNING *
    `;
    return NextResponse.json({ handover: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = getUser(req);
    if (!user || user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Superadmin access required' }, { status: 403 });
    }
    const { handover_id } = await req.json();
    await sql`DELETE FROM money_handovers WHERE id = ${handover_id} AND status = 'pending'`;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
