'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ScheduleItem { date: string; time: string; title: string; description: string; }
interface EventData {
  title: string; date: string; time: string; venue: string; address: string;
  description: string; contact_phone: string; contact_email: string;
  bkash_number: string; nagad_number: string; schedule: ScheduleItem[];
}

export default function EventPage() {
  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/event')
      .then(r => r.json())
      .then(d => {
        if (d.settings) {
          const s = d.settings;
          setEvent({
            ...s,
            schedule: typeof s.schedule === 'string' ? JSON.parse(s.schedule) : (s.schedule || []),
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const flakes = ['❄', '❅', '❆'];

  return (
    <main style={{ minHeight: '100vh', background: 'var(--dark)', color: 'white', fontFamily: "'DM Sans', sans-serif", overflowX: 'hidden' }}>

      {/* Hero */}
      <div style={{
        position: 'relative', padding: '80px 24px 60px', textAlign: 'center',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(212,168,83,0.15) 0%, transparent 65%)',
        borderBottom: '1px solid rgba(212,168,83,0.1)',
      }}>
        {/* Decorative snowflakes */}
        {['10%','90%','5%','95%','50%'].map((left, i) => (
          <span key={i} style={{ position: 'absolute', left, top: `${20 + i * 15}%`, fontSize: `${14 + i * 4}px`, color: 'var(--gold)', opacity: 0.08, pointerEvents: 'none' }}>
            {flakes[i % 3]}
          </span>
        ))}

        <Link href="/" style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', textDecoration: 'none', display: 'inline-block', marginBottom: '28px' }}>
          ← Back to Home
        </Link>

        <div style={{ display: 'block', alignItems: 'center', gap: '10px', background: 'rgba(212,168,83,0.1)', border: '1px solid rgba(212,168,83,0.2)', padding: '6px 18px', borderRadius: '99px', width: 'fit-content', margin: '0 auto 24px' }}>
          <span style={{ fontSize: '11px', letterSpacing: '0.18em', color: 'var(--gold)', textTransform: 'uppercase' }}>❄ Event Information ❄</span>
        </div>

        {loading ? (
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '16px' }}>Loading event details...</p>
        ) : !event ? (
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(40px, 8vw, 80px)', fontWeight: 900, lineHeight: 1, marginBottom: '16px' }}>Khaleque Winter Festival 2025</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '15px' }}>Event details coming soon. Check back later!</p>
          </div>
        ) : (
          <>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(40px, 8vw, 80px)', fontWeight: 900, lineHeight: 1, marginBottom: '20px' }}>
              {event.title || 'Khaleque Winter Festival 2025'}
            </h1>
            {event.description && (
              <p style={{ maxWidth: '560px', margin: '0 auto 32px', color: 'rgba(255,255,255,0.5)', fontSize: '15px', lineHeight: 1.8 }}>
                {event.description}
              </p>
            )}

            {/* Key info pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
              {event.date && (
                <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,168,83,0.2)', padding: '12px 22px', borderRadius: '6px' }}>
                  <p style={{ fontSize: '10px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '4px' }}>Date</p>
                  <p style={{ fontSize: '15px', fontWeight: 600 }}>📅 {event.date}</p>
                </div>
              )}
              {event.time && (
                <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,168,83,0.2)', padding: '12px 22px', borderRadius: '6px' }}>
                  <p style={{ fontSize: '10px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '4px' }}>Time</p>
                  <p style={{ fontSize: '15px', fontWeight: 600 }}>🕔 {event.time}</p>
                </div>
              )}
              {event.venue && (
                <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,168,83,0.2)', padding: '12px 22px', borderRadius: '6px' }}>
                  <p style={{ fontSize: '10px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '4px' }}>Venue</p>
                  <p style={{ fontSize: '15px', fontWeight: 600 }}>📍 {event.venue}</p>
                </div>
              )}
            </div>
            {event.address && (
              <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '13px', marginTop: '14px' }}>{event.address}</p>
            )}
          </>
        )}
      </div>

      {/* Content */}
      {event && (
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '56px 24px' }}>

          {/* Schedule */}
          {event.schedule && event.schedule.length > 0 && (
            <section style={{ marginBottom: '56px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.18em', fontWeight: 600, marginBottom: '4px' }}>Programme</p>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(24px, 4vw, 36px)', color: 'white' }}>Event Schedule</h2>
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                {/* Timeline line */}
                <div style={{ position: 'absolute', left: '76px', top: '8px', bottom: '8px', width: '1px', background: 'linear-gradient(180deg, rgba(212,168,83,0.6) 0%, rgba(212,168,83,0.1) 100%)' }} />

                {/* Group by date */}
              {(() => {
                const grouped: Record<string, typeof event.schedule> = {};
                event.schedule.forEach(seg => {
                  const key = seg.date || 'Programme';
                  if (!grouped[key]) grouped[key] = [];
                  grouped[key].push(seg);
                });
                return Object.entries(grouped).map(([date, segs]) => (
                  <div key={date} style={{ marginBottom: '36px' }}>
                    {/* Date header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                      <div style={{ background: 'rgba(212,168,83,0.15)', border: '1px solid rgba(212,168,83,0.3)', padding: '6px 16px', borderRadius: '99px' }}>
                        <span style={{ fontSize: '13px', color: 'var(--gold)', fontWeight: 700 }}>📅 {date}</span>
                      </div>
                      <div style={{ flex: 1, height: '1px', background: 'rgba(212,168,83,0.15)' }} />
                    </div>

                    <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: '76px', top: '8px', bottom: '8px', width: '1px', background: 'linear-gradient(180deg, rgba(212,168,83,0.6) 0%, rgba(212,168,83,0.1) 100%)' }} />
                      {segs.map((seg, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '0', marginBottom: idx < segs.length - 1 ? '24px' : '0', position: 'relative' }}>
                          <div style={{ width: '72px', flexShrink: 0, paddingTop: '4px', textAlign: 'right' }}>
                            <span style={{ fontSize: '12px', color: 'var(--gold)', fontWeight: 700, whiteSpace: 'nowrap' }}>{seg.time}</span>
                          </div>
                          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--gold)', flexShrink: 0, margin: '5px 20px 0 5px', zIndex: 1, boxShadow: '0 0 10px rgba(212,168,83,0.7)' }} />
                          <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '14px 18px', borderRadius: '8px' }}>
                            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '17px', fontWeight: 700, color: 'white', marginBottom: seg.description ? '5px' : '0' }}>{seg.title}</p>
                            {seg.description && <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>{seg.description}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
              </div>
            </section>
          )}

          {/* Contact & Payment Info */}
          {(event.contact_phone || event.contact_email || event.bkash_number || event.nagad_number) && (
            <section style={{ marginBottom: '48px' }}>
              <p style={{ fontSize: '11px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.18em', fontWeight: 600, marginBottom: '16px' }}>Contact & Payment</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                {event.contact_phone && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '16px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Phone</p>
                    <p style={{ color: 'white', fontSize: '14px', fontWeight: 500 }}>📞 {event.contact_phone}</p>
                  </div>
                )}
                {event.contact_email && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '16px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email</p>
                    <p style={{ color: 'white', fontSize: '14px', fontWeight: 500 }}>✉ {event.contact_email}</p>
                  </div>
                )}
                {event.bkash_number && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '16px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>bKash</p>
                    <p style={{ color: '#E40177', fontSize: '14px', fontWeight: 500 }}>💳 {event.bkash_number}</p>
                  </div>
                )}
                {event.nagad_number && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '16px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Nagad</p>
                    <p style={{ color: '#F7941D', fontSize: '14px', fontWeight: 500 }}>💳 {event.nagad_number}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* CTA */}
          <div style={{ textAlign: 'center', padding: '40px 0', borderTop: '1px solid rgba(212,168,83,0.1)' }}>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', marginBottom: '20px' }}>Ready to join us?</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/register">
                <button className="btn-primary" style={{ padding: '14px 36px', fontSize: '15px' }}>Get Your Ticket →</button>
              </Link>
              <Link href="/track">
                <button className="btn-secondary" style={{ padding: '13px 28px', fontSize: '14px' }}>Track My Ticket</button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
