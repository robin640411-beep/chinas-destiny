'use strict';
// All examples use fixed, public positions. No game actions, match RNG, archive or save slot.
const Tutorial=(()=>{
 const groups=['看懂版图与开局','从出牌到会战','改变局势的行动','计分与终局'];
 const groupFor=i=>i<5?0:i<10?1:i<16?2:3;
 const lessons=[];
 const path=s=>typeof asset==='function'?asset('assets/'+s):((s.startsWith('rules/')||s.startsWith('cards/')||s==='aid.pdf'?'assets/':'../assets/')+s+'?v='+(document.documentElement.dataset.v||'20261220'));
 const art=id=>path('art/'+id+'.webp');
 const table=(h,...rows)=>'<table><thead><tr>'+h.split('|').map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.split('|').map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const site=(label,...a)=>'<div class="tuSite"><b>'+label+'</b><div>'+a.map(v=>die(v[0],Number(v[1]))).join('')+('<i class="tuSlot"></i>').repeat(3-a.length)+'</div><small>'+(a.map(v=>color[v[0]]+v[1]).join('　')||'空格')+'</small></div>';
 const strip=(...a)=>'<div class="tuStrip">'+a.map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+'</div>';
 const scene=(...parts)=>'<div class="tuScene">'+parts.join('')+'</div>';
 const task=(view,prompt,labels,right,why,hint)=>({view,prompt,choices:labels.split('|'),right,why,hint});
 const lesson=(title,lead,cover,pages,cards,body,...tasks)=>lessons.push({title,lead,cover,pages,cards:cards?cards.split(' '):[],body,tasks});
 const pg=(heading,copy)=>'<section><h3>'+heading+'</h3><p>'+copy+'</p></section>';
 const fold=(heading,copy)=>'<details><summary>'+heading+'</summary>'+copy+'</details>';
 const fixedTable=table('势力|固定配置　地名后为点数',...[R,B,Y,W].map(p=>title[p]+'|'+Object.entries(fixed[p]).map(([i,n])=>name(+i)+' '+n).join('、')));
 const chip=(...ids)=>'<div class="tuHand">'+ids.map(id=>'<div><img alt="" src="'+art(id)+'"><b>'+id+' · '+color[CARDS[id].col]+' '+CARDS[id].ops+'</b>'+cardName(id)+'</div>').join('')+'</div>';
 const phasesTable=table('回合|补满|行动轮|常规会战目标','1–2|8 张|6 轮|对手（红可攻军阀）','3–4|9 张|7 轮|只攻日军','5–7|10 张|8 轮|对手（红可攻军阀）');
 lesson('先看国运，再选目标','你和对手共用一条国运轨。每次得分都会把指标拉向自己。','L33','17','L03 C00',
 pg('从红方的第一局开始','红方代表中国共产党，蓝方代表国民政府。双方在四个战区争夺地点，通过计分牌、事件、战功与政经动员获得胜利点（VP）。黄代表日军，白代表地方军阀。')+
 pg('怎样获胜','任何一方领先达 20 VP 就赢。也能靠后期华东计分时全面控制华东获胜，或在警戒降至 1 时以国运领先取胜。若都未发生，打完第 7 回合再总计分。')+
 pg('先看牌桌','点上方国运看总览，下方是政经动员轨，再下一列是驻场牌。点地图上的战区计分框看试算，点下方手牌看可用行动。右侧行动区会告诉你下一步，手机上可向下滚动。练习使用固定局面，随时关闭都能回到原画面。'),
 task(strip(['蓝方','＋2 VP'],['红方得分','＋5 VP'],['目标','20 VP']),'蓝方领先 2 VP，现在红方得到 5 VP。换谁领先？','红方领先 5 VP|红方领先 3 VP|蓝方领先 7 VP',1,'先抵销蓝方的 2 VP，再向红方移动 3 格。通常只需看双方分差。','双方共用国运轨。先把指标从蓝 2 移回 0，再算还剩几格。'),
 task(strip(['国运','红方＋19'],['警戒','5'],['回合','第 2 回合']),'红方事件再得 1 VP。何时判胜？','立刻判胜|回合结束时|第 7 回合末',0,'达到 20 VP 当下即胜，不必等对手出牌或战区计分。','20 VP 是即时胜利门槛。'));
 lesson('控制一地要看几颗','影响力（政治＋军队）有两个数字。颗数决定谁控制，点数决定战斗强度。','E35','23','E35 E36',
 pg('三槽由四色共用','每地及外交格最多 3 颗，每颗 1 到 6 点。某一色颗数严格多于其他每一色才控制。最高并列时无人控制。白色军阀会妨碍控制，但不能取得控制。')+
 pg('先补到 6，再新增一颗','平常只能增加点数。当地己方全部满 6、还有空槽时，再加 1 点就新增一颗。满槽仍能补强已有的未满颗，不能挤入新颜色。失去最后 1 点便移除该颗。')+
 pg('拆分与合并要靠事件','拆分需要空槽，拆后两颗至少各 1 点。合并同色多颗须符合牌面上限，通常合计不超过 6。保留 6＋1 可以抵抗这类合并。'),
 task(scene(site('27　★ 上海','B6','R1')),'现在谁控制上海？','蓝方，因为有 6 点|红方，因为有 1 点|无人控制',2,'颗数一比一。即使蓝方在会战中更强，也没有取得控制。','只数有几颗，先不看点数。'),
 task(scene(site('27　★ 上海','B6','R1'),'＋ 蓝方 1 点'),'蓝方再放 1 点，会出现什么结果？','蓝 6、红 1、蓝 1|把蓝 6 拆成蓝 4 和蓝 3',0,'蓝方已有的影响力满 6，新增蓝 1 后以两颗对一颗控制上海，三槽全满。','常规放置无法任意拆分。'),
 task(scene(site('06　★ 沈阳','W2','Y1'),site('39　长沙','W2','R1')),'这两地合计有几地由军阀控制？','两地|零地',1,'白色永不控制。两地各有两色并列，都无人控制。','白色能阻碍别人取得控制，自己却不能控制。'));
 lesson('轮选四个开局战场','一区只选一次。抢先选定某区，也会改变对手剩下的选择。','E37','2','',
 pg('先看地图和手牌','39 个中国地点分四区，另有两个外交格。双方先各抽 8 张，红方另持 C00。开局已有 24 颗固定影响力、13 个固定战场。国运、战功、动员从 0 开始，警戒从 5 开始。')+
 pg('点亮起的地点 → 确认放置 ★','依红、蓝、红、蓝各放一枚，限尚未选过的战区内的一般格。可选空格、敌控格或台湾。不能选外交格。无须己方在场，不出牌也不花行动点数（OP）。选完共 17 格。')+
 table('战区|固定 ★|选后',...zones.map((z,k)=>z+'|'+anchors1927.filter(i=>zone(i)===k).map(name).join('、')+'|'+[4,5,4,4][k]))+
 fold('查阅 24 颗固定影响力',fixedTable)+
 pg('★ 与控制分开看','带底线的 ★ 是开局自选。＋ 和 × 表示相较开局新增或移除。用旧纸图时先遮去锦州、延安、济南、大别山的星号。'),
 task(scene(site('21　青岛','Y1'),site('26　★ 南京','B4')),'红方想把华东唯一的自选名额用在青岛。现在可以吗？','可以，选青岛|不行，必须先控制|只能选南京',0,'青岛是一般格。选定后日本仍控制青岛，华东本局的开局轮选就完成了。','只有已有 ★ 的地点和已选过的战区不能再选。'),
 task(strip(['华东','已选青岛'],['轮到','蓝方'],['剩余','3 区']),'蓝方接着要在哪里放 ★？','20 济南|19 延安|13 北平',1,'延安属华北，开局是一般格。济南与青岛同区，北平本来就有 ★。','排除华东，再排除固定战场。'));
 lesson('部署红蓝双方','开局可以先看手牌，再决定要集中影响力，还是先让对手失去控制。','E16','23','',
 pg('先红后蓝','四区选完才自由部署。红方先配 7 点，再由蓝方配 6 点。每次点亮起的地点放 1 点，遵守三槽与满 6 溢位。双方均不得自由部署在台湾或外交格。')+
 pg('红方的铁路潜伏','非铁路地点及 38 南昌可集中。其他铁路地点不必相邻，四区合计最多 3 处，每处只放 1 点。非铁路编号为 '+land.filter(i=>!rail(i)).map(code).join('、')+'。')+
 pg('蓝方的北方限制','华东、华中须在已有蓝方影响力或直接相邻的地点放置。华北、东北合计至多 2 点，每处 1 点，不必相邻，不能放在日军控制地点。')+
 pg('确认前可以改','按「撤回」前一步或「建议配点」补完剩余配置，配完再按「确认部署」。红蓝各有 40 颗、白 10 颗、黄 20 颗。若红蓝用尽而必须新增，须从其他地点收回一颗调用。'),
 task(strip(['红方已选','上海、南京、武汉'],['剩余','4 点']),'三处铁路名额都用了。要把剩下 4 点集中在哪里？','23 徐州|30 台湾|19 延安',2,'延安是非铁路格，可集中。徐州是铁路格，台湾不开放自由部署。','先排除台湾，再找非铁路地点。'),
 task(scene(site('26　★ 南京','B4'),'＋ 蓝方 3 点'),'轮到蓝方。把 3 点全加在南京后会看到什么？','蓝 6、蓝 1|蓝 4、蓝 3|蓝 7',0,'前两点把蓝 4 补至 6，第三点新增蓝 1。控制比原来稳固。','先把蓝 4 补到上限 6，再看空槽。'));
 lesson('补牌、头条与行动轮','头条只看事件，行动轮才决定把一张牌用在哪里。','E13','34','E13 E34 E01',
 pg('一回合的五个阶段','补牌 → 头条新闻 → 行动轮（AR）→ 战功与休兵 → 推进回合。每轮红方先行，蓝方后行，各出一张。一般每回合用掉一张头条及 6、7 或 8 张行动牌，通常留一张。')+phasesTable+
 pg('暗选后一起揭晓','点手牌，按「确定暗选头条」。依印制 OP 从 4 到 0 结算，计分牌最后，同点红先。不得选 C00、E34 或被指定下轮使用的牌。动员第 4 格特权可先看对手。蓝方用 E13 作头条能取消红方头条。')+
 pg('换时期保留旧牌','正式规则 120 张＋8 张扩充，共 128 张。前期 36＋2、中期 38＋3、后期 45＋3，另有 C00。第 3、5 回合将新牌洗入剩余牌库，再补到上限。牌库抽光时重洗弃牌。中期没有新计分牌，仍可能抽到前期计分牌。'),
 task(chip('E18','E07'),'红方选 E18，蓝方选 E07，印制点数都是 3。怎么处理？','蓝方先用 3 OP|红方先执行事件，再执行蓝方事件',1,'同点红方先。两张只结算事件，头条不另外给 OP。','头条比印制点数，同点由红方先。'),
 task(strip(['回合','3'],['留牌','1 张'],['另持','C00']),'进入全面抗战，这次要补抽几张？','7 张|9 张|8 张',2,'中期补满 9 张，已留 1 张，所以补抽 8 张。外交牌由任何一方持有都不占上限。','留牌算一张，C00 不占手牌。'));
lesson('一张牌，怎么用','先看牌色和有效 OP，再看事件由谁决定。最后选择结算顺序。','E06','34','E06 E05 E25 E34 E09',
 pg('点手牌，选事件或点数','自己颜色或白星牌可发动事件，或只用 OP。每张牌的 OP 只能选一种行动。事件明文给予的追加行动依牌面执行。计分牌只能计分。')+
 pg('对手牌有两种顺序','用对手颜色的牌时，对手执行事件。可按「先结算事件，再选行动」，也可按「先放置影响力」等先用 OP。合格的政经动员能压制对手事件。前提失效时事件不生效。')+
 pg('黄星由另一方决定','受降前用黄牌必须结算日军事件，未出牌者选择目标。投入动员仍先结算黄牌事件。受降后黄牌只剩 OP，不作头条。')+
 pg('牌去了哪里','普通牌结算后入弃牌堆。牌名有 * 的事件发动后移出游戏，只用 OP 仍弃掉。驻场牌发动后留场至取消或到期。点牌库可查弃牌、驻场和移出区。'),
 task(chip('E06'),'你是蓝方。想在南京、武汉、蚌埠分配共 3 点，并在控制南京与武汉时得 1 VP。','只用 2 OP|发动《宁汉合流》事件',1,'牌面事件允许分配 3 点并检查控制。直接用 OP 只得到 2 点行动额度。','先读 E06 的事件文字，左上角的 2 是 OP。'),
 task(chip('E06','E25'),'现在你是红方，有一次合法动员机会。哪张牌能用动员压制事件？','E06 蓝星|E25 黄星|两张都能',0,'动员能压制对手蓝星事件，即使检定失败也压制。黄牌事件照常，由蓝方决定。','分清「对手颜色」和「日军」这两种强制事件。'));
 lesson('放置影响力','敌控格的第一点可能很贵。打破对方控制后，下一点立即重新计价。','E21','34','E21 L27 E10',
 pg('选牌 → 放置影响力 → 选地点','限已有己方影响力或与之直接相邻的中国地点。陆路、铁路一段、跨江和跨海都可以，不能沿铁路跳格。每点放完重看控制与可及范围，可以沿新据点延伸。')+
 table('当下控制|每增加 1 点','己方、无人控制、只有军阀|1 OP','对手或日军控制|2 OP')+
 pg('算好每一步','0 OP 不能放置。可在剩余 OP 尚足时换地点。按「撤回」修正，按「完成放置影响力」或提前结束，剩余 OP 不转作别用。停火通常可放置，但驻场或封锁事件可能改变费用或禁止放置。')+
 pg('境内完全失去据点','若 39 地均无己方影响力，红方可从延安或南昌重建，蓝方可从南京重建。仍需符合槽位、费用及当时限制。'),
 task(scene(site('28　皖南','R2'),'相邻',site('26　★ 南京','B4')),'红方有 3 OP，从皖南向南京放置。第一点付多少？','1 OP|2 OP|不能放入',1,'南京由蓝方控制，支付 2 OP 放红 1。两色各一颗，现在南京无人控制。','已有相邻据点。费用取决于放置前的控制方。'),
 task(scene(site('26　★ 南京','B4','R1'),'余 1 OP'),'再点南京一次会如何？','剩余点数不足|新增一颗红 1|红 1 增至红 2',2,'控制已打平，这次只花 1 OP。因红方尚未满 6，增加既有点数，颗数仍平手。','现在没有人控制南京。别忘了满 6 才能溢位。'));
 lesson('联合会战与铁路支援','先选目标阵营，再选支援地点。OP 决定可调几处，战力来自参战影响力。','M06','45','E07 M15 M38 L15',
 pg('选牌 → 联合会战 → 选目标','一般格或 ★ 均可。先检查时期及停火。前期禁攻日军，中期只攻日军，后期恢复国共交战（蓝白同阵营，任何回合蓝方皆不可攻打白骰，仅红方于前后期可攻打军阀）。至少一颗己方影响力参战。同格己方自动参战，0 OP 只能同格作战。')+
 pg('攻方选援，守方自动协防','每 1 OP 让攻方另选一个合格地点，该地己方全数参战。可直接相邻，或沿畅通铁路不限距离远援铁路目标。守方只有直接相邻的合格同色全部免费协防。支援不搬动影响力。')+
 pg('看哪些地点被锁住','被其他颜色控制的地点不能向外支援，且会截断自己的铁路通路。并列无人控制则可通过。事件断轨会阻止铁路远援。点已选地点可撤回，核对战力后按「掷骰会战」。')+
 fold('军阀联防和交战例外',pg('蓝白同阵营，白色不跨格支援','任何回合蓝方皆不可对白色军阀发动会战或政变（历史卡牌事件如削藩、易帜、收编照牌面执行）；仅红方于前后期可攻打独立军阀、全时期可对军阀政变。蓝白同格时，红攻蓝须计入白色联防，蓝方可先扣白色。蓝攻红白同格时只打红。中期同格非黄者不替日军防守。M15 等特例照牌面。')),
 task(scene(site('14　天津','R4'),site('20　济南','R2','B5'),site('23　★ 徐州','B3')),'后期警戒 5。红方用 2 OP 攻徐州，已选济南。沿天津－济南－徐州铁路，还可调哪一处？','天津红 4|被蓝方控制的北平|不能再调',0,'济南颗数平手，铁路可通。两处外援合计红 6。OP 限制支援处数，不直接加进战力。','济南红 2 和蓝 5 各一颗。未被敌控，便能通车。'),
 task(strip(['攻方支援','4 ＋ 2'],['徐州守军','蓝 3'],['相邻济南','蓝 5']),'假设没有其他协防。掷 d10 前，蓝方基础战力是多少？','3|5|8',2,'徐州蓝 3 加济南蓝 5。平手的济南可以同时让红方支援、蓝方协防。','守方免费计入所有合格的直接相邻同色影响力。'));
 lesson('战力比与伤亡','双方各掷 d10，0 就是 0。算出攻方 A 和守方 D，再比较是否达到两倍或三倍。','L32','5','E18 E09 M16',
 pg('计算最终战力','A ＝ 同格攻方＋所选支援＋d10＋适用修正。D ＝ 同格守军＋相邻协防＋d10＋适用修正。先判三倍，再判两倍。')+
 table('战力比|处理方式','攻达 3 倍|目标守军原位转为攻方，点数不变。','攻达 2 倍|守军扣 A − 2D，至少 1 点。','都不到 2 倍|各扣 1 点。若双方皆达 10，各扣 2 点。','守达 2 倍|攻方扣 D − 2A，至少 1 点。','守达 3 倍|同格攻方被收编，若守方是黄或白则移除同格攻方。若全靠外援进攻，攻方扣 D − 2A，至少 2 点。')+
 pg('谁来分配损失','攻方可从同格或支援的参战颗分配。守方只能扣目标格内参战者，不能扣相邻协防。黄白防守由另一位玩家代选。只扣到可扣的影响力用完。')+
 pg('战功和警戒另算','达两倍以上的红蓝胜方得 1 战功，黄白守胜不计。实体 ★ 分出至少两倍胜负，或双方皆达 10，警戒升 1，同场不重复。'),
 task(strip(['攻方','6 ＋ 6 ＝ 12'],['守方','8 ＋ 4 ＝ 12']),'接续徐州会战，没有其他修正。双方如何扣损？','各扣 1 点|各扣 2 点|平手无伤',1,'双方都达 10，又都未达对方两倍，各扣 2 点。无战功，警戒上升 1 格，最高为 5。','先看倍数，再检查双方是否都达 10。'),
 task(scene(site('23　★ 徐州','B3'),site('20　济南','R2','B5')),'蓝方要把这 2 点损失分配在哪里？','徐州蓝 3 扣至蓝 1|济南蓝 5 扣至蓝 3|两地各扣 1 点',0,'只有目标格内的守军承担伤亡。红方则可在天津与济南的参战影响力间分配。','相邻协防只提供战力，不替目标地承受损失。'),
 task(strip(['攻方 A','14'],['守方 D','6']),'若改掷成 14 比 6，结果如何？','攻方收编全部守军|守方扣 2 点，攻方得 1 战功|守方扣 8 点',1,'14 达到 12，未达 18。故守方扣 14 − 12 ＝ 2 点。可到「试算」改变双方战力。','比较 2D 与 3D。两倍时扣的是超过两倍的部分，至少扣 1。'));
 lesson('政变与平手的代价','指定同一地点内一颗己方影响力，单挑一颗其他颜色。成功要严格高于对方。','L21','6','E11 E18 M31',
 pg('选牌 → 政变 → 指定两颗','同格选发动者与目标，停战区内亦可发动政变，核对后按「掷骰判定」。蓝白同阵营，蓝方全期不可对白骰政变：前期红可对蓝、白、黄，蓝可对红、黄；中期共同抗战禁止国共互相政变（红可对黄、白，蓝只能对日军黄骰）；后期日军已投降退场无黄骰，红可对蓝、白，蓝只能对红方。受事件限制者例外。外交格须 C00 或指定事件（中期亦禁互政变）。')+
 pg('政变直接加 OP','发动总和 ＝ 指定点数＋d10＋OP＋修正。目标总和 ＝ 指定点数＋d10＋修正。0 OP 可发动，没有外援或协防。成功将目标原位换色，保留点数。')+
 pg('失败含平手','移除整颗发动者，事件若保护则保留。非停战区失败无额外惩罚；停战区 ★ 战场（目标非白骰）失败则对手获得 1 VP（含中期对黄骰）。政变不给战功。')+
 pg('★ 战场且非白骰才改警戒','非停战区 ★ 成功降 1、失败无额外惩罚；停战区 ★ 成功升 1（最高 5）、失败对手 ＋1 VP。红方对白骰政变不论何时何区、成败皆无额外影响。一般格与外交格不影响警戒。中期不能对另一玩家政变。'),
 task(strip(['回合','第 3 回合'],['地点','美国外交格'],['红蓝','各一颗']),'红方持正面 C00，这回合能否在美国外交格政变？','可以，固定加 4 OP|不能，外交格仍受共同抗战限制',1,'第 3、4 回合禁止红蓝互相政变，外交格也暂停。可以改用 4 OP 放置外交影响力。','先看回合，再看是否同格。'),
 task(scene(site('37　★ 武汉','R2','B3'),strip(['OP','1'],['双方掷出','各 4'])),'第 5 回合红方发动政变，无其他修正（武汉属非停战区）。两方总和都是 7。','重掷|蓝 3 转红 3|移除红 2，无额外惩罚',2,'7 没有高于 7。整颗红 2 被撤除；非停战区政变失败无额外警戒或 VP 惩罚。','政变没有平手重掷；且停战区 ★ 失败才送对方 1 VP。'),
 task(strip(['地点','武汉 ★'],['原警戒','2'],['改掷','红 5、蓝 4']),'若这次红方以 8 比 7 成功，会发生什么？','蓝 3 转红 3，立即和平判胜|警戒上升，红得 1 战功',0,'★ 政变成功，警戒从 2 降至 1。看当下国运，平手看外交牌，发动者未必获胜。','武汉属华中，警戒 2 时仍可政变。成功会使警戒下降。'));
lesson('政经动员的八格轨道','用整张牌尝试前进一格。奇数格给 VP，偶数格让先到的一方取得特权。','M20','4','E06 E25 L12 L30',
 pg('选合格手牌 → 政经动员','有效 OP 须达下一格门槛。外交牌与 0、1 OP 牌不可用。掷 d10 达标前进一格，未达标留在原格。无论成败都消耗这张牌与一次尝试。')+
 table('格|OP|d10|首达／次达或特权',...mobil.slice(1).map(([op,n,a,b],i)=>[i+1,op,'≥ '+n,a?a+'／'+b+' VP':mobText[i+1]].join('|')))+
 pg('追上就抵销','每回合通常一次。只要自己已到某偶数格、对手还没到该格，就有该格特权。第 2 格可尝试两次，第 4 格能后选头条，第 6 格可弃唯一非计分留牌，第 8 格可用留牌打 AR9。额外轮也可来自事件，不能打 C00。'),
 task(strip(['红方','第 1 格'],['蓝方','起点'],['红方投入','2 OP']),'红方第一次动员，掷出 3。结果如何？','未达 5，失败|升到第 2 格，本回合还可再试一次',1,'第 2 格门槛为 2 OP、掷出至少 3。红方先到，当回合就能用第二次机会。','看下一格的门槛，不是所在格的门槛。'),
 task(strip(['红方','第 3 格'],['蓝方','刚到第 2 格']),'下一回合红方还有两次机会吗？','没有，蓝方已追上第 2 格|有，红方总格数较高',0,'偶数格特权逐格判定。蓝方已到第 2 格，双方都回到每回合一次。','第 2 格要看对手是否也已到第 2 格。'));
 lesson('建立、移除与转移战场','★ 决定哪里值得争，也会改变政变和会战对警戒的影响。','L47','347','L46 L47 L48',
 pg('出一张牌，选一项布局','限有己方影响力的中国地点，不必控制。可以在停火区操作。对手和黄牌强制事件照常，其余 OP 作废。')+
 table('行动|费用|操作','移除战场|2 OP|点实体 ★，可移除最后一格。','建立战场|3 OP|点一般格，让它成为 ★。','战略转移|4 OP|先点实体 ★，再点一般格。两端都要有己方影响力。')+
 pg('看两地试算再确认','转移可同区、跨区、不相邻。两地同时生效，确认前可重选。只改 ★，不移动影响力，不改控制、警戒或停火，也不立即得分。')+
 pg('下一轮可以再做','没有每回合次数或星数增减上限，每次另出一张牌。同一地可反向操作，固定战场也可移除。变更跨回合永久保留，直到后续布局或事件再改。'),
 task(scene(site('21　★ 青岛','B6','B1','R1'),site('26　南京','R3')),'南京先前已被撤星。红方想在一次行动内把青岛的 ★ 移到南京。选哪个行动？','2 OP 移除|3 OP 建立|4 OP 战略转移',2,'先点青岛，再点南京。青岛虽为蓝方控制，但红方有一颗影响力就能移出。','建立和移除各只改一地，要一次改两地就选转移。'),
 task(scene(site('21　青岛','B6','B1','R1'),site('26　★ 南京','R3')),'确认后立即发生什么？','红方立刻得 1 VP|南京成为战场，控制与影响力不动',1,'下一次相关政变、会战和计分会使用新位置。此刻不会移动国运。','看试算与实际入帐的差别。'));
 lesson('美苏外交牌的两种用途','C00 放在手牌之外。你可以先争取外援，或把现有的外交优势用在中国版图。','C00','6','C00 M34',
 pg('每次选一种模式','红方开局另持正面牌，只能在正常行动轮使用，不能作头条、动员、AR9 或一般弃牌。结算后背面交对手，下回合翻正。谁持有都不计手牌上限。')+
 pg('折冲大国外交 · 固定 4 OP','选「外交影响力」或「外交政变」。只限两个外交格，放置无须相邻。红在苏、蓝在美且未被敌控，1 OP 加 1 点，其余每点 2 OP。外交政变限前、后期双方同格，发动加 4，失败撤骰，不影响警戒。第 3、4 回合仍可放置外交影响力。')+
 pg('强权外援 · 4 至 6 OP','中国地点可选放置、会战、政变或布局。每控制一个外交格加 1 OP。放置时额外 1 点限对应投射地点，仍须符合可及与容量。会战增加支援处数，政变加总值，布局只做一项。')+
 table('外交格|投射地点',...dip.map(i=>name(i)+'|'+projection[i].map(name).join('、'))),
 task(scene(site('莫斯科','R2'),site('华盛顿','R1','B4')),'红方现在用 C00 在中国境内政变，能加多少 OP？','4 OP|5 OP|6 OP',1,'只控制苏联格。美国格红蓝各一颗，无人控制。基础 4 加 1 ＝ 5。','要控制外交格才有加成。同格有一颗并不保证控制。'),
 task(strip(['持有者','蓝方'],['外交牌','刚收到背面'],['普通手牌','8 张']),'第一回合红方刚用完 C00。蓝方收到后怎么处理？','保留 8 张，下回合才可用 C00|先弃一张，下一轮就打 C00',0,'转交也不占手牌。下一回合翻正，特殊事件另依牌面。','「下一轮」与「下一回合」不同，C00 始终在手牌之外。'));
 lesson('警戒、停火与战功','警戒越低，能主动交战的战区越少。降到 1 就立刻结束。','L36','67','M31 L14 L36 L35',
 table('警戒|可主动发动会战的战区（停火区仍可政变与支援）','5|四区全开','4|东北、华北、华中','3|东北、华中','2|仅华中','1|全面和平，立即判胜')+
 pg('停火不会冻结版图','停火区禁止主动发动会战，但仍可派兵跨区支援、进行政变、放置影响力、改变战场、破坏／修复铁路、计分或执行事件。卡牌事件在停火区触发会战时，攻方可支援、守方不得协防。外交格不属四区。')+
 pg('当场升降，最高 5','实体 ★ 政变（目标非白骰）：非停战区成功降 1、失败无惩罚；停战区成功升 1、失败对手 ＋1 VP。会战在实体 ★ 有任一方达两倍，或任一地双方战力都达 10，升 1。即使两条皆中，每场也只升 1。L14、L36 的降警戒效果最低到 2。')+
 pg('回合末先算战功','红蓝各最多 5，事件给的也计入。领先者得战功差额 VP，然后归零。只有归零前双方都为 0 才休兵、警戒降 1。战功相同但非零不算休兵。'),
 task(strip(['警戒','3'],['地点','南京 ★'],['战区','华东']),'要在南京进行一般行动，哪一项被禁止？','发动政变|主动发动会战|移除 ★',1,'华东停火仅禁止主动发动会战，仍可政变、支援或布局。','停火区禁开战，但开放政变与派兵支援。'),
 task(strip(['红方战功','2'],['蓝方战功','2'],['警戒','2']),'回合末没有其他效果。会立即和平吗？','不会，警戒维持 2|会，战功相抵就是 0',0,'双方都有战功。差额为 0 只代表没有 VP 变动。','休兵检查双方原来的战功，不检查差额。'));
 lesson('事件中的特殊操作','遇到选择时，先读行动区的指示。事件的具体指示优先于一般规则。','M24','3457','E35 E36 M19 M29 M31 M38 L05 L13',
 pg('选择、增援与扣除','依序选地点、阵营或指定的一颗。总量分配可逐点，指定多个不同地点则不可重复。减至 0 即移除。收编保留点数。若允许「最多」或「可」，可略过后续。无合法目标则跳过该部分。')+
 pg('拆分、合并与移动','拆分选一颗及两个新点数，合并选同地同色，均不改总点数但可能换控制。调动依牌面扣来源再加目的地。中断铁路要指定路段。事件会战或政变依指定对象、支援上限、修正与停火例外进行。')+
 pg('看牌、换牌及指定下轮','依事件选择可看的牌、指定弃牌、交换、抽回或迫使对手下轮仅用 OP。私下情报不公开。遇到强制出牌或事件让对手选目标，依目前提示换手。')+
 fold('封锁与驻场何时解除',pg('M19 与 M29','受封锁方在行动轮弃一张有效 2 OP 以上非计分牌，掷出至少 4 解除，本轮结束。若无合格牌，只能打计分牌，无牌则略过，该状态回合末解除。M26、M20 也能分别解掉 M19、M29。')+pg('M31 抗日民族统一战线','第 3、4 回合禁止国共互相政变。M31 驻场时，E05、E12 等事件仍可能因国共摩擦先扣 1 VP。驻场牌可被特定事件、控制条件或时期切换取消。')),
 task(scene(site('一般格','R4','B2')),'红方执行 E35，选择把红 4 拆成红 2 和红 2。哪一项改变了？','红方总点数上升|红方取得控制，总点数不变',1,'红方有空槽作合法拆分。由一对一变成二对一，红方仍只有 4 点。','拆分只改变颗数。'),
 task(scene(site('一般格','R2','R2','B2')),'若蓝方接着发动 E36，合并两颗红 2 呢？','回到一比一，无人控制|蓝方直接取得控制',0,'红方合计 4 点，符合合并门槛。回到红 4 对蓝 2，双方各一颗。','合并不会消灭整个颜色。'));
 lesson('扩充八张战略布局事件','先判断卡牌能改哪一类地点，再看是移动、建立、保护或移除战场。','E38','347',expansionIds.join(' '),
 pg('前期 · 铁路和农村','E37 在有蓝方影响力的铁路一般格加 2 点，同区有非铁路战场就移来，否则直接建立。E38 在合格且非台湾的非铁路一般格增援，可依条件拆分，再从有红方影响力的铁路战场移星。若该区红方控制至少两个非铁路格，也可移除同区合格铁路战场。')+
 pg('中期 · 日军改变焦点','M39 在上海为一般格时立星并尝试放黄 3。满槽红蓝黄同格时红蓝各掷，较低者撤一颗，平手只立星。M40 撤华东或华中日军所在或相邻的 ★，可扣非黄至多 2 点再加黄 2。撤后剩至多两星，该区本回合禁建立及移入。M41 东北日军增援后可移星，若日军控制至少三个实体战场，出牌者失 1 VP。')+
 pg('后期 · 保护和调处','L46 让蓝方在有蓝方影响力的地点建立 ★ 或强化既有 ★，再处理蓝方控制战场红方损失。驻场时保护蓝方控制战场，L24 或 L33 可解除。L47 可转移并增援，红方转移降为 3 OP，当回合攻打移入地＋1。蓝方控制延安与太行时取消。L48 在同区移除一至两个无人控制或红蓝同在的合格 ★ 共得 1 VP，或在至多两星的战区重建立星并加 1 点。'),
 task(strip(['事件','M40'],['华东','3 ★ → 2 ★'],['本回合','尚未结束']),'接下来能不能从其他战区转移 ★ 进华东？','只要有 4 OP 就能|本回合不能',1,'移入也受封锁。这是事件限定的例外，回合结束后封锁解除，移除的 ★ 不会复原。','M40 同时禁止建立和移入。'),
 task(strip(['驻场','L47'],['红方转移','3 OP'],['双方据点','两端都有红方影响力']),'红方转移后，本回合攻打移入地有什么优势？','攻方战力修正＋1|立即得 1 VP',0,'这是本回合的进攻加成。移动 ★ 本身不会得分。','看 L47 的驻场效果，再分清战力和 VP。'));
lesson('第 4 回合末的日本受降','同样是日军控制，东北、关内与台湾的接收方式不同。先确认地点编号。','M17','7','M17 L07 M25',
 pg('先算战功和休兵','若尚未触发胜利，才执行 1945 年受降。先处理日军，保留原有红、蓝、白影响力与战场状态，再进入第 5 回合。')+
 table('区域|处理所有黄色影响力','东北 01–09|全部撤除，有撤除黄骰的地点各放 1 颗红 1。','关内 10–29、31–39|全部撤除，有撤除黄骰的地点各放 1 颗蓝 1（不论原黄骰颗数）。','台湾 30|撤黄、放蓝 2。若 M17 驻场，另放一颗蓝 1，仍受三槽限制。')+
 pg('换回国共决战','受降后日军事件失效，黄牌只作 OP 使用。第 5 回合加入后期牌并补到 10 张，每轮红先蓝后。东北与关内分别接收后，正式进入国共大决战。'),
 task(scene(site('06　★ 沈阳','Y4','W2'),site('21　青岛','Y4','Y1')),'受降后，沈阳与青岛各新增什么影响力？','沈阳红 1、青岛蓝 2|沈阳红 1、青岛蓝 1|沈阳 0、青岛蓝 2',1,'沈阳在东北，撤黄后放 1 颗红 1；青岛在关内，撤黄后只放 1 颗蓝 1（不再按黄骰颗数叠加）。','东北接收放红 1，关内每格上限只放 1 颗蓝 1。'),
 task(scene(site('30　台湾','Y4'),'M17 驻场'),'台湾有足够空槽，结算后是哪种配置？','一颗蓝 3|一颗蓝 2|蓝 2 与蓝 1',2,'两颗分开放置。总点数 3，但双骰比单颗更稳固。','开罗宣言额外再放 1 颗蓝 1。'));
 lesson('战区计分与支配','先数控制地点，再数其中的战场。各自取最高一级基本分，最后只把分差记入国运。','L31','7','E01 E02 E03 E04 L01 L02 L03 L04',
 pg('什么时候入帐','地图计分框只供试算。打出计分牌或进入第 7 回合末总计分才入帐。前期和后期各四张。以当前有效战场为准，旧牌面列出的固定名单不适用。')+
 table('战区|在场|支配|全控',...zones.map((z,k)=>[z,...thresholds[k]].join('|')))+
 pg('四个等级不累加','没有控制任何地点得 0 分。控制至少一地即在场。支配须控制地点较多、战场较多，且至少控制一个一般格。全面控制须掌握所有有效战场，且控制地点较多。')+
 pg('每个控制的有效 ★ 再加 1','未达支配也有战场加分。控制地点只算红蓝各自控制的格，不算并列或只在场的影响力。华东全控只有在 L03 结算时才会直接判胜。'),
 task(strip(['华北共','5 ★'],['红方控制','4 地 · 3 ★'],['蓝方控制','3 地 · 1 ★']),'红方高于蓝方且有一个一般格。红方共得几分？','3 分|9 分|11 分',1,'符合支配，基本 6 分再加 3 颗星，合计 9。尚未掌握全部 5 个战场。','查华北的支配分，再加红方控制的 3 颗星。'),
 task(strip(['红方','6 ＋ 3'],['蓝方','3 ＋ 1']),'同一个华北，计分会使国运如何移动？','向红方移 5 格|向红方移 9 格|向蓝方移 4 格',0,'红方 9，蓝方 4，差额为 5。可到「试算」亲手改变控制与战场位置。','把两方分数相减。'));
 lesson('零战场与事件星号','最后一个实体战场消失，整区的计分上限就会改变。','L18','37','E17 L18 L03',
 pg('零战场只计在场','没有实体 ★ 时，控制至少一地各得在场分。无战场加分、支配或全控，华东也不能直胜。一般格照常可交战，仍受时期与停火限制。建立或移入第一个实体 ★ 后恢复一般计分。')+
 pg('两种只在计分时生效的 ★','E17 驻场且红方控制南昌，南昌列入华中战场。L18 驻场且蓝方控制台湾、红方未控制美国外交格，台湾列入华东战场。同地只计一次，零实体战场时两种效果暂停。')+
 pg('实体和计分星号的差别','事件计分星号单独存在时不能移除或转移，也不使政变或会战改变战场警戒。台湾可开局轮选或通过布局成为实体战场，与上海、杭州跨海相邻。'),
 task(strip(['华东','零实体 ★'],['红方','控 4 地'],['蓝方','控 3 地']),'若现在结算 L03，双方都在场，谁获胜？','红方直接获胜|各得 3 分，无人直胜',1,'没有实体 ★，只能算在场。双方分差为 0，国运不变。','没有目标不能视为掌握全部目标。'),
 task(strip(['红方','控 4 地、唯一 ★'],['蓝方','控 3 地'],['事件 ★','无']),'红方在自己控制的南京重建唯一 ★。接着会怎样？','立刻获胜|等到结算 L03 时仍全控才直胜',1,'新星号让全控条件成立，布局本身不计分。若蓝方控制台湾且 L18 生效，红方还要处理台湾这颗计分星。','成立全控条件与触发立即胜利是两个时点。'));
 lesson('留牌、和平与终局','先检查有没有提前结束，再进行第七回合总计分。两种平手用不同方式决胜。','L35','47','L03 C00 L30',
 pg('先处理额外轮和留牌','动员第 8 格或特定事件可多给一次额外行动轮，可打出留牌或选择保留。第 6 格特权可弃最后一张非计分牌。回合末违规留下计分牌立即败北，最后行动轮因事件才抽进且已无机会打出的例外。若还能在额外行动轮打出该计分牌，放弃出牌仍算违规。双方同时违规，网页版先比国运，平手看外交牌。')+
 pg('提前结束的三条路','国运到一方 20 VP，该方立即胜。后期 L03 结算时全控华东者胜，不一定是出牌方。警戒降到 1 时立即和平，只比当时国运，平手由持 C00 者胜，不再进行四区及外交加分。')+
 pg('仍未判胜才结算第 7 回合','战功差额入帐后检查休兵。若尚未结束，依东北、华北、华东、华中计分，仍保留所有布局。华东按一般分数算。最后 C00 持有者加 1 VP。国运领先者胜，仍平手由红方胜。'),
 task(strip(['国运','0 VP'],['警戒','2 → 1'],['外交牌','蓝方持有']),'第 7 回合休兵触发和平。谁赢？','蓝方立即胜|红方立即胜|先算四区',0,'和平终局不再结算四区。国运为 0，由持外交牌的蓝方直接胜。','警戒 1 优先，和平平手看 C00。'),
 task(strip(['四区已计','红方＋1'],['警戒','3'],['外交牌','蓝方持有']),'另一局正常结算，蓝方再获外交牌 1 VP 后平手。谁胜？','蓝方|红方',1,'这次没有触发和平。外交牌已经给分，正常终局仍平手归红方。','只有和平终局的平手才直接看持牌者。'));
 lesson('从练习走进第一局','先用入门难度走完一回合。每次出牌前，先决定要改变哪个地点或哪一条轨道。','E07','8','',
 pg('自己下令或轮流操作','选阵营及难度，按「开始 AI 对战」。选蓝方时电脑先行。想同机双人就选「同机双人」，依遮牌画面交接。手牌可左右滚动，若无可用选项，先看当前轮到谁和行动提示。')+
 pg('地图和战报','滚轮、双指或 ＋／− 缩放，拖曳平移。准星定位战区，眼睛切换检视。点地点查相邻，点国运看战功与动员。从「记录」展开一笔出牌，查看事件顺序、OP 用途、增援、修正、掷骰和分配损失。')+
 pg('观战与快速模拟','AI 对 AI 观战可在换边前查战报，再按确认。「AI 快速」只改速度。快速模拟则选双方难度与 1、10、100 局或连续，不必确认换边。停止时未完局不列入胜率。「对战信息」可检视各模式记录。')+
 pg('保留自己的进度','对局自动保存在目前浏览器。换设备或换档前，先从选单导出 JSON，再到新页面导入。文件内含双方暗牌。教学进度另存，不改正式对局。'),
 task(strip(['最后一轮','AR6'],['手牌','E04、E18'],['额外行动','无']),'你还有一张华中计分牌和一张事件牌。没有其他效果时，该先怎么办？','打出 E04 结算华中|用 E18 进行政变，把 E04 留到下回合',0,'就算计分会失分，违规留牌仍会直接输掉整局。每回合先安排所有计分牌。'),
 task(strip(['目标','研究对手支援'],['模式','双方 AI'],['希望','换边前暂停']),'要逐手看 AI 的决策，该选哪个模式？','快速模拟 100 局|AI 对 AI 观战',1,'选「AI 对 AI 观战」，在每次换边前阅读详细战报。要自己试第一局，可关闭教学回到牌桌。','快速模拟会直接跑到判胜。'));
// Course progress is local to this browser and independent of match saves.
const key='destiny.tutorial.v1';
let currentLesson=0,step=0,solved=false,done=new Set(),section='lesson',query='',cardQuery='',topic='battle',cardSet='',returnView='lesson';
try{
 const v=JSON.parse(memory(key));
 if(v&&lessons[v.index]&&Number.isInteger(v.index)){
  currentLesson=v.index;
  done=new Set(v.done.filter(k=>Number.isInteger(k)&&lessons[k]));
  if(Number.isInteger(v.step)&&lessons[currentLesson].tasks[v.step])step=v.step;
  solved=v.solved===true;
 }
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify({index:currentLesson,step,solved,done:[...done]}))}catch{}
}
const button=(action,label,cls='')=>'<button type="button" data-tu="'+action+'" class="'+cls+'">'+label+'</button>';
const num=i=>String(i+1).padStart(2,'0');
const list=(a,fn)=>a.map(fn).join('');
const currentTask=()=>lessons[currentLesson].tasks[step];
const contextIndex=()=>now()?.diplomatic?12:now()?.battleLog!=null?8:now()?.label?.includes('政变')?9:now()?.label?.includes('动员')?10:now()?.label?.includes('计分')?17:now()?.event&&isExpansion(now().event)?15:({
 draft:2,setup:3,headline:4,turn:5,place:6,battle:7,support:7,damage:8,coup:9,extra:19,layout:11,select:14,split:14,merge:14,gain:14,convertPick:14,transfer:14,menu:14
})[now()?.type]??(S.winner?19:20);
function jump(i){
 if(!lessons[i])return;
 currentLesson=i;step=0;solved=false;save();show()
}
function frame(content,tab){
 section=tab;
 const tabs=[['index','目录'],['lesson','上课'],['practice','演练'],['lab','试算'],['cards','卡牌'],['book','规则书']];
 popup('<div class="tuBar"><b>'+icon('book')+' 互动教学</b><div class="tuTabs">'+list(tabs,([id,label])=>button(id,label,id===tab?'selected':''))+'</div><span>完成 '+done.size+' / '+lessons.length+'</span></div>'+
 '<div class="tuTrack"><i style="width:'+done.size/lessons.length*100+'%"></i></div><div class="tuBody" tabindex="-1">'+content+'</div>','tuDialog');
 D.setAttribute('aria-label','中国之命运互动教学');
 D.querySelector('.tuBody').focus({preventScroll:true})
}
const here=()=>live&&lobby.hidden?button('go:'+contextIndex(),'目前步骤 · '+lessons[contextIndex()].title,'tuTag'):'';
function catalog(){
 frame('<div class="tuHeading"><h2>课程目录</h2><div>'+btn('guide','实战攻略','tuTag')+' '+here()+'</div></div><input type="search" id="tuSearch" placeholder="搜索规则，例如　铁路、支配、停火" aria-label="搜索课程"><div id="tuContents"></div><p class="tuMuted">勾号代表完成本课全部练习。点击任一课可重练，或按「上课」继续。</p>','index');
 D.querySelector('#tuSearch').value=query;filterLessons()
}
function filterLessons(){
 const q=query.trim().toLowerCase();
 D.querySelector('#tuContents').innerHTML=list(groups,(title,g)=>{
  const items=list(lessons,(l,i)=>groupFor(i)===g&&[l.title,l.lead,l.body.replace(/<[^>]*>/g,''),...l.cards,...l.tasks.map(t=>t.prompt+t.why+t.hint)].join(' ').toLowerCase().includes(q)?
    button('go:'+i,'<span>'+num(i)+'</span>'+l.title+(done.has(i)?'<b aria-label="完成">✓</b>':''),i===currentLesson?'tuNow':''):'');
  return items?'<section><h3>'+title+'</h3>'+items+'</section>':''
 })||'<p>没有符合的课程。可试着缩短关键字，或到「卡牌」查询牌号。</p>'
}
function show(){
 const i=currentLesson,l=lessons[i],g=groupFor(i);
 const refs=([0,7,8].includes(i)?button('practice','亲手演练徐州会战','tuTag'):'')+list([...l.pages],p=>button('page:'+p,'规则第 '+p+' 页','tuTag'))+list(l.cards,id=>button('face:'+id,id+' '+cardName(id),'tuTag'));
 frame('<div class="tuHero" style="background-image:linear-gradient(90deg,#102331 12%,#102331 45%,#10233122),url('+art(l.cover)+')"><div><small>'+groups[g]+'　／　'+num(i)+' · '+lessons.length+'</small><h2>'+l.title+'</h2><p>'+l.lead+'</p></div></div>'+
  '<div class="tuColumns"><div class="tuNotes">'+l.body+'<div class="tuRefs">'+refs+'</div></div>'+
  '<div class="tuDrill" id="tuDrill"></div></div>'+
  '<div class="tuFoot">'+(i?button('go:'+(i-1),'上一课'):button('index','全部课程'))+here()+(i<lessons.length-1?button('go:'+(i+1),'下一课 · '+lessons[i+1].title):button('finish','查看进度'))+'</div>','lesson');
 drill()
}
function drill(){
 const t=currentTask(),last=step===lessons[currentLesson].tasks.length-1;
 D.querySelector('#tuDrill').innerHTML='<div class="tuDrillTop"><b>情境练习　'+(step+1)+' / '+lessons[currentLesson].tasks.length+'</b>'+button('reset','重练本课')+'</div>'+t.view+
 '<h3 tabindex="-1">'+t.prompt+'</h3><div class="tuChoices">'+list(t.choices,(label,i)=>'<button data-tu="pick:'+i+'" '+(solved?'disabled':'')+' class="'+(solved&&i===t.right?'tuCorrect':'')+'"><b>'+('ABC'[i])+'</b>'+label+'</button>')+'</div>'+
 '<div class="tuReply" role="status">'+(solved?'<b>答对了　</b>'+t.why:'')+'</div>'+
 (solved?button('next',last?(currentLesson===lessons.length-1?'查看进度':'进入下一课'):'下一步','tuPrimary'):'')+
 ([8,9,17,18].includes(currentLesson)?button('try:'+({8:'battle',9:'coup'}[currentLesson]||'score'),'换一组数字试算','tuTry'):'')
}
function pick(i){
 if(solved)return;
 const t=currentTask(),box=D.querySelector('#tuDrill');
 if(i!==t.right){
  box.querySelectorAll('.tuChoices button').forEach((b,k)=>b.classList.toggle('tuWrong',i===k));
  box.querySelector('.tuReply').innerHTML='<b>再试一次　</b>'+t.hint
 }else{
  solved=true;if(step===lessons[currentLesson].tasks.length-1)done.add(currentLesson);
  save();drill();D.querySelector('.tuBar span').textContent='完成 '+done.size+' / '+lessons.length;
  D.querySelector('.tuTrack i').style.width=done.size/lessons.length*100+'%';
  D.querySelector('[data-tu="next"]').focus({preventScroll:true})
 }
 box.querySelector('.tuReply').scrollIntoView({block:'nearest'})
}
function finish(){
 const left=lessons.findIndex((_,i)=>!done.has(i));
 frame('<div class="tuEnd"><div>'+badge(R)+badge(B)+'</div><h2>'+(left<0?'已完成全部课程':'已完成 '+done.size+' / '+lessons.length+' 课')+'</h2><p>'+(left<0?'开局先看计分牌，行动前确认警戒。回到牌桌后仍可从「规则」随时查阅教学。':'可以继续未完成的练习。关闭教学不会改变对局。')+'</p>'+
 (left<0?'':button('go:'+left,'继续第 '+num(left)+' 课','tuPrimary'))+btn('close',live&&lobby.hidden?'返回本局':'返回选局画面','tuPrimary')+button('index','查看目录','tuTry')+'</div>','lesson')
}
function cards(){
 frame('<div class="tuHeading"><h2>卡牌查阅</h2>'+button('lesson','返回课程','tuTag')+'</div><input type="search" id="tuCards" aria-label="搜索牌名或编号" placeholder="输入牌名或编号，例如　华东、E37"><div class="tuRow">'+list(['','C','E','M','L'],(v,k)=>button('set:'+v,['全部 128','外交','前期','中期','后期'][k],v===cardSet?'selected':''))+'</div><div id="tuResults"></div>','cards');
 D.querySelector('#tuCards').value=cardQuery;filterCards()
}
function filterCards(){
 const ids=Object.keys(CARDS).filter(id=>id.startsWith(cardSet)&&(id+cardName(id)).toLowerCase().includes(cardQuery.trim().toLowerCase()));
 D.querySelector('#tuResults').innerHTML=list(ids,id=>button('face:'+id,'<small>'+id+'　'+color[CARDS[id].col]+(scoring(id)?'':' · '+CARDS[id].ops+' OP')+'</small><b>'+cardName(id)+'</b>'))||'<p>这个范围查无卡牌。请改选「全部 128」或更换关键字。</p>'
}
let returnScroll=0;
function reference(type,k){
 if(section==='lesson'||D.querySelector('#tuResults')){returnView=section;returnScroll=D.querySelector('.tuBody').scrollTop}
 const back=button('back',returnView==='cards'?'返回查询':'返回课程','tuTag');
 const book=type==='page';
 const controls=book?list(range(1,8),n=>button('page:'+n,n,n===+k?'selected':'')):'';
 const c=CARDS[k],text=book?bookNote(k)+'点击页面可切换放大。':scoring(k)?'依当前战场计分。仅最后行动轮因事件抽入且已无合法出牌机会时，才可留至下回合。':k==='C00'?'另持，不占手牌。使用后背面交给对手。':
  (c.col==='W'?'双方都能选事件或 OP。':c.col==='Y'?'受降前由未出牌者处理事件，受降后只用 OP。':'己方可选事件或 OP。对手用 OP 时通常强制发动事件，动员可压制。')+(c.stay?'事件发动后驻场。':c.once?'事件发动后移出游戏。':'');
 frame('<div class="tuRow">'+back+controls+'</div><p class="tuMuted">'+text+'</p><div class="tuRef">'+(book?'<button data-tu="zoom" aria-label="切换规则书页面大小"><img alt="规则书第 '+k+' 页" src="'+path('rules/p-'+k+'.jpg')+'"></button>':printed(k))+'</div>',book?'book':'cards')
}
const demos={battle:'联合会战',coup:'政变',score:'战区计分'};
const input=(label,id,v,min,max)=>'<label>'+label+'<select id="tu'+id+'">'+list(range(min,max),n=>'<option '+(v===n?'selected':'')+'>'+n+'</option>')+'</select></label>';
const check=(label,id,v)=>'<label><input type="checkbox" id="tu'+id+'" '+(v?'checked':'')+'>'+label+'</label>';
let owners,starsDemo,zDemo=2;
function initRegion(){
 owners={};starsDemo=new Set(anchors1927.concat([8,19,20,36]));
 area(zDemo).forEach((i,k)=>owners[i]=[R,B,null,R,R,B,null,R,B,null,null][k])
}
function lab(){
 const b=topic==='battle',s=topic==='score';
 if(s)initRegion();
 frame('<div class="tuHeading"><h2>规则试算</h2>'+button('lesson','返回课程','tuTag')+'</div><div class="tuRow">'+list(Object.keys(demos),k=>button('try:'+k,demos[k],topic===k?'selected':''))+'</div>'+
 (s?'<p>点地名轮换红方控制、蓝方控制、无人控制。点星号切换战场，观察哪一方取得支配。此处不套用驻场事件。</p><div class="tuRow" id="tuZones"></div><div id="tuArea"></div>':
 '<p>'+(b?'输入已包含支援与协防的点数，调整掷骰和事件修正。':'以前期或后期红方对蓝方发动政变为例。中期禁止国共互相政变。可改变单颗点数、OP 或掷骰，比较成败。')+' 试算假设地点可交战，未套用特殊保护。</p><div class="tuInputs">'+
 input(b?'进攻点数':'红方点数','A',b?6:2,1,b?126:6)+input('攻方 d10','X',b?6:4,0,9)+input('攻方修正','M',0,-3,10)+
 input(b?'防守点数':'蓝方点数','D',b?8:3,1,b?180:6)+input('守方 d10','Y',4,0,9)+input('守方修正','N',0,0,10)+
 (b?check('攻方在同格','local',false)+check('黄白防守','neutral',false):input('使用 OP','op',1,0,6))+check('实体战场 ★','star',true)+input('原警戒','alert',b?4:2,2,5)+'</div>')+
 '<div id="tuCalc" aria-live="polite"></div>'+button('lab','还原范例','tuTry'),'lab');
 calc()
}
function calc(){
 const val=id=>+D.querySelector('#tu'+id).value,yes=id=>D.querySelector('#tu'+id).checked;
 if(topic==='score'){
  const nodes=area(zDemo);
  D.querySelector('#tuZones').innerHTML=list(zones,(z,k)=>button('zone:'+k,z,k===zDemo?'selected':''));
  D.querySelector('#tuArea').innerHTML=list(nodes,i=>'<div class="tuOwn'+(owners[i]||'')+'">'+button('owner:'+i,name(i)+' · '+(owners[i]?color[owners[i]]:'无'))+button('star:'+i,starsDemo.has(i)?'★':'☆')+'</div>');
  const total=nodes.filter(i=>starsDemo.has(i)).length;
  const count=(p,star)=>nodes.filter(i=>owners[i]===p&&(!star||starsDemo.has(i))).length;
  const one=p=>{
   const n=count(p,false),s=count(p,true),r=regionRank(n,s,count(other(p),false),count(other(p),true),total);
   return {points:(thresholds[zDemo][r-1]||0)+s,rank:r,text:color[p]+'控 '+n+' 地 '+s+' ★ · '+['未在场','在场','支配','全面控制'][r]}
  };
  const r=one(R),b=one(B),diff=r.points-b.points;
  D.querySelector('#tuCalc').innerHTML=strip([r.text,r.points+' 分'],[b.text,b.points+' 分'],['差额',diff?(diff>0?'红':'蓝')+' ＋'+Math.abs(diff):'平手'])+
    (!total?'零战场，只计在场。':total+' 个实体战场。'+(zDemo===2&&(r.rank===3||b.rank===3)?'此刻结算 L03，'+(r.rank===3?'红':'蓝')+'方立即胜利。':'双方各取最高等级，再加控制的战场数。'));
  return
 }
 const b=topic==='battle',op=b?0:val('op'),A=Math.max(0,val('A')+val('X')+val('M')+op),Dfn=Math.max(1,val('D')+val('Y')+val('N'));
 let delta=0,what;
 if(b){
  const tier=A>=3*Dfn?2:A>=2*Dfn?1:Dfn>=3*A?-2:Dfn>=2*A?-1:0,major=A>=10&&Dfn>=10;
  what=['守方达三倍。'+(yes('local')?(yes('neutral')?'移除同格攻方。':'收编同格攻方。'):'外援应扣 '+Math.max(2,Dfn-2*A)+' 点。'),'守方达两倍。进攻方应扣 '+Math.max(1,Dfn-2*A)+' 点。','血战，各扣 '+(major?2:1)+' 点。','攻方达两倍。目标守军应扣 '+Math.max(1,A-2*Dfn)+' 点。','攻方达三倍。收编目标守军。'][tier+2]+(tier>0?'攻方战功＋1。':tier<0&&!yes('neutral')?'守方战功＋1。':'无战功。');
  delta=major||yes('star')&&tier!==0?1:0
 }else{
  what=A>Dfn?'政变成功。蓝 '+val('D')+' 原位转为红 '+val('D')+'。':(A===Dfn?'平手算失败。':'政变失败。')+'移除发动的红 '+val('A')+'（非停战区无额外惩罚；停战区 ★ 失败对手 +1 VP）。';
  delta=yes('star')?(A>Dfn?-1:0):0
 }
 const level=Math.min(5,val('alert')+delta);
 D.querySelector('#tuCalc').innerHTML=strip(['攻方总和',A],['守方总和',Dfn],['警戒',val('alert')+' → '+level])+what+(level===1?'立即依国运判定和平胜负。':'')
}
// Guided example from rulebook p.5, fixed dice. This is a separate miniature board.
let practice;
function rehearse(cmd='start'){
 if(cmd==='start'||!practice)practice={phase:0,aid:[],loss:0,tianjin:4,jinan:2,xuzhou:3};
 const a=practice;
 let hint='';
 if(cmd==='card'&&a.phase===0)a.phase++;
 if(cmd==='battle'&&a.phase===1)a.phase++;
 if(cmd==='event')hint='E35 的事件是拆分。这次要用它的 2 OP 发动「联合会战」。';
 if(cmd==='place')hint='放置影响力能改变当地点数。要调动外援作战，请选「联合会战」。';
 if(cmd==='roll'&&a.phase===3){
  if(a.aid.length!==2)hint='先调齐两处支援。济南没有被蓝方控制，北面的天津可以穿过济南。';
  else a.phase++
 }
 if(cmd==='assign'&&a.phase===4)a.phase++;
 if(cmd==='reselect'&&a.phase===3){a.phase=2;a.aid=[]}
 const i=Number(cmd);
 if(i){
  if(a.phase===2){
   if(i===23)a.phase++;
   else hint='本次任务是攻击徐州的蓝 3。请点击标有 ★ 的徐州。'
  }else if(a.phase===3){
   if(i===13)hint='北平由蓝方控制，红 3 被锁在当地，不能向外支援。';
   else if(i===23)hint='徐州是目标。试着点击红方可以支援的天津和济南。';
   else a.aid=a.aid.includes(i)?a.aid.filter(j=>j!==i):[...a.aid,i]
  }else if(a.phase===5){
   const k=i===14?'tianjin':i===20?'jinan':null;
   if(!k||!a[k])hint='只可扣除天津或济南仍在场的红方参战影响力。';
   else{a[k]--;a.loss++;if(a.loss===2)a.phase++}
  }else if(a.phase===6){
   if(i===23){a.xuzhou--;if(a.xuzhou===1)a.phase++}
   else hint='守方伤亡只能由目标格承受。济南的蓝 5 虽协防，仍不会受伤。'
  }
 }
 const choice=(cmd,label,cls='')=>button('do:'+cmd,label,cls);
 const instructions=[
  '先出一张牌。点击白星 E35，准备用它的 2 OP。',
  '选择出牌方式。这次要调集两处支援，发动一次会战。',
  '指定目标。点击铁路线上的徐州，攻击当地蓝方。',
  '点击两个红方支援地点，再按「掷骰会战」。重按可撤回。',
  '攻守都达 10，却没有人达到两倍。双方各扣 2 点，警戒已在上限 5，无战功。',
  '分配攻方伤亡。每按一次红方参战地点扣 1 点，尚须扣 '+(2-a.loss)+' 点。',
  '换蓝方分配守方伤亡。每按一次目标格扣 1 点，尚须扣 '+(a.xuzhou-1)+' 点。',
  '会战结束。检查支援地点是否因扣损而改变控制。'
 ];
 const node=(j,label,units)=>{
  const enabled=[2,3,5,6].includes(a.phase);
  const mark=j===23&&a.phase>=3?'目标':a.aid.includes(j)?'已支援':'';
  return '<button '+(enabled?'data-tu="do:'+j+'"':'disabled')+' class="'+(mark?'tuChosen':'')+'">'+site(label,...units)+'<small>'+(mark||'铁路')+'</small></button>'
 };
 const base=(a.aid.includes(14)?4:0)+(a.aid.includes(20)?2:0);
 const controls=[
  choice('card',chip('E35'),'tuPlay'),
  choice('event','发动事件')+choice('place','放置影响力')+choice('battle','联合会战'),
  '',
  choice('reselect','重选目标')+choice('roll','掷骰会战','tuPrimary'),
  choice('assign','分配伤亡','tuPrimary'),
  '','',
  choice('start','再试一次')+button('try:battle','换一组数字试算')+button('go:8','查阅会战结果')
 ];
 const board=node(13,'13　北平',['B6','B1','R3'])+node(14,'14　天津',['R'+a.tianjin])+node(20,'20　济南',a.jinan?['R'+a.jinan,'B5']:['B5'])+node(23,'23　★ 徐州',['B'+a.xuzhou]);
 frame('<div class="tuHeading"><h2>徐州会战演练</h2>'+button('lesson','返回课程','tuTag')+'</div><p class="tuMuted">第 5 回合　·　警戒 5　·　无事件修正　·　固定掷骰，不影响对局</p>'+
  '<div class="tuMission" role="status"><b>第 '+(a.phase+1)+' / 8 步</b>　'+instructions[a.phase]+'</div>'+
  '<div class="tuRail">'+board+'</div>'+
  (a.phase>=4?strip(['红方 · 基础＋d10','6 ＋ 6 ＝ 12'],['蓝方 · 基础＋d10','8 ＋ 4 ＝ 12']):a.phase===3?strip(['支援处数',a.aid.length+' / 2'],['红方基础',base],['蓝方基础','3 ＋ 5']):'')+
  (a.phase===7?pg('本次战报','天津、济南增援徐州，蓝方由济南协防。12 比 12，双方各扣 2 点。天津红 4 → '+a.tianjin+'，济南红 2 → '+a.jinan+'，徐州蓝 3 → 1。'+(a.jinan?'济南仍有红蓝各一颗，无人控制，红方仍可沿线通车。':'济南的红方影响力已清空，改由蓝方控制，天津往徐州的红方铁路远援被截断。')):'')+
  '<div class="tuCommands">'+controls[a.phase]+'</div><p class="tuTip" role="status">'+hint+'</p>','practice')
}

D.addEventListener('input',e=>{
 if(e.target.id==='tuSearch'){query=e.target.value;filterLessons()}
 if(e.target.id==='tuCards'){cardQuery=e.target.value;filterCards()}
});
D.addEventListener('change',e=>{if(e.target.closest('.tuInputs'))calc()});
D.addEventListener('click',e=>{
 const target=e.target.closest('[data-tu]');if(!target)return;
 const [action,v]=target.dataset.tu.split(':'),i=+v;
 switch(action){
  case 'index':catalog();break;
  case 'practice':rehearse();break;
  case 'do':rehearse(v);break;
  case 'lesson':show();break;
  case 'go':jump(i);break;
  case 'pick':pick(i);break;
  case 'reset':jump(currentLesson);break;
  case 'finish':finish();break;
  case 'next':
   if(!solved)return;
   if(step+1<lessons[currentLesson].tasks.length){
    step++;solved=false;save();drill();D.querySelector('.tuDrill h3').focus({preventScroll:true});
    D.querySelector('#tuDrill').scrollIntoView({block:'nearest'})
   }else if(currentLesson<lessons.length-1)jump(currentLesson+1);else finish();
   break;
  case 'cards':cards();break;
  case 'set':cardSet=v;cards();break;
  case 'book':reference('page',lessons[currentLesson].pages[0]);break;
  case 'page':case 'face':reference(action,v);break;
  case 'zoom':target.classList.toggle('enlarged');break;
  case 'back':if(returnView==='cards')cards();else show();D.querySelector('.tuBody').scrollTop=returnScroll;break;
  case 'try':topic=v;lab();break;
  case 'lab':lab();break;
  case 'zone':zDemo=i;initRegion();calc();break;
  case 'owner':owners[i]=owners[i]===R?B:owners[i]===B?null:R;calc();break;
  case 'star':if(starsDemo.has(i))starsDemo.delete(i);else starsDemo.add(i);calc();break
 }
});
D.addEventListener('close',()=>D.removeAttribute('aria-label'));
return {open:mode=>mode==='here'?jump(contextIndex()):show()}
})();
