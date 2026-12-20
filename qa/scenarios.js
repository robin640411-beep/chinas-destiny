let seed=278; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function validate(){
 for(let i of all){assert(dice(i).length<=3);for(let d of dice(i))assert(d.n>0&&d.n<=6)}
 for(let c in fixed)assert(pool(c)>=0);
 assert(S.alert>=1&&S.alert<=5);
}
function auto(t=now()){
 if(t.type==='setup'&&!t.n||t.type==='message'||t.type==='extra'){accept();return}
 if(['headline','turn'].includes(t.type)){
  let a=legalHand(t),id=a.find(scoring)||shuffle(a)[0],modes=legalModes(t.p,id);
  if(t.type==='turn'&&modes.length===0)throw Error('no modes '+id);
  play(t.p,id,t.type==='headline'?'event':modes.includes('battle')&&random(3)===1?'battle':shuffle(modes)[0],!!random(2));run();return
 }
 let o=options(t);if(!o.length)throw Error('no opts '+JSON.stringify(t));
 let k=0;
 if(t.type==='support'){
  if(o[0].label!=='擲骰會戰')k=random(o.length-1);
 }else if(t.type!=='menu')k=random(o.length);
 choose(k);
}
fresh();assert.equal(land.filter(rail).length,28);assert.equal(land.filter(star).length,13);
for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
assert.equal(now().type,'setup');assert.equal(land.filter(star).length,17);
assert.deepEqual(Object.keys(fixed).map(pool),[3,15,34,34]);assert.equal(control(39),null);
assert(!setupOK(30)&&setupOK(38)&&setupOK(1));
for(let i of [2,4,5])choose(options().findIndex(o=>o.site===i));
assert(!setupOK(6)&&!setupOK(2)&&setupOK(38));
for(let i=0;i<4;i++)choose(options().findIndex(o=>o.site===38));
assert.equal(count(38,R),2);accept();assert(setupOK(23)&&!setupOK(30)&&!setupOK(9));
assert.equal(placeCost(26,R),2);addPoint(26,R);assert.equal(placeCost(26,R),1);
fresh();S.q=[];S.turn=4;S.active=['M17'];surrender();next();S.q.push(msg(B,'ok',''));run();assert.equal(power(30,B),3);assert(!ownAt(Y).length);assert.equal(count(14,B),1);assert.equal(count(6,B),0);assert.equal(count(6,R),1);
fresh();S.turn=6;for(let j of [20,23,26,27]){S.board[j]=[];addPoint(j,R)}
assert.equal(stats(2).R.rank,3);S.active=['L18'];S.board[30]=[];addPoint(30,B);assert(stats(2).R.rank!==3);S.board[41]=[];addPoint(41,R);assert(stats(2).R.rank===3);score(2,true);assert.equal(S.winner,R);
fresh();S.alert=2;alertBy(-1);assert.equal(S.winner,R);
fresh();S.q=[];S.ar=2;S.turn=5;S.board[20]=[];S.board[14]=[];addPoint(14,R,true,4);addPoint(20,R,true,2);addPoint(20,B,true,5);addPoint(23,B,true,3);S.board[25]=[];
let fightTest={...battle(R,[23],2),i:23,vs:B,a:[14,20]};
assert(railReach(23,R).includes(14));let f=forceData(fightTest);assert.equal(f.A,6);assert.equal(f.D,8);fight(fightTest,6,4);assert.equal(S.q[1].n,2);assert.equal(S.q[2].n,2);
S.round.cuts=['23-34'];addPoint(20,B,true,1);assert(!railReach(23,R).includes(14));
let reached=0;
for(const id of Object.keys(CARDS).slice(1)){
 for(let p of sides){
  fresh();S.ar=1;S.turn=id[0]==='E'?1:id[0]==='M'?3:5;
  for(let i of land)if(room(i)&&!has(i,R))addPoint(i,R,true,2);
  S.q=[playEvent(p,id),T('endTest',R)];S.q[1]=msg(R,'end','');S.discard=['E06','E19'];
  try{run();let i=0;while(!S.winner&&now().label!=='end'&&i++<200){auto();validate()}assert(i<200);reached++}catch(e){console.log(id,p,now());throw e}
 }
}
console.log(reached,'event simulations');
let ends={},last;
for(let g=0;g<100;g++){
 fresh();let i=0;
 try{while(!S.winner&&i++<2000){last=now();auto();validate();
 if(['turn','headline'].includes(now()?.type)&&!S.q.some(t=>['event','do'].includes(t.type))){
 let cards=[...S.deck,...S.discard,...S.active,...S.out,...S.hand.R,...S.hand.B,...(S.ar===0?Object.values(S.heads):[])];
 assert.equal(new Set(cards).size,cards.length);assert.equal(cards.length,[38,79,127][era()])
 }
 }
 assert(i<2000);ends[S.reason]=(ends[S.reason]||0)+1
 }catch(e){console.log(g,i,S.turn,S.ar,S.log.slice(-10),last,now());throw e}
}
console.log(ends)
// 定點驗證。將目標牌和數值固定，避免隨機對局略過關鍵效果。
fresh();assert.equal(S.hand.R.length,8);assert.equal(S.deck.length,22);assert.equal(S.ready,true)
S.turn=3;S.q=[];startRound();assert.equal(S.hand.R.length,9);assert.equal(S.deck.length,61);assert(!targets({p:R},26).includes(B));assert(targets({p:R},30).includes(Y));
S.turn=5;S.q=[];startRound();assert.equal(S.hand.B.length,10);assert.equal(S.deck.length,107);assert(!canEvent(R,'M01'))
fresh();S.active=['E17'];assert(scoreStar(38));addPoint(38,B);assert(!scoreStar(38));addPoint(38,B,true,1);checkActive();assert(!af('E17'))
fresh();S.board[38]=[];addPoint(38,B,true,1);addPoint(38,R,true,6);assert(!control(38));addPoint(38,R,true,1);assert.equal(control(38),R);assert(!canAdd(38,Y))
fresh();S.round.tries.B=1;S.mob.B=2;assert(canMobil(B,2));S.mob.R=2;assert(!canMobil(B,2));S.mob.B=4;assert(privilege(B,4)&&!privilege(B,2))
fresh();for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));S.alert=4;S.board[20]=[];addPoint(20,R,true,3);addPoint(20,B,true,3);S.q=[msg(R,'end','')];let oldRandom=Math.random;Math.random=()=>0
doCoup({p:R,i:20,ops:0,a:dice(20)[0].uid,b:dice(20)[1].uid});run();assert.equal(S.alert,4);assert.equal(S.vp,-1);assert(!has(20,R));assert.equal(control(20),B)
addPoint(20,R,true,3);S.q=[msg(R,'end','')];doCoup({p:R,i:20,ops:1,a:dice(20)[1].uid,b:dice(20)[0].uid});run();assert.equal(S.alert,5);assert.equal(count(20,R),2);assert.equal(control(20),R)
fresh();S.ar=1;S.q=[turn(R),turn(B)];S.hand.R=['E06'];S.hand.B=['E05'];play(R,'E06','mobil');run();accept();assert(!done('E06'));assert(S.discard.includes('E06'));assert.equal(S.mob.R,0);assert.equal(S.round.tries.R,1)
fresh();S.ar=1;S.q=[turn(R),turn(B)];S.hand.R=['E24'];S.hand.B=['E05'];play(R,'E24','mobil');run();assert(done('E24'));assert.equal(current(),B);assert.equal(S.round.tries.R,0);choose(1);assert.equal(S.round.tries.R,1);assert(cut('14-20'))
fresh();S.ar=1;S.q=[turn(R),turn(B)];S.hand.R=['E05'];S.hand.B=['E12'];assert(legalModes(R,'E05').includes('battle'));assert(legalModes(R,'E05').includes('coup'));assert(!legalModes(R,'E05').includes('place'))
fresh();S.q=[turn(R),turn(B)];S.ar=1;play(R,'C00','dplace');run();for(let i=0;i<4;i++)choose(options().findIndex(o=>o.site===40));choose(0);assert.equal(power(40,R),6);assert.equal(S.diplomat,B);assert(!S.ready);assert(!legalHand(now()).includes('C00'))
fresh();S.heads={R:'E01',B:'E13'};S.q=[];resolve();run();assert.equal(S.vp,0);assert(S.discard.includes('E01'));assert(!S.out.includes('E01'));
fresh();S.hand.R=['E03'];S.hand.B=['E06'];finishRound();assert.equal(S.winner,B)
fresh();S.ar=8;S.turn=7;S.hand={R:[],B:[]};S.alert=3;S.vp=-1;S.board=S.board.map(()=>[]);finishRound();assert.equal(S.winner,R);assert.equal(S.vp,0);assert.equal(S.finalLedger.lines.length,4)
fresh();S.ar=8;S.turn=7;S.hand={R:[],B:[]};S.alert=2;S.vp=-1;S.board=S.board.map(()=>[]);finishRound();assert.equal(S.winner,B);assert.equal(S.vp,-1);assert.equal(S.alert,1);assert(!S.finalLedger)
fresh();S.turn=4;S.q=[msg(R,'end','')];for(let i of land)if(!has(i,B)&&pool(B))addPoint(i,B,true,1);assert.equal(pool(B),0);let cells=land.filter(room);next(put(B,cells[0],B,1,true));run();assert.equal(now().type,'menu');choose(0);assert.equal(pool(B),0);validate()
// 新增 10 項規則精確度迴歸驗證（E27 跨期與同格目標、M31/L36 同格多色與政變扣分、中期會戰限黃骰、停火區事件破規、滿 6 溢位與 E09/M08/M27/M19/L14+L28）
fresh();S.active=['E27'];S.turn=3;S.q=[];startRound();assert(af('E27'));assert(!targets({p:B},14).includes(Y));
S.turn=1;S.active=['E27'];S.board[6]=[];addPoint(6,B,true,2);addPoint(6,W,true,2);addPoint(6,Y,true,1);
assert.deepEqual(coupPairs({p:B,sites:[6]}),[]);
S.board[6]=[];addPoint(6,B,true,2);addPoint(6,W,true,2);addPoint(6,R,true,1);
assert.deepEqual(coupPairs({p:B,sites:[6]}).map(x=>x.b.c),[R]);
for(let t=1;t<=7;t++){
 S.turn=t;S.alert=5;S.active=[];S.board[6]=[];addPoint(6,B,true,3);addPoint(6,W,true,2);addPoint(6,R,true,2);
 assert(!coupPairs({p:B,sites:[6]}).some(x=>x.b.c===W),'Turn '+t+' 藍方不可對白骰政變');
 assert(!targets({p:B},6).includes(W),'Turn '+t+' 藍方不可攻打白骰');
 if(t===3||t===4){
  assert.deepEqual(coupPairs({p:B,sites:[6]}),[],'Turn '+t+' 中期共同抗戰藍方不可對紅或白政變');
  assert.deepEqual(coupPairs({p:R,sites:[6]}).map(x=>x.b.c),[W],'Turn '+t+' 中期共同抗戰紅方不可對藍政變，僅可對白／黃');
  S.board[6]=[];addPoint(6,B,true,3);addPoint(6,R,true,2);addPoint(6,Y,true,2);
  assert.deepEqual(coupPairs({p:B,sites:[6]}).map(x=>x.b.c),[Y],'Turn '+t+' 中期藍方只能對黃骰政變');
  assert.deepEqual(coupPairs({p:R,sites:[6]}).map(x=>x.b.c),[Y],'Turn '+t+' 中期紅方對黃骰政變');
 }else{
  assert.deepEqual(coupPairs({p:B,sites:[6]}).map(x=>x.b.c),[R],'Turn '+t+' 前／後期藍方可對紅骰政變');
  assert.deepEqual(coupPairs({p:R,sites:[6]}).map(x=>x.b.c).sort(),[B,W],'Turn '+t+' 前／後期紅方可對藍與白政變');
 }
 S.board[6]=[];addPoint(6,W,true,2);
 assert(!targets({p:B},6).includes(W),'Turn '+t+' 僅有白骰時藍方亦不可攻打白骰');
 if(t!==3&&t!==4)assert.deepEqual(targets({p:R},6),[W],'Turn '+t+' 紅方可攻打獨立白骰');
}
fresh();S.turn=3;S.active=['M31'];S.board[26]=[];addPoint(26,R,true,3);addPoint(26,B,true,2);S.q=[msg(R,'end','')];
doCoup({p:R,i:26,ops:2,a:dice(26)[0].uid,b:dice(26)[1].uid});assert.equal(S.vp,-1);
fresh();S.turn=5;S.active=['L36'];S.board[39]=[];addPoint(39,B,true,3);addPoint(39,R,true,2);addPoint(39,W,true,1);S.q=[msg(B,'end','')];
fight({...battle(B,[39],0),i:39,vs:R,a:[]});assert.equal(S.vp,2);assert(!af('L36'));
fresh();S.turn=3;S.board[37]=[];addPoint(37,B,true,3);addPoint(37,R,true,2);assert.deepEqual(targets({p:B,id:'M21'},37),[]);
addPoint(37,Y,true,2);assert.deepEqual(targets({p:B,id:'M21'},37),[Y]);assert.deepEqual(targets({p:R,id:'M28',vs:[B,Y]},37),[B,Y]);
fresh();S.turn=6;S.alert=2;S.board[8]=[];addPoint(8,R,true,4);addPoint(8,B,true,2);
assert.equal(battleSites(battle(R,[8],0)).length,0);assert.equal(battleSites(battle(R,[8],0,'L32',{ignore:true})).length,1);
fresh();S.turn=3;S.board[28]=[];addPoint(28,R,true,2);addPoint(28,B,true,2);S.q=[playEvent(B,'M18'),msg(B,'end','')];
run();choose(0);while(now().label!=='end')choose(0);assert.equal(count(28,B),1);assert.equal(power(28,B),4);
fresh();S.board[26]=[];addPoint(26,B,true,2);for(let k of near[38])S.board[k]=[];S.q=[playEvent(B,'E09'),msg(B,'end','')];
run();assert.deepEqual(options().filter(o=>o.site).map(o=>o.site),[26]);
fresh();S.turn=3;S.board=S.board.map(()=>[]);addPoint(6,Y,true,2);addPoint(6,W,true,2);addPoint(26,Y,true,2);addPoint(26,B,true,2);
S.q=[playEvent(B,'M08'),msg(B,'end','')];run();assert.deepEqual(options().filter(o=>o.site).map(o=>o.site),[26]);
fresh();S.turn=4;S.active=['M27'];S.board[19]=[];addPoint(19,B,true,3);checkActive();assert(!af('M27'));
fresh();S.turn=3;S.active=['M19'];S.round.penalty.R=1;S.hand.R=['M23','E05'];S.q=[turn(R),msg(R,'end','')];
run();assert.equal(now().label,'無牌可出');assert(S.round.stuck.R);
fresh();S.turn=5;S.q=[playEvent(B,'L14'),playEvent(B,'L14'),msg(B,'end','')];run();choose(0);choose(1);
assert.deepEqual(S.round.noPlace.R,[0,1]);assert.deepEqual(S.round.noBattle.R,[0,1]);
Math.random=oldRandom
console.log('targeted tests passed')
