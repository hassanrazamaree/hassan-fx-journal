// ── CRT JOURNAL ───────────────────────────────────────────
// Sirf CRT setups ka journal. Har setup likhna hai, win ho ya loss.
// Data browser localStorage me save hota hai (key: crt_journal_entries).
const CRT_KEY='crt_journal_entries';
/* ===== Screenshot paste/upload — journal form ke andar hi, neon.js par depend nahi =====
   Pehle ye box neon.js se aata tha; purana cache aane par box gayab ho jata tha.
   Ab ye crt-journal.js me hai jo sab se pehle load hota hai, is liye har form me hamesha dikhega. */
window.nxShotData=window.nxShotData||'';
function shotFieldHtml(){
  window.nxShotData='';
  return '<div class="fg" style="margin-top:12px;"><label>Screenshot (setup ki tasveer)</label>'
    +'<div id="nx-shot-box" class="nx-shot-box" tabindex="0" title="Yahan click karke Ctrl+V paste karo, ya file chuno" style="border:1.5px dashed #f5b301;border-radius:12px;padding:14px;text-align:center;cursor:pointer;">'
    +'<span id="nx-shot-hint">📷 Yahan click karke <b>Ctrl+V</b> paste karo<br><small>ya neeche se file chuno — image khud chhoti ho jayegi</small></span>'
    +'<span id="nx-shot-prev" style="display:none;align-items:center;gap:10px;justify-content:center;">'
    +'<img id="nx-shot-img" class="nx-thumb" alt="Screenshot" style="width:64px;height:40px;object-fit:cover;border-radius:8px;cursor:zoom-in;" onclick="nxLightbox(window.nxShotData)">'
    +'<span style="font-size:12px;color:#22e58a;">✓ Screenshot lag gaya<br><small>click = bari image</small></span>'
    +'<button type="button" class="btn btn-ghost" style="padding:5px 12px;font-size:12px;" onclick="nxShotClear()">Hatao</button></span>'
    +'</div>'
    +'<input type="file" id="nx-shot-file" accept="image/*" onchange="nxShotFile(this)" style="margin-top:8px;font-size:12px;">'
    +'</div>';
}
window.nxShotField=shotFieldHtml;
function nxShotShow(){
  var prev=document.getElementById('nx-shot-prev'),hint=document.getElementById('nx-shot-hint'),img=document.getElementById('nx-shot-img');
  if(!prev||!hint||!img)return;
  if(window.nxShotData){img.src=window.nxShotData;prev.style.display='flex';hint.style.display='none';}
  else{prev.style.display='none';hint.style.display='block';img.removeAttribute('src');}
}
window.nxShotClear=function(){window.nxShotData='';nxShotShow();};
window.nxShotTake=function(){var d=window.nxShotData||'';window.nxShotData='';return d;};
function nxShotCompress(file){
  if(!file||!/^image\//.test(file.type))return;
  var rd=new FileReader();
  rd.onload=function(){
    var img=new Image();
    img.onload=function(){
      var max=800,scale=Math.min(1,max/img.width);
      var cv=document.createElement('canvas');
      cv.width=Math.max(1,Math.round(img.width*scale));
      cv.height=Math.max(1,Math.round(img.height*scale));
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      window.nxShotData=cv.toDataURL('image/jpeg',0.72);
      nxShotShow();
      if(window.toast)toast('Screenshot lag gaya (chhota kar diya hai)');
    };
    img.src=rd.result;
  };
  rd.readAsDataURL(file);
}
window.nxShotFile=function(input){nxShotCompress(input.files&&input.files[0]);input.value='';};
if(!window.__nxShotPasteBound){
  window.__nxShotPasteBound=true;
  document.addEventListener('paste',function(ev){
    if(!document.getElementById('nx-shot-box'))return;
    var items=(ev.clipboardData||{}).items||[];
    for(var i=0;i<items.length;i++){
      if(items[i].type&&items[i].type.indexOf('image')===0){
        ev.preventDefault();nxShotCompress(items[i].getAsFile());return;
      }
    }
  });
}
window.nxLightbox=window.nxLightbox||function(src){
  if(!src)return;
  var old=document.getElementById('nx-lightbox');if(old)old.remove();
  var d=document.createElement('div');d.id='nx-lightbox';d.className='nx-lightbox';
  d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:zoom-out;';
  d.innerHTML='<button style="position:absolute;top:14px;right:18px;font-size:22px;background:none;border:none;color:#fff;cursor:pointer;">✕</button><img alt="Setup screenshot" style="max-width:94vw;max-height:92vh;border-radius:10px;">';
  d.querySelector('img').src=src;
  d.onclick=function(){d.remove();};
  document.body.appendChild(d);
};

const CRT_PURGE=[
  '1 PM (Winter)','4 PM (Winter)','7 PM (Winter)','8 PM (Winter)','6 AM (Winter)','7 AM (Winter)',
  '12 PM (Summer)','3 PM (Summer)','6 PM (Summer)','7 PM (Summer)','5 AM (Summer)','6 AM (Summer)'
];
const CRT_SESSIONS=['London','New York','Asia'];
const CRT_PAIRS=['XAUUSD','EURUSD','GBPUSD'];
const CRT_KEYLEVELS=['OB','FVG','Old High','Old Low','None'];
const CRT_RESULTS=['TP2 Hit','TP1 Hit','Breakeven','SL Hit','No Trade'];

function crtLoad(){ try{ return JSON.parse(localStorage.getItem(CRT_KEY))||[]; }catch(e){ return []; } }
function crtSave(arr){ try{ localStorage.setItem(CRT_KEY,JSON.stringify(arr)); }catch(e){ alert('Save nahi hua — browser storage bhar gaya hai (screenshots zyada hain). Backup download karke purani entries saaf karo.'); throw e; } }
function crtEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }


// ── RR CALCULATOR (sab strategies ke liye shared) ─────────
// RR = reward / risk. TP2 ho to RR TP2 se, warna TP1 se. Buy/Sell direction check bhi hota hai.
function calcRR(dir,entry,sl,tp){
  const e=parseFloat(entry),s=parseFloat(sl),t=parseFloat(tp);
  if(!isFinite(e)||!isFinite(s)||!isFinite(t)) return null;
  const risk=dir==='Sell'?(s-e):(e-s);
  const reward=dir==='Sell'?(e-t):(t-e);
  if(risk<=0||reward<=0) return null;
  return Math.round((reward/risk)*100)/100;
}
function entryRR(e){
  if(!e) return null;
  if(isFinite(parseFloat(e.rr))) return parseFloat(e.rr);
  const r2=calcRR(e.dir,e.entry,e.sl,e.tp2);
  if(r2!==null) return r2;
  return calcRR(e.dir,e.entry,e.sl,e.tp1);
}
function entryRR1(e){
  if(!e) return null;
  if(isFinite(parseFloat(e.rr1))) return parseFloat(e.rr1);
  return calcRR(e.dir,e.entry,e.sl,e.tp1);
}
function rrText(rr){ return rr===null||rr===undefined?'—':'1:'+(Math.round(rr*100)/100); }
function avgRR(arr,isTrade){
  const vals=arr.filter(isTrade).map(entryRR).filter(v=>v!==null);
  if(!vals.length) return null;
  return Math.round((vals.reduce((a,b)=>a+b,0)/vals.length)*100)/100;
}
// Form me live RR dikhana: prefix ke ids entry/sl/tp1/tp2/dir, output id prefix+'rr-live'
function rrLive(prefix){
  const g=id=>{const el=document.getElementById(prefix+id);return el?el.value:'';};
  const out=document.getElementById(prefix+'rr-live');
  if(!out) return;
  const dir=g('dir'),r1=calcRR(dir,g('entry'),g('sl'),g('tp1')),r2=calcRR(dir,g('entry'),g('sl'),g('tp2'));
  if(r1===null&&r2===null){
    const filled=g('entry')&&g('sl')&&(g('tp1')||g('tp2'));
    out.innerHTML=filled?'<span style="color:var(--red,#ff4d6d)">⚠️ Entry/SL/TP direction ke hisab se theek nahi — Buy me SL neeche, TP upar; Sell me ulta.</span>'
      :'📐 <b>RR:</b> Entry, SL aur TP likho, RR khud nikal aayega.';
    return;
  }
  out.innerHTML='📐 <b>RR (TP1):</b> <b style="color:var(--gold)">'+rrText(r1)+'</b>'
    +' &nbsp;·&nbsp; <b>RR (TP2):</b> <b style="color:var(--green,#22e58a)">'+rrText(r2)+'</b>';
}
function rrLiveHtml(prefix){
  return '<div id="'+prefix+'rr-live" style="margin-top:10px;padding:10px 12px;background:var(--s3);border:1px solid var(--border2);border-radius:8px;font-size:13px;color:var(--text2);">'
    +'📐 <b>RR:</b> Entry, SL aur TP likho, RR khud nikal aayega.</div>';
}

function crtStats(arr){
  const trades=arr.filter(e=>e.entryTaken);
  const wins=trades.filter(e=>e.result==='TP1 Hit'||e.result==='TP2 Hit').length;
  const losses=trades.filter(e=>e.result==='SL Hit').length;
  const decided=wins+losses;
  return {total:arr.length,trades:trades.length,wins,losses,
          wr:decided?Math.round(wins/decided*100):null,
          avgRR:avgRR(arr,e=>e.entryTaken)};
}

function crtCheck(label,id,checked){
  return '<label style="display:flex;align-items:center;gap:8px;background:var(--s3);border:1px solid var(--border2);border-radius:7px;padding:8px 10px;font-size:12px;color:var(--text2);cursor:pointer;">'
    +'<input type="checkbox" id="'+id+'" '+(checked?'checked':'')+' style="width:16px;height:16px;accent-color:var(--gold);"> '+label+'</label>';
}

function renderCRT(){
  document.querySelectorAll('#monthNav .demo-tab').forEach(b=>b.remove());
  const arr=crtLoad().slice().sort((a,b)=>b.id-a.id);
  const s=crtStats(arr);
  const today=new Date().toISOString().slice(0,10);

  let html='';
  html+='<div class="month-hero"><div><div class="mh-title">CRT Journal</div>'
      +'<div class="mh-month">CRT Setups</div>'
      +'<div class="mh-sub">1H CRT + M1/M3 entry · <span>har setup likhna hai, win ho ya loss</span></div></div>'
      +'<div class="mh-balance"><div class="mh-bal-lbl">Win Rate</div>'
      +'<div class="mh-bal-val" style="color:var(--gold)">'+(s.wr===null?'—':s.wr+'%')+'</div>'
      +'<div class="mh-bal-delta" style="color:var(--text2)">'+s.wins+'W · '+s.losses+'L</div></div></div>';

  // Stats
  html+='<div class="stats-row">'
    +'<div class="scard gold"><div class="sc-lbl">Total Setups</div><div class="sc-val gold">'+s.total+'</div></div>'
    +'<div class="scard blue"><div class="sc-lbl">Trades Liye</div><div class="sc-val blue">'+s.trades+'</div></div>'
    +'<div class="scard green"><div class="sc-lbl">Wins</div><div class="sc-val green">'+s.wins+'</div></div>'
    +'<div class="scard red"><div class="sc-lbl">Losses</div><div class="sc-val red">'+s.losses+'</div></div>'
    +'<div class="scard purple"><div class="sc-lbl">Win Rate</div><div class="sc-val purple">'+(s.wr===null?'—':s.wr+'%')+'</div></div>'
    +'<div class="scard gold"><div class="sc-lbl">Average RR</div><div class="sc-val gold">'+rrText(s.avgRR)+'</div></div>'
    +'</div>';

  // Rules
  html+='<div class="add-section"><div class="section-title">CRT Rules</div>'
    +'<ul style="list-style:none;display:grid;gap:7px;font-size:13px;color:var(--text2);line-height:1.5;">'
    +'<li>📌 <strong style="color:var(--text)">Marking:</strong> Purge hour par pichli 1H candle mark karo — High, Low, 50%. Candle moti body wali ho, weak candle skip.</li>'
    +'<li>🕐 <strong style="color:var(--text)">Purge hours (Pakistan) — Winter (November se March):</strong> 1 PM · 4 PM · 7 PM · 8 PM · 6 AM · 7 AM</li>'
    +'<li>☀️ <strong style="color:var(--text)">Purge hours (Pakistan) — Summer (March se November):</strong> 12 PM · 3 PM · 6 PM · 7 PM · 5 AM · 6 AM</li>'
    +'<li>🔄 America me ghari March ke dusre Sunday ko ek ghanta aage aur November ke pehle Sunday ko ek ghanta peeche hoti hai (DST), is liye purge hours summer me ek ghanta pehle aa jate hain.</li>'
    +'<li>🔑 <strong style="color:var(--text)">Key level lazmi:</strong> OB / FVG / Old High / Old Low. No key level, no trade.</li>'
    +'<li>🐢 <strong style="color:var(--text)">TBS:</strong> M1/M3 par pehli candle jo body close se CRT High/Low paar kare. Sirf wick jaye to TWS hai, kamzor, entry nahi.</li>'
    +'<li>✅ <strong style="color:var(--text)">Model #1:</strong> Agli candle TBS ko eat karke wapas andar close kare. Entry usi close par.</li>'
    +'<li>🎯 <strong style="color:var(--text)">Targets:</strong> TP1 = 50% (aadha profit + breakeven), TP2 = opposite CRT side. SL = extreme ke paar.</li>'
    +'<li>⭐ <strong style="color:var(--text)">A+ TBS:</strong> TBS se pehle 2–6 candles hon to setup A+ hai.</li>'
    +'<li>📝 <strong style="color:var(--gold)">Har setup journal me likhna hai — win ho ya loss, trade liya ho ya na liya ho.</strong> Sirf win wale ginne se asal hisab nahi banta.</li>'
    +'</ul></div>';

  // Form
  html+='<div class="add-section"><div class="section-title">Naya CRT Setup Likho</div>'
    +'<div class="form-grid">'
    +'<div class="fg"><label>Date</label><input type="date" id="crt-date" value="'+today+'"></div>'
    +'<div class="fg"><label>Pair</label><select id="crt-pair">'+CRT_PAIRS.map(p=>'<option>'+p+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Purge Hour (PKT)</label><select id="crt-purge">'+CRT_PURGE.map(p=>'<option>'+p+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Session</label><select id="crt-session">'+CRT_SESSIONS.map(p=>'<option>'+p+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Direction</label><select id="crt-dir" onchange="rrLive(\'crt-\')"><option>Buy</option><option>Sell</option></select></div>'
    +'<div class="fg"><label>Key Level Konsa</label><select id="crt-keylevel">'+CRT_KEYLEVELS.map(p=>'<option>'+p+'</option>').join('')+'</select></div>'
    +'<div class="fg"><label>Result</label><select id="crt-result">'+CRT_RESULTS.map(p=>'<option>'+p+'</option>').join('')+'</select></div>'
    +'</div>'
    +'<div style="margin-top:12px;"><div class="section-title">Checklist</div>'
    +'<div class="form-grid">'
    +crtCheck('Key level tha?','crt-c-key')
    +crtCheck('Candle strong thi?','crt-c-strong')
    +crtCheck('TBS hua?','crt-c-tbs')
    +crtCheck('A+ TBS tha? (2–6 candles)','crt-c-aplus')
    +crtCheck('Model #1 bana?','crt-c-model')
    +crtCheck('Entry li?','crt-c-entry')
    +'</div></div>'
    +'<div class="form-grid" style="margin-top:12px;">'
    +'<div class="fg"><label>Entry Price</label><input type="number" step="any" id="crt-entry" oninput="rrLive(\'crt-\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>SL</label><input type="number" step="any" id="crt-sl" oninput="rrLive(\'crt-\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>TP1 (50%)</label><input type="number" step="any" id="crt-tp1" oninput="rrLive(\'crt-\')" placeholder="0.00"></div>'
    +'<div class="fg"><label>TP2 (Opposite)</label><input type="number" step="any" id="crt-tp2" oninput="rrLive(\'crt-\')" placeholder="0.00"></div>'
    +'</div>'
    +rrLiveHtml('crt-')
    +'<div class="fg" style="margin-top:12px;"><label>Notes</label><input type="text" id="crt-notes" placeholder="Setup kaisa tha, kya seekha..."></div>'
    +shotFieldHtml()
    +'<div class="form-actions"><button class="btn btn-gold" onclick="crtAdd()">Setup Save Karo</button></div>'
    +'</div>';

  // Table
  html+='<div class="trades-wrap"><div class="tw-header"><span class="tw-title">CRT Setups</span>'
      +'<span style="display:flex;align-items:center;gap:8px;"><span class="tw-badge">'+arr.length+' entries</span>'
      +'<button class="btn btn-ghost" style="padding:6px 14px;font-size:12px;" onclick="crtExport()">⬇ Excel Export</button></span></div><div class="tbl-wrap"><table>'
      +'<thead><tr><th>Date</th><th>Pair</th><th>Purge</th><th>Session</th><th>Dir</th><th>Key Level</th>'
      +'<th>Checklist</th><th>Entry</th><th>SL</th><th>TP1</th><th>TP2</th><th>RR</th><th>Result</th><th>📷</th><th>Notes</th><th></th></tr></thead><tbody>';
  if(!arr.length){
    html+='<tr class="empty-row"><td colspan="16">Abhi koi CRT setup nahi likha. Pehla setup upar se save karo.</td></tr>';
  } else {
    for(const e of arr){
      const checks=[['Key',e.keyLevelTha],['Strong',e.strong],['TBS',e.tbs],['A+',e.aPlus],['M#1',e.model1],['Entry',e.entryTaken]]
        .map(c=>'<span class="badge '+(c[1]?'bw':'bl')+'" style="margin:1px;">'+(c[1]?'✓':'✕')+' '+c[0]+'</span>').join('');
      const rb=e.result==='TP1 Hit'||e.result==='TP2 Hit'?'bw':e.result==='SL Hit'?'bl':e.result==='Breakeven'?'bb':'bo';
      html+='<tr><td>'+crtEsc(e.date)+'</td><td><span class="badge bo">'+crtEsc(e.pair||'XAUUSD')+'</span></td><td>'+crtEsc(e.purge)+'</td><td>'+crtEsc(e.session)+'</td>'
        +'<td><span class="badge '+(e.dir==='Buy'?'bw':'bl')+'">'+crtEsc(e.dir)+'</span></td>'
        +'<td>'+crtEsc(e.keyLevel)+'</td><td style="white-space:normal;min-width:150px;">'+checks+'</td>'
        +'<td class="entry-cell">'+crtEsc(e.entry||'—')+'</td><td class="entry-cell">'+crtEsc(e.sl||'—')+'</td>'
        +'<td class="entry-cell">'+crtEsc(e.tp1||'—')+'</td><td class="entry-cell">'+crtEsc(e.tp2||'—')+'</td>'
        +'<td><span class="badge bo" title="TP1 RR: '+rrText(entryRR1(e))+'">'+rrText(entryRR(e))+'</span></td>'
        +'<td><span class="badge '+rb+'">'+crtEsc(e.result)+'</span></td>'
        +'<td>'+(window.nxThumbCell?nxThumbCell('crt_journal_entries',e):'—')+'</td>'
        +'<td style="white-space:normal;min-width:120px;color:var(--text2);">'+crtEsc(e.notes||'')+'</td>'
        +'<td><button class="del-btn" title="Delete" onclick="crtDelete('+e.id+')">✕</button></td></tr>';
    }
  }
  html+='</tbody></table></div></div>';

  document.getElementById('mainContent').innerHTML=html;
}

function crtAdd(){
  const v=id=>document.getElementById(id).value;
  const c=id=>document.getElementById(id).checked;
  const entry={
    id:Date.now(),
    date:v('crt-date'), pair:v('crt-pair'), purge:v('crt-purge'), session:v('crt-session'), dir:v('crt-dir'),
    keyLevel:v('crt-keylevel'), result:v('crt-result'),
    keyLevelTha:c('crt-c-key'), strong:c('crt-c-strong'), tbs:c('crt-c-tbs'),
    aPlus:c('crt-c-aplus'), model1:c('crt-c-model'), entryTaken:c('crt-c-entry'),
    entry:v('crt-entry'), sl:v('crt-sl'), tp1:v('crt-tp1'), tp2:v('crt-tp2'),
    rr:(calcRR(v('crt-dir'),v('crt-entry'),v('crt-sl'),v('crt-tp2'))??calcRR(v('crt-dir'),v('crt-entry'),v('crt-sl'),v('crt-tp1'))),
    rr1:calcRR(v('crt-dir'),v('crt-entry'),v('crt-sl'),v('crt-tp1')),
    notes:v('crt-notes'),
    shot:window.nxShotTake?nxShotTake():''
  };
  const arr=crtLoad(); arr.push(entry); crtSave(arr);
  if(typeof toast==='function') toast('CRT setup save ho gaya.');
  renderCRT();
}

function crtDelete(id){
  if(!confirm('Ye CRT setup delete kar dun?')) return;
  crtSave(crtLoad().filter(e=>e.id!==id));
  if(typeof toast==='function') toast('CRT setup delete ho gaya.');
  renderCRT();
}

// ── EXCEL EXPORT ──────────────────────────────────────────
function crtExport(){
  const arr=crtLoad().slice().sort((a,b)=>a.id-b.id);
  if(!arr.length){ if(typeof toast==='function') toast('Export ke liye pehle koi CRT setup save karo.'); return; }
  const yn=v=>v?'Yes':'No';
  const rows=arr.map(e=>({
    'Date':e.date||'', 'Pair':e.pair||'XAUUSD', 'Purge Hour':e.purge||'', 'Session':e.session||'',
    'Direction':e.dir||'', 'Key Level':e.keyLevel||'',
    'Key Level Tha':yn(e.keyLevelTha), 'Candle Strong':yn(e.strong),
    'TBS Hua':yn(e.tbs), 'A+ TBS':yn(e.aPlus), 'Model #1 Bana':yn(e.model1),
    'Entry Li':yn(e.entryTaken),
    'Entry':e.entry||'', 'SL':e.sl||'', 'TP1':e.tp1||'', 'TP2':e.tp2||'',
    'RR (TP2)':entryRR(e)===null?'':entryRR(e), 'RR (TP1)':entryRR1(e)===null?'':entryRR1(e),
    'Result':e.result||'', 'Screenshot':e.shot?'Yes':'No', 'Notes':e.notes||''
  }));
  const ws=XLSX.utils.json_to_sheet(rows);
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'CRT Journal');
  XLSX.writeFile(wb,'CRT-Journal.xlsx');
  if(typeof toast==='function') toast('CRT journal Excel me export ho gaya.');
}
