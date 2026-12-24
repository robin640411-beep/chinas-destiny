let seed=31129; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let ends={},modes={},seen={},wins={},busiest=0,steps=0;
function checkStep(level){
 const t=now(),p=t.p,q=other(p);
 const original=S;
 const secret=k=>()=>{throw Error('隱藏資訊 '+k)};
 const hand={[p]:S.hand[p]},heads={};
 Object.defineProperty(hand,q,{get:secret('hand')});
 if(privilege(p,4))heads[q]=S.heads[q];else Object.defineProperty(heads,q,{get:secret('head')});
 S={...S,hand,heads,q:[t]};Object.defineProperty(S,'deck',{get:secret('deck')});
 let d;
 try{d=decide(t,level)}finally{S=original}
 seen[t.type]=(seen[t.type]||0)+1;
 if(d.kind==='play'){
  assert(legalHand(t).includes(d.id));
  if(t.type==='turn'){
   if(d.mode==='choose')assert(mustEvent(p,d.id)&&S.force[p]!==d.id&&!S.round.stuck[p]);
   else assert(legalModes(p,d.id).includes(d.mode));
  }
  modes[d.mode]=(modes[d.mode]||0)+1;
 }
 applyDecision(d);
 for(let i of all)assert(dice(i).length<=3&&dice(i).every(d=>d.n>0&&d.n<=6));
 steps++;
}
for(let g=0;g<totalGames;g++){
 fresh();S.ai={side:g%2?R:B,level:2};let n=0;
 try{
  while(!S.winner&&n++<1200)checkStep(current()===R?g%3:Math.floor(g/3)%3);
  assert(S.winner);
  busiest=Math.max(busiest,n);
  ends[S.reason]=(ends[S.reason]||0)+1;
  wins[S.winner]=(wins[S.winner]||0)+1
 }catch(e){console.error(g,n,S.turn,S.ar,now(),S.log.slice(-5));throw e}
}
console.log({totalGames,wins,ends,modes,seen,busiest,steps});
// 給每張事件一個初始版圖和一個加強部署的盤面，兩方各發動一次。
let exercises=0;
for(const id of Object.keys(CARDS).filter(id=>id!=='C00'))for(const p of sides)for(let test=0;test<2;test++){
 fresh();S.turn=(id[0]==='E'?1:id[0]==='M'?3:5)+test;S.ar=2;
 S.hand[p]=['E11','E14','E22','E28','M13','E29','E01'];
 S.hand[other(p)]=['E06','E08','E16','M24','L31','L29','M20'];
 S.discard=['E05','E13','E32','M16','L22','M23'];
 if(test){
  S.alert=id==='L35'?2:5;
  for(const i of land){
   if(room(i)&&!has(i,R)&&pool(R)>0)addPoint(i,R,true,3);
   if(i%2===0&&room(i)&&!has(i,B)&&pool(B)>0)addPoint(i,B,true,2)
  }
 }
 S.q=[playEvent(p,id),msg(R,'complete','')];let n=0;
 try{
  run();while(!S.winner&&now().label!=='complete'&&n++<200)checkStep(test?2:1);
  assert(n<200);exercises++
 }catch(e){console.error('event',id,p,test,n,now());throw e}
}
console.log({exercises,steps});
// 計分、動員特權、停戰與戰區控制的指定局面。
function setTurn(p,ids,turnNo=1,ar=1){
 fresh();for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));S.ar=ar;S.turn=turnNo;S.hand[p]=ids;S.q=[turn(p),msg(R,'complete','')];S.ready=false;
 return ()=>decide(now(),2)
}
for(let p of sides){
 let chooseTurn=setTurn(p,['E01','E33','E31'],1,6);
 assert.equal(chooseTurn().id,'E01');
 chooseTurn=setTurn(p,['L35','L20','L24'],5,1);S.alert=2;S.vp=p===R?7:-7;
 assert.equal(chooseTurn().id,'L35');assert.equal(chooseTurn().mode,'event');
 S.vp=-S.vp;assert.notEqual(chooseTurn().mode+chooseTurn().id,'eventL35');
 chooseTurn=setTurn(p,['E33','E30']);S.alert=2;S.vp=p===R?1:-1;S.board[33]=[];
 addPoint(33,p,true,2);addPoint(33,other(p),true,4);
 assert.equal(chooseTurn().mode,'coup');
 S.vp=-S.vp;assert.notEqual(chooseTurn().mode,'coup');
 chooseTurn=setTurn(p,['L03','L34','L42'],6);
 for(const i of [20,23,26,27]){S.board[i]=[];addPoint(i,p,true)}
 assert.equal(chooseTurn().id,'L03');
 applyDecision(chooseTurn());assert.equal(S.winner,p);
 setTurn(p,['E29','E30']);S.q=[T('extra',p),msg(R,'complete','')];checkStep(2);
 assert.equal(current(),p);assert.equal(now().type,'turn');
 setTurn(p,['E30','E31']);S.q=[T('headline',p),msg(R,'complete','')];S.mob[p]=4;S.heads[other(p)]='E18';
 checkStep(2);assert(S.heads[p]);
 setTurn(p,['E32']);S.q=[T('transfer',p,{i:p===R?38:26,sites:[3,4],n:2}),msg(R,'complete','')];
 while(now().label!=='complete')checkStep(1);
 assert(has(3,p)||has(4,p))
}
setTurn(B,['M17','M19']);S.q=[T('headline',B),msg(R,'complete','')];S.heads={R:'E30'};S.hand.B=['E13','E25'];S.mob.B=4;checkStep(2);assert.equal(S.heads.B,'E13');
setTurn(R,['M17','M19'],3);S.q=[playEvent(B,'M19'),turn(R),msg(R,'complete','')];run();assert.equal(now().type,'menu');checkStep(2);assert.equal(now().type,'message');
setTurn(R,['E31']);S.q=[coup(R,[40],4),msg(R,'complete','')];addPoint(40,B,true);checkStep(2);checkStep(2);assert.equal(now().type,'message');
for(let p of sides){
 setTurn(p,['E31','E32','E27','E01'],1,6);
 assert.deepEqual(legalHand(now()),['E01']);
 assert.equal(decide(now(),2).id,'E01');
 let pick=setTurn(p,['E31','E32','E27','E01'],1,5);
 S.vp=p===R?19:-19;
 checkStep(2);while(!S.winner&&now().label!=='complete')checkStep(2);assert.equal(S.winner,p);
 setTurn(p,[]);S.diplomat=p;S.ready=true;
 checkStep(2);while(!S.winner&&now().label!=='complete')checkStep(2);
 assert.equal(S.diplomat,other(p));assert(!S.ready);
 setTurn(p,['E16']);S.ai={side:p,level:2};
 S.q=[msg(p,'檢視手牌','',{cards:['E01','E33','E12'],private:true}),msg(R,'complete','')];checkStep(2);
 assert.deepEqual(S.ai.intel.scores,['E01'])
}
console.log('AI targeted tests passed');
