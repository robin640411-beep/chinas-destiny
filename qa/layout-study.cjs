// 以相同開局種子做離線抽樣，不寫入玩家的勝率。
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=process.argv[2]||'destiny/dist',n=Number(process.argv[3]||200);
const scripts=['cards','board','engine','actions','events','ai','sim-worker']
 .map(k=>fs.readFileSync(root+'/'+k+'.js','utf8')).join('\n');
new Function('document','assert','n',scripts+`
const sampled={n,red:0,blue:0,build:0,remove:0,shift:0,cross:0,used:0,zero:0,one:0,turns:0,ends:{},replies:0,carry:0,multi:0,relocated:0};
const apply=applyField;
let lowest,last,uses,carry,multi,relocated;
applyField=(t,i)=>{
 const draft=t.type==='draft',z=zone(i);
 if(!draft){
  if(S.round.layout.some(f=>f.i===i&&f.p!==t.p))sampled.replies++;
  if(S.round.layout.some(f=>f.p===t.p))multi=true;
  if(S.round.layout.some(f=>zone(f.i)===z&&f.i!==i&&f.on!==(t.mode==='establish')))relocated=true;
  if(t.mode==='shiftField'){
   sampled.shift++;if(zone(t.from)!==z)sampled.cross++
  }else sampled[t.mode==='establish'?'build':'remove']++;
  uses++;
 }
 apply(t,i);
 if(!draft)lowest=Math.min(lowest,area(z).filter(star).length,t.from?area(zone(t.from)).filter(star).length:Infinity);
};
const advance=startRound;
startRound=()=>{
 advance();
 if(S.turn>1&&land.some(i=>star(i)!==initialStar(i)))carry=true;
};
const finish=win;
win=(p,reason)=>{
 if(!S.winner){
  last=reason;sampled.turns+=S.turn;
  assert(validFields(S));assert(S.fields.length===4)
 }
 finish(p,reason)
};
for(let i=0;i<n;i++){
 let seed=2026121601+i;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 lowest=4;uses=0;carry=multi=relocated=false;
 const w=simulateMatch({R:1,B:1});
 sampled[w===R?'red':'blue']++;
 if(uses)sampled.used++;
 if(carry)sampled.carry++;
 if(multi)sampled.multi++;
 if(relocated)sampled.relocated++;
 if(lowest===0)sampled.zero++;
 if(lowest<=1)sampled.one++;
 sampled.ends[last]=(sampled.ends[last]||0)+1
}
console.log(JSON.stringify(sampled))
`)({},assert,n);
