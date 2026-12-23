'use strict';
// 沿用正式对局的发牌、部署、事件与判胜流程。只跳过画面和交棒等待。
function simulateMatch(ratings,settings=null){
 const previous=S,information={};
 try{
  fresh(settings?.seed);
  const audit=settings?.full?simulationAudit():null;
  for(let steps=0;!S.winner;steps++){
   if(steps>=3000||!now())throw Error('模拟未能结算');
   const side=current(),level=ratings[side];
   S.ai={side,level};
   if(information[side]?.turn===S.turn)S.ai.intel=information[side];
   if(audit)audit.step(side,level);else applyDecision(decide(now(),level));
   information[side]=S.ai.intel
  }
  if(!sides.includes(S.winner))throw Error('胜方不明');
  if(!settings)return S.winner;
  const result=Match.result(ratings,settings.full);
  if(audit)result.trace=audit.finish();
  return result
 }catch(e){
  if(settings&&S?.match)return Match.result(ratings,true,e.message);
  throw e
 }finally{S=previous}
}
// 只由快速模拟的外层建立。试算分支不共用正式牌局的 match，也不额外呼叫乱数。
function simulationAudit(){
 const states=[],decisions=[],events=[],cards=[];
 let previous='';
 function snapshot(){
  const {turn,ar,vp,alert,merit,mob,hand,deck,discard,out,active,fired,diplomat,ready,heads,force,round,moved,winner,reason}=S;
  const raw=JSON.stringify({turn,ar,vp,alert,merit,mob,hand,deck,discard,out,active,fired,diplomat,ready,heads,force,round,moved,winner,reason,
   fields:land.filter(star),scoringFields:land.filter(scoreStar),brokenRails:[...(S.brokenRails||[])],control:all.map(control),board:S.board.map(row=>row.map(d=>[d.uid,d.c,d.n]))});
  if(previous!==raw){states.push(JSON.parse(raw));previous=raw}
  return states.length-1
 }
 function event(kind,detail){
  events.push({kind,step:decisions.length-1,turn:S.turn,ar:S.ar,log:S.log.length,...structuredClone(detail)})
 }
 Match.audits.set(S.match,{event});
 snapshot();
 function step(side,level){
  const t=now(),before=states.length-1,start=S.log.length;
  const d={side,level,type:t.type,label:t.label,before,candidates:[],drawStart:S.match.draws.length};
  const action=decide(t,level,false,d);
  d.action=action;
  if(!d.candidates.length){
   if(action.kind==='choose'){
    d.candidates=options(t).map(o=>({label:o.label,site:o.site,score:null}));
    d.selected=action.index;d.reason='确认已选政变或执行会战重掷，不重新评分'
   }else{
    d.candidates=[{label:t.label||action.kind,score:null}];d.selected=0;
    d.reason=t.type==='extra'?(action.kind==='extra'?'有留牌，使用额外行动轮':'无留牌，结束行动轮'):t.type==='setup'?'部署完毕，确认配置':'确认结算消息，无须评分'
   }
  }
  const chosen=d.candidates[d.selected];
  if(!d.reason){
   const runner=Math.max(...d.candidates.filter((_,i)=>i!==d.selected).map(o=>o.score));
   d.reason=d.candidates.length===1?'唯一参评选项':'含随机调整后评分最高'+(Number.isFinite(runner)?'，领先次选 '+(chosen.score-runner).toFixed(3):'');
   if(chosen.mode&&action.mode!==chosen.mode)d.reason+='。抗战期间依日军事件规则先结算事件，再选行动'
  }
  if(action.kind==='play'){
   if(cards.length)cards.at(-1).after=before;
   cards.push({step:decisions.length,before,id:action.id,side,mode:action.mode})
  }
  decisions.push(d);
  applyDecision(action);
  d.after=snapshot();d.log=[start,S.log.length];d.drawEnd=S.match.draws.length
 }
 function finish(){
  if(cards.length)cards.at(-1).after=states.length-1;
  return {version:1,states,decisions,cards,events}
 }
 return {step,finish}
}
if(typeof document==='undefined'){
 if(typeof CARDS==='undefined')importScripts(...['cards','board','engine','actions','events','ai','match'].map(n=>n+'.js'+self.location.search));
 self.onmessage=e=>{
  if(e.data?.kind==='decide'){
   try{
    S=e.data.state;
    const d=decide(now(),e.data.level);
    self.postMessage({id:e.data.id,d,rng:S.match?.rng})
   }catch(err){
    self.postMessage({id:e.data.id,error:err?.message||String(err)})
   }
   return
  }
  self.postMessage(simulateMatch(e.data.ratings,e.data.settings))
 }
}
