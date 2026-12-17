const {chromium}=require('playwright'),assert=require('assert').strict,fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const url=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
 const errors=[],results=[];
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5500);await page.goto(url);
   const click=(a,r='')=>page.locator(r+' [data-act="'+a+'"]:visible').first()[mobile?'tap':'click']();
   const shot=async name=>{await page.waitForTimeout(220);await page.screenshot({path:'qa/report-'+(mobile?'phone-':'')+name+'.png'})};
   const visible=()=>page.locator('#dialog').innerText();
   const fits=()=>page.evaluate(()=>D.scrollWidth<=D.clientWidth+1&&document.body.scrollWidth===innerWidth);
   await click('begin:pair');
   await page.evaluate(()=>{
    quick=true;for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));S.turn=5;S.ar=2;S.alert=5;S.hand={R:['L43'],B:['L42']};S.q=[turn(R),turn(B)];
    S.board=S.board.map(()=>[]);addPoint(14,R,true,4);addPoint(20,R,true,2);addPoint(20,B,true,5);addPoint(23,B,true,3);
    S.log=[];render();act('play:L43:battle');
    const site=i=>act('pick:'+options().findIndex(o=>o.site===i));
    site(23);site(14);site(20);
    const old=Math.random,d=[.61,.41];Math.random=()=>d.shift();act('pick:0');Math.random=old
   });
   const entry=await page.evaluate(()=>S.log.find(r=>r.kind==='battle'));
   assert.equal(entry.battle.attack.total,12);assert.equal(entry.battle.defense.total,12);
   assert.deepEqual(entry.battle.attack.support.map(v=>[v.site,v.role,v.pts]),[['14 天津★','鐵路遠援',4],['20 濟南★','相鄰支援',2]]);
   assert.equal(entry.battle.defense.support[0].pts,5);
   await page.locator('[data-act^="battleLog:"]').click();
   for(const word of ['L43','2 Ops','聯合會戰','徐州','天津','濟南','鐵路遠援','相鄰協防','總戰力','主力大戰','兩敗俱傷'])assert((await visible()).includes(word),word);
   assert.deepEqual(await page.locator('.battleSheet .pip').allInnerTexts(),['6','4']);assert(await fits());
   await click('close','#dialog');await click('accept');
   await page.evaluate(()=>{
    for(let n=0;n<4;n++)act('pick:0');
    if(current()!==B||now().type!=='turn')throw Error(now().type);
    initWatch(true);S.log.pop();S.ai.watch.cards=['L43'];S.ai.reportFrom=S.log.findIndex(r=>r.kind==='loss');
    S.ai.reportEnd=S.log.length;S.ai.report=S.log.slice(S.ai.reportFrom).map(r=>r.msg);
    S.ai.watch.rolls=[[R,6],[B,4]];viewer=R;storeGame();render()
   });
   await shot('gate');await click('report');
   assert.match(await visible(),/戰後剩餘 藍1/);assert.match(await visible(),/L43/);assert.equal(await page.locator('.battleSheet').count(),1);
   assert(await fits());await shot('battle');
   const plate=page.locator('#dialog .reportCards summary').first();
   await plate.click();assert(await page.locator('#dialog .reportCards img').first().evaluate(async img=>{await img.decode();return img.alt==='鐵路搶修與大兵團機動'}));
   assert(await fits());await plate.click();
   const before=await page.evaluate(()=>JSON.stringify(S));
   await click('log','#dialog');await click('log:battle','#dialog');assert.match(await visible(),/天津/);
   await click('log:coup','#dialog');assert.match(await visible(),/尚無/);await click('log:all','#dialog');
   await click('fold','#dialog');await click('fold','#dialog');assert.equal(await page.locator('.journalGroup[open]').count(),0);
   await click('close','#dialog');await page.reload();await click('report');assert.match(await visible(),/戰後剩餘 藍1/);
   assert.equal(await page.evaluate(()=>JSON.stringify(S)),before);
   assert(await page.evaluate(()=>needsHandoff()));await click('close','#dialog');
   await page.evaluate(()=>{
    beginGame('pair');quick=true;S.ar=1;S.q=[turn(R),turn(B),turn(R),turn(B)];
    S.hand={R:['E08','E24'],B:['E33','E30']};S.log=[];
    act('play:E08:mobil');act('accept');act('play:E33:event');act('play:E24:choose');
    if(now().type==='menu')act('pick:1');
    let i=options().findIndex(o=>o.steps[0]?.mode==='place');if(i<0)throw Error('no placement');act('pick:'+i);
    act('pick:0');act('log')
   });
   await click('fold','#dialog');assert(await fits());
   for(const word of ['壓制對手事件','投入 2 Ops','d10 擲出','E33','發動事件','先結算事件','日軍事件由藍方決定','鐵路','放置影響力','支付 1 Ops'])assert((await visible()).includes(word),word+'\n'+await visible());
   await shot('actions');
   await click('log:ops','#dialog');assert.equal(await page.locator('.journalGroup').count(),2);
   await click('log:place','#dialog');assert.equal(await page.locator('.journalGroup').count(),1);
   await click('log:event','#dialog');assert.equal(await page.locator('.journalGroup').count(),2);
   await page.evaluate(()=>{
    close();fresh();S.log=[];S.ar=0;S.hand={R:['E17'],B:['E08']};S.q=[T('headline',R),T('headline',B),T('resolve',R)];
    play(R,'E17','event');run();showJournal()
   });
   assert(!(await visible()).includes('E17'));assert(!(await visible()).includes('中華蘇維埃'));
   results.push({mobile,hidden:true,battle:entry.battle,restored:true,actions:true});await page.close()
  }
  assert.deepEqual(errors,[]);fs.writeFileSync('qa/report-results.json',JSON.stringify({results,errors},null,2));
  console.log('戰報測試通過，含桌面與手機版、徐州算例、跨邊傷亡、篩選、讀檔、事件順序與暗牌。')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
