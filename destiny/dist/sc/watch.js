'use strict';
// side 记录观众已放行的一方。规则伫列即使切换操作者，也必须等观众亲自交棒。
const watching=()=>Boolean(S.ai?.watch);
const needsHandoff=()=>watching()&&!S.winner&&current()!==S.ai.side;
const watchStats=()=>({vp:S.vp,alert:S.alert,R:S.merit.R,B:S.merit.B});
const watchSetupState=()=>({first:now().type,before:watchStats(),rolls:[],intent:[]});
const watchSafe=s=>String(s||'').replace(/[<>"&]/g,'').trim();
let rivals={R:1,B:1},watchCtx=null;
function validWatch(w){
 return !w||sides.every(p=>[0,1,2,3].includes(w.rivals?.[p])&&validIntel(w.memory?.[p]))
  &&w.memory&&w.before&&['vp','alert',R,B].every(k=>Number.isInteger(w.before[k]))
  &&typeof w.first==='string'&&Array.isArray(w.cards)&&w.cards.length<=2&&w.cards.every(k=>Object.hasOwn(CARDS,k))
  &&Array.isArray(w.rolls)&&w.rolls.length<=2&&w.rolls.every(v=>Array.isArray(v)&&sides.includes(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<10)
  &&(!w.intent||Array.isArray(w.intent)&&w.intent.length<=4&&w.intent.every(x=>x&&typeof x.tag==='string'&&typeof x.text==='string'))
}
function watchSetup(){
 rivals=watching()?{...S.ai.watch.rivals}:{R:lobbyLevel,B:lobbyLevel};
 const row=p=>'<div class="rival">'+badge(p)+'<div><strong>'+title[p]+'</strong><small>'+faction(p)+' AI</small></div></div>'+
  '<div class="levelChoices" role="group" aria-label="'+faction(p)+' AI 难度">'+levels.map((v,i)=>'<button data-act="rival:'+p+':'+i+'" aria-pressed="'+(i===rivals[p])+'">'+v+'</button>').join('')+'</div>';
 popup('<div class="eyebrow">'+icon('eye')+' 观战模式</div><h2>AI 对 AI</h2><p>先由两方 AI 轮流选定四区战场，再部署影响力。每次换边时，按下确认才会让另一方行动。</p>'+
  sides.map(row).join('')+(live?'<p class="warning">开始新局会取代目前的自动存档。</p>':'')+
  btn('new:watch',live?'确认开新局并观战':'开始观战','primary wide'),'watchSetup')
}
function setRival(p,n){
 rivals[p]=n;
 for(const b of D.querySelectorAll('[data-act^="rival:'+p+':"]'))b.setAttribute('aria-pressed',String(b.dataset.act==='rival:'+p+':'+n))
}
function initWatch(fast){
 watchCtx=null;
 S.ai={side:R,level:rivals.R,fast,report:[],watch:{rivals:{...rivals},memory:{},cards:[],...watchSetupState()}};
 note('观战开始。红方 '+levels[rivals.R]+' AI 对蓝方 '+levels[rivals.B]+' AI。')
}
function handoff(){
 if(!needsHandoff()||D.open||!lobby.hidden||pausedAI)return;
 const a=S.ai,w=a.watch,p=current();
 cancelAI();aiStepping=false;watchCtx=null;
 // 两边分别保留通过事件取得的情报，不把上一方的记忆交给对手。
 if(a.intel?.turn===S.turn)w.memory[a.side]=a.intel;
 else delete w.memory[a.side];
 a.side=p;a.level=w.rivals[p];a.report=[];a.reportFrom=a.reportEnd=S.log.length;
 if(w.memory[p]?.turn===S.turn)a.intel=w.memory[p];else delete a.intel;
 Object.assign(w,watchSetupState());
 viewer=p;aiFocus=0;storeGame();render();ping(455)
}

// ===== 观战战略意图解析（纯读公开盘面，不耗乱数，绝不泄露暗牌与未揭晓头条） =====
const EVENT_INTENT={
 E05:'重点清除蓝控区的红方渗透影响力并推升警戒，巩固前期盘面控制。',
 E06:'集中增援南京、武汉与蚌埠核心据点，力拼稳控京汉顺手进帐国运分。',
 E07:'沿铁路增援并北上主动开战，趁开局兵力优势争抢华北与中原要冲。',
 E08:'凭借上海控制权收获国运加分，并集中补强京沪浙与美国外交支点。',
 E09:'提早启动德国军事顾问团常驻效果，往后每回合铁路会战皆享 ＋2 战力优势。',
 E10:'启动五次围剿常驻压制，垫高红方在华东、华中的放点与会战支援门槛。',
 E11:'对沿线军阀发动削藩检定，争取低成本收编白骰扩张控制范围。',
 E12:'合并南方红骰削减其颗数并扣损点数，动摇红方根据地控制权。',
 E13:'打乱对手节奏并收获情报牵制收益。',
 E14:'全览蓝方手牌掌握计分动向，并顺势潜伏安全政变打击敌方据点。',
 E15:'集中补强南昌与华中农村根据地，并藉拆骰巩固开局控制权。',
 E16:'强援井冈山或非铁路根据地并拆骰稳控，建立难以被蓝军快速清剿的基地。',
 E17:'建立中华苏维埃共和国常驻引擎，稳固南昌计分星并换取每回合免费增援。',
 E18:'启动古田会议常驻防护，增强红军反政变防御与会战掷出 0 点重掷保险。',
 E19:'执行长征战略转移，将受压南方兵力转进延安重建根据地并进帐 1 VP。',
 E20:'动员农村周边兵力发动游击反击，高效率消耗对手并争取战功与国运红利。',
 E21:'强化一般格控制并拆分为多颗骰子，拉高敌方翻控与政变门槛。',
 E22:'向京津沪汉等核心都市渗透布子，抢占潜伏据点并伺机拿取国运加分。',
 E29:'收编北方军阀或增援延安、西安，争夺关中与华北控制权。',
 E30:'藉中原大战压力消耗对手手牌或重创中线防务，改写华中势力消长。',
 E31:'削弱台湾日军并抢先登岛设点兼取 1 VP，预先布局海岛据点。',
 E32:'重设大局警戒至 3 并拿取 1 VP，同时强化西北根据地或收编西安军阀。',
 E33:'压缩对手本回合有效行动点数，限缩敌方放点扩张与作战空间。',
 E34:'借事件化解手中不利的敌方或日军事件，转化为纯点数灵活运用。',
 E35:'拆分手上高点骰为多颗骰子，加固关键据点控制并提高敌方政变难度。',
 E36:'合并对手多颗骰子减少其颗数，动摇敌方在关键战区的地点控制。',
 E37:'沿铁路增援并将战场重心移向铁路要冲，放大蓝方铁路远援计分优势。',
 E38:'补强非铁路根据地并调整铁路战场配置，避开敌方铁路网正面优势。',
 M13:'针对日伪或敌方目标执行精准打击与安全政变，低风险抢分或翻控。',
 M14:'强化与日军接壤处兵力，并趁已有战功顺势进帐 1 VP。',
 M15:'增援南方并结合军阀联防强攻日军，抢夺抗战战功与额外国运加分。',
 M16:'启动飞虎队常驻空中优势，后续对日会战享有 ＋2 战力与远距空中支援。',
 M17:'启动开罗会议常驻效果，进帐外交国运并预锁战后台湾额外接收优势。',
 M18:'重创南方非战场红军据点并推升大局警戒，打击红方敌后扩张。',
 M19:'启动封锁陷阱迫使红方耗费手牌检定脱困，打乱其行动节奏。',
 M20:'大规模增援非红控要地与美国外交格，同步拆骰稳控扩大盘面优势。',
 M21:'补强华中核心并自本地发动 ＋2 修正反攻，稳固中线战场并抢战功。',
 M22:'侦察敌方部分手牌掌握计分动向，并就地潜伏发动安全政变。',
 M23:'巩固晋察冀或太原抗战支点、打击周边日军，同时稳拿战功与 1 VP。',
 M24:'发动百团大战打击华北日军、切断华北铁路网，并一次进帐 2 点战功。',
 M25:'启动论持久战常驻引擎，抗战期对日放点减费并强化反日政变成功率。',
 M26:'大举增援延安并拆骰稳控，巩固陕北大本营并拿取控制加分。',
 M27:'启动延安整风常驻防护守住陕北免被政变收编，同时顺势优化手牌。',
 M28:'进驻苏北与华东非铁路区建立根据地，并伺机发动游击突击抢战功。',
 M29:'启动封锁陷阱迫使蓝方耗牌检定脱困，拖缓其行动与补防节奏。',
 M30:'巩固农村据点拆骰并设下防御工事，大幅削弱蓝方本回合进攻修正。',
 M31:'建立抗日民族统一战线常驻牵制，增援拿分并令对方内战互攻须付 VP 代价。',
 M32:'趁当前战功领先立即兑现最高 3 VP 红利，拉开天命国运差距。',
 M33:'强换对手点数最高的手牌扩大点数优势，压缩对方大牌调度。',
 M34:'争夺美苏外交牌控制权，持有时直接兑现 2 VP 并备妥高点数王牌。',
 M35:'重创豫东黄泛区各方兵力并阻断周边铁路，延缓敌军沿线推进。',
 M36:'强化苏联外交并清剿华北、华中日军，顺势抢取抗战战功。',
 M37:'策动地方军阀武装起义强攻日军，低损耗争夺抗战战功、VP 与战后落点。',
 M38:'选择切断敌方关键铁路干线或休整前线兵力，掌握主动权。',
 M39:'于上海设立实体战场并引入日军重兵，搅动华东原本的计分格局。',
 M40:'撤除华东或华中战场并封锁本回合立星，打乱对手的战区计分优势。',
 M41:'强化东北日军势力并转移战场位置，重塑区域计分重心。',
 L05:'检视红方手牌并锁定其下轮只能用点数，同时清除蓝控区红方渗透。',
 L06:'集中补强京沪汉台核心据点并拆骰稳控，构筑后期防线。',
 L07:'因应苏联外交态势大举进军东北铁路要冲，抢占关外主动权。',
 L08:'强化美国外交与美援投射点，并争取同时控有华盛顿与南京的加分。',
 L09:'自华东既有据点发动 ＋2 修正反攻，守住华东命脉并抢夺战功。',
 L10:'强化西北攻势直扑延安并享 ＋2 修正，力争夺控红方核心再赚 2 VP。',
 L11:'启动美军顾问团与撤台防线常驻效果，补强东南与台湾并重挫红方跨海进攻。',
 L12:'启动蓝方额外行动轮并多点增援沿海大城，掌握本回合收官节奏。',
 L13:'强援东北四平、沈阳与锦州铁路门户，紧接会战或政变争夺东北控制。',
 L14:'压低大局警戒并封锁红方关键战区行动，拖缓对手后期攻势。',
 L15:'启动长江防线常驻天险并巩固京沪汉，大幅限缩红军跨江会战支援。',
 L16:'补强华北铁路防线并收编当地军阀，阻滞红军南下节奏。',
 L17:'发动全面内战拉高警戒至 5 解除所有停火，沿铁路大举增援并主动开战。',
 L18:'启动播迁台湾常驻保底，重兵驻防台湾并为华东增加己方专属计分星。',
 L19:'大幅强化美国外交站位并多点增援蓝军主力，稳固后期盘面。',
 L20:'公开并精准销毁蓝方关键手牌，重创对手后期行动与反击筹码。',
 L21:'向相邻蓝军薄弱据点或军阀渗透突袭，以低成本安全政变翻转控制。',
 L22:'凭借苏联外交站位大举增援东北根据地，构筑北满战略反攻基地。',
 L23:'动摇蓝控核心都市的民心并并骰减颗，松动蓝方华东与华北控制权。',
 L24:'发动孟良崮重创华东蓝军精锐，进帐国运与战功并扩大山东优势。',
 L25:'突袭台湾削弱蓝军并抢滩布子，威胁蓝方海岛保底据点。',
 L26:'增援东北红军并凭北满根据地加成发动会战，力拼夺取东北主导权。',
 L27:'启动土地改革常驻农村引擎，后续每次放点皆享免费增援并可提前溢位控格。',
 L28:'扣减蓝方 1 VP 并封锁其关键战区点数放点，阻断对手紧急补防。',
 L29:'启动跃进大别山常驻支点并拆骰稳控，强化红方攻打武汉、南京与蚌埠战力。',
 L30:'启动红方额外行动轮并补强华北、华东多点，抢下回合收官主动权。',
 L31:'发动平津战役围困华北枢纽，力争和平收编北平或强攻夺取华北优势。',
 L32:'发动辽沈战役强攻锦州与沈阳，力拼关门打狗重创全东北蓝军并抢 2 VP。',
 L33:'发动淮海战役集结相邻兵力强攻中原枢纽，贯穿华东铁路网并抢 2 VP。',
 L34:'发动渡江战役强攻江南核心并启动常驻压制，打穿长江防线且削弱蓝方点数。',
 L35:'趁警戒降至 2 强行启动划江而治，凭借大幅领先直接和平终局锁定胜局。',
 L36:'签署双十协定压低警戒，令对手若主动开战须付出 2 VP 违约代价。',
 L37:'依已控美苏外交格直接结算高额国运分，或抢先抢占外交阵地。',
 L38:'多点抢占无人控制空白格扩张版图，并趁警戒不超过 3 顺手再赚 2 VP。',
 L39:'打击蓝方薄弱铁路防线削弱国运，或藉点数优势巩固京平核心拿分。',
 L40:'趁动员领先从弃牌堆重启关键历史事件，再打出一波决定性节奏。',
 L41:'部署地方军阀牵制对手控制，或趁机发动安全政变收编白骰。',
 L42:'夺取美苏外交牌与美援站位，或痛击美国外交并进帐 2 VP。',
 L43:'全面恢复所有铁路通行，并沿铁路网快速调兵驰援或发动远距突击。',
 L44:'打击对手手牌或合并敌方骰子削弱控制，压缩对方后期调度空间。',
 L45:'窥探敌方手牌掌握计分动向，并伺机发动政变干扰对手阵地。',
 L46:'启动重点防御增援要地并锁死蓝控战场，防止红方以战略布局撤星或转移。',
 L47:'启动战略重心转移引擎，将战场移向红方优势点且后续转移仅需 3 OP 并附攻势加成。',
 L48:'介入争议战场执行撤星或重设，改写该区计分试算以利己方。'
};
const CANCEL_MAP={
 E19:['E10','E17'],E32:['E10','E27'],M03:['E09'],M18:['M31'],M20:['M29'],
 M24:['M09'],M26:['M19'],M31:['E10','E27'],L24:['L46'],L33:['L46'],L34:['L15'],L43:['M35']
};
function watchLead(p,vp=S.vp,dipHolder=S.diplomat){
 const lead=p===R?vp:-vp;
 return {lead,ahead:lead>0||lead===0&&dipHolder===p}
}
function setIntent(tag,text,replaceTags=null){
 const w=S.ai?.watch;
 if(!w)return;
 w.intent??=[];
 const item={tag:watchSafe(tag),text:watchSafe(text)};
 if(!item.text)return;
 const tags=Array.isArray(replaceTags)?replaceTags:replaceTags?[replaceTags]:[];
 const idx=tags.length?w.intent.findLastIndex(x=>tags.includes(x.tag)):-1;
 if(idx>=0)w.intent[idx]=item;
 else if(w.intent.length<4)w.intent.push(item);
 else w.intent[w.intent.length-1]=item
}
function zoneSwingText(beforeStats,afterStats,zList,p){
 const q=other(p),parts=[];
 for(const z of unique(zList)){
  const a=beforeStats[z],b=afterStats[z];
  if(!a||!b)continue;
  if(a.R.pts!==b.R.pts||a.B.pts!==b.B.pts||a[p].rank!==b[p].rank||a[q].rank!==b[q].rank){
   const rankJump=b[p].rank>a[p].rank?'（'+faction(p)+'升格'+b[p].label+'）':b[q].rank<a[q].rank?'（压低'+faction(q)+'至'+b[q].label+'）':'';
   parts.push(zones[z]+'试算 红 '+a.R.pts+'→'+b.R.pts+'、蓝 '+a.B.pts+'→'+b.B.pts+rankJump)
  }
 }
 return parts.join('；')
}
function scoringIntent(id,p,snap){
 const q=other(p),z=Number(id.slice(1))-1,a=snap.zStats[z],net=a[p].pts-a[q].pts;
 if(id==='L03'&&era()===2&&a[p].rank===3)
  return {tag:'直胜计分',text:'华东已达全面控制，立刻打出后期华东计分牌直接锁定胜利。'};
 if(net>0){
  const due=snap.dueBefore&&snap.dueBefore>=snap.remPlays?'，且恰逢本回合必出期限':'';
  return {tag:'抢先计分',text:zones[z]+'目前占优（'+faction(p)+a[p].label+' '+a[p].pts+' 分对'+faction(q)+a[q].label+' '+a[q].pts+' 分），趁优势落袋 ＋'+net+' VP'+due+'。'}
 }
 if(net===0)
  return {tag:'平手出清',text:zones[z]+'目前双方同为 '+a[p].pts+' 分，趁局势尚平先出清计分牌，避免后续被对手反超。'};
 if(snap.dueBefore&&snap.dueBefore>=snap.remPlays)
  return {tag:'期限止损',text:'本回合剩余行动轮已达计分期限，虽'+zones[z]+'暂时落后 '+Math.abs(net)+' 分（'+a[p].pts+' 对 '+a[q].pts+'），仍须依规则打出止损，避免留牌判负。'};
 return {tag:'趁早止损',text:zones[z]+'目前落后 '+Math.abs(net)+' 分（'+a[p].pts+' 对 '+a[q].pts+'），评估短时间难以逆转，趁分差扩大前先行脱手。'}
}
function eventIntentText(id,p,snap,head=false){
 if(scoring(id))return scoringIntent(id,p,snap);
 const q=other(p),canceled=(CANCEL_MAP[id]||[]).filter(k=>snap.activeBefore.includes(k));
 let extra='';
 if(canceled.length)extra='一举解除驻场牌《'+canceled.map(cardName).join('》《')+'》，并';
 if(id==='L43'&&snap.brokenBefore.length&&!canceled.length)extra='修复场上 '+snap.brokenBefore.length+' 段受损铁路并';
 if(id==='E13'&&head&&p===B){
  const rHead=snap.headsBefore?.R||S.heads?.R;
  if(rHead)return {tag:'头条反制',text:'以《中统破获地下电台》精准反制，直接取消红方头条《'+cardName(rHead)+'》并抢下回合先手。'};
  return {tag:'头条反制',text:'暗藏反制头条防堵红方高价值头条事件，力拼抢下回合先手。'}
 }
 const base=EVENT_INTENT[id];
 if(base)return {tag:head?'头条战略':'发动事件',text:(head?'亮出《'+cardName(id)+'》（'+CARDS[id].ops+' Ops）：':'')+extra+base};
 // 动态补充未列名事件（如日军事件或特殊重播）
 const vpDiff=(S.vp-snap.vpBefore)*(p===R?1:-1),bits=[];
 if(vpDiff>0)bits.push('进帐 ＋'+vpDiff+' VP');
 if(S.alert!==snap.alertBefore)bits.push('推动警戒 '+snap.alertBefore+'→'+S.alert);
 if(S.merit[p]>snap.meritBefore[p])bits.push('抢得战功');
 const flipped=all.filter(i=>snap.owner[i]!==p&&control(i)===p);
 if(flipped.length)bits.push('夺下'+flipped.slice(0,3).map(name).join('、')+'控制');
 const detail=bits.length?bits.join('、')+'，扩大盘面优势。':'趁当前盘势触发事件，扩大己方战略主动权。';
 return {tag:head?'头条战略':'发动事件',text:(head?'亮出《'+cardName(id)+'》：':'')+extra+detail}
}
function watchSnapBefore(t,d){
 const p=t.p,q=other(p),list=d.kind==='choose'?options(t):null,opt=list?list[d.index]:null;
 const zStats=zones.map((_,z)=>stats(z));
 const owner=Object.fromEntries(all.map(i=>[i,control(i)]));
 const st=Object.fromEntries(land.map(i=>[i,star(i)]));
 const mobBefore={R:S.mob.R,B:S.mob.B};
 const alertBefore=S.alert,vpBefore=S.vp,meritBefore={R:S.merit.R,B:S.merit.B};
 const brokenBefore=(S.brokenRails||[]).slice(),activeBefore=S.active.slice();
 const headsBefore={R:S.heads.R,B:S.heads.B},dipBefore=S.diplomat,arBefore=S.ar;
 const dueBefore=t.type==='turn'?dueScores(p).length:0;
 const remPlays=t.type==='turn'?guaranteedPlaysLeft(p):0;
 const forceCard=S.force[p]||null,stuck=!!S.round.stuck[p];
 const forcedEvent=d.kind==='play'&&!scoring(d.id)&&mustEvent(p,d.id)&&forceCard!==d.id&&!stuck;
 const ops=d.kind==='play'&&!scoring(d.id)?(d.id==='C00'&&d.mode.startsWith('d')?4:effective(p,d.id)):0;
 let coupInfo=null,fightInfo=null;
 if(opt?.steps?.[0]?.op==='coup'){
  const ct=opt.steps[0],a=dieAt(ct.i,ct.a),b=dieAt(ct.i,ct.b);
  if(a&&b){
   const margin=a.n+ct.ops-b.n+(p===R&&b.c===Y&&af('M25')?1:0)-(ct.i===30&&p===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
   let ch=0;for(let x=0;x<10;x++)ch+=Math.max(0,Math.min(10,x+margin));
   coupInfo={i:ct.i,aN:a.n,bC:b.c,bN:b.n,ops:ct.ops,safe:!!ct.safe,chance:ch,inTruce:peace(ct.i),extra:coupHasExtra(ct.i,b.c),front:violatesFront(p,ct.i,b.c)}
  }
 }
 if(opt?.steps?.[0]?.op==='fight'){
  const ft=opt.steps[0].t,f=forceData(ft,true);
  let winP=0,crushP=0,raiseP=0;
  for(let x=0;x<10;x++)for(let y=0;y<10;y++){
   const A=Math.max(0,f.A+f.mod+x),D=f.D+y,{res,raises}=battleResult(ft.i,A,D);
   if(res>0)winP++;if(res===2)crushP++;if(raises)raiseP++
  }
  fightInfo={i:ft.i,vs:ft.vs,id:ft.id,A:f.A,mod:f.mod,D:f.D,sup:ft.a.length,winP,crushP,raiseP,ignore:!!ft.ignore,inTruce:peace(ft.i),star:star(ft.i)}
 }
 return {type:t.type,p,q,t,d,opt,zStats,owner,st,mobBefore,alertBefore,vpBefore,meritBefore,brokenBefore,activeBefore,headsBefore,dipBefore,arBefore,dueBefore,remPlays,forceCard,stuck,forcedEvent,ops,coupInfo,fightInfo,from:t.from}
}
function describePlacements(ctx){
 const p=ctx.p,q=other(p),sites=unique(ctx.placed).filter(Boolean);
 if(!sites.length)return null;
 const flipped=sites.filter(i=>ctx.owner[i]!==p&&control(i)===p);
 const dipFlipped=flipped.filter(i=>i>=40),landFlipped=flipped.filter(i=>i<40);
 const infiltrated=sites.filter(i=>i<40&&star(i)&&ctx.owner[i]===q&&!ctx.hadOwn?.[i]);
 const afterStats=zones.map((_,z)=>stats(z));
 const touchedZ=unique(sites.filter(i=>i<40).map(zone));
 const swing=zoneSwingText(ctx.zStats,afterStats,touchedZ,p);
 const bits=[];
 if(dipFlipped.length)bits.push('夺下'+dipFlipped.map(name).join('、')+'强化外交外援与相关事件条件');
 if(landFlipped.length)bits.push('翻转夺控'+landFlipped.slice(0,3).map(name).join('、')+(landFlipped.length>3?'等 '+landFlipped.length+' 处':''));
 if(infiltrated.length&&!landFlipped.includes(infiltrated[0]))bits.push('潜伏进驻敌控战场'+infiltrated.slice(0,2).map(name).join('、')+'取得后续撤星或转移权');
 const eastBreak=touchedZ.includes(2)&&ctx.zStats[2][q].rank===3&&afterStats[2][q].rank<3;
 const eastLock=touchedZ.includes(2)&&era()===2&&afterStats[2][p].rank===3&&ctx.zStats[2][p].rank<3;
 if(eastLock)bits.push('一举达成华东全面控制，建立直胜威慑');
 else if(eastBreak)bits.push('打破对手华东全面控制威胁');
 if(!bits.length){
  const front=sites.filter(i=>i<40&&(has(i,q)||near[i].some(j=>has(j,q))));
  if(front.length)bits.push('补强前线要地'+front.slice(0,3).map(name).join('、')+'，拉高会战战力与防政变韧性');
  else bits.push('增援'+sites.slice(0,3).map(name).join('、')+'巩固根据地与战区站位')
 }
 if(era()===1&&sites.some(i=>i<40&&has(i,Y)))bits.push('兼顾第 4 回合末日本受降后的接收卡位');
 const prefix=ctx.id==='C00'?'动用外交牌高点数，':ctx.forcedEvent&&CARDS[ctx.id].col===q?'消化敌牌《'+cardName(ctx.id)+'》并将 '+ctx.ops+' Ops 投入放点，':ctx.forcedEvent?'消化日军牌《'+cardName(ctx.id)+'》并将 '+ctx.ops+' Ops 投入放点，':'';
 return {tag:ctx.mode==='dplace'?'外交争夺':'放置影响力',text:prefix+bits.join('，')+(swing?'（'+swing+'）':'')+'。'}
}
function recordIntent(t,d,snap){
 if(!snap)return;
 const p=snap.p,q=snap.q,w=S.ai.watch,{ahead}=watchLead(p,snap.vpBefore,snap.dipBefore);
 // 1. 开局选战场
 if(t.type==='draft'&&d.kind==='choose'){
  const i=snap.opt?.site;if(!i)return;
  const z=zone(i),after=stats(z),before=snap.zStats[z];
  let why='';
  if(snap.owner[i]===p||has(i,p))why='己方开局即有驻军，设星可直接转化为'+zones[z]+'计分领先';
  else if(p===R&&!rail(i))why='挑选非铁路根据地设星，避开蓝军铁路远援优势、易守难攻';
  else if(p===B&&rail(i))why='挑选铁路要冲设星，方便蓝军发挥铁路远援与机动优势';
  else if(has(i,q))why='抢先在对手周边设星，牵制敌方'+zones[z]+'计分布局';
  else why='抢占'+zones[z]+'关键节点布设战场，利于后续开局部署快速夺控';
  const sw=before.R.pts!==after.R.pts||before.B.pts!==after.B.pts?'（'+zones[z]+'试算 红 '+before.R.pts+'→'+after.R.pts+'、蓝 '+before.B.pts+'→'+after.B.pts+'）':'';
  setIntent('开局选星','在'+zones[z]+'·'+name(i)+'布设开局战场：'+why+sw+'。',['开局选星']);
  return
 }
 // 2. 开局自由部署
 if(t.type==='setup'){
  if(d.kind==='choose'&&snap.opt?.site){
   if(!watchCtx||watchCtx.type!=='setup'||watchCtx.p!==p)watchCtx={type:'setup',p,zStats:snap.zStats,owner:snap.owner,sites:[]};
   watchCtx.sites.push(snap.opt.site);return
  }
  if(d.kind==='accept'){
   const ctx=watchCtx?.type==='setup'&&watchCtx.p===p?watchCtx:{p,zStats:snap.zStats,owner:snap.owner,sites:t.used||[]};
   const uniq=unique(ctx.sites);
   const flipped=uniq.filter(i=>ctx.owner[i]!==p&&control(i)===p);
   const top=uniq.slice().sort((a,b)=>ctx.sites.filter(k=>k===b).length-ctx.sites.filter(k=>k===a).length).slice(0,3);
   const afterStats=zones.map((_,z)=>stats(z));
   const swing=zoneSwingText(ctx.zStats,afterStats,unique(uniq.map(zone)),p);
   const focus=flipped.length?'成功抢下'+flipped.slice(0,4).map(name).join('、')+'控制权':'集中巩固'+top.map(name).join('、')+'核心驻防与防政变韧性';
   setIntent('开局布局','重点配点投向'+top.map(name).join('、')+'，'+focus+(swing?'（'+swing+'）':'')+'，为首回合头条与战区计分打底。',['开局布局']);
   watchCtx=null;return
  }
 }
 // 3. 头条暗选与揭晓（暗选时绝不读取或显示牌名）
 if(t.type==='headline'){
  if(now()?.type==='headline'||!(S.heads.R&&S.heads.B)){
   setIntent('暗选头条','已依当前盘势与印制点数先手顺序秘密选定头条，待双方同时揭晓后再公开本步战略意图。',['暗选头条']);
   return
  }
  const myHead=S.heads[p];
  if(myHead){
   const ev=eventIntentText(myHead,p,snap,true);
   setIntent(ev.tag,ev.text,['暗选头条','头条战略','头条反制','直胜计分','抢先计分','平手出清','期限止损','趁早止损'])
  }
  return
 }
 // 轮到另一方执行已揭晓头条时，补上该方的头条意图
 if((snap.arBefore===0||t.type==='message'&&t.label==='头条揭晓')&&snap.headsBefore?.R&&snap.headsBefore?.B&&snap.headsBefore[p]&&!w.intent?.length&&t.type!=='draft'&&t.type!=='setup'){
  const ev=eventIntentText(snap.headsBefore[p],p,snap,true);
  setIntent(ev.tag,ev.text)
 }
 // 4. 主行动轮出牌
 if(t.type==='turn'&&d.kind==='play'){
  const id=d.id,mode=d.mode,ops=snap.ops;
  if(w.intent?.length&&watchCtx?.ar!==undefined&&watchCtx.ar!==S.ar){
   w.intent=w.intent.filter(x=>x.tag==='额外行动')
  }
  const hadOwn=Object.fromEntries(land.map(i=>[i,has(i,p)]));
  watchCtx={type:'play',p,ar:S.ar,id,mode,ops,forcedEvent:snap.forcedEvent,zStats:snap.zStats,owner:snap.owner,hadOwn,placed:[],rails:[]};
  if(scoring(id)){
   const sc=scoringIntent(id,p,snap);setIntent(sc.tag,sc.text);return
  }
  if(mode==='event'){
   const ev=eventIntentText(id,p,snap,false);setIntent(ev.tag,ev.text);return
  }
  if(mode==='mobil'){
   const g=snap.mobBefore[p]+1,m=mobil[g],pct=(10-m[1])*10,first=snap.mobBefore[q]<g;
   const reward=g%2?(first?'首达 ＋'+m[2]+' VP':'次达 ＋'+m[3]+' VP'):(first?'夺取「'+mobText[g]+'」特权':'抵销对手「'+mobText[g]+'」特权');
   if(snap.forcedEvent&&CARDS[id].col===q){
    setIntent('动员压牌','刻意将敌方强牌《'+cardName(id)+'》投入政经动员第 '+g+' 格直接压制事件不触发，同时以 '+pct+'% 胜率争取'+reward+'。')
   }else{
    setIntent('政经动员','投入 '+ops+' Ops 推进动员第 '+g+' 格（成功率 '+pct+'%），目标'+reward+'，拉开长期节奏与国运优势。')
   }
   return
  }
  if(mode==='choose'){
   setIntent('先事件后点数','先让《'+cardName(id)+'》事件结算完毕，再依结算后的新盘面灵活运用 '+ops+' Ops 应对。');return
  }
  if(mode==='pass'){
   setIntent('放弃点数','目前盘面无合适的点数行动目标，放弃点数以安全消化手牌《'+cardName(id)+'》。');return
  }
  const fNote=id==='C00'?'动用外交牌高点数，':snap.forcedEvent&&CARDS[id].col===q?'趁对手事件威胁较低时消化敌牌《'+cardName(id)+'》，':snap.forcedEvent?'消化日军牌《'+cardName(id)+'》，':'';
  const modeTag={place:'放置影响力',dplace:'外交争夺',battle:'发动会战',coup:'发动政变',dcoup:'外交政变',establish:'建立战场',revoke:'移除战场',shiftField:'战略转移',breakRail:'破坏铁路',repairRail:'修复铁路'}[mode]||'使用点数';
  const opsLead=ops>0?'以 '+ops+' Ops ':'虽为 0 Ops 仍可';
  const actionPhrase=modeTag.startsWith('发动')?modeTag:'执行'+modeTag;
  setIntent(modeTag,fNote+opsLead+actionPhrase+'，争夺关键盘面主动权。');
  return
 }
 // 4b. 先事件后点数（或 E34／M33）进入点数模式选单
 if(t.type==='menu'&&d.kind==='choose'&&snap.opt?.steps?.[0]?.type==='ops'){
  const mv=snap.opt.steps[0],mode=mv.mode,ops=mv.ops,id=mv.id;
  const hadOwn=Object.fromEntries(land.map(i=>[i,has(i,p)]));
  watchCtx={type:'play',p,ar:S.ar,id,mode,ops,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,hadOwn,placed:[],rails:[]};
  if(mode==='mobil'){
   const g=snap.mobBefore[p]+1,m=mobil[g],pct=(10-m[1])*10,first=snap.mobBefore[q]<g;
   const reward=g%2?(first?'首达 ＋'+m[2]+' VP':'次达 ＋'+m[3]+' VP'):(first?'夺取「'+mobText[g]+'」特权':'抵销对手「'+mobText[g]+'」特权');
   setIntent('政经动员','事件结算后将 '+ops+' Ops 投入动员第 '+g+' 格（成功率 '+pct+'%），争取'+reward+'。',['先事件后点数','政经动员']);
  }else if(mode==='pass'){
   setIntent('放弃点数','事件结算后盘面无合适点数目标，放弃点数。',['先事件后点数','放弃点数']);
  }else{
   const modeTag={place:'放置影响力',dplace:'外交争夺',battle:'发动会战',coup:'发动政变',dcoup:'外交政变',establish:'建立战场',revoke:'移除战场',shiftField:'战略转移',breakRail:'破坏铁路',repairRail:'修复铁路'}[mode]||'使用点数';
   const actionPhrase=modeTag.startsWith('发动')?modeTag:'执行'+modeTag;
   setIntent(modeTag,'事件结算后运用 '+ops+' Ops '+actionPhrase+'，即时因应新盘势。',['先事件后点数','使用点数']);
  }
  return
 }
 // 5. 放置影响力累积说明
 if(t.type==='place'&&d.kind==='choose'){
  if(!watchCtx||watchCtx.p!==p)watchCtx={type:'play',p,id:t.id||S.last,mode:t.diplomatic?'dplace':'place',ops:t.n,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,hadOwn:Object.fromEntries(land.map(i=>[i,has(i,p)])),placed:[],rails:[]};
  if(snap.opt?.site)watchCtx.placed.push(snap.opt.site);
  const desc=describePlacements(watchCtx);
  if(desc)setIntent(desc.tag,desc.text,['放置影响力','外交争夺','使用点数']);
  return
 }
 // 6. 会战掷骰（精确战力与胜率分析）
 if(snap.fightInfo){
  const f=snap.fightInfo,att=f.A+f.mod,def=f.D;
  const statsTxt='（基础战力 '+att+' 对 '+def+'，2:1 以上胜率约 '+f.winP+'%'+(f.crushP>=15?'、3:1 全歼约 '+f.crushP+'%':'')+'）';
  let tag='主动会战',why='';
  if(era()===1&&f.vs===Y){
   tag='抗战抢功';
   why='全面抗战期集结兵力清剿'+name(f.i)+'日军'+statsTxt+'，争抢战功领先'+(f.i<10&&p===R?'并布局战后东北接收':f.i>=10&&p===B?'并布局战后关内接收':'')+'。'
  }else if(f.inTruce&&f.ignore){
   tag='事件突袭';
   why='借事件无视停火限制强攻'+name(f.i)+statsTxt+'，且守方无法派兵协防，乘虚扩大战果。'
  }else if(!ahead&&snap.alertBefore<=3&&(f.star||f.raiseP>=30)){
   tag='破局强攻';
   why='目前落后且警戒偏低（'+snap.alertBefore+'），于'+name(f.i)+'发动强攻'+statsTxt+'，抢夺战功并力拼推升警戒，防止对手靠和平停战锁胜。'
  }else if(f.winP>=55){
   tag='优势强攻';
   why='于'+name(f.i)+(f.sup?'集结 '+f.sup+' 处支援':'凭本地兵力')+'形成优势'+statsTxt+'，力求击溃守军翻转控制并稳赚战功。'
  }else{
   why='在'+name(f.i)+'发动会战'+statsTxt+'，争夺战区要地控制并消耗对手前线兵力。'
  }
  setIntent(tag,why,['发动会战','主动会战','优势强攻','破局强攻','抗战抢功','事件突袭','使用点数']);
  return
 }
 // 7. 政变掷骰（精确胜率与最新停战／白骰规则分析）
 if(snap.coupInfo){
  const c=snap.coupInfo,ch='（胜率约 '+c.chance+'%）';
  let tag='发动政变',why='';
  if(c.i>=40){
   tag='外交政变';
   why='对'+name(c.i)+'发动外交政变'+ch+'，争夺美苏外交格控制权以强化外援点数与相关事件。'
  }else if(c.bC===W){
   tag='无罚收编';
   why='对'+name(c.i)+'军阀白骰发动政变'+ch+'，白骰目标不受警戒变动与罚分限制，可安全收编扩张控制。'
  }else if(c.extra&&!c.inTruce&&ahead&&snap.alertBefore<=3){
   tag='压警戒抢和';
   why='目前领先且警戒已降至 '+snap.alertBefore+'，针对非停战区战场'+name(c.i)+'发动政变'+ch+'，成功可顺势再降警戒逼近和平终局，且失败无额外惩罚。'
  }else if(c.extra&&c.inTruce){
   tag='停战区政变';
   why='对停战区战场'+name(c.i)+'发动政变'+ch+'，'+(!ahead?'落后局势下即使冒失败送对手 1 VP 风险，仍力拼成功推升警戒解除停火并夺回战场':'凭借较高胜算强夺停战区战场控制，巩固战区计分优势')+'。'
  }else if(c.extra&&!c.inTruce){
   tag='战场政变';
   why='对非停战区战场'+name(c.i)+'发动政变'+ch+'，争夺关键战场控制权且失败无额外 VP 惩罚。'
  }else{
   tag='政变夺控';
   why='对一般格'+name(c.i)+'发动政变'+ch+'，不影响大局警戒，专注翻转地点控制与清除敌方影响力。'
  }
  setIntent(tag,why,['发动政变','外交政变','战场政变','停战区政变','压警戒抢和','无罚收编','政变夺控','使用点数']);
  return
 }
 // 8. 战略布局（立星／撤星／转移）
 if(t.type==='layout'&&d.kind==='choose'&&snap.opt?.site&&(t.mode!=='shiftField'||snap.from)){
  const i=snap.opt.site,from=snap.from,afterStats=zones.map((_,z)=>stats(z));
  const zList=from?[zone(from),zone(i)]:[zone(i)],sw=zoneSwingText(snap.zStats,afterStats,zList,p);
  if(t.mode==='establish'){
   setIntent('建立战场','在'+zones[zone(i)]+'·'+name(i)+'建立永久战场，将己方优势控格转化为额外计分星'+(sw?'（'+sw+'）':'')+'。',['建立战场','使用点数'])
  }else if(t.mode==='revoke'){
   const stopL03=zone(i)===2&&snap.zStats[2][q].rank===3&&afterStats[2][q].rank<3;
   setIntent('移除战场','移除'+zones[zone(i)]+'·'+name(i)+'战场，'+(stopL03?'直接瓦解对手华东全面控制威胁':'削弱敌方在'+zones[zone(i)]+'的战场加分与支配优势')+(sw?'（'+sw+'）':'')+'。',['移除战场','使用点数'])
  }else if(t.mode==='shiftField'&&from){
   const l47=p===R&&af('L47')?'，并触发 L47 当回合移入地会战 ＋1 加成':'';
   setIntent('战略转移','将战场由'+name(from)+'永久移至'+name(i)+'，同时削弱对手据点价值并强化己方控格计分'+(sw?'（'+sw+'）':'')+l47+'。',['战略转移','使用点数'])
  }
  return
 }
 // 9. 铁路破坏与修复
 if(t.type==='rail'&&d.kind==='choose'&&snap.opt?.steps?.[0]?.op==='railEdit'){
  const step0=snap.opt.steps[0],e=step0.e,on=step0.mode==='breakRail';
  if(!watchCtx||watchCtx.p!==p)watchCtx={type:'play',p,id:t.id||S.last,mode:step0.mode,ops:t.ops,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,placed:[],rails:[]};
  watchCtx.rails.push(e);
  const segs=unique(watchCtx.rails).map(edgeShort).join('、');
  if(on)setIntent('破坏铁路','永久破坏铁路 '+segs+'，切断对手沿线的铁路远援与机动通道，限制敌军跨区驰援前线。',['破坏铁路','使用点数']);
  else setIntent('修复铁路','修复铁路 '+segs+'，重新打通己方跨区铁路干线，恢复主力远距增援与机动能力。',['修复铁路','使用点数']);
  return
 }
 // 10. 额外行动轮、脱困与被动回应步骤
 if(t.type==='extra'){
  if(d.kind==='extra')setIntent('额外行动','启动额外行动轮多打出一张手牌，把握回合收官窗口扩大控格优势或消化计分牌。',['额外行动','保留手牌']);
  else setIntent('保留手牌','评估现有盘面无须强打，放弃额外行动轮并保留手牌至下回合灵活运用。',['额外行动','保留手牌']);
  return
 }
 if(snap.opt?.steps?.[0]?.op==='break'){
  const cid=snap.opt.steps[0].id;
  setIntent('解除封锁','受封锁陷阱限制，舍弃《'+cardName(cid)+'》执行检定（掷出 4 以上脱困），力求尽早恢复正常行动节奏。',['解除封锁']);
  return
 }
 if(t.type==='menu'&&t.label?.includes('留手牌')){
  if(snap.opt?.steps?.[0]?.op==='discard')setIntent('动员特权弃牌','运用第 6 格动员特权弃掉不利手牌，避免下回合被迫消化敌方事件。',['动员特权弃牌','保留强牌']);
  else setIntent('保留强牌','评估最后一张手牌具备较高战略价值，决定保留至下回合使用。',['动员特权弃牌','保留强牌']);
  return
 }
 // 换边后作为回应方处理对手的事件（尚未记录主动意图时补上战术意图）
 if(!w.intent?.length&&d.kind==='choose'&&snap.opt){
  if(t.type==='damage')setIntent('伤亡控损','优先从次要或较不易失控的据点分摊损失，极力保住核心战场与战区控制权。');
  else if(t.type==='gain')setIntent('增援配点','优先补强关键战场与争夺要地，稳固控制权并拉高前线防御战力。');
  else if(t.type==='split')setIntent('拆骰稳控','将高点骰拆分为多颗骰子，垫高控制门槛并降低被单次政变翻盘风险。');
  else if(t.type==='merge')setIntent('并骰削控','合并目标骰子减少其颗数，松动敌方地点控制权与战区试算。');
  else if(t.type==='convertPick')setIntent('收编扩张','优先收编高价值战场或交通枢纽，最大化单步战区控格收益。');
  else if(t.type==='menu'||t.type==='select')setIntent('战术抉择','权衡盘面得失后选择「'+snap.opt.label+'」，争取最有利或损耗最小的结算结果。')
 }
}
function watchRecord(t,d,snap){
 const w=S.ai.watch;
 if(t.type==='headline'){
  w.cards=[];
  if(now()?.type==='headline')beginReport(faction(t.p)+' AI 已选定头条，等待双方揭晓。',t.p,'头条暗选')
 }
 if(t.type==='turn')w.cards=[d.id];
 if(now()?.type==='message'&&!now().private){
  if(now().label==='头条揭晓')w.cards=now().cards.slice();
  if(now().rolls)w.rolls=now().rolls
 }
 if(t.type==='message'&&!t.private&&t.rolls)w.rolls=t.rolls;
 if(t.type==='extra'&&d.kind==='accept')note(faction(t.p)+' AI 保留手牌。');
 recordIntent(t,d,snap)
}
function watchIntentHtml(w){
 const list=w?.intent;
 if(!Array.isArray(list)||!list.length)return '';
 return '<div class="watchIntent"><div class="watchIntentHead">'+icon('target')+'<span>本步战略意图</span></div>'+
  list.map(x=>'<div class="watchIntentItem"><b class="intentTag">'+x.tag+'</b><span class="intentText">'+x.text+'</span></div>').join('')+'</div>'
}
function watchCaption(){
 const r=S.ai.watch.rivals;
 return 'AI 观战　·　红方 '+levels[r.R]+' ／ 蓝方 '+levels[r.B]
}
function handoffPanel(t){
 const a=S.ai,w=a.watch,p=a.side;
 const label=w.first==='draft'?'战场已选定':w.first==='setup'?'部署完成':w.first==='headline'&&t.type==='headline'?'头条已选定':'行动结束';
 const before=w.before,after=watchStats(),changes=[];
 if(after.vp!==before.vp)changes.push(faction(after.vp>before.vp?R:B)+' ＋'+Math.abs(after.vp-before.vp)+' VP');
 if(before.alert!==after.alert)changes.push('警戒 '+before.alert+' → '+after.alert);
 for(const k of sides)if(before[k]!==after[k])changes.push(color[k]+'方战功 '+before[k]+' → '+after[k]);
 const rows=aiRows();
 const results=rows.length?actionGroups(rows).map(g=>{
  const battle=g.findLast(l=>l.battle)?.battle,lines=shortReport(g);
  const summary=battle?[lines[1],'支援 '+(battle.attack.support.map(v=>v.site+' '+v.dice).join('、')||'无'),'协防 '+(battle.defense.support.map(v=>v.site+' '+v.dice).join('、')||'无'),battle.effect]:
   g.some(r=>r.deployment)?[lines[1]]:g.slice(1).filter(r=>['ops','coup','decision','mobil','unit','place','convert','loss','score','event','alert','layout','rail'].includes(r.kind)).map(r=>r.msg);
  return [lines[0],...(summary.length?summary:lines.slice(1))].filter(Boolean).map(s=>'<div>'+s+'</div>').join('')
 }).join(''):'<div>'+faction(p)+' AI 已完成此步骤。</div>';
 const rolls=w.rolls.length?'<div class="rolls">'+w.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>':'';
 return '<div class="eyebrow">'+badge(p)+faction(p)+' AI · '+levels[a.level]+'</div><h2>'+label+'</h2>'+
  btn(rows.length?'report':'log',icon('log')+' 查看详细战报　›','watchDetails')+
  (changes.length?'<div class="swing">'+changes.join('　')+'</div>':'')+
  watchIntentHtml(w)+
  '<div class="watchNotes">'+results+'</div>'+rolls
}
function handoffControl(){
 if(!needsHandoff())return '';
 const p=current(),t=now();
 const label=t.type==='setup'?'开局部署':t.type==='message'?(t.private?'处理情报':t.label):actInfo[t.type]||'结算事件';
 return '<div class="handoff"><div class="upNext" role="status">下一步　'+label+'</div>'+
  btn('handoff',badge(p)+'确认，换'+faction(p)+' AI','primary wide')+'</div>'
}
function watchDesk(){
 const {cards,rivals}=S.ai.watch;
 const seat=p=>'<div class="seat '+p+(!S.winner&&S.ai.side===p?' active':'')+'">'+badge(p)+'<div><strong>'+faction(p)+' AI</strong><small>'+levels[rivals[p]]+'　手牌 '+S.hand[p].length+'/'+handLimit()+'</small>'+(S.diplomat===p?'<small class="heldDip">另持外交牌</small>':'')+'</div></div>';
 const reveals=cards.length?cards.map(k=>btn('see:'+k,printed(k),'watchCard')).join(''):printed('00','watchBack');
 const caption=now()?.type==='draft'?'选定开局战场':cards.length===2?'头条揭晓':cards.length===1?'最近出牌':S.ar<0?'开局部署':'暗选头条';
 const line=now()?.type==='draft'?'已选 '+S.fields.length+'／4　'+S.fields.map(f=>name(f.i)).join('、'):cards.length?cards.map(cardName).join('、'):S.ar<0?'红方 7 点　蓝方 6 点':'双方选定后同时揭晓';
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('eye')+'观战席</h3>'+speedButton()+btn('log',icon('log')+'记录','chip')+'<span class="spacer"></span>'+
  btn('deck','牌库 '+S.deck.length+'　弃牌 '+S.discard.length+'　驻场 '+S.active.length,'chip deckInfo')+'</div>'+
  '<div class="watchDesk">'+seat(R)+'<div class="watchCenter"><div class="watchCards">'+reveals+'</div><div class="watchMeta"><small>'+caption+'</small><strong>'+line+'</strong></div></div>'+seat(B)+'</div>'
}
