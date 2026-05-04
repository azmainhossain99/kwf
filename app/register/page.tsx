'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

interface TicketType {
  id: number;
  name: string;
  description: string;
  price: number;
  food_qty: number;
  available_qty: number | null;
}

interface RegistrationResult {
  reg_id: string;
  qr_token: string;
  full_name: string;
  ticket_name: string;
  amount_paid: number;
  food_total: number;
}

export default function RegisterPage() {
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [selected, setSelected] = useState<TicketType | null>(null);
  const [step, setStep] = useState<'select' | 'details' | 'payment' | 'success'>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RegistrationResult | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    payment_method: 'bkash',
    payment_number: '',
    transaction_id: '',
  });

  useEffect(() => {
    fetch('/api/ticket-types')
      .then((r) => r.json())
      .then((d) => setTickets(d.tickets || []));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async () => {
    if (!selected) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ticket_type_id: selected.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setResult(data);
      setStep('success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const qrUrl = result
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/scanner/verify/${result.qr_token}`
    : '';

  return (
    <main style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: '600px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '40px' }}>
        <Link href="/" style={{ fontSize: '13px', color: 'var(--bark)', textDecoration: 'none' }}>
          ← Back
        </Link>
        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '36px',
            fontWeight: 700,
            color: 'var(--dark)',
            marginTop: '16px',
            marginBottom: '4px',
          }}
        >
          Get Your Ticket
        </h1>
        <p style={{ color: 'var(--bark)', fontSize: '14px' }}>
          Khaleque Winter Festival 2025
        </p>
      </div>

      {/* Step: Select Ticket */}
      {step === 'select' && (
        <div>
          <p className="kwf-label" style={{ marginBottom: '16px' }}>
            Choose Your Pass
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {tickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelected(t)}
                className="kwf-card"
                style={{
                  padding: '20px',
                  cursor: 'pointer',
                  border: selected?.id === t.id ? '2px solid var(--rust)' : '1px solid rgba(196,75,43,0.15)',
                  transition: 'all 0.2s',
                  position: 'relative',
                }}
              >
                {selected?.id === t.id && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'var(--rust)',
                      color: 'white',
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                    }}
                  >
                    ✓
                  </span>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--dark)',
                        marginBottom: '4px',
                      }}
                    >
                      {t.name}
                    </p>
                    <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '8px' }}>
                      {t.description}
                    </p>
                    <span
                      style={{
                        fontSize: '12px',
                        background: 'rgba(212,168,83,0.15)',
                        color: 'var(--bark)',
                        padding: '3px 10px',
                        borderRadius: '99px',
                      }}
                    >
                      🍽 {t.food_qty} food portion{t.food_qty > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '16px' }}>
                    <p
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontSize: '24px',
                        fontWeight: 700,
                        color: 'var(--rust)',
                      }}
                    >
                      ৳{t.price}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            className="btn-primary"
            style={{ width: '100%', marginTop: '24px', fontSize: '15px' }}
            onClick={() => selected && setStep('details')}
            disabled={!selected}
          >
            Continue →
          </button>
        </div>
      )}

      {/* Step: Personal Details */}
      {step === 'details' && (
        <div>
          <div
            style={{
              background: 'rgba(196,75,43,0.06)',
              border: '1px solid rgba(196,75,43,0.15)',
              padding: '14px 18px',
              marginBottom: '28px',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>
              {selected?.name}
            </span>
            <span style={{ color: 'var(--rust)', fontWeight: 600 }}>৳{selected?.price}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="kwf-label">Full Name *</label>
              <input
                className="kwf-input"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="kwf-label">Phone Number *</label>
              <input
                className="kwf-input"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="01XXXXXXXXX"
              />
            </div>
            <div>
              <label className="kwf-label">Email (Optional)</label>
              <input
                className="kwf-input"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="your@email.com"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
            <button className="btn-secondary" onClick={() => setStep('select')}>
              ← Back
            </button>
            <button
              className="btn-primary"
              style={{ flex: 1 }}
              onClick={() => {
                if (!form.full_name || !form.phone) {
                  setError('Name and phone are required');
                  return;
                }
                setError('');
                setStep('payment');
              }}
            >
              Continue →
            </button>
          </div>
          {error && <p style={{ color: 'var(--rust)', marginTop: '12px', fontSize: '14px' }}>{error}</p>}
        </div>
      )}

      {/* Step: Payment */}
      {step === 'payment' && (
        <div>
          <div
            style={{
              background: 'rgba(196,75,43,0.06)',
              border: '1px solid rgba(196,75,43,0.15)',
              padding: '14px 18px',
              marginBottom: '28px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>
                {selected?.name}
              </span>
              <span style={{ color: 'var(--rust)', fontWeight: 700, fontSize: '18px' }}>
                ৳{selected?.price}
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--bark)' }}>{form.full_name} · {form.phone}</p>
          </div>

          <div
            style={{
              background: '#FFF8E7',
              border: '1px solid var(--gold)',
              padding: '16px 20px',
              marginBottom: '24px',
            }}
          >
            <p style={{ fontWeight: 600, marginBottom: '6px', fontSize: '14px' }}>
              📲 How to Pay
            </p>
            <p style={{ fontSize: '13px', color: 'var(--bark)', lineHeight: 1.7 }}>
              Send <strong>৳{selected?.price}</strong> to our number via bKash or Nagad. 
              Then enter the number you paid from and the Transaction ID below.
              Your registration will be confirmed once we verify the payment.
            </p>
            <div
              style={{
                marginTop: '12px',
                padding: '10px 14px',
                background: 'white',
                border: '1px solid rgba(212,168,83,0.4)',
                fontSize: '14px',
              }}
            >
              <strong>bKash:</strong> 01680274661 &nbsp;|&nbsp; <strong>Nagad:</strong> 01XXXXXXXXX
              <br />
              <span style={{ fontSize: '12px', color: 'var(--bark)' }}>
                (Update these numbers in your admin settings)
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="kwf-label">Payment Method *</label>
              <select className="kwf-input" name="payment_method" value={form.payment_method} onChange={handleChange}>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="bank">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="kwf-label">Your {form.payment_method === 'bank' ? 'Account' : 'Mobile'} Number *</label>
              <input
                className="kwf-input"
                name="payment_number"
                value={form.payment_number}
                onChange={handleChange}
                placeholder="Number used to send payment"
              />
            </div>
            <div>
              <label className="kwf-label">Transaction ID *</label>
              <input
                className="kwf-input"
                name="transaction_id"
                value={form.transaction_id}
                onChange={handleChange}
                placeholder="e.g. 8N4A5T3X2Q"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
            <button className="btn-secondary" onClick={() => setStep('details')}>
              ← Back
            </button>
            <button
              className="btn-primary"
              style={{ flex: 1 }}
              onClick={handleSubmit}
              disabled={loading || !form.payment_number || !form.transaction_id}
            >
              {loading ? 'Submitting...' : 'Submit Registration →'}
            </button>
          </div>
          {error && <p style={{ color: 'var(--rust)', marginTop: '12px', fontSize: '14px' }}>{error}</p>}
        </div>
      )}

      {/* Step: Success */}
      {step === 'success' && result && (
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: '#D1FAE5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              margin: '0 auto 24px',
            }}
          >
            ✓
          </div>

          <h2
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '28px',
              color: 'var(--dark)',
              marginBottom: '8px',
            }}
          >
            You're Registered!
          </h2>
          <p style={{ color: 'var(--bark)', marginBottom: '32px', fontSize: '15px' }}>
            Your registration is pending payment confirmation.
            We'll verify your payment shortly.
          </p>

          {/* Ticket card */}
          <div
            className="kwf-card"
            style={{
              padding: '32px',
              maxWidth: '360px',
              margin: '0 auto 24px',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Ticket top bar */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '6px',
                background: 'linear-gradient(90deg, var(--rust), var(--gold))',
              }}
            />

            <p
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: '11px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: 'var(--bark)',
                marginBottom: '4px',
              }}
            >
              Khaleque Winter Festival 2025
            </p>
            <p
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--dark)',
                marginBottom: '4px',
              }}
            >
              {result.ticket_name}
            </p>
            <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '24px' }}>
              {result.full_name}
            </p>

            {/* QR Code */}
            <div
              style={{
                background: 'white',
                padding: '16px',
                display: 'inline-block',
                border: '1px solid rgba(196,75,43,0.15)',
                marginBottom: '16px',
              }}
            >
              <QRCodeSVG value={qrUrl} size={160} fgColor="var(--dark)" />
            </div>

            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: 'var(--rust)',
                marginBottom: '8px',
              }}
            >
              {result.reg_id}
            </p>
            <p style={{ fontSize: '12px', color: 'var(--bark)' }}>
              🍽 {result.food_total} food portion{result.food_total > 1 ? 's' : ''} included
            </p>

            {/* Dashed separator */}
            <div
              style={{
                margin: '20px -32px',
                borderTop: '2px dashed rgba(196,75,43,0.2)',
              }}
            />

            <div
              style={{
                background: '#FEF3C7',
                padding: '10px 14px',
                fontSize: '12px',
                color: '#92400E',
                lineHeight: 1.6,
              }}
            >
              ⏳ Payment pending confirmation. Show this QR at the event entrance.
            </div>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '24px' }}>
            📸 Screenshot this page to save your ticket. 
            {result && ' '}
          </p>

          <Link href="/">
            <button className="btn-secondary">← Back to Home</button>
          </Link>
        </div>
      )}
    </main>
  );
}
