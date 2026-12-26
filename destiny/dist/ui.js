'use strict';
const $=s=>document.querySelector(s), D=$('#dialog');
const symbols={
 speed:'M3 5l8 7-8 7ZM13 5l8 7-8 7Z',
 book:'M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 1-4-3-9-1ZM12 5v16',
 log:'M3 5v5h5M3.5 10A9 9 0 1 1 4 16M12 7v6l4 2',
 menu:'M4 6h16M4 12h16M4 18h16',
 settings:'M5 3v18M12 3v18M19 3v18M2 8h6M9 16h6M16 7h6',
 undo:'M10 4 3 10l7 6M3 10h10q8 0 8 9',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',close:'M5 5l14 14M5 19 19 5',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 12h6M12 9v6',
 flag:'M5 22V4q3-3 8-1t8 0v11q-4 2-8 0t-8 0',
 check:'M3 13l6 6L21 5',cards:'M7 3h13v16H7zM4 6H2v16h13',
 layer:'M2 8 12 3l10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM12 7v6M12 16v.2',
 eye:'M1 12Q12 -4 23 12 12 28 1 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 sort:'M3 6h18M3 12h12M3 18h6',
 info:'M12 7v.1M12 11v6M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
 chart:'M3 20h18M6 16V9m6 7V3m6 13v-5',
 save:'M4 3h13l4 4v14H3V3ZM7 3v7h10V3M7 21v-7h10v7',
 sound:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 target:'M2 12h6m8 0h6M12 2v6m0 8v6M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
 auto:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z'
};
const icon=k=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[k]+'"/></svg>';
const btn=(action,html,cls='',label='')=>'<button class="'+cls+'" data-act="'+action+'" '+(label?' title="'+label+'" aria-label="'+label+'"':'')+'>'+html+'</button>';
const ib=(a,k,l)=>btn(a,icon(k),'iconbtn',l);
const badge=p=>'<i class="coin '+p+'"></i>';
const die=(c,n)=>'<i class="die '+c+' n'+n+'" aria-label="'+color[c]+n+'">'+[[0],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n].map(k=>'<b style="grid-area:'+(1+Math.floor(k/3))+'/'+(k%3+1)+'"></b>').join('')+'</i>';
const showDice=i=>dice(i).map(d=>die(d.c,d.n)).join('');
const assetVer=document.documentElement.dataset.v||'20261219';
const assetUrl=p=>typeof asset==='function'?asset(p):p+'?v='+assetVer;
const printed=(id,cls='')=>'<img class="printed '+cls+'" src="'+assetUrl('assets/cards/'+id+'.webp')+'" alt="'+(id==='00'?'牌背':cardName(id))+'">';
const key='destiny.opponent.v1',phases=['內戰前期','全面抗戰','國共決戰'],years=['1927 – 1936','1937 – 1945','1945 – 1949'];
let viewer=R,back=[],muted=false,quick=false,sorted=false,inspect=false,allowClick=true,optionList=[],snd,flashTimer,over=-1;
const memory=k=>{try{return localStorage.getItem(k)}catch{return null}};
let restored=false;
try{let save=JSON.parse(memory(key));if(save?.version===1&&validAI(save.ai)&&validFields(save)&&validRails(save)&&validDiplomat(save)){S=save;restored=true}else fresh()}catch{fresh()}
viewer=viewSide();muted=memory('destiny.mute')==='yes';quick=memory('destiny.open')==='yes';
function storeGame(){if(TableGuide.active)return true;Archive.save();try{localStorage.setItem(key,JSON.stringify(S));return true}catch{flash('無法自動儲存，請使用選單匯出存檔');return false}}
function flash(s){$('#toast').textContent=s;$('#toast').classList.add('shown');clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('#toast').classList.remove('shown'),2300)}
function ping(f=480){
 if(muted)return;try{snd??=new AudioContext();let o=snd.createOscillator(),g=snd.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.038,snd.currentTime);g.gain.exponentialRampToValueAtTime(.0001,snd.currentTime+.16);o.connect(g);g.connect(snd.destination);o.start();o.stop(snd.currentTime+.17)}catch{}
}
function popup(html,cls=''){
 if(typeof cancelAI==='function')cancelAI();
 D.className=cls;D.innerHTML=ib('close','close','關閉')+html;if(!D.open)D.showModal();D.scrollTop=0
}
function close(){D.close();D.innerHTML=''}
function change(fn,undo=false){
 document.body.classList.remove('bigMap');
 let old=JSON.stringify(S),p=current();
 close();try{fn()}catch(e){if(!TableGuide.active)Archive.failure(e);S=JSON.parse(old);console.error(e);flash('操作未完成，已復原。');return}
 if(undo&&current()===p&&['setup','place'].includes(now()?.type))back.push(old);else back=[];
 if(!S.ai&&current()!==viewer&&!S.winner&&!quick)hideFor(current());
 aiFocus=0;viewer=viewSide();storeGame();render();ping(S.winner?800:undo?320:515)
}
function hideFor(p){
 if(S.ai)return;
 let el=$('#curtain');el.hidden=false;
 el.innerHTML='<div class="pass">'+printed('00','backCard')+badge(p)+'<div class="kicker">第 '+S.turn+' 回合　 · 　'+phaseName()+'</div><h1>請交給'+faction(p)+'玩家</h1><p>確認對方已移開視線，再查看手牌。</p>'+btn('ready','我是'+faction(p)+'，繼續遊戲','primary')+'</div>'
}
function phaseName(){return S.winner?'終局':now()?.type==='draft'?'選定戰場':S.ar<0?'開局部署':S.ar===0?'頭條新聞':'行動輪 '+S.ar+' ／ '+Math.max(maxAR(),S.ar)}
function bookNote(page){
 if(+page===1)return '新局採正式規則 120 張＋8 張擴充，共 128 張。第 3、4 回合依第 5、6、8 頁禁止國共互相政變，含外交格。';
 return [2,4].includes(+page)?'本頁採正式規則 120 張＋8 張擴充，共 128 張。前期 38、中期 41、後期 48 張，另有 C00。':'';
}
function header(){
 const side=p=>btn('status',badge(p)+'<span><strong>'+title[p]+(watching()||S.ai?.side===p?'<em class="cpuMark">AI</em>':'')+'</strong><small>戰功 '+S.merit[p]+'　動員 '+S.mob[p]+'</small></span>','country '+p);
 $('#header').innerHTML='<div class="logo"><strong>中國之命運</strong><span>1927 <em></em> 1949</span></div><div class="score">'+side(B)+'<div class="scoreTracks">'+btn('status','<div>天命國運 <b>'+(S.vp?color[leader()]+' +'+Math.abs(S.vp):'0')+'</b></div><div class="bar"><i style="left:'+Math.max(0,Math.min(100,50+2.5*S.vp))+'%"></i></div>','scale')+movementTrack()+'</div>'+side(R)+'</div><nav>'+btn('rules',icon('book')+'<span>規則</span>','navitem','遊戲規則')+btn('log',icon('log')+'<span>紀錄</span>','navitem','對局紀錄')+ib('settings','menu','遊戲選單')+'</nav>'+tableStatus()
}
function mobVisual(large=false){
 const cells=mobText.map((_,i)=>{
  const even=i>0&&i%2===0,rHere=S.mob.R===i,bHere=S.mob.B===i,both=rHere&&bHere;
  const tokens=(rHere?'<i class="mobToken R'+(both?' stacked':'')+'" title="紅方"></i>':'')+(bHere?'<i class="mobToken B'+(both?' stacked':'')+'" title="藍方"></i>':'');
  return '<span class="mobCell'+(even?' priv':'')+(i===0?' zero':'')+(rHere||bHere?' occupied':'')+(both?' both':'')+'"><b>'+i+'</b>'+tokens+(large&&even?'<small>特權</small>':'')+'</span>'
 }).join('');
 return '<span class="mobRail'+(large?' large':'')+'">'+cells+'</span>'
}
function movementTrack(){
 return btn('mobility','<span class="mobTitle">政經動員</span><span class="mobSummary"><i class="mobToken R mini"></i><b>'+S.mob.R+'</b><i class="mobToken B mini"></i><b>'+S.mob.B+'</b></span>'+mobVisual(false),'movement','政經動員軌，紅方第 '+S.mob.R+' 格，藍方第 '+S.mob.B+' 格，查看門檻與獎勵');
}
function tableStatus(){
 const cards=S.active.map(id=>btn('see:'+id,printed(id)+'<span>'+cardName(id)+'</span>','resident',cardName(id))).join('');
 return '<section class="tableStatus">'+btn('residents','駐場牌 · '+S.active.length,'residentCount','查看全部駐場牌')+'<div class="residents">'+(cards||'尚無駐場牌')+'</div></section>'
}
function movementDetails(){
 const rows=mobil.slice(1).map(([ops,d],j)=>{
  const n=j+1,at=[R,B].filter(p=>S.mob[p]===n).map(p=>color[p]).join('');
  const privilege=n%2?'':Math.min(S.mob.R,S.mob.B)>=n?'（已抵銷）':Math.max(S.mob.R,S.mob.B)>=n?'（'+(S.mob.R>S.mob.B?'紅':'藍')+'方生效）':'';
  return '<tr><td>'+n+' '+at+'</td><td>'+ops+'</td><td>≥ '+d+'</td><td>'+mobText[n]+privilege+'</td></tr>'
 }).join('');
 popup('<h2>政經動員軌</h2><div class="mobLegend"><span><i class="mobToken R"></i>紅方第 '+S.mob.R+' 格</span><span><i class="mobToken B"></i>藍方第 '+S.mob.B+' 格</span></div>'+mobVisual(true)+'<table><tr><th>格</th><th>OP</th><th>d10</th><th>獎勵與特權</th></tr>'+rows+'</table><p>從第 0 格出發。投入足夠 OP 並擲達門檻，前進一格。對方追到同一偶數格時，該格特權抵銷。</p>','wideModal')
}
function compass(){
 return '<svg class="compass" viewBox="-50 -56 100 108" fill="none" stroke="currentColor"><circle r="33"/><circle r="29"/><circle r="25" stroke-dasharray="1 3"/>'+range(0,7).map(i=>'<g transform="rotate('+i*45+') scale('+(i%2?.58:1)+')"><path d="M0 -42L-7 0H7Z" fill="#f5e7c5"/><path d="M0 -42V0H7Z" fill="currentColor"/></g>').join('')+'<circle r="5" fill="#eddaaa"/><text y="-46" text-anchor="middle" fill="currentColor" font-size="11">N</text></svg>'
}
const actInfo={draft:'選定開局戰場',layout:'戰略佈局',gain:'分配增援',place:'放置影響力',damage:'分配損失',battle:'指定會戰目標',support:'調集支援',coup:'指定政變骰',convertPick:'選擇收編骰',split:'拆分骰子',merge:'合併骰子',headline:'暗選頭條',turn:'選擇行動牌',extra:'額外行動輪'};
function timeline(){
 return '<div class="era '+viewer+' epoch'+era()+'"><div class="eraTitle"><strong>'+phases[era()]+'</strong><span>'+years[era()]+'</span></div><div class="round"><span>回合</span>'+range(1,7).map(i=>'<b class="'+(i===S.turn?'here':i<S.turn?'past':'')+'">'+i+'</b>').join('')+'</div></div>'
}
const alertRule='★ 戰場格會戰分出至少 2:1 的勝負，或任一地點雙方最終戰力皆達 10，警戒當場 ＋1。★ 戰場格政變（目標非白骰）：非停戰區成功時警戒 −1、失敗無額外懲罰；停戰區成功時警戒 ＋1、失敗（含平手）對手獲得 ＋1 VP。白骰政變與一般格／外交格政變無額外影響。單次最多升 1 格，上限 5。回合末先結算戰功差額，再看雙方戰功是否皆為 0，皆為 0 才降 1 格。';
const alertLabel=()=>['','全面和平','僅華中可戰','華東、華北停火','華東停火','全面烽火'][S.alert];
function statusFoot(){
 return '<footer>'+btn('status',icon('shield')+'<span>大局警戒</span><strong>'+S.alert+'</strong><small>'+alertLabel()+'</small>','alert')+'<div class="levels">'+range(1,5).map(n=>'<i class="'+(S.alert>=n?'lit':'')+'"></i>').join('')+'</div>'+btn('status',icon('chart')+'戰區計分與動員軌','trackbtn')+'</footer>'
}
function draftTrack(){
 return '<div class="draftTrack">'+draftOrder.map((p,k)=>{
  const f=S.fields[k],current=k===S.fields.length;
  return '<div class="'+p+(current?' here':'')+'"><b>'+badge(p)+faction(p)+'</b><small>'+(f?zones[zone(f.i)]:current?'選擇中':'待選')+'</small></div>'
 }).join('')+'</div>'
}
function ongoingRules(p){
 const lines=[];
 if(S.round.fieldBlocks?.length)lines.push('M40　'+S.round.fieldBlocks.map(z=>zones[z]).join('、')+'本回合禁止建立或移入戰場。');
 if(af('L46')&&p===R)lines.push('L46　紅方不得移除或移出藍方控制戰場。');
 if(af('L47')&&p===R)lines.push('L47　戰略轉移只需 3 OP，當回合攻打移入地擲骰 ＋1。');
 return lines.length?'<p class="fieldNote">'+lines.join('<br>')+'</p>':''
}
function fieldPanel(t){
 const draft=t.type==='draft',shift=t.mode==='shiftField',n=S.fields?.length||0;
 let h='<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+(draft?'第 '+(n+1)+' 手／4':modeLabel(t.mode,t.p))+'</div>'+
  '<h2>'+(draft?'選定開局戰場':shift?(t.from?'選擇移入地':'選擇移出戰場'):t.mode==='establish'?'建立戰場':'移除戰場')+'</h2>';
 h+=draft?draftTrack()+'<p>每區只選一處。點亮起的地點，或展開下方戰區。四枚放完再部署影響力。</p>':
  shift?(t.from?'<div class="fieldNote">移出　'+zones[zone(t.from)]+'・'+code(t.from)+' '+name(t.from)+'</div><p>選一處有己方骰的一般格。轉移戰場，影響力原地不動。</p>'+btn('repickSource','重選移出地','sub wide'):'<p>先選有己方骰的戰場，再選有己方骰的一般格。同區或跨區皆可，次數不限。</p>'):
  '<p>限有己方骰的地點。變更永久生效，佈局次數與各區星數增減皆無回合限制。</p>';
 if(!draft)h+=ongoingRules(t.p);
 for(const [z,label] of zones.entries()){
  const entries=optionList.map((o,k)=>zone(o.site)===z?btn('pick:'+k,code(o.site)+' '+name(o.site),'option'):null).filter(Boolean);
  const chosen=draftAt(z),hint=draft?'':'　'+fieldCount(z)+' ★';
  if(entries.length)h+='<details class="draftZone"'+(!draft&&optionList.length<=6||draft&&n===3?' open':'')+'><summary>'+label+hint+'<span>'+entries.length+' 處可選</span></summary><div>'+entries.join('')+'</div></details>';
  else if(draft&&chosen)h+='<div class="draftLocked">'+label+'<span>'+faction(chosen.p)+' ★ '+name(chosen.i)+'</span></div>'
 }
 return h
}
function confirmShift(t,index,i){
 const from=t.from,change={from,i,on:true},cost=layoutCost('shiftField',t.p);
 const place=j=>zones[zone(j)]+'・'+code(j)+' '+name(j);
 const estimate=z=>{
  const a=stats(z),b=stats(z,change),n=fieldCount(z),d=layoutDelta(z,change);
  const row=p=>'<tr><td>'+faction(p)+'</td><td>'+a[p].label+' '+a[p].pts+'</td><td>'+b[p].label+' '+b[p].pts+'</td></tr>';
  return '<p class="fieldNote">'+zones[z]+'戰場 '+n+' → '+(n+d)+' 格</p>'+
   (n+d===0?'<p class="warning">本區將只計在場分。</p>':n===0?'<p class="warning">本區將恢復一般計分。</p>':'')+
   '<table><tr><th>試算</th><th>目前</th><th>轉移後</th></tr>'+row(R)+row(B)+'</table>'
 };
 popup('<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+cost+' OP</div><h2>戰略轉移</h2>'+
  '<p>移出　'+place(from)+'<br>移入　'+place(i)+'</p>'+
  unique([zone(from),zone(i)]).map(estimate).join('')+
  '<p>兩地同時永久變更。影響力、控制與警戒不變，不立即計分。'+(t.ops>cost?'剩餘 '+(t.ops-cost)+' OP 放棄。':'')+'</p>'+
  btn('pick:'+index+':yes','確認轉移 · '+cost+' OP','primary wide')+btn('close','重選移入地','sub wide')+btn('repickSource','重選移出地','sub wide'))
}
function confirmField(t,index){
 const i=optionList[index]?.site;if(!i)return;
 if(t.mode==='shiftField'){confirmShift(t,index,i);return}
 const draft=t.type==='draft',z=zone(i),on=draft||t.mode==='establish',a=stats(z),b=stats(z,{i,on});
 const prev=fieldCount(z),total=prev+(on?1:-1);
 const line=p=>'<tr><td>'+faction(p)+'</td><td>'+a[p].label+' '+a[p].pts+'</td><td>'+b[p].label+' '+b[p].pts+'</td></tr>';
 popup('<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+zones[z]+'戰區</div><h2>'+code(i)+' '+names[i-1]+'</h2>'+
  '<p>'+(draft?'放下第 '+(S.fields.length+1)+' 枚開局標記。'+zones[z]+'的開局選點完成。局中仍可用戰略佈局調整。':
   '花費 '+fieldCost[t.mode]+' OP 永久'+(on?'建立':'移除')+'戰場。'+(t.ops>fieldCost[t.mode]?'剩餘 '+(t.ops-fieldCost[t.mode])+' OP 不保留。':''))+'</p>'+
  (!draft?'<p class="fieldNote">'+zones[z]+'戰場 '+prev+' → '+total+' 格。</p>':'')+
  (!total?'<p class="warning">移除最後一格後，只計在場分。'+(z===2?'華東無法全面控制直勝。':'')+'</p>':!prev?'<p class="warning">重新建立戰場後恢復一般計分。</p>':'')+
  '<table><tr><th>試算</th><th>目前</th><th>變更後</th></tr>'+line(R)+line(B)+'</table>'+
  '<p>不立即得分。'+(total&&cardStar(i)&&!on?'駐場事件仍保留計分用星號。':'')+(peace(i)?'本區仍維持停火。':'')+'</p>'+
  btn('pick:'+index+':yes',draft?'確認放置 ★':on?'確認建立戰場':'確認移除戰場','primary wide')+btn('close','重新選點','sub wide'))
}
function setupPanel(t){
 const red=viewer===R,n=red?7:6;
 const used=t.used.filter(i=>red?rail(i)&&i!==38:i<20).length;
 return '<div class="eyebrow">'+badge(viewer)+faction(viewer)+'行動</div><h2>開局部署</h2><p>點選地圖上的地點，每次放入 1 點'+color[viewer]+'骰。'+(red?'非鐵路地點與南昌可集中配置。':'華東、華中限已有藍骰或其相鄰地點。')+'</p><div class="quota"><span>剩餘配點</span><strong>'+t.n+' <small>/ '+n+'</small></strong></div><div class="diamonds">'+range(1,n).map(i=>'<i class="'+(i<=t.n?'filled':'')+'"></i>').join('')+'</div><div class="limit">'+icon('info')+(red?'鐵路潛伏':'華北、東北')+'　'+used+' / '+(red?3:2)+' 處，每處限 1 點</div><div class="actions">'+btn('undo',icon('undo')+'撤回','sub '+(!back.length?'off':''))+(t.n?btn('auto',icon('auto')+'建議配點','primary'):btn('accept',icon('check')+'確認部署','primary'))+'</div>'
}
function finalTable(){
 if(!S.finalLedger)return '';
 const {start,lines}=S.finalLedger;
 return '<div class="ledger">戰功結算後　'+(start?color[start>0?R:B]+' ＋'+Math.abs(start):'平手')+'<table><tr><th>戰區</th><th>藍方</th><th>紅方</th></tr>'+lines.map((z,i)=>'<tr><td>'+zones[i]+'</td><td>'+z.B.pts+'</td><td>'+z.R.pts+'</td></tr>').join('')+'</table>'+(S.reason==='1949 年終局計分'?'外交牌　'+faction(S.diplomat)+' ＋1 VP':'')+'</div>'
}
function panel(){
 let t=now(),p=viewer,h='';
 if(S.winner){h='<div class="victory">'+badge(S.winner)+'<h2>'+(watching()?faction(S.winner)+' AI 獲勝':S.ai?(S.winner===viewer?'你贏了':'AI 獲勝'):title[S.winner]+'獲勝')+'</h2><p>'+(S.ai?title[S.winner]+'　·　':'')+S.reason+'</p>'+(S.reason==='全面和平停戰'?'<p>警戒降至 1。'+(S.vp?'國運領先 '+Math.abs(S.vp)+' VP。':'國運平手，持有外交牌者獲勝。')+'</p>':'')+finalTable()+btn('log','對局紀錄','sub')+btn('info:latest','對戰資訊','sub')+btn('restart','再開一局','primary')+'</div>'}
 else if(cpuTurn())h=aiPanel(t);
 else if(t.type==='setup')h=setupPanel(t);
 else if(t.type==='draft'||t.type==='layout')h=fieldPanel(t);
 else {
  const label=t.label||actInfo[t.type]||'行動選擇';
  h='<div class="eyebrow">'+badge(p)+faction(p)+' · '+phaseName()+'</div><h2>'+label+'</h2>';
  if(t.text)h+='<p>'+t.text+'</p>';
  if(t.rolls)h+='<div class="rolls">'+t.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>';
  if(t.cards?.length)h+='<div class="reveal">'+t.cards.map(id=>btn('card:'+id,printed(id))).join('')+'</div>';
  if(t.type==='message')h+=(t.battleLog!=null?btn('battleLog:'+t.battleLog,icon('log')+' 查看會戰詳情','sub wide'):'')+btn('accept','繼續','primary wide');
  else if(t.type==='extra'){
   const mustExtra=dueScores(p).length>0&&!(blockedByTrap(p)&&S.hand[p].some(id=>!scoring(id)&&effective(p,id)>=2));
   h+=(mustExtra?'<p class="warning">手中仍有必打計分牌，已鎖定「保留手牌」，須使用額外行動輪打出計分牌。</p>':'')+btn('extra','使用額外行動輪','primary wide')+(mustExtra?'':btn('accept','保留手牌','sub wide'))
  }
  else if(t.type==='headline'){
   h+='<p>從手牌暗選一張。雙方亮牌後只結算事件，印製點數高者先行，計分牌最後，同點紅方優先。'+(era()===2?'受降後黃牌只能用點數，不能作頭條。':'')+'</p>';
   if(privilege(p,4)&&S.heads[other(p)])h+=btn('card:'+S.heads[other(p)],'破譯頭條 · '+cardName(S.heads[other(p)]),'sub wide')
  }else if(t.type==='turn'){
   const lockScore=mustPlayScoring(p);
   h+='<p>'+(S.round.stuck[p]?'封鎖中，僅可打出計分牌（回合末自動解除）。':lockScore?'剩餘出牌輪數與必打計分牌數相同，非計分牌已鎖定為留牌。':S.hand[p].includes(S.force[p])?'本輪須使用指定牌的行動點數。':'點選手牌查看事件與可用行動。'+['前期會戰不能攻打黃骰。','抗戰期間，常規會戰只能攻打黃骰。','日本已投降，黃星事件失效。'][era()])+'</p>';
   h+=ongoingRules(p);
   if(lockScore)h+='<div class="warning">請先打出計分牌（其餘手牌已自動鎖定為本回合留牌）。</div>';
   else if(S.hand[p].some(scoring))h+='<div class="warning">回合結束前須打出所有計分牌。</div>';
   if(S.last)h+=btn('card:'+S.last,'最近出牌　'+cardName(S.last),'sub wide');
   if(!S.ai&&S.round.recent!=null)h+=btn('log',shortReport(S.log.slice(S.round.recent)).join('<br>'),'recap')
  }else{
   if(S.last)h+=btn('card:'+S.last,icon('cards')+' '+cardName(S.last),'source');
   if(t.type==='place')h+=(!t.n&&!t.bonus.length?'<p>點數分配完畢，請確認放置影響力。</p>':'<p>剩餘 '+t.n+' Ops'+(t.bonus.length?'，另有'+t.bonus.map(k=>k===40?'蘇聯':'美國').join('、')+'外援各 1 點':'')+(t.diplomatic?'。親善且非敵控格每點 1 Ops，其餘 2 Ops。':'。敵控格每點花費 2 Ops。')+'</p>');
   if(t.type==='rail')h+='<p>每段 2 OP，尚可'+(t.mode==='breakRail'?'永久破壞':'修復')+' <b>'+t.n+'</b> 段。限至少一端有己方骰的鐵路。只阻斷／恢復鐵路遠援與機動，不改相鄰、控制與警戒。'+(t.mode==='breakRail'?'永久保留至被修復。':'')+'</p>';
   if(t.type==='gain'||t.type==='damage')h+='<p>'+(t.type==='gain'?'放入'+color[t.c]+'骰'+(t.amount?'，每處 '+t.amount+' 點':''):'扣除指定骰點')+'，剩餘 '+t.n+(t.newDie?' 顆':t.amount?' 處':' 點')+'。</p>';
   if(t.type==='coup')h+='<p>發動骰與目標骰各擲 d10。發動方加 '+t.ops+' 點，失敗（含平手）時，'+(t.safe?'事件保護發動骰。':'發動骰整顆移除。')+'</p>'+(optionList.some(o=>star(o.site)&&peace(o.site))?'<div class="warning">停戰區 ★ 戰場政變（非白骰）：成功警戒 ＋1，失敗（含平手）對手 ＋1 VP。</div>':'')+(S.alert===2&&optionList.some(o=>star(o.site)&&!peace(o.site))?'<div class="warning">非停戰區 ★ 戰場政變（非白骰）：成功將立即和平終局，失敗無額外懲罰。</div>':'');
   if(t.type==='battle')h+='<p>選擇目標，再調集支援。'+(t.allNear?'相鄰支援自動加入。':'基礎上限 '+t.limit+' 處。')+'</p>';
   if(t.type==='support'){
    let f=forceData(t);h+='<p>'+name(t.i)+' · 攻 '+f.A+'（修正 '+f.mod+'）／ 守 '+f.D+'<br>支援 '+t.a.length+' 處，基礎上限 '+t.limit+'。'+(t.ignore&&peace(t.i)?'停戰區事件會戰：守方無法派兵協防。':f.defenders.length?'協防來自'+f.defenders.map(name).join('、')+'。':'')+'</p>';
    if(t.p===R&&redTransferBonus(t.i))h+='<p class="fieldNote">L47　攻打本回合移入的戰場，擲骰 ＋1，已計入修正。</p>';
    if(S.alert<5)h+='<div class="warning">'+(star(t.i)?'★ 戰場分出至少 2:1 勝負，或':'')+'雙方最終戰力皆達 10，警戒 '+S.alert+' → '+(S.alert+1)+'。</div>'
   }
   let a=optionList.map((o,i)=>btn('pick:'+i,o.label,'option'+(o.label.startsWith('擲骰')||o.label.startsWith('完成')?' primary':'')));
   let common=optionList.map((o,i)=>o.site?null:a[i]).filter(Boolean);
   if(back.length)h+=btn('undo',icon('undo')+'撤回','sub');
   if(a.length>6&&optionList.some(o=>o.site)){h+='<p>點選地圖或從清單選擇地點。</p>'+common.join('')+'<details><summary>可選地點（'+(a.length-common.length)+'）</summary>'+a.filter((v,i)=>optionList[i].site).join('')+'</details>'}
   else h+=a.join('')
  }
 }
 if(S.ai&&!cpuTurn()&&!S.winner&&t.type!=='setup')h+=reportButton();
 $('#panel').classList.toggle('awaiting',needsHandoff());
 $('#panel').innerHTML=timeline()+'<div class="orders">'+h+'</div>'+handoffControl()+statusFoot()
}
function hand(){
 if(watching())return watchDesk();
 const previous=S.ai?$('.rack')?.scrollLeft||0:0;
 let t=now(),a=S.hand[viewer].slice(),hasDip=S.diplomat===viewer;
 if(sorted)a.sort((a,b)=>CARDS[b].ops-CARDS[a].ops);
 const playable=t&&!cpuTurn()?legalHand(t):[];
 let row=a.concat(hasDip?['C00']:[]).map(id=>{
  let c=CARDS[id],locked=!cpuTurn()&&['turn','headline'].includes(t?.type)&&!playable.includes(id);
  return btn('card:'+id,'<span class="picture" style="background-image:url('+assetUrl('assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))+');'+(scoring(id)?'background-position:'+['89% 1%','44% 34%','62% 65%','42% 78%'][Number(id.slice(1))-1]:'')+'"></span><span class="ribbon">'+(scoring(id)?'◆':id==='C00'?'4⁺':c.ops)+'</span><b>'+cardName(id).replace(/（.*）/,'')+'</b>','tile '+c.col+(locked?' locked':'')+(id==='C00'?' dip':''),cardName(id))
 }).join('');
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('cards')+faction(viewer)+'手牌 <b>'+a.length+'/'+handLimit()+'</b>'+(hasDip?'<small class="heldDip" title="外交牌不計入手牌上限">另持外交牌</small>':'')+'</h3>'+btn('sort',icon('sort')+(sorted?'原排序':'按點數'),'chip')+(S.ai?speedButton():btn('hide',icon('eye')+'遮牌','chip'))+(S.round.open&&viewer===R?btn('exposed','藍方明牌','chip'):'')+'<span class="spacer"></span>'+btn('deck','牌庫 '+S.deck.length+'　棄牌 '+S.discard.length+'　駐場 '+S.active.length,'chip')+'</div><div class="rack" style="--count:'+Math.max(8,a.length+Number(hasDip))+'">'+(row||'<span>沒有手牌</span>')+'</div>'
 if(previous) $('.rack').scrollLeft=previous;
}
function render(){
 over=-1;$('#tip').style.display='none';
 optionList=!cpuTurn()&&!S.winner&&(interactive.includes(now().type)||now().type==='setup')?options():[];
 header();mapView();panel();hand();scheduleAI()
}
function card(id,canUse=true){
 let c=CARDS[id],t=now(),p=viewer,n=effective(p,id),h='',playable=!cpuTurn()&&canUse&&t&&legalHand(t).includes(id);
 if(playable&&t.type==='headline')h=btn('play:'+id+':event','確定暗選頭條','primary wide');
 else if(playable){
  const opp=mustEvent(p,id)&&S.force[p]!==id&&!S.round.stuck[p];
  const labels={establish:'建立戰場 · 3 OP',revoke:'移除戰場 · 2 OP',breakRail:'破壞鐵路 · 2 OP／段',repairRail:'修復鐵路 · 2 OP／段',event:scoring(id)?'立即計分':'發動事件',dplace:'外交影響力 · 4',dcoup:'外交政變 · 4',mobil:'政經動員 · ≥ '+(mobil[S.mob[p]+1]?.[1]??'')};
  const modes=legalModes(p,id);
  if(modes.some(m=>fieldCost[m]))h+='<p class="fieldNote">戰略佈局　每回合不限次數，變更永久保留。</p>';
  if(modes.some(m=>railCost[m]))h+='<p class="fieldNote">鐵路破修　2 OP／段（4 OP 可選兩段），須至少一端有己骰；破壞永久保留至修復。</p>';
  h+=ongoingRules(p);
  if(opp)h+='<p>'+(c.col===Y?'日軍事件由對手決策，動員也會觸發。':'強制觸發對手事件，投入動員可免除。')+'</p>';
  if(opp)h+=btn('play:'+id+':choose','先結算事件，再選行動','primary wide');
  h+='<div class="modegrid">'+modes.map(m=>btn('play:'+id+':'+m,(opp&&m!=='mobil'?'先':'')+(labels[m]||modeLabel(m,p)),'option '+(m==='event'?'primary':''))).join('')+'</div>'
 }else if(watching())h='<p>'+(needsHandoff()?'關閉後仍會等待你確認換邊。':S.winner?'對局已結束。':'檢視期間 AI 會暫停，關閉後繼續。')+'</p>';
 else if(cpuTurn())h='<p>檢視期間 AI 會暫停，關閉後繼續。</p>';
 else if(id==='C00'&&!S.ready)h='<p>外交牌下回合才可使用。</p>';
 else if(t?.type==='draft')h='<p>先選定四區戰場，再分配影響力。開局放置不消耗手牌。</p>';
 else if(t?.type==='setup')h='<p>部署時可以先檢視手牌，完成後再選頭條。</p>';
 else if(t?.type==='headline'&&era()===2&&c.col===Y)h='<p>日本已投降，黃牌僅能在行動輪使用點數。</p>';
 else if(t?.type==='headline'&&['C00','E34'].includes(id))h='<p>此牌不可作為頭條。</p>';
 else if(t?.type==='turn'&&!canUse)h='';
 else if(t?.type==='turn'&&!playable)h=mustPlayScoring(p)?'<p class="warning">剩餘出牌輪數僅夠打出計分牌，此牌已鎖定為本回合留牌，請先打出計分牌。</p>':'<p>此牌目前無法打出。</p>';
 if(id==='C00')h='<p>外交牌由'+faction(S.diplomat)+'另持。開局、轉交及翻正後均不計入手牌上限。</p>'+h;
 let a=c.col;
 popup('<div class="inspectCard">'+printed(id)+'<div><div class="kicker">'+id+'　'+(a==='S'?'戰區計分':a==='D'?'常駐外交':a===W?'中立':title[a])+'</div><h2>'+cardName(id)+'</h2><div class="tags">'+(scoring(id)?'不可留手':id==='C00'?'外交 4 Ops ／ 外援 '+n+' Ops':'行動值 '+n+' Ops')+(c.stay?'　持續駐場':c.once?'　事件後移出':'')+'</div>'+h+'</div></div>','cardModal')
}
function locationInfo(i){
 let a=optionList.map((o,k)=>o.site===i?btn('pick:'+k,o.label,'option'):null).filter(Boolean);
 let neighbors=i<40?near[i]:projection[i];
 const broken=i<40?tracks.filter(e=>cut(e)&&e.split('-').includes(String(i))):[];
 popup('<div class="kicker">'+(i<40?zones[zone(i)]+'戰區　'+code(i):'大國外交')+'</div><h2>'+names[i-1]+(star(i)?' ★':scoreStar(i)?' · 計分時為 ★':'')+'</h2>'+fieldDescription(i)+'<div class="bigDice">'+showDice(i)+'</div><p>'+(control(i)?title[control(i)]+'控制':'無人控制')+(i<40?'　'+(rail(i)?'鐵路':'非鐵路')+(peace(i)?'　停火中':''):'')+'</p><p>'+(i<40?'相鄰地點':'外援投射')+'　'+neighbors.map(name).join('、')+'</p>'+(broken.length?'<p class="warning">中斷鐵路　'+broken.map(edgeShort).join('、')+'（只阻斷鐵路遠援／機動，仍直接相鄰）</p>':'')+a.join('')+(i<=39?btn('region:'+zone(i),zones[zone(i)]+'計分　'+regionScale(zone(i),' / '),'sub wide'):''))
}
function status(){
 const st=zones.map((z,i)=>{let a=stats(i);return '<tr><td>'+z+'</td>'+[B,R].map(p=>'<td>'+a[p].n+' 格 '+a[p].s+'★　'+a[p].label+' <b>'+a[p].pts+'</b></td>').join('')+'</tr>'}).join('');
 popup('<h2>戰局總覽</h2><p>國運 '+(S.vp?faction(leader())+'領先 '+Math.abs(S.vp)+' VP':'平手')+'　警戒 '+S.alert+' · '+alertLabel()+'　外交牌由'+faction(S.diplomat)+'持有</p><details><summary>大局警戒與停火</summary><p>'+alertRule+'</p><p>警戒 4、3、2 依序追加華東、華北、東北停火。降至 1 立即終局，國運平手由持外交牌者獲勝。</p></details>'+(watching()?'<p>'+watchCaption()+'</p>':S.ai?'<p>你執'+faction(viewer)+'　·　'+levels[S.ai.level]+' AI 執'+faction(S.ai.side)+'，手牌 '+S.hand[S.ai.side].length+' 張。</p>':'')+'<table><tr><th>預估</th><th>國民政府</th><th>中國共產黨</th></tr>'+st+'</table><p>備用骰　'+[B,R,W,Y].map(p=>color[p]+' '+pool(p)).join('　')+'</p><h3>政經動員　藍 '+S.mob.B+' ／ 紅 '+S.mob.R+'</h3><table>'+mobil.slice(1).map(([ops,d],j)=>'<tr><td>'+(j+1)+'</td><td>'+ops+' Ops</td><td>≥ '+d+'</td><td>'+mobText[j+1]+'</td></tr>').join('')+'</table><p>偶數格特權僅在對方尚未抵達該格時生效。</p>','wideModal')
}
const cardList=(a,none='尚無卡牌')=>a.length?'<div class="gridCards">'+a.map(id=>btn('see:'+id,printed(id))).join('')+'</div>':'<p>'+none+'</p>';
function expansionGallery(){
 popup('<div class="eyebrow">正式規則 120 張＋8 張擴充　·　共 128 張</div><h2>新增八張事件牌</h2>'+
 '<p>正式規則前期 36 張、中期 38 張、後期 45 張，另有 C00。擴充依序增加 2、3、3 張，合計前期 38 張、中期 41 張、後期 48 張與 C00。新局自動加入，舊存檔維持原牌組。點選卡面可放大。</p>'+
 '<div class="gridCards expansionCards">'+expansionIds.map(id=>btn('newCard:'+id,printed(id)+'<b>'+id+'　'+CARDS[id].ops+' OP</b><span>'+cardName(id)+'</span>')).join('')+'</div>','wideModal')
}
function changelog(){
 const items=[
  ['平衡修訂','廢牌重製（M31／M37／L11）與 100 局大師 AI 平衡校準','依據 200 局實戰冷門牌體檢結果，補強三張主動發動率偏低之歷史事件牌，並以 100 局大師 AI（R3 vs B3）驗證通過：① M31《抗日民族統一戰線》改為發動方於己骰格自由分配 ＋2 點並獲 ＋1 VP、對手 ＋1 點（主動發動率 2.8% → 15.3%，合法中期 19.0%）；② M37《地方實力派抗戰起義》放寬可選白骰格或鄰近日軍空槽起義，會戰獲 ＋2 修正且可帶 1 格相鄰己軍協攻，獲勝得 ＋1 戰功、＋1 VP 並於會戰格放 1 點己方影響力，紅白同格另可選 2 OP 安全政變（主動發動率 0% → 46.4%，抗戰期 57.7%）；③ L11《古寧頭與登步島大捷》改為於上海／杭州／台灣自由分配 3 點藍骰並可於其中 1 處拆骰 1 次，維持無無條件 VP（藍主動發動率 26.3%、紅動員壓制達 52.2%）。100 局大師對戰實測總勝率 47:53、後期 40:39、第 7 回合紅優 27:19（均分 ＋6.74 VP），全 128 張牌零廢牌。'],
  ['大師 AI','新增第四難度「大師 AI（v6.6）」：對抗搜尋、手牌經濟與統一勝率估值','① 新增「大師」難度（大廳對戰、AI 觀戰與快速模擬皆可選用），嚴格遵守零隱藏資訊作弊與零預擲亂數。② 導入統一淨 VP 勝率估值函數（整合實時國運、未見計分機率、T3–T4 1945 受降後四大戰區精確投射、L03 華東全控與雙步連環拆星、全警戒 5↔1 梯度與藍方前中期搶停戰時鐘、M19／M29 陷阱、第 7 回合精確終局計分與鐵路遠援網）。③ 導入卡牌驅動遊戲（CDG）手牌資產／負債經濟模型：針對敵方強制駐場核彈（如 E18／E09／E17／M19／L34）以實盤模擬精確計算淨損並優先以動員清除，同時留強出弱並準時釋放己方王牌事件；多點放置改採光束搜尋（Beam Search）規劃完整 n OP 組合，會戰／政變／動員全面採用全分支精確期望值展開。④ 頂尖候選執行 2 層敵方反擊對抗搜尋（預判對手最強政變／會戰／放點／改星／未見計分反制）與前置開鎖／計分連段前瞻，並自動比對強制敵牌「先行動 vs 先事件」雙順序。'],
  ['規則與 AI','停戰區開放政變與支援、事件會戰破例 ＆ 全難度鐵路破修 AI','① 停戰區仍禁止主動發動會戰，但開放進行政變與向外派兵支援（含攻方遠援與守方協防）。② 政變額外影響僅適用 ★ 戰場格且目標非白骰：非停戰區成功警戒 −1、失敗無額外懲罰；停戰區成功警戒 ＋1（上限 5）、失敗（含平手）對手 ＋1 VP（抗戰中期對黃骰同樣適用）；紅方對白骰政變不論何時何區、成敗皆無額外影響。③ 卡牌事件觸發之會戰可凌駕停戰區與鎖區限制，且攻方可派兵支援、守方不得派兵協防。④ 修正全難度 AI 鐵路破修估值與抗戰中期（T3–T4）目標判定，入門／標準／進階與紅藍雙方皆會合理執行破壞與修復。'],
  ['平衡修訂','1945 日本投降與後期 VP 卡牌調整','① 第 4 回合末受降改為：東北撤黃並於有黃格各放紅 1；關內撤黃並於有黃格各放藍 1（每格上限 1，不再按黃骰顆數疊加）；台灣撤黃放藍 2，M17《開羅宣言》駐場再放藍 1。② 後期卡牌 VP 調整：L08《中美商約》改為同時控制美國外交格與南京才獲 +1 VP；L11《古寧頭》移除無條件藍 +1 VP；L32《遼瀋戰役》控制錦州另加紅 +2 VP；L34《百萬雄師過大江》會戰獲勝另加紅 +2 VP。同步更新 4 張卡面、正式規則書第 7／8 頁、速查表與互動教學。100 局進階對戰實測由 47:53 轉為 58:42，呈現「前期藍強（T1–T4 15:4）→ 後期紅反攻（T5–T7 54:27）」。'],
  ['規則與介面','永久破壞／修復鐵路 ＆ 不對稱進階 AI v5.5 ＆ 圖形標記翻新','① 新增「破壞／修復鐵路」行動（2 OP／段、4 OP 可操作兩段；限至少一端有己方骰的鐵路，不限控制權與停火區、不改警戒；破壞永久保留至被修復或 L43 全清；只阻斷鐵路遠援與機動，兩端仍直接相鄰；M35 鎖定路段須由 L43 解除）。② 紅藍不對稱進階 AI v5.5：紅方專攻幹線咽喉破襲、非鐵路根據地與 T4 受降前清黃／卡位，藍方偏重搶修主力走廊；取消 v5.3 對負面藍牌重複扣分的雙重懲罰並修正持計分牌誤打 M19／M29 自鎖問題（100 局進階對戰紅方勝率由 36% 提升至 47%）。③ 全面導入 5 款復古琺瑯圖形標記：實體戰場（中立交劍金星徽）、已移除戰場（碎星禁行徽，不再使用 ＋／× 文字）、破壞鐵路（斷軌閃電徽）與紅藍政經動員籌碼，並翻新政經動員軌版面。④ 規則書第 1、2、4 頁牌數統一修正為 128 張（1＋38＋41＋48），第 4、8 頁補齊鐵路破修條文。'],
  ['AI 更新','進階紅方 AI 修正 v5.3','進階難度的紅方不再發動勝率過低的政變；國運落後時，不在警戒 3 以下自己在 ★ 戰場政變壓低警戒、送藍方和平勝利；會優先用動員壓制藍方強制事件；也較少把影響力堆在沒有威脅的後方。藍方與入門、標準難度不變。'],
  ['規則與 AI','藍白同陣營 ＆ 抗戰中期禁國共互政變 ＆ AI 修正 v5.2','① 藍白同陣營：任何回合藍方皆不可對白骰發動聯合會戰或政變（紅方不限，歷史卡牌事件照牌面執行）；② 三時期政變目標明確化：前期紅對藍／白／黃、藍對紅／黃；抗戰中期（T3–4）國共共同抗戰禁止紅藍互相政變（紅僅對黃／白，藍只能對日軍黃骰）；決戰後期（T5–7）日軍已投降無黃骰，紅對藍／白、藍只能對紅骰；③ 修正 AI 操控 E26 選單與 E14／M22 滲透政變目標估值。'],
  ['AI 更新','進階 AI 動態浮動評分與出牌順序前瞻 v5','進階 AI 不再使用固定卡牌常數，每次決策皆依當下盤面控制、天命國運逼近 20 VP 程度、大局警戒停戰臨界、剩餘回合與己方手牌即時重算全牌庫 128 張牌的行動與事件分數，並透過二步出牌順序前瞻（A → B 對比 B → A）自動規劃前置開鎖（如先打外交影響力開鎖東北民主聯軍、先打江浙財閥開鎖五次圍剿）與「先結算優勢計分牌、再處理強制負面事件」。全程嚴格遵守零隱藏資訊作弊與零預擲亂數。可在「對戰資訊」按 v5 版本篩選。'],
  ['文字優化','政經動員第 8 格與全套卡牌／規則用語清晰化','將規則書、單頁速查表與介面中易誤解的政經動員第 8 格說明統一改為直觀的「★ 可打出留牌，多執行 1 次額外行動輪」（不限前／中／後期皆適用）；並將全遊戲與 22 張重製卡面的「兵力／放點」及「藍控／紅控／日控」簡稱全面統一為「影響力／放置或增加影響力」與「藍方控制／紅方控制／日軍控制」，同時加入素材自動快取更新機制。'],
  ['AI 更新','紅藍事件評估 v4','AI 選牌前會先在盤面副本試算增援、控制變化、會戰支援和勝負。淮海戰役、胡宗南閃擊延安等事件可直接取勝時優先考慮。也會評估剩餘行動輪、駐場效果與取消對手事件的價值。可在「對戰資訊」按 AI 版本篩選。'],
  ['用語統一','全面統一為「影響力／放置影響力」','依「骰子即影響力」設計原則，將規則書、玩家桌面速查表、9 張卡牌面（C00、E10、E28、E33、M25、M35、L14、L27、L28）及網頁遊戲介面、戰報與對戰資訊中的「兵力／增兵／放點」統一修正為「影響力／放置或增加影響力」。'],
  ['規則更新','取消政變失敗對手＋1 VP 懲罰','政變失敗（含平手）只撤除發動骰（事件保護則保留），對手不再獲得 VP。★ 戰場政變失敗仍使警戒 ＋1。'],
  ['規則更新','戰場政變成敗雙向連動大局警戒','★ 戰場政變成功，警戒立即下降 1 格。失敗（含平手）則警戒上升 1 格，最高 5。一般地點與美蘇外交格政變不影響警戒。'],
  ['對戰資訊','歷史對局與策略分析','記錄新對局的勝負、逐回合局勢、用牌、戰場變化與會戰。快速模擬可選擇保留每局戰報。舊版僅有的勝場總數仍在快速模擬頁面。'],
  ['規則更新','取消每回合戰場（★）星數增減限制','全面移除舊版「每戰區每回合戰場淨增減最多 ±1 格」條款，實體桌面無須記錄回合初星數，盤面即完整狀態。凡有己方骰的中國地點（且未受 M40 當回合鎖區或 L46 藍方控制護星限制），同一回合內可不限次數執行移除戰場（2 OP）、建立戰場（3 OP）或同區／跨區戰略轉移（4 OP），亦可單回合連撤至零戰場拆解對手全面控制。'],
  ['核心改版','永久戰略佈局與 1927 開局四區戰場輪選','開局保留 13 處固定戰場，先由紅 → 藍 → 紅 → 藍在四個戰區各自選 1 處一般格設為戰場（共 17 ★），選畢再由紅方配 7 點、藍方配 6 點。局中所有戰略佈局變更皆跨回合永久保留，即時連動大局警戒升降、事件目標與戰區計分；無實體戰場的戰區只計在場分並暫停華東全控直勝。'],
  ['牌庫擴充','新增 8 張「戰略佈局版」擴充事件牌（共 128 張）','新增前期 E37《黃金十年・粵漢通車*》、E38《農村包圍城市*》；抗戰中期三張日軍黃牌 M39《日軍進駐上海租界*》、M40《浙贛會戰・毀城拆軌*》、M41《關東軍特別大演習*》；以及決戰後期 L46《重點進攻與清剿*》［駐場］、L47《十大軍事原則*》［駐場］、L48《三人小組與軍調部*》。全套卡面與規則文字已同步移除舊版 ±1 限制描述。'],
  ['AI 進化','跨回合長程戰略佈局 AI（零隱藏牌訊作弊）','進階與標準 AI 新增六大長程規劃能力：① 依公開棄牌與移出牌動態算牌，自動將影響力轉向未出計分牌與雙重計分戰區；② 第 3、4 回合預判「1945 日本受降」（東北撤黃、關內黃轉藍 1），提前搶駐東北並清理關內日軍；③ 識別山海關、徐州、鄭州等跨區鐵路咽喉與非鐵路根據地；④ 懂得在敵控 ★ 植入 1 點潛伏骰、優先拔除己控 ★ 內的敵方孤骰保星，並能啟動「雙步連撤戰場」瓦解對手華東全控威脅；⑤ 多點放置影響力可推算 6→1 溢位奪控與連搶兩格跨越支配門檻；⑥ 整手牌序支援「先佈局奪支配、下一輪再打計分牌」、「保留動員額度與留毒牌過回合壓制敵方強事件」及警戒 2 和平終局控場。'],
  ['文件與工具','8 頁規則書、單頁速查表與觀戰／模擬器同步','內建 8 頁《戰略佈局版》正式規則書影像、A4 單頁玩家桌面速查表 PDF、AI 對 AI 逐輪觀戰席與背景 Web Worker 高速對戰模擬器均已同步至最新規則。']
 ];
 popup('<div class="eyebrow">目前更新狀態　·　停戰政變修正 ＆ 鐵路 AI 全面校準</div><h2>更新說明</h2>'+
  '<div class="updateBanner"><div><strong>戰略佈局版（正式規則 120 張＋8 張擴充 · 全難度 AI 破修校準）</strong><small>所有新開對局、AI 觀戰與快速模擬均已套用最新停戰區政變／事件會戰規則、平衡修訂與 AI 引擎；舊存檔匯入時自動維持相容。</small></div></div>'+
  '<div class="updateList">'+items.map(([tag,head,desc])=>'<article class="updateItem"><div class="updateHead"><span class="updateTag">'+tag+'</span><h3>'+head+'</h3></div><p>'+desc+'</p></article>').join('')+'</div>'+
  '<div class="modegrid">'+btn('expansion','查看新增八張卡牌','option')+btn('rules','閱讀遊戲規則','option')+'</div>','wideModal updateModal')
}
function rules(){
 popup('<h2>遊戲規則</h2><div class="tuEntry">'+btn('demo','實戰教學','primary')+btn('teach','圖文與練習','sub')+btn('guide','實戰攻略','sub')+(live&&lobby.hidden?btn('demo:here','教我這一步','sub'):'')+'</div><div class="modegrid">'+btn('expansion','新增八張事件牌','option')+btn('changelog','目前更新說明','option')+'</div><h3>永久戰場佈局</h3><p>新局有 13 個固定戰場。紅、藍、紅、藍各選一處一般格，已選戰區立即鎖定。開局選點不需己骰，不耗牌，不改變控制。四枚選完共 17 格，接著才部署影響力。</p><p>戰略佈局不限次數，各戰區的戰場星數增減亦無每回合限制，每次行動用一張牌。花 3 OP 建立戰場、2 OP 移除戰場，或 4 OP 執行戰略轉移。變更永久生效，直到再次改變。限有己方骰的中國地點，停火區也能佈局。剩餘點數放棄，強制事件照常結算。</p><p>戰略轉移把一處戰場移至一處一般格，兩地都須有己方骰，影響力不動。可以同區或跨區，移出與移入同時生效。</p><p>新狀態立即影響政變、會戰、事件及所有戰區計分，包含後期華東全控勝利。佈局本身不計分，也不解除停火。</p><p>沒有實體戰場的戰區只計在場分，暫停事件星號加分、支配、全面控制與華東直勝。重建戰場後恢復一般計分。</p><p>新局共 128 張牌，採正式規則 120 張＋8 張擴充。第 3、4 回合國共禁止互相政變，包含外交格。會戰與政變對象依第 5、6、8 頁判定。</p><p>紅先藍後。AI 對戰時，你只操作自己一方。AI 會自動處理它的行動和事件，打開視窗可暫停，手牌列可調整速度。兩個 AI 互戰時，每次切換操作者前都會等待你的確認。觀戰席可檢視公開出牌，按下加速也會保留換邊確認。同機雙人則在換手時遮牌。點選地點下令，用地圖上的眼睛切換檢視模式。地圖可拖曳、滾輪或雙指縮放，按百分比可直接選倍率。點地圖的四個計分框，可查看即時計分試算。</p><div class="modegrid">'+btn('page:1','正式規則書 · 8 頁','option')+btn('board','原始版圖','option')+'</div><p><a href="'+assetUrl('assets/aid.pdf')+'" target="_blank">開啟完整玩家速查表 PDF</a>　·　<a href="'+assetUrl('assets/guide.pdf')+'" target="_blank">開啟 11 頁新手實戰攻略 PDF</a></p>'+[
 ['部署與控制','紅方 7 點。非鐵路及南昌可集中，鐵路最多 3 處、各 1 點。藍方 6 點。華東與華中須有藍骰或與之相鄰，華北與東北最多 2 處、各 1 點，避開日軍控制。台灣和外交格不開放部署。每格最多 3 骰，顆數嚴格領先即控制。白骰不控制。己方骰全滿 6 才可增加新骰。'],
 ['七回合與出牌','前、中、後期依序補到 8、9、10 張。每回合先暗選頭條，按印製點數由高至低結算事件，計分牌最後，同點紅先。再輪流各出 6、7、8 張。計分牌留到回合末會直接落敗，最後行動輪因事件抽入且再無出牌機會者除外。對手牌使用點數時也會發動對方事件。黃牌選擇由未出牌者決定，受降後只能用點數。卡面優先於通則。'],
 ['五種點數行動','除上述戰略佈局外，還有放置影響力、政變、會戰與動員，另可破壞／修復鐵路（每段 2 OP，4 OP 可選兩段；須至少一端有己骰；破壞永久保留至修復或 L43 搶修，只阻斷鐵路遠援與機動，兩端仍直接相鄰且不改控制與警戒）。一張牌只做一種行動。放置影響力限已有己骰或相鄰地點，敵控每點 2 Ops，解除控制後恢復 1 Ops。政變指定同格兩骰（停戰區內亦可政變；藍白同陣營，藍方全期不可對白骰政變：前期紅對藍白黃、藍對紅黃；中期共同抗戰禁紅藍互政變，紅對黃白、藍僅對黃；後期已無黃骰，紅對藍白、藍僅對紅），各擲 d10 加骰點，發動方再加 Ops，嚴格勝出才收編。失敗（含平手）撤除發動骰（事件保護則保留）。額外影響僅限 ★ 戰場格且目標非白骰：非停戰區成功警戒 −1、失敗無額外懲罰；停戰區成功警戒 ＋1、失敗（含平手）對手獲得 ＋1 VP（含中期對黃骰）。紅方對白骰政變不論何時何區、成敗皆無額外影響。動員依格數檢定，可壓制對方事件，黃牌除外。'],
 ['會戰與支援','前期禁打黃骰，中期只能打黃骰；藍白同陣營，任何回合藍方皆不可攻打白骰（紅方於前、後期可攻打獨立白骰）。停戰區禁止主動發動會戰，但停戰區內地點仍可派兵跨區支援進攻或相鄰協防。卡牌事件觸發之會戰可凌駕停戰區與鎖區限制：攻方可派兵支援，停戰區守方不得派兵協防。戰場同格自動參戰，每點 Ops 最多增加一處相鄰或鐵路遠援。敵控鎖死支援並切斷鐵路。守方僅有相鄰協防，白骰只協助同格藍方。0 Ops 可同格單挑。雙方各擲 d10（0 就是零）加戰力。三倍收編，兩倍擊潰，未達兩倍各受 1 點傷，雙方皆達 10 則各受 2 點傷。'],
 ['大局警戒與停火',alertRule+'警戒 4、3、2 依序追加華東、華北、東北停火。停火區禁止主動發動會戰，但仍可政變、派兵支援、放置影響力、戰略佈局、鐵路破修或執行事件。'],
 ['外交與勝利','外交牌由紅方開局另持，轉交後也不占手牌。可用 4 點經營外交格，或以 4 至 6 點行動。額外影響力點數限投射地點。打出後交給對手，下回合翻正。任何時期警戒降至 1 都立即和平終局，國運領先者勝，平手看外交牌。國運達 20 或後期華東計分牌全控立即勝。第七回合末若尚未分出勝負，四區依序計分，外交牌加 1，平手紅勝。'],
 ['網頁版判例','版圖地名與舊卡地名不同時依地點編號。中期抽到前期計分仍照常結算。受事件影響而無合法出牌時略過該輪。雙方同時違規留計分牌時採和平停戰比序。第七回合末警戒降至 1 時依第 6 頁與第 7 頁勝利條件③立即和平終局，跳過四區總計分。卡牌指定僅在計分時升格的地點，不觸發 ★ 戰場警戒。']
 ].map(([l,s])=>'<details><summary>'+l+'</summary><p>'+s+'</p></details>').join('')+btn('legend','版圖圖例','sub wide'),'wideModal')
}
function legend(){
 popup('<h2>版圖圖例</h2><div class="keyMarkers"><span><i class="mk starKey lg"></i>實體戰場（交劍金星徽）</span><span><i class="mk offKey lg"></i>已移除戰場（空心碎星）</span><span><i class="mk cutKey lg"></i>鐵路破壞／中斷</span></div><p>開局自選戰場與戰略佈局皆以圖形徽記顯示，不再使用 ＋／× 符號。控制權由圓徽外圈顏色與地點骰子顏色決定，佈局跨回合永久保留。</p><p>黑白枕木為鐵路，紅虛線加斷軌徽記表示鐵路中斷（僅阻斷鐵路遠援／機動，兩端仍直接相鄰）。深色線為陸路，紅虛線為跨區線，藍線為跨江或跨海。</p><div class="keydice">'+[R,B,W,Y].map(c=>'<div>'+die(c,4)+title[c]+'</div>').join('')+'</div><p>小金點標出地點在底圖上的位置，細線連到錯開的地名。點選各區計分框查看得分條件。淺金色外圈為可操作的地點。</p>'+btn('inspect',inspect?'返回下令':'檢視地點','primary wide'))
}
function settings(){
 popup('<h2>遊戲選單</h2><p>'+(watching()?watchCaption():S.ai?'你執'+faction(viewer)+'，對手為'+levels[S.ai.level]+' AI':'同機雙人')+'　·　第 '+S.turn+' 回合　·　'+phaseName()+'</p><p>每次操作後自動儲存於此瀏覽器。換裝置可匯出存檔，檔案含雙方手牌。</p><div class="modegrid">'+btn('save',icon('save')+'儲存進度','option')+btn('export','匯出存檔','option')+btn('import','匯入存檔','option')+btn('sound',icon(muted?'mute':'sound')+(muted?'開啟音效':'靜音'),'option')+(S.ai?speedButton('option'):btn('quick',quick?'開啟換手遮牌':'關閉換手遮牌','option'))+btn('full',icon('expand')+'全螢幕','option')+btn('log','對局紀錄','option')+btn('info','對戰資訊','option')+btn('status','戰局總覽','option')+btn('catalog','卡牌圖鑑','option')+btn('guide','實戰攻略','option')+btn('expansion','新增卡牌','option')+btn('changelog','更新說明','option')+btn('restart','新局與選邊','option')+'</div>'+btn('watchSetup',icon('eye')+'新局 · AI 對 AI 觀戰','sub wide watchNew')+btn('sim',icon('speed')+'快速模擬與勝率','sub wide watchNew'))
}
function suggest(){
 const t=now(),a=t.p===R?[19,19,38,38,26,27,37]:[26,26,26,23,13,2];
 while(t.n){
  const i=a.findIndex(j=>setupOK(j));let j=i>=0?a.splice(i,1)[0]:land.find(i=>setupOK(i));
  if(!j)break;choose(options().findIndex(o=>o.site===j))
 }
}
function act(action){
 let [cmd,v,w,k]=action.split(':'),t=now(),p=viewer,i=Number(v);
 if((watching()||cpuTurn())&&['play','accept','extra','pick','repickSource','auto','undo','hide','ready'].includes(cmd))return;
 switch(cmd){
 case 'info':Insights.open(v);return;
 case 'sim':simulation.command(v,w);return;
 case 'watchSetup':watchSetup();return;
 case 'rival':setRival(v,Number(w));return;
 case 'handoff':handoff();return;
 case 'side':lobbySide=v;updateLobby();return;
 case 'level':lobbyLevel=i;updateLobby();return;
 case 'begin':selectMode(v);return;
 case 'resume':ensureAllImagesLoaded(()=>{leaveLobby();if(!S.ai&&!quick&&!S.winner)hideFor(viewer)});return;
 case 'pace':switchPace();return;
 case 'report':showReport();return;
 case 'retry':pausedAI=false;render();return;
 case 'card':card(v);return;
 case 'mobility':movementDetails();return;
 case 'residents':popup('<h2>駐場牌 · '+S.active.length+'</h2>'+cardList(S.active,'尚無駐場牌'),'wideModal');return;
 case 'see':card(v,false);return;

 case 'play':if(t&&legalHand(t).includes(v))change(()=>{play(p,v,w,k==='first');run()});return;
 case 'accept':change(accept);return;
 case 'extra':change(()=>{S.q.shift();next(turn(p));run()});return;
 case 'site':{
  if($('#map').classList.contains('compact')){focusSites([i]);return}
  let a=optionList.map((o,k)=>o.site===i?k:-1).filter(x=>x!==-1);
  if(inspect||a.length!==1||['coup','battle','damage','convertPick','split','merge'].includes(t?.type)){locationInfo(i);return}
  act('pick:'+a[0]);return
 }
 case 'repickSource':if(t?.type==='layout'&&t.mode==='shiftField'&&t.from)change(()=>{delete t.from});return;
 case 'pick':{
  if(t.type==='layout'&&t.mode==='shiftField'&&!t.from){change(()=>choose(i));return}
  if(['draft','layout'].includes(t.type)&&w!=='yes'){confirmField(t,i);return}
  let undo=['place','gain','setup'].includes(t.type);
  change(()=>choose(i),undo);return
 }
 case 'auto':change(suggest,true);return;
 case 'undo':if(back.length){S=JSON.parse(back.pop());storeGame();render()}return;
 case 'in':magnify(1.25);return;
 case 'out':magnify(.8);return;
 case 'bigMap':toggleBigMap();return;
 case 'scale':scaleMenu();return;
 case 'zoomTo':close();magnify(i/100/atlasZoom);return;
 case 'fit':close();resetView();return;
 case 'region':regionInfo(i);return;
 case 'locate':close();focusSites([i]);return;
 case 'jump':popup('<h2>戰區定位</h2><div class="modegrid">'+[...zones.map(z=>z+'戰區'),'蘇聯外交格','美國外交格'].map((z,j)=>btn('focus:'+j,z,'option')).join('')+'</div><h3>戰區計分</h3><div class="modegrid">'+zones.map((z,j)=>btn('region:'+j,z+'　'+regionScale(j,' / '),'option')).join('')+'</div>');return;
 case 'focus':close();focusSites(i<4?area(i):[i+36]);return;
 case 'inspect':inspect=!inspect;close();mapView();flash(inspect?'檢視模式 · 點選地點查看詳情':'下令模式');return;
 case 'close':close();return;
 case 'ready':$('#curtain').hidden=true;$('#curtain').innerHTML='';return;
 case 'hide':hideFor(viewer);return;
 case 'sort':sorted=!sorted;hand();$('.rack').scrollLeft=0;return;
 case 'settings':settings();return;
 case 'status':status();return;
 case 'demo':ensureAllImagesLoaded(()=>TableGuide.start(v==='here'));return;
 case 'teach':Tutorial.open(v);return;
 case 'guide':StrategyGuide.open(v);return;
 case 'rules':rules();return;
 case 'expansion':expansionGallery();return;
 case 'changelog':changelog();return;
 case 'newCard':if(isExpansion(v))popup('<div class="newCardView"><h3>'+v+'　'+cardName(v)+'</h3>'+printed(v)+btn('expansion','返回新增卡牌','sub wide')+'</div>','cardModal');return;
 case 'board':popup('<div class="kicker">四大戰區 · 1927 年固定配置</div><a href="'+assetUrl('assets/board.webp')+'" target="_blank"><img class="manual" alt="原始版圖" src="'+assetUrl('assets/board.webp')+'"></a><p>點擊版圖可在新分頁放大查看。</p>','manualModal');return;
 case 'page':{
  let path=assetUrl('assets/rules/p-'+i+'.jpg');
  popup('<div class="reader">'+range(1,8).map(n=>btn('page:'+n,n,'sub '+(i===n?'primary':''))).join('')+'</div>'+(bookNote(i)?'<p>'+bookNote(i)+'</p>':'')+'<a href="'+path+'" target="_blank"><img class="manual" src="'+path+'" alt="正式規則書第 '+i+' 頁，點擊放大"></a>','manualModal');return
 }
 case 'legend':legend();return;
 case 'deck':popup('<h2>牌庫剩餘 '+S.deck.length+' 張</h2><p>'+(S.expansion===8?'正式規則 120 張＋8 張擴充，共 128 張':'原版存檔 · 全 120 張')+'</p><h3>駐場事件</h3>'+cardList(S.active)+'<h3>棄牌堆</h3>'+cardList(S.discard.slice().reverse())+'<h3>已移出遊戲</h3>'+cardList(S.out),'wideModal');return;
 case 'catalog':popup('<h2>卡牌圖鑑 · '+Object.keys(CARDS).length+' 張</h2>'+btn('expansion','查看新增八張事件牌','sub wide')+['C','E','M','L'].map((k,i)=>'<details><summary>'+(['美蘇外交牌',...phases][i])+' · '+deck(k).length+' 張</summary>'+cardList(deck(k))+'</details>').join(''),'wideModal');return;
 case 'exposed':if(watching()||viewer!==R||!S.round.open)return;popup('<h2>藍方公開手牌</h2>'+cardList(S.hand.B),'wideModal');return;
 case 'log':showJournal(v||'all');return;
 case 'fold':toggleJournal();return;
 case 'battleLog':showJournal('all',false,i);return;
 case 'quick':quick=!quick;try{localStorage.setItem('destiny.open',quick?'yes':'no')}catch{}settings();return;
 case 'sound':muted=!muted;try{localStorage.setItem('destiny.mute',muted?'yes':'no')}catch{}settings();ping();return;
 case 'full':close();if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>flash('此裝置不支援全螢幕'));else flash('此裝置不支援全螢幕');return;
 case 'save':close();flash(storeGame()?'已儲存至此瀏覽器':'無法儲存，請匯出存檔');return;
 case 'export':{let a=document.createElement('a');a.download='中國之命運-回合'+S.turn+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return}
 case 'import':popup('<h2>匯入存檔</h2><p>選擇本遊戲匯出的檔案，將取代此局進度。</p><input type="file" accept=".json" id="load">');return;
 case 'restart':openLobby();return;
 case 'new':beginGame(v);return
 }
}
document.addEventListener('click',e=>{
 if(!allowClick&&e.target.closest('#atlas')&&e.detail)return;
 let b=e.target.closest('[data-act]');if(b)act(b.dataset.act);
 if(e.target===D){let a=D.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)close()}
});
document.addEventListener('change',async e=>{
 if(e.target.id!=='load'||!e.target.files.length)return;
 let old=S;
 try{
  let obj=JSON.parse(await e.target.files[0].text());
  if(!validAI(obj.ai)||obj.version!==1||!Array.isArray(obj.board)||!Array.isArray(obj.q)||!Array.isArray(obj.log)||!range(1,7).includes(obj.turn)||!obj.hand||(!obj.winner&&!obj.q.length))throw Error();
  for(let a of [obj.hand.R,obj.hand.B,obj.deck,obj.active,obj.discard,obj.out])if(!Array.isArray(a)||!a.every(id=>Object.hasOwn(CARDS,id)))throw Error();
  S=obj;for(const i of all)if(!Array.isArray(dice(i))||dice(i).length>3||dice(i).some(d=>!Object.hasOwn(maxDice,d.c)||!range(1,6).includes(d.n)))throw Error();
  if(!validFields(S)||!validRails(S)||!validDiplomat(S))throw Error();validateStateStrings(S);if(!S.winner){if(S.match&&!Insights.valid(S.match))throw Error();Match.resume()}else delete S.match;viewer=viewSide();pausedAI=false;aiFocus=0;back=[];inspect=false;resetView(true);
  ensureAllImagesLoaded(()=>{render();leaveLobby();storeGame();if(!S.ai&&!quick&&!S.winner)hideFor(viewer)})
 }catch{S=old;viewer=viewSide();if(live)render();popup('<h2>無法讀取這份存檔</h2><p>請選擇遊戲匯出的 JSON 檔。</p>'+btn('import','重新選擇','primary wide'))}
});

function validateStateStrings(obj){if(typeof obj==='string'&&/[<>"&]/.test(obj))throw Error();if(obj&&typeof obj==='object')Object.values(obj).forEach(validateStateStrings)}
const atlas=$('#atlas');
bindAtlas(atlas);
atlas.addEventListener('pointerover',e=>{
 let b=e.target.closest('.node');if(!b||fingers.size||e.pointerType==='touch')return;
 let i=+b.dataset.act.split(':')[1];over=i;setTimeout(()=>{
  if(i!==over||fingers.size||!b.isConnected)return;
  let r=b.getBoundingClientRect(),f=atlas.getBoundingClientRect(),el=$('#tip');
  el.innerHTML=nodeText(i)+'<br>'+(i<40?(rail(i)?'鐵路':'非鐵路')+(peace(i)?' · 停火':''):'外交格')+'　'+dice(i).map(d=>color[d.c]+d.n).join(' ')+'<br>'+optionList.filter(o=>o.site===i).map(o=>o.label).join(' ／ ');
  el.style.cssText='display:block;left:'+Math.max(8,Math.min(f.width-228,r.left-f.left-60))+'px;top:'+(r.top-f.top<100?r.bottom-f.top+18:r.top-f.top-92)+'px'
 },390)
});
atlas.addEventListener('pointerout',e=>{over=-1;$('#tip').style.display='none'});
new ResizeObserver(resize).observe(atlas);
D.addEventListener('close',scheduleAI);
if(restored){Match.resume();Archive.save();live=true;render()}
openLobby();
