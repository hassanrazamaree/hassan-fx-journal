/* HassanFX animations: stagger fade-up, count-up, bars, graph draw, ring.
   Sirf dikhawa hai — data/functionality ko haath nahi lagata. */
(function(){
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced) return;
  var CARD_SEL = '.nx-hero,.nx-kpi,.nx-card,.nx-panel,.dx-banner,.dx-score-card,.dx-mini,.dx-strat,.dx-panel,.dx-bottom,.section-title,.nx-backbar';
  var seen = new WeakSet();

  function countUp(el){
    var txt = (el.textContent||'').trim();
    var m = txt.match(/^(-?[\d,]+(?:\.\d+)?)(%|)$/);
    if(!m) return;
    var target = parseFloat(m[1].replace(/,/g,''));
    if(!isFinite(target) || target===0) return;
    var suffix = m[2]||'', dec = (m[1].split('.')[1]||'').length;
    var dur = 900, start = null;
    function step(ts){
      if(!start) start = ts;
      var p = Math.min(1,(ts-start)/dur);
      var eased = 1-Math.pow(1-p,3);
      var val = target*eased;
      el.textContent = (dec? val.toFixed(dec) : Math.round(val).toLocaleString('en-US')) + suffix;
      if(p<1 && el.isConnected) requestAnimationFrame(step);
      else el.textContent = txt;
    }
    requestAnimationFrame(step);
  }

  function animateBars(root){
    root.querySelectorAll('.nx-bar>div,.nx-prog-bar>div').forEach(function(bar){
      if(seen.has(bar)) return; seen.add(bar);
      var w = bar.style.width;
      if(!w || w==='0%') return;
      bar.style.width = '0%';
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ bar.style.width = w; }); });
    });
  }

  function drawGraphs(root){
    root.querySelectorAll('svg polyline, .nx-hero-art path[stroke]').forEach(function(line){
      if(seen.has(line)) return; seen.add(line);
      try{
        var len = line.getTotalLength();
        if(!len || !isFinite(len)) return;
        line.style.strokeDasharray = len;
        line.style.strokeDashoffset = len;
        line.classList.add('anim-draw');
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ line.style.strokeDashoffset = '0'; }); });
        setTimeout(function(){ line.style.strokeDasharray='none'; line.style.strokeDashoffset='0'; }, 1600);
      }catch(e){}
    });
  }

  function animateRing(root){
    root.querySelectorAll('.dx-ring-wrap circle').forEach(function(c){
      if(seen.has(c)) return; seen.add(c);
      var off = c.getAttribute('stroke-dashoffset');
      var arr = c.getAttribute('stroke-dasharray');
      if(off===null || !arr) return;
      var full = parseFloat(arr);
      if(!isFinite(full)) return;
      c.style.strokeDashoffset = full;
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.style.strokeDashoffset = off; }); });
    });
  }

  var timer = null;
  function process(){
    var cards = [];
    document.querySelectorAll(CARD_SEL).forEach(function(el){
      if(seen.has(el)) return;
      seen.add(el); cards.push(el);
    });
    cards.slice(0,40).forEach(function(el,i){
      el.style.animationDelay = Math.min(i*55, 550)+'ms';
      el.classList.add('anim-in');
      setTimeout(function(){ el.classList.remove('anim-in'); el.style.animationDelay=''; }, 1300);
    });
    document.querySelectorAll('.nx-kpi .v,.nx-wr,.nx-chip b,.dx-ring-txt b').forEach(function(el){
      if(seen.has(el)) return; seen.add(el); countUp(el);
    });
    animateBars(document);
    drawGraphs(document);
    animateRing(document);
  }
  function schedule(){ clearTimeout(timer); timer = setTimeout(process, 60); }

  var obs = new MutationObserver(schedule);
  function start(){
    obs.observe(document.body,{childList:true,subtree:true});
    process();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
