'use strict';
let S;
const track=(key,...args)=>{if(S.match)Match.hooks[key](...args)};
const T=(type,p,data={})=>({type,p,...data}), now=()=>S.q[0], next=(...a)=>S.q.unshift(...a.flat(Infinity).filter(Boolean));
// 戰報只保存已公開的結果。每次出牌建立起點，換手分配傷亡仍屬於同一次行動。
const note=(msg,kind='',data={})=>{S.log.push({t:S.turn,a:S.ar,msg,...(kind?{kind}:{}),...data})};
const beginReport=(msg,p,tag,card=null,mode='')=>note(msg,'action',{start:true,p,tag,card,mode});
const where=i=>code(i)+' '+name(i)+(star(i)?'★':'');
const dieText=d=>color[d.c]+d.n, boardText=i=>dice(i).map(dieText).join('、')||'空格';
const signed=n=>(n>0?'＋':n<0?'−':'')+Math.abs(n);
const controlText=c=>c?title[c]+'控制':'無人控制';
const vpText=()=>S.vp?faction(leader())+'領先 '+Math.abs(S.vp)+' VP':'國運平手';
function changeAt(i,desc,fn,kind='unit'){
 const before=control(i),old=boardText(i);
 fn();
 const after=control(i),nowAt=boardText(i);
 if(old!==nowAt)note(where(i)+'　'+desc+'，'+old+' → '+nowAt+'。'+(after!==before?controlText(after)+'。':''),kind)
}
const dice=i=>S.board[i], of=(i,p)=>dice(i).filter(d=>d.c===p), count=(i,p)=>of(i,p).length, has=(i,p)=>count(i,p)>0;
const power=(i,p)=>sum(of(i,p).map(d=>d.n)), pool=p=>maxDice[p]-sum(all.map(i=>count(i,p)));
const af=(id)=>S.active.includes(id), done=id=>S.fired.includes(id), foe=(i,p)=>!!control(i)&&control(i)!==p;
const link=(i,p)=>has(i,p)||near[i].some(j=>has(j,p)), room=i=>dice(i).length<3;
const canAdd=(i,p)=>room(i)||of(i,p).some(d=>d.n<6), match=(d,c)=>c.includes(d.c);
const era=()=>S.turn<3?0:S.turn<5?1:2, maxAR=()=>6+era(), privilege=(p,n)=>S.mob[p]>=n&&S.mob[other(p)]<n;
// C00 永遠在兩方手牌之外。只有行動輪的可出牌清單會額外加入它。
const handLimit=()=>8+era();
function validDiplomat(s){
 return sides.includes(s.diplomat)&&typeof s.ready==='boolean'&&
  [s.hand?.R,s.hand?.B,s.deck,s.discard,s.out,s.active,Object.values(s.heads||{})]
   .every(a=>Array.isArray(a)&&!a.includes('C00'))
}
const truceAt=[2,3,4,1], pausedZone=(z,level=S.alert)=>level<=truceAt[z];
const peace=i=>i<40&&pausedZone(zone(i)), scoring=id=>CARDS[id].col==='S';
const current=()=>now()?.p||S.winner||R;
const step=(op,p,args={})=>T('do',p,{op,...args}), msg=(p,label,text,more={})=>T('message',p,{label,text,...more});
const opt=(label,steps=[],site,card)=>({label,steps,site,card}), menu=(p,label,list,text='')=>T('menu',p,{label,list,text});
const points=(p,n)=>step('vp',p,{n}), alarm=(n,min=1,why='')=>step('alarm',R,{n,min,why}), playEvent=(p,id,head=false)=>T('event',p,{id,head});
const move=(p,id,mode,ops=effective(p,id))=>T('ops',p,{id,mode,ops}), turn=p=>T('turn',p);
function control(i){return diceControl(dice(i))}
function diceControl(units){
 const list=[R,B,Y,W].map(c=>[c,units.filter(d=>d.c===c).length]).sort((a,b)=>b[1]-a[1]);
 return list[0][1]>list[1][1]&&list[0][0]!==W?list[0][0]:null
}
// 舊局繼續使用原牌組，避免讀檔後中途混入擴充。
const gameDeck=e=>deck(e).filter(id=>S.expansion===8||!isExpansion(id));
function fresh(seed){
 S={version:1,expansion:8,fields:[],pastLayouts:[],brokenRails:[],turn:1,ar:-1,board:Array.from({length:42},()=>[]),vp:0,alert:5,merit:{R:0,B:0},mob:{R:0,B:0},
 hand:{R:[],B:[]},deck:[],discard:[],out:[],active:[],fired:[],diplomat:R,ready:true,log:[],q:[],heads:{},uid:0,winner:null,force:{},round:{},moved:[]};
 if(typeof Match!=='undefined')Match.begin(seed);
 S.deck=shuffle(deck('E'));
 for(const c in fixed)for(const i in fixed[c])dice(i).push({c,n:fixed[c][i],uid:++S.uid});
 startRound();next(draftOrder.map(p=>T('draft',p)),T('setup',R,{n:7,used:[]}),T('setup',B,{n:6,used:[]}));S.ar=-1;
 note('1927 年開局，雙方各抽 8 張，紅方另持美蘇外交牌，不計入手牌上限。固定部署 24 顆骰。先由紅、藍、紅、藍各選一區的戰場，再由紅方分配 7 點、藍方分配 6 點。');return S
}
function draw(p){
 if(!S.deck.length){S.deck=shuffle(S.discard);S.discard=[];note('棄牌堆洗回牌庫。')}
 if(S.deck.length){const id=S.deck.pop();S.hand[p].push(id);track('draw',p,id)}
}
function startRound(){
 // 只重置本回合的行動額度。舊存檔若有當回合佈局，也從讀檔時的盤面延續。
 for(const f of S.round.layout||[])(S.pastLayouts??=[]).push({...f,turn:S.turn-1});
 S.ar=0;S.heads={};S.ready=true;S.round={layout:[],cuts:[],tries:{R:0,B:0},extra:{},penalty:{},noPlace:{R:[],B:[]},noBattle:{R:[],B:[]},stuck:{},seen:[]};
 if(S.turn===3){cancel('E10');S.deck=shuffle([...S.deck,...gameDeck('M')])}
 if(S.turn===5){cancel('M31','M35','M09','M16','M25','M17','E27');S.deck=shuffle([...S.deck,...gameDeck('L')])}
 for(const p of sides)for(let n=handLimit()-S.hand[p].length;n>0;n--)draw(p);
 const first=privilege(R,4)?B:R;
 next(af('E17')&&control(38)===R&&gain(R,R,[38],1),T('headline',first),T('headline',other(first)),T('resolve',R));
 if(S.turn>1)beginReport('第 '+S.turn+' 回合，雙方補牌至 '+handLimit()+' 張。'+faction(S.diplomat)+'另持外交牌，不占手牌。',null,'補牌')
}
function setupOK(i,t=now()){
 if(i>=40||i===30||!canAdd(i,t.p)||!t.n)return false;
 if(t.p===R)return !rail(i)||i===38||(!t.used.includes(i)&&t.used.filter(k=>rail(k)&&k!==38).length<3);
 return i>=20?link(i,B):!t.used.includes(i)&&control(i)!==Y&&t.used.filter(k=>k<20).length<2
}
function removeCard(a,id){let i=a.indexOf(id);if(i>=0)a.splice(i,1)}
function discard(p,id){if(S.force[p]===id)delete S.force[p];removeCard(S.hand[p],id);S.discard.push(id);note(faction(p)+'棄掉《'+cardName(id)+'》。')}
function cancel(...ids){for(const id of ids)if(af(id)){if(id==='M19')delete S.round.stuck.R;if(id==='M29')delete S.round.stuck.B;removeCard(S.active,id);S.out.push(id);note('《'+cardName(id)+'》離場。')}}
function checkActive(){
 if(control(38)===B)cancel('E17');
 if(control(19)===B)cancel('M27');
 if(af('L47')&&control(19)===B&&control(17)===B)cancel('L47')
}
function win(p,reason){if(S.winner)return;S.winner=p;S.reason=reason;S.q=[];note(reason+'，'+title[p]+'獲勝。'+vpText()+'。','score')}
function leader(tie=S.diplomat){return S.vp>0?R:S.vp<0?B:tie}
function vp(p,n,why=''){
 if(S.winner||!n)return;
 S.vp+=(p===R?n:-n);track('vp',p,n,why);note(why+faction(p)+' '+signed(n)+' VP，'+vpText()+'。','score');
 if(Math.abs(S.vp)>=20)win(leader(),'天命國運達 20 VP')
}
function alertBy(n,min=1,why=''){
 if(S.winner)return '';
 const old=S.alert;
 S.alert=Math.min(5,Math.max(min,old+n));
 track('alert',old,why);
 const changed=zones.filter((_,z)=>pausedZone(z,old)!==pausedZone(z));
 let line=(why?why+'，':'')+'大局警戒 '+(old===S.alert?'維持 '+old:old+' → '+S.alert)+'。';
 if(S.alert===1)line+=S.vp===0?'國運平手，由持有外交牌的'+faction(S.diplomat)+'獲勝。':'依當下國運判定勝負。';
 else if(changed.length)line+=changed.join('、')+(S.alert>old?'解除停火。':'停火。');
 note(line,'alert');
 if(S.alert===1)win(leader(),'全面和平停戰');
 return line
}
function merit(p,n=1){if(sides.includes(p)){let old=S.merit[p];S.merit[p]=Math.min(5,old+n);note(faction(p)+'戰功 '+old+' → '+S.merit[p]+(S.merit[p]===5?'（已達上限）':'')+'。','merit')}}
function cardStar(i,owner=control){return i===30&&af('L18')&&owner(30)===B&&owner(41)!==R||i===38&&af('E17')&&owner(38)===R}
// 零實體戰場時只計在場，連事件的計分星也暫停。預覽與正式結算使用同一個判定。
function scoreStar(i){return star(i)||cardStar(i)&&fieldCount(zone(i))>0}
function regionRank(n,s,opponentN,opponentS,total){
 if(!n)return 0;
 if(!total||n<=opponentN)return 1;
 if(s===total)return 3;
 return s>opponentS&&n>s?2:1
}
function stats(z,preview=null){
 const nodes=area(z),owner=preview?.owner||control;
 const real=preview?.physical||(i=>preview?.from===i?false:preview?.i===i?preview.on:star(i));
 const fields=nodes.some(real)?nodes.filter(i=>real(i)||cardStar(i,owner)):[];
 let out={};
 for(const p of sides){const a=nodes.filter(i=>owner(i)===p);out[p]={n:a.length,s:a.filter(i=>fields.includes(i)).length}}
 for(const p of sides){
  const a=out[p],b=out[other(p)];a.rank=regionRank(a.n,a.s,b.n,b.s,fields.length);
  a.pts=a.s+(thresholds[z][a.rank-1]||0);a.label=['未在場','在場','支配','全面控制'][a.rank]
 }
 return out
}
function score(z,instant=false){
 const a=stats(z),d=a.R.pts-a.B.pts;
 const line=zones[z]+'計分　'+(fieldCount(z)?'':'無戰場，只計在場。')+sides.map(p=>faction(p)+'控制 '+a[p].n+' 格，'+a[p].label+' '+(a[p].pts-a[p].s)+' ＋ 戰場 '+a[p].s+' ＝ '+a[p].pts+' 分').join(' ／ ');note(line+'。'+(d?'':'雙方同分，國運不變。'),'score');
 track('score',z,a,d);
 const total=sides.find(p=>a[p].rank===3);
 if(instant&&total)win(total,'華東全面控制');else vp(d<0?B:R,Math.abs(d));
 return line
}
function finishRound(){
 const {R:r,B:b}=S.merit,final=S.turn===7;
 beginReport('第 '+S.turn+' 回合結束，戰功紅方 '+r+'、藍方 '+b+'。',null,'回合結算');
 let bad=sides.filter(p=>S.hand[p].some(id=>scoring(id)&&!S.round.seen.includes(id)));
 if(bad.length){win(bad.length===2?leader():other(bad[0]),bad.map(faction).join('及')+'留有計分牌');return}
 if(r===b)note('戰功相抵，國運不變。','score');
 else vp(r>b?R:B,Math.abs(r-b),'戰功差額，');
 S.merit={R:0,B:0};
 if(S.winner)return;
 // 規則第 4、6 頁。只有雙方戰功皆零才休兵，升高警戒已在每場會戰處理。
 const truce=!r&&!b?alertBy(-1,1,'本回合雙方戰功皆為 0'):'';
 if(S.winner)return;
 for(const p of sides)if(S.round.stuck[p])cancel(p===R?'M19':'M29');
 if(final){
  S.finalLedger={start:S.vp,lines:[]};
  for(let z=0;z<4&&!S.winner;z++){S.finalLedger.lines.push(stats(z));score(z)}
  vp(S.diplomat,1,'持有外交牌，');win(leader(R),'1949 年終局計分');return
 }
 track('snapshot');
 const info='戰功　紅 '+r+' ／ 藍 '+b+'。'+(truce||'大局警戒維持 '+S.alert+'。');
 next(msg(R,'第 '+S.turn+' 回合結束',info+(S.turn===4?' 1945 年日本投降。東北撤除黃骰，有黃格各放紅 1；關內有黃格各放藍 1；台灣接收藍 2'+(af('M17')?'（M17 再加藍 1）':'')+'。':'')),S.turn===4&&step('surrender',B),step('advance',R))
}
function surrender(){
 const jobs=[];
 for(const i of land){
  const n=count(i,Y);if(n)changeAt(i,'日軍投降，撤除 '+n+' 顆黃骰',()=>{S.board[i]=dice(i).filter(d=>d.c!==Y)});
  if(n>0&&i<10)jobs.push(put(R,i,R,1,true));
  else if(n>0&&i>=10&&i!==30)jobs.push(put(B,i,B,1,true))
 }
 next(jobs,put(B,30,B,2,true),af('M17')&&put(B,30,B,1,true));note('日本投降，黃骰全部撤出：東北有黃格各放紅 1，關內有黃格各放藍 1，台灣放藍 2'+(af('M17')?'＋1':'')+'。')
}
function beginAR(){S.ar=1;next(turn(R),turn(B),T('advanceAR',R))}
function advanceAR(){
 if(S.ar<maxAR()){S.ar++;next(turn(R),turn(B),T('advanceAR',R));return}
 let extra=sides.filter(p=>S.ar!==9&&(S.round.extra[p]||privilege(p,8))&&S.hand[p].length);
 if(extra.length){S.ar=9;next(extra.map(p=>T('extra',p)),T('advanceAR',R));return}
 const end=sides.filter(p=>privilege(p,6)&&S.hand[p].length===1&&!scoring(S.hand[p][0])).map(p=>menu(p,'動員特權 · 留手牌',[opt('保留手牌'),opt('棄掉最後一張牌',[step('discard',p,{id:S.hand[p][0]})])]));
 next(end,T('finish',R))
}
function resolve(){
 let order=[...sides].sort((a,b)=>CARDS[S.heads[b]]?.ops-CARDS[S.heads[a]]?.ops);
 let list=order.filter(p=>S.heads[p]);
 let results=list.map(p=>faction(p)+'《'+cardName(S.heads[p])+'》').join('、');
 beginReport('頭條揭曉　'+results,null,'頭條新聞');
 S.log.at(-1).revealed=list.map(p=>S.heads[p]);
 note('只執行事件，依印製點數由高至低，計分牌最後，同點紅方優先。'+list.map(p=>{let id=S.heads[p];return faction(p)+' '+id+'《'+cardName(id)+'》'+(scoring(id)?'計分牌':CARDS[id].ops+' Ops')}).join(' → '),'order');
 if(S.heads.B==='E13'&&S.heads.R){track('cancel',S.heads.R,R);S.discard.push(S.heads.R);list=[B];results+='。中統破獲地下電台，取消紅方頭條。';note('紅方頭條取消。')}
 next(msg(list[0]||R,'頭條揭曉',results,{cards:order.map(p=>S.heads[p]).filter(Boolean)}),list.map(p=>playEvent(p,S.heads[p],true)),T('beginAR',R))
}
function effective(p,id){
 if(id==='C00')return 4+dip.filter(i=>control(i)===p).length;
 let v=CARDS[id].ops;
 if(v>0&&p===B&&af('L34')&&control(26)===R)v=Math.max(1,v-1);
 return Math.max(0,v-(S.round.penalty[p]||0))
}
function canMobil(p,n){let m=mobil[S.mob[p]+1];return m&&n>=m[0]&&S.round.tries[p]<(privilege(p,2)?2:1)}
function doMobil(p,n){
 if(!canMobil(p,n))return;
 let a=roll(),g=S.mob[p]+1,m=mobil[g],ok=a>=m[1];S.round.tries[p]++;
 let label=ok?'動員成功':'動員未通過',text='投入 '+n+' Ops，挑戰第 '+g+' 格（需 '+m[0]+' Ops）。d10 擲出 '+a+'，目標 ≥ '+m[1]+'。',pts=0;
 if(ok){S.mob[p]++;const first=S.mob[other(p)]<g;pts=m[first?2:3]||0;text+='前進至第 '+g+' 格。'+(g%2?(first?'首達':'次達')+' ＋'+pts+' VP。':first?mobText[g]+'。':'抵銷對方本格特權。')}
 else text+='停留在第 '+(g-1)+' 格。';
 note(faction(p)+label+'。'+text,'mobil');if(pts)vp(p,pts);next(msg(p,label,text,{rolls:[[p,a]]}))
}
function canEvent(p,id){
 const c=CARDS[id];
 if(c.col===Y&&era()===2||era()===2&&['M31','M35','M25'].includes(id))return false;
 switch(id){
  case 'E10':return (done('E08')||control(26)===B&&control(37)===B)&&S.turn<3;
  case 'E32':return has(31,W)||has(31,R)||sum(land.map(i=>power(i,Y)))>=6;
  case 'E34':return S.hand[p].some(k=>[other(p),Y].includes(CARDS[k].col));
  case 'M16':return has(41,B)&&S.turn<5;
  case 'M19':return !done('M26');
  case 'M29':return !done('M20');
  case 'M39':return !star(27)&&!blockedField(27);
  case 'L47':return !(control(19)===B&&control(17)===B);
  case 'L09':return !done('L24');
  case 'L16':return !done('L31');
  case 'L35':return S.alert===2;
  case 'L40':return S.mob[p]>=S.mob[other(p)]&&S.discard.some(k=>!scoring(k)&&k!=='L40');
  default:return true
 }
}
function mustEvent(p,id){let c=CARDS[id].col;return c===other(p)||c===Y&&era()<2}
function blockedByTrap(p){return af(p===R?'M19':'M29')}
const dueScores=p=>S.hand[p].filter(k=>scoring(k)&&!S.round.seen.includes(k));
function guaranteedPlaysLeft(p){
 if(S.ar===9)return 1;
 const ar=Math.max(1,S.ar),reg=Math.max(1,maxAR()-ar+1),q=other(p);
 const qLeft=Math.max(0,maxAR()-ar+(p===R?1:0));
 const safePriv8=privilege(p,8)&&(S.mob[q]<7||qLeft<=0||(S.round.tries?.[q]||0)>=1);
 const hasExtra=(S.round.extra[p]||safePriv8)&&(S.hand[p].length>reg||S.diplomat===p&&S.ready&&S.hand[p].length===reg);
 return reg+(hasExtra?1:0)
}
const mustPlayScoring=p=>dueScores(p).length>0&&dueScores(p).length>=guaranteedPlaysLeft(p);
function legalHand(t){
 const p=t.p,a=S.hand[p];
 if(t.type==='headline')return a.filter(k=>k!=='E34'&&k!==S.force[p]&&!(era()===2&&CARDS[k].col===Y));
 if(t.type!=='turn')return [];
 if(S.round.stuck[p])return a.filter(scoring);
 const due=dueScores(p);
 if(due.length&&due.length>=guaranteedPlaysLeft(p))return due;
 if(a.includes(S.force[p]))return [S.force[p]];
 return [...a,...(S.diplomat===p&&S.ready&&S.ar!==9?['C00']:[])]
}
function play(p,id,mode,first=false){
 if(now()?.type==='headline'&&CARDS[id].col===Y&&era()===2)throw Error('日本已投降，黃牌只能使用點數');
 if(id==='C00'&&(now()?.type!=='turn'||current()!==p||!legalHand(now()).includes(id)||!legalModes(p,id).includes(mode)))throw Error('外交牌目前不可如此使用');
 if(now()?.type==='turn'&&(current()!==p||!legalHand(now()).includes(id)))throw Error(mustPlayScoring(p)?'須先打出計分牌，此牌已鎖定為留牌':'此牌目前不可打出');
 if(fieldCost[mode]&&(now()?.type!=='turn'||current()!==p||!legalHand(now()).includes(id)||!legalModes(p,id).includes(mode)))throw Error('不合法的戰略佈局');
 if(railCost[mode]&&(now()?.type!=='turn'||current()!==p||!legalHand(now()).includes(id)||!legalModes(p,id).includes(mode)))throw Error('不合法的鐵路行動');
 const head=now().type==='headline',n=effective(p,id),pure=S.force[p]===id||S.round.stuck[p],force=mustEvent(p,id)&&!pure;
 track('play',p,id,mode,head);
 S.round.m31Paid=false;
 S.q.shift();if(id!=='C00')removeCard(S.hand[p],id);
 if(head){if(S.force[p]===id)delete S.force[p];S.heads[p]=id;return}
 if(S.force[p]===id)delete S.force[p];
 S.last=id;S.round.recent=S.log.length;
 const event=mode==='event'||scoring(id),ops=id==='C00'&&mode.startsWith('d')?4:pure&&id==='M33'?2:n;
 const tag=scoring(id)?'戰區計分':event?'發動事件':'使用點數';
 const use=event?tag:ops+' Ops · '+(modeLabel(mode,p)||'先結算事件再選行動');
 beginReport(faction(p)+'打出 '+id+'《'+cardName(id)+'》 · '+use,p,tag,id,mode);
 if(!event){
  if(id==='C00'){
   const held=dip.filter(i=>control(i)===p);
   note(mode.startsWith('d')?'折衝大國外交，固定 4 Ops。':'強權外援，基礎 4 Ops'+(held.length?' ＋ '+held.map(name).join('、')+'各 1 Ops':'，未控制外交格')+'。','order')
  }else if(ops!==CARDS[id].ops)note('牌面 '+CARDS[id].ops+' Ops，本次有效點數 '+ops+' Ops。','order');
  if(force){
   const yellow=CARDS[id].col===Y;
   note(mode==='mobil'&&!yellow?'投入動員，壓制對手事件。':(yellow?'日軍事件由'+faction(other(p))+'決定':'強制觸發'+faction(other(p))+'事件')+'。'+(first||mode==='choose'||mode==='mobil'?'先結算事件，再使用點數。':'先使用點數，再結算事件。'),'order')
  }else if(pure)note('受卡牌效果限制，只使用點數。','order');
  else if(CARDS[id].col===Y&&era()===2)note('日本已投降，僅使用點數。','order')
 }
 if(id==='C00'){S.ready=false;next(move(p,id,mode,mode.startsWith('d')?4:n),step('passDip',p));return}
 if(mode==='event'||scoring(id)){next(playEvent(p,id));return}
 const action=move(p,id,mode,pure&&id==='M33'?2:n);
 if(force&&(mode!=='mobil'||CARDS[id].col===Y)){
  const event=playEvent(p,id);next(first||mode==='choose'||mode==='mobil'?[event,action]:[action,event])
 }else next(action,step('spent',p,{id}))
}
function doEvent(t){
 const {p,id,head}=t,c=CARDS[id],actor=sides.includes(c.col)?c.col:c.col===Y?other(p):p;
 S.last=id;
 if(!canEvent(p,id)){
  const why=id==='M39'&&era()!==2?(star(27)?'上海已有實體戰場':'華東本回合禁止立星'):id==='L47'?'藍方同時控制延安和太行':'';
  note(id+'《'+cardName(id)+'》'+(why?'因'+why+'，':'')+'事件失效，進入棄牌堆。','event');S.discard.push(id);return
 }
 note(faction(actor)+(head?'執行頭條':'結算')+(c.col===Y?'日軍事件':scoring(id)?'計分':'事件')+' '+id+'《'+cardName(id)+'》。'+(c.stay?'持續駐場。':''),'event',{card:id,p:actor});S.fired.push(id);track('fire');
 if(c.stay)S.active.push(id);
 if(id==='L24'||id==='L33')cancel('L46');
 if(scoring(id)){S.out.push(id);let z=Number(id.slice(1))-1;let info=score(z,id==='L03'&&era()===2);next(msg(p,cardName(id),info,{cards:[id]}));return}
 if(af('M31')&&!S.round.m31Paid&&['E05','E12'].includes(id)){S.round.m31Paid=true;vp(actor,-1,'違反抗日民族統一戰線，');if(S.winner)return}
 const before=S.log.length,flow=effects(id,actor,p,head);
 if(!c.stay&&!flow.length&&S.log.length===before)note('本次事件沒有額外效果。');
 next(flow,!c.stay&&step('spent',p,{id,fired:true}))
}
function handleTurn(t){
 let p=t.p,a=S.hand[p],trap=p===R?'M19':'M29';
 if(af(trap)&&!S.round.stuck[p]){
  let cards=a.filter(k=>!scoring(k)&&effective(p,k)>=2);
  if(cards.length){S.q.shift();next(menu(p,cardName(trap),cards.map(id=>opt('棄掉 '+cardName(id),[step('break',p,{id,trap})],null,id)),'棄掉有效點數 2 Ops 以上手牌，擲出 4 以上解除。本輪結束。'));return true}
  S.round.stuck[p]=true
 }
 if(!legalHand(t).length){S.q.shift();next(msg(p,'無牌可出',S.round.stuck[p]?'受封鎖限制且無計分牌可出，本輪略過（回合末解除封鎖）。':'手牌已用盡，本輪略過。'));return true}
 return false
}
// 第 7 頁：最後一輪補抽的計分牌，只有此後再無合法出牌機會才豁免。
function expireScoreExemption(t){
 if(!S.round.seen.length)return;
 const p=t.p;
 if(t.type==='extra'&&blockedByTrap(p)&&S.hand[p].some(id=>!scoring(id)&&effective(p,id)>=2))return;
 S.round.seen=S.round.seen.filter(id=>!S.hand[p].includes(id))
}
function run(){
 for(let i=0;i<500&&!S.winner;i++){
  checkActive();let t=now();if(!t)throw Error('missing task');
  track('step',t);
  if(t.type==='turn'){if(handleTurn(t))continue;expireScoreExemption(t);break}
  if(t.type==='extra')expireScoreExemption(t);
  if(t.type==='headline'&&!legalHand(t).length){S.q.shift();continue}
  if(['headline','setup','message','extra'].includes(t.type))break;
  if(interactive.includes(t.type)){
   if(options(t).length)break;
   S.q.shift();
   if(t.type==='damage'&&t.uids)note((t.label||'傷亡')+'已無可扣除的參戰骰，剩餘 '+t.n+' 點免扣。','loss');
   else note((t.label||modeNames[t.type]||({damage:'扣除影響力',gain:'增援',split:'拆骰',merge:'併骰',convertPick:'收編'})[t.type]||'此步驟')+'無合法目標，略過。');
   continue
  }
  S.q.shift();
  switch(t.type){
   case 'beginAR':beginAR();break;
   case 'advanceAR':advanceAR();break;
   case 'finish':finishRound();break;
   case 'event':doEvent(t);break;
   case 'resolve':resolve();break;
   case 'ops':startOps(t);break;
   case 'do':perform(t);break;
   default:throw Error(t.type)
  }
 }
 if(S.winner)S.q=[]
}
