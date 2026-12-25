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
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function entries(s){try{var a=JSON.parse(localStorage.getItem(s.key));return Array.isArray(a)?a:[];}catch(e){return[];}}
function isWin(e){return e.result==='TP1 Hit'||e.result==='TP2 Hit';}
function isLoss(e){return e.result==='SL Hit';}
function statOf(arr){
 var trades=arr.filter(function(e){return e.result&&e.result!=='No Trade';});
 var wins=trades.filter(isWin).length,losses=trades.filter(isLoss).length;
 var be=trades.filter(function(e){return e.result==='Breakeven';}).length;
 var d=wins+losses;
 return{setups:arr.length,trades:trades.length,wins:wins,losses:losses,be:be,wr:d?Math.round(wins/d*100):null,wrFrac:d?wins/d:0};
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
   +'<div class="nx-foot"><span>Setups<b>'+d.setups+'</b></span><span>Wins<b style="color:var(--green)">'+d.wins+'</b></span><span>Losses<b style="color:var(--red)">'+d.losses+'</b></span></div></div>';
 }).join('');
 var recent=all.slice().sort(function(a,b){return String(b.date||'')<String(a.date||'')?-1:1;}).slice(0,6);
 var recentHtml=recent.length?recent.map(function(e){
  var col=isWin(e)?'#22e58a':isLoss(e)?'#ff4d6d':'#9fb0cc';
  return '<div class="r nx-searchable"><span style="width:9px;height:9px;border-radius:50%;background:'+e._strat.color+';box-shadow:0 0 8px '+e._strat.color+'"></span>'
   +'<span><b>'+esc(e._strat.short)+'</b><br><small>'+esc(e.date||'')+' · '+esc(e.direction||'')+' '+esc(e.session||'')+'</small></span>'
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
   +'<div class="nx-foot"><span>Wins<b style="color:var(--green)">'+st.wins+'</b></span><span>Losses<b style="color:var(--red)">'+st.losses+'</b></span>'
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
  var rows=entries(s).map(function(e){var r={};for(var k in e)r[k]=Array.isArray(e[k])?e[k].map(function(v){return v?'Yes':'No';}).join(', '):e[k];return r;});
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
/* Shell: sidebar + topbar */
var NAV=[['Overview','🏠',-1,'#f5b301'],['Journal','📓',JOURNAL_TAB,'#a06bff'],
 ['Discipline Test','🛡️',-6,'#22e58a'],['Backup & Export','💾',BACKUP_TAB,'#3d9bff']];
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
function buildShell(){
 if(document.querySelector('.nx-side'))return;
 var side=document.createElement('aside');side.className='nx-side';
 side.innerHTML='<div class="nx-logo-row"><div class="nx-logo-wrap"><div class="nx-logo">Hassan<b>FX</b></div><div class="nx-logo-sub">Trading Journal</div></div><button class="nx-compact-btn" id="nxCompactBtn" title="Navigation compact / poori karo" aria-label="Navigation compact karo" onclick="nxToggleCompact()">⇤</button></div>'
  +'<nav class="nx-nav">'+NAV.map(function(n){
    return '<button data-tab="'+n[2]+'" title="'+esc(n[0])+'" style="--c:'+n[3]+'" onclick="goTo('+n[2]+')"><span class="dot"></span><span class="nx-nav-ico">'+n[1]+'</span><span class="nx-nav-label">'+esc(n[0])+'</span></button>';
   }).join('')+'</nav>'
  +'<div class="nx-clock"><b id="nxClock">--:--</b><span id="nxDate">Pakistan Time</span></div>';
 document.body.appendChild(side);
 try{nxApplyCompact(localStorage.getItem('hassanfx_compact_nav')==='1');}catch(e){}
 var top=document.createElement('div');top.className='nx-top';
 top.innerHTML='<label class="nx-search">🔍<input id="nxSearch" type="search" placeholder="Search setups, notes, strategies…"></label>'
  +'<div class="nx-user"><div>Hassan Raza<small>AI Product Builder · Trader</small></div><div class="nx-avatar">H</div></div>';
 document.body.appendChild(top);
 document.getElementById('nxSearch').addEventListener('input',function(){
  var q=this.value.trim().toLowerCase();
  document.querySelectorAll('#mainContent .nx-searchable, #mainContent tbody tr').forEach(function(el){
   el.style.display=(!q||el.textContent.toLowerCase().indexOf(q)>-1)?'':'none';
  });
 });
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
 if(window.cur===BACKUP_TAB||window.cur===JOURNAL_TAB){
  if(window.updateTopbar)try{updateTopbar();}catch(e){}
  if(window.renderTabs)try{renderTabs();}catch(e){}
  document.getElementById('mainContent').innerHTML=window.cur===BACKUP_TAB?backupHtml():journalHtml();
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
