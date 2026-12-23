/* Hassan FX Local — calculations independent of UI/storage */
(function(root){
'use strict';
const checklist=[
 ['structure_clear','Market structure clear?','Yes / No / Unknown'],
 ['structure_aligned','Entry aligned with structure?','Yes / No / Unknown'],
 ['liquidity_sweep','Liquidity sweep?','Yes / No / Unknown / N/A'],
 ['valid_poi','Valid POI?','Yes / No / Unknown / N/A'],
 ['entry_confirmation','Independent entry confirmation?','Yes / No / Unknown'],
 ['entry_decision','Planned or impulsive?','Planned / Impulsive / Unknown'],
 ['signal_influence','Signal-group influence?','Yes / No / Unknown'],
 ['risk_followed','Risk management followed?','Yes / No / Unknown'],
 ['early_exit_rule','Early exit justified by a predefined rule?','Yes / No / Unknown / N/A'],
 ['emotion','Emotional state (self-reported)','Calm / Fear / Greed / Revenge / Other / Unknown']
];
const num=v=>v===''||v==null||!Number.isFinite(Number(v))?null:Number(v);
const round=(v,d=4)=>Math.round((v+Number.EPSILON)*10**d)/10**d;
const toUSD=(value,unit)=>num(value)===null?null:round(Number(value)/(unit==='USC'?100:1),8);
const money=v=>'$'+Number(v||0).toFixed(4).replace(/(\.\d\d)0{2}$/,'$1');
const signed=v=>(v>=0?'+':'-')+money(Math.abs(v));
const isoDate=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
const dateValid=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&!isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const addDays=(d,n)=>{const dt=new Date(d+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+n);return dt.toISOString().slice(0,10);};
const weekStart=d=>addDays(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
const executed=t=>!t.record_type||t.record_type==='Executed';
const closed=t=>executed(t)&&['Win','Loss','BE'].includes(t.result);
const value=t=>closed(t)?(num(t.pnl)||0):0;
const plannedRR=t=>{
 const a=num(t.entry_price),s=num(t.sl),p=num(t.tp);
 if(a===null||s===null||p===null) return null;
 const r=t.direction==='BUY'?a-s:s-a, w=t.direction==='BUY'?p-a:a-p;
 return r>0&&w>0?w/r:null;
};
function actualR(t){
 if(!closed(t))return null;
 const risk=num(t.risk_usd);
 if(risk>0&&num(t.pnl)!==null)return round(t.pnl/risk,6);
 return null;
}
function priceR(t){
 if(!['Win','Loss','BE'].includes(t.result))return null;
 const a=num(t.entry_price),s=num(t.sl),e=num(t.exit_price);
 if(a===null||s===null||e===null||a===s)return null;
 return round((t.direction==='SELL'?a-e:e-a)/Math.abs(a-s),6);
}
function stats(arr){
 const ex=arr.filter(executed),c=ex.filter(closed),wins=c.filter(t=>t.result==='Win').length,losses=c.filter(t=>t.result==='Loss').length,bes=c.filter(t=>t.result==='BE').length;
 const rs=c.map(actualR).filter(x=>x!==null);
 return {total:ex.length,closed:c.length,wins,losses,bes,wr:c.length?round(wins/c.length*100,2):0,totalPnl:round(c.reduce((a,t)=>a+value(t),0),8),netR:rs.length?round(rs.reduce((a,b)=>a+b,0),4):null,avgR:rs.length?round(rs.reduce((a,b)=>a+b,0)/rs.length,4):null,rCount:rs.length,sim:arr.filter(t=>t.record_type==='Simulation').length,missed:arr.filter(t=>t.record_type==='Missed').length};
}
function daily(arr,date,excludeId=null){
 const ex=arr.filter(t=>executed(t)&&t.trade_date===date&&String(t.id)!==String(excludeId));
 const s=stats(ex);
 const reasons=[];if(s.total>=3)reasons.push('3 executed trades');if(s.wins>=2)reasons.push('2 wins');if(s.losses>=2)reasons.push('2 losses');
 return {...s,stop:reasons.length>0,reasons,remaining:Math.max(0,3-s.total)};
}
function assess(t){
 const results={pass:0,fail:0,unknown:0,na:0};
 const byRule={};
 for(const [k] of checklist){
  if(k==='emotion')continue;
  const v=t[k]||'Unknown';
  let outcome='unknown';
  if(v==='N/A')outcome='na';
  else if(k==='entry_decision')outcome=v==='Planned'?'pass':v==='Impulsive'?'fail':'unknown';
  else if(k==='signal_influence')outcome=v==='No'?'pass':v==='Yes'?'fail':'unknown';
  else outcome=v==='Yes'?'pass':v==='No'?'fail':'unknown';
  results[outcome]++;byRule[k]=outcome;
 }
 const known=results.pass+results.fail;
 return {...results,known,score:known?round(results.pass/known*100,1):null,byRule};
}
function dayReview(arr){
 const dates=[...new Set(arr.filter(executed).map(t=>t.trade_date))].sort();
 return dates.map(date=>{
 const ts=arr.filter(t=>executed(t)&&t.trade_date===date).sort((a,b)=>(a.entry_time||'99:99').localeCompare(b.entry_time||'99:99')||String(a.created_at||'').localeCompare(String(b.created_at||'')));
 let violation=0,uncertain=0;
 ts.forEach((t,i)=>{
   if(i>=3||t.daily_violation==='Yes'){violation++;return;}
   // When order/close times aren't established, don't infer that a prior position had closed at the next entry.
   const prior=ts.slice(0,i).filter(p=>p.exit_time&&t.entry_time&&p.exit_time<=t.entry_time);
   const s=stats(prior);
   if(s.wins>=2||s.losses>=2)violation++;
   else if(i>=2&&(!t.entry_time||ts.slice(0,i).some(p=>!p.exit_time)))uncertain++;
 });
 return {date,...daily(ts,date),violation,uncertain};
 });
}
function validateTrade(t){
 if(!dateValid(t.trade_date))throw Error('Enter a valid trade date.');
 if(!['BUY','SELL'].includes(t.direction))throw Error('Choose BUY or SELL.');
 if(!['Executed','Simulation','Missed'].includes(t.record_type))throw Error('Invalid record type.');
 if(t.record_type==='Missed')return;
 if(!['Win','Loss','BE','Open'].includes(t.result))throw Error('Choose a valid result.');
 if(t.record_type==='Executed'&&t.result!=='Open'){
  if(num(t.pnl_input)===null)throw Error('Enter the realized P&L.');
  if(t.result==='Win'&&t.pnl_input<=0||t.result==='Loss'&&t.pnl_input>=0)throw Error('P&L sign must agree with the result.');
 }
 if(num(t.entry_price)!==null&&num(t.sl)!==null&&num(t.tp)!==null&&plannedRR(t)===null)throw Error('Initial SL / TP must be on the correct sides of entry.');
 if(num(t.lot_size)!==null&&t.lot_size<=0||num(t.risk_input)!==null&&t.risk_input<=0)throw Error('Lot size and initial risk must be positive.');
}
// Legacy records store time only; an earlier exit clock implies the following day.
function durationMinutes(t){
 if(!dateValid(t.trade_date)||!/^\d{2}:\d{2}(?::\d{2})?$/.test(t.entry_time||'')||!/^\d{2}:\d{2}(?::\d{2})?$/.test(t.exit_time||''))return null;
 if(t.exit_date&&!dateValid(t.exit_date))return null;
 const a=Date.parse(t.trade_date+'T'+t.entry_time+'+05:00');let b=Date.parse((t.exit_date||t.trade_date)+'T'+t.exit_time+'+05:00');
 if(!Number.isFinite(a)||!Number.isFinite(b))return null;
 if(!t.exit_date&&b<a)b+=86400000;
 return b>=a?(b-a)/60000:null;
}
function formatDuration(v){if(v==null||!Number.isFinite(v)||v<0)return '—';const n=Math.round(v),h=Math.floor(n/60),m=n%60;return h?h+'h '+m+'m':m+'m';}
const api={checklist,num,round,toUSD,money,signed,isoDate,dateValid,addDays,weekStart,executed,closed,value,plannedRR,actualR,priceR,stats,daily,assess,dayReview,validateTrade,durationMinutes,formatDuration};
if(typeof module==='object')module.exports=api;else root.JC=api;
})(typeof globalThis!=='undefined'?globalThis:this);
