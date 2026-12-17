const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],dir='tmp/tutorial';
 fs.mkdirSync(dir,{recursive:true});
 try{
  for(const width of [1440,390,320]){
   const phone=width<500;
   const page=await browser.newPage({viewport:{width,height:phone?(width===320?655:844):910},isMobile:phone,hasTouch:phone});
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
   page.setDefaultTimeout(3500);
   const click=a=>page.locator('[data-guide="'+a+'"]').click(),act=a=>page.locator('[data-act="'+a+'"]:visible').first().click();
   const shot=label=>page.screenshot({path:dir+'/'+width+'-guide-'+label+'.png'});
   await page.goto(pathToFileURL(path.resolve(width===1440?'output/中國之命運_互動教學.html':width===390?'output/中國之命運_AI對戰.html':'destiny/dist/index.html')).href);
   if(phone)await act('demo');
   await click('pause');await shot('start');
   const total=await page.locator('#guideBar option').count();let moves=0;
   for(let i=0;i<total;i++){
    await page.selectOption('#guideBar select',String(i));
    for(let j=0;j<44;j++){
     const info=await page.evaluate(()=>{
      const el=document.querySelector('.guidePoint'),g=document.querySelector('#guideBar'),r=el?.getBoundingClientRect();
      const u=r&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return [el?.dataset.act,g.querySelector('.guideCaption').innerText,el?el.contains(u):true,r&&[r.x,r.y,r.width,r.height].map(Math.round),u?.className?.toString().slice(0,24),g.scrollWidth-g.clientWidth]
     });
     if(!info[0]){
      if(!info[1].includes('結算')||info[1].includes('無法繼續')){console.error('missing',width,i,j,await page.evaluate(()=>[now()?.type,options().map(o=>o.label).slice(0,4)]));errors.push([i,j]);await shot('err'+i)}
      break
     }
     if(!info[2]||info[5]>1){console.error('geometry',width,i,j,info[0],info.slice(3));errors.push([width,i,j]);if(errors.length<10)await shot('issue'+i+'-'+j)}
     if(i===6&&[1,5,6,7,8].includes(j))await shot('fight'+j);
     if(info[2])await page.locator('.guidePoint').click({timeout:1800}).catch(async()=>{console.log('blocked',i,j);errors.push([i,j]);await click('next')});
     else await click('next');
     moves++
    }
   }
   await click('exit');
   assert.equal(await page.evaluate(()=>localStorage.getItem('destiny.opponent.v1')),null);
   await act('begin:pair');if(await page.locator('[data-act=ready]').isVisible())await act('ready');
   const before=await page.evaluate(()=>[JSON.stringify(S),localStorage.getItem('destiny.opponent.v1')]);
   await act('rules');await act('demo:here');await click('rate');
   await page.waitForSelector('dialog[open] .guidePoint',{timeout:5000});await click('exit');
   assert.deepEqual(await page.evaluate(()=>[JSON.stringify(S),localStorage.getItem('destiny.opponent.v1')]),before);
   assert.equal(moves,203);
   if(!phone){
    // Shorten only the coach's pauses. Commands, state, animations and RNG stay in the page.
    await page.addInitScript(()=>{
     const original=window.setTimeout;
     window.outcomes=[];
     window.setTimeout=(fn,ms,...args)=>{
      if(fn.name!=='proceed')return original(fn,ms,...args);
      if(!document.querySelector('.guidePoint'))window.outcomes.push({
       winner:S.winner,vp:S.vp,alarm:S.alert,merit:S.merit.R,site:boardText(26),control:control(26),
       star:star(26),active:S.active.slice(),alert:S.alert,fields:fieldCount(2),flag:control(41),cards:S.hand.R.length,
       power:power(19,R),strength:power(14,R),dip:S.diplomat,taiwan:boardText(30),turn:S.turn
      });
      return original(fn,20,...args)
     };
    });
    await page.goto(pathToFileURL(path.resolve('destiny/dist/index.html')).href+'#demo');
    await page.waitForFunction(()=>document.querySelector('#guideBar select')?.value==='30'&&document.querySelector('.guideCaption strong')?.textContent==='結算',null,{timeout:45000});
    const out=await page.evaluate(()=>window.outcomes);assert.equal(out.length,30);
    assert.deepEqual(out.map((o,i)=>[i,o.winner]).filter(i=>i[1]),[[8,'R'],[12,'R'],[19,'R']]);
    assert.equal(out[2].cards,7);assert.equal(out[3].site,'藍4、紅2');assert.equal(out[4].vp,-1);assert.equal(out[5].control,null);
    assert.equal(out[6].strength,2);assert.equal(out[7].alert,3);assert.equal(out[7].vp,-1);assert.equal(out[8].alert,1);
    assert.equal(out[10].fields,0);assert.equal(out[11].fields,1);assert.equal(out[12].star,true);
    assert.equal(out[13].dip,'B');assert.equal(out[14].flag,'R');assert.equal(out[15].power,7);
    assert.equal(out[16].vp,2);assert.equal(out[17].turn,5);assert.equal(out[17].taiwan,'藍3、藍2');
    assert.equal(out[18].vp,5);assert.equal(out[19].vp,0);assert.equal(out[23].fields,2);assert.equal(out[24].vp,-1);
    assert(out[25].active.includes('L46'));assert(out[26].active.includes('L47'));assert.equal(out[27].vp,-1);
    assert.equal(out[28].merit,1);assert.equal(out[29].alert,4);
    assert.equal(await page.evaluate(()=>S.vp),20);
    await click('exit');assert.equal(await page.evaluate(()=>TableGuide.active),false);
    console.log('Auto playback and scoring verified')
   }
   console.log({width,total,moves,issues:errors.length});await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
