'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface StaffBalance {
  collected: number; handed_over: number; balance: number;
  reg_count: number; registrations: any[];
}
interface Handover {
  id: number; from_user: string; to_user: string; amount: number;
  period_from: string; period_to: string; notes: string;
  status: string; confirmed_by: string; confirmed_at: string; created_at: string;
}

export default function MoneyFlowPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [balances, setBalances] = useState<Record<string, StaffBalance>>({});
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [totalCollected, setTotalCollected] = useState(0);
  const [totalHandedOver, setTotalHandedOver] = useState(0);
  const [view, setView] = useState<'overview' | 'handovers' | 'new' | 'my'>('overview');
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);
  const [form, setForm] = useState({ from_user: '', to_user: '', amount: '', period_from: '', period_to: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      const u = JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('=')));
      setUser(u);
      // Non-superadmin sees their own dashboard
      if (u.role !== 'superadmin') setView('my');
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) fetchData(); }, [user]);

  const fetchData = async () => {
    const r = await fetch('/api/money');
    const d = await r.json();
    if (d.error) { console.error(d.error); return; }
    setBalances(d.balances || {});
    setHandovers(d.handovers || []);
    setTotalCollected(d.totalCollected || 0);
    setTotalHandedOver(d.totalHandedOver || 0);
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
    setTimeout(() => { setView('handovers'); setMsg(''); }, 1200);
  };

  const confirmHandover = async (id: number) => {
    await fetch('/api/money', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handover_id: id }),
    });
    fetchData();
  };

  const cancelHandover = async (id: number) => {
    if (!confirm('Cancel this handover?')) return;
    await fetch('/api/money', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handover_id: id }),
    });
    fetchData();
  };

  const staffList = Object.keys(balances);
  const myBalance = user ? balances[user.username] : null;
  const myHandovers = handovers.filter(h => h.from_user === user?.username || h.to_user === user?.username);

  if (!user) return null;

  const isSuperAdmin = user.role === 'superadmin';

  const tabBtn = (v: typeof view, label: string, show = true) => show && (
    <button onClick={() => setView(v)} style={{
      background: view === v ? 'rgba(196,75,43,0.18)' : 'transparent',
      border: view === v ? '1px solid rgba(196,75,43,0.3)' : '1px solid transparent',
      color: view === v ? 'white' : 'rgba(255,255,255,0.4)',
      padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
      borderRadius: '6px', fontFamily: "'DM Sans', sans-serif", whiteSpace: 'nowrap',
    }}>{label}</button>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE6', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ background: 'var(--dark)', padding: '0 20px', display: 'flex', alignItems: 'center', height: '52px', gap: '6px', position: 'sticky', top: 0, zIndex: 40, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: "'Playfair Display', serif", color: 'var(--gold)', fontSize: '17px', marginRight: '10px' }}>💰 Money Flow</span>
        {tabBtn('my', '👤 My Balance')}
        {tabBtn('overview', '📊 Overview', isSuperAdmin)}
        {tabBtn('handovers', '📋 Handovers', isSuperAdmin)}
        {tabBtn('new', '+ Record Handover', isSuperAdmin)}
        <div style={{ marginLeft: 'auto' }}>
          <a href="/admin/dashboard" style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px', textDecoration: 'none' }}>← Dashboard</a>
        </div>
      </div>

      <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>

        {/* MY BALANCE — for staff */}
        {view === 'my' && (
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', color: 'var(--dark)', marginBottom: '4px' }}>My Money Summary</h1>
            <p style={{ color: 'var(--bark)', fontSize: '13px', marginBottom: '20px' }}>Logged in as: <strong>{user.username}</strong></p>

            {!myBalance ? (
              <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', padding: '40px', textAlign: 'center' }}>
                <p style={{ fontSize: '40px', marginBottom: '12px' }}>💼</p>
                <p style={{ color: 'var(--bark)', fontSize: '15px' }}>No payment collections recorded under your name yet.</p>
                <p style={{ color: 'rgba(107,66,38,0.5)', fontSize: '13px', marginTop: '8px' }}>When attendees register and name you as the collector, it will appear here.</p>
              </div>
            ) : (
              <>
                {/* Balance cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
                  {[
                    { label: 'Total Collected', value: `৳${myBalance.collected.toLocaleString()}`, color: '#065F46', bg: 'rgba(6,95,70,0.08)', icon: '📥' },
                    { label: 'Handed Over', value: `৳${myBalance.handed_over.toLocaleString()}`, color: '#1E40AF', bg: 'rgba(30,64,175,0.08)', icon: '📤' },
                    { label: 'Currently Holding', value: `৳${myBalance.balance.toLocaleString()}`, color: myBalance.balance > 0 ? '#92400E' : '#065F46', bg: myBalance.balance > 0 ? 'rgba(146,64,14,0.08)' : 'rgba(6,95,70,0.08)', icon: '💼' },
                    { label: 'Registrations', value: myBalance.reg_count.toString(), color: 'var(--rust)', bg: 'rgba(196,75,43,0.08)', icon: '🎫' },
                  ].map(c => (
                    <div key={c.label} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', padding: '18px', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                      <div style={{ width: '34px', height: '34px', background: c.bg, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', marginBottom: '10px' }}>{c.icon}</div>
                      <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, color: c.color, marginBottom: '3px' }}>{c.value}</p>
                      <p style={{ fontSize: '11px', color: 'var(--bark)' }}>{c.label}</p>
                    </div>
                  ))}
                </div>

                {/* Breakdown by payment method */}
                <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '17px', marginBottom: '14px' }}>By Payment Method</h3>
                  {(() => {
                    const methods: Record<string, number> = {};
                    (myBalance.registrations || []).forEach((r: any) => {
                      methods[r.method] = (methods[r.method] || 0) + r.amount;
                    });
                    const colors: Record<string, string> = { bkash: '#E40177', nagad: '#F7941D', bank: '#1E40AF', cash: '#065F46' };
                    return Object.entries(methods).map(([method, amount]) => (
                      <div key={method} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(196,75,43,0.06)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: colors[method] || '#6B7280' }} />
                          <span style={{ fontSize: '14px', textTransform: 'capitalize' }}>{method}</span>
                        </div>
                        <span style={{ fontWeight: 600, color: colors[method] || 'var(--dark)' }}>৳{amount.toLocaleString()}</span>
                      </div>
                    ));
                  })()}
                </div>

                {/* Recent collections */}
                <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(196,75,43,0.08)' }}>
                    <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '17px' }}>Registrations I Collected</h3>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead><tr style={{ background: 'rgba(196,75,43,0.04)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
                      {['Reg ID', 'Attendee', 'Amount', 'Method', 'Date'].map(h => (
                        <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontSize: '11px', letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--bark)' }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {(myBalance.registrations || []).slice(0, 20).map((r: any, i: number) => (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(196,75,43,0.05)' }}>
                          <td style={{ padding: '10px 14px', color: 'var(--rust)', fontWeight: 600, fontSize: '12px' }}>{r.reg_id}</td>
                          <td style={{ padding: '10px 14px', fontWeight: 500 }}>{r.full_name}</td>
                          <td style={{ padding: '10px 14px', fontWeight: 600 }}>৳{r.amount.toLocaleString()}</td>
                          <td style={{ padding: '10px 14px', color: 'var(--bark)', textTransform: 'capitalize' }}>{r.method}</td>
                          <td style={{ padding: '10px 14px', color: 'var(--bark)', fontSize: '12px' }}>{new Date(r.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* My handovers */}
                {myHandovers.length > 0 && (
                  <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(196,75,43,0.08)' }}>
                      <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '17px' }}>My Handover History</h3>
                    </div>
                    {myHandovers.map(h => (
                      <div key={h.id} style={{ padding: '14px 20px', borderBottom: '1px solid rgba(196,75,43,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: '2px' }}>
                            {h.from_user === user.username ? `Gave ৳${h.amount.toLocaleString()} to ${h.to_user}` : `Received ৳${h.amount.toLocaleString()} from ${h.from_user}`}
                          </p>
                          {h.notes && <p style={{ fontSize: '12px', color: 'var(--bark)', fontStyle: 'italic' }}>{h.notes}</p>}
                          <p style={{ fontSize: '11px', color: 'rgba(107,66,38,0.4)' }}>{new Date(h.created_at).toLocaleString()}</p>
                        </div>
                        <span style={{ background: h.status === 'confirmed' ? '#D1FAE5' : '#FEF3C7', color: h.status === 'confirmed' ? '#065F46' : '#92400E', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>
                          {h.status === 'confirmed' ? '✓ Confirmed' : '⏳ Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* OVERVIEW — superadmin only */}
        {view === 'overview' && isSuperAdmin && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)', marginBottom: '2px' }}>Money Overview</h1>
                <p style={{ color: 'var(--bark)', fontSize: '13px' }}>Who is holding what right now</p>
              </div>
              <button onClick={fetchData} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.15)', color: 'var(--bark)', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', borderRadius: '6px' }}>↻ Refresh</button>
            </div>

            {/* Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
              {[
                { label: 'Total Collected', value: `৳${totalCollected.toLocaleString()}`, color: '#065F46', bg: 'rgba(6,95,70,0.08)', icon: '📥' },
                { label: 'Total Handed Over', value: `৳${totalHandedOver.toLocaleString()}`, color: '#1E40AF', bg: 'rgba(30,64,175,0.08)', icon: '📤' },
                { label: 'Still With Staff', value: `৳${Math.max(0, totalCollected - totalHandedOver).toLocaleString()}`, color: '#92400E', bg: 'rgba(146,64,14,0.08)', icon: '💼' },
              ].map(c => (
                <div key={c.label} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', padding: '18px', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                  <div style={{ width: '34px', height: '34px', background: c.bg, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', marginBottom: '10px' }}>{c.icon}</div>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 700, color: c.color, marginBottom: '3px' }}>{c.value}</p>
                  <p style={{ fontSize: '11px', color: 'var(--bark)' }}>{c.label}</p>
                </div>
              ))}
            </div>

            {/* Per staff */}
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(196,75,43,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px' }}>Staff Breakdown</h2>
                <button onClick={() => setView('new')} className="btn-primary" style={{ borderRadius: '6px', padding: '8px 16px', fontSize: '13px' }}>+ Record Handover</button>
              </div>

              {staffList.length === 0 ? (
                <p style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)' }}>No collections recorded yet. Make sure registrations include "Received By" staff name.</p>
              ) : (
                staffList.map(username => {
                  const b = balances[username];
                  const isExpanded = expandedStaff === username;
                  return (
                    <div key={username}>
                      <div onClick={() => setExpandedStaff(isExpanded ? null : username)}
                        style={{ padding: '16px 20px', borderBottom: '1px solid rgba(196,75,43,0.06)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', background: isExpanded ? 'rgba(196,75,43,0.02)' : 'white' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(196,75,43,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--rust)', fontSize: '14px', flexShrink: 0 }}>
                            {username[0].toUpperCase()}
                          </div>
                          <div>
                            <p style={{ fontWeight: 600, marginBottom: '2px' }}>{username}</p>
                            <p style={{ fontSize: '12px', color: 'var(--bark)' }}>{b.reg_count} registrations</p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '11px', color: 'var(--bark)', marginBottom: '2px' }}>Collected</p>
                            <p style={{ fontWeight: 600, color: '#065F46' }}>৳{b.collected.toLocaleString()}</p>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '11px', color: 'var(--bark)', marginBottom: '2px' }}>Handed Over</p>
                            <p style={{ fontWeight: 600, color: '#1E40AF' }}>৳{b.handed_over.toLocaleString()}</p>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '11px', color: 'var(--bark)', marginBottom: '2px' }}>Holding</p>
                            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 700, color: b.balance > 0 ? '#92400E' : '#065F46' }}>৳{b.balance.toLocaleString()}</p>
                          </div>
                          <span style={{ background: b.balance > 0 ? '#FEF3C7' : '#D1FAE5', color: b.balance > 0 ? '#92400E' : '#065F46', padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px', whiteSpace: 'nowrap' }}>
                            {b.balance > 0 ? '💼 Holding' : '✓ Settled'}
                          </span>
                        </div>
                      </div>
                      {isExpanded && (
                        <div style={{ padding: '14px 20px', background: 'rgba(196,75,43,0.02)', borderBottom: '1px solid rgba(196,75,43,0.06)' }}>
                          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--bark)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Recent Collections</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {b.registrations.slice(0, 5).map((r: any, i: number) => (
                              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '7px 12px', background: 'white', borderRadius: '4px', border: '1px solid rgba(196,75,43,0.08)' }}>
                                <span style={{ color: 'var(--rust)', fontWeight: 600, fontSize: '12px' }}>{r.reg_id}</span>
                                <span>{r.full_name}</span>
                                <span style={{ fontWeight: 600 }}>৳{r.amount}</span>
                                <span style={{ color: 'var(--bark)', textTransform: 'capitalize' }}>{r.method}</span>
                              </div>
                            ))}
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); setForm(f => ({ ...f, from_user: username, to_user: user.username })); setView('new'); }}
                            style={{ marginTop: '12px', background: 'var(--rust)', color: 'white', border: 'none', padding: '8px 16px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>
                            Record Handover from {username} →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ALL HANDOVERS */}
        {view === 'handovers' && isSuperAdmin && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)' }}>Handover Log</h1>
              <button onClick={() => setView('new')} className="btn-primary" style={{ borderRadius: '6px' }}>+ Record New</button>
            </div>
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              {handovers.length === 0 && <p style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)' }}>No handovers recorded yet</p>}
              {handovers.map(h => (
                <div key={h.id} style={{ padding: '16px 20px', borderBottom: '1px solid rgba(196,75,43,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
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
                    {h.notes && <p style={{ fontSize: '12px', color: 'var(--bark)', fontStyle: 'italic', marginBottom: '3px' }}>"{h.notes}"</p>}
                    <p style={{ fontSize: '11px', color: 'rgba(107,66,38,0.4)' }}>
                      {new Date(h.created_at).toLocaleString()}
                      {h.confirmed_by && ` · Confirmed by ${h.confirmed_by}`}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    {h.status === 'pending' && (
                      <>
                        <button onClick={() => confirmHandover(h.id)} style={{ background: '#065F46', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>✓ Confirm</button>
                        <button onClick={() => cancelHandover(h.id)} style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', padding: '7px 10px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px' }}>✕</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEW HANDOVER */}
        {view === 'new' && isSuperAdmin && (
          <div style={{ maxWidth: '520px' }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)', marginBottom: '4px' }}>Record Money Handover</h1>
            <p style={{ color: 'var(--bark)', fontSize: '13px', marginBottom: '24px' }}>Only superadmins can record handovers. Amount is validated against the staff's current balance.</p>
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', padding: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="kwf-label">From (Staff) *</label>
                    <input className="kwf-input" value={form.from_user} onChange={e => setForm(f => ({ ...f, from_user: e.target.value }))} placeholder="Staff name" list="staff-opts" />
                    <datalist id="staff-opts">{staffList.map(u => <option key={u} value={u} />)}</datalist>
                    {form.from_user && balances[form.from_user] && (
                      <p style={{ fontSize: '11px', color: '#065F46', marginTop: '4px' }}>Max: ৳{balances[form.from_user].balance.toLocaleString()}</p>
                    )}
                  </div>
                  <div>
                    <label className="kwf-label">To (Receiving) *</label>
                    <input className="kwf-input" value={form.to_user} onChange={e => setForm(f => ({ ...f, to_user: e.target.value }))} placeholder="Your name / superadmin" list="staff-opts" />
                  </div>
                </div>
                <div>
                  <label className="kwf-label">Amount (BDT) *</label>
                  <input className="kwf-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="e.g. 15000" />
                  {form.from_user && balances[form.from_user] && parseInt(form.amount) > balances[form.from_user].balance && (
                    <p style={{ fontSize: '12px', color: 'var(--rust)', marginTop: '4px' }}>⚠ Exceeds what {form.from_user} is holding (৳{balances[form.from_user].balance.toLocaleString()})</p>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div><label className="kwf-label">Period From</label><input className="kwf-input" type="date" value={form.period_from} onChange={e => setForm(f => ({ ...f, period_from: e.target.value }))} /></div>
                  <div><label className="kwf-label">Period To</label><input className="kwf-input" type="date" value={form.period_to} onChange={e => setForm(f => ({ ...f, period_to: e.target.value }))} /></div>
                </div>
                <div><label className="kwf-label">Notes</label><input className="kwf-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. End of Day 1 cash collection" /></div>
              </div>
              {msg && <p style={{ color: msg.startsWith('✓') ? '#065F46' : 'var(--rust)', fontSize: '13px', marginTop: '14px' }}>{msg}</p>}
              <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
                <button onClick={() => setView('overview')} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                <button onClick={submitHandover} disabled={loading} className="btn-primary" style={{ flex: 2 }}>{loading ? 'Recording...' : 'Record Handover →'}</button>
              </div>
              <div style={{ marginTop: '14px', padding: '12px 14px', background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.2)', borderRadius: '6px', fontSize: '13px', color: 'var(--bark)' }}>
                💡 After recording, click <strong>Confirm Receipt</strong> in the Handovers tab to finalize and update balances.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
