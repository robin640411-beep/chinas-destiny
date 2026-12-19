// 從下載檔重跑每個種子。略過的是每次新建的對局編號、批號和牆鐘時間。
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['cards','board','engine','actions','events','ai','match','sim-worker'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
const simulate=new Function('document',src+'\nreturn simulateMatch')({});
const file=process.argv[2]||'output/中國之命運_快速模擬_100局完整記錄.json';
const {games,validation}=JSON.parse(fs.readFileSync(file,'utf8'));
const n=Number(process.argv[3]||100);
assert.equal(games.length,n);
assert.deepEqual(validation,{expected:n,complete:n,issues:[]});
assert.equal(new Set(games.map(r=>r.game.id)).size,n);
const counts={games:0,R:0,B:0},reasons={};
function add(k,v){counts[k]=(counts[k]||0)+v}
function same(a,b,key){
 if(JSON.stringify(a)!==JSON.stringify(b))throw Error('第 '+(counts.games+1)+' 局 '+key+' 不符')
}
for(const {game:g,log,trace:t} of games){
 assert(g.full&&g.winner&&!g.partial&&!g.error);
 const copy=simulate({R:g.rating[0],B:g.rating[1]},{seed:g.seed,full:true});
 for(const k of Object.keys(copy.game))if(!['id','start','end'].includes(k))same(copy.game[k],g[k],k);
 same(copy.log,log,'log');
 for(const k of ['states','decisions','cards','events'])same(copy.trace[k],t[k],k);
 const last=t.states.at(-1);
 assert.equal(last.winner,g.winner);assert.equal(last.vp,g.vp);
 assert.equal(g.plays.length,t.cards.length);
 for(const d of t.decisions){
  const c=d.candidates[d.selected];
  assert(c&&d.reason&&t.states[d.before]&&t.states[d.after]);
  if(d.action.kind==='choose')assert.equal(d.action.index,d.selected);
  if(d.action.kind==='play'){
   assert.equal(d.action.id,c.id);
   assert(c.id==='C00'||t.states[d.before].hand[d.side].includes(c.id));
  }
  if(c.base!==undefined)assert.equal(c.score,Math.max(...d.candidates.filter(x=>!x.excluded).map(x=>x.score)));
  add('candidates',d.candidates.length)
 }
 for(const k of ['draws','plays','moves','battles','coups','scores','edits','alerts'])add(k,g[k].length);
 for(const k of ['decisions','states','events'])add(k,t[k].length);
 add('log',log.length);add(g.winner,1);add('games',1);
 reasons[g.reason]=(reasons[g.reason]||0)+1;
 if(counts.games%10===0)console.log('核對 '+counts.games+' / '+n)
}
console.log(JSON.stringify({counts,reasons},null,2))
