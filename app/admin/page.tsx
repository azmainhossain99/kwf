'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Stats {
  total_registrations: string;
  confirmed: string;
  pending: string;
  rejected: string;
  total_revenue: string;
  checked_in: string;
  total_food_served: string;
  total_food_allocated: string;
}

interface TicketStat {
  name: string;
  count: string;
  confirmed: string;
  revenue: string;
}

interface Registration {
  id: number;
  reg_id: string;
  full_name: string;
  phone: string;
  payment_status: string;
  amount_paid: number;
  ticket_name: string;
  created_at: string;
  payment_method: string;
  transaction_id: string;
  payment_number: string;
  food_total: number;
  food_served: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [byTicket, setByTicket] = useState<TicketStat[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [allRegs, setAllRegs] = useState<Registration[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [view, setView] = useState<'dashboard' | 'registrations'>('dashboard');

  const fetchStats = async () => {
    const r = await fetch('/api/admin/stats');
    const d = await r.json();
    setStats(d.totals);
    setByTicket(d.byTicket || []);
    setRegs(d.recentRegs || []);
  };

  const fetchAllRegs = async () => {
    const params = new URLSearchParams();
    if (filterStatus !== 'all') params.set('status', filterStatus);
    if (search) params.set('search', search);
    const r = await fetch('/api/registrations?' + params);
    const d = await r.json();
    setAllRegs(d.registrations || []);
  };

  useEffect(() => { fetchStats(); }, []);
  useEffect(() => {
    if (view === 'registrations') fetchAllRegs();
  }, [view, filterStatus, search]);

  const handleConfirm = async (id: number) => {
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm', confirmed_by: 'admin' }),
    });
    setLoadingId(null);
    if (view === 'registrations') fetchAllRegs();
    fetchStats();
  };

  const handleReject = async (id: number) => {
    if (!confirm('Reject this registration?')) return;
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject' }),
    });
    setLoadingId(null);
    if (view === 'registrations') fetchAllRegs();
    fetchStats();
  };

  const displayRegs = view === 'registrations' ? allRegs : regs;

  return (
    <main style={{ minHeight: '100vh', background: '#F8F4EE' }}>
      {/* Sidebar-style top nav */}
      <div
        style={{
          background: 'var(--dark)',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          gap: '32px',
          height: '56px',
        }}
      >
        <span
          style={{
            fontFamily: "'Playfair Display', serif",
            color: 'var(--gold)',
            fontSize: '18px',
            fontWeight: 700,
            marginRight: '24px',
          }}
        >
          KWF Admin
        </span>
        <button
          onClick={() => setView('dashboard')}
          style={{
            background: 'none',
            border: 'none',
            color: view === 'dashboard' ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
            fontSize: '14px',
            cursor: 'pointer',
            padding: '0',
            fontFamily: "'DM Sans', sans-serif",
            borderBottom: view === 'dashboard' ? '2px solid var(--gold)' : '2px solid transparent',
            paddingBottom: '2px',
          }}
        >
          Dashboard
        </button>
        <button
          onClick={() => setView('registrations')}
          style={{
            background: 'none',
            border: 'none',
            color: view === 'registrations' ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
            fontSize: '14px',
            cursor: 'pointer',
            padding: '0',
            fontFamily: "'DM Sans', sans-serif",
            borderBottom: view === 'registrations' ? '2px solid var(--gold)' : '2px solid transparent',
            paddingBottom: '2px',
          }}
        >
          Registrations
        </button>
        <div style={{ marginLeft: 'auto' }}>
          <Link href="/scanner" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px', textDecoration: 'none' }}>
            📷 Scanner
          </Link>
        </div>
      </div>

      <div style={{ padding: '32px', maxWidth: '1100px', margin: '0 auto' }}>
        {view === 'dashboard' && stats && (
          <>
            <h1
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: '28px',
                marginBottom: '28px',
                color: 'var(--dark)',
              }}
            >
              Overview
            </h1>

            {/* Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              {[
                { label: 'Total Registrations', value: stats.total_registrations, color: 'var(--dark)' },
                { label: 'Confirmed', value: stats.confirmed, color: '#065F46' },
                { label: 'Pending Verification', value: stats.pending, color: '#92400E' },
                { label: 'Total Revenue', value: `৳${parseInt(stats.total_revenue).toLocaleString()}`, color: 'var(--rust)' },
                { label: 'Checked In', value: stats.checked_in, color: 'var(--pine)' },
                { label: 'Food Served', value: `${stats.total_food_served} / ${stats.total_food_allocated}`, color: 'var(--bark)' },
              ].map((s) => (
                <div key={s.label} className="kwf-card" style={{ padding: '20px' }}>
                  <p style={{ fontSize: '12px', color: 'var(--bark)', marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {s.label}
                  </p>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', fontWeight: 700, color: s.color }}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* By ticket type */}
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', marginBottom: '16px', color: 'var(--dark)' }}>
              By Ticket Type
            </h2>
            <div className="kwf-card" style={{ marginBottom: '32px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: 'rgba(196,75,43,0.06)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
                    {['Ticket', 'Total Registrations', 'Confirmed', 'Revenue'].map((h) => (
                      <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 500, color: 'var(--bark)', fontSize: '12px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {byTicket.map((t, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(196,75,43,0.08)' }}>
                      <td style={{ padding: '12px 16px', fontWeight: 600, fontFamily: "'Playfair Display', serif" }}>{t.name}</td>
                      <td style={{ padding: '12px 16px' }}>{t.count}</td>
                      <td style={{ padding: '12px 16px', color: '#065F46' }}>{t.confirmed}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--rust)', fontWeight: 600 }}>৳{parseInt(t.revenue).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Recent */}
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', marginBottom: '16px', color: 'var(--dark)' }}>
              Recent Registrations
            </h2>
            <RegistrationsTable regs={regs} loadingId={loadingId} onConfirm={handleConfirm} onReject={handleReject} />
          </>
        )}

        {view === 'registrations' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', color: 'var(--dark)' }}>
                All Registrations
              </h1>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <input
                  className="kwf-input"
                  style={{ width: '220px' }}
                  placeholder="Search name, phone, ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="kwf-input"
                  style={{ width: 'auto' }}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
            <RegistrationsTable regs={allRegs} loadingId={loadingId} onConfirm={handleConfirm} onReject={handleReject} showAll />
          </>
        )}
      </div>
    </main>
  );
}

function RegistrationsTable({
  regs,
  loadingId,
  onConfirm,
  onReject,
  showAll = false,
}: {
  regs: Registration[];
  loadingId: number | null;
  onConfirm: (id: number) => void;
  onReject: (id: number) => void;
  showAll?: boolean;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <div className="kwf-card" style={{ overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
        <thead>
          <tr style={{ background: 'rgba(196,75,43,0.06)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
            {['ID', 'Name', 'Ticket', 'Amount', 'Status', 'Food', 'Actions'].map((h) => (
              <th key={h} style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 500, color: 'var(--bark)', fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regs.length === 0 && (
            <tr>
              <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--bark)', fontSize: '14px' }}>
                No registrations found
              </td>
            </tr>
          )}
          {regs.map((r) => (
            <>
              <tr
                key={r.id}
                style={{ borderBottom: '1px solid rgba(196,75,43,0.08)', cursor: 'pointer' }}
                onClick={() => setExpanded(expanded === r.id ? null : r.id)}
              >
                <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--rust)', fontSize: '13px' }}>{r.reg_id}</td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ fontWeight: 500 }}>{r.full_name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--bark)' }}>{r.phone}</div>
                </td>
                <td style={{ padding: '12px 14px', fontSize: '13px' }}>{r.ticket_name}</td>
                <td style={{ padding: '12px 14px', fontWeight: 600 }}>৳{r.amount_paid}</td>
                <td style={{ padding: '12px 14px' }}>
                  <span className={`badge-${r.payment_status}`}>{r.payment_status}</span>
                </td>
                <td style={{ padding: '12px 14px', fontSize: '13px' }}>
                  {r.food_served}/{r.food_total}
                </td>
                <td style={{ padding: '12px 14px' }}>
                  {r.payment_status === 'pending' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); onConfirm(r.id); }}
                        disabled={loadingId === r.id}
                        style={{
                          background: '#065F46',
                          color: 'white',
                          border: 'none',
                          padding: '5px 12px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          borderRadius: '3px',
                        }}
                      >
                        ✓ Confirm
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onReject(r.id); }}
                        disabled={loadingId === r.id}
                        style={{
                          background: '#991B1B',
                          color: 'white',
                          border: 'none',
                          padding: '5px 10px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          borderRadius: '3px',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  {r.payment_status === 'confirmed' && (
                    <span style={{ fontSize: '12px', color: '#065F46' }}>✓ Verified</span>
                  )}
                </td>
              </tr>
              {expanded === r.id && (
                <tr key={`exp-${r.id}`} style={{ background: 'rgba(196,75,43,0.03)' }}>
                  <td colSpan={7} style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', fontSize: '13px' }}>
                      <div><span style={{ color: 'var(--bark)' }}>Payment via:</span> <strong>{r.payment_method}</strong></div>
                      <div><span style={{ color: 'var(--bark)' }}>Paid from:</span> <strong>{r.payment_number}</strong></div>
                      <div><span style={{ color: 'var(--bark)' }}>TrxID:</span> <strong>{r.transaction_id}</strong></div>
                      <div><span style={{ color: 'var(--bark)' }}>Registered:</span> <strong>{new Date(r.created_at).toLocaleString()}</strong></div>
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
