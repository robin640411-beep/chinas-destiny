'use strict';
// All examples use fixed, public positions. No game actions, match RNG, archive or save slot.
const Tutorial=(()=>{
 const groups=['看懂版圖與開局','從出牌到會戰','改變局勢的行動','計分與終局'];
 const groupFor=i=>i<5?0:i<10?1:i<16?2:3;
 const lessons=[];
 const path=s=>typeof asset==='function'?asset('assets/'+s):'assets/'+s+'?v='+(document.documentElement.dataset.v||'20261219');
 const art=id=>path('art/'+id+'.webp');
 const table=(h,...rows)=>'<table><thead><tr>'+h.split('|').map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.split('|').map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const site=(label,...a)=>'<div class="tuSite"><b>'+label+'</b><div>'+a.map(v=>die(v[0],Number(v[1]))).join('')+('<i class="tuSlot"></i>').repeat(3-a.length)+'</div><small>'+(a.map(v=>color[v[0]]+v[1]).join('　')||'空格')+'</small></div>';
 const strip=(...a)=>'<div class="tuStrip">'+a.map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+'</div>';
 const scene=(...parts)=>'<div class="tuScene">'+parts.join('')+'</div>';
 const task=(view,prompt,labels,right,why,hint)=>({view,prompt,choices:labels.split('|'),right,why,hint});
 const lesson=(title,lead,cover,pages,cards,body,...tasks)=>lessons.push({title,lead,cover,pages,cards:cards?cards.split(' '):[],body,tasks});
 const pg=(heading,copy)=>'<section><h3>'+heading+'</h3><p>'+copy+'</p></section>';
 const fold=(heading,copy)=>'<details><summary>'+heading+'</summary>'+copy+'</details>';
 const fixedTable=table('勢力|固定配置　地名後為點數',...[R,B,Y,W].map(p=>title[p]+'|'+Object.entries(fixed[p]).map(([i,n])=>name(+i)+' '+n).join('、')));
 const chip=(...ids)=>'<div class="tuHand">'+ids.map(id=>'<div><img alt="" src="'+art(id)+'"><b>'+id+' · '+color[CARDS[id].col]+' '+CARDS[id].ops+'</b>'+cardName(id)+'</div>').join('')+'</div>';
 const phasesTable=table('回合|補滿|行動輪|常規會戰目標','1–2|8 張|6 輪|對手（紅可攻軍閥）','3–4|9 張|7 輪|只攻日軍','5–7|10 張|8 輪|對手（紅可攻軍閥）');
 lesson('先看國運，再選目標','你和對手共用一條國運軌。每次得分都會把指標拉向自己。','L33','17','L03 C00',
 pg('從紅方的第一局開始','紅方代表中國共產黨，藍方代表國民政府。雙方在四個戰區爭奪地點，透過計分牌、事件、戰功與政經動員獲得勝利點（VP）。黃代表日軍，白代表地方軍閥。')+
 pg('怎樣獲勝','任何一方領先達 20 VP 就贏。也能靠後期華東計分時全面控制華東獲勝，或在警戒降至 1 時以國運領先取勝。若都未發生，打完第 7 回合再總計分。')+
 pg('先看牌桌','點上方國運看總覽，下方是政經動員軌，再下一列是駐場牌。點地圖上的戰區計分框看試算，點下方手牌看可用行動。右側行動區會告訴你下一步，手機上可向下捲動。練習使用固定局面，隨時關閉都能回到原畫面。'),
 task(strip(['藍方','＋2 VP'],['紅方得分','＋5 VP'],['目標','20 VP']),'藍方領先 2 VP，現在紅方得到 5 VP。換誰領先？','紅方領先 5 VP|紅方領先 3 VP|藍方領先 7 VP',1,'先抵銷藍方的 2 VP，再向紅方移動 3 格。通常只需看雙方分差。','雙方共用國運軌。先把指標從藍 2 移回 0，再算還剩幾格。'),
 task(strip(['國運','紅方＋19'],['警戒','5'],['回合','第 2 回合']),'紅方事件再得 1 VP。何時判勝？','立刻判勝|回合結束時|第 7 回合末',0,'達到 20 VP 當下即勝，不必等對手出牌或戰區計分。','20 VP 是即時勝利門檻。'));
 lesson('控制一地要看幾顆','影響力（政治＋軍隊）有兩個數字。顆數決定誰控制，點數決定戰鬥強度。','E35','23','E35 E36',
 pg('三槽由四色共用','每地及外交格最多 3 顆，每顆 1 到 6 點。某一色顆數嚴格多於其他每一色才控制。最高並列時無人控制。白色軍閥會妨礙控制，但不能取得控制。')+
 pg('先補到 6，再新增一顆','平常只能增加點數。當地己方全部滿 6、還有空槽時，再加 1 點就新增一顆。滿槽仍能補強已有的未滿顆，不能擠入新顏色。失去最後 1 點便移除該顆。')+
 pg('拆分與合併要靠事件','拆分需要空槽，拆後兩顆至少各 1 點。合併同色多顆須符合牌面上限，通常合計不超過 6。保留 6＋1 可以抵抗這類合併。'),
 task(scene(site('27　★ 上海','B6','R1')),'現在誰控制上海？','藍方，因為有 6 點|紅方，因為有 1 點|無人控制',2,'顆數一比一。即使藍方在會戰中更強，也沒有取得控制。','只數有幾顆，先不看點數。'),
 task(scene(site('27　★ 上海','B6','R1'),'＋ 藍方 1 點'),'藍方再放 1 點，會出現什麼結果？','藍 6、紅 1、藍 1|把藍 6 拆成藍 4 和藍 3',0,'藍方已有的影響力滿 6，新增藍 1 後以兩顆對一顆控制上海，三槽全滿。','常規放置無法任意拆分。'),
 task(scene(site('06　★ 瀋陽','W2','Y1'),site('39　長沙','W2','R1')),'這兩地合計有幾地由軍閥控制？','兩地|零地',1,'白色永不控制。兩地各有兩色並列，都無人控制。','白色能阻礙別人取得控制，自己卻不能控制。'));
 lesson('輪選四個開局戰場','一區只選一次。搶先選定某區，也會改變對手剩下的選擇。','E37','2','',
 pg('先看地圖和手牌','39 個中國地點分四區，另有兩個外交格。雙方先各抽 8 張，紅方另持 C00。開局已有 24 顆固定影響力、13 個固定戰場。國運、戰功、動員從 0 開始，警戒從 5 開始。')+
 pg('點亮起的地點 → 確認放置 ★','依紅、藍、紅、藍各放一枚，限尚未選過的戰區內的一般格。可選空格、敵控格或台灣。不能選外交格。無須己方在場，不出牌也不花行動點數（OP）。選完共 17 格。')+
 table('戰區|固定 ★|選後',...zones.map((z,k)=>z+'|'+anchors1927.filter(i=>zone(i)===k).map(name).join('、')+'|'+[4,5,4,4][k]))+
 fold('查閱 24 顆固定影響力',fixedTable)+
 pg('★ 與控制分開看','帶底線的 ★ 是開局自選。＋ 和 × 表示相較開局新增或移除。用舊紙圖時先遮去錦州、延安、濟南、大別山的星號。'),
 task(scene(site('21　青島','Y1'),site('26　★ 南京','B4')),'紅方想把華東唯一的自選名額用在青島。現在可以嗎？','可以，選青島|不行，必須先控制|只能選南京',0,'青島是一般格。選定後日本仍控制青島，華東本局的開局輪選就完成了。','只有已有 ★ 的地點和已選過的戰區不能再選。'),
 task(strip(['華東','已選青島'],['輪到','藍方'],['剩餘','3 區']),'藍方接著要在哪裡放 ★？','20 濟南|19 延安|13 北平',1,'延安屬華北，開局是一般格。濟南與青島同區，北平本來就有 ★。','排除華東，再排除固定戰場。'));
 lesson('部署紅藍雙方','開局可以先看手牌，再決定要集中影響力，還是先讓對手失去控制。','E16','23','',
 pg('先紅後藍','四區選完才自由部署。紅方先配 7 點，再由藍方配 6 點。每次點亮起的地點放 1 點，遵守三槽與滿 6 溢位。雙方均不得自由部署在台灣或外交格。')+
 pg('紅方的鐵路潛伏','非鐵路地點及 38 南昌可集中。其他鐵路地點不必相鄰，四區合計最多 3 處，每處只放 1 點。非鐵路編號為 '+land.filter(i=>!rail(i)).map(code).join('、')+'。')+
 pg('藍方的北方限制','華東、華中須在已有藍方影響力或直接相鄰的地點放置。華北、東北合計至多 2 點，每處 1 點，不必相鄰，不能放在日軍控制地點。')+
 pg('確認前可以改','按「撤回」前一步或「建議配點」補完剩餘配置，配完再按「確認部署」。紅藍各有 40 顆、白 10 顆、黃 20 顆。若紅藍用盡而必須新增，須從其他地點收回一顆調用。'),
 task(strip(['紅方已選','上海、南京、武漢'],['剩餘','4 點']),'三處鐵路名額都用了。要把剩下 4 點集中在哪裡？','23 徐州|30 台灣|19 延安',2,'延安是非鐵路格，可集中。徐州是鐵路格，台灣不開放自由部署。','先排除台灣，再找非鐵路地點。'),
 task(scene(site('26　★ 南京','B4'),'＋ 藍方 3 點'),'輪到藍方。把 3 點全加在南京後會看到什麼？','藍 6、藍 1|藍 4、藍 3|藍 7',0,'前兩點把藍 4 補至 6，第三點新增藍 1。控制比原來穩固。','先把藍 4 補到上限 6，再看空槽。'));
 lesson('補牌、頭條與行動輪','頭條只看事件，行動輪才決定把一張牌用在哪裡。','E13','34','E13 E34 E01',
 pg('一回合的五個階段','補牌 → 頭條新聞 → 行動輪（AR）→ 戰功與休兵 → 推進回合。每輪紅方先行，藍方後行，各出一張。一般每回合用掉一張頭條及 6、7 或 8 張行動牌，通常留一張。')+phasesTable+
 pg('暗選後一起揭曉','點手牌，按「確定暗選頭條」。依印製 OP 從 4 到 0 結算，計分牌最後，同點紅先。不得選 C00、E34 或被指定下輪使用的牌。動員第 4 格特權可先看對手。藍方用 E13 作頭條能取消紅方頭條。')+
 pg('換時期保留舊牌','正式規則 120 張＋8 張擴充，共 128 張。前期 36＋2、中期 38＋3、後期 45＋3，另有 C00。第 3、5 回合將新牌洗入剩餘牌庫，再補到上限。牌庫抽光時重洗棄牌。中期沒有新計分牌，仍可能抽到前期計分牌。'),
 task(chip('E18','E07'),'紅方選 E18，藍方選 E07，印製點數都是 3。怎麼處理？','藍方先用 3 OP|紅方先執行事件，再執行藍方事件',1,'同點紅方先。兩張只結算事件，頭條不另外給 OP。','頭條比印製點數，同點由紅方先。'),
 task(strip(['回合','3'],['留牌','1 張'],['另持','C00']),'進入全面抗戰，這次要補抽幾張？','7 張|9 張|8 張',2,'中期補滿 9 張，已留 1 張，所以補抽 8 張。外交牌由任何一方持有都不占上限。','留牌算一張，C00 不占手牌。'));
lesson('一張牌，怎麼用','先看牌色和有效 OP，再看事件由誰決定。最後選擇結算順序。','E06','34','E06 E05 E25 E34 E09',
 pg('點手牌，選事件或點數','自己顏色或白星牌可發動事件，或只用 OP。每張牌的 OP 只能選一種行動。事件明文給予的追加行動依牌面執行。計分牌只能計分。')+
 pg('對手牌有兩種順序','用對手顏色的牌時，對手執行事件。可按「先結算事件，再選行動」，也可按「先放置影響力」等先用 OP。合格的政經動員能壓制對手事件。前提失效時事件不生效。')+
 pg('黃星由另一方決定','受降前用黃牌必須結算日軍事件，未出牌者選擇目標。投入動員仍先結算黃牌事件。受降後黃牌只剩 OP，不作頭條。')+
 pg('牌去了哪裡','普通牌結算後入棄牌堆。牌名有 * 的事件發動後移出遊戲，只用 OP 仍棄掉。駐場牌發動後留場至取消或到期。點牌庫可查棄牌、駐場和移出區。'),
 task(chip('E06'),'你是藍方。想在南京、武漢、蚌埠分配共 3 點，並在控制南京與武漢時得 1 VP。','只用 2 OP|發動《寧漢合流》事件',1,'牌面事件允許分配 3 點並檢查控制。直接用 OP 只得到 2 點行動額度。','先讀 E06 的事件文字，左上角的 2 是 OP。'),
 task(chip('E06','E25'),'現在你是紅方，有一次合法動員機會。哪張牌能用動員壓制事件？','E06 藍星|E25 黃星|兩張都能',0,'動員能壓制對手藍星事件，即使檢定失敗也壓制。黃牌事件照常，由藍方決定。','分清「對手顏色」和「日軍」這兩種強制事件。'));
 lesson('放置影響力','敵控格的第一點可能很貴。打破對方控制後，下一點立即重新計價。','E21','34','E21 L27 E10',
 pg('選牌 → 放置影響力 → 選地點','限已有己方影響力或與之直接相鄰的中國地點。陸路、鐵路一段、跨江和跨海都可以，不能沿鐵路跳格。每點放完重看控制與可及範圍，可以沿新據點延伸。')+
 table('當下控制|每增加 1 點','己方、無人控制、只有軍閥|1 OP','對手或日軍控制|2 OP')+
 pg('算好每一步','0 OP 不能放置。可在剩餘 OP 尚足時換地點。按「撤回」修正，按「完成放置影響力」或提前結束，剩餘 OP 不轉作別用。停火通常可放置，但駐場或封鎖事件可能改變費用或禁止放置。')+
 pg('境內完全失去據點','若 39 地均無己方影響力，紅方可從延安或南昌重建，藍方可從南京重建。仍需符合槽位、費用及當時限制。'),
 task(scene(site('28　皖南','R2'),'相鄰',site('26　★ 南京','B4')),'紅方有 3 OP，從皖南向南京放置。第一點付多少？','1 OP|2 OP|不能放入',1,'南京由藍方控制，支付 2 OP 放紅 1。兩色各一顆，現在南京無人控制。','已有相鄰據點。費用取決於放置前的控制方。'),
 task(scene(site('26　★ 南京','B4','R1'),'餘 1 OP'),'再點南京一次會如何？','剩餘點數不足|新增一顆紅 1|紅 1 增至紅 2',2,'控制已打平，這次只花 1 OP。因紅方尚未滿 6，增加既有點數，顆數仍平手。','現在沒有人控制南京。別忘了滿 6 才能溢位。'));
 lesson('聯合會戰與鐵路支援','先選目標陣營，再選支援地點。OP 決定可調幾處，戰力來自參戰影響力。','M06','45','E07 M15 M38 L15',
 pg('選牌 → 聯合會戰 → 選目標','一般格或 ★ 均可。先檢查時期及停火。前期禁攻日軍，中期只攻日軍，後期恢復國共交戰（藍白同陣營，任何回合藍方皆不可攻打白骰，僅紅方於前後期可攻打軍閥）。至少一顆己方影響力參戰。同格己方自動參戰，0 OP 只能同格作戰。')+
 pg('攻方選援，守方自動協防','每 1 OP 讓攻方另選一個合格地點，該地己方全數參戰。可直接相鄰，或沿暢通鐵路不限距離遠援鐵路目標。守方只有直接相鄰的合格同色全部免費協防。支援不搬動影響力。')+
 pg('看哪些地點被鎖住','被其他顏色控制的地點不能向外支援，且會截斷自己的鐵路通路。並列無人控制則可通過。事件斷軌會阻止鐵路遠援。點已選地點可撤回，核對戰力後按「擲骰會戰」。')+
 fold('軍閥聯防和交戰例外',pg('藍白同陣營，白色不跨格支援','任何回合藍方皆不可對白色軍閥發動會戰或政變（歷史卡牌事件如削藩、易幟、收編照牌面執行）；僅紅方於前後期可攻打獨立軍閥、全時期可對軍閥政變。藍白同格時，紅攻藍須計入白色聯防，藍方可先扣白色。藍攻紅白同格時只打紅。中期同格非黃者不替日軍防守。M15 等特例照牌面。')),
 task(scene(site('14　天津','R4'),site('20　濟南','R2','B5'),site('23　★ 徐州','B3')),'後期警戒 5。紅方用 2 OP 攻徐州，已選濟南。沿天津－濟南－徐州鐵路，還可調哪一處？','天津紅 4|被藍方控制的北平|不能再調',0,'濟南顆數平手，鐵路可通。兩處外援合計紅 6。OP 限制支援處數，不直接加進戰力。','濟南紅 2 和藍 5 各一顆。未被敵控，便能通車。'),
 task(strip(['攻方支援','4 ＋ 2'],['徐州守軍','藍 3'],['相鄰濟南','藍 5']),'假設沒有其他協防。擲 d10 前，藍方基礎戰力是多少？','3|5|8',2,'徐州藍 3 加濟南藍 5。平手的濟南可以同時讓紅方支援、藍方協防。','守方免費計入所有合格的直接相鄰同色影響力。'));
 lesson('戰力比與傷亡','雙方各擲 d10，0 就是 0。算出攻方 A 和守方 D，再比較是否達到兩倍或三倍。','L32','5','E18 E09 M16',
 pg('計算最終戰力','A ＝ 同格攻方＋所選支援＋d10＋適用修正。D ＝ 同格守軍＋相鄰協防＋d10＋適用修正。先判三倍，再判兩倍。')+
 table('戰力比|處理方式','攻達 3 倍|目標守軍原位轉為攻方，點數不變。','攻達 2 倍|守軍扣 A − 2D，至少 1 點。','都不到 2 倍|各扣 1 點。若雙方皆達 10，各扣 2 點。','守達 2 倍|攻方扣 D − 2A，至少 1 點。','守達 3 倍|同格攻方被收編，若守方是黃或白則移除同格攻方。若全靠外援進攻，攻方扣 D − 2A，至少 2 點。')+
 pg('誰來分配損失','攻方可從同格或支援的參戰顆分配。守方只能扣目標格內參戰者，不能扣相鄰協防。黃白防守由另一位玩家代選。只扣到可扣的影響力用完。')+
 pg('戰功和警戒另算','達兩倍以上的紅藍勝方得 1 戰功，黃白守勝不計。實體 ★ 分出至少兩倍勝負，或雙方皆達 10，警戒升 1，同場不重複。'),
 task(strip(['攻方','6 ＋ 6 ＝ 12'],['守方','8 ＋ 4 ＝ 12']),'接續徐州會戰，沒有其他修正。雙方如何扣損？','各扣 1 點|各扣 2 點|平手無傷',1,'雙方都達 10，又都未達對方兩倍，各扣 2 點。無戰功，警戒上升 1 格，最高為 5。','先看倍數，再檢查雙方是否都達 10。'),
 task(scene(site('23　★ 徐州','B3'),site('20　濟南','R2','B5')),'藍方要把這 2 點損失分配在哪裡？','徐州藍 3 扣至藍 1|濟南藍 5 扣至藍 3|兩地各扣 1 點',0,'只有目標格內的守軍承擔傷亡。紅方則可在天津與濟南的參戰影響力間分配。','相鄰協防只提供戰力，不替目標地承受損失。'),
 task(strip(['攻方 A','14'],['守方 D','6']),'若改擲成 14 比 6，結果如何？','攻方收編全部守軍|守方扣 2 點，攻方得 1 戰功|守方扣 8 點',1,'14 達到 12，未達 18。故守方扣 14 − 12 ＝ 2 點。可到「試算」改變雙方戰力。','比較 2D 與 3D。兩倍時扣的是超過兩倍的部分，至少扣 1。'));
 lesson('政變與平手的代價','指定同一地點內一顆己方影響力，單挑一顆其他顏色。成功要嚴格高於對方。','L21','6','E11 E18 M31',
 pg('選牌 → 政變 → 指定兩顆','同格選發動者與目標，停戰區內亦可發動政變，核對後按「擲骰判定」。藍白同陣營，藍方全期不可對白骰政變：前期紅可對藍、白、黃，藍可對紅、黃；中期共同抗戰禁止國共互相政變（紅可對黃、白，藍只能對日軍黃骰）；後期日軍已投降退場無黃骰，紅可對藍、白，藍只能對紅方。受事件限制者例外。外交格須 C00 或指定事件（中期亦禁互政變）。')+
 pg('政變直接加 OP','發動總和 ＝ 指定點數＋d10＋OP＋修正。目標總和 ＝ 指定點數＋d10＋修正。0 OP 可發動，沒有外援或協防。成功將目標原位換色，保留點數。')+
 pg('失敗含平手','移除整顆發動者，事件若保護則保留。非停戰區失敗無額外懲罰；停戰區 ★ 戰場（目標非白骰）失敗則對手獲得 1 VP（含中期對黃骰）。政變不給戰功。')+
 pg('★ 戰場且非白骰才改警戒','非停戰區 ★ 成功降 1、失敗無額外懲罰；停戰區 ★ 成功升 1（最高 5）、失敗對手 ＋1 VP。紅方對白骰政變不論何時何區、成敗皆無額外影響。一般格與外交格不影響警戒。中期不能對另一玩家政變。'),
 task(strip(['回合','第 3 回合'],['地點','美國外交格'],['紅藍','各一顆']),'紅方持正面 C00，這回合能否在美國外交格政變？','可以，固定加 4 OP|不能，外交格仍受共同抗戰限制',1,'第 3、4 回合禁止紅藍互相政變，外交格也暫停。可以改用 4 OP 放置外交影響力。','先看回合，再看是否同格。'),
 task(scene(site('37　★ 武漢','R2','B3'),strip(['OP','1'],['雙方擲出','各 4'])),'第 5 回合紅方發動政變，無其他修正（武漢屬非停戰區）。兩方總和都是 7。','重擲|藍 3 轉紅 3|移除紅 2，無額外懲罰',2,'7 沒有高於 7。整顆紅 2 被撤除；非停戰區政變失敗無額外警戒或 VP 懲罰。','政變沒有平手重擲；且停戰區 ★ 失敗才送對方 1 VP。'),
 task(strip(['地點','武漢 ★'],['原警戒','2'],['改擲','紅 5、藍 4']),'若這次紅方以 8 比 7 成功，會發生什麼？','藍 3 轉紅 3，立即和平判勝|警戒上升，紅得 1 戰功',0,'★ 政變成功，警戒從 2 降至 1。看當下國運，平手看外交牌，發動者未必獲勝。','武漢屬華中，警戒 2 時仍可政變。成功會使警戒下降。'));
lesson('政經動員的八格軌道','用整張牌嘗試前進一格。奇數格給 VP，偶數格讓先到的一方取得特權。','M20','4','E06 E25 L12 L30',
 pg('選合格手牌 → 政經動員','有效 OP 須達下一格門檻。外交牌與 0、1 OP 牌不可用。擲 d10 達標前進一格，未達標留在原格。無論成敗都消耗這張牌與一次嘗試。')+
 table('格|OP|d10|首達／次達或特權',...mobil.slice(1).map(([op,n,a,b],i)=>[i+1,op,'≥ '+n,a?a+'／'+b+' VP':mobText[i+1]].join('|')))+
 pg('追上就抵銷','每回合通常一次。只要自己已到某偶數格、對手還沒到該格，就有該格特權。第 2 格可嘗試兩次，第 4 格能後選頭條，第 6 格可棄唯一非計分留牌，第 8 格可用留牌打 AR9。額外輪也可來自事件，不能打 C00。'),
 task(strip(['紅方','第 1 格'],['藍方','起點'],['紅方投入','2 OP']),'紅方第一次動員，擲出 3。結果如何？','未達 5，失敗|升到第 2 格，本回合還可再試一次',1,'第 2 格門檻為 2 OP、擲出至少 3。紅方先到，當回合就能用第二次機會。','看下一格的門檻，不是所在格的門檻。'),
 task(strip(['紅方','第 3 格'],['藍方','剛到第 2 格']),'下一回合紅方還有兩次機會嗎？','沒有，藍方已追上第 2 格|有，紅方總格數較高',0,'偶數格特權逐格判定。藍方已到第 2 格，雙方都回到每回合一次。','第 2 格要看對手是否也已到第 2 格。'));
 lesson('建立、移除與轉移戰場','★ 決定哪裡值得爭，也會改變政變和會戰對警戒的影響。','L47','347','L46 L47 L48',
 pg('出一張牌，選一項佈局','限有己方影響力的中國地點，不必控制。可以在停火區操作。對手和黃牌強制事件照常，其餘 OP 作廢。')+
 table('行動|費用|操作','移除戰場|2 OP|點實體 ★，可移除最後一格。','建立戰場|3 OP|點一般格，讓它成為 ★。','戰略轉移|4 OP|先點實體 ★，再點一般格。兩端都要有己方影響力。')+
 pg('看兩地試算再確認','轉移可同區、跨區、不相鄰。兩地同時生效，確認前可重選。只改 ★，不移動影響力，不改控制、警戒或停火，也不立即得分。')+
 pg('下一輪可以再做','沒有每回合次數或星數增減上限，每次另出一張牌。同一地可反向操作，固定戰場也可移除。變更跨回合永久保留，直到後續佈局或事件再改。'),
 task(scene(site('21　★ 青島','B6','B1','R1'),site('26　南京','R3')),'南京先前已被撤星。紅方想在一次行動內把青島的 ★ 移到南京。選哪個行動？','2 OP 移除|3 OP 建立|4 OP 戰略轉移',2,'先點青島，再點南京。青島雖為藍方控制，但紅方有一顆影響力就能移出。','建立和移除各只改一地，要一次改兩地就選轉移。'),
 task(scene(site('21　青島','B6','B1','R1'),site('26　★ 南京','R3')),'確認後立即發生什麼？','紅方立刻得 1 VP|南京成為戰場，控制與影響力不動',1,'下一次相關政變、會戰和計分會使用新位置。此刻不會移動國運。','看試算與實際入帳的差別。'));
 lesson('美蘇外交牌的兩種用途','C00 放在手牌之外。你可以先爭取外援，或把現有的外交優勢用在中國版圖。','C00','6','C00 M34',
 pg('每次選一種模式','紅方開局另持正面牌，只能在正常行動輪使用，不能作頭條、動員、AR9 或一般棄牌。結算後背面交對手，下回合翻正。誰持有都不計手牌上限。')+
 pg('折衝大國外交 · 固定 4 OP','選「外交影響力」或「外交政變」。只限兩個外交格，放置無須相鄰。紅在蘇、藍在美且未被敵控，1 OP 加 1 點，其餘每點 2 OP。外交政變限前、後期雙方同格，發動加 4，失敗撤骰，不影響警戒。第 3、4 回合仍可放置外交影響力。')+
 pg('強權外援 · 4 至 6 OP','中國地點可選放置、會戰、政變或佈局。每控制一個外交格加 1 OP。放置時額外 1 點限對應投射地點，仍須符合可及與容量。會戰增加支援處數，政變加總值，佈局只做一項。')+
 table('外交格|投射地點',...dip.map(i=>name(i)+'|'+projection[i].map(name).join('、'))),
 task(scene(site('莫斯科','R2'),site('華盛頓','R1','B4')),'紅方現在用 C00 在中國境內政變，能加多少 OP？','4 OP|5 OP|6 OP',1,'只控制蘇聯格。美國格紅藍各一顆，無人控制。基礎 4 加 1 ＝ 5。','要控制外交格才有加成。同格有一顆並不保證控制。'),
 task(strip(['持有者','藍方'],['外交牌','剛收到背面'],['普通手牌','8 張']),'第一回合紅方剛用完 C00。藍方收到後怎麼處理？','保留 8 張，下回合才可用 C00|先棄一張，下一輪就打 C00',0,'轉交也不占手牌。下一回合翻正，特殊事件另依牌面。','「下一輪」與「下一回合」不同，C00 始終在手牌之外。'));
 lesson('警戒、停火與戰功','警戒越低，能主動交戰的戰區越少。降到 1 就立刻結束。','L36','67','M31 L14 L36 L35',
 table('警戒|可主動發動會戰的戰區（停火區仍可政變與支援）','5|四區全開','4|東北、華北、華中','3|東北、華中','2|僅華中','1|全面和平，立即判勝')+
 pg('停火不會凍結版圖','停火區禁止主動發動會戰，但仍可派兵跨區支援、進行政變、放置影響力、改變戰場、破壞／修復鐵路、計分或執行事件。卡牌事件在停火區觸發會戰時，攻方可支援、守方不得協防。外交格不屬四區。')+
 pg('當場升降，最高 5','實體 ★ 政變（目標非白骰）：非停戰區成功降 1、失敗無懲罰；停戰區成功升 1、失敗對手 ＋1 VP。會戰在實體 ★ 有任一方達兩倍，或任一地雙方戰力都達 10，升 1。即使兩條皆中，每場也只升 1。L14、L36 的降警戒效果最低到 2。')+
 pg('回合末先算戰功','紅藍各最多 5，事件給的也計入。領先者得戰功差額 VP，然後歸零。只有歸零前雙方都為 0 才休兵、警戒降 1。戰功相同但非零不算休兵。'),
 task(strip(['警戒','3'],['地點','南京 ★'],['戰區','華東']),'要在南京進行一般行動，哪一項被禁止？','發動政變|主動發動會戰|移除 ★',1,'華東停火僅禁止主動發動會戰，仍可政變、支援或佈局。','停火區禁開戰，但開放政變與派兵支援。'),
 task(strip(['紅方戰功','2'],['藍方戰功','2'],['警戒','2']),'回合末沒有其他效果。會立即和平嗎？','不會，警戒維持 2|會，戰功相抵就是 0',0,'雙方都有戰功。差額為 0 只代表沒有 VP 變動。','休兵檢查雙方原來的戰功，不檢查差額。'));
 lesson('事件中的特殊操作','遇到選擇時，先讀行動區的指示。事件的具體指示優先於一般規則。','M24','3457','E35 E36 M19 M29 M31 M38 L05 L13',
 pg('選擇、增援與扣除','依序選地點、陣營或指定的一顆。總量分配可逐點，指定多個不同地點則不可重複。減至 0 即移除。收編保留點數。若允許「最多」或「可」，可略過後續。無合法目標則跳過該部分。')+
 pg('拆分、合併與移動','拆分選一顆及兩個新點數，合併選同地同色，均不改總點數但可能換控制。調動依牌面扣來源再加目的地。中斷鐵路要指定路段。事件會戰或政變依指定對象、支援上限、修正與停火例外進行。')+
 pg('看牌、換牌及指定下輪','依事件選擇可看的牌、指定棄牌、交換、抽回或迫使對手下輪僅用 OP。私下情報不公開。遇到強制出牌或事件讓對手選目標，依目前提示換手。')+
 fold('封鎖與駐場何時解除',pg('M19 與 M29','受封鎖方在行動輪棄一張有效 2 OP 以上非計分牌，擲出至少 4 解除，本輪結束。若無合格牌，只能打計分牌，無牌則略過，該狀態回合末解除。M26、M20 也能分別解掉 M19、M29。')+pg('M31 抗日民族統一戰線','第 3、4 回合禁止國共互相政變。M31 駐場時，E05、E12 等事件仍可能因國共摩擦先扣 1 VP。駐場牌可被特定事件、控制條件或時期切換取消。')),
 task(scene(site('一般格','R4','B2')),'紅方執行 E35，選擇把紅 4 拆成紅 2 和紅 2。哪一項改變了？','紅方總點數上升|紅方取得控制，總點數不變',1,'紅方有空槽作合法拆分。由一對一變成二對一，紅方仍只有 4 點。','拆分只改變顆數。'),
 task(scene(site('一般格','R2','R2','B2')),'若藍方接著發動 E36，合併兩顆紅 2 呢？','回到一比一，無人控制|藍方直接取得控制',0,'紅方合計 4 點，符合合併門檻。回到紅 4 對藍 2，雙方各一顆。','合併不會消滅整個顏色。'));
 lesson('擴充八張戰略佈局事件','先判斷卡牌能改哪一類地點，再看是移動、建立、保護或移除戰場。','E38','347',expansionIds.join(' '),
 pg('前期 · 鐵路和農村','E37 在有藍方影響力的鐵路一般格加 2 點，同區有非鐵路戰場就移來，否則直接建立。E38 在合格且非台灣的非鐵路一般格增援，可依條件拆分，再從有紅方影響力的鐵路戰場移星。若該區紅方控制至少兩個非鐵路格，也可移除同區合格鐵路戰場。')+
 pg('中期 · 日軍改變焦點','M39 在上海為一般格時立星並嘗試放黃 3。滿槽紅藍黃同格時紅藍各擲，較低者撤一顆，平手只立星。M40 撤華東或華中日軍所在或相鄰的 ★，可扣非黃至多 2 點再加黃 2。撤後剩至多兩星，該區本回合禁建立及移入。M41 東北日軍增援後可移星，若日軍控制至少三個實體戰場，出牌者失 1 VP。')+
 pg('後期 · 保護和調處','L46 讓藍方在有藍方影響力的地點建立 ★ 或強化既有 ★，再處理藍方控制戰場紅方損失。駐場時保護藍方控制戰場，L24 或 L33 可解除。L47 可轉移並增援，紅方轉移降為 3 OP，當回合攻打移入地＋1。藍方控制延安與太行時取消。L48 在同區移除一至兩個無人控制或紅藍同在的合格 ★ 共得 1 VP，或在至多兩星的戰區重建立星並加 1 點。'),
 task(strip(['事件','M40'],['華東','3 ★ → 2 ★'],['本回合','尚未結束']),'接下來能不能從其他戰區轉移 ★ 進華東？','只要有 4 OP 就能|本回合不能',1,'移入也受封鎖。這是事件限定的例外，回合結束後封鎖解除，移除的 ★ 不會復原。','M40 同時禁止建立和移入。'),
 task(strip(['駐場','L47'],['紅方轉移','3 OP'],['雙方據點','兩端都有紅方影響力']),'紅方轉移後，本回合攻打移入地有什麼優勢？','攻方戰力修正＋1|立即得 1 VP',0,'這是本回合的進攻加成。移動 ★ 本身不會得分。','看 L47 的駐場效果，再分清戰力和 VP。'));
lesson('第 4 回合末的日本受降','同樣是日軍控制，東北、關內與台灣的接收方式不同。先確認地點編號。','M17','7','M17 L07 M25',
 pg('先算戰功和休兵','若尚未觸發勝利，才執行 1945 年受降。先處理日軍，保留原有紅、藍、白影響力與戰場狀態，再進入第 5 回合。')+
 table('區域|處理所有黃色影響力','東北 01–09|全部撤除，有撤除黃骰的地點各放 1 顆紅 1。','關內 10–29、31–39|全部撤除，有撤除黃骰的地點各放 1 顆藍 1（不論原黃骰顆數）。','台灣 30|撤黃、放藍 2。若 M17 駐場，另放一顆藍 1，仍受三槽限制。')+
 pg('換回國共決戰','受降後日軍事件失效，黃牌只作 OP 使用。第 5 回合加入後期牌並補到 10 張，每輪紅先藍後。東北與關內分別接收後，正式進入國共大決戰。'),
 task(scene(site('06　★ 瀋陽','Y4','W2'),site('21　青島','Y4','Y1')),'受降後，瀋陽與青島各新增什麼影響力？','瀋陽紅 1、青島藍 2|瀋陽紅 1、青島藍 1|瀋陽 0、青島藍 2',1,'瀋陽在東北，撤黃後放 1 顆紅 1；青島在關內，撤黃後只放 1 顆藍 1（不再按黃骰顆數疊加）。','東北接收放紅 1，關內每格上限只放 1 顆藍 1。'),
 task(scene(site('30　台灣','Y4'),'M17 駐場'),'台灣有足夠空槽，結算後是哪種配置？','一顆藍 3|一顆藍 2|藍 2 與藍 1',2,'兩顆分開放置。總點數 3，但雙骰比單顆更穩固。','開羅宣言額外再放 1 顆藍 1。'));
 lesson('戰區計分與支配','先數控制地點，再數其中的戰場。各自取最高一級基本分，最後只把分差記入國運。','L31','7','E01 E02 E03 E04 L01 L02 L03 L04',
 pg('什麼時候入帳','地圖計分框只供試算。打出計分牌或進入第 7 回合末總計分才入帳。前期和後期各四張。以當前有效戰場為準，舊牌面列出的固定名單不適用。')+
 table('戰區|在場|支配|全控',...zones.map((z,k)=>[z,...thresholds[k]].join('|')))+
 pg('四個等級不累加','沒有控制任何地點得 0 分。控制至少一地即在場。支配須控制地點較多、戰場較多，且至少控制一個一般格。全面控制須掌握所有有效戰場，且控制地點較多。')+
 pg('每個控制的有效 ★ 再加 1','未達支配也有戰場加分。控制地點只算紅藍各自控制的格，不算並列或只在場的影響力。華東全控只有在 L03 結算時才會直接判勝。'),
 task(strip(['華北共','5 ★'],['紅方控制','4 地 · 3 ★'],['藍方控制','3 地 · 1 ★']),'紅方高於藍方且有一個一般格。紅方共得幾分？','3 分|9 分|11 分',1,'符合支配，基本 6 分再加 3 顆星，合計 9。尚未掌握全部 5 個戰場。','查華北的支配分，再加紅方控制的 3 顆星。'),
 task(strip(['紅方','6 ＋ 3'],['藍方','3 ＋ 1']),'同一個華北，計分會使國運如何移動？','向紅方移 5 格|向紅方移 9 格|向藍方移 4 格',0,'紅方 9，藍方 4，差額為 5。可到「試算」親手改變控制與戰場位置。','把兩方分數相減。'));
 lesson('零戰場與事件星號','最後一個實體戰場消失，整區的計分上限就會改變。','L18','37','E17 L18 L03',
 pg('零戰場只計在場','沒有實體 ★ 時，控制至少一地各得在場分。無戰場加分、支配或全控，華東也不能直勝。一般格照常可交戰，仍受時期與停火限制。建立或移入第一個實體 ★ 後恢復一般計分。')+
 pg('兩種只在計分時生效的 ★','E17 駐場且紅方控制南昌，南昌列入華中戰場。L18 駐場且藍方控制台灣、紅方未控制美國外交格，台灣列入華東戰場。同地只計一次，零實體戰場時兩種效果暫停。')+
 pg('實體和計分星號的差別','事件計分星號單獨存在時不能移除或轉移，也不使政變或會戰改變戰場警戒。台灣可開局輪選或透過佈局成為實體戰場，與上海、杭州跨海相鄰。'),
 task(strip(['華東','零實體 ★'],['紅方','控 4 地'],['藍方','控 3 地']),'若現在結算 L03，雙方都在場，誰獲勝？','紅方直接獲勝|各得 3 分，無人直勝',1,'沒有實體 ★，只能算在場。雙方分差為 0，國運不變。','沒有目標不能視為掌握全部目標。'),
 task(strip(['紅方','控 4 地、唯一 ★'],['藍方','控 3 地'],['事件 ★','無']),'紅方在自己控制的南京重建唯一 ★。接著會怎樣？','立刻獲勝|等到結算 L03 時仍全控才直勝',1,'新星號讓全控條件成立，佈局本身不計分。若藍方控制台灣且 L18 生效，紅方還要處理台灣這顆計分星。','成立全控條件與觸發立即勝利是兩個時點。'));
 lesson('留牌、和平與終局','先檢查有沒有提前結束，再進行第七回合總計分。兩種平手用不同方式決勝。','L35','47','L03 C00 L30',
 pg('先處理額外輪和留牌','動員第 8 格或特定事件可多給一次額外行動輪，可打出留牌或選擇保留。第 6 格特權可棄最後一張非計分牌。回合末違規留下計分牌立即敗北，最後行動輪因事件才抽進且已無機會打出的例外。若還能在額外行動輪打出該計分牌，放棄出牌仍算違規。雙方同時違規，網頁版先比國運，平手看外交牌。')+
 pg('提前結束的三條路','國運到一方 20 VP，該方立即勝。後期 L03 結算時全控華東者勝，不一定是出牌方。警戒降到 1 時立即和平，只比當時國運，平手由持 C00 者勝，不再進行四區及外交加分。')+
 pg('仍未判勝才結算第 7 回合','戰功差額入帳後檢查休兵。若尚未結束，依東北、華北、華東、華中計分，仍保留所有佈局。華東按一般分數算。最後 C00 持有者加 1 VP。國運領先者勝，仍平手由紅方勝。'),
 task(strip(['國運','0 VP'],['警戒','2 → 1'],['外交牌','藍方持有']),'第 7 回合休兵觸發和平。誰贏？','藍方立即勝|紅方立即勝|先算四區',0,'和平終局不再結算四區。國運為 0，由持外交牌的藍方直接勝。','警戒 1 優先，和平平手看 C00。'),
 task(strip(['四區已計','紅方＋1'],['警戒','3'],['外交牌','藍方持有']),'另一局正常結算，藍方再獲外交牌 1 VP 後平手。誰勝？','藍方|紅方',1,'這次沒有觸發和平。外交牌已經給分，正常終局仍平手歸紅方。','只有和平終局的平手才直接看持牌者。'));
 lesson('從練習走進第一局','先用入門難度走完一回合。每次出牌前，先決定要改變哪個地點或哪一條軌道。','E07','8','',
 pg('自己下令或輪流操作','選陣營及難度，按「開始 AI 對戰」。選藍方時電腦先行。想同機雙人就選「同機雙人」，依遮牌畫面交接。手牌可左右捲動，若無可用選項，先看當前輪到誰和行動提示。')+
 pg('地圖和戰報','滾輪、雙指或 ＋／− 縮放，拖曳平移。準星定位戰區，眼睛切換檢視。點地點查相鄰，點國運看戰功與動員。從「紀錄」展開一筆出牌，查看事件順序、OP 用途、增援、修正、擲骰和分配損失。')+
 pg('觀戰與快速模擬','AI 對 AI 觀戰可在換邊前查戰報，再按確認。「AI 快速」只改速度。快速模擬則選雙方難度與 1、10、100 局或連續，不必確認換邊。停止時未完局不列入勝率。「對戰資訊」可檢視各模式紀錄。')+
 pg('保留自己的進度','對局自動儲存在目前瀏覽器。換裝置或換檔前，先從選單匯出 JSON，再到新頁面匯入。檔案內含雙方暗牌。教學進度另存，不改正式對局。'),
 task(strip(['最後一輪','AR6'],['手牌','E04、E18'],['額外行動','無']),'你還有一張華中計分牌和一張事件牌。沒有其他效果時，該先怎麼辦？','打出 E04 結算華中|用 E18 進行政變，把 E04 留到下回合',0,'就算計分會失分，違規留牌仍會直接輸掉整局。每回合先安排所有計分牌。'),
 task(strip(['目標','研究對手支援'],['模式','雙方 AI'],['希望','換邊前暫停']),'要逐手看 AI 的決策，該選哪個模式？','快速模擬 100 局|AI 對 AI 觀戰',1,'選「AI 對 AI 觀戰」，在每次換邊前閱讀詳細戰報。要自己試第一局，可關閉教學回到牌桌。','快速模擬會直接跑到判勝。'));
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
const contextIndex=()=>now()?.diplomatic?12:now()?.battleLog!=null?8:now()?.label?.includes('政變')?9:now()?.label?.includes('動員')?10:now()?.label?.includes('計分')?17:now()?.event&&isExpansion(now().event)?15:({
 draft:2,setup:3,headline:4,turn:5,place:6,battle:7,support:7,damage:8,coup:9,extra:19,layout:11,select:14,split:14,merge:14,gain:14,convertPick:14,transfer:14,menu:14
})[now()?.type]??(S.winner?19:20);
function jump(i){
 if(!lessons[i])return;
 currentLesson=i;step=0;solved=false;save();show()
}
function frame(content,tab){
 section=tab;
 const tabs=[['index','目錄'],['lesson','上課'],['practice','演練'],['lab','試算'],['cards','卡牌'],['book','規則書']];
 popup('<div class="tuBar"><b>'+icon('book')+' 互動教學</b><div class="tuTabs">'+list(tabs,([id,label])=>button(id,label,id===tab?'selected':''))+'</div><span>完成 '+done.size+' / '+lessons.length+'</span></div>'+
 '<div class="tuTrack"><i style="width:'+done.size/lessons.length*100+'%"></i></div><div class="tuBody" tabindex="-1">'+content+'</div>','tuDialog');
 D.setAttribute('aria-label','中國之命運互動教學');
 D.querySelector('.tuBody').focus({preventScroll:true})
}
const here=()=>live&&lobby.hidden?button('go:'+contextIndex(),'目前步驟 · '+lessons[contextIndex()].title,'tuTag'):'';
function catalog(){
 frame('<div class="tuHeading"><h2>課程目錄</h2><div>'+btn('guide','實戰攻略','tuTag')+' '+here()+'</div></div><input type="search" id="tuSearch" placeholder="搜尋規則，例如　鐵路、支配、停火" aria-label="搜尋課程"><div id="tuContents"></div><p class="tuMuted">勾號代表完成本課全部練習。點選任一課可重練，或按「上課」繼續。</p>','index');
 D.querySelector('#tuSearch').value=query;filterLessons()
}
function filterLessons(){
 const q=query.trim().toLowerCase();
 D.querySelector('#tuContents').innerHTML=list(groups,(title,g)=>{
  const items=list(lessons,(l,i)=>groupFor(i)===g&&[l.title,l.lead,l.body.replace(/<[^>]*>/g,''),...l.cards,...l.tasks.map(t=>t.prompt+t.why+t.hint)].join(' ').toLowerCase().includes(q)?
    button('go:'+i,'<span>'+num(i)+'</span>'+l.title+(done.has(i)?'<b aria-label="完成">✓</b>':''),i===currentLesson?'tuNow':''):'');
  return items?'<section><h3>'+title+'</h3>'+items+'</section>':''
 })||'<p>沒有符合的課程。可試著縮短關鍵字，或到「卡牌」查詢牌號。</p>'
}
function show(){
 const i=currentLesson,l=lessons[i],g=groupFor(i);
 const refs=([0,7,8].includes(i)?button('practice','親手演練徐州會戰','tuTag'):'')+list([...l.pages],p=>button('page:'+p,'規則第 '+p+' 頁','tuTag'))+list(l.cards,id=>button('face:'+id,id+' '+cardName(id),'tuTag'));
 frame('<div class="tuHero" style="background-image:linear-gradient(90deg,#102331 12%,#102331 45%,#10233122),url('+art(l.cover)+')"><div><small>'+groups[g]+'　／　'+num(i)+' · '+lessons.length+'</small><h2>'+l.title+'</h2><p>'+l.lead+'</p></div></div>'+
  '<div class="tuColumns"><div class="tuNotes">'+l.body+'<div class="tuRefs">'+refs+'</div></div>'+
  '<div class="tuDrill" id="tuDrill"></div></div>'+
  '<div class="tuFoot">'+(i?button('go:'+(i-1),'上一課'):button('index','全部課程'))+here()+(i<lessons.length-1?button('go:'+(i+1),'下一課 · '+lessons[i+1].title):button('finish','查看進度'))+'</div>','lesson');
 drill()
}
function drill(){
 const t=currentTask(),last=step===lessons[currentLesson].tasks.length-1;
 D.querySelector('#tuDrill').innerHTML='<div class="tuDrillTop"><b>情境練習　'+(step+1)+' / '+lessons[currentLesson].tasks.length+'</b>'+button('reset','重練本課')+'</div>'+t.view+
 '<h3 tabindex="-1">'+t.prompt+'</h3><div class="tuChoices">'+list(t.choices,(label,i)=>'<button data-tu="pick:'+i+'" '+(solved?'disabled':'')+' class="'+(solved&&i===t.right?'tuCorrect':'')+'"><b>'+('ABC'[i])+'</b>'+label+'</button>')+'</div>'+
 '<div class="tuReply" role="status">'+(solved?'<b>答對了　</b>'+t.why:'')+'</div>'+
 (solved?button('next',last?(currentLesson===lessons.length-1?'查看進度':'進入下一課'):'下一步','tuPrimary'):'')+
 ([8,9,17,18].includes(currentLesson)?button('try:'+({8:'battle',9:'coup'}[currentLesson]||'score'),'換一組數字試算','tuTry'):'')
}
function pick(i){
 if(solved)return;
 const t=currentTask(),box=D.querySelector('#tuDrill');
 if(i!==t.right){
  box.querySelectorAll('.tuChoices button').forEach((b,k)=>b.classList.toggle('tuWrong',i===k));
  box.querySelector('.tuReply').innerHTML='<b>再試一次　</b>'+t.hint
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
 frame('<div class="tuEnd"><div>'+badge(R)+badge(B)+'</div><h2>'+(left<0?'已完成全部課程':'已完成 '+done.size+' / '+lessons.length+' 課')+'</h2><p>'+(left<0?'開局先看計分牌，行動前確認警戒。回到牌桌後仍可從「規則」隨時查閱教學。':'可以繼續未完成的練習。關閉教學不會改變對局。')+'</p>'+
 (left<0?'':button('go:'+left,'繼續第 '+num(left)+' 課','tuPrimary'))+btn('close',live&&lobby.hidden?'返回本局':'返回選局畫面','tuPrimary')+button('index','查看目錄','tuTry')+'</div>','lesson')
}
function cards(){
 frame('<div class="tuHeading"><h2>卡牌查閱</h2>'+button('lesson','返回課程','tuTag')+'</div><input type="search" id="tuCards" aria-label="搜尋牌名或編號" placeholder="輸入牌名或編號，例如　華東、E37"><div class="tuRow">'+list(['','C','E','M','L'],(v,k)=>button('set:'+v,['全部 128','外交','前期','中期','後期'][k],v===cardSet?'selected':''))+'</div><div id="tuResults"></div>','cards');
 D.querySelector('#tuCards').value=cardQuery;filterCards()
}
function filterCards(){
 const ids=Object.keys(CARDS).filter(id=>id.startsWith(cardSet)&&(id+cardName(id)).toLowerCase().includes(cardQuery.trim().toLowerCase()));
 D.querySelector('#tuResults').innerHTML=list(ids,id=>button('face:'+id,'<small>'+id+'　'+color[CARDS[id].col]+(scoring(id)?'':' · '+CARDS[id].ops+' OP')+'</small><b>'+cardName(id)+'</b>'))||'<p>這個範圍查無卡牌。請改選「全部 128」或更換關鍵字。</p>'
}
let returnScroll=0;
function reference(type,k){
 if(section==='lesson'||D.querySelector('#tuResults')){returnView=section;returnScroll=D.querySelector('.tuBody').scrollTop}
 const back=button('back',returnView==='cards'?'返回查詢':'返回課程','tuTag');
 const book=type==='page';
 const controls=book?list(range(1,8),n=>button('page:'+n,n,n===+k?'selected':'')):'';
 const c=CARDS[k],text=book?bookNote(k)+'點擊頁面可切換放大。':scoring(k)?'依當前戰場計分。僅最後行動輪因事件抽入且已無合法出牌機會時，才可留至下回合。':k==='C00'?'另持，不占手牌。使用後背面交給對手。':
  (c.col==='W'?'雙方都能選事件或 OP。':c.col==='Y'?'受降前由未出牌者處理事件，受降後只用 OP。':'己方可選事件或 OP。對手用 OP 時通常強制發動事件，動員可壓制。')+(c.stay?'事件發動後駐場。':c.once?'事件發動後移出遊戲。':'');
 frame('<div class="tuRow">'+back+controls+'</div><p class="tuMuted">'+text+'</p><div class="tuRef">'+(book?'<button data-tu="zoom" aria-label="切換規則書頁面大小"><img alt="規則書第 '+k+' 頁" src="'+path('rules/p-'+k+'.jpg')+'"></button>':printed(k))+'</div>',book?'book':'cards')
}
const demos={battle:'聯合會戰',coup:'政變',score:'戰區計分'};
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
 frame('<div class="tuHeading"><h2>規則試算</h2>'+button('lesson','返回課程','tuTag')+'</div><div class="tuRow">'+list(Object.keys(demos),k=>button('try:'+k,demos[k],topic===k?'selected':''))+'</div>'+
 (s?'<p>點地名輪換紅方控制、藍方控制、無人控制。點星號切換戰場，觀察哪一方取得支配。此處不套用駐場事件。</p><div class="tuRow" id="tuZones"></div><div id="tuArea"></div>':
 '<p>'+(b?'輸入已包含支援與協防的點數，調整擲骰和事件修正。':'以前期或後期紅方對藍方發動政變為例。中期禁止國共互相政變。可改變單顆點數、OP 或擲骰，比較成敗。')+' 試算假設地點可交戰，未套用特殊保護。</p><div class="tuInputs">'+
 input(b?'進攻點數':'紅方點數','A',b?6:2,1,b?126:6)+input('攻方 d10','X',b?6:4,0,9)+input('攻方修正','M',0,-3,10)+
 input(b?'防守點數':'藍方點數','D',b?8:3,1,b?180:6)+input('守方 d10','Y',4,0,9)+input('守方修正','N',0,0,10)+
 (b?check('攻方在同格','local',false)+check('黃白防守','neutral',false):input('使用 OP','op',1,0,6))+check('實體戰場 ★','star',true)+input('原警戒','alert',b?4:2,2,5)+'</div>')+
 '<div id="tuCalc" aria-live="polite"></div>'+button('lab','還原範例','tuTry'),'lab');
 calc()
}
function calc(){
 const val=id=>+D.querySelector('#tu'+id).value,yes=id=>D.querySelector('#tu'+id).checked;
 if(topic==='score'){
  const nodes=area(zDemo);
  D.querySelector('#tuZones').innerHTML=list(zones,(z,k)=>button('zone:'+k,z,k===zDemo?'selected':''));
  D.querySelector('#tuArea').innerHTML=list(nodes,i=>'<div class="tuOwn'+(owners[i]||'')+'">'+button('owner:'+i,name(i)+' · '+(owners[i]?color[owners[i]]:'無'))+button('star:'+i,starsDemo.has(i)?'★':'☆')+'</div>');
  const total=nodes.filter(i=>starsDemo.has(i)).length;
  const count=(p,star)=>nodes.filter(i=>owners[i]===p&&(!star||starsDemo.has(i))).length;
  const one=p=>{
   const n=count(p,false),s=count(p,true),r=regionRank(n,s,count(other(p),false),count(other(p),true),total);
   return {points:(thresholds[zDemo][r-1]||0)+s,rank:r,text:color[p]+'控 '+n+' 地 '+s+' ★ · '+['未在場','在場','支配','全面控制'][r]}
  };
  const r=one(R),b=one(B),diff=r.points-b.points;
  D.querySelector('#tuCalc').innerHTML=strip([r.text,r.points+' 分'],[b.text,b.points+' 分'],['差額',diff?(diff>0?'紅':'藍')+' ＋'+Math.abs(diff):'平手'])+
    (!total?'零戰場，只計在場。':total+' 個實體戰場。'+(zDemo===2&&(r.rank===3||b.rank===3)?'此刻結算 L03，'+(r.rank===3?'紅':'藍')+'方立即勝利。':'雙方各取最高等級，再加控制的戰場數。'));
  return
 }
 const b=topic==='battle',op=b?0:val('op'),A=Math.max(0,val('A')+val('X')+val('M')+op),Dfn=Math.max(1,val('D')+val('Y')+val('N'));
 let delta=0,what;
 if(b){
  const tier=A>=3*Dfn?2:A>=2*Dfn?1:Dfn>=3*A?-2:Dfn>=2*A?-1:0,major=A>=10&&Dfn>=10;
  what=['守方達三倍。'+(yes('local')?(yes('neutral')?'移除同格攻方。':'收編同格攻方。'):'外援應扣 '+Math.max(2,Dfn-2*A)+' 點。'),'守方達兩倍。進攻方應扣 '+Math.max(1,Dfn-2*A)+' 點。','血戰，各扣 '+(major?2:1)+' 點。','攻方達兩倍。目標守軍應扣 '+Math.max(1,A-2*Dfn)+' 點。','攻方達三倍。收編目標守軍。'][tier+2]+(tier>0?'攻方戰功＋1。':tier<0&&!yes('neutral')?'守方戰功＋1。':'無戰功。');
  delta=major||yes('star')&&tier!==0?1:0
 }else{
  what=A>Dfn?'政變成功。藍 '+val('D')+' 原位轉為紅 '+val('D')+'。':(A===Dfn?'平手算失敗。':'政變失敗。')+'移除發動的紅 '+val('A')+'（非停戰區無額外懲罰；停戰區 ★ 失敗對手 +1 VP）。';
  delta=yes('star')?(A>Dfn?-1:0):0
 }
 const level=Math.min(5,val('alert')+delta);
 D.querySelector('#tuCalc').innerHTML=strip(['攻方總和',A],['守方總和',Dfn],['警戒',val('alert')+' → '+level])+what+(level===1?'立即依國運判定和平勝負。':'')
}
// Guided example from rulebook p.5, fixed dice. This is a separate miniature board.
let practice;
function rehearse(cmd='start'){
 if(cmd==='start'||!practice)practice={phase:0,aid:[],loss:0,tianjin:4,jinan:2,xuzhou:3};
 const a=practice;
 let hint='';
 if(cmd==='card'&&a.phase===0)a.phase++;
 if(cmd==='battle'&&a.phase===1)a.phase++;
 if(cmd==='event')hint='E35 的事件是拆分。這次要用它的 2 OP 發動「聯合會戰」。';
 if(cmd==='place')hint='放置影響力能改變當地點數。要調動外援作戰，請選「聯合會戰」。';
 if(cmd==='roll'&&a.phase===3){
  if(a.aid.length!==2)hint='先調齊兩處支援。濟南沒有被藍方控制，北面的天津可以穿過濟南。';
  else a.phase++
 }
 if(cmd==='assign'&&a.phase===4)a.phase++;
 if(cmd==='reselect'&&a.phase===3){a.phase=2;a.aid=[]}
 const i=Number(cmd);
 if(i){
  if(a.phase===2){
   if(i===23)a.phase++;
   else hint='本次任務是攻擊徐州的藍 3。請點選標有 ★ 的徐州。'
  }else if(a.phase===3){
   if(i===13)hint='北平由藍方控制，紅 3 被鎖在當地，不能向外支援。';
   else if(i===23)hint='徐州是目標。試著點選紅方可以支援的天津和濟南。';
   else a.aid=a.aid.includes(i)?a.aid.filter(j=>j!==i):[...a.aid,i]
  }else if(a.phase===5){
   const k=i===14?'tianjin':i===20?'jinan':null;
   if(!k||!a[k])hint='只可扣除天津或濟南仍在場的紅方參戰影響力。';
   else{a[k]--;a.loss++;if(a.loss===2)a.phase++}
  }else if(a.phase===6){
   if(i===23){a.xuzhou--;if(a.xuzhou===1)a.phase++}
   else hint='守方傷亡只能由目標格承受。濟南的藍 5 雖協防，仍不會受傷。'
  }
 }
 const choice=(cmd,label,cls='')=>button('do:'+cmd,label,cls);
 const instructions=[
  '先出一張牌。點選白星 E35，準備用它的 2 OP。',
  '選擇出牌方式。這次要調集兩處支援，發動一次會戰。',
  '指定目標。點選鐵路線上的徐州，攻擊當地藍方。',
  '點選兩個紅方支援地點，再按「擲骰會戰」。重按可撤回。',
  '攻守都達 10，卻沒有人達到兩倍。雙方各扣 2 點，警戒已在上限 5，無戰功。',
  '分配攻方傷亡。每按一次紅方參戰地點扣 1 點，尚須扣 '+(2-a.loss)+' 點。',
  '換藍方分配守方傷亡。每按一次目標格扣 1 點，尚須扣 '+(a.xuzhou-1)+' 點。',
  '會戰結束。檢查支援地點是否因扣損而改變控制。'
 ];
 const node=(j,label,units)=>{
  const enabled=[2,3,5,6].includes(a.phase);
  const mark=j===23&&a.phase>=3?'目標':a.aid.includes(j)?'已支援':'';
  return '<button '+(enabled?'data-tu="do:'+j+'"':'disabled')+' class="'+(mark?'tuChosen':'')+'">'+site(label,...units)+'<small>'+(mark||'鐵路')+'</small></button>'
 };
 const base=(a.aid.includes(14)?4:0)+(a.aid.includes(20)?2:0);
 const controls=[
  choice('card',chip('E35'),'tuPlay'),
  choice('event','發動事件')+choice('place','放置影響力')+choice('battle','聯合會戰'),
  '',
  choice('reselect','重選目標')+choice('roll','擲骰會戰','tuPrimary'),
  choice('assign','分配傷亡','tuPrimary'),
  '','',
  choice('start','再試一次')+button('try:battle','換一組數字試算')+button('go:8','查閱會戰結果')
 ];
 const board=node(13,'13　北平',['B6','B1','R3'])+node(14,'14　天津',['R'+a.tianjin])+node(20,'20　濟南',a.jinan?['R'+a.jinan,'B5']:['B5'])+node(23,'23　★ 徐州',['B'+a.xuzhou]);
 frame('<div class="tuHeading"><h2>徐州會戰演練</h2>'+button('lesson','返回課程','tuTag')+'</div><p class="tuMuted">第 5 回合　·　警戒 5　·　無事件修正　·　固定擲骰，不影響對局</p>'+
  '<div class="tuMission" role="status"><b>第 '+(a.phase+1)+' / 8 步</b>　'+instructions[a.phase]+'</div>'+
  '<div class="tuRail">'+board+'</div>'+
  (a.phase>=4?strip(['紅方 · 基礎＋d10','6 ＋ 6 ＝ 12'],['藍方 · 基礎＋d10','8 ＋ 4 ＝ 12']):a.phase===3?strip(['支援處數',a.aid.length+' / 2'],['紅方基礎',base],['藍方基礎','3 ＋ 5']):'')+
  (a.phase===7?pg('本次戰報','天津、濟南增援徐州，藍方由濟南協防。12 比 12，雙方各扣 2 點。天津紅 4 → '+a.tianjin+'，濟南紅 2 → '+a.jinan+'，徐州藍 3 → 1。'+(a.jinan?'濟南仍有紅藍各一顆，無人控制，紅方仍可沿線通車。':'濟南的紅方影響力已清空，改由藍方控制，天津往徐州的紅方鐵路遠援被截斷。')):'')+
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
