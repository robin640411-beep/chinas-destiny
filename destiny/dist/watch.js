'use strict';
// side 記錄觀眾已放行的一方。規則佇列即使切換操作者，也必須等觀眾親自交棒。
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
  '<div class="levelChoices" role="group" aria-label="'+faction(p)+' AI 難度">'+levels.map((v,i)=>'<button data-act="rival:'+p+':'+i+'" aria-pressed="'+(i===rivals[p])+'">'+v+'</button>').join('')+'</div>';
 popup('<div class="eyebrow">'+icon('eye')+' 觀戰模式</div><h2>AI 對 AI</h2><p>先由兩方 AI 輪流選定四區戰場，再部署影響力。每次換邊時，按下確認才會讓另一方行動。</p>'+
  sides.map(row).join('')+(live?'<p class="warning">開始新局會取代目前的自動存檔。</p>':'')+
  btn('new:watch',live?'確認開新局並觀戰':'開始觀戰','primary wide'),'watchSetup')
}
function setRival(p,n){
 rivals[p]=n;
 for(const b of D.querySelectorAll('[data-act^="rival:'+p+':"]'))b.setAttribute('aria-pressed',String(b.dataset.act==='rival:'+p+':'+n))
}
function initWatch(fast){
 watchCtx=null;
 S.ai={side:R,level:rivals.R,fast,report:[],watch:{rivals:{...rivals},memory:{},cards:[],...watchSetupState()}};
 note('觀戰開始。紅方 '+levels[rivals.R]+' AI 對藍方 '+levels[rivals.B]+' AI。')
}
function handoff(){
 if(!needsHandoff()||D.open||!lobby.hidden||pausedAI)return;
 const a=S.ai,w=a.watch,p=current();
 cancelAI();aiStepping=false;watchCtx=null;
 // 兩邊分別保留透過事件取得的情報，不把上一方的記憶交給對手。
 if(a.intel?.turn===S.turn)w.memory[a.side]=a.intel;
 else delete w.memory[a.side];
 a.side=p;a.level=w.rivals[p];a.report=[];a.reportFrom=a.reportEnd=S.log.length;
 if(w.memory[p]?.turn===S.turn)a.intel=w.memory[p];else delete a.intel;
 Object.assign(w,watchSetupState());
 viewer=p;aiFocus=0;storeGame();render();ping(455)
}

// ===== 觀戰戰略意圖解析（純讀公開盤面，不耗亂數，絕不洩露暗牌與未揭曉頭條） =====
const EVENT_INTENT={
 E05:'重點清除藍控區的紅方滲透影響力並推升警戒，鞏固前期盤面控制。',
 E06:'集中增援南京、武漢與蚌埠核心據點，力拚穩控京漢順手進帳國運分。',
 E07:'沿鐵路增援並北上主動開戰，趁開局兵力優勢爭搶華北與中原要衝。',
 E08:'憑藉上海控制權收穫國運加分，並集中補強京滬浙與美國外交支點。',
 E09:'提早啟動德國軍事顧問團常駐效果，往後每回合鐵路會戰皆享 ＋2 戰力優勢。',
 E10:'啟動五次圍剿常駐壓制，墊高紅方在華東、華中的放點與會戰支援門檻。',
 E11:'對沿線軍閥發動削藩檢定，爭取低成本收編白骰擴張控制範圍。',
 E12:'合併南方紅骰削減其顆數並扣損點數，動搖紅方根據地控制權。',
 E13:'打亂對手節奏並收穫情報牽制收益。',
 E14:'全覽藍方手牌掌握計分動向，並順勢潛伏安全政變打擊敵方據點。',
 E15:'集中補強南昌與華中農村根據地，並藉拆骰鞏固開局控制權。',
 E16:'強援井岡山或非鐵路根據地並拆骰穩控，建立難以被藍軍快速清剿的基地。',
 E17:'建立中華蘇維埃共和國常駐引擎，穩固南昌計分星並換取每回合免費增援。',
 E18:'啟動古田會議常駐防護，增強紅軍反政變防禦與會戰擲出 0 點重擲保險。',
 E19:'執行長征戰略轉移，將受壓南方兵力轉進延安重建根據地並進帳 1 VP。',
 E20:'動員農村周邊兵力發動游擊反擊，高效率消耗對手並爭取戰功與國運紅利。',
 E21:'強化一般格控制並拆分為多顆骰子，拉高敵方翻控與政變門檻。',
 E22:'向京津滬漢等核心都市滲透布子，搶佔潛伏據點並伺機拿取國運加分。',
 E29:'收編北方軍閥或增援延安、西安，爭奪關中與華北控制權。',
 E30:'藉中原大戰壓力消耗對手手牌或重創中線防務，改寫華中勢力消長。',
 E31:'削弱台灣日軍並搶先登島設點兼取 1 VP，預先布局海島據點。',
 E32:'重設大局警戒至 3 並拿取 1 VP，同時強化西北根據地或收編西安軍閥。',
 E33:'壓縮對手本回合有效行動點數，限縮敵方放點擴張與作戰空間。',
 E34:'藉事件化解手中不利的敵方或日軍事件，轉化為純點數靈活運用。',
 E35:'拆分手上高點骰為多顆骰子，加固關鍵據點控制並提高敵方政變難度。',
 E36:'合併對手多顆骰子減少其顆數，動搖敵方在關鍵戰區的地點控制。',
 E37:'沿鐵路增援並將戰場重心移向鐵路要衝，放大藍方鐵路遠援計分優勢。',
 E38:'補強非鐵路根據地並調整鐵路戰場配置，避開敵方鐵路網正面優勢。',
 M13:'針對日偽或敵方目標執行精準打擊與安全政變，低風險搶分或翻控。',
 M14:'強化與日軍接壤處兵力，並趁已有戰功順勢進帳 1 VP。',
 M15:'增援南方並結合軍閥聯防強攻日軍，搶奪抗戰戰功與額外國運加分。',
 M16:'啟動飛虎隊常駐空中優勢，後續對日會戰享有 ＋2 戰力與遠距空中支援。',
 M17:'啟動開羅會議常駐效果，進帳外交國運並預鎖戰後台灣額外接收優勢。',
 M18:'重創南方非戰場紅軍據點並推升大局警戒，打擊紅方敵後擴張。',
 M19:'啟動封鎖陷阱迫使紅方耗費手牌檢定脫困，打亂其行動節奏。',
 M20:'大規模增援非紅控要地與美國外交格，同步拆骰穩控擴大盤面優勢。',
 M21:'補強華中核心並自本地發動 ＋2 修正反攻，穩固中線戰場並搶戰功。',
 M22:'偵察敵方部分手牌掌握計分動向，並就地潛伏發動安全政變。',
 M23:'鞏固晉察冀或太原抗戰支點、打擊周邊日軍，同時穩拿戰功與 1 VP。',
 M24:'發動百團大戰打擊華北日軍、切斷華北鐵路網，並一次進帳 2 點戰功。',
 M25:'啟動論持久戰常駐引擎，抗戰期對日放點減費並強化反日政變成功率。',
 M26:'大舉增援延安並拆骰穩控，鞏固陝北大本營並拿取控制加分。',
 M27:'啟動延安整風常駐防護守住陝北免被政變收編，同時順勢優化手牌。',
 M28:'進駐蘇北與華東非鐵路區建立根據地，並伺機發動游擊突擊搶戰功。',
 M29:'啟動封鎖陷阱迫使藍方耗牌檢定脫困，拖緩其行動與補防節奏。',
 M30:'鞏固農村據點拆骰並設下防禦工事，大幅削弱藍方本回合進攻修正。',
 M31:'建立抗日民族統一戰線常駐牽制，增援拿分並令對方內戰互攻須付 VP 代價。',
 M32:'趁當前戰功領先立即兌現最高 3 VP 紅利，拉開天命國運差距。',
 M33:'強換對手點數最高的手牌擴大點數優勢，壓縮對方大牌調度。',
 M34:'爭奪美蘇外交牌控制權，持有時直接兌現 2 VP 並備妥高點數王牌。',
 M35:'重創豫東黃泛區各方兵力並阻斷周邊鐵路，延緩敵軍沿線推進。',
 M36:'強化蘇聯外交並清剿華北、華中日軍，順勢搶取抗戰戰功。',
 M37:'策動地方軍閥武裝起義強攻日軍，低損耗爭奪抗戰戰功、VP 與戰後落點。',
 M38:'選擇切斷敵方關鍵鐵路幹線或休整前線兵力，掌握主動權。',
 M39:'於上海設立實體戰場並引入日軍重兵，攪動華東原本的計分格局。',
 M40:'撤除華東或華中戰場並封鎖本回合立星，打亂對手的戰區計分優勢。',
 M41:'強化東北日軍勢力並轉移戰場位置，重塑區域計分重心。',
 L05:'檢視紅方手牌並鎖定其下輪只能用點數，同時清除藍控區紅方滲透。',
 L06:'集中補強京滬漢台核心據點並拆骰穩控，構築後期防線。',
 L07:'因應蘇聯外交態勢大舉進軍東北鐵路要衝，搶佔關外主動權。',
 L08:'強化美國外交與美援投射點，並爭取同時控有華盛頓與南京的加分。',
 L09:'自華東既有據點發動 ＋2 修正反攻，守住華東命脈並搶奪戰功。',
 L10:'強化西北攻勢直撲延安並享 ＋2 修正，力爭奪控紅方核心再賺 2 VP。',
 L11:'啟動美軍顧問團與撤台防線常駐效果，補強東南與台灣並重挫紅方跨海進攻。',
 L12:'啟動藍方額外行動輪並多點增援沿海大城，掌握本回合收官節奏。',
 L13:'強援東北四平、瀋陽與錦州鐵路門戶，緊接會戰或政變爭奪東北控制。',
 L14:'壓低大局警戒並封鎖紅方關鍵戰區行動，拖緩對手後期攻勢。',
 L15:'啟動長江防線常駐天險並鞏固京滬漢，大幅限縮紅軍跨江會戰支援。',
 L16:'補強華北鐵路防線並收編當地軍閥，阻滯紅軍南下節奏。',
 L17:'發動全面內戰拉高警戒至 5 解除所有停火，沿鐵路大舉增援並主動開戰。',
 L18:'啟動播遷台灣常駐保底，重兵駐防台灣並為華東增加己方專屬計分星。',
 L19:'大幅強化美國外交站位並多點增援藍軍主力，穩固後期盤面。',
 L20:'公開並精準銷毀藍方關鍵手牌，重創對手後期行動與反擊籌碼。',
 L21:'向相鄰藍軍薄弱據點或軍閥滲透突襲，以低成本安全政變翻轉控制。',
 L22:'憑藉蘇聯外交站位大舉增援東北根據地，構築北滿戰略反攻基地。',
 L23:'動搖藍控核心都市的民心並併骰減顆，鬆動藍方華東與華北控制權。',
 L24:'發動孟良崮重創華東藍軍精銳，進帳國運與戰功並擴大山東優勢。',
 L25:'突襲台灣削弱藍軍並搶灘布子，威脅藍方海島保底據點。',
 L26:'增援東北紅軍並憑北滿根據地加成發動會戰，力拚奪取東北主導權。',
 L27:'啟動土地改革常駐農村引擎，後續每次放點皆享免費增援並可提前溢位控格。',
 L28:'扣減藍方 1 VP 並封鎖其關鍵戰區點數放點，阻斷對手緊急補防。',
 L29:'啟動躍進大別山常駐支點並拆骰穩控，強化紅方攻打武漢、南京與蚌埠戰力。',
 L30:'啟動紅方額外行動輪並補強華北、華東多點，搶下回合收官主動權。',
 L31:'發動平津戰役圍困華北樞紐，力爭和平收編北平或強攻奪取華北優勢。',
 L32:'發動遼瀋戰役強攻錦州與瀋陽，力拚關門打狗重創全東北藍軍並搶 2 VP。',
 L33:'發動淮海戰役集結相鄰兵力強攻中原樞紐，貫穿華東鐵路網並搶 2 VP。',
 L34:'發動渡江戰役強攻江南核心並啟動常駐壓制，打穿長江防線且削弱藍方點數。',
 L35:'趁警戒降至 2 強行啟動劃江而治，憑藉大幅領先直接和平終局鎖定勝局。',
 L36:'簽署雙十協定壓低警戒，令對手若主動開戰須付出 2 VP 違約代價。',
 L37:'依已控美蘇外交格直接結算高額國運分，或搶先搶佔外交陣地。',
 L38:'多點搶佔無人控制空白格擴張版圖，並趁警戒不超過 3 順手再賺 2 VP。',
 L39:'打擊藍方薄弱鐵路防線削弱國運，或藉點數優勢鞏固京平核心拿分。',
 L40:'趁動員領先從棄牌堆重啟關鍵歷史事件，再打出一波決定性節奏。',
 L41:'部署地方軍閥牽制對手控制，或趁機發動安全政變收編白骰。',
 L42:'奪取美蘇外交牌與美援站位，或痛擊美國外交並進帳 2 VP。',
 L43:'全面恢復所有鐵路通行，並沿鐵路網快速調兵馳援或發動遠距突擊。',
 L44:'打擊對手手牌或合併敵方骰子削弱控制，壓縮對方後期調度空間。',
 L45:'窺探敵方手牌掌握計分動向，並伺機發動政變干擾對手陣地。',
 L46:'啟動重點防禦增援要地並鎖死藍控戰場，防止紅方以戰略佈局撤星或轉移。',
 L47:'啟動戰略重心轉移引擎，將戰場移向紅方優勢點且後續轉移僅需 3 OP 並附攻勢加成。',
 L48:'介入爭議戰場執行撤星或重設，改寫該區計分試算以利己方。'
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
   const rankJump=b[p].rank>a[p].rank?'（'+faction(p)+'升格'+b[p].label+'）':b[q].rank<a[q].rank?'（壓低'+faction(q)+'至'+b[q].label+'）':'';
   parts.push(zones[z]+'試算 紅 '+a.R.pts+'→'+b.R.pts+'、藍 '+a.B.pts+'→'+b.B.pts+rankJump)
  }
 }
 return parts.join('；')
}
function scoringIntent(id,p,snap){
 const q=other(p),z=Number(id.slice(1))-1,a=snap.zStats[z],net=a[p].pts-a[q].pts;
 if(id==='L03'&&era()===2&&a[p].rank===3)
  return {tag:'直勝計分',text:'華東已達全面控制，立刻打出後期華東計分牌直接鎖定勝利。'};
 if(net>0){
  const due=snap.dueBefore&&snap.dueBefore>=snap.remPlays?'，且恰逢本回合必出期限':'';
  return {tag:'搶先計分',text:zones[z]+'目前占優（'+faction(p)+a[p].label+' '+a[p].pts+' 分對'+faction(q)+a[q].label+' '+a[q].pts+' 分），趁優勢落袋 ＋'+net+' VP'+due+'。'}
 }
 if(net===0)
  return {tag:'平手出清',text:zones[z]+'目前雙方同為 '+a[p].pts+' 分，趁局勢尚平先出清計分牌，避免後續被對手反超。'};
 if(snap.dueBefore&&snap.dueBefore>=snap.remPlays)
  return {tag:'期限止損',text:'本回合剩餘行動輪已達計分期限，雖'+zones[z]+'暫時落後 '+Math.abs(net)+' 分（'+a[p].pts+' 對 '+a[q].pts+'），仍須依規則打出止損，避免留牌判負。'};
 return {tag:'趁早止損',text:zones[z]+'目前落後 '+Math.abs(net)+' 分（'+a[p].pts+' 對 '+a[q].pts+'），評估短時間難以逆轉，趁分差擴大前先行脫手。'}
}
function eventIntentText(id,p,snap,head=false){
 if(scoring(id))return scoringIntent(id,p,snap);
 const q=other(p),canceled=(CANCEL_MAP[id]||[]).filter(k=>snap.activeBefore.includes(k));
 let extra='';
 if(canceled.length)extra='一舉解除駐場牌《'+canceled.map(cardName).join('》《')+'》，並';
 if(id==='L43'&&snap.brokenBefore.length&&!canceled.length)extra='修復場上 '+snap.brokenBefore.length+' 段受損鐵路並';
 if(id==='E13'&&head&&p===B){
  const rHead=snap.headsBefore?.R||S.heads?.R;
  if(rHead)return {tag:'頭條反制',text:'以《中統破獲地下電台》精準反制，直接取消紅方頭條《'+cardName(rHead)+'》並搶下回合先手。'};
  return {tag:'頭條反制',text:'暗藏反制頭條防堵紅方高價值頭條事件，力拚搶下回合先手。'}
 }
 const base=EVENT_INTENT[id];
 if(base)return {tag:head?'頭條戰略':'發動事件',text:(head?'亮出《'+cardName(id)+'》（'+CARDS[id].ops+' Ops）：':'')+extra+base};
 // 動態補充未列名事件（如日軍事件或特殊重播）
 const vpDiff=(S.vp-snap.vpBefore)*(p===R?1:-1),bits=[];
 if(vpDiff>0)bits.push('進帳 ＋'+vpDiff+' VP');
 if(S.alert!==snap.alertBefore)bits.push('推動警戒 '+snap.alertBefore+'→'+S.alert);
 if(S.merit[p]>snap.meritBefore[p])bits.push('搶得戰功');
 const flipped=all.filter(i=>snap.owner[i]!==p&&control(i)===p);
 if(flipped.length)bits.push('奪下'+flipped.slice(0,3).map(name).join('、')+'控制');
 const detail=bits.length?bits.join('、')+'，擴大盤面優勢。':'趁當前盤勢觸發事件，擴大己方戰略主動權。';
 return {tag:head?'頭條戰略':'發動事件',text:(head?'亮出《'+cardName(id)+'》：':'')+extra+detail}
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
 if(dipFlipped.length)bits.push('奪下'+dipFlipped.map(name).join('、')+'強化外交外援與相關事件條件');
 if(landFlipped.length)bits.push('翻轉奪控'+landFlipped.slice(0,3).map(name).join('、')+(landFlipped.length>3?'等 '+landFlipped.length+' 處':''));
 if(infiltrated.length&&!landFlipped.includes(infiltrated[0]))bits.push('潛伏進駐敵控戰場'+infiltrated.slice(0,2).map(name).join('、')+'取得後續撤星或轉移權');
 const eastBreak=touchedZ.includes(2)&&ctx.zStats[2][q].rank===3&&afterStats[2][q].rank<3;
 const eastLock=touchedZ.includes(2)&&era()===2&&afterStats[2][p].rank===3&&ctx.zStats[2][p].rank<3;
 if(eastLock)bits.push('一舉達成華東全面控制，建立直勝威懾');
 else if(eastBreak)bits.push('打破對手華東全面控制威脅');
 if(!bits.length){
  const front=sites.filter(i=>i<40&&(has(i,q)||near[i].some(j=>has(j,q))));
  if(front.length)bits.push('補強前線要地'+front.slice(0,3).map(name).join('、')+'，拉高會戰戰力與防政變韌性');
  else bits.push('增援'+sites.slice(0,3).map(name).join('、')+'鞏固根據地與戰區站位')
 }
 if(era()===1&&sites.some(i=>i<40&&has(i,Y)))bits.push('兼顧第 4 回合末日本受降後的接收卡位');
 const prefix=ctx.id==='C00'?'動用外交牌高點數，':ctx.forcedEvent&&CARDS[ctx.id].col===q?'消化敵牌《'+cardName(ctx.id)+'》並將 '+ctx.ops+' Ops 投入放點，':ctx.forcedEvent?'消化日軍牌《'+cardName(ctx.id)+'》並將 '+ctx.ops+' Ops 投入放點，':'';
 return {tag:ctx.mode==='dplace'?'外交爭奪':'放置影響力',text:prefix+bits.join('，')+(swing?'（'+swing+'）':'')+'。'}
}
function recordIntent(t,d,snap){
 if(!snap)return;
 const p=snap.p,q=snap.q,w=S.ai.watch,{ahead}=watchLead(p,snap.vpBefore,snap.dipBefore);
 // 1. 開局選戰場
 if(t.type==='draft'&&d.kind==='choose'){
  const i=snap.opt?.site;if(!i)return;
  const z=zone(i),after=stats(z),before=snap.zStats[z];
  let why='';
  if(snap.owner[i]===p||has(i,p))why='己方開局即有駐軍，設星可直接轉化為'+zones[z]+'計分領先';
  else if(p===R&&!rail(i))why='挑選非鐵路根據地設星，避開藍軍鐵路遠援優勢、易守難攻';
  else if(p===B&&rail(i))why='挑選鐵路要衝設星，方便藍軍發揮鐵路遠援與機動優勢';
  else if(has(i,q))why='搶先在對手周邊設星，牽制敵方'+zones[z]+'計分佈局';
  else why='搶佔'+zones[z]+'關鍵節點佈設戰場，利於後續開局部署快速奪控';
  const sw=before.R.pts!==after.R.pts||before.B.pts!==after.B.pts?'（'+zones[z]+'試算 紅 '+before.R.pts+'→'+after.R.pts+'、藍 '+before.B.pts+'→'+after.B.pts+'）':'';
  setIntent('開局選星','在'+zones[z]+'・'+name(i)+'佈設開局戰場：'+why+sw+'。',['開局選星']);
  return
 }
 // 2. 開局自由部署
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
   const focus=flipped.length?'成功搶下'+flipped.slice(0,4).map(name).join('、')+'控制權':'集中鞏固'+top.map(name).join('、')+'核心駐防與防政變韌性';
   setIntent('開局佈局','重點配點投向'+top.map(name).join('、')+'，'+focus+(swing?'（'+swing+'）':'')+'，為首回合頭條與戰區計分打底。',['開局佈局']);
   watchCtx=null;return
  }
 }
 // 3. 頭條暗選與揭曉（暗選時絕不讀取或顯示牌名）
 if(t.type==='headline'){
  if(now()?.type==='headline'||!(S.heads.R&&S.heads.B)){
   setIntent('暗選頭條','已依當前盤勢與印製點數先手順序秘密選定頭條，待雙方同時揭曉後再公開本步戰略意圖。',['暗選頭條']);
   return
  }
  const myHead=S.heads[p];
  if(myHead){
   const ev=eventIntentText(myHead,p,snap,true);
   setIntent(ev.tag,ev.text,['暗選頭條','頭條戰略','頭條反制','直勝計分','搶先計分','平手出清','期限止損','趁早止損'])
  }
  return
 }
 // 輪到另一方執行已揭曉頭條時，補上該方的頭條意圖
 if((snap.arBefore===0||t.type==='message'&&t.label==='頭條揭曉')&&snap.headsBefore?.R&&snap.headsBefore?.B&&snap.headsBefore[p]&&!w.intent?.length&&t.type!=='draft'&&t.type!=='setup'){
  const ev=eventIntentText(snap.headsBefore[p],p,snap,true);
  setIntent(ev.tag,ev.text)
 }
 // 4. 主行動輪出牌
 if(t.type==='turn'&&d.kind==='play'){
  const id=d.id,mode=d.mode,ops=snap.ops;
  if(w.intent?.length&&watchCtx?.ar!==undefined&&watchCtx.ar!==S.ar){
   w.intent=w.intent.filter(x=>x.tag==='額外行動')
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
   const reward=g%2?(first?'首達 ＋'+m[2]+' VP':'次達 ＋'+m[3]+' VP'):(first?'奪取「'+mobText[g]+'」特權':'抵銷對手「'+mobText[g]+'」特權');
   if(snap.forcedEvent&&CARDS[id].col===q){
    setIntent('動員壓牌','刻意將敵方強牌《'+cardName(id)+'》投入政經動員第 '+g+' 格直接壓制事件不觸發，同時以 '+pct+'% 勝率爭取'+reward+'。')
   }else{
    setIntent('政經動員','投入 '+ops+' Ops 推進動員第 '+g+' 格（成功率 '+pct+'%），目標'+reward+'，拉開長期節奏與國運優勢。')
   }
   return
  }
  if(mode==='choose'){
   setIntent('先事件後點數','先讓《'+cardName(id)+'》事件結算完畢，再依結算後的新盤面靈活運用 '+ops+' Ops 應對。');return
  }
  if(mode==='pass'){
   setIntent('放棄點數','目前盤面無合適的點數行動目標，放棄點數以安全消化手牌《'+cardName(id)+'》。');return
  }
  const fNote=id==='C00'?'動用外交牌高點數，':snap.forcedEvent&&CARDS[id].col===q?'趁對手事件威脅較低時消化敵牌《'+cardName(id)+'》，':snap.forcedEvent?'消化日軍牌《'+cardName(id)+'》，':'';
  const modeTag={place:'放置影響力',dplace:'外交爭奪',battle:'發動會戰',coup:'發動政變',dcoup:'外交政變',establish:'建立戰場',revoke:'移除戰場',shiftField:'戰略轉移',breakRail:'破壞鐵路',repairRail:'修復鐵路'}[mode]||'使用點數';
  const opsLead=ops>0?'以 '+ops+' Ops ':'雖為 0 Ops 仍可';
  const actionPhrase=modeTag.startsWith('發動')?modeTag:'執行'+modeTag;
  setIntent(modeTag,fNote+opsLead+actionPhrase+'，爭奪關鍵盤面主動權。');
  return
 }
 // 4b. 先事件後點數（或 E34／M33）進入點數模式選單
 if(t.type==='menu'&&d.kind==='choose'&&snap.opt?.steps?.[0]?.type==='ops'){
  const mv=snap.opt.steps[0],mode=mv.mode,ops=mv.ops,id=mv.id;
  const hadOwn=Object.fromEntries(land.map(i=>[i,has(i,p)]));
  watchCtx={type:'play',p,ar:S.ar,id,mode,ops,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,hadOwn,placed:[],rails:[]};
  if(mode==='mobil'){
   const g=snap.mobBefore[p]+1,m=mobil[g],pct=(10-m[1])*10,first=snap.mobBefore[q]<g;
   const reward=g%2?(first?'首達 ＋'+m[2]+' VP':'次達 ＋'+m[3]+' VP'):(first?'奪取「'+mobText[g]+'」特權':'抵銷對手「'+mobText[g]+'」特權');
   setIntent('政經動員','事件結算後將 '+ops+' Ops 投入動員第 '+g+' 格（成功率 '+pct+'%），爭取'+reward+'。',['先事件後點數','政經動員']);
  }else if(mode==='pass'){
   setIntent('放棄點數','事件結算後盤面無合適點數目標，放棄點數。',['先事件後點數','放棄點數']);
  }else{
   const modeTag={place:'放置影響力',dplace:'外交爭奪',battle:'發動會戰',coup:'發動政變',dcoup:'外交政變',establish:'建立戰場',revoke:'移除戰場',shiftField:'戰略轉移',breakRail:'破壞鐵路',repairRail:'修復鐵路'}[mode]||'使用點數';
   const actionPhrase=modeTag.startsWith('發動')?modeTag:'執行'+modeTag;
   setIntent(modeTag,'事件結算後運用 '+ops+' Ops '+actionPhrase+'，即時因應新盤勢。',['先事件後點數','使用點數']);
  }
  return
 }
 // 5. 放置影響力累積說明
 if(t.type==='place'&&d.kind==='choose'){
  if(!watchCtx||watchCtx.p!==p)watchCtx={type:'play',p,id:t.id||S.last,mode:t.diplomatic?'dplace':'place',ops:t.n,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,hadOwn:Object.fromEntries(land.map(i=>[i,has(i,p)])),placed:[],rails:[]};
  if(snap.opt?.site)watchCtx.placed.push(snap.opt.site);
  const desc=describePlacements(watchCtx);
  if(desc)setIntent(desc.tag,desc.text,['放置影響力','外交爭奪','使用點數']);
  return
 }
 // 6. 會戰擲骰（精確戰力與勝率分析）
 if(snap.fightInfo){
  const f=snap.fightInfo,att=f.A+f.mod,def=f.D;
  const statsTxt='（基礎戰力 '+att+' 對 '+def+'，2:1 以上勝率約 '+f.winP+'%'+(f.crushP>=15?'、3:1 全殲約 '+f.crushP+'%':'')+'）';
  let tag='主動會戰',why='';
  if(era()===1&&f.vs===Y){
   tag='抗戰搶功';
   why='全面抗戰期集結兵力清剿'+name(f.i)+'日軍'+statsTxt+'，爭搶戰功領先'+(f.i<10&&p===R?'並布局戰後東北接收':f.i>=10&&p===B?'並布局戰後關內接收':'')+'。'
  }else if(f.inTruce&&f.ignore){
   tag='事件突襲';
   why='藉事件無視停火限制強攻'+name(f.i)+statsTxt+'，且守方無法派兵協防，乘虛擴大戰果。'
  }else if(!ahead&&snap.alertBefore<=3&&(f.star||f.raiseP>=30)){
   tag='破局強攻';
   why='目前落後且警戒偏低（'+snap.alertBefore+'），於'+name(f.i)+'發動強攻'+statsTxt+'，搶奪戰功並力拚推升警戒，防止對手靠和平停戰鎖勝。'
  }else if(f.winP>=55){
   tag='優勢強攻';
   why='於'+name(f.i)+(f.sup?'集結 '+f.sup+' 處支援':'憑本地兵力')+'形成優勢'+statsTxt+'，力求擊潰守軍翻轉控制並穩賺戰功。'
  }else{
   why='在'+name(f.i)+'發動會戰'+statsTxt+'，爭奪戰區要地控制並消耗對手前線兵力。'
  }
  setIntent(tag,why,['發動會戰','主動會戰','優勢強攻','破局強攻','抗戰搶功','事件突襲','使用點數']);
  return
 }
 // 7. 政變擲骰（精確勝率與最新停戰／白骰規則分析）
 if(snap.coupInfo){
  const c=snap.coupInfo,ch='（勝率約 '+c.chance+'%）';
  let tag='發動政變',why='';
  if(c.i>=40){
   tag='外交政變';
   why='對'+name(c.i)+'發動外交政變'+ch+'，爭奪美蘇外交格控制權以強化外援點數與相關事件。'
  }else if(c.bC===W){
   tag='無罰收編';
   why='對'+name(c.i)+'軍閥白骰發動政變'+ch+'，白骰目標不受警戒變動與罰分限制，可安全收編擴張控制。'
  }else if(c.extra&&!c.inTruce&&ahead&&snap.alertBefore<=3){
   tag='壓警戒搶和';
   why='目前領先且警戒已降至 '+snap.alertBefore+'，針對非停戰區戰場'+name(c.i)+'發動政變'+ch+'，成功可順勢再降警戒逼近和平終局，且失敗無額外懲罰。'
  }else if(c.extra&&c.inTruce){
   tag='停戰區政變';
   why='對停戰區戰場'+name(c.i)+'發動政變'+ch+'，'+(!ahead?'落後局勢下即使冒失敗送對手 1 VP 風險，仍力拚成功推升警戒解除停火並奪回戰場':'憑藉較高勝算強奪停戰區戰場控制，鞏固戰區計分優勢')+'。'
  }else if(c.extra&&!c.inTruce){
   tag='戰場政變';
   why='對非停戰區戰場'+name(c.i)+'發動政變'+ch+'，爭奪關鍵戰場控制權且失敗無額外 VP 懲罰。'
  }else{
   tag='政變奪控';
   why='對一般格'+name(c.i)+'發動政變'+ch+'，不影響大局警戒，專注翻轉地點控制與清除敵方影響力。'
  }
  setIntent(tag,why,['發動政變','外交政變','戰場政變','停戰區政變','壓警戒搶和','無罰收編','政變奪控','使用點數']);
  return
 }
 // 8. 戰略佈局（立星／撤星／轉移）
 if(t.type==='layout'&&d.kind==='choose'&&snap.opt?.site&&(t.mode!=='shiftField'||snap.from)){
  const i=snap.opt.site,from=snap.from,afterStats=zones.map((_,z)=>stats(z));
  const zList=from?[zone(from),zone(i)]:[zone(i)],sw=zoneSwingText(snap.zStats,afterStats,zList,p);
  if(t.mode==='establish'){
   setIntent('建立戰場','在'+zones[zone(i)]+'・'+name(i)+'建立永久戰場，將己方優勢控格轉化為額外計分星'+(sw?'（'+sw+'）':'')+'。',['建立戰場','使用點數'])
  }else if(t.mode==='revoke'){
   const stopL03=zone(i)===2&&snap.zStats[2][q].rank===3&&afterStats[2][q].rank<3;
   setIntent('移除戰場','移除'+zones[zone(i)]+'・'+name(i)+'戰場，'+(stopL03?'直接瓦解對手華東全面控制威脅':'削弱敵方在'+zones[zone(i)]+'的戰場加分與支配優勢')+(sw?'（'+sw+'）':'')+'。',['移除戰場','使用點數'])
  }else if(t.mode==='shiftField'&&from){
   const l47=p===R&&af('L47')?'，並觸發 L47 當回合移入地會戰 ＋1 加成':'';
   setIntent('戰略轉移','將戰場由'+name(from)+'永久移至'+name(i)+'，同時削弱對手據點價值並強化己方控格計分'+(sw?'（'+sw+'）':'')+l47+'。',['戰略轉移','使用點數'])
  }
  return
 }
 // 9. 鐵路破壞與修復
 if(t.type==='rail'&&d.kind==='choose'&&snap.opt?.steps?.[0]?.op==='railEdit'){
  const step0=snap.opt.steps[0],e=step0.e,on=step0.mode==='breakRail';
  if(!watchCtx||watchCtx.p!==p)watchCtx={type:'play',p,id:t.id||S.last,mode:step0.mode,ops:t.ops,forcedEvent:false,zStats:snap.zStats,owner:snap.owner,placed:[],rails:[]};
  watchCtx.rails.push(e);
  const segs=unique(watchCtx.rails).map(edgeShort).join('、');
  if(on)setIntent('破壞鐵路','永久破壞鐵路 '+segs+'，切斷對手沿線的鐵路遠援與機動通道，限制敵軍跨區馳援前線。',['破壞鐵路','使用點數']);
  else setIntent('修復鐵路','修復鐵路 '+segs+'，重新打通己方跨區鐵路幹線，恢復主力遠距增援與機動能力。',['修復鐵路','使用點數']);
  return
 }
 // 10. 額外行動輪、脫困與被動回應步驟
 if(t.type==='extra'){
  if(d.kind==='extra')setIntent('額外行動','啟動額外行動輪多打出一張手牌，把握回合收官窗口擴大控格優勢或消化計分牌。',['額外行動','保留手牌']);
  else setIntent('保留手牌','評估現有盤面無須強打，放棄額外行動輪並保留手牌至下回合靈活運用。',['額外行動','保留手牌']);
  return
 }
 if(snap.opt?.steps?.[0]?.op==='break'){
  const cid=snap.opt.steps[0].id;
  setIntent('解除封鎖','受封鎖陷阱限制，捨棄《'+cardName(cid)+'》執行檢定（擲出 4 以上脫困），力求儘早恢復正常行動節奏。',['解除封鎖']);
  return
 }
 if(t.type==='menu'&&t.label?.includes('留手牌')){
  if(snap.opt?.steps?.[0]?.op==='discard')setIntent('動員特權棄牌','運用第 6 格動員特權棄掉不利手牌，避免下回合被迫消化敵方事件。',['動員特權棄牌','保留強牌']);
  else setIntent('保留強牌','評估最後一張手牌具備較高戰略價值，決定保留至下回合使用。',['動員特權棄牌','保留強牌']);
  return
 }
 // 換邊後作為回應方處理對手的事件（尚未記錄主動意圖時補上戰術意圖）
 if(!w.intent?.length&&d.kind==='choose'&&snap.opt){
  if(t.type==='damage')setIntent('傷亡控損','優先從次要或較不易失控的據點分攤損失，極力保住核心戰場與戰區控制權。');
  else if(t.type==='gain')setIntent('增援配點','優先補強關鍵戰場與爭奪要地，穩固控制權並拉高前線防禦戰力。');
  else if(t.type==='split')setIntent('拆骰穩控','將高點骰拆分為多顆骰子，墊高控制門檻並降低被單次政變翻盤風險。');
  else if(t.type==='merge')setIntent('併骰削控','合併目標骰子減少其顆數，鬆動敵方地點控制權與戰區試算。');
  else if(t.type==='convertPick')setIntent('收編擴張','優先收編高價值戰場或交通樞紐，最大化單步戰區控格收益。');
  else if(t.type==='menu'||t.type==='select')setIntent('戰術抉擇','權衡盤面得失後選擇「'+snap.opt.label+'」，爭取最有利或損耗最小的結算結果。')
 }
}
function watchRecord(t,d,snap){
 const w=S.ai.watch;
 if(t.type==='headline'){
  w.cards=[];
  if(now()?.type==='headline')beginReport(faction(t.p)+' AI 已選定頭條，等待雙方揭曉。',t.p,'頭條暗選')
 }
 if(t.type==='turn')w.cards=[d.id];
 if(now()?.type==='message'&&!now().private){
  if(now().label==='頭條揭曉')w.cards=now().cards.slice();
  if(now().rolls)w.rolls=now().rolls
 }
 if(t.type==='message'&&!t.private&&t.rolls)w.rolls=t.rolls;
 if(t.type==='extra'&&d.kind==='accept')note(faction(t.p)+' AI 保留手牌。');
 recordIntent(t,d,snap)
}
function watchIntentHtml(w){
 const list=w?.intent;
 if(!Array.isArray(list)||!list.length)return '';
 return '<div class="watchIntent"><div class="watchIntentHead">'+icon('target')+'<span>本步戰略意圖</span></div>'+
  list.map(x=>'<div class="watchIntentItem"><b class="intentTag">'+x.tag+'</b><span class="intentText">'+x.text+'</span></div>').join('')+'</div>'
}
function watchCaption(){
 const r=S.ai.watch.rivals;
 return 'AI 觀戰　·　紅方 '+levels[r.R]+' ／ 藍方 '+levels[r.B]
}
function handoffPanel(t){
 const a=S.ai,w=a.watch,p=a.side;
 const label=w.first==='draft'?'戰場已選定':w.first==='setup'?'部署完成':w.first==='headline'&&t.type==='headline'?'頭條已選定':'行動結束';
 const before=w.before,after=watchStats(),changes=[];
 if(after.vp!==before.vp)changes.push(faction(after.vp>before.vp?R:B)+' ＋'+Math.abs(after.vp-before.vp)+' VP');
 if(before.alert!==after.alert)changes.push('警戒 '+before.alert+' → '+after.alert);
 for(const k of sides)if(before[k]!==after[k])changes.push(color[k]+'方戰功 '+before[k]+' → '+after[k]);
 const rows=aiRows();
 const results=rows.length?actionGroups(rows).map(g=>{
  const battle=g.findLast(l=>l.battle)?.battle,lines=shortReport(g);
  const summary=battle?[lines[1],'支援 '+(battle.attack.support.map(v=>v.site+' '+v.dice).join('、')||'無'),'協防 '+(battle.defense.support.map(v=>v.site+' '+v.dice).join('、')||'無'),battle.effect]:
   g.some(r=>r.deployment)?[lines[1]]:g.slice(1).filter(r=>['ops','coup','decision','mobil','unit','place','convert','loss','score','event','alert','layout','rail'].includes(r.kind)).map(r=>r.msg);
  return [lines[0],...(summary.length?summary:lines.slice(1))].filter(Boolean).map(s=>'<div>'+s+'</div>').join('')
 }).join(''):'<div>'+faction(p)+' AI 已完成此步驟。</div>';
 const rolls=w.rolls.length?'<div class="rolls">'+w.rolls.map(([k,x])=>'<i class="ten '+k+'">'+x+'</i>').join('')+'</div>':'';
 return '<div class="eyebrow">'+badge(p)+faction(p)+' AI · '+levels[a.level]+'</div><h2>'+label+'</h2>'+
  btn(rows.length?'report':'log',icon('log')+' 查看詳細戰報　›','watchDetails')+
  (changes.length?'<div class="swing">'+changes.join('　')+'</div>':'')+
  watchIntentHtml(w)+
  '<div class="watchNotes">'+results+'</div>'+rolls
}
function handoffControl(){
 if(!needsHandoff())return '';
 const p=current(),t=now();
 const label=t.type==='setup'?'開局部署':t.type==='message'?(t.private?'處理情報':t.label):actInfo[t.type]||'結算事件';
 return '<div class="handoff"><div class="upNext" role="status">下一步　'+label+'</div>'+
  btn('handoff',badge(p)+'確認，換'+faction(p)+' AI','primary wide')+'</div>'
}
function watchDesk(){
 const {cards,rivals}=S.ai.watch;
 const seat=p=>'<div class="seat '+p+(!S.winner&&S.ai.side===p?' active':'')+'">'+badge(p)+'<div><strong>'+faction(p)+' AI</strong><small>'+levels[rivals[p]]+'　手牌 '+S.hand[p].length+'/'+handLimit()+'</small>'+(S.diplomat===p?'<small class="heldDip">另持外交牌</small>':'')+'</div></div>';
 const reveals=cards.length?cards.map(k=>btn('see:'+k,printed(k),'watchCard')).join(''):printed('00','watchBack');
 const caption=now()?.type==='draft'?'選定開局戰場':cards.length===2?'頭條揭曉':cards.length===1?'最近出牌':S.ar<0?'開局部署':'暗選頭條';
 const line=now()?.type==='draft'?'已選 '+S.fields.length+'／4　'+S.fields.map(f=>name(f.i)).join('、'):cards.length?cards.map(cardName).join('、'):S.ar<0?'紅方 7 點　藍方 6 點':'雙方選定後同時揭曉';
 $('#hand').innerHTML='<div class="handbar"><h3>'+icon('eye')+'觀戰席</h3>'+speedButton()+btn('log',icon('log')+'紀錄','chip')+'<span class="spacer"></span>'+
  btn('deck','牌庫 '+S.deck.length+'　棄牌 '+S.discard.length+'　駐場 '+S.active.length,'chip deckInfo')+'</div>'+
  '<div class="watchDesk">'+seat(R)+'<div class="watchCenter"><div class="watchCards">'+reveals+'</div><div class="watchMeta"><small>'+caption+'</small><strong>'+line+'</strong></div></div>'+seat(B)+'</div>'
}
