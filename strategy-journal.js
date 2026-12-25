// ── STRATEGY JOURNALS ─────────────────────────────────────
// CRT ke ilawa baaki strategies ka alag alag journal.
// Har strategy ka data apni localStorage key me hai, win rate bhi alag.
// Rules Hassan baad me batayega — yahan invent nahi kiye gaye.
const STRAT_CONFIG={
  midnight:{
    name:'Midnight Range Breakout', icon:'🌙',
    storageKey:'midnight_journal_entries',
    rules:[
      '🥇 <strong style="color:var(--text)">Market:</strong> XAUUSD · Timezone Pakistan (UTC+5).',
      '📏 <strong style="color:var(--text)">Range:</strong> Raat 1 AM – 4 AM. Range High = in candles ka highest high, Range Low = lowest low.',
      '🧭 <strong style="color:var(--text)">Bias:</strong> H4 se directional bias lo. M15 par breakout confirmation — candle close range ke bahar ho.',
      '🎯 <strong style="color:var(--text)">Entry:</strong> Sirf breakout par entry nahi. Breakout → FVG bane → FVG retest → confirmation (M5 rejection ya engulfing) → phir entry.',
      '🚫 <strong style="color:var(--text)">Retest na mile to trade chase nahi karna.</strong>',
      '🛑 <strong style="color:var(--text)">SL:</strong> FVG ke paar. Exact SL buffer aur fixed RR abhi tay nahi.',
      '📊 <strong style="color:var(--text)">Forward testing:</strong> 100 valid trades target. Har setup journal me likho, random/revenge trade nahi, weekly review karo.',
      '❓ <strong style="color:var(--text)">Abhi tay nahi:</strong> exact SL buffer, fixed RR, max trades per day.'
    ],
    checklist:['Range mark kiya','H4 bias match','M15 breakout close','FVG bana','Retest hua','M5 confirmation','Entry li']
  },
  morning:{
    name:'Morning Range Breakout', icon:'🌅',
    storageKey:'morning_journal_entries',
    rules:[
      '🥇 <strong style="color:var(--text)">Market:</strong> XAUUSD · Pakistan time (UTC+5).',
      '📏 <strong style="color:var(--text)">Range:</strong> Subah 9 AM – 12 PM, H1 ki 3 candles (9–10, 10–11, 11–12). Range High = teeno ka highest high, Range Low = lowest low.',
      '💥 <strong style="color:var(--text)">Breakout:</strong> M15 candle ka close range ke bahar ho. Sirf wick breakout valid nahi.',
      '🎯 <strong style="color:var(--text)">Entry:</strong> Breakout ke baad directional FVG bane, retest ka wait karo. Retest ke baghair entry nahi.',
      '🔀 <strong style="color:var(--text)">Entry models:</strong> A = FVG boundary limit · B = FVG midpoint limit · C = FVG touch + rejection/engulfing confirmation.',
      '🛑 <strong style="color:var(--text)">SL:</strong> FVG ke beyond + $2 buffer. Max SL distance $20 — zyada ho to trade skip.',
      '🏆 <strong style="color:var(--text)">TP:</strong> 1:3 RR.',
      '📊 <strong style="color:var(--text)">Testing:</strong> 100 trades target · roz max 3 trades · daily loss limit 3% · A+ setups only · weekly + monthly review.',
      '⚠️ <strong style="color:var(--text)">Note:</strong> Morning aur Midnight alag setups hain, mix nahi karne.'
    ],
    checklist:['Range mark kiya','M15 breakout close','FVG bana','Retest hua','SL $20 ke andar','Entry li'],
    models:['A — FVG boundary limit','B — FVG midpoint limit','C — FVG touch + confirmation']
  },
  msfib:{
    name:'MS Fib 0.618 + FVG', icon:'📐',
    storageKey:'msfib_journal_entries',
    rules:[
      '🎯 <strong style="color:var(--text)">Core:</strong> Healthy Market Structure move + Fibonacci Golden Zone (0.5–0.618) + unfilled FVG confluence.',
      '📈 <strong style="color:var(--text)">Healthy move:</strong> Market structure ke direction me healthy impulse move pehchano — strong momentum, decisive candles, choppy na ho. Move ka High aur Low mark karo.',
      '📐 <strong style="color:var(--text)">Fib draw:</strong> BUY me Low se High, SELL me High se Low.',
      '🟨 <strong style="color:var(--text)">Golden Zone:</strong> 0.50 se 0.618. Price ke is zone me retrace ka wait karo.',
      '🧲 <strong style="color:var(--text)">FVG confluence:</strong> Impulse move ke andar ka unfilled FVG pehchano. FVG Golden Zone ke andar/overlap ho to confluence hai, setup mazboot hota hai.',
      '🔀 <strong style="color:var(--text)">Direction:</strong> BUY = bullish move ka remaining bullish FVG + Golden Zone. SELL = bearish move ka bearish FVG + Golden Zone.',
      '❓ <strong style="color:var(--text)">Abhi tay nahi:</strong> structure/FVG timeframe, entry touch par ya confirmation ke baad, SL/TP rules.',
      '⚠️ <strong style="color:var(--text)">Note:</strong> Sirf overlap se high probability sabit nahi hoti — 100-trade testing se validate hoga.'
    ],
    checklist:['Healthy move pehchana','Fib draw kiya','Golden Zone mark','Unfilled FVG hai','FVG zone me overlap','Price zone me aaya','Entry li']
  },
  asiafvg:{
    name:'Asia Session FVG', icon:'🌏',
    storageKey:'asia_fvg_journal_entries',
    rules:[
      '🧭 <strong style="color:var(--text)">1H FVG:</strong> 1H par market structure ke hisab se FVG mile — structure ki direction me.',
      '⏱️ <strong style="color:var(--text)">5 minute par shift:</strong> FVG mil jaye to 5 minute timeframe par shift ho jao.',
      '👆 <strong style="color:var(--text)">FVG tap:</strong> Price ke us FVG me aane ka wait karo, FVG me tap ho.',
      '🎯 <strong style="color:var(--text)">Model #1:</strong> Tap wali candle ko agli candle, ya 2–3 candle baad wali candle, eat/engulf kare — yehi Model #1 hai.',
      '🚀 <strong style="color:var(--text)">Entry:</strong> Model #1 ban jaye to entry karni hai.',
      '🏆 <strong style="color:var(--text)">Target:</strong> 1:2 RR.',
      '🛑 <strong style="color:var(--text)">SL:</strong> FVG ke wick par.'
    ],
    checklist:['1H structure FVG mila','Price FVG me aaya/tap hua','Model #1 engulf bana','Entry li']
  }
};
const STRAT_SESSIONS=['London','New York','Asia'];
const STRAT_PAIRS=['XAUUSD','EURUSD','GBPUSD'];
const STRAT_RESULTS=['TP2 Hit','TP1 Hit','Breakeven','SL Hit','No Trade'];

function stratLoad(key){ try{ return JSON.parse(localStorage.getItem(STRAT_CONFIG[key].storageKey))||[]; }catch(e){ return []; } }
function stratSave(key,arr){ try{ localStorage.setItem(STRAT_CONFIG[key].storageKey,JSON.stringify(arr)); }catch(e){ alert('Save nahi hua — browser storage bhar gaya hai (screenshots zyada hain). Backup download karke purani entries saaf karo.'); throw e; } }
function stratEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function stratStats(arr){
  const trades=arr.filter(e=>e.result!=='No Trade');
  const wins=trades.filter(e=>e.result==='TP1 Hit'||e.result==='TP2 Hit').length;
  const losses=trades.filter(e=>e.result==='SL Hit').length;
  const decided=wins+losses;
  return {total:arr.length,trades:trades.length,wins,losses,
          wr:decided?Math.round(wins/decided*100):null,
          avgRR:(typeof avgRR==='function'?avgRR(arr,e=>e.result!=='No Trade'):null)};
}

function renderStrategy(key){
  const cfg=STRAT_CONFIG[key];
  if(!cfg) return;
  const arr=stratLoad(key).slice().sort((a,b)=>b.id-a.id);
  const s=stratStats(arr);
  const today=new Date().toISOString().slice(0,10);
  const p='strat-'+key+'-';

  let html='';
  html+='<div class="month-hero"><div><div class="mh-title">Strategy Journal</div>'
      +'<div class="mh-month">'+cfg.icon+' '+cfg.name+'</div>'
      +'<div class="mh-sub">Sirf is strategy ke setups · <span>har setup likhna hai, win ho ya loss</span></div></div>'
      +'<div class="mh-balance"><div class="mh-bal-lbl">Win Rate</div>'
      +'<div class="mh-bal-val" style="color:var(--gold)">'+(s.wr===null?'—':s.wr+'%')+'</div>'
      +'<div class="mh-bal-delta" style="color:var(--text2)">'+s.wins+'W · '+s.losses+'L</div></div></div>';

  // Stats — sirf is strategy ke
  html+='<div class="stats-row">'
    +'<div class="scard gold"><div class="sc-lbl">Total Setups</div><div class="sc-val gold">'+s.total+'</div></div>'
    +'<div class="scard blue"><div class="sc-lbl">Trades Liye</div><div class="sc-val blue">'+s.trades+'</div></div>'
    +'<div class="scard green"><div class="sc-lbl">Wins</div><div class="sc-val green">'+s.wins+'</div></div>'
    +'<div class="scard red"><div class="sc-lbl">Losses</div><div class="sc-val red">'+s.losses+'</div></div>'
    +'<div class="scard purple"><div class="sc-lbl">Win Rate</div><div class="sc-val purple">'+(s.wr===null?'—':s.wr+'%')+'</div></div>'
    +'<div class="scard gold"><div class="sc-lbl">Average RR</div><div class="sc-val gold">'+(typeof rrText==='function'?rrText(s.avgRR):'—')+'</div></div>'
    +'</div>';

  // Rules — Hassan baad me batayega
  html+='<div class="add-section"><div class="section-title">'+cfg.name+' Rules</div>'
    +'<ul style="list-style:none;display:grid;gap:7px;font-size:13px;color:var(--text2);line-height:1.5;">'
    +(cfg.rules?cfg.rules.map(r=>'<li>'+r+'</li>').join('')
               :'<li>📌 <strong style="color:var(--text)">'+cfg.name+':</strong> Rules Hassan baad me batayega.</li>')
    +'<li>📝 <strong style="color:var(--gold)">Har setup journal me likhna hai — win ho ya loss, trade liya ho ya na liya ho.</strong> Sirf win wale ginne se asal hisab nahi banta.</li>'
    +'</ul></div>';

  // Form
  html+='<div class="add-section"><div class="section-title">Naya Setup Likho — '+cfg.name+'</div>'
    +'<div class="form-grid">'
    +'<div class="fg"><label>Date</label><input type="date" id="'+p+'date" value="'+today+'"></div>'
    +'<div class="fg"><label>Pair</label><select id="'+p+'pair">'+STRAT_PAIRS.map(x=>'<option>'+x+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Session</label><select id="'+p+'session">'+STRAT_SESSIONS.map(x=>'<option>'+x+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Direction</label><select id="'+p+'dir" onchange="rrLive(\''+p+'\')"><option>Buy</option><option>Sell</option></select></div>'
    +'<div class="fg"><label>Result</label><select id="'+p+'result">'+STRAT_RESULTS.map(x=>'<option>'+x+'</option>').join('')+'</select></div>'
    +(cfg.models?'<div class="fg"><label>Entry Model</label><select id="'+p+'model">'+cfg.models.map(x=>'<option>'+x+'</option>').join('')+'</select></div>':'')
    +'</div>'
    +(cfg.checklist?'<div style="margin-top:12px;"><div class="section-title">Checklist</div><div class="form-grid">'
      +cfg.checklist.map((c,i)=>'<label style="display:flex;align-items:center;gap:8px;background:var(--s3);border:1px solid var(--border2);border-radius:7px;padding:8px 10px;font-size:12px;color:var(--text2);cursor:pointer;"><input type="checkbox" id="'+p+'c-'+i+'" style="width:16px;height:16px;accent-color:var(--gold);"> '+c+'</label>').join('')
      +'</div></div>':'')
    +'<div class="form-grid" style="margin-top:12px;">'
    +'<div class="fg"><label>Entry Price</label><input type="number" step="any" id="'+p+'entry" oninput="rrLive(\''+p+'\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>SL</label><input type="number" step="any" id="'+p+'sl" oninput="rrLive(\''+p+'\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>TP1</label><input type="number" step="any" id="'+p+'tp1" oninput="rrLive(\''+p+'\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>TP2</label><input type="number" step="any" id="'+p+'tp2" oninput="rrLive(\''+p+'\')" placeholder="0.00"></div>'
    +'</div>'
    +(typeof rrLiveHtml==='function'?rrLiveHtml(p):'')
    +'<div class="fg" style="margin-top:12px;"><label>Notes</label><input type="text" id="'+p+'notes" placeholder="Setup kaisa tha, kya seekha..."></div>'
    +shotFieldHtml()
    +'<div class="form-actions"><button class="btn btn-gold" onclick="stratAdd(\''+key+'\')">Setup Save Karo</button></div>'
    +'</div>';

  // Table
  html+='<div class="trades-wrap"><div class="tw-header"><span class="tw-title">'+cfg.name+' Setups</span>'
      +'<span style="display:flex;align-items:center;gap:8px;"><span class="tw-badge">'+arr.length+' entries</span>'
      +'<button class="btn btn-ghost" style="padding:6px 14px;font-size:12px;" onclick="stratExport(\''+key+'\')">⬇ Excel Export</button></span></div><div class="tbl-wrap"><table>'
      +'<thead><tr><th>Date</th><th>Pair</th><th>Session</th><th>Dir</th>'
      +(cfg.models?'<th>Model</th>':'')
      +(cfg.checklist?'<th>Checklist</th>':'')
      +'<th>Entry</th><th>SL</th><th>TP1</th><th>TP2</th><th>RR</th><th>Result</th><th>📷</th><th>Notes</th><th></th></tr></thead><tbody>';
  if(!arr.length){
    html+='<tr class="empty-row"><td colspan="'+(13+(cfg.checklist?1:0)+(cfg.models?1:0))+'">Abhi koi setup nahi likha. Pehla setup upar se save karo.</td></tr>';
  } else {
    for(const e of arr){
      const rb=e.result==='TP1 Hit'||e.result==='TP2 Hit'?'bw':e.result==='SL Hit'?'bl':e.result==='Breakeven'?'bb':'bo';
      const checks=cfg.checklist?cfg.checklist.map((c,i)=>'<span class="badge '+((e.checks&&e.checks[i])?'bw':'bl')+'" style="margin:1px;">'+((e.checks&&e.checks[i])?'✓':'✕')+' '+c+'</span>').join(''):'';
      html+='<tr><td>'+stratEsc(e.date)+'</td><td><span class="badge bo">'+stratEsc(e.pair||'XAUUSD')+'</span></td><td>'+stratEsc(e.session)+'</td>'
        +'<td><span class="badge '+(e.dir==='Buy'?'bw':'bl')+'">'+stratEsc(e.dir)+'</span></td>'
        +(cfg.models?'<td>'+stratEsc(e.model||'—')+'</td>':'')
        +(cfg.checklist?'<td style="white-space:normal;min-width:180px;">'+checks+'</td>':'')
        +'<td class="entry-cell">'+stratEsc(e.entry||'—')+'</td><td class="entry-cell">'+stratEsc(e.sl||'—')+'</td>'
        +'<td class="entry-cell">'+stratEsc(e.tp1||'—')+'</td><td class="entry-cell">'+stratEsc(e.tp2||'—')+'</td>'
        +'<td><span class="badge bo" title="TP1 RR: '+(typeof rrText==='function'?rrText(entryRR1(e)):'—')+'">'+(typeof rrText==='function'?rrText(entryRR(e)):'—')+'</span></td>'
        +'<td><span class="badge '+rb+'">'+stratEsc(e.result)+'</span></td>'
        +'<td>'+(window.nxThumbCell?nxThumbCell(cfg.storageKey,e):'—')+'</td>'
        +'<td style="white-space:normal;min-width:120px;color:var(--text2);">'+stratEsc(e.notes||'')+'</td>'
        +'<td><button class="del-btn" title="Delete" onclick="stratDelete(\''+key+'\','+e.id+')">✕</button></td></tr>';
    }
  }
  html+='</tbody></table></div></div>';

  document.getElementById('mainContent').innerHTML=html;
}

function stratAdd(key){
  const p='strat-'+key+'-';
  const v=id=>document.getElementById(p+id).value;
  const cfg=STRAT_CONFIG[key];
  const entry={
    id:Date.now(),
    checks:cfg.checklist?cfg.checklist.map((c,i)=>document.getElementById(p+'c-'+i).checked):undefined,
    date:v('date'), pair:v('pair'), session:v('session'), dir:v('dir'), result:v('result'),
    model:cfg.models?v('model'):undefined,
    entry:v('entry'), sl:v('sl'), tp1:v('tp1'), tp2:v('tp2'),
    rr:(typeof calcRR==='function'?(calcRR(v('dir'),v('entry'),v('sl'),v('tp2'))??calcRR(v('dir'),v('entry'),v('sl'),v('tp1'))):null),
    rr1:(typeof calcRR==='function'?calcRR(v('dir'),v('entry'),v('sl'),v('tp1')):null),
    notes:v('notes'),
    shot:window.nxShotTake?nxShotTake():''
  };
  const arr=stratLoad(key); arr.push(entry); stratSave(key,arr);
  if(typeof toast==='function') toast(STRAT_CONFIG[key].name+' setup save ho gaya.');
  renderStrategy(key);
}

function stratDelete(key,id){
  if(!confirm('Ye setup delete kar dun?')) return;
  stratSave(key,stratLoad(key).filter(e=>e.id!==id));
  if(typeof toast==='function') toast('Setup delete ho gaya.');
  renderStrategy(key);
}

// ── EXCEL EXPORT ──────────────────────────────────────────
function stratExport(key){
  const cfg=STRAT_CONFIG[key];
  const arr=stratLoad(key).slice().sort((a,b)=>a.id-b.id);
  if(!arr.length){ if(typeof toast==='function') toast('Export ke liye pehle koi setup save karo.'); return; }
  const rows=arr.map(e=>{
    const r={'Date':e.date||'', 'Pair':e.pair||'XAUUSD', 'Session':e.session||'', 'Direction':e.dir||''};
    if(cfg.models) r['Entry Model']=e.model||'';
    if(cfg.checklist) cfg.checklist.forEach((c,i)=>{ r[c]=(e.checks&&e.checks[i])?'Yes':'No'; });
    r['Entry']=e.entry||''; r['SL']=e.sl||''; r['TP1']=e.tp1||''; r['TP2']=e.tp2||'';
    r['RR (TP2)']=(typeof entryRR==='function'&&entryRR(e)!==null)?entryRR(e):'';
    r['RR (TP1)']=(typeof entryRR1==='function'&&entryRR1(e)!==null)?entryRR1(e):'';
    r['Result']=e.result||''; r['Screenshot']=e.shot?'Yes':'No'; r['Notes']=e.notes||'';
    return r;
  });
  const ws=XLSX.utils.json_to_sheet(rows);
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,cfg.name.slice(0,31));
  XLSX.writeFile(wb,cfg.name.replace(/[^A-Za-z0-9]+/g,'-')+'-Journal.xlsx');
  if(typeof toast==='function') toast(cfg.name+' journal Excel me export ho gaya.');
}
