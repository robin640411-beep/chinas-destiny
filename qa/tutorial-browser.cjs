const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],dir='tmp/tutorial';
 fs.mkdirSync(dir,{recursive:true});
 try{
  for(const width of [1440,390,320]){
   const phone=width<500;
   const page=await browser.newPage({viewport:{width,height:phone?844:910},isMobile:phone,hasTouch:phone});
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   page.on('requestfailed',r=>errors.push(r.url().slice(0,80)));
   page.setDefaultTimeout(4000);
   const click=a=>page.locator('[data-tu="'+a+'"]').first().click(),act=a=>page.locator('[data-act="'+a+'"]:visible').first().click();
   const url=p=>pathToFileURL(path.resolve(p)).href;
   const shot=label=>page.screenshot({path:dir+'/'+width+'-'+label+'.png'});
   const check=async id=>{
    let over=await page.locator('.tuBody').evaluate(el=>el.scrollWidth-el.clientWidth);
    if(over>1)errors.push([width,id,over]);
   };
   await page.goto(url(width===1440?'output/中國之命運_互動教學.html':width===390?'output/中國之命運_AI對戰.html':'destiny/dist/index.html'));
   if(!phone)await page.locator('[data-guide=exit]').click();
   await act('teach');
   await page.locator('#tuDrill').waitFor();
   await shot('start');
   await click('index');await check('index');
   await page.fill('#tuSearch','軍閥');assert.ok(await page.locator('#tuContents button').count()>=2);
   await page.fill('#tuSearch','');assert.equal(await page.locator('#tuContents button').count(),21);
   await click('go:20');assert.doesNotMatch(await page.locator('.tuHero').innerText(),/undefined/);
   await click('index');await click('go:7');await shot('rail');
   await click('cards');assert.equal(await page.locator('#tuResults button').count(),128);
   await page.fill('#tuCards','l47');await click('face:L47');await page.locator('.tuRef img').evaluate(i=>i.decode());
   await click('back');assert.equal(await page.locator('#tuResults button').count(),1);
   await click('lesson');await click('book');
   for(let i=1;i<=8;i++){await click('page:'+i);await page.locator('.tuRef img').evaluate(i=>i.decode())}
   await click('back');assert.match(await page.locator('.tuHero h2').innerText(),/支援/);
   await click('practice');await check('practice');
   for(const k of ['card','event','battle','23','13','14','20'])await click('do:'+k);
   await shot('practice');await check('support');
   for(const k of ['roll','assign','20','20','20','23','23'])await click('do:'+k);
   assert.match(await page.locator('.tuBody').innerText(),/被截斷/);
   for(const k of ['start','card','battle','23','14','20','roll','assign','14','14','23','23'])await click('do:'+k);
   assert.match(await page.locator('.tuBody').innerText(),/仍可沿線通車/);
   await click('lab');await check('lab');assert.match(await page.locator('#tuCalc').innerText(),/各扣 2 點/);
   await page.selectOption('#tuX','0');await page.selectOption('#tuY','6');assert.match(await page.locator('#tuCalc').innerText(),/進攻方應扣 2 點/);
   await click('try:coup');assert.match(await page.locator('#tuCalc').innerText(),/平手算失敗/);
   await page.selectOption('#tuX','5');assert.match(await page.locator('#tuCalc').innerText(),/和平勝負/);
   await click('try:score');await shot('score');await check('score');
   for(const i of [20,23,26,27])await click('star:'+i);
   assert.match(await page.locator('#tuCalc').innerText(),/零戰場/);
   await click('star:20');assert.match(await page.locator('#tuCalc').innerText(),/紅方立即勝利/);
   await click('owner:20');assert.doesNotMatch(await page.locator('#tuCalc').innerText(),/紅方立即勝利/);
   await click('index');await click('go:0');
   const count=await page.evaluate(()=>{
    const a=s=>document.querySelector(s),tap=id=>a('[data-tu="'+id+'"]').click();
    let q=0,overflow=[];
    for(let n=0;n<80&&a('#tuDrill');n++){
     const body=a('.tuBody');if(body.scrollWidth>body.clientWidth+1)overflow.push([n,body.scrollWidth-body.clientWidth]);
     for(let i=0;i<a('.tuChoices').children.length;i++){
      tap('pick:'+i);if(!a('.tuReply').innerText)throw Error('missing explanation');
      if(a('[data-tu=next]'))break
     }
     if(!a('.tuCorrect'))throw Error('incorrect feedback');
     q++;tap('next')
    }
    return [q,overflow,a('.tuEnd')?.innerText,localStorage.getItem('destiny.opponent.v1')]
   });
   assert.equal(count[3],null);assert.equal(count[0],44);assert.match(count[2],/已完成全部課程/);
   if(count[1].length)errors.push([width,count[1]]);
   await act('close');await shot('lobby');await act('begin:pair');
   if(await page.locator('[data-act=ready]').isVisible())await act('ready');
   const before=await page.evaluate(()=>JSON.stringify(S));await act('rules');await act('teach');await click('index');await click('go:2');
   assert.match(await page.locator('.tuHero h2').innerText(),/輪選/);
   await click('pick:1');await click('pick:0');await click('next');await act('close');
   assert.equal(await page.evaluate(()=>JSON.stringify(S)),before);
   await act('rules');await act('teach');assert.match(await page.locator('.tuDrillTop').innerText(),/2 \/ 2/);
   console.log({width,questions:count[0],errors});await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
