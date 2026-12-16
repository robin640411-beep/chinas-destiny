const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  for(const phone of [false,true]){
   const p=await b.newPage(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
   const errors=[];
   p.setDefaultTimeout(4200);p.on('pageerror',e=>{console.error(e);errors.push(String(e))});
   const press=a=>p.locator('[data-act="'+a+'"]:visible').first().click();
   const shot=name=>p.screenshot({path:'qa/fields-'+(phone?'phone-':'')+name+'.png'});
   await p.goto(url);await press('begin:pair');await shot('start');
   for(const [k,i] of [36,8,28,19].entries()){
    assert(await p.evaluate(k=>now().type==='draft'&&S.fields.length===k&&S.ar===-1&&current()===draftOrder[k]&&validFields(S),k));
    const selectSite=async()=>{if(phone){
     const loc=p.locator('.draftZone').filter({has:p.locator('button').filter({hasText:String(i).padStart(2,'0')+' '})}).first();
     if(!await loc.evaluate(d=>d.open))await loc.locator('summary').click();
     await loc.locator('button').filter({hasText:String(i).padStart(2,'0')+' '}).first().click()
    }else await press('site:'+i)};await selectSite();
    if(k===0){await shot('confirm');await p.locator('#dialog .sub[data-act="close"]').click();assert.equal(await p.evaluate(()=>S.fields.length),0);await selectSite()}
    await p.locator('#dialog .primary').click();
    await press('ready');
    if(k===1){await p.reload();await press('ready');await shot('draft')}
   }
   assert(await p.evaluate(()=>validFields(S)&&now().type==='setup'&&now().n===7&&document.querySelectorAll('.chosenField').length===4&&land.filter(star).length===17));
   await p.evaluate(()=>{quick=true;S.ar=1;S.q=[turn(R),turn(B),turn(R)];S.hand={R:['E30','E19'],B:['E06','E30']};S.alert=2;addPoint(39,B);render()});
   await press('card:E30');await shot('card');await press('play:E30:establish');
   const selectEntry=async i=>{
    const k=await p.evaluate(i=>optionList.findIndex(o=>o.site===i),i);
    const entry=p.locator('.draftZone').filter({has:p.locator('[data-act="pick:'+k+'"]')});
    if(!await entry.evaluate(d=>d.open))await entry.locator('summary').click();
    await press('pick:'+k)
   };
   const choice=async i=>{await selectEntry(i);assert.match(await p.locator('#dialog').innerText(),/永久/);await p.locator('#dialog .primary').click()};
   await choice(39);assert(await p.evaluate(()=>star(39)&&fieldCount(3)===5&&S.alert===2));
   await shot('permanent');await press('card:E06');await press('play:E06:revoke');await choice(39);
   assert(await p.evaluate(()=>!star(39)&&fieldCount(3)===4&&validFields(S)&&document.body.scrollWidth===innerWidth));
   await p.reload();assert(await p.evaluate(()=>S.round.layout.length===2&&S.fields.length===4&&!star(39)));
   await press('ready');
   await p.evaluate(()=>{quick=true;S.hand.R=['E30','E19'];S.q=[turn(R),msg(R,'stop','')];render()});
   await press('card:E30');await press('play:E30:establish');await choice(39);
   assert(await p.evaluate(()=>S.round.layout.length===3&&star(39)&&validFields(S)));
   await p.evaluate(()=>{S.q=[];S.hand={R:[],B:[]};S.alert=5;finishRound();accept();storeGame()});
   await p.reload();await press('ready');
   assert(await p.evaluate(()=>S.turn===2&&fieldCount(3)===5&&star(39)&&fieldLabel(39).includes('第 1 回合')&&validFields(S)));
   await p.evaluate(()=>{
    for(const i of [23,26,27,28])if(!has(i,R))addPoint(i,R);
    for(const i of [23,26,27]){
     applyField(T('layout',R,{mode:'revoke',ops:2}),i);S.turn++;S.q=[];startRound()
    }
    quick=true;S.ar=2;S.q=[turn(R),msg(R,'stop','')];S.hand.R=['E06','E30'];S.force.R='E06';viewer=R;render()
   });
   await press('card:E06');await press('play:E06:revoke');await choice(28);
   assert(await p.evaluate(()=>fieldCount(2)===0&&validFields(S)&&stats(2).R.rank===1&&document.querySelector('[data-act="region:2"]').textContent.includes('只計在場')));
   await p.evaluate(()=>regionInfo(2));await shot('zero');
   assert.match(await p.locator('#dialog').innerText(),/沒有戰場/);
   await p.reload();assert(await p.evaluate(()=>S.turn===5&&fieldCount(2)===0&&validFields(S)));
   await press('ready');
   await p.evaluate(()=>{
    quick=true;S.q=[turn(R),turn(R),msg(R,'stop','')];S.hand.R=['E32','E33'];S.force={};
    if(!has(37,R))addPoint(37,R);viewer=R;render()
   });
   const units=await p.evaluate(()=>JSON.stringify(S.board));
   await press('card:E32');await press('play:E32:shiftField');
   await selectEntry(37);assert(await p.evaluate(()=>now().from===37&&star(37)&&!star(26)));
   await press('repickSource');assert(await p.evaluate(()=>!now().from&&star(37)));
   await selectEntry(37);await p.reload();await press('ready');
   assert(await p.evaluate(()=>now().from===37&&star(37)&&validFields(S)));
   await selectEntry(26);assert.match(await p.locator('#dialog').innerText(),/華中戰場[\s\S]*華東戰場[\s\S]*恢復一般計分/);
   await shot('shift');await p.locator('#dialog [data-act="repickSource"]').click();
   assert(await p.evaluate(()=>!now().from&&star(37)&&!star(26)));
   await selectEntry(37);await choice(26);
   assert(await p.evaluate(()=>!star(37)&&star(26)&&fieldCount(2)===1&&validFields(S)));
   await press('card:E33');await press('play:E33:shiftField');await selectEntry(26);await choice(23);
   assert(await p.evaluate(()=>star(23)&&!star(26)&&!star(37)&&fieldCount(2)===1&&validFields(S)));
   assert.equal(await p.evaluate(()=>JSON.stringify(S.board)),units);
   await p.reload();assert(await p.evaluate(()=>validFields(S)&&star(23)&&!star(26)&&!star(37)));
   assert.deepEqual(errors,[]);console.log(phone?'phone':'desktop','picks, carry, zero, two 4 OP transfers, preview, repick, mid-transfer and post-transfer reload OK')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
