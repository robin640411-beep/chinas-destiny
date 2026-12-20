const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['cards','board','engine','actions','events','ai','match'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert',code+`
{
 const seeded=Match.random;
 function setup(p=R,i=32,target=other(p),offense=1,defense=1){
  Match.random=seeded;fresh(1712);
  S.board=S.board.map(()=>[]);S.turn=1;S.alert=3;S.ar=1;
  S.hand={R:[],B:[]};S.q=[msg(p,'end','')];
  addPoint(i,p,true,offense);addPoint(i,target,true,defense);
  Match.random=()=>0
 }
 function confirm(t,check=/失敗（含平手）/){
  next(t);choose(0);assert.match(now().text,check);choose(0)
 }
 let countCases=0;
 for(const p of sides)for(const i of [32,33,40,41])for(const target of i>39?[other(p)]:p===B?[R,Y]:[B,W,Y])
 for(const safe of [false,true])for(const diff of [-1,0,1]){
  const ops=i>39?4:0;
  setup(p,i,target,2+diff,2+ops);confirm(coup(p,[i],ops,{safe}));
  const c=S.match.coups[0],failed=diff<=0,extra=i===33&&target!==W;
  assert.equal(c.A-c.D,diff);
  assert.equal(c.vp,0);assert.equal(c.vpTo,null);
  assert.equal(S.vp,0);
  assert.equal(S.alert,extra?(failed?3:2):3);
  assert.equal(of(i,p).length,failed?+safe:2);
  assert.equal(c.after,control(i));
  assert.doesNotMatch(now().text,/獲得 \\+1 VP/);
  if(diff===0)assert(now().text.includes('平手算失敗'));
  accept();assert.equal(now().label,'end');assert.equal(S.match.coups.length,1);
  countCases++
 }
 // 停戰區 ★ 戰場政變：成功警戒 +1，失敗（含平手）對手 +1 VP；白骰無額外影響。
 for(const p of sides){
  const s=p===R?-1:1;
  setup(p,26,other(p),1,2);S.alert=4;S.vp=19*s;
  confirm(coup(p,[26],0),/對手獲得 \\+1 VP/);
  assert.equal(S.winner,other(p));assert.equal(S.vp,20*s);assert.equal(S.alert,4);
  assert.equal(S.match.coups[0].vp,1);assert.equal(S.match.coups[0].vpTo,other(p));
  setup(p,26,other(p),3,2);S.alert=4;
  confirm(coup(p,[26],0),/4 → 5/);
  assert(!S.winner);assert.equal(S.vp,0);assert.equal(S.alert,5);
  setup(p,33);S.alert=2;S.vp=19*s;
  confirm(coup(p,[33],0));
  assert(!S.winner);assert.equal(S.vp,19*s);assert.equal(S.alert,2);
  assert(!has(33,p));assert.equal(S.match.coups[0].after,other(p));
  setup(p);S.active=['M31'];S.vp=18*s;
  confirm(coup(p,[32],0),/先扣 1 VP/);
  assert.equal(S.vp,19*s);assert(!S.winner);assert.equal(S.match.coups.length,1);
  setup(p);S.active=['M31'];S.vp=19*s;
  confirm(coup(p,[32],0),/不再擲骰/);
  assert.equal(S.vp,20*s);assert.equal(S.match.coups.length,0);assert(has(32,p));
  setup(p);S.active=['M31'];S.round.m31Paid=true;
  confirm(coup(p,[32],0));assert.equal(S.vp,0);
  setup(p,26,W,1,2);if(p===R){S.alert=4;confirm(coup(R,[26],0),/白骰/);assert.equal(S.vp,0);assert.equal(S.alert,4);assert.equal(S.match.coups[0].vp,0);}
  setup(p,32,other(p),2,6);S.vp=19*s;
  next(coup(p,[32],2,{optional:true,safe:true}));
  for(const level of [0,1,2])assert.equal(decide(now(),level).index,0,"事件保護且失敗不送分，可安全嘗試");
  choose(1);assert.equal(S.vp,19*s);assert.equal(S.match.coups.length,0);
  setup(p,32,other(p),1,2);next(coup(p,[32],0));choose(0);choose(1);
  assert.equal(S.vp,0);assert.equal(S.match.coups.length,0)
 }
 // 實際事件分支，未放置黃骰時僅能選特務策反。
 setup(B,32,R,1,3);next(playEvent(B,'M13'));run();
 while(now().type==='menu')choose(0);
 assert.equal(now().type,'coup');assert(now().safe);choose(0);choose(0);
 assert.equal(S.vp,0);assert(has(32,B));assert(now().text.includes('保留發動骰'));
 const old={...S.match,ai:'長程佈局 v2',rules:'128・永久佈局（政變雙向警戒）',coups:[{A:1,D:1}]};
 S.match=structuredClone(old);Match.resume();Match.resume();
 assert.match(S.match.rules,/跨版續局/);assert(S.match.partial);assert.deepEqual(S.match.coups,old.coups);
 console.log(countCases+' 種政變結果通過，另驗證 20 VP、統一戰線、事件保護、AI 安全嘗試、重選與跨版續局。')
}
`)(assert);
