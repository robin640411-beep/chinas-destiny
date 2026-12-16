const {chromium}=require('playwright'),assert=require('assert').strict,fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],results=[];
 const url=pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.setDefaultTimeout(3500);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
 const shot=async k=>{await page.waitForTimeout(100);await page.screenshot({path:'qa/atlas-'+k+'.png'})};
 const click=a=>page.locator('[data-act="'+a+'"]:visible').first().click();
 const originalMap=p=>p.evaluate(()=>{for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));render();storeGame()});
 await page.goto(url);await click('begin:solo');await originalMap(page);
 const check=()=>page.evaluate(()=>{
  let map=$('#map').getBoundingClientRect(),nodes=[...document.querySelectorAll('.node,.regionScore')];
  const frame=$('#atlas').getBoundingClientRect();
  const rect=b=>[b,...b.querySelectorAll('.stack:not(:empty)')].map(el=>el.getBoundingClientRect()).filter(r=>r.width);
  let clashes=[],miss=[],blocked=[],maxError=0;
  const overlap=(r,s)=>Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>.5&&Math.min(r.right,s.right)-Math.max(r.left,s.left)>.5;
  nodes.forEach((b,i)=>{
   const box=rect(b);
   for(let c of nodes.slice(i+1))if(box.some(r=>rect(c).some(s=>overlap(r,s))))clashes.push(b.dataset.act+' '+c.dataset.act);
   if(box.some(r=>[$('#tools'),$('#legend'),$('#localScore')].some(k=>overlap({left:Math.max(frame.left,r.left),right:Math.min(frame.right,r.right),top:Math.max(frame.top,r.top),bottom:Math.min(frame.bottom,r.bottom)},k.getBoundingClientRect()))))blocked.push(b.dataset.act);
   if(i<41){
    const [x,y]=coords[i],r=$('[data-geo="'+(i+1)+'"]').getBoundingClientRect();
    maxError=Math.max(maxError,Math.abs((r.x+r.width/2-map.left)/map.width*1248-x),Math.abs((r.y+r.height/2-map.top)/map.height*832-y))
   }
   const r=box[0];if(atlasZoom<=1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)miss.push(b.dataset.act)
  });
  return {w:innerWidth,h:innerHeight,z:atlasZoom.toFixed(2),compact:$('#map').classList.contains('compact'),font:getComputedStyle($('#map')).fontSize,clashes,miss,blocked,maxError}
 });
 await shot('start');console.log(await check());
 await click('region:2');await shot('east-score');await click('focus:2');await shot('east');await click('fit');
 await click('bigMap');await shot('expanded');await click('bigMap');
 // 測試全部槽位都放三顆骰時的標籤間距，不儲存假盤面。
 await page.evaluate(()=>{for(let i of all)while(dice(i).length<3)dice(i).push({n:4,c:Y});render()});
 for(let [width,height] of [[1440,900],[1280,800],[1024,768],[960,640],[1920,1080],[1600,760],[820,1180],[768,1024],[390,844],[375,667],[320,568],[854,480],[1366,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(75);
  for(let z of [.75,1,1.25,1.6,2,2.5,3,4,5]){
   await page.evaluate(z=>{resetView();magnify(z)},z);
   let data=await check();results.push(data);
   if(data.clashes.length||data.miss.length||z===1)console.log(width,z,data.clashes.length,data.clashes.slice(0,9),data.miss,data.blocked);
   if(z===1&&[1440,1024,390,768,375,320].includes(width)||width===390&&z===2||width===1440&&z===1.6)await shot(width+'-'+z);
  }
 }
 await page.setViewportSize({width:1440,height:900});await page.reload();await page.waitForSelector('.node');await click('fit');
 await page.mouse.move(666,368);await page.mouse.wheel(0,-370);
 await page.waitForTimeout(210);
 assert(await page.evaluate(()=>atlasZoom>1&&now().n===7));await shot('wheel');
 await page.mouse.move(666,368);await page.mouse.down();await page.mouse.move(776,396,{steps:8});await page.mouse.up();
 assert(await page.evaluate(()=>now().n===7&&!D.open));
 await click('fit');await click('site:19');assert(await page.evaluate(()=>now().n===6));
 await click('scale');await click('zoomTo:300');
 assert(await page.evaluate(()=>Math.abs(atlasZoom-3)<.01));await page.keyboard.press('0');
 for(let z=0;z<4;z++){
  await click('region:'+z);assert(await page.evaluate(z=>D.innerText.includes(zones[z])&&D.innerText.includes('在場')&&D.innerText.includes('支配')&&D.innerText.includes('全面控制'),z));await click('close')
 }
 assert(await page.evaluate(()=>stats(1).R.pts===4&&$('[data-act="region:1"] .projected').innerText.includes('紅 4')));
 await click('undo');assert(await page.evaluate(()=>stats(1).R.pts===0&&$('[data-act="region:1"] .projected').innerText.includes('紅 0')));
 for(let k=0;k<6;k++){
  await click('jump');await click('focus:'+k);await page.waitForTimeout(70);
  let hidden=await page.evaluate(k=>{
   const box=$('#atlas').getBoundingClientRect();
   return (k<4?area(k):[k+36]).filter(i=>{
    const r=$('[data-act="site:'+i+'"]').getBoundingClientRect();
    return r.left<box.left-1||r.top<box.top-1||r.right>box.right+1||r.bottom>box.bottom+1
   })
  },k);
  assert.deepEqual(hidden,[],'focus '+k+' clipped '+hidden);
 }
 await click('fit');
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 mobile.setDefaultTimeout(3000);mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(url);
 const tap=a=>mobile.locator('[data-act="'+a+'"]:visible').first().tap();
 await tap('begin:solo');await originalMap(mobile);await tap('fit');await tap('region:2');await tap('focus:2');
 await tap('fit');await tap('site:19');assert(await mobile.evaluate(()=>atlasZoom>1&&now().n===7));
 await tap('site:19');assert(await mobile.evaluate(()=>now().n===6));
 await tap('undo');await tap('fit');
 const touch=await mobile.context().newCDPSession(mobile);
 const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 await send('touchStart',[[116,210],[202,210]]);
 await send('touchMove',[[90,207],[235,215]]);
 await send('touchMove',[[58,207],[265,217]]);
 await send('touchEnd',[]);
 await mobile.waitForTimeout(150);
 assert(await mobile.evaluate(()=>atlasZoom>2&&now().n===7&&!D.open));
 const before=await mobile.evaluate(()=>cameraX);
 await send('touchStart',[[170,264]]);await send('touchMove',[[204,270]]);await send('touchMove',[[248,270]]);await send('touchEnd',[]);
 assert(await mobile.evaluate(x=>cameraX<x-20&&now().n===7&&!D.open,before));
 await tap('bigMap');await tap('fit');await mobile.screenshot({path:'qa/atlas-full-phone.png'});await tap('bigMap');
 assert(await mobile.evaluate(()=>!document.body.classList.contains('bigMap')));
 console.log('Touch pinch, drag, focus, score update & undo OK');
 assert(results.every(r=>r.clashes.length+r.miss.length+r.blocked.length===0&&r.maxError<.001));
 assert.deepEqual(errors,[]);
 fs.writeFileSync('qa/atlas-results.json',JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
