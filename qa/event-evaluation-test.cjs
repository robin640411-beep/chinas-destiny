'use strict';
// 從原版雙進階 AI、種子 62、第六回合 AR1 紅方出牌前取得。
// 僅移除戰報和統計，保留完整盤面、雙方手牌、牌序及當時亂數狀態。
// 盤面每顆骰用「顏色點數／編號」表示，方便比對增援來源。
const assert=require('node:assert/strict'),fs=require('node:fs');
const seed62={
  version:1,
  expansion:8,
  fields:[{"p":"R","i":36},{"p":"B","i":29},{"p":"R","i":10},{"p":"B","i":8}],
  pastLayouts:[{"p":"R","i":19,"on":true,"turn":1},{"p":"B","i":16,"on":true,"turn":1},{"p":"R","i":35,"on":true,"turn":2},{"p":"R","i":36,"on":false,"turn":2},{"p":"B","i":34,"on":true,"turn":2},{"p":"R","i":34,"on":false,"turn":2},{"p":"R","i":31,"on":false,"turn":3},{"p":"R","i":3,"on":true,"turn":4},{"p":"B","i":32,"on":true,"turn":4},{"p":"B","i":1,"on":true,"turn":5}],
  turn:6,
  ar:1,
  board:[
    '', 'B1/43', 'B1/32 B1/38', 'R1/29 B1/76', 'R1/42 B1/55', 'B1/95',
    'B1/86 R1/92', 'B1/60', 'R1/28 R1/74', 'B1/87', 'R1/25 R2/59 B1/81', 'R1/65',
    'R1/33', 'B1/57 R1/90', 'R1/10', 'R1/31', 'B2/45 B1/66 R1/91', 'B1/56',
    'W3/3 R2/69 B5/73', 'R1/26 B1/77', 'B2/4', '', '', 'R1/41 B1/89',
    'R1/62', 'B1/13', 'B1/82', 'B1/83', 'B1/35', 'B3/16',
    'B3/84 B2/85', 'W2/5 R1/46 B1/94', 'R1/72', 'R1/37 R2/52 R1/63', 'B1/36 R1/39', 'R1/20',
    'R5/21 B1/34 R1/67', 'R2/78', 'R6/22 R6/61 R3/93', 'R1/23 R3/64', 'R2/24', 'B2/18'
  ].map(cell=>cell?cell.split(' ').map(d=>({c:d[0],n:Number(d[1]),uid:Number(d.slice(3))})):[]),
  vp:8,
  alert:5,
  merit:{"R":0,"B":1},
  mob:{"R":1,"B":5},
  hand:{"R":["M13","L06","L48","L33","L34","L20","M18","L15","M25"],"B":["L23","L18","L07","L22","L04","L26","L24","L10","L28"]},
  deck:["M05","L13","L46","L39","L16","L01","L44","L45","L05","M24","L32","L36","M04","L02","L41","L08","L03","L35","L25","L09","L30","L42","L14","L21","M28","L38","M34","M08","L19","M20","L11","E22"],
  discard:["E31","E13","E10","E38","E33","E08","E11","E15","E37","E19","E18","E36","E24","E12","E28","E35","M06","M19","M33","E16","E32","M22","E34","M38","M31","M30","M39","M35","M12","E30","M29","E07","M32","E20","M36","M37","E06","M21","M01","M26","M27","M16","M10","E21","M09","L40","M40","L43","M14","L12"],
  out:["E02","E05","E29","E25","E03","E14","E26","E01","E04","M15","M11","E23","M23","M41","M07","M03","M02","M17","E27","L37","L31","L17"],
  active:["E17","L29","E09","L27","L47"],
  fired:["E13","E02","E05","E29","E25","E17","E03","E14","E27","E26","E28","E01","E04","M15","M33","M11","E34","M38","M30","E23","M12","M17","M23","M41","M07","M03","M21","M02","L29","L37","M14","L31","E09","L27","L17","L47"],
  diplomat:"B",
  ready:true,
  log:[],
  q:[{"type":"turn","p":"R"},{"type":"turn","p":"B"},{"type":"advanceAR","p":"R"}],
  heads:{"R":"L47","B":"L17"},
  uid:95,
  winner:null,
  force:{},
  round:{"layout":[{"p":"R","i":36,"on":true,"event":"L47","from":16}],"cuts":[],"tries":{"R":0,"B":0},"extra":{},"penalty":{},"noPlace":{"R":[],"B":[]},"noBattle":{"R":[],"B":[]},"stuck":{},"seen":[],"m31Paid":false,"german":true},
  moved:[],
  match:{"seed":62,"rng":2850966203},
  ai:{"side":"R","level":2},
  last:"L47"
};

const code=['cards','board','engine','actions','events','ai','match']
 .map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
// 只向記憶體中的 decide 加入兩個觀察點，用於取得個別事件原始分數及出牌時的候選分數。
function expose(src,anchor,probe){
 assert.equal(src.split(anchor).length,2,'找不到唯一的觀察點 '+anchor);
 return src.replace(anchor,probe+'\n '+anchor);
}
const instrumented=expose(
 expose(code,"if(t.type==='message'||t.type==='setup'&&!t.n)","if(t.probe)return eventValue(t.probe,t.type==='headline');"),
 'const chosen=actions[best(actions,a=>a.v)];','if(t.scores)return actions;'
);

function tests(){
 const value=(id,level=2)=>decide({...now(),probe:id},level);
 function setup(p,ids){
  fresh(1712);
  for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
  S.board=S.board.map(()=>[]);S.turn=6;S.ar=1;S.ready=false;
  S.hand={R:[],B:[]};S.hand[p]=ids;S.ai={side:p,level:2};
  S.q=[turn(p),msg(p,'STOP','')];
 }
 function putDice(i,p,...counts){for(const n of counts)assert(addPoint(i,p,true,n))}
 function expectWin(id,p){
  const d=decide(now(),2);
  assert.equal(d.id,id,'未選擇 '+id);
  assert.equal(d.mode,'event',id+' 未發動必勝事件');
  applyDecision(d);
  for(let i=0;!S.winner&&now().label!=='STOP';i++){
   assert(i<100,'事件未能結算');
   S.ai={side:current(),level:2};applyDecision(decide(now(),2))
  }
  assert.equal(S.winner,p,id+' 未達成勝利');assert.equal(Math.abs(S.vp),20)
 }
 S=structuredClone(seed62);Match.begin(62);S.match.rng=seed62.match.rng;
 const original=decide(now(),2);
 assert.equal(original.id,'L33');assert.equal(original.mode,'event');
 // 只改紅方領先幅度。沿用原快照決策，避免要求新版走完相同的前五回合。
 S=structuredClone(seed62);
 Match.begin(62);S.match.rng=seed62.match.rng;S.vp=18;
 expectWin('L33',R);
 const attack=S.match.battles.at(-1);
 assert([23,25,33].includes(attack.i));
 assert(attack.power[0]+attack.mod[0]>=2*(attack.power[1]+9),'淮海事件應選必勝目標');

 // 延安同格藍2、紅1，兩處支援各12。增援後最低 30 對最高 10，保證戰後控制。
 setup(B,['L10','L19']);S.vp=-18;
 for(const i of [31,18])putDice(i,B,6,6);
 putDice(19,B,2);putDice(19,R,1);
 expectWin('L10',B);assert.equal(control(19),B);
 setup(B,['L11','L12']);S.vp=-19;putDice(29,B,2);expectWin('L11',B);
 // L17 主動撕毀雙十協定會先給紅方 2 VP。
 setup(B,['L17']);S.vp=18;S.active=['L36'];putDice(31,B,4);putDice(19,R,2);
 assert.notEqual(decide(now(),2).mode,'event','不得主動送給對方立即勝利');

 // 有一般行動可選時，沒有合法效果的牌應改用點數。
 for(const [p,id,i] of [[R,'L22',36],[B,'L10',26]]){
  setup(p,[id]);putDice(i,p,3);
  assert(legalModes(p,id).includes('event'));
  assert.notEqual(decide(now(),2).mode,'event',id+' 沒有可執行的目標')
 }
 // 有合法目標但影響力懸殊，額外增援也無法改變控制時，保留點數用途。
 setup(R,['L33']);S.turn=7;S.ar=2;putDice(23,B,6,6,6);
 for(const i of land)if(i!==23)putDice(i,R,1);
 assert.notEqual(decide(now(),2).mode,'event');
 setup(B,['L10']);putDice(19,R,6,6,6);putDice(18,B,1);
 for(const i of near[19])if(i!==18)putDice(i,R,6);
 assert.notEqual(decide(now(),2).mode,'event');
 // L28 禁放置影響力且扣藍方 VP，沒有補抽牌。持有計分牌的倒數第二輪不得誤扣。
 setup(R,['L01','L28']);S.ar=7;putDice(36,R,2);
 for(const difficulty of [1,2]){
  const action=decide({...now(),scores:true},difficulty).find(a=>a.id==='L28'&&a.mode==='event');
  assert(action);assert.equal(action.v,value('L28',difficulty))
 }
 // 取消長江防線、土地法持續效益。
 setup(R,['L34']);putDice(26,B,2);putDice(25,R,4);putDice(36,R,4);
 const normal=value('L34');S.active=['L15'];
 assert(value('L34')>normal,'L34 應將解除 L15 列入比較');
 setup(R,['L27']);putDice(22,R,4);putDice(24,R,3);putDice(25,R,1);
 S.turn=5;const early=value('L27');S.turn=7;S.ar=8;
 assert(early>value('L27'),'L27 應依剩餘行動估算後續收益');

 // 不允許估值階段碰隱藏資料、抽牌、擲骰或寫入真實盤面。最後選擇的微幅隨機值除外。
 for(const p of sides){
  S=structuredClone(seed62);S.ai={side:p,level:2};S.mob={R:0,B:0};S.q=[turn(p)];
  S.hand[p]=['L05','L10','L13','L20','L24','L28','L33','L34','L40'];
  const q=other(p),fail=k=>()=>{throw Error('試算讀取 '+k)};
  for(const [obj,k] of [[S.hand,q],[S.heads,q],[S,'deck'],[S.match,'rng']]){
   Object.defineProperty(obj,k,{enumerable:false,get:fail(k)})
  }
  const initial=S,before=JSON.stringify(S),random=Match.random,native=Math.random;
  try{
   Match.random=fail('遊戲亂數');Math.random=fail('Math.random');
   for(const id of [...deck('E'),...deck('M'),...deck('L')]){
    if(scoring(id))continue;
    assert(Number.isFinite(value(id)),p+' '+id+' 評估值無效');
    assert.equal(S,initial);assert.equal(JSON.stringify(S),before,id+' 改寫了盤面')
   }
   Match.random=()=>.5;
   assert.equal(decide(now(),2).kind,'play');
   assert.equal(S,initial);assert.equal(JSON.stringify(S),before)
  }finally{Match.random=random;Math.random=native}
 }
 console.log('PASS 第 62 局、雙方必勝、無效事件、L28、持續與取消效果、隱藏資訊、亂數及盤面隔離。')
}
new Function('assert','seed62',instrumented+'\n('+tests.toString()+')()')(assert,seed62);
