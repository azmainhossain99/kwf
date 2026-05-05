import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    const [user] = await sql`
      SELECT * FROM admin_users 
      WHERE username = ${username} AND password_hash = ${password}
    `;
    if (!user) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    
    // Check approval if column exists
    if (user.is_approved === false) {
      return NextResponse.json({ error: 'Your access has not been approved yet' }, { status: 401 });
    }

    const res = NextResponse.json({ success: true, role: user.role, username: user.username });
    res.cookies.set('kwf_admin', JSON.stringify({ username: user.username, role: user.role }), {
      httpOnly: false, maxAge: 86400, path: '/',
    });
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
