const {chromium}=require('playwright'),assert=require('assert').strict,fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const url=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
 const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
 const errors=[],results=[];
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);await page.goto(url);
   const click=a=>page.locator('[data-act="'+a+'"]:visible').first()[mobile?'tap':'click']();
   const shot=name=>page.screenshot({path:'qa/alert-'+(mobile?'phone-':'')+name+'.png'});
   await click('begin:pair');await click('rules');
   assert.match(await page.locator('#dialog').textContent(),/單場最多升 1 格/);
   const aid=await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(D.querySelector('a').href)).arrayBuffer())));
   assert.equal(hash(Buffer.from(aid)),hash(fs.readFileSync('destiny/dist/assets/aid.pdf')));
   await click('page:1');
   for(let n=1;n<=8;n++){
    if(n>1)await page.locator('#dialog [data-act="page:'+n+'"]').click();
    const size=await page.locator('img.manual').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]});
    assert.deepEqual(size,[1386,1960])
   }
   await click('close');
   // 設定測試盤面，後續以畫面按鈕操作並確認實際警戒、戰報與存檔。
   await page.evaluate(()=>{
    quick=true;S.turn=5;S.ar=1;S.alert=2;S.diplomat=B;S.board[33]=[];
    addPoint(33,R,true,6);addPoint(33,B,true,1);
    S.q=[coup(R,[33],0),turn(B)];render();resetView();
   });
   await click('fit');
   assert.equal(await page.locator('.truceFlag').count(),3);
   await click('region:2');assert.match(await page.locator('#dialog').innerText(),/本區停火/);await click('close');
   await click('pick:0');assert.match(await page.locator('#panel').innerText(),/立即和平終局.*藍方將獲勝/);
   await shot('warning');await click('pick:0');
   assert.match(await page.locator('.victory').innerText(),/國運平手，持有外交牌者獲勝/);
   assert(await page.evaluate(()=>S.winner===B&&S.alert===1&&S.vp===0&&!S.q.length));
   await page.reload();assert(await page.evaluate(()=>S.winner===B&&S.alert===1));
   await page.evaluate(()=>{
    beginGame('pair');quick=true;S.alert=3;S.ar=1;S.board[33]=[];
    addPoint(33,R,true,6);addPoint(33,B,true,1);
    for(let i of near[33])S.board[i]=dice(i).filter(d=>d.c!==B);
    S.q=[battle(R,[33],0),turn(B)];Math.random=()=>0;render();resetView()
   });
   await click('fit');await click('pick:0');await click('pick:0');
   assert.equal(await page.locator('.truceFlag').count(),1);
   assert.match(await page.locator('.orders').innerText(),/大局警戒 3 → 4。華北解除停火/);
   await shot('battle');await click('accept');
   assert(await page.evaluate(()=>S.alert===4&&!peace(13)&&peace(20)&&S.merit.R===1));
   if(mobile)await click('settings');
   await click('log');assert.match(await page.locator('#dialog').innerText(),/華北解除停火/);
   results.push({width:mobile?390:1440,rules:8,aid:hash(Buffer.from(aid)),peace:true,battle:true});
   await page.close()
  }
  assert.deepEqual(errors,[]);fs.writeFileSync('qa/alert-results.json',JSON.stringify({results,errors},null,2));
  console.log('八頁規則、速查表、戰場警告、和平比序、解除停火與戰報通過。')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
