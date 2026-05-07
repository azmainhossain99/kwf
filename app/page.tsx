'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [flakes, setFlakes] = useState<any[]>([]);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMounted(true);
    setFlakes(Array.from({ length: 24 }, (_, i) => ({
      id: i, x: Math.random() * 100,
      delay: Math.random() * 12, dur: 10 + Math.random() * 14,
      size: 12 + Math.random() * 10, sym: ['❄','❅','❆'][i % 3],
    })));
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tickets = [
    { name: 'Solo Pass', price: 500, food: 1, icon: '🎫', desc: 'Single entry with 1 food portion', color: '#E8F5E9' },
    { name: 'Duo Pack', price: 900, food: 2, icon: '🎟', desc: 'Entry for 2 with 2 food portions', color: '#FFF8E7' },
    { name: 'Family Pack', price: 1500, food: 3, icon: '👨‍👩‍👧', desc: 'Up to 4 entries with 3 food portions', color: '#FFF0EB', popular: true },
    { name: 'VIP Pass', price: 2500, food: 2, icon: '⭐', desc: 'Priority entry + exclusive zone + 2 food portions', color: '#F3E8FF' },
  ];

  return (
    <main style={{ minHeight: '100vh', background: 'var(--dark)', color: 'white', fontFamily: "'DM Sans', sans-serif", overflowX: 'hidden' }}>
      {/* Floating snowflakes */}
      {mounted && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
          {flakes.map(f => (
            <span key={f.id} style={{
              position: 'absolute', left: `${f.x}%`, top: '-30px',
              fontSize: `${f.size}px`, color: 'var(--gold)',
              opacity: 0, animation: `snowfall ${f.dur}s ${f.delay}s linear infinite`,
            }}>{f.sym}</span>
          ))}
        </div>
      )}

      {/* Hero */}
      <section style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '80px 24px',
        textAlign: 'center', position: 'relative', zIndex: 2,
        background: 'radial-gradient(ellipse at 50% 0%, rgba(212,168,83,0.12) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(196,75,43,0.08) 0%, transparent 50%)',
      }}>
        {/* Top badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(212,168,83,0.1)', border: '1px solid rgba(212,168,83,0.3)', padding: '6px 18px', marginBottom: '40px', animation: 'fadeUp 0.6s ease 0.1s both' }}>
          <span style={{ color: 'var(--gold)', fontSize: '13px' }}>❄</span>
          <span style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase' }}>Annual Winter Celebration</span>
          <span style={{ color: 'var(--gold)', fontSize: '13px' }}>❄</span>
        </div>

        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(64px, 12vw, 120px)', fontWeight: 900, lineHeight: 0.9, letterSpacing: '-2px', marginBottom: '16px', animation: 'fadeUp 0.6s ease 0.2s both' }}>
          Khaleque
        </h1>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 5vw, 52px)', fontWeight: 400, fontStyle: 'italic', color: 'var(--gold)', marginBottom: '16px', animation: 'fadeUp 0.6s ease 0.3s both' }}>
          Winter Festival
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center', marginBottom: '48px', animation: 'fadeUp 0.6s ease 0.35s both' }}>
          <div style={{ height: '1px', width: '40px', background: 'linear-gradient(90deg, transparent, var(--gold))' }} />
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', color: 'rgba(212,168,83,0.7)' }}>2025</span>
          <div style={{ height: '1px', width: '40px', background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
        </div>

        <p style={{ maxWidth: '480px', fontSize: '16px', lineHeight: 1.8, color: 'rgba(255,255,255,0.55)', marginBottom: '52px', animation: 'fadeUp 0.6s ease 0.4s both' }}>
          An evening of warmth, food & celebration. Join us for a night you won't forget — curated food, great company, unforgettable memories.
        </p>

        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center', animation: 'fadeUp 0.6s ease 0.5s both' }}>
          <Link href="/register">
            <button style={{
              background: 'var(--rust)', color: 'white', border: 'none',
              padding: '16px 44px', fontSize: '16px', fontWeight: 600,
              cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
              letterSpacing: '0.04em', transition: 'all 0.2s',
              boxShadow: '0 8px 32px rgba(196,75,43,0.4)',
            }}
            onMouseEnter={e => { (e.target as any).style.transform = 'translateY(-2px)'; (e.target as any).style.boxShadow = '0 12px 40px rgba(196,75,43,0.5)'; }}
            onMouseLeave={e => { (e.target as any).style.transform = ''; (e.target as any).style.boxShadow = '0 8px 32px rgba(196,75,43,0.4)'; }}>
              Register Now →
            </button>
          </Link>
          <Link href="/track">
            <button style={{
              background: 'transparent', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.15)',
              padding: '16px 32px', fontSize: '15px', fontWeight: 500,
              cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { (e.target as any).style.borderColor = 'var(--gold)'; (e.target as any).style.color = 'var(--gold)'; }}
            onMouseLeave={e => { (e.target as any).style.borderColor = 'rgba(255,255,255,0.15)'; (e.target as any).style.color = 'rgba(255,255,255,0.6)'; }}>
              Track My Ticket
            </button>
          </Link>
          <Link href="/event">
            <button style={{
              background: 'transparent', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.15)',
              padding: '16px 32px', fontSize: '15px', fontWeight: 500,
              cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { (e.target as any).style.borderColor = 'var(--gold)'; (e.target as any).style.color = 'var(--gold)'; }}
            onMouseLeave={e => { (e.target as any).style.borderColor = 'rgba(255,255,255,0.15)'; (e.target as any).style.color = 'rgba(255,255,255,0.6)'; }}>
              📅 Event Details
            </button>
          </Link>
        </div>

        {/* Info pills */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '48px', animation: 'fadeUp 0.6s ease 0.6s both' }}>
          {['🍽 Food Included', '🎫 Limited Seats', '📱 QR Entry', '💳 bKash / Nagad'].map(item => (
            <span key={item} style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
              padding: '8px 18px', fontSize: '13px', color: 'rgba(255,255,255,0.55)',
              backdropFilter: 'blur(8px)',
            }}>{item}</span>
          ))}
        </div>

        {/* Scroll indicator */}
        <div style={{ position: 'absolute', bottom: '40px', left: '50%', transform: 'translateX(-50%)', animation: 'float 2s ease infinite', opacity: 0.4 }}>
          <div style={{ width: '1px', height: '48px', background: 'linear-gradient(180deg, transparent, var(--gold))', margin: '0 auto' }} />
        </div>
      </section>

      {/* Tickets section */}
      <section style={{ background: 'var(--cream-light)', padding: '80px 24px', position: 'relative', zIndex: 2 }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <p style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--rust)', fontWeight: 600, marginBottom: '12px' }}>Ticket Options</p>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(32px, 5vw, 48px)', color: 'var(--dark)', marginBottom: '16px' }}>Choose Your Pass</h2>
            <div className="ornament"><span style={{ color: 'var(--gold)', fontSize: '16px' }}>❅</span></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '40px' }}>
            {tickets.map(t => (
              <div key={t.name} className="kwf-card" style={{ padding: '24px', position: 'relative', border: t.popular ? '2px solid var(--rust)' : undefined }}>
                {t.popular && (
                  <div style={{ position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)', background: 'var(--rust)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '3px 12px', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    Most Popular
                  </div>
                )}
                <div style={{ fontSize: '28px', marginBottom: '12px' }}>{t.icon}</div>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', fontWeight: 700, marginBottom: '6px', color: 'var(--dark)' }}>{t.name}</p>
                <p style={{ fontSize: '12px', color: 'var(--bark)', marginBottom: '16px', lineHeight: 1.5 }}>{t.desc}</p>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', fontWeight: 700, color: 'var(--rust)', marginBottom: '8px' }}>৳{t.price.toLocaleString()}</p>
                <span style={{ fontSize: '11px', background: 'rgba(212,168,83,0.15)', color: 'var(--bark)', padding: '3px 10px', borderRadius: '99px' }}>🍽 {t.food} portion{t.food > 1 ? 's' : ''}</span>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link href="/register">
              <button className="btn-primary" style={{ fontSize: '15px', padding: '15px 48px' }}>Get Tickets →</button>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ background: 'var(--dark-2)', padding: '80px 24px', position: 'relative', zIndex: 2 }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', fontWeight: 600, marginBottom: '12px' }}>Simple Process</p>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 4vw, 40px)', color: 'white', marginBottom: '48px' }}>How It Works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '32px' }}>
            {[
              { num: '01', title: 'Pick a Ticket', desc: 'Choose your pass type and quantity', icon: '🎫' },
              { num: '02', title: 'Pay via bKash', desc: 'Send payment and enter your TrxID', icon: '💳' },
              { num: '03', title: 'Get Confirmed', desc: 'Admin verifies and confirms your ticket', icon: '✅' },
              { num: '04', title: 'Scan & Enjoy', desc: 'Show QR at the gate and collect your food', icon: '📱' },
            ].map(s => (
              <div key={s.num} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '36px', marginBottom: '12px' }}>{s.icon}</div>
                <p style={{ fontSize: '11px', color: 'var(--gold)', fontWeight: 700, letterSpacing: '0.1em', marginBottom: '8px' }}>{s.num}</p>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', color: 'white', marginBottom: '8px' }}>{s.title}</p>
                <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: 'var(--dark)', padding: '32px 24px', textAlign: 'center', position: 'relative', zIndex: 2, borderTop: '1px solid rgba(212,168,83,0.1)' }}>
        <p style={{ fontFamily: "'Playfair Display', serif", color: 'var(--gold)', fontSize: '18px', marginBottom: '8px' }}>Khaleque Winter Festival 2025</p>
        <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.25)', marginBottom: '16px' }}>An evening worth remembering</p>
        <Link href="/admin/login" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.15)', textDecoration: 'none' }}>Admin Access</Link>
      </footer>
    </main>
  );
}
