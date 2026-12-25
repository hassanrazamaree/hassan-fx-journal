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

// ── SAB STRATEGIES KE JOURNAL STATS ───────────────────────
// Data har strategy tab ke apne localStorage journal se aata hai.
function ftJournalStats(){
  const strats=[
    ['🐢 CRT','crt_journal_entries'],
    ['🌙 Midnight Range Breakout','midnight_journal_entries'],
    ['🌅 Morning Range Breakout','morning_journal_entries'],
    ['📐 MS Fib 0.618 + FVG','msfib_journal_entries'],
    ['🌏 Asia Session FVG','asia_fvg_journal_entries']
  ];
  const rows=strats.map(([name,key])=>{
    let arr=[]; try{ arr=JSON.parse(localStorage.getItem(key))||[]; }catch(e){ arr=[]; }
    const trades=arr.filter(e=>e.result!=='No Trade');
    const wins=trades.filter(e=>e.result==='TP1 Hit'||e.result==='TP2 Hit').length;
    const losses=trades.filter(e=>e.result==='SL Hit').length;
    const be=trades.filter(e=>e.result==='Breakeven').length;
    const decided=wins+losses;
    const wr=decided?Math.round(wins/decided*100)+'%':'—';
    return '<tr>'+[name,arr.length,trades.length,wins,losses,be,wr].map(z=>'<td style="padding:8px;border-top:1px solid var(--border)">'+E(z)+'</td>').join('')+'</tr>';
  }).join('');
  return '<div class="section-title">Sab Strategies — Journal Stats</div>'
    +'<div class="ov-card" style="overflow:auto"><table style="min-width:640px;width:100%;text-align:left">'
    +'<thead><tr>'+['Strategy','Total Setups','Trades Liye','Wins','Losses','Breakeven','Win Rate'].map(x=>'<th style="padding:8px">'+x+'</th>').join('')+'</tr></thead>'
    +'<tbody>'+rows+'</tbody></table>'
    +'<p class="muted">Ye numbers har strategy tab ke apne journal se aate hain. Win rate sirf win/loss par hai, breakeven aur no-trade shamil nahi.</p></div>';
}
function renderForward(){const state=Store.snapshot(),rows=state.forward.filter(t=>t.strategy===ftStrategy),e=rows.find(t=>t.id===ftEdit)||{},[start,end]=ftPeriodDates(),period=FT.periodRows(rows,start,end),old=state.forwardReviews.find(t=>t.strategy===ftStrategy&&t.period===ftPeriod&&t.start===start)||{};const rules=ftStrategy==='morning'?'Fixed UTC+5 · H1 9–12 · M15 close breakout + directional FVG · boundary ± $2 SL · max $20 SL · 1:3 RR.':'Midnight range · 1, 2 and 4 AM H1 candles in winter (original seasonal rule) · breakout / retest · log actual confirmation, SL and TP. Confirm exact timing in your manual plan.';
 document.getElementById('mainContent').innerHTML=ftJournalStats()+'<div class="phase-header"><h2>Manual Forward Testing</h2><p>Two separate samples · 100 closed trades each · no daily cap · not included in existing journal balance.</p></div><div class="form-actions">'+Object.entries(FT.strategies).map(([k,v])=>'<button class="btn '+(ftStrategy===k?'btn-gold':'btn-ghost')+'" onclick="ftSetStrategy(\''+k+'\')">'+E(v)+' · '+FT.stats(state.forward.filter(t=>t.strategy===k)).closed+'/100</button>').join('')+'</div><div class="ov-card"><strong>'+E(FT.strategies[ftStrategy])+'</strong><p>'+E(rules)+'</p></div>'+ftCards(rows)+'<div class="ov-card" style="overflow:auto"><div class="ov-card-title">Entry-model breakdown</div><table style="min-width:480px;width:100%"><thead><tr><th>Model</th><th>Closed</th><th>Win %</th><th>PF</th><th>Net R</th></tr></thead><tbody>'+FT.models[ftStrategy].map(m=>{const s=FT.stats(rows.filter(t=>t.model===m));return '<tr>'+[m,s.closed,ftFmt(s.wr),ftFmt(s.pf),ftFmt(s.netR)].map(z=>'<td style="padding:8px">'+E(z)+'</td>').join('')+'</tr>';}).join('')+'</tbody></table></div>'+ftForm(e,state.settings)+'<div class="section-title">Trade history</div>'+ftTable(rows)+'<div class="section-title">Weekly / monthly review</div><div class="form-grid">'+fieldSelect('ft-period','Period',['Week','Month'],ftPeriod,'onchange="ftSetPeriod(this.value)"')+fieldInput('ft-date','Date in period',ftDate||JC.isoDate(),'date','onchange="ftSetDate(this.value)"')+'</div><p class="muted">'+E(start)+' to '+E(end)+' · closed trades grouped by exit date, PKT.</p>'+ftCards(period)+'<div class="add-section"><div class="form-grid">'+fieldText('ft-review','Review notes',old.notes)+fieldText('ft-improve','Improvements / mistakes',old.improvements)+'</div><button class="btn btn-gold" onclick="ftSaveReview()">Save review</button></div><div class="section-title">Strategy comparison · all records</div><div class="ov-card" style="overflow:auto"><table style="min-width:560px;width:100%"><thead><tr><th>Strategy</th><th>Closed</th><th>Win %</th><th>PF</th><th>Net R</th><th>DD R</th></tr></thead><tbody>'+Object.entries(FT.strategies).map(([k,n])=>{const s=FT.stats(state.forward.filter(t=>t.strategy===k));return '<tr>'+[n,s.closed,ftFmt(s.wr),ftFmt(s.pf),ftFmt(s.netR),ftFmt(s.dd)].map(z=>'<td style="padding:8px">'+E(z)+'</td>').join('')+'</tr>';}).join('')+'</tbody></table></div>';ftPreview();
}
