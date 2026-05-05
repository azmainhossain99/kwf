'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const snowflakes = ['❄', '❅', '❆'];

export default function HomePage() {
  const [flakes, setFlakes] = useState<{ id: number; x: number; delay: number; dur: number; sym: string }[]>([]);

  useEffect(() => {
    setFlakes(
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 8,
        dur: 8 + Math.random() * 10,
        sym: snowflakes[i % 3],
      }))
    );
  }, []);

  return (
    <main style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* Snowflakes */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        {flakes.map((f) => (
          <span
            key={f.id}
            style={{
              position: 'absolute',
              left: `${f.x}%`,
              top: '-20px',
              fontSize: '18px',
              color: 'var(--rust)',
              opacity: 0.15,
              animation: `snowfall ${f.dur}s ${f.delay}s linear infinite`,
            }}
          >
            {f.sym}
          </span>
        ))}
      </div>

      {/* Hero */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 24px',
          textAlign: 'center',
        }}
      >
        {/* Top ornament */}
        <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ height: '1px', width: '60px', background: 'var(--gold)' }} />
          <span style={{ color: 'var(--gold)', fontSize: '22px' }}>❄</span>
          <div style={{ height: '1px', width: '60px', background: 'var(--gold)' }} />
        </div>

        <p
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '12px',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'var(--bark)',
            marginBottom: '16px',
          }}
        >
          You are invited to
        </p>

        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(42px, 8vw, 96px)',
            fontWeight: 900,
            lineHeight: 1,
            color: 'var(--dark)',
            marginBottom: '8px',
          }}
        >
          Khaleque
        </h1>
        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(28px, 5vw, 56px)',
            fontWeight: 400,
            fontStyle: 'italic',
            color: 'var(--rust)',
            lineHeight: 1,
            marginBottom: '8px',
          }}
        >
          Winter Festival
        </h1>
        <p
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(18px, 3vw, 28px)',
            color: 'var(--bark)',
            marginBottom: '48px',
          }}
        >
          2025
        </p>

        <p
          style={{
            maxWidth: '480px',
            color: 'var(--bark)',
            fontSize: '16px',
            lineHeight: 1.7,
            marginBottom: '48px',
          }}
        >
          An evening of warmth, food & celebration. Secure your spot now — 
          seats are limited and tickets include a curated food experience.
        </p>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link href="/register">
            <button className="btn-primary" style={{ fontSize: '16px', padding: '16px 40px' }}>
              Register Now →
            </button>
          </Link>
        </div>

        {/* Divider */}
        <div style={{ marginTop: '80px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ height: '1px', width: '40px', background: 'var(--gold)', opacity: 0.5 }} />
          <span style={{ color: 'var(--gold)', opacity: 0.5, fontSize: '14px' }}>❅</span>
          <div style={{ height: '1px', width: '40px', background: 'var(--gold)', opacity: 0.5 }} />
        </div>

        {/* Info pills */}
        <div
          style={{
            marginTop: '40px',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {['🍽 Food Included', '🎫 Limited Seats', '📱 QR Entry', '💳 bKash / Nagad'].map((item) => (
            <span
              key={item}
              style={{
                background: 'white',
                border: '1px solid rgba(196,75,43,0.2)',
                padding: '8px 18px',
                fontSize: '13px',
                color: 'var(--bark)',
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              {item}
            </span>
          ))}
        </div>

        {/* Admin link - subtle */}
        <p style={{ marginTop: '60px', fontSize: '12px', color: 'rgba(107,66,38,0.4)' }}>
          <Link href="/admin/login" style={{ color: 'inherit', textDecoration: 'none' }}>
            Admin Access
          </Link>
        </p>
      </div>
    </main>
  );
}
