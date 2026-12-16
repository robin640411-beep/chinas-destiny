'use strict';
// 每個事件展開為可存檔的步驟。@ 會替換為玩家所選地點，used 為本次實際配點清單。
const attr=(p,k,v)=>step('attr',p,{k,v});
const ownAt=(p,a=land)=>a.filter(i=>has(i,p)), controlled=(p,a=land)=>a.filter(i=>control(i)===p);
const NE=area(0),N=area(1),E=area(2),C=area(3),south=[...E,...C],north=[...NE,...N],mid=[...N,...E];
const ordinary=land.filter(i=>!star(i)),rural=ordinary.filter(i=>!rail(i)&&i!==30);
const nonY='RBW',cities=[13,14,26,27,37];
const handMenu=(p,label,ids,fn,more=[])=>menu(p,label,ids.map(id=>opt(cardName(id),fn(id),null,id)).concat(more));
const demand=(p,min,yes,no=null)=>handMenu(p,'棄掉一張 '+min+' Ops 以上手牌',S.hand[p].filter(k=>!scoring(k)&&effective(p,k)>=min),id=>[step('discard',p,{id}),...yes],no?[opt('不棄牌',no)]:[]);
const many=(p,a,c,n=1)=>a.map(i=>put(p,i,c,n));
const losses=(p,a,c,n)=>a.map(i=>damage(p,[i],c,n));
const convert=(p,sites,c,to=p,n=1,optional=false)=>T('convertPick',p,{sites,c,to,n,optional});
const bonus=(p,sites,n=1)=>step('bonus',p,{sites,n});
const moveChoice=(p,id)=>step('moveChoice',p,{id});
function effects(id,p,source,head){
 const q=other(p),r=S.round;
 const add=(a,n=1,c=p,extra={})=>gain(p,c,a,1,{amount:n,...extra}), drop=(a,n=1,c=p,times=1,optional=false)=>gain(p,c,a,times,{amount:n,newDie:true,distinct:true,optional});
 const spread=(a,n,c=p,extra={})=>gain(p,c,a,n,extra), each=(a,times,n=1,optional=true,c=p)=>gain(p,c,a,times,{amount:n,distinct:true,optional});
 const take=(a,n,c=nonY,times=1,optional=false)=>select(p,'選擇移除兵力的地點',a.filter(i=>dice(i).some(d=>match(d,c))),[damage(p,['@'],c,n)],times,optional);
 const at=(a,steps,times=1,optional=false)=>select(p,cardName(id),a,steps,times,optional);
 const war=(sites,limit,extra={})=>battle(p,sites,limit,id,{ignore:true,...extra}),op=(k,extra={})=>step(k,p,extra);
 const intel=(n=2)=>msg(p,'檢視'+faction(q)+'手牌','僅供'+faction(p)+'檢視。',{private:true,cards:shuffle(S.hand[q]).slice(0,n)});
 const mission=(a,ops=2,extra={})=>coup(p,a,ops,{ignore:true,...extra});
 const major=menu.bind(null,p,cardName(id));
 const rally=(a,n,min=2,maxCount=0)=>at(a.filter(i=>canAdd(i,p)),[put(p,'@',p,n),split(p,['@'],1,{min,...(maxCount?{maxCount}:{})})]);
 const block=(withBattle=false)=>menu(p,'指定封鎖戰區',zones.map((z,v)=>opt(z+'戰區',[op('block',{v,withBattle})])));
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
 case 'E24':return [...many(p,[21,20],Y),major([opt('移除濟南至多 2 點',[damage(p,[20],nonY,2)]),opt('中斷津浦鐵路北段',[op('cut',{edges:['14-20','20-23']})])])];
 case 'E25':changeAt(6,'移除白骰與黃骰',()=>{S.board[6]=dice(6).filter(d=>!'WY'.includes(d.c))});return [put(p,6,Y,4,true),put(p,6,Y,1,true),drop(NE,2,Y,3)];
 case 'E26':return [major([opt('強攻上海',[demand(B,2,[points(B,1)],[damage(B,[27],B,2),put(p,27,Y,2)])]),opt('轉兵華北',[put(p,14,Y,2)])]),control(30)===Y&&put(p,29,Y,1)];
 case 'E27':return [put(p,10,Y,2),take([8,13,14],2)];
 case 'E28':return [at(N.filter(i=>i!==19&&link(i,Y)&&canAdd(i,Y)),[put(p,'@',Y,2),attr(p,'lock','@')])];
 case 'E29':return p===B?(ownAt(W,north).length?[convert(p,north,W),points(B,1)]:[]):[add([19,31],2),attr(p,'noWhite',true)];
 case 'E30':return p===R?[demand(B,3,[],[...many(p,[18,31,33],W,2),op('clear',{sites:[33,20,32],c:B})])]:[take(land,2,W,2),put(B,33,B,3)];
 case 'E31':return [damage(p,[30],Y,2),put(p,30,p,1,true),points(p,1)];
 case 'E32':cancel('E10','E27');return [...(p===B?[convert(B,[31],W)]:[put(p,19,R,3),split(p,[19])]),op('setAlert',{n:3}),points(p,1)];
 case 'E33':r.penalty[q]=(r.penalty[q]||0)+1;note(faction(q)+'本回合的行動點數累計減少 '+r.penalty[q]+' Ops。');return [];
 case 'E34':return [handMenu(p,'取消事件並使用點數',S.hand[p].filter(k=>[q,Y].includes(CARDS[k].col)),k=>[step('discard',p,{id:k}),moveChoice(p,k)])];
 case 'E35':return [split(p,land,2)];
 case 'E36':return [merge(p,land,'RBYW',2,{optional:true})];
 case 'M01':return [damage(p,[13],nonY,2),damage(p,[14],nonY,2),op('yellow',{i:13}),op('yellow',{i:14}),at([12,16],[damage(p,['@'],nonY,2),put(p,'@',Y,2)]),op('setAlert',{n:5})];
 case 'M02':return [...[27,26].flatMap(i=>[damage(p,[i],nonY,3),op('yellow',{i,extra:true})]),major([opt('增援蚌埠或杭州',[add([25,29],2,Y)]),opt('藍方失去 1 VP',[points(B,-1)])])];
 case 'M03':cancel('E09');return [add(ownAt(Y,mid).filter(rail),2,Y)];
 case 'M04':return [has(30,Y)&&op('yellow',{i:30}),take([26,27,29,37,38],2,nonY,2),control(30)===Y&&add([26,27,29,37,38],2,Y)];
 case 'M05':return [damage(p,[18],'BW',3),put(p,18,Y,3),add([11,16,32],2,Y)];
 case 'M06':return [...many(p,[20,23],Y,2),take([23,25],2)];
 case 'M07':return [major([opt('直取武漢',[damage(p,[37],nonY,3),put(p,37,Y,3)]),opt('江南迂迴',[...losses(p,[38,36],nonY,1),put(p,38,Y,3)])])];
 case 'M08':{let a=ownAt(Y).filter(i=>i>=10&&i!==30&&(has(i,B)||has(i,W)));return [a.length?convert(p,a,'BW',Y):drop(ownAt(Y),2,Y)]}
 case 'M09':return [add(N.filter(rail),2,Y)];
 case 'M10':return [take(mid.filter(i=>!star(i)&&near[i].some(j=>has(j,Y))),2,nonY,2)];
 case 'M11':{let a=[33,32,39];return [...losses(p,a,'BW',2),each(a,2,3,false,Y),op('lost',{sites:controlled(B,a)})]}
 case 'M12':return [major(sides.map(k=>opt('指定'+faction(k),[step('bomb',k)])))];
 case 'M13':return [major([...(ownAt(Y).length?[opt('制裁日偽巨頭',[take(land,2,Y),points(p,1)])]:[]),opt('特務策反',[mission(land,2,{safe:true})])])];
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
 case 'M27':return [put(p,19,R,2),handMenu(p,'是否更換手牌？',S.hand[p].filter(k=>!scoring(k)),k=>[op('discard',{id:k}),op('draw')],[opt('保留')])];
 case 'M28':return [spread([24,22,28],3,R,{after:[op('ifSplit',{sites:'used',i:24})]}),war(E.filter(i=>!star(i)),2,{vs:[B,Y],optional:true})];
 case 'M30':return [at(ownAt(R,rural),[put(p,'@',R,2),split(R,['@'],1,{min:3}),attr(p,'trench','@')])];
 case 'M31':cancel('E10','E27');return sides.map(k=>gain(k,k,ownAt(k),1));
 case 'M32':return S.merit[p]>S.merit[q]?[points(p,S.merit[p]>=2?3:1)]:[];
 case 'M33':{let best=Math.max(...S.hand[q].map(k=>CARDS[k].ops));return [handMenu(q,'交出點數最高的手牌',S.hand[q].filter(k=>CARDS[k].ops===best&&best>=0),k=>[op('exchange',{id:k})])]}
 case 'M34':{let mine=S.diplomat===p;S.ready=mine;S.diplomat=p;note(faction(p)+(mine?'持有外交牌，翻至正面。':'取得外交牌，背面朝上。'));return mine?[points(p,2)]:[]}
 case 'M35':return [...losses(p,[34],R,2),...losses(p,[34],B,2),...losses(p,[34],W,2),...losses(p,[34],Y,2)];
 case 'M36':return has(40,p)||controlled(p,[19,31,37]).length?[put(p,40,p,1),take([...N,...C],2,Y),op('merit',{n:1})]:[];
 case 'M37':return [at(ownAt(W),[op('revolt',{i:'@'})])];
 case 'M38':return [major([opt('中斷一段鐵路',[menu(p,'選擇路段',tracks.filter(e=>!cut(e)).map(e=>opt(e.split('-').map(Number).map(name).join(' — '),[op('cut',{edges:[e]})])))]),opt('戰地休整',[at(ownAt(p).filter(i=>!foe(i,p)),[put(p,'@',p,1),merge(p,['@'],p,1,{optional:true})])])])];
 case 'L05':{
  let peek=intel();return [peek,handMenu(B,'指定下輪僅能使用點數的牌',peek.cards.filter(k=>CARDS[k].col===R),k=>[op('force',{id:k})],[opt('不指定')]),take(ownAt(B),1,R)]
 }
 case 'L06':return [rally([26,27,37,30].filter(i=>control(i)!==R),2,4)];
 case 'L07':return count(40,R)>=2?[put(p,8,B,2)]:[put(p,6,B,2,true),put(p,4,B,2,true)];
 case 'L08':return [put(p,41,B,1),each(projection[41].filter(i=>control(i)!==R),2),bonus(p,[41])];
 case 'L10':return ownAt(B,[31,18]).length?[add(ownAt(B,[31,18]),2),war([19],2,{mod:2,local:true})]:[];
 case 'L11':return [add([30,29],2),points(B,1)];
 case 'L12':r.extra[B]=true;note(faction(B)+'取得本回合額外行動輪。');return [each([13,14,21,26,27].filter(i=>control(i)!==R),3)];
 case 'L13':return [spread([8,6,5],3,p,{after:[split(p,'used')]}),major([opt('東北會戰',[war(NE,3)]),opt('東北政變',[mission(NE,1)]),opt('結束事件')])];
 case 'L14':return [alarm(-1,2),block(true)];
 case 'L15':return [add([26,27,37],2)];
 case 'L16':return [spread([11,12,13,14],3),convert(B,[11,12,13,14],W,B,1,true)];
 case 'L17':if(af('L36')){cancel('L36');vp(R,2)}return [op('setAlert',{n:5}),each(land.filter(i=>rail(i)&&control(i)!==R),4),war(land,3)];
 case 'L18':return [put(p,30,B,3),split(p,[30]),damage(p,[30],R,1,{optional:true})];
 case 'L19':return [put(p,41,B,2),split(p,[41]),each(ownAt(B),2,2)];
 case 'L20':r.open=true;note('藍方本回合公開手牌，由紅方指定棄牌。');return [intel(99),handMenu(p,'指定棄牌',S.hand[B].filter(k=>!scoring(k)),k=>[step('discard',B,{id:k})])];
 case 'L21':return [at(land.filter(i=>room(i)&&near[i].some(j=>control(j)===R)&&(has(i,W)||count(i,B)===1&&power(i,B)<=2)),[put(p,'@',R,1),op('infiltrate',{i:'@',ops:2,target:'WB'})])];
 case 'L22':return has(40,R)?[gain(p,p,[1,2,3,7],3,{amount:2,distinct:true,after:[op('ifSplit',{sites:'used',i:2})]})]:[];
 case 'L23':return [at(controlled(B,cities),[damage(p,['@'],B,1),merge(p,['@'],B,1,{max:5})],2,true)];
 case 'L24':return has(22,R)?[take(E,3,B),add([22,20],2),points(R,1),op('merit',{n:1})]:[];
 case 'L25':return [damage(p,[30],B,2),put(p,30,R,2,true),mission([30],0,{optional:true})];
 case 'L26':return [each(ownAt(R,NE),2),war(NE,2)];
 case 'L27':return [each(controlled(R,ordinary),2)];
 case 'L28':return [points(B,-1),block()];
 case 'L29':return [put(R,36,R,3),split(R,[36])];
 case 'L30':r.extra[R]=true;note(faction(R)+'取得本回合額外行動輪。');return [each(ownAt(R,mid),3)];
 case 'L31':return control(12)===R&&control(14)===R?[convert(R,[13],'BW',R,2,true),points(R,1)]:[each(N,2,1,false),war(N,3)];
 case 'L32':return [spread(NE,2),war([8,6],4,{mod:2})];
 case 'L33':return [spread(south,3),war([23,25,33],2,{allNear:true})];
 case 'L34':cancel('L15');return [spread(south,2),war([26,27,37,29],4,{mod:2})];
 case 'L35':return [points(q,5),op('peace')];
 case 'L36':note('雙十協定：紅、藍雙方各得 1 VP（相互抵銷）。','score');return [alarm(-1,2)];
 case 'L37':{let v=controlled(p,dip).length;return v?[points(p,v*2)]:[add(dip,2)]}
 case 'L38':return [each(land.filter(i=>!control(i)),3),S.alert<=3&&points(p,2)];
 case 'L39':return p===R?[each(land.filter(i=>rail(i)&&count(i,B)===1&&power(i,B)<=2),2,1,true,R),points(B,-1)]:[demand(p,2,[add([26,13],2),points(p,1)])];
 case 'L40':return [handMenu(p,'從棄牌堆重啟事件',S.discard.filter(k=>!scoring(k)&&k!=='L40'),k=>[op('replay',{id:k})])];
 case 'L41':return [major([opt('地方割據',[drop(unique([...ordinary,18,31,39,20,13]),3,W)]),opt('策反軍閥',[mission(land,2,{target:W,safe:true})])])];
 case 'L42':if(p===B){S.diplomat=B;S.ready=true;note('藍方取得外交牌，可立即使用。');return [put(p,41,B,1)]}return control(26)===R||S.vp>0?[damage(p,[41],B,2),points(p,2)]:[];
 case 'L43':r.cuts=[];cancel('M35');note('解除鐵路中斷。');return [at(controlled(p).filter(rail),[op('railMove',{i:'@'})])];
 case 'L44':return [major([opt('隨機棄掉對手一張牌',[step('random',q)]),opt('合併對手骰子',[merge(p,land,q,1,{max:5})])])];
 case 'L45':return [intel(),mission(land,1,{optional:true})];
 default:throw Error('未登錄 '+id)
 }
}
function cardStep(t){
 let {op,p,i,id,n,c,sites}=t,q=other(p),r=S.round;
 switch(op){
 case 'attr':r[t.k]=t.v;note(t.k==='noWhite'?'西安本回合白骰不參與聯防。':where(t.v)+(t.k==='lock'?'本回合禁止放點。':'本回合藍方攻擊修正 −2。'));break;
 case 'block':
  if(!r.noPlace[q].includes(t.v))r.noPlace[q].push(t.v);
  if(t.withBattle&&!r.noBattle[q].includes(t.v))r.noBattle[q].push(t.v);
  note(faction(q)+'本回合在'+zones[t.v]+(t.withBattle?'禁止主動會戰與點數增兵。':'禁止點數增兵。'));break;
 case 'clear':for(let j of sites)changeAt(j,'撤除'+color[c]+'骰',()=>{S.board[j]=dice(j).filter(d=>d.c!==c)});break;
 case 'bonus':if(controlled(p,sites).length===sites.length)vp(p,n,'控制'+sites.map(name).join('、')+'，');else note('未完全控制'+sites.map(name).join('、')+'，未獲加分。');break;
 case 'merit':merit(p,n);break;
 case 'cut':r.cuts.push(...t.edges);note('本回合中斷鐵路 '+t.edges.map(e=>e.split('-').map(Number).map(name).join('－')).join('、')+'。');break;
 case 'setAlert':alertBy(n-S.alert);break;
 case 'peace':win(leader(),'劃江而治');break;
 case 'draw':{const size=S.hand[p].length;draw(p);if(S.hand[p].length>size)note(faction(p)+'補抽 1 張手牌。');if(S.ar>=maxAR())r.seen.push(S.hand[p].at(-1));break}
 case 'force':S.force[q]=id;note(faction(q)+'下輪須使用指定手牌的點數。');break;
 case 'ifSplit':if(sites.includes(i))next(split(p,[i],1,t.maxCount?{maxCount:t.maxCount}:{}));break;
 case 'lost':if(sites.some(j=>control(j)!==B))vp(B,-1);break;
 case 'nearLoss':next(damage(p,[i,...near[i]],Y,2));break;
 case 'from':next(battle(p,id==='M21'?[i,...near[i]]:near[i],2,id,{origin:i,local:id==='M21',mod:2,optional:id==='M21',ignore:true}));break;
 case 'warlord':{let a=roll();note(where(i)+' 削藩，d10 擲出 '+a+'，目標 ≥ 4。'+(a>=4?'收編白骰。':'白骰減少 1 點。'),'roll');next(msg(p,'削藩判定',a>=4?'收編一顆白骰。':'白骰減少 1 點。',{rolls:[[p,a]]}),a>=4?convert(p,[i],W):damage(p,[i],W,1));break}
 case 'yellow':{let d=of(i,Y)[0];if(d){changeAt(i,'日軍補足至 4 點',()=>{d.n=Math.max(d.n,4)},'place');if(t.extra)next(put(p,i,Y,1))}else next(put(p,i,Y,4));break}
 case 'infiltrate':next(coup(p,[i],t.ops,{safe:t.safe,target:t.target||'BYW',forced:of(i,p).at(-1)?.uid,optional:t.safe,ignore:true}));break;
 case 'march':{
  let list=n<6?south.flatMap(j=>of(j,R).map(d=>opt(name(j)+' · 紅'+d.n+' 移出 1 點',[step('reduce',R,{i:j,uid:d.uid}),step('march',R,{n:n+1})],j))):[];
  list.push(opt('移防 '+n+' 點',n?[gain(R,R,[19,...near[19].filter(j=>control(j)!==B)],n),split(R,[19])]:[]));next(menu(p,'長征 · 已移出 '+n+'／6 點',list));break
 }
 case 'bomb':{
  let a=controlled(p),best=Math.max(...a.map(j=>power(j,p)));
  next(menu(p,'選擇轟炸損失',[...(S.hand[p].length?[opt('隨機棄一張牌',[step('random',p)])]:[]),...a.filter(j=>power(j,p)===best).map(j=>opt(name(j)+' 扣除 2 點',[damage(p,[j],p,2)],j))]));break
 }
 case 'random':{let k=shuffle(S.hand[p])[0];if(!k)break;
  if(scoring(k)){removeCard(S.hand[p],k);next(playEvent(p,k))}else discard(p,k);break
 }
 case 'exchange':removeCard(S.hand[q],id);S.hand[q].push('M33');S.force[q]='M33';note(faction(q)+'交出最高點數的手牌，並取得 M33。');
  next([p,W].includes(CARDS[id].col)?playEvent(p,id):[moveChoice(p,id),step('spent',p,{id})]);break;
 case 'moveChoice':{
  let a=legalModes(p,id).filter(m=>m!=='event'&&!(t.afterEvent&&CARDS[id].col!==Y&&m==='mobil'));if(!a.length)a=['pass'];
  next(menu(p,'使用《'+cardName(id)+'》點數',a.map(m=>opt(modeNames[m],[move(p,id,m)]))));break
 }
 case 'replay':removeCard(S.discard,id);next(playEvent(p,id));break;
 case 'revolt':{
  let a=near[i].filter(j=>has(j,Y));
  next(menu(p,'軍閥起義',[opt('白骰增兵並會戰',[put(p,i,W,2),battle(p,a,0,'M37',{origin:i,vs:[Y],ignore:true})]),...(has(i,p)?[opt('發動政變',[coup(p,[i],1,{target:W,ignore:true})])]:[])]));break
 }
 case 'railMove':{
  let a=railReach(i,p);next(menu(p,'鐵路機動',[opt('沿線調動最多 3 點',[step('relocate',p,{i,sites:a,n:3,used:[]})]),opt('鐵路沿線會戰',[battle(p,land.filter(j=>rail(j)&&railReach(j,p).includes(i)),2,'L43',{origin:i,ignore:true})])]));break
 }
 case 'relocate':{
  let a=sites.filter(j=>canAdd(j,p)&&(t.used.length<2||t.used.includes(j)));
  let list=a.flatMap(j=>of(i,p).map(d=>opt('從 '+d.n+' 點骰移 1 點至'+name(j),[step('reduce',p,{i,uid:d.uid}),put(p,j,p,1),n>1&&{...t,n:n-1,used:unique([...t.used,j])}],j)));
  if(list.length)next(menu(p,'鐵路調動',list.concat(opt('結束調動'))));break
 }
 default:throw Error(op)
 }
}
const modeNames={place:'放點增兵',battle:'聯合會戰',coup:'政變',mobil:'政經動員',event:'發動事件',dplace:'外交放點',dcoup:'外交政變',pass:'放棄無法使用的點數'};
