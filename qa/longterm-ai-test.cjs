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

// 2. 1945 日本受降跨時期前瞻（平衡修訂版：東北有黃格各放紅 1、關內有黃格各放藍 1）：東北不放紅也自動得紅 1，關內不卡位將白送藍控；紅方應優先搶進關內 ★ 戰場（西安／鄭州／武漢）阻止藍方受降獨佔！
baseBoard(4,6);
S.out=['E01','E02','E03','E04'];
for(let k=0;k<3;k++)addPoint(5,R,true,6);
for(const i of [1,3,4,6,7]){addPoint(i,Y,true,3);addPoint(i,Y,true,2)}
for(let k=0;k<3;k++)addPoint(35,R,true,6);
for(const i of [31,32,33,36,37]){addPoint(i,Y,true,3);addPoint(i,Y,true,2)}
S.q=[T('place',R,{n:2,diplomatic:false,bonus:[],id:'E31'})];
d=safeDecide(2);pickedSite=options(now())[d.index].site;
assert([31,33,36,37].includes(pickedSite),'第 4 回合末應預判日本受降差異（東北自動放紅 1 vs 關內放藍 1），優先卡位關內戰場阻止藍方白拿控制權');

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

// 6. 動態盤面浮動評分：同為 E35《整編與擴軍》（拆骰 2 次）與 E11《蔣桂戰爭・削藩》，隨盤面有無關鍵奪控目標而動態切換行動或事件。
baseBoard(2,2);
addPoint(38,R,true,1); // 僅 1 點孤骰無可拆分，E35 事件價值應浮動歸零改用點數
S.hand.R=['E35'];S.q=[turn(R)];
d=safeDecide(2);
assert.notEqual(d.mode,'event','無可拆骰奪控目標時，E35 事件分數應浮動下降並改用點數');

baseBoard(2,2);
addPoint(13,W,true,2);addPoint(13,R,true,4); // 北平★ 拆為 2+2 即由紅方奪控
addPoint(14,W,true,2);addPoint(14,R,true,4); // 天津★ 拆為 2+2 即由紅方奪控並跨入華北支配
S.hand.R=['E35'];S.q=[turn(R)];
d=safeDecide(2);
assert.equal(d.mode,'event','拆骰可連奪兩處戰場並跨越支配門檻時，E35 事件分數應大幅浮動上升並發動事件');

baseBoard(1,3);
addPoint(6,W,true,4);addPoint(14,Y,true,2);addPoint(26,B,true,3); // 天津由日軍控制阻斷鐵路，東北白骰與藍方不相鄰亦無鐵路可通，E11 事件應浮動歸零
S.hand.B=['E11'];S.q=[turn(B)];
d=safeDecide(2);
assert.notEqual(d.mode,'event','無相鄰或鐵路可達白骰時，E11 事件分數應浮動為 0 並改用點數');

baseBoard(1,3);
addPoint(33,B,true,3);addPoint(33,B,true,2); // 藍方控制鄭州★（鐵路直通太原★）
addPoint(18,W,true,5);                       // 太原★ 有高點數白骰可收編奪控
S.hand.B=['E11'];S.q=[turn(B)];
d=safeDecide(2);
assert.equal(d.mode,'event','鄰接高價值戰場白骰時，E11 事件分數應動態浮動上升並發動事件');

// 7. 國運與大局警戒浮動評分：同為 L36《雙十協定》，領先逼近停戰時主動發動護航，落後急需反攻時改用點數避免自縛手腳。
baseBoard(5,3);
S.vp=7;S.alert=3;S.merit={R:0,B:0};
addPoint(19,R,true,3);addPoint(26,B,true,3);
S.hand.R=['L36'];S.q=[turn(R)];
d=safeDecide(2);
assert.equal(d.mode,'event','國運領先且警戒 3 無戰功時，L36 應高分發動事件壓低警戒至 2 並建立停戰護盾');

baseBoard(5,3);
S.vp=-7;S.alert=3;S.merit={R:0,B:0};
addPoint(20,R,true,6);addPoint(23,B,true,2); // 紅方落後且在徐州／蚌埠具備優勢反攻條件
S.hand.R=['L36'];S.q=[turn(R)];
d=safeDecide(2);
assert.notEqual(d.mode,'event','國運落後急需主動開戰破局時，L36 事件分數應浮動轉負並改用點數行動');

// 8. 出牌順序二步前瞻（前置開鎖 E08 → E10）：藍方控制上海但尚未控制武漢，手握 E08《江浙財閥》與 E10《五次圍剿》，先發動 E08 事件才能解鎖下一手 E10 駐場封鎖。
baseBoard(1,1);
addPoint(27,B,true,3);addPoint(26,B,true,2);addPoint(38,R,true,3);addPoint(36,R,true,2);
S.hand.B=['E10','E08'];S.q=[turn(B)];
d=safeDecide(2);
assert.equal(d.id,'E08','手握前置連鎖牌 E08 與 E10 時，應先出 E08 解鎖 E10');
assert.equal(d.mode,'event','應以事件方式發動 E08 以滿足 E10 前置條件');

// 9. 出牌順序二步前瞻（外交開鎖 C00 dplace → L22）：蘇聯外交格無紅骰時 L22 事件為 0，二步前瞻識別先用 C00 執行外交影響力可解鎖 L22 東北部署 6 點。
baseBoard(5,2);
S.diplomat=R;S.ready=true;
addPoint(19,R,true,3);addPoint(26,B,true,4);addPoint(41,B,true,1);
S.hand.R=['L22'];S.q=[turn(R)];
d=safeDecide(2);
assert.equal(d.id,'C00','手握 L22 且蘇聯外交格尚無紅骰時，應先出外交牌 C00');
assert.equal(d.mode,'dplace','應以 C00 投入蘇聯外交影響力解鎖下一手 L22 事件');

// 10. 出牌順序二步前瞻（先結算優勢計分牌、再吞強制敵方事件 E03 → E06）：紅方支配華東，手握非急迫計分牌 E03 與會讓藍方奪回南京破壞支配的強制牌 E06（本回合動員已用完），應先打 E03 鎖定支配得分。
baseBoard(2,2);
S.round.tries.R=1; // 動員已用完，打出 E06 必觸發藍方事件
for(const i of [20,22,23,24])addPoint(i,R,true,3);
addPoint(26,R,true,2);addPoint(26,R,true,1);addPoint(26,B,true,4); // 南京★ 紅 2 骰暫控，若先打 E06 藍在南京補點溢位即逆轉控制！
addPoint(27,B,true,4);addPoint(37,B,true,3);
S.hand.R=['E06','E03'];S.q=[turn(R)];
d=safeDecide(2);
assert.equal(d.id,'E03','強制敵方事件將破壞己方手中計分牌優勢時，應優先打出計分牌鎖定分數');

// 11. E26《一二八淞滬抗戰》日軍選單估值：藍方手牌充裕時，紅方代操日軍應選「轉兵華北」而非「強攻上海」白送藍方 1 VP。
baseBoard(1,2);
addPoint(27,B,true,3);addPoint(14,Y,true,1);
S.q=[menu(R,cardName('E26'),[opt('強攻上海',[menu(B,'棄掉一張 2 Ops 以上手牌',[opt('棄牌',[points(B,1)])])]),opt('轉兵華北',[put(R,14,Y,2)])])];
d=safeDecide(2);
assert.equal(options(now())[d.index].label,'轉兵華北','藍方手牌充裕可輕易棄牌換取 1 VP 時，紅方操作 E26 不應誤選強攻上海白送分數');

// 12. E14《龍潭三傑》滲透選點估值：優先滲透低點數脆弱藍方戰場以高勝率收編奪控，避開高點數藍方重兵堡壘以防政變失敗送分。
baseBoard(1,2);
addPoint(26,B,true,6); // 南京★ 藍 6 堡壘（4 對 6 政變勝率僅 28%，高機率失敗送藍 1 VP）
addPoint(23,B,true,1); // 徐州★ 藍 1 孤骰（4 對 1 政變勝率達 75%，收編即以雙紅骰奪控戰場）
S.q=[select(R,cardName('E14'),[26,23],[put(R,'@',R,2),step('infiltrate',R,{i:'@',ops:2,safe:true})])];
d=safeDecide(2);
assert.equal(options(now())[d.index].site,23,'滲透事件應精準鎖定低點數敵骰戰場高勝率收編，避開高點數堡壘');

console.log('PASS 12 strategic, dynamic floating, play-order & E26/infiltrate AI scenarios!');
`)(assert);
