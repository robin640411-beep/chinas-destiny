// 正式規則第 4–7 頁。每例都經過引擎的實際會戰、政變或回合末流程。
{
 const stop=()=>msg(R,'檢查點','');
 const reset=(level=2,round=5)=>{
  fresh();S.hand={R:[],B:[]};S.board=S.board.map(()=>[]);S.turn=round;S.ar=1;S.alert=level;S.q=[stop()]
 };
 const resolveAll=()=>{
  run();
  for(let n=0;!S.winner&&now().label!=='檢查點';n++){
   assert(n<40);if(now().type==='message')accept();else choose(0)
  }
 };
 const clash=(i,a,d,x,y,vs=B,mod=0)=>{
  addPoint(i,R,true,a);addPoint(i,vs,true,d);
  fight({...battle(R,[i],0),i,vs,a:[],mod},x,y)
 };
 const cases=[
  // 地點、兩軍基礎戰力、兩顆 d10、警戒、雙方戰功。涵蓋兩倍、三倍與兩側邊界。
  [33,4,2,0,0,3,1,0],[33,2,4,0,0,3,0,1],[33,6,2,0,0,3,1,0],[33,2,6,0,0,3,0,1],
  [33,5,3,0,0,2,0,0],[33,3,5,0,0,2,0,0],[32,6,2,0,0,2,1,0],[32,2,4,0,0,2,0,1],
  [32,4,4,6,6,3,0,0],[32,4,4,5,6,2,0,0],[32,4,4,6,5,2,0,0],[33,4,4,6,6,3,0,0]
 ];
 for(const [i,a,d,x,y,level,r,b] of cases){
  reset();clash(i,a,d,x,y);assert.equal(S.alert,level);
  assert.equal(S.merit.R,r);assert.equal(S.merit.B,b);
  if(a+x>=10&&d+y>=10){assert.equal(S.q[1].n,2);assert.equal(S.q[2].n,2)}
  resolveAll();assert.equal(S.alert,level)
 }
 // 20:10 同時達到兩條件，戰力修正亦計入。單場一次，戰功封頂後仍可再升。
 reset();S.merit.R=5;clash(33,6,5,9,5,B,5);assert.equal(S.alert,3);assert.equal(S.merit.R,5);
 assert.equal(S.log.filter(l=>l.msg.includes('大局警戒')).length,1);
 resolveAll();clash(31,4,2,0,0);assert.equal(S.alert,4);
 reset(5);clash(33,4,2,0,0);assert.equal(S.alert,5);
 reset();clash(32,5,5,5,5,B,-1);assert.equal(S.alert,2);
 reset();S.active=['E17'];clash(38,6,2,0,0);assert.equal(S.alert,2);
 for(const c of [Y,W]){
  reset(2,c===Y?3:1);clash(33,2,4,0,0,c);assert.equal(S.alert,3);assert.equal(S.merit.B,0)
 }
 // 只在最終決定採用的骰值結算。讀取結果、分配傷亡不得再升級。
 reset();S.active=['E18'];clash(33,4,2,0,0);assert.equal(S.alert,2);assert.equal(now().type,'menu');
 choose(1);assert.equal(S.alert,3);S=JSON.parse(JSON.stringify(S));resolveAll();assert.equal(S.alert,3);
 // 2 → 3 → 4 → 5，各區即時解鎖。停火仍能放置影響力。
 reset();
 for(const i of [2,12,20]){addPoint(i,B);addPoint(i,R)}
 for(const i of [2,12,20]){
  assert(peace(i));assert(canPlace({p:R,n:1},i));
  assert.equal(battleSites(battle(R,[i],0)).length,0);assert.equal(coupPairs(coup(R,[i],0)).length,0);
  S.board[33]=[];clash(33,6,1,0,0);resolveAll();assert(!peace(i));
  assert.equal(battleSites(battle(R,[i],0)).length,1);assert.equal(coupPairs(coup(R,[i],0)).length,1)
 }
 // 回合末不依總戰功或雙方是否同時有戰功升級。
 for(let r=0;r<=5;r++)for(let b=0;b<=5;b++){
  reset(4);S.merit={R:r,B:b};finishRound();
  assert.equal(S.alert,r+b?4:3);assert.equal(S.vp,r-b);assert.equal(S.merit.R+S.merit.B,0)
 }
 reset(2);clash(32,4,4,6,6);resolveAll();assert.equal(S.alert,3);
 finishRound();assert.equal(S.alert,2);assert(!S.winner);
 // 所有時期，包括第七回合末。外交牌只在 0 VP 決勝，不加額外 VP。
 for(let round=1;round<=7;round++)for(let owner of sides)for(let n of [-1,0,1]){
  reset(2,round);S.diplomat=owner;S.vp=n;finishRound();
  assert.equal(S.winner,n===0?owner:n>0?R:B);assert.equal(S.vp,n);
  assert.equal(S.alert,1);assert.equal(S.reason,'全面和平停戰');assert(!S.finalLedger);assert(!S.q.length)
 }
 const saveRandom=Math.random;
 try{
  Math.random=()=>0;
  for(let i of [33,32,40])for(let a of [1,2]){
   reset();S.diplomat=B;addPoint(i,R,true,a);addPoint(i,B,true,1);
   const task=coup(R,[i],0);next(task);
   choose(0);assert.equal(now().text.includes('立即和平終局'),i===33);choose(0);
   assert.equal(control(i),a>1?R:B);assert.equal(S.vp,a>1?0:-1);
   assert.equal(S.alert,i===33?(a>1?1:3):2);assert.equal(S.winner,i===33&&a>1?B:null);
   if(S.winner)assert.equal(S.q.length,0)
  }
  reset(5);addPoint(33,R,true,1);addPoint(33,B,true,1);
  next(coup(R,[33],0));choose(0);choose(0);assert.equal(S.alert,5);assert.equal(S.vp,-1);assert(!S.winner)
 }finally{Math.random=saveRandom}
 // 事件明定警戒下限者優先於通則。
 for(let id of ['L14','L36']){reset();next(playEvent(B,id));resolveAll();assert.equal(S.alert,2);assert(!S.winner)}
 console.log('警戒測試通過，含 12 組會戰、36 種戰功組合、42 種和平結局與 6 種政變。')
}
