// 地点编号与铁路依四大战区版图。40、41 仅用于外交。
const R='R', B='B', Y='Y', W='W', sides=[R,B], other=p=>p===R?B:R;
const title={R:'中国共产党',B:'国民政府',Y:'日本军队',W:'地方军阀'}, color={R:'红',B:'蓝',Y:'黄',W:'白',S:'计分',D:'外交'};
const faction=p=>color[p]+'方', zones=['东北','华北','华东','华中'], thresholds=[[3,7,9],[3,6,8],[3,7,10],[2,6,8]];
const names='北满根据地 哈尔滨 长白山／东满 长春 四平 沈阳 辽西走廊 锦州·山海关 旅大／营口 热河·冀东 绥远／晋北 张家口 北平 天津·塘沽 晋察冀根据地 石家庄／冀中 太行·西柏坡 太原 延安／陕北 济南 青岛 沂蒙山根据地 徐州 苏北农村 蚌埠／江淮 南京 上海 皖南／闽浙赣 杭州／浙东 台湾 西安 洛阳／豫西 郑州 豫东黄泛区 南阳／襄樊 大别山根据地 武汉 南昌／井冈山 长沙／湖南 苏联外交格 美国外交格'.split(' ');
const short='北满 哈尔滨 长白山 长春 四平 沈阳 辽西 锦州 旅大 热河 绥远 张家口 北平 天津 晋察冀 石家庄 太行 太原 延安 济南 青岛 沂蒙山 徐州 苏北 蚌埠 南京 上海 皖南 杭州 台湾 西安 洛阳 郑州 豫东 南阳 大别山 武汉 南昌 长沙 莫斯科 华盛顿'.split(' ');
// 四战区无字底图原图座标（1248 × 832）。地点与路线共用锚点，外交格为图外标示。
const coords=[[871,43],[962,87],[998,190],[917,135],[885,171],[867,220],[808,208],[775,259],[835,307],
 [698,246],[495,248],[602,251],[658,283],[685,319],[562,305],[603,343],[557,385],[513,345],[410,388],
 [666,389],[790,400],[705,429],[667,463],[761,487],[674,510],[724,536],[835,553],[690,588],[791,588],[820,762],
 [419,461],[514,456],[564,455],[605,478],[515,513],[617,553],[567,585],[643,651],[525,661],[368,112],[1036,459]];
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i), land=range(1,39), all=range(1,41), dip=[40,41];
const zone=i=>i<10?0:i<20?1:i<31?2:i<40?3:4, area=z=>land.filter(i=>zone(i)===z);
// 印刷版的 17 格只用于旧存档。开局选点决定底图。战略布局逐回合累积，最新一次变更优先。
const stars=[2,4,6,8,12,13,14,18,19,20,23,26,27,31,33,36,37];
const anchors1927=[2,4,6,12,13,14,18,23,26,27,31,33,37],draftOrder=[R,B,R,B];
const initialStar=i=>S.fields?anchors1927.includes(i)||S.fields.some(f=>f.i===i):stars.includes(i);
// 战略转移为一笔变更，两端同时生效。不得经过移除后、尚未建立的中间状态。
function fieldChange(i){
 const touches=f=>f.i===i||f.from===i;
 const last=S.round.layout?.findLast(touches)??S.pastLayouts?.findLast(touches);
 return last&&last.from===i?{...last,i,on:false,to:last.i}:last
}
const star=i=>fieldChange(i)?.on??initialStar(i);
const fieldCount=z=>area(z).filter(star).length;
const layoutDelta=(z,f)=>(zone(f.i)===z?(f.on?1:-1):0)-(f.from&&zone(f.from)===z?1:0);
const rail=i=>i<=39&&![1,3,10,15,17,19,22,24,28,30,36].includes(i);
const projection={40:[1,2,11,19],41:[14,21,26,27,29,30]}, ally=i=>dip.find(k=>projection[k].includes(i));
const edge=(i,j)=>[Math.min(i,j),Math.max(i,j)].join('-');
const tracks='2-4 4-5 5-6 6-7 6-9 7-8 8-14 11-12 11-18 12-13 13-14 13-16 14-20 16-18 16-33 18-31 20-21 20-23 23-25 23-34 25-26 26-27 27-29 29-38 31-32 32-33 33-34 33-35 35-37 37-39 38-39'.split(' ');
const roads='1-2 1-5 1-10 2-3 3-4 3-5 3-6 3-9 5-7 7-10 8-9 8-10 9-21 10-12 10-13 10-14 11-15 11-19 12-15 13-15 14-16 15-16 15-17 15-18 16-17 16-20 17-18 17-33 17-34 18-19 18-32 19-31 20-22 21-22 22-23 22-24 23-24 24-25 24-26 24-27 25-28 25-34 25-36 26-28 26-29 27-30 28-29 28-36 28-38 29-30 31-35 32-35 34-36 35-36 36-37 36-38 37-38'.split(' ');
const sea=['9-21','27-30','29-30'], river=['24-26','24-27','25-26','25-28','28-36','36-38','37-38','37-39'];
const links=[...tracks,...roads], adj=i=>land.filter(j=>links.includes(edge(i,j))), near=Object.fromEntries(all.map(i=>[i,adj(i)]));
const fixed={W:{6:2,13:2,18:3,20:2,31:2,32:1,39:2},Y:{6:1,9:3,14:1,21:1,30:4},B:{25:1,26:4,27:3,29:2,37:2,41:1},R:{28:1,35:1,36:2,38:3,39:1,40:2}};
const maxDice={R:40,B:40,W:10,Y:20}, mobil=[null,[2,5,2,1],[2,3],[2,5,2,0],[2,3],[3,5,3,1],[3,3],[3,5,4,2],[4,7]];
const name=i=>short[i-1], code=i=>('0'+i).slice(-2), unique=a=>[...new Set(a)], sum=a=>a.reduce((n,v)=>n+v,0);
const deck=e=>Object.keys(CARDS).filter(id=>id[0]===e), cardName=id=>CARDS[id].name.replaceAll('_','·');
const gameRandom=()=>typeof Match==='undefined'?Math.random():Match.random();
const random=n=>Math.floor(gameRandom()*n), roll=()=>random(10);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
