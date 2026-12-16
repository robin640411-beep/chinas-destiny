'use strict';
// 沿用正式對局的發牌、部署、事件與判勝流程。只跳過畫面和交棒等待。
function simulateMatch(ratings,settings=null){
 const previous=S,information={};
 try{
  fresh(settings?.seed);
  for(let steps=0;!S.winner;steps++){
   if(steps>=3000||!now())throw Error('模擬未能結算');
   const side=current(),level=ratings[side];
   S.ai={side,level};
   if(information[side]?.turn===S.turn)S.ai.intel=information[side];
   applyDecision(decide(now(),level));
   information[side]=S.ai.intel
  }
  if(!sides.includes(S.winner))throw Error('勝方不明');
  return settings?Match.result(ratings,settings.full):S.winner
 }catch(e){
  if(settings&&S?.match)return Match.result(ratings,true,e.message);
  throw e
 }finally{S=previous}
}
if(typeof document==='undefined'){
 if(typeof CARDS==='undefined')importScripts('cards.js','board.js','engine.js','actions.js','events.js','ai.js','match.js');
 self.onmessage=e=>self.postMessage(simulateMatch(e.data.ratings,e.data.settings))
}
