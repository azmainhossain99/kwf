'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

interface TicketType {
  id: number; name: string; description: string;
  price: number; food_qty: number; available_qty: number | null;
}
interface CartItem { ticket: TicketType; qty: number; }
interface RegistrationResult {
  reg_id: string; qr_token: string; full_name: string;
  ticket_name: string; amount_paid: number; food_total: number; quantity: number;
}

const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

export default function RegisterPage() {
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [staffList, setStaffList] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [step, setStep] = useState<'select'|'details'|'payment'|'success'>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<RegistrationResult[]>([]);
  const ticketRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    full_name: '', phone: '', email: '',
    payment_method: 'bkash', payment_number: '', transaction_id: '', received_by: '',
  });

  useEffect(() => {
    fetch('/api/ticket-types').then(r => r.json()).then(d => setTickets(d.tickets || []));
    // Fetch active staff for the received_by dropdown
    fetch('/api/admin/users').then(r => r.json()).then(d => {
      const names = (d.users || []).map((u: any) => u.username);
      setStaffList(names);
    }).catch(() => {});
  }, []);

  const updateCart = (ticket: TicketType, delta: number) => {
    setCart(prev => {
      const existing = prev.find(i => i.ticket.id === ticket.id);
      if (!existing && delta > 0) return [...prev, { ticket, qty: 1 }];
      return prev.map(i => i.ticket.id === ticket.id
        ? { ...i, qty: Math.max(0, i.qty + delta) }
        : i
      ).filter(i => i.qty > 0);
    });
  };

  const cartQty = (id: number) => cart.find(i => i.ticket.id === id)?.qty || 0;
  const totalAmount = cart.reduce((s, i) => s + i.ticket.price * i.qty, 0);
  const totalFood = cart.reduce((s, i) => s + i.ticket.food_qty * i.qty, 0);
  const totalTickets = cart.reduce((s, i) => s + i.qty, 0);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const validatePhone = (p: string) => BD_PHONE.test(p.trim());

  const handleSubmit = async () => {
    if (cart.length === 0) { setError('Please select at least one ticket'); return; }
    setLoading(true); setError('');
    try {
      const regs: RegistrationResult[] = [];
      for (const item of cart) {
        for (let i = 0; i < item.qty; i++) {
          const res = await fetch('/api/registrations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...form, ticket_type_id: item.ticket.id, quantity: 1 }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Registration failed');
          regs.push(data);
        }
      }
      setResults(regs);
      setStep('success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadTicket = (result: RegistrationResult, index: number) => {
    const el = document.getElementById(`ticket-dl-${index}`);
    if (!el) return;
    const svg = el.querySelector('svg');
    const canvas = document.createElement('canvas');
    canvas.width = 600; canvas.height = 900;
    const ctx = canvas.getContext('2d')!;

    // Background
    ctx.fillStyle = '#FAF5E8';
    ctx.fillRect(0, 0, 600, 900);

    // Top bar
    const grad = ctx.createLinearGradient(0, 0, 600, 0);
    grad.addColorStop(0, '#C44B2B'); grad.addColorStop(1, '#D4A853');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 600, 8);

    // Title
    ctx.fillStyle = '#6B4226'; ctx.font = '13px DM Sans, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('KHALEQUE WINTER FESTIVAL 2025', 300, 50);

    ctx.fillStyle = '#1A1208'; ctx.font = 'bold 32px Playfair Display, Georgia, serif';
    ctx.fillText(result.ticket_name, 300, 95);

    ctx.fillStyle = '#6B4226'; ctx.font = '16px DM Sans, sans-serif';
    ctx.fillText(result.full_name, 300, 125);

    // Dashed line
    ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(196,75,43,0.2)';
    ctx.beginPath(); ctx.moveTo(30, 150); ctx.lineTo(570, 150); ctx.stroke();
    ctx.setLineDash([]);

    // QR placeholder text (canvas can't render SVG QR directly without library)
    ctx.fillStyle = '#C44B2B'; ctx.font = 'bold 18px DM Sans, sans-serif';
    ctx.fillText(result.reg_id, 300, 200);

    ctx.fillStyle = '#6B4226'; ctx.font = '14px DM Sans, sans-serif';
    ctx.fillText(`🍽 ${result.food_total} food portion${result.food_total > 1 ? 's' : ''} included`, 300, 235);

    // Screenshot instructions
    ctx.fillStyle = '#92400E'; ctx.font = '13px DM Sans, sans-serif';
    ctx.fillText('Please screenshot your QR from the confirmation screen', 300, 800);

    const link = document.createElement('a');
    link.download = `KWF-Ticket-${result.reg_id}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Hero header */}
      <div style={{ background: 'var(--dark)', padding: '20px 28px 24px', marginBottom: '32px' }}>
        <Link href="/" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', textDecoration: 'none', display: 'block', marginBottom: '12px' }}>← Back</Link>
        <p style={{ fontSize: '11px', letterSpacing: '0.18em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '4px' }}>Khaleque Winter Festival 2025</p>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '32px', color: 'white', fontWeight: 700 }}>Get Your Ticket</h1>
      </div>

      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 20px 60px' }}>

        {/* STEP: SELECT */}
        {step === 'select' && (
          <>
            <p style={{ fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--bark)', marginBottom: '14px', fontWeight: 500 }}>Choose Your Passes</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
              {tickets.map(t => {
                const qty = cartQty(t.id);
                return (
                  <div key={t.id} className="kwf-card" style={{ padding: '18px 20px', border: qty > 0 ? '2px solid var(--rust)' : '1px solid rgba(196,75,43,0.15)', transition: 'all 0.15s', position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '3px' }}>
                          <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', fontWeight: 700, color: 'var(--dark)' }}>{t.name}</p>
                          {qty > 0 && <span style={{ background: 'var(--rust)', color: 'white', fontSize: '11px', fontWeight: 600, padding: '1px 8px', borderRadius: '99px' }}>{qty} selected</span>}
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '8px' }}>{t.description}</p>
                        <span style={{ fontSize: '12px', background: 'rgba(212,168,83,0.15)', color: 'var(--bark)', padding: '3px 10px', borderRadius: '99px' }}>
                          🍽 {t.food_qty} portion{t.food_qty > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px', marginLeft: '16px' }}>
                        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, color: 'var(--rust)', whiteSpace: 'nowrap' }}>৳{t.price.toLocaleString()}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
                          <button onClick={() => updateCart(t, -1)} style={{ width: '34px', height: '34px', background: qty > 0 ? 'var(--rust)' : 'rgba(107,66,38,0.1)', color: qty > 0 ? 'white' : 'var(--bark)', border: 'none', fontSize: '18px', cursor: 'pointer', borderRadius: '4px 0 0 4px' }}>−</button>
                          <span style={{ width: '36px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'white', border: '1px solid rgba(196,75,43,0.2)', fontWeight: 600, fontSize: '15px', color: 'var(--dark)' }}>{qty}</span>
                          <button onClick={() => updateCart(t, 1)} style={{ width: '34px', height: '34px', background: 'var(--rust)', color: 'white', border: 'none', fontSize: '18px', cursor: 'pointer', borderRadius: '0 4px 4px 0' }}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cart summary */}
            {cart.length > 0 && (
              <div style={{ background: 'white', border: '1.5px solid var(--rust)', padding: '16px 20px', marginBottom: '20px' }}>
                <p style={{ fontWeight: 600, marginBottom: '10px', fontSize: '14px' }}>Order Summary</p>
                {cart.map(i => (
                  <div key={i.ticket.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px', color: 'var(--bark)' }}>
                    <span>{i.ticket.name} × {i.qty}</span>
                    <span style={{ fontWeight: 600 }}>৳{(i.ticket.price * i.qty).toLocaleString()}</span>
                  </div>
                ))}
                <div style={{ borderTop: '1px dashed rgba(196,75,43,0.2)', marginTop: '10px', paddingTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 700 }}>Total ({totalTickets} ticket{totalTickets > 1 ? 's' : ''})</span>
                  <span style={{ fontWeight: 700, color: 'var(--rust)', fontSize: '18px' }}>৳{totalAmount.toLocaleString()}</span>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--bark)', marginTop: '6px' }}>🍽 {totalFood} food portions total</p>
              </div>
            )}

            <button className="btn-primary" style={{ width: '100%', fontSize: '15px', padding: '14px', opacity: cart.length === 0 ? 0.5 : 1 }}
              onClick={() => cart.length > 0 && setStep('details')}>
              Continue to Details →
            </button>
          </>
        )}

        {/* STEP: DETAILS */}
        {step === 'details' && (
          <>
            {/* Order recap */}
            <div style={{ background: 'rgba(196,75,43,0.06)', border: '1px solid rgba(196,75,43,0.15)', padding: '14px 18px', marginBottom: '24px' }}>
              {cart.map(i => (
                <div key={i.ticket.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '4px' }}>
                  <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>{i.ticket.name} × {i.qty}</span>
                  <span style={{ color: 'var(--rust)', fontWeight: 600 }}>৳{(i.ticket.price * i.qty).toLocaleString()}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px dashed rgba(196,75,43,0.2)', marginTop: '8px', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Total</span><span style={{ color: 'var(--rust)' }}>৳{totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="kwf-label">Full Name *</label>
                <input className="kwf-input" name="full_name" value={form.full_name} onChange={handleChange} placeholder="Your full name" />
              </div>
              <div>
                <label className="kwf-label">Phone Number * <span style={{ fontSize: '11px', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(Bangladeshi number)</span></label>
                <input className="kwf-input" name="phone" value={form.phone} onChange={handleChange} placeholder="01XXXXXXXXX" />
                {form.phone && !validatePhone(form.phone) && (
                  <p style={{ color: 'var(--rust)', fontSize: '12px', marginTop: '4px' }}>⚠ Enter a valid Bangladeshi number (e.g. 01712345678)</p>
                )}
              </div>
              <div>
                <label className="kwf-label">Email (Optional)</label>
                <input className="kwf-input" name="email" type="email" value={form.email} onChange={handleChange} placeholder="your@email.com" />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
              <button className="btn-secondary" onClick={() => setStep('select')}>← Back</button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={() => {
                if (!form.full_name.trim()) { setError('Name is required'); return; }
                if (!validatePhone(form.phone)) { setError('Enter a valid Bangladeshi phone number'); return; }
                setError(''); setStep('payment');
              }}>Continue →</button>
            </div>
            {error && <p style={{ color: 'var(--rust)', marginTop: '12px', fontSize: '14px' }}>{error}</p>}
          </>
        )}

        {/* STEP: PAYMENT */}
        {step === 'payment' && (
          <>
            <div style={{ background: '#FFF8E7', border: '1px solid var(--gold)', padding: '18px 20px', marginBottom: '24px' }}>
              <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '14px' }}>📲 How to Pay</p>
              <p style={{ fontSize: '13px', color: 'var(--bark)', lineHeight: 1.7, marginBottom: '12px' }}>
                Send <strong>৳{totalAmount.toLocaleString()}</strong> to our number. Then fill in the details below.
              </p>
              <div style={{ background: 'white', border: '1px solid rgba(212,168,83,0.4)', padding: '10px 14px', fontSize: '14px' }}>
                <strong>bKash:</strong> 01XXXXXXXXX &nbsp;|&nbsp; <strong>Nagad:</strong> 01XXXXXXXXX
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="kwf-label">Payment Method *</label>
                <select className="kwf-input" name="payment_method" value={form.payment_method} onChange={handleChange}>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cash">Cash (In Person)</option>
                </select>
              </div>
              <div>
                <label className="kwf-label">Your {form.payment_method === 'bank' ? 'Account' : form.payment_method === 'cash' ? 'Name/Note' : 'Mobile'} Number {form.payment_method === 'cash' ? '(Optional)' : '*'}</label>
                <input className="kwf-input" name="payment_number" value={form.payment_number} onChange={handleChange} placeholder="Number used to send payment" />
              </div>
              <div>
                <label className="kwf-label">Transaction ID *</label>
                <input className="kwf-input" name="transaction_id" value={form.transaction_id} onChange={handleChange} placeholder="e.g. 8N4A5T3X2Q" />
              </div>
              <div>
              <div>
                <label className="kwf-label">Received By * <span style={{ fontSize: '11px', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(Select the staff who collected your payment)</span></label>
                <select className="kwf-input" name="received_by" value={form.received_by} onChange={handleChange}>
                  <option value="">— Select staff member —</option>
                  {staffList.filter(s => s !== 'superadmin').map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {staffList.length === 0 && (
                  <p style={{ fontSize: '12px', color: 'var(--bark)', marginTop: '4px' }}>Loading staff list...</p>
                )}
              </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
              <button className="btn-secondary" onClick={() => setStep('details')}>← Back</button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={handleSubmit}
                disabled={loading || !form.payment_number || !form.received_by}>
                {loading ? 'Submitting...' : `Submit ${totalTickets} Registration${totalTickets > 1 ? 's' : ''} →`}
              </button>
            </div>
            {error && <p style={{ color: 'var(--rust)', marginTop: '12px', fontSize: '14px' }}>{error}</p>}
          </>
        )}

        {/* STEP: SUCCESS */}
        {step === 'success' && results.length > 0 && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#D1FAE5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', margin: '0 auto 16px' }}>✓</div>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', marginBottom: '8px' }}>
                {results.length > 1 ? `${results.length} Tickets Registered!` : "You're Registered!"}
              </h2>
              <p style={{ color: 'var(--bark)', fontSize: '14px', lineHeight: 1.7 }}>
                Your registration{results.length > 1 ? 's are' : ' is'} pending payment confirmation. Screenshot each ticket below.
              </p>
            </div>

            {results.map((result, idx) => {
              const qrUrl = `${appUrl}/scanner/verify/${result.qr_token}`;
              return (
                <div key={result.reg_id} id={`ticket-dl-${idx}`} className="kwf-card" style={{ marginBottom: '20px', overflow: 'hidden', maxWidth: '380px', margin: '0 auto 20px' }}>
                  <div style={{ height: '6px', background: 'linear-gradient(90deg, var(--rust), var(--gold))' }} />
                  <div style={{ padding: '28px', textAlign: 'center' }}>
                    <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--bark)', marginBottom: '3px' }}>Khaleque Winter Festival 2025</p>
                    <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, color: 'var(--dark)', marginBottom: '3px' }}>{result.ticket_name}</p>
                    <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '20px' }}>{result.full_name}</p>
                    <div style={{ background: 'white', padding: '14px', display: 'inline-block', border: '1px solid rgba(196,75,43,0.15)', marginBottom: '14px' }}>
                      <QRCodeSVG value={qrUrl} size={150} fgColor="#1A1208" />
                    </div>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '15px', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--rust)', marginBottom: '6px' }}>{result.reg_id}</p>
                    <p style={{ fontSize: '12px', color: 'var(--bark)', marginBottom: '16px' }}>🍽 {result.food_total} food portion{result.food_total > 1 ? 's' : ''}</p>
                    <div style={{ borderTop: '2px dashed rgba(196,75,43,0.15)', margin: '0 -28px 16px' }} />
                    <div style={{ background: '#FEF3C7', padding: '10px 14px', margin: '0 -28px -28px', fontSize: '12px', color: '#92400E' }}>
                      ⏳ Pending confirmation · Screenshot to save your ticket
                    </div>
                  </div>
                </div>
              );
            })}

            <div style={{ textAlign: 'center', marginTop: '24px' }}>
              <Link href="/"><button className="btn-secondary">← Back to Home</button></Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
