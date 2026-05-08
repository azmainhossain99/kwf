'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface RegData {
  id: number; reg_id: string; full_name: string; phone: string;
  ticket_name: string; payment_status: string; food_total: number; food_served: number;
}

type State = 'idle' | 'scanning' | 'result' | 'done';

function ScannerInner() {
  const searchParams = useSearchParams();
  const [state, setState] = useState<State>('idle');
  const [reg, setReg] = useState<RegData | null>(null);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [serveResult, setServeResult] = useState<any>(null);
  const [loadingServe, setLoadingServe] = useState(false);
  const [token, setToken] = useState('');
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    const t = searchParams.get('token');
    if (t) lookupToken(t);
  }, []);

  const startScanner = async () => {
    setState('scanning'); setError(''); setReg(null); setServeResult(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const qr = new Html5Qrcode('qr-reader');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (text: string) => {
          const parts = text.split('/');
          const t = parts[parts.length - 1];
          await qr.stop().catch(() => {});
          scannerRef.current = null;
          await lookupToken(t);
        },
        () => {}
      );
    } catch {
      setError('Camera access denied. Allow camera and try again.');
      setState('idle');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) { await scannerRef.current.stop().catch(() => {}); scannerRef.current = null; }
    setState('idle');
  };

  const lookupToken = async (t: string) => {
    setToken(t); setState('result');
    const res = await fetch(`/api/scanner/${t}`);
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Invalid QR'); setState('idle'); return; }
    const r = data.registration;
    setReg(r);
    setQty(Math.max(1, r.food_total - r.food_served));
  };

  const handleServe = async () => {
    if (!reg) return;
    setLoadingServe(true); setError('');
    const res = await fetch(`/api/scanner/${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qty_to_serve: qty, served_by: 'food-station' }),
    });
    const data = await res.json();
    setLoadingServe(false);
    if (!res.ok) { setError(data.error); return; }
    setServeResult(data); setState('done');
  };

  const reset = () => { setState('idle'); setReg(null); setError(''); setServeResult(null); setToken(''); };
  const remaining = reg ? reg.food_total - reg.food_served : 0;
  const fullyServed = reg ? reg.food_served >= reg.food_total : false;

  return (
    <main style={{
      minHeight: '100vh', minHeight: '100dvh',
      background: 'var(--dark)', color: 'white',
      fontFamily: "'DM Sans', sans-serif",
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{ padding: '20px 20px 0', textAlign: 'center' }}>
        <p style={{ fontSize: '10px', letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '4px' }}>KWF 2025</p>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px' }}>Food Scanner</h1>
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>

        {/* IDLE */}
        {state === 'idle' && (
          <div style={{ width: '100%', maxWidth: '340px', textAlign: 'center' }}>
            {error && (
              <div style={{ background: '#7F1D1D', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', lineHeight: 1.5 }}>
                {error}
              </div>
            )}
            <div style={{ fontSize: '80px', marginBottom: '24px', lineHeight: 1 }}>📷</div>
            <button onClick={startScanner} style={{
              width: '100%', padding: '18px', background: 'var(--rust)', color: 'white',
              border: 'none', fontSize: '17px', fontWeight: 600, cursor: 'pointer',
              borderRadius: '12px', fontFamily: "'DM Sans', sans-serif", letterSpacing: '0.02em',
              boxShadow: '0 4px 20px rgba(196,75,43,0.4)',
            }}>
              Tap to Scan QR
            </button>
            <p style={{ marginTop: '12px', fontSize: '12px', color: 'rgba(255,255,255,0.3)' }}>
              Point camera at attendee's ticket QR
            </p>
          </div>
        )}

        {/* SCANNING */}
        {state === 'scanning' && (
          <div style={{ width: '100%', maxWidth: '360px' }}>
            <div id="qr-reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', marginBottom: '14px' }} />
            <button onClick={stopScanner} style={{
              width: '100%', padding: '14px', background: 'rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.15)',
              fontSize: '15px', cursor: 'pointer', borderRadius: '10px',
            }}>
              Cancel
            </button>
          </div>
        )}

        {/* RESULT */}
        {state === 'result' && (
          <div style={{ width: '100%', maxWidth: '360px' }}>
            {!reg ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.4)' }}>
                <div style={{ fontSize: '32px', marginBottom: '12px', animation: 'spin 1s linear infinite' }}>⟳</div>
                Loading ticket...
              </div>
            ) : (
              <>
                {/* Status bar */}
                <div style={{
                  padding: '14px 18px', borderRadius: '10px', marginBottom: '16px', textAlign: 'center',
                  background: reg.payment_status !== 'confirmed' ? '#7F1D1D'
                    : fullyServed ? '#064E3B' : '#14532D',
                  fontSize: '15px', fontWeight: 600,
                }}>
                  {reg.payment_status !== 'confirmed' && '⛔ Payment NOT Confirmed'}
                  {reg.payment_status === 'confirmed' && fullyServed && '✅ All Food Served'}
                  {reg.payment_status === 'confirmed' && !fullyServed && '✅ Valid — Ready to Serve'}
                </div>

                {/* Ticket info card */}
                <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '18px', marginBottom: '14px' }}>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, marginBottom: '3px' }}>{reg.full_name}</p>
                  <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginBottom: '12px' }}>{reg.reg_id} · {reg.phone}</p>
                  <p style={{ color: 'var(--gold)', fontSize: '13px', marginBottom: '14px' }}>{reg.ticket_name}</p>

                  {/* Food grid */}
                  <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Portions</p>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    {Array.from({ length: reg.food_total }).map((_, i) => (
                      <div key={i} style={{
                        width: '48px', height: '48px',
                        background: i < reg.food_served ? '#065F46' : 'rgba(255,255,255,0.07)',
                        border: i < reg.food_served ? '1px solid #047857' : '1px solid rgba(255,255,255,0.12)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px', borderRadius: '8px',
                      }}>
                        {i < reg.food_served ? '✓' : '🍽'}
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>
                    {reg.food_served} served · {remaining} remaining
                  </p>
                </div>

                {/* Serve control */}
                {reg.payment_status === 'confirmed' && !fullyServed && (
                  <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '18px', marginBottom: '12px' }}>
                    <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)', marginBottom: '16px', textAlign: 'center' }}>
                      How many to give now?
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px', marginBottom: '16px' }}>
                      <button onClick={() => setQty(Math.max(1, qty - 1))} style={{
                        width: '52px', height: '52px', background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)', color: 'white', fontSize: '24px',
                        cursor: 'pointer', borderRadius: '10px',
                      }}>−</button>
                      <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '52px', fontWeight: 700, minWidth: '52px', textAlign: 'center' }}>
                        {qty}
                      </span>
                      <button onClick={() => setQty(Math.min(remaining, qty + 1))} style={{
                        width: '52px', height: '52px', background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)', color: 'white', fontSize: '24px',
                        cursor: 'pointer', borderRadius: '10px',
                      }}>+</button>
                    </div>
                    <p style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.3)', marginBottom: '14px' }}>
                      {remaining} remaining
                    </p>
                    {error && <p style={{ color: '#F87171', fontSize: '13px', textAlign: 'center', marginBottom: '10px' }}>{error}</p>}
                    <button onClick={handleServe} disabled={loadingServe} style={{
                      width: '100%', padding: '16px', background: loadingServe ? 'rgba(196,75,43,0.5)' : 'var(--rust)',
                      color: 'white', border: 'none', fontSize: '16px', fontWeight: 600,
                      cursor: 'pointer', borderRadius: '10px', fontFamily: "'DM Sans', sans-serif",
                    }}>
                      {loadingServe ? 'Saving...' : `Serve ${qty} Portion${qty > 1 ? 's' : ''} ✓`}
                    </button>
                  </div>
                )}

                <button onClick={reset} style={{
                  width: '100%', padding: '13px', background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.35)',
                  cursor: 'pointer', borderRadius: '10px', fontSize: '14px',
                }}>
                  ← Scan Another
                </button>
              </>
            )}
          </div>
        )}

        {/* DONE */}
        {state === 'done' && serveResult && reg && (
          <div style={{ width: '100%', maxWidth: '340px', textAlign: 'center' }}>
            <div style={{ fontSize: '72px', marginBottom: '12px' }}>🍽</div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '32px', color: 'var(--gold)', marginBottom: '6px' }}>
              Served!
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '24px', fontSize: '15px' }}>{reg.full_name}</p>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '24px', flexWrap: 'wrap' }}>
              {Array.from({ length: serveResult.food_total }).map((_, i) => (
                <div key={i} style={{
                  width: '52px', height: '52px',
                  background: i < serveResult.food_served ? '#065F46' : 'rgba(255,255,255,0.07)',
                  border: i < serveResult.food_served ? '1px solid #047857' : '1px solid rgba(255,255,255,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', borderRadius: '8px',
                }}>
                  {i < serveResult.food_served ? '✓' : '🍽'}
                </div>
              ))}
            </div>

            <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
              <p style={{ marginBottom: '6px', fontSize: '16px' }}>
                Given now: <strong style={{ color: 'var(--gold)', fontSize: '20px' }}>{serveResult.served_now}</strong>
              </p>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>
                Total: {serveResult.food_served} / {serveResult.food_total}
              </p>
              {serveResult.remaining > 0
                ? <p style={{ fontSize: '13px', color: '#FCD34D' }}>⚠ {serveResult.remaining} portion{serveResult.remaining > 1 ? 's' : ''} still to collect</p>
                : <p style={{ fontSize: '13px', color: '#6EE7B7' }}>✓ All portions served</p>
              }
            </div>

            <button onClick={reset} style={{
              width: '100%', padding: '18px', background: 'var(--rust)', color: 'white',
              border: 'none', fontSize: '17px', fontWeight: 600, cursor: 'pointer',
              borderRadius: '12px', fontFamily: "'DM Sans', sans-serif",
            }}>
              Scan Next →
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: "'DM Sans', sans-serif", fontSize: '16px' }}>
        Loading Scanner...
      </div>
    }>
      <ScannerInner />
    </Suspense>
  );
}
