/* New journal fields, rules, review and local workbook controls. */
const E=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fval=id=>document.getElementById(id)?.value??'';
const fnum=id=>JC.num(fval(id));
const phaseTrades=()=>allTrades.filter(t=>activePhase===0?t.month_num<0:Math.floor(t.month_num/100)===activePhase);
const nice=(v)=>v==null?'—':String(v);
const STRATEGIES=['Liquidity Sweep + FVG','Supply / Demand Rejection','Market Structure + Fib 0.618 + FVG','Range Breakout / Retest'];
let strategyFilter='All',kindFilter='All',reviewDate=null;
function optionList(list,value){return [...new Set([...list,...(value&&!list.includes(value)?[value]:[])])].map(v=>'<option value="'+E(v)+'" '+(v===value?'selected':'')+'>'+E(v)+'</option>').join('');}
function fieldSelect(id,label,options,value,attrs=''){return '<div class="fg"><label for="'+id+'">'+E(label)+'</label><select id="'+id+'" '+attrs+'>'+optionList(options,value)+'</select></div>';}
function fieldInput(id,label,value='',type='text',attrs=''){return '<div class="fg"><label for="'+id+'">'+E(label)+'</label><input type="'+type+'" id="'+id+'" value="'+E(value)+'" '+attrs+'></div>';}
function fieldText(id,label,value='',placeholder=''){return '<div class="fg wide"><label for="'+id+'">'+E(label)+'</label><textarea id="'+id+'" rows="2" placeholder="'+E(placeholder)+'">'+E(value)+'</textarea></div>';}
function defaultDate(monthNum){
 const today=JC.isoDate();
 if(monthNum<0){const m=DEMO_MONTHS[-monthNum-1];if(m&&m.full){const mo=demoMonthISO(-monthNum-1);return today.startsWith(mo)?today:mo+'-01';}}
 return today;
}
function rulePanel(date,excludeId){
 const d=JC.daily(phaseTrades(),date,excludeId);
 return '<div class="rulebar '+(d.stop?'stopped':'')+'"><div><strong>'+(d.stop?'DAY CLOSED — '+E(d.reasons.join(' / ')):'Daily discipline · '+E(date))+'</strong><p>One structure, one direction. Wait for your own confirmation. Stop after 2 wins, 2 losses or 3 executed trades.</p></div><div class="rulecounts"><span><b>'+d.total+'/3</b> Trades</span><span><b class="green-text">'+d.wins+'/2</b> Wins</span><span><b class="red-text">'+d.losses+'/2</b> Losses</span></div></div>';
}
function renderTradeForm(monthNum,sectionLabel,saveBtnLabel,isDemo){
 const e=allTrades.find(t=>t.id===editingTradeId)||{};
 const date=e.trade_date||defaultDate(monthNum);
 const prefs=Store.snapshot().settings;
 const chk=JC.checklist.map(([k,l,opts])=>fieldSelect('q-'+k,l,opts.split(' / '),e[k]||'Unknown')).join('');
 const checked=['displacement','choch','engulf','retest'].map((k,i)=>'<label class="check-chip"><input type="checkbox" id="f-'+k+'" '+(e[k]===true?'checked':'')+'> '+['Displacement','CHoCH','Engulf Candle','Retest'][i]+'</label>').join('');
 return '<div class="add-section fade-in"><div class="section-title">'+(e.id?'Edit Trade':E(sectionLabel))+'</div>'
 +'<div id="daily-rule">'+rulePanel(date,e.id)+'</div>'
 +'<div class="form-grid" style="margin-top:12px">'
 +fieldInput('f-date','Date (PKT)',date,'date','onchange="refreshRule();previewRR()"')
 +fieldSelect('f-kind','Record type',['Executed','Simulation','Missed'],e.record_type||'Executed','onchange="updateKind()"')
 +fieldInput('f-strategy','Strategy',e.strategy||'','text','list="strategy-options" placeholder="Select or type strategy"')
 +'<datalist id="strategy-options">'+STRATEGIES.map(x=>'<option value="'+E(x)+'"></option>').join('')+'</datalist>'
 +fieldSelect('f-pair','Pair',PAIRS.map(p=>p.v),e.pair||'XAUUSD','onchange="journalPairChanged()"')
 +fieldSelect('f-dir','Direction',['BUY','SELL'],e.direction||'SELL','onchange="previewRR()"')
 +fieldInput('f-entry-time','Entry time (PKT)',e.entry_time,'time','onchange="previewRR()"')
 +fieldInput('f-exit-time','Exit time (PKT)',e.exit_time,'time','onchange="previewRR()"')
 +fieldInput('f-entry','Entry',e.entry_price,'number','step="any" oninput="previewRR()"')
 +fieldInput('f-sl','Initial stop loss',e.sl,'number','step="any" oninput="previewRR()"')
 +fieldInput('f-tp','Original take profit',e.tp,'number','step="any" oninput="previewRR()"')
 +fieldInput('f-exit','Actual exit price',e.exit_price,'number','step="any" oninput="previewRR()"')
 +fieldInput('f-lot','Lot size',e.id?e.lot_size:prefs['lot_'+(e.pair||'XAUUSD')],'number','min="0" step="any" oninput="previewRR()"')
 +fieldSelect('f-result','Result',['Open','Win','Loss','BE','Missed'],e.result||'Open','onchange="onResultChange()"')
 +fieldInput('f-pnl','Realized P&L ('+(e.account_currency||(isDemo?'USC':'USD'))+')',e.pnl_input,'number','step="any" oninput="previewRR()"')
 +fieldText('f-notes','Notes (optional)',e.notes)
 +'</div><details class="optional-fields"><summary>Optional details &amp; discipline checklist</summary><div class="form-grid">'
 +fieldInput('f-exit-date','Exit date (if different)',e.exit_date,'date','onchange="previewRR()"')
 +fieldSelect('f-style','Trading style',[...TRADING_STYLES,'Unknown'],e.trading_style||'Intraday','onchange="onStyleChange()"')
 +fieldSelect('f-confluence','Timeframe alignment',[...CONFLUENCE_OPTIONS,'Unknown'],e.confluence||STYLE_CONFLUENCE.Intraday)
 +fieldSelect('f-entry-tf','Entry timeframe',[...ENTRY_TIMEFRAMES,'Unknown'],e.entry_timeframe||'M1')
 +fieldSelect('f-session','Session',[...SESSIONS,'Unknown'],e.session||'Unknown')
 +fieldInput('f-contract','Contract units / lot (broker specification)',e.id?e.contract_size:prefs['contract_'+(e.pair||'XAUUSD')],'number','min="0" step="any" oninput="previewRR()"')
 +'<div class="fg wide"><label>Price / lot calculations (USD quote pairs)</label><div class="form-actions"><button class="btn btn-ghost" onclick="useEstimatedRisk()">Use calculated initial risk</button><button class="btn btn-ghost" onclick="useSimulatedResult()">Calculate simulation result</button></div><p class="muted">Actual broker P&amp;L remains manual; estimates exclude fees and are not verified fills. Enter contract size for your account type once.</p></div>'
 +fieldSelect('f-currency','P&L / risk units',['USC','USD'],e.account_currency||(isDemo?'USC':'USD'),'onchange="previewRR()"')
 +fieldInput('f-risk','Initial risk amount',e.risk_input,'number','min="0" step="any" oninput="previewRR()"')
 +fieldInput('f-rr','Planned RR',e.rr_ratio,'text','readonly')
 +fieldText('f-currency-note','Currency / broker note',e.currency_note,'Demo USD read as USC for practice (if applicable)')
 +fieldSelect('f-bias','Market structure bias',['Unknown','Bullish','Bearish','Range','Mixed'],e.bias||'Unknown')
 +fieldInput('f-structure-tf','Structure timeframe',e.structure_tf,'text','placeholder="M5 / M15"')
 +fieldInput('f-sweep','Swept level',e.sweep_level)
 +fieldSelect('f-poi','POI',['Unknown','FVG','OB','Supply','Demand','iFVG','Other','N/A'],e.poi_type||'Unknown')
 +fieldInput('f-zone','POI zone',e.poi_zone,'text','placeholder="Price / area"')
 +fieldText('f-trigger','Entry logic & independent trigger',e.trigger,'Why here? What confirmation was observed?')
 +'<div class="fg wide"><label>Existing confluence confirmations (tick observed only)</label><div class="check-chips">'+checked+'</div></div>'
 +'</div><div class="form-subtitle">Discipline checklist</div><p class="muted">Optional: unknown answers are not failures.</p><div class="check-grid">'+chk+'</div><div class="form-grid">'
 +fieldText('f-exit-reason','Exit or missed-entry reason',e.exit_reason)
 +fieldSelect('f-post-outcome','Original TP/SL after early exit',['Unknown','TP','SL','Neither','N/A'],e.post_exit_outcome||'Unknown')
 +fieldText('f-mistakes','Mistakes / what to improve',e.mistakes)
 +fieldText('f-good','What worked / repeat',e.good_behavior)
 +'<div class="fg wide"><label for="f-proof">Source / chart reference (optional)</label><input id="f-proof" value="'+E(e.actual_source)+'" placeholder="Screenshot filename or broker evidence"></div>'
 +'</div></details><div class="rr-preview" id="rr-preview"></div><div class="form-actions"><button class="btn btn-gold" id="add-btn" onclick="submitTrade('+monthNum+')">'+(e.id?'Update record':'Save record')+'</button><button class="btn btn-ghost" onclick="clearForm()">Clear / cancel</button></div></div>';
}
function refreshRule(){const node=document.getElementById('daily-rule');if(node)node.innerHTML=rulePanel(fval('f-date'),editingTradeId);}
function updateKind(){
 const r=document.getElementById('f-result');
 if(!r)return;
 if(fval('f-kind')==='Missed'){r.value='Missed';r.disabled=true;}
 else{if(r.value==='Missed')r.value='Open';r.disabled=false;}
 onResultChange();
}
function previewRR(){
 const rr=JC.plannedRR({entry_price:fnum('f-entry'),sl:fnum('f-sl'),tp:fnum('f-tp'),direction:fval('f-dir')});
 const el=document.getElementById('rr-preview');if(!el)return;
 const pnlLabel=document.querySelector?.('label[for="f-pnl"]');if(pnlLabel)pnlLabel.textContent='Realized P&L ('+fval('f-currency')+')';
 const risk=JC.toUSD(fnum('f-risk'),fval('f-currency')),pnl=JC.toUSD(fnum('f-pnl'),fval('f-currency'));
 document.getElementById('f-rr').value=rr!==null?'1:'+rr.toFixed(2):'';
 const mult=PIP_MULTIPLIER[fval('f-pair')]||10, a=fnum('f-entry'),s=fnum('f-sl'),p=fnum('f-tp');
 const msg=[];
 const mins=JC.durationMinutes({trade_date:fval('f-date'),entry_time:fval('f-entry-time'),exit_time:fval('f-exit-time'),exit_date:fval('f-exit-date')});if(mins!==null)msg.push('Duration '+JC.formatDuration(mins));
 const est=journalEstimate();if(est.risk!==null)msg.push('Est. risk '+JC.money(est.risk));if(est.reward!==null)msg.push('Est. reward '+JC.money(est.reward));if(est.pnl!==null)msg.push('Est. price P&L '+JC.signed(est.pnl));
 if(rr!==null)msg.push('SL '+JC.round(Math.abs(a-s)*mult,2)+' pips · TP '+JC.round(Math.abs(p-a)*mult,2)+' pips · Planned 1:'+rr.toFixed(2));
 else if(a!==null&&s!==null&&p!==null)msg.push('Check SL / TP direction.');
 if(pnl!==null)msg.push('P&L '+JC.signed(pnl)+' ('+JC.round(pnl*100,4)+' USC)');
 if(risk>0&&pnl!==null&&['Win','Loss','BE'].includes(fval('f-result')))msg.push('Realized '+(pnl/risk).toFixed(3)+'R');
 el.textContent=msg.join('  |  ');
}
function journalPairChanged(){const p=Store.snapshot().settings,pair=fval('f-pair');document.getElementById('f-lot').value=p['lot_'+pair]??'';document.getElementById('f-contract').value=p['contract_'+pair]??'';previewRR();}
function journalEstimate(){const a=fnum('f-entry'),s=fnum('f-sl'),p=fnum('f-tp'),x=fnum('f-exit'),lot=fnum('f-lot'),contract=fnum('f-contract'),d=fval('f-dir')==='BUY'?1:-1;const units=lot>0&&contract>0?lot*contract:null;return {risk:units!==null&&a!==null&&s!==null&&d*(a-s)>0?JC.round(d*(a-s)*units,8):null,reward:units!==null&&a!==null&&p!==null&&d*(p-a)>0?JC.round(d*(p-a)*units,8):null,pnl:units!==null&&a!==null&&x!==null?JC.round(d*(x-a)*units,8):null};}
function useEstimatedRisk(){const v=journalEstimate().risk;if(v===null){toast('Enter valid entry, SL, lot and broker contract size.','error');return;}document.getElementById('f-risk').value=JC.round(v*(fval('f-currency')==='USC'?100:1),8);previewRR();}
function useSimulatedResult(){if(fval('f-kind')!=='Simulation'){toast('Calculated P&L is for simulations only. Use broker-confirmed P&L for executed trades.','error');return;}const v=journalEstimate().pnl;if(v===null){toast('Enter entry, exit, lot and broker contract size.','error');return;}document.getElementById('f-result').value=v>0?'Win':v<0?'Loss':'BE';onResultChange();document.getElementById('f-pnl').value=JC.round(v*(fval('f-currency')==='USC'?100:1),8);previewRR();}
function onResultChange(){
 const closed=['Win','Loss','BE'].includes(fval('f-result'));
 const el=document.getElementById('f-pnl');if(!el)return;
 el.disabled=!closed;if(!closed)el.value='';else if(fval('f-result')==='BE'&&!el.value)el.value='0';
 previewRR();
}
function onStyleChange(){const c=STYLE_CONFLUENCE[fval('f-style')];if(c)document.getElementById('f-confluence').value=c;}
function clearForm(){editingTradeId=null;renderPage();}
function refreshForm(){if(document.getElementById('f-kind')){updateKind();refreshRule();previewRR();}}
async function submitTrade(monthNum){
 const old=allTrades.find(t=>t.id===editingTradeId);
 const t={...old,month_num:monthNum,trade_date:fval('f-date'),record_type:fval('f-kind'),strategy:fval('f-strategy').trim()||'Unknown',pair:fval('f-pair'),direction:fval('f-dir'),trading_style:fval('f-style'),confluence:fval('f-confluence'),entry_timeframe:fval('f-entry-tf'),session:fval('f-session'),session_time:SESSION_TIMES[fval('f-session')]||null,entry_time:fval('f-entry-time'),exit_time:fval('f-exit-time'),exit_date:fval('f-exit-date'),entry_price:fnum('f-entry'),sl:fnum('f-sl'),tp:fnum('f-tp'),exit_price:fnum('f-exit'),lot_size:fnum('f-lot'),contract_size:fnum('f-contract'),account_currency:fval('f-currency'),pnl_input:fnum('f-pnl'),risk_input:fnum('f-risk'),result:fval('f-result'),currency_note:fval('f-currency-note'),bias:fval('f-bias'),structure_tf:fval('f-structure-tf'),sweep_level:fval('f-sweep'),poi_type:fval('f-poi'),poi_zone:fval('f-zone'),trigger:fval('f-trigger'),exit_reason:fval('f-exit-reason'),post_exit_outcome:fval('f-post-outcome'),mistakes:fval('f-mistakes'),good_behavior:fval('f-good'),notes:fval('f-notes'),actual_source:fval('f-proof'),daily_violation:old?.daily_violation||'Unknown',created_at:old?.created_at||new Date().toISOString()};
 
 for(const [k] of JC.checklist)t[k]=fval('q-'+k)||'Unknown';
 for(const k of ['displacement','choch','engulf','retest'])t[k]=document.getElementById('f-'+k).checked;
 if(t.record_type==='Missed'){t.result='Missed';t.pnl_input=null;t.risk_input=null;t.exit_price=null;}
 if(t.result==='Open')t.pnl_input=null;
 if(t.record_type!=='Missed'&&t.risk_input===null&&t.pair.endsWith('USD')){const estimate=journalEstimate().risk;if(estimate!==null){t.risk_input=JC.round(estimate*(t.account_currency==='USC'?100:1),8);t.risk_source='Price / lot estimate';}}
 if(t.record_type==='Executed'&&t.pnl_input!==null&&t.result!=='Open')t.result=t.pnl_input>0?'Win':t.pnl_input<0?'Loss':'BE';
 t.pnl=JC.toUSD(t.pnl_input,t.account_currency);t.risk_usd=JC.toUSD(t.risk_input,t.account_currency);
 const rr=JC.plannedRR(t);t.rr_ratio=rr===null?null:'1:'+rr.toFixed(2);
 try{
  if(t.contract_size!==null&&t.contract_size<=0)throw Error('Contract size must be positive.');
  JC.validateTrade(t);
  if(t.month_num<0)t.month_num=-(ensureDemoMonth(t.trade_date)+1);
  // A journal must not erase rule breaks. Warn, then log the actual execution as a violation.
  const newlyExecuted=JC.executed(t)&&(!old||!JC.executed(old)||old.trade_date!==t.trade_date);
  if(newlyExecuted){
   const d=JC.daily(phaseTrades(),t.trade_date,old?.id);
   if(d.stop){if(!confirm('DAY CLOSED: '+d.reasons.join(', ')+'. Only continue if this trade was actually executed despite the limit. Log rule violation?'))return;t.daily_violation='Yes';}
   else t.daily_violation='No';
  }
  const btn=document.getElementById('add-btn');btn.disabled=true;btn.textContent='Saving…';
  const data=await Store.mutate(s=>{if(old)s.trades=s.trades.map(x=>x.id===old.id?t:x);else s.trades.push({...t,id:Store.nextId(s.trades)});if(t.lot_size>0)s.settings['lot_'+t.pair]=t.lot_size;if(t.contract_size>0)s.settings['contract_'+t.pair]=t.contract_size;});
  applyLocal(data);editingTradeId=null;if(t.month_num<0&&activePhase===0)cur=-t.month_num-1;renderPage();
  toast('Saved locally'+(Store.mode()!=='browser'?' to Excel':' in browser')+'.');
 }catch(e){toast(e.message,'error');const btn=document.getElementById('add-btn');if(btn){btn.disabled=false;btn.textContent=old?'Update record':'Save record';}}
}
async function removeTrade(id,btn){
 if(!confirm('Delete this journal record? The previous workbook is retained in local-server mode.'))return;
 try{if(btn)btn.disabled=true;applyLocal(await Store.mutate(s=>{s.trades=s.trades.filter(t=>t.id!==id);}));editingTradeId=null;renderPage();toast('Record deleted.');}
 catch(e){toast(e.message,'error');if(btn)btn.disabled=false;}
}
function setStrategyFilter(v){strategyFilter=v;renderPage();}
function setKindFilter(v){kindFilter=v;renderPage();}
function recordTable(arr,monthNum,monthLabel){
 const all=arr;
 let filtered=applyTimeRangeFilter(applyPairFilter(applyStyleFilter(arr)));
 if(strategyFilter!=='All')filtered=filtered.filter(t=>t.strategy===strategyFilter);
 if(kindFilter!=='All')filtered=filtered.filter(t=>(t.record_type||'Executed')===kindFilter);
 const strategies=[...new Set([...STRATEGIES,...all.map(t=>t.strategy).filter(s=>s && !['liquidity sweep','unknown','crt','other'].includes(s.trim().toLowerCase()))])].sort();
 const filters='<div class="filters">'+styleFilterHtml()+pairFilterHtml()+timeRangeFilterHtml()+'<select aria-label="Strategy filter" onchange="setStrategyFilter(this.value)">'+optionList(['All',...strategies],strategyFilter)+'</select><select aria-label="Record type filter" onchange="setKindFilter(this.value)">'+optionList(['All','Executed','Simulation','Missed'],kindFilter)+'</select><button class="btn btn-ghost" onclick="exportMonth('+monthNum+')">Export Excel</button></div>';
 let html='<div class="trades-wrap"><div class="tw-header"><div class="tw-title">Trade log — '+E(monthLabel)+' · '+filtered.length+' records</div>'+filters+'</div><div class="tbl-wrap"><table><thead><tr><th>Date / type</th><th>Setup</th><th>Pair / side</th><th>Entry / SL / TP</th><th>Result</th><th>Realized P&L</th><th>Plan / Actual R</th><th>Time / duration</th><th>Confirmation</th><th>Discipline</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
 if(!filtered.length)html+='<tr class="empty-row"><td colspan="12">No matching records.</td></tr>';
 for(const t of filtered.slice().sort((a,b)=>a.trade_date.localeCompare(b.trade_date)||a.id-b.id)){
  const d=JC.assess(t),r=JC.actualR(t),pr=JC.priceR(t),p=JC.value(t),type=t.record_type||'Executed';
  const bc=t.result==='Win'?'bw':t.result==='Loss'?'bl':t.result==='BE'?'bb':'bo';
  const pills=['displacement','choch','engulf','retest'].filter(k=>t[k]===true).join(', ');
  html+='<tr><td>'+E(t.trade_date)+'<div class="muted">'+E(type)+'</div></td><td>'+E(t.strategy||'Unknown')+'<div class="muted">'+E(t.bias||'Unknown')+'</div></td><td>'+E(pairLabel(t.pair))+' <span class="'+(t.direction==='BUY'?'green-text':'red-text')+'">'+E(t.direction)+'</span></td><td class="entry-cell">'+E(nice(t.entry_price))+' / '+E(nice(t.sl))+' / '+E(nice(t.tp))+'</td><td><span class="badge '+bc+'">'+E(t.result)+'</span></td><td class="pnl-cell '+(p>=0?'pnl-pos':'pnl-neg')+'">'+(JC.closed(t)?E(JC.signed(p))+'<div class="muted">'+E(JC.round(p*100,4))+' USC</div>':'—')+'</td><td>'+E(t.rr_ratio||'—')+'<div class="muted">'+(r!==null?E(r.toFixed(3))+'R':pr!==null?E(pr.toFixed(3))+' price R':'—')+'</div></td><td>'+E(t.trading_style||'Unknown')+'<div class="muted">'+E(t.confluence||'Unknown')+' · '+E(t.entry_timeframe||'Unknown')+' · '+E(t.session||'Unknown')+'</div><div class="muted">'+E([t.entry_time,t.exit_time].filter(Boolean).join(' → '))+' · '+E(JC.formatDuration(JC.durationMinutes(t)))+'</div></td><td style="white-space:normal;min-width:115px">'+E(pills||'Not marked')+'<div class="muted">'+E(t.trigger||'')+'</div></td><td>'+(d.score===null?'—':d.score+'%')+'<div class="muted">'+d.known+' assessed · '+d.unknown+' unknown'+(t.daily_violation==='Yes'?' · limit breach':'')+'</div></td><td class="wrap-cell">'+E(t.mistakes||t.notes||'—')+'</td>'+tradeRowActions(t.id)+'</tr>';
 }
 return html+'</tbody></table></div></div>';
}
function exportMonth(num){
 const data=Store.snapshot();data.trades=applyTimeRangeFilter(applyPairFilter(applyStyleFilter(data.trades.filter(t=>t.month_num===num))));
 if(strategyFilter!=='All')data.trades=data.trades.filter(t=>(t.strategy||'Unknown')===strategyFilter);
 if(kindFilter!=='All')data.trades=data.trades.filter(t=>(t.record_type||'Executed')===kindFilter);
 data.forward=[];data.forwardReviews=[];data.reviews=[];data.settings.scope='month-report';
 Store.download(data,'Hassan_FX_Month_'+num+'.xlsx');
}
function groupRows(arr,key){
 const groups=new Map();
 for(const t of arr){const k=t[key]||'Unknown';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}
 return [...groups.entries()].sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>{const s=JC.stats(v);return '<tr><td>'+E(k)+'</td><td>'+s.total+'</td><td>'+s.wins+' / '+s.losses+' / '+s.bes+'</td><td>'+(s.closed?s.wr+'%':'—')+'</td><td>'+E(JC.signed(s.totalPnl))+'</td><td>'+(s.avgR===null?'—':s.avgR.toFixed(3)+'R ('+s.rCount+')')+'</td></tr>';}).join('');
}
function reviewTable(title,rows){return '<div class="trades-wrap review-table"><div class="tw-header"><div class="tw-title">'+E(title)+'</div></div><div class="tbl-wrap"><table><thead><tr><th>Group</th><th>Executed</th><th>W/L/BE</th><th>WR</th><th>P&L</th><th>Avg R (n)</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6">No executed trades</td></tr>')+'</tbody></table></div></div>';}
function renderWeekly(){
 const day=reviewDate||JC.isoDate(),start=JC.weekStart(day),end=JC.addDays(start,6);
 const arr=phaseTrades().filter(t=>t.trade_date>=start&&t.trade_date<=end),ex=arr.filter(JC.executed),s=JC.stats(arr);
 const checks={pass:0,fail:0,unknown:0,na:0},byRule={};
 ex.forEach(t=>{const d=JC.assess(t);Object.keys(checks).forEach(k=>checks[k]+=d[k]);Object.entries(d.byRule).forEach(([k,v])=>{(byRule[k]||(byRule[k]={pass:0,fail:0,unknown:0,na:0}))[v]++;});});
 const known=checks.pass+checks.fail,score=known?JC.round(checks.pass/known*100,1)+'%':'—';
 const old=Store.snapshot().reviews.find(r=>r.week_start===start&&Number(r.phase)===activePhase)||{};
 const byDay=JC.dayReview(ex).map(d=>'<tr><td>'+E(d.date)+'</td><td>'+d.total+'</td><td>'+d.wins+' / '+d.losses+' / '+d.bes+'</td><td>'+E(JC.signed(d.totalPnl))+'</td><td>'+d.violation+' flagged'+(d.uncertain?' · '+d.uncertain+' order unknown':'')+'</td><td>'+E(d.stop?d.reasons.join(' / '):'Within limit')+'</td></tr>').join('');
 const ruleRows=JC.checklist.filter(([k])=>k!=='emotion').map(([k,l])=>{const x=byRule[k]||{pass:0,fail:0,unknown:0,na:0};return '<tr><td>'+E(l)+'</td><td class="green-text">'+x.pass+'</td><td class="red-text">'+x.fail+'</td><td>'+x.unknown+'</td><td>'+x.na+'</td></tr>';}).join('');
 const repeated=Object.entries(byRule).filter(([,x])=>x.fail>0).sort((a,b)=>b[1].fail-a[1].fail).map(([k,x])=>'<li>'+E(JC.checklist.find(r=>r[0]===k)[1])+' — '+x.fail+' fail(s)</li>').join('');
 const strengths=Object.entries(byRule).filter(([,x])=>x.pass>0).sort((a,b)=>b[1].pass-a[1].pass).map(([k,x])=>'<li>'+E(JC.checklist.find(r=>r[0]===k)[1])+' — '+x.pass+' pass(es)</li>').join('');
 const exits=arr.filter(t=>['TP','SL','Neither'].includes(t.post_exit_outcome)&&t.early_exit_rule!=='N/A').map(t=>'<tr><td>'+E(t.trade_date)+'</td><td>'+E(t.record_type)+'</td><td>'+E(t.result)+'</td><td>'+E(t.post_exit_outcome)+'</td><td class="wrap-cell">'+E(t.exit_reason||'—')+'</td></tr>').join('');
 document.getElementById('mainContent').innerHTML='<div class="phase-header"><h2>Weekly review</h2><p>Monday–Sunday · '+E(start)+' to '+E(end)+' · '+(activePhase===0?'Demo':'Phase '+activePhase)+'</p><div class="week-controls"><button class="btn btn-ghost" onclick="changeWeek(-7)">Previous week</button><input type="date" id="review-date" value="'+E(day)+'" onchange="reviewDate=this.value;renderWeekly()"><button class="btn btn-ghost" onclick="changeWeek(7)">Next week</button></div></div>'
 +'<div class="stats-row">'+[['Executed',s.total],['W / L / BE',s.wins+'/'+s.losses+'/'+s.bes],['Win rate',s.closed?s.wr+'%':'—'],['Net P&L',JC.signed(s.totalPnl)],['Net R',s.netR===null?'—':s.netR.toFixed(3)+'R'],['Discipline',score]].map(([l,v])=>'<div class="scard gold"><div class="sc-lbl">'+l+'</div><div class="sc-val review-metric">'+E(v)+'</div></div>').join('')+'</div>'
 +'<div class="ov-card review-table"><p>Net P&L: '+E(JC.round(s.totalPnl*100,4))+' USC · Actual R coverage: '+s.rCount+'/'+s.closed+' closed trades · Simulations: '+s.sim+' · Missed: '+s.missed+' (excluded from executed stats). Discipline: '+checks.pass+' pass / '+checks.fail+' fail / '+checks.unknown+' unknown / '+checks.na+' N/A. Emotional states are descriptive, not scored.</p><p class="muted">Small samples do not prove an edge. Separate a compliant loss from a rule-breaking win.</p></div>'
 +reviewTable('Strategy performance',groupRows(ex,'strategy'))+reviewTable('Structure alignment',groupRows(ex,'structure_aligned'))+reviewTable('Session performance',groupRows(ex,'session'))+reviewTable('Entry timeframe',groupRows(ex,'entry_timeframe'))+reviewTable('Independent confirmation',groupRows(ex,'entry_confirmation'))+reviewTable('Signal-group influence',groupRows(ex,'signal_influence'))+reviewTable('Emotion (self-reported)',groupRows(ex,'emotion'))
 +'<div class="trades-wrap review-table"><div class="tw-header"><div class="tw-title">Daily limits & discipline</div></div><div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Executed</th><th>W/L/BE</th><th>P&L</th><th>Violation evidence</th><th>Stop status</th></tr></thead><tbody>'+byDay+'</tbody></table></div></div>'
 +'<div class="trades-wrap review-table"><div class="tw-header"><div class="tw-title">Rule assessment</div></div><div class="tbl-wrap"><table><thead><tr><th>Rule</th><th>Pass</th><th>Fail</th><th>Unknown</th><th>N/A</th></tr></thead><tbody>'+ruleRows+'</tbody></table></div></div>'
 +'<div class="ov-grid"><div class="ov-card"><div class="ov-card-title">Mistakes to avoid</div><ul class="review-list">'+(repeated||'<li>No documented failures yet.</li>')+'</ul></div><div class="ov-card"><div class="ov-card-title">Behaviors to repeat</div><ul class="review-list">'+(strengths||'<li>No documented passes yet.</li>')+'</ul></div></div>'
 +'<div class="trades-wrap review-table"><div class="tw-header"><div class="tw-title">Early exits — observed original outcome</div></div><div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Journal result</th><th>Original TP/SL</th><th>Reason</th></tr></thead><tbody>'+(exits||'<tr><td colspan="5">No observations.</td></tr>')+'</tbody></table></div></div>'
 +'<div class="add-section"><div class="section-title">Weekend review notes</div><div class="form-grid">'+fieldText('w-good','Repeat next week',old.repeat_behavior)+fieldText('w-bad','Avoid next week',old.avoid_behavior)+fieldText('w-plan','1–2 specific improvements',old.improvements)+fieldText('w-note','Review notes',old.notes)+'</div><div class="form-actions"><button class="btn btn-gold" onclick="saveReview(\''+start+'\')">Save weekly review</button></div></div>';
}
function changeWeek(n){reviewDate=JC.addDays(reviewDate||JC.isoDate(),n);renderWeekly();}
async function saveReview(start){
 try{const record={week_start:start,phase:activePhase,repeat_behavior:fval('w-good'),avoid_behavior:fval('w-bad'),improvements:fval('w-plan'),notes:fval('w-note'),updated_at:new Date().toISOString()};
 applyLocal(await Store.mutate(s=>{s.reviews=s.reviews.filter(r=>!(r.week_start===start&&Number(r.phase)===activePhase));s.reviews.push(record);}));
 toast('Review saved locally.');renderWeekly();}catch(e){toast(e.message,'error');}
}
function renderStorage(){
 const s=Store.snapshot();
 document.getElementById('mainContent').innerHTML='<div class="phase-header"><h2>Local records & Excel</h2><p>No cloud database · No API keys · Your new trades are stored locally; bundled demo history is public</p></div><div class="ov-card review-table"><div class="form-subtitle">'+(Store.mode()==='excel'?'Excel autosave active':Store.mode()==='linked'?'Excel file linked for this session':'Standalone browser mode')+'</div><p>'+(Store.mode()==='excel'?'Every successful save updates data/Hassan_FX_Journal.xlsx. Previous workbook is kept as a recovery copy. Keep Excel closed while editing in the journal.':Store.mode()==='linked'?'Every successful save updates the linked Excel file plus browser cache. Relink the file after closing or refreshing this page.':'Every save is stored in this browser. Export Excel after changes, or link an Excel file in supported Chrome. For automatic saving without relinking, launch start.py / Start_Hassan_FX.bat.')+'</p><p class="muted">'+s.trades.length+' journal records · '+s.forward.length+' forward-test records · '+s.forwardReviews.length+' forward reviews · '+s.reviews.length+' weekly reviews.</p><div class="form-actions"><button class="btn btn-gold" onclick="Store.download()">Export full Excel backup</button>'+(Store.mode()!=='excel'&&typeof window.showSaveFilePicker==='function'?'<button class="btn btn-ghost" onclick="linkLocalExcel()">Link Excel file</button>':'')+'<button class="btn btn-ghost" onclick="document.getElementById(\'import-file\').click()">Import workbook</button><input type="file" id="import-file" accept=".xlsx" hidden onchange="importWorkbook(this)"></div></div><div class="ov-card"><div class="ov-card-title">Starter history</div><p>21–24 Dec 2026 journal records are included: one open and six closed demo trades, one chart-only simulation and one missed setup. Demo display amounts are interpreted as USC for practice (100 USC = $1). Unknown checklist answers remain unknown.</p><p class="muted">To start empty, clear the records below. Export a backup first.</p><div class="form-actions"><button class="btn btn-ghost" onclick="clearLocalRecords()">Clear all local records</button></div></div>';
}
async function importWorkbook(input){
 try{const file=input.files[0];if(!file)return;const data=Store.readBook(await file.arrayBuffer());if(!confirm('Replace local records with '+data.trades.length+' journal records and '+data.forward.length+' forward records from this workbook? Export a backup first if needed.'))return;
 applyLocal(await Store.replace(data));renderPage();toast('Workbook imported.');}
 catch(e){toast(e.message,'error');}finally{input.value='';}
}
async function clearLocalRecords(){
 if(!confirm('Clear all trade, forward-test and review records? Export a backup first.'))return;
 try{applyLocal(await Store.mutate(s=>{s.trades=[];s.forward=[];s.forwardReviews=[];s.reviews=[];}));renderStorage();toast('Local records cleared.');}catch(e){toast(e.message,'error');}
}

async function linkLocalExcel(){
 try{await Store.linkExcel();setSyncStatus('ok');renderStorage();toast('Excel file linked. Saves will update it this session.');}
 catch(e){if(e.name!=='AbortError')toast(e.message,'error');}
}
