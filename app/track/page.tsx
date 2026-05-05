'use client';
import { useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

interface TicketResult {
  reg_id: string; full_name: string; phone: string;
  payment_status: string; food_total: number; food_served: number;
  is_checked_in: boolean; created_at: string; amount_paid: number;
  ticket_name: string;
}

export default function TrackPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TicketResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true); setError(''); setSearched(false);
    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResults(data.results || []);
      setSearched(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const statusColor = (status: string) => {
    if (status === 'confirmed') return { bg: '#D1FAE5', color: '#065F46', label: '✅ Confirmed' };
    if (status === 'rejected') return { bg: '#FEE2E2', color: '#991B1B', label: '❌ Rejected' };
    return { bg: '#FEF3C7', color: '#92400E', label: '⏳ Pending Verification' };
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--dark)', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(212,168,83,0.08) 0%, transparent 100%)',
        borderBottom: '1px solid rgba(212,168,83,0.1)',
        padding: '24px 24px 32px',
        textAlign: 'center',
      }}>
        <Link href="/" style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', textDecoration: 'none', display: 'block', marginBottom: '20px' }}>← Back to Festival</Link>
        <p style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '8px' }}>Khaleque Winter Festival 2025</p>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 5vw, 40px)', color: 'white', marginBottom: '8px' }}>Track Your Ticket</h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px' }}>Enter your Reg ID or phone number to check your status</p>
      </div>

      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '32px 20px' }}>
        {/* Search box */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          padding: '24px',
          marginBottom: '28px',
          borderRadius: '8px',
        }}>
          <label style={{ display: 'block', fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>
            Reg ID or Phone Number
          </label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              className="kwf-input"
              style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '4px' }}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="e.g. KWF-2025-00042 or 01711..."
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="btn-primary"
              style={{ padding: '12px 24px', borderRadius: '4px', whiteSpace: 'nowrap' }}
            >
              {loading ? '...' : 'Search'}
            </button>
          </div>
          {error && <p style={{ color: '#F87171', fontSize: '13px', marginTop: '10px' }}>{error}</p>}
        </div>

        {/* Results */}
        {searched && results.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.3)' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔍</div>
            <p>No tickets found for "<strong style={{ color: 'rgba(255,255,255,0.5)' }}>{query}</strong>"</p>
            <p style={{ fontSize: '13px', marginTop: '8px' }}>Check your Reg ID or phone number and try again</p>
          </div>
        )}

        {results.map(r => {
          const s = statusColor(r.payment_status);
          const foodRemaining = r.food_total - r.food_served;
          return (
            <div key={r.reg_id} style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '8px',
              overflow: 'hidden',
              marginBottom: '16px',
            }}>
              {/* Ticket stripe */}
              <div style={{ height: '4px', background: r.payment_status === 'confirmed' ? 'linear-gradient(90deg, #065F46, #34D399)' : r.payment_status === 'rejected' ? '#991B1B' : 'linear-gradient(90deg, var(--rust), var(--gold))' }} />

              <div style={{ padding: '20px' }}>
                {/* Header row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 700, color: 'white', marginBottom: '2px' }}>{r.full_name}</p>
                    <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>{r.phone}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 700, color: 'var(--rust)', fontSize: '16px', letterSpacing: '0.06em' }}>{r.reg_id}</p>
                    <p style={{ fontSize: '12px', color: 'var(--gold)' }}>{r.ticket_name}</p>
                  </div>
                </div>

                {/* Status */}
                <div style={{ background: s.bg, padding: '12px 16px', borderRadius: '6px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '18px' }}>{r.payment_status === 'confirmed' ? '✅' : r.payment_status === 'rejected' ? '❌' : '⏳'}</span>
                  <div>
                    <p style={{ color: s.color, fontWeight: 700, fontSize: '15px' }}>{s.label}</p>
                    <p style={{ color: s.color, fontSize: '12px', opacity: 0.8 }}>
                      {r.payment_status === 'pending' && 'Your payment is being verified by the admin. Usually takes a few hours.'}
                      {r.payment_status === 'confirmed' && 'Your ticket is confirmed! Show the QR at the entrance.'}
                      {r.payment_status === 'rejected' && 'Your payment could not be verified. Please contact us.'}
                    </p>
                  </div>
                </div>

                {/* Food tracker */}
                {r.payment_status === 'confirmed' && (
                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '10px' }}>Food Portions</p>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      {Array.from({ length: r.food_total }).map((_, i) => (
                        <div key={i} style={{
                          flex: 1, height: '40px', maxWidth: '56px',
                          background: i < r.food_served ? '#065F46' : 'rgba(255,255,255,0.06)',
                          border: i < r.food_served ? '1px solid #047857' : '1px solid rgba(255,255,255,0.1)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '18px', borderRadius: '4px', transition: 'all 0.3s',
                        }}>
                          {i < r.food_served ? '✓' : '🍽'}
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>
                      {r.food_served === 0 && 'No food collected yet'}
                      {r.food_served > 0 && r.food_served < r.food_total && `${r.food_served} collected · ${foodRemaining} still to collect`}
                      {r.food_served === r.food_total && '✓ All food portions collected'}
                    </p>
                  </div>
                )}

                {/* Details grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '14px' }}>
                  {[
                    ['Amount Paid', `৳${r.amount_paid.toLocaleString()}`],
                    ['Registered', new Date(r.created_at).toLocaleDateString('en-BD', { day: 'numeric', month: 'short', year: 'numeric' })],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>{k}</p>
                      <p style={{ color: 'white', fontWeight: 500 }}>{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Help text */}
        <div style={{ textAlign: 'center', marginTop: '32px', padding: '0 20px' }}>
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.2)', lineHeight: 1.7 }}>
            Can't find your ticket? Contact the organizer with your payment TrxID.
          </p>
          <Link href="/register" style={{ display: 'inline-block', marginTop: '16px', fontSize: '13px', color: 'var(--gold)', textDecoration: 'none' }}>
            Don't have a ticket? Register here →
          </Link>
        </div>
      </div>
    </main>
  );
}
