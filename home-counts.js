/* Homepage only. No IDs or event stream. 288 tiles per section. Stack them vertically in Films.
   Bins: [section, measure (click / move / total / reach), tile or counter, count]. */
(() => {
  'use strict';
  if (window.top !== window || !['/','/index.html'].includes(location.pathname)) return;
  const key = 'tov-analytics-off', btn = document.getElementById('counts-choice');
  const state = document.getElementById('counts-state');
  const restricted = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack].some(x => x === '1' || x === 'yes');
  const off = () => { try {return localStorage.getItem(key) === '1';} catch {return false;} };
  let disabled = off() || restricted();
  function describe() {
    state.textContent = restricted() ? 'Off by browser preference.' :
      disabled ? 'Homepage analytics are off.' : 'Homepage analytics are on.';
    btn.hidden = restricted();
    btn.textContent = disabled ? 'Allow homepage analytics' : 'Turn off homepage analytics';
  }
  describe();
  const queues = [new Map(),new Map()];
  const layout = () => matchMedia('(max-width:720px)').matches ? 1 : 0;
  const initial = layout();
  const sections = ['#nav','.hero','.intro','#films','#about','#reviews','#experience','footer'].map(q=>document.querySelector(q));
  const inquiry = document.getElementById('inquire');
  const once = new Set();
  const blocked = '#inquire, .yt-modal, #site-privacy, [contenteditable], input, select, textarea, iframe, form, a[href="/studio/"]';
  function add(area,kind,cell=0,mode=initial) {
    if (disabled || document.hidden) return;
    const id = area*4096 + kind*512 + cell;
    if (kind===3 || (kind===2 && area!==0)) {
      if (once.has(id)) return;
      once.add(id);
    }
    const q=queues[mode];
    q.set(id, Math.min(kind===1 ? 80 : 12, (q.get(id)||0)+1));
    if (q.size>=90) flush();
  }
  let sent=0;
  function flush() {
    if (disabled || restricted() || off()) {queues.forEach(q=>q.clear());return;}
    queues.forEach((q,layout)=>{
      if (!q.size || sent>=80) return;
      const bins=[];
      for(const id of [...q.keys()].sort((a,b)=>a-b))
        bins.push(id>>12,(id>>9)&7,id&511,q.get(id));
      q.clear();sent++;
      fetch('https://kxsuzgpnvtepsyhkezin.supabase.co/rest/v1/rpc/tov_home_count',{
        method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{'Content-Type':'application/json',apikey:'sb_publishable_zaGdbtHtVWyqYKcqACaRBQ_5oevEq_y'},
        body:JSON.stringify({layout,bins})
      }).catch(()=>{});
    });
  }
  btn.onclick=()=>{
    disabled=!disabled;
    queues.forEach(q=>q.clear());describe();
    try {if(disabled)localStorage.setItem(key,'1');else localStorage.removeItem(key);}
    catch {state.textContent += ' This choice applies to the current page only.';}
    if(!disabled) visit();
  };
  window.addEventListener('storage',e=>{
    if(e.key!==key && e.key!==null)return;
    disabled=off()||restricted();queues.forEach(q=>q.clear());describe();
    if(!disabled) visit();
  });
  const targets=['a[href="#inquire"]','.experience .btn','.films-link','a[href="/weddings/"]',
    '[data-yt="v3-MCgglKNg"]','[data-yt="Kic7gRvoORU"]','[data-yt="DD-6arIteLc"]',
    '.reviews-google-link','a[href^="mailto:"]','a[href^="tel:"]','a[href*="instagram.com"]',
    'a[href*="spokane-wedding"]','a[href*="coeur-dalene-wedding"]','.carousel-arrow,.carousel-dots'];
  function point(e,kind){
    if(disabled || !e.isTrusted || !(e.target instanceof Element) || e.target.closest(blocked))return;
    const area=sections.findIndex(el=>el && el.contains(e.target));
    if(area<0)return;
    if(kind===0){
      const action=e.target.closest('.experience .btn') ? 1 : targets.findIndex(s=>e.target.closest(s));
      if(action>=0) add(0,2,action,layout());
      if(!e.detail || e.type==='keydown') return;
    }
    const b=sections[area].getBoundingClientRect();
    const cols=area===3?12:24,rows=288/cols;
    const x=Math.floor((e.clientX-b.left)*cols/b.width),y=Math.floor((e.clientY-b.top)*rows/b.height);
    if(x>=0 && x<cols && y>=0 && y<rows)add(area,kind,y*cols+x,layout());
  }
  let last=0;
  document.addEventListener('pointermove',e=>{
    if(disabled || e.pointerType!=='mouse' || e.timeStamp-last<200)return;
    last=e.timeStamp;point(e,1);
  },{capture:true,passive:true});
  document.addEventListener('click',e=>point(e,0),{capture:true,passive:true});
  document.addEventListener('keydown',e=>{
    if(!disabled && e.target.matches?.('.film[data-yt]') && !e.repeat && ['Enter',' '].includes(e.key)) point(e,0);
  },true);
  function source(){
    if(!document.referrer)return 0;
    try {
      const h=new URL(document.referrer).hostname;
      const hosts=['takeonevisuals.com','google.com','bing.com','instagram.com','facebook.com','theknot.com','weddingwire.com','pinterest.com','youtube.com'];
      const n=hosts.findIndex(s=>h===s||h.endsWith('.'+s));
      return n<0 ? 10 : n+1;
    }catch{return 10;}
  }
  let started=false,pending=false,seconds=0;
  function progress(){
    pending=false;
    if(disabled || document.hidden || !started)return;
    const inView=el=>{
      const b=el.getBoundingClientRect();
      return Math.min(b.bottom,innerHeight)-Math.max(0,b.top)>=Math.min(100,b.height/2);
    };
    sections.forEach((el,i)=>{if(el && inView(el))add(i,3);});
    if(inquiry && inView(inquiry))add(3,2,0);
    const pct=(scrollY+innerHeight)/document.documentElement.scrollHeight;
    [0.25,0.5,0.75,0.95].forEach((p,i)=>{if(pct>=p)add(3,2,i+1);});
  }
  function schedule(){if(!disabled&&!pending){pending=true;requestAnimationFrame(progress);}}
  function visit(){
    if(disabled || document.hidden || started)return;
    started=true;add(1,2,0);add(2,2,source());progress();
  }
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else{visit();schedule();}});
  setInterval(()=>{
    if(disabled || document.hidden || !started)return;
    seconds+=5;
    if(seconds===15 || seconds===60)add(4,2,seconds===15?0:1);
    if(seconds%15===0)flush();
  },5000);
  visit();
})();
