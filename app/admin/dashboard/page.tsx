'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface Stats { total_registrations:string; confirmed:string; pending:string; rejected:string; total_revenue:string; checked_in:string; total_food_served:string; total_food_allocated:string; }
interface PaymentStat { payment_method:string; count:string; revenue:string; }
interface Reg { id:number; reg_id:string; full_name:string; phone:string; email:string; payment_status:string; amount_paid:number; ticket_name:string; created_at:string; payment_method:string; transaction_id:string; payment_number:string; food_total:number; food_served:number; }
interface AdminRequest { id:number; full_name:string; email:string; reason:string; status:string; created_at:string; username:string; }
interface AdminUser { id:number; username:string; role:string; is_approved:boolean; created_at:string; }
interface ScheduleItem { date: string; time: string; title: string; description: string; }
interface EventSettings { title:string; date:string; time:string; venue:string; address:string; description:string; bkash_number:string; nagad_number:string; contact_phone:string; contact_email:string; schedule: ScheduleItem[]; }

type View = 'dashboard'|'registrations'|'requests'|'event'|'settings';

const METHOD_COLORS:Record<string,string> = { bkash:'#E40177', nagad:'#F7941D', bank:'#1E40AF', cash:'#065F46' };
const METHOD_LABELS:Record<string,string> = { bkash:'bKash', nagad:'Nagad', bank:'Bank', cash:'Cash' };

function PieChart({ data }: { data: PaymentStat[] }) {
  const total = data.reduce((s,d) => s + parseInt(d.revenue), 0);
  if (total === 0) return <div style={{textAlign:'center',color:'var(--bark)',fontSize:'13px',padding:'20px'}}>No confirmed payments yet</div>;
  
  let cumAngle = 0;
  const slices = data.map(d => {
    const pct = parseInt(d.revenue) / total;
    const start = cumAngle;
    cumAngle += pct * 360;
    return { ...d, pct, startAngle: start, endAngle: cumAngle };
  });

  const polar = (angle: number, r: number) => {
    const rad = (angle - 90) * Math.PI / 180;
    return [50 + r * Math.cos(rad), 50 + r * Math.sin(rad)];
  };

  return (
    <div style={{display:'flex',alignItems:'center',gap:'24px',flexWrap:'wrap'}}>
      <svg viewBox="0 0 100 100" style={{width:'120px',height:'120px',flexShrink:0}}>
        {slices.map((s,i) => {
          const [x1,y1] = polar(s.startAngle, 42);
          const [x2,y2] = polar(s.endAngle, 42);
          const large = (s.endAngle - s.startAngle) > 180 ? 1 : 0;
          const color = METHOD_COLORS[s.payment_method] || '#6B7280';
          return (
            <path key={i}
              d={`M 50 50 L ${x1} ${y1} A 42 42 0 ${large} 1 ${x2} ${y2} Z`}
              fill={color} stroke="white" strokeWidth="1.5"
            />
          );
        })}
        <circle cx="50" cy="50" r="22" fill="white"/>
        <text x="50" y="47" textAnchor="middle" fontSize="7" fill="var(--bark)" fontFamily="DM Sans">Total</text>
        <text x="50" y="56" textAnchor="middle" fontSize="8" fill="var(--dark)" fontFamily="Playfair Display" fontWeight="bold">৳{(total/1000).toFixed(1)}k</text>
      </svg>
      <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
        {slices.map((s,i) => (
          <div key={i} style={{display:'flex',alignItems:'center',gap:'8px',fontSize:'13px'}}>
            <div style={{width:'12px',height:'12px',borderRadius:'3px',background:METHOD_COLORS[s.payment_method]||'#6B7280',flexShrink:0}}/>
            <span style={{color:'var(--bark)'}}>{METHOD_LABELS[s.payment_method]||s.payment_method}</span>
            <span style={{fontWeight:600,color:'var(--dark)'}}>৳{parseInt(s.revenue).toLocaleString()}</span>
            <span style={{color:'rgba(107,66,38,0.5)',fontSize:'11px'}}>({s.count})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{username:string;role:string}|null>(null);
  const [stats, setStats] = useState<Stats|null>(null);
  const [paymentStats, setPaymentStats] = useState<PaymentStat[]>([]);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingId, setLoadingId] = useState<number|null>(null);
  const [expanded, setExpanded] = useState<number|null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [approveForm, setApproveForm] = useState<{id:number;username:string;password:string}|null>(null);
  const [pwForm, setPwForm] = useState({current:'',newPw:'',confirm:'',targetUser:''});
  const [pwMsg, setPwMsg] = useState('');
  const [eventSettings, setEventSettings] = useState<EventSettings>({ title:'Khaleque Winter Festival 2025', date:'', time:'', venue:'', address:'', description:'', bkash_number:'', nagad_number:'', contact_phone:'', contact_email:'', schedule:[] });
  const [eventMsg, setEventMsg] = useState('');

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c=>c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      setUser(JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))));
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) { fetchStats(); fetchRegs(); } }, [user]);
  useEffect(() => { if (view==='requests'&&user) { fetchRequests(); fetchAdminUsers(); } }, [view]);
  useEffect(() => { if (view==='registrations') fetchRegs(); }, [filterStatus, search]);

  // Auto-refresh stats every 30s when on dashboard
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => { fetchStats(); }, 30000);
    return () => clearInterval(interval);
  }, [user]);
  useEffect(() => { if (view==='event') fetchEventSettings(); }, [view]);

  const [recentRegs, setRecentRegs] = useState<Reg[]>([]);
  const [allRegsForStats, setAllRegsForStats] = useState<Reg[]>([]);

  // Compute stats directly from the full regs list - always in sync
  const computedStats = {
    total: allRegsForStats.length,
    confirmed: allRegsForStats.filter(r => r.payment_status === 'confirmed').length,
    pending: allRegsForStats.filter(r => r.payment_status === 'pending').length,
    rejected: allRegsForStats.filter(r => r.payment_status === 'rejected').length,
    revenue: allRegsForStats.filter(r => r.payment_status === 'confirmed').reduce((s, r) => s + (r.amount_paid || 0), 0),
    food_served: allRegsForStats.reduce((s, r) => s + (r.food_served || 0), 0),
    food_total: allRegsForStats.reduce((s, r) => s + (r.food_total || 0), 0),
  };

  // Compute payment breakdown from same source
  const computedPaymentStats = (() => {
    const methods: Record<string, { count: number; revenue: number }> = {};
    allRegsForStats.filter(r => r.payment_status === 'confirmed').forEach(r => {
      const m = r.payment_method || 'other';
      if (!methods[m]) methods[m] = { count: 0, revenue: 0 };
      methods[m].count++;
      methods[m].revenue += r.amount_paid || 0;
    });
    return Object.entries(methods).map(([payment_method, v]) => ({
      payment_method, count: String(v.count), revenue: String(v.revenue),
    }));
  })();

  const fetchStats = async () => {
    // Fetch ALL registrations for accurate stats computation
    const r = await fetch('/api/registrations');
    const d = await r.json();
    const allRegs = d.registrations || [];
    setAllRegsForStats(allRegs);
    setRecentRegs(allRegs.slice(0, 10));
    // Also fetch payment stats for pie chart
    const r2 = await fetch('/api/admin/stats');
    const d2 = await r2.json();
    setPaymentStats(d2.byPaymentMethod || []);
  };
  const fetchRegs = async () => {
    const p = new URLSearchParams();
    if (filterStatus !== 'all') p.set('status', filterStatus);
    if (search) p.set('search', search);
    const r = await fetch('/api/registrations?' + p);
    const d = await r.json();
    setRegs(d.registrations || []);
  };
  const fetchRequests = async () => { const r = await fetch('/api/admin/requests'); const d = await r.json(); setRequests(d.requests||[]); };
  const fetchAdminUsers = async () => { 
    const r = await fetch('/api/admin/users'); 
    const d = await r.json(); 
    setAdminUsers(d.users || []); 
  };
  const fetchEventSettings = async () => {
    try { const r = await fetch('/api/admin/event'); const d = await r.json(); if (d.settings) setEventSettings(d.settings); } catch {}
  };

  const handleConfirm = async (id:number) => {
    setLoadingId(id);
    // Optimistic update everywhere instantly
    const update = (r: Reg) => r.id === id ? {...r, payment_status:'confirmed'} : r;
    setRecentRegs(prev => prev.map(update));
    setRegs(prev => prev.map(update));
    setAllRegsForStats(prev => prev.map(update));
    await fetch(`/api/registrations/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'confirm',confirmed_by:user?.username})});
    setLoadingId(null);
    // Re-fetch to ensure accuracy
    fetchStats();
    if (view === 'registrations') fetchRegs();
  };
  const handleReject = async (id:number) => {
    if (!confirm('Reject this registration?')) return;
    setLoadingId(id);
    const update = (r: Reg) => r.id === id ? {...r, payment_status:'rejected'} : r;
    setRecentRegs(prev => prev.map(update));
    setRegs(prev => prev.map(update));
    setAllRegsForStats(prev => prev.map(update));
    await fetch(`/api/registrations/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'reject'})});
    setLoadingId(null);
    fetchStats();
    if (view === 'registrations') fetchRegs();
  };
  const handleApproveRequest = async () => {
    if (!approveForm) return;
    await fetch('/api/admin/requests', {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:approveForm.id,action:'approve',username:approveForm.username,password:approveForm.password})});
    setApproveForm(null); fetchRequests(); fetchAdminUsers();
  };
  const handleRejectRequest = async (id:number) => {
    await fetch('/api/admin/requests', {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action:'reject'})});
    fetchRequests();
  };
  const handlePasswordChange = async (targetUser?:string) => {
    setPwMsg('');
    if (pwForm.newPw!==pwForm.confirm) { setPwMsg('Passwords do not match'); return; }
    if (pwForm.newPw.length<6) { setPwMsg('Min 6 characters'); return; }
    const res = await fetch('/api/admin/change-password', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:user?.username,current_password:pwForm.current,new_password:pwForm.newPw,target_username:targetUser||user?.username,role:user?.role})});
    const d = await res.json();
    if (!res.ok) { setPwMsg(d.error); return; }
    setPwMsg('✓ Password updated!'); setPwForm({current:'',newPw:'',confirm:'',targetUser:''});
  };
  const saveEventSettings = async () => {
    setEventMsg('');
    const res = await fetch('/api/admin/event', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(eventSettings)});
    if (res.ok) setEventMsg('✓ Saved!'); else setEventMsg('Error saving');
    setTimeout(()=>setEventMsg(''),3000);
  };
  const exportCSV = () => {
    const h=['Reg ID','Name','Phone','Email','Ticket','Amount','Status','Method','TrxID','Food Total','Food Served','Registered'];
    const rows=regs.map(r=>[r.reg_id,r.full_name,r.phone,r.email||'',r.ticket_name,r.amount_paid,r.payment_status,r.payment_method,r.transaction_id,r.food_total,r.food_served,new Date(r.created_at).toLocaleString()]);
    const csv=[h,...rows].map(r=>r.map(c=>`"${c}"`).join(',')).join('\n');
    const link=document.createElement('a'); link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); link.download=`kwf-${Date.now()}.csv`; link.click();
  };
  const logout = () => { document.cookie='kwf_admin=; max-age=0; path=/'; router.replace('/admin/login'); };

  const navigateToFiltered = (status: string) => {
    setFilterStatus(status); setView('registrations');
  };

  const foodBadge = (r:Reg) => {
    if (r.payment_status!=='confirmed') return null;
    if (r.food_served===0) return <span style={{background:'#DBEAFE',color:'#1E40AF',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>Not Served</span>;
    if (r.food_served<r.food_total) return <span style={{background:'#FEF3C7',color:'#92400E',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>Partial {r.food_served}/{r.food_total}</span>;
    return <span style={{background:'#D1FAE5',color:'#065F46',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>✓ Served</span>;
  };

  if (!user) return <div style={{minHeight:'100vh',background:'var(--dark)',display:'flex',alignItems:'center',justifyContent:'center',color:'white'}}>Loading...</div>;

  const pendingRequests = requests.filter(r=>r.status==='pending').length;

  const navItems = [
    {key:'dashboard',label:'Dashboard',icon:'📊'},
    {key:'registrations',label:'Registrations',icon:'🎫'},
    ...(user.role==='superadmin'?[{key:'requests',label:'Access',icon:'🔐',badge:pendingRequests}]:[]),
    {key:'event',label:'Event',icon:'📅'},
    {key:'settings',label:'Settings',icon:'⚙️'},
  ];

  const statCards = [
    {label:'Total Registrations',value:String(computedStats.total),icon:'🎫',color:'var(--rust)',bg:'rgba(196,75,43,0.08)',filter:'all'},
    {label:'Confirmed',value:String(computedStats.confirmed),icon:'✅',color:'#065F46',bg:'rgba(6,95,70,0.08)',filter:'confirmed'},
    {label:'Pending',value:String(computedStats.pending),icon:'⏳',color:'#92400E',bg:'rgba(146,64,14,0.08)',filter:'pending'},
    {label:'Rejected',value:String(computedStats.rejected),icon:'❌',color:'#991B1B',bg:'rgba(153,27,27,0.08)',filter:'rejected'},
    {label:'Total Revenue',value:`৳${computedStats.revenue.toLocaleString()}`,icon:'💰',color:'var(--rust)',bg:'rgba(196,75,43,0.06)',filter:null},
    {label:'Food Served',value:`${computedStats.food_served}/${computedStats.food_total}`,icon:'🍽',color:'var(--bark)',bg:'rgba(107,66,38,0.08)',filter:null},
  ];

  return (
    <div style={{display:'flex',minHeight:'100vh',fontFamily:"'DM Sans',sans-serif",background:'#F4EFE6'}}>
      {/* Sidebar */}
      <aside style={{width:'220px',background:'var(--dark)',display:'flex',flexDirection:'column',position:'fixed',top:0,left:0,height:'100vh',zIndex:50,boxShadow:'4px 0 24px rgba(0,0,0,0.3)'}}>
        <div style={{padding:'24px 20px 20px',borderBottom:'1px solid rgba(255,255,255,0.06)'}}>
          <p style={{fontSize:'9px',letterSpacing:'0.2em',color:'var(--gold)',textTransform:'uppercase',marginBottom:'4px',opacity:0.7}}>Admin Panel</p>
          <h2 style={{fontFamily:"'Playfair Display',serif",color:'white',fontSize:'18px',lineHeight:1.2}}>Khaleque<br/><span style={{color:'var(--gold)',fontStyle:'italic',fontWeight:400,fontSize:'15px'}}>Winter Festival</span></h2>
        </div>
        <nav style={{flex:1,padding:'14px 10px',display:'flex',flexDirection:'column',gap:'3px'}}>
          {navItems.map(n=>(
            <button key={n.key} onClick={()=>setView(n.key as View)} style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',background:view===n.key?'rgba(196,75,43,0.18)':'transparent',border:view===n.key?'1px solid rgba(196,75,43,0.3)':'1px solid transparent',color:view===n.key?'white':'rgba(255,255,255,0.45)',borderRadius:'6px',cursor:'pointer',textAlign:'left',fontFamily:"'DM Sans',sans-serif",fontSize:'13px',transition:'all 0.15s',width:'100%'}}>
              <span style={{fontSize:'15px'}}>{n.icon}</span>
              <span style={{flex:1}}>{n.label}</span>
              {(n as any).badge>0&&<span style={{background:'var(--rust)',color:'white',fontSize:'10px',fontWeight:700,padding:'1px 6px',borderRadius:'99px'}}>{(n as any).badge}</span>}
            </button>
          ))}
          <div style={{marginTop:'8px',paddingTop:'8px',borderTop:'1px solid rgba(255,255,255,0.06)'}}>
            <a href="/admin/games" style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',color:'rgba(255,255,255,0.4)',fontSize:'13px',textDecoration:'none',borderRadius:'6px',border:'1px solid transparent'}}>
              <span>🎮</span><span>Games Manager</span>
            </a>
            <a href="/admin/money" style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',color:'rgba(255,255,255,0.4)',fontSize:'13px',textDecoration:'none',borderRadius:'6px',border:'1px solid transparent'}}>
              <span>💰</span><span>Money Flow</span>
            </a>
            <a href="/scanner" target="_blank" style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',color:'rgba(255,255,255,0.4)',fontSize:'13px',textDecoration:'none',borderRadius:'6px',border:'1px solid transparent'}}>
              <span>📷</span><span>Food Scanner</span>
            </a>
          </div>
        </nav>
        <div style={{padding:'14px',borderTop:'1px solid rgba(255,255,255,0.06)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'10px'}}>
            <div style={{width:'30px',height:'30px',borderRadius:'50%',background:'rgba(212,168,83,0.2)',border:'1px solid rgba(212,168,83,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',flexShrink:0}}>
              {user.username[0].toUpperCase()}
            </div>
            <div style={{minWidth:0}}>
              <p style={{color:'white',fontSize:'12px',fontWeight:500,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user.username}</p>
              <p style={{color:'var(--gold)',fontSize:'9px',textTransform:'uppercase',letterSpacing:'0.08em'}}>{user.role}</p>
            </div>
          </div>
          <button onClick={logout} style={{width:'100%',padding:'7px',background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',color:'rgba(255,255,255,0.35)',fontSize:'11px',cursor:'pointer',borderRadius:'4px',fontFamily:"'DM Sans',sans-serif"}}>Sign Out</button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div style={{display:'none',position:'fixed',top:0,left:0,right:0,height:'52px',background:'var(--dark)',zIndex:49,alignItems:'center',padding:'0 12px',gap:'4px'}} id="mobile-topbar">
        <span style={{fontFamily:"'Playfair Display',serif",color:'var(--gold)',fontSize:'15px',flex:1}}>KWF Admin</span>
        {navItems.map(n=>(
          <button key={n.key} onClick={()=>setView(n.key as View)} style={{background:view===n.key?'rgba(196,75,43,0.25)':'transparent',border:'none',color:view===n.key?'var(--gold)':'rgba(255,255,255,0.35)',padding:'6px',cursor:'pointer',fontSize:'17px',borderRadius:'4px'}} title={n.label}>{n.icon}</button>
        ))}
        <a href="/admin/games" style={{color:'rgba(255,255,255,0.35)',padding:'6px',fontSize:'17px'}}>🎮</a>
        <button onClick={logout} style={{background:'transparent',border:'none',color:'rgba(255,255,255,0.25)',padding:'6px',cursor:'pointer',fontSize:'13px'}}>↪</button>
      </div>

      <main style={{marginLeft:'220px',flex:1,padding:'28px',minHeight:'100vh'}} id="admin-main">

        {/* DASHBOARD */}
        {view==='dashboard'&&(
          <div className="page-enter">
            <div style={{marginBottom:'24px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',color:'var(--dark)',marginBottom:'2px'}}>Dashboard</h1>
                <p style={{color:'var(--bark)',fontSize:'13px'}}>Welcome back, <strong>{user.username}</strong></p>
              </div>
              <button onClick={()=>{fetchStats();fetchRegs();}} style={{background:'white',border:'1px solid rgba(196,75,43,0.15)',color:'var(--bark)',padding:'8px 16px',fontSize:'13px',cursor:'pointer',borderRadius:'6px',fontFamily:"'DM Sans',sans-serif",display:'flex',alignItems:'center',gap:'6px'}}>
                ↻ Refresh
              </button>
            </div>

            {/* Stat cards — clickable */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:'12px',marginBottom:'24px'}}>
              {statCards.map(s=>(
                <div key={s.label} onClick={()=>s.filter&&navigateToFiltered(s.filter)}
                  style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',padding:'18px',borderRadius:'8px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)',cursor:s.filter?'pointer':'default',transition:'all 0.15s',position:'relative',overflow:'hidden'}}
                  onMouseEnter={e=>{if(s.filter)(e.currentTarget as HTMLElement).style.transform='translateY(-2px)';}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.transform='';}}
                >
                  {s.filter&&<div style={{position:'absolute',top:0,left:0,right:0,height:'2px',background:s.color}}/>}
                  <div style={{width:'34px',height:'34px',borderRadius:'8px',background:s.bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px',marginBottom:'12px'}}>{s.icon}</div>
                  <p style={{fontFamily:"'Playfair Display',serif",fontSize:'24px',fontWeight:700,color:s.color,marginBottom:'3px'}}>{s.value}</p>
                  <p style={{fontSize:'11px',color:'var(--bark)'}}>{s.label}</p>
                  {s.filter&&<p style={{fontSize:'10px',color:'rgba(107,66,38,0.4)',marginTop:'4px'}}>Click to view →</p>}
                </div>
              ))}
            </div>

            {/* Charts row */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'16px',marginBottom:'24px'}}>
              {/* Payment pie chart */}
              <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'20px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
                <p style={{fontFamily:"'Playfair Display',serif",fontSize:'16px',color:'var(--dark)',marginBottom:'16px',fontWeight:700}}>Revenue by Payment Method</p>
                <PieChart data={computedPaymentStats} />
              </div>

              {/* Quick stats */}
              <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'20px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
                <p style={{fontFamily:"'Playfair Display',serif",fontSize:'16px',color:'var(--dark)',marginBottom:'16px',fontWeight:700}}>Quick Actions</p>
                <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
                  {/* Staff money dashboard - prominent for all users */}
                  <a href="/admin/money" style={{display:'block',padding:'11px 14px',background:'rgba(146,64,14,0.08)',border:'1px solid rgba(146,64,14,0.2)',color:'#92400E',borderRadius:'6px',textAlign:'left',fontSize:'13px',fontFamily:"'DM Sans',sans-serif",fontWeight:600,textDecoration:'none'}}>
                    💰 My Money Dashboard
                  </a>
                  {user?.role==='superadmin' && (
                    <button onClick={()=>navigateToFiltered('pending')} style={{padding:'11px 14px',background:'rgba(146,64,14,0.06)',border:'1px solid rgba(146,64,14,0.15)',color:'#92400E',borderRadius:'6px',cursor:'pointer',textAlign:'left',fontSize:'13px',fontFamily:"'DM Sans',sans-serif",fontWeight:500}}>
                      ⏳ Review {computedStats.pending} Pending Payment{computedStats.pending !== 1 ? 's' : ''}
                    </button>
                  )}
                  {user?.role==='superadmin' && (
                    <button onClick={exportCSV} style={{padding:'11px 14px',background:'rgba(45,74,45,0.06)',border:'1px solid rgba(45,74,45,0.15)',color:'var(--pine)',borderRadius:'6px',cursor:'pointer',textAlign:'left',fontSize:'13px',fontFamily:"'DM Sans',sans-serif",fontWeight:500}}>
                      ⬇ Export All Registrations CSV
                    </button>
                  )}
                  <a href="/admin/games" style={{display:'block',padding:'11px 14px',background:'rgba(196,75,43,0.06)',border:'1px solid rgba(196,75,43,0.15)',color:'var(--rust)',borderRadius:'6px',textAlign:'left',fontSize:'13px',fontFamily:"'DM Sans',sans-serif",fontWeight:500,textDecoration:'none'}}>
                    🎮 Open Games Manager
                  </a>
                  <a href="/scanner" target="_blank" style={{display:'block',padding:'11px 14px',background:'rgba(26,18,8,0.04)',border:'1px solid rgba(26,18,8,0.1)',color:'var(--dark)',borderRadius:'6px',textAlign:'left',fontSize:'13px',fontFamily:"'DM Sans',sans-serif",fontWeight:500,textDecoration:'none'}}>
                    📷 Open Food Scanner
                  </a>
                </div>
              </div>
            </div>

            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'16px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'17px',color:'var(--dark)'}}>Recent Registrations</h2>
                <button onClick={()=>setView('registrations')} style={{fontSize:'12px',color:'var(--rust)',background:'none',border:'none',cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}>View all →</button>
              </div>
              <RegTable regs={recentRegs.slice(0,8)} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodBadge={foodBadge} />
            </div>
          </div>
        )}

        {/* REGISTRATIONS */}
        {view==='registrations'&&(
          <div className="page-enter">
            <div style={{marginBottom:'20px',display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'12px'}}>
              <div>
                <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',color:'var(--dark)',marginBottom:'2px'}}>Registrations</h1>
                <p style={{color:'var(--bark)',fontSize:'13px'}}>{regs.length} entries</p>
              </div>
              <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                <input className="kwf-input" style={{width:'180px',borderRadius:'6px'}} placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)}/>
                <select className="kwf-input" style={{width:'auto',borderRadius:'6px'}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
                  <option value="all">All</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button onClick={exportCSV} style={{background:'var(--pine)',color:'white',border:'none',padding:'10px 16px',fontSize:'13px',cursor:'pointer',borderRadius:'6px',fontFamily:"'DM Sans',sans-serif",fontWeight:500}}>⬇ CSV</button>
              </div>
            </div>
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <RegTable regs={regs} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodBadge={foodBadge}/>
            </div>
          </div>
        )}

        {/* ACCESS REQUESTS */}
        {view==='requests'&&(
          <div className="page-enter">
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',color:'var(--dark)',marginBottom:'20px'}}>Access Management</h1>
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',marginBottom:'20px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'14px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'17px'}}>Admin Users</h2>
                <span style={{fontSize:'12px',color:'var(--bark)'}}>{adminUsers.length} users</span>
              </div>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:'13px',minWidth:'400px'}}>
                  <thead><tr style={{background:'rgba(196,75,43,0.04)',borderBottom:'1px solid rgba(196,75,43,0.1)'}}>
                    {['Username','Role','Joined','Actions'].map(h=>(
                      <th key={h} style={{padding:'10px 16px',textAlign:'left',fontWeight:600,fontSize:'11px',letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--bark)'}}>{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {adminUsers.map(u=>(
                      <tr key={u.id} style={{borderBottom:'1px solid rgba(196,75,43,0.06)'}}>
                        <td style={{padding:'11px 16px',fontWeight:600}}>{u.username}</td>
                        <td style={{padding:'11px 16px'}}>
                          <span style={{background:u.role==='superadmin'?'rgba(212,168,83,0.15)':'rgba(196,75,43,0.08)',color:u.role==='superadmin'?'var(--bark)':'var(--rust)',padding:'2px 10px',fontSize:'11px',fontWeight:600,borderRadius:'99px',textTransform:'uppercase'}}>{u.role}</span>
                        </td>
                        <td style={{padding:'11px 16px',color:'var(--bark)',fontSize:'12px'}}>{new Date(u.created_at).toLocaleDateString()}</td>
                        <td style={{padding:'11px 16px'}}>
                          <div style={{display:'flex',gap:'6px'}}>
                            <button onClick={()=>setPwForm(f=>({...f,targetUser:u.username}))} style={{background:'none',border:'1px solid rgba(196,75,43,0.2)',color:'var(--rust)',padding:'5px 12px',fontSize:'12px',cursor:'pointer',borderRadius:'4px'}}>Reset PW</button>
                            {u.role!=='superadmin'&&(
                              <button onClick={async()=>{
                                if(!confirm(`Remove ${u.username}? This cannot be undone.`)) return;
                                await fetch('/api/admin/users',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u.username})});
                                fetchAdminUsers();
                              }} style={{background:'#FEE2E2',color:'#991B1B',border:'1px solid #FECACA',padding:'5px 10px',fontSize:'12px',cursor:'pointer',borderRadius:'4px'}}>
                                Remove
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {pwForm.targetUser&&(
              <div style={{background:'white',border:'1px solid rgba(196,75,43,0.12)',borderRadius:'8px',padding:'20px',marginBottom:'20px',boxShadow:'0 4px 20px rgba(0,0,0,0.08)'}}>
                <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:'17px',marginBottom:'14px'}}>Reset password for <strong style={{color:'var(--rust)'}}>{pwForm.targetUser}</strong></h3>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'12px',marginBottom:'14px'}}>
                  <div><label className="kwf-label">Your Password</label><input type="password" className="kwf-input" value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} placeholder="Your superadmin password"/></div>
                  <div><label className="kwf-label">New Password</label><input type="password" className="kwf-input" value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} placeholder="New password"/></div>
                  <div><label className="kwf-label">Confirm</label><input type="password" className="kwf-input" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} placeholder="Confirm"/></div>
                </div>
                {pwMsg&&<p style={{color:pwMsg.startsWith('✓')?'#065F46':'var(--rust)',fontSize:'13px',marginBottom:'10px'}}>{pwMsg}</p>}
                <div style={{display:'flex',gap:'10px'}}>
                  <button onClick={()=>{setPwForm({current:'',newPw:'',confirm:'',targetUser:''});setPwMsg('');}} className="btn-secondary">Cancel</button>
                  <button onClick={()=>handlePasswordChange(pwForm.targetUser)} className="btn-primary">Reset Password</button>
                </div>
              </div>
            )}

            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'14px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)'}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'17px'}}>Access Requests</h2></div>
              {requests.length===0&&<p style={{padding:'28px',textAlign:'center',color:'var(--bark)',fontSize:'14px'}}>No requests yet</p>}
              {requests.map(r=>(
                <div key={r.id} style={{padding:'16px 20px',borderBottom:'1px solid rgba(196,75,43,0.06)',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'10px'}}>
                  <div>
                    <p style={{fontWeight:600,marginBottom:'2px'}}>{r.full_name} <span style={{fontWeight:400,color:'var(--bark)',fontSize:'13px'}}>· {r.email}</span></p>
                    {r.reason&&<p style={{fontSize:'13px',color:'var(--bark)',fontStyle:'italic',marginBottom:'3px'}}>"{r.reason}"</p>}
                    {r.status==='approved'&&r.username&&<p style={{fontSize:'12px',color:'#065F46',marginBottom:'3px'}}>✓ Created as: <strong>{r.username}</strong></p>}
                    <p style={{fontSize:'11px',color:'rgba(107,66,38,0.4)'}}>{new Date(r.created_at).toLocaleString()}</p>
                  </div>
                  <div style={{display:'flex',gap:'8px'}}>
                    {r.status==='pending'?(<>
                      <button onClick={()=>setApproveForm({id:r.id,username:'',password:''})} style={{background:'#065F46',color:'white',border:'none',padding:'7px 14px',fontSize:'12px',cursor:'pointer',borderRadius:'4px',fontFamily:"'DM Sans',sans-serif"}}>✓ Approve</button>
                      <button onClick={()=>handleRejectRequest(r.id)} style={{background:'#991B1B',color:'white',border:'none',padding:'7px 10px',fontSize:'12px',cursor:'pointer',borderRadius:'4px'}}>✕</button>
                    </>):<span className={`badge-${r.status==='approved'?'confirmed':'rejected'}`}>{r.status}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EVENT SETTINGS */}
        {view==='event'&&(
          <div className="page-enter" style={{maxWidth:'700px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'4px',flexWrap:'wrap',gap:'10px'}}>
              <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',color:'var(--dark)'}}>Event Details</h1>
              <a href="/event" target="_blank" style={{fontSize:'13px',color:'var(--rust)',textDecoration:'none',border:'1px solid rgba(196,75,43,0.2)',padding:'6px 14px',borderRadius:'4px'}}>👁 Preview Public Page →</a>
            </div>
            <p style={{color:'var(--bark)',fontSize:'13px',marginBottom:'24px'}}>This information appears on the public Event page at <strong>/event</strong></p>

            {/* Basic info */}
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'22px',marginBottom:'16px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <p style={{fontFamily:"'Playfair Display',serif",fontSize:'16px',fontWeight:700,marginBottom:'16px',color:'var(--dark)'}}>Basic Info</p>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px'}}>
                {[
                  {key:'title',label:'Event Title',full:true,ph:'Khaleque Winter Festival 2025'},
                  {key:'description',label:'Description',full:true,ph:'A brief description of the event...'},
                  {key:'date',label:'Event Date',ph:'e.g. December 20, 2025'},
                  {key:'time',label:'Event Time',ph:'e.g. 5:00 PM – 10:00 PM'},
                  {key:'venue',label:'Venue Name',ph:'e.g. Bashundhara City Hall'},
                  {key:'address',label:'Full Address',ph:'Road 1, Block A, Bashundhara...'},
                  {key:'contact_phone',label:'Contact Phone',ph:'01XXXXXXXXX'},
                  {key:'contact_email',label:'Contact Email',ph:'contact@kwf.com'},
                  {key:'bkash_number',label:'bKash Number',ph:'01XXXXXXXXX'},
                  {key:'nagad_number',label:'Nagad Number',ph:'01XXXXXXXXX'},
                ].map(f=>(
                  <div key={f.key} style={{gridColumn:f.full?'1/-1':'auto'}}>
                    <label className="kwf-label">{f.label}</label>
                    {f.key==='description'
                      ?<textarea className="kwf-input" rows={3} value={(eventSettings as any)[f.key]||''} onChange={e=>setEventSettings(s=>({...s,[f.key]:e.target.value}))} placeholder={f.ph} style={{resize:'none'}}/>
                      :<input className="kwf-input" value={(eventSettings as any)[f.key]||''} onChange={e=>setEventSettings(s=>({...s,[f.key]:e.target.value}))} placeholder={f.ph}/>
                    }
                  </div>
                ))}
              </div>
            </div>

            {/* Schedule segments */}
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'22px',marginBottom:'16px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
                <p style={{fontFamily:"'Playfair Display',serif",fontSize:'16px',fontWeight:700,color:'var(--dark)'}}>Programme / Schedule</p>
                <button onClick={()=>setEventSettings(s=>({...s,schedule:[...(s.schedule||[]),{date:'',time:'',title:'',description:''}]}))}
                  style={{background:'var(--rust)',color:'white',border:'none',padding:'6px 14px',fontSize:'12px',cursor:'pointer',borderRadius:'4px',fontFamily:"'DM Sans',sans-serif",fontWeight:500}}>
                  + Add Segment
                </button>
              </div>
              {(!eventSettings.schedule || eventSettings.schedule.length===0) && (
                <p style={{color:'var(--bark)',fontSize:'13px',fontStyle:'italic',textAlign:'center',padding:'16px 0'}}>No schedule segments yet. Click "+ Add Segment" to start.</p>
              )}
              {(eventSettings.schedule||[]).map((seg,idx)=>(
                <div key={idx} style={{display:'grid',gridTemplateColumns:'110px 100px 1fr 1fr auto',gap:'10px',marginBottom:'10px',alignItems:'flex-start'}}>
                  <div>
                    {idx===0&&<label className="kwf-label">Date</label>}
                    <input className="kwf-input" value={seg.date||''} onChange={e=>{ const s=[...(eventSettings.schedule||[])]; s[idx]={...s[idx],date:e.target.value}; setEventSettings(es=>({...es,schedule:s})); }} placeholder="Day 1 / Dec 20"/>
                  </div>
                  <div>
                    {idx===0&&<label className="kwf-label">Time</label>}
                    <input className="kwf-input" value={seg.time} onChange={e=>{ const s=[...(eventSettings.schedule||[])]; s[idx]={...s[idx],time:e.target.value}; setEventSettings(es=>({...es,schedule:s})); }} placeholder="7:00 PM"/>
                  </div>
                  <div>
                    {idx===0&&<label className="kwf-label">Segment Title</label>}
                    <input className="kwf-input" value={seg.title} onChange={e=>{ const s=[...(eventSettings.schedule||[])]; s[idx]={...s[idx],title:e.target.value}; setEventSettings(es=>({...es,schedule:s})); }} placeholder="e.g. Opening Ceremony"/>
                  </div>
                  <div>
                    {idx===0&&<label className="kwf-label">Description (optional)</label>}
                    <input className="kwf-input" value={seg.description} onChange={e=>{ const s=[...(eventSettings.schedule||[])]; s[idx]={...s[idx],description:e.target.value}; setEventSettings(es=>({...es,schedule:s})); }} placeholder="Brief detail..."/>
                  </div>
                  <div style={{paddingTop:idx===0?'22px':'0'}}>
                    <button onClick={()=>{ const s=[...(eventSettings.schedule||[])]; s.splice(idx,1); setEventSettings(es=>({...es,schedule:s})); }}
                      style={{width:'34px',height:'38px',background:'#FEE2E2',color:'#991B1B',border:'1px solid #FECACA',cursor:'pointer',borderRadius:'4px',fontSize:'16px'}}>
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
              <button onClick={saveEventSettings} className="btn-primary" style={{borderRadius:'6px'}}>Save All Changes</button>
              {eventMsg&&<p style={{color:eventMsg.startsWith('✓')?'#065F46':'var(--rust)',fontSize:'13px'}}>{eventMsg}</p>}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {view==='settings'&&(
          <div className="page-enter" style={{maxWidth:'480px'}}>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',color:'var(--dark)',marginBottom:'24px'}}>Settings</h1>
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'22px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',marginBottom:'4px'}}>Change Your Password</h2>
              <p style={{fontSize:'13px',color:'var(--bark)',marginBottom:'18px'}}>Logged in as <strong>{user.username}</strong></p>
              <div style={{display:'flex',flexDirection:'column',gap:'14px'}}>
                <div><label className="kwf-label">Current Password</label><input type="password" className="kwf-input" value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} placeholder="Your current password"/></div>
                <div><label className="kwf-label">New Password</label><input type="password" className="kwf-input" value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} placeholder="Min 6 characters"/></div>
                <div><label className="kwf-label">Confirm</label><input type="password" className="kwf-input" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} placeholder="Repeat new password"/></div>
              </div>
              {pwMsg&&<p style={{color:pwMsg.startsWith('✓')?'#065F46':'var(--rust)',fontSize:'13px',marginTop:'12px'}}>{pwMsg}</p>}
              <button onClick={()=>handlePasswordChange()} className="btn-primary" style={{width:'100%',marginTop:'18px',borderRadius:'6px'}}>Update Password</button>
            </div>

            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'22px',marginTop:'16px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',marginBottom:'4px'}}>Security Info</h2>
              <p style={{fontSize:'13px',color:'var(--bark)',marginBottom:'12px',lineHeight:1.6}}>Your data is protected with the following measures:</p>
              {['All registrations use soft-delete (data is never permanently lost)','Audit logs track all admin actions','Login attempts are rate-limited','QR tokens are cryptographically unique','Database hosted on NeonDB with automatic backups'].map(item=>(
                <div key={item} style={{display:'flex',gap:'10px',marginBottom:'8px',fontSize:'13px'}}>
                  <span style={{color:'#065F46',flexShrink:0}}>✓</span>
                  <span style={{color:'var(--bark)'}}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Approve modal */}
      {approveForm&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:100,padding:'20px'}}>
          <div style={{background:'white',padding:'26px',maxWidth:'360px',width:'100%',borderRadius:'8px',boxShadow:'0 20px 60px rgba(0,0,0,0.3)'}}>
            <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:'19px',marginBottom:'18px'}}>Create Admin Credentials</h3>
            <div style={{display:'flex',flexDirection:'column',gap:'13px',marginBottom:'18px'}}>
              <div><label className="kwf-label">Username</label><input className="kwf-input" value={approveForm.username} onChange={e=>setApproveForm(f=>f?{...f,username:e.target.value}:f)} placeholder="e.g. staff_rafi"/></div>
              <div><label className="kwf-label">Password</label><input className="kwf-input" value={approveForm.password} onChange={e=>setApproveForm(f=>f?{...f,password:e.target.value}:f)} placeholder="Set a password"/></div>
            </div>
            <div style={{display:'flex',gap:'10px'}}>
              <button onClick={()=>setApproveForm(null)} className="btn-secondary" style={{flex:1}}>Cancel</button>
              <button onClick={handleApproveRequest} className="btn-primary" style={{flex:1}}>Approve →</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          #admin-main { margin-left: 0 !important; padding: 64px 14px 24px !important; }
          aside { display: none !important; }
          #mobile-topbar { display: flex !important; }
        }
        button, a[href] { cursor: pointer !important; }
      `}</style>
    </div>
  );
}

function RegTable({regs,loadingId,expanded,setExpanded,onConfirm,onReject,foodBadge}:any) {
  return (
    <div style={{overflowX:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:'13px',minWidth:'650px'}}>
        <thead>
          <tr style={{background:'rgba(196,75,43,0.04)',borderBottom:'1px solid rgba(196,75,43,0.1)'}}>
            {['Reg ID','Attendee','Ticket','Amount','Payment','Food','Actions'].map(h=>(
              <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:600,fontSize:'11px',letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--bark)'}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regs.length===0&&<tr><td colSpan={7} style={{padding:'36px',textAlign:'center',color:'var(--bark)'}}>No registrations found</td></tr>}
          {regs.map((r:Reg)=>(
            <>
              <tr key={r.id} onClick={()=>setExpanded(expanded===r.id?null:r.id)} style={{borderBottom:'1px solid rgba(196,75,43,0.06)',cursor:'pointer',background:expanded===r.id?'rgba(196,75,43,0.02)':'white'}}>
                <td style={{padding:'11px 14px',color:'var(--rust)',fontWeight:700,fontSize:'12px'}}>{r.reg_id}</td>
                <td style={{padding:'11px 14px'}}><p style={{fontWeight:500,marginBottom:'1px'}}>{r.full_name}</p><p style={{fontSize:'11px',color:'var(--bark)'}}>{r.phone}</p></td>
                <td style={{padding:'11px 14px',fontSize:'12px',color:'var(--bark)'}}>{r.ticket_name}</td>
                <td style={{padding:'11px 14px',fontWeight:600}}>৳{r.amount_paid?.toLocaleString()}</td>
                <td style={{padding:'11px 14px'}}><span className={`badge-${r.payment_status}`}>{r.payment_status}</span></td>
                <td style={{padding:'11px 14px'}}>{foodBadge(r)||<span style={{color:'rgba(107,66,38,0.3)',fontSize:'12px'}}>—</span>}</td>
                <td style={{padding:'11px 14px'}} onClick={e=>e.stopPropagation()}>
                  {r.payment_status==='pending'&&(
                    <div style={{display:'flex',gap:'5px'}}>
                      <button onClick={()=>onConfirm(r.id)} disabled={loadingId===r.id} style={{background:'#065F46',color:'white',border:'none',padding:'5px 9px',fontSize:'11px',cursor:'pointer',borderRadius:'4px',fontWeight:600}}>✓</button>
                      <button onClick={()=>onReject(r.id)} disabled={loadingId===r.id} style={{background:'#991B1B',color:'white',border:'none',padding:'5px 8px',fontSize:'11px',cursor:'pointer',borderRadius:'4px'}}>✕</button>
                    </div>
                  )}
                  {r.payment_status==='confirmed'&&<span style={{fontSize:'11px',color:'#065F46',fontWeight:500}}>✓ Verified</span>}
                  {r.payment_status==='rejected'&&<span style={{fontSize:'11px',color:'#991B1B'}}>✕</span>}
                </td>
              </tr>
              {expanded===r.id&&(
                <tr key={`exp-${r.id}`} style={{background:'rgba(196,75,43,0.025)'}}>
                  <td colSpan={7} style={{padding:'12px 18px'}}>
                    <div style={{display:'flex',gap:'20px',flexWrap:'wrap',fontSize:'13px'}}>
                      {[['Method',r.payment_method],['Paid From',r.payment_number],['TrxID',r.transaction_id],['Email',r.email||'—'],['Food',`${r.food_served}/${r.food_total} served`],['Date',new Date(r.created_at).toLocaleString()]].map(([k,v])=>(
                        <div key={k}><span style={{color:'var(--bark)',fontSize:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>{k}</span><br/><strong>{v}</strong></div>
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
