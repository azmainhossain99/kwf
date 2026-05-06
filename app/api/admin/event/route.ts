import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

// Simple key-value store for event settings using admin_users table notes
// We'll use a dedicated table
export async function GET() {
  try {
    const settings = await sql`SELECT * FROM event_settings LIMIT 1`;
    return NextResponse.json({ settings: settings[0] || null });
  } catch {
    // Table might not exist yet
    return NextResponse.json({ settings: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, date, time, venue, address, description, bkash_number, nagad_number, contact_phone, contact_email } = body;

    await sql`
      INSERT INTO event_settings (id, title, date, time, venue, address, description, bkash_number, nagad_number, contact_phone, contact_email)
      VALUES (1, ${title||''}, ${date||''}, ${time||''}, ${venue||''}, ${address||''}, ${description||''}, ${bkash_number||''}, ${nagad_number||''}, ${contact_phone||''}, ${contact_email||''})
      ON CONFLICT (id) DO UPDATE SET
        title=${title||''}, date=${date||''}, time=${time||''}, venue=${venue||''},
        address=${address||''}, description=${description||''}, bkash_number=${bkash_number||''},
        nagad_number=${nagad_number||''}, contact_phone=${contact_phone||''}, contact_email=${contact_email||''},
        updated_at=NOW()
    `;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
