'use strict';
// Each chapter gives the normal game a reproducible starting position.
// Each cue points to one real UI action. The rules engine owns all state changes.
const TableGuide=(()=>{
 const chapters=[];
 const cue=(action,text,focus)=>({action,text,focus});
 const at=(i,text)=>cue('site:'+i,text,i);
 const pick=(text,n=0)=>cue('@'+n,text);
 const choice=(prefix,text)=>cue('='+prefix,text);
 const ack=(text,focus)=>cue('accept',text,focus);
 const card=(id,mode,explain,intro)=>[
  cue('card:'+id,intro||'点手牌《'+cardName(id)+'》。'+(scoring(id)?'这张牌只能计分。':'先读牌面，再决定用途。')),
  cue('play:'+id+':'+mode,explain)
 ];
 const draft=(i,text)=>[at(i,text),pick('试算只供参考。按「确认放置 ★」才会确定本区唯一的开局选点。')];
 const finish=()=>choice('完成放置','点「完成放置影响力」，确认这次的分配。');
 const chapter=(title,focus,position,result,...steps)=>chapters.push({title,focus,position,result,steps:steps.flat()});
 // A compact scenario specifies just the occupied sites and relevant hand cards.
 function position(p,hand,units,extra={}){
  return ()=>{
   S.fields=[8,19,20,36].map((i,k)=>({p:draftOrder[k],i}));
   S.turn=5;S.ar=1;S.hand={R:[],B:[],[p]:hand.split(' ')};
   S.board=Array.from({length:42},()=>[]);S.uid=0;
   for(const [i,stack] of Object.entries({40:'R2',41:'B1',...units})){
    for(const v of stack.split(' '))S.board[i].push({c:v[0],n:+v[1],uid:++S.uid})
   }
   S.log=[];S.q=[turn(p),msg(p,'本段结算','本次行动已结算。可从上方重来或切换示范。')];
   extra.init?.();
   if(extra.seed!==undefined)S.match.rng=extra.seed;
   note('教学局面 · '+chapters[index].title+'。本段使用固定配置，仅列出演练相关手牌。')
  }
 }
 function opening(id){
  if(id>0){
   S.fields=[8,19,20,36].map((i,k)=>({p:draftOrder[k],i}));
   S.q.splice(0,4)
  }
  S.hand.R=['E17','E18','E35','E01','E27','E08','E32','E14'];
  S.hand.B=['E06','E21','E03','E07','E10','E23','E24','E28'];
  S.deck=deck('E').filter(id=>!S.hand.R.includes(id)&&!S.hand.B.includes(id));
  if(id===2){
   // Recreate the same position even if the player jumps directly to headlines.
   for(const placements of [[19,19],[26,26,26]]){
    for(const site of placements)choose(options().findIndex(o=>o.site===site));
    suggest();accept()
   }
  }
 }
 chapter('轮选开局战场',[8],()=>opening(0),'四区各有一枚自选标记，合计 17 个战场。下段接着部署影响力。',
  draft(8,'新局用正式规则 120 张＋8 张扩充。红方先点东北的锦州。开局选战场不必控制，空格也能选。'),
  draft(19,'东北已选过。蓝方改选华北的延安，不能再选东北。'),
  draft(20,'红方选华东的济南。军阀留在原地，放星不会取得控制。'),
  draft(36,'蓝方选华中的大别山。即使已有红方影响力，仍能指定为战场。'));
 chapter('自由部署与溢位',[19],()=>opening(1),'南京由蓝 4 补到蓝 6，再放一点便出现蓝 1。颗数增加能稳固控制。',
  at(19,'红方部署 7 点。先点非铁路格延安，无须已有相邻据点。'),
  at(19,'再点延安。红 1 会加成红 2。一般铁路格开局只能各放 1 点、合计至多三处。'),
  cue('auto','按「建议配点」填完红方剩余额度，台湾和外交格不能自由部署。'),
  ack('检查红方配置，按「确认部署」换蓝方。'),
  at(26,'蓝方后配 6 点。先点南京，把蓝 4 加到蓝 5。'),
  at(26,'再次点南京，补到单颗上限 6。'),
  at(26,'第三次点南京。有空槽，现在才会新增一颗蓝 1。'),
  cue('auto','让系统完成其余配置。华北和东北合计至多 2 点，每处限 1 点。'),
  ack('确认蓝方部署，进入头条新闻。',26));
 chapter('暗选头条与第一轮',[38],()=>opening(2),'两张头条只执行事件。现在进入 AR1，红方先行，前期每回合有六轮。',
  card('E17','event','按「确定暗选头条」。头条只执行事件，不提供 OP。','先替红方暗选《中华苏维埃共和国》。'),
  card('E06','event','蓝方确认后同时亮牌。印制 OP 较高者先结算，计分牌最后，同点红方先。','现在替蓝方暗选《宁汉合流》。'),
  ack('按继续。红方事件在南昌加 2，蓝方事件接着分配 3 点。'),
  at(37,'蓝方在武汉增加 1 点。这是头条事件指定的地点。'),
  at(37,'第二点也放在武汉。事件允许集中分配。'),
  at(37,'最后一点放武汉。若南京和武汉仍由蓝方控制，再得 1 VP。'),
  cue('see:E17','看地图上方的驻场牌。点《中华苏维埃共和国》，查看事件执行后为何仍要保留这张牌。'),
  cue('close','南昌已增加 2 点红方影响力。这张牌留在驻场区，直到其他事件使它离场。关闭牌面回到地图。'));
 chapter('放置影响力',[28,26],position(R,'E18 E21',{28:'R2',26:'B4'}),'南京从蓝方控制变成双方各一颗，无人控制。红 2 的点数较低，仍能阻止蓝方控制。',
  card('E18','place','选「放置影响力」，只用这张牌的 3 OP，不启动驻场事件。','从皖南向相邻的南京扩展。点红方手牌《古田会议》。'),
  at(26,'南京由蓝方控制，第一点花 2 OP。看看放入红 1 之后的控制颜色。'),
  at(26,'一比一，南京已无人控制。再点南京只要 1 OP，将红 1 补成红 2。'),finish());
 chapter('对手事件与先后顺序',[26,28],position(R,'E06 E35',{28:'R2',26:'B4',37:'B2'}),'红方拿到 2 OP，蓝方也完成了事件并获 1 VP。要先考虑对方会从哪里得益。',
  card('E06','choose','按「先结算事件，再选行动」。先把选择权交给蓝方。','红方打出蓝星《宁汉合流》。直接使用点数会触发对手事件。'),
  ...[1,2,3].map(n=>at(37,'替蓝方把第 '+n+' 点放到武汉。蓝方同时控制南京和武汉，结算可获 1 VP。')),
  choice('放置影响力','轮回红方，用剩下的 2 OP 放置影响力。'),
  at(26,'红方从皖南进入南京，花 2 OP 打破蓝方控制。已入帐的事件分不会撤回。'),finish());
 chapter('拆分与合并',[26],position(R,'E35',{26:'R4 B2'},{init(){S.hand.B=['E36'];S.q.splice(1,0,turn(B))}}),'拆分能以颗数夺控，合并又让南京回到平手。两次事件都没有改变当地总点数。',
  card('E35','event','选「发动事件」。平常不能任意把一颗拆成两颗。'),
  at(26,'南京有空槽。点南京，准备把红 4 拆成两颗。'),pick('选择拆为 2＋2。红方以两颗对一颗取得控制。',1),
  card('E36','event','改由蓝方启动合并事件。红方在南京合计 4 点，符合合并上限。','换蓝方点《收缩防线》。这一段示范对手的下一手回应。'),
  at(26,'点南京，指定刚才拆出的红方影响力。'),pick('合并成红 4，重新计算控制。'));
 const battlefield={13:'B6 B1 R3',14:'R4',20:'B5 R2',23:'B3'};
 chapter('徐州会战与伤亡',[14,20,23],position(R,'E35 E18',battlefield,{seed:42}),'双方各损 2 点。济南仍然平手，天津到徐州的铁路没有被切断。没有战功，警戒最高为 5。',
  card('E35','battle','选「联合会战」。2 OP 代表最多调两处支援，不直接加到战力。','红方要攻徐州。点白星《化整为零》，这次使用它的 2 OP。'),
  at(23,'选徐州。目标有蓝 3，济南蓝 5 会自动协防。'),pick('指定徐州的国民政府为目标。攻方在当地没有影响力，必须调支援。'),
  at(20,'选相邻的济南红 2。当地双色各一颗，可以支援两方。'),
  at(14,'再选天津红 4。铁路可以通过平手的济南。北平受蓝方控制，不能调用红 3。'),
  choice('掷骰会战','攻 6、守 8。按「掷骰会战」。本段固定掷出红 6、蓝 4。'),
  cue('battleLog:*','12 比 12，双方都达 10，各扣 2 点。先打开会战详情，看增援与掷骰。'),
  cue('close','查完战报，关闭详情回到战场。'),
  ack('先由红方分配损失。支援地点也是攻方参战者。'),
  at(14,'点天津承担第一点。保留济南的红 2，让铁路保持畅通。'),pick('天津红 4 扣至红 3。'),
  at(14,'第二点仍由天津承担。'),pick('天津红 3 扣至红 2。接着由蓝方选择。'),
  at(23,'防守只能扣徐州同格守军，不能扣济南协防。'),pick('徐州蓝 3 扣至蓝 2。'),
  at(23,'再选徐州，分配最后一点。'),pick('确认蓝 2 扣至蓝 1，查看战后控制。'));
 const contest={37:'R2 B3'};
 const confront=(id,mode='coup')=>[...card(id,mode,'选「政变」。只比较指定的两颗，不计相邻支援。'),at(37,'点华中战场武汉，这里有红 2 和蓝 3。'),pick('指定红 2 对蓝 3。平手算发动方失败。'),choice('掷骰判定','确认风险后掷骰。红方的 1 OP 直接加到发动总和。')];
 chapter('政变失败的代价',[37],position(R,'E22',contest,{seed:14,init(){S.alert=2}}),'武汉属非停战区，红 2 整颗移除，无额外警戒或 VP 惩罚。若在停战区 ★ 战场政变失败，对手才获得 1 VP。',
  confront('E22'),ack('双方都掷出 4。红 2＋1＋4 与蓝 3＋4 都是 7，所以失败。'));
 chapter('政变成功与和平',[37],position(R,'E22',contest,{seed:204,init(){S.alert=2}}),'红方以 8 比 7 收编蓝 3。警戒降至 1，国运平手，持外交牌的红方立即获胜。',
  confront('E22'));
 chapter('政经动员与压制',[19],position(R,'E06 E18',{19:'R3',26:'B4',37:'B2'},{seed:57,init(){S.mob.R=1}}),'掷出 7 达标，先到第 2 格，本回合可再尝试一次。对手追到本格就抵销特权。',
  card('E06','mobil','选「政经动员」。有效 2 OP 已达门槛，这次可压制蓝方事件。','红方再用蓝色《宁汉合流》。这次不让对手执行事件。'),
  ack('第 2 格要掷出至少 3。查看结果，动员成功或失败都会消耗一次机会。'),
  cue('mobility','看红色标记停在第 2 格，蓝方还在起点。点政经动员轨，查看红方取得的特权。'),
  cue('close','红方先到第 2 格，每回合可尝试动员两次。蓝方也到第 2 格时，这项特权就会消失。关闭表格回到地图。'));
 const lastEast=()=>{S.alert=4;S.pastLayouts=[20,23,27].map(i=>({p:B,i,on:false,turn:4}))};
 chapter('停火时移除最后一星',[26],position(R,'E35',{26:'B6 B1 R1',28:'R1'},{init:lastEast}),'华东失去最后的实体战场，双方只计在场。停火与控制不变，这一步没有直接得分。',
  card('E35','revoke','选「移除战场」。只需 2 OP。停火禁止主动会战，仍能政变、支援与改变战场。'),
  at(26,'点南京。虽然蓝方控制，红方在这里有一颗影响力，就能移除实体 ★。'),pick('确认移除最后一星。对照弹窗中的双方试算，注意华东现在无法全控。'));
 const east={20:'R2',21:'B6 B1 R1',23:'R1',24:'B2',25:'B2',26:'R3',27:'R1'};
 chapter('重建战场与计分',[21],position(B,'E07',east,{init(){lastEast();S.pastLayouts.push({p:R,i:26,on:false,turn:4})}}),'青岛是华东唯一的实体战场。蓝方控制地点少于红方，只有在场 3 加战场 1，不能全控。',
  card('E07','establish','用 3 OP 建立战场。这次练习从华东零战场开始。'),
  at(21,'点蓝方控制的青岛。建立第一个 ★ 会让华东恢复一般计分。'),pick('检查试算，确认建立。标记会一直保留到后续行动或事件改变它。'));
 const starEast=()=>{lastEast();S.pastLayouts.push({p:R,i:26,on:false,turn:4},{p:B,i:21,on:true,turn:4})};
 chapter('战略转移与华东直胜',[21,26],position(R,'L32 L03',east,{init(){starEast();S.hand.B=['E22'];S.q.splice(1,0,turn(B),turn(R))}}),'结算 L03 当下，红方控制唯一战场且控制地点较多，立即获胜。转移本身不会直接判胜。',
  card('L32','shiftField','选 4 OP 战略转移。两地都要有红方影响力，不必相邻，可同区或跨区。'),
  at(21,'移出青岛的 ★。虽然蓝方控制，红方仍有一颗影响力在场。'),
  at(26,'选南京为移入地。这次只转移 ★，不搬动影响力。'),pick('对照转移前后试算并确认。布局不限每回合次数，每次另出一张牌。'),
  card('E22','place','选先放置影响力。蓝方用这 1 OP 巩固苏北。','轮到蓝方回应。此例中蓝方使用红星 E22，之后须结算红方事件。'),
  at(24,'在苏北放 1 点。南京仍由红方控制。'),finish(),
  at(13,'红方执行被触发的 E22。先选北平。'),at(14,'再选天津。这两处都不改变华东的地点数。'),
  card('L03','event','按立即计分。结算这张后期牌才会检查华东直胜。','红方再度行动。点《华东计分（后期）》。'));
 chapter('外交影响力与转交',[41],position(R,'E18',{26:'B3',28:'R1'},{init(){S.turn=1;S.hand.B=['E07'];S.q.splice(1,0,turn(B))}}),'外交牌已背面交给蓝方，不计入手牌上限。下回合才会翻正。美国格平手，蓝方失去相应的外援加成。',
  card('C00','dplace','选「外交影响力」。这个模式固定 4 OP，无须相邻。','红方另持 C00，点击手牌旁的《美苏外交牌》。'),
  at(41,'点美国外交格。这是蓝方的亲善大国，红方进入要花 2 OP。'),
  at(41,'再点美国格。即使颗数打平，这里对红方仍是每点 2 OP。'),finish());
 chapter('外交政变',[41],position(R,'E35',{41:'B1 R2'},{seed:42}),'外交政变成功后取得美国格，警戒不变。若失败，撤除发动骰。',
  card('C00','dcoup','本例是第 5 回合。外交政变固定加 4 OP。第 3、4 回合禁止国共互相政变，外交格也一样。'),
  at(41,'选有两方影响力的华盛顿。'),pick('指定红 2 对蓝 1。'),choice('掷骰判定','比较两方掷骰和点数，外交格不会改变警戒。'),ack('查看红方收编蓝 1 的结果，再确认转交。'));
 chapter('外援投射',[19],position(R,'E18',{19:'R2'}),'红方消耗苏联投射的 1 点和一般 4 OP，延安从红 2 变成红 6 加红 1。',
  card('C00','place','这次选一般的「放置影响力」。红方控制莫斯科，总共可用 4＋1 OP。'),
  at(19,'延安有苏联投射标记。第一点优先使用苏联外援，基础 4 OP 保留。'),
  ...[4,5,6].map(n=>at(19,'再点延安，使用一般 OP，将原有影响力补至红 '+n+'。')),
  at(19,'最后一点让延安溢位，新增红 1。'),finish());
 chapter('黄牌与日军决策',[20,21],position(R,'E24',{20:'W2',21:'Y1',19:'R1'},{init(){S.turn=3},seed:57}),'未出牌的蓝方选择了铁路破袭。红方仍可尝试动员，掷出 7，率先到第一格得 2 VP。',
  card('E24','mobil','第 3 回合禁止红蓝互相政变。选政经动员。黄牌不能被动员压制，先由另一方选择日军行动。'),
  choice('中断津浦','换蓝方决定，选中断津浦铁路。注意地图上的断轨标记。'),
  ack('日军事件已执行，接着才是红方动员。第一格须至少 2 OP，掷出 5 以上。'));
 chapter('第 4 回合受降',[30],position(B,'M17',{6:'Y4 W2',21:'Y4 Y1',30:'Y4'},{init(){S.turn=4;S.ar=7;S.q=[turn(B),T('advanceAR',R)]}}),'进入第 5 回合。东北有黄格各放红 1，关内有黄格各放蓝 1，台湾放蓝 2 并由 M17 再放蓝 1。手牌补足 10 张。',
  card('M17','event','以最后一轮发动《开罗宣言》。查看回合末双方无战功造成的休兵。'),
  ack('看台湾原有的黄 4。按继续，执行受降并换到后期。'),
  cue('status','点国运查看第 5 回合的战区状态。东北的日军撤走，青岛两颗改为两颗蓝 1。',21),
  cue('close','回地图看台湾。受降放入蓝 2，《开罗宣言》再放一颗蓝 1。',30));
 chapter('战区在场与支配',[12,13,14],position(R,'L02',{12:'R1',13:'R1',14:'R2',15:'R2',16:'B1',17:'B2',18:'B2'}),'华北红方支配，6＋3 得 9。蓝方在场，3＋1 得 4。国运只向红方移动 5 格。',
  card('L02','event','红方控制 4 地、3 战场，蓝方控制 3 地、1 战场。红方另有一般格，符合支配。按立即计分。'),
  ack('先看各方基本分与战场加分，再对照上方国运。'));
 chapter('战功与第七回合结算',[37],position(B,'E35',{37:'B1',36:'R2'},{init(){S.turn=7;S.ar=8;S.q=[turn(B),T('advanceAR',R)];S.diplomat=B;S.ready=false;S.merit={R:2,B:1}}}),'战功红方多 1，华中同分。蓝方持 C00 再得 1 VP，正常终局平手归红方。若是和平终局平手，才看持牌者。',
  card('E35','place','本局已到最后一轮。蓝方选放置影响力。看看战功差额和持外交牌的加分如何结算。'),
  at(37,'先在武汉加 1 点。'),at(37,'再放最后 1 点，颗数没有改变，战区试算维持平手。'),finish(),
  cue('log','双方都有战功，不会休兵。打开对局记录，看战功、四区和外交牌的计分顺序。'),
  cue('close','关闭战报，对照终局结果。'));

 // The eight expansion cards have different target and timing requirements.
 const middle=()=>{S.turn=3};
 chapter('扩充 E37　铁路取代非铁路',[16,19],position(B,'E37',{16:'B2'},{init(){S.turn=2}}),'石家庄获得 2 点增援，延安的战场移至石家庄。若同区没有非铁路战场，直接建立。',
  card('E37','event','启动《黄金十年》。先找有蓝方影响力的铁路一般格。'),
  at(16,'点石家庄，蓝 2 增至蓝 4。'),at(19,'同一战区有非铁路战场延安，点它移出 ★。'));
 chapter('E38　农村包围城市',[22,23],position(R,'E38',{22:'R1',23:'R2'},{init(){S.turn=2}}),'徐州的战场移到沂蒙山。沂蒙山增援后拆分成两颗，转移时原有影响力都留在原地。',
  card('E38','event','先在具有红方影响力或相邻的非铁路一般格增援。'),
  at(22,'点沂蒙山。红 1 加 2 达 3，现在符合拆分条件。'),
  at(22,'再选沂蒙山，这次要拆分。'),pick('选 1＋2，总点数不变。'),
  at(23,'选铁路战场徐州，把 ★ 移到沂蒙山。若同区另有足够的红方控制农村，也可能直接撤星。'));
 chapter('M39　上海重新立星',[27],position(R,'M39',{27:'B2 R1 Y1'},{seed:42,init(){middle();S.pastLayouts=[{p:B,i:27,on:false,turn:2}]}}),'上海恢复实体战场。满槽时红蓝各掷一次，蓝方掷出较低，撤除蓝 2，新放黄 3。',
  card('M39','choose','上海先前已移除战场。选先结算日军事件。'),
  ack('红 6 比蓝 4，蓝方须让出一槽。若平手就只放 ★。'),
  choice('放置影响力','红方接着使用 3 OP。选放置影响力，注意上海已由日军控制。'),
  at(27,'花 2 OP 在日军控制的上海把红 1 加到红 2。'),at(26,'剩余 1 OP 改放相邻的南京。'),finish());
 chapter('M40　毁城拆轨与封锁',[24,27],position(R,'M40',{24:'Y2',27:'B2',28:'R1'},{init(){middle();S.pastLayouts=[{p:B,i:20,on:false,turn:2}]}}),'华东只剩两个战场，本回合不能建立或移入。封锁到期后，上海也不会自动恢复战场。',
  card('M40','choose','选先结算黄牌。轮到未出牌的蓝方替日军选择。'),
  at(27,'上海与有日军的苏北相邻，点上海移除 ★。'),
  at(27,'选择扣除上海的非黄色影响力。'),pick('蓝 2 减为蓝 1。'),
  at(27,'再选一次上海。'),pick('扣完蓝 1 后黄方增加 2 点。'),
  choice('放置影响力','红方还有 2 OP。封锁限制立星，仍可放置影响力。'),
  at(28,'点皖南增加 1 点。'),at(28,'再点皖南增加 1 点。'),finish());
 chapter('M41　日军转移战场',[2,4,5],position(R,'M41',{2:'Y3',4:'Y1',5:'Y1',6:'Y3',19:'R2'},{init:middle}),'转移后日军控制哈尔滨、四平和沈阳三个战场。扣掉 1 VP 的是出牌的红方。',
  card('M41','choose','选先结算事件。未出牌的蓝方决定东北日军的增援与转移。'),
  at(5,'选四平。将原有黄 1 补到黄 3。'),at(4,'选长春作为移出地。此步原本也可以略过。'),
  at(5,'选四平移入。现在才检查日军控制的实体战场总数。'),
  choice('放置影响力','红方已失 1 VP。选放置影响力，使用黄牌的 3 OP。'),
  ...[3,4,5].map(n=>at(19,'在延安增加 1 点，补到红 '+n+'。')),finish());
 chapter('L46　保护蓝方控制战场',[22,26],position(B,'L46',{22:'B1',26:'B6 B1 R2'}),'蓝方控制南京仍有红 1，但 L46 驻场时红方不能移除这个蓝方控制战场。L24 或 L33 能解除保护。',
  card('L46','event','选事件。点一般格可以建立战场，点既有战场则增加 2 点。'),
  at(22,'在蓝方有影响力的沂蒙山建立战场。'),at(26,'再选蓝方控制南京，移除当地 1 点红方影响力。'),pick('指定红 2，扣到红 1。'));
 chapter('L47　跨区转移',[37,21],position(R,'L47',{37:'R1',21:'R1'}),'武汉失去战场，青岛立星并增援。红方后续战略转移只需 3 OP，当回合进攻移入地有额外修正。',
  card('L47','event','以事件转移。这次从华中移到华东，两地不必相邻。'),
  at(37,'先点有红方影响力的武汉，移出战场。'),at(21,'再点青岛。和一般战略转移不同，事件会在移入地另加 1 点。'));
 chapter('L48　同区调处撤星',[26,27],position(B,'L48',{26:'R2 B2',27:'R1 B1'}),'两个争议战场一起移除，但整次调处共得 1 VP。另一选项可让战场至多两格的战区重设焦点。',
  card('L48','event','选事件。这次调处两个有红蓝双方影响力的华东战场。'),
  choice('华东','选华东战区。两次移除必须在同一区。'),
  at(26,'第一个目标选南京。'),at(27,'第二个目标可略过，这次选上海。'));
 chapter('零点会战与军阀联防',[31],position(R,'E14',{31:'R6 B1 W1'},{seed:57,init(){S.alert=3}}),'红方 13 比 4，达三倍，原位收编蓝 1 和白 1。红方获得 1 战功，战场大胜使警戒上升。',
  card('E14','battle','选会战。0 OP 无法调外援，但西安同格已经有红 6。'),
  at(31,'西安有蓝 1 与白 1。当地军阀会帮蓝方防守。'),pick('选国民政府为目标，守方合计 2 点。'),
  choice('掷骰会战','红 6 加 7，守方 2 加 2。比较三倍门槛。'),ack('确定收编，注意两颗目标的点数保持不变。'));
 chapter('动员特权与额外行动轮',[19],position(R,'E35',{19:'R1'},{init(){S.turn=6;S.ar=8;S.mob.R=8;S.mob.B=6;S.q=[T('advanceAR',R)];run()}}),'红方靠第 8 格特权打出留牌。双方战功皆为零，回合末警戒下降 1。没有这项特权时通常留一张牌。',
  cue('extra','红方先到动员第 8 格。按「使用额外行动轮」，这轮不能打外交牌。'),
  card('E35','place','用最后一张牌的 2 OP 强化延安。'),at(19,'将红 1 增至红 2。'),at(19,'继续增加至红 3。'),finish());
 chapter('国运达 20 的即时胜利',[19],position(R,'E06',{19:'R1'},{seed:57,init(){S.vp=18}}),'红方率先到动员第 1 格得 2 VP，国运从 18 到 20，立即获胜，不再轮到蓝方。',
  card('E06','mobil','选动员压制对手事件。固定掷出 7，第一格需要 5，首达可得 2 VP。'));
 let original=null,index=0,n=0,point=null,failed=false,feedback="";
 const bar=document.createElement('section');
 bar.id='guideBar';bar.setAttribute('aria-label','实战教学控制列');
 const app=$('#app');
 const chapterNames=chapters.map((c,k)=>'<option value="'+k+'">'+String(k+1).padStart(2,'0')+'　'+c.title+'</option>').join('');
 const chapterAt=()=>now()?.label?.includes('政变')?7:now()?.label?.includes('动员')?9:now()?.label?.includes('计分')?18:now()?.diplomatic?(now().type==='coup'?14:13):now()?.battleLog!=null?6:now()?.type==='layout'?(now().mode==='shiftField'?12:now().mode==='establish'?11:10):isExpansion(now()?.event||now()?.id)?20+expansionIds.indexOf(now().event||now().id):({draft:0,setup:1,headline:2,turn:3,place:3,gain:4,menu:4,split:5,merge:5,battle:6,support:6,damage:6,coup:7,layout:10,extra:29})[now()?.type]??(S.winner?19:0);
 function start(here=false){
  if(original)return;
  const initial=here?chapterAt():0;
  original={S,live,curtain:$('#curtain').hidden,lobby:lobby.hidden,viewer,back,quick,inspect,sorted,pausedAI,aiFocus,atlasZoom,cameraX,cameraY,firstLayout,focusZone,
    rack:$('.rack')?.scrollLeft,orders:$('.orders')?.scrollTop,scroll:window.scrollY,big:document.body.classList.contains('bigMap'),lobbyScroll:lobby.scrollTop};
  clearTimeout(botTimer);close();$('#curtain').hidden=true;document.body.classList.remove('bigMap');
  document.body.classList.add('onGuide');
  live=true;quick=true;inspect=false;sorted=false;pausedAI=true;aiFocus=0;app.inert=false;lobby.hidden=true;
  load(initial)
 }
 function load(i,step=0){
  feedback="";
  close();n=0;index=i;failed=false;back=[];
  fresh(19271949);
  chapters[i].position();
  // Keep scenario hand cards out of the draw pile when demonstrating period changes.
  const inHands=[...S.hand.R,...S.hand.B];
  S.deck=S.deck.filter(id=>!inHands.includes(id));
  viewer=current();resetView(true);render();present();
  // Replay the seeded chapter through its real controls to restore the previous step.
  while(n<step&&point&&!failed)proceed()
 }
 function exit(){
  if(!original)return;
  clearTimeout(flashTimer);$('#toast').classList.remove('shown');
  const old=original;original=null;unmark();bar.remove();close();
  document.body.classList.remove('onGuide');document.body.style.removeProperty('--guideH');
  document.body.classList.toggle('bigMap',old.big);
  ({S,live,viewer,back,quick,inspect,sorted,pausedAI,aiFocus,atlasZoom,cameraX,cameraY,firstLayout,focusZone}=old);
  $('#curtain').hidden=old.curtain;lobby.hidden=old.lobby;app.inert=!old.lobby;
  if(live){
   render();if($('.rack'))$('.rack').scrollLeft=old.rack||0;
   if($('.orders'))$('.orders').scrollTop=old.orders||0
  }else{
   for(const id of ['header','map','legend','panel','tools','hand','localScore'])$('#'+id).replaceChildren()
  }
  lobby.scrollTop=old.lobbyScroll;window.scrollTo(0,old.scroll)
 }
 function unmark(){
  point?.classList.remove('guidePoint');
  point?.removeAttribute('aria-current');point=null
 }
 function find(a){
  const root=D.open?D:app;
  if(a.startsWith('@'))return root.querySelectorAll('[data-act^="pick:"]')[+a.slice(1)];
  if(a.startsWith('='))return [...root.querySelectorAll('[data-act^="pick:"]')].find(el=>el.textContent.trim().startsWith(a.slice(1)));
  if(a.startsWith('card:'))return $('#hand [data-act="'+a+'"]');
  if(a.endsWith('*'))return root.querySelector('[data-act^="'+a.slice(0,-1)+'"]');
  return [...root.querySelectorAll('[data-act="'+a+'"]')].find(el=>el.getClientRects().length)
 }
 function setHeight(){
  document.body.style.setProperty('--guideH',bar.offsetHeight+'px');
  resize()
 }
 function reveal(){
  if(!original||!point)return;
  const current=chapters[index].steps[n];
  if(current.focus||n===0){
   const ids=current.focus?[current.focus]:chapters[index].focus;
   focusSites(ids);
   if(ids.length===1){atlasZoom=Math.max(atlasZoom,Math.min(4.8,atlas.clientWidth<600?3.35:1.8));resize()}
  }
  if(point.classList.contains('node')){
   while($('#map').classList.contains('compact')&&atlasZoom<5){
    atlasZoom=Math.min(5,atlasZoom*1.2);resize()
   }
   const r=point.getBoundingClientRect(),a=atlas.getBoundingClientRect();
   if(r.left<a.left||r.right>a.right||r.top<a.top||r.bottom>a.bottom){
    cameraX+=((r.left+r.right)-(a.left+a.right))/2/sx;
    cameraY+=((r.top+r.bottom)-(a.top+a.bottom))/2/sy;resize()
   }
  }else point.scrollIntoView({behavior:'instant',block:'nearest',inline:'center'})
 }
 function present(){
  unmark();
  const c=chapters[index],cue=c.steps[n],end=!cue;
  if(!end)point=find(cue.action);
  if(!end&&!point){failed=true;console.error('Guide cue unavailable',index,n,cue.action,now()?.type)}
  const caption=failed?'此步骤无法继续，请重来本段或切换章节。':end?c.result:cue.text;
  const key=(a,t,cls='')=>'<button data-guide="'+a+'" class="'+cls+'">'+t+'</button>';
  bar.innerHTML='<div class="guideTop"><b>'+icon('book')+' 实战教学</b><select aria-label="选择示范章节">'+chapterNames+'</select>'+
   '<span>'+(end?'本段完成':(n+1)+' / '+c.steps.length)+'</span>'+
   '<div class="guideTools">'+key('again','重来')+key('prev','上一步')+key('next',failed?'重试':end?(index===chapters.length-1?'完成':'下一段'):'下一步','guidePrimary')+key('exit','退出')+'</div></div>'+
   '<div class="guideCaption" role="status"><strong>'+(end?'结算':'这一步')+'</strong>'+caption+(feedback?'<small>刚才　'+feedback+'</small>':n===0?'<small>按「下一步」示范，或直接点击亮框。</small>':'')+'</div><i class="guideProgress" style="width:'+100*Math.min(n,c.steps.length)/c.steps.length+'%"></i>';
  bar.querySelector('select').value=index;
  bar.querySelector('[data-guide="prev"]').disabled=n===0;
  (D.open?D:document.body).append(bar);
  setHeight();
  if(point){
   point.classList.add('guidePoint');point.setAttribute('aria-current','step');
   reveal()
  }else if(!failed){
   const orders=$('.orders');if(orders)orders.scrollTop=0
  }
 }
 function progress(){
  return {红方动员:S.mob.R,蓝方动员:S.mob.B,警戒:S.alert,'国运（红正蓝负）':S.vp,战场数:[0,1,2,3].reduce((sum,z)=>sum+fieldCount(z),0)}
 }
 function proceed(){
  if(!original)return;
  if(failed){load(index);return}
  if(!point){if(index===chapters.length-1)exit();else load(index+1);return}
  const a=point.dataset.act;
  unmark();
  // Route through the same command dispatcher used by human clicks, including all confirmations.
  try{
   const before=progress(),active=S.active.slice();
   act(a);n++;
   const after=progress(),changes=[];
   for(const id of S.active)if(!active.includes(id))changes.push('《'+cardName(id)+'》驻场');
   for(const id of active)if(!S.active.includes(id))changes.push('《'+cardName(id)+'》离场');
   for(const key in before)if(before[key]!==after[key])changes.push(key+' '+before[key]+' → '+after[key]);
   feedback=changes.join('，');
   present()
  }catch(e){console.error(e);failed=true;present()}
 }
 bar.addEventListener('change',e=>{if(e.target.matches('select'))load(+e.target.value)});
 bar.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  switch(button.dataset.guide){
   case 'prev':if(n)load(index,n-1);break;
   case 'again':load(index);break;
   case 'next':proceed();break;
   case 'exit':exit();break
  }
 });
 document.addEventListener('click',e=>{
  if(!original||bar.contains(e.target))return;
  const el=e.target.closest('[data-act]');
  e.stopImmediatePropagation();
  if(el&&el===point){e.preventDefault();proceed()}
  else if(el||e.target===D){
   e.preventDefault();present();
   bar.querySelector('strong').textContent='请点亮框'
  }
 },true);
 document.addEventListener('keydown',e=>{
  if(!original||e.target.matches('select'))return;
  if(e.key==='Escape'){e.preventDefault();exit()}
 },true);
 D.addEventListener('cancel',e=>{if(original){e.preventDefault();exit()}});
 window.addEventListener('resize',()=>{if(original){setHeight();reveal()}});
 return {start,get active(){return !!original}}
})();

if(location.hash==='#demo')TableGuide.start();
