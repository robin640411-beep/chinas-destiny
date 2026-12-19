const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const target=process.argv[2]||require('url').pathToFileURL(path.resolve('output/中國之命運_AI對戰.html')).href;
const count=Number(process.argv[3]||100),file=process.argv[4]||'output/中國之命運_快速模擬_'+count+'局完整記錄.json';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const p=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:930}}),errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
 p.on('worker',w=>console.log('Worker',w.url()));
 const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click();
 try{
  await p.goto(target);await click('sim');await p.waitForSelector('#simToggle:enabled');
  assert(await p.isChecked('#saveReports'));await click('sim:limit:'+count);
  await click('sim:toggle');
  const timer=setInterval(async()=>console.log(await p.locator('#simCount').textContent()),10000);
  try{await p.waitForFunction(()=>!document.querySelector('#simReview').disabled,null,{timeout:900000})}finally{clearInterval(timer)}
  assert.equal(await p.innerText('#simProgress'),'模擬完成');
  console.log(await p.innerText('#simCount'));await click('sim:review');
  await p.waitForFunction(n=>document.querySelector('#miCount')?.innerText.includes('· '+n+' 局'),count);
  const wait=p.waitForEvent('download',{timeout:120000});
  await p.locator('[data-mi="json"]').first().click();
  const download=await wait;
  console.log(download.suggestedFilename(),await p.innerText('#archiveStatus'));
  await download.saveAs(file);await p.screenshot({path:file+'.png'});
  const {games,validation}=JSON.parse(fs.readFileSync(file,'utf8'));
  console.log(file,fs.statSync(file).size,validation.complete,validation.issues.slice(0,4));
  assert.deepEqual(validation,{expected:count,complete:count,issues:[]});
  assert.equal(games.length,count);assert.equal(new Set(games.map(r=>r.game.id)).size,count);
  assert.equal(new Set(games.map(r=>r.game.batch)).size,1);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
