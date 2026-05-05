import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { username, current_password, new_password, target_username, role } = await req.json();

    // Self password change
    if (!target_username || target_username === username) {
      const [user] = await sql`
        SELECT * FROM admin_users WHERE username = ${username} AND password_hash = ${current_password}
      `;
      if (!user) return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 });
      await sql`UPDATE admin_users SET password_hash = ${new_password} WHERE username = ${username}`;
      return NextResponse.json({ success: true });
    }

    // Superadmin resetting someone else's password
    if (role === 'superadmin') {
      const [admin] = await sql`SELECT * FROM admin_users WHERE username = ${username} AND password_hash = ${current_password} AND role = 'superadmin'`;
      if (!admin) return NextResponse.json({ error: 'Superadmin credentials incorrect' }, { status: 401 });
      await sql`UPDATE admin_users SET password_hash = ${new_password} WHERE username = ${target_username}`;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
