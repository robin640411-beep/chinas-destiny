const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['cards','board','engine','actions','events','ai','match','watch','sim-worker'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('document','assert','total',src+`
let combined=0,battles=0,coups=0,edits=0,alerts=0,cards=new Set(),wins={},ends={};
function normal(seed,ratings,mode){
 fresh(seed);
 if(mode==='watch'){rivals=ratings;initWatch(true)}
 if(mode==='solo')S.ai={level:ratings.R,side:R};
 for(let steps=0;!S.winner;steps++){
  assert(steps<3000);
  const p=current();
  if(mode==='watch')S.ai={level:ratings[p],side:p,watch:{rivals:ratings}};
  applyDecision(decide(now(),ratings[p]));
  if(steps%17===0)S=JSON.parse(JSON.stringify(S));
 }
 return Match.result(null,true)
}
fresh();
for(let seed=1;seed<=total;seed++){
 const config={R:seed%3,B:Math.floor(seed/3)%3},before=JSON.stringify(S);
 const {game:g,log}=simulateMatch(config,{seed,full:seed%2===0});
 assert.equal(JSON.stringify(S),before);
 assert(g.winner,g.error);assert.equal(g.turn,g.rounds.length);
 assert.equal(g.rounds.at(-1).vp,g.vp);assert.equal(g.rounds.at(-1).alert,g.alert);
 assert.equal(g.draws.some(x=>x[0]==='C00'),false);
 assert.deepEqual(g.draws.slice(0,16).map(x=>x[1]),[...Array(8).fill(R),...Array(8).fill(B)]);
 assert(g.rounds.every(r=>r.sites.length===39&&r.z.length===4));
 assert.equal(g.draft.length,4);
 assert(g.moves.every(x=>Number.isFinite(x[7])&&Number.isFinite(x[4])&&x[4]>=0));
 assert(g.alerts.every(x=>x[0]!==x[1]&&x[1]>=1&&x[1]<=5));
 assert(g.battles.every(b=>b.loss.length===2&&b.loss.every(x=>x>=0)&&b.support.flat().every(x=>land.includes(x[0]))));
 assert(g.coups.every(c=>c.after!==undefined));
 assert(g.coups.every(c=>c.A>c.D?(c.vp===0&&c.vpTo===null):((c.vp===0&&c.vpTo===null)||(c.vp===1&&c.vpTo===other(c.p)))));
 for(const m of g.moves){
  cards.add(m[0]);
  if(CARDS[m[0]].col===Y&&m[2]==='event')assert.notEqual(m[1],m[8]);
 }
 if(g.full)assert(log.length>20);else assert.equal(log,null);
 if(seed<=5){
  const repeat=simulateMatch(config,{seed,full:true});
  for(const k of ['rounds','moves','battles','coups','edits','alerts','winner','draws'])assert.deepEqual(g[k],repeat.game[k]);
 }
 combined+=g.moves.length;battles+=g.battles.length;coups+=g.coups.length;edits+=g.edits.length;alerts+=g.alerts.length;wins[g.winner]=(wins[g.winner]||0)+1;ends[g.reason]=(ends[g.reason]||0)+1
}
for(const mode of ['pair','solo','watch']){
 const o=normal(105,{R:1,B:1},mode);assert.equal(o.game.mode,mode);assert(o.game.full&&o.log.length>20)
}
console.log({total,combined,battles,coups,edits,alerts,cards:cards.size,wins,ends})
`)({},assert,Number(process.argv[2]||36));
