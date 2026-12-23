'use strict';
// side 記錄觀眾已放行的一方。規則佇列即使切換操作者，也必須等觀眾親自交棒。
const watching=()=>Boolean(S.ai?.watch);
const needsHandoff=()=>watching()&&!S.winner&&current()!==S.ai.side;
const watchStats=()=>({vp:S.vp,alert:S.alert,R:S.merit.R,B:S.merit.B});
const watchSetupState=()=>({first:now().type,before:watchStats(),rolls:[]});
let rivals={R:1,B:1};
function validWatch(w){
 return !w||sides.every(p=>[0,1,2,3].includes(w.rivals?.[p])&&validIntel(w.memory?.[p]))
  &&w.memory&&w.before&&['vp','alert',R,B].every(k=>Number.isInteger(w.before[k]))
  &&typeof w.first==='string'&&Array.isArray(w.cards)&&w.cards.length<=2&&w.cards.every(k=>Object.hasOwn(CARDS,k))
  &&Array.isArray(w.rolls)&&w.rolls.length<=2&&w.rolls.every(v=>Array.isArray(v)&&sides.includes(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<10)
}
function watchSetup(){
 rivals=watching()?{...S.ai.watch.rivals}:{R:lobbyLevel,B:lobbyLevel};
 const row=p=>'<div class="rival">'+badge(p)+'<div><strong>'+title[p]+'</strong><small>'+faction(p)+' AI</small></div></div>'+
  '<div class="levelChoices" role="group" aria-label="'+faction(p)+' AI 難度">'+levels.map((v,i)=>'<button data-act="rival:'+p+':'+i+'" aria-pressed="'+(i===rivals[p])+'">'+v+'</button>').join('')+'</div>';
 popup('<div class="eyebrow">'+icon('eye')+' 觀戰模式</div><h2>AI 對 AI</h2><p>先由兩方 AI 輪流選定四區戰場，再部署影響力。每次換邊時，按下確認才會讓另一方行動。</p>'+
  sides.map(row).join('')+(live?'<p class="warning">開始新局會取代目前的自動存檔。</p>':'')+
  btn('new:watch',live?'確認開新局並觀戰':'開始觀戰','primary wide'),'watchSetup')
}
function setRival(p,n){
 rivals[p]=n;
 for(const b of D.querySelectorAll('[data-act^="rival:'+p+':"]'))b.setAttribute('aria-pressed',String(b.dataset.act==='rival:'+p+':'+n))
}
function initWatch(fast){
 S.ai={side:R,level:rivals.R,fast,report:[],watch:{rivals:{...rivals},memory:{},cards:[],...watchSetupState()}};
 note('觀戰開始。紅方 '+levels[rivals.R]+' AI 對藍方 '+levels[rivals.B]+' AI。')
}
function handoff(){
 if(!needsHandoff()||D.open||!lobby.hidden||pausedAI)return;
 const a=S.ai,w=a.watch,p=current();
 cancelAI();aiStepping=false;
 // 兩邊分別保留透過事件取得的情報，不把上一方的記憶交給對手。
 if(a.intel?.turn===S.turn)w.memory[a.side]=a.intel;
 else delete w.memory[a.side];
 a.side=p;a.level=w.rivals[p];a.report=[];a.reportFrom=a.reportEnd=S.log.length;
 if(w.memory[p]?.turn===S.turn)a.intel=w.memory[p];else delete a.intel;
 Object.assign(w,watchSetupState());
 viewer=p;aiFocus=0;storeGame();render();ping(455)
}
function watchRecord(t,d){
 const w=S.ai.watch;
 if(t.type==='headline'){
  w.cards=[];
  if(now()?.type==='headline')beginReport(faction(t.p)+' AI 已選定頭條，等待雙方揭曉。',t.p,'頭條暗選')
 }
 if(t.type==='turn')w.cards=[d.id];
 if(now()?.type==='message'&&!now().private){
  if(now().label==='頭條揭曉')w.cards=now().cards.slice();
  if(now().rolls)w.rolls=now().rolls
 }
 if(t.type==='message'&&!t.private&&t.rolls)w.rolls=t.rolls;
 if(t.type==='extra'&&d.kind==='accept')note(faction(t.p)+' AI 保留手牌。')
}
function watchCaption(){
 const r=S.ai.watch.rivals;
 return 'AI 觀戰　·　紅方 '+levels[r.R]+' ／ 藍方 '+levels[r.B]
}
function handoffPanel(t){
 const a=S.ai,w=a.watch,p=a.side;
 const label=w.first==='draft'?'戰場已選定':w.first==='setup'?'部署完成':w.first==='headline'&&t.type==='headline'?'頭條已選定':'行動結束';
 const before=w.before,after=watchStats(),changes=[];
 if(after.vp!==before.vp)changes.push(faction(after.vp>before.vp?R:B)+' ＋'+Math.abs(after.vp-before.vp)+' VP');
 if(before.alert!==after.alert)changes.push('警戒 '+before.alert+' → '+after.alert);
 for(const k of sides)if(before[k]!==after[k])changes.push(color[k]+'方戰功 '+before[k]+' → '+after[k]);
 const rows=aiRows();
 const results=rows.length?actionGroups(rows).map(g=>{
  const battle=g.findLast(l=>l.battle)?.battle,lines=shortReport(g);
  const summary=battle?[lines[1],'支援 '+(battle.attack.support.map(v=>v.site+' '+v.dice).join('、')||'無'),'協防 '+(battle.defense.support.map(v=>v.site+' '+v.dice).join('、')||'無'),battle.effect]:
   g.some(r=>r.deployment)?[lines[1]]:g.slice(1).filter(r=>['ops','coup','decision','mobil','unit','place','convert','loss','score','event','alert','layout'].includes(r.kind)).map(r=>r.msg);
  return [lines[0],...(summary.length?summary:lines.slice(1))].filter(Boolean).map(s=>'<div>'+s+'</div>').join('')
 }).join(''):'<div>'+faction(p)+' AI 已完成此步驟。</div>';
 const rolls=w.rolls.length?'<div class="rolls">'+w.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>':'';
 return '<div class="eyebrow">'+badge(p)+faction(p)+' AI · '+levels[a.level]+'</div><h2>'+label+'</h2>'+
  btn(rows.length?'report':'log',icon('log')+' 查看詳細戰報　›','watchDetails')+
  (changes.length?'<div class="swing">'+changes.join('　')+'</div>':'')+
  '<div class="watchNotes">'+results+'</div>'+rolls
}
function handoffControl(){
 if(!needsHandoff())return '';
 const p=current(),t=now();
 const label=t.type==='setup'?'開局部署':t.type==='message'?(t.private?'處理情報':t.label):actInfo[t.type]||'結算事件';
 return '<div class="handoff"><div class="upNext" role="status">下一步　'+label+'</div>'+
  btn('handoff',badge(p)+'確認，換'+faction(p)+' AI','primary wide')+'</div>'
}
function watchDesk(){
 const {cards,rivals}=S.ai.watch;
 const seat=p=>'<div class="seat '+p+(!S.winner&&S.ai.side===p?' active':'')+'">'+badge(p)+'<div><strong>'+faction(p)+' AI</strong><small>'+levels[rivals[p]]+'　手牌 '+S.hand[p].length+'/'+handLimit()+'</small>'+(S.diplomat===p?'<small class="heldDip">另持外交牌</small>':'')+'</div></div>';
 const reveals=cards.length?cards.map(k=>btn('see:'+k,printed(k),'watchCard')).join(''):printed('00','watchBack');
 const caption=now()?.type==='draft'?'選定開局戰場':cards.length===2?'頭條揭曉':cards.length===1?'最近出牌':S.ar<0?'開局部署':'暗選頭條';
 const line=now()?.type==='draft'?'已選 '+S.fields.length+'／4　'+S.fields.map(f=>name(f.i)).join('、'):cards.length?cards.map(cardName).join('、'):S.ar<0?'紅方 7 點　藍方 6 點':'雙方選定後同時揭曉';
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('eye')+'觀戰席</h3>'+speedButton()+btn('log',icon('log')+'紀錄','chip')+'<span class="spacer"></span>'+
  btn('deck','牌庫 '+S.deck.length+'　棄牌 '+S.discard.length+'　駐場 '+S.active.length,'chip deckInfo')+'</div>'+
  '<div class="watchDesk">'+seat(R)+'<div class="watchCenter"><div class="watchCards">'+reveals+'</div><div class="watchMeta"><small>'+caption+'</small><strong>'+line+'</strong></div></div>'+seat(B)+'</div>'
}
