// 公開戰報不得保存未翻開的手牌、選牌清單或骰物件的可變參照。
{
 const prepare=(p=R)=>{
  fresh();S.board=S.board.map(()=>[]);S.ar=1;S.log=[];S.hand={R:[],B:[]};S.q=[turn(p),msg(p,'檢查點','')];
 };
 const history=()=>S.log.map(r=>r.msg).join('\n');
 const simulate=(i,vs,p=R)=>({...battle(p,[i],0),i,vs,a:[]});
 prepare();S.hand={R:['E17'],B:['E24']};S.ar=0;
 S.q=[T('headline',R),T('headline',B),T('resolve',R)];play(R,'E17','event');run();
 assert(!JSON.stringify(S.log).includes('E17'));play(B,'E24','event');run();
 assert.deepEqual(S.log[0].revealed,['E17','E24']);
 prepare();S.turn=6;S.hand.R=['L45'];S.hand.B=['L03','L16','L18'];play(R,'L45','event');run();
 assert(now().private);accept();
 for(const id of S.hand.B){assert(!JSON.stringify(S.log).includes(id));assert(!history().includes(cardName(id)))}
 prepare();S.turn=6;S.hand.B=['L05'];S.hand.R=['L16','L18'];S.q=[turn(B),msg(B,'檢查點','')];
 play(B,'L05','event');run();assert(now().private);accept();choose(0);
 for(const id of S.hand.R){assert(!JSON.stringify(S.log).includes(id));assert(!history().includes(cardName(id)))}
 prepare();S.hand.R=['E15'];addPoint(38,R);addPoint(39,B);play(R,'E15','place');run();
 choose(options().findIndex(o=>o.site===39));assert(history().includes('支付 2 Ops'));assert(history().includes('無人控制'));
 prepare();addPoint(19,R);addPoint(40,R);addPoint(41,R);play(R,'C00','place');run();
 choose(options().findIndex(o=>o.site===19));assert(history().includes('6 Ops'));assert(history().includes('莫斯科外援 1 點'));assert(history().includes('剩 5 Ops'));
 prepare();S.active=['E09'];addPoint(33,B,true,3);addPoint(33,R,true,2);
 fight(simulate(33,R,B),1,2);const f=S.log.find(r=>r.battle).battle;
 assert.equal(f.attack.mod,2);assert.equal(f.attack.total,6);assert.equal(f.defense.total,4);assert.match(f.modifiers[0],/E09/);
 const before=JSON.stringify(f);dice(33)[0].n=1;assert.equal(JSON.stringify(f),before);
 prepare();addPoint(31,R,true,3);addPoint(31,W,true,1);addPoint(31,B,true,1);addPoint(32,W,true,3);addPoint(32,B,true,2);
 fight(simulate(31,B),0,0);const b=S.log.find(r=>r.battle).battle;
 assert.equal(b.defense.local,'白1、藍1');assert.equal(b.defense.base,4);assert.equal(b.defense.support[0].dice,'藍2');assert.equal(b.attack.roll,0);
 prepare();S.active=['E18'];addPoint(31,R,true,3);addPoint(31,B,true,1);
 fight(simulate(31,B),0,2);assert(!S.log.some(r=>r.battle));choose(0);assert.match(history(),/重新擲骰/);
 assert.equal(S.log.filter(r=>r.battle).length,1);assert.equal(S.log.find(r=>r.battle).battle.defense.roll,2);
 prepare();S.hand.R=['E24'];play(R,'E24','choose');run();choose(1);
 assert.match(history(),/日軍事件由藍方決定/);assert.match(history(),/天津－濟南、濟南－徐州/);
 prepare();S.hand.R=['E08'];play(R,'E08','mobil');run();
 assert.match(history(),/壓制對手事件/);assert.match(history(),/d10 擲出/);assert(!S.log.some(r=>r.kind==='event'));
 prepare();for(let i=0;i<1200;i++)note('第 '+i+' 步');
 assert.equal(S.log.length,1200);assert.equal(S.log[0].msg,'第 0 步');
 console.log('戰報測試通過，含暗牌、外援、敵控成本、修正來源、藍白聯防、重擲與長局保留。')
}
