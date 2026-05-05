import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// POST — submit an access request
export async function POST(req: NextRequest) {
  try {
    const { full_name, email, reason } = await req.json();
    if (!full_name || !email) return NextResponse.json({ error: 'Name and email required' }, { status: 400 });

    await sql`
      INSERT INTO admin_requests (full_name, email, reason)
      VALUES (${full_name}, ${email}, ${reason || null})
    `;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// GET — list all requests (superadmin only)
export async function GET() {
  try {
    const requests = await sql`SELECT * FROM admin_requests ORDER BY created_at DESC`;
    return NextResponse.json({ requests });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH — approve or reject a request
export async function PATCH(req: NextRequest) {
  try {
    const { id, action, username, password } = await req.json();

    if (action === 'approve') {
      // Create admin user
      await sql`
        INSERT INTO admin_users (username, password_hash, role, is_approved)
        VALUES (${username}, ${password}, 'staff', TRUE)
        ON CONFLICT (username) DO UPDATE SET password_hash = ${password}, is_approved = TRUE
      `;
      await sql`
        UPDATE admin_requests SET status = 'approved', username = ${username}, 
        password_hash = ${password}, reviewed_at = NOW() WHERE id = ${id}
      `;
    } else {
      await sql`UPDATE admin_requests SET status = 'rejected', reviewed_at = NOW() WHERE id = ${id}`;
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
