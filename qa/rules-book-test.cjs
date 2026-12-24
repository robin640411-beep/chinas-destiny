const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['cards','board','engine','actions','events','ai','match'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert',src+`
fresh(23);
assert.equal(Object.keys(CARDS).length,128);
assert.deepEqual(['E','M','L'].map(k=>deck(k).filter(id=>!isExpansion(id)).length),[36,38,45]);
assert.deepEqual(['E','M','L'].map(k=>gameDeck(k).length),[38,41,48]);
assert.equal(all.flatMap(dice).length,24);
assert.deepEqual(land.filter(i=>!rail(i)),[1,3,10,15,17,19,22,24,28,30,36]);
assert.deepEqual(land.filter(star),[2,4,6,12,13,14,18,23,26,27,31,33,37]);
assert.deepEqual(near[30],[27,29]);
assert.deepEqual(mobil.slice(1),[[2,5,2,1],[2,3],[2,5,2,0],[2,3],[3,5,3,1],[3,3],[3,5,4,2],[4,7]]);
// 三時期的政變、一般會戰、外交政變與黃牌頭條。
for(let n=1;n<=7;n++){
 const mid=n===3||n===4;
 for(const p of sides){
  fresh(23);S.turn=n;S.ar=0;S.hand[p]=['E24','E35','E01'];
  assert.equal(legalHand(T('headline',p)).includes('E24'),n<5);
  assert.equal(mustEvent(p,'E24'),n<5);
  for(const c of [other(p),W,Y]){
   S.board[37]=[];addPoint(37,p);addPoint(37,c);
   const allowed=c===Y?n<5:c===W?p===R:!mid;
   assert.equal(coupPairs(coup(p,[37],1)).length>0,allowed);
   assert.equal(targets({p},37).includes(c),mid?c===Y:c===other(p)||p===R&&c===W)
  }
  S.board[41]=[];addPoint(41,R);addPoint(41,B);
  assert.equal(legalModes(p,'C00').includes('dcoup'),!mid);
  assert(legalModes(p,'C00').includes('dplace'))
 }
}
// 受降後若一方只有黃牌仍能推進頭條階段，不能把黃牌當空白事件消耗。
fresh(44);S.turn=5;S.ar=0;S.hand={R:['M39'],B:['E24','L01']};
S.q=[T('headline',R),T('headline',B),T('resolve',R)];run();
assert.equal(current(),B);assert.deepEqual(legalHand(now()),['L01']);
assert.throws(()=>play(B,'E24','event'),/黃牌/);
play(B,'L01','event');run();assert.deepEqual(S.hand.R,['M39']);assert(!done('M39'));
function late(tail,draw='E01'){
 fresh(45);S.turn=4;S.ar=7;S.hand={R:['E35'],B:[]};S.deck=[draw];S.discard=[];
 S.q=[step('draw',R),...tail,T('finish',R)];run()
}
late([]);assert(!S.winner);assert(S.round.seen.includes('E01'));
late([turn(R)]);assert(!S.round.seen.includes('E01'));
assert.deepEqual(legalHand(now()),['E01']);
assert.throws(()=>play(R,'E35','place'),/計分牌/);
assert.throws(()=>play(R,'C00','dplace'),/外交牌/);
play(R,'E01','event');run();accept();assert(!S.winner);
// 倒數兩輪持有兩張計分牌時提前鎖定非計分牌與外交牌；L05／M33 指定用點牌不得阻擋必打計分牌。
fresh(48);S.turn=1;S.ar=5;S.hand={R:['E01','E02','E35'],B:[]};S.diplomat=R;S.ready=true;
S.q=[turn(R),T('finish',R)];run();
assert.deepEqual(legalHand(now()),['E01','E02']);
assert.throws(()=>play(R,'E35','place'),/計分牌/);
fresh(49);S.turn=5;S.ar=8;S.hand={R:['L01','L26'],B:[]};S.force.R='L26';
S.q=[turn(R),T('finish',R)];run();
assert.deepEqual(legalHand(now()),['L01']);
// 動員第 8 格特權：對手無法追平時開放先出非計分牌留待 AR9；對手仍在第 7 格且可追平時必須先打計分牌防被抵銷。
fresh(52);S.turn=5;S.ar=8;S.hand={R:['L01','L26'],B:['L19']};S.mob={R:8,B:6};S.ready=false;
S.q=[turn(R),T('finish',R)];run();
assert.deepEqual(legalHand(now()),['L01','L26']);
S.mob.B=7;S.round.tries.B=0;
assert.deepEqual(legalHand(now()),['L01']);
S.round.tries.B=1;
assert.deepEqual(legalHand(now()),['L01','L26']);
// 四級 AI 持有計分牌倒數時，絕不自踩 M19／M29 封鎖，亦不在 M27 倒數無餘裕時棄牌抽牌。
for(const lv of [0,1,2,3]){
 fresh(53+lv);for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
 S.turn=5;S.ar=7;S.hand={R:['L03','M19','L18'],B:[]};S.ready=false;S.mob={R:3,B:3};S.round.tries.R=1;
 S.q=[turn(R),msg(R,'stop','')];run();
 const d=decide(now(),lv);
 assert.notEqual(d.id,'M19','level '+lv+' must not self-trap with M19 while holding scoring card');
 fresh(63+lv);for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
 S.turn=3;S.ar=6;S.hand={R:['E01','M14'],B:[]};S.ready=false;
 S.q=[playEvent(R,'M27'),msg(R,'stop','')];run();
 assert.equal(now().type,'menu');
 const mPick=decide(now(),lv);
 assert.equal(options(now())[mPick.index].label,'保留','level '+lv+' must not draw via M27 with 0 spare ARs');
}
// 若最後一輪手上有兩張計分牌（僅能打出一張），回合末仍留存者依法判負。
fresh(54);S.turn=4;S.ar=7;S.hand={R:['E01','E02'],B:[]};S.q=[turn(R),T('finish',R)];run();
play(R,'E01','event');run();accept();assert.equal(S.winner,B);
late([T('advanceAR',R),msg(R,'stop','')]);assert(!S.winner);
function extraCase(trap=false){
 fresh(46);S.turn=4;S.ar=7;S.hand={R:['E35'],B:[]};S.deck=['E01'];S.mob.R=8;
 if(trap)S.active=['M19'];
 S.q=[step('draw',R),T('advanceAR',R)];run();assert.equal(now().type,'extra')
}
extraCase();assert.equal(S.ar,9);assert(!S.round.seen.includes('E01'));accept();assert.equal(S.winner,B);
extraCase();applyDecision({kind:'extra'});assert.equal(decide(now(),2).id,'E01');
extraCase(true);assert(S.round.seen.includes('E01'));accept();assert(!S.winner);
fresh(47);S.turn=4;S.ar=7;S.hand={R:['E01'],B:[]};S.deck=[];S.discard=[];
S.q=[step('draw',R),T('finish',R)];run();assert.equal(S.winner,B);
// 頭條計分牌晚於 0 OP，兩張計分牌同點紅先。
for(const [id,first] of [['E05','E05'],['E02','E01']]){
 fresh(51);S.q=[];S.heads={R:'E01',B:id};resolve();assert.equal(S.q[1].id,first)
}
// 華東全控必須在後期結算 L03，前期計分牌、終局四區計分均無直勝。
for(const [n,id,instant] of [[4,'L03',false],[5,'E03',false],[5,'L03',true],[7,null,false]]){
 fresh(50);S.turn=n;S.hand={R:[],B:[]};
 for(const i of land){S.board[i]=[];if(zone(i)===2&&star(i))addPoint(i,R)}
 assert.equal(stats(2).R.rank,3);
 if(id)doEvent({p:B,id});else finishRound();
 if(instant)assert.equal(S.winner,R);
 else if(id){assert(!S.winner);assert.equal(S.vp,13)}
 else assert.equal(S.finalLedger.lines.length,4)
}
console.log('PASS 120+8, setup, seven turns of legal targets, yellow headlines, last draw, extra action & blocked hand, headline order')
`)(assert)
