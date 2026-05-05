'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Stats {
  total_registrations: string; confirmed: string; pending: string;
  rejected: string; total_revenue: string; checked_in: string;
  total_food_served: string; total_food_allocated: string;
}
interface Reg {
  id: number; reg_id: string; full_name: string; phone: string; email: string;
  payment_status: string; amount_paid: number; ticket_name: string;
  created_at: string; payment_method: string; transaction_id: string;
  payment_number: string; food_total: number; food_served: number; is_checked_in: boolean;
}
interface AdminRequest {
  id: number; full_name: string; email: string; reason: string;
  status: string; created_at: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [view, setView] = useState<'dashboard' | 'registrations' | 'requests'>('dashboard');
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [approveForm, setApproveForm] = useState<{ id: number; username: string; password: string } | null>(null);

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      const val = cookie.split('=').slice(1).join('=');
      setUser(JSON.parse(decodeURIComponent(val)));
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) { fetchStats(); fetchRegs(); } }, [user]);
  useEffect(() => { if (view === 'requests') fetchRequests(); }, [view]);
  useEffect(() => { if (view === 'registrations') fetchRegs(); }, [view, filterStatus, search]);

  const fetchStats = async () => {
    const r = await fetch('/api/admin/stats');
    const d = await r.json();
    setStats(d.totals);
  };

  const fetchRegs = async () => {
    const params = new URLSearchParams();
    if (filterStatus !== 'all') params.set('status', filterStatus);
    if (search) params.set('search', search);
    const r = await fetch('/api/registrations?' + params);
    const d = await r.json();
    setRegs(d.registrations || []);
  };

  const fetchRequests = async () => {
    const r = await fetch('/api/admin/requests');
    const d = await r.json();
    setRequests(d.requests || []);
  };

  const handleConfirm = async (id: number) => {
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'confirm', confirmed_by: user?.username }) });
    setLoadingId(null); fetchRegs(); fetchStats();
  };

  const handleReject = async (id: number) => {
    if (!confirm('Reject this registration?')) return;
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reject' }) });
    setLoadingId(null); fetchRegs(); fetchStats();
  };

  const handleApproveRequest = async () => {
    if (!approveForm) return;
    await fetch('/api/admin/requests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: approveForm.id, action: 'approve', username: approveForm.username, password: approveForm.password }) });
    setApproveForm(null); fetchRequests();
  };

  const handleRejectRequest = async (id: number) => {
    await fetch('/api/admin/requests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'reject' }) });
    fetchRequests();
  };

  const exportCSV = () => {
    const headers = ['Reg ID', 'Name', 'Phone', 'Email', 'Ticket', 'Amount', 'Status', 'Payment Method', 'TrxID', 'Food Total', 'Food Served', 'Registered At'];
    const rows = regs.map(r => [r.reg_id, r.full_name, r.phone, r.email || '', r.ticket_name, r.amount_paid, r.payment_status, r.payment_method, r.transaction_id, r.food_total, r.food_served, new Date(r.created_at).toLocaleString()]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `kwf-registrations-${Date.now()}.csv`;
    link.click();
  };

  const logout = () => {
    document.cookie = 'kwf_admin=; max-age=0; path=/';
    router.replace('/admin/login');
  };

  const foodStatus = (r: Reg) => {
    if (r.payment_status !== 'confirmed') return null;
    if (r.food_served === 0) return <span className="badge-confirmed">Confirmed</span>;
    if (r.food_served < r.food_total) return <span style={{ background: '#FEF3C7', color: '#92400E', padding: '3px 10px', fontSize: '12px', fontWeight: 500, borderRadius: '99px' }}>Partial ({r.food_served}/{r.food_total})</span>;
    return <span style={{ background: '#D1FAE5', color: '#065F46', padding: '3px 10px', fontSize: '12px', fontWeight: 500, borderRadius: '99px' }}>✓ Served</span>;
  };

  if (!user) return <div style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>Loading...</div>;

  const navItems = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'registrations', label: 'Registrations' },
    ...(user.role === 'superadmin' ? [{ key: 'requests', label: `Access Requests${requests.filter(r => r.status === 'pending').length > 0 ? ` (${requests.filter(r => r.status === 'pending').length})` : ''}` }] : []),
  ];

  return (
    <main style={{ minHeight: '100vh', background: '#F8F4EE', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Top nav */}
      <div style={{ background: 'var(--dark)', padding: '0 24px', display: 'flex', alignItems: 'center', height: '52px', gap: '4px' }}>
        <span style={{ fontFamily: "'Playfair Display', serif", color: 'var(--gold)', fontSize: '18px', fontWeight: 700, marginRight: '20px' }}>KWF Admin</span>
        {navItems.map(n => (
          <button key={n.key} onClick={() => setView(n.key as any)} style={{ background: 'none', border: 'none', color: view === n.key ? 'var(--gold)' : 'rgba(255,255,255,0.45)', fontSize: '13px', cursor: 'pointer', padding: '0 12px', height: '100%', borderBottom: view === n.key ? '2px solid var(--gold)' : '2px solid transparent', fontFamily: "'DM Sans', sans-serif' }}>
            {n.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '12px' }}>{user.username} · {user.role}</span>
          <a href="/scanner" target="_blank" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', textDecoration: 'none' }}>📷 Scanner</a>
          <button onClick={logout} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.4)', padding: '5px 12px', fontSize: '12px', cursor: 'pointer' }}>Logout</button>
        </div>
      </div>

      <div style={{ padding: '28px 24px', maxWidth: '1100px', margin: '0 auto' }}>

        {/* DASHBOARD */}
        {view === 'dashboard' && stats && (
          <>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', marginBottom: '24px', color: 'var(--dark)' }}>Overview</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px', marginBottom: '28px' }}>
              {[
                { label: 'Total Registrations', value: stats.total_registrations, color: 'var(--dark)' },
                { label: 'Confirmed', value: stats.confirmed, color: '#065F46' },
                { label: 'Pending', value: stats.pending, color: '#92400E' },
                { label: 'Total Revenue', value: `৳${parseInt(stats.total_revenue).toLocaleString()}`, color: 'var(--rust)' },
                { label: 'Checked In', value: stats.checked_in, color: 'var(--pine)' },
                { label: 'Food Served', value: `${stats.total_food_served}/${stats.total_food_allocated}`, color: 'var(--bark)' },
              ].map(s => (
                <div key={s.label} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.1)', padding: '18px' }}>
                  <p style={{ fontSize: '11px', color: 'var(--bark)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>{s.label}</p>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', fontWeight: 700, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', marginBottom: '14px' }}>Recent Registrations</h2>
            <RegTable regs={regs.slice(0, 10)} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodStatus={foodStatus} />
          </>
        )}

        {/* REGISTRATIONS */}
        {view === 'registrations' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)' }}>All Registrations</h1>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input className="kwf-input" style={{ width: '200px' }} placeholder="Search name, phone, ID..." value={search} onChange={e => setSearch(e.target.value)} />
                <select className="kwf-input" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button onClick={exportCSV} style={{ background: 'var(--pine)', color: 'white', border: 'none', padding: '10px 18px', fontSize: '13px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" }}>
                  ⬇ Export CSV
                </button>
              </div>
            </div>
            <RegTable regs={regs} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodStatus={foodStatus} />
          </>
        )}

        {/* ACCESS REQUESTS — superadmin only */}
        {view === 'requests' && (
          <>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', marginBottom: '20px', color: 'var(--dark)' }}>Access Requests</h1>

            {approveForm && (
              <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
                <div style={{ background: 'white', padding: '28px', maxWidth: '400px', width: '100%' }}>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', marginBottom: '20px' }}>Approve & Create Credentials</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                    <div>
                      <label className="kwf-label">Username</label>
                      <input className="kwf-input" value={approveForm.username} onChange={e => setApproveForm(f => f ? { ...f, username: e.target.value } : f)} placeholder="e.g. staff_rafi" />
                    </div>
                    <div>
                      <label className="kwf-label">Password</label>
                      <input className="kwf-input" value={approveForm.password} onChange={e => setApproveForm(f => f ? { ...f, password: e.target.value } : f)} placeholder="Set a password for them" />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => setApproveForm(null)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                    <button onClick={handleApproveRequest} className="btn-primary" style={{ flex: 1 }}>Approve & Create →</button>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {requests.length === 0 && <p style={{ color: 'var(--bark)', padding: '32px', textAlign: 'center' }}>No requests yet</p>}
              {requests.map(r => (
                <div key={r.id} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.12)', padding: '18px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <p style={{ fontWeight: 600, marginBottom: '3px' }}>{r.full_name}</p>
                      <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '6px' }}>{r.email}</p>
                      {r.reason && <p style={{ fontSize: '13px', color: 'var(--bark)', fontStyle: 'italic' }}>"{r.reason}"</p>}
                      <p style={{ fontSize: '11px', color: 'rgba(107,66,38,0.5)', marginTop: '6px' }}>{new Date(r.created_at).toLocaleString()}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {r.status === 'pending' ? (
                        <>
                          <button onClick={() => setApproveForm({ id: r.id, username: '', password: '' })}
                            style={{ background: '#065F46', color: 'white', border: 'none', padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}>
                            ✓ Approve
                          </button>
                          <button onClick={() => handleRejectRequest(r.id)}
                            style={{ background: '#991B1B', color: 'white', border: 'none', padding: '8px 14px', fontSize: '13px', cursor: 'pointer' }}>
                            ✕ Reject
                          </button>
                        </>
                      ) : (
                        <span className={`badge-${r.status === 'approved' ? 'confirmed' : 'rejected'}`}>{r.status}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function RegTable({ regs, loadingId, expanded, setExpanded, onConfirm, onReject, foodStatus }: any) {
  return (
    <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.1)', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: 'rgba(196,75,43,0.05)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
            {['ID', 'Name', 'Ticket', 'Amount', 'Payment', 'Food Status', 'Actions'].map(h => (
              <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontWeight: 500, color: 'var(--bark)', fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regs.length === 0 && (
            <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)' }}>No registrations found</td></tr>
          )}
          {regs.map((r: Reg) => (
            <>
              <tr key={r.id} onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                style={{ borderBottom: '1px solid rgba(196,75,43,0.07)', cursor: 'pointer', background: expanded === r.id ? 'rgba(196,75,43,0.02)' : 'white' }}>
                <td style={{ padding: '11px 14px', color: 'var(--rust)', fontWeight: 600, fontSize: '12px' }}>{r.reg_id}</td>
                <td style={{ padding: '11px 14px' }}>
                  <div style={{ fontWeight: 500 }}>{r.full_name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--bark)' }}>{r.phone}</div>
                </td>
                <td style={{ padding: '11px 14px', fontSize: '12px' }}>{r.ticket_name}</td>
                <td style={{ padding: '11px 14px', fontWeight: 600 }}>৳{r.amount_paid}</td>
                <td style={{ padding: '11px 14px' }}><span className={`badge-${r.payment_status}`}>{r.payment_status}</span></td>
                <td style={{ padding: '11px 14px' }}>{foodStatus(r) || <span style={{ color: 'rgba(107,66,38,0.3)', fontSize: '12px' }}>—</span>}</td>
                <td style={{ padding: '11px 14px' }}>
                  {r.payment_status === 'pending' && (
                    <div style={{ display: 'flex', gap: '6px' }} onClick={e => e.stopPropagation()}>
                      <button onClick={() => onConfirm(r.id)} disabled={loadingId === r.id}
                        style={{ background: '#065F46', color: 'white', border: 'none', padding: '5px 10px', fontSize: '12px', cursor: 'pointer', borderRadius: '3px' }}>✓ Confirm</button>
                      <button onClick={() => onReject(r.id)} disabled={loadingId === r.id}
                        style={{ background: '#991B1B', color: 'white', border: 'none', padding: '5px 8px', fontSize: '12px', cursor: 'pointer', borderRadius: '3px' }}>✕</button>
                    </div>
                  )}
                  {r.payment_status === 'confirmed' && <span style={{ fontSize: '12px', color: '#065F46' }}>✓ Verified</span>}
                </td>
              </tr>
              {expanded === r.id && (
                <tr key={`exp-${r.id}`} style={{ background: 'rgba(196,75,43,0.025)' }}>
                  <td colSpan={7} style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px', fontSize: '13px' }}>
                      {[['Method', r.payment_method], ['Paid From', r.payment_number], ['TrxID', r.transaction_id], ['Email', r.email || '—'], ['Food', `${r.food_served}/${r.food_total} served`], ['Registered', new Date(r.created_at).toLocaleString()]].map(([k, v]) => (
                        <div key={k}><span style={{ color: 'var(--bark)' }}>{k}: </span><strong>{v}</strong></div>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}
