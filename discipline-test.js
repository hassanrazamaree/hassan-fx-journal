// ── DISCIPLINE TEST ───────────────────────────────────────
// Sirf discipline aur galtiyan: rules follow ho rahe hain ya break,
// galti kahan ho rahi hai, kya avoid karna chahiye.
// Data 5 strategies ke localStorage journal se auto aata hai.
let discPeriod='week'; // 'week' | 'month'

const DISC_STRATS=[
  {name:'CRT',icon:'🐢',key:'crt_journal_entries',color:'#22d47a',tab:-9,crt:true},
  {name:'Midnight Range Breakout',icon:'🌙',key:'midnight_journal_entries',color:'#a78bfa',tab:-10,cfg:'midnight'},
  {name:'Morning Range Breakout',icon:'🌅',key:'morning_journal_entries',color:'#f5a623',tab:-11,cfg:'morning'},
  {name:'MS Fib 0.618 + FVG',icon:'📐',key:'msfib_journal_entries',color:'#4f8ef7',tab:-12,cfg:'msfib'},
  {name:'Asia Session FVG',icon:'🌏',key:'asia_fvg_journal_entries',color:'#ff7ab6',tab:-13,cfg:'asiafvg'}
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
  if(discPeriod==='month'){
    return {from:today.slice(0,7)+'-01',today,label:'Is Mahine',
            noteKey:'month-'+today.slice(0,7),daysElapsed:now.getUTCDate()};
  }
  const dow=(now.getUTCDay()+6)%7; // Monday=0
  const monday=new Date(now); monday.setUTCDate(now.getUTCDate()-dow);
  const from=monday.toISOString().slice(0,10);
  return {from,today,label:'Is Hafte',noteKey:'week-'+from,daysElapsed:dow+1};
}

function discSetPeriod(p){ discPeriod=p; renderDiscipline(); }

function discSaveNote(){
  const r=discPeriodRange();
  let notes={}; try{ notes=JSON.parse(localStorage.getItem(DISC_NOTE_KEY))||{}; }catch(e){ notes={}; }
  notes[r.noteKey]=document.getElementById('disc-note').value;
  localStorage.setItem(DISC_NOTE_KEY,JSON.stringify(notes));
  if(typeof toast==='function') toast('Seekh save ho gayi.');
}

function renderDiscipline(){
  const r=discPeriodRange();
  const inPeriod=e=>e.date&&e.date>=r.from&&e.date<=r.today;

  const data=DISC_STRATS.map(s=>{
    const arr=discLoad(s.key).map(e=>discNormalize(s,e)).filter(inPeriod);
    const full=arr.filter(e=>e.items.every(i=>i.ok));
    const breaks=arr.filter(e=>e.entry&&!e.items.every(i=>i.ok));
    const clean=arr.length-breaks.length; // no-trade ya checklist poori par entry
    return {...s,arr,total:arr.length,full:full.length,breaks,
      noTrade:arr.filter(e=>!e.entry).length,
      score:arr.length?Math.round(clean/arr.length*100):null,
      checkPct:arr.length?Math.round(full.length/arr.length*100):null};
  });

  const tot=data.reduce((a,d)=>({total:a.total+d.total,full:a.full+d.full,
    breaks:a.breaks+d.breaks.length,noTrade:a.noTrade+d.noTrade}),
    {total:0,full:0,breaks:0,noTrade:0});
  const overallScore=tot.total?Math.round((tot.total-tot.breaks)/tot.total*100):null;
  const overallCheck=tot.total?Math.round(tot.full/tot.total*100):null;
  const journalDays=new Set(data.flatMap(d=>d.arr.map(e=>e.date))).size;
  const worst=data.filter(d=>d.breaks.length).sort((a,b)=>b.breaks.length-a.breaks.length)[0];

  // Avoid karo: entry par jo lazmi item sab se zyada miss hua
  const missCount={};
  for(const d of data) for(const e of d.breaks)
    for(const i of e.items) if(!i.ok){
      const k=d.icon+' '+d.name+' — "'+i.label+'"';
      missCount[k]=(missCount[k]||0)+1;
    }
  const avoid=Object.entries(missCount).sort((a,b)=>b[1]-a[1]);

  const breakList=data.flatMap(d=>d.breaks.map(e=>({strat:d,...e})))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const noteList=data.flatMap(d=>d.arr.filter(e=>e.notes&&e.notes.trim())
    .map(e=>({strat:d,...e}))).sort((a,b)=>b.date.localeCompare(a.date));

  let savedNote='';
  try{ savedNote=(JSON.parse(localStorage.getItem(DISC_NOTE_KEY))||{})[r.noteKey]||''; }catch(e){ savedNote=''; }

  const scoreColor=v=>v===null?'var(--text3)':v>=80?'var(--green)':v>=50?'var(--gold2)':'var(--red)';
  const css='<style>'
    +'.disc-toggle{display:flex;gap:8px;margin:14px 0;}'
    +'.disc-toggle button{flex:1;padding:11px;border-radius:10px;border:1px solid var(--border2);background:var(--s2);color:var(--text2);font-size:13px;font-weight:700;cursor:pointer;font-family:var(--sans);}'
    +'.disc-toggle button.on{background:var(--gold-dim);border-color:rgba(245,166,35,.55);color:var(--gold2);}'
    +'.disc-hero{background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:18px;text-align:center;margin:14px 0;position:relative;overflow:hidden;}'
    +'.disc-hero:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,var(--gold),transparent);}'
    +'.disc-score{font-size:52px;font-weight:800;font-family:var(--mono);line-height:1.05;}'
    +'.disc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:14px 0;}'
    +'.disc-card{position:relative;background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;overflow:hidden;cursor:pointer;transition:transform .18s ease,border-color .18s ease;}'
    +'.disc-card:hover{transform:translateY(-3px);border-color:var(--c);}'
    +'.disc-card:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,var(--c),transparent);}'
    +'.disc-name{font-size:14px;font-weight:700;color:var(--text);line-height:1.35;}'
    +'.disc-big{font-size:36px;font-weight:800;font-family:var(--mono);line-height:1.1;margin-top:6px;}'
    +'.disc-lbl{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);}'
    +'.disc-bar{height:8px;border-radius:99px;background:var(--s3);overflow:hidden;margin:10px 0 4px;}'
    +'.disc-bar>div{height:100%;border-radius:99px;transition:width .5s ease;}'
    +'.disc-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center;}'
    +'.disc-num{background:rgba(255,255,255,.03);border:1px solid var(--border);border-radius:9px;padding:7px 2px;}'
    +'.disc-num b{display:block;font-size:15px;font-family:var(--mono);color:var(--text);}'
    +'.disc-num span{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--text3);}'
    +'.disc-sec{background:linear-gradient(160deg,var(--s2),var(--s1));border:1px solid var(--border2);border-radius:14px;padding:16px;margin:14px 0;}'
    +'.disc-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid var(--border);margin:7px 0;font-size:12.5px;color:var(--text2);}'
    +'.disc-row b{font-family:var(--mono);color:var(--red);white-space:nowrap;}'
    +'.disc-empty{font-size:12.5px;color:var(--text3);margin:8px 0;}'
    +'@media(max-width:560px){.disc-grid{grid-template-columns:1fr;}}'
    +'</style>';

  let html=css;
  html+='<div class="month-hero"><div><div class="mh-title">Discipline Test</div>'
      +'<div class="mh-month">🎯 Rules Follow ya Break?</div>'
      +'<div class="mh-sub">'+r.label+' · '+r.from+' se '+r.today+' tak · <span>data journal se khud aata hai</span></div></div>'
      +'<div class="mh-balance"><div class="mh-bal-lbl">Discipline Score</div>'
      +'<div class="mh-bal-val" style="color:'+scoreColor(overallScore)+'">'+(overallScore===null?'—':overallScore+'%')+'</div>'
      +'<div class="mh-bal-delta" style="color:var(--text2)">'+tot.breaks+' rule break</div></div></div>';

  html+='<div class="disc-toggle">'
    +'<button class="'+(discPeriod==='week'?'on':'')+'" onclick="discSetPeriod(\'week\')">📅 Weekly</button>'
    +'<button class="'+(discPeriod==='month'?'on':'')+'" onclick="discSetPeriod(\'month\')">🗓️ Monthly</button>'
    +'</div>';

  if(!tot.total){
    html+='<div class="disc-sec"><div class="disc-empty">'+r.label+' abhi koi setup journal me nahi likha. '
      +'Setup likho ge to discipline score khud ban jayega — checklist poori tick karo, '
      +'confirmation ke baghair entry mat lo, aur jo setup chhoro wo bhi No Trade likho.</div></div>';
  } else {
    // Bara score + summary cards
    html+='<div class="disc-hero"><div class="disc-score" style="color:'+scoreColor(overallScore)+'">'+overallScore+'%</div>'
      +'<div class="disc-lbl">Discipline Score — '+r.label+'</div>'
      +'<div class="disc-bar" style="max-width:420px;margin:12px auto 4px;"><div style="width:'+overallScore+'%;background:'+scoreColor(overallScore)+';"></div></div>'
      +'<div style="font-size:12px;color:var(--text2);margin-top:8px;">'+tot.total+' setups me se '+(tot.total-tot.breaks)+' rules ke hisab se, '
      +tot.breaks+' rule break'+(worst?' · sab se zyada break: <strong style="color:var(--text)">'+worst.icon+' '+discEsc(worst.name)+'</strong> ('+worst.breaks.length+')':'')+'</div></div>';

    html+='<div class="stats-row">'
      +'<div class="scard gold"><div class="sc-lbl">Checklist Poori</div><div class="sc-val gold">'+(overallCheck===null?'—':overallCheck+'%')+'</div></div>'
      +'<div class="scard red"><div class="sc-lbl">Rule Break</div><div class="sc-val red">'+tot.breaks+'</div></div>'
      +'<div class="scard green"><div class="sc-lbl">No-Trade Setups</div><div class="sc-val green">'+tot.noTrade+'</div></div>'
      +'<div class="scard blue"><div class="sc-lbl">Journal Ke Din</div><div class="sc-val blue">'+journalDays+' / '+r.daysElapsed+'</div></div>'
      +'</div>';

    // Har strategy ka discipline card
    html+='<div class="disc-grid">'+data.map(d=>
      '<div class="disc-card" style="--c:'+d.color+'" onclick="goTo('+d.tab+')" title="Journal kholo">'
      +'<div class="disc-name">'+d.icon+' '+discEsc(d.name)+'</div>'
      +'<div class="disc-big" style="color:'+scoreColor(d.score)+'">'+(d.score===null?'—':d.score+'%')+'</div>'
      +'<div class="disc-lbl">Discipline Score</div>'
      +'<div class="disc-bar"><div style="width:'+(d.score||0)+'%;background:'+scoreColor(d.score)+';"></div></div>'
      +'<div class="disc-nums">'
      +'<div class="disc-num"><b>'+d.total+'</b><span>Setups</span></div>'
      +'<div class="disc-num"><b style="color:'+(d.breaks.length?'var(--red)':'var(--text)')+'">'+d.breaks.length+'</b><span>Rule Break</span></div>'
      +'<div class="disc-num"><b>'+(d.checkPct===null?'—':d.checkPct+'%')+'</b><span>Checklist</span></div>'
      +'</div></div>').join('')+'</div>';

    // Avoid karo
    html+='<div class="disc-sec"><div class="section-title" style="margin:0 0 6px;">🚫 Avoid Karo — Sab Se Zyada Repeat Galti</div>';
    if(!avoid.length) html+='<div class="disc-empty">Is period me koi rule break nahi hua. Aise hi chalte raho. ✅</div>';
    else html+=avoid.map(([k,n])=>'<div class="disc-row"><span>'+discEsc(k)+' ke baghair entry</span><b>'+n+' dafa</b></div>').join('');
    html+='</div>';

    // Rule break list
    html+='<div class="disc-sec"><div class="section-title" style="margin:0 0 6px;">⚠️ Rule Break Wali Entries</div>';
    if(!breakList.length) html+='<div class="disc-empty">Koi entry rules tor kar nahi li gayi.</div>';
    else html+=breakList.map(e=>'<div class="disc-row"><span><strong style="color:var(--text)">'+discEsc(e.date)+'</strong> · '
      +e.strat.icon+' '+discEsc(e.strat.name)+' · miss: '
      +e.items.filter(i=>!i.ok).map(i=>discEsc(i.label)).join(', ')
      +(e.result?' · '+discEsc(e.result):'')+'</span></div>').join('');
    html+='</div>';

    // Notes se galtiyan/seekh
    html+='<div class="disc-sec"><div class="section-title" style="margin:0 0 6px;">📝 Notes Me Likhi Galtiyan / Seekh</div>';
    if(!noteList.length) html+='<div class="disc-empty">Is period ki entries me koi note nahi likha. Setup save karte waqt note likha karo — galti wahi se pakri jati hai.</div>';
    else html+=noteList.map(e=>'<div class="disc-row"><span><strong style="color:var(--text)">'+discEsc(e.date)+'</strong> · '
      +e.strat.icon+' '+discEsc(e.strat.name)+' — '+discEsc(e.notes)+'</span></div>').join('');
    html+='</div>';
  }

  // Seekh note box
  html+='<div class="disc-sec"><div class="section-title" style="margin:0 0 6px;">✍️ '+(discPeriod==='week'?'Is Hafte':'Is Mahine')+' Ki Seekh</div>'
    +'<div class="fg"><label>Galti kahan hui, agle '+(discPeriod==='week'?'hafte':'mahine')+' kya avoid karna hai</label>'
    +'<textarea id="disc-note" rows="3" style="width:100%;box-sizing:border-box;background:var(--s3);border:1px solid var(--border2);border-radius:8px;color:var(--text);padding:10px;font-size:13px;font-family:var(--sans);resize:vertical;" '
    +'placeholder="Maslan: TBS ke baghair entry li, agli dafa confirmation ka wait karunga...">'+discEsc(savedNote)+'</textarea></div>'
    +'<div class="form-actions"><button class="btn btn-gold" onclick="discSaveNote()">Seekh Save Karo</button></div>'
    +'</div>';

  document.getElementById('mainContent').innerHTML=html;
}
