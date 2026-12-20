const CARDS = {
 "C00": {
  "id": "C00",
  "name": "美苏外交牌",
  "ops": 4,
  "col": "D",
  "once": false,
  "stay": false
 },
 "E01": {
  "id": "E01",
  "name": "东北计分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E02": {
  "id": "E02",
  "name": "华北计分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E03": {
  "id": "E03",
  "name": "华东计分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E04": {
  "id": "E04",
  "name": "华中计分（前期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "E05": {
  "id": "E05",
  "name": "四一二清党",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E06": {
  "id": "E06",
  "name": "宁汉合流",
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
  "name": "江浙财阀与中央银行",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E09": {
  "id": "E09",
  "name": "德国军事顾问团",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "E10": {
  "id": "E10",
  "name": "五次围剿_碉堡战术",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": true
 },
 "E11": {
  "id": "E11",
  "name": "蒋桂与蒋冯阎削藩",
  "ops": 3,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E12": {
  "id": "E12",
  "name": "保甲连坐与清乡并村",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E13": {
  "id": "E13",
  "name": "中统破获地下电台",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "E14": {
  "id": "E14",
  "name": "龙潭三杰_中央特科",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E15": {
  "id": "E15",
  "name": "八七会议与南昌起义",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E16": {
  "id": "E16",
  "name": "井冈山会师与朱毛红军",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E17": {
  "id": "E17",
  "name": "中华苏维埃共和国",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": true
 },
 "E18": {
  "id": "E18",
  "name": "古田会议_党指挥枪",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "E19": {
  "id": "E19",
  "name": "二万五千里长征",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "E20": {
  "id": "E20",
  "name": "诱敌深入_反围剿大捷",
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
  "name": "一二九抗日救亡学运",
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
  "name": "济南五三惨案",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E25": {
  "id": "E25",
  "name": "九一八事变",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E26": {
  "id": "E26",
  "name": "一二八淞沪抗战",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "E27": {
  "id": "E27",
  "name": "长城抗战与塘沽协定",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": true
 },
 "E28": {
  "id": "E28",
  "name": "华北自治与冀东伪政权",
  "ops": 2,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "E29": {
  "id": "E29",
  "name": "东北易帜",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E30": {
  "id": "E30",
  "name": "中原大战",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E31": {
  "id": "E31",
  "name": "雾社事件与台湾抗争",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E32": {
  "id": "E32",
  "name": "西安事变",
  "ops": 4,
  "col": "W",
  "once": true,
  "stay": false
 },
 "E33": {
  "id": "E33",
  "name": "清党与肃反",
  "ops": 4,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E34": {
  "id": "E34",
  "name": "政治协商与国难会议",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E35": {
  "id": "E35",
  "name": "化整为零_游击扩编",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E36": {
  "id": "E36",
  "name": "收缩防线_整编并营",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "E37": {
  "id": "E37",
  "name": "黄金十年_粤汉通车",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "E38": {
  "id": "E38",
  "name": "农村包围城市",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M01": {
  "id": "M01",
  "name": "卢沟桥事变",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M02": {
  "id": "M02",
  "name": "八一三淞沪与南京沦陷",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M03": {
  "id": "M03",
  "name": "日德防共与撤回顾问",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M04": {
  "id": "M04",
  "name": "台湾基地渡海大轰炸",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M05": {
  "id": "M05",
  "name": "太原会战与山西沦陷",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M06": {
  "id": "M06",
  "name": "徐州会战与津浦贯通",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M07": {
  "id": "M07",
  "name": "武汉会战",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M08": {
  "id": "M08",
  "name": "汪精卫南京伪政权",
  "ops": 0,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M09": {
  "id": "M09",
  "name": "囚笼政策与铁路碉堡",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": true
 },
 "M10": {
  "id": "M10",
  "name": "五一扫荡与三光政策",
  "ops": 2,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "M11": {
  "id": "M11",
  "name": "一号作战豫湘桂溃败",
  "ops": 4,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M12": {
  "id": "M12",
  "name": "无差别战略大轰炸",
  "ops": 1,
  "col": "Y",
  "once": false,
  "stay": false
 },
 "M13": {
  "id": "M13",
  "name": "戴笠与军统暗杀网",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M14": {
  "id": "M14",
  "name": "八百壮士与四行仓库",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "M15": {
  "id": "M15",
  "name": "台儿庄大捷",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M16": {
  "id": "M16",
  "name": "驼峰航线与飞虎队",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M17": {
  "id": "M17",
  "name": "开罗宣言",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M18": {
  "id": "M18",
  "name": "皖南事变",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M19": {
  "id": "M19",
  "name": "十万大军封锁陕甘宁",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "M20": {
  "id": "M20",
  "name": "中国远征军与美械整训",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "M21": {
  "id": "M21",
  "name": "长沙会战天炉战法",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "M22": {
  "id": "M22",
  "name": "潘汉年情报与伪军反正",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M23": {
  "id": "M23",
  "name": "平型关大捷",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M24": {
  "id": "M24",
  "name": "百团大战",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M25": {
  "id": "M25",
  "name": "论持久战",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M26": {
  "id": "M26",
  "name": "南泥湾大生产运动",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M27": {
  "id": "M27",
  "name": "延安整风运动",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M28": {
  "id": "M28",
  "name": "新四军东进与黄桥决战",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "M29": {
  "id": "M29",
  "name": "敌后摩擦泥淖",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "M30": {
  "id": "M30",
  "name": "减租减息与冀中地道战",
  "ops": 1,
  "col": "R",
  "once": false,
  "stay": false
 },
 "M31": {
  "id": "M31",
  "name": "抗日民族统一战线",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": true
 },
 "M32": {
  "id": "M32",
  "name": "抗日战功竞赛",
  "ops": 3,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M33": {
  "id": "M33",
  "name": "情报截获与策反夺牌",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M34": {
  "id": "M34",
  "name": "美苏援华折冲",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "M35": {
  "id": "M35",
  "name": "花园口决堤",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": true
 },
 "M36": {
  "id": "M36",
  "name": "苏联援华航空志愿队",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "M37": {
  "id": "M37",
  "name": "地方实力派抗战起义",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M38": {
  "id": "M38",
  "name": "铁路破袭与战时整补",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "M39": {
  "id": "M39",
  "name": "日军进驻上海租界",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M40": {
  "id": "M40",
  "name": "浙赣会战_毁城拆轨",
  "ops": 2,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "M41": {
  "id": "M41",
  "name": "关东军特别大演习",
  "ops": 3,
  "col": "Y",
  "once": true,
  "stay": false
 },
 "L01": {
  "id": "L01",
  "name": "东北计分（后期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L02": {
  "id": "L02",
  "name": "华北计分（后期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L03": {
  "id": "L03",
  "name": "华东计分（后期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L04": {
  "id": "L04",
  "name": "华中计分（后期）",
  "ops": -1,
  "col": "S",
  "once": true,
  "stay": false
 },
 "L05": {
  "id": "L05",
  "name": "保密局破获地下交通站",
  "ops": 0,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L06": {
  "id": "L06",
  "name": "青年军与知识青年从军",
  "ops": 1,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L07": {
  "id": "L07",
  "name": "中苏条约与东北接收",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L08": {
  "id": "L08",
  "name": "中美商约与物资接收",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L09": {
  "id": "L09",
  "name": "整编七十四师_王牌突击",
  "ops": 2,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L10": {
  "id": "L10",
  "name": "胡宗南闪击延安",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L11": {
  "id": "L11",
  "name": "古宁头与登步岛大捷",
  "ops": 2,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L12": {
  "id": "L12",
  "name": "美军空运海运抢占大城",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L13": {
  "id": "L13",
  "name": "新一军新六军出关攻坚",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L14": {
  "id": "L14",
  "name": "马歇尔六月停战令",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L15": {
  "id": "L15",
  "name": "长江舰队与江阴防线",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L16": {
  "id": "L16",
  "name": "傅作义与华北剿总",
  "ops": 3,
  "col": "B",
  "once": false,
  "stay": false
 },
 "L17": {
  "id": "L17",
  "name": "全面戡乱总动员令",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L18": {
  "id": "L18",
  "name": "国民政府迁台防线",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L19": {
  "id": "L19",
  "name": "援华法案与陈纳德空运",
  "ops": 4,
  "col": "B",
  "once": true,
  "stay": false
 },
 "L20": {
  "id": "L20",
  "name": "郭汝瑰国防部潜伏",
  "ops": 0,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L21": {
  "id": "L21",
  "name": "高树勋运动与阵前起义",
  "ops": 1,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L22": {
  "id": "L22",
  "name": "关东军军火移交闯关东",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L23": {
  "id": "L23",
  "name": "反饥饿反内战学潮",
  "ops": 2,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L24": {
  "id": "L24",
  "name": "孟良崮战役_围点打援",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L25": {
  "id": "L25",
  "name": "二二八事件与台共工委",
  "ops": 2,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L26": {
  "id": "L26",
  "name": "四保临江与三下江南",
  "ops": 2,
  "col": "R",
  "once": false,
  "stay": false
 },
 "L27": {
  "id": "L27",
  "name": "中国土地法大纲",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L28": {
  "id": "L28",
  "name": "金圆券风暴与经济崩盘",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L29": {
  "id": "L29",
  "name": "千里跃进大别山",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L30": {
  "id": "L30",
  "name": "小推车支前与全民后勤",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L31": {
  "id": "L31",
  "name": "平津战役_北平解放",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L32": {
  "id": "L32",
  "name": "辽沈战役_关门打狗",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L33": {
  "id": "L33",
  "name": "淮海战役_中原大决战",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": false
 },
 "L34": {
  "id": "L34",
  "name": "百万雄师过大江",
  "ops": 4,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L35": {
  "id": "L35",
  "name": "划江而治_北平和谈",
  "ops": 4,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L36": {
  "id": "L36",
  "name": "双十协定与重庆谈判",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": true
 },
 "L37": {
  "id": "L37",
  "name": "雅尔达与美苏对峙",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L38": {
  "id": "L38",
  "name": "旧政协与联合政府折冲",
  "ops": 3,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L39": {
  "id": "L39",
  "name": "接收大员五子登科",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L40": {
  "id": "L40",
  "name": "战略复盘与旧案重启",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L41": {
  "id": "L41",
  "name": "地方军阀拥兵自重与倒戈",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L42": {
  "id": "L42",
  "name": "司徒雷登与美国白皮书",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 },
 "L43": {
  "id": "L43",
  "name": "铁路抢修与大兵团机动",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L44": {
  "id": "L44",
  "name": "战地兵暴与军心动摇",
  "ops": 1,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L45": {
  "id": "L45",
  "name": "阵前策反与密电破译",
  "ops": 2,
  "col": "W",
  "once": false,
  "stay": false
 },
 "L46": {
  "id": "L46",
  "name": "重点进攻与清剿",
  "ops": 3,
  "col": "B",
  "once": true,
  "stay": true
 },
 "L47": {
  "id": "L47",
  "name": "十大军事原则",
  "ops": 3,
  "col": "R",
  "once": true,
  "stay": true
 },
 "L48": {
  "id": "L48",
  "name": "三人小组与军调部",
  "ops": 2,
  "col": "W",
  "once": true,
  "stay": false
 }
};
