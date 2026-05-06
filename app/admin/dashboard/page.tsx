'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Stats { total_registrations:string; confirmed:string; pending:string; rejected:string; total_revenue:string; checked_in:string; total_food_served:string; total_food_allocated:string; }
interface Reg { id:number; reg_id:string; full_name:string; phone:string; email:string; payment_status:string; amount_paid:number; ticket_name:string; created_at:string; payment_method:string; transaction_id:string; payment_number:string; food_total:number; food_served:number; }
interface AdminRequest { id:number; full_name:string; email:string; reason:string; status:string; created_at:string; }
interface AdminUser { id:number; username:string; role:string; is_approved:boolean; created_at:string; }

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{username:string;role:string}|null>(null);
  const [stats, setStats] = useState<Stats|null>(null);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingId, setLoadingId] = useState<number|null>(null);
  const [expanded, setExpanded] = useState<number|null>(null);
  const [view, setView] = useState<'dashboard'|'registrations'|'requests'|'settings'>('dashboard');
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [approveForm, setApproveForm] = useState<{id:number;username:string;password:string}|null>(null);
  const [pwForm, setPwForm] = useState({current:'',newPw:'',confirm:'',targetUser:''});
  const [pwMsg, setPwMsg] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      const val = cookie.split('=').slice(1).join('=');
      setUser(JSON.parse(decodeURIComponent(val)));
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) { fetchStats(); fetchRegs(); } }, [user]);
  useEffect(() => { if (view === 'requests' && user) { fetchRequests(); fetchAdminUsers(); } }, [view]);
  useEffect(() => { if (view === 'registrations') fetchRegs(); }, [filterStatus, search]);

  const fetchStats = async () => { const r = await fetch('/api/admin/stats'); const d = await r.json(); setStats(d.totals); };
  const fetchRegs = async () => {
    const p = new URLSearchParams();
    if (filterStatus !== 'all') p.set('status', filterStatus);
    if (search) p.set('search', search);
    const r = await fetch('/api/registrations?' + p);
    const d = await r.json(); setRegs(d.registrations || []);
  };
  const fetchRequests = async () => { const r = await fetch('/api/admin/requests'); const d = await r.json(); setRequests(d.requests || []); };
  const fetchAdminUsers = async () => {
    try {
      const r = await fetch('/api/admin/users');
      const d = await r.json(); setAdminUsers(d.users || []);
    } catch {}
  };

  const handleConfirm = async (id:number) => {
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({action:'confirm', confirmed_by: user?.username}) });
    setLoadingId(null); fetchRegs(); fetchStats();
  };
  const handleReject = async (id:number) => {
    if (!confirm('Reject this registration?')) return;
    setLoadingId(id);
    await fetch(`/api/registrations/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({action:'reject'}) });
    setLoadingId(null); fetchRegs(); fetchStats();
  };
  const handleApproveRequest = async () => {
    if (!approveForm) return;
    await fetch('/api/admin/requests', { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id:approveForm.id, action:'approve', username:approveForm.username, password:approveForm.password}) });
    setApproveForm(null); fetchRequests(); fetchAdminUsers();
  };
  const handleRejectRequest = async (id:number) => {
    await fetch('/api/admin/requests', { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id, action:'reject'}) });
    fetchRequests();
  };
  const handlePasswordChange = async (targetUser?:string) => {
    setPwMsg('');
    if (pwForm.newPw !== pwForm.confirm) { setPwMsg('New passwords do not match'); return; }
    if (pwForm.newPw.length < 6) { setPwMsg('Password must be at least 6 characters'); return; }
    const res = await fetch('/api/admin/change-password', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ username: user?.username, current_password: pwForm.current, new_password: pwForm.newPw, target_username: targetUser || user?.username, role: user?.role })
    });
    const d = await res.json();
    if (!res.ok) { setPwMsg(d.error); return; }
    setPwMsg('✓ Password changed successfully!');
    setPwForm({current:'',newPw:'',confirm:'',targetUser:''});
  };
  const exportCSV = () => {
    const h = ['Reg ID','Name','Phone','Email','Ticket','Amount','Status','Method','TrxID','Food Total','Food Served','Registered'];
    const rows = regs.map(r => [r.reg_id,r.full_name,r.phone,r.email||'',r.ticket_name,r.amount_paid,r.payment_status,r.payment_method,r.transaction_id,r.food_total,r.food_served,new Date(r.created_at).toLocaleString()]);
    const csv = [h,...rows].map(r=>r.map(c=>`"${c}"`).join(',')).join('\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'})); link.download=`kwf-${Date.now()}.csv`; link.click();
  };
  const logout = () => { document.cookie='kwf_admin=; max-age=0; path=/'; router.replace('/admin/login'); };

  const foodBadge = (r:Reg) => {
    if (r.payment_status !== 'confirmed') return null;
    if (r.food_served === 0) return <span style={{background:'#DBEAFE',color:'#1E40AF',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>Not Served</span>;
    if (r.food_served < r.food_total) return <span style={{background:'#FEF3C7',color:'#92400E',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>Partial {r.food_served}/{r.food_total}</span>;
    return <span style={{background:'#D1FAE5',color:'#065F46',padding:'2px 8px',fontSize:'11px',fontWeight:600,borderRadius:'99px'}}>✓ Served</span>;
  };

  if (!user) return <div style={{minHeight:'100vh',background:'var(--dark)',display:'flex',alignItems:'center',justifyContent:'center',color:'white'}}>Loading...</div>;

  const navItems = [
    {key:'dashboard',label:'Dashboard',icon:'📊'},
    {key:'registrations',label:'Registrations',icon:'🎫'},
    ...(user.role==='superadmin'?[{key:'requests',label:'Access Requests',icon:'🔐',badge:requests.filter(r=>r.status==='pending').length}]:[]),
    {key:'settings',label:'Settings',icon:'⚙️'},
  ];

  const externalNav = [
    {href:'/admin/games',label:'🎮 Games Manager'},
    {href:'/scanner',label:'📷 Food Scanner',target:'_blank'},
  ];

  const statCards = stats ? [
    {label:'Total Registrations',value:stats.total_registrations,icon:'🎫',color:'#C44B2B',bg:'rgba(196,75,43,0.08)'},
    {label:'Confirmed',value:stats.confirmed,icon:'✅',color:'#065F46',bg:'rgba(6,95,70,0.08)'},
    {label:'Pending',value:stats.pending,icon:'⏳',color:'#92400E',bg:'rgba(146,64,14,0.08)'},
    {label:'Total Revenue',value:`৳${parseInt(stats.total_revenue).toLocaleString()}`,icon:'💰',color:'var(--rust)',bg:'rgba(196,75,43,0.06)'},
    {label:'Checked In',value:stats.checked_in,icon:'📱',color:'var(--pine)',bg:'rgba(45,74,45,0.08)'},
    {label:'Food Served',value:`${stats.total_food_served}/${stats.total_food_allocated}`,icon:'🍽',color:'var(--bark)',bg:'rgba(107,66,38,0.08)'},
  ] : [];

  return (
    <div style={{display:'flex',minHeight:'100vh',fontFamily:"'DM Sans',sans-serif",background:'#F4EFE6'}}>

      {/* Sidebar */}
      <aside style={{
        width:'240px', background:'var(--dark)', display:'flex', flexDirection:'column',
        position:'fixed', top:0, left:0, height:'100vh', zIndex:50,
        transform: sidebarOpen ? 'translateX(0)' : undefined,
        transition:'transform 0.3s ease',
        boxShadow:'4px 0 24px rgba(0,0,0,0.3)',
      }} className="hide-mobile">
        {/* Logo */}
        <div style={{padding:'28px 24px 24px',borderBottom:'1px solid rgba(255,255,255,0.06)'}}>
          <p style={{fontSize:'10px',letterSpacing:'0.2em',color:'var(--gold)',textTransform:'uppercase',marginBottom:'4px',opacity:0.7}}>Admin Panel</p>
          <h2 style={{fontFamily:"'Playfair Display',serif",color:'white',fontSize:'20px',lineHeight:1.2}}>Khaleque<br/><span style={{color:'var(--gold)',fontStyle:'italic',fontWeight:400,fontSize:'16px'}}>Winter Festival</span></h2>
        </div>

        {/* Nav */}
        <nav style={{flex:1,padding:'16px 12px',display:'flex',flexDirection:'column',gap:'4px'}}>
          {navItems.map(n => (
            <button key={n.key} onClick={()=>setView(n.key as any)} style={{
              display:'flex',alignItems:'center',gap:'12px',padding:'11px 14px',
              background:view===n.key?'rgba(196,75,43,0.15)':'transparent',
              border:view===n.key?'1px solid rgba(196,75,43,0.25)':'1px solid transparent',
              color:view===n.key?'white':'rgba(255,255,255,0.5)',
              borderRadius:'6px',cursor:'pointer',textAlign:'left',
              fontFamily:"'DM Sans',sans-serif",fontSize:'14px',transition:'all 0.15s',
              width:'100%',
            }}>
              <span style={{fontSize:'16px'}}>{n.icon}</span>
              <span style={{flex:1}}>{n.label}</span>
              {(n as any).badge > 0 && <span style={{background:'var(--rust)',color:'white',fontSize:'10px',fontWeight:700,padding:'1px 6px',borderRadius:'99px'}}>{(n as any).badge}</span>}
            </button>
          ))}
        </nav>

        {/* External links */}
        <div style={{padding:'0 12px 8px',display:'flex',flexDirection:'column',gap:'4px'}}>
          <p style={{fontSize:'10px',color:'rgba(255,255,255,0.2)',letterSpacing:'0.1em',textTransform:'uppercase',padding:'4px 14px',marginBottom:'2px'}}>Tools</p>
          {externalNav.map(n=>(
            <a key={n.href} href={n.href} target={(n as any).target} style={{display:'flex',alignItems:'center',gap:'10px',padding:'9px 14px',color:'rgba(255,255,255,0.4)',fontSize:'13px',textDecoration:'none',borderRadius:'6px',border:'1px solid transparent',transition:'all 0.15s'}}>
              {n.label}
            </a>
          ))}
        </div>

        {/* User + logout */}
        <div style={{padding:'16px',borderTop:'1px solid rgba(255,255,255,0.06)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'12px'}}>
            <div style={{width:'32px',height:'32px',borderRadius:'50%',background:'rgba(212,168,83,0.2)',border:'1px solid rgba(212,168,83,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'14px'}}>
              {user.username[0].toUpperCase()}
            </div>
            <div>
              <p style={{color:'white',fontSize:'13px',fontWeight:500}}>{user.username}</p>
              <p style={{color:'var(--gold)',fontSize:'10px',textTransform:'uppercase',letterSpacing:'0.08em'}}>{user.role}</p>
            </div>
          </div>
          <button onClick={logout} style={{width:'100%',padding:'8px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',color:'rgba(255,255,255,0.4)',fontSize:'12px',cursor:'pointer',borderRadius:'4px',fontFamily:"'DM Sans',sans-serif"}}>Sign Out</button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div style={{display:'none',position:'fixed',top:0,left:0,right:0,height:'52px',background:'var(--dark)',zIndex:49,alignItems:'center',padding:'0 16px',gap:'12px'}} className="show-mobile" id="mobile-topbar">
        <span style={{fontFamily:"'Playfair Display',serif",color:'var(--gold)',fontSize:'16px',flex:1}}>KWF Admin</span>
        <div style={{display:'flex',gap:'8px'}}>
          {navItems.map(n=>(
            <button key={n.key} onClick={()=>setView(n.key as any)} style={{background:view===n.key?'rgba(196,75,43,0.2)':'transparent',border:'none',color:view===n.key?'var(--gold)':'rgba(255,255,255,0.4)',padding:'6px 8px',cursor:'pointer',fontSize:'18px',borderRadius:'4px'}}>{n.icon}</button>
          ))}
          <button onClick={logout} style={{background:'transparent',border:'none',color:'rgba(255,255,255,0.3)',padding:'6px',cursor:'pointer',fontSize:'14px'}}>↪</button>
        </div>
      </div>

      {/* Main content */}
      <main style={{marginLeft:'240px',flex:1,padding:'32px',minHeight:'100vh'}} id="admin-main">

        {/* DASHBOARD */}
        {view==='dashboard' && (
          <div className="page-enter">
            <div style={{marginBottom:'28px'}}>
              <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'28px',color:'var(--dark)',marginBottom:'4px'}}>Dashboard</h1>
              <p style={{color:'var(--bark)',fontSize:'14px'}}>Welcome back, {user.username}</p>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:'14px',marginBottom:'32px'}}>
              {statCards.map(s=>(
                <div key={s.label} style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',padding:'20px',borderRadius:'8px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'12px'}}>
                    <div style={{width:'36px',height:'36px',borderRadius:'8px',background:s.bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'18px'}}>{s.icon}</div>
                  </div>
                  <p style={{fontFamily:"'Playfair Display',serif",fontSize:'26px',fontWeight:700,color:s.color,marginBottom:'4px'}}>{s.value}</p>
                  <p style={{fontSize:'12px',color:'var(--bark)',letterSpacing:'0.02em'}}>{s.label}</p>
                </div>
              ))}
            </div>

            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'18px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',color:'var(--dark)'}}>Recent Registrations</h2>
                <button onClick={()=>setView('registrations')} style={{fontSize:'12px',color:'var(--rust)',background:'none',border:'none',cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}>View all →</button>
              </div>
              <RegTable regs={regs.slice(0,8)} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodBadge={foodBadge} />
            </div>
          </div>
        )}

        {/* REGISTRATIONS */}
        {view==='registrations' && (
          <div className="page-enter">
            <div style={{marginBottom:'24px',display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'16px'}}>
              <div>
                <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'28px',color:'var(--dark)',marginBottom:'4px'}}>Registrations</h1>
                <p style={{color:'var(--bark)',fontSize:'14px'}}>{regs.length} entries shown</p>
              </div>
              <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                <input className="kwf-input" style={{width:'200px',borderRadius:'6px'}} placeholder="Search name, phone, ID..." value={search} onChange={e=>setSearch(e.target.value)} />
                <select className="kwf-input" style={{width:'auto',borderRadius:'6px'}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button onClick={exportCSV} style={{background:'var(--pine)',color:'white',border:'none',padding:'10px 18px',fontSize:'13px',cursor:'pointer',borderRadius:'6px',fontFamily:"'DM Sans',sans-serif",fontWeight:500}}>⬇ Export CSV</button>
              </div>
            </div>
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <RegTable regs={regs} loadingId={loadingId} expanded={expanded} setExpanded={setExpanded} onConfirm={handleConfirm} onReject={handleReject} foodBadge={foodBadge} />
            </div>
          </div>
        )}

        {/* REQUESTS — superadmin */}
        {view==='requests' && (
          <div className="page-enter">
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'28px',color:'var(--dark)',marginBottom:'24px'}}>Access Management</h1>

            {/* Admin users list */}
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',marginBottom:'24px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'16px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)'}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',color:'var(--dark)'}}>Admin Users</h2></div>
              <div style={{overflowX:'auto'}}>
                <table className="kwf-table">
                  <thead><tr><th>Username</th><th>Role</th><th>Joined</th><th>Action</th></tr></thead>
                  <tbody>
                    {adminUsers.map(u=>(
                      <tr key={u.id}>
                        <td style={{fontWeight:600}}>{u.username}</td>
                        <td><span style={{background:u.role==='superadmin'?'rgba(212,168,83,0.15)':'rgba(196,75,43,0.08)',color:u.role==='superadmin'?'var(--bark)':'var(--rust)',padding:'2px 10px',fontSize:'11px',fontWeight:600,borderRadius:'99px',textTransform:'uppercase'}}>{u.role}</span></td>
                        <td style={{color:'var(--bark)',fontSize:'12px'}}>{new Date(u.created_at).toLocaleDateString()}</td>
                        <td><button onClick={()=>setPwForm(f=>({...f,targetUser:u.username}))} style={{background:'none',border:'1px solid rgba(196,75,43,0.2)',color:'var(--rust)',padding:'5px 12px',fontSize:'12px',cursor:'pointer',borderRadius:'4px'}}>Reset Password</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Password reset modal for target user */}
            {pwForm.targetUser && (
              <div style={{background:'white',border:'1px solid rgba(196,75,43,0.12)',borderRadius:'8px',padding:'24px',marginBottom:'24px',boxShadow:'0 4px 20px rgba(0,0,0,0.08)'}}>
                <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',marginBottom:'16px'}}>Reset Password for: <strong style={{color:'var(--rust)'}}>{pwForm.targetUser}</strong></h3>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'12px',marginBottom:'16px'}}>
                  <div><label className="kwf-label">Your Password</label><input type="password" className="kwf-input" value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} placeholder="Your superadmin password" /></div>
                  <div><label className="kwf-label">New Password</label><input type="password" className="kwf-input" value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} placeholder="New password" /></div>
                  <div><label className="kwf-label">Confirm</label><input type="password" className="kwf-input" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} placeholder="Confirm" /></div>
                </div>
                {pwMsg && <p style={{color:pwMsg.startsWith('✓')?'#065F46':'var(--rust)',fontSize:'13px',marginBottom:'12px'}}>{pwMsg}</p>}
                <div style={{display:'flex',gap:'10px'}}>
                  <button onClick={()=>{setPwForm({current:'',newPw:'',confirm:'',targetUser:''});setPwMsg('');}} className="btn-secondary">Cancel</button>
                  <button onClick={()=>handlePasswordChange(pwForm.targetUser)} className="btn-primary">Reset Password</button>
                </div>
              </div>
            )}

            {/* Pending requests */}
            <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',overflow:'hidden',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              <div style={{padding:'16px 20px',borderBottom:'1px solid rgba(196,75,43,0.08)'}}><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'18px',color:'var(--dark)'}}>Access Requests</h2></div>
              {requests.length===0 && <p style={{padding:'32px',textAlign:'center',color:'var(--bark)',fontSize:'14px'}}>No requests yet</p>}
              {requests.map(r=>(
                <div key={r.id} style={{padding:'18px 20px',borderBottom:'1px solid rgba(196,75,43,0.06)',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
                  <div>
                    <p style={{fontWeight:600,marginBottom:'2px'}}>{r.full_name} <span style={{fontWeight:400,color:'var(--bark)',fontSize:'13px'}}>· {r.email}</span></p>
                    {r.reason && <p style={{fontSize:'13px',color:'var(--bark)',fontStyle:'italic',marginBottom:'4px'}}>"{r.reason}"</p>}
                    <p style={{fontSize:'11px',color:'rgba(107,66,38,0.5)'}}>{new Date(r.created_at).toLocaleString()}</p>
                  </div>
                  <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                    {r.status==='pending' ? (
                      <>
                        <button onClick={()=>setApproveForm({id:r.id,username:'',password:''})} style={{background:'#065F46',color:'white',border:'none',padding:'8px 16px',fontSize:'13px',cursor:'pointer',borderRadius:'4px',fontFamily:"'DM Sans',sans-serif"}}>✓ Approve</button>
                        <button onClick={()=>handleRejectRequest(r.id)} style={{background:'#991B1B',color:'white',border:'none',padding:'8px 12px',fontSize:'13px',cursor:'pointer',borderRadius:'4px'}}>✕</button>
                      </>
                    ) : (
                      <span className={`badge-${r.status==='approved'?'confirmed':'rejected'}`}>{r.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {view==='settings' && (
          <div className="page-enter">
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'28px',color:'var(--dark)',marginBottom:'24px'}}>Settings</h1>
            <div style={{maxWidth:'480px'}}>
              <div style={{background:'white',border:'1px solid rgba(196,75,43,0.08)',borderRadius:'8px',padding:'24px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'20px',marginBottom:'6px',color:'var(--dark)'}}>Change Your Password</h2>
                <p style={{fontSize:'13px',color:'var(--bark)',marginBottom:'20px'}}>Logged in as <strong>{user.username}</strong></p>
                <div style={{display:'flex',flexDirection:'column',gap:'14px'}}>
                  <div><label className="kwf-label">Current Password</label><input type="password" className="kwf-input" value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} placeholder="Your current password" /></div>
                  <div><label className="kwf-label">New Password</label><input type="password" className="kwf-input" value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} placeholder="New password (min 6 chars)" /></div>
                  <div><label className="kwf-label">Confirm New Password</label><input type="password" className="kwf-input" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} placeholder="Repeat new password" /></div>
                </div>
                {pwMsg && <p style={{color:pwMsg.startsWith('✓')?'#065F46':'var(--rust)',fontSize:'13px',marginTop:'12px'}}>{pwMsg}</p>}
                <button onClick={()=>handlePasswordChange()} className="btn-primary" style={{width:'100%',marginTop:'20px'}}>Update Password</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Approve modal */}
      {approveForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:100,padding:'20px'}}>
          <div style={{background:'white',padding:'28px',maxWidth:'380px',width:'100%',borderRadius:'8px',boxShadow:'0 20px 60px rgba(0,0,0,0.3)'}}>
            <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:'20px',marginBottom:'20px'}}>Create Admin Credentials</h3>
            <div style={{display:'flex',flexDirection:'column',gap:'14px',marginBottom:'20px'}}>
              <div><label className="kwf-label">Username</label><input className="kwf-input" value={approveForm.username} onChange={e=>setApproveForm(f=>f?{...f,username:e.target.value}:f)} placeholder="e.g. staff_rafi" /></div>
              <div><label className="kwf-label">Password</label><input className="kwf-input" value={approveForm.password} onChange={e=>setApproveForm(f=>f?{...f,password:e.target.value}:f)} placeholder="Set a password for them" /></div>
            </div>
            <div style={{display:'flex',gap:'10px'}}>
              <button onClick={()=>setApproveForm(null)} className="btn-secondary" style={{flex:1}}>Cancel</button>
              <button onClick={handleApproveRequest} className="btn-primary" style={{flex:1}}>Approve →</button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile responsive styles */}
      <style>{`
        @media (max-width: 768px) {
          #admin-main { margin-left: 0 !important; padding: 70px 14px 24px !important; }
          aside { display: none !important; }
          #mobile-topbar { display: flex !important; }
          .hide-desktop { display: block !important; }
        }
      `}</style>
    </div>
  );
}

function RegTable({regs,loadingId,expanded,setExpanded,onConfirm,onReject,foodBadge}:any) {
  return (
    <div style={{overflowX:'auto'}}>
      <table className="kwf-table" style={{minWidth:'700px'}}>
        <thead>
          <tr>
            <th>Reg ID</th><th>Attendee</th><th>Ticket</th><th>Amount</th><th>Payment</th><th>Food</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {regs.length===0 && <tr><td colSpan={7} style={{padding:'40px',textAlign:'center',color:'var(--bark)'}}>No registrations found</td></tr>}
          {regs.map((r:Reg)=>(
            <>
              <tr key={r.id} onClick={()=>setExpanded(expanded===r.id?null:r.id)} style={{cursor:'pointer'}}>
                <td><span style={{fontWeight:700,color:'var(--rust)',fontSize:'12px'}}>{r.reg_id}</span></td>
                <td><p style={{fontWeight:500,marginBottom:'1px'}}>{r.full_name}</p><p style={{fontSize:'11px',color:'var(--bark)'}}>{r.phone}</p></td>
                <td style={{fontSize:'12px'}}>{r.ticket_name}</td>
                <td style={{fontWeight:600}}>৳{r.amount_paid.toLocaleString()}</td>
                <td><span className={`badge-${r.payment_status}`}>{r.payment_status}</span></td>
                <td>{foodBadge(r)||<span style={{color:'rgba(107,66,38,0.3)',fontSize:'12px'}}>—</span>}</td>
                <td onClick={e=>e.stopPropagation()}>
                  {r.payment_status==='pending' && (
                    <div style={{display:'flex',gap:'6px'}}>
                      <button onClick={()=>onConfirm(r.id)} disabled={loadingId===r.id} style={{background:'#065F46',color:'white',border:'none',padding:'5px 10px',fontSize:'11px',cursor:'pointer',borderRadius:'4px',fontWeight:600}}>✓ Confirm</button>
                      <button onClick={()=>onReject(r.id)} disabled={loadingId===r.id} style={{background:'#991B1B',color:'white',border:'none',padding:'5px 8px',fontSize:'11px',cursor:'pointer',borderRadius:'4px'}}>✕</button>
                    </div>
                  )}
                  {r.payment_status==='confirmed' && <span style={{fontSize:'12px',color:'#065F46',fontWeight:500}}>✓ Verified</span>}
                  {r.payment_status==='rejected' && <span style={{fontSize:'12px',color:'#991B1B'}}>✕ Rejected</span>}
                </td>
              </tr>
              {expanded===r.id && (
                <tr key={`exp-${r.id}`} style={{background:'rgba(196,75,43,0.025)'}}>
                  <td colSpan={7} style={{padding:'14px 20px'}}>
                    <div style={{display:'flex',gap:'24px',flexWrap:'wrap',fontSize:'13px'}}>
                      {[['Method',r.payment_method],['Paid From',r.payment_number],['TrxID',r.transaction_id],['Email',r.email||'—'],['Food',`${r.food_served}/${r.food_total} served`],['Date',new Date(r.created_at).toLocaleString()]].map(([k,v])=>(
                        <div key={k}><span style={{color:'var(--bark)',fontSize:'11px',textTransform:'uppercase',letterSpacing:'0.05em'}}>{k}</span><br/><strong>{v}</strong></div>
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
