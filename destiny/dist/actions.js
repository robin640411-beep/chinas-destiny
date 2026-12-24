'use strict';
const mobText=['起點','首達 2 VP，次達 1 VP','每回合可動員兩次','首達 2 VP，次達 0 VP','先看對方頭條','首達 3 VP，次達 1 VP','可棄最後一張非計分牌','首達 4 VP，次達 2 VP','可打出留牌多執行一次行動輪'];
const put=(p,i,c,n,newDie=false)=>step('put',p,{i,c,n,newDie});
const gain=(p,c,sites,n=1,extra={})=>T('gain',p,{c,sites,n,used:[],...extra});
const damage=(p,sites,c,n=1,extra={})=>T('damage',p,{sites,c,n,...extra});
const battle=(p,sites,limit,id='',extra={})=>T('battle',p,{sites,limit,id,...extra});
const coup=(p,sites,ops,extra={})=>T('coup',p,{sites,ops,...extra});
const split=(p,sites,n=1,extra={})=>T('split',p,{sites,n,optional:true,...extra});
const merge=(p,sites,c,n=1,extra={})=>T('merge',p,{sites,c,n,used:[],...extra});
const select=(p,label,sites,steps,n=1,optional=false)=>T('select',p,{label,sites,steps,n,optional});
const substitute=(obj,k,v)=>JSON.parse(JSON.stringify(obj),(_,val)=>val===k?v:val);
const protectedRed=i=>af('M27')&&(i===19||near[19].includes(i));
const dieAt=(i,uid)=>dice(i).find(d=>d.uid===uid);
function lose(i,d,n=1){if(!d)return;d.n-=n;if(d.n<1)S.board[i]=dice(i).filter(v=>v.uid!==d.uid)}
function addPoint(i,c,fresh=false,n=1,uid){
 let d=!fresh&&(uid?dieAt(i,uid):of(i,c).find(d=>d.n<6));
 if(d&&d.n<6){d.n=Math.min(6,d.n+n);return true}
 if(!room(i)||pool(c)<=0)return false;
 dice(i).push({c,n,uid:++S.uid});return true
}
function needPool(t,c,i){
 if(pool(c)>0)return false;
 if(sides.includes(c)){
  const list=all.filter(j=>j!==i).flatMap(j=>of(j,c).map(d=>opt('調用'+name(j)+' '+d.n+' 點骰',[step('pull',c,{i:j,uid:d.uid}),t],j)));
  next(menu(c,'骰池已空，請選一顆收回',list))
 }else note(color[c]+'骰已用盡。');
 return true
}
function railReach(i,p){
 if(!rail(i))return [];
 let visited=new Set([i]);
 for(let a of visited)for(let b of near[a]){
  const e=edge(a,b);
  if(!visited.has(b)&&tracks.includes(e)&&!cut(e)&&!foe(b,p))visited.add(b)
 }
 return [...visited].slice(1)
}
const cut=e=>S.round.cuts.includes(e)||!!S.brokenRails?.includes(e)||af('M35')&&['23-34','33-34'].includes(e);
const railCost={breakRail:2,repairRail:2};
const edgeName=e=>e.split('-').map(Number).map(i=>code(i)+' '+name(i)).join(' — ');
const edgeShort=e=>e.split('-').map(Number).map(name).join('－');
const m35Blocked=e=>af('M35')&&['23-34','33-34'].includes(e);
function railEdges(p,mode,ops){
 if(!railCost[mode]||!Number.isFinite(ops)||ops<railCost[mode]||S.round.stuck[p])return [];
 return tracks.filter(e=>{
  const ends=e.split('-').map(Number);
  if(!ends.some(i=>has(i,p)))return false;
  if(mode==='breakRail')return !cut(e);
  return (!!S.brokenRails?.includes(e)||S.round.cuts.includes(e))&&!m35Blocked(e)
 })
}
function validRails(s){
 return s.brokenRails===undefined||Array.isArray(s.brokenRails)&&s.brokenRails.every(e=>tracks.includes(e))&&new Set(s.brokenRails).size===s.brokenRails.length
}
function placeCost(i,p,diplomatic=false){
 if(diplomatic)return (i===40)===(p===R)&&!foe(i,p)?1:2;
 if(p===R&&af('M25')&&has(i,Y))return 1;
 return foe(i,p)||af('M35')&&i===34||af('E10')&&p===R&&i>=20&&near[i].some(j=>control(j)===B)?2:1
}
function canPlace(t,i){
 if(!canAdd(i,t.p))return false;
 if(t.diplomatic)return i>=40&&placeCost(i,t.p,true)<=t.n;
 if(i>39||(S.round.noPlace?.[t.p]||[]).includes(zone(i))||S.round.lock===i)return false;
 if(!link(i,t.p)&&(land.some(k=>has(k,t.p))||!(t.p===R?[19,38]:[26]).includes(i)))return false;
 return placeCost(i,t.p)<=t.n+(t.bonus?.includes(ally(i))?1:0)
}
const fieldCost={establish:3,revoke:2,shiftField:4};
const layoutCost=(mode,p,s=S)=>mode==='shiftField'&&p===R&&s.active.includes('L47')?3:fieldCost[mode];
const modeLabel=(mode,p)=>mode==='shiftField'?'戰略轉移 · '+layoutCost(mode,p)+' OP':modeNames[mode];
const blockedField=i=>S.round.fieldBlocks?.includes(zone(i))||false;
const protectedField=(i,p)=>p===R&&af('L46')&&control(i)===B&&star(i);
const redTransferBonus=i=>af('L47')&&S.round.layout.some(f=>f.i===i&&f.from&&f.p===R&&f.event!=='M41');
const draftAt=z=>S.fields?.find(f=>zone(f.i)===z);
function draftSites(p){
 if(!S.fields||draftOrder[S.fields.length]!==p)return [];
 return land.filter(i=>!initialStar(i)&&!draftAt(zone(i)))
}
function layoutSites(p,mode,ops,from){
 if(!fieldCost[mode]||!Number.isFinite(ops)||ops<layoutCost(mode,p)||S.round.stuck[p]||S.fields&&S.fields.length<4)return [];
 if(mode==='shiftField'){
  const sources=[],destinations=[];
  for(const i of land)if(has(i,p)){
   if(star(i)){if(!protectedField(i,p))sources.push(i)}
   else if(!blockedField(i))destinations.push(i)
  }
  if(from!==undefined)return sources.includes(from)?destinations:[];
  return destinations.length?sources:[]
 }
 const on=mode==='establish';
 return land.filter(i=>has(i,p)&&star(i)!==on&&(on?!blockedField(i):!protectedField(i,p)))
}
function validFields(s){
 const a=s.fields,edits=s.round?.layout??[],past=s.pastLayouts??[];
 if(!Number.isInteger(s.turn)||s.turn<1||s.turn>7||!Array.isArray(past))return false;
 if(a!==undefined){
  if(!Array.isArray(a)||a.length>4||a.some((f,k)=>!f||f.p!==draftOrder[k]||!land.includes(f.i)||anchors1927.includes(f.i))||new Set(a.map(f=>zone(f.i))).size!==a.length)return false;
  const left=s.q.filter(t=>t.type==='draft');
  if(!s.winner&&(left.length!==4-a.length||left.some((t,k)=>t.p!==draftOrder[a.length+k])))return false
 }
 if(!Array.isArray(edits)||a&&a.length<4&&(past.length||edits.length))return false;
 // 依時間重演變更，核對每次變更前的戰場身分與當回合封鎖狀態。
 const state=new Set(a?[...anchors1927,...a.map(f=>f.i)]:stars);
 let turn=0,locks;
 function replay(f,t){
  if(!f||!Number.isInteger(t)||t<1||t<turn||!sides.includes(f.p)||!land.includes(f.i)||typeof f.on!=='boolean'||state.has(f.i)===f.on)return false;
  if(t!==turn){turn=t;locks=new Set()}
  const event=f.event!==undefined;
  if(event&&(!isExpansion(f.event)||!s.fired?.includes(f.event)||!validEventEdit(f,state)))return false;
  if(f.on&&locks.has(zone(f.i)))return false;
  if(f.from!==undefined){
   if(!f.on||!land.includes(f.from)||f.from===f.i||!state.has(f.from))return false;
   state.delete(f.from)
  }
  if(f.on)state.add(f.i);else state.delete(f.i);
  if(f.event==='M40'&&area(zone(f.i)).filter(i=>state.has(i)).length<=2)locks.add(zone(f.i));
  return true
 }
 for(const f of past)if(!f||f.turn>=s.turn||!replay(f,f.turn))return false;
 for(const f of edits)if(!replay(f,s.turn))return false;
 const locked=turn===s.turn?locks:new Set(),actual=s.round.fieldBlocks||[];
 if(!Array.isArray(actual)||actual.length!==locked.size||[...locked].some(z=>!actual.includes(z)))return false;
 const pending=s.q?.[0];
 if(pending?.type==='layout'&&pending.mode==='shiftField'){
  if(!Number.isFinite(pending.ops)||pending.ops<layoutCost("shiftField",pending.p,s)||!sides.includes(pending.p))return false;
  const own=i=>s.board[i].some(d=>d.c===pending.p);
  const allowed=j=>{
   if(pending.p!==R||!s.active.includes('L46'))return true;
   const n=c=>s.board[j].filter(d=>d.c===c).length;
   return n(B)<=Math.max(n(R),n(W),n(Y))
  };
  return land.some(j=>(pending.from===undefined||pending.from===j)&&state.has(j)&&own(j)&&allowed(j)&&land.some(i=>!state.has(i)&&!locked.has(zone(i))&&own(i)))
 }
 return true
}
function applyField(t,i){
 const {p,mode,ops}=t,z=zone(i),site=zones[z]+'・'+code(i)+' '+name(i);
 if(t.type==='draft'){
  if(!draftSites(p).includes(i))throw Error('戰區已分配');
  S.fields.push({p,i});
  beginReport(faction(p)+'選定開局戰場　'+site,p,'戰場分配');
  note('第 '+S.fields.length+' 枚／共 4 枚。'+zones[z]+'已分配。戰場可於局中花費 OP 調整。','layout',{p,site:i});
  if(S.fields.length===4)note('四區戰場已選定，開始部署影響力。','layout');
  return
 }
 if(!layoutSites(p,mode,ops,t.from).includes(i))throw Error('戰場不可調整');
 if(mode==='shiftField'){
  const from=t.from,cost=layoutCost(mode,p);
  if(!from)throw Error('尚未選擇移出地');
  const changes=unique([zone(from),z]).map(k=>({k,n:fieldCount(k),a:stats(k)}));
  (S.round.layout??=[]).push({p,i,from,on:true});track('edit',S.round.layout.at(-1));
  note(faction(p)+'花費 '+cost+' OP 執行戰略轉移，將'+zones[zone(from)]+'・'+code(from)+' '+name(from)+'的戰場永久移至'+site+'。兩地影響力不變，不立即計分。'+
   (ops>cost?'剩餘 '+(ops-cost)+' OP 放棄。':''),'layout',{p,site:i,from});
  for(const {k,n,a} of changes){
   const b=stats(k),count=fieldCount(k);
   note(zones[k]+'戰場 '+n+' → '+count+' 格。'+
    (!count?'只計在場。':!n?'恢復一般計分。':'')+'試算　紅 '+a.R.pts+' → '+b.R.pts+'、藍 '+a.B.pts+' → '+b.B.pts+'。','layout',{p,site:k===z?i:from})
  }
  return
 }
 const on=mode==='establish',a=stats(z),before=fieldCount(z);
 (S.round.layout??=[]).push({p,i,on});track('edit',S.round.layout.at(-1));
 const b=stats(z),after=fieldCount(z);
 note(faction(p)+'花費 '+fieldCost[mode]+' OP，在'+site+(on?'永久建立':'永久移除')+'戰場。'+
  zones[z]+'戰場 '+before+' → '+after+' 格。'+
  (!after?'本區只計在場。':!before?'本區恢復一般計分。':'')+
  (ops>fieldCost[mode]?'其餘 '+(ops-fieldCost[mode])+' OP 放棄。':'')+
  zones[z]+'試算　紅 '+a.R.pts+' → '+b.R.pts+'、藍 '+a.B.pts+' → '+b.B.pts+'，不立即計分。','layout',{p,site:i})
}
function legalModes(p,id){
 const n=effective(p,id),c=CARDS[id],d=id==='C00',pure=S.force[p]===id||S.round.stuck[p];
 if(scoring(id))return ['event'];
 let modes=[];
 if(!pure&&!d&&!mustEvent(p,id)&&c.col!==Y&&canEvent(p,id))modes.push('event');
 if(!S.round.stuck[p]){
  if(n&&land.some(i=>canPlace({p,n:d?4:n,bonus:d?dip.filter(k=>control(k)===p):[]},i)))modes.push('place');
  if(battleSites(battle(p,land,n)).length)modes.push('battle');
  if(d&&dip.some(i=>canPlace({p,n:4,diplomatic:true},i)))modes.push('dplace');
  if(d&&coupPairs(coup(p,dip,4)).length)modes.push('dcoup');
  if(!d&&canMobil(p,n))modes.push('mobil');
  for(const mode of Object.keys(fieldCost))if(layoutSites(p,mode,n).length)modes.push(mode);
  for(const mode of Object.keys(railCost))if(railEdges(p,mode,n).length)modes.push(mode)
 }
 if(coupPairs(coup(p,land,n)).length)modes.push('coup');
 if(!modes.some(m=>m!=='event'))modes.push('pass');
 return modes
}
function startOps({p,id,mode,ops}){
 let d=mode.startsWith('d');
 if(mode==='choose'){next(step('moveChoice',p,{id,afterEvent:true}));return}
 if(mode!=='pass'&&!(S.log.at(-1)?.start&&S.log.at(-1).mode===mode))note(faction(p)+'使用 '+id+' 的 '+ops+' Ops 執行'+modeLabel(mode,p)+'。','ops',{p,card:id});
 if(fieldCost[mode]){
  if(layoutSites(p,mode,ops).length)next(T('layout',p,{id,mode,ops}));
  else note('事件結算後已無合適地點，無法執行戰略佈局。','layout');
  return
 }
 if(railCost[mode]){
  const max=Math.floor(ops/railCost[mode]);
  if(railEdges(p,mode,ops).length)next(T('rail',p,{id,mode,ops,n:max,used:[]}));
  else note('事件結算後已無合適路段，無法執行鐵路行動。','rail');
  return
 }
 if(mode==='mobil')doMobil(p,ops);
 if(mode.endsWith('place')){
  let free=p===R&&af('L27')&&!S.round.land&&!d;
  if(free)S.round.land=true;
  next(T('place',p,{n:id==='C00'?4:ops,diplomatic:d,bonus:id==='C00'&&!d?dip.filter(k=>control(k)===p):[],id}),free&&step('land',p))
 }
 if(mode.endsWith('coup'))next(coup(p,d?dip:land,ops,{id}));
 if(mode==='battle')next(battle(p,land,ops,id==='C00'?id:'',{normal:true}));
 if(mode==='pass')note('無合法點數行動，放棄點數。')
}
function coupPairs({p,sites=land,target='RBYW',forced,safe,ignore=false}){
 return sites.flatMap(i=>{
  if(i===30&&p===R&&af('M17'))return [];
  return of(i,p).filter(a=>!forced||a.uid===forced).flatMap(a=>dice(i).filter(b=>b.c!==p&&!(era()===2&&b.c===Y)&&!(p===B&&b.c===W)&&!(era()===1&&b.c===other(p))&&match(b,target)&&!(p===B&&af('E27')&&i<20&&b.c===Y)&&!(b.c===R&&protectedRed(i))).map(b=>({i,a,b})))
 })
}
const coupHasExtra=(i,c)=>star(i)&&c!==W;
const coupFailVPAt=(i,c)=>coupHasExtra(i,c)&&peace(i)?1:0;
const coupFailureVP=0;
const violatesFront=(p,i,c)=>i<40&&af('M31')&&c===other(p)&&!S.round.m31Paid;
function coupPreview(t,i,b){
 const p=t.p,opponent=other(p),front=violatesFront(p,i,b.c);
 const projected=S.vp+(front?(p===R?-1:1):0),deficit=opponent===R?projected:-projected;
 const warning=front?'違反抗日民族統一戰線，擲骰前先扣 1 VP。':'';
 if(deficit>=20)return warning+faction(opponent)+'將立即獲勝，不再擲骰。';
 return warning+'失敗（含平手）'+(t.safe?'保留發動骰':'撤除發動骰')+'。'+coupWarning(i,projected,b.c)
}
function coupWarning(i,projected=S.vp,targetColor=null){
 if(targetColor===W)return '目標為地方軍閥白骰：無論成敗或停戰與否，皆無警戒或 VP 額外影響。';
 if(!star(i))return '一般格政變：無論成敗皆不影響警戒，失敗亦無額外 VP 懲罰。';
 if(peace(i)){
  const nextAlert=Math.min(5,S.alert+1);
  return '停戰區 ★ 戰場政變：成功時警戒 '+S.alert+' → '+nextAlert+(nextAlert>S.alert?'（可能解除停火）':'（維持 5）')+'；失敗（含平手）對手獲得 +1 VP，警戒不變。';
 }
 return S.alert===2?'非停戰區 ★ 戰場政變：成功時警戒 2 → 1，立即和平終局（'+(projected?'國運領先的':'國運平手，持外交牌的')+faction(projected>0?R:projected<0?B:S.diplomat)+'獲勝）；失敗（含平手）無額外警戒或 VP 懲罰。':
  '非停戰區 ★ 戰場政變：成功時警戒 '+S.alert+' → '+(S.alert-1)+'；失敗（含平手）無額外警戒或 VP 懲罰。';
}
function doCoup(t){
 const {p,i,ops,safe}=t,a=dieAt(i,t.a),b=dieAt(i,t.b);
 if(!a||!b)return;
 if(violatesFront(p,i,b.c)){S.round.m31Paid=true;vp(p,-1,'違反抗日民族統一戰線，');if(S.winner)return}
 const extra=coupHasExtra(i,b.c),inTruce=peace(i),failVP=extra&&inTruce?1:0;
 let x=roll(),y=roll(),bonus=ops+(p===R&&b.c===Y&&af('M25')?1:0)-(i===30&&p===R&&af('L11')?2:0),def=b.c===R&&af('E18')?2:0;
 let A=x+a.n+bonus,D=y+b.n+def,ok=A>D;
 let label=name(i)+(ok?'政變成功':'政變失敗');
 let alertText=!extra?'':ok?(inTruce?(S.alert<5?' 停戰區戰場政變成功，警戒上升 1 格。':' 停戰區戰場政變成功，警戒維持 5。'):' 非停戰區戰場政變成功，警戒下降 1 格。'):(failVP?' 停戰區戰場政變失敗，'+faction(other(p))+'獲得 +1 VP，警戒不變。':' 非停戰區戰場政變失敗，無額外懲罰。');
 let text=faction(p)+'以'+dieText(a)+' ＋ d10 擲出 '+x+' ＋ '+ops+' Ops'+(bonus!==ops?'，修正 '+signed(bonus-ops):'')+' ＝ '+A+'。目標'+dieText(b)+' ＋ d10 擲出 '+y+(def?'，修正 '+signed(def):'')+' ＝ '+D+'。'+(ok?'目標改為'+color[p]+'骰。':(A===D?'平手算失敗。':'')+(safe?'事件保護，保留發動骰。':'撤除發動骰。')+'')+alertText;
 track('coup',t,x,y,A,D,ok?0:failVP);
 note(where(i)+(ok?' 政變成功。':' 政變失敗。')+text,'coup',{p});
 next(ok?step('convert',p,{i,uid:b.uid,c:p}):!safe&&step('pull',p,{i,uid:a.uid}),ok&&extra&&alarm(inTruce?1:-1,1,name(i)+(inTruce?'停戰區':'')+'戰場政變成功'),!ok&&failVP&&points(other(p),failVP),msg(p,label,text,{rolls:[[p,x],[other(p),y]]}))
}
function targets(t,i){
 let {p}=t,blockY=p===B&&af('E27')&&i<20;
 if(!t.ignore&&(peace(i)||(S.round.noBattle?.[p]||[]).includes(zone(i))))return [];
 if(t.vs)return t.vs.filter(c=>has(i,c)&&!(c===Y&&blockY)&&!(p===B&&c===W));
 if(era()===1)return !blockY&&has(i,Y)?[Y]:[];
 let a=[];
 if(has(i,other(p)))a.push(other(p));
 if(p===R&&has(i,W)&&!has(i,B))a.push(W);
 return a
}
const air=(t,i)=>t.p===B&&af('M16')&&!S.round.air&&has(i,Y);
const riverAttack=(t,i,a)=>af('L15')&&t.p===R&&[26,27,28,29,37,38,39].includes(i)&&([24,25,35,36].some(j=>a.includes(j))||a.some(j=>river.includes(edge(i,j))));
function baseSupport(t,i){
 const p=t.p,train=t.local?[]:railReach(i,p);
 if(t.id==='M37')return near[i].filter(j=>j!==i&&has(j,p)&&!foe(j,p));
 return unique([...near[i],...train,...(air(t,i)?projection[41]:[])]).filter(j=>j!==i&&has(j,p)&&!foe(j,p))
}
function supportOK(t,i,a){
 const p=t.p;
 let cap=Math.max(0,t.limit-(af('E10')&&p===R&&i>=20?1:0));
 if(riverAttack(t,i,a))cap=Math.floor(cap/2);
 let used=a.filter(j=>!(t.allNear&&near[i].includes(j)));
 if(air(t,i)){
  const normal=near[i].concat(t.local?[]:railReach(i,p));
  const far=used.filter(j=>!normal.includes(j));if(far.length>1)return false;
  if(used.some(j=>ally(j)===41))return used.length<=cap+1
 }
 return used.length<=cap
}
function battleSites(t){
 return t.sites.filter(i=>{
  if(!targets(t,i).length)return false;
  if(t.id==='M37')return has(t.origin,W)&&near[i].includes(t.origin);
  if(t.origin&&t.origin!==i)return baseSupport(t,i).includes(t.origin)&&supportOK(t,i,[t.origin]);
  return has(i,t.p)||baseSupport(t,i).some(j=>supportOK(t,i,[j]))
 })
}
function forceData(t,details=false){
 const {p,i,vs,a,id}=t,own=id==='M37'?W:p;
 let offense=id==='M37'?[t.origin]:[i,...a];
 let defenders=vs===W||(t.ignore&&peace(i))?[]:near[i].filter(j=>has(j,vs)&&!foe(j,vs));
 let guard=vs===B&&!(S.round.noWhite&&i===31)?'BW':vs;
 let att=offense.flatMap(j=>of(j,own).map(d=>[j,d]));
 if(id==='M37')for(const j of a)att.push(...of(j,p).map(d=>[j,d]));
 if(t.white)att.push(...of(t.white,W).map(d=>[t.white,d]));
 const def=dice(i).filter(d=>match(d,guard));
 let A=sum(att.map(([j,d])=>d.n)),D=sum(def.map(d=>d.n))+sum(defenders.map(j=>power(j,vs)));
 let mod=0,german=p===B&&af('E09')&&!S.round.german&&att.some(([j,d])=>d.c===B&&rail(j));
 const modifiers=[],adjust=(k,v)=>{mod+=v;if(details&&v)modifiers.push((CARDS[k]?k+' '+cardName(k):'事件')+' '+signed(v))};
 if(t.mod)adjust(id,t.mod);
 if(own===R&&redTransferBonus(i))adjust('L47',1);
 if(german)adjust('E09',2);
 if(air(t,i))adjust('M16',2);
 if(af('M09')&&offense.some(j=>has(j,p)&&near[j].some(k=>rail(k)&&control(k)===Y)))adjust('M09',-1);
 if(S.round.trench===i&&p!==R)adjust('M30',-2);
 if(af('L11')&&i===30&&a.length)adjust('L11',-3);
 if(riverAttack(t,i,a))adjust('L15',-1);
 if(af('L29')&&p===R&&control(36)===R&&[37,26,25].includes(i))adjust('L29',1);
 if(id==='L26')adjust(id,Math.min(2,a.filter(j=>[1,3,7].includes(j)).length));
 return {att,def,A,D,mod,german,defenders,own,modifiers}
}
// 實戰與 AI 試算共用最終戰力。計分時才升格的地點不觸發戰場警戒。
function battleResult(i,A,D){
 const res=A>=3*D?2:A>=2*D?1:D>=3*A?-2:D>=2*A?-1:0;
 const major=A>=10&&D>=10,decisive=star(i)&&res!==0;
 return {res,major,decisive,raises:major||decisive}
}
// 在任何傷亡或收編前記下實際參戰骰。存檔與回看均不依賴當前版圖。
function battleRecord(t,f,x,y,A,D,res,major){
 const {p,i,vs,id}=t,stack=list=>list.map(dieText).join('、')||'無';
 const line=(j,role,list)=>({site:where(j),role,dice:stack(list),pts:sum(list.map(d=>d.n))});
 const trains=railReach(i,p);
 const route=j=>id==='M37'?'軍閥出擊':near[i].includes(j)?(sea.includes(edge(i,j))?'跨海支援':river.includes(edge(i,j))?'跨江支援':'相鄰支援'):trains.includes(j)?'鐵路遠援':'空中支援';
 const bases=unique(f.att.filter(([j])=>j!==i).map(([j])=>j));
 const reinforcements=bases.flatMap(j=>{
  const list=f.att.filter(([k])=>k===j).map(([,d])=>d);
  const main=list.filter(d=>d.c===f.own),extra=list.filter(d=>d.c!==f.own);
  return [main.length&&line(j,route(j),main),extra.length&&line(j,id==='M37'?'協同起義':'軍閥聯防',extra)].filter(Boolean)
 });
 const attack={side:f.own,base:f.A,roll:x,total:A,mod:f.mod,local:stack(f.att.filter(([j])=>j===i).map(([,d])=>d)),support:reinforcements};
 const defense={side:vs,base:f.D,roll:y,total:D,mod:0,local:stack(f.def),support:f.defenders.map(j=>line(j,'相鄰協防',of(j,vs)))};
 const tier=['守方 3:1','守方 2:1','1:1 血戰','攻方 2:1','攻方 3:1'][res+2];
 const outcome=['反包圍殲滅','攻勢潰敗','兩敗俱傷','擊潰勝','全殲收編'][res+2];
 const site=where(i),source=id&&id!=='C00'?id+' 事件會戰':'聯合會戰';
 return {site,zone:zones[zone(i)],source,tier,outcome,major,attack,defense,modifiers:f.modifiers}
}
function fight(t,x=roll(),y=roll(),rerolled=false){
 const {p,i,vs,id}=t,f=forceData(t,true);
 if(!rerolled&&x===0&&p===R&&af('E18')&&(!af('E10')||af('M27'))){
  next(menu(p,'古田會議 · 擲出 0',[opt('重新擲骰',[step('fight',p,{t,y,rerolled:true})]),opt('保留 0',[step('fight',p,{t,x,y,rerolled:true})])]));return
 }
 if(f.german)S.round.german=true;if(air(t,i))S.round.air=true;
 if(vs===other(p)){
  if(af('M31')&&!S.round.m31Paid){S.round.m31Paid=true;vp(p,-1,'違反抗日民族統一戰線，')}
  if(af('L36')){cancel('L36');vp(other(p),2,'撕毀雙十協定，')}
 }
 if(S.winner)return;
 const A=Math.max(0,f.A+x+f.mod),D=f.D+y,{res,major,decisive,raises}=battleResult(i,A,D);
 const record=battleRecord(t,f,x,y,A,D,res,major);
 let label=name(i)+' · '+record.outcome;
 const joinForces=side=>side.support.map(v=>v.site+' '+v.dice+'（'+v.role+'）').join('、')||'無';
 const brief=record.site+'會戰　'+title[f.own]+'進攻，'+title[vs]+'防守。'+record.tier+'，'+record.outcome+'。';
 const units='同格攻軍 '+record.attack.local+'，支援 '+joinForces(record.attack)+'。同格守軍 '+record.defense.local+'，協防 '+joinForces(record.defense)+'。';
 const calc='攻方 '+f.A+' ＋ d10 擲出 '+x+(f.mod?'，修正 '+signed(f.mod):'')+' ＝ '+A+'，守方 '+f.D+' ＋ d10 擲出 '+y+' ＝ '+D+'。';
 let text=t.ignore&&peace(i)?'停戰區事件會戰：守方無法派兵協防。':'';
 let jobs=[],loss=(att,n)=>{text+=(att?' 攻':' 守')+'方扣 '+n+' 點。';jobs.push(damage(att?p:other(p),att?unique(f.att.map(([j])=>j)):[i],'RBYW',n,{uids:(att?f.att.map(pair=>pair[1]):f.def).map(d=>d.uid),label:att?'分配攻方傷亡':'分配守方傷亡'}))};
 if(res===2){text+=' 目標守軍改為'+color[f.own]+'骰。';for(const d of f.def)jobs.push(step('convert',p,{i,uid:d.uid,c:f.own}))}
 if(res===1)loss(false,Math.max(1,A-2*D));
 if(!res){let n=major?2:1;loss(true,n);loss(false,n)}
 if(res===-1)loss(true,Math.max(1,D-2*A));
 if(res===-2){
  if(has(i,f.own)&&id!=='M37'){text+=' 同格攻軍被收編或移除。';for(const d of of(i,f.own))jobs.push(step(sides.includes(vs)?'convert':'pull',other(p),{i,uid:d.uid,c:vs}))}
  else loss(true,Math.max(2,D-2*A))
 }
 if(res>0&&id==='M37'){text+=' 起義獲勝，'+faction(p)+'獲 +1 VP 並於'+name(i)+'放置 1 點影響力。';jobs.push(put(p,i,p,1))}
 if(!res)text+=' 雙方均無戰功。';
 if(res<0&&!sides.includes(vs))text+=' 中立守軍不計戰功。';
 record.effect=text.trim();track('fight',t,record,res,f);
 note(brief+units+calc+text,'battle',{p,battle:record});
 text=calc+record.tier+'。'+text;
 if(res>0){merit(p);if(id==='E20'&&res===2||id==='M15'||id==='M37')vp(p,1);if(id==='L33'||id==='L34')vp(p,2)}
 if(res<0)merit(vs);
 if(id==='L17'&&res<=0)vp(B,-1);
 if(raises&&!S.winner){
  const reason=[decisive&&'★ 戰場分出至少 2:1 勝負',major&&'雙方戰力皆達 10'].filter(Boolean).join('、');
  text+=' '+alertBy(1,1,reason)
 }
 next(msg(p,label,text,{rolls:[[p,x],[other(p),y]],battleLog:S.log.findLastIndex(l=>l.kind==='battle')}),jobs,step('afterBattle',p,{id,i}))
}
const interactive=['draft','layout','rail','gain','damage','coup','battle','support','place','select','split','merge','menu','convertPick','transfer'];
const again=(t,i)=>t.n>1?{...t,n:t.n-1,sites:t.sites.filter(k=>k!==i),used:[...(t.used||[]),i]}:null;
function options(t=now()){
 let {type,p,c,n,sites,optional}=t,a=[];
 if(type==='menu')return t.list;
 if(type==='draft'||type==='layout'){
  const sites=type==='draft'?draftSites(p):layoutSites(p,t.mode,t.ops,t.from);
  return sites.map(i=>opt(zones[zone(i)]+'・'+name(i),[],i))
 }
 if(type==='rail'){
  const list=railEdges(p,t.mode,t.ops),verb=t.mode==='breakRail'?'破壞':'修復';
  for(const e of list){
   const nextStep=t.n>1?{...t,n:t.n-1,ops:t.ops-railCost[t.mode],used:[...(t.used||[]),e]}:null;
   a.push(opt(verb+' '+edgeName(e),[step('railEdit',p,{mode:t.mode,e,cost:railCost[t.mode],ops:t.ops}),nextStep]))
  }
  if(t.used?.length)a.push(opt('結束'+verb+'鐵路'))
  return a
 }
 if(type==='setup')return land.filter(i=>setupOK(i,t)).map(i=>opt(name(i),[],i));
 if(type==='select')a=sites.map(i=>opt(name(i),[...substitute(t.steps,'@',i),again(t,i)],i));
 if(type==='gain'||type==='place'){
  let normal=type==='place',used=t.used||[];
  for(const i of normal?t.diplomatic?dip:land:sites){
   const who=normal?p:c;
   if(normal?!canPlace(t,i):t.newDie?!room(i):!canAdd(i,who))continue;
   if(t.maxSites&&i!==41&&!used.includes(i)&&unique(used.filter(j=>j!==41)).length>=t.maxSites)continue;
   let cost=normal?placeCost(i,p,t.diplomatic):1;
   let use=normal&&t.bonus.includes(ally(i));
   let repeat={...t,n:n-cost+(use?1:0),used:[...used,i],bonus:use?t.bonus.filter(k=>k!==ally(i)):t.bonus};
   if(t.distinct)repeat.sites=sites.filter(k=>k!==i);
   let more=normal||repeat.n||repeat.bonus?.length?repeat:null;
   let after=!more&&t.after?substitute(t.after,'used',unique(repeat.used)):[];
   let vals=!t.newDie&&!t.amount?of(i,who).filter(d=>d.n<6):[];
   let variants=vals.length>1?vals:[null];
   const costInfo=normal?{cost,aid:use?ally(i):0,left:repeat.n+repeat.bonus.length}:{};
   for(const d of variants)a.push(opt(name(i)+(d?' '+d.n+' 點骰':'')+' ＋'+(t.amount||1)+(normal?'（'+(use?'外援'+(cost>1?'＋1':''):cost)+'）':''),[{...put(p,i,who,t.amount||1,!!t.newDie),uid:d?.uid,...costInfo},more,...after],i));
   if(normal&&p===R&&af('L27')&&control(i)===R&&!star(i)&&count(i,R)===1&&power(i,R)>=4&&power(i,R)<6&&room(i))a.push(opt('提前溢位，新增紅骰',[{...put(p,i,R,1,true),...costInfo},more],i))
  }
  if(normal&&(!a.length||t.used?.length))a.push(opt(a.length?'結束放置影響力':'完成放置影響力'));
  if(!normal&&t.after&&!a.length&&used.length)a.push(opt('完成分配',substitute(t.after,'used',unique(used))))
 }
 if(type==='damage'||type==='convertPick'){
  for(let i of sites)for(const d of dice(i)){
   if(!match(d,c)||t.uids&&!t.uids.includes(d.uid))continue;
   let job=type==='damage'?step('reduce',p,{i,uid:d.uid,loss:t.uids?t.label:''}):step('convert',p,{i,uid:d.uid,c:t.to});
   a.push(opt(name(i)+' · '+color[d.c]+d.n+(type==='damage'?' −1':' 轉'+color[t.to]),[job,n>1&&{...t,n:n-1}],i))
  }
 }
 if(type==='coup')a=coupPairs(t).map(({i,a,b})=>opt(name(i)+'　'+color[p]+a.n+' 對 '+color[b.c]+b.n,[T('menu',p,{label:name(i)+' · 確認政變',text:'發動骰 '+a.n+' 點，行動與修正 '+t.ops+' 點，目標 '+color[b.c]+b.n+'。'+coupPreview(t,i,b),list:[opt('擲骰判定',[step('coup',p,{...t,type:'do',i,a:a.uid,b:b.uid})]),opt('重選目標',[t])]})],i));
 if(type==='battle')a=battleSites(t).flatMap(i=>targets(t,i).map(vs=>{
  let selected=t.allNear?baseSupport(t,i).filter(j=>near[i].includes(j)):t.origin&&t.origin!==i&&t.id!=='M37'?[t.origin]:[];
  return opt(name(i)+' · '+title[vs],[{...t,type:'support',i,vs,a:selected,original:t}],i)
 }));
 if(type==='support'){
  const {i}=t,f=forceData(t);
  if(f.A>0&&(t.id==='M37'||f.att.some(([j,d])=>d.c===p)))a.push(opt('擲骰會戰',[step('fight',p,{t})]));
  for(const j of baseSupport(t,i)){
   let active=t.a.includes(j);
   if(t.id!=='M37'&&t.origin===j||t.allNear&&near[i].includes(j))continue;
   let change=active?t.a.filter(k=>j!==k):[...t.a,j];
   if(active||supportOK(t,i,change))a.push(opt((active?'撤回 ':'支援 ')+name(j)+' ＋'+power(j,p),[{...t,a:change}],j))
  }
  if(t.id==='M15')for(const j of near[i])if(has(j,W))a.push(opt((j===t.white?'撤回 ':'聯防 ')+name(j)+' 白'+power(j,W),[{...t,white:t.white===j?null:j}],j));
  a.push(opt('重選目標',[t.original]));optional=false
 }
 if(type==='split')for(const i of sites)if(room(i)&&(!t.min||power(i,p)>=t.min)&&(!t.maxCount||count(i,p)<=t.maxCount)){
  for(const d of of(i,p))for(let j=1;j<=Math.floor(d.n/2);j++)
   a.push(opt(name(i)+' · 拆為 '+j+' ＋ '+(d.n-j),[step('split',p,{i,uid:d.uid,j}),again(t,i)],i))
 }
 if(type==='merge')for(const i of sites)for(const k of c){
  if(k===R&&protectedRed(i)&&p===B||count(i,k)<2||power(i,k)>(t.max||6))continue;
  let follow=t.after?damage(p,[...t.used,i],k,1):null;
  a.push(opt(name(i)+' · 併為'+color[k]+power(i,k),[step('merge',p,{i,c:k}),n>1?again(t,i):follow],i))
 }
 if(type==='transfer')a=of(t.i,p).map(d=>opt(name(t.i)+' · 移出 '+d.n+' 點骰的 1 點',[step('reduce',p,{i:t.i,uid:d.uid}),gain(p,p,t.sites,1),n>1&&{...t,n:n-1}],t.i));
 if(optional&&a.length||t.after&&type==='merge'&&t.used.length){
  const doneMerge=!a.length&&t.after&&type==='merge'&&t.used.length;
  a.push(opt(doneMerge?'完成合併，選擇移除 1 點':'略過剩餘效果',t.after&&type==='merge'&&t.used.length?[damage(p,t.used,c,1)]:[]))
 }
 return a
}
function choose(index){
 let t=now(),o=options(t)[index];if(!o)throw Error('invalid option '+index);
 if(t.type==='layout'&&t.mode==='shiftField'&&!t.from){t.from=o.site;return}
 if(t.type==='draft'||t.type==='layout'){applyField(t,o.site);S.q.shift();run();return}
 if(t.type==='setup'){if(addPoint(o.site,t.p)){t.n--;t.used.push(o.site)}return}
 // 只記錄公開分支，絕不複製手牌選單、私下檢視結果或尚未揭曉的牌。
 if(t.type==='menu'&&!o.card&&!t.label.includes('指定下輪')&&!t.label.includes('確認政變')&&o.steps[0]?.type!=='ops')
  note(faction(t.p)+'在「'+t.label+'」選擇「'+o.label+'」。','decision');
 if(t.type==='place'&&!o.site&&t.n+t.bonus.length)note(faction(t.p)+'結束放置影響力，剩餘 '+(t.n+t.bonus.length)+' Ops 未使用。','ops');
 if(t.optional&&!o.site&&o.label.includes('略過'))note(faction(t.p)+'略過剩餘效果。','decision');
 S.q.shift();next(o.steps);run()
}
function accept(){
 let t=S.q.shift();
 if(t.type==='setup'){
  if(t.n)throw Error('setup incomplete');
  beginReport(faction(t.p)+'完成開局部署，共 '+t.used.length+' 點。',t.p,'部署');
  for(const i of unique(t.used)){
   const n=t.used.filter(k=>k===i).length;
   note(where(i)+'　'+color[t.p]+' ＋'+n+'，現有 '+boardText(i)+'。'+controlText(control(i))+'。','unit',{deployment:name(i)+' ＋'+n})
  }
  S.ar=t.p===B?0:-1
 }
 run()
}
function perform(t){
 const {op,p,i,c,id,n,uid,sites}=t,d=i&&uid?dieAt(i,uid):null;
 switch(op){
  case 'vp':vp(p,n);break;
  case 'alarm':alertBy(n,t.min,t.why);break;
  case 'advance':S.turn++;startRound();break;
  case 'surrender':surrender();break;
  case 'spent':if(id!=='M33'||!sides.some(q=>S.hand[q].includes(id)))(t.fired&&CARDS[id].once?S.out:S.discard).push(id);break;
  case 'passDip':S.diplomat=other(p);S.ready=false;note('外交牌背面朝上交給'+faction(S.diplomat)+'，不占手牌，下回合翻正。');break;
  case 'discard':discard(p,id);break;
  case 'break':{
   discard(p,id);let v=roll();if(v>=4)cancel(t.trap);
   note(faction(p)+'解除封鎖檢定，d10 擲出 '+v+'，目標 ≥ 4。'+(v>=4?'解除封鎖。':'本輪仍受封鎖。'),'roll');
   next(msg(p,v>=4?'解除封鎖':'仍受封鎖','擲出 '+v+'，本輪結束。',{rolls:[[p,v]]}));break
  }
  case 'put':{
   if(!room(i)&&(t.newDie||!canAdd(i,c))){note(name(i)+'槽位已滿。');break}
   const fresh=t.newDie||of(i,c).every(d=>d.n===6);
   if(fresh&&needPool(t,c,i))break;
   const cost=t.cost?'支付 '+t.cost+' Ops'+(t.aid?'（含'+name(t.aid)+'外援 1 點）':'')+'，剩 '+t.left+' Ops，':'';
   changeAt(i,cost+(fresh?'新增':'增援')+color[c]+'骰 '+(t.newDie?n:1)+' 點',()=>{
    if(addPoint(i,c,!!t.newDie,t.newDie?n:1,uid)&&!t.newDie&&n>1)next({...t,n:n-1})
   },'place');track('unit',t);
   break
  }
  case 'reduce':if(d)changeAt(i,(t.loss?faction(p)+t.loss+'，':'')+dieText(d)+' 扣 1 點'+(d.n===1?'並移除':''),()=>{lose(i,d);track('unit',t,1)},'loss');break;
  case 'pull':if(d)changeAt(i,'移除'+dieText(d),()=>lose(i,d,6),'loss');break;
  case 'convert':if(d&&d.c!==c&&!needPool(t,c,i))changeAt(i,dieText(d)+' 改為'+color[c]+d.n,()=>{d.c=c},'convert');break;
  case 'split':if(d&&room(i)&&d.n>t.j&&!needPool(t,p,i))changeAt(i,'拆分'+dieText(d),()=>{d.n-=t.j;addPoint(i,p,true,t.j);track('unit',t)});break;
  case 'merge':{
   let total=power(i,c);
   if(total<=6&&count(i,c)>1)changeAt(i,'合併'+color[c]+'骰',()=>{S.board[i]=dice(i).filter(d=>d.c!==c);addPoint(i,c,true,total)});break
  }
  case 'fight':fight(t.t,t.x,t.y,t.rerolled);break;
  case 'coup':doCoup(t);break;
  case 'afterBattle':
   note(where(i)+' 戰後剩餘 '+boardText(i)+'，'+controlText(control(i))+'。','outcome');
   if(id==='L10'&&control(19)===B)vp(B,2);
   if(id==='L32'&&control(8)===R){vp(R,2,'關門打狗，');next(area(0).filter(i=>i!==8&&has(i,B)).map(i=>damage(R,[i],B,2)))}
   break;
  case 'land':next(gain(R,R,land.filter(i=>control(i)===R&&!star(i)),1));break;
  case 'railEdit':{
   const br=S.brokenRails??=[],on=t.mode==='breakRail';
   if(on){
    if(!br.includes(t.e))br.push(t.e);
    note(faction(p)+'花費 '+t.cost+' OP，永久破壞鐵路 '+edgeShort(t.e)+'（阻斷鐵路遠援與機動，兩端仍直接相鄰）。','rail',{p,edge:t.e,on:true})
   }else{
    removeCard(br,t.e);removeCard(S.round.cuts,t.e);
    note(faction(p)+'花費 '+t.cost+' OP，修復鐵路 '+edgeShort(t.e)+'（恢復鐵路遠援與機動）。','rail',{p,edge:t.e,on:false})
   }
   track('rail',t);
   break
  }
  default:cardStep(t)
 }
}
