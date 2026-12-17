const fs=require('node:fs'),assert=require('node:assert/strict');
const engine=['cards','board','engine','actions','events','ai'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert',engine+`
function finish(){
 for(let k=0;k<50&&now().label!=='end';k++)applyDecision(decide(now(),2));
 assert.equal(now().label,'end');assert(validDiplomat(S));
}
for(const playFirst of [true,false]){
 fresh();
 assert.equal(S.deck.length,22);
 for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
 for(let r=1;r<=7;r++){
  const n=[0,8,8,9,9,10,10,10][r],p=S.diplomat,q=other(p);
  assert(validDiplomat(S));assert(S.ready);
  assert.equal(handLimit(),n);
  for(const c of sides){
   assert.equal(S.hand[c].length,n);
   assert(!legalHand(T('headline',c)).includes('C00'));
   assert(!legalModes(c,'C00').includes('mobil'))
  }
  S.ar=1;S.q=[turn(p),msg(R,'end','')];
  assert.equal(legalHand(now()).length,n+1);
  assert(!legalHand(turn(q)).includes('C00'));assert.throws(()=>play(p,'C00','mobil'));
  if(playFirst||r>1){
   // 兩邊手牌都已滿時傳牌。用外交影響力，不耗抽牌堆及任一方手牌。
   const before=structuredClone([S.hand,S.deck,S.discard]);
   S.board[40]=[];S.board[41]=[];
   play(p,'C00','dplace');run();finish();
   assert.deepEqual([S.hand,S.deck,S.discard],before);
   assert.equal(S.diplomat,q);assert(!S.ready);assert(!legalHand(turn(q)).includes('C00'));
   S.q=[turn(q),msg(R,'end','')];assert.throws(()=>play(q,'C00','place'));
   S=JSON.parse(JSON.stringify(S));assert(validDiplomat(S))
  }
  if(r<7){
   for(const c of sides)S.discard.push(...S.hand[c].splice(c===R?2:1));
   S.turn++;S.q=[];startRound()
  }
 }
}
fresh();S.q=[T('headline',R)];assert.throws(()=>play(R,'C00','event'));
for(const [id,p] of [['M34',B],['M34',B],['M34',R],['L42',B]]){
 const was=S.diplomat,hand=structuredClone(S.hand);S.turn=id==='M34'?3:5;
 S.q=[playEvent(p,id),msg(R,'end','')];run();finish();
 assert.equal(S.diplomat,p);assert.equal(S.ready,id==='L42'||was===p);assert.deepEqual(S.hand,hand)
}
for(const a of [S.hand.R,S.hand.B,S.deck,S.discard,S.active,S.out]){
 a.push('C00');assert(!validDiplomat(S));a.pop()
}
console.log('PASS C00 both directions, two seven-round draws, full hands, face down, flip, reload, M34 and L42');
`)(assert);
