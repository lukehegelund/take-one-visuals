'use strict';
const el=id=>document.getElementById(id);
const areas=['Navigation','Hero','Introduction','Films','About','Reviews','Experience','Footer'];
const selectors=['#nav','.hero','.intro','#films','#about','#reviews','#experience','footer'];
const actions=['Inquire links','Connect Now','View all films','Films in navigation','Moriah & Dane','Matt & Alisia','Brie & Jeff','Google reviews','Email','Phone','Instagram','Spokane page','Coeur d’Alene page','Review carousel'];
const sources=['Direct or unknown','TOV site','Google','Bing','Instagram','Facebook','The Knot','WeddingWire','Pinterest','YouTube','Other referral'];
areas.forEach((a,i)=>el('area').add(new Option(a,i)));el('area').value=3;
let rows=[],ready=false,seq=0;
const n=(a,k,c=0)=>rows.find(t=>t[0]===+el('layout').value&&t[1]===a&&t[2]===k&&t[3]===c)?.[4]||0;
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
 const area=+el('area').value,kind=+el('kind').value,mobile=+el('layout').value;
 const bins=Array.from({length:288},(_,i)=>n(area,kind,i)),max=Math.max(0,...bins);
 el('total').textContent=bins.reduce((s,x)=>s+x,0).toLocaleString()+(kind?' movement samples':' taps and clicks');
 el('mapNote').textContent=kind?'A mouse is sampled at most five times a second while it moves. Phones usually have no mouse.':max?'Each tile counts clicks and taps. See Actions for exact link totals.':'No recorded taps or clicks for this selection yet.';
 if(!ready)return;
 const f=el('frame'),doc=f.contentDocument;
 const width=mobile?390:1360;
 f.width=width; f.height=mobile?844:880;
 const r=doc.querySelector(selectors[area]).getBoundingClientRect();
 const stage=el('stage'),w=Math.min(width,stage.parentElement.clientWidth-42),scale=w/width,h=r.height*scale;
 if(!w||h<=0)return;
 stage.style.width=w+'px';stage.style.height=h+'px';
 f.height=Math.ceil(r.bottom+4);f.style.transform='translateY('+(-r.top*scale)+'px) scale('+scale+')';
 const canvas=el('map');canvas.width=Math.round(w*2);canvas.height=Math.round(h*2);
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const cols=area===3?12:24;
 bins.forEach((v,j)=>{
   if(!v)return;
   const strength=Math.sqrt(v/max),x=(j%cols+.5)*w/cols,y=(Math.floor(j/cols)+.5)*h/(288/cols);
   const radius=Math.max(8,Math.min(48,w/18))*(.6+strength*.55);
   const g=ctx.createRadialGradient(x,y,0,x,y,radius);
   const color=strength>.72?'236,51,22':strength>.36?'254,185,30':'14,190,185';
   g.addColorStop(0,'rgba('+color+',.98)');g.addColorStop(.5,'rgba('+color+',.62)');g.addColorStop(1,'rgba('+color+',0)');
   ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
 });
}
function render(){
 el('stats').replaceChildren();
 const counts=actions.map((a,i)=>[a,n(0,2,i)]);
 for(const [label,value] of [['Page views',n(1,2)],['Film opens',counts.slice(4,7).reduce((s,v)=>s+v[1],0)],['Inquire clicks',counts[0][1]+counts[1][1]],['Inquiry in view',n(3,2)]]){
  let d=document.createElement('div');d.className='tile';d.innerHTML='<small>'+label+'</small><strong>'+value.toLocaleString()+'</strong>';el('stats').append(d);
 }
 lines('actions',counts.sort((a,b)=>b[1]-a[1]));
 lines('from',sources.map((s,i)=>[s,n(2,2,i)]).sort((a,b)=>b[1]-a[1]));
 lines('depth',[['Films in view',n(3,3)],['Reviews in view',n(5,3)],['Inquiry in view',n(3,2)],...[25,50,75,95].map((v,i)=>[v+'% depth',n(3,2,i+1)]),['15s visible',n(4,2)],['60s visible',n(4,2,1)]]);
 draw();
}
async function backdrop(){
 // Copy the public layout only. No active players, forms, scripts or visitor tracker.
 const response=await fetch('/index.html',{credentials:'omit'});
 if(!response.ok)throw Error();
 const tpl=document.createElement('template');tpl.innerHTML=await response.text();
 tpl.content.querySelectorAll('script,iframe,#inquire,#ytModal,link,meta,base,img[height="1"],source').forEach(x=>x.remove());
 tpl.content.querySelectorAll('img').forEach(x=>x.loading='eager');
 const f=el('frame');
 f.onload=async()=>{await f.contentDocument.fonts.ready;ready=true;draw();};
 f.srcdoc='<!doctype html><base href="/"><link rel="stylesheet" href="/styles.css"><style>body{margin:0}#nav{position:relative;background:#222;mix-blend-mode:normal}.reveal{opacity:1!important;transform:none!important;transition:none!important}*{animation:none!important}</style>'+tpl.innerHTML;
}
async function refresh(){
 const id=++seq;
 try{
   const member=await tovMembership();
   if(!member){location.replace('/studio/?next=/studio/heatmap.html');return;}
   if(member.role!=='owner'){el('report').hidden=true;el('msg').textContent='This report is for the TOV owner only.';return;}
   const {data,error}=await tovAuth.rpc('tov_home_report',{days:+el('days').value});
   if(id!==seq)return;
   if(error||!Array.isArray(data))throw Error();
   rows=data;el('report').hidden=false;
   el('msg').textContent=rows.length?'Updated '+new Date().toLocaleString():'No activity recorded for this period yet.';
   render();if(!ready)backdrop().catch(()=>el('mapNote').textContent='Layout unavailable. Refresh to retry.');
 }catch{el('report').hidden=true;el('msg').textContent='Unable to load the report. Refresh to try again.';}
}
el('reload').onclick=refresh;el('days').onchange=refresh;el('layout').onchange=render;
el('area').onchange=el('kind').onchange=draw;addEventListener('resize',draw);
tovAuth.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){rows=[];el('report').hidden=true;location.replace('/studio/');}});
refresh();
