// 地點編號與鐵路依四大戰區版圖。40、41 僅用於外交。
const R='R', B='B', Y='Y', W='W', sides=[R,B], other=p=>p===R?B:R;
const title={R:'中國共產黨',B:'國民政府',Y:'日本軍隊',W:'地方軍閥'}, color={R:'紅',B:'藍',Y:'黃',W:'白',S:'計分',D:'外交'};
const faction=p=>color[p]+'方', zones=['東北','華北','華東','華中'], thresholds=[[3,7,9],[3,6,8],[3,7,10],[2,6,8]];
const names='北滿根據地 哈爾濱 長白山／東滿 長春 四平 瀋陽 遼西走廊 錦州・山海關 旅大／營口 熱河・冀東 綏遠／晉北 張家口 北平 天津・塘沽 晉察冀根據地 石家莊／冀中 太行・西柏坡 太原 延安／陝北 濟南 青島 沂蒙山根據地 徐州 蘇北農村 蚌埠／江淮 南京 上海 皖南／閩浙贛 杭州／浙東 台灣 西安 洛陽／豫西 鄭州 豫東黃泛區 南陽／襄樊 大別山根據地 武漢 南昌／井岡山 長沙／湖南 蘇聯外交格 美國外交格'.split(' ');
const short='北滿 哈爾濱 長白山 長春 四平 瀋陽 遼西 錦州 旅大 熱河 綏遠 張家口 北平 天津 晉察冀 石家莊 太行 太原 延安 濟南 青島 沂蒙山 徐州 蘇北 蚌埠 南京 上海 皖南 杭州 台灣 西安 洛陽 鄭州 豫東 南陽 大別山 武漢 南昌 長沙 莫斯科 華盛頓'.split(' ');
// 四戰區無字底圖原圖座標（1248 × 832）。地點與路線共用錨點，外交格為圖外標示。
const coords=[[871,43],[962,87],[998,190],[917,135],[885,171],[867,220],[808,208],[775,259],[835,307],
 [698,246],[495,248],[602,251],[658,283],[685,319],[562,305],[603,343],[557,385],[513,345],[410,388],
 [666,389],[790,400],[705,429],[667,463],[761,487],[674,510],[724,536],[835,553],[690,588],[791,588],[820,762],
 [419,461],[514,456],[564,455],[605,478],[515,513],[617,553],[567,585],[643,651],[525,661],[368,112],[1036,459]];
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i), land=range(1,39), all=range(1,41), dip=[40,41];
const zone=i=>i<10?0:i<20?1:i<31?2:i<40?3:4, area=z=>land.filter(i=>zone(i)===z);
// 印刷版的 17 格只用於舊存檔。開局選點決定底圖。戰略佈局逐回合累積，最新一次變更優先。
const stars=[2,4,6,8,12,13,14,18,19,20,23,26,27,31,33,36,37];
const anchors1927=[2,4,6,12,13,14,18,23,26,27,31,33,37],draftOrder=[R,B,R,B];
const initialStar=i=>S.fields?anchors1927.includes(i)||S.fields.some(f=>f.i===i):stars.includes(i);
// 戰略轉移為一筆變更，兩端同時生效。不得經過移除後、尚未建立的中間狀態。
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
const deck=e=>Object.keys(CARDS).filter(id=>id[0]===e), cardName=id=>CARDS[id].name.replaceAll('_','・');
const gameRandom=()=>typeof Match==='undefined'?Math.random():Match.random();
const random=n=>Math.floor(gameRandom()*n), roll=()=>random(10);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
