const {chromium}=require('playwright'),assert=require('assert').strict,fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],results=[];
 const url=process.argv[2]==='local'?'http://127.0.0.1:8137/':pathToFileURL(path.resolve(process.argv[2]||'output/中國之命運_AI對戰.html')).href;
 async function openGame(mobile){
  const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
  await page.addInitScript(()=>{let seed=555;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
  page.setDefaultTimeout(8000);await page.goto(url);
  const cmd=(act,root='')=>page.locator(root+' [data-act="'+act+'"]:visible').first()[mobile?'tap':'click']();
  const shot=async name=>{await page.waitForTimeout(160);await page.screenshot({path:'qa/watch-'+(mobile?'phone-':'')+name+'.png'})};
  const gate=async side=>{
   await page.waitForFunction(p=>needsHandoff()&&current()===p,side);
   const check=await page.evaluate(()=>{
    const b=$('[data-act="handoff"]'),r=b.getBoundingClientRect();
    return [!!b&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b,!$('.tile'),!$('.option'),$('#curtain').hidden,!!$('.watchDesk'),!pausedAI,document.body.scrollWidth===innerWidth]
   });assert(check.every(Boolean),JSON.stringify(check))
  };
  await shot('lobby');await cmd('watchSetup');await cmd('rival:R:2');await cmd('rival:B:0');await shot('setup');
  await cmd('new:watch');await cmd('pace');await gate('B');await shot('draft');
  for(const [k,p] of ['R','B','R','B'].entries()){
   assert.equal(await page.evaluate(()=>S.fields.length),k+1);
   await cmd('handoff');await gate(p)
  }
  await shot('red');
  assert(await page.evaluate(()=>now().type==='setup'&&now().n===6&&S.ai.level===2&&S.ai.side==='R'&&validAI(S.ai)));
  if(!mobile){
   const freeze=async()=>{
    const state=await page.evaluate(()=>JSON.stringify(S));
    await page.waitForTimeout(1100);assert.equal(await page.evaluate(()=>JSON.stringify(S)),state)
   };
   await freeze();await cmd('pace');await cmd('report');await cmd('close','dialog');await freeze();
   await cmd('pace');await cmd('settings');await cmd('restart','dialog');await cmd('resume');await freeze();
   await page.reload();await gate('B');await freeze();
   await cmd('settings');let dl=page.waitForEvent('download');await cmd('export','dialog');
   let buf=fs.readFileSync(await (await dl).path());await cmd('close','dialog');
   await cmd('handoff');await gate('R');await cmd('settings');await cmd('import','dialog');
   await page.locator('input').setInputFiles({name:'watch.json',mimeType:'application/json',buffer:buf});await gate('B');
   assert.deepEqual(await page.evaluate(()=>S),JSON.parse(buf));await freeze();
  }
  await cmd('handoff');await gate('R');assert(await page.evaluate(()=>S.ai.side==='B'&&S.ai.level===0&&now().type==='headline'&&!S.heads.R));
  await cmd('handoff');await gate('B');await shot('headline');
  assert(await page.evaluate(()=>S.heads.R&&!S.heads.B&&!document.querySelector('[data-act="see:'+S.heads.R+'"]')&&!$('#panel').innerText.includes(cardName(S.heads.R))));
  await cmd('handoff');await page.waitForFunction(()=>needsHandoff()||S.winner);await shot('play');
  console.log(mobile?'mobile handoffs OK':'confirmation, speed, settings, report, reload, save, import, hidden headlines OK');
  return page
 }
 try{
  const page=await openGame(false),mobile=await openGame(true);
  await mobile.close();
  for(let g=0;g<4;g++){
   const result=await page.evaluate(async g=>{
    const click=(action,root=document)=>{let b=root.querySelector('[data-act="'+action+'"]');if(!b)throw Error('missing '+action);b.click()};
    // 選定確定可走完七回合的牌序，檢查終局、動員特權與跨回合換邊。
    if(g>=2){let seed=g===2?5:3;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
    if(g){
     click('settings');click('watchSetup',D);click('rival:R:'+Math.min(2,g),D);click('rival:B:2',D);click('new:watch',D);
    }
    // 直接加快兩次渲染之間的計時，換邊仍要按畫面的確認。
    if(!g)window.setTimeout=new Proxy(window.setTimeout,{apply(f,scope,[fn,delay,...rest]){return Reflect.apply(f,scope,[fn,delay===65||delay===340?0:delay,...rest])}});
    let steps=0,gates=0,kinds={},last=S.ai.side;
    while(!S.winner&&++steps<1500){
     if(!validAI(S.ai)||pausedAI||!watching()||$('.tile')||optionList.length||!$('#curtain').hidden)throw Error('invalid view '+now()?.type);
     if(S.ai.side!==last||S.ai.level!==S.ai.watch.rivals[last])throw Error('silent handoff');
     if(current()!==last){
      if(!needsHandoff())throw Error('missed pause');
      let s=JSON.stringify(S),type=now().type;kinds[type]=(kinds[type]||0)+1;
      scheduleAI();await new Promise(r=>setTimeout(r,10));if(JSON.stringify(S)!==s)throw Error('advanced without confirmation');
      let valid=current();click('handoff',$('#panel'));gates++;
      // 重複確認指令不能預先放行下一方。
      act('handoff');
      if(!cpuTurn()||needsHandoff()||S.ai.side!==valid||current()!==valid)throw Error('invalid handoff');
      last=valid
     }
     if($('[data-act="handoff"]')||!cpuTurn())throw Error('active turn');
     await new Promise((res,rej)=>{
      const observer=new MutationObserver(()=>{observer.disconnect();clearTimeout(id);res()});
      const id=setTimeout(()=>{observer.disconnect();rej(Error('stuck '+now()?.type))},2200);
      observer.observe($('#panel'),{childList:true})
     })
    }
    if(!S.winner||!$('.victory')||$('.handoff')||!$('.victory').innerText.includes(faction(S.winner)+' AI 獲勝'))throw Error('invalid final screen');
    return {gates,steps,kinds,turn:S.turn,reason:S.reason,winner:S.winner,rivals:S.ai.watch.rivals}
   },g);
   console.log(result);results.push(result)
  }
  assert(results.some(r=>r.turn===7&&r.reason==='天命國運達 20 VP'));
  assert(results.some(r=>r.turn===7&&r.reason==='1949 年終局計分'));
  await page.screenshot({path:'qa/watch-finish.png'});
  assert.deepEqual(errors,[]);fs.writeFileSync('qa/watch-results.json',JSON.stringify({results,errors},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
