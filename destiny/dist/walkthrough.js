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
  cue('card:'+id,intro||'點手牌《'+cardName(id)+'》。'+(scoring(id)?'這張牌只能計分。':'先讀牌面，再決定用途。')),
  cue('play:'+id+':'+mode,explain)
 ];
 const draft=(i,text)=>[at(i,text),pick('試算只供參考。按「確認放置 ★」才會確定本區唯一的開局選點。')];
 const finish=()=>choice('完成放置','點「完成放置影響力」，確認這次的分配。');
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
   S.log=[];S.q=[turn(p),msg(p,'本段結算','本次行動已結算。可從上方重來或切換示範。')];
   extra.init?.();
   if(extra.seed!==undefined)S.match.rng=extra.seed;
   note('教學局面 · '+chapters[index].title+'。本段使用固定配置，僅列出演練相關手牌。')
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
 chapter('輪選開局戰場',[8],()=>opening(0),'四區各有一枚自選標記，合計 17 個戰場。下段接著部署影響力。',
  draft(8,'新局用正式規則 120 張＋8 張擴充。紅方先點東北的錦州。開局選戰場不必控制，空格也能選。'),
  draft(19,'東北已選過。藍方改選華北的延安，不能再選東北。'),
  draft(20,'紅方選華東的濟南。軍閥留在原地，放星不會取得控制。'),
  draft(36,'藍方選華中的大別山。即使已有紅方影響力，仍能指定為戰場。'));
 chapter('自由部署與溢位',[19],()=>opening(1),'南京由藍 4 補到藍 6，再放一點便出現藍 1。顆數增加能穩固控制。',
  at(19,'紅方部署 7 點。先點非鐵路格延安，無須已有相鄰據點。'),
  at(19,'再點延安。紅 1 會加成紅 2。一般鐵路格開局只能各放 1 點、合計至多三處。'),
  cue('auto','按「建議配點」填完紅方剩餘額度，台灣和外交格不能自由部署。'),
  ack('檢查紅方配置，按「確認部署」換藍方。'),
  at(26,'藍方後配 6 點。先點南京，把藍 4 加到藍 5。'),
  at(26,'再次點南京，補到單顆上限 6。'),
  at(26,'第三次點南京。有空槽，現在才會新增一顆藍 1。'),
  cue('auto','讓系統完成其餘配置。華北和東北合計至多 2 點，每處限 1 點。'),
  ack('確認藍方部署，進入頭條新聞。',26));
 chapter('暗選頭條與第一輪',[38],()=>opening(2),'兩張頭條只執行事件。現在進入 AR1，紅方先行，前期每回合有六輪。',
  card('E17','event','按「確定暗選頭條」。頭條只執行事件，不提供 OP。','先替紅方暗選《中華蘇維埃共和國》。'),
  card('E06','event','藍方確認後同時亮牌。印製 OP 較高者先結算，計分牌最後，同點紅方先。','現在替藍方暗選《寧漢合流》。'),
  ack('按繼續。紅方事件在南昌加 2，藍方事件接著分配 3 點。'),
  at(37,'藍方在武漢增加 1 點。這是頭條事件指定的地點。'),
  at(37,'第二點也放在武漢。事件允許集中分配。'),
  at(37,'最後一點放武漢。若南京和武漢仍由藍方控制，再得 1 VP。'),
  cue('see:E17','看地圖上方的駐場牌。點《中華蘇維埃共和國》，查看事件執行後為何仍要保留這張牌。'),
  cue('close','南昌已增加 2 點紅方影響力。這張牌留在駐場區，直到其他事件使它離場。關閉牌面回到地圖。'));
 chapter('放置影響力',[28,26],position(R,'E18 E21',{28:'R2',26:'B4'}),'南京從藍方控制變成雙方各一顆，無人控制。紅 2 的點數較低，仍能阻止藍方控制。',
  card('E18','place','選「放置影響力」，只用這張牌的 3 OP，不啟動駐場事件。','從皖南向相鄰的南京擴展。點紅方手牌《古田會議》。'),
  at(26,'南京由藍方控制，第一點花 2 OP。看看放入紅 1 之後的控制顏色。'),
  at(26,'一比一，南京已無人控制。再點南京只要 1 OP，將紅 1 補成紅 2。'),finish());
 chapter('對手事件與先後順序',[26,28],position(R,'E06 E35',{28:'R2',26:'B4',37:'B2'}),'紅方拿到 2 OP，藍方也完成了事件並獲 1 VP。要先考慮對方會從哪裡得益。',
  card('E06','choose','按「先結算事件，再選行動」。先把選擇權交給藍方。','紅方打出藍星《寧漢合流》。直接使用點數會觸發對手事件。'),
  ...[1,2,3].map(n=>at(37,'替藍方把第 '+n+' 點放到武漢。藍方同時控制南京和武漢，結算可獲 1 VP。')),
  choice('放置影響力','輪回紅方，用剩下的 2 OP 放置影響力。'),
  at(26,'紅方從皖南進入南京，花 2 OP 打破藍方控制。已入帳的事件分不會撤回。'),finish());
 chapter('拆分與合併',[26],position(R,'E35',{26:'R4 B2'},{init(){S.hand.B=['E36'];S.q.splice(1,0,turn(B))}}),'拆分能以顆數奪控，合併又讓南京回到平手。兩次事件都沒有改變當地總點數。',
  card('E35','event','選「發動事件」。平常不能任意把一顆拆成兩顆。'),
  at(26,'南京有空槽。點南京，準備把紅 4 拆成兩顆。'),pick('選擇拆為 2＋2。紅方以兩顆對一顆取得控制。',1),
  card('E36','event','改由藍方啟動合併事件。紅方在南京合計 4 點，符合合併上限。','換藍方點《收縮防線》。這一段示範對手的下一手回應。'),
  at(26,'點南京，指定剛才拆出的紅方影響力。'),pick('合併成紅 4，重新計算控制。'));
 const battlefield={13:'B6 B1 R3',14:'R4',20:'B5 R2',23:'B3'};
 chapter('徐州會戰與傷亡',[14,20,23],position(R,'E35 E18',battlefield,{seed:42}),'雙方各損 2 點。濟南仍然平手，天津到徐州的鐵路沒有被切斷。沒有戰功，警戒最高為 5。',
  card('E35','battle','選「聯合會戰」。2 OP 代表最多調兩處支援，不直接加到戰力。','紅方要攻徐州。點白星《化整為零》，這次使用它的 2 OP。'),
  at(23,'選徐州。目標有藍 3，濟南藍 5 會自動協防。'),pick('指定徐州的國民政府為目標。攻方在當地沒有影響力，必須調支援。'),
  at(20,'選相鄰的濟南紅 2。當地雙色各一顆，可以支援兩方。'),
  at(14,'再選天津紅 4。鐵路可以通過平手的濟南。北平受藍方控制，不能調用紅 3。'),
  choice('擲骰會戰','攻 6、守 8。按「擲骰會戰」。本段固定擲出紅 6、藍 4。'),
  cue('battleLog:*','12 比 12，雙方都達 10，各扣 2 點。先打開會戰詳情，看增援與擲骰。'),
  cue('close','查完戰報，關閉詳情回到戰場。'),
  ack('先由紅方分配損失。支援地點也是攻方參戰者。'),
  at(14,'點天津承擔第一點。保留濟南的紅 2，讓鐵路保持暢通。'),pick('天津紅 4 扣至紅 3。'),
  at(14,'第二點仍由天津承擔。'),pick('天津紅 3 扣至紅 2。接著由藍方選擇。'),
  at(23,'防守只能扣徐州同格守軍，不能扣濟南協防。'),pick('徐州藍 3 扣至藍 2。'),
  at(23,'再選徐州，分配最後一點。'),pick('確認藍 2 扣至藍 1，查看戰後控制。'));
 const contest={37:'R2 B3'};
 const confront=(id,mode='coup')=>[...card(id,mode,'選「政變」。只比較指定的兩顆，不計相鄰支援。'),at(37,'點華中戰場武漢，這裡有紅 2 和藍 3。'),pick('指定紅 2 對藍 3。平手算發動方失敗。'),choice('擲骰判定','確認風險後擲骰。紅方的 1 OP 直接加到發動總和。')];
 chapter('政變失敗的代價',[37],position(R,'E22',contest,{seed:14,init(){S.alert=2}}),'武漢屬非停戰區，紅 2 整顆移除，無額外警戒或 VP 懲罰。若在停戰區 ★ 戰場政變失敗，對手才獲得 1 VP。',
  confront('E22'),ack('雙方都擲出 4。紅 2＋1＋4 與藍 3＋4 都是 7，所以失敗。'));
 chapter('政變成功與和平',[37],position(R,'E22',contest,{seed:204,init(){S.alert=2}}),'紅方以 8 比 7 收編藍 3。警戒降至 1，國運平手，持外交牌的紅方立即獲勝。',
  confront('E22'));
 chapter('政經動員與壓制',[19],position(R,'E06 E18',{19:'R3',26:'B4',37:'B2'},{seed:57,init(){S.mob.R=1}}),'擲出 7 達標，先到第 2 格，本回合可再嘗試一次。對手追到本格就抵銷特權。',
  card('E06','mobil','選「政經動員」。有效 2 OP 已達門檻，這次可壓制藍方事件。','紅方再用藍色《寧漢合流》。這次不讓對手執行事件。'),
  ack('第 2 格要擲出至少 3。查看結果，動員成功或失敗都會消耗一次機會。'),
  cue('mobility','看紅色標記停在第 2 格，藍方還在起點。點政經動員軌，查看紅方取得的特權。'),
  cue('close','紅方先到第 2 格，每回合可嘗試動員兩次。藍方也到第 2 格時，這項特權就會消失。關閉表格回到地圖。'));
 const lastEast=()=>{S.alert=4;S.pastLayouts=[20,23,27].map(i=>({p:B,i,on:false,turn:4}))};
 chapter('停火時移除最後一星',[26],position(R,'E35',{26:'B6 B1 R1',28:'R1'},{init:lastEast}),'華東失去最後的實體戰場，雙方只計在場。停火與控制不變，這一步沒有直接得分。',
  card('E35','revoke','選「移除戰場」。只需 2 OP。停火禁止主動會戰，仍能政變、支援與改變戰場。'),
  at(26,'點南京。雖然藍方控制，紅方在這裡有一顆影響力，就能移除實體 ★。'),pick('確認移除最後一星。對照彈窗中的雙方試算，注意華東現在無法全控。'));
 const east={20:'R2',21:'B6 B1 R1',23:'R1',24:'B2',25:'B2',26:'R3',27:'R1'};
 chapter('重建戰場與計分',[21],position(B,'E07',east,{init(){lastEast();S.pastLayouts.push({p:R,i:26,on:false,turn:4})}}),'青島是華東唯一的實體戰場。藍方控制地點少於紅方，只有在場 3 加戰場 1，不能全控。',
  card('E07','establish','用 3 OP 建立戰場。這次練習從華東零戰場開始。'),
  at(21,'點藍方控制的青島。建立第一個 ★ 會讓華東恢復一般計分。'),pick('檢查試算，確認建立。標記會一直保留到後續行動或事件改變它。'));
 const starEast=()=>{lastEast();S.pastLayouts.push({p:R,i:26,on:false,turn:4},{p:B,i:21,on:true,turn:4})};
 chapter('戰略轉移與華東直勝',[21,26],position(R,'L32 L03',east,{init(){starEast();S.hand.B=['E22'];S.q.splice(1,0,turn(B),turn(R))}}),'結算 L03 當下，紅方控制唯一戰場且控制地點較多，立即獲勝。轉移本身不會直接判勝。',
  card('L32','shiftField','選 4 OP 戰略轉移。兩地都要有紅方影響力，不必相鄰，可同區或跨區。'),
  at(21,'移出青島的 ★。雖然藍方控制，紅方仍有一顆影響力在場。'),
  at(26,'選南京為移入地。這次只轉移 ★，不搬動影響力。'),pick('對照轉移前後試算並確認。佈局不限每回合次數，每次另出一張牌。'),
  card('E22','place','選先放置影響力。藍方用這 1 OP 鞏固蘇北。','輪到藍方回應。此例中藍方使用紅星 E22，之後須結算紅方事件。'),
  at(24,'在蘇北放 1 點。南京仍由紅方控制。'),finish(),
  at(13,'紅方執行被觸發的 E22。先選北平。'),at(14,'再選天津。這兩處都不改變華東的地點數。'),
  card('L03','event','按立即計分。結算這張後期牌才會檢查華東直勝。','紅方再度行動。點《華東計分（後期）》。'));
 chapter('外交影響力與轉交',[41],position(R,'E18',{26:'B3',28:'R1'},{init(){S.turn=1;S.hand.B=['E07'];S.q.splice(1,0,turn(B))}}),'外交牌已背面交給藍方，不計入手牌上限。下回合才會翻正。美國格平手，藍方失去相應的外援加成。',
  card('C00','dplace','選「外交影響力」。這個模式固定 4 OP，無須相鄰。','紅方另持 C00，點選手牌旁的《美蘇外交牌》。'),
  at(41,'點美國外交格。這是藍方的親善大國，紅方進入要花 2 OP。'),
  at(41,'再點美國格。即使顆數打平，這裡對紅方仍是每點 2 OP。'),finish());
 chapter('外交政變',[41],position(R,'E35',{41:'B1 R2'},{seed:42}),'外交政變成功後取得美國格，警戒不變。若失敗，撤除發動骰。',
  card('C00','dcoup','本例是第 5 回合。外交政變固定加 4 OP。第 3、4 回合禁止國共互相政變，外交格也一樣。'),
  at(41,'選有兩方影響力的華盛頓。'),pick('指定紅 2 對藍 1。'),choice('擲骰判定','比較兩方擲骰和點數，外交格不會改變警戒。'),ack('查看紅方收編藍 1 的結果，再確認轉交。'));
 chapter('外援投射',[19],position(R,'E18',{19:'R2'}),'紅方消耗蘇聯投射的 1 點和一般 4 OP，延安從紅 2 變成紅 6 加紅 1。',
  card('C00','place','這次選一般的「放置影響力」。紅方控制莫斯科，總共可用 4＋1 OP。'),
  at(19,'延安有蘇聯投射標記。第一點優先使用蘇聯外援，基礎 4 OP 保留。'),
  ...[4,5,6].map(n=>at(19,'再點延安，使用一般 OP，將原有影響力補至紅 '+n+'。')),
  at(19,'最後一點讓延安溢位，新增紅 1。'),finish());
 chapter('黃牌與日軍決策',[20,21],position(R,'E24',{20:'W2',21:'Y1',19:'R1'},{init(){S.turn=3},seed:57}),'未出牌的藍方選擇了鐵路破襲。紅方仍可嘗試動員，擲出 7，率先到第一格得 2 VP。',
  card('E24','mobil','第 3 回合禁止紅藍互相政變。選政經動員。黃牌不能被動員壓制，先由另一方選擇日軍行動。'),
  choice('中斷津浦','換藍方決定，選中斷津浦鐵路。注意地圖上的斷軌標記。'),
  ack('日軍事件已執行，接著才是紅方動員。第一格須至少 2 OP，擲出 5 以上。'));
 chapter('第 4 回合受降',[30],position(B,'M17',{6:'Y4 W2',21:'Y4 Y1',30:'Y4'},{init(){S.turn=4;S.ar=7;S.q=[turn(B),T('advanceAR',R)]}}),'進入第 5 回合。東北有黃格各放紅 1，關內有黃格各放藍 1，台灣放藍 2 並由 M17 再放藍 1。手牌補足 10 張。',
  card('M17','event','以最後一輪發動《開羅宣言》。查看回合末雙方無戰功造成的休兵。'),
  ack('看台灣原有的黃 4。按繼續，執行受降並換到後期。'),
  cue('status','點國運查看第 5 回合的戰區狀態。東北的日軍撤走，青島兩顆改為兩顆藍 1。',21),
  cue('close','回地圖看台灣。受降放入藍 2，《開羅宣言》再放一顆藍 1。',30));
 chapter('戰區在場與支配',[12,13,14],position(R,'L02',{12:'R1',13:'R1',14:'R2',15:'R2',16:'B1',17:'B2',18:'B2'}),'華北紅方支配，6＋3 得 9。藍方在場，3＋1 得 4。國運只向紅方移動 5 格。',
  card('L02','event','紅方控制 4 地、3 戰場，藍方控制 3 地、1 戰場。紅方另有一般格，符合支配。按立即計分。'),
  ack('先看各方基本分與戰場加分，再對照上方國運。'));
 chapter('戰功與第七回合結算',[37],position(B,'E35',{37:'B1',36:'R2'},{init(){S.turn=7;S.ar=8;S.q=[turn(B),T('advanceAR',R)];S.diplomat=B;S.ready=false;S.merit={R:2,B:1}}}),'戰功紅方多 1，華中同分。藍方持 C00 再得 1 VP，正常終局平手歸紅方。若是和平終局平手，才看持牌者。',
  card('E35','place','本局已到最後一輪。藍方選放置影響力。看看戰功差額和持外交牌的加分如何結算。'),
  at(37,'先在武漢加 1 點。'),at(37,'再放最後 1 點，顆數沒有改變，戰區試算維持平手。'),finish(),
  cue('log','雙方都有戰功，不會休兵。打開對局紀錄，看戰功、四區和外交牌的計分順序。'),
  cue('close','關閉戰報，對照終局結果。'));

 // The eight expansion cards have different target and timing requirements.
 const middle=()=>{S.turn=3};
 chapter('擴充 E37　鐵路取代非鐵路',[16,19],position(B,'E37',{16:'B2'},{init(){S.turn=2}}),'石家莊獲得 2 點增援，延安的戰場移至石家莊。若同區沒有非鐵路戰場，直接建立。',
  card('E37','event','啟動《黃金十年》。先找有藍方影響力的鐵路一般格。'),
  at(16,'點石家莊，藍 2 增至藍 4。'),at(19,'同一戰區有非鐵路戰場延安，點它移出 ★。'));
 chapter('E38　農村包圍城市',[22,23],position(R,'E38',{22:'R1',23:'R2'},{init(){S.turn=2}}),'徐州的戰場移到沂蒙山。沂蒙山增援後拆分成兩顆，轉移時原有影響力都留在原地。',
  card('E38','event','先在具有紅方影響力或相鄰的非鐵路一般格增援。'),
  at(22,'點沂蒙山。紅 1 加 2 達 3，現在符合拆分條件。'),
  at(22,'再選沂蒙山，這次要拆分。'),pick('選 1＋2，總點數不變。'),
  at(23,'選鐵路戰場徐州，把 ★ 移到沂蒙山。若同區另有足夠的紅方控制農村，也可能直接撤星。'));
 chapter('M39　上海重新立星',[27],position(R,'M39',{27:'B2 R1 Y1'},{seed:42,init(){middle();S.pastLayouts=[{p:B,i:27,on:false,turn:2}]}}),'上海恢復實體戰場。滿槽時紅藍各擲一次，藍方擲出較低，撤除藍 2，新放黃 3。',
  card('M39','choose','上海先前已移除戰場。選先結算日軍事件。'),
  ack('紅 6 比藍 4，藍方須讓出一槽。若平手就只放 ★。'),
  choice('放置影響力','紅方接著使用 3 OP。選放置影響力，注意上海已由日軍控制。'),
  at(27,'花 2 OP 在日軍控制的上海把紅 1 加到紅 2。'),at(26,'剩餘 1 OP 改放相鄰的南京。'),finish());
 chapter('M40　毀城拆軌與封鎖',[24,27],position(R,'M40',{24:'Y2',27:'B2',28:'R1'},{init(){middle();S.pastLayouts=[{p:B,i:20,on:false,turn:2}]}}),'華東只剩兩個戰場，本回合不能建立或移入。封鎖到期後，上海也不會自動恢復戰場。',
  card('M40','choose','選先結算黃牌。輪到未出牌的藍方替日軍選擇。'),
  at(27,'上海與有日軍的蘇北相鄰，點上海移除 ★。'),
  at(27,'選擇扣除上海的非黃色影響力。'),pick('藍 2 減為藍 1。'),
  at(27,'再選一次上海。'),pick('扣完藍 1 後黃方增加 2 點。'),
  choice('放置影響力','紅方還有 2 OP。封鎖限制立星，仍可放置影響力。'),
  at(28,'點皖南增加 1 點。'),at(28,'再點皖南增加 1 點。'),finish());
 chapter('M41　日軍轉移戰場',[2,4,5],position(R,'M41',{2:'Y3',4:'Y1',5:'Y1',6:'Y3',19:'R2'},{init:middle}),'轉移後日軍控制哈爾濱、四平和瀋陽三個戰場。扣掉 1 VP 的是出牌的紅方。',
  card('M41','choose','選先結算事件。未出牌的藍方決定東北日軍的增援與轉移。'),
  at(5,'選四平。將原有黃 1 補到黃 3。'),at(4,'選長春作為移出地。此步原本也可以略過。'),
  at(5,'選四平移入。現在才檢查日軍控制的實體戰場總數。'),
  choice('放置影響力','紅方已失 1 VP。選放置影響力，使用黃牌的 3 OP。'),
  ...[3,4,5].map(n=>at(19,'在延安增加 1 點，補到紅 '+n+'。')),finish());
 chapter('L46　保護藍方控制戰場',[22,26],position(B,'L46',{22:'B1',26:'B6 B1 R2'}),'藍方控制南京仍有紅 1，但 L46 駐場時紅方不能移除這個藍方控制戰場。L24 或 L33 能解除保護。',
  card('L46','event','選事件。點一般格可以建立戰場，點既有戰場則增加 2 點。'),
  at(22,'在藍方有影響力的沂蒙山建立戰場。'),at(26,'再選藍方控制南京，移除當地 1 點紅方影響力。'),pick('指定紅 2，扣到紅 1。'));
 chapter('L47　跨區轉移',[37,21],position(R,'L47',{37:'R1',21:'R1'}),'武漢失去戰場，青島立星並增援。紅方後續戰略轉移只需 3 OP，當回合進攻移入地有額外修正。',
  card('L47','event','以事件轉移。這次從華中移到華東，兩地不必相鄰。'),
  at(37,'先點有紅方影響力的武漢，移出戰場。'),at(21,'再點青島。和一般戰略轉移不同，事件會在移入地另加 1 點。'));
 chapter('L48　同區調處撤星',[26,27],position(B,'L48',{26:'R2 B2',27:'R1 B1'}),'兩個爭議戰場一起移除，但整次調處共得 1 VP。另一選項可讓戰場至多兩格的戰區重設焦點。',
  card('L48','event','選事件。這次調處兩個有紅藍雙方影響力的華東戰場。'),
  choice('華東','選華東戰區。兩次移除必須在同一區。'),
  at(26,'第一個目標選南京。'),at(27,'第二個目標可略過，這次選上海。'));
 chapter('零點會戰與軍閥聯防',[31],position(R,'E14',{31:'R6 B1 W1'},{seed:57,init(){S.alert=3}}),'紅方 13 比 4，達三倍，原位收編藍 1 和白 1。紅方獲得 1 戰功，戰場大勝使警戒上升。',
  card('E14','battle','選會戰。0 OP 無法調外援，但西安同格已經有紅 6。'),
  at(31,'西安有藍 1 與白 1。當地軍閥會幫藍方防守。'),pick('選國民政府為目標，守方合計 2 點。'),
  choice('擲骰會戰','紅 6 加 7，守方 2 加 2。比較三倍門檻。'),ack('確定收編，注意兩顆目標的點數保持不變。'));
 chapter('動員特權與額外行動輪',[19],position(R,'E35',{19:'R1'},{init(){S.turn=6;S.ar=8;S.mob.R=8;S.mob.B=6;S.q=[T('advanceAR',R)];run()}}),'紅方靠第 8 格特權打出留牌。雙方戰功皆為零，回合末警戒下降 1。沒有這項特權時通常留一張牌。',
  cue('extra','紅方先到動員第 8 格。按「使用額外行動輪」，這輪不能打外交牌。'),
  card('E35','place','用最後一張牌的 2 OP 強化延安。'),at(19,'將紅 1 增至紅 2。'),at(19,'繼續增加至紅 3。'),finish());
 chapter('國運達 20 的即時勝利',[19],position(R,'E06',{19:'R1'},{seed:57,init(){S.vp=18}}),'紅方率先到動員第 1 格得 2 VP，國運從 18 到 20，立即獲勝，不再輪到藍方。',
  card('E06','mobil','選動員壓制對手事件。固定擲出 7，第一格需要 5，首達可得 2 VP。'));
 let original=null,index=0,n=0,point=null,failed=false,feedback="";
 const bar=document.createElement('section');
 bar.id='guideBar';bar.setAttribute('aria-label','實戰教學控制列');
 const app=$('#app');
 const chapterNames=chapters.map((c,k)=>'<option value="'+k+'">'+String(k+1).padStart(2,'0')+'　'+c.title+'</option>').join('');
 const chapterAt=()=>now()?.label?.includes('政變')?7:now()?.label?.includes('動員')?9:now()?.label?.includes('計分')?18:now()?.diplomatic?(now().type==='coup'?14:13):now()?.battleLog!=null?6:now()?.type==='layout'?(now().mode==='shiftField'?12:now().mode==='establish'?11:10):isExpansion(now()?.event||now()?.id)?20+expansionIds.indexOf(now().event||now().id):({draft:0,setup:1,headline:2,turn:3,place:3,gain:4,menu:4,split:5,merge:5,battle:6,support:6,damage:6,coup:7,layout:10,extra:29})[now()?.type]??(S.winner?19:0);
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
  const caption=failed?'此步驟無法繼續，請重來本段或切換章節。':end?c.result:cue.text;
  const key=(a,t,cls='')=>'<button data-guide="'+a+'" class="'+cls+'">'+t+'</button>';
  bar.innerHTML='<div class="guideTop"><b>'+icon('book')+' 實戰教學</b><select aria-label="選擇示範章節">'+chapterNames+'</select>'+
   '<span>'+(end?'本段完成':(n+1)+' / '+c.steps.length)+'</span>'+
   '<div class="guideTools">'+key('again','重來')+key('prev','上一步')+key('next',failed?'重試':end?(index===chapters.length-1?'完成':'下一段'):'下一步','guidePrimary')+key('exit','退出')+'</div></div>'+
   '<div class="guideCaption" role="status"><strong>'+(end?'結算':'這一步')+'</strong>'+caption+(feedback?'<small>剛才　'+feedback+'</small>':n===0?'<small>按「下一步」示範，或直接點選亮框。</small>':'')+'</div><i class="guideProgress" style="width:'+100*Math.min(n,c.steps.length)/c.steps.length+'%"></i>';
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
  return {紅方動員:S.mob.R,藍方動員:S.mob.B,警戒:S.alert,'國運（紅正藍負）':S.vp,戰場數:[0,1,2,3].reduce((sum,z)=>sum+fieldCount(z),0)}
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
   for(const id of S.active)if(!active.includes(id))changes.push('《'+cardName(id)+'》駐場');
   for(const id of active)if(!S.active.includes(id))changes.push('《'+cardName(id)+'》離場');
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
   bar.querySelector('strong').textContent='請點亮框'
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
