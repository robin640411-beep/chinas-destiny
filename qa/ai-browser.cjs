const {chromium}=require('playwright'),assert=require('assert').strict,fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],results=[];
 const url=pathToFileURL(path.resolve(process.argv[2]||'output/中國之命運_AI對戰.html')).href;
 try{
  async function create(mobile=false){
   const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
   page.setDefaultTimeout(4800);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
   await page.addInitScript(()=>{let seed=773;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
   await page.goto(url);
   return page
  }
  async function draft(page,pair=false){
   for(let k=0;k<(pair?4:2);k++){
    await page.waitForFunction(()=>!cpuTurn()&&now().type==='draft');
    const row=page.locator('.draftZone').first();
    if(!await row.evaluate(d=>d.open))await row.locator('summary').click();
    await row.locator('button').first().click();
    await page.locator('#dialog .primary').click();
    if(pair)await page.locator('[data-act="ready"]').click()
   }
   await page.waitForFunction(()=>!cpuTurn()&&now().type==='setup');
   assert(await page.evaluate(()=>S.fields.length===4&&new Set(S.fields.map(f=>zone(f.i))).size===4))
  }
  const page=await create();
  const click=(a,root='')=>page.locator(root+' [data-act="'+a+'"]').first().click();
  const capture=async(p,k)=>{await p.waitForTimeout(240);await p.screenshot({path:'qa/ai-'+k+'.png'})};
  await capture(page,'lobby');
  await click('side:B');await click('level:2');await click('begin:solo');
  assert(await page.evaluate(()=>viewer===B&&S.ai.side===R&&S.ai.level===2&&cpuTurn()&&!optionList.length));
  await capture(page,'red');
  await click('settings');const paused=await page.evaluate(()=>JSON.stringify(S));await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>JSON.stringify(S)),paused);
  await click('pace','dialog');await click('close','dialog');
  await page.reload();
  await draft(page);
  assert(await page.evaluate(()=>S.ai.fast&&S.ai.level===2&&viewer===B&&now().type==='setup'&&now().n===6&&$('#curtain').hidden));
  await capture(page,'blue');
  await click('auto');await click('accept');
  await page.waitForFunction(()=>!cpuTurn()&&now()?.type==='headline');
  assert(await page.evaluate(()=>S.heads.R&&!document.querySelector('[data-act="card:'+S.heads.R+'"]')));
  await page.locator('.tile:not(.locked)').first().click();await click('close','dialog');
  await page.locator('.tile:not(.locked)').first().click();await page.locator('dialog [data-act^="play:"]').first().click();
  await page.waitForFunction(()=>!cpuTurn());
  await click('settings');const download=page.waitForEvent('download');await click('export','dialog');
  const data=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
  assert.equal(data.ai.side,'R');
  await click('restart','dialog');await click('resume');assert(await page.evaluate(()=>S.ai.side===R&&!D.open));
  await click('settings');await click('restart','dialog');await click('begin:pair');await click('new:pair','dialog');await draft(page,true);
  await click('auto');await click('accept');
  assert(await page.evaluate(()=>!S.ai&&!$('#curtain').hidden&&viewer===B));await click('ready');
  await click('settings');await click('import','dialog');await page.locator('input').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await page.waitForFunction(()=>S.ai?.side==='R'&&viewer===B&&$('#curtain').hidden&&!D.open);
  assert.deepEqual(await page.evaluate(()=>S),data);
  console.log('save, reload, turn protection, hotseat and import OK');
  const mobile=await create(true);
  const tap=a=>mobile.locator('[data-act="'+a+'"]').first().tap();
  await capture(mobile,'phone');await tap('side:R');await tap('level:0');await tap('begin:solo');
  await tap('pace');await draft(mobile);await tap('auto');await tap('undo');await tap('auto');await tap('accept');
  await mobile.waitForFunction(()=>!cpuTurn()&&now()?.type==='headline');
  assert(await mobile.evaluate(()=>viewer===R&&S.ai.level===0&&S.ai.side===B&&$('#curtain').hidden));
  await capture(mobile,'phone-play');
  await mobile.locator('.tile:not(.locked)').first().tap();await mobile.locator('dialog .primary').tap();
  await mobile.waitForFunction(()=>!cpuTurn());
  assert(await mobile.evaluate(()=>viewer===R&&$('#curtain').hidden&&document.body.scrollWidth===innerWidth));
  console.log('mobile controls OK');
  // 在測試頁面縮短電腦等待時間。玩家端真的經過按鈕與對話框出牌。
  await page.evaluate(()=>{window.setTimeout=new Proxy(window.setTimeout,{apply(f,scope,[fn,delay,...rest]){return Reflect.apply(f,scope,[fn,delay===65||delay===340?0:delay,...rest])}})});
  for(let g=0;g<4;g++){
   const result=await page.evaluate(async g=>{
    let human=g%2?R:B,steps=0,cpu=0,types={},modes={},secretTests=0;
    const click=(a,root=document)=>{let b=root.querySelector('[data-act="'+a+'"]');if(!b)throw Error('Missing '+a+' on '+now()?.type);b.click()};
    click('settings');click('restart',D);click('side:'+human);click('level:'+g%3);click('begin:solo');click('new:solo',D);
    if(!S.ai.fast)click('pace');
    while(!S.winner&&steps++<1400){
     const t=now();
     if(!$('#curtain').hidden||viewer!==human||pausedAI||D.open)throw Error('換手異常 '+t.type);
     if(![...document.querySelectorAll('.tile')].every(b=>S.hand[human].includes(b.dataset.act.slice(5))||b.dataset.act==='card:C00'&&S.diplomat===human))throw Error('顯示電腦手牌');
     if(cpuTurn()){
      if(optionList.length||document.querySelector('#panel [data-act^="pick:"]'))throw Error('顯示電腦選項');
      if(t.private){secretTests++;if($('#panel').querySelector('.printed'))throw Error('顯示情報')}
      cpu++;
      await new Promise((resolve,reject)=>{
       const ob=new MutationObserver(()=>{ob.disconnect();resolve()});ob.observe($('#panel'),{childList:true});
       setTimeout(()=>{ob.disconnect();reject(Error('AI 未完成 '+t.type))},1700)
      });
      continue
     }
     const type=t.type;
     types[type]=(types[type]||0)+1;
     const action=decide(t,(g+1)%3);
     if(action.kind==='play'){
      click('card:'+action.id,$('#hand'));
      click('play:'+action.id+':'+action.mode,D);
      modes[action.mode]=(modes[action.mode]||0)+1
     }else if(action.kind==='choose'){
      if(type==='setup')click('site:'+optionList[action.index].site,$('#map'));
      else {
       const source=type==='layout'&&t.mode==='shiftField'&&!t.from;
       click('pick:'+action.index,$('#panel'));
       if(source){if(D.open||!now().from)throw Error('轉移第一步應只選定移出地')}
       else if(['layout','draft'].includes(type))click('pick:'+action.index+':yes',D)
      }
     }else click(action.kind,$('#panel'))
    }
    if(!S.winner||viewer!==human||!document.querySelector('.victory'))throw Error('未到結局');
    return {human,level:S.ai.level,steps,cpu,winner:S.winner,reason:S.reason,turn:S.turn,types,modes,secretTests}
   },g);
   console.log(result);results.push(result)
  }
  await capture(page,'finish');
  assert.deepEqual(errors,[]);fs.writeFileSync('qa/ai-results.json',JSON.stringify({results,errors},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
