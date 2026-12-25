/* Manual forward tests. No signals or orders are automated. */
let ftStrategy='morning',ftEdit=null,ftPeriod='Week',ftDate=null;
const ftFmt=(x,d=2)=>x==null?'—':x===Infinity?'∞':Number(x).toFixed(d);
const ftMoney=x=>x==null?'—':'$'+ftFmt(x,2);
function ftNow(){const n=new Date(Date.now()+5*3600000);return n.toISOString().slice(0,16);}
function ftPeriodDates(){const day=ftDate||JC.isoDate();if(ftPeriod==='Month'){const start=day.slice(0,7)+'-01',n=new Date(start+'T00:00:00Z');n.setUTCMonth(n.getUTCMonth()+1);return [start,JC.addDays(n.toISOString().slice(0,10),-1)];}const s=JC.weekStart(day);return [s,JC.addDays(s,6)];}
function ftCards(rows){const s=FT.stats(rows);return '<div class="stats-row">'+[['Closed / 100',s.closed+' / 100'],['Win / Loss / BE',s.wins+' / '+s.losses+' / '+s.be],['Win rate',s.wr==null?'—':ftFmt(s.wr)+'%'],['Profit factor',ftFmt(s.pf)],['Net R',ftFmt(s.netR)],['Drawdown R',ftFmt(s.dd)],['Net pips',ftFmt(s.netPips)],['Avg duration',s.avgMinutes==null?'—':ftFmt(s.avgMinutes/60,1)+'h'],['Max loss streak',s.streak],['Open / missed',s.open+' / '+s.missed],['Rule-confirmed',s.valid+' / '+s.closed]].map(([k,v])=>'<div class="scard gold"><div class="sc-lbl">'+E(k)+'</div><div class="sc-val review-metric">'+E(v)+'</div></div>').join('')+'</div><p class="muted">Price-based results; cost coverage '+s.knownCosts+'/'+s.closed+' closed. Missing costs are treated as zero, so returns may be overstated. Drawdown uses closed-trade R, not intratrade equity.</p>';}
function ftSetStrategy(v){ftStrategy=v;ftEdit=null;renderForward();}
function ftSetPeriod(v){ftPeriod=v;renderForward();}
function ftSetDate(v){ftDate=v||JC.isoDate();renderForward();}
function ftForm(e,settings){const now=ftNow(),entry=e.entry_at||now;const priceAttrs='step="any" min="0" oninput="ftPreview()"';
 return '<div class="add-section" id="ft-form"><div class="section-title">'+(ftEdit?'Edit trade':'Log trade')+'</div><div class="form-grid">'
 +fieldSelect('ft-model','Entry model',FT.models[ftStrategy],e.model||FT.models[ftStrategy][0])
 +fieldSelect('ft-direction','Direction',['BUY','SELL'],e.direction||'SELL','onchange="ftPreview()"')
 +fieldSelect('ft-status','Status',['Open','Closed','Missed'],e.status||'Open','onchange="ftPreview()"')
 +fieldInput('ft-entry-at','Entry time (PKT)',entry,'datetime-local','onchange="ftPreview()"')
 +fieldInput('ft-entry','Entry price',e.entry_price,'number',priceAttrs)
 +fieldInput('ft-sl','Stop loss',e.sl,'number',priceAttrs)
 +fieldInput('ft-tp','Take profit',e.tp,'number',priceAttrs)
 +'<div class="fg"><label>Target helper</label><button type="button" class="btn btn-ghost" onclick="ftAutoTP()">Calculate TP</button>'+(ftStrategy==='midnight'?'<input id="ft-rr-target" type="number" step="0.1" min="0.1" value="'+E(e.id&&FT.details(e).rr>0?ftFmt(FT.details(e).rr,4):2)+'" aria-label="Target RR">':'<span class="muted">1:3 RR</span>')+'</div>'
 +fieldInput('ft-exit-at','Exit time (PKT)',e.exit_at,'datetime-local','onchange="ftPreview()"')
 +fieldInput('ft-exit','Exit price',e.exit_price,'number',priceAttrs)
 +fieldInput('ft-lot','Lot size (optional)',e.id?e.lot_size:settings.forwardLot,'number',priceAttrs)
 +fieldText('ft-notes','Notes (optional)',e.notes)+'</div>'
 +'<details class="optional-fields"><summary>Optional details &amp; FVG calculator</summary><div class="form-grid">'
 +fieldInput('ft-range-high','Range high',e.range_high,'number',priceAttrs)+fieldInput('ft-range-low','Range low',e.range_low,'number',priceAttrs)
 +fieldInput('ft-fvg-high','FVG high',e.fvg_high,'number',priceAttrs)+fieldInput('ft-fvg-low','FVG low',e.fvg_low,'number',priceAttrs)
 +(ftStrategy==='morning'?'<div class="fg wide"><button class="btn btn-ghost" onclick="ftAutoPlan()">Generate FVG SL + 1:3 TP</button></div>':'')
 +fieldInput('ft-contract','Contract oz / lot (broker setting)',e.id?e.contract_size:settings.forwardContract,'number',priceAttrs)
 +fieldInput('ft-cost','Extra round-trip costs ($/oz)',e.cost_price,'number',priceAttrs)+fieldInput('ft-actual','Actual broker net P&L (USD)',e.actual_pnl_usd,'number','step="any" oninput="ftPreview()"')
 +fieldSelect('ft-rules','Rules followed?',['Unknown','Yes','No'],e.rules_followed||'Unknown')+fieldSelect('ft-source','Evidence type',['Chart-only','Demo broker'],e.source||'Chart-only')
 +fieldText('ft-proof','Screenshot reference',e.proof)+'</div><p class="muted">All optional. Enter the broker contract size once for monetary estimates; chart prices and actual fills remain manual.</p></details>'
 +'<div class="rr-preview" id="ft-preview"></div><div class="form-actions"><button class="btn btn-gold" id="ft-save" onclick="ftSave()">'+(ftEdit?'Update record':'Save record')+'</button><button class="btn btn-ghost" onclick="ftEdit=null;renderForward()">Clear / cancel</button></div></div>';
}
function ftAutoTP(){const t=ftRead(),d=t.direction==='BUY'?1:-1,rr=ftStrategy==='morning'?3:fnum('ft-rr-target'),risk=d*(t.entry_price-t.sl);if(t.entry_price===null||t.sl===null||!(risk>0&&rr>0)){toast('Enter valid entry and SL first.','error');return;}document.getElementById('ft-tp').value=JC.round(t.entry_price+d*risk*rr,6);ftPreview();}
function ftRead(){const entry=fval('ft-entry-at');return {strategy:ftStrategy,model:fval('ft-model'),direction:fval('ft-direction'),status:fval('ft-status'),trade_date:entry.slice(0,10),entry_at:entry,exit_at:fval('ft-exit-at'),entry_price:fnum('ft-entry'),sl:fnum('ft-sl'),tp:fnum('ft-tp'),exit_price:fnum('ft-exit'),range_high:fnum('ft-range-high'),range_low:fnum('ft-range-low'),fvg_high:fnum('ft-fvg-high'),fvg_low:fnum('ft-fvg-low'),cost_price:fnum('ft-cost'),lot_size:fnum('ft-lot'),contract_size:fnum('ft-contract'),actual_pnl_usd:fnum('ft-actual'),rules_followed:fval('ft-rules'),source:fval('ft-source'),proof:fval('ft-proof'),notes:fval('ft-notes')};}
function ftAutoPlan(){const t=ftRead();if(ftStrategy==='morning'){const p=FT.plan(t);if(!p){toast('Enter entry and the correct FVG boundary first.','error');return;}document.getElementById('ft-sl').value=p.sl;document.getElementById('ft-tp').value=p.tp;}else{const d=t.direction==='BUY'?1:-1,rr=fnum('ft-rr-target'),risk=d*(t.entry_price-t.sl);if(t.entry_price===null||t.sl===null||!(risk>0&&rr>0)){toast('Enter valid entry, SL and RR first.','error');return;}document.getElementById('ft-tp').value=JC.round(t.entry_price+d*risk*rr,6);}ftPreview();}
function ftPreview(){const el=document.getElementById('ft-preview');if(!el)return;const t=ftRead(),x=FT.details(t),warnings=FT.warnings(t);const result=t.status==='Closed'&&x.r!==null?(x.r>0?'Win':x.r<0?'Loss':'BE'):t.status;const msg=['Result: '+result,'SL: '+ftMoney(x.risk)+' / '+ftFmt(x.riskPips)+' pips','RR: '+(x.rr==null?'—':'1:'+ftFmt(x.rr)),'TP: '+ftFmt(x.rewardPips)+' pips','Est. risk: '+ftMoney(x.estimatedRiskUSD),'Est. reward: '+ftMoney(x.estimatedRewardUSD),'Est. P&L: '+ftMoney(x.estimatedPnlUSD),'Price R: '+ftFmt(x.r,3),'Actual R: '+ftFmt(x.actualR,3),'Duration: '+JC.formatDuration(x.minutes)];el.textContent=msg.join(' · ')+(warnings.length?' | WARNING: '+warnings.join('; '):'');}
async function ftSave(){const btn=document.getElementById('ft-save');try{const t=FT.normalize({...ftRead(),id:ftEdit||Store.nextId(Store.snapshot().forward)});if(t.status!=='Closed'){t.exit_at='';t.exit_price=null;t.actual_pnl_usd=null;}const warnings=FT.warnings(t);if(warnings.length){if(!confirm(warnings.join('\n')+'\nLog as a rule violation?'))return;t.rules_followed='No';}btn.disabled=true;applyLocal(await Store.mutate(s=>{if(ftEdit)s.forward=s.forward.map(x=>x.id===ftEdit?t:x);else s.forward.push(t);if(t.lot_size>0)s.settings.forwardLot=t.lot_size;if(t.contract_size>0)s.settings.forwardContract=t.contract_size;}));ftEdit=null;renderForward();toast('Forward record saved locally.');}catch(e){toast(e.message,'error');btn.disabled=false;}}
function ftEditRow(id){ftEdit=id;renderForward();document.getElementById('ft-form')?.scrollIntoView({behavior:'smooth'});}
async function ftDelete(id){if(!confirm('Delete forward record?'))return;try{applyLocal(await Store.mutate(s=>{s.forward=s.forward.filter(t=>t.id!==id);}));ftEdit=null;renderForward();toast('Deleted.');}catch(e){toast(e.message,'error');}}
function ftTable(rows){return '<div class="ov-card" style="overflow:auto"><table style="min-width:820px;width:100%;text-align:left"><thead><tr>'+['Date / ID','Model','Side','Result','Entry / SL / TP','Exit','R','Pips','Time (PKT) / duration','Est. USD','Actions'].map(x=>'<th style="padding:8px">'+x+'</th>').join('')+'</tr></thead><tbody>'+[...rows].sort((a,b)=>b.id-a.id).map(t=>{const x=FT.details(t);return '<tr>'+[t.trade_date+' #'+t.id,t.model,t.direction,t.status==='Closed'&&x.r!==null?(x.r>0?'Win':x.r<0?'Loss':'BE'):t.status,[t.entry_price,t.sl,t.tp].map(z=>ftFmt(z)).join(' / '),ftFmt(t.exit_price),ftFmt(x.r,3),ftFmt(x.pips),[t.entry_at,t.exit_at].filter(Boolean).map(z=>z.replace('T',' ')).join(' → ')+' · '+JC.formatDuration(x.minutes),ftMoney(x.estimatedPnlUSD)].map(z=>'<td style="padding:8px;border-top:1px solid var(--border)">'+E(z)+'</td>').join('')+'<td><button class="btn btn-ghost" onclick="ftEditRow('+t.id+')">Edit</button> <button class="btn btn-ghost" onclick="ftDelete('+t.id+')">Delete</button></td></tr>';}).join('')+'</tbody></table>'+(rows.length?'':'<p class="muted">No records yet.</p>')+'</div>';}
async function ftSaveReview(){const [start,end]=ftPeriodDates(),review={strategy:ftStrategy,period:ftPeriod,start,end,notes:fval('ft-review'),improvements:fval('ft-improve'),updated_at:new Date().toISOString()};try{applyLocal(await Store.mutate(s=>{s.forwardReviews=s.forwardReviews.filter(x=>!(x.strategy===ftStrategy&&x.period===ftPeriod&&x.start===start));s.forwardReviews.push(review);}));renderForward();toast('Review saved.');}catch(e){toast(e.message,'error');}}

// ── SAB STRATEGIES — PREMIUM DASHBOARD ────────────────────
// Data har strategy tab ke apne localStorage journal se aata hai.
function ftJournalStats(){
  const strats=[
    {name:'CRT',icon:'🐢',key:'crt_journal_entries',color:'#22d47a'},
    {name:'Midnight Range Breakout',icon:'🌙',key:'midnight_journal_entries',color:'#a78bfa'},
    {name:'Morning Range Breakout',icon:'🌅',key:'morning_journal_entries',color:'#f5a623'},
    {name:'MS Fib 0.618 + FVG',icon:'📐',key:'msfib_journal_entries',color:'#4f8ef7'},
    {name:'Asia Session FVG',icon:'🌏',key:'asia_fvg_journal_entries',color:'#ff7ab6'}
  ];
  const isWin=e=>e.result==='TP1 Hit'||e.result==='TP2 Hit';
  const isLoss=e=>e.result==='SL Hit';
  // Quality: CRT me A+ TBS flag; baaki me poori checklist tick ho to quality setup.
  const isQuality=(s,e)=> s.key==='crt_journal_entries' ? !!e.aPlus
    : (Array.isArray(e.checks)&&e.checks.length>0&&e.checks.every(Boolean));
  // Aaj ki tareekh Pakistan time me
  const now=new Date(Date.now()+5*3600000);
  const today=now.toISOString().slice(0,10);
  const dow=(now.getUTCDay()+6)%7; // Monday=0
  const monday=new Date(now); monday.setUTCDate(now.getUTCDate()-dow);
  const weekStart=monday.toISOString().slice(0,10);
  const monthStart=today.slice(0,7)+'-01';
  const data=strats.map(s=>{
    let arr=[]; try{ arr=JSON.parse(localStorage.getItem(s.key))||[]; }catch(e){ arr=[]; }
    const trades=arr.filter(e=>e.result&&e.result!=='No Trade');
    const wins=trades.filter(isWin).length, losses=trades.filter(isLoss).length;
    const be=trades.filter(e=>e.result==='Breakeven').length;
    const decided=wins+losses;
    const wr=decided?Math.round(wins/decided*100):null;
    const quality=arr.filter(e=>isQuality(s,e)).length;
    const period=from=>{const p=arr.filter(e=>e.date&&e.date>=from&&e.date<=today);
      const w=p.filter(isWin).length,l=p.filter(isLoss).length;
      return {wins:w,wr:(w+l)?w/(w+l):0};};
    return {...s,arr,setups:arr.length,trades:trades.length,wins,losses,be,wr,quality,
      week:period(weekStart),month:period(monthStart)};
  });
  // Crown: sab se zyada wins; barabar hon to zyada win rate; phir bhi barabar to dono.
  const crownKeys=field=>{
    const max=Math.max(...data.map(d=>d[field].wins));
    if(max<=0) return [];
    const top=data.filter(d=>d[field].wins===max);
    const bestWr=Math.max(...top.map(d=>d[field].wr));
    return top.filter(d=>d[field].wr===bestWr).map(d=>d.key);
  };
  const weekCrowns=crownKeys('week'), monthCrowns=crownKeys('month');
  const maxSetups=Math.max(1,...data.map(d=>d.setups));
  const css='<style>'
    +'.ftd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:14px 0;}'
    +'.ftd-card{position:relative;background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;overflow:hidden;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;}'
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
    +'.ftd-quality{margin-top:10px;font-size:12px;color:var(--gold2);}'
    +'.ftd-chart{background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;margin:14px 0;}'
    +'.ftd-row{display:grid;grid-template-columns:minmax(110px,180px) 1fr 34px;align-items:center;gap:10px;margin:9px 0;font-size:12px;color:var(--text2);}'
    +'.ftd-row .ftd-bar{margin:0;}'
    +'@media(max-width:560px){.ftd-grid{grid-template-columns:1fr;}.ftd-row{grid-template-columns:96px 1fr 30px;}}'
    +'</style>';
  const cards=data.map(d=>{
    const badges=[weekCrowns.includes(d.key)?'<span class="ftd-badge">👑 Weekly Best</span>':'',
      monthCrowns.includes(d.key)?'<span class="ftd-badge">👑 Monthly Best</span>':''].join('');
    const crown=(weekCrowns.includes(d.key)||monthCrowns.includes(d.key))?'<div class="ftd-crown">👑</div>':'';
    const wlTotal=Math.max(1,d.wins+d.losses+d.be);
    return '<div class="ftd-card" style="--c:'+d.color+'">'+crown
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
  const crownNote=(weekCrowns.length||monthCrowns.length)
    ? '<p class="muted">👑 Crown us strategy ko milta hai jis ke is hafte / is mahine sab se zyada wins hon. Barabar hon to zyada win rate wala jeet-ta hai.</p>'
    : '<p class="muted">👑 Abhi koi best performer nahi — is hafte aur is mahine abhi koi win record nahi hua. Pehla win aate hi crown lag jayega.</p>';
  return css+'<div class="section-title">🏆 Sab Strategies — Forward Testing Dashboard</div>'
    +'<div class="ftd-grid">'+cards+'</div>'+chart+crownNote
    +'<p class="muted">Ye numbers har strategy tab ke apne journal se auto aate hain. Win rate sirf win/loss par hai, breakeven aur no-trade shamil nahi. ⭐ Quality = CRT me A+ TBS, baaki strategies me poori checklist wale setups.</p>';
}
function renderForward(){
  // Purana Forward Testing content hata diya gaya hai (Hassan ki marzi).
  // Tab me sirf sab strategies ke journal stats dikhte hain.
  // Purana forward data localStorage me waisa hi para hai, delete nahi hua.
  document.getElementById('mainContent').innerHTML=ftJournalStats();
}
