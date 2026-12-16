// 在相同亂數序列下，核對快速模擬與逐步觀戰的決策、骰運及勝方。
const fs=require('node:fs'),assert=require('node:assert/strict');
const scripts=['cards','board','engine','actions','events','ai','watch','sim-worker']
 .map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('document','assert',scripts+`
const originalRandom=Math.random;
let calls=0;
function seeded(key){
 let seed=key;
 calls=0;
 Math.random=()=>{calls++;return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
}
function watchMatch(ratings){
 fresh();rivals=ratings;initWatch(true);
 for(let n=0;!S.winner;n++){
  assert(n<3000);
  const side=current(),a=S.ai;
  if(side!==a.side){
   if(a.intel?.turn===S.turn)a.watch.memory[a.side]=a.intel;
   else delete a.watch.memory[a.side];
   a.side=side;a.level=ratings[side];
   if(a.watch.memory[side]?.turn===S.turn)a.intel=a.watch.memory[side];else delete a.intel
  }
  const t=now(),d=decide();applyDecision(d);
  if(a.intel?.turn!==S.turn)delete a.intel
 }
 return {winner:S.winner,calls}
}
let games=0,ends=new Set();
for(const R of [0,1,2])for(const B of [0,1,2]){
 for(const seed of [8,28,32]){
  const config={R,B};
  seeded(seed);
  const expected=watchMatch(config),previous=S,saved=JSON.stringify(S);
  ends.add(S.reason);
  seeded(seed);
  const actual={winner:simulateMatch(config),calls};
  assert.deepEqual(actual,expected);
  assert.equal(S,previous);assert.equal(JSON.stringify(S),saved);
  games++
 }
}
Math.random=originalRandom;
assert(ends.has('1949 年終局計分')&&ends.has('天命國運達 20 VP'));
console.log(games+' 組相同亂數序列，觀戰與模擬的勝方及亂數消耗相符，原存檔不變。',Array.from(ends));
`)({},assert)
