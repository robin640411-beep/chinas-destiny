'use strict';
// side 记录观众已放行的一方。规则伫列即使切换操作者，也必须等观众亲自交棒。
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
  '<div class="levelChoices" role="group" aria-label="'+faction(p)+' AI 难度">'+levels.map((v,i)=>'<button data-act="rival:'+p+':'+i+'" aria-pressed="'+(i===rivals[p])+'">'+v+'</button>').join('')+'</div>';
 popup('<div class="eyebrow">'+icon('eye')+' 观战模式</div><h2>AI 对 AI</h2><p>先由两方 AI 轮流选定四区战场，再部署影响力。每次换边时，按下确认才会让另一方行动。</p>'+
  sides.map(row).join('')+(live?'<p class="warning">开始新局会取代目前的自动存档。</p>':'')+
  btn('new:watch',live?'确认开新局并观战':'开始观战','primary wide'),'watchSetup')
}
function setRival(p,n){
 rivals[p]=n;
 for(const b of D.querySelectorAll('[data-act^="rival:'+p+':"]'))b.setAttribute('aria-pressed',String(b.dataset.act==='rival:'+p+':'+n))
}
function initWatch(fast){
 S.ai={side:R,level:rivals.R,fast,report:[],watch:{rivals:{...rivals},memory:{},cards:[],...watchSetupState()}};
 note('观战开始。红方 '+levels[rivals.R]+' AI 对蓝方 '+levels[rivals.B]+' AI。')
}
function handoff(){
 if(!needsHandoff()||D.open||!lobby.hidden||pausedAI)return;
 const a=S.ai,w=a.watch,p=current();
 cancelAI();aiStepping=false;
 // 两边分别保留通过事件取得的情报，不把上一方的记忆交给对手。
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
  if(now()?.type==='headline')beginReport(faction(t.p)+' AI 已选定头条，等待双方揭晓。',t.p,'头条暗选')
 }
 if(t.type==='turn')w.cards=[d.id];
 if(now()?.type==='message'&&!now().private){
  if(now().label==='头条揭晓')w.cards=now().cards.slice();
  if(now().rolls)w.rolls=now().rolls
 }
 if(t.type==='message'&&!t.private&&t.rolls)w.rolls=t.rolls;
 if(t.type==='extra'&&d.kind==='accept')note(faction(t.p)+' AI 保留手牌。')
}
function watchCaption(){
 const r=S.ai.watch.rivals;
 return 'AI 观战　·　红方 '+levels[r.R]+' ／ 蓝方 '+levels[r.B]
}
function handoffPanel(t){
 const a=S.ai,w=a.watch,p=a.side;
 const label=w.first==='draft'?'战场已选定':w.first==='setup'?'部署完成':w.first==='headline'&&t.type==='headline'?'头条已选定':'行动结束';
 const before=w.before,after=watchStats(),changes=[];
 if(after.vp!==before.vp)changes.push(faction(after.vp>before.vp?R:B)+' ＋'+Math.abs(after.vp-before.vp)+' VP');
 if(before.alert!==after.alert)changes.push('警戒 '+before.alert+' → '+after.alert);
 for(const k of sides)if(before[k]!==after[k])changes.push(color[k]+'方战功 '+before[k]+' → '+after[k]);
 const rows=aiRows();
 const results=rows.length?actionGroups(rows).map(g=>{
  const battle=g.findLast(l=>l.battle)?.battle,lines=shortReport(g);
  const summary=battle?[lines[1],'支援 '+(battle.attack.support.map(v=>v.site+' '+v.dice).join('、')||'无'),'协防 '+(battle.defense.support.map(v=>v.site+' '+v.dice).join('、')||'无'),battle.effect]:
   g.some(r=>r.deployment)?[lines[1]]:g.slice(1).filter(r=>['ops','coup','decision','mobil','unit','place','convert','loss','score','event','alert','layout'].includes(r.kind)).map(r=>r.msg);
  return [lines[0],...(summary.length?summary:lines.slice(1))].filter(Boolean).map(s=>'<div>'+s+'</div>').join('')
 }).join(''):'<div>'+faction(p)+' AI 已完成此步骤。</div>';
 const rolls=w.rolls.length?'<div class="rolls">'+w.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>':'';
 return '<div class="eyebrow">'+badge(p)+faction(p)+' AI · '+levels[a.level]+'</div><h2>'+label+'</h2>'+
  btn(rows.length?'report':'log',icon('log')+' 查看详细战报　›','watchDetails')+
  (changes.length?'<div class="swing">'+changes.join('　')+'</div>':'')+
  '<div class="watchNotes">'+results+'</div>'+rolls
}
function handoffControl(){
 if(!needsHandoff())return '';
 const p=current(),t=now();
 const label=t.type==='setup'?'开局部署':t.type==='message'?(t.private?'处理情报':t.label):actInfo[t.type]||'结算事件';
 return '<div class="handoff"><div class="upNext" role="status">下一步　'+label+'</div>'+
  btn('handoff',badge(p)+'确认，换'+faction(p)+' AI','primary wide')+'</div>'
}
function watchDesk(){
 const {cards,rivals}=S.ai.watch;
 const seat=p=>'<div class="seat '+p+(!S.winner&&S.ai.side===p?' active':'')+'">'+badge(p)+'<div><strong>'+faction(p)+' AI</strong><small>'+levels[rivals[p]]+'　手牌 '+S.hand[p].length+'/'+handLimit()+'</small>'+(S.diplomat===p?'<small class="heldDip">另持外交牌</small>':'')+'</div></div>';
 const reveals=cards.length?cards.map(k=>btn('see:'+k,printed(k),'watchCard')).join(''):printed('00','watchBack');
 const caption=now()?.type==='draft'?'选定开局战场':cards.length===2?'头条揭晓':cards.length===1?'最近出牌':S.ar<0?'开局部署':'暗选头条';
 const line=now()?.type==='draft'?'已选 '+S.fields.length+'／4　'+S.fields.map(f=>name(f.i)).join('、'):cards.length?cards.map(cardName).join('、'):S.ar<0?'红方 7 点　蓝方 6 点':'双方选定后同时揭晓';
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('eye')+'观战席</h3>'+speedButton()+btn('log',icon('log')+'记录','chip')+'<span class="spacer"></span>'+
  btn('deck','牌库 '+S.deck.length+'　弃牌 '+S.discard.length+'　驻场 '+S.active.length,'chip deckInfo')+'</div>'+
  '<div class="watchDesk">'+seat(R)+'<div class="watchCenter"><div class="watchCards">'+reveals+'</div><div class="watchMeta"><small>'+caption+'</small><strong>'+line+'</strong></div></div>'+seat(B)+'</div>'
}
