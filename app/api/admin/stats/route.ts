import { NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    const [totals] = await sql`
      SELECT
        COUNT(*) as total_registrations,
        COUNT(CASE WHEN payment_status = 'confirmed' THEN 1 END) as confirmed,
        COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN payment_status = 'rejected' THEN 1 END) as rejected,
        COALESCE(SUM(CASE WHEN payment_status = 'confirmed' THEN amount_paid ELSE 0 END), 0) as total_revenue,
        COUNT(CASE WHEN is_checked_in = true THEN 1 END) as checked_in,
        COALESCE(SUM(food_served), 0) as total_food_served,
        COALESCE(SUM(food_total), 0) as total_food_allocated
      FROM registrations WHERE COALESCE(is_deleted, FALSE) = FALSE
    `;

    const byTicket = await sql`
      SELECT t.name, COUNT(r.id) as count,
        COUNT(CASE WHEN r.payment_status = 'confirmed' THEN 1 END) as confirmed,
        COALESCE(SUM(CASE WHEN r.payment_status = 'confirmed' THEN r.amount_paid ELSE 0 END), 0) as revenue
      FROM ticket_types t
      LEFT JOIN registrations r ON r.ticket_type_id = t.id AND COALESCE(r.is_deleted, FALSE) = FALSE
      GROUP BY t.id, t.name ORDER BY t.price ASC
    `;

    // Payment method breakdown (for pie chart)
    const byPaymentMethod = await sql`
      SELECT payment_method,
        COUNT(*) as count,
        COALESCE(SUM(CASE WHEN payment_status = 'confirmed' THEN amount_paid ELSE 0 END), 0) as revenue
      FROM registrations
      WHERE COALESCE(is_deleted, FALSE) = FALSE AND payment_status = 'confirmed'
      GROUP BY payment_method
      ORDER BY revenue DESC
    `;

    const recentRegs = await sql`
      SELECT r.reg_id, r.full_name, r.phone, r.payment_status, r.amount_paid, 
             t.name as ticket_name, r.created_at, r.payment_method
      FROM registrations r
      JOIN ticket_types t ON r.ticket_type_id = t.id
      WHERE COALESCE(r.is_deleted, FALSE) = FALSE
      ORDER BY r.created_at DESC LIMIT 10
    `;

    return NextResponse.json({ totals, byTicket, recentRegs, byPaymentMethod });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
