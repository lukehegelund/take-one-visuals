// State lives in one row per member and tool. Keep an account-scoped recovery copy until the server confirms the revision.
window.studioState=(()=>{
 const states=new Map();
 const store={
   get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},
   put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}
 };
 function status(){
   const output=document.getElementById('studio-state');if(!output)return;
   const all=[...states.values()];
   output.textContent=all.some(s=>s.conflict)?'Review changes':all.some(s=>s.failed)?'Retry sync':all.some(s=>s.dirty)?'Saving…':'Synced';
   output.disabled=!all.some(s=>s.failed||s.conflict);
 }
 function resolve(s){
   const box=document.createElement('dialog');box.className='tov-conflict';
   const message=document.createElement('p');
   message.textContent='Your '+s.tool+' has changes here and in Studio. Which copy should both use?';
   box.append(message);
   for(const [label,local] of [['Use Studio copy',false],['Use this copy',true],['Later',null]]){
     const b=document.createElement('button');b.textContent=label;box.append(b);
     b.onclick=()=>{box.close();if(local!==null)s.resolve(local);};
   }
   box.onclose=()=>box.remove();document.body.append(box);box.showModal();
 }
 function retry(){
   const s=[...states.values()].find(x=>x.conflict);
   if(s)resolve(s);else check();
 }
 async function open(tool,legacy,apply){
   const member=await window.studioReady;
   if(!member)throw Error('Session required');
   const key='tov:pending:'+member.user.id+':'+tool;
   const pending=store.get(key);
   const s={tool,rev:pending?.rev??0,value:pending?.value??null,dirty:!!pending,failed:false,busy:false,conflict:null};
   states.set(tool,s);
   const table=()=>tovAuth.from('tov_workspace_state');
   const remember=()=>store.put(key,{value:s.value,rev:s.rev});
   const adopt=row=>{s.rev=row?.revision||0;s.value=row?.payload??null;s.dirty=false;s.conflict=null;store.put(key,null);};
   let timer;
   function queue(delay=240){clearTimeout(timer);timer=setTimeout(flush,delay);}
   async function flush(){
     if(!s.dirty||s.conflict||s.busy)return;
     s.busy=true;status();
     const snapshot=s.value;
     try{
       const write=s.rev?table().update({payload:snapshot}).eq('tool',tool).eq('revision',s.rev)
         :table().insert({tool,payload:snapshot});
       const {data,error}=await write.select('revision');
       if(error||!data?.length){s.failed=true;return;}
       s.rev=data[0].revision;s.failed=false;
       if(snapshot===s.value){s.dirty=false;store.put(key,null);}
       else{remember();queue();}
     }catch{s.failed=true;}
     finally{s.busy=false;status();if(s.failed&&navigator.onLine)setTimeout(()=>read(false),5000);}
   }
   async function read(initial){
     if(s.busy||s.conflict)return;
     s.busy=true;
     try{
       const {data,error}=await table().select('revision,payload').eq('tool',tool).maybeSingle();
       if(error)throw error;
       s.failed=false;
       if(s.dirty){
         if(data&&same(data.payload,s.value))adopt(data);
         else if(data&&data.revision!==s.rev)s.conflict=data;
         else queue(0);
       }else if(data&&data.revision!==s.rev){
         if(!initial&&apply(data.payload)===false)return;
         adopt(data);
       }
     }catch{s.failed=true;}
     finally{s.busy=false;status();}
   }
   s.save=value=>{
     s.value=JSON.parse(JSON.stringify(value));s.dirty=true;remember();status();queue();
   };
   s.resolve=local=>{
     const row=s.conflict;if(!row)return;
     if(local){s.rev=row.revision;s.conflict=null;remember();queue(0);}
     else if(apply(row.payload)!==false)adopt(row);
     status();
   };
   s.check=()=>read(false);s.flush=flush;
   await read(true);
   // Never assign an old browser's unscoped edits to a different member without consent.
   if(legacy&&!pending&&!s.failed){
     const old=store.get(legacy),flag='tov:migrated:'+legacy;
     if(old&&!store.get(flag)&&Object.keys(old).length){
       if(!same(old,s.value)&&confirm('This browser has an earlier '+tool+' saved on this device. Use it for your Studio account? Cancel keeps Studio as it is. The original stays on this device.')){
         if(s.rev)s.conflict={revision:s.rev,payload:s.value};
         s.save(old);
       }
       store.put(flag,true);
     }
   }
   status();return s;
 }
 function same(a,b){
   const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
   return JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
 }
 function check(){
   if(!document.hidden)for(const s of states.values())s.check();
 }
 function flush(){for(const s of states.values())s.flush();}
 function pending(){return [...states.values()].some(s=>s.dirty||s.conflict);}
 window.addEventListener('focus',check);
 window.addEventListener('online',check);
 window.addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>document.hidden?flush():check());
 setInterval(check,12000);
 return {open,retry,pending,flush};
})();
