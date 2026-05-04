import { NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    const tickets = await sql`
      SELECT id, name, description, price, food_qty, available_qty
      FROM ticket_types
      WHERE is_active = true
      ORDER BY price ASC
    `;
    return NextResponse.json({ tickets });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
