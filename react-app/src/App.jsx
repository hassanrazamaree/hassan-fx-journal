import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  LayoutDashboard, NotebookPen, ShieldCheck, Newspaper, Database, Turtle, Moon, Sunrise,
  Compass, Globe, Crown, Trophy, Target, TrendingUp, TrendingDown, Gem, Camera, Download,
  Upload, Trash2, CalendarDays, Clock, Coins, Landmark, PoundSterling, Star, X, Menu,
  ChevronLeft, ChevronRight, Check, Ban, FileSpreadsheet, Lightbulb, ListChecks,
} from 'lucide-react';
import {
  STRATS, SESSIONS, PAIRS, RESULTS, CRT_PURGE, CRT_KEYLEVELS, CRT_CHECKS,
  loadEntries, saveEntries, isWin, isLoss, calcRR, entryRR, entryRR1, rrText,
  statOf, qualityOf, pktNow, pktToday, periods, discNormalize,
} from './data.js';

const STRAT_ICONS = { crt: Turtle, midnight: Moon, morning: Sunrise, msfib: Compass, asiafvg: Globe };
const NAV = [
  ['overview', 'Overview', LayoutDashboard, '#d9a94a'],
  ['journal', 'Journal', NotebookPen, '#9a86c8'],
  ['discipline', 'Discipline Test', ShieldCheck, '#5fbf8f'],
  ['news', 'News Calendar', Newspaper, '#c97b8a'],
  ['backup', 'Backup & Export', Database, '#6fa8c9'],
];

function useAllData(refreshKey) {
  return useMemo(() => STRATS.map((s) => {
    const arr = loadEntries(s.key);
    return { ...s, arr, ...statOf(arr), quality: qualityOf(s, arr) };
  }), [refreshKey]);
}
function allEntries(data) {
  const all = [];
  data.forEach((d) => d.arr.forEach((e) => all.push({ ...e, _strat: d })));
  return all;
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [stratId, setStratId] = useState(null);
  const [compact, setCompact] = useState(() => { try { return localStorage.getItem('hassanfx_compact_nav') === '1'; } catch { return false; } });
  const [drawer, setDrawer] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lightbox, setLightbox] = useState('');
  const [toast, setToast] = useState('');
  const data = useAllData(refreshKey);
  const refresh = () => setRefreshKey((k) => k + 1);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2600); };

  const go = (p) => { setPage(p); setStratId(null); setDrawer(false); window.scrollTo(0, 0); };
  const openStrat = (id) => { setPage('journal'); setStratId(id); setDrawer(false); window.scrollTo(0, 0); };
  const toggleCompact = () => {
    const on = !compact; setCompact(on);
    try { localStorage.setItem('hassanfx_compact_nav', on ? '1' : '0'); } catch {}
  };

  return (
    <div className={'shell' + (compact ? ' compact' : '') + (drawer ? ' drawer-open' : '')}>
      <aside className="side">
        <div className="logo-row">
          <div className="logo-wrap">
            <div className="logo">Hassan<b>FX</b></div>
            <div className="logo-sub">Trading Journal</div>
          </div>
          <button className="compact-btn" onClick={toggleCompact}
            title={compact ? 'Navigation poori karo' : 'Navigation compact karo'}>
            {compact ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <nav className="nav">
          {NAV.map(([id, label, Icon, color]) => (
            <button key={id} title={label} style={{ '--c': color }}
              className={page === id ? 'active' : ''} onClick={() => go(id)}>
              <span className="nav-ico"><Icon size={18} /></span>
              <span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>
        <ClockBox />
      </aside>
      <div className="mob-top">
        <button className="burger" aria-label="Navigation kholo" onClick={() => setDrawer(!drawer)}><Menu size={20} /></button>
        <div className="mob-logo">Hassan<b>FX</b><small>Trading Journal</small></div>
      </div>
      <div className="drawer-overlay" onClick={() => setDrawer(false)} />
      <main className="main">
        {page === 'overview' && <Overview data={data} openStrat={openStrat} setLightbox={setLightbox} />}
        {page === 'journal' && !stratId && <JournalHub data={data} openStrat={openStrat} />}
        {page === 'journal' && stratId && (
          <StrategyPage strat={data.find((d) => d.id === stratId)} back={() => setStratId(null)}
            refresh={refresh} setLightbox={setLightbox} showToast={showToast} />
        )}
        {page === 'discipline' && <Discipline data={data} openStrat={openStrat} showToast={showToast} />}
        {page === 'news' && <News />}
        {page === 'backup' && <Backup data={data} showToast={showToast} />}
      </main>
      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox('')}>
          <button className="lightbox-x"><X size={24} /></button>
          <img src={lightbox} alt="Setup screenshot" />
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function ClockBox() {
  const [now, setNow] = useState(pktNow());
  useEffect(() => { const t = setInterval(() => setNow(pktNow()), 20000); return () => clearInterval(t); }, []);
  let h = now.getUTCHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  const m = String(now.getUTCMinutes()).padStart(2, '0');
  return (
    <div className="clock">
      <b>{h}:{m} {ap} PKT</b>
      <span>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</span>
    </div>
  );
}

/* ── Chhote shared hisse ─────────────────────────────── */
function StratIcon({ id, size = 20 }) {
  const Icon = STRAT_ICONS[id] || Target;
  return <Icon size={size} />;
}
function Progress100({ trades, color }) {
  return (
    <div className="prog">
      <div className="prog-head"><span><Target size={13} /> 100 Trades Testing</span><b>{trades} / 100</b></div>
      <div className="prog-bar"><div style={{ width: Math.min(100, trades) + '%', background: color }} /></div>
    </div>
  );
}
function MiniBars({ arr, color }) {
  const last = arr.slice(-14);
  if (!last.length) return <svg viewBox="0 0 130 44" width="100%" height="44"><text x="4" y="26" fill="#7d8aa5" fontSize="10">No setups yet</text></svg>;
  return (
    <svg viewBox="0 0 130 44" width="100%" height="44">
      {last.map((e, i) => {
        const up = isWin(e), dn = isLoss(e), bh = up ? 34 : dn ? 16 : 24;
        return <rect key={i} x={i * 9 + 2} y={40 - bh} width="5.5" height={bh} rx="1.6"
          fill={up ? color : dn ? '#c97b8a' : '#64779c'} opacity=".9" />;
      })}
    </svg>
  );
}
function Spark({ vals, color }) {
  const max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => `${(i * (100 / Math.max(1, vals.length - 1))).toFixed(1)},${(26 - (v / max) * 22).toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" width="100%" height="30" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
function StratCard({ d, crownsWon, onClick, button }) {
  return (
    <div className="card" style={{ '--c': d.color }} onClick={onClick} title="Journal kholo">
      {crownsWon && crownsWon.length > 0 && <div className="crown"><Crown size={20} /></div>}
      <div className="card-name"><span className="ico-box" style={{ '--c': d.color }}><StratIcon id={d.id} size={18} /></span>{d.name}</div>
      <span className="badge">{d.setups} setups</span>
      <span className="badge">{d.trades} trades</span>
      {crownsWon && crownsWon.map((p) => (
        <span key={p.id} className="badge badge-gold"><Crown size={12} /> {p.label} Best</span>
      ))}
      <div className="card-wr">{d.wr == null ? '—' : d.wr + '%'}</div>
      <div className="card-sub">Win Rate · <Star size={11} /> Quality {d.quality}</div>
      <div className="bar"><div style={{ width: (d.wr || 0) + '%', background: d.color }} /></div>
      <MiniBars arr={d.arr} color={d.color} />
      <Progress100 trades={d.trades} color={d.color} />
      <div className="card-foot">
        <span>Wins<b className="green">{d.wins}</b></span>
        <span>Losses<b className="red">{d.losses}</b></span>
        <span>Avg RR<b className="gold">{rrText(d.avgRR)}</b></span>
        <span>Setups<b>{d.setups}</b></span>
      </div>
      {button && <button className="btn btn-gold open-btn">Setup Kholo →</button>}
    </div>
  );
}

/* ── Overview ────────────────────────────────────────── */
function Overview({ data, openStrat, setLightbox }) {
  const P = periods();
  const withPer = data.map((d) => {
    const per = {};
    P.list.forEach((p) => { per[p.id] = statOf(d.arr.filter((e) => e.date && e.date >= p.from && e.date <= P.today)); });
    return { ...d, per };
  });
  const crowns = {};
  P.list.forEach((p) => {
    const max = Math.max(...withPer.map((d) => d.per[p.id].wins));
    if (max <= 0) { crowns[p.id] = []; return; }
    const top = withPer.filter((d) => d.per[p.id].wins === max);
    const bw = Math.max(...top.map((d) => d.per[p.id].wrFrac));
    crowns[p.id] = top.filter((d) => d.per[p.id].wrFrac === bw).map((d) => d.key);
  });
  const tot = data.reduce((a, d) => ({
    setups: a.setups + d.setups, trades: a.trades + d.trades,
    wins: a.wins + d.wins, losses: a.losses + d.losses,
  }), { setups: 0, trades: 0, wins: 0, losses: 0 });
  const closed = tot.wins + tot.losses;
  const totWr = closed ? Math.round((tot.wins / closed) * 100) : null;
  const all = allEntries(data);
  const byDay = {};
  all.forEach((e) => { if (e.date) byDay[e.date] = (byDay[e.date] || 0) + 1; });
  let days = Object.keys(byDay).sort().slice(-14).map((d) => byDay[d]);
  if (days.length < 2) days = [0, tot.setups];

  const kpis = [
    { l: 'Total Setups', v: tot.setups, c: '#9a86c8', Icon: Target, s: days, d: '5 strategies ke sab setups' },
    { l: 'Total Trades', v: tot.trades, c: '#5fbf8f', Icon: TrendingUp, s: data.map((d) => d.trades), d: tot.setups ? `setups ka ${Math.round((tot.trades / tot.setups) * 100)}% trade liya` : 'abhi koi trade nahi' },
    { l: 'Wins', v: tot.wins, c: '#d9a94a', Icon: Trophy, s: data.map((d) => d.wins), d: closed ? `win rate ${totWr}%` : 'abhi koi win nahi' },
    { l: 'Losses', v: tot.losses, c: '#c97b8a', Icon: TrendingDown, s: data.map((d) => d.losses), d: closed ? `loss rate ${100 - totWr}%` : 'abhi koi loss nahi' },
    { l: 'Overall Win Rate', v: totWr == null ? '—' : totWr + '%', c: '#6fa8c9', Icon: Gem, s: data.map((d) => d.wr || 0), d: `${tot.wins} wins · ${tot.losses} losses` },
  ];
  const recent = all.slice().sort((a, b) => (String(b.date || '') < String(a.date || '') ? -1 : 1)).slice(0, 6);

  return (
    <>
      <section className="hero">
        <h1>Welcome Back, <b>Hassan!</b></h1>
        <p>Track your trades. Analyze your setups. Grow your edge.</p>
        <div className="chips">
          <div className="chip"><b>{tot.setups}</b><span>Total Setups</span></div>
          <div className="chip"><b>{totWr == null ? '—' : totWr + '%'}</b><span>Overall Win Rate</span></div>
        </div>
      </section>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.l} className="kpi" style={{ '--c': k.c }}>
            <div className="kpi-head"><div className="ico-box" style={{ '--c': k.c }}><k.Icon size={17} /></div><div className="kpi-l">{k.l}</div></div>
            <div className="kpi-v">{k.v}</div>
            <div className="kpi-d">{k.d}</div>
            <Spark vals={k.s} color={k.c} />
          </div>
        ))}
      </div>

      <div className="section-title">Strategies</div>
      <div className="grid-cards">
        {withPer.map((d) => (
          <StratCard key={d.id} d={d} onClick={() => openStrat(d.id)}
            crownsWon={P.list.filter((p) => crowns[p.id].includes(d.key))} />
        ))}
      </div>

      <div className="bottom-grid">
        <div className="panel"><h3><TrendingUp size={16} /> Performance Overview</h3><PerfChart all={all} /></div>
        <div className="panel"><h3><Target size={16} /> Setup Distribution</h3><Donut data={data} total={tot.setups} /></div>
        <div className="panel">
          <h3><Clock size={16} /> Recent Trades</h3>
          {recent.length ? recent.map((e, i) => {
            const col = isWin(e) ? '#5fbf8f' : isLoss(e) ? '#c97b8a' : '#9fb0cc';
            return (
              <div key={i} className="recent-row">
                <span className="dot" style={{ background: e._strat.color }} />
                <span className="recent-main"><b>{e._strat.short}</b><br />
                  <small>{e.date || ''} · {e.pair || 'XAUUSD'} · {e.dir || ''} {e.session || ''}</small></span>
                {e.shot && <img className="thumb" src={e.shot} alt="Screenshot"
                  onClick={() => setLightbox(e.shot)} />}
                <span className="res-badge" style={{ color: col, borderColor: col + '55', background: col + '18' }}>{e.result || '—'}</span>
              </div>
            );
          }) : <div className="empty">Abhi koi entry nahi hai.<br />4 January se jo setup bane, yahan nazar aayega.</div>}
        </div>
      </div>

      <div className="bottom-grid cols-1-14">
        <SessionPanel all={all} />
        <CalendarPanel all={all} setLightbox={setLightbox} />
      </div>
      <div className="bottom-grid cols-1"><PairPanel all={all} /></div>

      <div className="section-title"><Trophy size={16} /> Best Performer — Period Comparison</div>
      <div className="period-grid">
        {P.list.map((p) => (
          <div key={p.id} className="panel">
            <h3><Crown size={16} className="gold-ico" /> {p.label} Best Performer</h3>
            <div className="period-range">{p.from} → {P.today}</div>
            {withPer.map((d) => {
              const s = d.per[p.id], best = crowns[p.id].includes(d.key);
              return (
                <div key={d.id} className={'period-row' + (best ? ' best' : '')}>
                  <span>{best && <Crown size={13} className="gold-ico" />} <StratIcon id={d.id} size={14} /> {d.short}</span>
                  <b className="green">{s.wins}</b><b className="red">{s.losses}</b>
                  <b>{s.wr == null ? '—' : s.wr + '%'}</b>
                </div>
              );
            })}
            {!crowns[p.id].length && <div className="muted small">Is period me abhi koi win nahi — crown kisi ko nahi.</div>}
          </div>
        ))}
      </div>
      <p className="muted">Crown har period me sab se zyada wins wali strategy ko milta hai; barabar hon to zyada win rate, phir bhi barabar to dono. Sab numbers journal entries se auto aate hain.</p>
    </>
  );
}

function PerfChart({ all }) {
  const sorted = all.filter((e) => e.date && (isWin(e) || isLoss(e)))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!sorted.length) return <div className="empty">Abhi koi closed trade nahi — pehla setup journal me likho, graph khud ban jayega.</div>;
  let cum = 0;
  const pts = sorted.map((e, i) => { cum += isWin(e) ? 1 : -1; return { x: i, y: cum }; });
  const min = Math.min(...pts.map((p) => p.y), 0), max = Math.max(...pts.map((p) => p.y), 1);
  const W = 640, H = 190, Pd = 18;
  const X = (i) => Pd + (i * (W - 2 * Pd)) / Math.max(1, pts.length - 1);
  const Y = (v) => H - Pd - ((v - min) / Math.max(1, max - min)) * (H - 2 * Pd);
  const line = pts.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="190" preserveAspectRatio="none">
        <defs>
          <linearGradient id="perfg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9a94a" stopOpacity=".28" />
            <stop offset="1" stopColor="#d9a94a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={Pd} y1={Y(0)} x2={W - Pd} y2={Y(0)} stroke="#2a3a5f" strokeDasharray="5 5" />
        <polygon points={`${Pd},${Y(0)} ${line} ${X(pts.length - 1)},${Y(0)}`} fill="url(#perfg)" />
        <polyline points={line} fill="none" stroke="#e3c07a" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <div className="chart-foot"><span>{sorted[0].date}</span><span>Net wins: <b>{cum}</b></span><span>{sorted[sorted.length - 1].date}</span></div>
    </>
  );
}

function Donut({ data, total }) {
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="donut-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140">
        {!total && <circle cx="70" cy="70" r={r} fill="none" stroke="#1c2a4a" strokeWidth="17" />}
        {data.map((d) => {
          const len = total ? (d.setups / total) * c : 0;
          const el = <circle key={d.id} cx="70" cy="70" r={r} fill="none" stroke={d.color} strokeWidth="17"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />;
          off += len;
          return el;
        })}
        <text x="70" y="66" textAnchor="middle" fill="#eef2f8" fontSize="24" fontWeight="800">{total}</text>
        <text x="70" y="86" textAnchor="middle" fill="#7d8aa5" fontSize="10">SETUPS</text>
      </svg>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.id} className="legend-row">
            <span className="dot" style={{ background: d.color }} />{d.short}<b>{d.setups}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function PerfRows({ rows }) {
  return rows.map((r) => (
    <div key={r.name}>
      <div className="sess-row">
        <span className="sess-name"><r.Icon size={16} /> <b>{r.name}</b><br /><small>{r.sub}</small></span>
        <span className="sess-num green">{r.st.wins}<small>Wins</small></span>
        <span className="sess-num red">{r.st.losses}<small>Losses</small></span>
        <span className="sess-wr">{r.st.wr == null ? '—' : r.st.wr + '%'}<small>Win Rate</small></span>
      </div>
      <div className="bar" style={{ margin: '2px 0 10px' }}><div style={{ width: (r.st.wr || 0) + '%' }} /></div>
    </div>
  ));
}
function SessionPanel({ all }) {
  const names = ['London', 'New York', 'Asia'];
  all.forEach((e) => { if (e.session && !names.includes(e.session)) names.push(e.session); });
  const icons = { London: Landmark, 'New York': TrendingUp, Asia: Globe };
  const rows = names.map((n) => {
    const st = statOf(all.filter((e) => e.session === n));
    return { name: n, Icon: icons[n] || Clock, st, sub: `${st.trades} trades` };
  });
  return (
    <div className="panel">
      <h3><Clock size={16} /> Session Performance</h3>
      <PerfRows rows={rows} />
      <p className="muted small">Kis session me sab se zyada jeette ho — entries ke session se auto.</p>
    </div>
  );
}
function PairPanel({ all }) {
  const names = ['XAUUSD', 'EURUSD', 'GBPUSD'];
  all.forEach((e) => { const p = e.pair || 'XAUUSD'; if (!names.includes(p)) names.push(p); });
  const icons = { XAUUSD: Coins, EURUSD: Landmark, GBPUSD: PoundSterling };
  const rows = names.map((n) => {
    const st = statOf(all.filter((e) => (e.pair || 'XAUUSD') === n));
    return { name: n, Icon: icons[n] || Coins, st, sub: `${st.setups} setups · ${st.trades} trades` };
  });
  return (
    <div className="panel">
      <h3><Coins size={16} /> Pair Performance</h3>
      <PerfRows rows={rows} />
      <p className="muted small">Edge gold me hai ya EURUSD/GBPUSD me — har entry ke pair se auto. Purani entries (bina pair) XAUUSD gini jati hain.</p>
    </div>
  );
}

function CalendarPanel({ all, setLightbox }) {
  const [offset, setOffset] = useState(0);
  const [sel, setSel] = useState('');
  const now = pktNow();
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const y = base.getUTCFullYear(), m = base.getUTCMonth();
  const firstDow = (base.getUTCDay() + 6) % 7;
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const today = now.toISOString().slice(0, 10);
  const byDate = {};
  all.forEach((e) => { if (e.date) (byDate[e.date] = byDate[e.date] || []).push(e); });
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(<div key={'e' + i} />);
  for (let day = 1; day <= dim; day++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const arr = byDate[ds] || [], w = arr.filter(isWin).length, l = arr.filter(isLoss).length;
    const cls = 'cal-day' + (arr.length ? ' has' : '') + (w && l ? ' mix' : w ? ' win' : l ? ' loss' : '')
      + (ds === today ? ' today' : '') + (ds === sel ? ' sel' : '');
    cells.push(
      <div key={ds} className={cls} onClick={() => setSel(sel === ds ? '' : ds)}
        title={ds + (arr.length ? ` · ${arr.length} setups · ${w}W ${l}L` : '')}>
        <b>{day}</b>
        {arr.length > 0 && <small>{w ? w + 'W' : ''}{w && l ? ' ' : ''}{l ? l + 'L' : ''}{!w && !l ? arr.length + ' setup' : ''}</small>}
      </div>
    );
  }
  const selArr = sel ? byDate[sel] || [] : [];
  return (
    <div className="panel">
      <h3><CalendarDays size={16} /> Calendar — Win / Loss Din</h3>
      <div className="cal-head">
        <button className="btn btn-ghost cal-btn" onClick={() => { setOffset(offset - 1); setSel(''); }}><ChevronLeft size={16} /></button>
        <b>{base.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b>
        <button className="btn btn-ghost cal-btn" onClick={() => { setOffset(offset + 1); setSel(''); }}><ChevronRight size={16} /></button>
      </div>
      <div className="cal-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells}
      </div>
      <div className="cal-legend">
        <span><i className="win" />Win din</span><span><i className="loss" />Loss din</span>
        <span><i className="mix" />Dono</span><span><i />Khaali</span>
      </div>
      {sel && (
        <div className="cal-sel">
          <b>{sel}</b> — {selArr.length} setup{selArr.length === 1 ? '' : 's'}
          {selArr.length ? selArr.map((e, i) => {
            const col = isWin(e) ? '#5fbf8f' : isLoss(e) ? '#c97b8a' : '#9fb0cc';
            return (
              <div key={i} className="cal-sel-row">
                <span style={{ color: e._strat.color }}><StratIcon id={e._strat.id} size={14} /> {e._strat.short}</span>
                <span>{e.pair || 'XAUUSD'} {e.dir || ''} {e.session || ''}</span>
                {e.shot && <img className="thumb" src={e.shot} alt="Screenshot" onClick={() => setLightbox(e.shot)} />}
                <b style={{ color: col }}>{e.result || '—'}</b>
              </div>
            );
          }) : <div className="muted small">Is din koi setup journal me nahi.</div>}
        </div>
      )}
    </div>
  );
}

/* ── Journal ─────────────────────────────────────────── */
function JournalHub({ data, openStrat }) {
  return (
    <div className="grid-cards">
      {data.map((d) => <StratCard key={d.id} d={d} button onClick={() => openStrat(d.id)} />)}
    </div>
  );
}

function compressShot(file, done) {
  if (!file || !/^image\//.test(file.type)) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / img.width);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * scale));
      cv.height = Math.max(1, Math.round(img.height * scale));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      done(cv.toDataURL('image/jpeg', 0.72));
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}

function StrategyPage({ strat, back, refresh, setLightbox, showToast }) {
  const today = pktToday();
  const [form, setForm] = useState({
    date: today, pair: 'XAUUSD', session: 'London', dir: 'Buy', result: 'TP2 Hit',
    purge: CRT_PURGE[0], keyLevel: 'OB', model: strat.models ? strat.models[0] : '',
    entry: '', sl: '', tp1: '', tp2: '', notes: '',
  });
  const [checks, setChecks] = useState({});
  const [shot, setShot] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const onPaste = (ev) => {
      const items = (ev.clipboardData || {}).items || [];
      for (const it of items) {
        if (it.type && it.type.indexOf('image') === 0) {
          ev.preventDefault();
          compressShot(it.getAsFile(), (d) => { setShot(d); showToast('Screenshot lag gaya (chhota kar diya hai)'); });
          return;
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  const arr = strat.arr.slice().sort((a, b) => b.id - a.id);
  const r1 = calcRR(form.dir, form.entry, form.sl, form.tp1);
  const r2 = calcRR(form.dir, form.entry, form.sl, form.tp2);
  const rrFilled = form.entry && form.sl && (form.tp1 || form.tp2);

  const add = () => {
    let entry;
    if (strat.crt) {
      entry = {
        id: Date.now(), date: form.date, pair: form.pair, purge: form.purge, session: form.session,
        dir: form.dir, keyLevel: form.keyLevel, result: form.result,
        keyLevelTha: !!checks.keyLevelTha, strong: !!checks.strong, tbs: !!checks.tbs,
        aPlus: !!checks.aPlus, model1: !!checks.model1, entryTaken: !!checks.entryTaken,
        entry: form.entry, sl: form.sl, tp1: form.tp1, tp2: form.tp2,
        rr: calcRR(form.dir, form.entry, form.sl, form.tp2) ?? calcRR(form.dir, form.entry, form.sl, form.tp1),
        rr1: calcRR(form.dir, form.entry, form.sl, form.tp1),
        notes: form.notes, shot,
      };
    } else {
      entry = {
        id: Date.now(),
        checks: strat.checklist.map((_, i) => !!checks[i]),
        date: form.date, pair: form.pair, session: form.session, dir: form.dir, result: form.result,
        ...(strat.models ? { model: form.model } : {}),
        entry: form.entry, sl: form.sl, tp1: form.tp1, tp2: form.tp2,
        rr: calcRR(form.dir, form.entry, form.sl, form.tp2) ?? calcRR(form.dir, form.entry, form.sl, form.tp1),
        rr1: calcRR(form.dir, form.entry, form.sl, form.tp1),
        notes: form.notes, shot,
      };
    }
    saveEntries(strat.key, [...strat.arr, entry]);
    setShot(''); setChecks({});
    setForm((f) => ({ ...f, entry: '', sl: '', tp1: '', tp2: '', notes: '' }));
    showToast(strat.name + ' setup save ho gaya.');
    refresh();
  };

  const del = (id) => {
    if (!confirm('Ye setup delete kar dun?')) return;
    saveEntries(strat.key, strat.arr.filter((e) => e.id !== id));
    showToast('Setup delete ho gaya.');
    refresh();
  };

  const stats = [
    ['Total Setups', strat.setups, 'gold'], ['Trades Liye', strat.trades, 'blue'],
    ['Wins', strat.wins, 'green'], ['Losses', strat.losses, 'red'],
    ['Win Rate', strat.wr == null ? '—' : strat.wr + '%', 'purple'],
    ['Average RR', rrText(strat.avgRR), 'gold'],
  ];

  return (
    <>
      <div className="backbar">
        <button className="btn btn-ghost" onClick={back}><ChevronLeft size={15} /> Journal</button>
        <span style={{ color: strat.color }}><StratIcon id={strat.id} size={17} /> {strat.name}</span>
      </div>
      <div className="hero hero-sm">
        <div>
          <div className="hero-kicker">{strat.crt ? 'CRT Journal' : 'Strategy Journal'}</div>
          <h1>{strat.crt ? 'CRT Setups' : strat.name}</h1>
          <p>{strat.crt ? '1H CRT + M1/M3 entry' : 'Sirf is strategy ke setups'} · har setup likhna hai, win ho ya loss</p>
        </div>
        <div className="hero-wr">
          <span>Win Rate</span>
          <b>{strat.wr == null ? '—' : strat.wr + '%'}</b>
          <small>{strat.wins}W · {strat.losses}L</small>
        </div>
      </div>

      <div className="stats-row">
        {stats.map(([l, v, c]) => (
          <div key={l} className={'scard ' + c}><div className="sc-lbl">{l}</div><div className={'sc-val ' + c}>{v}</div></div>
        ))}
      </div>

      <div className="panel">
        <div className="section-title">{strat.name} Rules</div>
        <ul className="rules">
          {strat.rules.map(([t, body], i) => (
            <li key={i}><strong>{t}{body ? ':' : ''}</strong> {body}</li>
          ))}
          <li><strong className="gold">Har setup journal me likhna hai — win ho ya loss, trade liya ho ya na liya ho.</strong> Sirf win wale ginne se asal hisab nahi banta.</li>
        </ul>
      </div>

      <div className="panel">
        <div className="section-title">Naya Setup Likho — {strat.name}</div>
        <div className="form-grid">
          <div className="fg"><label>Date</label><input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></div>
          <div className="fg"><label>Pair</label>
            <select value={form.pair} onChange={(e) => set('pair', e.target.value)}>{PAIRS.map((p) => <option key={p}>{p}</option>)}</select></div>
          {strat.crt && (
            <div className="fg"><label>Purge Hour (PKT)</label>
              <select value={form.purge} onChange={(e) => set('purge', e.target.value)}>{CRT_PURGE.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
          <div className="fg"><label>Session</label>
            <select value={form.session} onChange={(e) => set('session', e.target.value)}>{SESSIONS.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div className="fg"><label>Direction</label>
            <select value={form.dir} onChange={(e) => set('dir', e.target.value)}><option>Buy</option><option>Sell</option></select></div>
          {strat.crt && (
            <div className="fg"><label>Key Level Konsa</label>
              <select value={form.keyLevel} onChange={(e) => set('keyLevel', e.target.value)}>{CRT_KEYLEVELS.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
          <div className="fg"><label>Result</label>
            <select value={form.result} onChange={(e) => set('result', e.target.value)}>{RESULTS.map((p) => <option key={p}>{p}</option>)}</select></div>
          {strat.models && (
            <div className="fg"><label>Entry Model</label>
              <select value={form.model} onChange={(e) => set('model', e.target.value)}>{strat.models.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
        </div>

        <div className="section-title" style={{ marginTop: 14 }}><ListChecks size={15} /> Checklist</div>
        <div className="form-grid">
          {(strat.crt ? CRT_CHECKS.map(([k, l]) => [k, l]) : strat.checklist.map((l, i) => [i, l])).map(([k, l]) => (
            <label key={k} className="check-item">
              <input type="checkbox" checked={!!checks[k]}
                onChange={(e) => setChecks((c) => ({ ...c, [k]: e.target.checked }))} /> {l}
            </label>
          ))}
        </div>

        <div className="form-grid" style={{ marginTop: 12 }}>
          {[['entry', 'Entry Price'], ['sl', 'SL'], ['tp1', strat.crt ? 'TP1 (50%)' : 'TP1'], ['tp2', strat.crt ? 'TP2 (Opposite)' : 'TP2']].map(([k, l]) => (
            <div key={k} className="fg"><label>{l}</label>
              <input type="number" step="any" placeholder="0.00" value={form[k]}
                onChange={(e) => set(k, e.target.value)} /></div>
          ))}
        </div>
        <div className="rr-live">
          {r1 === null && r2 === null
            ? (rrFilled
              ? <span className="red">Entry/SL/TP direction ke hisab se theek nahi — Buy me SL neeche, TP upar; Sell me ulta.</span>
              : <span><b>RR:</b> Entry, SL aur TP likho, RR khud nikal aayega.</span>)
            : <span><b>RR (TP1):</b> <b className="gold">{rrText(r1)}</b> · <b>RR (TP2):</b> <b className="green">{rrText(r2)}</b></span>}
        </div>

        <div className="fg" style={{ marginTop: 12 }}><label>Notes</label>
          <input type="text" placeholder="Setup kaisa tha, kya seekha..." value={form.notes}
            onChange={(e) => set('notes', e.target.value)} /></div>

        <div className="fg" style={{ marginTop: 12 }}>
          <label>Screenshot (setup ki tasveer)</label>
          <div className="shot-box" tabIndex="0" title="Yahan click karke Ctrl+V paste karo, ya file chuno">
            {!shot && <span><Camera size={18} /> Yahan click karke <b>Ctrl+V</b> paste karo<br />
              <small>ya neeche se file chuno — image khud chhoti ho jayegi</small></span>}
            {shot && (
              <span className="shot-prev">
                <img className="thumb" src={shot} alt="Screenshot" onClick={() => setLightbox(shot)} />
                <span className="green small"><Check size={14} /> Screenshot lag gaya<br /><small>click = bari image</small></span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShot('')}>Hatao</button>
              </span>
            )}
          </div>
          <input type="file" accept="image/*" className="file-input"
            onChange={(e) => { compressShot(e.target.files[0], (d) => { setShot(d); showToast('Screenshot lag gaya (chhota kar diya hai)'); }); e.target.value = ''; }} />
        </div>

        <div className="form-actions"><button className="btn btn-gold" onClick={add}>Setup Save Karo</button></div>
      </div>

      <div className="panel table-panel">
        <div className="tw-header">
          <span className="tw-title">{strat.name} Setups</span>
          <span className="tw-actions">
            <span className="badge">{arr.length} entries</span>
            <button className="btn btn-ghost btn-sm" onClick={() => exportStrategy(strat, showToast)}>
              <Download size={14} /> Excel Export</button>
          </span>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead><tr>
              <th>Date</th><th>Pair</th>{strat.crt && <th>Purge</th>}<th>Session</th><th>Dir</th>
              {strat.crt && <th>Key Level</th>}{strat.models && <th>Model</th>}
              <th>Checklist</th><th>Entry</th><th>SL</th><th>TP1</th><th>TP2</th><th>RR</th>
              <th>Result</th><th><Camera size={14} /></th><th>Notes</th><th></th>
            </tr></thead>
            <tbody>
              {!arr.length && (
                <tr><td colSpan="16" className="empty-cell">Abhi koi setup nahi likha. Pehla setup upar se save karo.</td></tr>
              )}
              {arr.map((e) => {
                const rb = isWin(e) ? 'bw' : isLoss(e) ? 'bl' : e.result === 'Breakeven' ? 'bb' : 'bo';
                const checkBadges = strat.crt
                  ? [['Key', e.keyLevelTha], ['Strong', e.strong], ['TBS', e.tbs], ['A+', e.aPlus], ['M#1', e.model1], ['Entry', e.entryTaken]]
                  : strat.checklist.map((c, i) => [c, e.checks && e.checks[i]]);
                return (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td><span className="badge bo">{e.pair || 'XAUUSD'}</span></td>
                    {strat.crt && <td>{e.purge}</td>}
                    <td>{e.session}</td>
                    <td><span className={'badge ' + (e.dir === 'Buy' ? 'bw' : 'bl')}>{e.dir}</span></td>
                    {strat.crt && <td>{e.keyLevel}</td>}
                    {strat.models && <td>{e.model || '—'}</td>}
                    <td className="checks-cell">
                      {checkBadges.map(([c, ok], i) => (
                        <span key={i} className={'badge ' + (ok ? 'bw' : 'bl')}>
                          {ok ? <Check size={11} /> : <X size={11} />} {c}
                        </span>
                      ))}
                    </td>
                    <td>{e.entry || '—'}</td><td>{e.sl || '—'}</td><td>{e.tp1 || '—'}</td><td>{e.tp2 || '—'}</td>
                    <td><span className="badge bo" title={'TP1 RR: ' + rrText(entryRR1(e))}>{rrText(entryRR(e))}</span></td>
                    <td><span className={'badge ' + rb}>{e.result}</span></td>
                    <td>{e.shot
                      ? <img className="thumb" src={e.shot} alt="Screenshot" title="Click = bari image" onClick={() => setLightbox(e.shot)} />
                      : <span className="muted">—</span>}</td>
                    <td className="notes-cell">{e.notes || ''}</td>
                    <td><button className="del-btn" title="Delete" onClick={() => del(e.id)}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function exportStrategy(strat, showToast) {
  const arr = strat.arr.slice().sort((a, b) => a.id - b.id);
  if (!arr.length) { showToast('Export ke liye pehle koi setup save karo.'); return; }
  const yn = (v) => (v ? 'Yes' : 'No');
  const rows = arr.map((e) => {
    let r;
    if (strat.crt) {
      r = {
        'Date': e.date || '', 'Pair': e.pair || 'XAUUSD', 'Purge Hour': e.purge || '', 'Session': e.session || '',
        'Direction': e.dir || '', 'Key Level': e.keyLevel || '',
        'Key Level Tha': yn(e.keyLevelTha), 'Candle Strong': yn(e.strong),
        'TBS Hua': yn(e.tbs), 'A+ TBS': yn(e.aPlus), 'Model #1 Bana': yn(e.model1), 'Entry Li': yn(e.entryTaken),
      };
    } else {
      r = { 'Date': e.date || '', 'Pair': e.pair || 'XAUUSD', 'Session': e.session || '', 'Direction': e.dir || '' };
      if (strat.models) r['Entry Model'] = e.model || '';
      strat.checklist.forEach((c, i) => { r[c] = e.checks && e.checks[i] ? 'Yes' : 'No'; });
    }
    r['Entry'] = e.entry || ''; r['SL'] = e.sl || ''; r['TP1'] = e.tp1 || ''; r['TP2'] = e.tp2 || '';
    r['RR (TP2)'] = entryRR(e) === null ? '' : entryRR(e);
    r['RR (TP1)'] = entryRR1(e) === null ? '' : entryRR1(e);
    r['Result'] = e.result || ''; r['Screenshot'] = e.shot ? 'Yes' : 'No'; r['Notes'] = e.notes || '';
    return r;
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows),
    (strat.crt ? 'CRT Journal' : strat.name).slice(0, 31));
  XLSX.writeFile(wb, (strat.crt ? 'CRT' : strat.name.replace(/[^A-Za-z0-9]+/g, '-')) + '-Journal.xlsx');
  showToast(strat.name + ' journal Excel me export ho gaya.');
}

/* ── Discipline Test ─────────────────────────────────── */
function Discipline({ data, openStrat, showToast }) {
  const [period, setPeriod] = useState('week');
  const [showAll, setShowAll] = useState(false);
  const now = pktNow(), today = now.toISOString().slice(0, 10);
  let range;
  if (period === 'm3') {
    const d = new Date(now); d.setUTCMonth(d.getUTCMonth() - 3); d.setUTCDate(d.getUTCDate() + 1);
    const from = d.toISOString().slice(0, 10);
    range = { from, label: 'Last 3 Months', noteKey: 'm3-' + today.slice(0, 7), days: Math.round((Date.parse(today) - Date.parse(from)) / 86400000) + 1 };
  } else if (period === 'month') {
    range = { from: today.slice(0, 7) + '-01', label: 'Is Mahine', noteKey: 'month-' + today.slice(0, 7), days: now.getUTCDate() };
  } else {
    const dow = (now.getUTCDay() + 6) % 7;
    const mon = new Date(now); mon.setUTCDate(now.getUTCDate() - dow);
    range = { from: mon.toISOString().slice(0, 10), label: 'Is Hafte', noteKey: 'week-' + mon.toISOString().slice(0, 10), days: dow + 1 };
  }
  const inPeriod = (e) => e.date && e.date >= range.from && e.date <= today;
  const ddata = data.map((s) => {
    const arr = s.arr.map((e) => discNormalize(s, e)).filter(inPeriod);
    const full = arr.filter((e) => e.items.every((i) => i.ok));
    const breaks = arr.filter((e) => e.entry && !e.items.every((i) => i.ok));
    const clean = arr.length - breaks.length;
    return {
      ...s, arr, total: arr.length, full: full.length, breaks, clean,
      noTrade: arr.filter((e) => !e.entry).length,
      score: arr.length ? Math.round((clean / arr.length) * 100) : null,
    };
  });
  const tot = ddata.reduce((a, d) => ({
    total: a.total + d.total, full: a.full + d.full,
    breaks: a.breaks + d.breaks.length, noTrade: a.noTrade + d.noTrade,
  }), { total: 0, full: 0, breaks: 0, noTrade: 0 });
  const followed = tot.total - tot.breaks;
  const score = tot.total ? Math.round((followed / tot.total) * 100) : null;
  const pctOf = (n) => (tot.total ? Math.round((n / tot.total) * 100) : 0);
  const journalDays = new Set(ddata.flatMap((d) => d.arr.map((e) => e.date))).size;
  const journalPct = range.days ? Math.min(100, Math.round((journalDays / range.days) * 100)) : 0;

  const missMap = {};
  ddata.forEach((d) => d.breaks.forEach((e) => e.items.forEach((i) => {
    if (!i.ok) {
      const k = d.name + '|' + i.label;
      if (!missMap[k]) missMap[k] = { strat: d, label: i.label, count: 0 };
      missMap[k].count++;
    }
  })));
  const avoid = Object.values(missMap).sort((a, b) => b.count - a.count);
  const top = avoid[0] || null;
  const breakList = ddata.flatMap((d) => d.breaks.map((e) => ({ strat: d, ...e })))
    .sort((a, b) => b.date.localeCompare(a.date));
  const shown = showAll ? breakList : breakList.slice(0, 6);

  const [note, setNote] = useState('');
  useEffect(() => {
    try { setNote((JSON.parse(localStorage.getItem('discipline_notes')) || {})[range.noteKey] || ''); }
    catch { setNote(''); }
  }, [range.noteKey]);
  const savedNote = (() => {
    try { return (JSON.parse(localStorage.getItem('discipline_notes')) || {})[range.noteKey] || ''; }
    catch { return ''; }
  })();
  const saveNote = () => {
    let notes = {};
    try { notes = JSON.parse(localStorage.getItem('discipline_notes')) || {}; } catch {}
    notes[range.noteKey] = note;
    localStorage.setItem('discipline_notes', JSON.stringify(notes));
    showToast('Seekh save ho gayi.');
  };

  const grade = score === null ? 'No Data' : score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 50 ? 'Average' : 'Weak';
  const ringC = 2 * Math.PI * 74;
  const ringColor = score === null ? '#2a3a5f' : score >= 65 ? '#5fbf8f' : score >= 50 ? '#d9a94a' : '#c97b8a';
  const fmt = (iso) => {
    if (!iso) return '—';
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const p = iso.split('-');
    return `${Number(p[2])} ${m[Number(p[1]) - 1]} ${p[0]}`;
  };
  const toggle = (
    <div className="dx-toggle">
      <button className={period === 'week' ? 'on' : ''} onClick={() => { setPeriod('week'); setShowAll(false); }}>Weekly</button>
      <button className={period === 'month' ? 'on' : ''} onClick={() => { setPeriod('month'); setShowAll(false); }}>Monthly</button>
    </div>
  );

  return (
    <>
      <section className="dx-banner">
        <div className="dx-shield"><ShieldCheck size={34} /></div>
        <div className="dx-banner-txt">
          <h1>Discipline Test</h1>
          <p>Track your discipline. Fix your mistakes. Stay consistent.</p>
          <small>{range.label} · {fmt(range.from)} → {fmt(today)} · data journal se auto aata hai</small>
        </div>
        {toggle}
      </section>

      <div className="dx-top">
        <div className="panel dx-score-card">
          <div className="panel-h">Discipline Score</div>
          <div className="ring-wrap">
            <svg width="176" height="176" viewBox="0 0 176 176">
              <circle cx="88" cy="88" r="74" fill="none" stroke="#16233f" strokeWidth="14" />
              <circle cx="88" cy="88" r="74" fill="none" stroke={ringColor} strokeWidth="14" strokeLinecap="round"
                strokeDasharray={ringC.toFixed(1)} strokeDashoffset={(ringC - (ringC * (score || 0)) / 100).toFixed(1)}
                transform="rotate(-90 88 88)" />
            </svg>
            <div className="ring-txt">
              <b>{score === null ? '—' : <>{score}<small>%</small></>}</b>
              <span style={{ color: ringColor }}>{grade}</span>
            </div>
          </div>
          <div className="dx-followed"><span>Rules Followed</span><b>{followed} / {tot.total}</b></div>
          <div className="dx-target"><Trophy size={14} /> Target: 80%+</div>
        </div>

        <div className="dx-right">
          <div className="dx-mini-row">
            {[
              ['Checklist Done', `${tot.full} / ${tot.total}`, pctOf(tot.full), '#5fbf8f', Check],
              ['Rule Breaks', tot.breaks, pctOf(tot.breaks), '#c97b8a', X],
              ['No-Trade Setups', tot.noTrade, pctOf(tot.noTrade), '#9fb0cc', Ban],
              ['Journal Days', `${journalDays} / ${range.days}`, journalPct, '#6fa8c9', CalendarDays],
            ].map(([l, v, p, c, Icon]) => (
              <div key={l} className="dx-mini" style={{ '--c': c }}>
                <div className="ico-box" style={{ '--c': c }}><Icon size={17} /></div>
                <div><span>{l}</span><b>{v}</b><em>{p}%</em></div>
              </div>
            ))}
          </div>
          <div className="panel">
            <div className="panel-h"><Star size={15} /> Strategy Discipline</div>
            <div className="dx-strat-row">
              {ddata.map((d) => (
                <div key={d.id} className="dx-strat" style={{ '--c': d.color }}
                  onClick={() => openStrat(d.id)} title="Journal kholo">
                  <div className="dx-strat-nm"><StratIcon id={d.id} size={15} /> {d.short}</div>
                  <div className="dx-strat-pct">{d.score === null ? '—' : d.score + '%'}</div>
                  <div className="dx-strat-sub">{d.clean} / {d.total}</div>
                  <div className="bar"><div style={{ width: (d.score || 0) + '%', background: d.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dx-bottom">
        <div className="panel">
          <div className="panel-h">Most Repeated Mistake
            {avoid.length > 1 && <button className="viewall" onClick={() => setShowAll(true)}>View All</button>}
          </div>
          {!top
            ? <div className="empty">Is period me koi rule break nahi hua.<br />Setup likho ge to galti yahan khud nazar aayegi.</div>
            : (
              <>
                <div className="mistake-body">
                  <div className="ico-box" style={{ '--c': '#c97b8a' }}><Ban size={18} /></div>
                  <div>
                    <div className="mistake-nm">“{top.label}” miss kiya</div>
                    <div className="muted small">
                      <StratIcon id={top.strat.id} size={13} /> {top.strat.short} · Happened {top.count} time{top.count > 1 ? 's' : ''}
                      {' '}({tot.breaks ? Math.round((top.count / tot.breaks) * 100) : 0}%)
                    </div>
                    <p className="muted">“{top.label}” ke baghair entry mat lo — pehle checklist poori karo, phir trade.</p>
                  </div>
                </div>
                {showAll && avoid.slice(1).map((m, i) => (
                  <div key={i} className="dx-row">
                    <span><StratIcon id={m.strat.id} size={13} /> {m.strat.short} — “{m.label}” miss</span>
                    <b>{m.count} dafa</b>
                  </div>
                ))}
              </>
            )}
        </div>

        <div className="panel">
          <div className="panel-h">Rule Break Entries
            {breakList.length > 6 && (
              <button className="viewall" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Kam Dikhao' : 'View All →'}</button>
            )}
          </div>
          {!breakList.length
            ? <div className="empty">Koi entry rules tor kar nahi li gayi.</div>
            : (
              <div className="tbl-wrap"><table className="dx-table">
                <thead><tr><th>Date</th><th>Strategy</th><th>Missed Rule</th></tr></thead>
                <tbody>
                  {shown.map((e, i) => (
                    <tr key={i}>
                      <td>{fmt(e.date)}</td>
                      <td style={{ color: e.strat.color, fontWeight: 700 }}>{e.strat.short}</td>
                      <td><span className="dx-miss"><Ban size={12} /> {e.items.filter((x) => !x.ok).map((x) => x.label).join(', ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
        </div>

        <div className="panel">
          <div className="panel-h"><Lightbulb size={15} /> Notes &amp; Learnings</div>
          {savedNote
            ? <div className="dx-quote">“ {savedNote} ”<span>— Hassan Raza</span></div>
            : <div className="muted" style={{ padding: '6px 0' }}>Is period ki seekh abhi nahi likhi.</div>}
          <textarea rows="3" className="dx-note" placeholder="Galti kahan hui, aage kya avoid karna hai..."
            value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-gold" style={{ marginTop: 10 }} onClick={saveNote}>Seekh Save Karo</button>
        </div>
      </div>

      <div className="dx-foot">
        <div className="panel">
          <div className="panel-h"><CalendarDays size={15} /> View Options</div>
          <div className="dx-view-btns">
            <button className={period === 'week' ? 'on' : ''} onClick={() => setPeriod('week')}>This Week</button>
            <button className={period === 'month' ? 'on' : ''} onClick={() => setPeriod('month')}>This Month</button>
            <button className={period === 'm3' ? 'on' : ''} onClick={() => setPeriod('m3')}>Last 3 Months</button>
          </div>
        </div>
        <div className="dx-motivate">
          <div className="ico-box" style={{ '--c': '#d9a94a' }}><Target size={20} /></div>
          <div><b>Be Disciplined. Trade Like a Professional.</b>
            <span>Small improvements make a big difference.</span></div>
          <TrendingUp size={22} className="gold-ico" />
        </div>
      </div>
    </>
  );
}

/* ── News Calendar ───────────────────────────────────── */
function News() {
  const boxRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const wrap = document.createElement('div');
    wrap.className = 'tradingview-widget-container';
    wrap.style.height = '650px'; wrap.style.width = '100%';
    const inner = document.createElement('div');
    inner.className = 'tradingview-widget-container__widget';
    inner.style.height = 'calc(100% - 32px)'; inner.style.width = '100%';
    wrap.appendChild(inner);
    const credit = document.createElement('div');
    credit.style.cssText = 'font-size:11px;color:#7d8aa5;padding:6px 10px';
    credit.innerHTML = '<a href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener" style="color:#9fb0cc">Economic Calendar</a> by TradingView';
    wrap.appendChild(credit);
    const sc = document.createElement('script');
    sc.type = 'text/javascript'; sc.async = true;
    sc.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    sc.innerHTML = JSON.stringify({
      colorTheme: 'dark', isTransparent: true, width: '100%', height: '100%',
      locale: 'en', importanceFilter: '0,1', countryFilter: 'us',
    });
    sc.onerror = () => { box.dataset.loaded = ''; };
    wrap.appendChild(sc);
    box.innerHTML = ''; box.appendChild(wrap);
  }, []);
  return (
    <div className="panel">
      <h3><Newspaper size={16} /> Aaj Ki Bari News (Gold)</h3>
      <p className="muted">
        <b className="red">News ke time trade mat lo.</b> Bari USD news (CPI, NFP, FOMC waghera) par gold achanak
        tez move karta hai. Neeche live calendar hai — time tumhare mobile/computer ke time me dikhega.
        News se 15 minute pehle aur baad me entry se bacho.
      </p>
      <div ref={boxRef} className="news-box">
        <div className="empty">Calendar load ho raha hai… internet chahiye. Agar na khule to neeche wala ForexFactory button use karo.</div>
      </div>
      <div className="news-links">
        <a className="btn btn-gold" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener">ForexFactory Calendar Kholo ↗</a>
        <a className="btn btn-ghost" href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener">TradingView Calendar ↗</a>
      </div>
      <p className="muted small">Calendar me sirf USD (America) ki medium + high impact news dikhai gayi hai, kyun ke gold sab se zyada inhi se hilta hai.</p>
    </div>
  );
}

/* ── Backup & Export ─────────────────────────────────── */
function downloadBlob(content, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function Backup({ data, showToast }) {
  const download = () => {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) keys.push(k); }
    const out = {};
    keys.sort().forEach((k) => { out[k] = localStorage.getItem(k); });
    downloadBlob(
      JSON.stringify({ app: 'HassanFX Journal', exportedAt: new Date().toISOString(), data: out }, null, 2),
      'HassanFX-Backup-' + pktToday() + '.json', 'application/json');
    showToast('Poora backup download ho gaya');
  };
  const excelAll = () => {
    const wb = XLSX.utils.book_new();
    data.forEach((s) => {
      const rows = s.arr.map((e) => {
        const r = { pair: e.pair || 'XAUUSD' };
        Object.keys(e).forEach((k) => {
          r[k] = k === 'shot' ? (e.shot ? 'Yes' : 'No')
            : Array.isArray(e[k]) ? e[k].map((v) => (v ? 'Yes' : 'No')).join(', ') : e[k];
        });
        if (r.rr === undefined || r.rr === null) r.rr = entryRR(e);
        if (r.rr1 === undefined || r.rr1 === null) r.rr1 = entryRR1(e);
        return r;
      });
      XLSX.utils.book_append_sheet(wb,
        XLSX.utils.json_to_sheet(rows.length ? rows : [{ note: 'No entries yet' }]), s.short.slice(0, 31));
    });
    XLSX.writeFile(wb, 'HassanFX-All-Strategies-' + pktToday() + '.xlsx');
  };
  const importFile = (input) => {
    const f = input.files && input.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        if (!obj || obj.app !== 'HassanFX Journal' || !obj.data) throw new Error('Ye HassanFX backup file nahi hai.');
        if (!confirm('Backup import karne se maujooda journal data is file wale data se badal jayega. Aage badhun?')) return;
        Object.keys(obj.data).forEach((k) => localStorage.setItem(k, obj.data[k]));
        alert('Backup import ho gaya. Page refresh ho raha hai.');
        location.reload();
      } catch (e) { alert('Import nahi hua: ' + e.message); }
    };
    rd.readAsText(f);
    input.value = '';
  };
  return (
    <div className="bottom-grid cols-2">
      <div className="panel">
        <h3><Download size={16} /> Poora Backup (JSON)</h3>
        <p className="muted">Journal data sirf is browser me hai. Sab strategies, discipline notes aur settings
          ek file me — browser change ho to yahin se import kar lena.</p>
        <button className="btn btn-gold" onClick={download}>Backup Download Karo</button>
        <h3 style={{ marginTop: 24 }}><Upload size={16} /> Backup Import</h3>
        <p className="muted">Pehle download ki hui HassanFX backup file chuno.</p>
        <input type="file" accept=".json,application/json" className="file-input"
          onChange={(e) => importFile(e.target)} />
      </div>
      <div className="panel">
        <h3><FileSpreadsheet size={16} /> Excel Export — Sab Strategies</h3>
        <p className="muted">Har strategy ki alag sheet, ek Excel file me.</p>
        <button className="btn btn-gold" onClick={excelAll}>Excel Download Karo</button>
        {data.map((s) => (
          <div key={s.id} className="backup-row">
            <span><StratIcon id={s.id} size={15} /> <b>{s.name}</b></span>
            <b>{s.arr.length} entries</b>
          </div>
        ))}
      </div>
    </div>
  );
}
