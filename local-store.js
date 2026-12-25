/* Workbook is the authoritative local file when running start.py.
   Standalone mode uses browser storage with explicit Excel export/import. */
const Store = (() => {
 const key='hassan-fx-local-v2';
 const names={trades:'Trades',forward:'Forward Tests',forwardReviews:'Forward Reviews',reviews:'Weekly Reviews',settings:'Settings'};
 let state=null,etag=null,mode='browser',busy=false,linkedHandle=null;
 const clone=o=>JSON.parse(JSON.stringify(o));
 function snapshot(){return clone(state);}
 function workbook(data){
  const wb=XLSX.utils.book_new();
  const sets={...data,settings:[data.settings]};
  for(const [k,name] of Object.entries(names)){
   let rows=sets[k]||[];
   if(k==='forward')rows=rows.map(t=>({...t,...FT.details(t)}));
   if(k==='trades')rows=rows.map(t=>({...t,actual_r:JC.actualR(t),price_r:JC.priceR(t),duration_minutes:JC.durationMinutes(t),discipline_score:JC.assess(t).score}));
   const ws=XLSX.utils.json_to_sheet(rows.length?rows:[],{skipHeader:false});
   if(rows.length){ws['!autofilter']={ref:ws['!ref']};ws['!cols']=Object.keys(rows[0]).map(k=>({wch:Math.min(45,Math.max(15,k.length+3))}));}
   XLSX.utils.book_append_sheet(wb,ws,name);
  }
  return wb;
 }
 function readBook(buffer){
  const wb=XLSX.read(buffer,{type:'array',cellDates:false,cellFormula:false});
  if(!wb.Sheets.Trades||!wb.Sheets.Settings)throw Error('Select a full Hassan FX workbook (Trades and Settings sheets required).');
  const next={};
  for(const [k,name] of Object.entries(names))next[k]=wb.Sheets[name]?XLSX.utils.sheet_to_json(wb.Sheets[name],{defval:null,raw:true}):[];
  next.settings=next.settings[0]||{};
  if(Number(next.settings.version)!==2)throw Error('Unsupported workbook version.');
  if(next.settings.scope==='month-report')throw Error('This is a filtered month report, not a full backup. Select a full workbook.');
  // Validate IDs, dates, numeric and enum fields. No imported HTML is executed.
  const ids=new Set();
  next.trades=next.trades.map(row=>{
   const t={...row,id:Number(row.id),month_num:Number(row.month_num),pnl:JC.num(row.pnl),pnl_input:JC.num(row.pnl_input),risk_input:JC.num(row.risk_input),risk_usd:JC.num(row.risk_usd)};
   if(!Number.isSafeInteger(t.id)||t.id<1||ids.has(t.id)||!Number.isInteger(t.month_num)||!t.month_num||!JC.dateValid(t.trade_date)||!['Executed','Simulation','Missed'].includes(t.record_type)||!['BUY','SELL'].includes(t.direction)||!['USD','USC'].includes(t.account_currency)||!['Win','Loss','BE','Open','Missed'].includes(t.result))throw Error('Workbook contains an invalid trade record.');
   if(t.month_num<0){const [y,m]=t.trade_date.split('-').map(Number);const expected=-((y-2026)*12+m-7+1);if(expected!==t.month_num||expected>-1||expected<-241)throw Error('Workbook contains an invalid demo month.');}
   else {const ph=Math.floor(t.month_num/100),idx=t.month_num%100;if(ph<1||ph>4||idx<1||idx>[9,8,13,8][ph-1])throw Error('Workbook contains an invalid real phase month.');}
   ids.add(t.id);
   // Derived fields recomputed from original reported amounts, never trust edited calculated cells.
   t.pnl=JC.toUSD(t.pnl_input,t.account_currency);t.risk_usd=JC.toUSD(t.risk_input,t.account_currency);
   return t;
  });
  // Purane Demo Phase trade logs hata diye gaye hain (Hassan ki marzi).
  // Import par bhi wo wapas nahi aayenge. Strategy journals alag keys me hain.
  next.trades=next.trades.filter(t=>t.month_num>0);
  // Purane Forward Testing trade logs hata diye gaye hain (Hassan ki marzi).
  // Import par bhi wo wapas nahi aayenge.
  next.forward=[];
  next.forwardReviews=[];
  // Legacy removed modules are not silently discarded when they contain records.
  for(const name of ['H1 SD','Challenges'])if(wb.Sheets[name]&&XLSX.utils.sheet_to_json(wb.Sheets[name]).length)throw Error('This older workbook contains records in removed modules. Keep a separate backup and remove those legacy sheets before importing.');
  next.settings.activePhase=Math.max(0,Math.min(4,Number(next.settings.activePhase)||0));
  return next;
 }
 function bytes(data){return XLSX.write(workbook(data),{bookType:'xlsx',type:'array',compression:true});}
 async function write(next){
  if(mode==='excel'){
   const res=await fetch('/api/workbook',{method:'PUT',headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','If-Match':etag||'"empty"','X-Hassan-FX':'local'},body:bytes(next)});
   if(!res.ok)throw Error(res.status===409?'Workbook changed. Reload before saving again.':'Excel save failed ('+res.status+'). Check file permissions / close Excel.');
   etag=res.headers.get('ETag');
  }else if(mode==='linked'){
   const writer=await linkedHandle.createWritable();
   try{await writer.write(bytes(next));await writer.close();}catch(e){try{await writer.abort();}catch(_){}throw e;}
   try{localStorage.setItem(key,JSON.stringify(next));}catch(_){}
  }else localStorage.setItem(key,JSON.stringify(next));
 }
 // Apply this dated journal batch once to pre-existing browser records.
 // Do not reset user settings, reviews, later trade edits or locally added trades.
 function applySeedBatch(s){
  const revision=STARTER_DATA.settings.seed_revision;
  if(!revision||s.settings.seed_revision===revision)return false;
  const previousRevision=s.settings.seed_revision;
  const incoming=STARTER_DATA.trades.filter(t=>t.id===9||(!['2026-12-23-2','2026-12-24-1'].includes(previousRevision)&&t.trade_date==='2026-12-23'&&(previousRevision!=='2026-12-23-1'||t.id===8)));
  for(const seed of incoming){
   const found=s.trades.find(t=>t.trade_date===seed.trade_date&&t.pair===seed.pair&&t.direction===seed.direction&&t.record_type===seed.record_type&&JC.num(t.entry_price)!==null&&Math.abs(Number(t.entry_price)-seed.entry_price)<0.01);
   if(!found){s.trades.push({...clone(seed),id:nextTradeId(s.trades)});continue;}
   if(seed.id===9){
    if(found.result==='Open' && found.account_currency==='USC' && Number(found.lot_size)===0.5){
     for(const k of ['bias','structure_aligned','result','exit_price','pnl_input','risk_input','pnl','risk_usd','exit_reason','risk_source','actual_source'])found[k]=seed[k];
     found.notes=!found.notes||found.notes==="24 Dec 14:36 PKT chart snapshot: 3652.27, about 80 of 100 pips in favour (81 by chart, 19 remaining). Planned stop 40 pips. Floating move only. Weekly SELL, daily neutral, H4 BUY. M5 chart levels, 0.50 lot confirmed by trader. Broker fill and exact entry time unverified."?seed.notes:found.notes+'\nClosure: '+seed.notes;
    }
    continue;
   }
   // This revision closes the matching 23 Dec re-entry using verified broker history.
   // Keep later independent trades, user checklist edits and unrelated closed records.
   if(seed.id===8&&seed.result==='Loss'&&found.result==='Open'){
    const closureFields=['entry_price','sl','tp','exit_price','lot_size','entry_time','exit_time','result','pnl_input','risk_input','pnl','risk_usd','rr_ratio','risk_source','exit_reason','post_exit_outcome','actual_source'];
    for(const k of closureFields)found[k]=clone(seed[k]);
    const oldNote="Open as of 11:27 PKT chart update. Entry, SL and TP are chart-marked values; 11:25 PKT is an approximate chart-based entry time. Broker execution price, lot, risk amount and exact time not supplied; confirm before entering realized P&L. Fresh setup after earlier SL; whether re-entry satisfies the original range-breakout rules and whether it was independently planned are not yet confirmed. Intraday/scalping indicator read Neutral; user-reported H4 bias bearish.";
    found.notes=!found.notes||found.notes===oldNote?seed.notes:found.notes+'\nBroker closure update: '+seed.notes;
    if(!found.mistakes||found.mistakes==='Review whether this re-entry followed the same range-breakout rules rather than simply trying to recover the first loss. No outcome or confirmed mistake recorded yet.')found.mistakes=seed.mistakes;
   }
   // Add journal detail to a matching pre-existing trade, retaining edits where available.
   for(const [k,v] of Object.entries(seed)){
    if(seed.id===8&&found.result!==seed.result&&['result','pnl_input','pnl','exit_price','exit_time','exit_reason','post_exit_outcome','risk_input','risk_usd','risk_source','actual_source'].includes(k))continue;
    if(k==='id'||v===null||v===undefined||v===''||v==='Unknown')continue;
    if(found[k]===null||found[k]===undefined||found[k]===''||found[k]==='Unknown')found[k]=clone(v);
   }
   // For older (pre-v1) browser data, correct the first rounded broker loss once.
   if(seed.id===7&&!previousRevision&&seed.result==='Loss'&&found.result==='Loss'&&Math.abs(Number(found.sl)-seed.sl)<0.01){
    for(const k of ['entry_price','sl','tp','exit_price','lot_size','pnl_input','risk_input','pnl','risk_usd','rr_ratio','risk_source'])found[k]=seed[k];
   }
   if(found.result==='Open'){found.pnl_input=null;found.pnl=null;found.exit_price=null;found.exit_time='';}
  }
  s.settings.seed_revision=revision;
  return true;
 }
 function nextTradeId(rows){return Math.max(0,...rows.map(r=>Number(r.id)||0))+1;}
 async function init(){
  if(['http:','https:'].includes(location.protocol)&&['127.0.0.1','localhost'].includes(location.hostname)){
   const res=await fetch('/api/workbook',{cache:'no-store'});
   if(res.headers.get('X-Hassan-FX')==='local'){
    mode='excel';etag=res.headers.get('ETag');
    if(res.status===200){state=readBook(await res.arrayBuffer());state.forward=[];state.forwardReviews=[];state.trades=(state.trades||[]).filter(t=>Number(t.month_num)>0);await write(state);}
    else if(res.status===404){state=clone(STARTER_DATA);state.trades=(state.trades||[]).filter(t=>Number(t.month_num)>0);state.forward=[];state.forwardReviews=[];await write(state);}
    else throw Error('Could not open local workbook.');
    return snapshot();
   }
  }
  const raw=localStorage.getItem(key);
  state=raw?JSON.parse(raw):clone(STARTER_DATA);
  if((state.h1||[]).length||(state.challenges||[]).length)throw Error("Legacy modules have saved records. Back them up using v2 before migrating.");
  delete state.h1;delete state.challenges;
  // Purane Forward Testing trade logs saaf (Hassan ki marzi). Strategy tabs ke journal alag keys me hain, un ko kuch nahi hota.
  state.forward=[];state.forwardReviews=[];
  applySeedBatch(state);
  // Purane Demo Phase trade logs saaf (Hassan ki marzi) — seed se bhi wapas nahi aayenge.
  state.trades=(state.trades||[]).filter(t=>Number(t.month_num)>0);
  await write(state);
  return snapshot();
 }
 async function mutate(fn){
  if(busy)throw Error('Another save is in progress. Try again.');
  if(!state)throw Error('Journal is not loaded.');
  busy=true;
  try{const next=clone(state);fn(next);await write(next);state=next;return snapshot();}
  finally{busy=false;}
 }
 async function linkExcel(){
  if(mode==='excel')throw Error('The local server already saves to Excel.');
  if(busy)throw Error('Another save is in progress.');
  if(typeof window.showSaveFilePicker!=='function')throw Error('File linking is not supported in this browser.');
  busy=true;
  try{
   const h=await window.showSaveFilePicker({suggestedName:'Hassan_FX_Journal.xlsx',types:[{description:'Excel workbook',accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx']}}]});
   const writer=await h.createWritable();
   try{await writer.write(bytes(state));await writer.close();}catch(e){try{await writer.abort();}catch(_){}throw e;}
   linkedHandle=h;mode='linked';
  }finally{busy=false;}
 }
 function download(data=state,name='Hassan_FX_Journal_Backup.xlsx'){XLSX.writeFile(workbook(data),name,{compression:true});}
 async function replace(data){return mutate(s=>{for(const k of Object.keys(names))s[k]=clone(data[k]);});}
 return {init,snapshot,mutate,download,linkExcel,readBook,replace,workbook,mode:()=>mode,nextId:rows=>Math.max(0,...rows.map(r=>Number(r.id)||0))+1};
})();
