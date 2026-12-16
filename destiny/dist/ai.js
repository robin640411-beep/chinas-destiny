'use strict';
// 決策與執行分開。只讀自己的牌、公開局勢及規則引擎當下提供的選項。
// 同一個局面內快取估值。推算不改動版圖、不抽牌、不預擲遊戲骰。
const levels=['入門','標準','進階'];
function decide(t=now(),level=S.ai?.level??1){
 const p=t.p,q=other(p),mine=S.hand[p],lead=p===R?S.vp:-S.vp;
 const hard=level===2,easy=level===0,noise=[2.65,.62,.12][level];
 const importance=[.22,.66,1][level],safeLead=leader()===p;
 const memo=new Map();
 function cached(k,fn){if(!memo.has(k))memo.set(k,fn());return memo.get(k)}
 function best(list,score,jitter=noise){
  let ix=-1,hi=-Infinity;
  for(let i=0;i<list.length;i++){
   let v=score(list[i],i)+(Math.random()-.5)*jitter;
   if(v>hi){hi=v;ix=i}
  }
  if(ix<0)throw Error('找不到合法決策 '+t.type);
  return ix
 }
 const region=id=>+id.slice(1)-1,held=mine.filter(scoring),due=held.filter(id=>!S.round.seen.includes(id));
 const boardStats=z=>cached('region'+z,()=>stats(z));
 const diff=z=>boardStats(z)[p].pts-boardStats(z)[q].pts;
 const seenScore=z=>hard&&S.ai?.side===p&&S.ai.intel?.turn===S.turn&&S.ai.intel.scores.some(k=>region(k)===z&&!S.out.includes(k)&&!S.discard.includes(k));
 const priority=z=>held.some(k=>region(k)===z)?1.45:seenScore(z)?1.3:S.turn===7?1.25:S.turn>=5?.8:.48;
 const who=i=>cached('who'+i,()=>control(i));
 const weight=i=>i>=40?1.4:1+(scoreStar(i)?.62:0)+near[i].length*.045+([19,26,38].includes(i)?.18:0);
 // 依某一地點的易手重新估算雙方在場、支配、全控和戰場數的淨變化。
 function swing(i,to){
  const from=who(i);
  if(from===to)return 0;
  const sign=c=>c===p?1:c===q?-1:0;
  if(i>=40)return (sign(to)-sign(from))*2.5;
  return cached('swing'+i+to,()=>{
   const z=zone(i),a=boardStats(z),starBefore=scoreStar(i);
   const starAfter=star(i)||i===30&&af('L18')&&to===B&&who(41)!==R||i===38&&af('E17')&&to===R;
   const total=cached('fields'+z,()=>area(z).filter(scoreStar).length)-Number(starBefore)+Number(starAfter);
   const n=c=>a[c].n+(to===c)-(from===c),s=c=>a[c].s+(to===c&&starAfter)-(from===c&&starBefore);
   const pts=c=>{
    let b=other(c),r=!n(c)?0:n(c)>n(b)&&s(c)===total?3:n(c)>n(b)&&s(c)>s(b)&&n(c)>s(c)?2:1;
    return s(c)+(thresholds[z][r-1]||0)
   };
   return (pts(p)-pts(q)-diff(z))*priority(z)*importance+(sign(to)-sign(from))*weight(i)*.58
  })
 }
 function changed(i,add,remove){
  const n=c=>count(i,c)+(c===add)-(c===remove);
  const max=Math.max(n(R),n(B),n(Y),n(W)),w=[R,B,Y,W].filter(c=>n(c)===max);
  return w.length===1&&w[0]!==W?w[0]:null
 }
 function valueAdd(i,c=p,n=1,newDie=false,uid){
  const d=!newDie&&(uid?dieAt(i,uid):of(i,c).find(x=>x.n<6));
  const more=!d||d.n+n>6&&room(i),after=more?changed(i,c):who(i);
  let v=swing(i,after),self=c===p;
  if(!self){
   const threatens=has(i,q)?1.25:has(i,p)?-1.5:0;
   return v+(c===q?-1:threatens*weight(i))+(c===W&&p===B&&has(i,B)?.7:0)
  }
  let plus=.47*n+(more?.35:0);
  if(i>39)return v+plus+(has(i,q)?.88:.1);
  const hostile=has(i,q),tension=near[i].filter(j=>has(j,q)).length;
  plus+=weight(i)*(.23+(hostile?.36:0)+Math.min(3,tension)*.09);
  if(!has(i,p)&&!near[i].some(j=>has(j,p)))plus+=.34;
  if(hard||!easy&&!safeLead){
   // 鄰接和鐵路支援取決於點數，顆數則決定控制。
   if(has(i,p)&&who(i)===p&&!peace(i))plus+=Math.min(1,tension*.42)+(rail(i)&&power(i,p)<5?.47:0);
   if(!safeLead&&S.alert<=3&&star(i)&&hostile&&who(i)!==p)plus-=1.2;
  }
  if(more&&who(i)===p)plus+=hostile?.94:.35;
  if(d&&d.n+n===6&&room(i))plus+=.36;
  if(i===38&&af('E17')||i===19&&af('M27')||i===26&&af('L34'))plus+=.42;
  if(after!==p&&hostile&&power(i,p)+n<power(i,q))plus-=.24;
  if(held.some(id=>region(id)===zone(i)))plus+=importance*.4;
  return v+plus
 }
 function placement(i,j={},u=t){
  const c=j.c||p;
  let v=valueAdd(i,c,j.n||1,j.newDie,j.uid);
  if(u.type==='place'){
   const cost=placeCost(i,p,u.diplomatic)-(u.bonus.includes(ally(i))?1:0);
   v/=Math.max(1,cost);if(!cost)v+=1.2;
   // 留意下一點能接上的鐵路、戰場與計分區，或 6 點後新增第二顆骰。
   if(hard&&u.n>cost&&c===p){
    if(!has(i,p)&&i<=39){
     const opportunities=near[i].filter(k=>!link(k,p)&&canAdd(k,p)&&placeCost(k,p)<=u.n-cost);
     v+=.38*Math.max(0,...opportunities.map(k=>valueAdd(k)/placeCost(k,p)))
    }
    if(room(i)&&of(i,p).some(d=>d.n===5)&&count(i,p)===1)v+=Math.max(0,swing(i,changed(i,p)))*.68
   }
  }
  if(u.type==='setup'){
   if(p===R&&[19,38].includes(i)&&power(i,p)<2)v+=1.05;
   if(p===B&&[26,37,27].includes(i)&&who(i)!==p)v+=1.18;
   if(i===26&&p===R&&who(i)===B)v+=.46;
   if(rail(i)&&p===R&&i!==38&&!scoreStar(i))v-=.25
  }
  if(c===p&&pool(c)===0&&(j.newDie||!has(i,p)))v-=1.25;
  return v
 }
 function harm(i,d,n=1){
  if(!d)return -10;
  let sign=d.c===p?-1:d.c===q?1:d.c===W&&p===B&&has(i,B)?-.32:.22;
  return sign*(Math.min(d.n,n)*.68+.15*weight(i))+(d.n<=n?swing(i,changed(i,null,d.c))+sign*.48*weight(i):0)
 }
 function risk(i){
  if(!star(i))return 0;
  if(S.alert===2)return safeLead?1000:-1000;
  return (safeLead?.55:-1.55)*(S.alert===3?2.2:1)*importance
 }
 function coupValue(u){
  const {i,ops,safe}=u,a=dieAt(i,u.a),b=dieAt(i,u.b);
  let margin=a.n+ops-b.n+(p===R&&b.c===Y&&af('M25')?1:0)-(i===30&&p===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
  let chance=0;
  for(let x=0;x<10;x++)chance+=Math.max(0,Math.min(10,x+margin))/100;
  const gain=swing(i,changed(i,p,b.c))+b.n*(b.c===q?1.47:.88)+.55-(i<40&&af('M31')&&b.c===q?1.75:0);
  return risk(i)+chance*gain+(safe?0:(1-chance)*harm(i,a,6))+.25
 }
 // 支援只新增不撤回。每一步以同一組合法性檢查和戰力修正比較。
 function reinforce(u){
  const f=forceData(u),mandatory=!f.att.some(([j,d])=>d.c===p)&&u.id!=='M37';
  if(u.id==='M37'||easy&&!mandatory&&u.a.length>=2)return null;
  let choice=null,high=mandatory?-Infinity:0;
  const tryAdd=v=>{
   let g=forceData(v),delta=g.A+g.mod-f.A-f.mod;
   if(delta>high){choice=v;high=delta}
  };
  for(let j of baseSupport(u,u.i)){
   if(u.a.includes(j)||u.origin===j)continue;
   let a=[...u.a,j];if(supportOK(u,u.i,a))tryAdd({...u,a})
  }
  if(!mandatory&&u.id==='M15'&&!u.white)for(let j of near[u.i])if(has(j,W))tryAdd({...u,white:j});
  return choice
 }
 function fightValue(u){
  const {i,vs,id}=u;
  let k=0,v;
  while(k++<42&&(v=reinforce(u)))u=v;
  const f=forceData(u);
  if(!f.A)return -100;
  const captures=f.def.reduce((n,d)=>n+d.n,0);
  const convertV=vs===q?1.38:.83,field=weight(i);
  const full=1.55+captures*convertV+Math.max(0,swing(i,u.id==='M37'?null:p));
  const meritV=2.48+(!safeLead&&S.merit[p]===0?1.15:0)+(id==='M15'?1.5:id==='L33'?3:0);
  const outcomes=[-2.4-power(i,p)*1.3,-2.25,-.34,meritV+.92*field,meritV+full];
  // d10 是 0..9，逐一算出各種比值的結果，不接觸實際擲骰。
  // 警戒 2 時本回合若無戰功，就會立即和平。一般格取得戰功和警戒升級都能避免休兵終局。
  const quiet=S.merit.R===0&&S.merit.B===0;
  const edge=S.alert===2&&quiet;
  const reopen=(safeLead?-1:1)*importance*(S.alert===2?2.6:1.15);
  let value=0;
  for(let x=0;x<10;x++)for(let y=0;y<10;y++){
   const a=Math.max(0,f.A+f.mod+x),d=f.D+y;
   const {res,raises}=battleResult(i,a,d);
   const earns=res>0||res<0&&vs===q;
   let v=outcomes[res+2];
   if(raises&&S.alert<5)v+=reopen;
   if(edge&&(raises||earns))v+=(safeLead?-1:1)*importance*(S.ar>=maxAR()?5:1.5);
   value+=v/100
  }
  if(vs===q)value-=(af('L36')?3.8:0)+(af('M31')?1.75:0);
  return value
 }
 function missionValue(u){return Math.max(-20,...options(u).map(o=>o.site?u.type==='battle'?fightValue(o.steps[0]):coupValue(o.steps[0].list[0].steps[0]):0))}
 // 已知的直接得分可在國運到達 20 時搶先結束對局。
 function directPoints(id,a,head){
  switch(id){
   case 'E06':return who(26)===B&&who(37)===B?1:0;
   case 'E08':return who(27)===B?1:0;
   case 'E13':return !head&&p===R?1:0;
   case 'E19':case 'E31':case 'E32':case 'M23':case 'L11':case 'L28':return 1;
   case 'E22':return af('E27')?1:0;
   case 'E29':return a===B&&ownAt(W,north).length?1:0;
   case 'M14':return S.merit.B?1:0;
   case 'M17':return S.diplomat===B?2:1;
   case 'M32':return S.merit[a]>S.merit[other(a)]?(S.merit[a]>1?3:1):0;
   case 'M34':return S.diplomat===a?2:0;
   case 'L24':return has(22,R)?1:0;
   case 'L31':return who(12)===R&&who(14)===R?1:0;
   case 'L37':return controlled(a,dip).length*2;
   case 'L38':return S.alert<=3?2:0;
   case 'L39':return a===R?1:0;
   case 'L42':return a===R&&(who(26)===R||S.vp>0)?2:0;
   default:return 0
  }
 }
 // 估算卡牌效果。對方事件按受益方評分，日軍事件的操作者由出牌者決定。
 function eventValue(id,head=false){
  if(scoring(id)){
   const z=region(id),d=diff(z),a=boardStats(z);
   if(id==='L03'&&(a[p].rank===3||a[q].rank===3))return a[p].rank===3?2500:-2500;
   if(Math.abs(lead+d)>=20)return lead+d>0?2400:-2400;
   const left=S.ar===9?1:maxAR()-Math.max(0,S.ar)+1;
   return 1.05+d*(d>0?1.56:1.04)+(left<=due.length+1?3.6:left<=3?1.3:0)+(head?.5:0)
  }
  if(!canEvent(p,id))return 0;
  let c=CARDS[id].col;
  if(c===Y){
   const loss={E23:.5,E24:has(20,p)?2:.65,E25:ownAt(p,NE).length*.78,E26:p===B?2.3:.4,E27:p===B?2.4:.65,E28:1.05,
    M01:ownAt(p,[12,13,14,16]).length*1.36,M02:ownAt(p,[26,27]).length*2.15+(p===B?1:-.6),M03:p===B&&af('E09')?2:.5,
    M04:Math.min(3.2,ownAt(p,[26,27,29,37,38]).length*1.4),M05:p===B&&has(18,B)?2.4:.65,M06:ownAt(p,[20,23,25]).length,
    M07:ownAt(p,[36,37,38]).length*1.2,M08:p===B?2.5:.45,M09:.8,M10:1.3,M11:p===B?ownAt(B,[33,32,39]).length*1.6:-.8,M12:1.8};
   return -(loss[id]??1)
  }
  let a=c===W?p:c,b=other(a),arLeft=maxAR()-Math.max(0,S.ar);
  let active=ownAt(a),theirs=ownAt(b),canSplit=active.some(i=>room(i)&&power(i,a)>1);
  if(Math.abs(lead)>=16&&directPoints(id,a,head)+(p===a?lead:-lead)>=20)return a===p?2100:-2100;
  let v=CARDS[id].ops+.75;
  switch(id){
   case 'E05':v=active.filter(i=>has(i,R)).length*1.3;break;
   case 'E06':v=controlled(B,[26,37]).length===2?4.8:3;break;
   case 'E08':v=who(27)===B?4.95:0;break;
   case 'E09':v=S.turn<=3?5.45:3.1;break;
   case 'E10':v=S.turn===1?4.9:3.6;break;
   case 'E11':v=ownAt(W).length?2.25:0;break;
   case 'E12':v=south.some(i=>count(i,R)>1)?2.7:0;break;
   case 'E13':v=head?7.25:p===R?1.85:0;break;
   case 'E14':case 'M22':v=theirs.some(room)?4.8:.65;break;
   case 'E16':v=3.45;break;
   case 'E17':v=who(38)===B?0:5.7-.5*era();break;
   case 'E18':v=5.25;break;
   case 'E19':v=1.95+(af('E10')?2.4:0)-(af('E17')?2.1:0);break;
   case 'E20':v=theirs.some(i=>near[i].some(j=>has(j,a)))?3.3:.4;break;
   case 'E22':v=3.2+(af('E27')?1.6:0);break;
   case 'E29':v=a===B?(ownAt(W,north).length?5:0):3.2;break;
   case 'E30':v=a===B?4.4:2.5;break;
   case 'E31':v=3.7;break;
   case 'E32':v=3.3+(a===R?1:0);break;
   case 'E33':v=arLeft*.93;break;
   case 'E34':v=2.6+Math.max(0,...mine.filter(k=>[q,Y].includes(CARDS[k].col)).map(k=>CARDS[k].ops*.75));break;
   case 'E35':v=canSplit?2.65:0;break;
   case 'E36':v=theirs.some(i=>count(i,b)>1&&power(i,b)<=6)?2.6:0;break;
   case 'M13':v=ownAt(Y).length?3.25:1.15;break;
   case 'M14':v=S.merit.B?3.85:1.95;break;
   case 'M15':v=ownAt(Y).length?4.1:1.45;break;
   case 'M16':v=S.turn===3?4.1:2.4;break;
   case 'M17':v=S.diplomat===B?5.45:3.94;break;
   case 'M18':v=theirs.some(i=>i>=20&&!star(i))?4:0;break;
   case 'M19':case 'M29':v=arLeft?3.8+Math.min(3,arLeft*.7):.1;break;
   case 'M20':case 'M26':v=4.65+(blockedByTrap(a)?3:0);break;
   case 'M23':v=5.4;break;
   case 'M24':v=5.6;break;
   case 'M27':v=3.95;break;
   case 'M28':v=4.05;break;
   case 'M31':v=af('E10')&&a===R?3.1:1;break;
   case 'M32':v=S.merit[a]>S.merit[b]?(S.merit[a]>1?6.3:2.1):0;break;
   case 'M33':v=arLeft?4.75:2;break;
   case 'M34':v=S.diplomat===a?4.8:4.1;break;
   case 'M35':v=power(34,b)-power(34,a);break;
   case 'M36':v=has(40,p)||controlled(p,[19,31,37]).length?3.35:0;break;
   case 'M37':v=ownAt(W).length?1.75:0;break;
   case 'L05':v=1.45;break;
   case 'L07':v=count(40,R)>=2?2.34:4.8;break;
   case 'L10':v=ownAt(B,[31,18]).length?3.5:0;break;
   case 'L11':v=4.3;break;
   case 'L12':case 'L30':v=5.35;break;
   case 'L13':case 'L16':case 'L19':v=4.6;break;
   case 'L17':v=af('L36')?1.15:5;break;
   case 'L18':v=4.45;break;
   case 'L20':v=arLeft?4.65:1;break;
   case 'L21':v=3;break;
   case 'L22':v=has(40,R)?6.35:0;break;
   case 'L23':v=Math.min(3.25,controlled(B,cities).length*1.65);break;
   case 'L24':v=has(22,R)?6.88:0;break;
   case 'L25':v=3.4;break;
   case 'L28':v=2+arLeft*.5;break;
   case 'L31':v=who(12)===R&&who(14)===R?5.3:3.65;break;
   case 'L32':case 'L33':case 'L34':v=4.9;break;
   case 'L35':v=lead>5||lead===5&&S.diplomat===p?2200:-2200;break;
   case 'L36':v=safeLead?4.1:1.2;break;
   case 'L37':v=controlled(p,dip).length*3.65||1.6;break;
   case 'L38':v=S.alert<=3?6.5:3.3;break;
   case 'L39':v=a===R?4.6:2;break;
   case 'L40':v=Math.max(0,...S.discard.filter(k=>k!=='L40'&&!scoring(k)).map(k=>eventValue(k)));break;
   case 'L42':v=a===B?3.48:who(26)===R||S.vp>0?4.95:0;break;
   case 'L44':v=arLeft?2.7:.95;break
  }
  return a===p?v:-v
 }
 function actionValue(mode,n,id){
  return cached('act'+mode+n+(id==='C00'),()=>{
   switch(mode){
    case 'battle':return missionValue(battle(p,land,n,id==='C00'?id:''))*1.12;
    case 'coup':case 'dcoup':return missionValue(coup(p,mode==='coup'?land:dip,n));
    case 'mobil':{
     let g=S.mob[p]+1,m=mobil[g],pts=m[S.mob[q]<g?2:3]??0;
     return (10-m[1])/10*(pts*1.9+[0,1.35,3.62,1.05,2.7,.9,1.46,.55,2.55][g])+.55
    }
    case 'place':case 'dplace':{
     let u=T('place',p,{n:id==='C00'?4:n,diplomatic:mode==='dplace',bonus:id==='C00'&&mode==='place'?controlled(p,dip):[],id});
     let a=options(u).filter(o=>o.site).map(o=>placement(o.site,o.steps[0],u));
     if(!a.length)return -1;
     return .7*(u.n+u.bonus.length)+Math.min(4,Math.max(...a))*.56+(S.turn===7?.46:0)
    }
    default:return -2
   }
  })
 }
 function plan(){
  const head=t.type==='headline',a=legalHand(t);
  let left=S.ar===9?1:maxAR()-Math.max(0,S.ar)+1;
  let urgent=due.length>=left&&a.some(k=>due.includes(k));
  const actions=[];
  for(const id of a){
   let n=effective(p,id),event=eventValue(id,head),c=CARDS[id].col,forced=mustEvent(p,id)&&S.force[p]!==id&&!S.round.stuck[p];
   const modes=head?['event']:legalModes(p,id);
   for(let mode of modes){
    let v=mode==='event'?event:actionValue(mode,mode.startsWith('d')?4:n,id);
    if(mode!=='event'){
     if(v<500&&forced&&(mode!=='mobil'||c===Y))v+=event*(easy?.45:hard?.96:.82);
     if(mode==='mobil'&&forced&&c===q)v+=Math.min(5,Math.max(.32,-event*.35));
     if(id==='C00'&&v<500)v-=S.turn===7?3.7:1.04;
     if(c===p||c===W)v-=Math.max(0,event-n)*.24;
     if(['battle','coup','mobil'].includes(mode))v-=n*.12;
    }
    if(scoring(id)&&urgent&&v<500)v=600+Math.max(-100,v);
    if(hard&&forced&&event<0&&mode!=='mobil'&&v<500&&S.turn<7)v-=.24;
    if(head&&c===p)v+=.22*n;
    if(head&&hard&&privilege(p,4)&&S.heads[q]){
     const opponent=S.heads[q];
     if(opponent==='E13')v=scoring(id)?15:-(event+n);
     else if(id==='E13')v+=2;
     else if(n>CARDS[opponent].ops)v+=.48
    }
    actions.push({id,mode,v})
   }
  }
  const chosen=actions[best(actions,a=>a.v)];
  // 抗戰時先結算會改變版圖的日軍事件，按最新盤面重新選擇點數用途。
  if(!head&&hard&&era()===1&&chosen.v<500&&!['event','mobil'].includes(chosen.mode)&&
     ['E25','M01','M02','M04','M05','M06','M07','M11'].includes(chosen.id)&&
     S.force[p]!==chosen.id&&!S.round.stuck[p])chosen.mode='choose';
  return {kind:'play',id:chosen.id,mode:chosen.mode}
 }
 function menuValue(o){
  const j=o.steps[0],k=o.steps[1],i=o.site||j?.i;
  if(!j)return 0;
  if(j.type==='ops')return actionValue(j.mode,j.ops,j.id);
  if(j.type==='battle'||j.type==='coup')return missionValue(j);
  if(j.type==='menu')return j.label?.startsWith('棄掉一張')?(p===B?1.4:1):.85;
  if(j.type==='gain')return j.c===p?1.3:0;
  if(j.type==='select')return 1.2;
  if(j.type==='merge')return options(j).length?1.34:-1;
  if(j.type==='damage'){
   const a=options(j).filter(x=>x.site);
   let v=a.length?Math.max(...a.map(x=>harm(x.site,dieAt(x.site,x.steps[0].uid),j.n))):0;
   if(k?.op==='put')v+=valueAdd(k.i,k.c,k.n,k.newDie);
   return v
  }
  switch(j.op){
   case 'put':return valueAdd(i,j.c,j.n,j.newDie)+(k?.op==='infiltrate'?1.6:0);
   case 'pull':return harm(i,dieAt(i,j.uid),6);
   case 'reduce':{
    let v=harm(i,dieAt(i,j.uid));
    if(k?.op==='march')return v+(k.n<=3?1.53:.84);
    return v+(k?.op==='put'?valueAdd(k.i,k.c):0)
   }
   case 'force':return 1+eventValue(j.id)*-1;
   case 'discard':case 'exchange':case 'break':{
    const c=CARDS[j.id],hostile=c.col===q||c.col===Y;
    if(j.p===q&&j.op==='discard')return c.ops+(c.col===q?3:-1)-eventValue(j.id)*.45;
    if(k?.op==='moveChoice')return c.ops-.7*eventValue(j.id);
    if(j.op==='exchange')return c.col===q||c.col===W?-4:0;
    return (hostile?2.5:-.5)-c.ops*.55-.47*eventValue(j.id)+(k?.op==='vp'?2:0)
   }
   case 'replay':return eventValue(j.id);
   case 'block':return boardStats(j.v)[q].s+Math.max(0,-diff(j.v))*.25+priority(j.v);
   case 'vp':return j.n*(j.p===p?1.9:-1.9);
   case 'random':return j.p===q?2:-1.72;
   case 'bomb':return j.p===q?5:-5;
   case 'warlord':return weight(i)+power(i,W);
   case 'revolt':return near[i].filter(l=>has(l,Y)).length+power(i,W)*.58+(has(i,p)?2:0);
   case 'railMove':return power(i,p)+railReach(i,p).length*.32;
   case 'relocate':return j.sites.length?1:-1;
   case 'cut':return sum(j.edges[0].split('-').map(Number).map(l=>power(l,q)-power(l,p)));
   case 'coup':case 'fight':return 9;
   default:return 1
  }
 }
 function choice(o){
  const j=o.steps[0],i=o.site;
  if(t.type==='menu')return menuValue(o);
  if(!i)return 0;
  switch(t.type){
   case 'setup':case 'gain':case 'place':return placement(i,j,t);
   case 'damage':case 'transfer':return harm(i,dieAt(i,j.uid));
   case 'battle':return fightValue(j);
   case 'coup':return coupValue(j.list[0].steps[0]);
   case 'convertPick':{
    const d=dieAt(i,j.uid);
    return swing(i,changed(i,j.c,d.c))+(d.c===p?-1:d.c===q?1.6:.66)*d.n
   }
   case 'split':return 1+swing(i,changed(i,p))+j.j*.21+(has(i,q)?1.45:0)+.16*weight(i);
   case 'merge':return swing(i,changed(i,null,j.c))+(j.c===p?-2:j.c===q?1.1:.14);
   case 'select':return menuValue(o)+.21*weight(i);
   default:return 0
  }
 }
 if(t.type==='message'||t.type==='setup'&&!t.n)return {kind:'accept'};
 if(t.type==='extra')return {kind:mine.length?'extra':'accept'};
 if(t.type==='headline'||t.type==='turn')return plan();
 const list=options(t);
 if(t.type==='support'){
  const u=reinforce(t);
  const index=list.findIndex(o=>{
   const j=o.steps[0];
   return u?j?.type==='support'&&j.white===u.white&&j.a.join(',')===u.a.join(','):j?.op==='fight'
  });
  if(index<0)throw Error('無法確認會戰支援');
  return {kind:'choose',index}
 }
 // 確認已選政變、重擲古田會議的零點，不會在目標與確認間來回。
 if(t.type==='menu'&&['coup','fight'].includes(list[0]?.steps[0]?.op))return {kind:'choose',index:0};
 return {kind:'choose',index:best(list,choice,t.type==='place'||t.type==='setup'?noise*.55:noise)}
}
function applyDecision(d){
 switch(d.kind){
  case 'accept':{
   let t=now();
   if(t.private&&S.ai?.side===t.p&&S.ai.level===2){
    const seen=S.ai.intel?.turn===S.turn?S.ai.intel.scores:[];
    S.ai.intel={turn:S.turn,scores:unique([...seen,...t.cards.filter(scoring)])}
   }
   accept();return
  }
  case 'extra':{let p=current();S.q.shift();next(turn(p));run();return}
  case 'choose':choose(d.index);return;
  case 'play':play(current(),d.id,d.mode);run();return;
  default:throw Error('未知行動')
 }
}
