'use strict';
const simulation=(()=>{
 const storageKey='destiny.simulation.wins.v1',api=document.body.dataset.winApi;
 let full=true,session='',sessionIds=[];
 let ratings={R:1,B:1},limit=10,batchLimit=10,batch=[0,0],running=null,status='',notice='';
 let record,others={},temporary=false,dirty=false,busy=false,timer,urgent=false;
 const pair=()=>'X'+ratings.R+ratings.B;
 const total=([r,b])=>r+b;
 const add=([r,b],[x,y])=>[r+x,b+y];
 function read(){
  const raw=localStorage.getItem(storageKey);
  if(raw){
   const data=JSON.parse(raw);
   if(!/^[0-9a-f]{32}$/.test(data.source)||!data.pairs||Array.isArray(data.pairs)||
    !Object.entries(data.pairs).every(([k,v])=>/^[FPTX]?[0123]{2}$/.test(k)&&Array.isArray(v)&&v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=0)))throw Error('統計格式錯誤');
   return data
  }
  const source=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const data={source,pairs:{}};
  localStorage.setItem(storageKey,JSON.stringify(data));
  return data
 }
 const lock=fn=>navigator.locks?navigator.locks.request(storageKey,fn):Promise.resolve(fn());
 function refresh(){
  if(temporary)return;
  try{
   const next=read();
   if(next.source!==record?.source)others={};
   record=next
  }catch{temporary=true;record??={pairs:{}}}
 }
 function saveWin(key,side){
  refresh();
  const wins=record.pairs[key]??=[0,0];
  wins[side===R?0:1]++;
  if(!temporary)try{localStorage.setItem(storageKey,JSON.stringify(record))}catch{temporary=true}
  if(api&&!temporary){
   dirty=true;
   if(!timer)timer=setTimeout(sync,2200)
  }
 }
 // 只傳送這個瀏覽器的累計勝場。伺服器回傳其他裝置合計，未上傳的勝場也可立即顯示。
 function options(){
  return {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record),keepalive:true}
 }
 async function sync(){
  if(!api||temporary||!record)return;
  clearTimeout(timer);timer=null;
  if(busy){urgent=true;return}
  busy=true;
  const source=record.source;
  dirty=false;paint();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
   const resp=await fetch(api,{...options(),signal:controller.signal});
   if(!resp.ok)throw Error();
   const data=await resp.json();
   if(source===record.source){others=data.others;notice='私人站已同步'}
  }catch{
   dirty=true;notice='同步失敗，已保留本機勝場'
  }finally{
   busy=false;clearTimeout(timeout);paint();
   if(urgent){urgent=false;sync()}
  }
 }
 window.addEventListener('pagehide',()=>{
  if(api&&record&&!temporary&&(dirty||busy))fetch(api,options()).catch(()=>{})
 });
 window.addEventListener('storage',e=>{
  if(e.key===storageKey&&record){refresh();paint()}
 });
 function rate(w,n){return n?(100*w/n).toFixed(1)+'%':'—'}
 function paint(){
  if(!D.open||!$('#simProgress')||!record)return;
  const n=total(batch),k=pair();
  const player=(i)=>rate(batch[i],n);
  $('#simProgress').textContent=status;
  $('#simCount').textContent='本次已完成 '+n+(batchLimit?' / '+batchLimit:'')+' 局';
  for(const [i,p] of sides.entries()){
   $('#simRate'+p).textContent=player(i);
   $('#simWins'+p).textContent=batch[i]+' 勝'
  }
  $('#simBar').style.width=(n?batch[0]/n*100:50)+'%';
  $('#simBar').parentElement.classList.toggle('empty',!n);
  const history=(id,counts)=>{
   const [r,b]=counts,n=r+b,row=$('#'+id);
   row.querySelector('small').textContent=n+' 局';
   row.querySelector('.red').textContent=rate(r,n);
   row.querySelector('.blue').textContent=rate(b,n);
   row.querySelector('.redWins').textContent=r+' 勝';
   row.querySelector('.blueWins').textContent=b+' 勝'
  };
  history('simPair',add(record.pairs[k]||[0,0],others[k]||[0,0]));
  const totals=prefix=>[...Object.entries(record.pairs),...Object.entries(others)].reduce((a,[key,v])=>key.slice(0,-2)===prefix?add(a,v):a,[0,0]);
  history('simAll',totals('X'));
  for(const [id,prefix] of [['simTransfer','T'],['simPrior','P'],['simTemporary','F'],['simLegacy','']]){
   const old=totals(prefix);
   $('#'+id).hidden=!total(old);
   history(id,old)
  }
  $('#simSaved').textContent=temporary?'瀏覽器無法儲存，勝場只保留至本頁關閉':!api?'儲存於此瀏覽器':notice.startsWith('同步失敗')?notice:dirty||busy?'同步至私人站中…':notice;
  $('#simRetry').hidden=!api||temporary||!notice.startsWith('同步失敗')
 }
 function controls(){
  for(const b of D.querySelectorAll('.simChoices button')){
   const [,key,value]=b.dataset.act.split(':');
   b.setAttribute('aria-pressed',String(+value===(key==='limit'?limit:ratings[key])));
   b.disabled=!!running
  }
  $('#saveReports').disabled=!!running;
  $('#simReview').disabled=!!running;
  $('#simReview').textContent=total(batch)?'對戰資訊 · 本次報告':'對戰資訊';
  const button=$('#simToggle');
  button.classList.toggle('sub',!!running);
  button.classList.toggle('primary',!running);
  button.innerHTML=running?'停止模擬':icon('speed')+(limit?'開始模擬 '+limit+' 局':'開始連續模擬');
  paint()
 }
 async function open(){
  clearTimeout(botTimer);
  const choices=(key,label,list)=>'<div class="levelChoices simChoices" role="group" aria-label="'+label+'">'+
   list.map(([n,v])=>btn('sim:'+key+':'+n,v)).join('')+'</div>';
  const seat=p=>'<div class="simSeat '+p+'"><div>'+badge(p)+'<div><strong>'+title[p]+'</strong><small>'+faction(p)+' AI</small></div></div>'+
   choices(p,faction(p)+' AI 難度',levels.map((v,i)=>[i,v]))+
   '<div class="simResult"><b id="simRate'+p+'"></b><span id="simWins'+p+'"></span></div></div>';
  const row=(id,label)=>'<div class="simRow" id="'+id+'"><div>'+label+'<small></small></div><div><b class="red"></b><small class="redWins"></small></div><div><b class="blue"></b><small class="blueWins"></small></div></div>';
  popup('<h2>快速模擬</h2><p>雙方 AI 先輪選四區戰場，再自動對戰至分出勝負。採正式規則 120 張＋8 張擴充，共 128 張。佈局不限次數，跨回合保留。停止或關閉時只計入完局，原對局進度不變。</p>'+
   '<div class="simSeats">'+sides.map(seat).join('')+'</div><div class="simMeter empty"><div id="simBar"></div></div>'+
   '<div class="simLine"><span id="simCount"></span><span role="status" id="simProgress"></span></div>'+
   '<div class="simConfig">'+choices('limit','模擬局數',[[1,'1 局'],[10,'10 局'],[100,'100 局'],[0,'連續']])+
   '<button data-act="sim:toggle" id="simToggle" class="primary" disabled>準備中</button></div>'+
   '<div class="simReview"><label><input type="checkbox" id="saveReports" '+(full?'checked':'')+'> 完整記錄每局（含手牌、盤面及 AI 評分）</label>'+btn('sim:review','對戰資訊','sub','檢視對戰資訊').replace('<button','<button id="simReview"')+'</div>'+
   '<div class="simRow simHeading"><h3>歷史勝率</h3><span>紅方</span><span>藍方</span></div>'+
   row('simPair','目前難度組合')+row('simAll','128 張版合計')+row('simTransfer','120 張轉移版')+row('simPrior','舊版無轉移')+row('simTemporary','舊版臨時佈局')+row('simLegacy','舊版固定戰場')+
   '<div class="simFoot"><span>舊勝率保留，逐局資料見對戰資訊</span><span id="simSaved"></span><button data-act="sim:sync" id="simRetry" hidden>重試</button></div>','simDialog');
  $('#saveReports').onchange=e=>{full=e.target.checked};
  D.addEventListener('close',()=>{if(running)stop('已停止')},{once:true});
  const button=$('#simToggle');
  await lock(refresh);
  if(!button.isConnected||!D.open)return;
  button.disabled=false;controls();sync()
 }
 function stop(msg){
  if(!running)return;
  running.terminate();running=null;status=msg;
  if(D.open&&$('#simToggle'))controls();
  if(dirty||busy)sync()
 }
 function run(){
  batchLimit=limit;batch=[0,0];sessionIds=[];session=crypto.getRandomValues(new Uint32Array(3)).join('-');status='模擬中';
  let worker,url,task;
  const key=pair(),config={...ratings};
  const fail=e=>{
   if(running!==task)return;
   console.error(e);stop('模擬中斷，未完局不計')
  };
  async function complete(data){
   if(running!==task||!D.open)return;
   const winner=data?.game?.winner;
   if(data?.game?.error){Archive.stage(data);return fail(Error(data.game.error))}
   if(!sides.includes(winner))return fail(Error('未知結果'));
   try{
    await lock(()=>{
     if(running!==task||!D.open)return;
     data.game.batch=session;
     Archive.stage(data);sessionIds.push(data.game.id);
     saveWin(key,winner);
     batch[winner===R?0:1]++
    });
    if(running!==task||!D.open)return;
    const n=total(batch);
    if(batchLimit&&n>=batchLimit)return stop('模擬完成');
    status='第 '+(n+1)+' 局模擬中';
    paint();task.next()
   }catch(e){fail(e)}
  }
  try{
   const scripts=[...document.querySelectorAll('script[data-core]')];
   if(scripts.length)url=URL.createObjectURL(new Blob([scripts.map(s=>s.textContent).join('\n')],{type:'text/javascript'}));
   if(url||location.protocol!=='file:')worker=new Worker(url||assetUrl('sim-worker.js'))
  }catch{}finally{if(url)URL.revokeObjectURL(url)}
  if(worker){
   task={next:()=>worker.postMessage({ratings:config,settings:{full}}),terminate:()=>worker.terminate()};
   worker.onmessage=e=>complete(e.data);worker.onerror=fail
  }else{
   // 直接開啟未封裝的原始碼時，部分瀏覽器禁止讀取本機 Worker。
   let tick;
   task={next:()=>{tick=setTimeout(()=>{try{complete(simulateMatch(config,{full}))}catch(e){fail(e)}},0)},terminate:()=>clearTimeout(tick)}
  }
  running=task;controls();task.next()
 }
 function command(key,value){
  if(!key)return open();
  if(key==='sync')return sync();
  if(key==='toggle')return running?stop('已停止'):run();
  if(running)return;
  if(key==='review')return Insights.open(total(batch)?sessionIds.slice():null);
  if(key==='limit'){limit=+value;if(!total(batch))batchLimit=limit}
  else if(sides.includes(key)&&ratings[key]!==+value){ratings[key]=+value;batchLimit=limit;batch=[0,0];status=''}
  controls()
 }
 return {command}
})();
