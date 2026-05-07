import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    // Try with schedule column first
    try {
      const settings = await sql`SELECT * FROM event_settings LIMIT 1`;
      return NextResponse.json({ settings: settings[0] || null });
    } catch {
      return NextResponse.json({ settings: null });
    }
  } catch {
    return NextResponse.json({ settings: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, date, time, venue, address, description, bkash_number, nagad_number, contact_phone, contact_email, schedule } = body;

    // Ensure schedule column exists
    try {
      await sql`ALTER TABLE event_settings ADD COLUMN IF NOT EXISTS schedule JSONB DEFAULT '[]'`;
    } catch {}

    const scheduleJson = JSON.stringify(schedule || []);

    await sql`
      INSERT INTO event_settings (id, title, date, time, venue, address, description, bkash_number, nagad_number, contact_phone, contact_email, schedule)
      VALUES (1, ${title||''}, ${date||''}, ${time||''}, ${venue||''}, ${address||''}, ${description||''}, ${bkash_number||''}, ${nagad_number||''}, ${contact_phone||''}, ${contact_email||''}, ${scheduleJson}::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        title=${title||''}, date=${date||''}, time=${time||''}, venue=${venue||''},
        address=${address||''}, description=${description||''}, 
        bkash_number=${bkash_number||''}, nagad_number=${nagad_number||''},
        contact_phone=${contact_phone||''}, contact_email=${contact_email||''},
        schedule=${scheduleJson}::jsonb, updated_at=NOW()
    `;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
