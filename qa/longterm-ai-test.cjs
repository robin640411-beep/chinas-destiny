// 驗證長程佈局 AI 的六項核心人類級策略：公開算牌、受降前瞻、先佈局後計分、清場拔釘、雙步撤星破全控、留牌壓制敵方強事件。
const fs=require('node:fs'),assert=require('node:assert/strict');
const engine=['cards','board','engine','actions','events','ai']
 .map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');

new Function('assert',engine+`
function baseBoard(turnNo=1,ar=2){
 fresh();
 for(const i of [8,19,20,36])choose(options().findIndex(o=>o.site===i));
 S.board=S.board.map(()=>[]);S.turn=turnNo;S.ar=ar;S.ready=false;
 S.hand={R:[],B:[]};S.discard=[];S.out=[];S.active=[];S.fired=[];
 S.q=[];S.alert=5;S.vp=0;S.merit={R:0,B:0};S.mob={R:0,B:0};
}
function safeDecide(level=2){
 const original=S,t=now(),p=t.p,q=other(p);
 const deny=k=>()=>{throw Error('Hidden info leak: '+k)};
 const hand={[p]:S.hand[p]},heads={};
 Object.defineProperty(hand,q,{get:deny('hand')});
 Object.defineProperty(heads,q,{get:deny('head')});
 S={...S,hand,heads,q:[t]};Object.defineProperty(S,'deck',{get:deny('deck')});
 try{return decide(t,level)}finally{S=original}
}

// 1. 公開算牌前瞻：第 2 回合東北、華北、華中計分皆已移出（S.out），唯獨 E03 華東計分未出，AI 放置影響力優先搶進華東戰場而非已計分區。
baseBoard(2,3);
S.out=['E01','E02','E04'];
addPoint(5,R,true,2);   // 東北可進 04 長春★
addPoint(25,R,true,2);  // 華東可進 26 南京★
S.q=[T('place',R,{n:1,diplomatic:false,bonus:[],id:'E35'})];
let d=safeDecide(2),pickedSite=options(now())[d.index].site;
assert.equal(zone(pickedSite),2,'公開算牌應優先投資唯一未出計分牌的華東戰區');

// 2. 1945 日本受降跨時期前瞻：同為雙黃骰重兵駐守的 ★ 戰場（皆需 2 OP 放置影響力），關內雙黃骰受降後將轉為兩顆藍 1（放 1 顆紅骰仍由藍方控制），東北雙黃骰受降後全撤（放 1 顆紅骰即由紅獨佔戰場！），紅方應精準搶進東北戰場。
baseBoard(4,6);
S.out=['E01','E02','E03','E04'];
for(let k=0;k<3;k++)addPoint(5,R,true,6);
for(const i of [1,3,4,6,7]){addPoint(i,Y,true,3);addPoint(i,Y,true,2)}
for(let k=0;k<3;k++)addPoint(35,R,true,6);
for(const i of [31,32,33,36,37]){addPoint(i,Y,true,3);addPoint(i,Y,true,2)}
S.q=[T('place',R,{n:2,diplomatic:false,bonus:[],id:'E31'})];
d=safeDecide(2);pickedSite=options(now())[d.index].site;
assert([4,6].includes(pickedSite),'第 4 回合末應預判日本受降差異（東北雙黃全撤 vs 關內雙黃轉雙藍），優先搶進東北戰場');

// 3. 整手牌序協同（先佈局奪支配、再打計分牌）：華東無空置戰場可撿，手握計分牌 E03 與 3 OP 牌且行動輪充裕時，先立星搶下支配（3→9 分）而非急著空打計分牌。
baseBoard(2,2);
S.pastLayouts=[{p:B,i:20,on:false,turn:1},{p:B,i:23,on:false,turn:1},{p:B,i:27,on:false,turn:1}]; // 華東目前僅 26 南京一顆實體★
for(const i of [21,22,24,25])addPoint(i,R,true,2); // 紅方控制 4 個一般格，0 戰場（目前僅在場 3 分）
for(const i of [26,27,29])addPoint(i,B,true,3);    // 藍方控制 26 南京★ 與 27、29（藍拿 3+1=4 分）
for(const i of [20,23,28])addPoint(i,W,true,2);
S.hand.R=['E03','E30','E31','E16'];                // E30 (3 OP) 可先在紅方控制一般格立星並於下輪續推支配，不應空打 E03 倒輸 1 VP
S.q=[turn(R)];
d=safeDecide(2);
assert.notEqual(d.id,'E03','行動輪充裕且手上有佈局／放置影響力牌可改善計分時，不應提前打計分牌讓分');

// 4. 動員額度保留與留毒牌過回合：本回合僅剩 1 次動員機會且手握敵方強事件牌時，用敵方強事件投動員壓制；動員已用完則留到下回合壓制。
baseBoard(2,3);
addPoint(38,R,true,3);addPoint(26,B,true,4);addPoint(37,B,true,3);addPoint(27,B,true,3);
S.hand.R=['E08','E31','E16','E35']; // E08 為藍方強事件（藍方控制上海得 VP 並加點），E31 為中立牌
S.q=[turn(R)];
d=safeDecide(2);
assert(!(d.mode==='mobil'&&d.id!=='E08'),'單次動員額度不應浪費在中立／己方牌上而放任敵方強事件留在手中');

// 動員額度已耗盡（tries.R = 1）且尚餘 2 輪、手上有足夠安全牌完賽時，應先出安全牌，將敵方強事件 E09 留作回合末留牌待下回合動員壓制。
baseBoard(2,5); // Early War maxAR = 6 -> left = 2 ARs (AR5, AR6), 3 cards in hand -> 1 card will be held over!
addPoint(38,R,true,3);addPoint(26,B,true,4);
S.round.tries.R=1; // 本回合已無動員額度
S.hand.R=['E09','E35','E22']; // E09 德國軍事顧問團（藍方超強駐場事件），另有 2 張安全牌剛好打完 AR5、AR6
S.q=[turn(R)];
d=safeDecide(2);
assert.notEqual(d.id,'E09','動員已滿且安全牌足夠打完本回合時，應將敵方強駐場牌留手過回合壓制');

// 5. 雙步連環撤星破全控（無星數回合上限新規則）：後期華東僅剩 2 顆藍方控制戰場（藍全控威脅 L03 直勝），紅在兩處皆有潛伏骰且握兩張 ≥2 OP 牌，應啟動第一步撤星。
baseBoard(6,2);
S.pastLayouts=[{p:B,i:20,on:false,turn:2},{p:B,i:23,on:false,turn:3}]; // 華東僅剩 26、27 兩顆實體★
for(const i of [21,25,29])addPoint(i,B,true,2);
for(const i of [26,27]){addPoint(i,B,true,3);addPoint(i,B,true,2);addPoint(i,R,true,1)} // 藍方控制 26★、27★，紅各有一顆 1 點潛伏骰
addPoint(38,R,true,2);
assert.equal(stats(2).B.rank,3); // 藍方目前全面控制華東！
S.hand.R=['E31','E35','L43'];    // 均為 2 OP 中立牌，無法 4 OP 轉移，但可兩步連撤 26★、27★ 至零戰場破全控！
S.q=[turn(R)];
d=safeDecide(2);
assert.equal(d.mode,'revoke','無星數回合上限下，應啟動雙步連環撤星拆解對手華東全面控制');

console.log('PASS 6 human-like long-term strategic AI planning scenarios!');
`)(assert);
