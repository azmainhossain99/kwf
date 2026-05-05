import { NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    const users = await sql`SELECT id, username, role, is_approved, created_at FROM admin_users ORDER BY created_at DESC`;
    return NextResponse.json({ users });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
