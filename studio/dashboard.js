(async()=>{
 const member=await window.studioReady;
 if(!member)return;
 const $=id=>document.getElementById(id);
 const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
 const link=(text,url)=>{
   try{
     const u=new URL(url);
     if(u.protocol!=='https:'||!['chatgpt.com','mail.google.com','pros.weddingpro.com','www.instagram.com','www.whitebarnranchidaho.com','www.bellegardens.com','drive.google.com','takeonevisuals.com'].includes(u.hostname))return null;
     const a=make('a',text+' ↗');a.href=u.href;a.rel='noreferrer';if(u.origin!==location.origin)a.target='_blank';return a;
   }catch{return null;}
 };
 let data,revision=0,busy=false;
 function stats(root,pairs){
   root.replaceChildren();
   for(const [name,value] of pairs){const box=make('div','');box.append(make('small',name),make('strong',value));root.append(box);}
 }
 const inputs=[['Package cost ($)',2900],['Weddings',10],['Extra cost per wedding ($)',0],['Hours solo',12],['Hours with help',3],['Value per hour ($)',50]];
 const fields=inputs.map(([text,value],i)=>{
   const label=make('label',text),field=document.createElement('input');
   field.type='number';field.min=i===1?1:0;field.step=i===1?1:'any';field.value=value;
   label.append(field);$('inputs').append(label);return field;
 });
 const money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
 function compute(){
   const [price,count,extra,solo,withHelp,rate]=fields.map(f=>Math.max(0,Number(f.value)||0));
   const jobs=Math.max(1,Math.floor(count)),unit=price/jobs+extra,h=solo-withHelp;
   stats($('results'),[['Per wedding',money(unit)],['Total hours saved',(h*jobs).toFixed(1)],['Per hour saved',h>0?money(unit/h):'—']]);
   $('summary').textContent=h<=0?'This estimate does not free up any time.':rate?'To break even, you need to save '+(unit/rate).toFixed(1)+' hours per wedding. This estimate saves '+h.toFixed(1)+'.':'Enter a value per hour to estimate the break-even point.';
 }
 function restore(values){fields.forEach((f,i)=>f.value=values?.inputs?.[i]??inputs[i][1]);compute();return true;}
 const costs=await studioState.open('costs',null,restore);
 restore(costs.value);
 function edit(){compute();costs.save({inputs:fields.map(f=>f.value)});}
 $('inputs').oninput=edit;
 $('reset').onclick=()=>{restore(null);edit();};
 function show(){
   const keys=Object.keys(data.sections);
   let tab='';try{tab=decodeURIComponent(location.hash.slice(1));}catch{}
   const name=[...keys,'Costs'].includes(tab)?tab:keys[0];
   document.querySelector('article').hidden=name!=='Steps';
   $('costs').hidden=name!=='Costs';
   for(const button of $('tabs').children)button.setAttribute('aria-pressed',String(button.textContent===name));
   $('list').replaceChildren();
   for(const [title,body,url,chart] of data.sections[name]||[]){
     const card=make('div','');card.append(make('b',title),make('p',body));
     if(Array.isArray(chart))for(const [label,n] of chart){
       const row=make('p',''),meter=make('meter','');row.className='bar';
       meter.max=chart.reduce((sum,p)=>sum+p[1],0)||1;meter.value=n;meter.setAttribute('aria-label',label);
       row.append(make('span',label),meter,make('span',n));card.append(row);
     }
     const a=link('Open source',url);if(a)card.append(a);$('list').append(card);
   }
 }
 function paint(){
   $('dashboard').hidden=false;
   stats($('stats'),data.metrics);
   for(const k of ['badge','question','detail','recipient'])$(k).textContent=data[k]||'';
   $('copy').hidden=!data.reply;$('answer').textContent='';
   $('tabs').replaceChildren();
   for(const name of [...Object.keys(data.sections),'Costs']){
     const button=make('button',name);button.onclick=()=>{location.hash=encodeURIComponent(name);};$('tabs').append(button);
   }
   $('review').replaceChildren();
   for(const f of data.phoneReview?.films||[]){const a=link(f.name,f.url);if(a)$('review').append(a);}
   show();
 }
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(data.reply);$('answer').textContent='Copied for ChatGPT.';}catch{$('answer').textContent=data.reply;}};
 async function refresh(){
   if(busy||document.hidden)return;
   busy=true;
   try{
     const [{data:record,error},inbox]=await Promise.all([
       tovAuth.from('tov_workspace_state').select('revision,payload').eq('tool','dashboard').single(),
       tovAuth.from('tov_inquiries').select('id',{count:'exact',head:true}).not('website_page','is',null)
     ]);
     if(error||!record)throw Error();
     if(record.revision!==revision){data=record.payload;paint();revision=record.revision;}
     $('status').textContent='Reviewed '+data.asof+' · Updated '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
     $('inquiries').textContent='Website inquiries'+(inbox.count==null?'':' · '+inbox.count)+' →';
   }catch{$('status').textContent='Couldn’t refresh the dashboard. Check your connection and try again.';}
   finally{busy=false;}
 }
 $('reload').onclick=refresh;
 window.addEventListener('hashchange',()=>{if(data)show();});
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
 setInterval(refresh,30000);refresh();
})();
