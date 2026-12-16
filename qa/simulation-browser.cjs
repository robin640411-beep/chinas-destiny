const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
const host=process.argv[2];
if(host)assert.match(host,/^http:\/\/127\.0\.0\.1:\d+$/);
const click=async(p,k)=>{await p.locator('[data-act="'+k+'"]:visible').first().click();if(k==='sim')await p.locator('#simToggle:enabled').waitFor()};
const text=(p,sel)=>p.locator(sel).innerText();
const count=async(p,id='simAll')=>parseInt(await text(p,'#'+id+' > div:first-child small'));
const done=p=>p.waitForFunction(()=>document.querySelector('#simProgress').textContent==='模擬完成',null,{timeout:60000});
const synced=p=>p.waitForFunction(()=>document.querySelector('#simSaved').textContent==='私人站已同步',null,{timeout:10000});
const snap=(p,name)=>p.screenshot({path:'qa/simulation-'+name+'.png'});
const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('destiny.simulation.wins.v1')));
const checkLayout=async p=>assert(await p.evaluate(()=>D.scrollWidth<=D.clientWidth+1&&[...D.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[];
 async function create(mobile=false,url=offline){
  const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1400,height:900}});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,230))});
  p.setDefaultTimeout(5500);
  await p.goto(url);return p
 }
 try{
  const p=await create();
  await snap(p,'lobby');await click(p,'sim');assert.equal(await count(p),0);
  await click(p,'sim:toggle');await done(p);
  assert.equal(await count(p),10);assert.equal(await count(p,'simPair'),10);
  const {pairs}=await store(p);assert.deepEqual(Object.keys(pairs),['X11']);assert.equal(pairs['X11'][0]+pairs['X11'][1],10);
  assert.equal(await text(p,'#simRateR'),(pairs['X11'][0]*10).toFixed(1)+'%');
  await snap(p,'desktop');
  await click(p,'sim:limit:1');assert.equal(await text(p,'#simCount'),'本次已完成 10 / 10 局');
  await p.evaluate(()=>{const k='destiny.simulation.wins.v1',x=JSON.parse(localStorage.getItem(k));x.pairs['11']=[8,6];x.pairs['F11']=[4,3];x.pairs['P11']=[5,6];x.pairs['T11']=[7,6];localStorage.setItem(k,JSON.stringify(x))});
  await p.reload();await click(p,'sim');assert.equal(await count(p),10);assert.equal(await count(p,'simLegacy'),14);assert.equal(await count(p,'simTemporary'),7);assert.equal(await count(p,'simPrior'),11);assert.equal(await count(p,'simTransfer'),13);
  await click(p,'sim:R:2');await click(p,'sim:B:0');assert.equal(await count(p,'simPair'),0);
  await click(p,'sim:limit:1');await click(p,'sim:toggle');await done(p);
  assert.equal(await count(p),11);assert.equal(await count(p,'simPair'),1);
  await click(p,'sim:limit:0');await click(p,'sim:toggle');
  await p.waitForFunction(()=>parseInt(document.querySelector('#simPair small').textContent)>3);
  await click(p,'sim:toggle');assert.equal(await text(p,'#simProgress'),'已停止');
  const stop=await count(p);await p.waitForTimeout(300);assert.equal(await count(p),stop);
  await click(p,'close');await click(p,'begin:solo');await click(p,'settings');await click(p,'sim');
  const save=()=>p.evaluate(()=>[JSON.stringify(S),localStorage.getItem('destiny.opponent.v1')]);
  const before=await save();assert(before[1]);
  await click(p,'sim:limit:10');await click(p,'sim:toggle');await done(p);
  assert.deepEqual(await save(),before);assert.equal(await count(p),stop+10);
  await click(p,'sim:limit:0');await click(p,'sim:toggle');await p.keyboard.press('Escape');await p.waitForTimeout(150);
  const exited=await store(p);await p.waitForTimeout(350);assert.deepEqual(await store(p),exited);
  console.log('offline, reload, difficulty pairs, automatic play, stop, escape and save isolation OK');
  const m=await create(true);await snap(m,'phone-lobby');await click(m,'sim');await click(m,'sim:limit:100');await click(m,'sim:toggle');
  await done(m);assert.equal(await count(m),100);await checkLayout(m);await snap(m,'phone');
  console.log('100 games, mobile OK',await text(m,'#simAll'));
  const src=await create(false,pathToFileURL(path.resolve('destiny/dist/index.html')).href);
  await click(src,'sim');await click(src,'sim:limit:1');await click(src,'sim:toggle');await done(src);assert.equal(await count(src),1);
  if(host){
   const home=host+'/signin-with-chatgpt?return_to=/';
   const a=await create(false,home);console.log(a.url());await click(a,'sim');await synced(a);
   const initial=await count(a);
   await click(a,'sim:toggle');await done(a);await synced(a);assert.equal(await count(a),initial+10);
   const b=await create(true,home);await click(b,'sim');await synced(b);assert.equal(await count(b),initial+10);
   await click(b,'sim:B:0');await click(b,'sim:limit:1');await click(b,'sim:toggle');await done(b);await synced(b);assert.equal(await count(b),initial+11);
   const data=await store(a);
   const send=(payload)=>a.request.post(host+'/api/simulation',{data:payload});
   assert.equal((await send(data)).status(),200);
   assert.equal((await send({...data,pairs:{'X11':[0,0],'P11':[3,5],'F11':[2,3],'11':[1,1]}})).status(),200);
   assert.equal((await send({...data,pairs:{'X11':[-1,0]}})).status(),400);
   assert.equal((await browser.newContext().then(c=>c.request.post(host+'/api/simulation',{data}))).status(),401);
   await a.reload();await click(a,'sim');await synced(a);assert.equal(await count(a),initial+11);
   await snap(a,'host');
   console.log('Local private preview: authenticated sync, two browsers, duplicate, stale request, invalid values, anonymous denial OK')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
