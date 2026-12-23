/* Manual forward-test records: separate from account P&L and discipline limits. */
(function(root){
'use strict';
const strategies={midnight:'Midnight Range Breakout',morning:'Morning Range FVG'};
const models={midnight:['Direct breakout','Boundary retest','Retest + engulfing','Other'],morning:['A1 · FVG boundary limit','A2 · FVG 50% limit','B · FVG rejection','C · FVG engulfing']};
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const timeOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)&&dateOK(v.slice(0,10));
const ms=v=>Date.parse(v+'+05:00');
const round=(x,d=6)=>Math.round(x*10**d)/10**d;
function normalize(row){
 const t={...row,id:Number(row.id)};
 for(const k of ['entry_price','sl','tp','exit_price','range_high','range_low','fvg_high','fvg_low','cost_price','lot_size','contract_size','actual_pnl_usd'])t[k]=num(t[k]);
 if(!Number.isSafeInteger(t.id)||t.id<1||!Object.hasOwn(strategies,t.strategy)||!models[t.strategy].includes(t.model)||!dateOK(t.trade_date)||!['BUY','SELL'].includes(t.direction)||!['Open','Closed','Missed'].includes(t.status)||!['Yes','No','Unknown'].includes(t.rules_followed))throw Error('Invalid forward-test record.');
 if(t.range_high!==null&&t.range_low!==null&&t.range_high<=t.range_low)throw Error('Range high must be above low.');
 if(t.fvg_high!==null&&t.fvg_low!==null&&t.fvg_high<=t.fvg_low)throw Error('FVG high must be above low.');
 if((t.lot_size!==null&&t.lot_size<=0)||(t.contract_size!==null&&t.contract_size<=0))throw Error('Lot and contract size must be positive.');
 if(t.cost_price!==null&&t.cost_price<0)throw Error('Costs must be nonnegative.');
 if(t.status==='Missed')return t;
 if(!timeOK(t.entry_at)||t.entry_at.slice(0,10)!==t.trade_date)throw Error('Enter entry date and time (PKT); date must match trade date.');
 if([t.entry_price,t.sl,t.tp].some(x=>x===null||x<=0))throw Error('Enter positive entry, initial SL and TP prices.');
 const d=t.direction==='BUY'?1:-1;
 if(d*(t.entry_price-t.sl)<=0||d*(t.tp-t.entry_price)<=0)throw Error('SL and TP must be on correct sides of entry.');
 if(t.status==='Closed'&&(!timeOK(t.exit_at)||ms(t.exit_at)<ms(t.entry_at)||t.exit_price===null||t.exit_price<=0))throw Error('Closed trades require a valid exit price and PKT exit time at/after entry.');
 return t;
}
function details(t){
 const d=t.direction==='BUY'?1:-1,entry=num(t.entry_price),sl=num(t.sl),tp=num(t.tp),exit=num(t.exit_price),cost=num(t.cost_price);
 const risk=entry===null||sl===null?null:d*(entry-sl),rr=risk>0&&tp!==null?d*(tp-entry)/risk:null;
 const gross=t.status==='Closed'&&risk>0&&exit!==null?d*(exit-entry):null;
 const net=gross===null?null:gross-(cost??0);
 const lot=num(t.lot_size),contract=num(t.contract_size),units=lot>0&&contract>0?lot*contract:null;
 const actual=num(t.actual_pnl_usd);
 return {risk,rr,riskPips:risk>0?round(risk/0.1):null,rewardPips:rr>0?round(risk*rr/0.1):null,estimatedRiskUSD:risk>0&&units!==null?round(risk*units):null,estimatedRewardUSD:rr>0&&units!==null?round(risk*rr*units):null,estimatedPnlUSD:net!==null&&units!==null?round(net*units):null,actualR:actual!==null&&risk>0&&units!==null&&t.status==='Closed'?round(actual/(risk*units)):null,r:net===null?null:round(net/risk),pips:net===null?null:round(net/0.1),minutes:t.status==='Closed'&&timeOK(t.entry_at)&&timeOK(t.exit_at)?(ms(t.exit_at)-ms(t.entry_at))/60000:null,costKnown:cost!==null};
}
function stats(rows){
 const closed=rows.filter(t=>t.status==='Closed').sort((a,b)=>a.exit_at.localeCompare(b.exit_at)||a.id-b.id),v=closed.map(details),rs=v.map(x=>x.r).filter(x=>x!==null);
 let eq=0,peak=0,dd=0,run=0,streak=0;for(const r of rs){eq+=r;peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq);run=r<0?run+1:0;streak=Math.max(run,streak);}
 const win=rs.filter(r=>r>0).length,loss=rs.filter(r=>r<0).length,pos=rs.reduce((a,r)=>a+Math.max(0,r),0),neg=rs.reduce((a,r)=>a+Math.max(0,-r),0),dur=v.map(x=>x.minutes).filter(x=>x!==null);
 return {closed:rs.length,wins:win,losses:loss,be:rs.length-win-loss,wr:rs.length?win/rs.length*100:null,netR:rs.length?round(eq):null,netPips:rs.length?round(v.reduce((a,x)=>a+(x.pips??0),0)):null,pf:neg?pos/neg:pos?Infinity:null,dd:rs.length?dd:null,streak,avgMinutes:dur.length?dur.reduce((a,b)=>a+b,0)/dur.length:null,knownCosts:v.filter(x=>x.costKnown).length,open:rows.filter(t=>t.status==='Open').length,missed:rows.filter(t=>t.status==='Missed').length,valid:closed.filter(t=>t.rules_followed==='Yes').length};
}
function warnings(t){
 if(t.status==='Missed'||t.strategy!=='morning')return [];
 const x=details(t),out=[];
 if(x.risk>20.000001)out.push('Planned SL exceeds $20');
 if(x.rr!==null&&Math.abs(x.rr-3)>0.02)out.push('Planned RR is not 1:3');
 const f=t.direction==='BUY'?num(t.fvg_low):num(t.fvg_high),expected=f===null?null:f+(t.direction==='BUY'?-2:2);
 if(expected!==null&&num(t.sl)!==null&&Math.abs(t.sl-expected)>0.011)out.push('SL does not match FVG boundary ± $2');
 if(t.entry_at&&t.entry_at.slice(11)< '12:00')out.push('Entry before morning range completion');
 return out;
}
function periodRows(rows,start,end){return rows.filter(t=>{const date=t.status==='Closed'?t.exit_at.slice(0,10):t.trade_date;return date>=start&&date<=end;});}
function plan(t){const e=num(t.entry_price),f=num(t.direction==='BUY'?t.fvg_low:t.fvg_high),d=t.direction==='BUY'?1:-1;if(e===null||f===null)return null;const sl=round(f-d*2),risk=d*(e-sl);if(risk<=0)return null;return {sl,tp:round(e+d*3*risk),risk};}
const api={strategies,models,normalize,details,stats,warnings,periodRows,plan};if(typeof module==='object')module.exports=api;else root.FT=api;
})(typeof globalThis!=='undefined'?globalThis:this);
