'use strict';
const el=id=>document.getElementById(id);
const {pages,areas,bounds}=window.tovMap;
const actions=['Inquire links','Connect Now','View all films','Wedding archive','Moriah & Dane','Matt & Alisia','Brie & Jeff','Google reviews','Email','Phone','Instagram','Spokane page','Coeur d’Alene page','Review carousel','Highlights link','Homepage link'];
const sources=['Direct or unknown','TOV site','Google','Bing','Instagram','Facebook','The Knot','WeddingWire','Pinterest','YouTube','Other referral'];
const page=()=>+el('page').value;
pages.forEach(([path,name],i)=>{if(path)el('page').add(new Option(name,i));});
el('layout').value=innerWidth<=720?'1':'0';
let rows=[],ready=false,seq=0,parts=[],loaded=-1;
let counts=new Map();
const n=(a,k,c=0)=>counts.get(a*4096+k*512+c)||0;
function lines(id,vals){
 const root=el(id);root.replaceChildren();
 const max=Math.max(1,...vals.map(v=>v[1]));
 for(const [name,count] of vals){
   const line=document.createElement('div');line.className='line';
   const s=document.createElement('span'),b=document.createElement('b'),bar=document.createElement('i');
   s.textContent=name;b.textContent=count.toLocaleString();bar.style.width=(count/max*100)+'%';
   s.append(bar);line.append(s,b);root.append(line);
 }
}
function draw(){
 if(!ready||loaded!==page())return;
 const f=el('frame'),doc=f.contentDocument,stage=el('stage'),map=el('map');
 const width=+el('layout').value?390:1360;
 f.width=width;f.height=500;
 const height=Math.ceil(Math.max(doc.body.scrollHeight,doc.documentElement.scrollHeight));
 f.height=height;
 const area=+el('area').value,kind=+el('kind').value;
 let chosen=parts.find(x=>x.id===area);
 const range=chosen?chosen.el.getBoundingClientRect():{top:0,height};
 const top=Math.max(0,range.top),bottom=top+range.height;
 const w=Math.min(width,Math.max(1,stage.parentElement.clientWidth-42)),scale=w/width;
 stage.style.width=w+'px';stage.style.height=range.height*scale+'px';
 f.style.transform='translateY('+(-top*scale)+'px) scale('+scale+')';
 map.replaceChildren();
 const points=[];
 let max=0,total=0;
 for(const part of parts){
   if(chosen && chosen!==part && !chosen.el.contains(part.el)) continue;
   const b=part.id===14?{left:0,top:0,width,height}:bounds(part);
   const cols=[3,9,10,14].includes(part.id)?12:24;
   if(!b.width||!b.height)continue;
   for(let cell=0;cell<288;cell++){
     const v=n(part.id,kind,cell);
     if(!v)continue;
     const x=b.left+(cell%cols+.5)*b.width/cols;
     const y=b.top+(Math.floor(cell/cols)+.5)*b.height/(288/cols);
     if(y<top||y>=bottom)continue;
     points.push([x,y-top,v,part.name]);total+=v;max=Math.max(max,v);
   }
 }
 // An HTML overlay avoids the mobile canvas height limit on tall galleries.
 for(const [x,y,v,name] of points){
   const strength=Math.sqrt(v/max);
   const radius=Math.max(12,Math.min(52,w/15))*(.6+strength*.55);
   const color=strength>.72?'236,51,22':strength>.36?'254,185,30':'14,190,185';
   const spot=document.createElement('i');
   spot.title=name+' · '+v;
   spot.style.cssText='position:absolute;border-radius:50%;left:'+(x*scale-radius)+'px;top:'+(y*scale-radius)+'px;width:'+radius*2+'px;height:'+radius*2+'px;background:radial-gradient(rgba('+color+',.96),rgba('+color+',.65) 43%,rgba('+color+',0) 72%)';
   map.append(spot);
 }
 el('total').textContent=total.toLocaleString()+(kind?' movement samples':' taps and clicks');
 el('mapNote').textContent=kind?'Mouse movement is sampled up to five times per second. Use Taps & clicks on touchscreens.':max?'Heat shows where visitors clicked or tapped. Hover over a spot for its count.':'No taps or clicks for this view yet. Try another page, period or layout.';
}
function render(){
 counts=new Map(rows.filter(r=>r[0]===+el('layout').value).map(([,a,k,c,v])=>[a*4096+k*512+c,v]));
 el('stats').replaceChildren();
 const cards=parts.filter(x=>x.id>=16);
 const clicks=cards.map(p=>[p.name,n(0,2,page()===0&&p.id<19?p.id-12:p.id)]);
 const others=actions.map((label,i)=>[label,n(0,2,i)]).filter(([label,v],i)=>v>0&&!(i>=4&&i<=6));
 const reach=n(3,2,0);
 const countName=page()===4?'Gallery clicks':page()>4?'Film choices':'Film opens';
 const last=page()<4?['Inquiry in view',reach]:['50% depth',n(3,2,2)];
 for(const [label,value] of [['Page views',n(1,2)],[countName,clicks.reduce((s,v)=>s+v[1],0)],['Inquire clicks',n(0,2,0)+n(0,2,1)],last]){
  const tile=document.createElement('div');tile.className='tile';tile.innerHTML='<small>'+label+'</small><strong>'+value.toLocaleString()+'</strong>';el('stats').append(tile);
 }
 lines('actions',[...others,...clicks].sort((a,b)=>b[1]-a[1]));
 lines('from',sources.map((s,i)=>[s,n(2,2,i)]).sort((a,b)=>b[1]-a[1]));
 lines('depth',[...parts.filter(p=>[1,3,4,5,6,8,9,10,12,7].includes(p.id)).map(p=>[p.name+' in view',p.id===8?reach:n(p.id,3)]),...[25,50,75,95].map((v,i)=>[v+'% depth',n(3,2,i+1)]),['15s visible',n(4,2)],['60s visible',n(4,2,1)]]);
 draw();
}
async function backdrop(id,index){
 const path=pages[index][0];
 const response=await fetch(path,{credentials:'omit',cache:'no-store'});
 if(!response.ok)throw Error();
 const html=await response.text();
 if(id!==seq)return;
 const tpl=document.createElement('template');tpl.innerHTML=html;
 tpl.content.querySelectorAll('script,iframe,#ytModal,link,meta,base,img[height="1"],source,noscript').forEach(x=>x.remove());
 tpl.content.querySelectorAll('img').forEach(x=>x.loading='eager');
 tpl.content.querySelectorAll('video').forEach(x=>{x.removeAttribute('autoplay');x.removeAttribute('src')});
 const form=tpl.content.querySelector('.inquiry-form-wrap'),screen=tpl.content.querySelector('#screen');
 if(form)form.innerHTML='<div class="mask">Inquiry form · Private</div>';
 if(screen)screen.innerHTML='<div class="mask">Embedded video · Player activity excluded</div>';
 const footer=tpl.content.querySelector('footer:not(.collection-footer)');
 if(footer)footer.insertAdjacentHTML('beforeend','<p style="margin:1rem;text-align:center;font:14px sans-serif">Privacy &amp; analytics choices</p>');
 const f=el('frame');
 f.width=+el('layout').value?390:1360;
 const css='body{margin:0}html{overflow:hidden}.nav{position:absolute;background:#222;mix-blend-mode:normal}.nav.solid{background:#faf7f2}.reveal{opacity:1!important;transform:none!important;transition:none!important}*{animation:none!important}.mask{display:grid;place-items:center;min-height:145px;color:#fff;background:#35473e;font:16px system-ui;text-align:center}.inquiry-form-wrap{min-height:0!important}';
 f.onload=async()=>{
   const doc=f.contentDocument;
   await doc.fonts.ready;
   if(id!==seq||!doc.querySelector('footer'))return;
   parts=areas(doc);loaded=index;ready=true;
   el('area').replaceChildren(new Option('Entire page','-1'));
   for(const p of parts.filter(p=>p.id!==14&&p.id<16).sort((a,b)=>a.el.getBoundingClientRect().top-b.el.getBoundingClientRect().top))el('area').add(new Option(p.name,p.id));
   for(const c of parts.filter(p=>p.id>=16))el('area').add(new Option('↳ '+c.name,c.id));
   stageVisible(true);render();
 };
 f.srcdoc='<!doctype html><html><head><base href="'+location.origin+path+'"><link rel="stylesheet" href="/styles.css">'+(index>=4?'<link rel="stylesheet" href="/weddings.css">':'')+'<style>'+css+'</style></head><body class="'+(index>=4?'wedding-page':'')+'">'+tpl.innerHTML+'</body></html>';
}
function stageVisible(on){
 el('stage').style.visibility=on?'visible':'hidden';el('area').disabled=!on;
 if(!on){el('stage').style.height='1px';el('total').textContent='Loading layout…';el('mapNote').textContent='';}
}
function clearInbox(){
 el('requests').replaceChildren();el('inbox').hidden=true;
}
async function loadInbox(id){
 const labels={home:'Homepage',films:'Highlights',spokane:'Spokane',cda:'Coeur d’Alene'};
 const {data,error}=await tovAuth.from('tov_inquiries')
    .select('id,name,email,venue,wedding_date,received_at,website_page')
    .not('website_page','is',null).order('received_at',{ascending:false}).limit(100);
 if(id!==seq)return;
 const root=el('requests');root.replaceChildren();el('inbox').hidden=false;
 if(error||!Array.isArray(data)){el('inbox-title').textContent='Couldn’t load inquiries. Refresh to retry.';return;}
 el('inbox-title').textContent='Website inquiries · '+(data.length===100?'100+':data.length);
 if(!data.length)root.textContent='No website submissions yet.';
 for(const row of data){
   const card=document.createElement('article');
   function add(tag,value){const node=document.createElement(tag);node.textContent=value;card.append(node);return node;}
   const date=row.wedding_date?new Date(row.wedding_date+'T12:00:00Z').toLocaleDateString('en-US',{dateStyle:'medium',timeZone:'UTC'}):'Date flexible';
   const stamp=new Date(row.received_at).toLocaleString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'medium',timeStyle:'short'});
   add('b',row.name+' · '+date);
   if(row.venue)add('p',row.venue);
   add('a',row.email).href='mailto:'+encodeURIComponent(row.email).replace('%40','@')+'?subject=Wedding%20availability';
   add('p',labels[row.website_page]+' · '+stamp+' PT · #'+row.id).className='note';
   root.append(card);
 }
}
async function refresh(){
 const id=++seq,index=page();clearInbox();
 if(index!==loaded){ready=false;parts=[];stageVisible(false);rows=[];render();}
 el('msg').textContent='Loading activity…';
 try{
   const member=await window.studioReady;
   if(!member)return;
   if(member.role!=='owner'){el('report').hidden=true;el('msg').textContent='This report is for the TOV owner only.';return;}
   if(id!==seq)return;
   loadInbox(id).catch(()=>{if(id===seq){el('inbox').hidden=false;el('inbox-title').textContent='Couldn’t load inquiries. Refresh to retry.';}});
   const {data,error}=await tovAuth.rpc('tov_page_report',{days:+el('days').value,page_id:index});
   if(id!==seq)return;
   if(error||!Array.isArray(data))throw Error();
   rows=data;el('report').hidden=false;
   el('msg').textContent=pages[index][1]+' · '+(rows.length?'Updated '+new Date().toLocaleString():'No activity recorded for this period yet.');
   render();if(!ready)backdrop(id,index).catch(()=>{if(id===seq){el('total').textContent='Layout unavailable. Refresh to retry.';}});
 }catch{if(id===seq){el('report').hidden=true;el('msg').textContent='Unable to load the report. Refresh to try again.';}}
}
addEventListener('pagehide',()=>{seq++;clearInbox();});
addEventListener('pageshow',e=>{if(e.persisted)refresh();});
function toggleInbox(){
 el('inbox').open=location.hash==='#inbox';
 window.scrollTo(0,0);
}
toggleInbox();window.addEventListener('hashchange',toggleInbox);
el('inbox').addEventListener('toggle',()=>{
 const hash=el('inbox').open?'#inbox':'';
 if(location.hash!==hash){history.replaceState(null,'',location.pathname+hash);window.dispatchEvent(new Event('hashchange'));}
});
function refreshInbox(){if(!document.hidden&&!el('inbox').hidden)loadInbox(seq).catch(()=>{});}
setInterval(refreshInbox,30000);window.addEventListener('focus',refreshInbox);
document.addEventListener('visibilitychange',refreshInbox);
el('reload').onclick=refresh;el('page').onchange=el('days').onchange=refresh;el('layout').onchange=render;
el('area').onchange=el('kind').onchange=draw;addEventListener('resize',draw);
tovAuth.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){seq++;clearInbox();rows=[];el('report').hidden=true;location.replace('/studio/');}});
refresh();
