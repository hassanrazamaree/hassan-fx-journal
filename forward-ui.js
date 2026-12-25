/* Overview premium dashboard — data strategy journals se auto fetch hota hai, manual step koi nahi. */
// ── SAB STRATEGIES — PREMIUM DASHBOARD (Overview) ─────────
// Data har strategy tab ke apne localStorage journal se aata hai.
// Forward Testing tab hata diya gaya hai; ye dashboard ab Overview me hai.
function ftJournalStats(){
  const strats=[
    {name:'CRT',icon:'🐢',key:'crt_journal_entries',color:'#22d47a',tab:-9},
    {name:'Midnight Range Breakout',icon:'🌙',key:'midnight_journal_entries',color:'#a78bfa',tab:-10},
    {name:'Morning Range Breakout',icon:'🌅',key:'morning_journal_entries',color:'#f5a623',tab:-11},
    {name:'MS Fib 0.618 + FVG',icon:'📐',key:'msfib_journal_entries',color:'#4f8ef7',tab:-12},
    {name:'Asia Session FVG',icon:'🌏',key:'asia_fvg_journal_entries',color:'#ff7ab6',tab:-13}
  ];
  const isWin=e=>e.result==='TP1 Hit'||e.result==='TP2 Hit';
  const isLoss=e=>e.result==='SL Hit';
  // Quality: CRT me A+ TBS flag; baaki me poori checklist tick ho to quality setup.
  const isQuality=(s,e)=> s.key==='crt_journal_entries' ? !!e.aPlus
    : (Array.isArray(e.checks)&&e.checks.length>0&&e.checks.every(Boolean));
  // Aaj ki tareekh Pakistan time me
  const now=new Date(Date.now()+5*3600000);
  const today=now.toISOString().slice(0,10);
  const iso=dt=>dt.toISOString().slice(0,10);
  const dow=(now.getUTCDay()+6)%7; // Monday=0
  const monday=new Date(now); monday.setUTCDate(now.getUTCDate()-dow);
  const monthsAgo=n=>{const dt=new Date(now);dt.setUTCMonth(dt.getUTCMonth()-n);dt.setUTCDate(dt.getUTCDate()+1);return iso(dt);};
  const periods=[
    {id:'week', label:'Weekly',   from:iso(monday)},
    {id:'month',label:'Monthly',  from:today.slice(0,7)+'-01'},
    {id:'m3',   label:'3 Months', from:monthsAgo(3)},
    {id:'m6',   label:'6 Months', from:monthsAgo(6)},
    {id:'y1',   label:'1 Year',   from:monthsAgo(12)}
  ];
  const statOf=arr=>{
    const trades=arr.filter(e=>e.result&&e.result!=='No Trade');
    const wins=trades.filter(isWin).length, losses=trades.filter(isLoss).length;
    const be=trades.filter(e=>e.result==='Breakeven').length;
    const decided=wins+losses;
    return {setups:arr.length,trades:trades.length,wins,losses,be,
      wr:decided?Math.round(wins/decided*100):null, wrFrac:decided?wins/decided:0};
  };
  const data=strats.map(s=>{
    let arr=[]; try{ arr=JSON.parse(localStorage.getItem(s.key))||[]; }catch(e){ arr=[]; }
    const per={};
    for(const p of periods) per[p.id]=statOf(arr.filter(e=>e.date&&e.date>=p.from&&e.date<=today));
    return {...s,...statOf(arr),quality:arr.filter(e=>isQuality(s,e)).length,per};
  });
  // Crown: period me sab se zyada wins; barabar hon to zyada win rate;
  // phir bhi barabar to dono. Koi win na ho to crown kisi ko nahi.
  const crowns={};
  for(const p of periods){
    const max=Math.max(...data.map(d=>d.per[p.id].wins));
    if(max<=0){ crowns[p.id]=[]; continue; }
    const top=data.filter(d=>d.per[p.id].wins===max);
    const bestWr=Math.max(...top.map(d=>d.per[p.id].wrFrac));
    crowns[p.id]=top.filter(d=>d.per[p.id].wrFrac===bestWr).map(d=>d.key);
  }
  const tot=data.reduce((a,d)=>({setups:a.setups+d.setups,trades:a.trades+d.trades,
    wins:a.wins+d.wins,losses:a.losses+d.losses}),{setups:0,trades:0,wins:0,losses:0});
  const totWr=(tot.wins+tot.losses)?Math.round(tot.wins/(tot.wins+tot.losses)*100):null;
  const maxSetups=Math.max(1,...data.map(d=>d.setups));
  const css='<style>'
    +'.ftd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:14px 0;}'
    +'.ftd-card{position:relative;background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;overflow:hidden;cursor:pointer;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;}'
    +'.ftd-card:hover{transform:translateY(-3px);border-color:var(--c);box-shadow:0 10px 28px rgba(0,0,0,.45);}'
    +'.ftd-card:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,var(--c),transparent);}'
    +'.ftd-crown{position:absolute;top:10px;right:12px;font-size:22px;filter:drop-shadow(0 2px 6px rgba(245,166,35,.55));}'
    +'.ftd-name{font-size:14px;font-weight:700;color:var(--text);padding-right:34px;line-height:1.35;}'
    +'.ftd-badges{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px;min-height:20px;}'
    +'.ftd-badge{font-size:10px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:var(--gold-dim);color:var(--gold2);border:1px solid rgba(245,166,35,.4);}'
    +'.ftd-wr{font-size:38px;font-weight:800;font-family:var(--mono);color:var(--c);line-height:1.1;margin:6px 0 0;}'
    +'.ftd-wr-lbl{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);}'
    +'.ftd-bar{height:8px;border-radius:99px;background:var(--s3);overflow:hidden;margin:10px 0 4px;}'
    +'.ftd-bar>div{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--c),var(--gold2));transition:width .5s ease;}'
    +'.ftd-wl{display:flex;height:8px;border-radius:99px;overflow:hidden;background:var(--s3);margin:8px 0 4px;}'
    +'.ftd-wl .w{background:var(--green);}.ftd-wl .l{background:var(--red);}.ftd-wl .b{background:var(--text3);}'
    +'.ftd-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center;}'
    +'.ftd-num{background:rgba(255,255,255,.03);border:1px solid var(--border);border-radius:9px;padding:7px 2px;}'
    +'.ftd-num b{display:block;font-size:15px;font-family:var(--mono);color:var(--text);}'
    +'.ftd-num span{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);}'
    +'.ftd-chart{background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;margin:14px 0;}'
    +'.ftd-row{display:grid;grid-template-columns:minmax(110px,180px) 1fr 34px;align-items:center;gap:10px;margin:9px 0;font-size:12px;color:var(--text2);}'
    +'.ftd-row .ftd-bar{margin:0;}'
    +'.ftd-periods{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;margin:14px 0;}'
    +'.ftd-period{background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:14px 16px;}'
    +'.ftd-period h4{margin:0;font-size:13px;color:var(--gold2);}'
    +'.ftd-range{font-size:10px;color:var(--text3);margin:2px 0 8px;font-family:var(--mono);}'
    +'.ftd-prow{display:grid;grid-template-columns:1fr 30px 30px 48px;gap:6px;align-items:center;padding:6px 8px;border-radius:8px;font-size:12px;color:var(--text2);}'
    +'.ftd-prow.head{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);padding-bottom:2px;}'
    +'.ftd-prow b{font-family:var(--mono);color:var(--text);text-align:right;}'
    +'.ftd-prow.best{background:var(--gold-dim);border:1px solid rgba(245,166,35,.45);color:var(--text);}'
    +'.ftd-none{font-size:11px;color:var(--text3);margin-top:8px;}'
    +'@media(max-width:560px){.ftd-grid,.ftd-periods{grid-template-columns:1fr;}.ftd-row{grid-template-columns:96px 1fr 30px;}}'
    +'</style>';
  const cards=data.map(d=>{
    const won=periods.filter(p=>crowns[p.id].includes(d.key));
    const badges=won.map(p=>'<span class="ftd-badge">👑 '+p.label+' Best</span>').join('');
    const wlTotal=Math.max(1,d.wins+d.losses+d.be);
    return '<div class="ftd-card" style="--c:'+d.color+'" onclick="goTo('+d.tab+')" title="Journal kholo">'
      +(won.length?'<div class="ftd-crown">👑</div>':'')
      +'<div class="ftd-name">'+d.icon+' '+E(d.name)+'</div>'
      +'<div class="ftd-badges">'+badges+'</div>'
      +'<div class="ftd-wr">'+(d.wr==null?'—':d.wr+'%')+'</div><div class="ftd-wr-lbl">Win Rate</div>'
      +'<div class="ftd-bar"><div style="width:'+(d.wr||0)+'%"></div></div>'
      +'<div class="ftd-wl" title="Wins / Losses / Breakeven">'
      +'<div class="w" style="width:'+(d.wins/wlTotal*100)+'%"></div>'
      +'<div class="l" style="width:'+(d.losses/wlTotal*100)+'%"></div>'
      +'<div class="b" style="width:'+(d.be/wlTotal*100)+'%"></div></div>'
      +'<div class="ftd-wr-lbl">Wins '+d.wins+' · Losses '+d.losses+' · BE '+d.be+'</div>'
      +'<div class="ftd-nums">'
      +'<div class="ftd-num"><b>'+d.setups+'</b><span>Setups</span></div>'
      +'<div class="ftd-num"><b>'+d.trades+'</b><span>Trades</span></div>'
      +'<div class="ftd-num"><b>'+d.quality+'</b><span>⭐ Quality</span></div>'
      +'</div></div>';
  }).join('');
  const chart='<div class="ftd-chart"><div class="section-title" style="margin:0 0 6px;">📊 Setups har strategy ke</div>'
    +data.map(d=>'<div class="ftd-row"><span>'+d.icon+' '+E(d.name)+'</span>'
      +'<div class="ftd-bar" style="--c:'+d.color+'"><div style="width:'+(d.setups/maxSetups*100)+'%"></div></div>'
      +'<b style="font-family:var(--mono);color:var(--text);text-align:right;">'+d.setups+'</b></div>').join('')
    +'</div>';
  const periodCards=periods.map(p=>{
    const rows=data.map(d=>{
      const s=d.per[p.id], best=crowns[p.id].includes(d.key);
      return '<div class="ftd-prow'+(best?' best':'')+'"><span>'+(best?'👑 ':'')+d.icon+' '+E(d.name)+'</span>'
        +'<b style="color:var(--green)">'+s.wins+'</b><b style="color:var(--red)">'+s.losses+'</b>'
        +'<b>'+(s.wr==null?'—':s.wr+'%')+'</b></div>';
    }).join('');
    return '<div class="ftd-period"><h4>👑 '+p.label+' Best Performer</h4>'
      +'<div class="ftd-range">'+p.from+' → '+today+'</div>'
      +'<div class="ftd-prow head"><span>Strategy</span><b>Wins</b><b>Loss</b><b>Win %</b></div>'
      +rows
      +(crowns[p.id].length?'':'<div class="ftd-none">Is period me abhi koi win nahi — crown kisi ko nahi.</div>')
      +'</div>';
  }).join('');
  return css+'<div class="section-title">📋 Overview — Sab Strategies</div>'
    +'<div class="stats-row fade-in">'
    +'<div class="scard gold"><div class="sc-lbl">Total Setups</div><div class="sc-val gold">'+tot.setups+'</div></div>'
    +'<div class="scard purple"><div class="sc-lbl">Total Trades</div><div class="sc-val purple">'+tot.trades+'</div></div>'
    +'<div class="scard green"><div class="sc-lbl">Wins</div><div class="sc-val green">'+tot.wins+'</div></div>'
    +'<div class="scard red"><div class="sc-lbl">Losses</div><div class="sc-val red">'+tot.losses+'</div></div>'
    +'<div class="scard blue"><div class="sc-lbl">Overall Win Rate</div><div class="sc-val blue">'+(totWr==null?'—':totWr+'%')+'</div></div>'
    +'</div>'
    +'<div class="ftd-grid">'+cards+'</div>'+chart
    +'<div class="section-title">🏆 Best Performer — Period Comparison</div>'
    +'<div class="ftd-periods">'+periodCards+'</div>'
    +'<p class="muted">👑 Crown har period me us strategy ko milta hai jis ke sab se zyada wins hon. Wins barabar hon to zyada win rate wala jeet-ta hai, phir bhi barabar hon to dono ko crown milta hai. Weekly Monday se, Monthly mahine ki 1 tareekh se, baaki periods aaj se peeche ginay jate hain.</p>'
    +'<p class="muted">Har card par click karo to us strategy ka journal khul jayega. Numbers har strategy tab ke apne journal se auto aate hain. Win rate sirf win/loss par hai, breakeven aur no-trade shamil nahi. ⭐ Quality = CRT me A+ TBS, baaki strategies me poori checklist wale setups.</p>';
}
