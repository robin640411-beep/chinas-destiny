'use strict';
// 每个事件展开为可存档的步骤。@ 会替换为玩家所选地点，used 为本次实际配点清单。
const attr=(p,k,v)=>step('attr',p,{k,v});
const ownAt=(p,a=land)=>a.filter(i=>has(i,p)), controlled=(p,a=land)=>a.filter(i=>control(i)===p);
const NE=area(0),N=area(1),E=area(2),C=area(3),south=[...E,...C],north=[...NE,...N],mid=[...N,...E];
const nonY='RBW',cities=[13,14,26,27,37];
const handMenu=(p,label,ids,fn,more=[])=>menu(p,label,ids.map(id=>opt(cardName(id),fn(id),null,id)).concat(more));
const demand=(p,min,yes,no=null)=>handMenu(p,'弃掉一张 '+min+' Ops 以上手牌',S.hand[p].filter(k=>!scoring(k)&&effective(p,k)>=min),id=>[step('discard',p,{id}),...yes],no?[opt('不弃牌',no)]:[]);
const many=(p,a,c,n=1)=>a.map(i=>put(p,i,c,n));
const losses=(p,a,c,n)=>a.map(i=>damage(p,[i],c,n));
const convert=(p,sites,c,to=p,n=1,optional=false)=>T('convertPick',p,{sites,c,to,n,optional});
const bonus=(p,sites,n=1)=>step('bonus',p,{sites,n});
const moveChoice=(p,id)=>step('moveChoice',p,{id});
function effects(id,p,source,head){
 if(isExpansion(id))return expansionEffects(id,p,source);
 const ordinary=land.filter(i=>!star(i)),rural=ordinary.filter(i=>!rail(i)&&i!==30);
 const q=other(p),r=S.round;
 const add=(a,n=1,c=p,extra={})=>gain(p,c,a,1,{amount:n,...extra}), drop=(a,n=1,c=p,times=1,optional=false)=>gain(p,c,a,times,{amount:n,newDie:true,distinct:true,optional});
 const spread=(a,n,c=p,extra={})=>gain(p,c,a,n,extra), each=(a,times,n=1,optional=true,c=p)=>gain(p,c,a,times,{amount:n,distinct:true,optional});
 const take=(a,n,c=nonY,times=1,optional=false)=>select(p,'选择移除影响力的地点',a.filter(i=>dice(i).some(d=>match(d,c))),[damage(p,['@'],c,n)],times,optional);
 const at=(a,steps,times=1,optional=false)=>select(p,cardName(id),a,steps,times,optional);
 const war=(sites,limit,extra={})=>battle(p,sites,limit,id,{ignore:true,...extra}),op=(k,extra={})=>step(k,p,extra);
 const intel=(n=2)=>msg(p,'检视'+faction(q)+'手牌','仅供'+faction(p)+'检视。',{private:true,cards:shuffle(S.hand[q]).slice(0,n)});
 const mission=(a,ops=2,extra={})=>coup(p,a,ops,{ignore:true,...extra});
 const major=menu.bind(null,p,cardName(id));
 const rally=(a,n,min=2,maxCount=0)=>at(a.filter(i=>canAdd(i,p)),[put(p,'@',p,n),split(p,['@'],1,{min,...(maxCount?{maxCount}:{})})]);
 const block=(withBattle=false)=>menu(p,'指定封锁战区',zones.map((z,v)=>opt(z+'战区',[op('block',{v,withBattle})])));
 switch(id){
 case 'E05':return [take(ownAt(B),1,R,3,true),alarm(1)];
 case 'E06':return [spread([26,37,25],3),bonus(B,[26,37])];
 case 'E07':return [add(ownAt(B).filter(rail),2),war([20,23,33,13],3)];
 case 'E08':return control(27)===B?[points(B,1),spread([26,27,29,41],3)]:[];
 case 'E09':return [add(ownAt(B,[26,...near[38]]),2)];
 case 'E10':return [];
 case 'E11':return [at(ownAt(W).filter(i=>[...near[i],...railReach(i,B)].some(j=>control(j)===B)),[op('warlord',{i:'@'})])];
 case 'E12':return [merge(B,south,R,2,{after:true,optional:true})];
 case 'E13':return !head&&source===R?[points(B,1)]:[];
 case 'E14':case 'M22':return [intel(id==='E14'?99:2),at(land.filter(i=>(id==='E14'||i!==30)&&room(i)&&(has(i,B)||id==='M22'&&has(i,Y))),[put(p,'@',R,2),op('infiltrate',{i:'@',ops:2,safe:true})])];
 case 'E15':return [spread([38,36,39,28],3,R,{after:[op('ifSplit',{sites:'used',i:38,maxCount:1})]})];
 case 'E16':return [rally([38,...rural],3,4,1)];
 case 'E17':return [put(p,38,R,2)];
 case 'E18':return [add(ownAt(R))];
 case 'E19':cancel('E10','E17');return [op('march',{n:0}),points(R,1)];
 case 'E20':return [war(land.filter(i=>rural.includes(i)||has(i,R)&&near[i].some(j=>rural.includes(j))),0,{allNear:true,local:true})];
 case 'E21':return [at(ownAt(R,ordinary).filter(room),[put(p,'@',R,1),split(R,['@'])],2,true)];
 case 'E22':return [drop([13,14,27,37],1,R,2),af('E27')&&points(R,1)];
 case 'E23':return [damage(p,[6],W,1),put(p,6,Y,1),drop([4,8],1,Y)];
 case 'E24':return [...many(p,[21,20],Y),major([opt('移除济南至多 2 点',[damage(p,[20],nonY,2)]),opt('中断津浦铁路北段',[op('cut',{edges:['14-20','20-23']})])])];
 case 'E25':changeAt(6,'移除白骰与黄骰',()=>{S.board[6]=dice(6).filter(d=>!'WY'.includes(d.c))});return [put(p,6,Y,4,true),put(p,6,Y,1,true),drop(NE,2,Y,3)];
 case 'E26':return [major([opt('强攻上海',[demand(B,2,[points(B,1)],[damage(B,[27],B,2),put(p,27,Y,2)])]),opt('转兵华北',[put(p,14,Y,2)])]),control(30)===Y&&put(p,29,Y,1)];
 case 'E27':return [put(p,10,Y,2),take([8,13,14],2)];
 case 'E28':return [at(N.filter(i=>i!==19&&link(i,Y)&&canAdd(i,Y)),[put(p,'@',Y,2),attr(p,'lock','@')])];
 case 'E29':return p===B?(ownAt(W,north).length?[convert(p,north,W),points(B,1)]:[]):[add([19,31],2),attr(p,'noWhite',true)];
 case 'E30':return p===R?[demand(B,3,[],[...many(p,[18,31,33],W,2),op('clear',{sites:[33,20,32],c:B})])]:[take(land,2,W,2),put(B,33,B,3)];
 case 'E31':return [damage(p,[30],Y,2),put(p,30,p,1,true),points(p,1)];
 case 'E32':cancel('E10','E27');return [...(p===B?[convert(B,[31],W)]:[put(p,19,R,3),split(p,[19])]),op('setAlert',{n:3}),points(p,1)];
 case 'E33':r.penalty[q]=(r.penalty[q]||0)+1;note(faction(q)+'本回合的行动点数累计减少 '+r.penalty[q]+' Ops。');return [];
 case 'E34':return [handMenu(p,'取消事件并使用点数',S.hand[p].filter(k=>[q,Y].includes(CARDS[k].col)),k=>[step('discard',p,{id:k}),moveChoice(p,k)])];
 case 'E35':return [split(p,land,2)];
 case 'E36':return [merge(p,land,'RBYW',2,{optional:true})];
 case 'M01':return [damage(p,[13],nonY,2),damage(p,[14],nonY,2),op('yellow',{i:13}),op('yellow',{i:14}),at([12,16],[damage(p,['@'],nonY,2),put(p,'@',Y,2)]),op('setAlert',{n:5})];
 case 'M02':return [...[27,26].flatMap(i=>[damage(p,[i],nonY,3),op('yellow',{i,extra:true})]),major([opt('增援蚌埠或杭州',[add([25,29],2,Y)]),opt('蓝方失去 1 VP',[points(B,-1)])])];
 case 'M03':cancel('E09');return [add(ownAt(Y,mid).filter(rail),2,Y)];
 case 'M04':return [has(30,Y)&&op('yellow',{i:30}),take([26,27,29,37,38],2,nonY,2),control(30)===Y&&add([26,27,29,37,38],2,Y)];
 case 'M05':return [damage(p,[18],'BW',3),put(p,18,Y,3),add([11,16,32],2,Y)];
 case 'M06':return [...many(p,[20,23],Y,2),take([23,25],2)];
 case 'M07':return [major([opt('直取武汉',[damage(p,[37],nonY,3),put(p,37,Y,3)]),opt('江南迂回',[...losses(p,[38,36],nonY,1),put(p,38,Y,3)])])];
 case 'M08':{let a=ownAt(Y).filter(i=>i>=10&&i!==30&&(has(i,B)||has(i,W)));return [a.length?convert(p,a,'BW',Y):drop(ownAt(Y),2,Y)]}
 case 'M09':return [add(N.filter(rail),2,Y)];
 case 'M10':return [take(mid.filter(i=>!star(i)&&near[i].some(j=>has(j,Y))),2,nonY,2)];
 case 'M11':{let a=[33,32,39];return [...losses(p,a,'BW',2),each(a,2,3,false,Y),op('lost',{sites:controlled(B,a)})]}
 case 'M12':return [major(sides.map(k=>opt('指定'+faction(k),[step('bomb',k)])))];
 case 'M13':{const hasCoup=coupPairs({p,sites:land,ignore:true}).length>0;return [major([...(ownAt(Y).length?[opt('制裁日伪巨头',[take(land,2,Y),points(p,1)])]:[]),...(hasCoup||!ownAt(Y).length?[opt('特务策反',[mission(land,2,{safe:true})])]:[])])]}
 case 'M14':return [add(land.filter(i=>link(i,Y)),2),S.merit.B&&points(B,1)];
 case 'M15':return [add(south),war(land,3,{vs:[Y]})];
 case 'M16':return [put(p,41,B,1)];
 case 'M17':return [put(p,41,B,1),points(B,S.diplomat===B?2:1)];
 case 'M18':cancel('M31');return [at(south.filter(i=>!star(i)&&has(i,R)),[damage(B,['@'],R,3),put(B,'@',B,2)]),alarm(1)];
 case 'M19':case 'M29':return [];
 case 'M20':cancel('M29');return [spread([41,...land.filter(i=>control(i)!==R)],4,B,{maxSites:3,after:[split(B,'used',1,{min:4})]})];
 case 'M21':case 'L09':return [at((id==='M21'?[39,37,35]:ownAt(B,E)).filter(i=>canAdd(i,B)),[put(p,'@',B,id==='M21'?2:1),op('from',{i:'@',id})])];
 case 'M23':return [at([15,18],[put(p,'@',R,2),op('nearLoss',{i:'@'})]),op('merit',{n:1}),points(p,1)];
 case 'M24':cancel('M09');return [take(N,1,Y,3,true),...many(p,[15,17],R),op('merit',{n:2}),op('cut',{edges:tracks.filter(e=>e.split('-').some(k=>zone(+k)===1))})];
 case 'M25':return [add(ordinary)];
 case 'M26':cancel('M19');return [put(p,19,R,3),split(p,[19]),bonus(R,[19])];
 case 'M27':return [put(p,19,R,2),handMenu(p,'是否更换手牌？',S.hand[p].filter(k=>!scoring(k)),k=>[op('discard',{id:k}),op('draw')],[opt('保留')])];
 case 'M28':return [spread([24,22,28],3,R,{after:[op('ifSplit',{sites:'used',i:24})]}),war(E.filter(i=>!star(i)),2,{vs:[B,Y],optional:true})];
 case 'M30':return [at(ownAt(R,rural),[put(p,'@',R,2),split(R,['@'],1,{min:3}),attr(p,'trench','@')])];
 case 'M31':cancel('E10','E27');return [gain(p,p,ownAt(p),2),gain(q,q,ownAt(q),1),points(p,1)];
 case 'M32':return S.merit[p]>S.merit[q]?[points(p,S.merit[p]>=2?3:1)]:[];
 case 'M33':{let best=Math.max(...S.hand[q].map(k=>CARDS[k].ops));return [handMenu(q,'交出点数最高的手牌',S.hand[q].filter(k=>CARDS[k].ops===best&&best>=0),k=>[op('exchange',{id:k})])]}
 case 'M34':{let mine=S.diplomat===p;S.ready=mine;S.diplomat=p;note(faction(p)+(mine?'持有外交牌，翻至正面。':'取得外交牌，背面朝上。'));return mine?[points(p,2)]:[]}
 case 'M35':return [...losses(p,[34],R,2),...losses(p,[34],B,2),...losses(p,[34],W,2),...losses(p,[34],Y,2)];
 case 'M36':return has(40,p)||controlled(p,[19,31,37]).length?[put(p,40,p,1),take([...N,...C],2,Y),op('merit',{n:1})]:[];
 case 'M37':return [at(land.filter(i=>has(i,W)||canAdd(i,W)&&pool(W)>0&&near[i].some(j=>has(j,Y))),[op('revolt',{i:'@'})])];
 case 'M38':return [major([opt('中断一段铁路',[menu(p,'选择路段',tracks.filter(e=>!cut(e)).map(e=>opt(e.split('-').map(Number).map(name).join(' — '),[op('cut',{edges:[e]})])))]),opt('战地休整',[at(ownAt(p).filter(i=>!foe(i,p)),[put(p,'@',p,1),merge(p,['@'],p,1,{optional:true})])])])];
 case 'L05':{
  let peek=intel();return [peek,handMenu(B,'指定下轮仅能使用点数的牌',peek.cards.filter(k=>CARDS[k].col===R),k=>[op('force',{id:k})],[opt('不指定')]),take(ownAt(B),1,R)]
 }
 case 'L06':return [rally([26,27,37,30].filter(i=>control(i)!==R),2,4)];
 case 'L07':return count(40,R)>=2?[put(p,8,B,2)]:[put(p,6,B,2,true),put(p,4,B,2,true)];
 case 'L08':return [put(p,41,B,1),each(projection[41].filter(i=>control(i)!==R),2),bonus(p,[41,26])];
 case 'L10':return ownAt(B,[31,18]).length?[add(ownAt(B,[31,18]),2),war([19],2,{mod:2,local:true})]:[];
 case 'L11':return [spread([27,29,30],3,B,{after:[split(B,'used')]})];
 case 'L12':r.extra[B]=true;note(faction(B)+'取得本回合额外行动轮。');return [each([13,14,21,26,27].filter(i=>control(i)!==R),3)];
 case 'L13':return [spread([8,6,5],3,p,{after:[split(p,'used')]}),major([opt('东北会战',[war(NE,3)]),opt('东北政变',[mission(NE,1)]),opt('结束事件')])];
 case 'L14':return [alarm(-1,2),block(true)];
 case 'L15':return [add([26,27,37],2)];
 case 'L16':return [spread([11,12,13,14],3),convert(B,[11,12,13,14],W,B,1,true)];
 case 'L17':if(af('L36')){cancel('L36');vp(R,2)}return [op('setAlert',{n:5}),each(land.filter(i=>rail(i)&&control(i)!==R),4),war(land,3)];
 case 'L18':return [put(p,30,B,3),split(p,[30]),damage(p,[30],R,1,{optional:true})];
 case 'L19':return [put(p,41,B,2),split(p,[41]),each(ownAt(B),2,2)];
 case 'L20':r.open=true;note('蓝方本回合公开手牌，由红方指定弃牌。');return [intel(99),handMenu(p,'指定弃牌',S.hand[B].filter(k=>!scoring(k)),k=>[step('discard',B,{id:k})])];
 case 'L21':return [at(land.filter(i=>room(i)&&near[i].some(j=>control(j)===R)&&(has(i,W)||count(i,B)===1&&power(i,B)<=2)),[put(p,'@',R,1),op('infiltrate',{i:'@',ops:2,target:'WB'})])];
 case 'L22':return has(40,R)?[gain(p,p,[1,2,3,7],3,{amount:2,distinct:true,after:[op('ifSplit',{sites:'used',i:2})]})]:[];
 case 'L23':return [at(controlled(B,cities),[damage(p,['@'],B,1),merge(p,['@'],B,1,{max:5})],2,true)];
 case 'L24':return has(22,R)?[take(E,3,B),add([22,20],2),points(R,1),op('merit',{n:1})]:[];
 case 'L25':return [damage(p,[30],B,2),put(p,30,R,2,true),mission([30],0,{optional:true})];
 case 'L26':return [each(ownAt(R,NE),2),war(NE,2)];
 case 'L27':return [each(controlled(R,ordinary),2)];
 case 'L28':return [points(B,-1),block()];
 case 'L29':return [put(R,36,R,3),split(R,[36])];
 case 'L30':r.extra[R]=true;note(faction(R)+'取得本回合额外行动轮。');return [each(ownAt(R,mid),3)];
 case 'L31':return control(12)===R&&control(14)===R?[convert(R,[13],'BW',R,2,true),points(R,1)]:[each(N,2,1,false),war(N,3)];
 case 'L32':return [spread(NE,2),war([8,6],4,{mod:2})];
 case 'L33':return [spread(south,3),war([23,25,33],2,{allNear:true})];
 case 'L34':cancel('L15');return [spread(south,2),war([26,27,37,29],4,{mod:2})];
 case 'L35':return [points(q,5),op('peace')];
 case 'L36':note('双十协定：红、蓝双方各得 1 VP（相互抵销）。','score');return [alarm(-1,2)];
 case 'L37':{let v=controlled(p,dip).length;return v?[points(p,v*2)]:[add(dip,2)]}
 case 'L38':return [each(land.filter(i=>!control(i)),3),S.alert<=3&&points(p,2)];
 case 'L39':return p===R?[each(land.filter(i=>rail(i)&&count(i,B)===1&&power(i,B)<=2),2,1,true,R),points(B,-1)]:[demand(p,2,[add([26,13],2),points(p,1)])];
 case 'L40':return [handMenu(p,'从弃牌堆重启事件',S.discard.filter(k=>!scoring(k)&&k!=='L40'),k=>[op('replay',{id:k})])];
 case 'L41':return [major([opt('地方割据',[drop(unique([...ordinary,18,31,39,20,13]),3,W)]),...(p===R&&coupPairs({p,sites:land,target:W,ignore:true}).length?[opt('策反军阀',[mission(land,2,{target:W,safe:true})])]:[])])];
 case 'L42':if(p===B){S.diplomat=B;S.ready=true;note('蓝方取得外交牌，可立即使用。');return [put(p,41,B,1)]}return control(26)===R||S.vp>0?[damage(p,[41],B,2),points(p,2)]:[];
 case 'L43':r.cuts=[];S.brokenRails=[];cancel('M35');note('解除所有铁路中断与永久破坏。');return [at(controlled(p).filter(rail),[op('railMove',{i:'@'})])];
 case 'L44':return [major([opt('随机弃掉对手一张牌',[step('random',q)]),opt('合并对手骰子',[merge(p,land,q,1,{max:5})])])];
 case 'L45':return [intel(),mission(land,1,{optional:true})];
 default:throw Error('未登录 '+id)
 }
}
function cardStep(t){
 let {op,p,i,id,n,c,sites}=t,q=other(p),r=S.round;
 switch(op){
 case 'starEvent':return resolveStarEvent(t);
 case 'cardField':return eventField(t);
 case 'attr':r[t.k]=t.v;note(t.k==='noWhite'?'西安本回合白骰不参与联防。':where(t.v)+(t.k==='lock'?'本回合禁止放置／增加影响力。':'本回合蓝方攻击修正 −2。'));break;
 case 'block':
  if(!r.noPlace[q].includes(t.v))r.noPlace[q].push(t.v);
  if(t.withBattle&&!r.noBattle[q].includes(t.v))r.noBattle[q].push(t.v);
  note(faction(q)+'本回合在'+zones[t.v]+(t.withBattle?'禁止主动会战与点数放置影响力。':'禁止点数放置影响力。'));break;
 case 'clear':for(let j of sites)changeAt(j,'撤除'+color[c]+'骰',()=>{S.board[j]=dice(j).filter(d=>d.c!==c)});break;
 case 'bonus':if(controlled(p,sites).length===sites.length)vp(p,n,'控制'+sites.map(name).join('、')+'，');else note('未完全控制'+sites.map(name).join('、')+'，未获加分。');break;
 case 'merit':merit(p,n);break;
 case 'cut':r.cuts.push(...t.edges);note('本回合中断铁路 '+t.edges.map(e=>e.split('-').map(Number).map(name).join('－')).join('、')+'。');break;
 case 'setAlert':alertBy(n-S.alert);break;
 case 'peace':win(leader(),'划江而治');break;
 case 'draw':{
  const size=S.hand[p].length;draw(p);
  if(S.hand[p].length>size){
   note(faction(p)+'补抽 1 张手牌。');
   const card=S.hand[p].at(-1);
   if(S.ar>=maxAR()&&scoring(card))r.seen.push(card)
  }
  break
 }
 case 'force':S.force[q]=id;note(faction(q)+'下轮须使用指定手牌的点数。');break;
 case 'ifSplit':if(sites.includes(i))next(split(p,[i],1,t.maxCount?{maxCount:t.maxCount}:{}));break;
 case 'lost':if(sites.some(j=>control(j)!==B))vp(B,-1);break;
 case 'nearLoss':next(damage(p,[i,...near[i]],Y,2));break;
 case 'from':next(battle(p,id==='M21'?[i,...near[i]]:near[i],2,id,{origin:i,local:id==='M21',mod:2,optional:id==='M21',ignore:true}));break;
 case 'warlord':{let a=roll();note(where(i)+' 削藩，d10 掷出 '+a+'，目标 ≥ 4。'+(a>=4?'收编白骰。':'白骰减少 1 点。'),'roll');next(msg(p,'削藩判定',a>=4?'收编一颗白骰。':'白骰减少 1 点。',{rolls:[[p,a]]}),a>=4?convert(p,[i],W):damage(p,[i],W,1));break}
 case 'yellow':{let d=of(i,Y)[0];if(d){changeAt(i,'日军补足至 4 点',()=>{d.n=Math.max(d.n,4)},'place');if(t.extra)next(put(p,i,Y,1))}else next(put(p,i,Y,4));break}
 case 'infiltrate':next(coup(p,[i],t.ops,{safe:t.safe,target:t.target||'BYW',forced:of(i,p).at(-1)?.uid,optional:t.safe,ignore:true}));break;
 case 'march':{
  let list=n<6?south.flatMap(j=>of(j,R).map(d=>opt(name(j)+' · 红'+d.n+' 移出 1 点',[step('reduce',R,{i:j,uid:d.uid}),step('march',R,{n:n+1})],j))):[];
  list.push(opt('移防 '+n+' 点',n?[gain(R,R,[19,...near[19].filter(j=>control(j)!==B)],n),split(R,[19])]:[]));next(menu(p,'长征 · 已移出 '+n+'／6 点',list));break
 }
 case 'bomb':{
  let a=controlled(p),best=Math.max(...a.map(j=>power(j,p)));
  next(menu(p,'选择轰炸损失',[...(S.hand[p].length?[opt('随机弃一张牌',[step('random',p)])]:[]),...a.filter(j=>power(j,p)===best).map(j=>opt(name(j)+' 扣除 2 点',[damage(p,[j],p,2)],j))]));break
 }
 case 'random':{let k=shuffle(S.hand[p])[0];if(!k)break;
  if(scoring(k)){removeCard(S.hand[p],k);next(playEvent(p,k))}else discard(p,k);break
 }
 case 'exchange':removeCard(S.hand[q],id);S.hand[q].push('M33');S.force[q]='M33';note(faction(q)+'交出最高点数的手牌，并取得 M33。');
  next([p,W].includes(CARDS[id].col)?playEvent(p,id):[moveChoice(p,id),step('spent',p,{id})]);break;
 case 'moveChoice':{
  let a=legalModes(p,id).filter(m=>m!=='event'&&!(t.afterEvent&&CARDS[id].col!==Y&&m==='mobil'));if(!a.length)a=['pass'];
  next(menu(p,'使用《'+cardName(id)+'》点数',a.map(m=>opt(modeLabel(m,p),[move(p,id,m)]))));break
 }
 case 'replay':removeCard(S.discard,id);next(playEvent(p,id));break;
 case 'revolt':{
  let a=near[i].filter(j=>has(j,Y));
  next(menu(p,'军阀起义',[
   ...(a.length||has(i,W)?[opt('白骰起义会战',[put(p,i,W,2),battle(p,a,1,'M37',{origin:i,vs:[Y],mod:2,local:true,ignore:true})])]:[]),
   ...(p===R&&has(i,R)&&has(i,W)?[opt('安全政变（2 OP）',[coup(p,[i],2,{target:W,safe:true,ignore:true})])]:[])
  ]));break
 }
 case 'railMove':{
  let a=railReach(i,p);next(menu(p,'铁路机动',[opt('沿线调动最多 3 点',[step('relocate',p,{i,sites:a,n:3,used:[]})]),opt('铁路沿线会战',[battle(p,land.filter(j=>rail(j)&&railReach(j,p).includes(i)),2,'L43',{origin:i,ignore:true})])]));break
 }
 case 'relocate':{
  let a=sites.filter(j=>canAdd(j,p)&&(t.used.length<2||t.used.includes(j)));
  let list=a.flatMap(j=>of(i,p).map(d=>opt('从 '+d.n+' 点骰移 1 点至'+name(j),[step('reduce',p,{i,uid:d.uid}),put(p,j,p,1),n>1&&{...t,n:n-1,used:unique([...t.used,j])}],j)));
  if(list.length)next(menu(p,'铁路调动',list.concat(opt('结束调动'))));break
 }
 default:throw Error(op)
 }
}
const modeNames={establish:'建立战场 · 3 OP',revoke:'移除战场 · 2 OP',shiftField:'战略转移 · 4 OP',breakRail:'破坏铁路 · 2 OP／段',repairRail:'修复铁路 · 2 OP／段',place:'放置影响力',battle:'联合会战',coup:'政变',mobil:'政经动员',event:'发动事件',dplace:'外交影响力',dcoup:'外交政变',pass:'放弃无法使用的点数'};

// 战略布局扩充。事件变更同样受封锁和驻场保护。
const expansionIds=['E37','E38','M39','M40','M41','L46','L47','L48'];
const isExpansion=id=>expansionIds.includes(id);
const starStep=(id,p,stage,more={})=>step('starEvent',p,{id,stage,...more});
const starEdit=(id,p,i,on,from)=>step('cardField',p,{event:id,i,on,...(from?{from}:{})});
const openField=i=>!star(i)&&!blockedField(i);
const removable=(p,i)=>star(i)&&!protectedField(i,p);
const disputed=i=>!control(i)||has(i,R)&&has(i,B);
const expansionSites=(id,p)=>land.filter(i=>{
 switch(id){
  case 'E37':return rail(i)&&openField(i)&&has(i,B);
  case 'E38':return i!==30&&!rail(i)&&!star(i)&&link(i,R)&&canAdd(i,R);
  case 'M40':return zone(i)>=2&&star(i)&&link(i,Y);
  case 'L46':return has(i,B)&&(star(i)||!blockedField(i));
  case 'L48':return removable(p,i)&&disputed(i);
  default:return false
 }
});
const eventDestinations=c=>land.filter(i=>has(i,c)&&openField(i));
const eventSources=(c,id)=>land.filter(i=>has(i,c)&&star(i)&&(c===Y||!protectedField(i,c))&&(id!=='E38'||rail(i)));
// 事件结算与 AI 预览共用条件。农村的控制权由增援、拆骰后的骰数决定。
const railOrigins=i=>area(zone(i)).filter(j=>!rail(j)&&star(j));
const ruralRemovals=(i,owner=control)=>{
 const here=area(zone(i));
 return here.filter(j=>!rail(j)&&owner(j)===R).length>=2?here.filter(j=>rail(j)&&removable(R,j)):[]
};
const japanReinforcements=()=>NE.filter(i=>has(i,Y)&&canAdd(i,Y));
const reopenSites=(p,z)=>fieldCount(z)<=2?area(z).filter(i=>openField(i)&&has(i,p)):[];
function validEventEdit(f,state){
 const {event:id,i,p,on,from}=f;
 if(on===state.has(i)||from!==undefined&&(!on||from===i||!state.has(from)))return false;
 switch(id){
  case 'E37':return p===B&&on&&rail(i)&&(from?!rail(from)&&zone(i)===zone(from):!area(zone(i)).some(j=>!rail(j)&&state.has(j)));
  case 'E38':return p===R&&(on?!!from&&rail(from)&&!rail(i)&&i!==30:rail(i));
  case 'M39':return i===27&&on&&!from;
  case 'M40':return !on&&zone(i)>=2;
  case 'M41':return !!from;
  case 'L46':return p===B&&on&&!from;
  case 'L47':return p===R&&!!from;
  case 'L48':return !from&&(!on||area(zone(i)).filter(j=>state.has(j)).length<=2);
  default:return false
 }
}
function eventField(f){
 const {event:id,p,i,on,from}=f,z=zone(i);
 const state=new Set(land.filter(star));
 if(!validEventEdit(f,state)||on&&blockedField(i)||id!=='M41'&&protectedField(from||i,p)){
  note(id+' 战场变更条件已不成立。','layout');return
 }
 const changes=unique(from?[zone(from),z]:[z]).map(k=>({k,n:fieldCount(k),a:stats(k)}));
 S.round.layout.push({p,i,on,event:id,...(from?{from}:{})});track('edit',S.round.layout.at(-1));
 const verb=from?'将'+where(from)+'的战场移至'+where(i):'在'+where(i)+(on?'建立':'移除')+'实体战场';
 note(id+'《'+cardName(id)+'》'+verb+'，不消耗 OP。','layout',{p,site:i,...(from?{from}:{})});
 for(const {k,n,a} of changes){
  const b=stats(k),total=fieldCount(k);
  note(zones[k]+'战场 '+n+' → '+total+' 格。'+(!total?'本区只计在场。':!n?'恢复一般计分。':'')+
   '试算　红 '+a.R.pts+' → '+b.R.pts+'、蓝 '+a.B.pts+' → '+b.B.pts+'，不立即计分。','layout',{p,site:zone(i)===k?i:from})
 }
 if(id==='M40'&&fieldCount(z)<=2){
  S.round.fieldBlocks=unique([...(S.round.fieldBlocks||[]),z]);
  note('M40　'+zones[z]+'只剩 '+fieldCount(z)+' 个实体战场，本回合双方均不得在该区建立或移入战场。','layout')
 }
}
function expansionEffects(id,p,source){
 const pick=(label,sites,steps)=>select(p,id+' · '+label,sites,steps);
 const later=(stage,args)=>starStep(id,p,stage,args);
 const edit=(i,on,from)=>starEdit(id,p,i,on,from);
 switch(id){
  case 'E37':return [pick('选择有蓝骰的铁路一般格',expansionSites(id,p),[put(p,'@',B,2),later('rail',{i:'@'})])];
  case 'E38':return [pick('选择非铁路一般格增援',expansionSites(id,p),[put(p,'@',R,2),split(R,['@'],1,{min:3,maxCount:1,event:id}),later('rural',{i:'@'})])];
  case 'M39':return [edit(27,true),later('shanghai')];
  case 'M40':return [pick('选择华东或华中有黄骰或与黄骰相邻的战场',expansionSites(id,p),[
   edit('@',false),damage(p,['@'],nonY,2,{optional:true,event:id,label:'移除最多 2 点非黄骰'}),put(p,'@',Y,2)])];
  case 'M41':return [pick('东北黄骰增援 2 点',japanReinforcements(),[{...put(p,'@',Y,2),event:id}]),
   later('shift',{c:Y}),later('checkJapan',{source})];
  case 'L46':return [pick('蓝骰一般格立星，战场增援 2 点',expansionSites(id,p),[later('sweep',{i:'@'})]),later('sweepLoss')];
  case 'L47':return [later('shift',{c:R})];
  case 'L48':return [later('mediate')];
 }
}
function resolveStarEvent(t){
 const {id,p,i,c,stage,source,from,z}=t;
 const edit=(j,on,origin)=>starEdit(id,p,j,on,origin);
 const later=(kind,args)=>starStep(id,p,kind,args);
 const chooseSite=(label,sites,steps)=>select(p,id+' · '+label,sites,steps);
 const list=(label,choices,text='')=>menu(p,id+' · '+label,choices,text);
 switch(stage){
  case 'rail':{
   const rural=railOrigins(i);
   next(rural.length?chooseSite('移出同区非铁路战场至'+name(i),rural,[edit(i,true,'@')]):edit(i,true));break
  }
  case 'rural':{
   const moves=blockedField(i)?[]:eventSources(R,id).map(j=>opt('转移　'+name(j)+' 至'+name(i),[edit(i,true,j)],j));
   for(const j of ruralRemovals(i))moves.push(opt('移除　'+name(j)+'战场',[edit(j,false)],j));
   next(list('转移或移除铁路战场',moves));break
  }
  case 'shanghai':{
   const yellow=put(p,27,Y,3,true);
   if(room(27)){next(yellow);break}
   if([R,B,Y].every(k=>has(27,k))){
    const x=roll(),y=roll(),loser=x<y?R:x>y?B:null;
    const text='上海三方同格，红方 d10 掷出 '+x+'，蓝方 d10 掷出 '+y+'。'+(loser?faction(loser)+'移除一颗骰，放入黄 3。':'平手，影响力不变。');
    note(text,'roll');
    next(msg(p,'上海租界',text,{rolls:[[R,x],[B,y]]}),loser&&step('pull',p,{i:27,uid:of(27,loser)[0].uid}),loser&&yellow);
   }else next(list('移除一颗非黄骰并放入黄 3',dice(27).filter(d=>d.c!==Y).map(d=>opt('上海 · 移除'+dieText(d),[step('pull',p,{i:27,uid:d.uid,event:id}),yellow],27))));
   break
  }
  case 'shift':{
   const destinations=eventDestinations(c),sources=eventSources(c,id);
   const moves=destinations.length?sources.map(j=>opt('移出　'+name(j),[later('target',{c,from:j})],j)):[];
   if(c===Y&&moves.length)moves.push(opt('不转移日军战场'));
   next(list('选择有'+color[c]+'骰的移出战场',moves,'移入地也须有'+color[c]+'骰，可同区或跨区。'));break
  }
  case 'target':
   next(chooseSite('从'+name(from)+'移至有'+color[c]+'骰的一般格',eventDestinations(c),[edit('@',true,from),...(c===R?[put(R,'@',R,1)]:[])]));break;
  case 'checkJapan':{
   const n=land.filter(j=>star(j)&&control(j)===Y).length;
   note('关东军特别大演习结算，日军控制 '+n+' 个实体战场。','event');
   if(n>=3)vp(source,-1,'日军控制至少三个战场，出牌者');break
  }
  case 'sweep':next(star(i)?put(B,i,B,2):edit(i,true));break;
  case 'sweepLoss':{
   const sites=controlled(B).filter(j=>star(j)&&has(j,R));
   if(sites.length)next(damage(B,sites,R,1,{label:'蓝方控制战场移除 1 点红骰'}));break
  }
  case 'mediate':{
   const targets=expansionSites(id,p),choices=[];
   for(const k of [0,1,2,3]){
    const a=targets.filter(j=>zone(j)===k);
    if(a.length)choices.push(opt(zones[k]+' · 调处撤星',[later('remove',{z:k})]));
    const b=reopenSites(p,k);
    if(b.length)choices.push(opt(zones[k]+' · 重启焦点',[chooseSite('立星并增援 1 点',b,[edit('@',true),put(p,'@',p,1)])]))
   }
   if(targets.length)choices.push(opt('不移除战场'));
   next(list('选择战区与调处方式',choices,'同区移除一或两个合格战场，共得 1 VP。战场不超过两格时，也可在有己方骰的一般格立星。'));break
  }
  case 'remove':{
   const a=expansionSites(id,p).filter(j=>zone(j)===z);
   if(!a.length)break;
   const job=chooseSite(zones[z]+'调处撤星'+(t.second?' · 第二处可略过':''),a,[edit('@',false)]);
   if(t.second){job.optional=true;next(job)}
   else next(job,later('remove',{z,second:true}),points(p,1));
   break
  }
  default:throw Error(id+' 未知事件阶段');
 }
}
