const fs=require('fs'),assert=require('node:assert/strict');
const scripts=['cards','board','engine','actions','events','ai'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert',scripts+`
const permute=list=>list.length?list.flatMap(x=>permute(list.filter(v=>v!==x)).map(t=>[x,...t])):[[]];
function pick(i){const at=options().findIndex(o=>o.site===i);assert(at>=0,'missing '+i+' '+now().type);choose(at)}
for(const order of permute([0,1,2,3])){
 fresh();const board=JSON.stringify(S.board),cards=JSON.stringify(S.hand);
 assert.equal(land.filter(star).length,13);
 for(const [k,z] of order.entries()){
  assert.equal(current(),[R,B,R,B][k]);
  assert.equal(now().type,'draft');
  assert(!options().some(o=>o.site>39||star(o.site)||draftAt(zone(o.site))));
  const i=area(z).find(x=>!star(x)&&!has(x,current()));pick(i);
  assert.equal(land.filter(star).length,14+k);
  assert(validFields(JSON.parse(JSON.stringify(S))));
  assert.equal(draftAt(z).i,i);
  if(k<3)assert(!options().some(o=>zone(o.site)===z));
 }
 assert.equal(JSON.stringify(S.board),board);assert.equal(JSON.stringify(S.hand),cards);
 assert.deepEqual([0,1,2,3].map(z=>area(z).filter(star).length),[4,5,4,4]);
 assert.equal(now().type,'setup');assert.equal(now().n,7);
 while(now().n)choose(0);accept();assert.equal(now().n,6);
 while(now().n)choose(0);accept();assert.equal(now().type,'headline');
}
function ready(){
 fresh();[8,19,20,36].forEach(pick);S.ar=1;S.board=S.board.map(()=>[]);
 S.q=[turn(R),turn(B),msg(R,'stop','')];S.ready=false;
 S.hand={R:['E30','E06','E05'],B:['E30','E06']};
}
ready();addPoint(39,R);addPoint(39,B);addPoint(37,R);addPoint(37,B);addPoint(35,B);
assert(!legalModes(R,'E05').includes('revoke'));assert(legalModes(R,'E06').includes('revoke'));
assert(!legalModes(R,'E06').includes('establish'));assert(legalModes(R,'E30').includes('establish'));
assert(!layoutSites(R,'establish',3).includes(35));
S.round.penalty.R=1;assert(!legalModes(R,'E30').includes('establish'));S.round.penalty.R=0;
assert.throws(()=>play(R,'E06','establish'));assert.equal(now().type,'turn');
play(R,'E30','establish');run();pick(39);
assert(star(39));assert.equal(S.vp,0);assert.equal(S.alert,5);
assert(layoutSites(B,'establish',3).includes(35));assert(layoutSites(R,'revoke',3).includes(39));
play(B,'E06','revoke');run();pick(39);assert(!star(39));assert(validFields(S));assert(layoutSites(B,'revoke',3).includes(37));
const tamper=JSON.parse(JSON.stringify(S));tamper.fields[1].i=tamper.fields[0].i;assert(!validFields(tamper));
ready();addPoint(37,R);addPoint(37,B);addPoint(33,B);S.alert=2;S.vp=-2;
assert.equal(decide(now(),2).mode,'revoke');
play(R,'E06','revoke');run();pick(37);
assert(!star(37));assert(layoutSites(B,'revoke',2).includes(33));assert(done('E06'));assert.equal(now().p,B);
assert(!battleResult(37,6,2).raises);assert(coupWarning(37).includes('一般格政變'));
S.hand={R:[],B:[]};S.alert=4;finishRound();assert(!star(37));assert(star(36));assert.equal(fieldCount(3),3);
accept();assert.equal(S.turn,2);assert.equal(fieldCount(3),3);assert(!star(37));assert(validFields(S));assert(layoutSites(B,'revoke',2).includes(33));
ready();S.alert=2;addPoint(39,R);addPoint(39,B);S.vp=3;
assert.equal(decide(now(),2).mode,'establish');
play(R,'E30','establish');run();pick(39);assert(star(39));assert(coupWarning(39).includes('和平'));
assert(battleResult(39,6,2).raises);
{const rnd=Math.random;try{
 Math.random=()=>0;
 doCoup({p:B,i:39,ops:0,a:of(39,B)[0].uid,b:of(39,R)[0].uid});run();assert.equal(S.alert,2);assert(!S.winner);
 addPoint(39,B);S.alert=2;
 doCoup({p:B,i:39,ops:2,a:of(39,B)[0].uid,b:of(39,R)[0].uid});run();assert.equal(S.alert,1);assert.equal(S.winner,R)
}finally{Math.random=rnd}}
ready();S.alert=2;addPoint(22,R);addPoint(41,R);assert.deepEqual(layoutSites(R,'establish',3),[22]);
play(R,'E30','establish');run();pick(22);assert(star(22));assert(peace(22));assert(!targets({p:B},22).length);
assert.equal(stats(2).R.s,1);assert(!effects('M25',R,R,false)[0].sites.includes(22));
ready();S.turn=5;for(const i of [20,23,26,27])addPoint(i,B);addPoint(24,R);
assert.equal(stats(2).B.rank,3);play(R,'E30','establish');run();pick(24);
assert.equal(stats(2).B.rank,1);assert.equal(stats(2).R.s,1);
score(2,true);assert(!S.winner);
ready();S.turn=7;S.alert=5;addPoint(35,R);play(R,'E30','establish');run();pick(35);
S.hand={R:[],B:[]};finishRound();assert.equal(S.finalLedger.lines[3].R.s,1);
ready();delete S.fields;assert(validFields(S));assert.deepEqual(land.filter(star),stars);
// 同一玩家在同一區連續或來回操作，OP 各自付費，星數增減無每回合上限。
ready();for(const i of [33,35,37,39])addPoint(i,R);
delete S.pastLayouts; S.q=[turn(R),turn(R),turn(R),msg(B,'stop','')];
S.hand.R=['E30','E06','E19'];S.force.R='E30';
play(R,'E30','establish');run();pick(35);assert(layoutSites(R,'establish',3).includes(39));
S.force.R='E06';play(R,'E06','revoke');run();pick(33);assert.equal(fieldCount(3),4);
assert(layoutSites(R,'establish',3).includes(39));
S.hand.R=['E30'];play(R,'E30','establish');run();pick(39);assert.equal(S.round.layout.length,3);
assert.equal(fieldCount(3),5);assert(validFields(S));
S.hand={R:[],B:[]};finishRound();accept();S=JSON.parse(JSON.stringify(S));
assert(validFields(S));assert(star(35)&&star(39)&&!star(33));assert.equal(fieldCount(3),5);
assert.equal(S.pastLayouts.length,3);assert.equal(fieldChange(39).turn,1);
const invalid=structuredClone(S);
invalid.pastLayouts[2].i=35;assert(!validFields(invalid));
const malformed=structuredClone(S);malformed.pastLayouts[0].turn=S.turn;assert(!validFields(malformed));
// 同一回合連續移除華東四星至零戰場（包括自選格），再跨越第 4 回合日軍投降，驗證終局與存檔。
ready();S.alert=5;
for(const i of [20,23,26,27])addPoint(i,R);
for(const i of [21,22,24])addPoint(i,B);
const edit=(p,i,on)=>applyField(T('layout',p,{mode:on?'establish':'revoke',ops:on?3:2}),i);
for(const [index,i] of [20,23,26,27].entries()){
 if(index<3)assert(layoutSites(R,'revoke',2).some(j=>zone(j)===2));
 edit(R,i,false);
 assert.equal(fieldCount(2),3-index);assert(validFields(S));
}
assert(!layoutSites(R,'revoke',2).some(j=>zone(j)===2));
while(S.turn<5){
 S.q=[];S.hand={R:[],B:[]};S.merit={R:1,B:1};finishRound();accept();
 assert(validFields(S));S=JSON.parse(JSON.stringify(S))
}
S.board[30]=[];assert.equal(fieldCount(2),0);
assert.equal(stats(2).R.rank,1);assert.equal(stats(2).R.pts,3);assert.equal(stats(2).B.pts,3);
assert.equal(stats(2).R.s,0);assert(!battleResult(23,6,2).raises);assert(battleResult(23,11,10).raises);assert(coupWarning(23).includes('一般格政變'));
score(2,true);assert(!S.winner);assert.equal(S.vp,0);assert(S.log.some(l=>l.msg.includes('無戰場')));
const empty=JSON.stringify(S);
S.board[21]=[];S.board[22]=[];S.board[24]=[];
assert.equal(stats(2).B.pts,0);assert.equal(stats(2).R.pts,3);score(2,true);assert(!S.winner);assert.equal(S.vp,3);
S=JSON.parse(empty);S.active=['L18'];addPoint(30,B);
assert(cardStar(30)&&!scoreStar(30));assert.equal(stats(2).B.s,0);
assert.equal(stats(2,{i:26,on:true}).B.s,1);edit(R,26,true);assert(scoreStar(30));assert.equal(stats(2).B.s,1);
edit(R,26,false);assert(!scoreStar(30));assert.equal(stats(2).B.pts,3);assert(validFields(S));
S=JSON.parse(empty);S.ar=1;S.hand={R:['L03','E30'],B:[]};S.q=[turn(R),msg(R,'stop','')];
assert.equal(decide(now(),2).mode,'establish');assert.equal(stats(2,{i:26,on:true}).R.rank,3);
edit(B,21,true);assert.equal(stats(2).R.rank,1);assert(layoutSites(R,'establish',3).includes(26));
S=JSON.parse(empty);edit(R,26,true);assert.equal(stats(2).R.rank,3);assert(!S.winner);
score(2,true);assert.equal(S.winner,R);
S=JSON.parse(empty);S.turn=7;S.hand={R:[],B:[]};finishRound();assert.equal(S.finalLedger.lines[2].R.pts,3);
assert.equal(S.finalLedger.lines[2].B.pts,3);
fresh();assert.equal(S.pastLayouts.length,0);assert.equal(land.filter(star).length,13);
// 同一回合、同一玩家。兩次 4 OP 轉移後，仍可移除、重建和再次轉移。
ready();for(const i of [35,36,37,39,22,24,26,19,41])addPoint(i,R);
const diceBefore=JSON.stringify(S.board);
S.q=[turn(R),turn(R),turn(R),turn(R),turn(R),msg(R,'stop','')];
S.hand.R=['E32','E33','E30','E19'];S.diplomat=R;S.ready=true;
assert(!legalModes(R,'E30').includes('shiftField'));assert(legalModes(R,'E32').includes('shiftField'));
S.round.penalty.R=1;assert(!legalModes(R,'E32').includes('shiftField'));S.round.penalty.R=0;
assert(!layoutSites(R,'shiftField',4).includes(33));assert(!layoutSites(R,'shiftField',4,37).includes(41));
assert(!layoutSites(R,'shiftField',4,37).includes(32));assert(!layoutSites(R,'shiftField',4,37).includes(26));
assert.throws(()=>applyField({p:R,mode:'shiftField',from:33,ops:4},35));
assert.throws(()=>applyField({p:R,mode:'shiftField',from:37,ops:3},35));
play(R,'E32','shiftField');run();pick(37);
assert(star(37)&&!star(35)&&validFields(S)&&now().from===37&&!S.round.layout.length);
const badPending=structuredClone(S);badPending.q[0].from=33;assert(!validFields(badPending));
S=JSON.parse(JSON.stringify(S));assert(validFields(S));
pick(35);assert(!star(37)&&star(35)&&fieldCount(3)===4);assert.equal(S.round.layout.length,1);
play(R,'E33','shiftField');run();pick(35);pick(22);
assert(!star(35)&&star(22)&&fieldCount(3)===3&&fieldCount(2)===5);
assert(layoutSites(R,'shiftField',4,22).includes(24));
assert(layoutSites(R,'shiftField',4,19).includes(24));
assert(layoutSites(R,'establish',3).includes(24));assert(layoutSites(R,'revoke',2).includes(26));assert(layoutSites(R,'revoke',2).includes(36));assert(layoutSites(R,'shiftField',4,36).includes(39));assert(layoutSites(R,'shiftField',4,36).includes(24));
play(R,'E30','revoke');run();pick(22);play(R,'E19','establish');run();pick(24);
assert.equal(fieldCount(2),5);assert(legalModes(R,'C00').includes('shiftField'));
play(R,'C00','shiftField');run();pick(24);pick(22);
assert.equal(fieldCount(2),5);assert.equal(S.round.layout.length,5);assert(validFields(S));
assert.equal(JSON.stringify(S.board),diceBefore);assert.equal(S.vp,0);assert.equal(S.alert,5);
assert(S.log.filter(l=>l.kind==='layout'&&l.msg.includes('執行戰略轉移')).length===3);
assert(S.log.some(l=>l.kind==='layout'&&l.msg.includes('剩餘 1 OP')));
S.q=[];S.hand={R:[],B:[]};finishRound();accept();S=JSON.parse(JSON.stringify(S));assert(validFields(S));
assert(!star(37)&&!star(35)&&!star(24)&&star(22));assert.equal(fieldCount(2),5);assert.equal(fieldCount(3),3);
const badShift=structuredClone(S);badShift.pastLayouts[0].from=35;assert(!validFields(badShift));
// 最後一顆星直接跨區轉移，零星只計在場，同區轉移沒有中間的空窗。
S=JSON.parse(empty);addPoint(37,R);S.q=[turn(R),msg(B,'stop','')];S.hand.R=['E32'];
const planned={i:26,from:37,on:true},projected=[stats(3,planned),stats(2,planned)];
play(R,'E32','shiftField');run();pick(37);pick(26);assert.deepEqual([stats(3),stats(2)],projected);assert(validFields(S));
assert.equal(stats(2).R.rank,3);assert(!S.winner);assert.equal(fieldCount(2),1);
assert(layoutSites(R,'shiftField',4,26).includes(27));
applyField({p:R,mode:'shiftField',from:26,ops:4},27);assert.equal(stats(2).R.rank,3);
applyField({p:R,mode:'shiftField',from:27,ops:4},37);assert.equal(fieldCount(2),0);assert(validFields(S));
score(2,true);assert(!S.winner);assert.equal(stats(2).R.rank,1);assert.equal(stats(2).B.rank,1);
// 一顆潛伏骰的價值。兩組盤面皆為紅方控制四地、藍方控制三地，唯一戰場在藍方控制青島。
S=JSON.parse(empty);addPoint(21,B,true);edit(B,21,true);
assert.equal(control(21),B);assert.equal(stats(2).R.n,4);assert.equal(stats(2).B.n,3);
assert(!layoutSites(R,'shiftField',4).includes(21));
addPoint(21,R,true);assert.equal(control(21),B);assert.equal(stats(2).R.pts,3);assert.equal(stats(2).B.pts,4);
S.ar=1;S.hand={R:['E32','L03'],B:[]};S.q=[turn(R),msg(R,'stop','')];
assert.equal(decide(now(),2).mode,'shiftField');
play(R,'E32','shiftField');run();pick(21);pick(26);
assert.equal(control(21),B);assert.equal(stats(2).R.n,4);assert.equal(stats(2).B.n,3);
assert.equal(stats(2).R.rank,3);assert.equal(stats(2).B.rank,1);assert(!S.winner);
score(2,true);assert.equal(S.winner,R);
console.log('24 orders, permanent fields, 5 repeat actions, cross-region and same-region shifts, saves, zero/rebuild, AI denial and scoring OK')
`)(assert)
