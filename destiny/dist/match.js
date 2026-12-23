'use strict';
// 一局一份記錄。規則與 AI 共用牌局內的亂數狀態，統計不取用遊戲亂數。
const Match=(()=>{
 const rules='128・鐵路破修＋受降與後期 VP 修訂',ai='大師對抗搜尋 v6.6（統一勝率估值＋手牌經濟＋進階 v5.5）',version=1;
 const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 function begin(seed,partial=false){
  seed??=crypto.getRandomValues(new Uint32Array(1))[0];
  S.match={v:version,id:uid(),start:Date.now(),seed,rng:seed,partial,rules:S.expansion===8?rules:'120・舊存檔',ai,
   rounds:[],draws:[],plays:[],moves:[],battles:[],coups:[],alerts:[],scores:[],edits:[],special:{},low:0,high:0,actions:0};
  if(partial)S.match.low=S.match.high=S.vp
 }
 function resume(){
  if(S.winner)return;
  if(!S.match){begin(undefined,true);return}
  const m=S.match;
  if(m.ai!==ai||S.expansion===8&&m.rules!==rules){
   m.rules=(S.expansion===8?rules:'120・舊存檔')+'（跨版續局）';
   m.ai=ai+'（跨版續局）';
   m.partial=true
  }
 }
 function random(){
  const m=S.match;
  if(!m)return Math.random();
  let x=m.rng=(m.rng+0x6D2B79F5)>>>0;
  x=Math.imul(x^x>>>15,x|1);
  x^=x+Math.imul(x^x>>>7,x|61);
  return ((x^x>>>14)>>>0)/4294967296
 }
 const side=(p,n)=>p===R?n:-n;
 const mark=(key,n=1)=>{const a=S.match.special;a[key]=(a[key]||0)+n};
 const powerSum=p=>sum(land.map(i=>power(i,p)));
 const positions=()=>land.map(i=>control(i)||'-').join('');
 const mapScore=()=>sum(zones.map((_,z)=>{const s=stats(z);return s.R.pts-s.B.pts}));
 function snapshot(){
  const m=S.match;
  if(m.rounds.at(-1)?.t===S.turn)return;
  const sites=positions(),fields=land.filter(star),z=zones.map((_,k)=>{
   const a=stats(k);return [fieldCount(k),a.R.rank,a.B.rank,a.R.pts,a.B.pts]
  });
  m.rounds.push({t:S.turn,vp:S.vp,alert:S.alert,dip:S.diplomat,sites,fields,z,
   power:sides.map(powerSum),mob:sides.map(p=>S.mob[p]),merit:m.merit||sides.map(p=>S.merit[p]),dipControl:dip.map(control)});
  delete m.merit;
  if(af('L46')){mark('L46turn');mark('L46guard',fields.filter(i=>protectedField(i,R)).length)}
  if(af('L47'))mark('L47turn')
 }
 function signature(){
  const r=S.round;
  const str=JSON.stringify([S.vp,S.alert,S.merit,S.mob,S.active,S.diplomat,S.ready,S.force,
   S.hand.R.length,S.hand.B.length,r.layout.length,r.cuts,S.brokenRails,r.penalty,r.extra,r.noPlace,r.noBattle,r.trench,r.open,r.lock,r.stuck,r.noWhite,r.bonus,r.land,r.air,r.german,
   all.map(i=>dice(i).map(d=>d.c+d.n).join('')).join('.')])
  let hash=0;
  for(let i=0;i<str.length;i++)hash=Math.imul(hash,31)+str.charCodeAt(i)|0;
  return hash
 }
 function closeMove(){
  const m=S.match,u=m.pending;if(!u)return;
  // moves: card, actor, action, invested OP, actual OP, VP, control, map score changes,
  // source, event type, resolved, state changed, pre-event VP, turn, AR, pre-event map score.
  const a=m.moves.at(-1),ev=a[2]==='event';
  a[5]=side(u.p,S.vp-u.vp);a[6]=controlled(u.p).length-u.control;
  a[7]=side(u.p,mapScore()-u.score);
  if(ev){
   a[11]=+(!!a[10]&&(!!u.intel||u.id==='E13'&&u.cancelled||u.state!==signature()||!!S.winner));
   if(u.id==='M39'&&count(27,Y)>u.y)mark('M39entry');
   if(u.id==='M41'&&a[5]>0)mark('M41vp');
   if(u.id==='L48'&&a[5]>0)mark('L48vp')
  }
  delete m.pending
 }
 function openMove(t){
  const m=S.match,{p:source,id,mode,ops}=t,ev=t.type==='event';
  if(!ev&&mode==='choose')return;
  const c=CARDS[id].col,p=ev?(sides.includes(c)?c:c===Y?other(source):source):source;
  const kind=!ev?'':t.head?'head':m.playId!==id?'chain':m.mode==='event'?'direct':'forced';
  const score=mapScore();
  m.pending={p,id,vp:S.vp,control:controlled(p).length,score,state:ev?signature():'',cancelled:t.head&&id==='E13'&&source===B&&!!S.heads.R,y:count(27,Y)};
  const cost=mode==='mobil'?ops:0;
  m.moves.push([id,p,ev?'event':mode,ops||0,cost,0,0,0,source,kind,0,0,S.vp,S.turn,S.ar,score]);
 }
 function endBattle(){
  const m=S.match,b=m.battles.at(-1);
  if(!m.fight)return;
  // 逐顆計算，包含軍閥聯防及收編，不將其他地點的影響力增減混入。
  b.loss=m.fight.map(list=>sum(list.map(([i,uid,c,n])=>{
   const unit=dieAt(i,uid);
   return unit?.c===c?Math.max(0,n-unit.n):n
  })));
  b.after=control(b.i);delete m.fight
 }
 function noteStep(t){
  const m=S.match;
  if(m.coup&&t.type==='message'){const c=m.coups.at(-1);c.after=control(c.i);delete m.coup}
  if(['event','ops','turn','advanceAR','finish','beginAR','headline'].includes(t.type)){
   closeMove();
   if(t.type==='finish')m.merit=sides.map(p=>S.merit[p]);
   if(t.type==='event'||t.type==='ops')openMove(t)
  }
  if(t.type==='message'&&t.private&&m.pending)m.pending.intel=true;
  if(t.op==='afterBattle')endBattle()
 }
 function edit(f){
  const m=S.match,{p,i,from,on,event}=f,z=zone(i);
  audits.get(m)?.event("layout",{...f,zone:z,fields:land.filter(star)});
  m.edits.push([S.turn,p,i,+on,from||0,event||'',fieldCount(z),from?fieldCount(zone(from)):null,S.ar]);
  if(!event){
   const cost=layoutCost(from?'shiftField':on?'establish':'revoke',p);
   if(m.pending)m.moves.at(-1)[4]=cost;
   if(cost===3&&from)mark('L47save')
  }
  if(event==='M40'&&fieldCount(z)<=2)mark('M40lock')
 }
 const audits=new WeakMap();
 const hooks={
  begin,step:noteStep,snapshot,edit,
  rail(t){
   const m=S.match;
   audits.get(m)?.event('rail',{p:t.p,edge:t.e,on:t.mode==='breakRail',cost:t.cost,brokenRails:[...(S.brokenRails||[])]});
   if(m.pending&&['breakRail','repairRail'].includes(m.moves.at(-1)[2]))m.moves.at(-1)[4]+=t.cost
  },
  draw(p,id){S.match.draws.push([id,p,S.turn])},
  vp(p,n,why){audits.get(S.match)?.event("vp",{p,n,why,vp:S.vp});const m=S.match;m.low=Math.min(m.low,S.vp);m.high=Math.max(m.high,S.vp)},
  play(p,id,mode,head){const m=S.match;m.mode=mode;m.playId=id;m.plays.push([id,p,head?'head':mode,S.turn,S.ar]);if(!head)m.actions++},
  fire(){if(S.match.pending)S.match.moves.at(-1)[10]=1},
  cancel(id,p){S.match.moves.push([id,p,'event',0,0,0,0,0,p,'head',0,0,S.vp,S.turn,S.ar,mapScore()])},
  score(z,a,d){audits.get(S.match)?.event("score",{zone:z,stats:a,delta:d});S.match.scores.push([z,d,a.R.pts,a.B.pts,S.turn])},
  alert(old,why){
   const m=S.match;
   if(old===S.alert)return;
   const cause=why.includes('政變')?'政變':why.includes('戰功')?'回合休兵':why.includes('戰力')||why.includes('勝負')?'會戰':m.pending?.id||'事件';
   m.alerts.push([old,S.alert,cause,cause==='回合休兵'?null:m.pending?.p||null,S.vp,m.actions,S.turn,S.ar])
  },
  unit(t,n){
   const m=S.match;if(!m.pending)return;
   if(t.op==='put'&&t.cost)m.moves.at(-1)[4]+=t.cost;
   if(t.op==='split'&&m.pending.id==='E38')mark('E38split');
   if(t.op==='reduce'&&n>0&&['L46','M40'].includes(m.pending.id))mark(m.pending.id+'loss',n)
  },
  coup(t,x,y,A,D,failVP=0){
   const m=S.match;
   const audit=audits.get(m);
   if(audit){
    const a=dieAt(t.i,t.a),b=dieAt(t.i,t.b);
    audit.event('coup',{site:t.i,p:t.p,attacker:a,defender:b,ops:t.ops,roll:[x,y],mod:[A-x-a.n-t.ops,D-y-b.n],total:[A,D],success:A>D,protected:!!t.safe,failVP})
   }
   m.coups.push({i:t.i,p:t.p,x,y,A,D,vp:A>D?0:failVP,vpTo:A>D||!failVP?null:other(t.p),before:control(t.i),t:S.turn,a:S.ar,star:star(t.i)});
   m.coup=true;if(m.pending&&m.moves.at(-1)[2]!=='event')m.moves.at(-1)[4]=t.ops
  },
  fight(t,r,res,f){
   const m=S.match,a=r.attack,b=r.defense;
   audits.get(m)?.event('battle',{...r,i:t.i,p:t.p,res});
   m.fight=[f.att,f.def.map(d=>[t.i,d])].map(list=>list.map(([i,d])=>[i,d.uid,d.c,d.n]));
   m.battles.push({t:S.turn,a:S.ar,i:t.i,p:t.p,att:a.side,def:b.side,before:control(t.i),res,
    power:[a.base,b.base],roll:[a.roll,b.roll],mod:[a.mod,b.mod],total:[a.total,b.total],
    support:[a,b].map(v=>v.support.map(s=>[parseInt(s.site,10),s.pts,s.role]))});
   if(m.pending&&m.moves.at(-1)[2]==='battle')m.moves.at(-1)[4]=m.moves.at(-1)[3];
   if(r.modifiers.some(x=>x.includes('L47')))mark('L47battle')
  }
 };
 function result(fast,full=false,error=''){
  const m=S.match;
  if(!m||(!S.winner&&!error))return;
  if(!error){
   closeMove();endBattle();snapshot();
   if(m.coup){const c=m.coups.at(-1);c.after=control(c.i);delete m.coup}
  }
  const mode=fast?'fast':S.ai?.watch?'watch':S.ai?'solo':'pair';
  const ranks=fast||S.ai?.watch?.rivals||{};
  const rating=sides.map(p=>ranks[p]??(mode==='solo'&&S.ai.side===p?S.ai.level:-1));
  const end=m.end??Date.now(),winner=error?null:S.winner;
  if(!error)m.end=end;
  const behind=winner===R?-m.low:m.high;
  const reason=error?'異常中斷':S.reason;
  const rare=mode!=='fast'||full||error||behind>=8||S.turn<=2||m.edits.some(a=>!a[6]||a[7]===0)||
   !['天命國運達 20 VP','全面和平停戰','1949 年終局計分'].includes(reason);
  const game={...m,id:error?uid():m.id,end,mode,rating,winner,turn:S.turn,ar:S.ar,vp:S.vp,
   alert:S.alert,reason,behind:Math.max(0,behind),draft:S.fields||[],error:String(error).slice(0,250),full:!!rare};
  for(const k of ['pending','playId','rng','fight','coup'])delete game[k];
  if(error){game.draws=[];game.plays=[];game.seed=null}
  // 戰報只保留公開紀錄。
  return {game,log:rare?S.log.map(l=>[l.t,l.a,l.msg]):null}
 }
 return {begin,resume,random,result,hooks,rules,ai,audits}
})();
