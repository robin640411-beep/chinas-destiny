const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
 for(const phone of [false,true]){
  const p=await b.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  const errors=[];p.setDefaultTimeout(4500);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
  const hit=a=>p.locator('[data-act="'+a+'"]:visible').first().click();
  const picture=s=>p.screenshot({path:'qa/expansion-'+(phone?'phone-':'')+s+'.png'});
  const pick=async i=>{
   const k=await p.evaluate(i=>optionList.findIndex(o=>o.site===i),i);
   assert(k>=0);
   const loc=p.locator('#panel [data-act="pick:'+k+'"]').first();
   if(!await loc.isVisible())await p.locator('#panel details').filter({has:loc}).locator('summary').click();
   await loc.click()
  };
  await p.goto(offline);
  await hit('expansion');await p.evaluate(()=>Promise.all([...D.querySelectorAll('img')].map(i=>i.decode())));
  assert(await p.evaluate(()=>D.querySelectorAll('img').length===8&&D.scrollWidth===D.clientWidth));
  await picture('cards');
  for(const id of ['E37','E38','M39','M40','M41','L46','L47','L48']){
   await hit('newCard:'+id);
   assert(await p.evaluate(async id=>{const img=D.querySelector('img');await img.decode();return img.alt===cardName(id)&&img.naturalWidth>500&&D.scrollWidth===D.clientWidth},id));
   if(id==='L47')await picture('detail');
   await p.locator('#dialog [data-act=expansion]').click()
  }
  await hit('close');await hit('begin:pair');
  await p.evaluate(()=>{
   quick=true;for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
   S.turn=5;S.ar=1;S.q=[turn(R),turn(R),turn(R),msg(R,'end','')];
   S.hand.R=['L47','E38','L48'];S.board=S.board.map(()=>[]);S.ready=false;
   for(const i of [37,21,22])addPoint(i,R);addPoint(22,B);render()
  });
  await hit('card:L47');await hit('play:L47:event');await pick(37);
  await p.reload();await hit('ready');await pick(21);
  assert(await p.evaluate(()=>af('L47')&&power(21,R)===2&&star(21)&&!star(37)&&validFields(S)));
  await hit('card:E38');assert.match(await p.locator('[data-act="play:E38:shiftField"]').innerText(),/3 OP/);
  await hit('play:E38:shiftField');await pick(21);await pick(22);
  assert.match(await p.locator('#dialog').innerText(),/確認轉移 · 3 OP/);await picture('shift');
  await p.locator('#dialog .primary').click();
  assert(await p.evaluate(()=>star(22)&&redTransferBonus(22)&&validFields(S)));
  await hit('card:L48');await hit('play:L48:event');
  await p.locator('#panel button').filter({hasText:'華東 · 調處撤星'}).click();
  await pick(22);await p.locator('#panel button').filter({hasText:'略過剩餘'}).click();
  assert(await p.evaluate(()=>S.vp===1&&!star(22)&&validFields(S)));
  await hit('settings');await hit('catalog');
  assert.equal(await p.locator('#dialog details img').count(),128);
  await p.evaluate(()=>Promise.all([...D.querySelectorAll('img')].map(img=>img.decode())));
  assert.deepEqual(errors,[]);console.log(phone?'mobile':'desktop','8 images, 128 cards, L47/L48, 3 OP prompt, restore OK');await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
