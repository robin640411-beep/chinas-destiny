const fs=require('node:fs'),assert=require('node:assert/strict');
const engine=['cards','board','engine','actions','events','ai'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert','fs',engine+`
let checks=0;
function verify(){
 const snapshot=JSON.parse(JSON.stringify(S));
 assert(validFields(snapshot),JSON.stringify([S.round.layout,now()?.label]));
 S=snapshot;
 for(const i of all){assert(dice(i).length<=3);for(const d of dice(i))assert(d.n>=1&&d.n<=6)}
 for(const p in fixed)assert(pool(p)>=0);
 checks++
}
function pick(x){
 const k=options().findIndex(o=>typeof x==='number'?o.site===x:o.label.includes(x));
 assert(k>=0,JSON.stringify([x,now().label,options().map(o=>o.label)]));choose(k);verify()
}
function state(turn=1){
 fresh();for(const i of [8,19,20,36])pick(i);
 S.turn=turn;S.board=S.board.map(()=>[]);S.q=[];S.ar=2;S.hand={R:[],B:[]};S.ready=false
}
function add(i,c,n=1){assert(addPoint(i,c,true,n))}
function event(id,p=CARDS[id].col){
 S.q=[playEvent(p,id),msg(R,'end','')];run();verify()
}
function end(){assert.equal(now().label,'end');verify()}
function regular(p,i,on=false){applyField({p,mode:on?'establish':'revoke',ops:3},i);verify()}
assert.equal(Object.keys(CARDS).length,128);
assert.deepEqual(['C','E','M','L'].map(k=>deck(k).length),[1,38,41,48]);
for(const id of expansionIds){
 assert(CARDS[id].once);assert.equal(CARDS[id].stay,['L46','L47'].includes(id));
 for(const dir of ['art','cards']){
  const image=fs.readFileSync('destiny/dist/assets/'+dir+'/'+id+'.webp');
  const original='戰略佈局版_新增8張卡牌_300DPI/網頁素材WebP/'+dir+'/'+id+'.webp';
  assert.equal(image.toString('ascii',8,12),'WEBP');
  if(fs.existsSync(original))assert(image.equals(fs.readFileSync(original)))
 }
}
fresh();delete S.expansion;assert.deepEqual(['E','M','L'].map(gameDeck).map(a=>a.length),[36,38,45]);
state();add(16,B,2);add(4,B);event('E37');pick(16);pick(19);end();
assert(!star(19)&&star(16)&&power(16,B)===4&&fieldCount(1)===5);
state();add(5,B);add(7,B);add(3,B);regular(B,5,true);event('E37');pick(7);end();
assert.equal(fieldCount(0),6);assert(star(7));assert(!layoutSites(B,'establish',3).includes(1));assert(layoutSites(B,'establish',3).includes(3));regular(B,5);
const bad=structuredClone(S);bad.round.fieldBlocks=[0];assert(!validFields(bad));
state();add(22,R);add(37,R);add(30,R);event('E38');
assert(!options().some(o=>o.site===30));pick(22);pick(22);pick(37);end();
assert(!star(37)&&star(22)&&count(22,R)===2&&power(22,R)===3);
state();add(22,R);add(24,R);event('E38');pick(22);pick('略過');pick(27);end();assert(!star(27)&&!star(22));
state(3);event('M39',B);end();assert(!has(27,Y)&&S.discard.includes('M39')&&!done('M39'));
function emptyShanghai(){state(3);add(27,B);regular(B,27)}
emptyShanghai();event('M39',R);end();assert(star(27)&&power(27,Y)===3);
for(const [a,b,loser] of [[1,9,R],[7,2,B],[4,4,null]]){
 emptyShanghai();add(27,R,4);add(27,Y,2);const rand=Math.random,seq=[a,b];
 Math.random=()=>seq.shift()/10;event('M39',R);Math.random=rand;
 assert.equal(now().type,'message');assert.equal(current(),B);accept();end();
 assert.equal(power(27,Y),loser?5:2);if(loser)assert(!has(27,loser));assert(star(27));
 assert(S.log.some(l=>l.kind==='roll'&&l.msg.includes(String(b))))
}
emptyShanghai();add(27,B,5);add(27,W);event('M39',B);assert.equal(current(),R);pick('白');end();
assert(!has(27,W)&&power(27,Y)===3&&count(27,B)===2);
state(3);add(26,B);add(27,Y);add(27,B,2);add(29,B);add(25,R);add(36,R);regular(B,26);
event('M40',R);assert.equal(current(),B);pick(27);pick(27);pick(27);end();
assert(!has(27,B)&&power(27,Y)===3&&fieldCount(2)===2);
for(const p of sides)assert(!layoutSites(p,'establish',3).some(i=>zone(i)===2));
assert(!layoutSites(R,'shiftField',4,36).includes(25));assert(!canEvent(B,'M39'));
S.turn++;S.q=[];startRound();verify();assert(!blockedField(25)&&layoutSites(R,'establish',3).includes(25));
state(3);for(const i of [2,4,6,25])add(i,Y);event('M41',B);assert.equal(current(),R);
pick(2);pick(4);pick(25);end();assert(power(2,Y)===3&&!star(4)&&star(25)&&S.vp===1);
state(3);add(2,Y);add(7,Y);event('M41',R);pick(2);pick('不轉移');end();assert.equal(S.vp,0);
state(5);add(22,B);add(26,B,2);add(26,B);add(26,R,2);add(24,R);event('L46');pick(22);pick(26);end();
assert(star(22)&&power(26,R)===1&&af('L46')&&!layoutSites(R,'revoke',2).includes(26));
assert(!layoutSites(R,'shiftField',4).includes(26)&&!eventSources(R,'L47').includes(26)&&!expansionSites('L48',R).includes(26));
event('L24');assert(!af('L46')&&layoutSites(R,'revoke',2).includes(26));
state(5);add(26,B,3);event('L46');pick(26);end();assert.equal(power(26,B),5);event('L33');assert(!af('L46'));
state(5);add(37,R);add(21,R);add(21,B);add(22,R);add(22,B);
event('L47');pick(37);pick(21);end();assert(af('L47')&&power(21,R)===2&&redTransferBonus(21));
S.hand.R=['E38'];S.q=[turn(R),msg(R,'end','')];assert(legalModes(R,'E38').includes('shiftField'));assert.equal(layoutCost('shiftField',B),4);
play(R,'E38','shiftField');run();pick(21);pick(22);end();assert(redTransferBonus(22));
const f=forceData({...battle(R,[22],0),i:22,vs:B,a:[]},true);
assert.equal(f.mod,1);assert(f.modifiers.some(x=>x.includes('L47')));
S.turn++;S.q=[];startRound();verify();assert(!redTransferBonus(22)&&af('L47'));
add(19,B);add(17,B);checkActive();assert(!af('L47'));assert.equal(layoutCost('shiftField',R),4);
state(5);add(17,B);add(19,B);event('L47');end();assert(!af('L47'));
state(5);event('L48',B);pick('華東');pick(26);pick(27);end();
assert.equal(fieldCount(2),2);assert.equal(S.vp,-1);assert(!star(26)&&!star(27));
add(22,R);event('L48',R);pick('重啟焦點');pick(22);end();assert(star(22)&&power(22,R)===2&&S.vp===-1);
state(5);add(2,R);add(2,B);event('L48',R);pick('東北');pick(2);pick('略過');end();assert.equal(S.vp,1);
state(5);S.hand.R=['L48','L21'];S.vp=19;S.q=[turn(R),msg(R,'end','')];
assert.equal(decide(now(),2).id,'L48');
for(let n=0;n<8&&!S.winner;n++)applyDecision(decide(now(),2));assert.equal(S.winner,R);
console.log('PASS 128 cards, eight events, optional effects, protected fields, cancellation, reload, legacy, AI, '+checks+' checks');
`)(assert,fs)
