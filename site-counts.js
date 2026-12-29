/* Public pages only. No visitor IDs or event stream. 288 tiles per section. Stack them vertically in Films.
   Bins: [section, measure (click / move / total / reach), tile or counter, count]. */
(() => {
  'use strict';
  const pages=[["/","Homepage"],["/films.html","Highlights"],["/spokane-wedding-videographer.html","Spokane"],["/coeur-dalene-wedding-videographer.html","Coeur d’Alene"],["/weddings/","Wedding archive"],["/weddings/alexa-jacob/","Alexa & Jacob"],["/weddings/alina-justin/","Alina & Justin"],["/weddings/allie-alan/","Allie & Alan"],["/weddings/anna-spencer/","Anna & Spencer"],["/weddings/brianna-caleb/","Brianna & Caleb"],["/weddings/brie-jeff/","Brie & Jeff"],["/weddings/christiana-lawrence/","Christiana & Lawrence"],["/weddings/gabby-rob/","Gabby & Rob"],["/weddings/gina-spencer/","Gina & Spencer"],["/weddings/gretchen-dan/","Gretchen & Dan"],["/weddings/ia-jared/","Ia & Jared"],["/weddings/katharine-theo/","Katharine & Theo"],["/weddings/kelsie-davidson/","Kelsie & Davidson"],["/weddings/krysta-dylan/","Krysta & Dylan"],["/weddings/kylie-seth/","Kylie & Seth"],["/weddings/matt-alisia/","Matt & Alisia"],["/weddings/moriah-dane/","Moriah & Dane"],["/weddings/rachel-ryan/","Rachel & Ryan"],["/weddings/reanna-brandon/","Reanna & Brandon"],["/weddings/violet-devin/","Violet & Devin"],["/weddings/kyle-danielle/","Kyle & Danielle"]];
  // Never reorder existing IDs. Gallery entries are maintained by build_weddings.py. Server limit is 256 pages.
  const rules=[
    ['Navigation','.nav'],['Hero','.hero,.page-header,.collection-header,.archive-header'],
    ['Introduction','.intro'],['Films','#films,.films-grid,.archive-grid,.film-collection'],
    ['About','#about'],['Reviews','#reviews'],['Experience','#experience'],['Footer','footer'],
    ['Inquiry','#inquire'],['Coverage & pricing','.page-copy:not(.faq)'],['FAQ','#faq'],
    ['Service areas','.location-links'],['Film player','.cinema'],['Archive controls','.archive-controls'],
    ['Page margins','body']
  ];
  const pathId=path=>pages.findIndex(([p])=>p===path.replace(/index\.html$/,'').replace(/^\/(films|spokane-wedding-videographer|coeur-dalene-wedding-videographer)$/,'/$1.html'));
  function areas(doc){
    const list=rules.map(([name,selector],id)=>({id,name,el:doc.querySelector(selector)}));
    if(doc.querySelector('.collection-header')){list[1].name='Wedding details';list[3].name='Film choices';}
    if(doc.querySelector('.archive-header')){list[1].name='Archive heading';list[3].name='Wedding galleries';}
    if(doc.querySelector('.page-header'))list[1].name='Highlights heading';
    const cards=[...doc.querySelectorAll('.film[data-yt],.archive-item,.film-choice')];
    cards.forEach((el,j)=>{
      const card=el.querySelector('.wedding-card');
      const id=16+(card?pathId(card.pathname):j);
      if(id<16||id>63)return;
      const name=el.querySelector('h3,h2,.film-title')?.textContent.trim()||'Film '+(j+1);
      list.push({el,id,name});
    });
    return list.filter(x=>x.el);
  }
  function bounds(item){
    const box=item.el.getBoundingClientRect();
    if(item.id===8){
      const form=item.el.querySelector('.inquiry-form-wrap');
      if(form)return {left:box.left,top:box.top,width:box.width,height:Math.max(1,form.getBoundingClientRect().top-box.top)};
    }
    if(item.id===14)return {left:0,top:-scrollY,width:document.documentElement.clientWidth,height:document.documentElement.scrollHeight};
    return box;
  }
  if(location.pathname==='/studio/heatmap.html'){
    window.tovMap={pages,areas,bounds};return;
  }
  const page_id=pathId(location.pathname);
  if(window.top!==window||page_id<0||window.tovCountsLoaded)return;
  window.tovCountsLoaded=true;
  const footer=document.querySelector('footer');
  if(!footer)return;
  footer.insertAdjacentHTML(footer.classList.contains('collection-footer')?'afterend':'beforeend',`<details id="site-privacy" style="max-width:38rem;margin:1rem auto;font:14px/1.55 var(--sans);padding:0 1rem">
  <summary style="cursor:pointer;text-decoration:underline;text-underline-offset:3px">Privacy &amp; analytics choices</summary>
  <p style="margin:12px 0">To see what helps couples find our films, our public site sends grouped counts of clicks, taps, mouse movement by area, sections seen, scroll depth, time visible, broad referral source, page and screen layout to our Supabase service. We keep daily counts for up to 90 days of active collection. No session replay, cross-site IDs, typed text, search terms, form data or exact referral URLs are included. As with other web requests, service providers may process network information such as IP addresses in operational logs.</p>
  <p>This choice applies to analytics across our public site on this browser. It does not control embedded services such as HoneyBook or YouTube. We honor Global Privacy Control and Do Not Track.</p>
  <button id="counts-choice" type="button" style="margin:12px 0;padding:10px 15px;cursor:pointer" hidden></button>
  <p id="counts-state" role="status"></p>
</details>`);
  const key = 'tov-analytics-off', btn = document.getElementById('counts-choice');
  const state = document.getElementById('counts-state');
  const restricted = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack].some(x => x === '1' || x === 'yes');
  const off = () => { try {return localStorage.getItem(key) === '1';} catch {return false;} };
  let disabled = off() || restricted();
  function describe() {
    state.textContent = restricted() ? 'Off by browser preference.' :
      disabled ? 'Site analytics are off.' : 'Site analytics are on.';
    btn.hidden = restricted();
    btn.textContent = disabled ? 'Allow site analytics' : 'Turn off site analytics';
  }
  describe();
  const queues = [new Map(),new Map()];
  const layout = () => matchMedia('(max-width:720px)').matches ? 1 : 0;
  const initial = layout();
  const sections=areas(document);
  const lookup=new Map(sections.map(item=>[item.el,item]));
  const inquiry = document.getElementById('inquire');
  const once = new Set();
  const blocked = '.inquiry-form-wrap, #screen, .yt-modal, #site-privacy, [contenteditable], input, select, textarea, iframe, form, a[href="/studio/"]';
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
      fetch('https://kxsuzgpnvtepsyhkezin.supabase.co/rest/v1/rpc/tov_page_count',{
        method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{'Content-Type':'application/json',apikey:'sb_publishable_zaGdbtHtVWyqYKcqACaRBQ_5oevEq_y'},
        body:JSON.stringify({layout,bins,page_id})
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
  const targets=['a[href$="#inquire"]','.experience .btn','.films-link','a[href$="weddings/"]',
    '[data-yt="v3-MCgglKNg"]','[data-yt="Kic7gRvoORU"]','[data-yt="DD-6arIteLc"]',
    '.reviews-google-link','a[href^="mailto:"]','a[href^="tel:"]','a[href*="instagram.com"]',
    'a[href*="spokane-wedding"]','a[href*="coeur-dalene-wedding"]','.carousel-arrow,.carousel-dots','a[href$="films.html"]','.wordmark'];
  function point(e,kind){
    if(disabled || !e.isTrusted || !(e.target instanceof Element) || e.target.closest(blocked))return;
    let target=e.target;
    while(target&&!lookup.has(target))target=target.parentElement;
    const item=lookup.get(target);if(!item)return;
    const area=item.id;
    if(kind===0){
      const action=area>=16 ? (page_id===0 && area<19 ? area-12 : area) : e.target.closest('.experience .btn') ? 1 : targets.findIndex(s=>e.target.closest(s));
      if(action>=0) add(0,2,action,layout());
      if(!e.detail || e.type==='keydown') return;
    }
    let b=bounds(item);
    if(area===8&&e.clientY>=b.top+b.height)return;
    const cols=[3,9,10,14].includes(area)?12:24,rows=288/cols;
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
    sections.forEach(({el,id})=>{if(id!==14 && el.getClientRects().length && inView(el))add(id,3);});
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
    if(seconds===5 || seconds%15===0)flush();
  },5000);
  visit();
})();
