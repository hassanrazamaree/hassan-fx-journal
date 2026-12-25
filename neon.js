/* HassanFX Neon Dashboard overlay — authored fresh.
   Existing journal logic, rules, forms and localStorage keys stay untouched.
   Loaded after the inline app script; wraps renderPage/renderTabs only. */
(function(){
'use strict';
var STRATS=[
 {name:'CRT',short:'CRT',icon:'🐢',key:'crt_journal_entries',color:'#22e58a',tab:-9},
 {name:'Midnight Range Breakout',short:'Midnight Range',icon:'🌙',key:'midnight_journal_entries',color:'#a06bff',tab:-10},
 {name:'Morning Range Breakout',short:'Morning Range',icon:'🌅',key:'morning_journal_entries',color:'#f5b301',tab:-11},
 {name:'MS Fib 0.618 + FVG',short:'MS Fib',icon:'📐',key:'msfib_journal_entries',color:'#3d9bff',tab:-12},
 {name:'Asia Session FVG',short:'Asia Session',icon:'🌏',key:'asia_fvg_journal_entries',color:'#ff4d6d',tab:-13}
];
var BACKUP_TAB=-14;
var JOURNAL_TAB=-15;
var NEWS_TAB=-16;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function entries(s){try{var a=JSON.parse(localStorage.getItem(s.key));return Array.isArray(a)?a:[];}catch(e){return[];}}
function isWin(e){return e.result==='TP1 Hit'||e.result==='TP2 Hit';}
function isLoss(e){return e.result==='SL Hit';}
function statOf(arr){
 var trades=arr.filter(function(e){return e.result&&e.result!=='No Trade';});
 var wins=trades.filter(isWin).length,losses=trades.filter(isLoss).length;
 var be=trades.filter(function(e){return e.result==='Breakeven';}).length;
 var d=wins+losses;
 var rrVals=arr.filter(function(e){return ('entryTaken' in e)?e.entryTaken:(e.result&&e.result!=='No Trade');})
  .map(function(e){return (typeof entryRR==='function')?entryRR(e):null;})
  .filter(function(v){return v!==null&&isFinite(v);});
 var avgRR=rrVals.length?Math.round((rrVals.reduce(function(a,b){return a+b;},0)/rrVals.length)*100)/100:null;
 return{setups:arr.length,trades:trades.length,wins:wins,losses:losses,be:be,wr:d?Math.round(wins/d*100):null,wrFrac:d?wins/d:0,avgRR:avgRR};
}
function qualityOf(s,arr){
 return arr.filter(function(e){
  if(s.key==='crt_journal_entries')return !!e.aPlus;
  return Array.isArray(e.checks)&&e.checks.length>0&&e.checks.every(Boolean);
 }).length;
}
function pktToday(){return new Date(Date.now()+5*3600000);}
function periods(){
 var now=pktToday(),today=now.toISOString().slice(0,10);
 var dow=(now.getUTCDay()+6)%7,mon=new Date(now);mon.setUTCDate(now.getUTCDate()-dow);
 function ago(n){var d=new Date(now);d.setUTCMonth(d.getUTCMonth()-n);d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
 return{today:today,list:[
  {id:'week',label:'Weekly',from:mon.toISOString().slice(0,10)},
  {id:'month',label:'Monthly',from:today.slice(0,7)+'-01'},
  {id:'m3',label:'3 Months',from:ago(3)},
  {id:'m6',label:'6 Months',from:ago(6)},
  {id:'y1',label:'1 Year',from:ago(12)}]};
}
function spark(vals,color){
 var max=Math.max.apply(null,vals.concat([1]));
 var pts=vals.map(function(v,i){return (i*(100/Math.max(1,vals.length-1))).toFixed(1)+','+(26-(v/max)*22).toFixed(1);}).join(' ');
 return '<svg viewBox="0 0 100 30" width="100%" height="30" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round" style="filter:drop-shadow(0 0 5px '+color+')"/></svg>';
}
function miniBars(arr,color){
 var last=arr.slice(-14),h=last.length?last:[];
 var bars=h.map(function(e,i){
  var up=isWin(e),dn=isLoss(e),bh=up?34:dn?16:24;
  return '<rect x="'+(i*9+2)+'" y="'+(40-bh)+'" width="5.5" height="'+bh+'" rx="1.6" fill="'+(up?color:dn?'#ff4d6d':'#64779c')+'" opacity=".9"/>';
 }).join('');
 return '<svg viewBox="0 0 130 44" width="100%" height="44">'+(bars||'<text x="4" y="26" fill="#64779c" font-size="10">No setups yet</text>')+'</svg>';
}
function heroArt(){
 var candles='',x=10;
 var seq=[46,72,58,92,70,112,88,128,104,146,122,160];
 seq.forEach(function(h,i){
  var up=i%3!==2,col=up?'#f5b301':'#8a6a12';
  candles+='<line x1="'+(x+7)+'" y1="'+(190-h-16)+'" x2="'+(x+7)+'" y2="'+(190-h+34)+'" stroke="'+col+'" stroke-width="2"/>'
   +'<rect x="'+x+'" y="'+(190-h)+'" width="14" height="'+Math.max(20,h*0.42)+'" rx="3" fill="'+col+'" opacity="'+(0.35+i*0.05)+'"/>';
  x+=34;
 });
 return '<svg class="nx-hero-art" viewBox="0 0 430 210" preserveAspectRatio="xMaxYMid slice">'
  +'<defs><linearGradient id="nxg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f5b301" stop-opacity="0"/><stop offset="1" stop-color="#f5b301" stop-opacity=".28"/></linearGradient></defs>'
  +'<path d="M0,190 C90,150 150,168 220,110 C290,54 360,70 430,18 L430,210 L0,210 Z" fill="url(#nxg)"/>'
  +'<path d="M0,190 C90,150 150,168 220,110 C290,54 360,70 430,18" fill="none" stroke="#ffd166" stroke-width="3" style="filter:drop-shadow(0 0 8px #f5b301)"/>'
  +candles+'</svg>';
}
function donut(data,total){
 var r=52,c=2*Math.PI*r,off=0,segs='';
 data.forEach(function(d){
  var frac=total?d.setups/total:0,len=frac*c;
  segs+='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="'+d.color+'" stroke-width="17" stroke-dasharray="'+len+' '+(c-len)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 70 70)" style="filter:drop-shadow(0 0 6px '+d.color+')"/>';
  off+=len;
 });
 if(!total)segs='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="#1c2a4a" stroke-width="17"/>';
 var legend=data.map(function(d){return '<div style="display:flex;gap:8px;align-items:center;font-size:12px;color:var(--text2);margin:6px 0"><span style="width:9px;height:9px;border-radius:50%;background:'+d.color+';box-shadow:0 0 8px '+d.color+'"></span>'+esc(d.short)+'<b style="margin-left:auto;color:#fff;font-family:var(--mono)">'+d.setups+'</b></div>';}).join('');
 return '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><svg width="140" height="140" viewBox="0 0 140 140">'+segs
  +'<text x="70" y="66" text-anchor="middle" fill="#fff" font-size="24" font-weight="800" font-family="monospace">'+total+'</text>'
  +'<text x="70" y="86" text-anchor="middle" fill="#64779c" font-size="10">SETUPS</text></svg><div style="flex:1;min-width:140px">'+legend+'</div></div>';
}
function perfChart(all){
 var sorted=all.filter(function(e){return e.date&&(isWin(e)||isLoss(e));}).sort(function(a,b){return a.date<b.date?-1:1;});
 if(!sorted.length)return '<div class="nx-empty">Abhi koi closed trade nahi — pehla setup journal me likho, graph khud ban jayega.</div>';
 var cum=0,pts=sorted.map(function(e,i){cum+=isWin(e)?1:-1;return{x:i,y:cum};});
 var min=Math.min.apply(null,pts.map(function(p){return p.y;}).concat([0]));
 var max=Math.max.apply(null,pts.map(function(p){return p.y;}).concat([1]));
 var W=640,H=190,P=18;
 function X(i){return P+i*(W-2*P)/Math.max(1,pts.length-1);}
 function Y(v){return H-P-((v-min)/Math.max(1,max-min))*(H-2*P);}
 var line=pts.map(function(p){return X(p.x).toFixed(1)+','+Y(p.y).toFixed(1);}).join(' ');
 return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="190" preserveAspectRatio="none">'
  +'<defs><linearGradient id="nxp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5b301" stop-opacity=".35"/><stop offset="1" stop-color="#f5b301" stop-opacity="0"/></linearGradient></defs>'
  +'<line x1="'+P+'" y1="'+Y(0)+'" x2="'+(W-P)+'" y2="'+Y(0)+'" stroke="#2a3a5f" stroke-dasharray="5 5"/>'
  +'<polygon points="'+P+','+Y(0)+' '+line+' '+X(pts.length-1)+','+Y(0)+'" fill="url(#nxp)"/>'
  +'<polyline points="'+line+'" fill="none" stroke="#ffd166" stroke-width="3" stroke-linejoin="round" style="filter:drop-shadow(0 0 7px #f5b301)"/></svg>'
  +'<div style="display:flex;justify-content:space-between;color:var(--text3);font-size:11px"><span>'+esc(sorted[0].date)+'</span><span>Net wins: <b style="color:#fff">'+cum+'</b></span><span>'+esc(sorted[sorted.length-1].date)+'</span></div>';
}

/* ===== Screenshot (paste / file), thumbnail, lightbox ===== */
window.nxShotData='';
function nxShotField(){
 window.nxShotData='';
 return '<div class="fg" style="margin-top:12px;"><label>Screenshot (setup ki tasveer)</label>'
  +'<div id="nx-shot-box" class="nx-shot-box" tabindex="0" title="Yahan click karke Ctrl+V paste karo, ya file chuno">'
  +'<span id="nx-shot-hint">📷 Yahan click karke <b>Ctrl+V</b> paste karo<br><small>ya neeche se file chuno — image khud chhoti ho jayegi</small></span>'
  +'<span id="nx-shot-prev" style="display:none;align-items:center;gap:10px;">'
  +'<img id="nx-shot-img" class="nx-thumb" alt="Screenshot" onclick="nxLightbox(window.nxShotData)">'
  +'<span style="font-size:12px;color:var(--green,#22e58a);">✓ Screenshot lag gaya<br><small style="color:var(--text3)">click = bari image</small></span>'
  +'<button type="button" class="btn btn-ghost" style="padding:5px 12px;font-size:12px;" onclick="nxShotClear()">Hatao</button></span>'
  +'</div>'
  +'<input type="file" id="nx-shot-file" accept="image/*" onchange="nxShotFile(this)" style="margin-top:8px;color:var(--text2);font-size:12px;">'
  +'</div>';
}
window.nxShotField=nxShotField;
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
document.addEventListener('paste',function(ev){
 if(!document.getElementById('nx-shot-box'))return;
 var items=(ev.clipboardData||{}).items||[];
 for(var i=0;i<items.length;i++){
  if(items[i].type&&items[i].type.indexOf('image')===0){
   ev.preventDefault();nxShotCompress(items[i].getAsFile());return;
  }
 }
});
window.nxLightbox=function(src){
 if(!src)return;
 var old=document.getElementById('nx-lightbox');if(old)old.remove();
 var d=document.createElement('div');d.id='nx-lightbox';d.className='nx-lightbox';
 d.innerHTML='<button class="nx-lightbox-x" title="Band karo">✕</button><img alt="Setup screenshot">';
 d.querySelector('img').src=src;
 d.onclick=function(){d.remove();};
 document.body.appendChild(d);
};
window.nxLightboxEntry=function(key,id){
 var s=null;STRATS.forEach(function(x){if(x.key===key)s=x;});
 if(!s)return;
 var e=entries(s).filter(function(x){return x.id===id;})[0];
 if(e&&e.shot)nxLightbox(e.shot);
};
window.nxThumbCell=function(key,e){
 if(!e.shot)return '<span style="color:var(--text3)">—</span>';
 return '<img class="nx-thumb" alt="Screenshot" title="Click = bari image" src="'+e.shot+'" onclick="nxLightboxEntry(\''+key+'\','+e.id+')">';
};
/* ===== 100 trades progress ===== */
function progressHtml(trades,color){
 var pct=Math.min(100,trades);
 return '<div class="nx-prog"><div class="nx-prog-head"><span>🎯 100 Trades Testing</span><b>'+trades+' / 100</b></div>'
  +'<div class="nx-prog-bar"><div style="width:'+pct+'%;background:'+color+';box-shadow:0 0 10px '+color+'"></div></div></div>';
}
/* ===== Session performance ===== */
function sessionHtml(all){
 var names=['London','New York','Asia'];
 all.forEach(function(e){if(e.session&&names.indexOf(e.session)<0)names.push(e.session);});
 var rows=names.map(function(n){
  var arr=all.filter(function(e){return e.session===n;}),st=statOf(arr);
  var icon=n==='London'?'🇬🇧':n==='New York'?'🗽':n==='Asia'?'🌏':'🕘';
  return '<div class="nx-sess-row"><span>'+icon+' <b>'+esc(n)+'</b><br><small>'+st.trades+' trades</small></span>'
   +'<span class="nx-sess-num" style="color:var(--green)">'+st.wins+'<small>Wins</small></span>'
   +'<span class="nx-sess-num" style="color:var(--red)">'+st.losses+'<small>Losses</small></span>'
   +'<span class="nx-sess-wr">'+(st.wr==null?'—':st.wr+'%')+'<small>Win Rate</small></span></div>'
   +'<div class="nx-bar" style="margin:2px 0 10px"><div style="width:'+(st.wr||0)+'%"></div></div>';
 }).join('');
 return '<div class="nx-panel"><h3>🕘 Session Performance</h3>'+rows
  +'<p class="muted" style="font-size:11.5px">Kis session me sab se zyada jeette ho — entries ke session se auto.</p></div>';
}
/* ===== Pair performance (XAUUSD / EURUSD / GBPUSD) ===== */
function pairHtml(all){
 var names=['XAUUSD','EURUSD','GBPUSD'];
 all.forEach(function(e){var p=e.pair||'XAUUSD';if(names.indexOf(p)<0)names.push(p);});
 var rows=names.map(function(n){
  var arr=all.filter(function(e){return (e.pair||'XAUUSD')===n;}),st=statOf(arr);
  var icon=n==='XAUUSD'?'🥇':n==='EURUSD'?'🇪🇺':n==='GBPUSD'?'🇬🇧':'💱';
  return '<div class="nx-sess-row"><span>'+icon+' <b>'+esc(n)+'</b><br><small>'+st.setups+' setups · '+st.trades+' trades</small></span>'
   +'<span class="nx-sess-num" style="color:var(--green)">'+st.wins+'<small>Wins</small></span>'
   +'<span class="nx-sess-num" style="color:var(--red)">'+st.losses+'<small>Losses</small></span>'
   +'<span class="nx-sess-wr">'+(st.wr==null?'—':st.wr+'%')+'<small>Win Rate</small></span></div>'
   +'<div class="nx-bar" style="margin:2px 0 10px"><div style="width:'+(st.wr||0)+'%"></div></div>';
 }).join('');
 return '<div class="nx-panel"><h3>💱 Pair Performance</h3>'+rows
  +'<p class="muted" style="font-size:11.5px">Edge gold me hai ya EURUSD/GBPUSD me — har entry ke pair se auto. Purani entries (bina pair) XAUUSD gini jati hain.</p></div>';
}
/* ===== Calendar heatmap ===== */
var calOffset=0,calSel='';
window.nxCalMove=function(d){calOffset+=d;calSel='';if(window.renderPage)renderPage();};
window.nxCalDay=function(date){calSel=(calSel===date?'':date);if(window.renderPage)renderPage();};
function calendarHtml(all){
 var now=pktToday();
 var base=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+calOffset,1));
 var y=base.getUTCFullYear(),m=base.getUTCMonth();
 var firstDow=(base.getUTCDay()+6)%7;
 var dim=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 var today=now.toISOString().slice(0,10);
 var byDate={};
 all.forEach(function(e){if(e.date){(byDate[e.date]=byDate[e.date]||[]).push(e);}});
 var cells='';
 ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(function(d){cells+='<div class="nx-cal-dow">'+d+'</div>';});
 for(var i=0;i<firstDow;i++)cells+='<div></div>';
 for(var day=1;day<=dim;day++){
  var ds=y+'-'+String(m+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
  var arr=byDate[ds]||[],w=arr.filter(isWin).length,l=arr.filter(isLoss).length;
  var cls='nx-cal-day'+(arr.length?' has':'')+(w&&l?' mix':w?' win':l?' loss':'')+(ds===today?' today':'')+(ds===calSel?' sel':'');
  cells+='<div class="'+cls+'" onclick="nxCalDay(\''+ds+'\')" title="'+ds+(arr.length?(' · '+arr.length+' setups · '+w+'W '+l+'L'):'')+'">'
   +'<b>'+day+'</b>'+(arr.length?'<small>'+(w?w+'W':'')+(w&&l?' ':'')+(l?l+'L':'')+(!w&&!l?arr.length+' setup':'')+'</small>':'')+'</div>';
 }
 var monthName=base.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
 var selHtml='';
 if(calSel){
  var sel=byDate[calSel]||[];
  selHtml='<div class="nx-cal-sel"><b>'+esc(calSel)+'</b> — '+sel.length+' setup'+(sel.length===1?'':'s')
   +(sel.length?sel.map(function(e){
      var col=isWin(e)?'#22e58a':isLoss(e)?'#ff4d6d':'#9fb0cc';
      return '<div class="nx-cal-sel-row"><span style="color:'+e._strat.color+'">'+e._strat.icon+' '+esc(e._strat.short)+'</span>'
       +'<span>'+esc(e.pair||'XAUUSD')+' '+esc(e.dir||e.direction||'')+' '+esc(e.session||'')+'</span>'
       +(e.shot?'<img class="nx-thumb" alt="Screenshot" src="'+e.shot+'" onclick="nxLightboxEntry(\''+e._strat.key+'\','+e.id+')">':'')
       +'<b style="color:'+col+'">'+esc(e.result||'—')+'</b></div>';
     }).join(''):'<div class="muted" style="font-size:12px;margin-top:6px">Is din koi setup journal me nahi.</div>')
   +'</div>';
 }
 return '<div class="nx-panel"><h3>📅 Calendar — Win / Loss Din</h3>'
  +'<div class="nx-cal-head"><button class="btn btn-ghost nx-cal-btn" onclick="nxCalMove(-1)">←</button>'
  +'<b>'+monthName+'</b>'
  +'<button class="btn btn-ghost nx-cal-btn" onclick="nxCalMove(1)">→</button></div>'
  +'<div class="nx-cal-grid">'+cells+'</div>'
  +'<div class="nx-cal-legend"><span><i class="win"></i>Win din</span><span><i class="loss"></i>Loss din</span><span><i class="mix"></i>Dono</span><span><i></i>Khaali</span></div>'
  +selHtml+'</div>';
}
function overviewHtml(){
 var P=periods();
 var data=STRATS.map(function(s){
  var arr=entries(s),st=statOf(arr),per={};
  P.list.forEach(function(p){per[p.id]=statOf(arr.filter(function(e){return e.date&&e.date>=p.from&&e.date<=P.today;}));});
  var o={};for(var k in s)o[k]=s[k];for(var k2 in st)o[k2]=st[k2];
  o.arr=arr;o.per=per;o.quality=qualityOf(s,arr);return o;
 });
 var crowns={};
 P.list.forEach(function(p){
  var max=Math.max.apply(null,data.map(function(d){return d.per[p.id].wins;}));
  if(max<=0){crowns[p.id]=[];return;}
  var top=data.filter(function(d){return d.per[p.id].wins===max;});
  var bw=Math.max.apply(null,top.map(function(d){return d.per[p.id].wrFrac;}));
  crowns[p.id]=top.filter(function(d){return d.per[p.id].wrFrac===bw;}).map(function(d){return d.key;});
 });
 var tot=data.reduce(function(a,d){a.setups+=d.setups;a.trades+=d.trades;a.wins+=d.wins;a.losses+=d.losses;return a;},{setups:0,trades:0,wins:0,losses:0});
 var totWr=(tot.wins+tot.losses)?Math.round(tot.wins/(tot.wins+tot.losses)*100):null;
 var all=[];data.forEach(function(d){d.arr.forEach(function(e){var c={};for(var k in e)c[k]=e[k];c._strat=d;all.push(c);});});
 var byDay={};all.forEach(function(e){if(e.date)byDay[e.date]=(byDay[e.date]||0)+1;});
 var days=Object.keys(byDay).sort().slice(-14).map(function(d){return byDay[d];});
 if(days.length<2)days=[0,tot.setups];
 var closed=tot.wins+tot.losses;
 var kpis=[
  {l:'Total Setups',v:tot.setups,c:'#a06bff',i:'🎯',s:days,d:'5 strategies ke sab setups'},
  {l:'Total Trades',v:tot.trades,c:'#22e58a',i:'📈',s:data.map(function(d){return d.trades;}),d:tot.setups?('setups ka '+Math.round(tot.trades/tot.setups*100)+'% trade liya'):'abhi koi trade nahi'},
  {l:'Wins',v:tot.wins,c:'#f5b301',i:'🏆',s:data.map(function(d){return d.wins;}),d:closed?('win rate '+totWr+'%'):'abhi koi win nahi'},
  {l:'Losses',v:tot.losses,c:'#ff4d6d',i:'📉',s:data.map(function(d){return d.losses;}),d:closed?('loss rate '+(100-totWr)+'%'):'abhi koi loss nahi'},
  {l:'Overall Win Rate',v:totWr==null?'—':totWr+'%',c:'#3d9bff',i:'💎',s:data.map(function(d){return d.wr||0;}),d:tot.wins+' wins · '+tot.losses+' losses'}
 ].map(function(k){return '<div class="nx-kpi" style="--c:'+k.c+'">'
  +'<div class="nx-kpi-head"><div class="nx-ico">'+k.i+'</div><div class="l">'+k.l+'</div></div>'
  +'<div class="v">'+k.v+'</div><div class="d">'+k.d+'</div>'
  +'<div class="nx-kpi-spark">'+spark(k.s,k.c)+'</div></div>';}).join('');
 var cards=data.map(function(d){
  var won=P.list.filter(function(p){return crowns[p.id].indexOf(d.key)>-1;});
  return '<div class="nx-card nx-searchable" style="--c:'+d.color+'" onclick="goTo('+d.tab+')" title="Journal kholo">'
   +(won.length?'<div class="nx-crown">👑</div>':'')
   +'<div class="nm">'+d.icon+' '+esc(d.name)+'</div>'
   +'<span class="nx-badge">'+d.trades+' trades</span>'
   +won.map(function(p){return '<span class="nx-badge" style="--c:#f5b301">👑 '+p.label+' Best</span>';}).join('')
   +'<div class="nx-wr">'+(d.wr==null?'—':d.wr+'%')+'</div>'
   +'<div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:var(--text3)">Win Rate · ⭐ Quality '+d.quality+'</div>'
   +'<div class="nx-bar"><div style="width:'+(d.wr||0)+'%"></div></div>'
   +miniBars(d.arr,d.color)
   +progressHtml(d.trades,d.color)
   +'<div class="nx-foot"><span>Setups<b>'+d.setups+'</b></span><span>Wins<b style="color:var(--green)">'+d.wins+'</b></span><span>Losses<b style="color:var(--red)">'+d.losses+'</b></span><span>Avg RR<b style="color:var(--gold)">'+((typeof rrText==='function')?rrText(d.avgRR):'—')+'</b></span></div></div>';
 }).join('');
 var recent=all.slice().sort(function(a,b){return String(b.date||'')<String(a.date||'')?-1:1;}).slice(0,6);
 var recentHtml=recent.length?recent.map(function(e){
  var col=isWin(e)?'#22e58a':isLoss(e)?'#ff4d6d':'#9fb0cc';
  return '<div class="r nx-searchable"><span style="width:9px;height:9px;border-radius:50%;background:'+e._strat.color+';box-shadow:0 0 8px '+e._strat.color+'"></span>'
   +'<span><b>'+esc(e._strat.short)+'</b><br><small>'+esc(e.date||'')+' · '+esc(e.pair||'XAUUSD')+' · '+esc(e.dir||e.direction||'')+' '+esc(e.session||'')+'</small></span>'
   +(e.shot?'<img class="nx-thumb" alt="Screenshot" src="'+e.shot+'" onclick="event.stopPropagation();nxLightboxEntry(\''+e._strat.key+'\','+e.id+')">':'')
   +'<span class="nx-res" style="color:'+col+';border:1px solid '+col+'55;background:'+col+'18">'+esc(e.result||'—')+'</span></div>';
 }).join(''):'<div class="nx-empty">Abhi koi entry nahi hai.<br>4 January se jo setup bane, yahan nazar aayega.</div>';
 var periodCards=P.list.map(function(p){
  var rows=data.map(function(d){
   var s=d.per[p.id],best=crowns[p.id].indexOf(d.key)>-1;
   return '<div style="display:grid;grid-template-columns:1fr 34px 34px 52px;gap:6px;padding:7px 9px;border-radius:10px;font-size:12.5px;color:var(--text2);'+(best?'background:rgba(245,179,1,.12);border:1px solid rgba(245,179,1,.45);color:#fff;':'')+'">'
    +'<span>'+(best?'👑 ':'')+d.icon+' '+esc(d.short)+'</span><b style="text-align:right;color:var(--green);font-family:var(--mono)">'+s.wins+'</b>'
    +'<b style="text-align:right;color:var(--red);font-family:var(--mono)">'+s.losses+'</b><b style="text-align:right;font-family:var(--mono)">'+(s.wr==null?'—':s.wr+'%')+'</b></div>';
  }).join('');
  return '<div class="nx-panel"><h3>👑 '+p.label+' Best Performer</h3><div style="color:var(--text3);font-size:11px;font-family:var(--mono);margin:-8px 0 10px">'+p.from+' → '+P.today+'</div>'+rows
   +(crowns[p.id].length?'':'<div style="color:var(--text3);font-size:11.5px;margin-top:8px">Is period me abhi koi win nahi — crown kisi ko nahi.</div>')+'</div>';
 }).join('');
 return '<section class="nx-hero">'+heroArt()
  +'<h1>Welcome Back, <b>Hassan!</b> 👋</h1><p>Track your trades. Analyze your setups. Grow your edge.</p>'
  +'<div class="nx-chips"><div class="nx-chip"><b>'+tot.setups+'</b><span>Total Setups</span></div>'
  +'<div class="nx-chip"><b>'+(totWr==null?'—':totWr+'%')+'</b><span>Overall Win Rate</span></div></div></section>'
  +'<div class="nx-kpis">'+kpis+'</div>'
  +'<div class="section-title">Strategies</div><div class="nx-grid">'+cards+'</div>'
  +'<div class="nx-bottom"><div class="nx-panel"><h3>📈 Performance Overview</h3>'+perfChart(all)+'</div>'
  +'<div class="nx-panel"><h3>🍩 Setup Distribution</h3>'+donut(data,tot.setups)+'</div>'
  +'<div class="nx-panel"><h3>🕘 Recent Trades</h3><div class="nx-recent">'+recentHtml+'</div></div></div>'
  +'<div class="nx-bottom" style="grid-template-columns:1fr 1.4fr">'+sessionHtml(all)+calendarHtml(all)+'</div>'
  +'<div class="nx-bottom" style="grid-template-columns:1fr">'+pairHtml(all)+'</div>'
  +'<div class="section-title">🏆 Best Performer — Period Comparison</div>'
  +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:18px">'+periodCards+'</div>'
  +'<p class="muted">👑 Crown har period me sab se zyada wins wali strategy ko milta hai; barabar hon to zyada win rate, phir bhi barabar to dono. Sab numbers journal entries se auto aate hain.</p>';
}

/* Journal hub: sab setups ek jagah, click par us setup ki details */
function journalHtml(){
 var cards=STRATS.map(function(s){
  var arr=entries(s),st=statOf(arr),q=qualityOf(s,arr);
  var last=arr.length?arr[arr.length-1]:null;
  return '<div class="nx-card nx-searchable" style="--c:'+s.color+'" onclick="goTo('+s.tab+')" title="Setup kholo">'
   +'<div class="nm">'+s.icon+' '+esc(s.name)+'</div>'
   +'<span class="nx-badge">'+st.setups+' setups</span><span class="nx-badge">'+st.trades+' trades</span>'
   +'<div class="nx-wr">'+(st.wr==null?'—':st.wr+'%')+'</div>'
   +'<div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:var(--text3)">Win Rate · ⭐ Quality '+q+'</div>'
   +'<div class="nx-bar"><div style="width:'+(st.wr||0)+'%"></div></div>'
   +miniBars(arr,s.color)
   +progressHtml(st.trades,s.color)
   +'<div class="nx-foot"><span>Wins<b style="color:var(--green)">'+st.wins+'</b></span><span>Losses<b style="color:var(--red)">'+st.losses+'</b></span>'
   +'<span>Avg RR<b style="color:var(--gold)">'+((typeof rrText==='function')?rrText(st.avgRR):'—')+'</b></span>'
   +'<span>Last<b>'+(last&&last.date?esc(last.date.slice(5)):'—')+'</b></span></div>'
   +'<button class="btn btn-gold nx-open-btn">Setup Kholo →</button></div>';
 }).join('');
 return '<div class="nx-grid nx-grid-5 nx-journal-grid">'+cards+'</div>';
}
function backBarHtml(){
 var s=null;STRATS.forEach(function(x){if(x.tab===window.cur)s=x;});
 if(!s)return '';
 return '<div class="nx-backbar"><button class="btn btn-ghost" onclick="goTo('+JOURNAL_TAB+')">← Journal</button>'
  +'<span style="color:'+s.color+';font-weight:800">'+s.icon+' '+esc(s.name)+'</span></div>';
}
/* Backup & Export */
function backupKeys(){
 var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k)keys.push(k);}
 return keys.sort();
}
function downloadBlob(content,name,type){
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:type}));a.download=name;
 document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);
}
window.nxBackupDownload=function(){
 var data={};backupKeys().forEach(function(k){data[k]=localStorage.getItem(k);});
 downloadBlob(JSON.stringify({app:'HassanFX Journal',exportedAt:new Date().toISOString(),data:data},null,2),
  'HassanFX-Backup-'+pktToday().toISOString().slice(0,10)+'.json','application/json');
 if(window.toast)toast('Poora backup download ho gaya');
};
window.nxBackupExcel=function(){
 if(!window.XLSX){if(window.toast)toast('Excel library load nahi hui','error');return;}
 var wb=XLSX.utils.book_new();
 STRATS.forEach(function(s){
  var rows=entries(s).map(function(e){var r={pair:e.pair||'XAUUSD'};for(var k in e)r[k]=k==='shot'?(e.shot?'Yes':'No'):Array.isArray(e[k])?e[k].map(function(v){return v?'Yes':'No';}).join(', '):e[k];
   if((r.rr===undefined||r.rr===null)&&typeof entryRR==='function')r.rr=entryRR(e);
   if((r.rr1===undefined||r.rr1===null)&&typeof entryRR1==='function')r.rr1=entryRR1(e);
   return r;});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{note:'No entries yet'}]),s.short.slice(0,31));
 });
 XLSX.writeFile(wb,'HassanFX-All-Strategies-'+pktToday().toISOString().slice(0,10)+'.xlsx');
};
window.nxBackupImport=function(input){
 var f=input.files&&input.files[0];if(!f)return;
 var rd=new FileReader();
 rd.onload=function(){
  try{
   var obj=JSON.parse(rd.result);
   if(!obj||obj.app!=='HassanFX Journal'||!obj.data)throw new Error('Ye HassanFX backup file nahi hai.');
   if(!confirm('Backup import karne se maujooda journal data is file wale data se badal jayega. Aage badhun?'))return;
   Object.keys(obj.data).forEach(function(k){localStorage.setItem(k,obj.data[k]);});
   alert('Backup import ho gaya. Page refresh ho raha hai.');location.reload();
  }catch(e){alert('Import nahi hua: '+e.message);}
 };
 rd.readAsText(f);input.value='';
};
function backupHtml(){
 var counts=STRATS.map(function(s){return '<div class="r" style="display:flex;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:12px;margin:8px 0;color:var(--text2)"><span>'+s.icon+' <b style="color:#fff">'+esc(s.name)+'</b></span><b style="margin-left:auto;font-family:var(--mono);color:#fff">'+entries(s).length+' entries</b></div>';}).join('');
 return '<div class="nx-bottom" style="grid-template-columns:1fr 1fr"><div class="nx-panel"><h3>⬇ Poora Backup (JSON)</h3>'
  +'<p class="muted" style="margin-bottom:14px">Journal data sirf is browser me hai. Sab strategies, discipline notes aur settings ek file me — browser change ho to yahin se import kar lena.</p>'
  +'<button class="btn btn-gold" onclick="nxBackupDownload()">Backup Download Karo</button>'
  +'<h3 style="margin-top:24px">⬆ Backup Import</h3><p class="muted" style="margin-bottom:12px">Pehle download ki hui HassanFX backup file chuno.</p>'
  +'<input type="file" accept=".json,application/json" onchange="nxBackupImport(this)" style="color:var(--text2)"></div>'
  +'<div class="nx-panel"><h3>📗 Excel Export — Sab Strategies</h3><p class="muted" style="margin-bottom:14px">Har strategy ki alag sheet, ek Excel file me.</p>'
  +'<button class="btn btn-gold" onclick="nxBackupExcel()">Excel Download Karo</button>'+counts+'</div></div>';
}

/* News Calendar — alag navigation page, live economic calendar (TradingView free widget, USD news) */
function newsHtml(){
 return '<div class="nx-panel"><h3>📰 Aaj Ki Bari News (Gold)</h3>'
  +'<p class="muted" style="margin-bottom:12px">⚠️ <b style="color:var(--red,#ff4d6d)">News ke time trade mat lo.</b> Bari USD news (CPI, NFP, FOMC waghera) par gold achanak tez move karta hai. '
  +'Neeche live calendar hai — time tumhare mobile/computer ke time me dikhega. News se 15 minute pehle aur baad me entry se bacho.</p>'
  +'<div id="nx-news-cal" style="min-height:520px;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:rgba(10,16,32,.6)">'
  +'<div class="nx-empty" style="padding:40px 16px">📅 Calendar load ho raha hai… internet chahiye. Agar na khule to neeche wala ForexFactory button use karo.</div></div>'
  +'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">'
  +'<a class="btn btn-gold" style="text-decoration:none" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener">ForexFactory Calendar Kholo ↗</a>'
  +'<a class="btn btn-ghost" style="text-decoration:none" href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener">TradingView Calendar ↗</a>'
  +'</div>'
  +'<p class="muted" style="font-size:11.5px;margin-top:12px">Calendar me sirf USD (America) ki medium + high impact news dikhai gayi hai, kyun ke gold sab se zyada inhi se hilta hai.</p></div>';
}
function loadNewsWidget(){
 var box=document.getElementById('nx-news-cal');
 if(!box||box.dataset.loaded)return;
 box.dataset.loaded='1';
 var wrap=document.createElement('div');
 wrap.className='tradingview-widget-container';
 wrap.style.height='650px';wrap.style.width='100%';
 var inner=document.createElement('div');
 inner.className='tradingview-widget-container__widget';
 inner.style.height='calc(100% - 32px)';inner.style.width='100%';
 wrap.appendChild(inner);
 var credit=document.createElement('div');
 credit.className='tradingview-widget-copyright';
 credit.style.cssText='font-size:11px;color:var(--text3);padding:6px 10px';
 credit.innerHTML='<a href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener" style="color:var(--text2)">Economic Calendar</a> by TradingView';
 wrap.appendChild(credit);
 var sc=document.createElement('script');
 sc.type='text/javascript';sc.async=true;
 sc.src='https://s3.tradingview.com/external-embedding/embed-widget-events.js';
 sc.innerHTML=JSON.stringify({colorTheme:'dark',isTransparent:true,width:'100%',height:'100%',locale:'en',importanceFilter:'0,1',countryFilter:'us'});
 sc.onerror=function(){box.dataset.loaded='';};
 wrap.appendChild(sc);
 box.innerHTML='';box.appendChild(wrap);
}
/* Shell: sidebar + topbar */
var NAV=[['Overview','🏠',-1,'#f5b301'],['Journal','📓',JOURNAL_TAB,'#a06bff'],
 ['Discipline Test','🛡️',-6,'#22e58a'],['News Calendar','📰',NEWS_TAB,'#ff4d6d'],
 ['Backup & Export','💾',BACKUP_TAB,'#3d9bff']];
function nxApplyCompact(on){
 document.body.classList.toggle('nx-compact',!!on);
 var b=document.getElementById('nxCompactBtn');
 if(b){b.textContent=on?'⇥':'⇤';b.title=on?'Navigation poori karo':'Navigation compact karo';}
}
window.nxToggleCompact=function(){
 var on=!document.body.classList.contains('nx-compact');
 try{localStorage.setItem('hassanfx_compact_nav',on?'1':'0');}catch(e){}
 nxApplyCompact(on);
};
window.nxToggleDrawer=function(){document.body.classList.toggle('nx-drawer-open');};
window.nxCloseDrawer=function(){document.body.classList.remove('nx-drawer-open');};
document.addEventListener('keydown',function(e){if(e.key==='Escape')nxCloseDrawer();});
function buildShell(){
 if(document.querySelector('.nx-side'))return;
 var side=document.createElement('aside');side.className='nx-side';
 side.innerHTML='<div class="nx-logo-row"><div class="nx-logo-wrap"><div class="nx-logo">Hassan<b>FX</b></div><div class="nx-logo-sub">Trading Journal</div></div><button class="nx-compact-btn" id="nxCompactBtn" title="Navigation compact / poori karo" aria-label="Navigation compact karo" onclick="nxToggleCompact()">⇤</button></div>'
  +'<nav class="nx-nav">'+NAV.map(function(n){
    return '<button data-tab="'+n[2]+'" title="'+esc(n[0])+'" style="--c:'+n[3]+'" onclick="goTo('+n[2]+')"><span class="dot"></span><span class="nx-nav-ico">'+n[1]+'</span><span class="nx-nav-label">'+esc(n[0])+'</span></button>';
   }).join('')+'</nav>'
  +'<div class="nx-clock"><b id="nxClock">--:--</b><span id="nxDate">Pakistan Time</span></div>';
 document.body.appendChild(side);
 var mtop=document.createElement('div');mtop.className='nx-mob-top';
 mtop.innerHTML='<button class="nx-burger" aria-label="Navigation kholo" onclick="nxToggleDrawer()">\u2630</button><div class="nx-mob-logo">Hassan<b>FX</b><small>Trading Journal</small></div>';
 document.body.appendChild(mtop);
 var ov=document.createElement('div');ov.className='nx-drawer-overlay';ov.onclick=function(){nxCloseDrawer();};
 document.body.appendChild(ov);
 side.querySelectorAll('.nx-nav button').forEach(function(b){b.addEventListener('click',function(){nxCloseDrawer();});});
 try{nxApplyCompact(localStorage.getItem('hassanfx_compact_nav')==='1');}catch(e){}
 function tick(){
  var now=pktToday(),h=now.getUTCHours(),m=String(now.getUTCMinutes()).padStart(2,'0'),ap=h>=12?'PM':'AM';
  h=h%12||12;
  var c=document.getElementById('nxClock'),d=document.getElementById('nxDate');
  if(c)c.textContent=h+':'+m+' '+ap+' PKT';
  if(d)d.textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 }
 tick();setInterval(tick,20000);
}
function markNav(){
 var active=window.cur;
 if(STRATS.some(function(s){return s.tab===active;}))active=JOURNAL_TAB;
 document.querySelectorAll('.nx-nav button').forEach(function(b){
  b.classList.toggle('active',Number(b.dataset.tab)===active);
 });
}
/* Wrap existing renderers */
var origRenderPage=window.renderPage;
window.ftJournalStats=overviewHtml;
window.renderPage=function(){
 buildShell();
 if(window.cur===BACKUP_TAB||window.cur===JOURNAL_TAB||window.cur===NEWS_TAB){
  if(window.updateTopbar)try{updateTopbar();}catch(e){}
  if(window.renderTabs)try{renderTabs();}catch(e){}
  document.getElementById('mainContent').innerHTML=window.cur===BACKUP_TAB?backupHtml():window.cur===NEWS_TAB?newsHtml():journalHtml();
  if(window.cur===NEWS_TAB)loadNewsWidget();
  markNav();window.scrollTo(0,0);return;
 }
 origRenderPage();
 var bb=backBarHtml();
 if(bb)document.getElementById('mainContent').insertAdjacentHTML('afterbegin',bb);
 markNav();
};
buildShell();
if(document.getElementById('mainContent')&&window.cur===-1&&origRenderPage)window.renderPage();
})();
