'use strict';
// 玩家視角從頭到尾固定。對局可以暫停在任何一個待處理步驟，再從存檔重建計時。
const lobby=document.querySelector('#lobby');
const cpuTurn=()=>Boolean(!S.winner&&S.ai&&(watching()||current()===S.ai.side));
const viewSide=()=>watching()?S.ai.side:S.ai?other(S.ai.side):current();
const validIntel=v=>!v||Number.isInteger(v.turn)&&Array.isArray(v.scores)&&v.scores.every(k=>Object.hasOwn(CARDS,k)&&scoring(k));
const validAI=a=>!a||sides.includes(a.side)&&[0,1,2,3].includes(a.level)&&typeof a.fast==='boolean'
 &&Array.isArray(a.report)&&a.report.every(v=>typeof v==='string')
 &&validIntel(a.intel)&&validWatch(a.watch)&&(!a.watch||a.watch.rivals[a.side]===a.level);
const difficulty=['判斷較寬鬆，適合熟悉規則。','兼顧公開算牌、戰場佈局、受降轉折與會戰勝算。','具備跨回合長遠佈局：公開算牌、受降前瞻、潛伏拔釘、連環改星與留牌壓制。','最高強度博弈搜尋：統一淨 VP 勝率估值、多點光束搜尋、會戰／政變精確期望值展開與 2 層敵方反擊對抗前瞻（零作弊）。'];
let botTimer,thinkTimer,lobbySide=R,lobbyLevel=1,live=false,pausedAI=false,aiFocus=0,aiJobId=0,aiStepping=false,aiWorker=null,aiWorkerDead=false,aiWorkerFallback=null;
const sharedAssetsPrefix='assets/';
let imagesLoaded=false,imagesLoading=false;
const preloadedImages=[];
function collectGameImageUrls(){
 const urls=[],seen=new Set();
 const add=u=>{if(u&&!seen.has(u)){seen.add(u);urls.push(u)}};
 const isBundled=typeof asset==='function';
 const cssAsset=rel=>isBundled?asset(sharedAssetsPrefix+rel):sharedAssetsPrefix+rel;
 for(const rel of ['map.jpg','pieces.webp','E07.webp','E16.webp','L30.webp','L32.webp',
  'markers/field-star.webp','markers/field-removed.webp','markers/rail-broken.webp','markers/mob-red.webp','markers/mob-blue.webp']){
  add(cssAsset(rel));
 }
 add(assetUrl(sharedAssetsPrefix+'map.jpg'));
 add(assetUrl(sharedAssetsPrefix+'board.webp'));
 add(assetUrl('assets/cards/00.webp'));
 for(const id of Object.keys(CARDS)){
  add(assetUrl('assets/cards/'+id+'.webp'));
  if(!scoring(id))add(assetUrl(sharedAssetsPrefix+'art/'+id+'.webp'));
 }
 for(let i=1;i<=8;i++)add(assetUrl('assets/rules/p-'+i+'.jpg'));
 return urls
}
function ensureAllImagesLoaded(onReady){
 if(imagesLoaded){onReady();return}
 if(imagesLoading)return;
 imagesLoading=true;
 close();
 const urls=collectGameImageUrls(),total=urls.length;
 let done=0,idx=0,failed=0;
 const el=document.querySelector('#assetLoader');
 if(el){
  el.innerHTML='<div class="assetLoaderCard"><div class="assetLoaderMark">1927 · 1949</div><div class="assetLoaderTitle">正在載入遊戲圖案...</div><p class="assetLoaderSub">首次進入遊戲先載入全部版圖、標記、128 張卡牌與規則書圖檔，完成後自動開始。</p><div class="assetLoaderBar"><div class="assetLoaderFill" style="width:0%"></div></div><div class="assetLoaderStat">已載入 0 / '+total+' 張（0%）</div></div>';
  el.hidden=false
 }
 const fill=el?.querySelector('.assetLoaderFill'),stat=el?.querySelector('.assetLoaderStat'),titleEl=el?.querySelector('.assetLoaderTitle');
 const updateProgress=()=>{
  const pct=total?Math.min(100,Math.round(done*100/total)):100;
  if(fill)fill.style.width=pct+'%';
  if(stat)stat.textContent='已載入 '+done+' / '+total+' 張（'+pct+'%）'
 };
 const finish=()=>{
  imagesLoaded=true;imagesLoading=false;
  if(fill)fill.style.width='100%';
  if(titleEl)titleEl.textContent='全部圖案載入完成';
  if(stat)stat.textContent=failed?'已完成載入（'+(total-failed)+' / '+total+' 張），即將進入遊戲...':'已載入 '+total+' / '+total+' 張（100%），即將進入遊戲...';
  setTimeout(()=>{if(el)el.hidden=true;onReady()},180)
 };
 if(!total){finish();return}
 const loadOne=url=>new Promise(resolve=>{
  const img=new Image();
  img.decoding='async';
  let settled=false;
  const ok=()=>{if(settled)return;settled=true;clearTimeout(tm);preloadedImages.push(img);resolve(true)};
  const fail=()=>{if(settled)return;settled=true;clearTimeout(tm);failed++;resolve(false)};
  const tm=setTimeout(fail,8000);
  img.onload=()=>{
   if(typeof img.decode==='function')Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1200))]).then(ok);
   else ok()
  };
  img.onerror=fail;
  img.src=url
 });
 const worker=async()=>{
  while(idx<total){
   const u=urls[idx++];
   await loadOne(u);
   done++;
   updateProgress()
  }
 };
 const concurrency=Math.min(12,total);
 Promise.all(Array.from({length:concurrency},worker)).then(finish)
}
const hourglassSVG='<svg class="hgSvg" viewBox="0 0 64 64" aria-hidden="true">'+
 '<defs><linearGradient id="hgGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7dfa3"/><stop offset="55%" stop-color="#c99f55"/><stop offset="100%" stop-color="#8b6629"/></linearGradient>'+
 '<linearGradient id="hgSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffe5a3"/><stop offset="100%" stop-color="#d49b3a"/></linearGradient></defs>'+
 '<rect x="13" y="6" width="38" height="4.5" rx="2" fill="url(#hgGold)"/>'+
 '<rect x="13" y="53.5" width="38" height="4.5" rx="2" fill="url(#hgGold)"/>'+
 '<line x1="17.5" y1="10.5" x2="17.5" y2="53.5" stroke="#b9914b" stroke-width="2" stroke-linecap="round"/>'+
 '<line x1="46.5" y1="10.5" x2="46.5" y2="53.5" stroke="#b9914b" stroke-width="2" stroke-linecap="round"/>'+
 '<path d="M20 11 H44 C44 21 35 28 33.4 31.3 L33.4 32.7 C35 36 44 43 44 53 H20 C20 43 29 36 30.6 32.7 L30.6 31.3 C29 28 20 21 20 11 Z" fill="#102130c8" stroke="#e9c883" stroke-width="1.6"/>'+
 '<polygon class="hgSandTop" points="22,13 42,13 32,30.5" fill="url(#hgSand)"/>'+
 '<line class="hgStream" x1="32" y1="31" x2="32" y2="50.5" stroke="#ffd982" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3 2.5"/>'+
 '<polygon class="hgSandBot" points="32,33.5 22,51 42,51" fill="url(#hgSand)"/>'+
 '</svg>';
function showThinking(t){
 const el=document.querySelector('#aiThinking');
 if(!el||!S.ai||S.ai.level<2)return;
 const p=S.ai.side,sub=faction(p)+' · '+levels[S.ai.level]+' AI'+(t?.type?' · '+(t.type==='setup'?'開局部署':actInfo[t.type]||'結算事件'):'');
 if(el.hidden||!el.querySelector('.hgSvg')){
  el.innerHTML='<div class="aiThinkingCard"><div class="hgWrap">'+hourglassSVG+'</div><div class="aiThinkingTitle">AI思考中...</div><div class="aiThinkingMeta">'+badge(p)+'<span>'+sub+'</span></div></div>';
  el.hidden=false
 }else{
  const meta=el.querySelector('.aiThinkingMeta');
  if(meta)meta.innerHTML=badge(p)+'<span>'+sub+'</span>'
 }
}
function hideThinking(){
 clearTimeout(thinkTimer);
 const el=document.querySelector('#aiThinking');
 if(el&&!el.hidden)el.hidden=true
}
function cancelAI(){
 aiJobId++;aiWorkerFallback=null;clearTimeout(botTimer);hideThinking()
}
function getAIWorker(){
 if(aiWorkerDead||typeof Worker==='undefined')return null;
 if(aiWorker)return aiWorker;
 let url=null;
 try{
  const scripts=[...document.querySelectorAll('script[data-core]')];
  if(scripts.length)url=URL.createObjectURL(new Blob([scripts.map(s=>s.textContent).join('\n')],{type:'text/javascript'}));
  if(url||location.protocol!=='file:'){
   aiWorker=new Worker(url||assetUrl('sim-worker.js'));
   aiWorker.onerror=()=>{try{aiWorker?.terminate()}catch{}aiWorker=null;aiWorkerDead=true;const fb=aiWorkerFallback;aiWorkerFallback=null;if(fb)fb()}
  }
 }catch{aiWorker=null;aiWorkerDead=true}
 finally{if(url)URL.revokeObjectURL(url)}
 return aiWorker
}
function savedSummary(){
 const modeText=watching()?'AI 觀戰':S.ai?faction(other(S.ai.side))+'對戰'+levels[S.ai.level]+' AI':'同機雙人';
 const scoreText=S.winner?faction(S.winner)+'獲勝':S.vp?faction(leader())+'領先 '+Math.abs(S.vp)+' VP':'雙方平手';
 return '第 '+S.turn+' 回合 · '+phaseName()+' · '+scoreText+' · '+modeText
}
function openLobby(){
 cancelAI();aiStepping=false;close();
 lobbySide=S.ai&&!watching()?viewSide():R;lobbyLevel=watching()?1:S.ai?.level??1;
 $('#app').inert=true;lobby.hidden=false;
 const pdfBase=typeof asset==='function'?'https://robin640411-beep.github.io/chinas-destiny/pdf/':'pdf/';
 const lobbyDocs='<div class="lobbyDocs" aria-label="規則與手冊 PDF 下載">'+
 '<span class="lobbyDocsTitle">'+icon('book')+'官方規則與手冊下載（PDF）</span>'+
 '<div class="lobbyDocsLinks">'+
 '<a href="'+pdfBase+'中國之命運_正式規則書_戰略佈局版.pdf" target="_blank" rel="noopener">正式規則書</a>'+
 '<a href="'+pdfBase+'中國之命運_卡牌手冊_128張歷史考據與出處.pdf" target="_blank" rel="noopener">128 張卡牌手冊</a>'+
 '<a href="'+pdfBase+'中國之命運_新手實戰攻略手冊2.0_100局大師實測.pdf" target="_blank" rel="noopener">新手實戰攻略 2.0</a>'+
 '</div></div>';
 const factionButton=p=>'<button class="pickSide '+p+'" data-act="side:'+p+'" aria-pressed="false">'+
 '<span class="checked">'+icon('check')+'</span><span class="banner">'+badge(p)+'<span><strong>'+title[p]+'</strong><small>'+faction(p)+'　・　'+(p===R?'先手':'後手')+'</small></span></span></button>';
 lobby.innerHTML='<div class="lobbyFrame"></div><div class="lobbyBody">'+
 '<div class="dateMark">1927 <i></i> 1949</div><h1>中國之命運</h1>'+
 '<div class="lobbyLabel">選擇你的陣營</div><div class="sideChoices" role="group" aria-label="選擇你的陣營">'+sides.map(factionButton).join('')+'</div>'+
 '<div class="levelBar"><b>AI 難度</b><div class="levelChoices" role="group" aria-label="AI 難度">'+levels.map((v,i)=>'<button data-act="level:'+i+'" aria-pressed="false">'+v+'</button>').join('')+'</div></div>'+
 '<p id="levelInfo" aria-live="polite"></p>'+'<div class="startModes">'+btn('begin:solo','開始 AI 對戰','primary startSolo')+btn('watchSetup',icon('eye')+'AI 對 AI 觀戰','sub startWatch')+btn('sim',icon('speed')+'快速模擬','sub startSim')+'</div>'+
 (live?'<div class="resumeWrap">'+btn('resume',icon('undo')+'<span class="resumeText"><strong>回到上次遊戲進度</strong><small>'+savedSummary()+'</small></span>','returnGame resumeBtn')+'</div>':'')+
 '<div class="lobbyLinks">'+btn('demo',icon('book')+'實戰教學','tuLink')+btn('teach','圖文練習')+btn('guide',icon('target')+'實戰攻略','tuLink')+btn('info',icon('log')+'對戰資訊','infoLink')+btn('begin:pair','同機雙人')+btn('import','匯入存檔')+btn('rules','遊戲規則')+btn('expansion','新增卡牌')+btn('changelog','更新說明')+'</div>'+
 lobbyDocs+'</div>';
 updateLobby();lobby.scrollTop=0
}
function updateLobby(){
 for(const b of lobby.querySelectorAll('[aria-pressed]'))b.setAttribute('aria-pressed',String(['side:'+lobbySide,'level:'+lobbyLevel].includes(b.dataset.act)));
 $('#levelInfo').textContent=difficulty[lobbyLevel];
}
function leaveLobby(){
 lobby.hidden=true;$('#app').inert=false;live=true;close();scheduleAI()
}
function beginGame(mode){
 ensureAllImagesLoaded(()=>{
  const fast=S.ai?.fast??false;
  cancelAI();aiStepping=false;back=[];pausedAI=false;aiFocus=0;
  fresh();
  if(mode==='watch')initWatch(fast);
  else if(mode==='solo'){
   S.ai={side:other(lobbySide),level:lobbyLevel,fast,report:[]};
   note('你執'+faction(lobbySide)+'，'+levels[lobbyLevel]+' AI 執'+faction(S.ai.side)+'。')
  }
  viewer=viewSide();inspect=false;resetView(true);$('#curtain').hidden=true;
  leaveLobby();render();storeGame();ping()
 })
}
function selectMode(v){
 if(!live){beginGame(v);return}
 const detail=v==='pair'?'同機雙人':faction(lobbySide)+'玩家對戰'+levels[lobbyLevel]+' AI';
 popup('<h2>開始新局？</h2><p>'+detail+'。確認後會取代目前的自動存檔。</p>'+btn('new:'+v,'確認重新開局','primary wide')+btn('close','返回選擇','sub wide'))
}
function speedButton(cls='chip'){
 return btn('pace',icon('speed')+(S.ai.fast?'AI 快速':'AI 原速'),cls,S.ai.fast?'改為一般速度':'加快 AI 行動')
}
function switchPace(){
 S.ai.fast=!S.ai.fast;storeGame();hand();
 if(D.open)settings();else flash(S.ai.fast?'AI 快速行動':'AI 一般速度');
 scheduleAI()
}
function scheduleAI(){
 cancelAI();
 if(!cpuTurn()||needsHandoff()||D.open||document.body.classList.contains('bigMap')||!lobby.hidden||!live||pausedAI){
  if(!cpuTurn()||needsHandoff()||S.winner)aiStepping=false;
  return
 }
 const t=now(),msg=t.type==='message'&&!t.private,job=aiJobId,started=performance.now();
 const delay=S.ai.fast?(msg?340:65):msg?2350:['turn','headline'].includes(t.type)?780:t.type==='setup'?350:455;
 const useModal=S.ai.level>=2&&!msg;
 const immediate=useModal&&(!aiStepping||['turn','headline','draft','extra'].includes(t.type)||t.type==='setup'&&!t.used?.length);
 const canRun=()=>job===aiJobId&&t===now()&&cpuTurn()&&!needsHandoff()&&lobby.hidden&&!D.open&&!document.body.classList.contains('bigMap')&&!pausedAI;

 function commitDecision(d,rng){
  if(!canRun())return;
  hideThinking();
  const old=JSON.stringify(S);
  try{
   if(S.match&&typeof rng==='number')S.match.rng=rng;
   const from=S.log.length;
   const wSnap=watching()&&typeof watchSnapBefore==='function'?watchSnapBefore(t,d):null;
   aiFocus=d.kind==='choose'?options(t)[d.index]?.site||0:0;
   aiStepping=true;
   applyDecision(d);
   if(watching())watchRecord(t,d,wSnap);
   // 紀錄只截取規則公開寫入的內容，私下選牌、檢視手牌不會傳到戰報。
   if(!Number.isInteger(S.ai.reportFrom)||!watching()&&(['turn','headline'].includes(t.type)||t.type==='setup'&&t.used.length===1||S.log.slice(S.ai.reportEnd,from).some(l=>l.start))){
    S.ai.reportFrom=from;S.ai.report=[]
   }
   S.ai.reportEnd=S.log.length;
   if(S.ai.intel&&S.ai.intel.turn!==S.turn)delete S.ai.intel;
   S.ai.report.push(...S.log.slice(from).map(l=>l.msg));
   if(!cpuTurn()||needsHandoff()||S.winner)aiStepping=false;
   back=[];storeGame();render();
   if(!cpuTurn()||needsHandoff())ping(S.winner?800:575)
  }catch(e){
   console.error(e);Archive.failure(e);S=JSON.parse(old);pausedAI=true;aiStepping=false;hideThinking();render()
  }
 }

 function runSync(){
  if(!canRun())return;
  const old=JSON.stringify(S);
  try{
   commitDecision(decide())
  }catch(e){
   console.error(e);Archive.failure(e);S=JSON.parse(old);pausedAI=true;aiStepping=false;hideThinking();render()
  }
 }

 if(useModal){
  if(immediate)showThinking(t);
  else thinkTimer=setTimeout(()=>{if(canRun())showThinking(t)},140);
  const w=getAIWorker();
  if(w){
   aiWorkerFallback=()=>{if(canRun())botTimer=setTimeout(runSync,Math.max(0,delay-(performance.now()-started)))};
   w.onmessage=e=>{
    const data=e.data;
    if(!data||data.id!==job||!canRun())return;
    aiWorkerFallback=null;
    if(data.error){
     console.error(data.error);aiWorkerDead=true;runSync();return
    }
    if(!immediate)clearTimeout(thinkTimer);
    const wait=Math.max(0,delay-(performance.now()-started));
    if(wait<=12)commitDecision(data.d,data.rng);
    else botTimer=setTimeout(()=>commitDecision(data.d,data.rng),wait)
   };
   try{
    w.postMessage({kind:'decide',id:job,state:S,level:S.ai.level});
    return
   }catch{aiWorkerFallback=null;aiWorkerDead=true}
  }
  botTimer=setTimeout(runSync,Math.max(delay,immediate?60:0));
  return
 }

 botTimer=setTimeout(runSync,delay)
}
function aiPanel(t){
 if(needsHandoff())return handoffPanel(t);
 const p=S.ai.side;
 let h='<div class="eyebrow">'+badge(p)+levels[S.ai.level]+' AI · '+faction(p)+'</div>';
 if(pausedAI)return h+'<h2>AI 行動已暫停</h2><p>已復原至上一個步驟。</p>'+btn('retry','重新嘗試','primary wide')+btn('settings','遊戲選單','sub wide');
 if(t.type==='message'&&!t.private){
  h+='<h2>'+t.label+'</h2><p>'+t.text+'</p>';
  if(t.rolls)h+='<div class="rolls">'+t.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>';
  if(t.cards&&(t.label==='頭條揭曉'||t.cards.every(scoring)))h+='<div class="reveal">'+t.cards.map(id=>btn('see:'+id,printed(id))).join('')+'</div>'
 }else{
  let text=t.type==='setup'?'開局部署':actInfo[t.type]||'結算事件';
  h+='<h2>'+text+'<span class="thinking"><i></i><i></i><i></i></span></h2>';
  if(t.type==='draft')h+=draftTrack();
  else if(t.type==='setup')h+='<p>剩餘 '+t.n+' 點　'+t.used.map(name).join('、')+'</p>';
  else if(t.type==='headline')h+='<p>雙方選定後同時揭曉。</p>';
  else{
   if(S.last&&t.type!=='turn')h+=btn('see:'+S.last,icon('cards')+' '+cardName(S.last),'source');
   if(t.type==='support')h+='<p>'+name(t.i)+' · 支援 '+(t.a.map(name).join('、')||'尚未指定')+'</p>';
   else if(t.type==='place')h+='<p>剩餘 '+t.n+' Ops</p>';
   else h+='<p>'+(watching()?'本方行動結束後，等待你確認換邊。':'輪到你做決定時會自動停下。')+'</p>';
  }
 }
 return h+reportButton()
}
function reportButton(){
 const rows=aiRows();
 return rows.length?btn('report',icon('log')+'<span>AI 戰報　›</span><small>'+shortReport(rows).join('　')+'</small>','report'):''
}
function showReport(){
 showJournal('all',true)
}
