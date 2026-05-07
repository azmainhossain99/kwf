'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface StaffSummary { username: string; registrations_confirmed: string; total_collected: string; }
interface Handover { id: number; from_user: string; to_user: string; amount: number; period_from: string; period_to: string; notes: string; status: string; confirmed_by: string; confirmed_at: string; created_at: string; }
interface Balance { collected: number; handed_over: number; balance: number; }

export default function MoneyFlowPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [staffSummary, setStaffSummary] = useState<StaffSummary[]>([]);
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [balances, setBalances] = useState<Record<string, Balance>>({});
  const [view, setView] = useState<'overview' | 'handovers' | 'new'>('overview');
  const [form, setForm] = useState({ from_user: '', to_user: '', amount: '', period_from: '', period_to: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      setUser(JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))));
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) fetchData(); }, [user]);

  const fetchData = async () => {
    const r = await fetch('/api/money?view=summary');
    const d = await r.json();
    setStaffSummary(d.staffSummary || []);
    setHandovers(d.handovers || []);
    setBalances(d.balances || {});
  };

  const submitHandover = async () => {
    if (!form.from_user || !form.to_user || !form.amount) { setMsg('Fill in from, to, and amount'); return; }
    setLoading(true); setMsg('');
    const res = await fetch('/api/money', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: parseInt(form.amount) }),
    });
    const d = await res.json();
    setLoading(false);
    if (!res.ok) { setMsg(d.error); return; }
    setMsg('✓ Handover recorded!');
    setForm({ from_user: '', to_user: '', amount: '', period_from: '', period_to: '', notes: '' });
    fetchData();
    setTimeout(() => setView('handovers'), 1000);
  };

  const confirmHandover = async (id: number) => {
    await fetch('/api/money', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handover_id: id, confirmed_by: user?.username }),
    });
    fetchData();
  };

  const cancelHandover = async (id: number) => {
    if (!confirm('Cancel this handover record?')) return;
    await fetch('/api/money', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handover_id: id }),
    });
    fetchData();
  };

  const totalBalance = Object.values(balances).reduce((s, b) => s + (b.balance || 0), 0);
  const totalCollected = staffSummary.reduce((s, st) => s + parseInt(st.total_collected || '0'), 0);
  const totalHandedOver = handovers.filter(h => h.status === 'confirmed').reduce((s, h) => s + h.amount, 0);

  if (!user) return null;

  const navBtn = (v: typeof view, label: string) => (
    <button onClick={() => setView(v)} style={{
      background: view === v ? 'rgba(196,75,43,0.15)' : 'transparent',
      border: view === v ? '1px solid rgba(196,75,43,0.3)' : '1px solid transparent',
      color: view === v ? 'white' : 'rgba(255,255,255,0.4)',
      padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
      borderRadius: '6px', fontFamily: "'DM Sans', sans-serif",
    }}>{label}</button>
  );

  const allUsers = staffSummary.map(s => s.username).filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE6', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Top bar */}
      <div style={{ background: 'var(--dark)', padding: '0 24px', display: 'flex', alignItems: 'center', height: '52px', gap: '8px', position: 'sticky', top: 0, zIndex: 40 }}>
        <span style={{ fontFamily: "'Playfair Display', serif", color: 'var(--gold)', fontSize: '17px', marginRight: '12px' }}>💰 Money Flow</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          {navBtn('overview', '📊 Overview')}
          {navBtn('handovers', '📋 Handovers')}
          {navBtn('new', '+ Record Handover')}
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <a href="/admin/dashboard" style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px', textDecoration: 'none' }}>← Dashboard</a>
        </div>
      </div>

      <div style={{ padding: '28px 24px', maxWidth: '1000px', margin: '0 auto' }}>

        {/* OVERVIEW */}
        {view === 'overview' && (
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)', marginBottom: '4px' }}>Money Flow Overview</h1>
            <p style={{ color: 'var(--bark)', fontSize: '13px', marginBottom: '24px' }}>Track who is holding what money at any given time</p>

            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px', marginBottom: '28px' }}>
              {[
                { label: 'Total Collected', value: `৳${totalCollected.toLocaleString()}`, icon: '📥', color: '#065F46', bg: 'rgba(6,95,70,0.08)' },
                { label: 'Total Handed Over', value: `৳${totalHandedOver.toLocaleString()}`, icon: '📤', color: '#1E40AF', bg: 'rgba(30,64,175,0.08)' },
                { label: 'Currently Held by Staff', value: `৳${Math.max(0, totalCollected - totalHandedOver).toLocaleString()}`, icon: '💼', color: '#92400E', bg: 'rgba(146,64,14,0.08)' },
              ].map(c => (
                <div key={c.label} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', padding: '18px', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                  <div style={{ width: '36px', height: '36px', background: c.bg, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', marginBottom: '12px' }}>{c.icon}</div>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', fontWeight: 700, color: c.color, marginBottom: '4px' }}>{c.value}</p>
                  <p style={{ fontSize: '12px', color: 'var(--bark)' }}>{c.label}</p>
                </div>
              ))}
            </div>

            {/* Per-staff balance table */}
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: '24px' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(196,75,43,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', color: 'var(--dark)' }}>Staff Money Status</h2>
                <span style={{ fontSize: '12px', color: 'var(--bark)' }}>Who is holding how much right now</span>
              </div>
              {staffSummary.length === 0 ? (
                <p style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)', fontSize: '14px' }}>No confirmed registrations yet</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ background: 'rgba(196,75,43,0.04)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
                      {['Staff Member', 'Registrations Handled', 'Total Collected', 'Handed Over', 'Currently Holding', 'Status'].map(h => (
                        <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontWeight: 600, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--bark)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {staffSummary.map(s => {
                      const bal = balances[s.username] || { collected: parseInt(s.total_collected), handed_over: 0, balance: parseInt(s.total_collected) };
                      const holding = Math.max(0, bal.balance);
                      return (
                        <tr key={s.username} style={{ borderBottom: '1px solid rgba(196,75,43,0.06)' }}>
                          <td style={{ padding: '13px 16px', fontWeight: 600 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(196,75,43,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--rust)', fontSize: '13px' }}>
                                {s.username[0].toUpperCase()}
                              </div>
                              {s.username}
                            </div>
                          </td>
                          <td style={{ padding: '13px 16px', color: 'var(--bark)' }}>{s.registrations_confirmed}</td>
                          <td style={{ padding: '13px 16px', fontWeight: 600, color: '#065F46' }}>৳{parseInt(s.total_collected).toLocaleString()}</td>
                          <td style={{ padding: '13px 16px', color: '#1E40AF' }}>৳{(bal.handed_over || 0).toLocaleString()}</td>
                          <td style={{ padding: '13px 16px', fontWeight: 700, color: holding > 0 ? '#92400E' : '#065F46', fontSize: '16px' }}>
                            ৳{holding.toLocaleString()}
                          </td>
                          <td style={{ padding: '13px 16px' }}>
                            {holding > 0 ? (
                              <span style={{ background: '#FEF3C7', color: '#92400E', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>
                                💼 Holding
                              </span>
                            ) : (
                              <span style={{ background: '#D1FAE5', color: '#065F46', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>
                                ✓ Settled
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Recent handovers */}
            {handovers.length > 0 && (
              <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(196,75,43,0.08)' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', color: 'var(--dark)' }}>Recent Handovers</h2>
                </div>
                {handovers.slice(0, 5).map(h => (
                  <div key={h.id} style={{ padding: '14px 20px', borderBottom: '1px solid rgba(196,75,43,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <p style={{ fontWeight: 600, marginBottom: '2px', fontSize: '14px' }}>
                        <span style={{ color: 'var(--rust)' }}>{h.from_user}</span>
                        <span style={{ color: 'var(--bark)', margin: '0 8px', fontWeight: 400 }}>handed over to</span>
                        <span style={{ color: '#065F46' }}>{h.to_user}</span>
                      </p>
                      {h.notes && <p style={{ fontSize: '12px', color: 'var(--bark)', fontStyle: 'italic' }}>{h.notes}</p>}
                      <p style={{ fontSize: '11px', color: 'rgba(107,66,38,0.4)', marginTop: '2px' }}>{new Date(h.created_at).toLocaleString()}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 700, color: 'var(--rust)' }}>৳{h.amount.toLocaleString()}</span>
                      <span style={{ background: h.status === 'confirmed' ? '#D1FAE5' : '#FEF3C7', color: h.status === 'confirmed' ? '#065F46' : '#92400E', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>
                        {h.status === 'confirmed' ? '✓ Confirmed' : '⏳ Pending'}
                      </span>
                    </div>
                  </div>
                ))}
                {handovers.length > 5 && (
                  <div style={{ padding: '12px 20px', textAlign: 'center' }}>
                    <button onClick={() => setView('handovers')} style={{ background: 'none', border: 'none', color: 'var(--rust)', cursor: 'pointer', fontSize: '13px' }}>View all {handovers.length} handovers →</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ALL HANDOVERS */}
        {view === 'handovers' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)' }}>All Handovers</h1>
              <button onClick={() => setView('new')} className="btn-primary" style={{ borderRadius: '6px' }}>+ Record New</button>
            </div>
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              {handovers.length === 0 && <p style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)' }}>No handovers recorded yet</p>}
              {handovers.map(h => (
                <div key={h.id} style={{ padding: '16px 20px', borderBottom: '1px solid rgba(196,75,43,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 700, color: 'var(--rust)' }}>৳{h.amount.toLocaleString()}</span>
                        <span style={{ background: h.status === 'confirmed' ? '#D1FAE5' : '#FEF3C7', color: h.status === 'confirmed' ? '#065F46' : '#92400E', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>
                          {h.status === 'confirmed' ? '✓ Confirmed' : '⏳ Pending'}
                        </span>
                      </div>
                      <p style={{ fontSize: '14px', marginBottom: '4px' }}>
                        <strong style={{ color: 'var(--rust)' }}>{h.from_user}</strong>
                        <span style={{ color: 'var(--bark)', margin: '0 8px' }}>→</span>
                        <strong style={{ color: '#065F46' }}>{h.to_user}</strong>
                      </p>
                      {h.period_from && h.period_to && (
                        <p style={{ fontSize: '12px', color: 'var(--bark)', marginBottom: '3px' }}>
                          Period: {new Date(h.period_from).toLocaleDateString()} – {new Date(h.period_to).toLocaleDateString()}
                        </p>
                      )}
                      {h.notes && <p style={{ fontSize: '12px', color: 'var(--bark)', fontStyle: 'italic', marginBottom: '3px' }}>"{h.notes}"</p>}
                      <p style={{ fontSize: '11px', color: 'rgba(107,66,38,0.4)' }}>
                        Recorded: {new Date(h.created_at).toLocaleString()}
                        {h.confirmed_by && ` · Confirmed by ${h.confirmed_by} on ${new Date(h.confirmed_at).toLocaleString()}`}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                      {h.status === 'pending' && user?.role === 'superadmin' && (
                        <button onClick={() => confirmHandover(h.id)} style={{ background: '#065F46', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>
                          ✓ Confirm Receipt
                        </button>
                      )}
                      {h.status === 'pending' && (
                        <button onClick={() => cancelHandover(h.id)} style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', padding: '7px 10px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px' }}>
                          ✕ Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEW HANDOVER FORM */}
        {view === 'new' && (
          <div style={{ maxWidth: '540px' }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)', marginBottom: '4px' }}>Record Money Handover</h1>
            <p style={{ color: 'var(--bark)', fontSize: '13px', marginBottom: '24px' }}>Record when a staff member hands over collected money</p>
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', padding: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label className="kwf-label">From (Staff giving money) *</label>
                    <input className="kwf-input" value={form.from_user} onChange={e => setForm(f => ({ ...f, from_user: e.target.value }))} placeholder="Staff username or name" list="staff-list" />
                    <datalist id="staff-list">
                      {allUsers.map(u => <option key={u} value={u} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className="kwf-label">To (Receiving person) *</label>
                    <input className="kwf-input" value={form.to_user} onChange={e => setForm(f => ({ ...f, to_user: e.target.value }))} placeholder="Superadmin or name" list="staff-list" />
                  </div>
                </div>
                <div>
                  <label className="kwf-label">Amount (BDT) *</label>
                  <input className="kwf-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="e.g. 15000" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label className="kwf-label">Period From</label>
                    <input className="kwf-input" type="date" value={form.period_from} onChange={e => setForm(f => ({ ...f, period_from: e.target.value }))} />
                  </div>
                  <div>
                    <label className="kwf-label">Period To</label>
                    <input className="kwf-input" type="date" value={form.period_to} onChange={e => setForm(f => ({ ...f, period_to: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="kwf-label">Notes (Optional)</label>
                  <input className="kwf-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. End of day 1 collection, cash in envelope" />
                </div>
              </div>

              {msg && <p style={{ color: msg.startsWith('✓') ? '#065F46' : 'var(--rust)', fontSize: '13px', marginTop: '14px' }}>{msg}</p>}

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button onClick={() => setView('overview')} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                <button onClick={submitHandover} disabled={loading} className="btn-primary" style={{ flex: 2, borderRadius: '4px' }}>
                  {loading ? 'Recording...' : 'Record Handover →'}
                </button>
              </div>

              <div style={{ marginTop: '16px', padding: '12px 16px', background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.2)', borderRadius: '6px', fontSize: '13px', color: 'var(--bark)' }}>
                💡 After recording, a superadmin must <strong>Confirm Receipt</strong> to update the balance. Until confirmed, it shows as pending.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
