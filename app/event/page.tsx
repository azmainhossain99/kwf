'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Schedule { time: string; title: string; description: string; }
interface EventSettings { title:string; date:string; time:string; venue:string; address:string; description:string; contact_phone:string; contact_email:string; schedule: Schedule[]; }

export default function EventPage() {
  const [event, setEvent] = useState<EventSettings|null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/event').then(r=>r.json()).then(d=>{ setEvent(d.settings); setLoading(false); }).catch(()=>setLoading(false));
  }, []);

  if (loading) return <div style={{minHeight:'100vh',background:'var(--dark)',display:'flex',alignItems:'center',justifyContent:'center',color:'white'}}>Loading...</div>;

  const defaultEvent: EventSettings = {
    title:'Khaleque Winter Festival 2025', date:'', time:'', venue:'', address:'',
    description:'An evening of warmth, food & celebration.',
    contact_phone:'', contact_email:'', schedule:[],
  };
  const e = event || defaultEvent;

  return (
    <main style={{minHeight:'100vh',background:'var(--dark)',color:'white',fontFamily:"'DM Sans',sans-serif"}}>
      {/* Hero */}
      <div style={{background:'radial-gradient(ellipse at 50% 0%,rgba(212,168,83,0.12) 0%,transparent 60%)',borderBottom:'1px solid rgba(212,168,83,0.1)',padding:'60px 24px 48px',textAlign:'center',position:'relative'}}>
        <Link href="/" style={{fontSize:'12px',color:'rgba(255,255,255,0.3)',textDecoration:'none',display:'block',marginBottom:'24px'}}>← Back to Home</Link>
        <div style={{display:'inline-flex',alignItems:'center',gap:'10px',background:'rgba(212,168,83,0.1)',border:'1px solid rgba(212,168,83,0.25)',padding:'5px 16px',marginBottom:'24px',borderRadius:'99px'}}>
          <span style={{color:'var(--gold)',fontSize:'12px'}}>❄</span>
          <span style={{fontSize:'11px',letterSpacing:'0.15em',color:'var(--gold)',textTransform:'uppercase'}}>Event Information</span>
        </div>
        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'clamp(36px,7vw,72px)',fontWeight:900,lineHeight:1,marginBottom:'16px'}}>{e.title}</h1>
        {e.description && <p style={{maxWidth:'480px',margin:'0 auto 28px',color:'rgba(255,255,255,0.5)',fontSize:'15px',lineHeight:1.8}}>{e.description}</p>}

        {/* Date/Time/Venue pills */}
        <div style={{display:'flex',flexWrap:'wrap',gap:'12px',justifyContent:'center',marginTop:'8px'}}>
          {e.date && <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',padding:'10px 20px',borderRadius:'6px',fontSize:'14px'}}>
            <span style={{color:'var(--gold)',marginRight:'8px'}}>📅</span>{e.date}
          </div>}
          {e.time && <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',padding:'10px 20px',borderRadius:'6px',fontSize:'14px'}}>
            <span style={{color:'var(--gold)',marginRight:'8px'}}>🕔</span>{e.time}
          </div>}
          {e.venue && <div style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',padding:'10px 20px',borderRadius:'6px',fontSize:'14px'}}>
            <span style={{color:'var(--gold)',marginRight:'8px'}}>📍</span>{e.venue}
          </div>}
        </div>
        {e.address && <p style={{color:'rgba(255,255,255,0.3)',fontSize:'13px',marginTop:'12px'}}>{e.address}</p>}
      </div>

      <div style={{maxWidth:'720px',margin:'0 auto',padding:'48px 24px'}}>

        {/* Schedule */}
        {e.schedule && e.schedule.length > 0 && (
          <div style={{marginBottom:'48px'}}>
            <p style={{fontSize:'11px',letterSpacing:'0.18em',color:'var(--gold)',textTransform:'uppercase',marginBottom:'8px',fontWeight:600}}>Programme</p>
            <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:'28px',color:'white',marginBottom:'28px'}}>Schedule</h2>
            <div style={{position:'relative'}}>
              {/* Timeline line */}
              <div style={{position:'absolute',left:'52px',top:0,bottom:0,width:'1px',background:'linear-gradient(180deg,var(--gold),transparent)'}}/>
              <div style={{display:'flex',flexDirection:'column',gap:'0'}}>
                {e.schedule.map((seg, idx) => (
                  <div key={idx} style={{display:'flex',gap:'24px',alignItems:'flex-start',marginBottom:'28px',position:'relative'}}>
                    {/* Time */}
                    <div style={{width:'52px',flexShrink:0,textAlign:'right'}}>
                      <span style={{fontSize:'12px',color:'var(--gold)',fontWeight:600,whiteSpace:'nowrap'}}>{seg.time}</span>
                    </div>
                    {/* Dot */}
                    <div style={{width:'10px',height:'10px',borderRadius:'50%',background:'var(--gold)',flexShrink:0,marginTop:'4px',zIndex:1,boxShadow:'0 0 8px rgba(212,168,83,0.6)'}}/>
                    {/* Content */}
                    <div style={{flex:1,paddingBottom:'4px'}}>
                      <p style={{fontFamily:"'Playfair Display',serif",fontSize:'17px',fontWeight:700,color:'white',marginBottom:'4px'}}>{seg.title}</p>
                      {seg.description && <p style={{fontSize:'13px',color:'rgba(255,255,255,0.45)',lineHeight:1.6}}>{seg.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Contact */}
        {(e.contact_phone || e.contact_email) && (
          <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.08)',padding:'24px',borderRadius:'8px',marginBottom:'32px'}}>
            <p style={{fontSize:'11px',letterSpacing:'0.15em',color:'var(--gold)',textTransform:'uppercase',marginBottom:'14px',fontWeight:600}}>Contact</p>
            {e.contact_phone && <p style={{color:'rgba(255,255,255,0.6)',marginBottom:'8px',fontSize:'14px'}}>📞 {e.contact_phone}</p>}
            {e.contact_email && <p style={{color:'rgba(255,255,255,0.6)',fontSize:'14px'}}>✉ {e.contact_email}</p>}
          </div>
        )}

        {/* CTA */}
        <div style={{textAlign:'center'}}>
          <Link href="/register">
            <button className="btn-primary" style={{padding:'14px 40px',fontSize:'15px',borderRadius:'4px'}}>Get Your Ticket →</button>
          </Link>
        </div>
      </div>
    </main>
  );
}
