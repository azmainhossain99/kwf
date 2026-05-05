'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'request'>('login');
  const [form, setForm] = useState({ username: '', password: '' });
  const [reqForm, setReqForm] = useState({ full_name: '', email: '', reason: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async () => {
    setLoading(true); setError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error); return; }
    router.push('/admin/dashboard');
  };

  const handleRequest = async () => {
    setLoading(true); setError(''); setSuccess('');
    const res = await fetch('/api/admin/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqForm),
    });
    setLoading(false);
    if (!res.ok) { setError('Failed to submit'); return; }
    setSuccess('Request submitted! The super admin will review and send you credentials.');
    setReqForm({ full_name: '', email: '', reason: '' });
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <p style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '6px' }}>Khaleque Winter Festival</p>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', color: 'white' }}>Admin Portal</h1>
        </div>

        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', padding: '32px' }}>
          {/* Tabs */}
          <div style={{ display: 'flex', marginBottom: '28px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {(['login', 'request'] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); setSuccess(''); }}
                style={{ flex: 1, padding: '10px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontFamily: "'DM Sans', sans-serif", color: tab === t ? 'var(--gold)' : 'rgba(255,255,255,0.4)', borderBottom: tab === t ? '2px solid var(--gold)' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}>
                {t === 'login' ? 'Login' : 'Request Access'}
              </button>
            ))}
          </div>

          {tab === 'login' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>Username</label>
                <input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  style={{ width: '100%', padding: '11px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', outline: 'none' }}
                  placeholder="your_username" onKeyDown={e => e.key === 'Enter' && handleLogin()} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>Password</label>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  style={{ width: '100%', padding: '11px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', outline: 'none' }}
                  placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && handleLogin()} />
              </div>
              {error && <p style={{ color: '#F87171', fontSize: '13px' }}>{error}</p>}
              <button onClick={handleLogin} disabled={loading}
                style={{ width: '100%', padding: '13px', background: 'var(--rust)', color: 'white', border: 'none', fontSize: '15px', fontWeight: 500, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", opacity: loading ? 0.7 : 1, marginTop: '4px' }}>
                {loading ? 'Logging in...' : 'Login →'}
              </button>
            </div>
          )}

          {tab === 'request' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, marginBottom: '4px' }}>
                Submit a request for admin access. The super admin will review and send you login credentials.
              </p>
              {[
                { key: 'full_name', label: 'Full Name', ph: 'Your full name' },
                { key: 'email', label: 'Email Address', ph: 'you@email.com' },
                { key: 'reason', label: 'Reason for Access', ph: 'I am managing the food station...' },
              ].map(({ key, label, ph }) => (
                <div key={key}>
                  <label style={{ display: 'block', fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>{label}</label>
                  {key === 'reason'
                    ? <textarea value={(reqForm as any)[key]} onChange={e => setReqForm(f => ({ ...f, [key]: e.target.value }))}
                        rows={3} placeholder={ph}
                        style={{ width: '100%', padding: '11px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', outline: 'none', resize: 'none' }} />
                    : <input value={(reqForm as any)[key]} onChange={e => setReqForm(f => ({ ...f, [key]: e.target.value }))}
                        placeholder={ph}
                        style={{ width: '100%', padding: '11px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', outline: 'none' }} />
                  }
                </div>
              ))}
              {error && <p style={{ color: '#F87171', fontSize: '13px' }}>{error}</p>}
              {success && <p style={{ color: '#6EE7B7', fontSize: '13px', lineHeight: 1.6 }}>{success}</p>}
              <button onClick={handleRequest} disabled={loading}
                style={{ width: '100%', padding: '13px', background: 'var(--rust)', color: 'white', border: 'none', fontSize: '15px', fontWeight: 500, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif', opacity: loading ? 0.7 : 1" }}>
                {loading ? 'Submitting...' : 'Submit Request →'}
              </button>
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: '20px' }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.25)', fontSize: '12px', textDecoration: 'none' }}>← Back to Festival Site</Link>
        </p>
      </div>
    </main>
  );
}
