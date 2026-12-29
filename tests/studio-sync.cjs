// Two separate devices use the real Supabase browser SDK with a revision-aware test service.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.EDITOR_BASE||'http://127.0.0.1:18769';
const rows=new Map([['dashboard',{revision:1,payload:{asof:'Test',metrics:[['Booked',3]],badge:'Test',sections:{Steps:[['Test','Overview']],History:[]}}}]]);
const errors=[],user={id:'11111111-1111-4111-8111-111111111111',email:'studio@example.test',role:'authenticated',aud:'authenticated'};
async function device(b,width,role='owner'){
 const p=await b.newPage({viewport:{width,height:880}});p.setDefaultTimeout(8000);
 p.on('pageerror',e=>{if(!e.message.includes('ViewTransition'))errors.push(e.message)});
 await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.origin===base)return /\.(mp4|webm|jpg|webp|png)$/.test(u.pathname)?r.abort():r.continue();
   if(!u.host.endsWith('.supabase.co'))return r.abort();
   let data;
   if(u.pathname.endsWith('/token'))data={user,access_token:'test',refresh_token:'test',expires_in:3600,token_type:'bearer'};
   else if(u.pathname.endsWith('/user'))data=user;
   else if(u.pathname.endsWith('/tov_studio_memberships'))data={role};
   else if(u.pathname.endsWith('/tov_workspace_state')){
     const body=req.postDataJSON()||{},tool=body.tool||u.searchParams.get('tool')?.slice(3),prev=rows.get(tool);
     if(req.method()==='GET')data=tool==='dashboard'?prev:(prev?[prev]:[]);
     else if((req.method()==='PATCH'&&'eq.'+prev?.revision===u.searchParams.get('revision'))||(req.method()==='POST'&&!prev)){
       rows.set(tool,{payload:body.payload,revision:1+(prev?.revision||0)});data=[{revision:rows.get(tool).revision}];
     }else data=[];
   }else data=[];
   await r.fulfill({status:200,json:data,headers:{'Content-Range':'0-0/0'}});
 });
 await p.goto(base+'/studio/');
 await p.fill('#email',user.email);await p.fill('#password','test');await p.click('#submit');
 await p.waitForURL('**/'+(role==='owner'?'studio/dashboard.html':role==='editor'?'editor-preview/':'cam-b/'));
 await p.locator('.tov-nav').waitFor();
 return p;
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.PW_EXECUTABLE});try{
 const a=await device(b,1280),c=await device(b,390);
 for(const p of [a,c]){
   await p.locator('#stats strong').waitFor().catch(async e=>{console.log(errors,await p.locator('body').innerText());throw e;});
   assert.equal(await p.locator('.tov-tabs a').count(),5);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.getByText('Costs',{exact:true}).click();await p.waitForSelector('#inputs input');
 }
 async function update(p){await p.evaluate(()=>window.dispatchEvent(new Event('focus')));}
 await a.locator('#inputs input').first().fill('3210');await a.waitForTimeout(500);
 assert.equal(rows.get('costs').payload.inputs[0],'3210');
 await update(c);await c.waitForFunction(()=>document.querySelector('#inputs input').value==='3210');
 console.log('Synchronized costs');
 // Stale write must not overwrite a change.
 rows.set('costs',{revision:2,payload:{inputs:['1111']}});await a.locator('#inputs input').first().fill('2222');
 await a.getByText('Retry sync',{exact:true}).click();await a.getByText('Review changes',{exact:true}).click();
 await a.getByText('Use Studio copy',{exact:true}).click();assert.equal(await a.locator('#inputs input').first().inputValue(),'1111');
 console.log('Revision conflict protected');
 for(const p of [a,c]){await p.goto(base+'/cam-b/');await p.locator('.shot input').first().waitFor({state:'attached'});}
 await a.locator('.shot input').first().evaluate(e=>e.click());await a.waitForTimeout(500);
 assert.equal(rows.get('shotlist').payload.length,1);await update(c);await c.waitForFunction(()=>document.querySelector('.shot input').checked);
 console.log('Synchronized checklist');
 await a.goto(base+'/editor-preview/');await a.locator('#final-progress').waitFor({state:'attached'});
 await a.locator('#tempo').evaluate(e=>{e.value='96';e.dispatchEvent(new Event('change'));});
 await a.click('#final-view');await a.locator('#final-stage textarea').fill('Review fixture');
 await a.waitForTimeout(550);assert.equal(rows.get('timeline').payload.tempo,96);assert(JSON.stringify(rows.get('review')).includes('Review fixture'));
 await c.goto(base+'/editor-preview/');await c.locator('#final-progress').waitFor({state:'attached'});
 assert.equal(await c.locator('#tempo').inputValue(),'96');await c.click('#final-view');assert.equal(await c.inputValue('#final-stage textarea'),'Review fixture');
 console.log('Timeline and review reopened');
 for(const role of ['shooter','editor']){
   const p=await device(b,1050,role);assert.equal(await p.locator('.tov-tabs a').count(),1);
   await p.goto(base+'/studio/dashboard.html');await p.waitForURL('**/'+(role==='editor'?'editor-preview/':'cam-b/'));await p.close();
 }
 assert.deepEqual(errors,[]);console.log('Role separation and sync passed.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
