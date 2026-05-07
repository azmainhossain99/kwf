import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// GET — get all handovers + current balances per staff
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const view = searchParams.get('view') || 'summary';

  try {
    if (view === 'summary') {
      // Per-staff summary: how much each person collected vs handed over
      const staffSummary = await sql`
        SELECT 
          confirmed_by as username,
          COUNT(*) as registrations_confirmed,
          COALESCE(SUM(amount_paid), 0) as total_collected
        FROM registrations
        WHERE payment_status = 'confirmed' 
          AND confirmed_by IS NOT NULL
          AND is_deleted IS NOT TRUE
        GROUP BY confirmed_by
        ORDER BY total_collected DESC
      `;

      const handovers = await sql`
        SELECT * FROM money_handovers ORDER BY created_at DESC LIMIT 50
      `;

      // Compute current balance per person
      const balances: Record<string, { collected: number; handed_over: number; balance: number }> = {};
      
      for (const s of staffSummary) {
        balances[s.username] = {
          collected: parseInt(s.total_collected),
          handed_over: 0,
          balance: parseInt(s.total_collected),
        };
      }

      for (const h of handovers) {
        if (h.status === 'confirmed') {
          if (balances[h.from_user]) {
            balances[h.from_user].handed_over += h.amount;
            balances[h.from_user].balance -= h.amount;
          }
          if (balances[h.to_user]) {
            balances[h.to_user].collected = (balances[h.to_user]?.collected || 0) + h.amount;
            balances[h.to_user].balance = (balances[h.to_user]?.balance || 0) + h.amount;
          }
        }
      }

      return NextResponse.json({ staffSummary, handovers, balances });
    }

    if (view === 'handovers') {
      const handovers = await sql`
        SELECT * FROM money_handovers ORDER BY created_at DESC
      `;
      return NextResponse.json({ handovers });
    }

    return NextResponse.json({ error: 'Unknown view' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST — record a new handover
export async function POST(req: NextRequest) {
  try {
    const { from_user, to_user, amount, period_from, period_to, notes } = await req.json();
    if (!from_user || !to_user || !amount) {
      return NextResponse.json({ error: 'from_user, to_user, and amount are required' }, { status: 400 });
    }

    const [handover] = await sql`
      INSERT INTO money_handovers (from_user, to_user, amount, period_from, period_to, notes)
      VALUES (${from_user}, ${to_user}, ${amount}, ${period_from || null}, ${period_to || null}, ${notes || null})
      RETURNING *
    `;
    return NextResponse.json({ handover });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH — confirm a handover (superadmin only)
export async function PATCH(req: NextRequest) {
  try {
    const { handover_id, confirmed_by } = await req.json();
    const [updated] = await sql`
      UPDATE money_handovers 
      SET status = 'confirmed', confirmed_by = ${confirmed_by}, confirmed_at = NOW()
      WHERE id = ${handover_id}
      RETURNING *
    `;
    return NextResponse.json({ handover: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE — cancel a pending handover
export async function DELETE(req: NextRequest) {
  try {
    const { handover_id } = await req.json();
    await sql`DELETE FROM money_handovers WHERE id = ${handover_id} AND status = 'pending'`;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
