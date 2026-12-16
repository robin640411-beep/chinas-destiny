const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const host=process.argv[2];if(host)assert.match(host,/^http:\/\/127\.0\.0\.1:\d+$/);
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[];
 try{
 const open=async phone=>{
  const p=await b.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1400,height:920}});
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-160))});
  await p.goto(host?host+'/signin-with-chatgpt?return_to=/':pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href);
  return p
 };
 const size=async p=>p.evaluate(async()=>{let n=0;await Archive.scan(()=>n++);return n});
 const sync=async p=>p.evaluate(()=>Archive.sync());
 for(const phone of [false,true]){
  const p=await open(phone);
  const hit=a=>p.locator('[data-act="'+a+'"]:visible').first().click();
  const mi=a=>p.locator('[data-mi="'+a+'"]:visible').first().click();
  const pic=s=>p.screenshot({path:'qa/match-'+(phone?'mobile-':'')+s+'.png'});
  const layout=()=>p.evaluate(()=>D.scrollWidth<=D.clientWidth+1);
  await pic('lobby');await hit('info');await sync(p);
  let before=await size(p);
  if(!host)assert.equal(before,0);
  if(host&&phone)assert(before>=10);
  await hit('close');await hit('sim');await p.locator('#saveReports').check();
  await hit('sim:toggle');
  await p.waitForFunction(()=>document.querySelector('#simProgress').textContent==='模擬完成',null,{timeout:60000});
  await hit('sim:review');await p.locator('.miDuel').waitFor();
  assert.equal(await size(p),before+10);
  assert.match(await p.locator('#miCount').innerText(),/本次報告 · 10 局/);
  await pic('overview');
  for(let i=0;i<7;i++){
   await mi('tab:'+i);assert(await layout(),'tab '+i+' overflow');
   if(i===2){
    assert.equal(await p.locator('.miCards tbody tr').count(),128);
    await mi('card:E38');await p.locator('[data-filter="排序"]').selectOption('fired');
   }
   if(i===4){
    assert.equal(await p.locator('.miMap button').count(),39);
    await p.locator('[data-filter="圖層"]').selectOption('battle');
    await mi('pin:27');assert.match(await p.locator('.miGeo h3').innerText(),/上海/);
    await pic('map')
   }
   if(i===1||i===6)await pic('tab-'+i);
   const txt=await p.locator('#miView').innerText();assert(!/undefined|NaN|Infinity/.test(txt),txt.slice(-260))
  }
  await p.locator('[data-mi^="entry:"]').first().click();await p.locator('.miLog').waitFor();assert(await layout());
  await pic('game');await mi('batch');await p.locator('.miDuel').waitFor();
  assert.match(await p.locator('#miCount').innerText(),/本次報告 · 10 局/);await mi('tab:6');
  for(const type of ['json','csv']){
   const dl=p.waitForEvent('download');await mi(type);
   const result=fs.readFileSync(await (await dl).path(),'utf8');
   if(type==='json'){
    const list=JSON.parse(result).games;assert.equal(list.length,10);
    assert(list.every(r=>r.log.length>1&&r.game.moves.length>1&&!r.game.hand));
   }else assert(result.includes('亂數種子'))
  }
  await p.locator('#miFilters summary').click();
  await p.locator('[data-filter="mode"]').selectOption('pair');await p.locator('.miEmpty').waitFor();
  await mi('reset');await p.waitForFunction(()=>document.querySelector('#miCount').textContent.includes('全部歷史'));
  if(host){
   await sync(p);await sync(p);
   assert.equal(await p.locator('#archiveStatus').innerText(),'私人站已同步');
   assert.equal(await size(p),before+10)
  }
  await p.reload();await hit('info');await p.locator('.miDuel').waitFor();assert.equal(await size(p),before+10);
  await hit('close');
  if(!host){
   const result=await p.evaluate(async()=>{
    const res=[];
    for(const mode of ['pair','watch','solo']){
     fresh(1);if(mode==='watch')initWatch(true);if(mode==='solo')S.ai={side:B,level:1,fast:true,report:[]};
     while(!S.winner)applyDecision(decide(now(),1));storeGame();storeGame();
    }
    await Archive.scan(g=>res.push(g.mode));return res.sort()
   });
   assert.equal(result.length,13);assert.deepEqual(result.slice(-3),['pair','solo','watch']);
   const id=await p.evaluate(async()=>{
    const o=simulateMatch({R:1,B:1},{seed:1234});
    o.game.full=false;o.log=null;
    await Archive.stage(o);return o.game.id
   });
   await hit('info');await mi('tab:6');await mi('entry:'+id);await mi('replay');
   await p.locator('.miLog').waitFor();assert.equal(await size(p),14)
  }
  await p.close();console.log(phone?'mobile':'desktop',host?'D1':'offline','7 tabs, filters, maps, reports, reload, exports, dedup OK')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
