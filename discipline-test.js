// ── DISCIPLINE TEST ───────────────────────────────────────
// Sirf discipline aur galtiyan: rules follow ho rahe hain ya break,
// galti kahan ho rahi hai, kya avoid karna chahiye.
// Data 5 strategies ke localStorage journal se auto aata hai.
let discPeriod='week'; // 'week' | 'month' | 'm3'
let discShowAll=false;

const DISC_STRATS=[
  {name:'CRT',short:'CRT',icon:'📈',key:'crt_journal_entries',color:'#22e58a',tab:-9,crt:true},
  {name:'Midnight Range Breakout',short:'Midnight Range',icon:'🌙',key:'midnight_journal_entries',color:'#a06bff',tab:-10,cfg:'midnight'},
  {name:'Morning Range Breakout',short:'Morning Range',icon:'☀️',key:'morning_journal_entries',color:'#f5b301',tab:-11,cfg:'morning'},
  {name:'MS Fib 0.618 + FVG',short:'MS Fib 0.618 + FVG',icon:'📐',key:'msfib_journal_entries',color:'#3d9bff',tab:-12,cfg:'msfib'},
  {name:'Asia Session FVG',short:'Asia Session',icon:'🌐',key:'asia_fvg_journal_entries',color:'#ff4d6d',tab:-13,cfg:'asiafvg'}
];
const DISC_NOTE_KEY='discipline_notes';

function discEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function discLoad(key){ try{ return JSON.parse(localStorage.getItem(key))||[]; }catch(e){ return []; } }

// Har entry ko ek jaisi shakal me lao: required checklist items + entry li ya nahi.
// CRT: key level, strong candle, TBS, Model #1 lazmi (A+ sirf quality hai).
// Baaki: checklist ke saare item lazmi, aakhri 'Entry li' entry flag hai.
function discNormalize(s,e){
  let items=[];
  if(s.crt){
    items=[
      {label:'Key level tha',ok:!!e.keyLevelTha},
      {label:'Candle strong thi',ok:!!e.strong},
      {label:'TBS hua',ok:!!e.tbs},
      {label:'Model #1 bana',ok:!!e.model1}
    ];
    return {date:e.date||'',result:e.result||'',notes:e.notes||'',items,
            entry:!!e.entryTaken||(e.result&&e.result!=='No Trade')};
  }
  const labels=(typeof STRAT_CONFIG!=='undefined'&&STRAT_CONFIG[s.cfg]&&STRAT_CONFIG[s.cfg].checklist)||[];
  const checks=Array.isArray(e.checks)?e.checks:[];
  items=labels.slice(0,-1).map((l,i)=>({label:l,ok:!!checks[i]}));
  const entryCheck=labels.length?!!checks[labels.length-1]:false;
  return {date:e.date||'',result:e.result||'',notes:e.notes||'',items,
          entry:entryCheck||(e.result&&e.result!=='No Trade')};
}

function discPeriodRange(){
  const now=new Date(Date.now()+5*3600000); // Pakistan time
  const today=now.toISOString().slice(0,10);
  if(discPeriod==='m3'){
    const d=new Date(now); d.setUTCMonth(d.getUTCMonth()-3); d.setUTCDate(d.getUTCDate()+1);
    const from3=d.toISOString().slice(0,10);
    return {from:from3,today,label:'Last 3 Months',
            noteKey:'m3-'+today.slice(0,7),
            daysElapsed:Math.round((Date.parse(today)-Date.parse(from3))/86400000)+1};
  }
  if(discPeriod==='month'){
    return {from:today.slice(0,7)+'-01',today,label:'Is Mahine',
            noteKey:'month-'+today.slice(0,7),daysElapsed:now.getUTCDate()};
  }
  const dow=(now.getUTCDay()+6)%7; // Monday=0
  const monday=new Date(now); monday.setUTCDate(now.getUTCDate()-dow);
  const from=monday.toISOString().slice(0,10);
  return {from,today,label:'Is Hafte',noteKey:'week-'+from,daysElapsed:dow+1};
}

function discSetPeriod(p){ discPeriod=p; discShowAll=false; renderDiscipline(); }

function discSaveNote(){
  const r=discPeriodRange();
  let notes={}; try{ notes=JSON.parse(localStorage.getItem(DISC_NOTE_KEY))||{}; }catch(e){ notes={}; }
  notes[r.noteKey]=document.getElementById('disc-note').value;
  localStorage.setItem(DISC_NOTE_KEY,JSON.stringify(notes));
  if(typeof toast==='function') toast('Seekh save ho gayi.');
}

function discFmtDate(iso){
  if(!iso) return '—';
  const m=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const p=iso.split('-');
  return Number(p[2])+' '+m[Number(p[1])-1]+' '+p[0];
}

function renderDiscipline(){
  const r=discPeriodRange();
  const inPeriod=e=>e.date&&e.date>=r.from&&e.date<=r.today;

  const data=DISC_STRATS.map(s=>{
    const arr=discLoad(s.key).map(e=>discNormalize(s,e)).filter(inPeriod);
    const full=arr.filter(e=>e.items.every(i=>i.ok));
    const breaks=arr.filter(e=>e.entry&&!e.items.every(i=>i.ok));
    const clean=arr.length-breaks.length;
    return {...s,arr,total:arr.length,full:full.length,breaks,clean,
      noTrade:arr.filter(e=>!e.entry).length,
      score:arr.length?Math.round(clean/arr.length*100):null,
      checkPct:arr.length?Math.round(full.length/arr.length*100):null};
  });

  const tot=data.reduce((a,d)=>({total:a.total+d.total,full:a.full+d.full,
    breaks:a.breaks+d.breaks.length,noTrade:a.noTrade+d.noTrade}),
    {total:0,full:0,breaks:0,noTrade:0});
  const followed=tot.total-tot.breaks;
  const overallScore=tot.total?Math.round(followed/tot.total*100):null;
  const pctOf=n=>tot.total?Math.round(n/tot.total*100):0;
  const journalDays=new Set(data.flatMap(d=>d.arr.map(e=>e.date))).size;
  const journalPct=r.daysElapsed?Math.min(100,Math.round(journalDays/r.daysElapsed*100)):0;

  // Most repeated mistake: entry par jo lazmi item sab se zyada miss hua
  const missMap={};
  for(const d of data) for(const e of d.breaks)
    for(const i of e.items) if(!i.ok){
      const k=d.name+'|'+i.label;
      if(!missMap[k]) missMap[k]={strat:d,label:i.label,count:0};
      missMap[k].count++;
    }
  const avoid=Object.values(missMap).sort((a,b)=>b.count-a.count);
  const topMistake=avoid[0]||null;

  const breakList=data.flatMap(d=>d.breaks.map(e=>({strat:d,...e})))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const shownBreaks=discShowAll?breakList:breakList.slice(0,6);

  let savedNote='';
  try{ savedNote=(JSON.parse(localStorage.getItem(DISC_NOTE_KEY))||{})[r.noteKey]||''; }catch(e){ savedNote=''; }

  const grade=overallScore===null?'No Data':overallScore>=80?'Excellent':overallScore>=65?'Good':overallScore>=50?'Average':'Weak';
  const ringC=2*Math.PI*74;
  const ringOff=ringC-(ringC*(overallScore||0)/100);
  const ringColor=overallScore===null?'#2a3a5f':overallScore>=65?'#22e58a':overallScore>=50?'#f5b301':'#ff4d6d';

  const toggle='<div class="dx-toggle">'
    +'<button class="'+(discPeriod==='week'?'on':'')+'" onclick="discSetPeriod(\'week\')">Weekly</button>'
    +'<button class="'+(discPeriod==='month'?'on':'')+'" onclick="discSetPeriod(\'month\')">Monthly</button></div>';

  let html='';
  // Golden banner
  html+='<section class="dx-banner"><div class="dx-shield">🛡️</div>'
    +'<div class="dx-banner-txt"><h1>Discipline Test</h1>'
    +'<p>Track your discipline. Fix your mistakes. Stay consistent.</p>'
    +'<small>'+r.label+' · '+discFmtDate(r.from)+' → '+discFmtDate(r.today)+' · data journal se auto aata hai</small></div>'
    +toggle+'</section>';

  // Score card + right stack
  html+='<div class="dx-top">'
    +'<div class="dx-panel dx-score-card"><div class="dx-panel-h"><span>📊 Discipline Score</span></div>'
    +'<div class="dx-ring-wrap"><svg width="176" height="176" viewBox="0 0 176 176">'
    +'<circle cx="88" cy="88" r="74" fill="none" stroke="#16233f" stroke-width="14"/>'
    +'<circle cx="88" cy="88" r="74" fill="none" stroke="'+ringColor+'" stroke-width="14" stroke-linecap="round" '
    +'stroke-dasharray="'+ringC.toFixed(1)+'" stroke-dashoffset="'+ringOff.toFixed(1)+'" transform="rotate(-90 88 88)" '
    +'style="filter:drop-shadow(0 0 10px '+ringColor+');transition:stroke-dashoffset .6s ease"/></svg>'
    +'<div class="dx-ring-txt"><b>'+(overallScore===null?'—':overallScore+'<small>%</small>')+'</b>'
    +'<span style="color:'+ringColor+'">'+grade+'</span></div></div>'
    +'<div class="dx-followed"><span>Rules Followed</span><b>'+followed+' / '+tot.total+'</b></div>'
    +'<div class="dx-target">🏆 Target: 80%+</div></div>'

    +'<div class="dx-right"><div class="dx-mini-row">'
    +'<div class="dx-mini" style="--c:#22e58a"><div class="dx-mini-ico">✅</div><div><span>Checklist Done</span><b>'+tot.full+' / '+tot.total+'</b><em>'+pctOf(tot.full)+'%</em></div></div>'
    +'<div class="dx-mini" style="--c:#ff4d6d"><div class="dx-mini-ico">❌</div><div><span>Rule Breaks</span><b>'+tot.breaks+'</b><em>'+pctOf(tot.breaks)+'%</em></div></div>'
    +'<div class="dx-mini" style="--c:#9fb0cc"><div class="dx-mini-ico">🚫</div><div><span>No-Trade Setups</span><b>'+tot.noTrade+'</b><em>'+pctOf(tot.noTrade)+'%</em></div></div>'
    +'<div class="dx-mini" style="--c:#3d9bff"><div class="dx-mini-ico">📅</div><div><span>Journal Days</span><b>'+journalDays+' / '+r.daysElapsed+'</b><em>'+journalPct+'%</em></div></div>'
    +'</div>'

    +'<div class="dx-panel"><div class="dx-panel-h"><span>⭐ Strategy Discipline</span></div>'
    +'<div class="dx-strat-row">'+data.map(d=>
      '<div class="dx-strat" style="--c:'+d.color+'" onclick="goTo('+d.tab+')" title="Journal kholo">'
      +'<div class="dx-strat-nm">'+d.icon+' '+discEsc(d.short)+'</div>'
      +'<div class="dx-strat-pct">'+(d.score===null?'—':d.score+'%')+'</div>'
      +'<div class="dx-strat-sub">'+d.clean+' / '+d.total+'</div>'
      +'<div class="nx-bar"><div style="width:'+(d.score||0)+'%"></div></div></div>').join('')
    +'</div></div></div></div>';

  // Bottom 3 panels
  html+='<div class="dx-bottom">'
    +'<div class="dx-panel dx-mistake"><div class="dx-panel-h"><span>⚠️ Most Repeated Mistake</span>'
    +(avoid.length>1?'<button class="dx-viewall" onclick="discShowAll=true;renderDiscipline()">View All</button>':'')+'</div>';
  if(!topMistake){
    html+='<div class="dx-empty">✅ Is period me koi rule break nahi hua.<br>Setup likho ge to galti yahan khud nazar aayegi.</div>';
  } else {
    html+='<div class="dx-mistake-body"><div class="dx-mistake-ico">🚫</div><div>'
      +'<div class="dx-mistake-nm">'+discEsc(topMistake.label)+' miss kiya</div>'
      +'<div class="dx-mistake-sub">'+topMistake.strat.icon+' '+discEsc(topMistake.strat.short)
      +' · Happened '+topMistake.count+' time'+(topMistake.count>1?'s':'')
      +' ('+(tot.breaks?Math.round(topMistake.count/tot.breaks*100):0)+'%)</div>'
      +'<p>“'+discEsc(topMistake.label)+'” ke baghair entry mat lo — pehle checklist poori karo, phir trade.</p>'
      +'</div></div>';
    if(discShowAll&&avoid.length>1){
      html+=avoid.slice(1).map(m=>'<div class="dx-row"><span>'+m.strat.icon+' '+discEsc(m.strat.short)+' — “'+discEsc(m.label)+'” miss</span><b>'+m.count+' dafa</b></div>').join('');
    }
  }
  html+='</div>'

    +'<div class="dx-panel"><div class="dx-panel-h"><span>📋 Rule Break Entries</span>'
    +(breakList.length>6?'<button class="dx-viewall" onclick="discShowAll=!discShowAll;renderDiscipline()">'+(discShowAll?'Kam Dikhao':'View All →')+'</button>':'')+'</div>';
  if(!breakList.length){
    html+='<div class="dx-empty">Koi entry rules tor kar nahi li gayi. ✅</div>';
  } else {
    html+='<table class="dx-table"><thead><tr><th>Date</th><th>Strategy</th><th>Missed Rule</th></tr></thead><tbody>'
      +shownBreaks.map(e=>'<tr><td>'+discFmtDate(e.date)+'</td>'
        +'<td style="color:'+e.strat.color+';font-weight:700">'+discEsc(e.strat.short)+'</td>'
        +'<td><span class="dx-miss">⛔ '+e.items.filter(i=>!i.ok).map(i=>discEsc(i.label)).join(', ')+'</span></td></tr>').join('')
      +'</tbody></table>';
  }
  html+='</div>'

    +'<div class="dx-panel"><div class="dx-panel-h"><span>💡 Notes &amp; Learnings</span>'
    +'<button class="dx-viewall" onclick="document.getElementById(\'disc-note\').focus()">Edit</button></div>'
    +(savedNote?'<div class="dx-quote">“ '+discEsc(savedNote)+' ”<span>— Hassan Raza</span></div>'
               :'<div class="dx-empty" style="text-align:left;padding:6px 0">Is period ki seekh abhi nahi likhi.</div>')
    +'<textarea id="disc-note" rows="3" class="dx-note" placeholder="Galti kahan hui, aage kya avoid karna hai...">'+discEsc(savedNote)+'</textarea>'
    +'<button class="btn btn-gold" style="margin-top:10px" onclick="discSaveNote()">Seekh Save Karo</button>'
    +'</div></div>';

  // View options + bottom banner
  html+='<div class="dx-foot">'
    +'<div class="dx-panel dx-view"><div class="dx-panel-h"><span>📅 View Options</span></div><div class="dx-view-btns">'
    +'<button class="'+(discPeriod==='week'?'on':'')+'" onclick="discSetPeriod(\'week\')">This Week</button>'
    +'<button class="'+(discPeriod==='month'?'on':'')+'" onclick="discSetPeriod(\'month\')">This Month</button>'
    +'<button class="'+(discPeriod==='m3'?'on':'')+'" onclick="discSetPeriod(\'m3\')">Last 3 Months</button>'
    +'</div></div>'
    +'<div class="dx-motivate"><div class="dx-motivate-ico">🎯</div><div>'
    +'<b>Be Disciplined. Trade Like a Professional.</b>'
    +'<span>Small improvements make a big difference.</span></div><div class="dx-motivate-arrow">📈</div></div>'
    +'</div>';

  document.getElementById('mainContent').innerHTML=html;
}
