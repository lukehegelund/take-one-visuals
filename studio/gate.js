/* Navigation only. Database policies independently enforce membership and row ownership. */
window.studioReady=(async()=>{
 const page=document.documentElement,allowed=page.dataset.tovRoles.split(',');
 const reveal=()=>page.classList.remove('tov-checking');
 try{
   const member=await tovMembership();
   if(!member||!allowed.includes(member.role)){
     let next=location.pathname;
     if(next==='/studio/heatmap.html'&&location.hash==='#inbox')next+='#inbox';
     location.replace('/studio/?next='+encodeURIComponent(next));return null;
   }
   const bar=document.createElement('nav');bar.className='tov-nav';bar.setAttribute('aria-label','TOV tools');
   const brand=document.createElement('a');brand.className='tov-brand';brand.href='/studio/';brand.textContent='TAKE ONE VISUALS';bar.append(brand);
   const tabs=document.createElement('div');tabs.className='tov-tabs';bar.append(tabs);
   for(const [label,path,roles] of window.studioTools){
     if(!roles.includes(member.role))continue;
     const link=document.createElement('a');link.href=path;link.textContent=label;tabs.append(link);
   }
   function highlight(){
     let active=location.pathname;
     if(active==='/studio/heatmap.html'&&location.hash==='#inbox')active+='#inbox';
     for(const link of tabs.children){
       if(link.getAttribute('href')===active)link.setAttribute('aria-current','page');
       else link.removeAttribute('aria-current');
     }
   }
   highlight();window.addEventListener('hashchange',highlight);
   if(!allowed.includes('couple')&&member.role!=='owner')try{localStorage.setItem('tov-last-workspace',location.pathname);}catch{}
   const info=document.createElement('button');info.id='studio-state';info.textContent='Connecting…';
   info.hidden=location.pathname.includes('heatmap');info.disabled=true;info.onclick=studioState.retry;bar.append(info);
   const logout=document.createElement('button');logout.className='tov-account';logout.textContent='Log out';
   logout.onclick=async()=>{
     if(studioState.pending()&&!confirm('Changes are still waiting to sync. Log out anyway?'))return;
     logout.disabled=true;try{const {error}=await tovAuth.auth.signOut({scope:'local'});if(error)throw error;}
     catch{logout.disabled=false;logout.textContent='Retry logout';}
   };
   bar.append(logout);document.body.prepend(bar);
   tovAuth.auth.onAuthStateChange((event,session)=>{
     if(event==='SIGNED_OUT'||(session&&session.user.id!==member.user.id)){
       page.classList.add('tov-checking');location.replace('/studio/');
     }
   });
   addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
   reveal();return member;
 }catch{
   const panel=document.createElement('main');panel.style.cssText='padding:32px;font:16px system-ui';
   const message=document.createElement('p');message.textContent='Studio couldn’t connect. Your saved login has been kept.';
   const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=()=>location.reload();
   panel.append(message,retry);document.body.replaceChildren(panel);reveal();return null;
 }
})();
