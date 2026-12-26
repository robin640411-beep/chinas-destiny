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
const key='destiny.opponent.v1',phases=['内战前期','全面抗战','国共决战'],years=['1927 – 1936','1937 – 1945','1945 – 1949'];
let viewer=R,back=[],muted=false,quick=false,sorted=false,inspect=false,allowClick=true,optionList=[],snd,flashTimer,over=-1;
const memory=k=>{try{return localStorage.getItem(k)}catch{return null}};
let restored=false;
try{let save=JSON.parse(memory(key));if(save?.version===1&&validAI(save.ai)&&validFields(save)&&validRails(save)&&validDiplomat(save)){S=save;restored=true}else fresh()}catch{fresh()}
viewer=viewSide();muted=memory('destiny.mute')==='yes';quick=memory('destiny.open')==='yes';
function storeGame(){if(TableGuide.active)return true;Archive.save();try{localStorage.setItem(key,JSON.stringify(S));return true}catch{flash('无法自动保存，请使用选单导出存档');return false}}
function flash(s){$('#toast').textContent=s;$('#toast').classList.add('shown');clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('#toast').classList.remove('shown'),2300)}
function ping(f=480){
 if(muted)return;try{snd??=new AudioContext();let o=snd.createOscillator(),g=snd.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.038,snd.currentTime);g.gain.exponentialRampToValueAtTime(.0001,snd.currentTime+.16);o.connect(g);g.connect(snd.destination);o.start();o.stop(snd.currentTime+.17)}catch{}
}
function popup(html,cls=''){
 if(typeof cancelAI==='function')cancelAI();
 D.className=cls;D.innerHTML=ib('close','close','关闭')+html;if(!D.open)D.showModal();D.scrollTop=0
}
function close(){D.close();D.innerHTML=''}
function change(fn,undo=false){
 document.body.classList.remove('bigMap');
 let old=JSON.stringify(S),p=current();
 close();try{fn()}catch(e){if(!TableGuide.active)Archive.failure(e);S=JSON.parse(old);console.error(e);flash('操作未完成，已复原。');return}
 if(undo&&current()===p&&['setup','place'].includes(now()?.type))back.push(old);else back=[];
 if(!S.ai&&current()!==viewer&&!S.winner&&!quick)hideFor(current());
 aiFocus=0;viewer=viewSide();storeGame();render();ping(S.winner?800:undo?320:515)
}
function hideFor(p){
 if(S.ai)return;
 let el=$('#curtain');el.hidden=false;
 el.innerHTML='<div class="pass">'+printed('00','backCard')+badge(p)+'<div class="kicker">第 '+S.turn+' 回合　 · 　'+phaseName()+'</div><h1>请交给'+faction(p)+'玩家</h1><p>确认对方已移开视线，再查看手牌。</p>'+btn('ready','我是'+faction(p)+'，继续游戏','primary')+'</div>'
}
function phaseName(){return S.winner?'终局':now()?.type==='draft'?'选定战场':S.ar<0?'开局部署':S.ar===0?'头条新闻':'行动轮 '+S.ar+' ／ '+Math.max(maxAR(),S.ar)}
function bookNote(page){
 if(+page===1)return '新局采正式规则 120 张＋8 张扩充，共 128 张。第 3、4 回合依第 5、6、8 页禁止国共互相政变，含外交格。';
 return [2,4].includes(+page)?'本页采正式规则 120 张＋8 张扩充，共 128 张。前期 38、中期 41、后期 48 张，另有 C00。':'';
}
function header(){
 const side=p=>btn('status',badge(p)+'<span><strong>'+title[p]+(watching()||S.ai?.side===p?'<em class="cpuMark">AI</em>':'')+'</strong><small>战功 '+S.merit[p]+'　动员 '+S.mob[p]+'</small></span>','country '+p);
 $('#header').innerHTML='<div class="logo"><strong>中国之命运</strong><span>1927 <em></em> 1949</span></div><div class="score">'+side(B)+'<div class="scoreTracks">'+btn('status','<div>天命国运 <b>'+(S.vp?color[leader()]+' +'+Math.abs(S.vp):'0')+'</b></div><div class="bar"><i style="left:'+Math.max(0,Math.min(100,50+2.5*S.vp))+'%"></i></div>','scale')+movementTrack()+'</div>'+side(R)+'</div><nav>'+btn('rules',icon('book')+'<span>规则</span>','navitem','游戏规则')+btn('log',icon('log')+'<span>记录</span>','navitem','对局记录')+ib('settings','menu','游戏选单')+'</nav>'+tableStatus()
}
function mobVisual(large=false){
 const cells=mobText.map((_,i)=>{
  const even=i>0&&i%2===0,rHere=S.mob.R===i,bHere=S.mob.B===i,both=rHere&&bHere;
  const tokens=(rHere?'<i class="mobToken R'+(both?' stacked':'')+'" title="红方"></i>':'')+(bHere?'<i class="mobToken B'+(both?' stacked':'')+'" title="蓝方"></i>':'');
  return '<span class="mobCell'+(even?' priv':'')+(i===0?' zero':'')+(rHere||bHere?' occupied':'')+(both?' both':'')+'"><b>'+i+'</b>'+tokens+(large&&even?'<small>特权</small>':'')+'</span>'
 }).join('');
 return '<span class="mobRail'+(large?' large':'')+'">'+cells+'</span>'
}
function movementTrack(){
 return btn('mobility','<span class="mobTitle">政经动员</span><span class="mobSummary"><i class="mobToken R mini"></i><b>'+S.mob.R+'</b><i class="mobToken B mini"></i><b>'+S.mob.B+'</b></span>'+mobVisual(false),'movement','政经动员轨，红方第 '+S.mob.R+' 格，蓝方第 '+S.mob.B+' 格，查看门槛与奖励');
}
function tableStatus(){
 const cards=S.active.map(id=>btn('see:'+id,printed(id)+'<span>'+cardName(id)+'</span>','resident',cardName(id))).join('');
 return '<section class="tableStatus">'+btn('residents','驻场牌 · '+S.active.length,'residentCount','查看全部驻场牌')+'<div class="residents">'+(cards||'尚无驻场牌')+'</div></section>'
}
function movementDetails(){
 const rows=mobil.slice(1).map(([ops,d],j)=>{
  const n=j+1,at=[R,B].filter(p=>S.mob[p]===n).map(p=>color[p]).join('');
  const privilege=n%2?'':Math.min(S.mob.R,S.mob.B)>=n?'（已抵销）':Math.max(S.mob.R,S.mob.B)>=n?'（'+(S.mob.R>S.mob.B?'红':'蓝')+'方生效）':'';
  return '<tr><td>'+n+' '+at+'</td><td>'+ops+'</td><td>≥ '+d+'</td><td>'+mobText[n]+privilege+'</td></tr>'
 }).join('');
 popup('<h2>政经动员轨</h2><div class="mobLegend"><span><i class="mobToken R"></i>红方第 '+S.mob.R+' 格</span><span><i class="mobToken B"></i>蓝方第 '+S.mob.B+' 格</span></div>'+mobVisual(true)+'<table><tr><th>格</th><th>OP</th><th>d10</th><th>奖励与特权</th></tr>'+rows+'</table><p>从第 0 格出发。投入足够 OP 并掷达门槛，前进一格。对方追到同一偶数格时，该格特权抵销。</p>','wideModal')
}
function compass(){
 return '<svg class="compass" viewBox="-50 -56 100 108" fill="none" stroke="currentColor"><circle r="33"/><circle r="29"/><circle r="25" stroke-dasharray="1 3"/>'+range(0,7).map(i=>'<g transform="rotate('+i*45+') scale('+(i%2?.58:1)+')"><path d="M0 -42L-7 0H7Z" fill="#f5e7c5"/><path d="M0 -42V0H7Z" fill="currentColor"/></g>').join('')+'<circle r="5" fill="#eddaaa"/><text y="-46" text-anchor="middle" fill="currentColor" font-size="11">N</text></svg>'
}
const actInfo={draft:'选定开局战场',layout:'战略布局',gain:'分配增援',place:'放置影响力',damage:'分配损失',battle:'指定会战目标',support:'调集支援',coup:'指定政变骰',convertPick:'选择收编骰',split:'拆分骰子',merge:'合并骰子',headline:'暗选头条',turn:'选择行动牌',extra:'额外行动轮'};
function timeline(){
 return '<div class="era '+viewer+' epoch'+era()+'"><div class="eraTitle"><strong>'+phases[era()]+'</strong><span>'+years[era()]+'</span></div><div class="round"><span>回合</span>'+range(1,7).map(i=>'<b class="'+(i===S.turn?'here':i<S.turn?'past':'')+'">'+i+'</b>').join('')+'</div></div>'
}
const alertRule='★ 战场格会战分出至少 2:1 的胜负，或任一地点双方最终战力皆达 10，警戒当场 ＋1。★ 战场格政变（目标非白骰）：非停战区成功时警戒 −1、失败无额外惩罚；停战区成功时警戒 ＋1、失败（含平手）对手获得 ＋1 VP。白骰政变与一般格／外交格政变无额外影响。单次最多升 1 格，上限 5。回合末先结算战功差额，再看双方战功是否皆为 0，皆为 0 才降 1 格。';
const alertLabel=()=>['','全面和平','仅华中可战','华东、华北停火','华东停火','全面烽火'][S.alert];
function statusFoot(){
 return '<footer>'+btn('status',icon('shield')+'<span>大局警戒</span><strong>'+S.alert+'</strong><small>'+alertLabel()+'</small>','alert')+'<div class="levels">'+range(1,5).map(n=>'<i class="'+(S.alert>=n?'lit':'')+'"></i>').join('')+'</div>'+btn('status',icon('chart')+'战区计分与动员轨','trackbtn')+'</footer>'
}
function draftTrack(){
 return '<div class="draftTrack">'+draftOrder.map((p,k)=>{
  const f=S.fields[k],current=k===S.fields.length;
  return '<div class="'+p+(current?' here':'')+'"><b>'+badge(p)+faction(p)+'</b><small>'+(f?zones[zone(f.i)]:current?'选择中':'待选')+'</small></div>'
 }).join('')+'</div>'
}
function ongoingRules(p){
 const lines=[];
 if(S.round.fieldBlocks?.length)lines.push('M40　'+S.round.fieldBlocks.map(z=>zones[z]).join('、')+'本回合禁止建立或移入战场。');
 if(af('L46')&&p===R)lines.push('L46　红方不得移除或移出蓝方控制战场。');
 if(af('L47')&&p===R)lines.push('L47　战略转移只需 3 OP，当回合攻打移入地掷骰 ＋1。');
 return lines.length?'<p class="fieldNote">'+lines.join('<br>')+'</p>':''
}
function fieldPanel(t){
 const draft=t.type==='draft',shift=t.mode==='shiftField',n=S.fields?.length||0;
 let h='<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+(draft?'第 '+(n+1)+' 手／4':modeLabel(t.mode,t.p))+'</div>'+
  '<h2>'+(draft?'选定开局战场':shift?(t.from?'选择移入地':'选择移出战场'):t.mode==='establish'?'建立战场':'移除战场')+'</h2>';
 h+=draft?draftTrack()+'<p>每区只选一处。点亮起的地点，或展开下方战区。四枚放完再部署影响力。</p>':
  shift?(t.from?'<div class="fieldNote">移出　'+zones[zone(t.from)]+'·'+code(t.from)+' '+name(t.from)+'</div><p>选一处有己方骰的一般格。转移战场，影响力原地不动。</p>'+btn('repickSource','重选移出地','sub wide'):'<p>先选有己方骰的战场，再选有己方骰的一般格。同区或跨区皆可，次数不限。</p>'):
  '<p>限有己方骰的地点。变更永久生效，布局次数与各区星数增减皆无回合限制。</p>';
 if(!draft)h+=ongoingRules(t.p);
 for(const [z,label] of zones.entries()){
  const entries=optionList.map((o,k)=>zone(o.site)===z?btn('pick:'+k,code(o.site)+' '+name(o.site),'option'):null).filter(Boolean);
  const chosen=draftAt(z),hint=draft?'':'　'+fieldCount(z)+' ★';
  if(entries.length)h+='<details class="draftZone"'+(!draft&&optionList.length<=6||draft&&n===3?' open':'')+'><summary>'+label+hint+'<span>'+entries.length+' 处可选</span></summary><div>'+entries.join('')+'</div></details>';
  else if(draft&&chosen)h+='<div class="draftLocked">'+label+'<span>'+faction(chosen.p)+' ★ '+name(chosen.i)+'</span></div>'
 }
 return h
}
function confirmShift(t,index,i){
 const from=t.from,change={from,i,on:true},cost=layoutCost('shiftField',t.p);
 const place=j=>zones[zone(j)]+'·'+code(j)+' '+name(j);
 const estimate=z=>{
  const a=stats(z),b=stats(z,change),n=fieldCount(z),d=layoutDelta(z,change);
  const row=p=>'<tr><td>'+faction(p)+'</td><td>'+a[p].label+' '+a[p].pts+'</td><td>'+b[p].label+' '+b[p].pts+'</td></tr>';
  return '<p class="fieldNote">'+zones[z]+'战场 '+n+' → '+(n+d)+' 格</p>'+
   (n+d===0?'<p class="warning">本区将只计在场分。</p>':n===0?'<p class="warning">本区将恢复一般计分。</p>':'')+
   '<table><tr><th>试算</th><th>目前</th><th>转移后</th></tr>'+row(R)+row(B)+'</table>'
 };
 popup('<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+cost+' OP</div><h2>战略转移</h2>'+
  '<p>移出　'+place(from)+'<br>移入　'+place(i)+'</p>'+
  unique([zone(from),zone(i)]).map(estimate).join('')+
  '<p>两地同时永久变更。影响力、控制与警戒不变，不立即计分。'+(t.ops>cost?'剩余 '+(t.ops-cost)+' OP 放弃。':'')+'</p>'+
  btn('pick:'+index+':yes','确认转移 · '+cost+' OP','primary wide')+btn('close','重选移入地','sub wide')+btn('repickSource','重选移出地','sub wide'))
}
function confirmField(t,index){
 const i=optionList[index]?.site;if(!i)return;
 if(t.mode==='shiftField'){confirmShift(t,index,i);return}
 const draft=t.type==='draft',z=zone(i),on=draft||t.mode==='establish',a=stats(z),b=stats(z,{i,on});
 const prev=fieldCount(z),total=prev+(on?1:-1);
 const line=p=>'<tr><td>'+faction(p)+'</td><td>'+a[p].label+' '+a[p].pts+'</td><td>'+b[p].label+' '+b[p].pts+'</td></tr>';
 popup('<div class="eyebrow">'+badge(t.p)+faction(t.p)+' · '+zones[z]+'战区</div><h2>'+code(i)+' '+names[i-1]+'</h2>'+
  '<p>'+(draft?'放下第 '+(S.fields.length+1)+' 枚开局标记。'+zones[z]+'的开局选点完成。局中仍可用战略布局调整。':
   '花费 '+fieldCost[t.mode]+' OP 永久'+(on?'建立':'移除')+'战场。'+(t.ops>fieldCost[t.mode]?'剩余 '+(t.ops-fieldCost[t.mode])+' OP 不保留。':''))+'</p>'+
  (!draft?'<p class="fieldNote">'+zones[z]+'战场 '+prev+' → '+total+' 格。</p>':'')+
  (!total?'<p class="warning">移除最后一格后，只计在场分。'+(z===2?'华东无法全面控制直胜。':'')+'</p>':!prev?'<p class="warning">重新建立战场后恢复一般计分。</p>':'')+
  '<table><tr><th>试算</th><th>目前</th><th>变更后</th></tr>'+line(R)+line(B)+'</table>'+
  '<p>不立即得分。'+(total&&cardStar(i)&&!on?'驻场事件仍保留计分用星号。':'')+(peace(i)?'本区仍维持停火。':'')+'</p>'+
  btn('pick:'+index+':yes',draft?'确认放置 ★':on?'确认建立战场':'确认移除战场','primary wide')+btn('close','重新选点','sub wide'))
}
function setupPanel(t){
 const red=viewer===R,n=red?7:6;
 const used=t.used.filter(i=>red?rail(i)&&i!==38:i<20).length;
 return '<div class="eyebrow">'+badge(viewer)+faction(viewer)+'行动</div><h2>开局部署</h2><p>点击地图上的地点，每次放入 1 点'+color[viewer]+'骰。'+(red?'非铁路地点与南昌可集中配置。':'华东、华中限已有蓝骰或其相邻地点。')+'</p><div class="quota"><span>剩余配点</span><strong>'+t.n+' <small>/ '+n+'</small></strong></div><div class="diamonds">'+range(1,n).map(i=>'<i class="'+(i<=t.n?'filled':'')+'"></i>').join('')+'</div><div class="limit">'+icon('info')+(red?'铁路潜伏':'华北、东北')+'　'+used+' / '+(red?3:2)+' 处，每处限 1 点</div><div class="actions">'+btn('undo',icon('undo')+'撤回','sub '+(!back.length?'off':''))+(t.n?btn('auto',icon('auto')+'建议配点','primary'):btn('accept',icon('check')+'确认部署','primary'))+'</div>'
}
function finalTable(){
 if(!S.finalLedger)return '';
 const {start,lines}=S.finalLedger;
 return '<div class="ledger">战功结算后　'+(start?color[start>0?R:B]+' ＋'+Math.abs(start):'平手')+'<table><tr><th>战区</th><th>蓝方</th><th>红方</th></tr>'+lines.map((z,i)=>'<tr><td>'+zones[i]+'</td><td>'+z.B.pts+'</td><td>'+z.R.pts+'</td></tr>').join('')+'</table>'+(S.reason==='1949 年终局计分'?'外交牌　'+faction(S.diplomat)+' ＋1 VP':'')+'</div>'
}
function panel(){
 let t=now(),p=viewer,h='';
 if(S.winner){h='<div class="victory">'+badge(S.winner)+'<h2>'+(watching()?faction(S.winner)+' AI 获胜':S.ai?(S.winner===viewer?'你赢了':'AI 获胜'):title[S.winner]+'获胜')+'</h2><p>'+(S.ai?title[S.winner]+'　·　':'')+S.reason+'</p>'+(S.reason==='全面和平停战'?'<p>警戒降至 1。'+(S.vp?'国运领先 '+Math.abs(S.vp)+' VP。':'国运平手，持有外交牌者获胜。')+'</p>':'')+finalTable()+btn('log','对局记录','sub')+btn('info:latest','对战信息','sub')+btn('restart','再开一局','primary')+'</div>'}
 else if(cpuTurn())h=aiPanel(t);
 else if(t.type==='setup')h=setupPanel(t);
 else if(t.type==='draft'||t.type==='layout')h=fieldPanel(t);
 else {
  const label=t.label||actInfo[t.type]||'行动选择';
  h='<div class="eyebrow">'+badge(p)+faction(p)+' · '+phaseName()+'</div><h2>'+label+'</h2>';
  if(t.text)h+='<p>'+t.text+'</p>';
  if(t.rolls)h+='<div class="rolls">'+t.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>';
  if(t.cards?.length)h+='<div class="reveal">'+t.cards.map(id=>btn('card:'+id,printed(id))).join('')+'</div>';
  if(t.type==='message')h+=(t.battleLog!=null?btn('battleLog:'+t.battleLog,icon('log')+' 查看会战详情','sub wide'):'')+btn('accept','继续','primary wide');
  else if(t.type==='extra'){
   const mustExtra=dueScores(p).length>0&&!(blockedByTrap(p)&&S.hand[p].some(id=>!scoring(id)&&effective(p,id)>=2));
   h+=(mustExtra?'<p class="warning">手中仍有必打计分牌，已锁定「保留手牌」，须使用额外行动轮打出计分牌。</p>':'')+btn('extra','使用额外行动轮','primary wide')+(mustExtra?'':btn('accept','保留手牌','sub wide'))
  }
  else if(t.type==='headline'){
   h+='<p>从手牌暗选一张。双方亮牌后只结算事件，印制点数高者先行，计分牌最后，同点红方优先。'+(era()===2?'受降后黄牌只能用点数，不能作头条。':'')+'</p>';
   if(privilege(p,4)&&S.heads[other(p)])h+=btn('card:'+S.heads[other(p)],'破译头条 · '+cardName(S.heads[other(p)]),'sub wide')
  }else if(t.type==='turn'){
   const lockScore=mustPlayScoring(p);
   h+='<p>'+(S.round.stuck[p]?'封锁中，仅可打出计分牌（回合末自动解除）。':lockScore?'剩余出牌轮数与必打计分牌数相同，非计分牌已锁定为留牌。':S.hand[p].includes(S.force[p])?'本轮须使用指定牌的行动点数。':'点击手牌查看事件与可用行动。'+['前期会战不能攻打黄骰。','抗战期间，常规会战只能攻打黄骰。','日本已投降，黄星事件失效。'][era()])+'</p>';
   h+=ongoingRules(p);
   if(lockScore)h+='<div class="warning">请先打出计分牌（其余手牌已自动锁定为本回合留牌）。</div>';
   else if(S.hand[p].some(scoring))h+='<div class="warning">回合结束前须打出所有计分牌。</div>';
   if(S.last)h+=btn('card:'+S.last,'最近出牌　'+cardName(S.last),'sub wide');
   if(!S.ai&&S.round.recent!=null)h+=btn('log',shortReport(S.log.slice(S.round.recent)).join('<br>'),'recap')
  }else{
   if(S.last)h+=btn('card:'+S.last,icon('cards')+' '+cardName(S.last),'source');
   if(t.type==='place')h+=(!t.n&&!t.bonus.length?'<p>点数分配完毕，请确认放置影响力。</p>':'<p>剩余 '+t.n+' Ops'+(t.bonus.length?'，另有'+t.bonus.map(k=>k===40?'苏联':'美国').join('、')+'外援各 1 点':'')+(t.diplomatic?'。亲善且非敌控格每点 1 Ops，其余 2 Ops。':'。敌控格每点花费 2 Ops。')+'</p>');
   if(t.type==='rail')h+='<p>每段 2 OP，尚可'+(t.mode==='breakRail'?'永久破坏':'修复')+' <b>'+t.n+'</b> 段。限至少一端有己方骰的铁路。只阻断／恢复铁路远援与机动，不改相邻、控制与警戒。'+(t.mode==='breakRail'?'永久保留至被修复。':'')+'</p>';
   if(t.type==='gain'||t.type==='damage')h+='<p>'+(t.type==='gain'?'放入'+color[t.c]+'骰'+(t.amount?'，每处 '+t.amount+' 点':''):'扣除指定骰点')+'，剩余 '+t.n+(t.newDie?' 颗':t.amount?' 处':' 点')+'。</p>';
   if(t.type==='coup')h+='<p>发动骰与目标骰各掷 d10。发动方加 '+t.ops+' 点，失败（含平手）时，'+(t.safe?'事件保护发动骰。':'发动骰整颗移除。')+'</p>'+(optionList.some(o=>star(o.site)&&peace(o.site))?'<div class="warning">停战区 ★ 战场政变（非白骰）：成功警戒 ＋1，失败（含平手）对手 ＋1 VP。</div>':'')+(S.alert===2&&optionList.some(o=>star(o.site)&&!peace(o.site))?'<div class="warning">非停战区 ★ 战场政变（非白骰）：成功将立即和平终局，失败无额外惩罚。</div>':'');
   if(t.type==='battle')h+='<p>选择目标，再调集支援。'+(t.allNear?'相邻支援自动加入。':'基础上限 '+t.limit+' 处。')+'</p>';
   if(t.type==='support'){
    let f=forceData(t);h+='<p>'+name(t.i)+' · 攻 '+f.A+'（修正 '+f.mod+'）／ 守 '+f.D+'<br>支援 '+t.a.length+' 处，基础上限 '+t.limit+'。'+(t.ignore&&peace(t.i)?'停战区事件会战：守方无法派兵协防。':f.defenders.length?'协防来自'+f.defenders.map(name).join('、')+'。':'')+'</p>';
    if(t.p===R&&redTransferBonus(t.i))h+='<p class="fieldNote">L47　攻打本回合移入的战场，掷骰 ＋1，已计入修正。</p>';
    if(S.alert<5)h+='<div class="warning">'+(star(t.i)?'★ 战场分出至少 2:1 胜负，或':'')+'双方最终战力皆达 10，警戒 '+S.alert+' → '+(S.alert+1)+'。</div>'
   }
   let a=optionList.map((o,i)=>btn('pick:'+i,o.label,'option'+(o.label.startsWith('掷骰')||o.label.startsWith('完成')?' primary':'')));
   let common=optionList.map((o,i)=>o.site?null:a[i]).filter(Boolean);
   if(back.length)h+=btn('undo',icon('undo')+'撤回','sub');
   if(a.length>6&&optionList.some(o=>o.site)){h+='<p>点击地图或从清单选择地点。</p>'+common.join('')+'<details><summary>可选地点（'+(a.length-common.length)+'）</summary>'+a.filter((v,i)=>optionList[i].site).join('')+'</details>'}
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
  return btn('card:'+id,'<span class="picture" style="background-image:url('+assetUrl('../assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))+');'+(scoring(id)?'background-position:'+['89% 1%','44% 34%','62% 65%','42% 78%'][Number(id.slice(1))-1]:'')+'"></span><span class="ribbon">'+(scoring(id)?'◆':id==='C00'?'4⁺':c.ops)+'</span><b>'+cardName(id).replace(/（.*）/,'')+'</b>','tile '+c.col+(locked?' locked':'')+(id==='C00'?' dip':''),cardName(id))
 }).join('');
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('cards')+faction(viewer)+'手牌 <b>'+a.length+'/'+handLimit()+'</b>'+(hasDip?'<small class="heldDip" title="外交牌不计入手牌上限">另持外交牌</small>':'')+'</h3>'+btn('sort',icon('sort')+(sorted?'原排序':'按点数'),'chip')+(S.ai?speedButton():btn('hide',icon('eye')+'遮牌','chip'))+(S.round.open&&viewer===R?btn('exposed','蓝方明牌','chip'):'')+'<span class="spacer"></span>'+btn('deck','牌库 '+S.deck.length+'　弃牌 '+S.discard.length+'　驻场 '+S.active.length,'chip')+'</div><div class="rack" style="--count:'+Math.max(8,a.length+Number(hasDip))+'">'+(row||'<span>没有手牌</span>')+'</div>'
 if(previous) $('.rack').scrollLeft=previous;
}
function render(){
 over=-1;$('#tip').style.display='none';
 optionList=!cpuTurn()&&!S.winner&&(interactive.includes(now().type)||now().type==='setup')?options():[];
 header();mapView();panel();hand();scheduleAI()
}
function card(id,canUse=true){
 let c=CARDS[id],t=now(),p=viewer,n=effective(p,id),h='',playable=!cpuTurn()&&canUse&&t&&legalHand(t).includes(id);
 if(playable&&t.type==='headline')h=btn('play:'+id+':event','确定暗选头条','primary wide');
 else if(playable){
  const opp=mustEvent(p,id)&&S.force[p]!==id&&!S.round.stuck[p];
  const labels={establish:'建立战场 · 3 OP',revoke:'移除战场 · 2 OP',breakRail:'破坏铁路 · 2 OP／段',repairRail:'修复铁路 · 2 OP／段',event:scoring(id)?'立即计分':'发动事件',dplace:'外交影响力 · 4',dcoup:'外交政变 · 4',mobil:'政经动员 · ≥ '+(mobil[S.mob[p]+1]?.[1]??'')};
  const modes=legalModes(p,id);
  if(modes.some(m=>fieldCost[m]))h+='<p class="fieldNote">战略布局　每回合不限次数，变更永久保留。</p>';
  if(modes.some(m=>railCost[m]))h+='<p class="fieldNote">铁路破修　2 OP／段（4 OP 可选两段），须至少一端有己骰；破坏永久保留至修复。</p>';
  h+=ongoingRules(p);
  if(opp)h+='<p>'+(c.col===Y?'日军事件由对手决策，动员也会触发。':'强制触发对手事件，投入动员可免除。')+'</p>';
  if(opp)h+=btn('play:'+id+':choose','先结算事件，再选行动','primary wide');
  h+='<div class="modegrid">'+modes.map(m=>btn('play:'+id+':'+m,(opp&&m!=='mobil'?'先':'')+(labels[m]||modeLabel(m,p)),'option '+(m==='event'?'primary':''))).join('')+'</div>'
 }else if(watching())h='<p>'+(needsHandoff()?'关闭后仍会等待你确认换边。':S.winner?'对局已结束。':'检视期间 AI 会暂停，关闭后继续。')+'</p>';
 else if(cpuTurn())h='<p>检视期间 AI 会暂停，关闭后继续。</p>';
 else if(id==='C00'&&!S.ready)h='<p>外交牌下回合才可使用。</p>';
 else if(t?.type==='draft')h='<p>先选定四区战场，再分配影响力。开局放置不消耗手牌。</p>';
 else if(t?.type==='setup')h='<p>部署时可以先检视手牌，完成后再选头条。</p>';
 else if(t?.type==='headline'&&era()===2&&c.col===Y)h='<p>日本已投降，黄牌仅能在行动轮使用点数。</p>';
 else if(t?.type==='headline'&&['C00','E34'].includes(id))h='<p>此牌不可作为头条。</p>';
 else if(t?.type==='turn'&&!canUse)h='';
 else if(t?.type==='turn'&&!playable)h=mustPlayScoring(p)?'<p class="warning">剩余出牌轮数仅够打出计分牌，此牌已锁定为本回合留牌，请先打出计分牌。</p>':'<p>此牌目前无法打出。</p>';
 if(id==='C00')h='<p>外交牌由'+faction(S.diplomat)+'另持。开局、转交及翻正后均不计入手牌上限。</p>'+h;
 let a=c.col;
 popup('<div class="inspectCard">'+printed(id)+'<div><div class="kicker">'+id+'　'+(a==='S'?'战区计分':a==='D'?'常驻外交':a===W?'中立':title[a])+'</div><h2>'+cardName(id)+'</h2><div class="tags">'+(scoring(id)?'不可留手':id==='C00'?'外交 4 Ops ／ 外援 '+n+' Ops':'行动值 '+n+' Ops')+(c.stay?'　持续驻场':c.once?'　事件后移出':'')+'</div>'+h+'</div></div>','cardModal')
}
function locationInfo(i){
 let a=optionList.map((o,k)=>o.site===i?btn('pick:'+k,o.label,'option'):null).filter(Boolean);
 let neighbors=i<40?near[i]:projection[i];
 const broken=i<40?tracks.filter(e=>cut(e)&&e.split('-').includes(String(i))):[];
 popup('<div class="kicker">'+(i<40?zones[zone(i)]+'战区　'+code(i):'大国外交')+'</div><h2>'+names[i-1]+(star(i)?' ★':scoreStar(i)?' · 计分时为 ★':'')+'</h2>'+fieldDescription(i)+'<div class="bigDice">'+showDice(i)+'</div><p>'+(control(i)?title[control(i)]+'控制':'无人控制')+(i<40?'　'+(rail(i)?'铁路':'非铁路')+(peace(i)?'　停火中':''):'')+'</p><p>'+(i<40?'相邻地点':'外援投射')+'　'+neighbors.map(name).join('、')+'</p>'+(broken.length?'<p class="warning">中断铁路　'+broken.map(edgeShort).join('、')+'（只阻断铁路远援／机动，仍直接相邻）</p>':'')+a.join('')+(i<=39?btn('region:'+zone(i),zones[zone(i)]+'计分　'+regionScale(zone(i),' / '),'sub wide'):''))
}
function status(){
 const st=zones.map((z,i)=>{let a=stats(i);return '<tr><td>'+z+'</td>'+[B,R].map(p=>'<td>'+a[p].n+' 格 '+a[p].s+'★　'+a[p].label+' <b>'+a[p].pts+'</b></td>').join('')+'</tr>'}).join('');
 popup('<h2>战局总览</h2><p>国运 '+(S.vp?faction(leader())+'领先 '+Math.abs(S.vp)+' VP':'平手')+'　警戒 '+S.alert+' · '+alertLabel()+'　外交牌由'+faction(S.diplomat)+'持有</p><details><summary>大局警戒与停火</summary><p>'+alertRule+'</p><p>警戒 4、3、2 依序追加华东、华北、东北停火。降至 1 立即终局，国运平手由持外交牌者获胜。</p></details>'+(watching()?'<p>'+watchCaption()+'</p>':S.ai?'<p>你执'+faction(viewer)+'　·　'+levels[S.ai.level]+' AI 执'+faction(S.ai.side)+'，手牌 '+S.hand[S.ai.side].length+' 张。</p>':'')+'<table><tr><th>预估</th><th>国民政府</th><th>中国共产党</th></tr>'+st+'</table><p>备用骰　'+[B,R,W,Y].map(p=>color[p]+' '+pool(p)).join('　')+'</p><h3>政经动员　蓝 '+S.mob.B+' ／ 红 '+S.mob.R+'</h3><table>'+mobil.slice(1).map(([ops,d],j)=>'<tr><td>'+(j+1)+'</td><td>'+ops+' Ops</td><td>≥ '+d+'</td><td>'+mobText[j+1]+'</td></tr>').join('')+'</table><p>偶数格特权仅在对方尚未抵达该格时生效。</p>','wideModal')
}
const cardList=(a,none='尚无卡牌')=>a.length?'<div class="gridCards">'+a.map(id=>btn('see:'+id,printed(id))).join('')+'</div>':'<p>'+none+'</p>';
function expansionGallery(){
 popup('<div class="eyebrow">正式规则 120 张＋8 张扩充　·　共 128 张</div><h2>新增八张事件牌</h2>'+
 '<p>正式规则前期 36 张、中期 38 张、后期 45 张，另有 C00。扩充依序增加 2、3、3 张，合计前期 38 张、中期 41 张、后期 48 张与 C00。新局自动加入，旧存档维持原牌组。点击卡面可放大。</p>'+
 '<div class="gridCards expansionCards">'+expansionIds.map(id=>btn('newCard:'+id,printed(id)+'<b>'+id+'　'+CARDS[id].ops+' OP</b><span>'+cardName(id)+'</span>')).join('')+'</div>','wideModal')
}
function changelog(){
 const items=[
  ['平衡修订','废牌重制（M31／M37／L11）与 100 局大师 AI 平衡校准','依据 200 局实战冷门牌体检结果，补强三张主动发动率偏低之历史事件牌，并以 100 局大师 AI（R3 vs B3）验证通过：① M31《抗日民族统一战线》改为发动方于己骰格自由分配 ＋2 点并获 ＋1 VP、对手 ＋1 点（主动发动率 2.8% → 15.3%，合法中期 19.0%）；② M37《地方实力派抗战起义》放宽可选白骰格或邻近日军空槽起义，会战获 ＋2 修正且可带 1 格相邻己军协攻，获胜得 ＋1 战功、＋1 VP 并于会战格放 1 点己方影响力，红白同格另可选 2 OP 安全政变（主动发动率 0% → 46.4%，抗战期 57.7%）；③ L11《古宁头与登步岛大捷》改为于上海／杭州／台湾自由分配 3 点蓝骰并可于其中 1 处拆骰 1 次，维持无无条件 VP（蓝主动发动率 26.3%、红动员压制达 52.2%）。100 局大师对战实测总胜率 47:53、后期 40:39、第 7 回合红优 27:19（均分 ＋6.74 VP），全 128 张牌零废牌。'],
  ['大师 AI','新增第四难度「大师 AI（v6.6）」：对抗搜索、手牌经济与统一胜率估值','① 新增「大师」难度（大厅对战、AI 观战与快速模拟皆可选用），严格遵守零隐藏信息作弊与零预掷乱数。② 导入统一净 VP 胜率估值函数（整合实时国运、未见计分机率、T3–T4 1945 受降后四大战区精确投射、L03 华东全控与双步连环拆星、全警戒 5↔1 梯度与蓝方前中期抢停战时钟、M19／M29 陷阱、第 7 回合精确终局计分与铁路远援网）。③ 导入卡牌驱动游戏（CDG）手牌资产／负债经济模型：针对敌方强制驻场核弹（如 E18／E09／E17／M19／L34）以实盘模拟精确计算净损并优先以动员清除，同时留强出弱并准时释放己方王牌事件；多点放置改采光束搜索（Beam Search）规划完整 n OP 组合，会战／政变／动员全面采用全分支精确期望值展开。④ 顶尖候选执行 2 层敌方反击对抗搜索（预判对手最强政变／会战／放点／改星／未见计分反制）与前置开锁／计分连段前瞻，并自动比对强制敌牌「先行动 vs 先事件」双顺序。'],
  ['规则与 AI','停战区开放政变与支援、事件会战破例 ＆ 全难度铁路破修 AI','① 停战区仍禁止主动发动会战，但开放进行政变与向外派兵支援（含攻方远援与守方协防）。② 政变额外影响仅适用 ★ 战场格且目标非白骰：非停战区成功警戒 −1、失败无额外惩罚；停战区成功警戒 ＋1（上限 5）、失败（含平手）对手 ＋1 VP（抗战中期对黄骰同样适用）；红方对白骰政变不论何时何区、成败皆无额外影响。③ 卡牌事件触发之会战可凌驾停战区与锁区限制，且攻方可派兵支援、守方不得派兵协防。④ 修正全难度 AI 铁路破修估值与抗战中期（T3–T4）目标判定，入门／标准／进阶与红蓝双方皆会合理执行破坏与修复。'],
  ['平衡修订','1945 日本投降与后期 VP 卡牌调整','① 第 4 回合末受降改为：东北撤黄并于有黄格各放红 1；关内撤黄并于有黄格各放蓝 1（每格上限 1，不再按黄骰颗数叠加）；台湾撤黄放蓝 2，M17《开罗宣言》驻场再放蓝 1。② 后期卡牌 VP 调整：L08《中美商约》改为同时控制美国外交格与南京才获 +1 VP；L11《古宁头》移除无条件蓝 +1 VP；L32《辽沈战役》控制锦州另加红 +2 VP；L34《百万雄师过大江》会战获胜另加红 +2 VP。同步更新 4 张卡面、正式规则书第 7／8 页、速查表与互动教学。100 局进阶对战实测由 47:53 转为 58:42，呈现「前期蓝强（T1–T4 15:4）→ 后期红反攻（T5–T7 54:27）」。'],
  ['规则与介面','永久破坏／修复铁路 ＆ 不对称进阶 AI v5.5 ＆ 图形标记翻新','① 新增「破坏／修复铁路」行动（2 OP／段、4 OP 可操作两段；限至少一端有己方骰的铁路，不限控制权与停火区、不改警戒；破坏永久保留至被修复或 L43 全清；只阻断铁路远援与机动，两端仍直接相邻；M35 锁定路段须由 L43 解除）。② 红蓝不对称进阶 AI v5.5：红方专攻干线咽喉破袭、非铁路根据地与 T4 受降前清黄／卡位，蓝方偏重抢修主力走廊；取消 v5.3 对负面蓝牌重复扣分的双重惩罚并修正持计分牌误打 M19／M29 自锁问题（100 局进阶对战红方胜率由 36% 提升至 47%）。③ 全面导入 5 款复古珐瑯图形标记：实体战场（中立交剑金星徽）、已移除战场（碎星禁行徽，不再使用 ＋／× 文字）、破坏铁路（断轨闪电徽）与红蓝政经动员筹码，并翻新政经动员轨版面。④ 规则书第 1、2、4 页牌数统一修正为 128 张（1＋38＋41＋48），第 4、8 页补齐铁路破修条文。'],
  ['AI 更新','进阶红方 AI 修正 v5.3','进阶难度的红方不再发动胜率过低的政变；国运落后时，不在警戒 3 以下自己在 ★ 战场政变压低警戒、送蓝方和平胜利；会优先用动员压制蓝方强制事件；也较少把影响力堆在没有威胁的后方。蓝方与入门、标准难度不变。'],
  ['规则与 AI','蓝白同阵营 ＆ 抗战中期禁国共互政变 ＆ AI 修正 v5.2','① 蓝白同阵营：任何回合蓝方皆不可对白骰发动联合会战或政变（红方不限，历史卡牌事件照牌面执行）；② 三时期政变目标明确化：前期红对蓝／白／黄、蓝对红／黄；抗战中期（T3–4）国共共同抗战禁止红蓝互相政变（红仅对黄／白，蓝只能对日军黄骰）；决战后期（T5–7）日军已投降无黄骰，红对蓝／白、蓝只能对红骰；③ 修正 AI 操控 E26 选单与 E14／M22 渗透政变目标估值。'],
  ['AI 更新','进阶 AI 动态浮动评分与出牌顺序前瞻 v5','进阶 AI 不再使用固定卡牌常数，每次决策皆依当下盘面控制、天命国运逼近 20 VP 程度、大局警戒停战临界、剩余回合与己方手牌即时重算全牌库 128 张牌的行动与事件分数，并通过二步出牌顺序前瞻（A → B 对比 B → A）自动规划前置开锁（如先打外交影响力开锁东北民主联军、先打江浙财阀开锁五次围剿）与「先结算优势计分牌、再处理强制负面事件」。全程严格遵守零隐藏信息作弊与零预掷乱数。可在「对战信息」按 v5 版本筛选。'],
  ['文字优化','政经动员第 8 格与全套卡牌／规则用语清晰化','将规则书、单页速查表与介面中易误解的政经动员第 8 格说明统一改为直观的「★ 可打出留牌，多执行 1 次额外行动轮」（不限前／中／后期皆适用）；并将全游戏与 22 张重制卡面的「兵力／放点」及「蓝控／红控／日控」简称全面统一为「影响力／放置或增加影响力」与「蓝方控制／红方控制／日军控制」，同时加入素材自动快取更新机制。'],
  ['AI 更新','红蓝事件评估 v4','AI 选牌前会先在盘面副本试算增援、控制变化、会战支援和胜负。淮海战役、胡宗南闪击延安等事件可直接取胜时优先考虑。也会评估剩余行动轮、驻场效果与取消对手事件的价值。可在「对战信息」按 AI 版本筛选。'],
  ['用语统一','全面统一为「影响力／放置影响力」','依「骰子即影响力」设计原则，将规则书、玩家桌面速查表、9 张卡牌面（C00、E10、E28、E33、M25、M35、L14、L27、L28）及网页游戏介面、战报与对战信息中的「兵力／增兵／放点」统一修正为「影响力／放置或增加影响力」。'],
  ['规则更新','取消政变失败对手＋1 VP 惩罚','政变失败（含平手）只撤除发动骰（事件保护则保留），对手不再获得 VP。★ 战场政变失败仍使警戒 ＋1。'],
  ['规则更新','战场政变成败双向连动大局警戒','★ 战场政变成功，警戒立即下降 1 格。失败（含平手）则警戒上升 1 格，最高 5。一般地点与美苏外交格政变不影响警戒。'],
  ['对战信息','历史对局与策略分析','记录新对局的胜负、逐回合局势、用牌、战场变化与会战。快速模拟可选择保留每局战报。旧版仅有的胜场总数仍在快速模拟页面。'],
  ['规则更新','取消每回合战场（★）星数增减限制','全面移除旧版「每战区每回合战场净增减最多 ±1 格」条款，实体桌面无须记录回合初星数，盘面即完整状态。凡有己方骰的中国地点（且未受 M40 当回合锁区或 L46 蓝方控制护星限制），同一回合内可不限次数执行移除战场（2 OP）、建立战场（3 OP）或同区／跨区战略转移（4 OP），亦可单回合连撤至零战场拆解对手全面控制。'],
  ['核心改版','永久战略布局与 1927 开局四区战场轮选','开局保留 13 处固定战场，先由红 → 蓝 → 红 → 蓝在四个战区各自选 1 处一般格设为战场（共 17 ★），选毕再由红方配 7 点、蓝方配 6 点。局中所有战略布局变更皆跨回合永久保留，即时连动大局警戒升降、事件目标与战区计分；无实体战场的战区只计在场分并暂停华东全控直胜。'],
  ['牌库扩充','新增 8 张「战略布局版」扩充事件牌（共 128 张）','新增前期 E37《黄金十年·粤汉通车*》、E38《农村包围城市*》；抗战中期三张日军黄牌 M39《日军进驻上海租界*》、M40《浙赣会战·毁城拆轨*》、M41《关东军特别大演习*》；以及决战后期 L46《重点进攻与清剿*》［驻场］、L47《十大军事原则*》［驻场］、L48《三人小组与军调部*》。全套卡面与规则文字已同步移除旧版 ±1 限制描述。'],
  ['AI 进化','跨回合长程战略布局 AI（零隐藏牌讯作弊）','进阶与标准 AI 新增六大长程规划能力：① 依公开弃牌与移出牌动态算牌，自动将影响力转向未出计分牌与双重计分战区；② 第 3、4 回合预判「1945 日本受降」（东北撤黄、关内黄转蓝 1），提前抢驻东北并清理关内日军；③ 识别山海关、徐州、郑州等跨区铁路咽喉与非铁路根据地；④ 懂得在敌控 ★ 植入 1 点潜伏骰、优先拔除己控 ★ 内的敌方孤骰保星，并能启动「双步连撤战场」瓦解对手华东全控威胁；⑤ 多点放置影响力可推算 6→1 溢位夺控与连抢两格跨越支配门槛；⑥ 整手牌序支援「先布局夺支配、下一轮再打计分牌」、「保留动员额度与留毒牌过回合压制敌方强事件」及警戒 2 和平终局控场。'],
  ['文件与工具','8 页规则书、单页速查表与观战／模拟器同步','内建 8 页《战略布局版》正式规则书影像、A4 单页玩家桌面速查表 PDF、AI 对 AI 逐轮观战席与背景 Web Worker 高速对战模拟器均已同步至最新规则。']
 ];
 popup('<div class="eyebrow">目前更新状态　·　停战政变修正 ＆ 铁路 AI 全面校准</div><h2>更新说明</h2>'+
  '<div class="updateBanner"><div><strong>战略布局版（正式规则 120 张＋8 张扩充 · 全难度 AI 破修校准）</strong><small>所有新开对局、AI 观战与快速模拟均已套用最新停战区政变／事件会战规则、平衡修订与 AI 引擎；旧存档导入时自动维持兼容。</small></div></div>'+
  '<div class="updateList">'+items.map(([tag,head,desc])=>'<article class="updateItem"><div class="updateHead"><span class="updateTag">'+tag+'</span><h3>'+head+'</h3></div><p>'+desc+'</p></article>').join('')+'</div>'+
  '<div class="modegrid">'+btn('expansion','查看新增八张卡牌','option')+btn('rules','阅读游戏规则','option')+'</div>','wideModal updateModal')
}
function rules(){
 popup('<h2>游戏规则</h2><div class="tuEntry">'+btn('demo','实战教学','primary')+btn('teach','图文与练习','sub')+btn('guide','实战攻略','sub')+(live&&lobby.hidden?btn('demo:here','教我这一步','sub'):'')+'</div><div class="modegrid">'+btn('expansion','新增八张事件牌','option')+btn('changelog','目前更新说明','option')+'</div><h3>永久战场布局</h3><p>新局有 13 个固定战场。红、蓝、红、蓝各选一处一般格，已选战区立即锁定。开局选点不需己骰，不耗牌，不改变控制。四枚选完共 17 格，接着才部署影响力。</p><p>战略布局不限次数，各战区的战场星数增减亦无每回合限制，每次行动用一张牌。花 3 OP 建立战场、2 OP 移除战场，或 4 OP 执行战略转移。变更永久生效，直到再次改变。限有己方骰的中国地点，停火区也能布局。剩余点数放弃，强制事件照常结算。</p><p>战略转移把一处战场移至一处一般格，两地都须有己方骰，影响力不动。可以同区或跨区，移出与移入同时生效。</p><p>新状态立即影响政变、会战、事件及所有战区计分，包含后期华东全控胜利。布局本身不计分，也不解除停火。</p><p>没有实体战场的战区只计在场分，暂停事件星号加分、支配、全面控制与华东直胜。重建战场后恢复一般计分。</p><p>新局共 128 张牌，采正式规则 120 张＋8 张扩充。第 3、4 回合国共禁止互相政变，包含外交格。会战与政变对象依第 5、6、8 页判定。</p><p>红先蓝后。AI 对战时，你只操作自己一方。AI 会自动处理它的行动和事件，打开窗口可暂停，手牌列可调整速度。两个 AI 互战时，每次切换操作者前都会等待你的确认。观战席可检视公开出牌，按下加速也会保留换边确认。同机双人则在换手时遮牌。点击地点下令，用地图上的眼睛切换检视模式。地图可拖曳、滚轮或双指缩放，按百分比可直接选倍率。点地图的四个计分框，可查看即时计分试算。</p><div class="modegrid">'+btn('page:1','正式规则书 · 8 页','option')+btn('board','原始版图（繁体）','option')+'</div><p><a href="'+assetUrl('assets/aid.pdf')+'" target="_blank">开启完整玩家速查表 PDF</a>　·　<a href="'+assetUrl('assets/guide.pdf')+'" target="_blank">开启 11 页新手实战攻略 PDF</a></p>'+[
 ['部署与控制','红方 7 点。非铁路及南昌可集中，铁路最多 3 处、各 1 点。蓝方 6 点。华东与华中须有蓝骰或与之相邻，华北与东北最多 2 处、各 1 点，避开日军控制。台湾和外交格不开放部署。每格最多 3 骰，颗数严格领先即控制。白骰不控制。己方骰全满 6 才可增加新骰。'],
 ['七回合与出牌','前、中、后期依序补到 8、9、10 张。每回合先暗选头条，按印制点数由高至低结算事件，计分牌最后，同点红先。再轮流各出 6、7、8 张。计分牌留到回合末会直接落败，最后行动轮因事件抽入且再无出牌机会者除外。对手牌使用点数时也会发动对方事件。黄牌选择由未出牌者决定，受降后只能用点数。卡面优先于通则。'],
 ['五种点数行动','除上述战略布局外，还有放置影响力、政变、会战与动员，另可破坏／修复铁路（每段 2 OP，4 OP 可选两段；须至少一端有己骰；破坏永久保留至修复或 L43 抢修，只阻断铁路远援与机动，两端仍直接相邻且不改控制与警戒）。一张牌只做一种行动。放置影响力限已有己骰或相邻地点，敌控每点 2 Ops，解除控制后恢复 1 Ops。政变指定同格两骰（停战区内亦可政变；蓝白同阵营，蓝方全期不可对白骰政变：前期红对蓝白黄、蓝对红黄；中期共同抗战禁红蓝互政变，红对黄白、蓝仅对黄；后期已无黄骰，红对蓝白、蓝仅对红），各掷 d10 加骰点，发动方再加 Ops，严格胜出才收编。失败（含平手）撤除发动骰（事件保护则保留）。额外影响仅限 ★ 战场格且目标非白骰：非停战区成功警戒 −1、失败无额外惩罚；停战区成功警戒 ＋1、失败（含平手）对手获得 ＋1 VP（含中期对黄骰）。红方对白骰政变不论何时何区、成败皆无额外影响。动员依格数检定，可压制对方事件，黄牌除外。'],
 ['会战与支援','前期禁打黄骰，中期只能打黄骰；蓝白同阵营，任何回合蓝方皆不可攻打白骰（红方于前、后期可攻打独立白骰）。停战区禁止主动发动会战，但停战区内地点仍可派兵跨区支援进攻或相邻协防。卡牌事件触发之会战可凌驾停战区与锁区限制：攻方可派兵支援，停战区守方不得派兵协防。战场同格自动参战，每点 Ops 最多增加一处相邻或铁路远援。敌控锁死支援并切断铁路。守方仅有相邻协防，白骰只协助同格蓝方。0 Ops 可同格单挑。双方各掷 d10（0 就是零）加战力。三倍收编，两倍击溃，未达两倍各受 1 点伤，双方皆达 10 则各受 2 点伤。'],
 ['大局警戒与停火',alertRule+'警戒 4、3、2 依序追加华东、华北、东北停火。停火区禁止主动发动会战，但仍可政变、派兵支援、放置影响力、战略布局、铁路破修或执行事件。'],
 ['外交与胜利','外交牌由红方开局另持，转交后也不占手牌。可用 4 点经营外交格，或以 4 至 6 点行动。额外影响力点数限投射地点。打出后交给对手，下回合翻正。任何时期警戒降至 1 都立即和平终局，国运领先者胜，平手看外交牌。国运达 20 或后期华东计分牌全控立即胜。第七回合末若尚未分出胜负，四区依序计分，外交牌加 1，平手红胜。'],
 ['网页版判例','版图地名与旧卡地名不同时依地点编号。中期抽到前期计分仍照常结算。受事件影响而无合法出牌时略过该轮。双方同时违规留计分牌时采和平停战比序。第七回合末警戒降至 1 时依第 6 页与第 7 页胜利条件③立即和平终局，跳过四区总计分。卡牌指定仅在计分时升格的地点，不触发 ★ 战场警戒。']
 ].map(([l,s])=>'<details><summary>'+l+'</summary><p>'+s+'</p></details>').join('')+btn('legend','版图图例','sub wide'),'wideModal')
}
function legend(){
 popup('<h2>版图图例</h2><div class="keyMarkers"><span><i class="mk starKey lg"></i>实体战场（交剑金星徽）</span><span><i class="mk offKey lg"></i>已移除战场（空心碎星）</span><span><i class="mk cutKey lg"></i>铁路破坏／中断</span></div><p>开局自选战场与战略布局皆以图形徽记显示，不再使用 ＋／× 符号。控制权由圆徽外圈颜色与地点骰子颜色决定，布局跨回合永久保留。</p><p>黑白枕木为铁路，红虚线加断轨徽记表示铁路中断（仅阻断铁路远援／机动，两端仍直接相邻）。深色线为陆路，红虚线为跨区线，蓝线为跨江或跨海。</p><div class="keydice">'+[R,B,W,Y].map(c=>'<div>'+die(c,4)+title[c]+'</div>').join('')+'</div><p>小金点标出地点在底图上的位置，细线连到错开的地名。点击各区计分框查看得分条件。浅金色外圈为可操作的地点。</p>'+btn('inspect',inspect?'返回下令':'检视地点','primary wide'))
}
function settings(){
 popup('<h2>游戏选单</h2><p>'+(watching()?watchCaption():S.ai?'你执'+faction(viewer)+'，对手为'+levels[S.ai.level]+' AI':'同机双人')+'　·　第 '+S.turn+' 回合　·　'+phaseName()+'</p><p>每次操作后自动保存于此浏览器。换设备可导出存档，文件含双方手牌。</p><div class="modegrid">'+btn('save',icon('save')+'保存进度','option')+btn('export','导出存档','option')+btn('import','导入存档','option')+btn('sound',icon(muted?'mute':'sound')+(muted?'开启音效':'静音'),'option')+(S.ai?speedButton('option'):btn('quick',quick?'开启换手遮牌':'关闭换手遮牌','option'))+btn('full',icon('expand')+'全屏幕','option')+btn('log','对局记录','option')+btn('info','对战信息','option')+btn('status','战局总览','option')+btn('catalog','卡牌图鉴','option')+btn('guide','实战攻略','option')+btn('expansion','新增卡牌','option')+btn('changelog','更新说明','option')+btn('restart','新局与选边','option')+'</div>'+btn('watchSetup',icon('eye')+'新局 · AI 对 AI 观战','sub wide watchNew')+btn('sim',icon('speed')+'快速模拟与胜率','sub wide watchNew'))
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
 case 'residents':popup('<h2>驻场牌 · '+S.active.length+'</h2>'+cardList(S.active,'尚无驻场牌'),'wideModal');return;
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
 case 'jump':popup('<h2>战区定位</h2><div class="modegrid">'+[...zones.map(z=>z+'战区'),'苏联外交格','美国外交格'].map((z,j)=>btn('focus:'+j,z,'option')).join('')+'</div><h3>战区计分</h3><div class="modegrid">'+zones.map((z,j)=>btn('region:'+j,z+'　'+regionScale(j,' / '),'option')).join('')+'</div>');return;
 case 'focus':close();focusSites(i<4?area(i):[i+36]);return;
 case 'inspect':inspect=!inspect;close();mapView();flash(inspect?'检视模式 · 点击地点查看详情':'下令模式');return;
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
 case 'board':popup('<div class="kicker">四大战区 · 1927 年固定配置</div><a href="'+assetUrl('../assets/board.webp')+'" target="_blank"><img class="manual" alt="原始版图（繁体）" src="'+assetUrl('../assets/board.webp')+'"></a><p>点击版图可在新标签页放大查看。</p>','manualModal');return;
 case 'page':{
  let path=assetUrl('assets/rules/p-'+i+'.jpg');
  popup('<div class="reader">'+range(1,8).map(n=>btn('page:'+n,n,'sub '+(i===n?'primary':''))).join('')+'</div>'+(bookNote(i)?'<p>'+bookNote(i)+'</p>':'')+'<a href="'+path+'" target="_blank"><img class="manual" src="'+path+'" alt="正式规则书第 '+i+' 页，点击放大"></a>','manualModal');return
 }
 case 'legend':legend();return;
 case 'deck':popup('<h2>牌库剩余 '+S.deck.length+' 张</h2><p>'+(S.expansion===8?'正式规则 120 张＋8 张扩充，共 128 张':'原版存档 · 全 120 张')+'</p><h3>驻场事件</h3>'+cardList(S.active)+'<h3>弃牌堆</h3>'+cardList(S.discard.slice().reverse())+'<h3>已移出游戏</h3>'+cardList(S.out),'wideModal');return;
 case 'catalog':popup('<h2>卡牌图鉴 · '+Object.keys(CARDS).length+' 张</h2>'+btn('expansion','查看新增八张事件牌','sub wide')+['C','E','M','L'].map((k,i)=>'<details><summary>'+(['美苏外交牌',...phases][i])+' · '+deck(k).length+' 张</summary>'+cardList(deck(k))+'</details>').join(''),'wideModal');return;
 case 'exposed':if(watching()||viewer!==R||!S.round.open)return;popup('<h2>蓝方公开手牌</h2>'+cardList(S.hand.B),'wideModal');return;
 case 'log':showJournal(v||'all');return;
 case 'fold':toggleJournal();return;
 case 'battleLog':showJournal('all',false,i);return;
 case 'quick':quick=!quick;try{localStorage.setItem('destiny.open',quick?'yes':'no')}catch{}settings();return;
 case 'sound':muted=!muted;try{localStorage.setItem('destiny.mute',muted?'yes':'no')}catch{}settings();ping();return;
 case 'full':close();if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>flash('此设备不支援全屏幕'));else flash('此设备不支援全屏幕');return;
 case 'save':close();flash(storeGame()?'已保存至此浏览器':'无法保存，请导出存档');return;
 case 'export':{let a=document.createElement('a');a.download='中国之命运-回合'+S.turn+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return}
 case 'import':popup('<h2>导入存档</h2><p>选择本游戏导出的文件，将取代此局进度。</p><input type="file" accept=".json" id="load">');return;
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
 }catch{S=old;viewer=viewSide();if(live)render();popup('<h2>无法读取这份存档</h2><p>请选择游戏导出的 JSON 档。</p>'+btn('import','重新选择','primary wide'))}
});

function validateStateStrings(obj){if(typeof obj==='string'&&/[<>"&]/.test(obj))throw Error();if(obj&&typeof obj==='object')Object.values(obj).forEach(validateStateStrings)}
const atlas=$('#atlas');
bindAtlas(atlas);
atlas.addEventListener('pointerover',e=>{
 let b=e.target.closest('.node');if(!b||fingers.size||e.pointerType==='touch')return;
 let i=+b.dataset.act.split(':')[1];over=i;setTimeout(()=>{
  if(i!==over||fingers.size||!b.isConnected)return;
  let r=b.getBoundingClientRect(),f=atlas.getBoundingClientRect(),el=$('#tip');
  el.innerHTML=nodeText(i)+'<br>'+(i<40?(rail(i)?'铁路':'非铁路')+(peace(i)?' · 停火':''):'外交格')+'　'+dice(i).map(d=>color[d.c]+d.n).join(' ')+'<br>'+optionList.filter(o=>o.site===i).map(o=>o.label).join(' ／ ');
  el.style.cssText='display:block;left:'+Math.max(8,Math.min(f.width-228,r.left-f.left-60))+'px;top:'+(r.top-f.top<100?r.bottom-f.top+18:r.top-f.top-92)+'px'
 },390)
});
atlas.addEventListener('pointerout',e=>{over=-1;$('#tip').style.display='none'});
new ResizeObserver(resize).observe(atlas);
D.addEventListener('close',scheduleAI);
if(restored){Match.resume();Archive.save();live=true;render()}
openLobby();
