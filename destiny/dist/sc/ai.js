'use strict';
// 决策与执行分开。只读自己的牌、公开局势及规则引擎当下提供的选项。
// 同一个局面内快取估值。推算不改动版图、不抽牌、不预掷游戏骰。
const levels=['入门','标准','进阶','大师'];
const railNear=Object.fromEntries(land.map(i=>[i,near[i].filter(j=>tracks.includes(edge(i,j)))]));
const crossRail=new Set(land.filter(i=>rail(i)&&railNear[i].some(j=>zone(j)!==zone(i))));
function decide(t=now(),level=S.ai?.level??1,forecast=false,audit=null){
 const p=t.p,q=other(p),mine=S.hand[p],lead=p===R?S.vp:-S.vp;
 const master=level===3,hard=level>=2,easy=level===0,noise=[2.65,.62,.12,0][level];
 // 进阶红方专用修正：避免低胜率政变、落后时自压警戒、白送蓝方事件与后方空堆影响力。
 const redHard=hard&&p===R;
 const importance=[.22,.66,1,1][level],horizon=[0,.45,1,1][level],safeLead=leader()===p;
 const memo=new Map();
 function cached(k,fn){if(!memo.has(k))memo.set(k,fn());return memo.get(k)}
 function best(list,score,jitter=noise){
  let ix=-1,hi=-Infinity;
  for(let i=0;i<list.length;i++){
   const base=score(list[i],i),noiseTerm=forecast?0:(gameRandom()-.5)*jitter,v=base+noiseTerm;
   if(audit){
    const o=list[i],j=o.steps?.[0];
    audit.candidates.push({id:o.id||o.card,mode:o.mode,site:o.site,unit:j?.uid,label:o.label, ...o.evaluation,
     base,noise:noiseTerm,score:v,...(!Number.isFinite(v)?{excluded:String(v)}:{})})
   }
   if(v>hi){hi=v;ix=i}
  }
  if(ix<0)throw Error('找不到合法决策 '+t.type);
  if(audit)audit.selected=ix;
  return ix
 }
 const region=id=>+id.slice(1)-1,held=mine.filter(scoring),due=held.filter(id=>!S.round.seen.includes(id));
 const boardStats=z=>cached('region'+z,()=>stats(z));
 const diff=z=>boardStats(z)[p].pts-boardStats(z)[q].pts;
 const seenScore=z=>hard&&S.ai?.side===p&&S.ai.intel?.turn===S.turn&&S.ai.intel.scores.some(k=>region(k)===z&&!S.out.includes(k)&&!S.discard.includes(k));
 // 仅依公开弃牌、移出牌、驻场牌与己方手牌推算未见计分牌风险，绝不读取牌库或对手手牌。
 const publicPool=()=>cached('pool',()=>{
  const eras=['E',...(S.turn>=3?['M']:[]),...(S.turn>=5?['L']:[])];
  const cards=eras.flatMap(gameDeck);
  const known=new Set([...mine,...S.discard,...S.out,...S.active,...(S.heads[p]?[S.heads[p]]:[]),...(privilege(p,4)&&S.heads[q]?[S.heads[q]]:[])]);
  const unseen=new Set(cards.filter(k=>!known.has(k)));
  const oppCards=Math.max(1,handLimit()-Math.max(0,S.ar-1)-(S.ar>0?1:0));
  return {unseen,count:Math.max(1,unseen.size),oppCards}
 });
 const liveUnseen=id=>publicPool().unseen.has(id);
 function oppHoldProb(ids){
  if(!ids.length)return 0;
  const {count,oppCards}=publicPool();
  return ids.length>=count?.96:Math.min(.96,1-Math.pow(Math.max(0,1-ids.length/count),oppCards))
 }
 const priority=z=>cached('prio'+z,()=>{
  const baseOld=held.some(k=>region(k)===z)?1.45:seenScore(z)?1.3:S.turn===7?1.25:S.turn>=5?.8:.48;
  if(!horizon)return baseOld;
  if(held.some(k=>region(k)===z))return 1.45+.15*horizon;
  if(seenScore(z))return 1.38+.08*horizon;
  const live=['E0'+(z+1),...(S.turn>=5?['L0'+(z+1)]:[])].filter(liveUnseen);
  const prob=oppHoldProb(live);
  let target;
  if(S.turn===7)target=live.length?1.46:1.24;
  else if(live.length){
   const lateEast=z===2&&S.turn>=5&&liveUnseen('L03')?.18:0;
   const floor=S.turn===6?.86:S.turn===5?.68:S.turn===2?.66:.54;
   target=Math.max(floor,.56+.68*prob)+lateEast
  }else target=S.turn===6?.74:S.turn===5?.52:S.turn===4?.52:S.turn===3?.36:.3;
  return baseOld*(1-horizon)+target*horizon
 });
 const who=i=>cached('who'+i,()=>control(i));
 const starAdj=Object.fromEntries(land.map(i=>[i,near[i].filter(scoreStar).length]));
 const weight=i=>i>=40?1.4:1+(scoreStar(i)?.62:0)+near[i].length*.045+([19,26,38].includes(i)?.18:0)+
  horizon*((crossRail.has(i)?.14:0)+(railNear[i]?.length>=3?.1:0)+(!rail(i)&&starAdj[i]>=2?.11:0));
 // 第 3、4 回合预判第 4 回合末日本受降：东北有黄格放红 1，关内有黄格放蓝 1，台湾放蓝 2（M17 再加蓝 1）。
 function postSurrenderOwner(i,addC=null,remC=null,clearY=false){
  const nY=clearY?0:Math.max(0,count(i,Y)+(addC===Y)-(remC===Y));
  const nR=Math.max(0,count(i,R)+(addC===R)-(remC===R))+(i<10&&nY>0?1:0);
  const nB=Math.max(0,count(i,B)+(addC===B)-(remC===B))+(i>=10&&i!==30&&nY>0?1:0);
  const nW=Math.max(0,count(i,W)+(addC===W)-(remC===W));
  if(i===30)return (nB+1+(af('M17')?1:0))>Math.max(nR,nW)?B:nR>Math.max(nB+1+(af('M17')?1:0),nW)?R:null;
  const hi=Math.max(nR,nB,nW);
  if(!hi)return null;
  const tops=[R,B,W].filter((c,ix)=>[nR,nB,nW][ix]===hi);
  return tops.length===1&&tops[0]!==W?tops[0]:null
 }
 function surrenderDelta(i,addC=null,remC=null,clearY=false){
  if(!horizon||era()!==1||i>39||i===30)return 0;
  const sign=c=>c===p?1:c===q?-1:0;
  const before=postSurrenderOwner(i),after=postSurrenderOwner(i,addC,remC,clearY);
  if(before===after)return 0;
  const w=horizon*(S.turn===4?.64+.36*(Math.max(0,S.ar)/maxAR()):.3)*(redHard?1.35:1);
  return (sign(after)-sign(before))*w*(.68+(scoreStar(i)?.62:0)+(crossRail.has(i)?.2:0))
 }
 function severBonus(i,after){
  if(!horizon||i>39||!rail(i)||who(i)===p||after!==p)return 0;
  const activeLegs=railNear[i].filter(j=>!cut(edge(i,j)));
  if(activeLegs.length<2)return 0;
  const enemyRail=sum(activeLegs.filter(j=>!foe(j,q)).map(j=>power(j,q)));
  return enemyRail>=3?horizon*Math.min(.72,enemyRail*.085+(crossRail.has(i)?.2:0)):0
 }
 // 依某一地点的易手重新估算双方在场、支配、全控和战场数的净变化。
 function swing(i,to){
  const from=who(i);
  if(from===to)return 0;
  const sign=c=>c===p?1:c===q?-1:0;
  if(i>=40)return (sign(to)-sign(from))*2.5;
  return cached('swing'+i+to,()=>{
   const z=zone(i),a=boardStats(z),starBefore=scoreStar(i);
   const starAfter=star(i)||((i===30&&af('L18')&&to===B&&who(41)!==R||i===38&&af('E17')&&to===R)&&fieldCount(z)>0);
   const total=cached('fields'+z,()=>area(z).filter(scoreStar).length)-Number(starBefore)+Number(starAfter);
   const n=c=>a[c].n+(to===c)-(from===c),s=c=>a[c].s+(to===c&&starAfter)-(from===c&&starBefore);
   const pts=c=>{
    const b=other(c),r=regionRank(n(c),s(c),n(b),s(b),total);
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
 function anchorLockBonus(i,targetC,removesAll=true){
  if(!horizon||i>39||targetC!==q||!removesAll||count(i,q)!==1)return 0;
  if(star(i)&&who(i)===p&&!protectedField(i,q)){
   const eastLock=zone(i)===2&&S.turn>=5&&boardStats(2)[p].rank===3?1.65:0;
   return horizon*(.68+.46*priority(zone(i))+eastLock)
  }
  return !star(i)&&who(i)===q?horizon*.24:0
 }
 function valueAdd(i,c=p,n=1,newDie=false,uid){
  const d=!newDie&&(uid?dieAt(i,uid):of(i,c).find(x=>x.n<6));
  const more=!d||d.n+n>6&&room(i),after=more?changed(i,c):who(i);
  let v=swing(i,after)+(more?surrenderDelta(i,c)+severBonus(i,after):0),self=c===p;
  if(!self){
   const threatens=has(i,q)?1.25:has(i,p)?-1.5:c===Y&&p===R&&era()===0&&rail(i)?.28:0;
   return v+(c===q?-1:threatens*weight(i))+(c===W&&p===B&&has(i,B)?.7:0)
  }
  let plus=.47*n+(more?.35:0);
  if(i>39){
   let dipBonus=has(i,q)?.88:.1;
   if(hard){
    if(i===40&&p===R&&count(40,R)===1&&d&&d.n>=2&&S.turn>=3&&!done('L07')&&liveUnseen('L07'))dipBonus+=d.n>=3?2.4:1.35;
    if(i===40&&p===R&&!has(40,R)&&held.includes('L22'))dipBonus+=2.8;
    if(who(i)===q&&after!==q&&(S.turn>=4&&(held.includes('L37')||liveUnseen('L37'))||i===41&&(af('L18')||S.turn>=4&&liveUnseen('L08')||S.turn<=3)))dipBonus+=S.turn>=4?1.75:1.15;
    if(after===p&&who(i)!==p&&(held.includes('L37')||S.turn>=4&&liveUnseen('L37')))dipBonus+=held.includes('L37')?3.2:1.25
   }
   return v+plus+dipBonus
  }
  const hostile=has(i,q),tension=near[i].filter(j=>has(j,q)||era()===1&&has(j,Y)).length;
  plus+=weight(i)*(.23+(hostile?.36:0)+Math.min(3,tension)*.09);
  if(!has(i,p)&&!near[i].some(j=>has(j,p)))plus+=.34;
  if(horizon){
   // 颗数决定控制，点数只用于前线会战与铁路机动预备队，避免在后方已控格空堆点数。
   if(!more&&has(i,p)&&who(i)===p&&!peace(i)){
    const front=hostile||tension>0;
    if(front)plus+=Math.min(.42,tension*.16)+(rail(i)&&crossRail.has(i)&&power(i,p)<4?.22:0);
    else plus-=.18*horizon+(redHard?.5:0)
   }
   if(redHard&&era()<=1){
    // 进阶红方偏重非铁路根据地与关键铁路咽喉，避免在华东铁路网正面硬耗。
    if(!rail(i)&&i!==30&&who(i)!==B)plus+=.38;
    if([16,23,33,35,12,14].includes(i)&&has(i,B))plus+=.28
   }
   if(!safeLead&&S.alert<=3&&star(i)&&hostile&&who(i)!==p)plus-=1.2;
   // 战略布局潜伏布子：在未受保护的敌控战场植入第一颗己骰，取得后续撤星或转移权。
   if(!has(i,p)&&star(i)&&who(i)===q&&!protectedField(i,p)){
    const hasOps=mine.some(k=>!scoring(k)&&effective(p,k)>=2)||S.diplomat===p&&S.ready;
    const eastBreak=zone(i)===2&&S.turn>=5&&boardStats(2)[q].rank===3?1.45:0;
    plus+=horizon*((hasOps?.48:.22)*priority(zone(i))+eastBreak)
   }
   // 在缺乏安全落点的重要战区建立第一个纯净一般格基地，供后续立星或移入战场。
   if(!has(i,p)&&!star(i)&&!hostile&&!blockedField(i)&&after===p){
    const hasPad=cached('pad'+zone(i),()=>area(zone(i)).some(k=>!star(k)&&who(k)===p&&!has(k,q)));
    if(!hasPad)plus+=horizon*(.28+(!rail(i)?.14:0))*priority(zone(i))
   }
  }else if(!easy&&!safeLead){
   if(has(i,p)&&who(i)===p&&!peace(i))plus+=Math.min(1,tension*.42)+(rail(i)&&power(i,p)<5?.47:0);
   if(!safeLead&&S.alert<=3&&star(i)&&hostile&&who(i)!==p)plus-=1.2;
  }
  if(more&&who(i)===p)plus+=hostile?.94:.35;
  if(d&&d.n+n===6&&room(i))plus+=.36;
  if(i===38&&af('E17')||i===19&&af('M27')||i===26&&af('L34'))plus+=.42;
  if(after!==p&&hostile&&power(i,p)+n<power(i,q)&&!(horizon&&!has(i,p)&&star(i)&&!protectedField(i,p)))plus-=.24;
  if(held.some(id=>region(id)===zone(i)))plus+=importance*.4;
  return v+plus
 }
 function placement(i,j={},u=t){
  const c=j.c||p;
  let v=valueAdd(i,c,j.n||1,j.newDie,j.uid);
  if(u.type==='place'){
   const cost=placeCost(i,p,u.diplomatic)-(u.bonus.includes(ally(i))?1:0);
   const unitCost=Math.max(1,cost);
   v/=unitCost;if(!cost)v+=1.2;
   if(hard&&u.diplomatic&&u.n>unitCost&&c===p){
    const rem=u.n-unitCost,grow=of(i,p).find(x=>x.n<6);
    if(i===40&&p===R&&count(40,R)===1&&grow&&7-grow.n<=Math.floor(u.n/unitCost)&&S.turn>=3&&!done('L07')&&liveUnseen('L07'))v+=1.45;
    const otherDip=dip.filter(k=>k!==i&&canAdd(k,p)&&placeCost(k,p,true)<=rem);
    if(otherDip.length)v+=.34*Math.max(0,...otherDip.map(k=>valueAdd(k)/placeCost(k,p,true)))
   }
   // 多点协同推算：桥接下一格、凑满 6 点溢位夺控，以及同一张牌连抢两格跨越支配／全控门槛。
   if(horizon&&u.n>unitCost&&c===p&&i<=39){
    const rem=u.n-unitCost;
    if(!has(i,p)){
     const opportunities=near[i].filter(k=>!link(k,p)&&canAdd(k,p)&&placeCost(k,p)<=rem);
     v+=.38*horizon*Math.max(0,...opportunities.map(k=>valueAdd(k)/placeCost(k,p)))
    }
    const grow=of(i,p).find(x=>x.n<6);
    if(room(i)&&grow&&changed(i,p)!==who(i)){
     const need=7-grow.n;
     if(need>=2&&need*unitCost<=u.n)
      v+=horizon*Math.max(0,swing(i,changed(i,p))+severBonus(i,changed(i,p)))/need*.86
    }
    const from=who(i),after=(!grow||grow.n+1>6&&room(i))?changed(i,p):from;
    if(after!==from&&rem>=1){
     const z=zone(i),a=boardStats(z);
     const nP1=a[p].n+(after===p)-(from===p),nQ1=a[q].n-(from===q);
     if(nP1===nQ1||nP1+1===nQ1){
      const second=area(z).some(k=>k!==i&&!has(k,p)&&!has(k,q)&&!has(k,Y)&&canPlace({...u,n:rem},k));
      if(second){
       const total=cached('fields'+z,()=>area(z).filter(scoreStar).length);
       const rP1=regionRank(nP1,a[p].s,nQ1,a[q].s,total),rQ1=regionRank(nQ1,a[q].s,nP1,a[p].s,total);
       const rP2=regionRank(nP1+1,a[p].s,nQ1,a[q].s,total),rQ2=regionRank(nQ1,a[q].s,nP1+1,a[p].s,total);
       const jump=((thresholds[z][rP2-1]||0)-(thresholds[z][rP1-1]||0))-((thresholds[z][rQ2-1]||0)-(thresholds[z][rQ1-1]||0));
       if(jump>0){
        const l03=(z===2&&S.turn>=5&&(rP2===3&&held.includes('L03')||rQ1===3&&rQ2<3))?4.5:0;
        v+=horizon*(.5*jump*priority(z)*importance+l03)/unitCost
       }
      }
     }
    }
   }
  }
  if(u.type==='gain'&&u.after?.some(s=>s.type==='split')&&room(i)&&c===p&&changed(i,p)!==who(i)&&(power(i,p)+(j.n||1)>=2||u.n>=2))
   v+=.55*Math.max(0,swing(i,changed(i,p))+severBonus(i,changed(i,p)));
  if(u.type==='setup'){
   if(p===R&&[19,38].includes(i)&&power(i,p)<2)v+=1.05;
   if(p===B&&[26,37,27].includes(i)&&who(i)!==p)v+=1.18;
   if(horizon&&S.fields?.some(f=>f.i===i)&&who(i)!==p&&!has(i,q)&&!has(i,Y))v+=1.22*horizon;
   if(horizon&&p===B&&[26,27,37].includes(i)&&who(i)===null&&has(i,B)&&room(i)){
    const d=of(i,B)[0];if(d&&7-d.n<=u.n)v+=1.28*horizon
   }
   if(i===26&&p===R&&who(i)===B)v+=.46;
   if(rail(i)&&p===R&&i!==38&&!scoreStar(i))v-=.25;
   if(S.fields&&!star(i)&&!has(i,p)&&!has(i,q)&&!has(i,Y))v+=importance*(held.some(k=>region(k)===zone(i))?.78:.24)
  }
  if(c===p&&pool(c)===0&&(j.newDie||!has(i,p)))v-=1.25;
  return v
 }
 function harm(i,d,n=1){
  if(!d)return -10;
  let sign=d.c===p?-1:d.c===q?1:d.c===W&&p===B&&has(i,B)?-.32:.22;
  const killed=d.n<=n;
  return sign*(Math.min(d.n,n)*.68+.15*weight(i))+
   (killed?swing(i,changed(i,null,d.c))+surrenderDelta(i,null,d.c)+anchorLockBonus(i,d.c,true)+sign*.48*weight(i):0)
 }
 function coupValue(u){
  const {i,ops,safe}=u,a=dieAt(i,u.a),b=dieAt(i,u.b);
  let margin=a.n+ops-b.n+(p===R&&b.c===Y&&af('M25')?1:0)-(i===30&&p===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
  let chance=0;
  for(let x=0;x<10;x++)chance+=Math.max(0,Math.min(10,x+margin));
  chance/=100;
  // 依最新规则：白骰无额外影响；非停战区 ★ 成功降警戒、失败无惩罚；停战区 ★ 成功升警戒、失败对手 +1 VP。
  const front=Number(violatesFront(p,i,b.c)),before=lead-front;
  if(before<=-20)return -2300;
  const ahead=before>0||before===0&&S.diplomat===p;
  const extra=coupHasExtra(i,b.c),inTruce=peace(i),failVP=extra&&inTruce?1:0;
  const loss=!failVP?0:before-failVP<=-20?2300:(hard?vpScale(q,failVP):2.45)*failVP;
  const gain=swing(i,changed(i,p,b.c))+surrenderDelta(i,p,b.c)+anchorLockBonus(i,b.c,true)+
   b.n*(b.c===q?1.47:.88)+.55;
  const winAlert=!extra?0:inTruce
   ?(S.alert>=5?0:(ahead?-1.1:1.55)*(S.alert<=3?1.65:1)*importance)
   :(S.alert===2?(ahead?(chance>=.45?920:20):-1000):(ahead?.65:-1.65)*(S.alert===3?2.2:1)*importance);
  const failAlert=0;
  let redFix=0;
  if(redHard){
   if(chance<.5)redFix-=(.5-chance)*(safe?3:failVP?6.5:4.5);
   if(extra&&!inTruce&&!ahead&&S.alert<=3)redFix-=chance*(S.alert<=2?40:3);
  }
  return chance*(gain+winAlert)+(1-chance)*((safe?0:harm(i,a,6))+failAlert-loss)+(u.optional||hard?0:.25)-2.45*front+redFix
 }
 // 支援只新增不撤回。每一步以同一组合法性检查和战力修正比较。
 function reinforce(u,record=null){
  const f=forceData(u),mandatory=!f.att.some(([j,d])=>d.c===p)&&u.id!=='M37';
  if(easy&&!mandatory&&u.a.length>=2)return null;
  let choice=null,high=mandatory?-Infinity:0;
  const tryAdd=v=>{
   let g=forceData(v),delta=g.A+g.mod-f.A-f.mod;
   if(record)record.push({a:v.a,white:v.white,delta});
   if(delta>high){choice=v;high=delta}
  };
  for(let j of cached('bsup:'+u.p+':'+u.i+':'+(u.local?1:0)+':'+u.id,()=>baseSupport(u,u.i))){
   if(u.a.includes(j)||u.id!=='M37'&&u.origin===j)continue;
   let a=[...u.a,j];if(supportOK(u,u.i,a))tryAdd({...u,a})
  }
  if(!mandatory&&u.id==='M15'&&!u.white)for(let j of near[u.i])if(has(j,W))tryAdd({...u,white:j});
  return choice
 }
 function fightValue(u){
  const {i,vs,id}=u;
  return cached('fv:'+i+':'+vs+':'+u.limit+':'+id+':'+(u.origin||0)+':'+(u.mod||0)+':'+(u.local?1:0)+':'+(u.allNear?1:0)+(id==='M37'?':'+power(u.origin,W):''),()=>{
   let cur=u,k=0,v;
   while(k++<42&&(v=reinforce(cur)))cur=v;
   const f=forceData(cur);
   if(!f.A)return -100;
   const captures=f.def.reduce((n,d)=>n+d.n,0);
   const convertV=vs===q?1.38:.83,field=weight(i),toSide=id==='M37'?null:p;
   const surr3=surrenderDelta(i,toSide,vs,true),lock3=anchorLockBonus(i,vs,count(i,vs)<=f.def.length);
   const full=1.55+captures*convertV+Math.max(0,swing(i,toSide))+surr3+lock3;
   const meritCap=horizon&&S.merit[p]>=5;
   const meritV=meritCap?.25:2.48+(!safeLead&&S.merit[p]===0?1.15:0);
   const wipe2=captures<=2?.6*(surrenderDelta(i,null,vs,true)+anchorLockBonus(i,vs,count(i,vs)===1)):0;
   const m37Gain=id==='M37'?(canAdd(i,p)||captures<=2?Math.max(.85,valueAdd(i,p,1)):0):0;
   const outcomes=id==='M37'
    ?[cur.a.length?-1.45:-.75,cur.a.length?-.95:-.45,-.12,meritV+.92*field+wipe2+m37Gain,meritV+full+m37Gain]
    :[-2.4-power(i,p)*1.3,-2.25,-.34,meritV+.92*field+wipe2,meritV+full];
   // d10 是 0..9，逐一算出各种比值的结果，不接触实际掷骰。
   // 警戒 2 时本回合若无战功，就会立即和平。领先方应以静制动守住停战，落后方则须全力破局。
   const quiet=S.merit.R===0&&S.merit.B===0;
   const edge=S.alert===2&&quiet,arLeft=maxAR()-Math.max(0,S.ar);
   const reopen=(safeLead?-1:1)*importance*(S.alert===2?2.6:1.15);
   const edgeSwing=!horizon?(safeLead?-1:1)*importance*(S.ar>=maxAR()?5:1.5):
    safeLead?-horizon*(arLeft===0?15:arLeft<=2?8.5:lead>=4?4.5:2.4):
    importance*(arLeft===0?24:arLeft===1?10:arLeft===2?4.8:2.2);
   const treaty=vs===q&&af('L36');
   if(treaty&&lead<=-18)return -2300;
   const front=vs===q&&af('M31')&&!S.round.m31Paid;
   const before=lead-(treaty?2:0)-(front?1:0);
   if(before<=-20)return -2300;
   // L10 与 L32 依战后地点控制判定。2:1 时必须能清掉守军且原地有己骰。
   const canCapture=(id==='L10'||id==='L32')&&has(i,p)&&diceControl(dice(i).filter(d=>!f.def.includes(d)))===p;
   const shock=id==='L32'?sum(NE.filter(j=>j!==8).map(j=>Math.min(2,power(j,B))))*.86:0;
   let value=0,ends=0;
   for(let x=0;x<10;x++)for(let y=0;y<10;y++){
    const a=Math.max(0,f.A+f.mod+x),d=f.D+y;
    const {res,raises}=battleResult(i,a,d);
    const earns=res>0||res<0&&vs===q;
    let sc=outcomes[res+2];
    if(raises&&S.alert<5)sc+=reopen;
    if(edge&&(raises||earns))sc+=edgeSwing;
    if(id==='L10'||id==='L32'){
     const taken=res===2||res===1&&canCapture&&Math.max(1,a-2*d)>=captures;
     if(id==='L32'&&(i===8?taken:who(8)===R))sc+=shock;
     if(id==='L10'&&taken){sc+=4.9;if(before>=18)ends++}
    }
    if((id==='M15'||id==='M37')&&res>0||id==='E20'&&res===2){sc+=2.45;if(before>=19)ends++}
    if(id==='L33'&&res>0){sc+=4.9;if(before>=18)ends++}
    if(id==='L17'&&res<=0){sc-=2.45;if(before<=-19)ends--}
    value+=sc/100
   }
   if(Math.abs(ends)===100)return Math.sign(ends)*2300;
   value+=ends*.25;
   if(vs===q)value-=(treaty?4.9:0)+(front?2.45:0);
   return value
  })
 }
 function missionValue(u){return Math.max(-20,...options(u).map(o=>o.site?u.type==='battle'?fightValue(o.steps[0]):coupValue(o.steps[0].list[0].steps[0]):0))}
 // 已知的直接得分可在国运到达 20 时抢先结束对局。
 function directPoints(id,a,head){
  switch(id){
   case 'E06':return who(26)===B&&who(37)===B?1:0;
   case 'E08':return who(27)===B?1:0;
   case 'E13':return !head&&p===R?1:0;
   case 'E19':case 'E31':case 'E32':case 'M23':case 'M31':case 'L28':return 1;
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
 // 从受益方视角估值。进阶 AI 依当下国运逼近 20 VP、和平警戒临界与终局回合动态调整每点 VP 与警戒升降价值。
 function vpScale(a,n=1){
  if(!hard)return 2.45;
  const cur=a===R?S.vp:-S.vp,tot=cur+n,brink=Math.max(Math.abs(cur),Math.abs(tot));
  const peaceEdge=S.alert===2&&Math.abs(cur)<=4?.28:S.alert===3&&Math.abs(cur)<=2?.12:0;
  const lateEdge=S.turn===7?.22:S.turn===6?.08:0;
  return 2.45*(1+Math.max(0,brink-12)*.045+peaceEdge+lateEdge)
 }
 function eventVP(a,n){
  const total=(a===R?S.vp:-S.vp)+n;
  return total>=20?2300:total<=-20?-2300:n*vpScale(a,n)
 }
 function alertShift(a,toAlert){
  const clamped=Math.min(5,Math.max(1,toAlert));
  if(!hard||clamped===S.alert)return 0;
  const cur=a===R?S.vp:-S.vp,aLeads=cur>0||cur===0&&S.diplomat===a;
  if(clamped===1)return aLeads?2150:-2150;
  const quiet=!S.merit.R&&!S.merit.B,step=clamped-S.alert;
  if(step<0){
   const truceBoost=clamped===2&&quiet?2.1:clamped<=3?.95:.55;
   return (aLeads?1:-1.15)*(-step)*truceBoost*(1+Math.min(1.2,Math.abs(cur)*.08))
  }
  const unlock=S.alert===2?(quiet?2.4:1.35):.65;
  return (aLeads?-.9:1.1)*step*unlock
 }
 function cloneSandbox(live,omitId){
  const hand={R:[],B:[]};hand[p]=mine.filter(k=>k!==omitId);
  const r=live.round;
  return {turn:live.turn,ar:live.ar,alert:live.alert,vp:live.vp,diplomat:live.diplomat,ready:live.ready,
   uid:live.uid,expansion:live.expansion,fields:live.fields?live.fields.slice():undefined,pastLayouts:(live.pastLayouts||[]).slice(),
   brokenRails:(live.brokenRails||[]).slice(),hand,heads:{},
   board:live.board.map(xs=>xs.map(d=>({...d}))),active:live.active.slice(),fired:omitId?[...live.fired,omitId]:live.fired.slice(),
   merit:{...live.merit},mob:{...live.mob},out:live.out.slice(),discard:live.discard.slice(),last:omitId||live.last,
   round:{...r,cuts:(r.cuts||[]).slice(),layout:(r.layout||[]).slice(),fieldBlocks:r.fieldBlocks?r.fieldBlocks.slice():undefined,
    tries:{...(r.tries||{})},extra:{...(r.extra||{})},penalty:{...(r.penalty||{})},
    noPlace:{R:(r.noPlace?.R||[]).slice(),B:(r.noPlace?.B||[]).slice()},
    noBattle:{R:(r.noBattle?.R||[]).slice(),B:(r.noBattle?.B||[]).slice()},
    stuck:{...(r.stuck||{})},seen:(r.seen||[]).slice(),m31Paid:r.m31Paid||false},
   force:{...(live.force||{})},ai:live.ai,log:[],q:[],winner:null}
 }
 const safeOps=['put','reduce','pull','convert','split','merge','vp','bonus','merit','ifSplit','from','setAlert','infiltrate','alarm','nearLoss','yellow','clear','lost','cut','attr','block','cardField','starEvent','march','revolt','railMove','relocate','land','passDip','railEdit'];
 function drainDeterministic(subLevel=Math.min(level,2)){
  let mission=0,guard=0;
  while(!S.winner&&S.q.length&&guard++<96){
   checkActive();
   const task=S.q.shift();
   if(task.type==='do'){
    if(safeOps.includes(task.op))perform(task);
    continue
   }
   if(task.type==='battle'||task.type==='coup'){
    mission=decide(task,subLevel,true).value;
    break
   }
   if(!interactive.includes(task.type))continue;
   const list=options(task);
   if(!list.length)continue;
   const decision=decide(task,subLevel,true),o=list[decision.index];
   if(!o)continue;
   if(task.type==='layout'&&task.mode==='shiftField'&&!task.from){S.q.unshift({...task,from:o.site});continue}
   if(task.type==='layout'||task.type==='draft'){applyField(task,o.site);continue}
   next(o.steps)
  }
  return mission
 }
 function remaining(a,head){
  if(head||S.ar<=0)return maxAR();
  return Math.max(0,maxAR()-S.ar+(p===R&&a===B&&S.ar<=maxAR()?1:0))
 }
 function extraTurnValue(a,id,head){
  if(S.round.extra[a]||privilege(a,8)||S.ar===9||S.round.stuck[a])return 0;
  if(p!==a)return 1.4;
  const left=remaining(a,head),hand=mine.filter(k=>k!==id);
  if(hand.length+Number(S.ready&&S.diplomat===a)<=left||!hand.length)return 0;
  if(due.length===left+1)return 7;
  return hand.some(k=>scoring(k)||CARDS[k].col!==q&&effective(p,k)>=2)?S.turn===7?3.5:2.4:1
 }
 // 只在公开盘面副本执行明确列入的事件。情报、抽牌、洗牌和掷骰均不执行。
 // 子决策使用同一个选点器，去除随机扰动。每一步重新计算可用支援、控制及槽位。
 function previewEvent(id,a,head){
  const live=S,b=other(a),direction=a===R?1:-1;
  const before=zones.map((_,z)=>boardStats(z));
  const scale=zones.map((_,z)=>S.turn===7||held.some(k=>region(k)===z)||seenScore(z)?1.9:
   Math.max(.55,(priority(z)+.16)*importance));
  const knownEast=held.includes('L03')||seenScore(2);
  try{
   S=cloneSandbox(live,id);S.round.m31Paid=false;S.ai=a===p?live.ai:undefined;
   if(CARDS[id].stay&&!af(id))S.active.push(id);
   if(id==='L24'||id==='L33')cancel('L46');
   if(af('M31')&&['E05','E12'].includes(id))vp(a,-1);
   const flow=S.winner?[]:id==='E14'||id==='M22'?[select(a,cardName(id),land.filter(i=>(id==='E14'||i!==30)&&room(i)&&(has(i,B)||id==='M22'&&has(i,Y))),[put(a,'@',R,2),step('infiltrate',a,{i:'@',ops:2,safe:true})])]:id==='L45'?[coup(a,land,1,{ignore:true,optional:true})]:effects(id,a,p,head);
   if(!S.winner)next(flow);
   let mission=drainDeterministic();
   if(S.winner)return S.winner===a?2300:-2300;
   if(Math.abs(mission)>=500)return mission;
   // 以整次部署前后的版图差估值，避免多次加点重复计入同一次支配或全控。
   const dVP=(S.vp-live.vp)*direction,dMerit=(S.merit[a]-live.merit[a])-(S.merit[b]-live.merit[b]);
   let gain=dVP*vpScale(a,dVP)+dMerit*(hard?vpScale(a,dMerit)*.88:2.1);
   const cur=a===R?live.vp:-live.vp,aLeads=cur>0||cur===0&&live.diplomat===a;
   const quiet=!live.merit.R&&!live.merit.B;
   if(hard&&quiet&&(S.merit.R||S.merit.B)&&live.alert===2){
    const remAll=remaining(R,head)+remaining(B,head);
    gain+=(aLeads?-1:1)*(remAll<=2?6.5:2.8)
   }
   if(hard&&S.alert!==live.alert){
    const step=S.alert-live.alert;
    gain+=step<0?(aLeads?1:-1.1)*(-step)*(S.alert===2&&quiet?1.8:.75):(aLeads?-.75:.95)*step*(live.alert===2?1.4:.55)
   }
   if(hard&&(S.diplomat!==live.diplomat||S.ready!==live.ready)){
    if(S.diplomat===a&&live.diplomat!==a){
     gain+=(live.ready&&remaining(b,head)>0?1.85+.35*controlled(b,dip).length:.45)+
      (S.ready?2.35+.4*controlled(a,dip).length:live.turn<7?1.85+.35*controlled(a,dip).length:0)+
      (live.turn===7?eventVP(a,2):live.alert===2&&live.vp===0?2.8:0)
    }else if(S.diplomat===a&&S.ready&&!live.ready)gain+=2.35+.4*controlled(a,dip).length
   }
   const surrW=hard&&era()===1?(live.turn===4?.64+.36*(Math.max(0,live.ar)/maxAR()):.3):0;
   for(const i of all){
    const old=live.board[i],cur=dice(i);
    if(old.length===cur.length&&old.every((d,k)=>d.c===cur[k].c&&d.n===cur[k].n))continue;
    const cost=xs=>sum(xs.map(d=>signFor(a,d.c)*(.57*d.n+.26)+(d.c===Y&&surrW&&i>=10&&i<=39&&i!==30?signFor(a,B)*.42*surrW:0)));
    const loss=signFor(a,control(i))-signFor(a,diceControl(old));
    gain+=cost(cur)-cost(old)+loss*(i>=40?2.5:.48)
   }
   for(let z=0;z<4;z++){
    const start=before[z],end=stats(z),delta=end[a].pts-end[b].pts-start[a].pts+start[b].pts;
    gain+=delta*scale[z];
    if(z===2&&S.turn>=5&&!S.out.includes('L03')&&!S.discard.includes('L03')){
     const controlGain=c=>Number(end[c].rank===3)-Number(start[c].rank===3);
     gain+=(knownEast?18:4)*(controlGain(a)-controlGain(b))
    }
   }
   return gain+mission
  }finally{S=live}
 }
 function redLate(id,head){
  const redLeft=remaining(R,head),blueLeft=remaining(B,head);
  const future=7-S.turn,tempo=Math.min(1,(blueLeft+future*maxAR())/6);
  if(id==='L20')return blueLeft?2.45+Math.min(2.2,blueLeft*.55):.35;
  if(id==='L28'){
   const denial=blueLeft?Math.min(1,.4+.16*blueLeft)*bestOf([0,1,2,3],z=>blockValue(z,false)):0;
   return eventVP(R,1)+denial
  }
  const v=previewEvent(id,R,head);
  if(Math.abs(v)>=500)return v;
  const cancelSweep=()=>af('L46')?.6+Math.min(3,controlled(B).filter(i=>star(i)&&has(i,R)).length*1.2):0;
  switch(id){
   case 'L24':return v+cancelSweep()+(!done('L09')&&liveUnseen('L09')?.55*tempo:0);
   case 'L27':{
    const bases=controlled(R).filter(i=>!star(i)&&canAdd(i,R));
    const split=bases.some(i=>count(i,R)===1&&power(i,R)>=3&&room(i));
    const opportunity=future+(!S.round.land?Math.min(1,redLeft*.4):0);
    return v+(bases.length?1.45:.45)*opportunity+(split?.7:0)*Math.min(1,opportunity)
   }
   case 'L29':{
    const targets=[37,26,25].filter(i=>has(i,B)||has(i,W)).length;
    const access=control(36)===R||canAdd(36,R)&&count(36,B)<2;
    return v+(access?targets*.65*Math.min(1,(redLeft+future*maxAR())/5):0)
   }
   case 'L30':return v+extraTurnValue(R,id,head);
   case 'L31':return v+(!done('L16')&&liveUnseen('L16')?.65*tempo:0);
   case 'L33':return v+cancelSweep();
   case 'L34':{
    const cancelFleet=af('L15')?.65+1.4*tempo:0;
    const penalty=control(26)===R?1:has(26,R)||room(26)?.35:0;
    return v+cancelFleet+Math.min(4.6,.55*(blueLeft+future*maxAR()))*penalty
   }
   default:return v
  }
 }
 // 估计此回合仍能阻止的放置影响力与进攻。被其他牌封锁的区域不重复计算。
 function blockValue(z,withBattle,level=S.alert){
  const defender=withBattle?R:B;
  const places=(S.round.noPlace?.[defender]||[]).includes(z)?0:
   area(z).filter(i=>canPlace({p:defender,n:4},i)).reduce((n,i)=>n+(who(i)!==defender&&star(i)?1:.35),0);
  const attacks=withBattle&&!pausedZone(z,level)?battleSites(battle(R,area(z),4)).length:0;
  return Math.min(2.9,places*.31+Math.min(1.45,attacks*.57))*(.65+.35*priority(z))
 }
 function blueLate(id,head){
  const redLeft=remaining(R,head),blueLeft=remaining(B,head);
  const future=Math.min(1,(redLeft+Math.max(0,7-S.turn)*maxAR())/5);
  const ahead=leader()===B,quiet=!S.merit.R&&!S.merit.B;
  if(id==='L05'){
   // 只用公开版图及未见牌分布估计两张情报的价值，不读红方手牌。
   const loss=bestOf(ownAt(B).filter(i=>has(i,R)),i=>bestOf(of(i,R),d=>
    resultValue(B,{i,units:damaged(dice(i),d.uid)})));
   const pool=publicPool(),red=[...pool.unseen].filter(k=>CARDS[k].col===R).length;
   const chance=1-(1-red/pool.count)**Math.min(2,pool.oppCards);
   return loss+((redLeft||S.turn<7) ? .35+1.65*chance : 0)
  }
  if(id==='L14'){
   const after=Math.max(2,S.alert-1);
   const denied=redLeft?Math.min(1,.4+.16*redLeft)*bestOf([0,1,2,3],z=>blockValue(z,true,after)):0;
   if(after===S.alert)return denied;
   // 最低降到 2。仅双方无战功、回合末未再开战才可能由 2 降到 1。
   const noReply=p===B&&!head&&!due.length&&!redLeft&&!blueLeft&&
    (S.ar===9||!S.round.extra.R&&!S.round.extra.B&&!privilege(R,8)&&!privilege(B,8));
   const peaceValue=quiet&&after===2?(noReply?900:Math.max(1.6,5-.54*(redLeft+blueLeft))):.85;
   return denied+(ahead?1:-1)*peaceValue
  }
  if(id==='L17'&&af('L36')&&S.vp>=18)return -eventVP(R,2);
  const v=previewEvent(id,B,head);
  if(Math.abs(v)>=500)return v;
  switch(id){
   case 'L11':{
    const threat=has(30,R)||near[30].some(i=>has(i,R)&&!foe(i,R));
    return v+(threat&&has(30,B)?future*(scoreStar(30)?1.65:.8):0)
   }
   case 'L12':return v+extraTurnValue(B,id,head);
   case 'L15':{
    const targets=[26,27,28,29,37,38,39].filter(i=>has(i,B)&&
     baseSupport({p:R},i).some(j=>[24,25,35,36].includes(j)||river.includes(edge(i,j))));
    const vulnerable=targets.reduce((n,i)=>n+(star(i)?1:.55),0);
    const cancellation=liveUnseen('L34')?oppHoldProb(['L34']):0;
    return v+future*Math.min(2.35,vulnerable*.7)*(1-cancellation)
   }
   case 'L17':{
    if(S.alert===5)return v;
    const projected=S.vp+(af('L36')?2:0),blueLeads=projected<0||projected===0&&S.diplomat===B;
    return v+(blueLeads?-1:1)*((5-S.alert)*.55+(quiet&&S.alert===2?2.5:0))
   }
   default:return v
  }
 }
 // 进阶 AI 动态浮动评分：依当下盘面控制、天命国运／大局警戒、剩余回合与己方手牌即时重算，不依赖固定常数。
 function yellowFloating(id,head){
  if(id==='E26'){
   const shanghai=has(27,B)?resultValue(q,{i:27,units:reinforceAt(27,Y,2,of(27,B).reduce((xs,d,ix)=>ix===0?damaged(damaged(xs,d.uid),d.uid):xs,dice(27)))}):resultValue(q,{i:27,units:reinforceAt(27,Y,2)});
   const northY=resultValue(q,{i:14,units:reinforceAt(14,Y,2)});
   const hangzhou=who(30)===Y?resultValue(q,{i:29,units:reinforceAt(29,Y,1)}):0;
   const pay=p===B?(mine.some(k=>k!=='E26'&&!scoring(k)&&effective(B,k)>=2)?Math.min(shanghai,2.4-eventVP(B,1)):shanghai):Math.min(shanghai,1.9);
   return -(Math.max(pay,northY)+hangzhou)
  }
  if(id==='M12'){
   const bestHit=side=>{
    const sites=controlled(side);
    if(!sites.length)return 1.6;
    const hi=Math.max(...sites.map(j=>power(j,side)));
    return Math.min(2.6,bestOf(sites.filter(j=>power(j,side)===hi),j=>{
     const d=of(j,side)[0];
     return -resultValue(side,{i:j,units:d?damaged(damaged(dice(j),d.uid),d.uid):dice(j)})
    }))
   };
   return -(p===q?-bestHit(q):bestHit(p))
  }
  let v=previewEvent(id,q,head);
  if(Math.abs(v)>=500)return -v;
  if(id==='E27'){
   const lockTurns=Math.max(.35,Math.max(0,5-S.turn)-1+remaining(B,head)/maxAR());
   const blueNorth=ownAt(B,north).length*.28+(liveUnseen('E22')?.45:0);
   v+=(q===R?1:-1)*Math.min(2.2,(.55+blueNorth)*lockTurns*.55)
  }
  if(id==='E28'&&remaining(p,head)>0)v+=.45;
  if(id==='M03'&&af('E09')){
   const span=Math.max(.35,Math.max(0,5-S.turn)-1+remaining(B,head)/maxAR());
   v+=(q===R?1:-1)*Math.min(2.4,span*.75)
  }
  if(id==='M09'){
   const span=Math.max(.3,Math.max(0,5-S.turn)-1+(remaining(R,head)+remaining(B,head))/(2*maxAR()));
   const hit=c=>ownAt(c).filter(j=>near[j].some(k=>rail(k)&&who(k)===Y)).length;
   v+=(hit(p)-hit(q))*.32*span
  }
  return -v
 }
 function hardFloatingEvent(id,a,head){
  const b=other(a),aLeft=remaining(a,head),bLeft=remaining(b,head);
  switch(id){
   case 'E09':{
    const base=previewEvent(id,B,head);
    if(Math.abs(base)>=500)return base;
    const span=Math.max(0,5-S.turn)-1+remaining(B,head)/maxAR();
    const railReady=ownAt(B).some(rail)?1:.38;
    const cancelDisc=era()===1&&liveUnseen('M03')?.74:.92;
    return base+Math.min(3.4,span*1.12*railReady*cancelDisc)
   }
   case 'E10':{
    const rounds=remaining(R,head)+(S.turn===1?maxAR():0);
    if(rounds<=0)return 0;
    const choked=south.filter(i=>(link(i,R)||i===38)&&canAdd(i,R)&&near[i].some(j=>who(j)===B)).length;
    const contested=south.filter(i=>has(i,R)&&(has(i,B)||near[i].some(j=>has(j,B)))).length;
    const gutian=af('E18')?1.05:liveUnseen('E18')?.4:0;
    const cancelRisk=oppHoldProb(['E19','E32'].filter(liveUnseen));
    return (gutian+Math.min(3.1,choked*.42+contested*.38+.65))*Math.min(1.45,rounds/6)*(1-.32*cancelRisk)
   }
   case 'E11':{
    const sites=ownAt(W).filter(i=>[...near[i],...railReach(i,B)].some(j=>who(j)===B));
    if(!sites.length)return 0;
    return bestOf(sites,i=>bestOf(of(i,W),d=>
     .6*resultValue(B,{i,units:dice(i).map(x=>x.uid===d.uid?{...x,c:B}:x)})+
     .4*resultValue(B,{i,units:damaged(dice(i),d.uid)})))
   }
   case 'E13':{
    if(!head)return p===R?eventVP(B,1):0;
    if(p===B&&privilege(B,4)&&S.heads[R]){
     const rId=S.heads[R];
     return scoring(rId)?Math.max(1.5,-eventValue(rId,true)):Math.max(2.2,-eventValue(rId,true)+CARDS[rId].ops*.45)
    }
    const pool=publicPool(),strong=[...pool.unseen].filter(k=>CARDS[k].col===R&&CARDS[k].ops>=3||scoring(k)).length;
    return 5.1+Math.min(2.8,2.6*(strong/pool.count)*Math.min(3,pool.oppCards*.4))
   }
   case 'E14':case 'M22':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    return base+(bLeft?(id==='E14'?1.05:.58)*Math.min(1,bLeft/4):0)
   }
   case 'E17':{
    if(who(38)===B&&!room(38)&&!has(38,R))return 0;
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    const holdSelf=p===R&&mine.includes('E19')?.45:1;
    const futureTurns=Math.max(0,7-S.turn)*(.42+(star(38)?0:.18))*holdSelf;
    return base+Math.min(2.5,futureTurns)
   }
   case 'E18':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    const span=Math.max(.5,(7-S.turn)+aLeft/maxAR());
    const exposed=ownAt(R).filter(i=>has(i,B)||era()===1&&has(i,Y)).length;
    const reroll=(!af('E10')||af('M27'))?.45:.15;
    return base+Math.min(3.6,(reroll+Math.min(1.4,exposed*.24+.32))*Math.min(2.1,span/2.6))
   }
   case 'E19':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    const breakChoke=af('E10')?.52*(remaining(R,head)+(S.turn===1?maxAR():0)):0;
    const loseBase=af('E17')&&who(38)===R?Math.min(1.8,.32*(7-S.turn)):0;
    return base+breakChoke-loseBase
   }
   case 'E29':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    return base+(a===R&&aLeft>0&&has(31,W)&&has(31,B)&&!peace(31)?.85:0)
   }
   case 'E30':{
    if(a===B)return previewEvent(id,B,head);
    const clearGain=sum([33,20,32].filter(i=>has(i,B)).map(i=>resultValue(R,{i,units:dice(i).filter(d=>d.c!==B)})))+
     sum([18,31,33].map(i=>resultValue(R,{i,units:reinforceAt(i,W,2)})));
    if(clearGain<=.2)return Math.max(0,clearGain);
    const high=[...publicPool().unseen].filter(k=>!scoring(k)&&CARDS[k].ops>=3);
    const pPay=oppHoldProb(high);
    return pPay*Math.min(2.9,clearGain)+(1-pPay)*clearGain
   }
   case 'E32':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    const cE10=af('E10')?(a===R?1.6:-1.6):0,cE27=af('E27')?(a===B?1.2:-.8):0;
    return base+cE10+cE27
   }
   case 'E33':return bLeft*(S.round.penalty[b]?.72:1.04)*(S.turn===7?1.18:1);
   case 'E34':{
    if(a!==p)return 2.4;
    const targets=mine.filter(k=>k!=='E34'&&[q,Y].includes(CARDS[k].col));
    if(!targets.length)return 0;
    return bestOf(targets,k=>{
     const ops=effective(p,k),actBest=Math.max(0,...legalModes(p,k).filter(m=>m!=='event'&&m!=='pass').map(m=>actionValue(m,ops,k)));
     const saved=mustEvent(p,k)?Math.max(0,-eventValue(k,false))*(CARDS[k].col===q&&canMobil(p,ops)?.58:1):0;
     return actBest+saved-.45
    })
   }
   case 'M16':{
    const base=previewEvent(id,B,head);
    if(Math.abs(base)>=500)return base;
    const span=Math.max(0,4-S.turn)+(!S.round.air?remaining(B,head)/maxAR():0);
    return base+span*(ownAt(Y).length?1.22:.28)
   }
   case 'M17':{
    const base=previewEvent(id,B,head);
    if(Math.abs(base)>=500)return base;
    return base+(era()<=1?1.28:0)+.78
   }
   case 'M19':case 'M29':{
    if(S.turn===7&&!bLeft)return .1;
    const activeRounds=bLeft||(S.turn<7?Math.min(3,maxAR()*.45):0);
    const cancelCard=id==='M19'?'M26':'M20';
    const cancelProb=liveUnseen(cancelCard)?oppHoldProb([cancelCard]):0;
    const squeeze=bLeft>0&&bLeft<=3&&(S.turn===2||S.turn>=5)?1.15*oppHoldProb([...publicPool().unseen].filter(scoring)):0;
    return (2.85+Math.min(2.7,activeRounds*.62)+squeeze)*(1-.38*cancelProb)
   }
   case 'M24':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    return base+(af('M09')?.85:0)+(bLeft?.42:0)
   }
   case 'M25':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    const span=Math.max(0,5-S.turn)-1+aLeft/maxAR();
    const yFront=ownAt(Y).filter(i=>link(i,R)).length;
    return base+Math.min(2.3,span*(.42+.32*yFront))
   }
   case 'M27':{
    const placeGain=resultValue(R,{i:19,units:reinforceAt(19,R,2)});
    const contested=[19,...near[19]].filter(i=>has(i,R)&&(has(i,B)||has(i,Y))).length;
    const shield=Math.min(2.4,.38*(7-S.turn)+.34*contested)+(af('E18')&&af('E10')?.9:0);
    const cycle=p===R&&mine.some(k=>k!=='M27'&&!scoring(k)&&mustEvent(R,k)&&eventValue(k,false)<-2.2)?.85:0;
    return placeGain+shield+cycle
   }
   case 'M30':{
    const base=previewEvent(id,R,head);
    if(Math.abs(base)>=500)return base;
    return base+(bLeft&&ownAt(R).some(i=>!star(i)&&!rail(i)&&i!==30)?.52:0)
   }
   case 'M31':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    const cE10=af('E10')?(a===R?1.75:-1.75):0,cE27=af('E27')?(a===B?1.25:-.85):0;
    const truceTax=era()===0?(leader()===a?.55:-.3):.15;
    return base+cE10+cE27+truceTax
   }
   case 'M32':return S.merit[a]>S.merit[b]?eventVP(a,S.merit[a]>=2?3:1):0;
   case 'M33':{
    const oppN=p===a?publicPool().oppCards:mine.length;
    if(!oppN)return 0;
    const pool=publicPool(),unseenArr=[...pool.unseen];
    const hiRatio=unseenArr.filter(k=>!scoring(k)&&CARDS[k].ops>=3).length/pool.count;
    const expectedCard=2.15+Math.min(2.1,2.4*(1-Math.pow(Math.max(0,1-hiRatio),Math.min(5,oppN))));
    const lockTempo=bLeft>0?1.2:0;
    return expectedCard+lockTempo
   }
   case 'M35':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    const cutDiff=[23,33].filter(j=>who(j)===b).length-[23,33].filter(j=>who(j)===a).length;
    return base+cutDiff*.35
   }
   case 'M38':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    const railCut=bLeft>0&&ownAt(b).filter(rail).length>=3?.45:0;
    return Math.max(base,railCut+1.15)
   }
   case 'L35':return lead>5||lead===5&&S.diplomat===p?2200:-2200;
   case 'L36':{
    const cur=a===R?S.vp:-S.vp,aLeads=cur>0||cur===0&&S.diplomat===a;
    const shift=alertShift(a,Math.max(2,S.alert-1));
    if(Math.abs(shift)>=500)return shift;
    const shield=aLeads?eventVP(a,2)*.68:-.85;
    return shift+shield
   }
   case 'L39':{
    if(a===R)return previewEvent(id,R,head);
    if(p===B){
     const fodder=mine.filter(k=>k!=='L39'&&!scoring(k)&&effective(B,k)>=2);
     if(!fodder.length)return 0;
     const minCost=Math.min(...fodder.map(k=>mustEvent(B,k)&&eventValue(k,false)<0?Math.max(.4,effective(B,k)*.55+eventValue(k,false)*.5):effective(B,k)*.72));
     const gainBoard=bestOf([26,13].filter(i=>canAdd(i,B)),i=>resultValue(B,{i,units:reinforceAt(i,B,2)}));
     return Math.max(0,gainBoard+eventVP(B,1)-minCost)
    }
    const payProb=oppHoldProb([...publicPool().unseen].filter(k=>!scoring(k)&&CARDS[k].ops>=2));
    return payProb*Math.max(.6,bestOf([26,13].filter(i=>canAdd(i,B)),i=>resultValue(B,{i,units:reinforceAt(i,B,2)}))+eventVP(B,1)-1.5)
   }
   case 'L40':{
    const legal=S.discard.filter(k=>k!=='L40'&&!scoring(k)&&canEvent(a,k));
    if(!legal.length)return 0;
    return Math.max(0,...legal.map(k=>{const ev=eventValue(k,head);return a===p?ev:-ev}))
   }
   case 'L44':{
    const oppN=p===a?publicPool().oppCards:mine.length;
    const scoreDanger=oppHoldProb([...publicPool().unseen].filter(k=>scoring(k)&&(a===p?diff(region(k))<0:diff(region(k))>0)));
    const randVal=oppN>0?Math.max(.35,2.05+(bLeft>=oppN?.85:0)-scoreDanger*1.8):0;
    const mergeTargets=ownAt(b).filter(i=>!(b===R&&protectedRed(i)&&a===B)&&count(i,b)>=2&&power(i,b)<=5);
    const mergeVal=bestOf(mergeTargets,i=>resultValue(a,{i,units:[...dice(i).filter(d=>d.c!==b),{c:b,n:power(i,b)}]}));
    return Math.max(randVal,mergeVal)
   }
   case 'L45':{
    const base=previewEvent(id,a,head);
    if(Math.abs(base)>=500)return base;
    return Math.max(0,base)+(bLeft?.55:0)
   }
   default:return previewEvent(id,a,head)
  }
 }
 // 估算卡牌效果。对方事件按受益方评分，日军事件的操作者由出牌者决定。
 function eventValue(id,head=false){
  if(scoring(id)){
   const z=region(id),d=diff(z),a=boardStats(z);
   if(id==='L03'&&(a[p].rank===3||a[q].rank===3))return a[p].rank===3?2500:-2500;
   if(Math.abs(lead+d)>=20)return lead+d>0?2400:-2400;
   const left=S.ar===9?1:maxAR()-Math.max(0,S.ar)+1;
   const vScale=hard?vpScale(p,d)/2.45:1;
   return 1.05+d*(d>0?1.56:1.04)*vScale+(left<=due.length+1?3.6:left<=3?1.3:0)+(head?.5:0)
  }
  if(id==='C00'||!canEvent(p,id))return 0;
  if(isExpansion(id))return expansionValue(id);
  let c=CARDS[id].col;
  if(c===Y){
   if(hard)return cached('yfloat:'+id+':'+head,()=>yellowFloating(id,head));
   const loss={E23:.5,E24:has(20,p)?2:.65,E25:ownAt(p,NE).length*.78,E26:p===B?2.3:.4,E27:p===B?2.4:.65,E28:1.05,
    M01:ownAt(p,[12,13,14,16]).length*1.36,M02:ownAt(p,[26,27]).length*2.15+(p===B?1:-.6),M03:p===B&&af('E09')?2:.5,
    M04:Math.min(3.2,ownAt(p,[26,27,29,37,38]).length*1.4),M05:p===B&&has(18,B)?2.4:.65,M06:ownAt(p,[20,23,25]).length,
    M07:ownAt(p,[36,37,38]).length*1.2,M08:p===B?2.5:.45,M09:.8,M10:1.3,M11:p===B?ownAt(B,[33,32,39]).length*1.6:-.8,M12:1.8};
   return -(loss[id]??1)
  }
  let a=c===W?p:c,b=other(a),arLeft=maxAR()-Math.max(0,S.ar);
  let active=ownAt(a),theirs=ownAt(b),canSplit=active.some(i=>room(i)&&power(i,a)>1);
  if(Math.abs(lead)>=16&&directPoints(id,a,head)+(p===a?lead:-lead)>=20)return a===p?2100:-2100;
  // 前中期含会战、拆分或部署后得分的牌，同样按实际可执行的步骤估值。
  if(['E05','E06','E07','E08','E12','E15','E16','E20','E21','M14','M15','M18','M20','M21','M26','M28'].includes(id)){
   const value=cached('deployment:'+id+':'+head,()=>{
    let benefit=previewEvent(id,a,head);
    if(Math.abs(benefit)>=500)return benefit;
    if((id==='M20'||id==='M26')&&blockedByTrap(a))benefit+=3;
    if(id==='M18'&&af('M31'))benefit+=.65;
    if((id==='E05'||id==='M18')&&S.alert<5)benefit+=leader()===a?-1:1;
    return benefit
   });
   return p===a?value:-value
  }
  if(id[0]==='L'&&sides.includes(c)){
   const value=cached('late:'+id+':'+head,()=>a===B?blueLate(id,head):redLate(id,head));
   return p===a?value:-value
  }
  if(hard){
   const value=cached('hfloat:'+id+':'+a+':'+head,()=>hardFloatingEvent(id,a,head));
   return a===p?value:-value
  }
  let v=CARDS[id].ops+.75;
  switch(id){
   case 'E09':v=S.turn<=3?5.45:3.1;break;
   case 'E10':v=S.turn===1?4.9:3.6;break;
   case 'E11':v=ownAt(W).length?2.25:0;break;
   case 'E13':v=head?7.25:p===R?1.85:0;break;
   case 'E14':case 'M22':v=theirs.some(room)?4.8:.65;break;
   case 'E17':v=who(38)===B?0:5.7-.5*era();break;
   case 'E18':v=5.25;break;
   case 'E19':v=1.95+(af('E10')?2.4:0)-(af('E17')?2.1:0);break;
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
   case 'M16':v=S.turn===3?4.1:2.4;break;
   case 'M17':v=S.diplomat===B?5.45:3.94;break;
   case 'M19':case 'M29':v=arLeft?3.8+Math.min(3,arLeft*.7):.1;break;
   case 'M23':v=5.4;break;
   case 'M24':v=5.6;break;
   case 'M27':v=3.95;break;
   case 'M31':v=3.4+(af('E10')&&a===R?1.8:0)+(af('E27')&&a===B?1.2:0);break;
   case 'M32':v=S.merit[a]>S.merit[b]?(S.merit[a]>1?6.3:2.1):0;break;
   case 'M33':v=arLeft?4.75:2;break;
   case 'M34':v=S.diplomat===a?4.8:4.1;break;
   case 'M35':v=power(34,b)-power(34,a);break;
   case 'M36':v=has(40,p)||controlled(p,[19,31,37]).length?3.35:0;break;
   case 'M37':v=ownAt(W).some(i=>near[i].some(j=>has(j,Y)))?3.1:ownAt(W).length?1.2:0;break;
   case 'L35':v=lead>5||lead===5&&S.diplomat===p?2200:-2200;break;
   case 'L36':v=safeLead?4.1:1.2;break;
   case 'L37':v=controlled(p,dip).length*3.65||1.6;break;
   case 'L38':v=S.alert<=3?6.5:3.3;break;
   case 'L39':v=a===R?4.6:2;break;
   case 'L40':v=Math.max(0,...S.discard.filter(k=>k!=='L40'&&!scoring(k)).map(k=>eventValue(k)));break;
   case 'L42':v=a===B?3.48:who(26)===R||S.vp>0?4.95:0;break;
   case 'L44':v=arLeft?2.7:.95;break;
  }
  return a===p?v:-v
 }
 // 只依公开版图、自己的计分牌与已合法取得的情报评估战场。
 function fieldValue(i,mode,from){
  return cached('field:'+mode+':'+i+':'+(from||0),()=>{
   const opening=mode==='draft',on=mode!=='revoke',z=zone(i),before=boardStats(z);
   const after=stats(z,{i,on,from}),delta=after[p].pts-after[q].pts-diff(z);
   const own=who(i)===p,enemy=who(i)===q;
   const access=c=>near[i].filter(j=>has(j,c)).length;
   if(opening){
    const rivals=area(z).filter(k=>!star(k)&&who(k)===q).length;
    let deploy=0;
    if(horizon){
     if(p===R){
      if(i===38&&mine.includes('E17')&&!star(36))deploy-=1.8;
      else if(i===36&&mine.includes('E17'))deploy+=1.1;
      if(!rail(i)&&i!==30&&!has(i,B)&&!has(i,Y))deploy+=.62+.16*starAdj[i];
      else if(rail(i)&&!has(i,R)&&i!==38)deploy-=.4
     }else{
      if(i>=20&&i!==30&&link(i,B)&&!has(i,R))deploy+=.56;
      else if(i<20)deploy+=rail(i)&&who(i)!==Y?.48:!rail(i)?-.44:0
     }
    }
    return delta*(.68+priority(z))+(own?2.5:enemy?-3:0)+
     .28*(power(i,p)-power(i,q))+.36*(access(p)-access(q))+
     (has(i,p)?.52:0)+(rail(i)?.16:0)+(hard?Math.min(2,rivals)*.45:0)+priority(z)+deploy*horizon
   }
   const canScore=held.some(k=>region(k)===z)&&(S.ar<maxAR()||S.ar!==9&&(S.round.extra[p]||privilege(p,8)));
   const likely=canScore||seenScore(z)||S.turn===7;
   // 布局跨回合延续。考虑下次计分、对手能否立即改回、双步连环撤星／立星，以及最后一格的有无。
   const countBefore=cached('physical'+z,()=>fieldCount(z));
   const canReverse=has(i,q)&&!S.round.stuck[q]&&!protectedField(i,q);
   const future=Math.min(3,7-S.turn)*importance*(canReverse?.13:.33);
   const threatWeight=likely?1.9:.36+.46*horizon*Math.max(0,priority(z)-.45);
   let v=delta*(threatWeight+future)+(on?(own?.8:enemy?-1.1:0):(enemy?.85:own?-.65:0));
   if(horizon&&on&&canReverse&&!(S.alert===2&&safeLead))v-=.58*horizon;
   if(S.turn<7){
    if(on&&own&&!has(i,q))v+=importance*(.5+.12*Math.min(3,access(p)));
    if(!from&&((!on&&countBefore===1)||(on&&!countBefore))){
     const majority=before[p].n-before[q].n;
     // 无战场时，地点多的一方只需在己控格重建一星，就可能重获全控。
     if(!on&&majority<0&&!S.round.stuck[q])v-=importance*(z===2&&S.turn>=5?5:1.5);
     if(on&&majority>0&&own&&after[p].rank===3)v+=importance*2
    }
   }
   // 无星数回合增减上限下，若对手全控最后两颗星而我方两处皆有潜伏骰且手牌足够，可两步连撤至零战场破全控。
   if(hard&&!on&&countBefore===2&&after[q].rank===3){
    const otherStar=area(z).find(k=>k!==i&&star(k));
    const twoCards=mine.filter(k=>!scoring(k)&&effective(p,k)>=2).length>=2;
    if(otherStar&&has(otherStar,p)&&!protectedField(otherStar,p)&&twoCards){
     const zero=stats(z,{physical:()=>false});
     const step2=(zero[p].pts-zero[q].pts)-(after[p].pts-after[q].pts);
     const eastSave=z===2&&S.turn>=5&&(liveUnseen('L03')||seenScore(2))?7.2:0;
     v+=horizon*(step2*(likely?.92:.48)+eastSave)
    }
   }
   if(z===2&&S.turn>=5&&S.hand[p].includes('L03')&&canScore){
    if(after[p].rank===3&&before[p].rank!==3)v+=16;
    if(before[p].rank===3&&after[p].rank!==3)v-=20;
    if(before[q].rank===3&&after[q].rank!==3)v+=14
   }
   if(z===2&&S.turn>=5&&after[q].rank===3&&before[q].rank!==3)v-=9;
   if(!peace(i)&&S.alert<=3){
    const danger=c=>cached('coup-fields'+c,()=>unique(coupPairs(coup(c,land,4)).map(x=>x.i)));
    const exposed=danger(q).includes(i),ours=danger(p).includes(i);
    const nextTurn=S.ar<maxAR()||S.ar!==9&&(S.round.extra[p]||privilege(p,8));
    if(from&&danger(q).includes(from)&&!safeLead&&!exposed){
     v+=S.alert===2&&danger(q).filter(star).length===1?(easy?6:70):2
    }
    if(!safeLead&&exposed){
     if(on)v-=S.alert===2?45:4;
     else if(S.alert===2)v+=danger(q).filter(star).length===1?(easy?6:70):1.4;
     else v+=hard?3.3:1.5
    }
    if(safeLead&&ours&&nextTurn)v+=(on?1:-1)*(S.alert===2?(canReverse?9.5:16):1.4)
   }
   return v
  })
 }
 // 同区直接比较整次转移的前后局面，跨区则同时计入两区收益与政变风险。
 function shiftValue(from,to){
  if(to===undefined)return cached('source:'+from,()=>Math.max(-100,...layoutSites(p,'shiftField',4,from).map(i=>shiftValue(from,i))));
  if(zone(from)===zone(to)){
   const offset=who(from)===q?.85:who(from)===p?-.8:0;
   return fieldValue(to,'shiftField',from)+offset
  }
  let combined=fieldValue(from,'revoke')+fieldValue(to,'establish');
  if(!safeLead&&S.alert===2&&!peace(to)&&has(to,q)&&!peace(from)&&has(from,q))combined=Math.min(combined,-30);
  return combined
 }
 function railReachScore(side){
  // 依铁路连通分量计算远援价值；抗战中期（T3–T4）会战目标为日军黄骰，蓝方全期禁打白骰。
  const seen=new Set(),targets=era()===1?[Y]:side===R?[B,W]:[R];let total=0;
  for(const start of land){
   if(!rail(start)||seen.has(start)||foe(start,side))continue;
   const comp=[start];seen.add(start);
   for(let idx=0;idx<comp.length;idx++){
    const a=comp[idx];
    for(const b of railNear[a]){
     if(!seen.has(b)&&!cut(edge(a,b))&&!foe(b,side)){seen.add(b);comp.push(b)}
    }
   }
   if(comp.length<2)continue;
   let pwr=0,threats=0,starThreats=0;
   for(const i of comp){
    pwr+=power(i,side);
    if(targets.some(t=>has(i,t))&&!peace(i)){threats++;if(star(i))starThreats++}
   }
   if(pwr>0&&threats>0)total+=Math.min(28,pwr)*(threats*.55+starThreats*.85)
  }
  return total
 }
 function railEdgeValue(e,mode){
  return cached('rail:'+mode+':'+e,()=>{
   const on=mode==='breakRail',br=S.brokenRails??=[],cuts=S.round.cuts;
   const hadBr=br.includes(e),hadCut=cuts.includes(e);
   const baseOpp=cached('railbase:'+q,()=>railReachScore(q));
   const baseOwn=cached('railbase:'+p,()=>railReachScore(p));
   if(on){if(!hadBr)br.push(e)}else{removeCard(br,e);removeCard(cuts,e)}
   const afterOpp=railReachScore(q),afterOwn=railReachScore(p);
   if(on){if(!hadBr)removeCard(br,e)}else{if(hadBr)br.push(e);if(hadCut)cuts.push(e)}
   const [a,b]=e.split('-').map(Number);
   const oppLoss=baseOpp-afterOpp,ownGain=afterOwn-baseOwn;
   const net=on?(oppLoss-(baseOwn-afterOwn)):(ownGain-(afterOpp-baseOpp));
   const choke=([13,14,16,20,23,25,26,27,33,35,37].includes(a)||[13,14,16,20,23,25,26,27,33,35,37].includes(b))?1:0;
   const crowd=on?Math.max(0,br.length-1)*(hard?1.15:easy?.6:.9):0;
   if(redHard){
    return on
     ?net*.055+(oppLoss>6&&choke?1.15:0)+(oppLoss>18?.9:0)-.85-crowd
     :net*.05+(ownGain>6&&choke?1.05:0)+(ownGain>18?.8:0)-.95
   }
   if(hard&&p===B){
    return on
     ?net*.048+(oppLoss>6&&choke?.95:0)+(oppLoss>18?.75:0)-1.05-crowd
     :net*.056+(ownGain>6&&choke?1.2:0)+(ownGain>18?.9:0)-.8
   }
   if(easy){
    return on
     ?net*.04+(oppLoss>4?.65:0)-1.15-crowd
     :net*.045+(ownGain>4?.75:0)-1.05
   }
   return on
    ?net*.048+(oppLoss>6&&choke?.85:0)-1.0-crowd
    :net*.05+(ownGain>6&&choke?.85:0)-.95
  })
 }
 function actionValue(mode,n,id){
  return cached('act'+mode+n+(id==='C00'),()=>{
   switch(mode){
    case 'breakRail':case 'repairRail':{
     const list=railEdges(p,mode,n);if(!list.length)return -100;
     const vals=list.map(e=>railEdgeValue(e,mode)).sort((x,y)=>y-x);
     const count=Math.floor(n/railCost[mode]);
     const gained=vals.slice(0,count).filter((v,k)=>k===0||v>0);
     const waste=n-railCost[mode]*Math.max(1,gained.length);
     return sum(gained)-.55*waste
    }
    case 'shiftField':{
     const sources=layoutSites(p,mode,n);
     return Math.max(-100,...sources.map(i=>shiftValue(i)))-.32*(n-layoutCost(mode,p))-.4+(p===R&&af('L47')?.45:0)
    }
    case 'establish':case 'revoke':{
     const sites=layoutSites(p,mode,n);
     return Math.max(-100,...sites.map(i=>fieldValue(i,mode)))-.32*(n-fieldCost[mode])
    }
    case 'battle':return missionValue(battle(p,land,n,id==='C00'?id:''))*(redHard&&S.merit[R]<3?1.28:1.12);
    case 'coup':case 'dcoup':return missionValue(coup(p,mode==='coup'?land:dip,n));
    case 'mobil':{
     let g=S.mob[p]+1,m=mobil[g],pts=m[S.mob[q]<g?2:3]??0;
     let priv=[0,1.35,3.62,1.05,2.7,.9,1.46,.55,2.55][g];
     if(horizon&&g%2===0){
      const noExtra=hard&&g===8&&S.turn===7&&S.ar>=maxAR()&&mine.length<=1;
      const tScale=noExtra?0:g===8?1.15:Math.max(.28,Math.min(1.22,(8-S.turn)/4.5));
      priv*=tScale*(S.mob[q]<g?1.08:.78)
     }
     const ptVal=hard&&pts?pts*vpScale(p,pts)*.78:pts*1.9;
     return (10-m[1])/10*(ptVal+priv)+.55
    }
    case 'place':case 'dplace':{
     let u=T('place',p,{n:id==='C00'?4:n,diplomatic:mode==='dplace',bonus:id==='C00'&&mode==='place'?controlled(p,dip):[],id});
     let raw=options(u).filter(o=>o.site);
     if(!raw.length)return -1;
     const budget=u.n+u.bonus.length;
     let scored=raw.map(o=>({z:zone(o.site),v:placement(o.site,o.steps[0],u)})).sort((x,y)=>y.v-x.v);
     if(!horizon)return .7*budget+Math.min(4,scored[0].v)*.56+(S.turn===7?.46:0);
     // 避免同一战区多个候选格重复计算同一次「未在场→在场／支配」门槛跳跃。
     const urgentPlace=mode==='dplace'&&hard||held.some(k=>region(k)===scored[0].z)||seenScore(scored[0].z)||S.turn>=6||scored[0].z===2&&S.turn>=5;
     const peakScale=mode==='dplace'&&hard?.62:.38*horizon;
     const peak=Math.min(4,scored[0].v)+(urgentPlace?Math.min(4.5,Math.max(0,scored[0].v-4)*peakScale):0);
     return .68*budget+peak*.56+(S.turn===7?.46:0)+(redHard?.3:0)
    }
    default:return -2
   }
  })
 }
 function scoreSetupPotential(id,a){
  const z=region(id),st=boardStats(z),d=diff(z);
  const maxOp=Math.max(0,...a.filter(k=>k!==id&&!scoring(k)).map(k=>effective(p,k)));
  if(!maxOp)return 0;
  let bestGain=0;
  if(maxOp>=3){
   for(const i of layoutSites(p,'establish',maxOp))if(zone(i)===z){
    const s2=stats(z,{i,on:true});
    bestGain=Math.max(bestGain,(s2[p].pts-s2[q].pts-d)+(id==='L03'&&s2[p].rank===3&&st[p].rank<3?18:0))
   }
  }
  if(maxOp>=2){
   for(const i of layoutSites(p,'revoke',maxOp))if(zone(i)===z){
    const s2=stats(z,{i,on:false});
    bestGain=Math.max(bestGain,s2[p].pts-s2[q].pts-d)
   }
  }
  const sCost=layoutCost('shiftField',p);
  if(maxOp>=sCost){
   for(const fr of layoutSites(p,'shiftField',maxOp)){
    for(const to of layoutSites(p,'shiftField',maxOp,fr))if(zone(fr)===z||zone(to)===z){
     const s2=stats(z,{i:zone(to)===z?to:undefined,on:zone(to)===z,from:zone(fr)===z?fr:undefined});
     bestGain=Math.max(bestGain,(s2[p].pts-s2[q].pts-d)+(id==='L03'&&s2[p].rank===3&&st[p].rank<3?18:0))
    }
   }
  }
  for(const i of area(z)){
   if(who(i)!==p&&canAdd(i,p)&&link(i,p)&&placeCost(i,p)<=maxOp&&(!has(i,q)&&!has(i,Y)||count(i,p)>count(i,q))){
    const rawSwing=swing(i,p)/Math.max(.2,priority(z)*importance);
    if(rawSwing>=3.5)bestGain=Math.max(bestGain,rawSwing)
   }
  }
  return bestGain
 }
 function plan(){
  const head=t.type==='headline',a=legalHand(t);
  let left=head?maxAR():guaranteedPlaysLeft(p);
  let urgent=due.length>=left&&a.some(k=>due.includes(k));
  // M33 可能交换到计分牌。L28 不补抽，封锁放置影响力不应承担留牌风险。
  const cardRisk=id=>id==='M33';
  const trapRisk=horizon&&!head&&due.length>0&&left===due.length+1&&
   (S.turn>=3&&(liveUnseen(p===R?'M19':'M29')||p===B&&liveUnseen('M22'))||
    a.some(cardRisk));
  const mobLeft=(privilege(p,2)?2:1)-(S.round.tries?.[p]||0);
  const toxicCards=hard&&!head?a.filter(k=>k!=='C00'&&CARDS[k].col===q&&mustEvent(p,k)&&S.force[p]!==k&&eventValue(k,false)<-2.1):[];
  const mobToxic=toxicCards.filter(k=>canMobil(p,effective(p,k)));
  const cleanHigh=hard&&!head?a.filter(k=>k!=='C00'&&!scoring(k)&&CARDS[k].col!==q&&effective(p,k)>=3):[];
  const safeCount=hard&&!head?a.filter(k=>k!=='C00'&&!scoring(k)&&!(CARDS[k].col===q&&mustEvent(p,k)&&eventValue(k,false)<-2.8)).length:0;
  const actions=[],beforeEvents={};
  for(const id of a){
   let n=effective(p,id),event=t.fastEvents&&!t.recheck.has(id)?(t.fastEvents[id]??0):eventValue(id,head),c=CARDS[id].col,forced=mustEvent(p,id)&&S.force[p]!==id&&!S.round.stuck[p];
   beforeEvents[id]=event;
   const modes=head?['event']:legalModes(p,id);
   for(let mode of modes){
    if(!head&&mode==='event'&&(c===p||isExpansion(id))&&event<=0&&modes.some(m=>m!=='event'&&m!=='pass')){
     if(audit)(audit.skipped??=[]).push({id,mode,event,reason:'事件估值不大于零，有其他可用行动'});
     continue
    }
    let v=mode==='event'?event:actionValue(mode,mode.startsWith('d')?4:n,id);
    const rawValue=v;
    if(mode!=='event'){
     // 先在己控上海立星可以让 M39 失效，避免日军入场。
     const saveShanghai=mode==='establish'&&id==='M39'&&forced&&event<0&&who(27)===p&&layoutSites(p,mode,n).includes(27);
     if(saveShanghai)v=fieldValue(27,mode)+Math.min(3,-event);
     else if(v<500&&forced&&(mode!=='mobil'||c===Y))v+=event*(easy?.45:hard?.96:.82);
     if(mode==='mobil'&&forced&&c===q)v+=Math.min(6.4,Math.max(.32,-event*(.35+.26*horizon)));
     if(redHard&&forced&&c===q&&v<500&&mode==='mobil')v+=Math.min(1.5,Math.max(0,-event*.2));
     if(!head&&due.length>0&&forced&&id===(p===R?'M19':'M29')&&mode!=='mobil')v-=left<=due.length+2?1800:35;
     if(horizon&&mode==='mobil'&&mobLeft===1&&mobToxic.length&&c!==q&&v<500)v-=2.35*horizon;
     if(id==='C00'&&v<500){
      v-=S.turn===7?3.7:S.turn===6?1.04+.95*horizon:1.04;
      if(horizon&&S.alert===2&&S.vp===0)v-=6.5*horizon
     }
     if(c===p||c===W)v-=Math.max(0,event-n)*.24;
     if(['battle','coup','mobil'].includes(mode))v-=n*.12;
     // 留毒牌过回合：动员额度已满时，将严重敌方事件留作回合末留牌，待下回合以动员压制。
     if(hard&&forced&&c===q&&mode!=='mobil'&&event<-2.8&&S.turn<7&&left>=2&&safeCount>=left-due.length&&v<500)
      v-=Math.min(2.5,-event*.4);
     // 留高点数底牌：回合前段保留最后一张 3-4 OP 好牌以备战略布局、反击或跨回合留手。
     if(hard&&cleanHigh.length===1&&cleanHigh[0]===id&&left>=3&&mode==='place'&&v<4.3)
      v-=.46
    }
    // 倒数时，仅对可能增加计分牌的事件计入风险。
    if(!head&&horizon&&due.length>0&&left<=due.length+1&&!scoring(id)&&(mode==='event'||forced)&&cardRisk(id)&&v<500)
     v-=6*horizon;
    if(scoring(id)&&!urgent&&horizon&&!head&&v<500){
     const z=region(id),st=boardStats(z),pot=hard&&left>=due.length+2?scoreSetupPotential(id,a):0;
     if(pot>=3&&!trapRisk)v-=Math.min(9.5,pot*.92);
     else{
      const fragile=st[p].rank>=2&&(st[p].n-st[q].n===1||area(z).some(i=>star(i)&&who(i)===p&&has(i,q)&&!protectedField(i,q)));
      if(fragile)v+=2.1*horizon;
      if(trapRisk)v+=3.2*horizon
     }
    }
    if(scoring(id)&&urgent&&v<1500)v=1600+Math.max(-100,v);
    if(head&&id===(p===R?'M19':'M29'))v-=2200;
    if(hard&&forced&&event<0&&mode!=='mobil'&&v<500&&S.turn<7)v-=.24;
    if(head&&c===p)v+=.22*n;
    if(head&&hard&&privilege(p,4)&&S.heads[q]){
     const opponent=S.heads[q];
     if(opponent==='E13')v=scoring(id)?15:-(event+n);
     else if(id==='E13')v+=2;
     else if(n>CARDS[opponent].ops)v+=.48
    }
    const candidate={id,mode,v};
    if(audit)candidate.evaluation={ops:n,event,raw:rawValue,adjusted:v,forced:!!forced};
    actions.push(candidate)
   }
  }
  if(t.peekScores)return actions;
  // 进阶 AI 出牌顺序二步前瞻：在公开盘面副本试演候选第一手 A，重算剩余手牌 B 的最佳得分差 Δ(A→B)，奖励开锁连锁并惩罚误伤己方计分或关键牌。
  if(hard&&!forecast&&!head&&a.length>=2&&left>due.length+1&&!actions.some(x=>x.v>=1500)){
   const beforeBest={},beforeMode={};
   for(const x of actions)if(beforeBest[x.id]===undefined||x.v>beforeBest[x.id]){beforeBest[x.id]=x.v;beforeMode[x.id]=x.mode}
   const unsafeSeq=(cardId,actor)=>['E11','E14','E26','E34','M12','M22','M27','M33','L05','L20','L40','L44','L45'].includes(cardId)||
    cardId==='E30'&&actor===R||cardId==='L39'&&actor===B||cardId==='M39'&&!room(27)&&[R,B,Y].every(c=>has(27,c));
   const recheck=new Set(a.filter(k=>k!=='C00'&&(scoring(k)||isExpansion(k)||!canEvent(p,k)||
    ['E06','E08','E10','E11','E17','E19','E22','E29','E31','E32','E34','E35','E36','M16','M17','M20','M26','M27','M31','M32','M34','M36','L07','L08','L10','L15','L17','L18','L22','L23','L24','L27','L29','L31','L34','L35','L36','L37','L38','L39','L40','L42'].includes(k))));
   const topV=Math.max(...actions.map(x=>x.v));
   const wantDip=a.includes('C00')&&(recheck.has('L22')||recheck.has('L37')||recheck.has('M16')||recheck.has('M36')||S.turn>=4&&p===R&&count(40,R)===1&&!done('L07')&&liveUnseen('L07'));
   const poolCands=[...actions].sort((x,y)=>y.v-x.v).filter((x,ix)=>ix<4&&x.v>=topV-4.2||wantDip&&x.id==='C00'&&x.mode==='dplace').slice(0,5);
   const live=S,opCache=new Map(),hasE34=mine.includes('E34');
   for(const cand of poolCands){
    const {id,mode}=cand,c=CARDS[id].col,n=effective(p,id);
    const forced=mustEvent(p,id)&&live.force[p]!==id&&!live.round.stuck[p];
    if(['battle','coup','dcoup','pass'].includes(mode)&&!forced)continue;
    const shareKey=!forced&&!scoring(id)&&mode!=='event'&&id!=='C00'&&!hasE34?mode+':'+n:'';
    try{
     let afterBest=shareKey?opCache.get(shareKey):null;
     if(!afterBest){
      S=cloneSandbox(live,shareKey||id==='C00'?null:id);S.round.m31Paid=false;S.ai=live.ai;
      if(id==='C00'){S.ready=false;S.diplomat=q}
      if(scoring(id)){
       const z=region(id),st=stats(z),d=st.R.pts-st.B.pts;
       S.out.push(id);
       if(id==='L03'&&(st.R.rank===3||st.B.rank===3))win(st.R.rank===3?R:B,'华东全面控制');
       else if(d)vp(d<0?B:R,Math.abs(d))
      }else if(mode==='event'){
       const actor=sides.includes(c)?c:c===Y?q:p;
       if(id==='M27'){S.active.push('M27');next(put(R,19,R,2));drainDeterministic()}
       else if(unsafeSeq(id,actor)){S=live;continue}
       else{
        if(CARDS[id].stay&&!af(id))S.active.push(id);
        if(id==='L24'||id==='L33')cancel('L46');
        if(af('M31')&&['E05','E12'].includes(id))vp(actor,-1);
        if(!S.winner){next(effects(id,actor,p,false));drainDeterministic()}
       }
      }else{
       if(mode==='mobil')S.round.tries[p]=(S.round.tries[p]||0)+1;
       else if(mode==='place'||mode==='dplace'){
        const free=p===R&&af('L27')&&!S.round.land&&mode==='place';
        if(free)S.round.land=true;
        next(T('place',p,{n:id==='C00'?4:n,diplomatic:mode==='dplace',bonus:id==='C00'&&mode==='place'?dip.filter(k=>control(k)===p):[],id}),free&&step('land',p));
        drainDeterministic()
       }else if(fieldCost[mode]&&layoutSites(p,mode,n).length){
        next(T('layout',p,{id,mode,ops:n}));drainDeterministic()
       }else if(railCost[mode]&&railEdges(p,mode,n).length){
        next(T('rail',p,{id,mode,ops:n,n:Math.floor(n/railCost[mode]),used:[]}));drainDeterministic()
       }
       if(!S.winner&&forced&&(mode!=='mobil'||c===Y)&&!unsafeSeq(id,q)){
        S.fired.push(id);
        if(CARDS[id].stay&&!af(id))S.active.push(id);
        if(id==='L24'||id==='L33')cancel('L46');
        next(effects(id,q,p,false));drainDeterministic()
       }
      }
      if(S.winner){if(S.winner===p)cand.v+=12;else cand.v-=18;continue}
      S.ar=Math.min(maxAR(),Math.max(1,live.ar)+1);
      const nextActs=decide({type:'turn',p,peekScores:true,fastEvents:beforeEvents,recheck},level,true);
      afterBest={};
      for(const x of nextActs)if(afterBest[x.id]===undefined||x.v>afterBest[x.id])afterBest[x.id]=x.v;
      if(shareKey)opCache.set(shareKey,afterBest)
     }
     let posMax=0,negScore=0,negCombo=0;
     for(const k of a){
      if(k===id||afterBest[k]===undefined||beforeBest[k]===undefined)continue;
      const bVal=beforeBest[k],aVal=afterBest[k];
      if(aVal>=1500&&bVal<1500){posMax=Math.max(posMax,14);continue}
      if(bVal>=1500&&aVal<1500){negScore-=14;continue}
      const delta=Math.max(-12,Math.min(12,aVal-bVal));
      if(delta>posMax)posMax=delta;
      if(scoring(k)&&delta<0)negScore+=delta;
      else if(!scoring(k)&&beforeMode[k]!=='place'&&delta<-1.1)negCombo=Math.min(negCombo,delta)
     }
     cand.v+=posMax*.58+negScore*.72+negCombo*.42
    }finally{S=live}
   }
  }
  const chosen=actions[best(actions,a=>a.v)];
  // 抗战时仅在无行动目标或缺乏有效会战目标时才先结算日军事件，避免对手先用日军切断我方连线与加倍放置影响力成本。
  if(!head&&hard&&era()===1&&chosen.v<500&&['pass','battle'].includes(chosen.mode)&&(chosen.mode==='pass'||chosen.v<1.2)&&
     ['E25','M01','M02','M04','M05','M06','M07','M11'].includes(chosen.id)&&
     S.force[p]!==chosen.id&&!S.round.stuck[p])chosen.mode='choose';
  if(!head&&!easy&&era()===1&&['M39','M40','M41'].includes(chosen.id)&&
     S.force[p]!==chosen.id&&!S.round.stuck[p]&&chosen.v<500&&
     !(chosen.id==='M39'&&chosen.mode==='establish'&&who(27)===p&&layoutSites(p,'establish',3).includes(27)&&eventValue('M39')<0))
   chosen.mode='choose';
  return {kind:'play',id:chosen.id,mode:chosen.mode}
 }
 // 新牌只试算受影响的格子。全程沿用实际计分公式，不读对手手牌或预掷游戏骰。
 function reinforceAt(i,c,n,units=dice(i),fresh=false){
  const list=units.map(d=>({...d}));
  let reserve=cached('reserve'+c,()=>pool(c));
  while(n>0){
   const d=!fresh&&list.find(x=>x.c===c&&x.n<6);
   if(d)d.n++;
   else if(list.length<3&&reserve-->0)list.push({c,n:fresh?n:1});
   else break;
   n-=fresh?n:1
  }
  return list
 }
 const signFor=(a,c)=>c===a?1:c===other(a)?-1:0;
 const unitsOf=(list,c)=>list.filter(d=>d.c===c);
 const bestOf=(xs,fn,empty=0)=>xs.length?Math.max(...xs.map(x=>fn(x))):empty;
 const worthVP=a=>lead*signFor(p,a)>=19?2300:2.45;
 // 同一步骤可同时改变控制权、移出与移入星。跨区两边都要重算。
 function resultValue(a,{i,units,add,drop,second}){
  const b=other(a),after=units?diceControl(units):null;
  const owner=j=>j===i&&units?after:who(j);
  const physical=j=>j===add||j!==drop&&j!==second&&star(j);
  let v=0;
  if(units){
   for(const c of sides){
    const diffPower=sum(unitsOf(units,c).map(d=>d.n))-power(i,c);
    v+=signFor(a,c)*(.63*diffPower+.48*(unitsOf(units,c).length-count(i,c)))
   }
   v+=(signFor(a,after)-signFor(a,who(i)))*.85
  }
  if(add)v+=.7*signFor(a,owner(add));
  for(const k of [drop,second])if(k)v-=.7*signFor(a,owner(k));
  for(const z of unique([i,add,drop,second].filter(Boolean).map(zone))){
   const before=boardStats(z),end=stats(z,{owner,physical});
   const delta=end[a].pts-end[b].pts-before[a].pts+before[b].pts;
   const soon=S.turn===7||held.some(k=>region(k)===z)||seenScore(z);
   const perm=(add||drop||second)&&!soon?Math.min(2,7-S.turn)*.2*importance:0;
   const scale=(soon?1.9:Math.max(.76+.24*importance,horizon?(.58+.56*priority(z))*importance:0))+perm;
   v+=delta*scale;
   if(z===2&&S.turn>=5){
    const controlGain=c=>Number(end[c].rank===3)-Number(before[c].rank===3);
    const known=held.includes('L03')||seenScore(2);
    if(known||!S.out.includes('L03')&&!S.discard.includes('L03'))
     v+=(known?24:6)*(controlGain(a)-controlGain(b))
   }
  }
  return v
 }
 function railValue(i){
  const units=reinforceAt(i,B,2),score=drop=>resultValue(B,{i,units,add:i,drop});
  const origins=railOrigins(i);
  return origins.length?bestOf(origins,score):score()
 }
 function ruralValue(i,units){
  const owner=j=>j===i?diceControl(units):who(j);
  const sources=blockedField(i)?[]:eventSources(R,'E38'),remove=ruralRemovals(i,owner);
  const outcomes=[...sources.map(drop=>resultValue(R,{i,units,add:i,drop})),
   ...remove.map(drop=>resultValue(R,{i,units,drop}))];
  return outcomes.length?Math.max(...outcomes):resultValue(R,{i,units})
 }
 function splitUnits(list,d,n){
  return [...list.map(x=>x===d?{...x,n:x.n-n}:x),{c:R,n}]
 }
 function ruralPlan(i){
  const list=reinforceAt(i,R,2),reds=unitsOf(list,R),base=ruralValue(i,list);
  if(list.length===3||reds.length!==1||reds[0].n<3||pool(R)<=0)return base;
  return Math.max(base,ruralValue(i,splitUnits(list,reds[0],1)))
 }
 // 日军由未出牌的一方操控。上海三方各掷 d10，两方各有 45% 机率失去骰子。
 function shanghaiValue(a,removed){
  const outcome=uid=>{
   const list=dice(27).filter(d=>d.uid!==uid);
   return resultValue(a,{i:27,units:reinforceAt(27,Y,3,list,true),add:27})
  };
  if(room(27)||removed)return outcome(removed);
  if([R,B,Y].every(c=>has(27,c)))return .45*(outcome(of(27,R)[0].uid)+outcome(of(27,B)[0].uid))+.1*resultValue(a,{add:27});
  return bestOf(dice(27).filter(d=>d.c!==Y),d=>outcome(d.uid),resultValue(a,{add:27}))
 }
 function damaged(list,uid){
  return list.map(d=>d.uid===uid?{...d,n:d.n-1}:d).filter(d=>d.n>0)
 }
 function demolition(a,i,list=dice(i),left=2,initial=true){
  const units=reinforceAt(i,Y,2,list);
  let v=resultValue(a,{i,units,drop:initial?i:undefined});
  if(initial&&fieldCount(zone(i))<=3){
   // 禁止在本区立星，优先封住对手较多的一般格。
   const potential=c=>area(zone(i)).filter(j=>!star(j)&&who(j)===c).length;
   v+=.34*(potential(other(a))-potential(a))
  }
  if(left)for(const d of list)if(d.c!==Y)v=Math.max(v,demolition(a,i,damaged(list,d.uid),left-1,initial));
  return v
 }
 // M41 的判定在增援、可选转移后才触发。保留原位也是完整的候选方案。
 function exercise(a,i){
  return cached('exercise:'+a+':'+i,()=>{
   const units=i?reinforceAt(i,Y,2):null,owner=j=>i===j?diceControl(units):who(j);
   const n=land.filter(j=>star(j)&&owner(j)===Y).length;
   const score=(drop,add)=>{
    const total=n-Number(!!drop&&owner(drop)===Y)+Number(!!add&&owner(add)===Y);
    return resultValue(a,{i,units,drop,add})+(total>=3?worthVP(a):0)
   };
   const stay=score(),values=new Map(),targets=eventDestinations(Y);
   let best=stay;
   for(const from of eventSources(Y,'M41')){
    const moves=targets.map(to=>[to,score(from,to)]);
    if(!moves.length)continue;
    values.set(from,new Map(moves));
    best=Math.max(best,...moves.map(m=>m[1]))
   }
   return {stay,best,values}
  })
 }
 function sweepValue(i){
  const units=star(i)?reinforceAt(i,B,2):dice(i);
  const owner=j=>j===i?diceControl(units):who(j);
  const shield=land.filter(j=>(star(j)||j===i)&&owner(j)===B);
  const threatened=shield.filter(j=>has(j,R));
  const loss=bestOf(threatened,j=>of(j,R).some(d=>d.n===1)?1.55:.7);
  return resultValue(B,{i,units,add:star(i)?undefined:i})+loss+
   Math.min(2.6,threatened.length*.8+shield.length*.2)+.25*(7-S.turn)
 }
 function redMove(from,add){
  const units=reinforceAt(add,R,1);
  const attack=has(add,B)&&!peace(add)&&S.ar<maxAR()&&S.turn>=5;
  return resultValue(R,{i:add,units,add,drop:from})+(attack?1.25:0)
 }
 const redSource=from=>bestOf(eventDestinations(R),to=>redMove(from,to));
 function removePlan(a,drop){
  const sites=expansionSites('L48',a).filter(j=>j!==drop&&zone(j)===zone(drop));
  return Math.max(resultValue(a,{drop}),...sites.map(second=>resultValue(a,{drop,second})))
 }
 const reopen=(a,i)=>resultValue(a,{i,units:reinforceAt(i,a,1),add:i});
 function expansionValue(id){
  return cached('event:'+id,()=>{
   switch(id){
    case 'E37':return bestOf(expansionSites(id,B),railValue)*signFor(p,B);
    case 'E38':return bestOf(expansionSites(id,R),ruralPlan)*signFor(p,R);
    case 'M39':return -shanghaiValue(q);
    case 'M40':return -bestOf(expansionSites(id,q),i=>demolition(q,i));
    case 'M41':{
     const a=japanReinforcements();
     return -bestOf(a.length?a:[null],i=>exercise(q,i).best)
    }
    case 'L46':return signFor(p,B)*bestOf(expansionSites(id,B),sweepValue);
    case 'L47':{
     const moves=eventSources(R,id);
     const value=bestOf(moves,redSource);
     const future=moves.length||eventDestinations(R).length?1.15+.55*(7-S.turn):0;
     return signFor(p,R)*(value+future)
    }
    case 'L48':{
     const sites=expansionSites(id,p);
     if(sites.length&&lead>=19)return worthVP(p);
     return Math.max(0,bestOf(sites,i=>worthVP(p)+removePlan(p,i)),
      ...zones.map((_,z)=>bestOf(reopenSites(p,z),i=>reopen(p,i))))
    }
   }
  })
 }
 // 选点时重新评估目前盘面，避免沿用头条揭晓或上一步行动前的结果。
 function eventChoice(o){
  const [j,k]=o.steps,i=o.site;
  if(t.event==='M40'){
   const site=t.sites[0],stay=demolition(p,site,dice(site),0,false);
   return j?demolition(p,site,damaged(dice(site),j.uid),t.n-1,false)-stay:0
  }
  if(t.event==='E38'){
   const site=t.sites[0];
   return j?ruralValue(site,splitUnits(dice(site),dieAt(site,j.uid),j.j))-ruralValue(site,dice(site)):0
  }
  if(!j)return;
  if(j.op==='pull'&&j.event==='M39')return shanghaiValue(p,j.uid);
  if(j.op==='put'&&j.event==='M41')return exercise(p,i).best;
  if(j.op==='cardField'){
   switch(j.event){
    case 'M40':return demolition(p,i);
    case 'M41':return exercise(p,null).values.get(j.from).get(j.i);
    case 'L47':return redMove(j.from,j.i);
    case 'L48':return j.on?reopen(p,j.i):t.optional?resultValue(p,{drop:j.i}):removePlan(p,j.i);
    default:return resultValue(p,{add:j.on?j.i:undefined,drop:j.from||(!j.on?j.i:undefined)})
   }
  }
  if(j.op==='starEvent'){
   if(j.stage==='target'){
    if(j.c===R)return redSource(i);
    const plan=exercise(p,null);
    return Math.max(...plan.values.get(i).values())-plan.stay
   }
   if(j.stage==='sweep')return sweepValue(i);
   if(j.stage==='remove')return worthVP(p)+bestOf(expansionSites('L48',p).filter(a=>zone(a)===j.z),a=>removePlan(p,a))
  }
  if(j.type==='select'&&j.steps?.[0]?.event==='L48')return bestOf(j.sites,a=>reopen(p,a));
  if(k?.stage==='rail')return railValue(i);
  if(o.steps[2]?.stage==='rural')return ruralPlan(i)
 }
 function infiltrateEstimate(i,addN,k){
  const grow=of(i,p).find(d=>d.n<6),fresh=!grow,attN=grow?Math.min(6,grow.n+addN):addN;
  const targets=dice(i).filter(b=>b.c!==p&&!(p===B&&b.c===W)&&!(era()===1&&b.c===other(p))&&match(b,k.target||'BYW')&&!(b.c===R&&protectedRed(i)));
  if(!targets.length)return 0;
  const baseOwner=fresh?changed(i,p):who(i);
  const ev=bestOf(targets,b=>{
   let margin=attN+k.ops-b.n+(p===R&&b.c===Y&&af('M25')?1:0)-(i===30&&p===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
   let chance=0;for(let x=0;x<10;x++)chance+=Math.max(0,Math.min(10,x+margin));chance/=100;
   const front=Number(violatesFront(p,i,b.c)),before=lead-front;
   if(before<=-20)return -2300;
   const ahead=before>0||before===0&&S.diplomat===p;
   const extra=coupHasExtra(i,b.c),inTruce=peace(i),failVP=extra&&inTruce?1:0;
   const loss=!failVP?0:before-failVP<=-20?2300:(hard?vpScale(q,failVP):2.45)*failVP;
   const nAfter=c=>count(i,c)+(fresh&&c===p?1:0)+(c===p?1:0)-(c===b.c?1:0);
   const mx=Math.max(nAfter(R),nAfter(B),nAfter(Y),nAfter(W)),ws=[R,B,Y,W].filter(c=>nAfter(c)===mx);
   const winOwner=ws.length===1&&ws[0]!==W?ws[0]:null;
   const convSwing=swing(i,winOwner)-swing(i,baseOwner);
   const gain=convSwing+b.n*(b.c===q?1.47:.88)+.55;
   const winAlert=!extra?0:inTruce
    ?(S.alert>=5?0:(ahead?-1.1:1.55)*(S.alert<=3?1.65:1)*importance)
    :(S.alert===2?(ahead?(chance>=.45?920:20):-1000):(ahead?.65:-1.65)*(S.alert===3?2.2:1)*importance);
   const failAlert=0;
   let redFix=0;
   if(redHard){
    if(chance<.5)redFix-=(.5-chance)*(k.safe?3:failVP?6.5:4.5);
    if(extra&&!inTruce&&!ahead&&S.alert<=3)redFix-=chance*(S.alert<=2?40:3);
   }
   return chance*(gain+winAlert)+(1-chance)*((k.safe?0:-attN*.7)+failAlert-loss)-2.45*front+redFix
  },-20);
  return k.safe?Math.max(0,ev):ev
 }
 function m37BattleEstimate(origin,addW,bat){
  const targets=(bat?.sites||near[origin].filter(j=>has(j,Y))).filter(j=>has(j,Y));
  if(!targets.length)return 0;
  const saved=S.board[origin];
  try{
   S.board[origin]=reinforceAt(origin,W,addW);
   const u=bat||battle(p,targets,1,'M37',{origin,vs:[Y],mod:2,local:true,ignore:true});
   return Math.max(0,missionValue(u))
  }finally{S.board[origin]=saved}
 }
 function menuValue(o){
  const j=o.steps[0],k=o.steps[1],i=o.site||j?.i;
  if(!j)return 0;
  if(j.type==='ops')return actionValue(j.mode,j.ops,j.id);
  if(j.type==='battle'||j.type==='coup')return missionValue(j);
  if(j.type==='menu'){
   if(j.label?.startsWith('弃掉一张')){
    if(j.p===q&&o.label==='强攻上海'){
     const payP=remaining(B,false)===0&&S.ar>=maxAR()?.35:oppHoldProb([...publicPool().unseen].filter(x=>!scoring(x)&&CARDS[x].ops>=2));
     const payVal=1.1-(hard?vpScale(B,1):2.45);
     const shanghaiHit= (has(27,B)?harm(27,of(27,B)[0],2):0)+valueAdd(27,Y,2);
     return payP*payVal+(1-payP)*shanghaiHit
    }
    return p===B?1.4:1
   }
   return .85
  }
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
   case 'put':return valueAdd(i,j.c,j.n,j.newDie)+(k?.op==='infiltrate'?infiltrateEstimate(i,j.n||1,k):0)+(k?.type==='battle'&&k.id==='M37'?m37BattleEstimate(i,j.n||2,k):0);
   case 'pull':return harm(i,dieAt(i,j.uid),6);
   case 'reduce':{
    let v=harm(i,dieAt(i,j.uid));
    if(k?.op==='march')return v+(k.n<=3?1.53:.84);
    return v+(k?.op==='put'?valueAdd(k.i,k.c):0)
   }
   case 'force':return 1+eventValue(j.id)*-1;
   case 'discard':case 'exchange':case 'break':{
    if(k?.op==='draw'&&S.ar>0&&S.ar<maxAR()){
     const playsAfter=maxAR()-S.ar+(S.round.extra[p]?1:0);
     if(due.length>=playsAfter)return -2200
    }
    const c=CARDS[j.id],hostile=c.col===q||c.col===Y;
    if(j.p===q&&j.op==='discard')return c.ops+(c.col===q?3:-1)-eventValue(j.id)*.45;
    if(k?.op==='moveChoice')return c.ops-.7*eventValue(j.id);
    if(j.op==='exchange')return c.col===q||c.col===W?-4:0;
    return (hostile?2.5:-.5)-c.ops*.55-.47*eventValue(j.id)+(k?.op==='vp'?2:0)
   }
   case 'replay':return eventValue(j.id);
   case 'block':return blockValue(j.v,!!j.withBattle);
   case 'vp':return j.n*(j.p===p?1.9:-1.9);
   case 'random':return j.p===q?2:-1.72;
   case 'bomb':return j.p===q?5:-5;
   case 'warlord':return weight(i)+power(i,W);
   case 'revolt':{
    const hasY=near[i].some(j=>has(j,Y));
    const rise=hasY||has(i,W)?valueAdd(i,W,2)+(hasY?m37BattleEstimate(i,2):0):-20;
    const cp=p===R&&has(i,R)&&has(i,W)?missionValue(coup(p,[i],2,{target:W,safe:true,ignore:true})):-20;
    return Math.max(rise,cp)
   }
   case 'railMove':return power(i,p)+railReach(i,p).length*.32;
   case 'relocate':return j.sites.length?1:-1;
   case 'cut':return sum(j.edges[0].split('-').map(Number).map(l=>power(l,q)-power(l,p)));
   case 'coup':case 'fight':return 9;
   default:return 1
  }
 }
 function choice(o){
  const j=o.steps[0],i=o.site;
  if(t.type==='menu'||t.type==='select'||t.event==='M40'||t.event==='E38'){
   const score=eventChoice(o);
   if(score!==undefined)return score
  }
  if(t.type==='menu')return menuValue(o);
  if(t.type==='rail')return j?.op==='railEdit'?railEdgeValue(j.e,j.mode):0;
  if(!i)return 0;
  switch(t.type){
   case 'draft':return fieldValue(i,'draft');
   case 'layout':
    if(t.id==='M39'&&t.mode==='establish'&&i===27&&who(27)===p&&era()===1&&!done('M39')&&eventValue('M39')<0)return 100;
    return t.mode==='shiftField'?(t.from?shiftValue(t.from,i):shiftValue(i)):fieldValue(i,t.mode);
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
 // ==================== 大师 AI（Level 3 · v6.6 统一胜率＋手牌资产负债＋光束放置＋2 层对抗搜索） ====================
 // 严格遵守零隐藏信息作弊（绝不读对手手牌与牌库）与零预掷乱数原则。
 const masterPoolCache={};
 function masterUnseenPool(side){
  const myHand=S.hand[side]||[];
  const key=side+':'+myHand.length+':'+S.out.length+':'+S.discard.length;
  if(masterPoolCache[key])return masterPoolCache[key];
  const eras=['E',...(S.turn>=3?['M']:[]),...(S.turn>=5?['L']:[])];
  const cards=eras.flatMap(gameDeck);
  const known=new Set([...myHand,...S.discard,...S.out,...S.active,...(S.heads[side]?[S.heads[side]]:[]),...(privilege(side,4)&&S.heads[other(side)]?[S.heads[other(side)]]:[])]);
  const unseen=new Set(cards.filter(k=>!known.has(k)));
  const oppCards=Math.max(1,handLimit()-Math.max(0,S.ar-1)-(S.ar>0?1:0));
  return masterPoolCache[key]={unseen,count:Math.max(1,unseen.size),oppCards}
 }
 function masterHoldProb(ids,poolInfo){
  if(!ids.length)return 0;
  const {count,oppCards}=poolInfo;
  return ids.length>=count?.96:Math.min(.96,1-Math.pow(Math.max(0,1-ids.length/count),oppCards))
 }
 // 以统一「预期净 VP」单位评估当前完整盘面 S 对 side 的胜率价值（终局胜 ±2500）。
 function masterEval(side,fast=false){
  const opp=other(side);
  if(S.winner)return S.winner===side?2500:-2500;
  const curLead=side===R?S.vp:-S.vp;
  if(curLead>=20)return 2500;
  if(curLead<=-20)return -2500;
  const leadsNow=curLead>0||curLead===0&&S.diplomat===side;
  const quiet=!S.merit.R&&!S.merit.B;
  const arLeft=Math.max(0,maxAR()-Math.max(0,S.ar));
  const turnsLeft=7-S.turn;
  const isFinalTurn=S.turn===7;
  const myHand=S.hand[side]||[];
  const myIntel=side===p&&S.ai?.side===p&&S.ai.intel?.turn===S.turn?S.ai.intel.scores:[];
  const poolInfo=masterUnseenPool(side);
  const unseenHas=id=>poolInfo.unseen.has(id);

  // 1. 已实现天命国运 VP（1.00 = 1 点永久净 VP；第 7 回合直算精确 1949 终局净分！）
  const brink=Math.max(0,Math.abs(curLead)-10)*.052;
  const vpMult=isFinalTurn?1.08+brink:1+brink+(S.turn===6?.12:0)+(S.alert<=2&&Math.abs(curLead)<=5?.30:0);
  let total=curLead*vpMult;

  // 2. 全警戒梯度张力（5 ↔ 4 ↔ 3 ↔ 2 ↔ 1）：领先方压警戒抢和平（蓝方前中期抢停战时钟加权！），落后方誓死守警戒拒和平！
  {
   const leadEdge=leadsNow?1:-1;
   const clockBoost=side===B&&leadsNow&&S.turn<=5?1.24:1;
   if(S.alert===2){
    const quietMul=quiet?(arLeft===0?18.5:arLeft<=2?12.0:7.2):3.6;
    total+=leadEdge*quietMul*clockBoost;
    if(!leadsNow)total-=4.8
   }else if(S.alert===3){
    total+=(leadEdge*(quiet?2.4:1.55)+(leadsNow?1.5:-2.2))*clockBoost
   }else if(S.alert===4){
    total+=(leadsNow?.78*clockBoost:-1.08)*(S.turn>=4?1.25:.85)
   }else{
    total+=(leadsNow?-.35*clockBoost:.58)*(S.turn>=4?1.1:.7)
   }
  }

  // 3. 四大战区预期剩余计分价值（第 7 回合精确终局计分＋未出 E0z/L0z 叠加！）
  const finalW=[.16,.20,.26,.34,.46,.64,1.02][S.turn-1];
  for(let z=0;z<4;z++){
   const st=stats(z);
   const d=st[side].pts-st[opp].pts;
   const eId='E0'+(z+1),lId='L0'+(z+1);
   const holdE=myHand.includes(eId),holdL=myHand.includes(lId);
   const intelZ=myIntel.some(k=>+k.slice(1)-1===z&&!S.out.includes(k)&&!S.discard.includes(k));
   let w=finalW;
   if(holdE||holdL)w+=.78;
   else if(intelZ)w+=.70;
   if(!holdE&&unseenHas(eId))w+=(S.turn<=2?.48:.29);
   if(!holdL&&S.turn>=5&&unseenHas(lId))w+=(isFinalTurn?.58:.50);
   else if(!holdL&&S.turn<5)w+=.15+.03*S.turn;
   total+=d*w;

   // 华东 L03 全面控制直胜威胁／机会（含渐进拆星进度奖惩，使 AI 主动发动双步连环撤星！）
   if(z===2&&S.turn>=5&&!S.out.includes('L03')&&!S.discard.includes('L03')){
    const fc=fieldCount(2);
    if(fc>0){
     const l03Held=myHand.includes('L03'),l03Unseen=unseenHas('L03'),l03Intel=myIntel.includes('L03');
     if(st[side].rank===3)total+=l03Held?42:l03Unseen?16:6.5;
     else if(st[opp].rank===3){
      let pen=l03Intel?48:l03Unseen?28:12;
      // 若对手全控但仅剩 1 颗可撤之星（我方潜伏其上），比剩 2+ 颗星更容易下轮直接拆爆！
      if(fc===1&&area(2).some(i=>star(i)&&has(i,side)&&!protectedField(i,side)))pen*=.66;
      else if(fc>=2)pen+=fc*2.4;
      total-=pen
     }
     else if(st[opp].s===fc&&st[opp].n>=st[side].n-1)total-=l03Unseen?6.0:2.4;
     else if(st[side].s===fc&&st[side].n>=st[opp].n-1)total+=l03Held?8.5:l03Unseen?3.0:1.1
    }
   }
  }

  // 4. 中期（T3–T4）精确 1945 日本受降后四大战区投射价值！
  if(era()===1){
   const surrOwner=i=>{
    const nY=count(i,Y),nR=count(i,R)+(i<10&&nY>0?1:0),nB=count(i,B)+(i>=10&&i!==30&&nY>0?1:0),nW=count(i,W);
    if(i===30){const tb=nB+1+(af('M17')?1:0);return tb>Math.max(nR,nW)?B:nR>Math.max(tb,nW)?R:null}
    const hi=Math.max(nR,nB,nW);if(!hi)return null;
    const tops=[R,B,W].filter((c,ix)=>[nR,nB,nW][ix]===hi);
    return tops.length===1&&tops[0]!==W?tops[0]:null
   };
   const surrW=S.turn===4?.40+.32*(Math.max(0,S.ar)/maxAR()):.22;
   for(let z=0;z<4;z++){
    const stAfter=stats(z,{owner:surrOwner});
    total+=(stAfter[side].pts-stAfter[opp].pts)*surrW
   }
  }

  // 5. 版图控制、永久实体战场锚点、兵力结构与潜伏布子
  const structScale=isFinalTurn?Math.max(.22,arLeft/maxAR()):1;
  let bStarCount=0;
  for(const i of land){
   const own=control(i),isStar=scoreStar(i),phys=star(i);
   if(phys&&own===B)bStarCount++;
   const nS=count(i,side),nO=count(i,opp),pS=power(i,side),pO=power(i,opp);
   if(own===side||own===opp){
    const sgn=own===side?1:-1;
    total+=sgn*(.17+(isStar?.31:0)+(crossRail.has(i)?.08:0)+(!rail(i)&&i!==30?.07:0))*structScale
   }
   let adjOpp=nO>0,adjSide=nS>0;
   if(!adjOpp||!adjSide){
    const ns=near[i],midEra=era()===1;
    for(let k=0;k<ns.length;k++){
     const j=ns[k];
     if(!adjOpp&&(has(j,opp)||midEra&&has(j,Y)))adjOpp=true;
     if(!adjSide&&(has(j,side)||midEra&&has(j,Y)))adjSide=true;
     if(adjOpp&&adjSide)break
    }
   }
   if(pS>0){
    total+=(Math.min(6,pS)*(adjOpp?.094:.024)+Math.max(0,pS-6)*.018+(nS>=2&&isStar?.23:nS>=2?.07:0))*structScale;
    if(phys&&own===opp&&!protectedField(i,side))total+=(.30+(zone(i)===2&&S.turn>=5?.45:0))*structScale
   }
   if(pO>0){
    total-=(Math.min(6,pO)*(adjSide?.094:.024)+Math.max(0,pO-6)*.018+(nO>=2&&isStar?.23:nO>=2?.07:0))*structScale;
    if(phys&&own===side&&!protectedField(i,opp))total-=(.28+(zone(i)===2&&S.turn>=5?.48:0))*structScale
   }
   if(has(i,W)&&has(i,B)){
    const wb=.10*power(i,W)*structScale;
    total+=(side===B?wb:-wb)
   }
  }

  // 6. 大国外交格（40 莫斯科 / 41 华盛顿）与美苏外交牌 C00
  const l37Alive=myHand.includes('L37')||S.turn>=4&&unseenHas('L37');
  const dipW=(.92+(l37Alive?1.25:0))*Math.max(.35,structScale);
  let dipOwnCount=0;
  for(const k of dip){
   const own=control(k);
   if(own===S.diplomat)dipOwnCount++;
   if(own===side)total+=dipW;
   else if(own===opp)total-=dipW;
   total+=(power(k,side)-power(k,opp))*.09*structScale;
   if(k===40&&side===R&&count(40,R)>=2&&S.turn>=3&&!done('L07')&&unseenHas('L07'))total+=.75;
   if(k===41&&af('L18')&&own===B)total+=(side===B?.95:-.95)
  }
  const dipVal=isFinalTurn?(S.ready?2.45+dipOwnCount*.25:1.12):(S.ready?1.85:1.0)+.24*dipOwnCount;
  total+=(S.diplomat===side?dipVal:-dipVal);

  // 7. 军事战功（回合末转真实 VP）与政经动员轨
  total+=(Math.min(5,S.merit[side])-Math.min(5,S.merit[opp]))*.98;
  const mobFuture=isFinalTurn?Math.max(.12,arLeft/maxAR()*.45):Math.max(.42,Math.min(1.22,(turnsLeft+1)/4));
  const mobVal=c=>{
   const g=S.mob[c];
   let v=g*(isFinalTurn?.18:.58);
   for(const ev of [2,4,6,8])if(privilege(c,ev)){
    const w=ev===8?2.05:ev===2?1.80:ev===4?1.35:.85;
    v+=w*mobFuture
   }
   return v
  };
  total+=mobVal(side)-mobVal(opp);

  // 8. 驻场持续事件＆前置链（E08→E10！）价值
  const span=Math.max(.25,turnsLeft+arLeft/maxAR());
  const addStay=(id,owner,val)=>{if(af(id))total+=(owner===side?val:-val)};
  addStay('E09',B,Math.min(4.2,Math.max(0,5-S.turn)*1.20));
  addStay('E10',B,S.turn<=2?Math.min(3.5,span*1.10):.5);
  if(done('E08')&&S.turn<=2&&!af('E10')&&!done('E10')&&(myHand.includes('E10')||unseenHas('E10'))){
   const unlockV=myHand.includes('E10')&&side===B?3.2:1.75;
   total+=(side===B?unlockV:-unlockV)
  }
  addStay('E17',R,Math.min(3.2,span*.58));
  addStay('E18',R,Math.min(3.8,span*.66));
  addStay('E27',R,S.turn<=4?.90:0);
  addStay('M16',B,era()===1?Math.min(2.9,(4-S.turn+arLeft/maxAR())*1.15):0);
  addStay('M17',B,era()<=1?3.2:1.1);
  addStay('M25',R,era()===1?Math.min(2.6,(4-S.turn+arLeft/maxAR())*.95):0);
  addStay('M27',R,Math.min(2.8,span*.52));
  addStay('M31',S.vp<0?B:R,era()<=1?.55:0);
  addStay('L11',B,has(30,B)?1.45*structScale:.20);
  addStay('L15',B,Math.min(2.6,span*.95));
  addStay('L18',B,control(41)===B?1.35*structScale:.20);
  addStay('L27',R,Math.min(3.4,span*1.15));
  addStay('L29',R,control(36)===R?Math.min(2.4,span*.78):.35);
  addStay('L34',R,control(26)===R?Math.min(5.5,span*1.80):1.20);
  addStay('L36',S.vp<0?B:R,2.20);
  addStay('L46',B,Math.min(4.0,bStarCount*.60)*Math.max(.35,structScale));
  addStay('L47',R,Math.min(3.2,span*1.05));

  // 9. 当回合封锁（含 M19／M29 驻场陷阱！）、禁区封锁、减点与额外轮状态
  const oppTrapped=S.round.stuck[opp]||af(opp===R?'M19':'M29');
  const sideTrapped=S.round.stuck[side]||af(side===R?'M19':'M29');
  if(oppTrapped)total+=3.2+arLeft*.72;
  if(sideTrapped)total-=3.2+arLeft*.72;
  if(S.round.penalty[opp])total+=arLeft*.68;
  if(S.round.penalty[side])total-=arLeft*.68;
  if(S.round.extra[side])total+=1.85;
  if(S.round.extra[opp])total-=1.85;
  const oppNoP=S.round.noPlace?.[opp]?.length||0,sideNoP=S.round.noPlace?.[side]?.length||0;
  const oppNoB=S.round.noBattle?.[opp]?.length||0,sideNoB=S.round.noBattle?.[side]?.length||0;
  if(oppNoP||sideNoP)total+=(oppNoP-sideNoP)*(.45+arLeft*.26);
  if(oppNoB||sideNoB)total+=(oppNoB-sideNoB)*(.50+arLeft*.22);

  // 10. 后期王牌前置阵地（沂蒙山 L24、津张 L31、锦州 L32、南京+美格 L08）
  if(S.turn>=5){
   if(unseenHas('L24')&&!done('L24')&&has(22,R))total+=(side===R?1.50:-1.50);
   if(unseenHas('L31')&&!done('L31')&&control(12)===R&&control(14)===R)total+=(side===R?2.0:-2.0);
   if(unseenHas('L32')&&!done('L32')&&control(8)===R)total+=(side===R?1.40:-1.40);
   if(unseenHas('L08')&&!done('L08')&&control(41)===B&&control(26)===B)total+=(side===B?1.10:-1.10);
  }

  if(!fast){
   // 11. 铁路连通远援网价值（黄金甜蜜点：前期低、后期关键枢纽高、上限 125 避免过度修路！）
   const railW=(S.turn>=5?.030:S.turn>=3?.018:.010)*Math.max(.35,structScale);
   const rS=Math.min(125,railReachScore(side)),rO=Math.min(125,railReachScore(opp));
   total+=(rS-rO)*railW;

   // 12. 警戒 ≤3 非停战区 ★ 政变和平杀招风险（零配置快速扫描！）
   if(S.alert<=3){
    let myCoup=0,oppCoup=0;
    const midEra=era()===1;
    for(let idx=0;idx<land.length;idx++){
     const i=land[idx];
     if(!star(i)||peace(i))continue;
     const ds=dice(i);
     if(ds.length<2)continue;
     const scanActor=(actor)=>{
      let bestP=0,oppA=other(actor);
      for(let ia=0;ia<ds.length;ia++){
       const a=ds[ia];if(a.c!==actor)continue;
       for(let ib=0;ib<ds.length;ib++){
        const b=ds[ib];
        if(b.c===actor||(actor===B&&b.c===W)||(midEra&&b.c===oppA)||(b.c===R&&protectedRed(i)))continue;
        if(!coupHasExtra(i,b.c))continue;
        const margin=a.n+3-b.n+(actor===R&&b.c===Y&&af('M25')?1:0)-(i===30&&actor===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
        let ch=0;for(let x=0;x<10;x++)ch+=Math.max(0,Math.min(10,x+margin));
        ch/=100;if(ch>bestP)bestP=ch
       }
      }
      return bestP
     };
     const mc=scanActor(side),oc=scanActor(opp);
     if(mc>myCoup)myCoup=mc;
     if(oc>oppCoup)oppCoup=oc
    }
    if(S.alert===2){
     if(leadsNow)total+=myCoup*17.5;
     else total-=oppCoup*26.5
    }else if(S.alert===3){
     if(leadsNow)total+=myCoup*3.5;
     else total-=oppCoup*4.4
    }
   }
  }
  return total
 }

 // 精确随机期望值：政变 2 分支 Expectimax
 function masterCoupEV(u,actor=p){
  const {i,ops,safe}=u,a=dieAt(i,u.a),b=dieAt(i,u.b);
  if(!a||!b)return {ev:-2500,chance:0};
  const margin=a.n+ops-b.n+(actor===R&&b.c===Y&&af('M25')?1:0)-(i===30&&actor===R&&af('L11')?2:0)-(b.c===R&&af('E18')?2:0);
  let chance=0;
  for(let x=0;x<10;x++)chance+=Math.max(0,Math.min(10,x+margin));
  chance/=100;
  const front=violatesFront(actor,i,b.c),extra=coupHasExtra(i,b.c),inTruce=peace(i);
  const live=S;
  try{
   S=cloneSandbox(live);
   if(front)vp(actor,-1);
   if(!S.winner){
    const bd=dieAt(i,u.b);if(bd)bd.c=actor;
    if(extra){if(inTruce)alertBy(1,1);else alertBy(-1,1)}
   }
   const vWin=masterEval(actor),winSnap=S;
   S=cloneSandbox(live);
   if(front)vp(actor,-1);
   if(!S.winner){
    if(!safe){const ad=dieAt(i,u.a);if(ad)lose(i,ad,6)}
    if(extra&&inTruce)vp(other(actor),1)
   }
   const vLose=masterEval(actor);
   return {ev:chance*vWin+(1-chance)*vLose,chance,vWin,vLose,winSnap}
  }finally{S=live}
 }

 // 会战全 5 结局 × 警戒升降精确 Expectimax
 function masterFightOutcomeEV(cur,actor=p){
  const {i,vs,id}=cur,f=forceData(cur);
  if(!f.A)return {ev:-2500,winSnap:null};
  const live=S;
  const reroll0=actor===R&&af('E18')&&(!af('E10')||af('M27'));
  const buckets=new Map();
  const addProb=(x,y,w)=>{
   const A=Math.max(0,f.A+f.mod+x),D=f.D+y;
   const {res,major,raises}=battleResult(i,A,D);
   const dmgA=res===1?Math.max(1,A-2*D):0;
   const dmgD=res===-1?Math.max(1,D-2*A):res===-2?Math.max(2,D-2*A):0;
   const key=res+'|'+(raises?1:0)+'|'+(major?1:0);
   let b=buckets.get(key);
   if(!b){b={prob:0,dmgA:0,dmgD:0};buckets.set(key,b)}
   b.prob+=w;b.dmgA+=w*dmgA;b.dmgD+=w*dmgD
  };
  for(let x=0;x<10;x++){
   for(let y=0;y<10;y++){
    if(reroll0&&x===0){for(let x2=0;x2<10;x2++)addProb(x2,y,.001)}
    else addProb(x,y,.01)
   }
  }
  let ev=0,bestSnap=null,bestW=-1;
  const treaty=vs===other(actor)&&af('L36'),front=vs===other(actor)&&af('M31')&&!live.round.m31Paid;
  try{
   for(const [key,bk] of buckets){
    const prob=bk.prob;
    const [res,raises,major]=key.split('|').map(Number);
    const dmgA=Math.max(1,Math.round(bk.dmgA/prob));
    const dmgD=Math.max(1,Math.round(bk.dmgD/prob));
    S=cloneSandbox(live);
    if(f.german)S.round.german=true;
    if(air(cur,i))S.round.air=true;
    if(front){S.round.m31Paid=true;vp(actor,-1)}
    if(treaty){cancel('L36');vp(other(actor),2)}
    if(!S.winner){
     const curDefs=dice(i).filter(d=>f.def.some(fd=>fd.uid===d.uid));
     const curAttLocal=of(i,f.own);
     const hitAtt=n=>{
      let r2=n;
      const pairs=f.att.slice().sort((a,b)=>(a[1].c===actor?1:0)-(b[1].c===actor?1:0)||(a[0]===i?1:0)-(b[0]===i?1:0));
      for(const [sj,fd] of pairs){if(r2<=0)break;const d=dieAt(sj,fd.uid);if(!d)continue;const c2=Math.min(d.n,r2);lose(sj,d,c2);r2-=c2}
     };
     if(res===2){for(const d of curDefs)d.c=f.own}
     else if(res===1){
      let rem=dmgA;curDefs.sort((a,b)=>a.n-b.n);
      for(const d of curDefs){if(rem<=0)break;const cutN=Math.min(d.n,rem);lose(i,d,cutN);rem-=cutN}
     }else if(res===0){
      const n=major?2:1;
      let r1=n;for(const d of curDefs){if(r1<=0)break;const c1=Math.min(d.n,r1);lose(i,d,c1);r1-=c1}
      hitAtt(n)
     }else if(res===-1){
      hitAtt(dmgD)
     }else if(res===-2){
      if(curAttLocal.length&&id!=='M37'){
       for(const d of curAttLocal){if(sides.includes(vs))d.c=vs;else lose(i,d,6)}
      }else hitAtt(dmgD)
     }
     if(res>0){
      merit(actor);
      if(id==='M37')addPoint(i,actor,false,1);
      if(id==='E20'&&res===2||id==='M15'||id==='M37')vp(actor,1);
      if(id==='L33'||id==='L34')vp(actor,2)
     }
     if(res<0&&sides.includes(vs))merit(vs);
     if(id==='L17'&&res<=0)vp(B,-1);
     if(raises&&!S.winner)alertBy(1,1);
     if(!S.winner){
      if(id==='L10'&&control(19)===B)vp(B,2);
      if(id==='L32'&&control(8)===R){
       vp(R,2);
       for(const ne of area(0))if(ne!==8&&has(ne,B)){
        let r=2;for(const d of of(ne,B)){if(r<=0)break;const c=Math.min(d.n,r);lose(ne,d,c);r-=c}
       }
      }
     }
    }
    const val=masterEval(actor,prob<.12);
    ev+=prob*val;
    if(res>=1&&prob>bestW){bestW=prob;bestSnap=S}
   }
   return {ev,winSnap:bestSnap}
  }finally{S=live}
 }

 // 找最佳支援组合并算会战 Expectimax
 function masterBattleEV(u,actor=p){
  let cur=u,k=0,v;
  const chain=[cur];
  while(k++<12&&(v=reinforce(cur))){cur=v;chain.push(cur)}
  let bestRes=masterFightOutcomeEV(cur,actor),bestCur=cur;
  const actorLead=actor===R?S.vp:-S.vp;
  if(chain.length>=2&&S.alert<5&&(actorLead>0||actorLead===0&&S.diplomat===actor)){
   const cand=chain[chain.length-2];
   if(forceData(cand).att.some(([j,d])=>d.c===actor)||u.id==='M37'){
    const alt=masterFightOutcomeEV(cand,actor);
    if(alt.ev>bestRes.ev+.08){bestRes=alt;bestCur=cand}
   }
  }
  return {...bestRes,bestCur}
 }

 // 精确随机期望值：政经动员 2 分支 Expectimax
 function masterMobilEV(actor=p){
  const g=S.mob[actor]+1,m=mobil[g];
  if(!m)return {ev:-2500};
  const pOk=(10-m[1])/10,pts=m[S.mob[other(actor)]<g?2:3]??0;
  const live=S;
  try{
   S=cloneSandbox(live);
   S.round.tries[actor]=(S.round.tries[actor]||0)+1;
   S.mob[actor]=g;
   if(pts)vp(actor,pts);
   const vOk=masterEval(actor),okSnap=S;
   S=cloneSandbox(live);
   S.round.tries[actor]=(S.round.tries[actor]||0)+1;
   const vFail=masterEval(actor);
   return {ev:pOk*vOk+(1-pOk)*vFail,pOk,vOk,vFail,okSnap}
  }finally{S=live}
 }

 // 多点放置影响力光束搜索（Beam Search，强化计分区与华东反全控优先预筛！）
 function masterPlaceBeam(u,actor=p,beamW=3,topK=5){
  const live=S;
  const heldZones=new Set((S.hand[actor]||[]).filter(scoring).map(k=>+k.slice(1)-1));
  const boardSig=b=>{
   let s='';
   for(let i=1;i<=41;i++){
    const xs=b[i];if(!xs.length)continue;
    s+=i+':';for(const d of xs)s+=d.c+d.n;s+=';'
   }
   return s
  };
  try{
   let beam=[{state:cloneSandbox(live),u:{...u,bonus:(u.bonus||[]).slice()},firstSite:null,val:masterEval(actor,true)}];
   const doneList=[];
   const maxSteps=Math.min(7,(u.n||0)+(u.bonus?.length||0));
   for(let stepIdx=0;stepIdx<maxSteps;stepIdx++){
    const nextBeam=[],seen=new Map();
    for(const node of beam){
     S=node.state;
     const opts=options(node.u).filter(o=>o.site);
     if(!opts.length){doneList.push(node);continue}
     const ranked=opts.map(o=>{
      const i=o.site,j=o.steps[0];
      let h=placement(i,j,node.u);
      if(i<=39){
       if(star(i)&&control(i)!==actor)h+=.95;
       if(of(i,actor).some(d=>d.n===6)&&room(i))h+=.75;
       const z=zone(i);
       if(heldZones.has(z))h+=.90;
       if(z===2&&S.turn>=5&&star(i)&&control(i)===other(actor))h+=1.80
      }
      return {o,h}
     }).sort((a,b)=>b.h-a.h).slice(0,stepIdx===0?topK+2:topK);
     for(const {o} of ranked){
      const i=o.site,st0=o.steps[0];
      const stNext=cloneSandbox(node.state);
      S=stNext;
      const fresh=st0.newDie||of(i,actor).every(d=>d.n===6);
      if(fresh&&pool(actor)<=0)continue;
      if(!addPoint(i,actor,fresh,1,st0.uid))continue;
      const cost=placeCost(i,actor,node.u.diplomatic),aid=node.u.bonus?.includes(ally(i))?ally(i):null;
      const nLeft=node.u.n-(aid?Math.max(0,cost-1):cost);
      const bLeft=aid?node.u.bonus.filter(k=>k!==aid):node.u.bonus.slice();
      const uNext={...node.u,n:nLeft,bonus:bLeft};
      const sig=boardSig(stNext.board)+'|'+nLeft+'|'+bLeft.join(',');
      if(seen.has(sig))continue;
      const val=masterEval(actor,true);
      const entry={state:stNext,u:uNext,firstSite:node.firstSite??i,val};
      seen.set(sig,entry);
      nextBeam.push(entry)
     }
    }
    if(!nextBeam.length)break;
    nextBeam.sort((a,b)=>b.val-a.val);
    beam=nextBeam.slice(0,beamW);
    for(const nd of beam){
     if(nd.u.n<=0&&(!nd.u.bonus||!nd.u.bonus.length))doneList.push(nd)
    }
   }
   const finals=doneList.length?doneList:beam;
   let bestNode=finals[0],bestFull=-Infinity;
   for(const nd of finals.slice(0,beamW)){
    S=nd.state;
    const fv=masterEval(actor,false);
    if(fv>bestFull){bestFull=fv;bestNode=nd}
   }
   return {val:bestFull,firstSite:bestNode.firstSite,state:bestNode.state}
  }finally{S=live}
 }

 // 开局 7/6 点自由布兵协同光束搜索（结合 T1 实际 8 张手牌！）
 function masterSetupBeam(u,actor=p){
  const live=S;
  const boardSig=(b,used)=>{
   let s='';
   for(let i=1;i<=39;i++){
    const xs=b[i];if(!xs.length)continue;
    s+=i+':';for(const d of xs)s+=d.c+d.n;s+=';'
   }
   return s+'|'+used.length
  };
  try{
   let beam=[{state:cloneSandbox(live),u:{...u,used:(u.used||[]).slice()},firstSite:null,val:masterEval(actor,true)}];
   const steps=Math.min(7,u.n);
   for(let k=0;k<steps;k++){
    const nextBeam=[],seen=new Map();
    for(const node of beam){
     S=node.state;
     const opts=options(node.u).filter(o=>o.site);
     if(!opts.length)continue;
     const ranked=opts.map(o=>({o,h:placement(o.site,o.steps[0],node.u)})).sort((a,b)=>b.h-a.h).slice(0,k===0?8:5);
     for(const {o} of ranked){
      const i=o.site,stNext=cloneSandbox(node.state);
      S=stNext;
      if(!addPoint(i,actor,false,1))continue;
      const uNext={...node.u,n:node.u.n-1,used:[...node.u.used,i]};
      const sig=boardSig(stNext.board,uNext.used);
      if(seen.has(sig))continue;
      let val=masterEval(actor,true);
      if(actor===R&&has(26,R))val+=.48;
      if(actor===R&&has(37,R))val+=.36;
      if(actor===B&&control(26)===B)val+=.85;
      if(actor===B&&has(12,B))val+=.45;
      const entry={state:stNext,u:uNext,firstSite:node.firstSite??i,val};
      seen.set(sig,entry);nextBeam.push(entry)
     }
    }
    if(!nextBeam.length)break;
    nextBeam.sort((a,b)=>b.val-a.val);
    beam=nextBeam.slice(0,4)
   }
   return beam[0]
  }finally{S=live}
 }

 // 评估在盘面 S1 下，对手 q 仅凭公开信息所能打出的「最强现实反击」伤害（2-Ply Adversarial Minimax）
 function masterOppThreat(stateAfter,actor=p){
  const opp=other(actor),live=S;
  try{
   S=cloneSandbox(stateAfter);
   if(S.winner)return 0;
   const oppBase=masterEval(opp,false);
   const oppOps=S.diplomat===opp&&S.ready?4:3;
   let maxSwing=0;

   // (a) 对手最强立即政变（抓警戒 2→1 非停战区 ★ 和平杀与关键战场收编！）
   const cPairs=coupPairs(coup(opp,land,oppOps));
   if(cPairs.length){
    const topC=cPairs.map(pair=>{
     const m=pair.a.n+oppOps-pair.b.n;
     const prio=(coupHasExtra(pair.i,pair.b.c)&&!peace(pair.i)&&S.alert<=3?25:0)+(star(pair.i)?5:0)+m;
     return {pair,prio}
    }).sort((a,b)=>b.prio-a.prio).slice(0,2);
    for(const {pair} of topC){
     const res=masterCoupEV({i:pair.i,a:pair.a.uid,b:pair.b.uid,ops:oppOps,safe:false},opp);
     const swing=res.ev-oppBase;
     if(swing>maxSwing)maxSwing=swing
    }
   }

   // (b) 对手最强立即会战（抓门户洞开与 3:1 全歼！）
   const bOpts=options(battle(opp,land,oppOps)).filter(o=>o.site);
   if(bOpts.length){
    const topB=bOpts.slice(0,8).map(o=>{
     let cur=o.steps[0],k=0,v;while(k++<8&&(v=reinforce(cur)))cur=v;
     const f=forceData(cur);
     return {cur,prio:f.A+f.mod-f.D+(star(o.site)?4:0)}
    }).sort((a,b)=>b.prio-a.prio).slice(0,2);
    for(const {cur} of topB){
     const res=masterFightOutcomeEV(cur,opp);
     const swing=res.ev-oppBase;
     if(swing>maxSwing)maxSwing=swing
    }
   }

   // (c) 对手快速 3 OP 贪婪放置反扑（侦测战区支配门槛被对手 1 手抢翻！）
   {
    const sP=cloneSandbox(stateAfter);S=sP;
    let uP=T('place',opp,{n:oppOps,diplomatic:false,bonus:[]});
    for(let k=0;k<oppOps;k++){
     const opts=options(uP).filter(o=>o.site);
     if(!opts.length)break;
     let bestO=null,hi=-Infinity;
     for(const o of opts){
      const i=o.site,cost=placeCost(i,opp,false);
      let h=(star(i)?2.0:1.0)+(control(i)===actor?1.6:control(i)===null?1.0:.2)+(of(i,opp).some(d=>d.n===6)&&room(i)?1.4:0);
      if(i<=39&&zone(i)===2&&S.turn>=5&&star(i)&&control(i)!==opp)h+=2.2;
      h/=Math.max(1,cost);
      if(h>hi){hi=h;bestO=o}
     }
     if(!bestO)break;
     const i=bestO.site,st0=bestO.steps[0],fresh=st0.newDie||of(i,opp).every(d=>d.n===6);
     if(fresh&&pool(opp)<=0)break;
     if(!addPoint(i,opp,fresh,1,st0.uid))break;
     uP={...uP,n:uP.n-placeCost(i,opp,false)};
     if(uP.n<=0)break
    }
    const swing=masterEval(opp,false)-oppBase;
    if(swing>maxSwing)maxSwing=swing
   }

   // (d) 对手最强战略布局反制
   for(const lm of ['revoke','establish']){
    S=cloneSandbox(stateAfter);
    const ls=layoutSites(opp,lm,oppOps);
    if(!ls.length)continue;
    let bestSite=-1,bestScore=-Infinity;
    for(const i of ls){
     const stB=stats(zone(i)),stA=stats(zone(i),{i,on:lm==='establish'});
     const sc=(stA[opp].pts-stA[actor].pts)-(stB[opp].pts-stB[actor].pts)+(zone(i)===2&&S.turn>=5&&stA[opp].rank===3?25:0);
     if(sc>bestScore){bestScore=sc;bestSite=i}
    }
    if(bestSite>0){
     const tmp=cloneSandbox(stateAfter);S=tmp;
     applyField(T('layout',opp,{mode:lm,ops:oppOps}),bestSite);
     const swing=masterEval(opp,false)-oppBase;
     if(swing>maxSwing)maxSwing=swing
    }
   }

   // (e) 对手持有未见计分牌立即结算的期望威胁（含 L03 华东全控直胜！）
   S=cloneSandbox(stateAfter);
   const poolInfo=masterUnseenPool(actor);
   let scoreThreat=0;
   for(let z=0;z<4;z++){
    const ids=['E0'+(z+1),...(S.turn>=5?['L0'+(z+1)]:[])].filter(k=>poolInfo.unseen.has(k));
    if(!ids.length)continue;
    const prob=masterHoldProb(ids,poolInfo);
    const st=stats(z),dOpp=st[opp].pts-st[actor].pts;
    if(z===2&&S.turn>=5&&ids.includes('L03')&&st[opp].rank===3){
     scoreThreat=Math.max(scoreThreat,prob*220)
    }else if(dOpp>0){
     scoreThreat=Math.max(scoreThreat,prob*dOpp*.55)
    }
   }
   return Math.max(0,Math.min(1800,maxSwing))+scoreThreat
  }finally{S=live}
 }

 // 模拟单一 (id, mode) 完整行动（严格修正 S.fired 仅于事件实际触发时写入，不误锁 E08→E10！）
 function masterSimulateCandidate(live,id,mode,head,opCache=null){
  const c=CARDS[id].col,n=effective(p,id);
  const forced=!head&&mustEvent(p,id)&&live.force[p]!==id&&!live.round.stuck[p];
  const unsafeEv=(cardId,actor)=>['E11','E26','E34','M12','M27','M33','L05','L20','L40','L44','L45'].includes(cardId)||
   cardId==='E30'&&actor===R||cardId==='L39'&&actor===B||cardId==='M39'&&!room(27)&&[R,B,Y].every(x=>has(27,x));

  const freshBox=(omitId)=>{
   const sb=cloneSandbox(live,omitId);
   sb.fired=live.fired.slice();
   sb.round.m31Paid=false;
   sb.ai=live.ai;
   if(id==='C00'){sb.ready=false;sb.diplomat=q}
   return sb
  };

  const runEventOnCurrentS=(cardId,actor,isHead)=>{
   if(S.winner)return 0;
   if(cardId==='L35'){
    const ld=actor===R?S.vp:-S.vp;
    if(ld>5||ld===5&&S.diplomat===actor)win(actor,'划江而治');
    else win(other(actor),'划江而治');
    return 0
   }
   if(cardId==='M27'){S.fired.push('M27');S.active.push('M27');next(put(R,19,R,2));drainDeterministic(2);return 0}
   if(unsafeEv(cardId,actor)){S.fired.push(cardId);return eventValue(cardId,isHead)/2.20}
   S.fired.push(cardId);
   if(CARDS[cardId].stay&&!af(cardId))S.active.push(cardId);
   if(cardId==='L24'||cardId==='L33')cancel('L46');
   if(af('M31')&&['E05','E12'].includes(cardId))vp(actor,-1);
   if(S.winner)return 0;
   const flow=cardId==='E14'||cardId==='M22'
    ?[select(actor,cardName(cardId),land.filter(i=>(cardId==='E14'||i!==30)&&room(i)&&(has(i,B)||cardId==='M22'&&has(i,Y))),[put(actor,'@',R,2),step('infiltrate',actor,{i:'@',ops:2,safe:true})])]
    :effects(cardId,actor,p,isHead);
   next(flow);
   let guard=0,missionShift=0;
   while(!S.winner&&S.q.length&&guard++<96){
    checkActive();
    const task=S.q.shift();
    if(task.type==='do'){if(safeOps.includes(task.op))perform(task);continue}
    if(task.type==='battle'){
     const opts=options(task).filter(o=>o.site);
     if(opts.length){
      const bestOpt=opts.sort((a,b)=>fightValue(b.steps[0])-fightValue(a.steps[0]))[0];
      const baseActor=masterEval(task.p);
      const bRes=masterBattleEV(bestOpt.steps[0],task.p);
      const deltaActor=bRes.ev-baseActor;
      missionShift+=task.p===p?deltaActor:-deltaActor
     }
     break
    }
    if(task.type==='coup'){
     const opts=options(task).filter(o=>o.site);
     if(opts.length){
      const bestOpt=opts.sort((a,b)=>coupValue(b.steps[0].list[0].steps[0])-coupValue(a.steps[0].list[0].steps[0]))[0];
      const baseActor=masterEval(task.p);
      const cRes=masterCoupEV(bestOpt.steps[0].list[0].steps[0],task.p);
      const deltaActor=cRes.ev-baseActor;
      missionShift+=task.p===p?deltaActor:-deltaActor
     }
     break
    }
    if(!interactive.includes(task.type))continue;
    const list=options(task);if(!list.length)continue;
    const dec=decide(task,2,true),o=list[dec.index];if(!o)continue;
    if(task.type==='layout'&&task.mode==='shiftField'&&!task.from){S.q.unshift({...task,from:o.site});continue}
    if(task.type==='layout'||task.type==='draft'){applyField(task,o.site);continue}
    next(o.steps)
   }
   return missionShift
  };

  const applyForcedDelta=(snapBefore,cardId,actorForEv)=>{
   const prevS=S;
   try{
    S=cloneSandbox(snapBefore);
    S.fired=snapBefore.fired.slice();
    const vBefore=masterEval(p);
    if(unsafeEv(cardId,actorForEv)){
     S.fired.push(cardId);
     return {delta:eventValue(cardId,false)/2.20,after:S}
    }
    const sh=runEventOnCurrentS(cardId,actorForEv,false);
    const vAfter=masterEval(p)+sh;
    return {delta:vAfter-vBefore,after:S}
   }finally{S=prevS}
  };

  try{
   S=freshBox(id==='C00'?null:id);

   // A. 计分牌
   if(scoring(id)){
    const z=region(id),st=stats(z),d=st.R.pts-st.B.pts;
    S.out.push(id);S.fired.push(id);
    if(id==='L03'&&(st.R.rank===3||st.B.rank===3))win(st.R.rank===3?R:B,'华东全面控制');
    else if(d)vp(d<0?B:R,Math.abs(d));
    return {val:masterEval(p),state:S,exact:true}
   }

   // B. 直接发动事件
   if(mode==='event'){
    const actor=sides.includes(c)?c:c===Y?q:p;
    if(unsafeEv(id,actor)){
     const base=masterEval(p);
     S.fired.push(id);
     return {val:base+eventValue(id,head)/2.20,state:S,exact:false}
    }
    const shift=runEventOnCurrentS(id,actor,head);
    let val=masterEval(p)+shift;
    if(id==='E14')val+=(actor===p?1.65:-1.65);
    else if(id==='M22')val+=(actor===p?1.05:-1.05);
    else if(id==='L30'||id==='L12')val+=extraTurnValue(actor,id,head)/2.20*(actor===p?1:-1);
    else if(id==='E13'&&head)val+=p===B?3.6:-3.6;
    return {val,state:S,exact:true}
   }

   // C. 政经动员（强制敌牌免触发事件；黄牌照常触发！）
   if(mode==='mobil'){
    const mKey='mobil';
    let mRes=opCache?.get(mKey);
    if(!mRes){mRes=masterMobilEV(p);if(opCache)opCache.set(mKey,mRes)}
    let val=mRes.ev,snap=mRes.okSnap||S;
    if(forced&&c===Y){
     const fd=applyForcedDelta(snap,id,q);
     val+=fd.delta;snap=fd.after
    }
    return {val,state:snap,exact:true}
   }

   // D. 放置影响力
   if(mode==='place'||mode==='dplace'){
    const free=p===R&&af('L27')&&!S.round.land&&mode==='place';
    const uP=T('place',p,{n:id==='C00'?4:n,diplomatic:mode==='dplace',bonus:id==='C00'&&mode==='place'?dip.filter(k=>control(k)===p):[],id});
    const bKey=id!=='C00'?mode+':'+n+':'+(free?1:0):'';
    let res1=bKey&&opCache?opCache.get(bKey):null;
    if(!res1){
     S=freshBox(id==='C00'?null:id);
     if(free)S.round.land=true;
     const bm=masterPlaceBeam(uP,p,3,5);
     S=bm.state;
     if(free){next(step('land',p));drainDeterministic(2)}
     res1={val:masterEval(p),state:S};
     if(bKey&&opCache)opCache.set(bKey,res1)
    }
    let v1=res1.val,st1=res1.state;
    if(forced){
     const fd=applyForcedDelta(st1,id,q);
     v1+=fd.delta;st1=fd.after;
     if(opCache)opCache.set('fd:'+id,fd.delta);
     if(!unsafeEv(id,q)&&id!=='C00'&&(c===Y||fd.delta<-1.8)){
      S=freshBox(id);
      const evSh=runEventOnCurrentS(id,q,false);
      if(!S.winner){
       const bm2=masterPlaceBeam(uP,p,2,4);
       S=bm2.state;
       if(free){S.round.land=true;next(step('land',p));drainDeterministic(2)}
       const v2=masterEval(p)+evSh;
       if(v2>v1+.15)return {val:v2,state:S,chooseFirst:true,exact:true,forcedDelta:fd.delta}
      }
     }
     return {val:v1,state:st1,chooseFirst:false,exact:true,forcedDelta:fd.delta}
    }
    return {val:v1,state:st1,chooseFirst:false,exact:true}
   }

   // E. 战略布局（建立／移除／转移战场）
   if(fieldCost[mode]){
    const sites=layoutSites(p,mode,n);
    if(!sites.length)return {val:-2500,state:S,exact:false};
    const fKey=id!=='C00'&&!(id==='M39'&&mode==='establish')?'layout:'+mode+':'+n:'';
    let baseRes=fKey&&opCache?opCache.get(fKey):null;
    if(!baseRes){
     let bestVal=-Infinity,bestState=S;
     const cands=[];
     if(mode==='shiftField'){
      for(const fr of sites)for(const to of layoutSites(p,'shiftField',n,fr))cands.push({fr,to,h:shiftValue(fr,to)});
      cands.sort((a,b)=>b.h-a.h);cands.splice(5)
     }else{
      for(const i of sites)cands.push({to:i,h:fieldValue(i,mode)});
      cands.sort((a,b)=>b.h-a.h);cands.splice(5)
     }
     for(const cd of cands){
      S=freshBox(id==='C00'?null:id);
      applyField(T('layout',p,{id,mode,ops:n,from:cd.fr}),cd.to);
      const v=masterEval(p);
      if(v>bestVal){bestVal=v;bestState=S}
     }
     baseRes={val:bestVal,state:bestState};
     if(fKey&&opCache)opCache.set(fKey,baseRes)
    }
    let v=baseRes.val,stCur=baseRes.state;
    const saveM39=id==='M39'&&mode==='establish'&&control(27)===p&&sites.includes(27);
    if(saveM39){
     S=freshBox(id);
     applyField(T('layout',p,{id,mode,ops:n}),27);
     return {val:masterEval(p),state:S,exact:true}
    }
    if(forced){const fd=applyForcedDelta(stCur,id,q);v+=fd.delta;stCur=fd.after}
    return {val:v,state:stCur,exact:true}
   }

   // F. 铁路破修（支援 4 OP 连续两段！）
   if(railCost[mode]){
    const edges=railEdges(p,mode,n);
    if(!edges.length)return {val:-2500,state:S,exact:false};
    const rKey=id!=='C00'?'rail:'+mode+':'+n:'';
    let baseRes=rKey&&opCache?opCache.get(rKey):null;
    if(!baseRes){
     const ranked=edges.map(e=>({e,h:railEdgeValue(e,mode)})).sort((a,b)=>b.h-a.h).slice(0,4);
     const maxSeg=Math.floor(n/railCost[mode]);
     let bestVal=-Infinity,bestState=S;
     const tryEdges=list=>{
      S=freshBox(id==='C00'?null:id);
      for(const e of list)perform(step('railEdit',p,{e,mode,cost:2}));
      const v=masterEval(p);
      if(v>bestVal){bestVal=v;bestState=S}
     };
     for(const {e} of ranked)tryEdges([e]);
     if(maxSeg>=2&&ranked.length>=2){
      for(let i=0;i<Math.min(3,ranked.length);i++)
       for(let j=i+1;j<Math.min(4,ranked.length);j++)
        tryEdges([ranked[i].e,ranked[j].e])
     }
     baseRes={val:bestVal,state:bestState};
     if(rKey&&opCache)opCache.set(rKey,baseRes)
    }
    let v=baseRes.val,stCur=baseRes.state;
    if(forced){const fd=applyForcedDelta(stCur,id,q);v+=fd.delta;stCur=fd.after}
    return {val:v,state:stCur,exact:true}
   }

   // G. 会战
   if(mode==='battle'){
    const bKey=id!=='C00'?'battle:'+n:'';
    let baseRes=bKey&&opCache?opCache.get(bKey):null;
    if(!baseRes){
     const bOpts=options(battle(p,land,n,id==='C00'?id:'')).filter(o=>o.site);
     if(!bOpts.length)return {val:-2500,state:S,exact:false};
     const topB=bOpts.sort((a,b)=>fightValue(b.steps[0])-fightValue(a.steps[0])).slice(0,3);
     let bestVal=-Infinity,bestSnap=S;
     for(const o of topB){
      const bRes=masterBattleEV(o.steps[0],p);
      if(bRes.ev>bestVal){bestVal=bRes.ev;bestSnap=bRes.winSnap||S}
     }
     baseRes={val:bestVal,state:bestSnap};
     if(bKey&&opCache)opCache.set(bKey,baseRes)
    }
    let v=baseRes.val,snap=baseRes.state;
    if(forced){const fd=applyForcedDelta(snap,id,q);v+=fd.delta;snap=fd.after}
    return {val:v,state:snap,exact:true}
   }

   // H. 政变
   if(mode==='coup'||mode==='dcoup'){
    const cKey=id!=='C00'?mode+':'+n:'';
    let baseRes=cKey&&opCache?opCache.get(cKey):null;
    if(!baseRes){
     const cOpts=options(coup(p,mode==='coup'?land:dip,mode==='dcoup'?4:n)).filter(o=>o.site);
     if(!cOpts.length)return {val:-2500,state:S,exact:false};
     const topC=cOpts.sort((a,b)=>coupValue(b.steps[0].list[0].steps[0])-coupValue(a.steps[0].list[0].steps[0])).slice(0,3);
     let bestVal=-Infinity,bestSnap=S;
     for(const o of topC){
      const cRes=masterCoupEV(o.steps[0].list[0].steps[0],p);
      if(cRes.ev>bestVal){bestVal=cRes.ev;bestSnap=cRes.winSnap||S}
     }
     baseRes={val:bestVal,state:bestSnap};
     if(cKey&&opCache)opCache.set(cKey,baseRes)
    }
    let v=baseRes.val,snap=baseRes.state;
    if(forced){const fd=applyForcedDelta(snap,id,q);v+=fd.delta;snap=fd.after}
    return {val:v,state:snap,exact:true}
   }

   return {val:masterEval(p)-2,state:S,exact:false}
  }finally{S=live}
 }

 // 大师 AI 完整出牌与头条决策（融合 v6.2 手牌资产负债留强出弱 ＋ v6.3 不误惩己方强事件 ＋ 解锁连段前瞻！）
 function masterPlan(){
  const head=t.type==='headline',a=legalHand(t);
  const live=S;
  const baseEq=masterEval(p);
  const left=head?maxAR():guaranteedPlaysLeft(p);
  const urgent=!head&&due.length>=left&&a.some(k=>due.includes(k));
  const mobLeft=(privilege(p,2)?2:1)-(S.round.tries?.[p]||0);
  const poolInfo=masterUnseenPool(p);
  const trapRisk=!head&&due.length>0&&left===due.length+1&&
   (S.turn>=3&&(poolInfo.unseen.has(p===R?'M19':'M29')||p===B&&poolInfo.unseen.has('M22'))||a.includes('M33'));

  // Step 0：先模拟全部候选以取得每张敌方强制牌的「精确 masterEval 事件伤害（forcedDelta）」，
  // 再精准计算手牌资产／负债（确保动员必优先烧掉真正最致命的敌方驻场核弹如 E18／E09／M19／L34！）
  const opCache=new Map(),simList=[];
  for(const id of a){
   const n=effective(p,id),c=CARDS[id].col,forced=!head&&mustEvent(p,id)&&S.force[p]!==id&&!S.round.stuck[p];
   const modes=head?['event']:legalModes(p,id);
   for(const mode of modes){
    if(!head&&mode==='event'&&(c===p||isExpansion(id))&&eventValue(id,false)<=0&&modes.some(m=>m!=='event'&&m!=='pass'))continue;
    if(!head&&mode==='pass'&&modes.some(m=>m!=='pass'))continue;
    const sim=masterSimulateCandidate(live,id,mode,head,opCache);
    simList.push({id,mode,n,c,forced,sim})
   }
  }

  const cardIntrinsic=new Map(),toxicInfo=new Map();
  const nonScoringHand=a.filter(k=>k!=='C00'&&!scoring(k));
  const holdSlots=Math.max(0,a.filter(k=>k!=='C00').length-left);
  if(!head){
   for(const k of a){
    if(k==='C00'||scoring(k)){cardIntrinsic.set(k,0);continue}
    const n=effective(p,k),col=CARDS[k].col;
    const isForced=mustEvent(p,k)&&S.force[p]!==k&&!S.round.stuck[p];
    const exactFd=opCache.get('fd:'+k);
    const heurEv=eventValue(k,false)/2.20;
    // 仅针对敌方「驻场核弹」（如 E18／E09／E17／M19／M29／L27／L34）采实盘精确净损，避免普通牌过度消耗高 OP 投入动员！
    const evV=col===q&&isForced&&CARDS[k].stay&&exactFd!==undefined?Math.min(heurEv,exactFd):heurEv;
    if(col===q&&isForced){
     if(evV<-.55)toxicInfo.set(k,evV);
     const liab=Math.min(0,n*.50+evV);
     cardIntrinsic.set(k,liab)
    }else if(col===Y&&isForced){
     const liab=Math.min(n*.45,n*.50+evV);
     cardIntrinsic.set(k,liab)
    }else{
     const asset=Math.max(n*.54,evV*.68);
     cardIntrinsic.set(k,asset)
    }
   }
  }
  const mobToxic=[...toxicInfo.keys()].filter(k=>canMobil(p,effective(p,k)));
  const safeCount=nonScoringHand.filter(k=>!toxicInfo.has(k)).length;
  const econW=head?0:Math.min(.72,.26+.09*Math.min(5,left-1));

  const actions=[];
  for(const {id,mode,n,c,forced,sim} of simList){
    let v=sim.val;
    const rawValue=v;

    if(scoring(id)&&urgent&&v<2200){
     v=2200+Math.max(-200,Math.min(200,v-baseEq))
    }else if(Math.abs(v)<1800){
     if(!head){
      const intr=cardIntrinsic.get(id)||0;
      if(mode==='event'){
       if(!scoring(id))v-=n*.34*econW
      }else if(mode==='mobil'&&toxicInfo.has(id)){
       const canHold=S.turn<7&&holdSlots>0&&safeCount>=left-due.length&&toxicInfo.size<=holdSlots;
       v-=intr*(canHold?.58:.95)
      }else if(forced&&toxicInfo.has(id)){
       const canBurn=mobLeft>0&&canMobil(p,n);
       const canHold=S.turn<7&&left>=2&&holdSlots>0&&safeCount>=left-due.length;
       if(canBurn)v-=2.4;
       else if(canHold)v-=Math.min(3.6,-toxicInfo.get(id)*.56);
       else v-=intr*econW
      }else{
       v-=intr*econW
      }

      if(mode!=='event'){
       if(mode==='mobil'&&mobLeft===1&&mobToxic.length&&c!==q)v-=3.4;
       if(due.length>0&&forced&&id===(p===R?'M19':'M29')&&mode!=='mobil')v-=left<=due.length+2?2200:26;
       if(due.length>0&&left<=due.length+1&&id==='M33')v-=18
      }
      if(scoring(id)&&!urgent){
       const z=region(id),st=stats(z),pot=left>=due.length+2?scoreSetupPotential(id,a):0;
       if(pot>=3.5&&!trapRisk)v-=Math.min(3.4,pot*.40);
       else if(trapRisk)v+=3.2;
       else if(st[p].rank>=2&&(st[p].n-st[q].n===1||area(z).some(i=>star(i)&&control(i)===p&&has(i,q)&&!protectedField(i,q))))v+=1.35
      }
      if(id==='C00')v-=(S.turn===7?1.85:S.turn===6?.85:.55)
     }else{
      if(id===(p===R?'M19':'M29'))v-=2200;
      if(!scoring(id))v+=(p===R?n*.14:n*.04)+(c===p&&n===0?.80:0)+(p===R&&n>=4?.22:0);
      if(p===R&&S.turn<=2&&poolInfo.unseen.has('E13')&&!(privilege(R,4)&&S.heads[B])){
       const e13P=masterHoldProb(['E13'],poolInfo);
       if(!scoring(id)&&CARDS[id].once&&c===R&&v-baseEq>1.5)v-=e13P*(v-baseEq)*.58
      }
      if(privilege(p,4)&&S.heads[q]){
       const oppH=S.heads[q];
       if(oppH==='E13')v=scoring(id)?baseEq+8:baseEq-(v-baseEq)-n*.4;
       else if(id==='E13')v=baseEq+Math.max(0,-eventValue(oppH,true)/2.20)+1.5;
       else{
        const myPrio=scoring(id)?-1:CARDS[id].ops,oppPrio=scoring(oppH)?-1:CARDS[oppH].ops;
        if(myPrio>oppPrio||myPrio===oppPrio&&p===R)v+=.75
       }
      }
     }
    }

    actions.push({
     id,mode:sim.chooseFirst?'choose':mode,origMode:mode,v,raw:rawValue,state:sim.state,exact:sim.exact,
     evaluation:audit?{ops:n,raw:rawValue,adjusted:v,forced:!!forced}:undefined
    })
  }

  // ==================== 第二阶段：对顶尖候选执行 2 层对抗搜索（我方 A → 对手最强反击 B）＋解锁／计分连段 ====================
  const noInstantWin=!actions.some(x=>x.v>=1800);
  if(!forecast&&actions.length>=2&&noInstantWin){
   const sorted=[...actions].sort((x,y)=>y.v-x.v);
   const topV=sorted[0].v;
   const chosenPool=[],seenKey=new Set();
   const addCand=cand=>{
    const key=cand.id+':'+cand.origMode;
    if(seenKey.has(key))return;
    seenKey.add(key);chosenPool.push(cand)
   };
   for(const cand of sorted){
    if(chosenPool.length>=4)break;
    if(chosenPool.length>=2&&cand.v<topV-3.4)break;
    addCand(cand)
   }
   const modesHave=new Set(chosenPool.map(x=>x.origMode));
   const modeList=['event','mobil','battle','coup','shiftField','establish','revoke','breakRail','repairRail',...(a.includes('C00')?['dplace']:[])];
   for(const mCat of modeList){
    if(chosenPool.length>=6)break;
    if(modesHave.has(mCat))continue;
    const alt=sorted.find(x=>x.origMode===mCat&&x.v>=topV-4.2);
    if(alt){addCand(alt);modesHave.add(mCat)}
   }
   // 手中计分牌、前置解锁牌（E08）、外交开锁牌（C00 dplace）必进 2 层对抗检验！
   for(const k of due){
    const sc=sorted.find(x=>x.id===k);if(sc)addCand(sc)
   }
   if(a.includes('E08')&&a.includes('E10')){const e8=sorted.find(x=>x.id==='E08'&&x.origMode==='event');if(e8)addCand(e8)}
   if(a.includes('C00')&&a.some(k=>['L22','L37','M16','M36'].includes(k))){const dp=sorted.find(x=>x.id==='C00'&&x.origMode==='dplace');if(dp)addCand(dp)}

   const advWeight=S.alert<=3||S.turn>=6?.50:.36;
   const isFinalHalf=!head&&S.turn===7&&S.ar>=maxAR()&&p===B&&!S.round.extra.R&&!privilege(R,8);
   const beforeByKey=new Map(),beforeBestCard=new Map();
   for(const x of sorted){
    beforeByKey.set(x.id+':'+x.origMode,x.raw);
    if(!beforeBestCard.has(x.id)||x.raw>beforeBestCard.get(x.id))beforeBestCard.set(x.id,x.raw)
   }

   const oppThreatCache=new Map();
   const eastDanger=S.turn>=5&&!S.out.includes('L03')&&!S.discard.includes('L03')&&stats(2)[q].rank===3;
   for(const cand of chosenPool){
    if(!cand.state||cand.state.winner)continue;
    if(!isFinalHalf){
     let oppDmg=oppThreatCache.get(cand.state);
     if(oppDmg===undefined){oppDmg=masterOppThreat(cand.state,p);oppThreatCache.set(cand.state,oppDmg)}
     // 若事件属 unsafeEv 未直接改写盘面副本，略为折减以避免对未更新盘面重复惩罚
     const threatScale=!cand.exact&&cand.origMode==='event'?.75:1;
     cand.v-=advWeight*oppDmg*threatScale;
     if(cand.evaluation)cand.evaluation.oppThreat=oppDmg
    }
    if(!head&&left>=2&&a.length>=2){
     const remIds=a.filter(k=>k!==cand.id&&k!=='C00').filter(k=>
      scoring(k)||isExpansion(k)||!canEvent(p,k)||
      ['E08','E10','E37','E38','L22','L24','L31','L32','L33','L34','L37','L46','L47','L48','M15','M20','M26','M34'].includes(k)||
      (cand.origMode==='breakRail'||cand.origMode==='repairRail')&&effective(p,k)>=3||
      (eastDanger&&cand.origMode==='revoke'&&effective(p,k)>=2)
     ).slice(0,2);
     if(remIds.length){
      try{
       S=cloneSandbox(cand.state);
       S.fired=cand.state.fired.slice();
       S.ar=Math.min(maxAR(),Math.max(1,live.ar)+1);
       const s1Base=masterEval(p);
       let maxCombo=0,negScore=0;
       for(const bId of remIds){
        const bMode=scoring(bId)?'event'
         :eastDanger&&cand.origMode==='revoke'&&layoutSites(p,'revoke',effective(p,bId)).length?'revoke'
         :canEvent(p,bId)&&(CARDS[bId].col===p||CARDS[bId].col===W)?'event'
         :(cand.origMode==='breakRail'||cand.origMode==='repairRail')?'battle':'event';
        if(bMode==='event'&&!scoring(bId)&&!canEvent(p,bId))continue;
        const bSim=masterSimulateCandidate(S,bId,bMode,false);
        const afterEdge=bSim.val-s1Base;
        // 支援「原本不可发动、经第一手解锁后变为合法」的前置连段（如 E08→E10、C00 dplace→L22）！
        const prevRaw=beforeByKey.get(bId+':'+bMode)??beforeBestCard.get(bId)??baseEq;
        const beforeEdge=prevRaw-baseEq;
        const delta=Math.max(-16,Math.min(16,afterEdge-beforeEdge));
        if(delta>maxCombo)maxCombo=delta;
        if(scoring(bId)&&delta<0)negScore+=delta
       }
       cand.v+=maxCombo*.52+negScore*.70
      }finally{S=live}
     }
    }
   }
  }

  const chosen=actions[best(actions,x=>x.v,0)];
  return {kind:'play',id:chosen.id,mode:chosen.mode}
 }

 // 大师 AI 全方位子决策引擎
 function masterDecide(){
  if(t.type==='message'||(t.type==='setup'&&!t.n))return {kind:'accept'};
  if(t.type==='extra'){
   if(!mine.length)return {kind:'accept'};
   if(due.length>0)return {kind:'extra'};
   const live=S;
   try{
    const base=masterEval(p);
    let bestV=-Infinity;
    for(const id of mine){
     for(const mode of legalModes(p,id)){
      if(mode==='pass')continue;
      const sim=masterSimulateCandidate(live,id,mode,false);
      if(sim.val>bestV)bestV=sim.val
     }
    }
    return {kind:bestV>base+.35?'extra':'accept'}
   }finally{S=live}
  }
  if(t.type==='headline'||t.type==='turn')return masterPlan();

  const list=options(t);
  if(list.length<=1)return {kind:'choose',index:0};
  if(t.type==='menu'&&['coup','fight'].includes(list[0]?.steps[0]?.op))return {kind:'choose',index:0};

  if(t.type==='place'){
   const res=masterPlaceBeam(t,p,4,6);
   const idx=list.findIndex(o=>o.site===res.firstSite);
   if(idx>=0)return {kind:'choose',index:idx}
  }

  if(t.type==='setup'){
   const res=masterSetupBeam(t,p);
   const idx=list.findIndex(o=>o.site===res.firstSite);
   if(idx>=0)return {kind:'choose',index:idx}
  }

  if(t.type==='draft'){
   const live=S;
   return {kind:'choose',index:best(list,o=>{
    try{
     S=cloneSandbox(live);
     applyField(t,o.site);
     let v=masterEval(p);
     const nextDrafter=draftOrder[S.fields.length];
     if(nextDrafter===q){
      const oppSites=draftSites(q);
      if(oppSites.length){
       const oppBase=masterEval(q);
       let oppSwing=0;
       const topOpp=oppSites.map(i=>{
        const stB=stats(zone(i)),stA=stats(zone(i),{i,on:true});
        return {i,h:(stA[q].pts-stA[p].pts)-(stB[q].pts-stB[p].pts)+(control(i)===q?1.2:0)}
       }).sort((a,b)=>b.h-a.h).slice(0,4);
       for(const {i} of topOpp){
        S=cloneSandbox(live);applyField(t,o.site);
        applyField(T('draft',q),i);
        const sw=masterEval(q)-oppBase;
        if(sw>oppSwing)oppSwing=sw
       }
       v-=.45*oppSwing
      }
     }
     return v
    }finally{S=live}
   },0)}
  }

  if(t.type==='battle'){
   const pre=list.map((o,idx)=>({idx,o,h:o.site?fightValue(o.steps[0]):-1e9})).sort((a,b)=>b.h-a.h).slice(0,6);
   const topSet=new Set(pre.map(x=>x.idx));
   return {kind:'choose',index:best(list,(o,idx)=>o.site&&topSet.has(idx)?masterBattleEV(o.steps[0],p).ev:-2500,0)}
  }

  if(t.type==='coup'){
   const pre=list.map((o,idx)=>({idx,o,h:o.site?coupValue(o.steps[0].list[0].steps[0]):-1e9})).sort((a,b)=>b.h-a.h).slice(0,6);
   const topSet=new Set(pre.map(x=>x.idx));
   return {kind:'choose',index:best(list,(o,idx)=>o.site&&topSet.has(idx)?masterCoupEV(o.steps[0].list[0].steps[0],p).ev:-2500,0)}
  }

  if(t.type==='support'){
   const fNow=forceData(t),mandatory=!fNow.att.some(([j,d])=>d.c===p)&&t.id!=='M37';
   const liveLead=p===R?S.vp:-S.vp;
   if(!mandatory&&S.alert<5&&(liveLead>0||liveLead===0&&S.diplomat===p)){
    const fightIdx=list.findIndex(o=>o.steps[0]?.op==='fight');
    const stopEV=masterFightOutcomeEV(t,p).ev;
    let bestIdx=fightIdx>=0?fightIdx:0,bestEV=stopEV;
    for(let i=0;i<list.length;i++){
     const j=list[i].steps[0];
     if(j?.type!=='support')continue;
     const candEV=masterFightOutcomeEV(j,p).ev;
     if(candEV>bestEV+.05){bestEV=candEV;bestIdx=i}
    }
    return {kind:'choose',index:bestIdx}
   }
  }

  if(['layout','rail','damage','gain','split','merge','convertPick','transfer'].includes(t.type)){
   const live=S;
   return {kind:'choose',index:best(list,o=>{
    if(!o.site&&!o.steps.length)return masterEval(p);
    try{
     S=cloneSandbox(live);
     if(t.type==='layout'){
      if(t.mode==='shiftField'&&!t.from){
       const dests=layoutSites(p,'shiftField',t.ops,o.site);
       if(!dests.length)return -2500;
       const topD=dests.map(to=>({to,h:shiftValue(o.site,to)})).sort((a,b)=>b.h-a.h).slice(0,5);
       let hi=-Infinity;
       for(const {to} of topD){
        S=cloneSandbox(live);applyField({...t,from:o.site},to);
        const v=masterEval(p);if(v>hi)hi=v
       }
       return hi
      }
      applyField(t,o.site);
      return masterEval(p)
     }
     next(o.steps);
     drainDeterministic(2);
     return masterEval(p)
    }finally{S=live}
   },0)}
  }

  if(t.type==='select'||t.type==='menu'){
   const allSafe=list.every(o=>!o.steps.length||o.steps.every(j=>!j||j.type==='do'&&safeOps.includes(j.op)||['gain','damage','split','merge','layout','select'].includes(j.type)));
   if(allSafe){
    const live=S;
    return {kind:'choose',index:best(list,o=>{
     try{
      S=cloneSandbox(live);
      if(o.steps.length){next(o.steps);drainDeterministic(2)}
      return masterEval(p)+(o.steps.length?0:.001)
     }finally{S=live}
    },0)}
   }
  }
  return null
 }
 if(master&&!forecast){
  const mRes=masterDecide();
  if(mRes)return mRes
 }
 if(forecast&&(t.type==='battle'||t.type==='coup')){
  const choices=options(t);
  if(!choices.length)return {value:0};
  const v=Math.max(...choices.map(choice));
  return {value:t.type==='battle'&&Math.abs(v)<500?1.12*v:v}
 }
 if(t.type==='message'||t.type==='setup'&&!t.n)return {kind:'accept'};
 if(t.type==='extra')return {kind:mine.length?'extra':'accept'};
 if(t.type==='headline'||t.type==='turn')return plan();
 const list=options(t);
 if(t.type==='support'){
  const gains=audit?[]:null,u=reinforce(t,gains);
  const index=list.findIndex(o=>{
   const j=o.steps[0];
   return u?j?.type==='support'&&j.white===u.white&&j.a.join(',')===u.a.join(','):j?.op==='fight'
  });
  if(index<0)throw Error('无法确认会战支援');
  if(audit){
   audit.candidates=list.map(o=>{
    const j=o.steps[0],gain=j?.type==='support'?gains.find(g=>g.white===j.white&&g.a.join(',')===j.a.join(',')):null;
    return {label:o.label,site:o.site,score:gain?.delta??(j?.op==='fight'?0:null)}
   });
   audit.selected=index;
   audit.reason=u?'比较新增支援后的战力增量，选择增量最高的合法支援':'支援已足、受到限制或无可增加的战力，直接掷骰'
  }
  return {kind:'choose',index}
 }
 // 确认已选政变、重掷古田会议的零点，不会在目标与确认间来回。
 if(t.type==='menu'&&['coup','fight'].includes(list[0]?.steps[0]?.op))return {kind:'choose',index:0};
 // 事件选项的分数已含后续效果。无收益时保留原状，避免为第二处撤星误让分。
 if(!easy&&(isExpansion(t.event)||list.some(o=>o.steps.some(j=>isExpansion(j?.event)||j?.op==='starEvent'||
     j?.type==='select'&&isExpansion(j.steps?.[0]?.event)))))
  return {kind:'choose',index:best(list,o=>o.steps.length?choice(o):.001,0)};
 return {kind:'choose',index:best(list,choice,t.type==='place'||t.type==='setup'?noise*.55:noise)}
}
function applyDecision(d){
 switch(d.kind){
  case 'accept':{
   let t=now();
   if(t.private&&S.ai?.side===t.p&&S.ai.level>=2){
    const seen=S.ai.intel?.turn===S.turn?S.ai.intel.scores:[];
    S.ai.intel={turn:S.turn,scores:unique([...seen,...t.cards.filter(scoring)])}
   }
   accept();return
  }
  case 'extra':{let p=current();S.q.shift();next(turn(p));run();return}
  case 'choose':choose(d.index);return;
  case 'play':play(current(),d.id,d.mode);run();return;
  default:throw Error('未知行动')
 }
}
