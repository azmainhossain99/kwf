'use client';
import { useEffect, useState, useRef, Suspense } from 'react';
import { useRouter } from 'next/navigation';

interface Game { id: number; name: string; description: string; status: string; game_date: string; participant_count: string; winner_count: string; }
interface TicketAccess { ticket_type_id: number; ticket_name: string; max_games: number; }
interface Participant { id: number; reg_id: string; full_name: string; phone: string; ticket_name: string; result: string; prize_description: string; prize_distributed: boolean; scanned_at: string; }

type View = 'games' | 'scan' | 'participants' | 'settings';

export default function GamesPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [access, setAccess] = useState<TicketAccess[]>([]);
  const [view, setView] = useState<View>('games');
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newGame, setNewGame] = useState({ name: '', description: '', game_date: '' });
  const [showNewGame, setShowNewGame] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [editResult, setEditResult] = useState<{ p: Participant; prize: string } | null>(null);

  // Scanner state
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanError, setScanError] = useState('');
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (!cookie) { router.replace('/admin/login'); return; }
      setUser(JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))));
    } catch { router.replace('/admin/login'); }
  }, []);

  useEffect(() => { if (user) fetchGames(); }, [user]);
  useEffect(() => { if (selectedGame && view === 'participants') fetchParticipants(selectedGame.id); }, [selectedGame, view]);

  const fetchGames = async () => {
    const r = await fetch('/api/games');
    const d = await r.json();
    setGames(d.games || []);
    setAccess(d.access || []);
  };

  const fetchParticipants = async (gameId: number) => {
    const r = await fetch(`/api/games/participants?game_id=${gameId}`);
    const d = await r.json();
    setParticipants(d.participants || []);
  };

  const createGame = async () => {
    if (!newGame.name) return;
    setLoading(true);
    await fetch('/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newGame) });
    setNewGame({ name: '', description: '', game_date: '' });
    setShowNewGame(false);
    setLoading(false);
    fetchGames();
  };

  const updateStatus = async (gameId: number, status: string) => {
    await fetch('/api/games', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'game_status', game_id: gameId, status }) });
    fetchGames();
    if (selectedGame?.id === gameId) setSelectedGame(g => g ? { ...g, status } : g);
  };

  const updateAccess = async (ticket_type_id: number, max_games: number) => {
    await fetch('/api/games', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'ticket_access', ticket_type_id, max_games }) });
    fetchGames();
  };

  const startScanner = async () => {
    setScanning(true); setScanResult(null); setScanError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const qr = new Html5Qrcode('game-qr-reader');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (text: string) => {
          const parts = text.split('/');
          const token = parts[parts.length - 1];
          await qr.stop().catch(() => {});
          scannerRef.current = null;
          setScanning(false);
          await doScan(token);
        },
        () => {}
      );
    } catch {
      setScanError('Camera access denied');
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) { await scannerRef.current.stop().catch(() => {}); scannerRef.current = null; }
    setScanning(false);
  };

  // Two-step scan: first fetch history, then admin decides
  const [scanHistory, setScanHistory] = useState<any>(null); // ticket + game_history
  const [pendingToken, setPendingToken] = useState('');
  const [deleteGameForm, setDeleteGameForm] = useState<{game: Game; password: string} | null>(null);

  const doScan = async (token: string) => {
    if (!selectedGame) return;
    setPendingToken(token);
    // Step 1: fetch ticket info + game history (no registration yet)
    const res = await fetch(`/api/games/scan?qr_token=${token}`);
    const data = await res.json();
    if (!res.ok) { setScanError(data.error || 'Invalid QR'); setScanResult({ error: true }); return; }
    setScanHistory(data); // show history to admin
  };

  const confirmScan = async (action: 'accept' | 'reject') => {
    if (!selectedGame || !pendingToken) return;
    if (action === 'reject') {
      setScanHistory(null); setPendingToken(''); setScanResult({ rejected: true });
      return;
    }
    const res = await fetch('/api/games/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qr_token: pendingToken, game_id: selectedGame.id, action: 'accept' }),
    });
    const data = await res.json();
    setScanHistory(null); setPendingToken('');
    if (!res.ok) { setScanError(data.error); setScanResult({ error: true, ...data }); }
    else { setScanResult(data); fetchGames(); }
  };

  const deleteGame = async () => {
    if (!deleteGameForm || !user) return;
    const res = await fetch('/api/games', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game_id: deleteGameForm.game.id, username: user.username, password: deleteGameForm.password }),
    });
    const data = await res.json();
    if (!res.ok) { alert(data.error); return; }
    setDeleteGameForm(null);
    if (selectedGame?.id === deleteGameForm.game.id) setSelectedGame(null);
    fetchGames();
  };

  const removeParticipant = async (participantId: number, fullName: string) => {
    if (!confirm(`Remove ${fullName} from this game? They will regain a game slot.`)) return;
    await fetch('/api/games/participants', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participant_id: participantId }),
    });
    if (selectedGame) fetchParticipants(selectedGame.id);
    fetchGames();
  };

  const markResult = async () => {
    if (!editResult) return;
    const res = await fetch('/api/games/participants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        participant_id: editResult.p.id, 
        result: editResult.p.result, 
        prize_description: editResult.prize, 
        prize_distributed: editResult.p.prize_distributed 
      }),
    });
    if (!res.ok) { const d = await res.json(); alert(d.error); return; }
    setEditResult(null);
    // Force refresh participants list
    if (selectedGame) {
      const r = await fetch(`/api/games/participants?game_id=${selectedGame.id}`);
      const d = await r.json();
      setParticipants(d.participants || []);
    }
    fetchGames(); // update winner_count on game cards
  };

  const resultColor = (result: string) => {
    if (result === 'winner') return { bg: '#FEF9C3', color: '#854D0E', label: '🏆 Winner' };
    if (result === 'runner_up') return { bg: '#F0FDF4', color: '#166534', label: '🥈 Runner Up' };
    if (result === 'disqualified') return { bg: '#FEE2E2', color: '#991B1B', label: '❌ Disqualified' };
    return { bg: '#F1F5F9', color: '#475569', label: '🎮 Participating' };
  };

  const statusColor = (s: string) => s === 'active' ? '#065F46' : s === 'completed' ? '#6B7280' : '#92400E';
  const statusBg = (s: string) => s === 'active' ? '#D1FAE5' : s === 'completed' ? '#F3F4F6' : '#FEF3C7';

  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE6', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Top nav */}
      <div style={{ background: 'var(--dark)', padding: '0 24px', display: 'flex', alignItems: 'center', height: '52px', gap: '8px', position: 'sticky', top: 0, zIndex: 40 }}>
        <span style={{ fontFamily: "'Playfair Display', serif", color: 'var(--gold)', fontSize: '17px', marginRight: '8px' }}>🎮 KWF Games</span>
        {(['games', 'scan', 'participants', ...(user?.role === 'superadmin' ? ['settings'] : [])] as View[]).map(v => (
          <button key={v} onClick={() => setView(v)}
            style={{ background: 'none', border: 'none', color: view === v ? 'var(--gold)' : 'rgba(255,255,255,0.4)', fontSize: '13px', cursor: 'pointer', padding: '0 10px', height: '100%', borderBottom: view === v ? '2px solid var(--gold)' : '2px solid transparent', fontFamily: "'DM Sans', sans-serif", textTransform: 'capitalize' }}>
            {v === 'participants' ? (selectedGame ? `${selectedGame.name} — Participants` : 'Participants') : v}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '12px' }}>
          <a href="/admin/dashboard" style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px', textDecoration: 'none' }}>← Dashboard</a>
        </div>
      </div>

      <div style={{ padding: '28px 24px', maxWidth: '1000px', margin: '0 auto' }}>

        {/* GAMES LIST */}
        {view === 'games' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)' }}>Games</h1>
                <p style={{ color: 'var(--bark)', fontSize: '13px' }}>{games.length} game{games.length !== 1 ? 's' : ''} created</p>
              </div>
              {user?.role === 'superadmin' && <button onClick={() => setShowNewGame(true)} className="btn-primary" style={{ borderRadius: '6px' }}>+ New Game</button>}
            </div>

            {/* New game form */}
            {showNewGame && user?.role === 'superadmin' && (
              <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.12)', borderRadius: '8px', padding: '24px', marginBottom: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', marginBottom: '18px' }}>Create New Game</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                  <div style={{ gridColumn: '1/-1' }}><label className="kwf-label">Game Name *</label><input className="kwf-input" value={newGame.name} onChange={e => setNewGame(g => ({ ...g, name: e.target.value }))} placeholder="e.g. Musical Chairs Round 1" /></div>
                  <div style={{ gridColumn: '1/-1' }}><label className="kwf-label">Description</label><input className="kwf-input" value={newGame.description} onChange={e => setNewGame(g => ({ ...g, description: e.target.value }))} placeholder="Brief description of the game" /></div>
                  <div><label className="kwf-label">Date & Time (Optional)</label><input type="datetime-local" className="kwf-input" value={newGame.game_date} onChange={e => setNewGame(g => ({ ...g, game_date: e.target.value }))} /></div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setShowNewGame(false)} className="btn-secondary">Cancel</button>
                  <button onClick={createGame} className="btn-primary" disabled={loading || !newGame.name}>Create Game →</button>
                </div>
              </div>
            )}

            {/* Games grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {games.length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '48px', color: 'var(--bark)', background: 'white', borderRadius: '8px', border: '1px dashed rgba(196,75,43,0.2)' }}>
                  <div style={{ fontSize: '48px', marginBottom: '12px' }}>🎮</div>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', marginBottom: '8px' }}>No games yet</p>
                  <p style={{ fontSize: '13px', opacity: 0.7 }}>Create your first game above</p>
                </div>
              )}
              {games.map(g => (
                <div key={g.id} style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: g.status === 'active' ? 'linear-gradient(90deg, #065F46, #34D399)' : g.status === 'completed' ? '#9CA3AF' : 'linear-gradient(90deg, var(--rust), var(--gold))' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '17px', color: 'var(--dark)', flex: 1, marginRight: '8px' }}>{g.name}</h3>
                    <span style={{ background: statusBg(g.status), color: statusColor(g.status), padding: '2px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px', whiteSpace: 'nowrap' }}>{g.status}</span>
                  </div>
                  {g.description && <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '14px', lineHeight: 1.5 }}>{g.description}</p>}
                  <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', fontSize: '13px' }}>
                    <span>👥 <strong>{g.participant_count}</strong> participants</span>
                    <span>🏆 <strong>{g.winner_count}</strong> winner{parseInt(g.winner_count) !== 1 ? 's' : ''}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => { setSelectedGame(g); setView('scan'); }} style={{ background: 'var(--rust)', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>📷 Scan In</button>
                    <button onClick={() => { setSelectedGame(g); setView('participants'); }} style={{ background: 'rgba(196,75,43,0.08)', color: 'var(--rust)', border: '1px solid rgba(196,75,43,0.2)', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif" }}>👥 Participants</button>
                    {g.status === 'upcoming' && <button onClick={() => updateStatus(g.id, 'active')} style={{ background: '#065F46', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif" }}>▶ Start</button>}
                    {g.status === 'active' && <button onClick={() => updateStatus(g.id, 'completed')} style={{ background: '#6B7280', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif" }}>■ End</button>}
                    {g.status === 'completed' && <button onClick={() => { if (confirm('Reopen this game? Participants are kept.')) updateStatus(g.id, 'active'); }} style={{ background: '#92400E', color: 'white', border: 'none', padding: '7px 14px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif" }}>↺ Reopen</button>}
                    {user?.role === 'superadmin' && <button onClick={() => setDeleteGameForm({ game: g, password: '' })} style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', padding: '7px 12px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px' }}>🗑</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QR SCANNER */}
        {view === 'scan' && (
          <div style={{ maxWidth: '400px', margin: '0 auto' }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', color: 'var(--dark)', marginBottom: '4px' }}>Scan Into Game</h1>
            {selectedGame ? (
              <p style={{ color: 'var(--bark)', fontSize: '14px', marginBottom: '24px' }}>
                Game: <strong style={{ color: 'var(--rust)' }}>{selectedGame.name}</strong>
                <button onClick={() => { setSelectedGame(null); }} style={{ marginLeft: '10px', background: 'none', border: 'none', color: 'var(--rust)', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}>change</button>
              </p>
            ) : (
              <div style={{ marginBottom: '20px' }}>
                <p style={{ color: 'var(--bark)', fontSize: '14px', marginBottom: '12px' }}>Select a game first:</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {games.filter(g => g.status !== 'completed').map(g => (
                    <button key={g.id} onClick={() => setSelectedGame(g)} style={{ padding: '12px 16px', background: 'white', border: '1.5px solid rgba(196,75,43,0.15)', cursor: 'pointer', textAlign: 'left', borderRadius: '6px', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', fontWeight: 500 }}>
                      {g.name} <span style={{ fontSize: '12px', color: 'var(--bark)', fontWeight: 400 }}>· {g.participant_count} in</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 1: Scan */}
            {selectedGame && !scanning && !scanResult && !scanHistory && (
              <div>
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <div style={{ width: '140px', height: '140px', border: '2px solid rgba(196,75,43,0.2)', margin: '0 auto 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '56px', borderRadius: '12px', background: 'white' }}>🎮</div>
                  <button onClick={startScanner} className="btn-primary" style={{ width: '100%', padding: '14px', borderRadius: '6px', fontSize: '15px' }}>📷 Scan Ticket QR</button>
                </div>

                {/* Manual guest entry */}
                <ManualGuestEntry gameId={selectedGame.id} onSuccess={() => { fetchGames(); if (selectedGame) fetchParticipants(selectedGame.id); }} />
              </div>
            )}

            {scanning && (
              <div>
                <div id="game-qr-reader" style={{ width: '100%', borderRadius: '8px', overflow: 'hidden', marginBottom: '12px' }} />
                <button onClick={stopScanner} className="btn-secondary" style={{ width: '100%', borderRadius: '6px' }}>Cancel</button>
              </div>
            )}

            {/* Step 2: Show history — admin decides */}
            {scanHistory && !scanResult && (
              <div>
                <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.12)', borderRadius: '8px', padding: '20px', marginBottom: '16px' }}>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 700, marginBottom: '2px' }}>{scanHistory.registration?.full_name}</p>
                  <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '14px' }}>{scanHistory.registration?.reg_id} · {scanHistory.registration?.ticket_name} · {scanHistory.registration?.phone}</p>

                  <p style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--bark)', marginBottom: '10px' }}>
                    Game History ({scanHistory.game_history?.length || 0} game{scanHistory.game_history?.length !== 1 ? 's' : ''} joined
                    {scanHistory.recommended_max ? ` · Recommended max: ${scanHistory.recommended_max}` : ''})
                  </p>

                  {scanHistory.game_history?.length === 0 && (
                    <p style={{ fontSize: '13px', color: 'rgba(107,66,38,0.5)', fontStyle: 'italic', marginBottom: '8px' }}>No games joined yet</p>
                  )}
                  {scanHistory.game_history?.map((gh: any) => (
                    <div key={gh.participant_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(196,75,43,0.04)', borderRadius: '4px', marginBottom: '6px', fontSize: '13px' }}>
                      <span style={{ fontWeight: 500 }}>{gh.game_name}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '11px', color: 'var(--bark)' }}>{gh.result}</span>
                        <span style={{ background: gh.game_status === 'completed' ? '#F3F4F6' : '#D1FAE5', color: gh.game_status === 'completed' ? '#6B7280' : '#065F46', padding: '1px 8px', borderRadius: '99px', fontSize: '10px', fontWeight: 600 }}>{gh.game_status}</span>
                      </div>
                    </div>
                  ))}

                  {/* Check if already in this game */}
                  {scanHistory.game_history?.some((gh: any) => gh.game_id === selectedGame?.id) && (
                    <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', padding: '10px 14px', borderRadius: '6px', marginTop: '10px', fontSize: '13px', color: '#92400E' }}>
                      ⚠ Already registered in <strong>{selectedGame?.name}</strong>
                    </div>
                  )}
                </div>

                <p style={{ fontSize: '13px', color: 'var(--bark)', marginBottom: '12px', textAlign: 'center' }}>
                  Allow this attendee into <strong>{selectedGame?.name}</strong>?
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button onClick={() => confirmScan('reject')} style={{ padding: '13px', background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', borderRadius: '6px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: '14px' }}>
                    ✕ Dump / Reject
                  </button>
                  <button onClick={() => confirmScan('accept')} style={{ padding: '13px', background: '#065F46', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: '14px' }}>
                    ✓ Allow In
                  </button>
                </div>
                <button onClick={() => { setScanHistory(null); setPendingToken(''); }} style={{ width: '100%', marginTop: '10px', padding: '10px', background: 'transparent', border: '1px solid rgba(196,75,43,0.15)', color: 'var(--bark)', cursor: 'pointer', borderRadius: '6px', fontSize: '13px' }}>← Scan Again</button>
              </div>
            )}

            {scanResult && (
              <div style={{ marginTop: '16px' }}>
                <div style={{
                  padding: '20px', borderRadius: '8px', marginBottom: '16px',
                  background: scanResult.error ? '#FEF2F2' : scanResult.rejected ? '#F8FAFC' : '#F0FDF4',
                  border: `1px solid ${scanResult.error ? '#FECACA' : scanResult.rejected ? '#E2E8F0' : '#BBF7D0'}`,
                }}>
                  {scanResult.error ? (
                    <p style={{ fontWeight: 700, color: '#991B1B', fontSize: '16px' }}>⛔ {scanError}</p>
                  ) : scanResult.rejected ? (
                    <p style={{ fontWeight: 700, color: '#64748B', fontSize: '16px' }}>↩ Attendee was not registered (rejected)</p>
                  ) : (
                    <>
                      <p style={{ fontWeight: 700, color: '#065F46', fontSize: '16px', marginBottom: '8px' }}>✅ Registered Successfully!</p>
                      <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '18px', fontWeight: 700, marginBottom: '2px' }}>{scanResult.registration?.full_name}</p>
                      <p style={{ fontSize: '13px', color: '#065F46', marginBottom: '6px' }}>{scanResult.registration?.reg_id} · {scanResult.registration?.ticket_name}</p>
                      <p style={{ fontSize: '13px', color: '#065F46' }}>Total games joined: <strong>{scanResult.total_games_joined}</strong></p>
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => { setScanResult(null); setScanError(''); setScanHistory(null); setPendingToken(''); }} className="btn-primary" style={{ flex: 1, borderRadius: '6px' }}>Scan Next →</button>
                  <button onClick={() => { setSelectedGame(selectedGame); setView('participants'); }} className="btn-secondary" style={{ flex: 1, borderRadius: '6px' }}>View List</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PARTICIPANTS */}
        {view === 'participants' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)' }}>
                  {selectedGame?.name || 'Select a Game'}
                </h1>
                <p style={{ color: 'var(--bark)', fontSize: '13px' }}>{participants.length} participants · {participants.filter(p => p.result === 'winner').length} winner{participants.filter(p => p.result === 'winner').length !== 1 ? 's' : ''}</p>
              </div>
              {selectedGame && (
                <button onClick={() => { setView('scan'); }} className="btn-primary" style={{ borderRadius: '6px' }}>📷 Scan More In</button>
              )}
            </div>

            {!selectedGame && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {games.map(g => (
                  <button key={g.id} onClick={() => { setSelectedGame(g); fetchParticipants(g.id); }}
                    style={{ padding: '16px 20px', background: 'white', border: '1px solid rgba(196,75,43,0.1)', cursor: 'pointer', textAlign: 'left', borderRadius: '8px', fontFamily: "'DM Sans', sans-serif", fontSize: '14px' }}>
                    <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '16px' }}>{g.name}</span>
                    <span style={{ marginLeft: '10px', color: 'var(--bark)', fontSize: '13px' }}>{g.participant_count} participants</span>
                  </button>
                ))}
              </div>
            )}

            {selectedGame && (
              <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                {participants.length === 0 && (
                  <div style={{ padding: '48px', textAlign: 'center', color: 'var(--bark)' }}>
                    <div style={{ fontSize: '40px', marginBottom: '12px' }}>👥</div>
                    <p>No participants yet. Start scanning tickets!</p>
                  </div>
                )}
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  {participants.length > 0 && (
                    <thead>
                      <tr style={{ background: 'rgba(196,75,43,0.04)', borderBottom: '1px solid rgba(196,75,43,0.1)' }}>
                        {['#', 'Attendee', 'Ticket', 'Result', 'Prize', 'Actions'].map(h => (
                          <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontWeight: 600, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--bark)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {participants.map((p, idx) => {
                      const rc = resultColor(p.result);
                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid rgba(196,75,43,0.06)' }}>
                          <td style={{ padding: '12px 16px', color: 'var(--bark)', fontWeight: 600 }}>{idx + 1}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <p style={{ fontWeight: 600, marginBottom: '1px' }}>{p.full_name}</p>
                            <p style={{ fontSize: '11px', color: 'var(--bark)' }}>{p.reg_id} · {p.phone}</p>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--bark)' }}>{p.ticket_name}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ background: rc.bg, color: rc.color, padding: '3px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '99px' }}>{rc.label}</span>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                            {p.prize_description ? (
                              <span style={{ color: p.prize_distributed ? '#065F46' : 'var(--bark)' }}>
                                {p.prize_description} {p.prize_distributed ? '✓' : '⏳'}
                              </span>
                            ) : <span style={{ color: 'rgba(107,66,38,0.3)' }}>—</span>}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button onClick={() => setEditResult({ p, prize: p.prize_description || '' })}
                                style={{ background: 'rgba(196,75,43,0.08)', color: 'var(--rust)', border: '1px solid rgba(196,75,43,0.2)', padding: '5px 12px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px' }}>
                                Edit
                              </button>
                              <button onClick={() => removeParticipant(p.id, p.full_name)}
                                style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', padding: '5px 10px', fontSize: '12px', cursor: 'pointer', borderRadius: '4px' }}>
                                ✕ Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SETTINGS */}
        {view === 'settings' && (
          <div style={{ maxWidth: '500px' }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', color: 'var(--dark)', marginBottom: '8px' }}>Game Access Settings</h1>
            <p style={{ color: 'var(--bark)', fontSize: '14px', marginBottom: '24px' }}>Configure how many games each ticket type can access</p>
            <div style={{ background: 'white', border: '1px solid rgba(196,75,43,0.08)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              {access.map((a, idx) => (
                <div key={a.ticket_type_id} style={{ padding: '16px 20px', borderBottom: idx < access.length - 1 ? '1px solid rgba(196,75,43,0.08)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <div>
                    <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '16px', marginBottom: '2px' }}>{a.ticket_name}</p>
                    <p style={{ fontSize: '12px', color: 'var(--bark)' }}>Current: {a.max_games} game{a.max_games !== 1 ? 's' : ''}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button onClick={() => updateAccess(a.ticket_type_id, Math.max(0, a.max_games - 1))}
                      style={{ width: '34px', height: '34px', background: 'rgba(196,75,43,0.08)', border: 'none', color: 'var(--rust)', fontSize: '18px', cursor: 'pointer', borderRadius: '4px', fontWeight: 700 }}>−</button>
                    <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', fontWeight: 700, minWidth: '32px', textAlign: 'center', color: 'var(--dark)' }}>{a.max_games}</span>
                    <button onClick={() => updateAccess(a.ticket_type_id, a.max_games + 1)}
                      style={{ width: '34px', height: '34px', background: 'var(--rust)', border: 'none', color: 'white', fontSize: '18px', cursor: 'pointer', borderRadius: '4px', fontWeight: 700 }}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--bark)', marginTop: '12px', opacity: 0.7 }}>Changes apply immediately. Existing participants are not affected.</p>
          </div>
        )}
      </div>

      {/* Delete Game Modal — superadmin only */}
      {deleteGameForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ background: 'white', padding: '28px', maxWidth: '380px', width: '100%', borderRadius: '8px', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px', textAlign: 'center' }}>🗑</div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', marginBottom: '8px', textAlign: 'center' }}>Delete Game?</h3>
            <p style={{ color: 'var(--bark)', fontSize: '14px', textAlign: 'center', marginBottom: '6px' }}>
              <strong style={{ color: 'var(--rust)' }}>{deleteGameForm.game.name}</strong>
            </p>
            <p style={{ color: '#991B1B', fontSize: '13px', textAlign: 'center', marginBottom: '20px' }}>
              This will permanently delete the game and all {deleteGameForm.game.participant_count} participant records. This cannot be undone.
            </p>
            <div style={{ marginBottom: '16px' }}>
              <label className="kwf-label">Superadmin Password to Confirm</label>
              <input type="password" className="kwf-input" value={deleteGameForm.password}
                onChange={e => setDeleteGameForm(f => f ? { ...f, password: e.target.value } : f)}
                placeholder="Enter your superadmin password" />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setDeleteGameForm(null)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
              <button onClick={deleteGame} style={{ flex: 1, padding: '11px', background: '#991B1B', color: 'white', border: 'none', cursor: 'pointer', borderRadius: '4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Result Modal */}
      {editResult && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ background: 'white', padding: '28px', maxWidth: '420px', width: '100%', borderRadius: '8px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', marginBottom: '6px' }}>Edit Result</h3>
            <p style={{ color: 'var(--bark)', fontSize: '14px', marginBottom: '20px' }}>{editResult.p.full_name} · {editResult.p.reg_id}</p>

            <div style={{ marginBottom: '16px' }}>
              <label className="kwf-label">Result</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {[['participating', '🎮 Participating'], ['winner', '🏆 Winner'], ['runner_up', '🥈 Runner Up'], ['disqualified', '❌ Disqualified']].map(([val, label]) => (
                  <button key={val} onClick={() => setEditResult(r => r ? { ...r, p: { ...r.p, result: val } } : r)}
                    style={{ padding: '10px', border: editResult.p.result === val ? '2px solid var(--rust)' : '1px solid rgba(196,75,43,0.2)', background: editResult.p.result === val ? 'rgba(196,75,43,0.06)' : 'white', cursor: 'pointer', borderRadius: '6px', fontSize: '13px', fontFamily: "'DM Sans', sans-serif", fontWeight: editResult.p.result === val ? 600 : 400 }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label className="kwf-label">Prize Description</label>
              <input className="kwf-input" value={editResult.prize} onChange={e => setEditResult(r => r ? { ...r, prize: e.target.value } : r)} placeholder="e.g. Gift voucher ৳500" style={{ borderRadius: '4px' }} />
            </div>

            <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input type="checkbox" id="prize-dist" checked={editResult.p.prize_distributed} onChange={e => setEditResult(r => r ? { ...r, p: { ...r.p, prize_distributed: e.target.checked } } : r)} />
              <label htmlFor="prize-dist" style={{ fontSize: '14px', cursor: 'pointer' }}>Prize has been distributed</label>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setEditResult(null)} className="btn-secondary" style={{ flex: 1, borderRadius: '6px' }}>Cancel</button>
              <button onClick={markResult} className="btn-primary" style={{ flex: 1, borderRadius: '6px' }}>Save →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ManualGuestEntry({ gameId, onSuccess }: { gameId: number; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const submit = async () => {
    if (!name.trim()) { setMsg('Name is required'); return; }
    setLoading(true); setMsg('');
    const res = await fetch('/api/games/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game_id: gameId, guest_name: name, guest_phone: phone, notes }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setMsg(data.error); return; }
    setMsg('✓ Guest added!');
    setName(''); setPhone(''); setNotes('');
    onSuccess();
    setTimeout(() => { setMsg(''); setOpen(false); }, 1500);
  };

  if (!open) return (
    <div style={{ marginTop: '12px', textAlign: 'center' }}>
      <button onClick={() => setOpen(true)} style={{ background: 'none', border: '1px dashed rgba(196,75,43,0.3)', color: 'var(--bark)', padding: '9px 18px', fontSize: '13px', cursor: 'pointer', borderRadius: '6px', width: '100%' }}>
        + Manual Guest Entry (no ticket)
      </button>
    </div>
  );

  return (
    <div style={{ marginTop: '12px', background: 'rgba(196,75,43,0.04)', border: '1px solid rgba(196,75,43,0.15)', padding: '16px', borderRadius: '6px' }}>
      <p style={{ fontWeight: 600, fontSize: '14px', marginBottom: '12px', color: 'var(--dark)' }}>Manual Guest Entry</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
        <div>
          <label className="kwf-label">Guest Name *</label>
          <input className="kwf-input" value={name} onChange={e => setName(e.target.value)} placeholder="Full name" style={{ borderRadius: '4px' }} />
        </div>
        <div>
          <label className="kwf-label">Phone (optional)</label>
          <input className="kwf-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" style={{ borderRadius: '4px' }} />
        </div>
        <div>
          <label className="kwf-label">Note (optional)</label>
          <input className="kwf-input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. VIP guest, organizer's family" style={{ borderRadius: '4px' }} />
        </div>
      </div>
      {msg && <p style={{ color: msg.startsWith('✓') ? '#065F46' : 'var(--rust)', fontSize: '13px', marginBottom: '10px' }}>{msg}</p>}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => { setOpen(false); setMsg(''); }} className="btn-secondary" style={{ flex: 1, borderRadius: '4px', padding: '9px' }}>Cancel</button>
        <button onClick={submit} disabled={loading} className="btn-primary" style={{ flex: 1, borderRadius: '4px', padding: '9px' }}>
          {loading ? 'Adding...' : 'Add Guest →'}
        </button>
      </div>
    </div>
  );
}
