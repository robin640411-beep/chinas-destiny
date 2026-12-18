// 指定局面檢查出牌方式、誰決策、選點、取捨和最終盤面。禁止讀取未公開資訊。
const fs=require('node:fs'),assert=require('node:assert/strict');
const engine=['cards','board','engine','actions','events','ai'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert',engine+`
let seed=127,level=2,checks=0,trace=[];
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function scenario(p,id,units=[],remove=[],lead=0,extra=[]){
 fresh();for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
 S.board=S.board.map(()=>[]);S.hand={R:[],B:[]};S.hand[p]=[id,...extra];S.ready=false;
 S.q=[turn(p),msg(p,'end','')];S.ar=2;S.turn={E:1,M:3,L:5}[id[0]];S.vp=p===R?lead:-lead;
 for(const i of remove)S.pastLayouts.push({p,i,on:false,turn:1});
 for(const [i,c,n=1] of units)assert(addPoint(i,c,true,n));
 trace=[id,p];checks++
}
function decision(){
 const original=S,t=now(),p=t.p,deny=()=>{throw Error('AI 讀取隱藏資訊')};
 const hand={[p]:S.hand[p]},heads={};
 Object.defineProperty(hand,other(p),{get:deny});
 Object.defineProperty(heads,other(p),{get:deny});
 S={...S,hand,heads,q:[t]};Object.defineProperty(S,'deck',{get:deny});
 const before=JSON.stringify(original);let d;
 try{d=decide(t,level)}finally{S=original}
 assert.equal(JSON.stringify(S),before,'試算污染局面');
 trace.push([p,d.id||t.type,d.mode||options(t)[d.index]?.label||d.kind]);return d
}
function finish(){
 for(let k=0;k<50&&!S.winner&&now().label!=='end';k++)applyDecision(decision());
 assert(S.winner||now().label==='end');assert(validDiplomat(S));
 for(const i of land)assert(dice(i).length<=3&&dice(i).every(d=>d.n<=6&&d.n>0))
}
function playAI(mode){
 const d=decision();
 if(mode==='ops')assert.notEqual(d.mode,'event');else if(mode)assert.equal(d.mode,mode);
 applyDecision(d);finish()
}
function fire(){
 const p=current(),id=S.hand[p].shift();
 S.q=[playEvent(p,id),msg(p,'end','')];run();finish()
}
function runCases(){
 // 粵漢通車。把敵控延安移到藍方控制石家莊，避免把己控延安移到紅方控制格。
 scenario(B,'E37',[[19,R],[16,B],[5,B]]);playAI('event');
 assert(!star(19)&&star(16)&&power(16,B)===3&&!star(5));
 scenario(B,'E37',[[19,B],[16,B],[16,R],[16,R]]);playAI('ops');assert(!done('E37'));
 scenario(B,'E37',[[26,B]]);playAI('ops');assert(!done('E37'));
 // 農村包圍城市。拆骰後當場滿足第二處控制，拆掉藍方控制南京，而非只看其他可增援格。
 scenario(R,'E38',[[17,R],[15,R],[15,B],[22,R],[22,B],[24,R],[26,B]]);playAI('event');
 assert(control(22)===R&&count(22,R)===2&&!star(26)&&!star(22));
 scenario(R,'E38',[[37,R],[37,B],[37,B],[22,R]]);fire();
 assert(!star(37)&&star(24)&&power(24,R)===2&&stats(2).R.rank===2);
 // 租界已有戰場時事件無效。有空缺則考慮先保住己控上海，滿槽時由對手挑選要移除的骰。
 scenario(B,'M39',[[27,B,4]]);playAI('ops');assert(!done('M39'));
 scenario(B,'M39',[[27,B,4]],[27]);playAI('establish');assert(star(27)&&!has(27,Y)&&!done('M39'));
 scenario(B,'M39',[[27,B,5],[27,R,2],[27,W]],[27]);fire();
 assert(!has(27,B)&&has(27,R)&&has(27,W)&&power(27,Y)===3&&trace[2][0]===R);
 // 毀城拆軌。對方操控，拆掉出牌者的據點，兩次扣點後封鎖該戰區。只剩己軍時停手。
 scenario(R,'M40',[[25,Y],[23,B,3],[26,R,2]],[20]);fire();
 assert(star(23)&&!star(26)&&!has(26,R)&&power(26,Y)===2&&blockedField(26)&&trace[2][0]===B);
 scenario(R,'M40',[[27,B,2],[27,Y]]);fire();assert.equal(power(27,B),2);
 scenario(R,'M40',[[25,Y],[26,R,2],[22,R]]);playAI('choose');
 assert(done('M40')&&trace[3][0]===B&&trace.some(x=>x[0]===R&&x[1]==='menu'));
 // 關東軍。第三處可由增援溢位或戰場轉移取得，轉移會失分時則保留。
 scenario(B,'M41',[[2,Y],[4,Y],[6,Y,5],[6,B]],[],-19);fire();assert(S.winner===R&&control(6)===Y);
 scenario(R,'M41',[[2,Y],[4,Y],[6,Y],[6,R],[5,Y]],[],-19);fire();
 assert(S.winner===B&&star(5)&&!star(6));
 scenario(B,'M41',[[2,Y],[4,Y],[6,Y],[5,Y],[5,B]]);fire();
 assert(S.vp===1&&star(2)&&star(4)&&star(6)&&!star(5));
 scenario(B,'M41',[[2,Y],[4,Y],[6,Y],[27,B]],[],-19,['M34']);assert.equal(decision().id,'M34');
 // 重點進攻。增援能讓南京從爭奪變成藍方控制，才能清剿，再保護戰場。
 scenario(B,'L46',[[26,B,5],[26,R],[22,B]]);playAI('event');
 assert(af('L46')&&count(26,B)===2&&!has(26,R)&&protectedField(26,R));
 scenario(B,'L46',[[22,B],[23,B,6],[23,B,6],[23,B,6],[25,B]]);fire();assert([22,25].some(j=>star(j)&&protectedField(j,R)));
 scenario(B,'L46');playAI('ops');assert(!done('L46'));
 // 十大軍事原則。同時選擇最合適的來源和增援後可取得控制的目的地，避開保護。
 scenario(R,'L47',[[37,R],[37,B],[37,B],[26,R],[22,R,6],[22,B],[21,R]]);playAI('event');
 assert(af('L47')&&star(26)&&!star(37)&&star(22)&&control(22)===R&&redTransferBonus(22));
 assert.equal(layoutCost('shiftField',R),3);
 scenario(R,'L47',[[37,R],[37,B],[37,B],[26,R],[22,R]]);S.active=['L46'];fire();assert(star(37)&&!star(26)&&star(22));
 scenario(R,'L47',[[17,B],[19,B],[37,R],[22,R]]);playAI('ops');assert(!af('L47'));
 // 軍調部。第二處有利才撤，撤兩處也只得 1 VP，有機會直接得勝時優先拿分。
 const contested=[[26,R],[26,R],[26,B],[27,B],[27,B],[27,R],[20,B],[23,B]];
 scenario(R,'L48',contested);fire();
 // 藍方三處均為戰場。只撤上海會讓藍方得到支配分，寧可撤其他區的空格。
 assert(star(26)&&star(27)&&stats(2).B.rank===1&&S.vp===1);
 scenario(R,'L48',[...contested,[22,B]]);fire();
 assert(star(26)&&!star(27)&&S.vp===1);
 scenario(B,'L48',[[26,R],[26,R],[26,B],[27,R],[27,R],[27,B]]);playAI('event');
 assert(!star(26)&&!star(27)&&S.vp===-1);
 scenario(R,'L48',[[22,R,6],[22,B],[20,R],[23,R]],[26,27]);playAI('event');
 assert(star(22)&&control(22)===R&&S.vp===0);
 for(const a of sides){
  scenario(a,'L48',[[22,a,6],[22,other(a)],[20,a],[23,a]],[26,27],19,['L21']);
  playAI('event');assert.equal(S.winner,a)
 }
}
try{
 for(level of [2,1])for(let k=0;k<5;k++)runCases()
}catch(e){console.error({level,checks,trace,board:S.round.layout,log:S.log.slice(-3)});throw e}
console.log('PASS',checks,'expansion AI scenarios (standard and advanced, hidden information blocked)');
`)(assert);
