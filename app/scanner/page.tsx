'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface RegistrationData {
  id: number;
  reg_id: string;
  full_name: string;
  phone: string;
  ticket_name: string;
  payment_status: string;
  food_total: number;
  food_served: number;
}

type ScanState = 'idle' | 'scanning' | 'result' | 'done';

function ScannerInner() {
  const searchParams = useSearchParams();
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [reg, setReg] = useState<RegistrationData | null>(null);
  const [error, setError] = useState('');
  const [qtyToServe, setQtyToServe] = useState(1);
  const [serveResult, setServeResult] = useState<any>(null);
  const [loadingServe, setLoadingServe] = useState(false);
  const [currentToken, setCurrentToken] = useState('');
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) lookupToken(token);
  }, []);

  const startScanner = async () => {
    setScanState('scanning');
    setError('');
    setReg(null);
    setServeResult(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const qr = new Html5Qrcode('qr-reader');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 260 } },
        async (decodedText: string) => {
          const parts = decodedText.split('/');
          const token = parts[parts.length - 1];
          await qr.stop().catch(() => {});
          scannerRef.current = null;
          await lookupToken(token);
        },
        () => {}
      );
    } catch {
      setError('Camera access denied. Please allow camera permissions and try again.');
      setScanState('idle');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
    setScanState('idle');
  };

  const lookupToken = async (token: string) => {
    setCurrentToken(token);
    setScanState('result');
    const res = await fetch(`/api/scanner/${token}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Invalid QR code');
      setScanState('idle');
      return;
    }
    const r = data.registration;
    setReg(r);
    setQtyToServe(Math.max(1, r.food_total - r.food_served));
  };

  const handleServe = async () => {
    if (!reg) return;
    setLoadingServe(true);
    setError('');
    const res = await fetch(`/api/scanner/${currentToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qty_to_serve: qtyToServe, served_by: 'food-station' }),
    });
    const data = await res.json();
    setLoadingServe(false);
    if (!res.ok) { setError(data.error); return; }
    setServeResult(data);
    setScanState('done');
  };

  const reset = () => {
    setScanState('idle');
    setReg(null);
    setError('');
    setServeResult(null);
    setCurrentToken('');
  };

  const remaining = reg ? reg.food_total - reg.food_served : 0;
  const isFullyServed = reg ? reg.food_served >= reg.food_total : false;

  const btn = (onClick: () => void, children: React.ReactNode, opts: any = {}) => (
    <button onClick={onClick} style={{
      padding: '15px', border: 'none', fontSize: '16px', cursor: 'pointer',
      fontFamily: "'DM Sans', sans-serif", fontWeight: 500, borderRadius: '4px',
      width: '100%', ...opts,
    }}>{children}</button>
  );

  return (
    <main style={{
      minHeight: '100vh', background: 'var(--dark)', color: 'white',
      fontFamily: "'DM Sans', sans-serif", display: 'flex',
      flexDirection: 'column', alignItems: 'center', padding: '32px 20px',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <p style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '6px' }}>
          Khaleque Winter Festival 2025
        </p>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px' }}>Food Scanner</h1>
      </div>

      {scanState === 'idle' && (
        <div style={{ textAlign: 'center', maxWidth: '320px', width: '100%' }}>
          {error && <div style={{ background: '#7F1D1D', padding: '14px', marginBottom: '20px', borderRadius: '6px', fontSize: '14px', lineHeight: 1.5 }}>{error}</div>}
          <div style={{ width: '160px', height: '160px', border: '2px solid rgba(212,168,83,0.3)', margin: '0 auto 32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '64px' }}>📷</div>
          {btn(startScanner, 'Tap to Scan QR', { background: 'var(--rust)', color: 'white' })}
          <p style={{ marginTop: '14px', fontSize: '12px', color: 'rgba(255,255,255,0.3)' }}>Point camera at attendee's ticket QR code</p>
        </div>
      )}

      {scanState === 'scanning' && (
        <div style={{ width: '100%', maxWidth: '360px' }}>
          <div id="qr-reader" style={{ width: '100%', borderRadius: '8px', overflow: 'hidden', marginBottom: '16px' }} />
          {btn(stopScanner, 'Cancel', { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.15)' })}
        </div>
      )}

      {scanState === 'result' && (
        <div style={{ width: '100%', maxWidth: '360px' }}>
          {!reg ? (
            <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', padding: '40px' }}>Loading...</p>
          ) : (
            <>
              <div style={{
                padding: '14px', marginBottom: '20px', borderRadius: '6px',
                textAlign: 'center', fontSize: '15px', fontWeight: 600,
                background: reg.payment_status !== 'confirmed' ? '#7F1D1D' : isFullyServed ? '#064E3B' : '#14532D',
              }}>
                {reg.payment_status !== 'confirmed' && '⛔ Payment NOT Confirmed — Do Not Serve'}
                {reg.payment_status === 'confirmed' && isFullyServed && '✅ All Food Already Served'}
                {reg.payment_status === 'confirmed' && !isFullyServed && '✅ Valid — Ready to Serve'}
              </div>

              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '20px', marginBottom: '16px', borderRadius: '6px' }}>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, marginBottom: '4px' }}>{reg.full_name}</p>
                <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '13px', marginBottom: '12px' }}>{reg.reg_id} · {reg.phone}</p>
                <p style={{ color: 'var(--gold)', fontSize: '14px', marginBottom: '16px' }}>{reg.ticket_name}</p>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Portions</p>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '6px' }}>
                  {Array.from({ length: reg.food_total }).map((_, i) => (
                    <div key={i} style={{
                      flex: 1, height: '44px',
                      background: i < reg.food_served ? '#065F46' : 'rgba(255,255,255,0.07)',
                      border: i < reg.food_served ? '1px solid #047857' : '1px solid rgba(255,255,255,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '18px', borderRadius: '4px',
                    }}>
                      {i < reg.food_served ? '✓' : '🍽'}
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>{reg.food_served} served · {remaining} remaining</p>
              </div>

              {reg.payment_status === 'confirmed' && !isFullyServed && (
                <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '20px', marginBottom: '16px', borderRadius: '6px' }}>
                  <p style={{ fontSize: '14px', marginBottom: '16px', color: 'rgba(255,255,255,0.7)' }}>How many to give now?</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px', marginBottom: '16px' }}>
                    {['−', '+'].map((sym, idx) => (
                      <button key={sym} onClick={() => setQtyToServe(idx === 0 ? Math.max(1, qtyToServe - 1) : Math.min(remaining, qtyToServe + 1))}
                        style={{ width: '52px', height: '52px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', fontSize: '24px', cursor: 'pointer', borderRadius: '6px' }}>
                        {sym}
                      </button>
                    ))}
                  </div>
                  <p style={{ textAlign: 'center', fontFamily: "'Playfair Display', serif", fontSize: '52px', fontWeight: 700, margin: '-8px 0 8px' }}>{qtyToServe}</p>
                  <p style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.35)', marginBottom: '16px' }}>{remaining} total remaining</p>
                  {error && <p style={{ color: '#F87171', fontSize: '13px', marginBottom: '12px', textAlign: 'center' }}>{error}</p>}
                  {btn(handleServe, loadingServe ? 'Saving...' : `Serve ${qtyToServe} Portion${qtyToServe > 1 ? 's' : ''} ✓`, {
                    background: loadingServe ? '#7F1D1D' : 'var(--rust)', color: 'white',
                  })}
                </div>
              )}

              {btn(reset, '← Scan Another', { background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.35)' })}
            </>
          )}
        </div>
      )}

      {scanState === 'done' && serveResult && reg && (
        <div style={{ width: '100%', maxWidth: '360px', textAlign: 'center' }}>
          <div style={{ fontSize: '72px', marginBottom: '12px' }}>🍽</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '32px', color: 'var(--gold)', marginBottom: '6px' }}>Served!</h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '24px' }}>{reg.full_name}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '24px' }}>
            {Array.from({ length: serveResult.food_total }).map((_, i) => (
              <div key={i} style={{
                width: '52px', height: '52px',
                background: i < serveResult.food_served ? '#065F46' : 'rgba(255,255,255,0.07)',
                border: i < serveResult.food_served ? '1px solid #047857' : '1px solid rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', borderRadius: '6px',
              }}>
                {i < serveResult.food_served ? '✓' : '🍽'}
              </div>
            ))}
          </div>
          <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', marginBottom: '20px', borderRadius: '6px' }}>
            <p style={{ marginBottom: '6px' }}>Given now: <strong style={{ color: 'var(--gold)', fontSize: '20px' }}>{serveResult.served_now}</strong></p>
            <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>Total: {serveResult.food_served} / {serveResult.food_total}</p>
            {serveResult.remaining > 0
              ? <p style={{ fontSize: '13px', color: '#FCD34D' }}>⚠ {serveResult.remaining} portion{serveResult.remaining > 1 ? 's' : ''} still to collect</p>
              : <p style={{ fontSize: '13px', color: '#6EE7B7' }}>✓ All portions fully served</p>
            }
          </div>
          {btn(reset, 'Scan Next →', { background: 'var(--rust)', color: 'white' })}
        </div>
      )}
    </main>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: "'DM Sans', sans-serif" }}>
        Loading Scanner...
      </div>
    }>
      <ScannerInner />
    </Suspense>
  );
}
