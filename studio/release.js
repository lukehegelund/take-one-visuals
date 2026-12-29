// Published once for all clients. Keep dirty editors open until the user chooses to reload.
(()=>{
 const build=document.querySelector('meta[name="studio-build"]').content;
 let checking=false;
 async function check(){
  if(checking||document.hidden)return;
  checking=true;
  try{
   const response=await fetch('/studio/version.json',{cache:'no-store'});
   if(!response.ok)return;
   const {version}=await response.json();
   if(!version||version===build||window.studioState?.pending())return;
   const key='tov-release-'+version;
   if(sessionStorage.getItem(key)===location.pathname)return;
   const refresh=()=>{sessionStorage.setItem(key,location.pathname);location.reload();};
   if(location.pathname.startsWith('/editor-preview/')||document.activeElement?.matches('input,textarea,select')){
     if(document.getElementById('release-ready'))return;
     const button=document.createElement('button');button.textContent='Update available · Reload';
     button.id='release-ready';button.onclick=()=>{if(!window.studioState?.pending())refresh();};
     (document.querySelector('.tov-nav')||document.body).prepend(button);
   }else refresh();
  }catch{}finally{checking=false;}
 }
 addEventListener('focus',check);document.addEventListener('visibilitychange',check);setInterval(check,60000);check();
})();
