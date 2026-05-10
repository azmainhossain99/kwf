import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    // Ensure is_approved column exists
    await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE`;
    const users = await sql`
      SELECT id, username, role, is_approved, created_at 
      FROM admin_users 
      ORDER BY created_at DESC
    `;
    return NextResponse.json({ users });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE — deactivate/remove a staff member (superadmin only)
export async function DELETE(req: NextRequest) {
  try {
    const { username } = await req.json();
    if (!username || username === 'superadmin') {
      return NextResponse.json({ error: 'Cannot delete superadmin' }, { status: 400 });
    }
    await sql`DELETE FROM admin_users WHERE username = ${username} AND role != 'superadmin'`;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
