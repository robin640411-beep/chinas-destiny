const CARDS = {
 "C00": {
  "id": "C00",
  "name": "美蘇外交牌",
  "ops": 4,
  "col": "D",
  "once": false,
  "stay": false
 },
 "E01": {
  "id": "E01",
  "name": "東北計分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E02": {
  "id": "E02",
  "name": "華北計分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E03": {
  "id": "E03",
  "name": "華東計分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E04": {
  "id": "E04",
  "name": "華中計分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E05": {
  "id": "E05",
  "name": "四一二清黨",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E06": {
  "id": "E06",
  "name": "寧漢合流",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E07": {
  "id": "E07",
  "name": "二次北伐",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E08": {
  "id": "E08",
  "name": "江浙財閥與中央銀行",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E09": {
  "id": "E09",
  "name": "德國軍事顧問團",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "E10": {
  "id": "E10",
  "name": "五次圍剿_碉堡戰術",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": true
 },
 "E11": {
  "id": "E11",
  "name": "蔣桂與蔣馮閻削藩",
  "ops": 3,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E12": {
  "id": "E12",
  "name": "保甲連坐與清鄉併村",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E13": {
  "id": "E13",
  "name": "中統破獲地下電台",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E14": {
  "id": "E14",
  "name": "龍潭三傑_中央特科",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E15": {
  "id": "E15",
  "name": "八七會議與南昌起義",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E16": {
  "id": "E16",
  "name": "井岡山會師與朱毛紅軍",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E17": {
  "id": "E17",
  "name": "中華蘇維埃共和國",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": true
 },
 "E18": {
  "id": "E18",
  "name": "古田會議_黨指揮槍",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "E19": {
  "id": "E19",
  "name": "二萬五千里長征",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E20": {
  "id": "E20",
  "name": "誘敵深入_反圍剿大捷",
  "ops": 3,
  "col": "R",
  "once": false,
  "stay": false
 },
 "E21": {
  "id": "E21",
  "name": "打土豪分田地_土地革命",
  "ops": 3,
  "col": "R",
  "once": false,
  "stay": false
 },
 "E22": {
  "id": "E22",
  "name": "一二九抗日救亡學運",
  "ops": 1,
  "col": "R",
  "once": false,
  "stay": false
 },
 "E23": {
  "id": "E23",
  "name": "皇姑屯事件",
  "ops": 0,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E24": {
  "id": "E24",
  "name": "濟南五三慘案",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E25": {
  "id": "E25",
  "name": "九一八事變",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E26": {
  "id": "E26",
  "name": "一二八淞滬抗戰",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E27": {
  "id": "E27",
  "name": "長城抗戰與塘沽協定",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": true
 },
 "E28": {
  "id": "E28",
  "name": "華北自治與冀東偽政權",
  "ops": 2,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "E29": {
  "id": "E29",
  "name": "東北易幟",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E30": {
  "id": "E30",
  "name": "中原大戰",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E31": {
  "id": "E31",
  "name": "霧社事件與台灣抗爭",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E32": {
  "id": "E32",
  "name": "西安事變",
  "ops": 4,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E33": {
  "id": "E33",
  "name": "清黨與肅反",
  "ops": 4,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E34": {
  "id": "E34",
  "name": "政治協商與國難會議",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E35": {
  "id": "E35",
  "name": "化整為零_游擊擴編",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E36": {
  "id": "E36",
  "name": "收縮防線_整編併營",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E37": {
  "id": "E37",
  "name": "黃金十年_粵漢通車",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E38": {
  "id": "E38",
  "name": "農村包圍城市",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M01": {
  "id": "M01",
  "name": "盧溝橋事變",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M02": {
  "id": "M02",
  "name": "八一三淞滬與南京淪陷",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M03": {
  "id": "M03",
  "name": "日德防共與撤回顧問",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M04": {
  "id": "M04",
  "name": "台灣基地渡海大轟炸",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M05": {
  "id": "M05",
  "name": "太原會戰與山西淪陷",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M06": {
  "id": "M06",
  "name": "徐州會戰與津浦貫通",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M07": {
  "id": "M07",
  "name": "武漢會戰",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M08": {
  "id": "M08",
  "name": "汪精衛南京偽政權",
  "ops": 0,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M09": {
  "id": "M09",
  "name": "囚籠政策與鐵路碉堡",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": true
 },
 "M10": {
  "id": "M10",
  "name": "五一掃蕩與三光政策",
  "ops": 2,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "M11": {
  "id": "M11",
  "name": "一號作戰豫湘桂潰敗",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M12": {
  "id": "M12",
  "name": "無差別戰略大轟炸",
  "ops": 1,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "M13": {
  "id": "M13",
  "name": "戴笠與軍統暗殺網",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M14": {
  "id": "M14",
  "name": "八百壯士與四行倉庫",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "M15": {
  "id": "M15",
  "name": "台兒莊大捷",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M16": {
  "id": "M16",
  "name": "駝峰航線與飛虎隊",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M17": {
  "id": "M17",
  "name": "開羅宣言",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M18": {
  "id": "M18",
  "name": "皖南事變",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M19": {
  "id": "M19",
  "name": "十萬大軍封鎖陝甘寧",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M20": {
  "id": "M20",
  "name": "中國遠征軍與美械整訓",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M21": {
  "id": "M21",
  "name": "長沙會戰天爐戰法",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "M22": {
  "id": "M22",
  "name": "潘漢年情報與偽軍反正",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M23": {
  "id": "M23",
  "name": "平型關大捷",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M24": {
  "id": "M24",
  "name": "百團大戰",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M25": {
  "id": "M25",
  "name": "論持久戰",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M26": {
  "id": "M26",
  "name": "南泥灣大生產運動",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M27": {
  "id": "M27",
  "name": "延安整風運動",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M28": {
  "id": "M28",
  "name": "新四軍東進與黃橋決戰",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M29": {
  "id": "M29",
  "name": "敵後摩擦泥淖",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M30": {
  "id": "M30",
  "name": "減租減息與冀中地道戰",
  "ops": 1,
  "col": "R",
  "once": false,
  "stay": false
 },
 "M31": {
  "id": "M31",
  "name": "抗日民族統一戰線",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": true
 },
 "M32": {
  "id": "M32",
  "name": "抗日戰功競賽",
  "ops": 3,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M33": {
  "id": "M33",
  "name": "情報截獲與策反奪牌",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M34": {
  "id": "M34",
  "name": "美蘇援華折衝",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "M35": {
  "id": "M35",
  "name": "花園口決堤",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": true
 },
 "M36": {
  "id": "M36",
  "name": "蘇聯援華航空志願隊",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "M37": {
  "id": "M37",
  "name": "地方實力派抗戰起義",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M38": {
  "id": "M38",
  "name": "鐵路破襲與戰時整補",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M39": {
  "id": "M39",
  "name": "日軍進駐上海租界",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M40": {
  "id": "M40",
  "name": "浙贛會戰_毀城拆軌",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M41": {
  "id": "M41",
  "name": "關東軍特別大演習",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "L01": {
  "id": "L01",
  "name": "東北計分（後期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L02": {
  "id": "L02",
  "name": "華北計分（後期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L03": {
  "id": "L03",
  "name": "華東計分（後期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L04": {
  "id": "L04",
  "name": "華中計分（後期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L05": {
  "id": "L05",
  "name": "保密局破獲地下交通站",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L06": {
  "id": "L06",
  "name": "青年軍與知識青年從軍",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L07": {
  "id": "L07",
  "name": "中蘇條約與東北接收",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L08": {
  "id": "L08",
  "name": "中美商約與物資接收",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L09": {
  "id": "L09",
  "name": "整編七十四師_王牌突擊",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L10": {
  "id": "L10",
  "name": "胡宗南閃擊延安",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L11": {
  "id": "L11",
  "name": "古寧頭與登步島大捷",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L12": {
  "id": "L12",
  "name": "美軍空運海運搶佔大城",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L13": {
  "id": "L13",
  "name": "新一軍新六軍出關攻堅",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L14": {
  "id": "L14",
  "name": "馬歇爾六月停戰令",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L15": {
  "id": "L15",
  "name": "長江艦隊與江陰防線",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L16": {
  "id": "L16",
  "name": "傅作義與華北剿總",
  "ops": 3,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L17": {
  "id": "L17",
  "name": "全面戡亂總動員令",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L18": {
  "id": "L18",
  "name": "國民政府遷台防線",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L19": {
  "id": "L19",
  "name": "援華法案與陳納德空運",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L20": {
  "id": "L20",
  "name": "郭汝瑰國防部潛伏",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L21": {
  "id": "L21",
  "name": "高樹勳運動與陣前起義",
  "ops": 1,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L22": {
  "id": "L22",
  "name": "關東軍軍火移交闖關東",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L23": {
  "id": "L23",
  "name": "反飢餓反內戰學潮",
  "ops": 2,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L24": {
  "id": "L24",
  "name": "孟良崮戰役_圍點打援",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L25": {
  "id": "L25",
  "name": "二二八事件與台共工委",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L26": {
  "id": "L26",
  "name": "四保臨江與三下江南",
  "ops": 2,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L27": {
  "id": "L27",
  "name": "中國土地法大綱",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L28": {
  "id": "L28",
  "name": "金圓券風暴與經濟崩盤",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L29": {
  "id": "L29",
  "name": "千里躍進大別山",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L30": {
  "id": "L30",
  "name": "小推車支前與全民後勤",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L31": {
  "id": "L31",
  "name": "平津戰役_北平解放",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L32": {
  "id": "L32",
  "name": "遼瀋戰役_關門打狗",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L33": {
  "id": "L33",
  "name": "淮海戰役_中原大決戰",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L34": {
  "id": "L34",
  "name": "百萬雄師過大江",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L35": {
  "id": "L35",
  "name": "劃江而治_北平和談",
  "ops": 4,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L36": {
  "id": "L36",
  "name": "雙十協定與重慶談判",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": true
 },
 "L37": {
  "id": "L37",
  "name": "雅爾達與美蘇對峙",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L38": {
  "id": "L38",
  "name": "舊政協與聯合政府折衝",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L39": {
  "id": "L39",
  "name": "接收大員五子登科",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L40": {
  "id": "L40",
  "name": "戰略復盤與舊案重啟",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L41": {
  "id": "L41",
  "name": "地方軍閥擁兵自重與倒戈",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L42": {
  "id": "L42",
  "name": "司徒雷登與美國白皮書",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L43": {
  "id": "L43",
  "name": "鐵路搶修與大兵團機動",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L44": {
  "id": "L44",
  "name": "戰地兵暴與軍心動搖",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L45": {
  "id": "L45",
  "name": "陣前策反與密電破譯",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L46": {
  "id": "L46",
  "name": "重點進攻與清剿",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L47": {
  "id": "L47",
  "name": "十大軍事原則",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L48": {
  "id": "L48",
  "name": "三人小組與軍調部",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 }
};
