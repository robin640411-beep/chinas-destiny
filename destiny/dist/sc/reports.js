'use strict';
// 由公开记录建立阅读画面。最新行动在上，同一行动由上而下依结算顺序排列。
function actionStart(index){
 const a=S.log;
 if(!a[index])return index;
 while(index>0&&!a[index].start&&a[index-1].t===a[index].t&&a[index-1].a===a[index].a)index--;
 return index
}
function aiRows(){
 const a=S.ai;
 if(!a)return [];
 if(!Number.isInteger(a.reportFrom))return (a.report||[]).map(msg=>({msg}));
 let from=a.reportFrom,end=a.reportEnd??from;
 if(end<=from||from<0||end>S.log.length)return [];
 // 跨边的选择保留原始出牌和参战明细；仅延伸至这张牌的最后一项公开结果。
 while(end<S.log.length&&!S.log[end].start&&S.log[end].t===S.log[end-1]?.t&&S.log[end].a===S.log[end-1]?.a)end++;
 return S.log.slice(actionStart(from),end)
}
function actionGroups(rows){
 const groups=[];
 for(const row of rows){
  const last=groups.at(-1);
  if(!last||row.start||last[0].t!==row.t||last[0].a!==row.a)groups.push([row]);
  else last.push(row)
 }
 return groups
}
function battleTitle(b){
 return b.site+'　'+color[b.attack.side]+'攻 '+b.attack.total+' 对 '+color[b.defense.side]+'守 '+b.defense.total+'，'+b.outcome
}
function shortReport(rows){
 const last=actionGroups(rows).at(-1)||[],fight=last.findLast(l=>l.battle);
 const topic=last[0];
 const placements=last.filter(r=>r.deployment).map(r=>r.deployment);
 if(placements.length)return [last[0].msg,placements.join('、')];
 const result=fight?battleTitle(fight.battle):last.findLast(l=>['coup','mobil','outcome','score','unit','place','loss','convert','alert'].includes(l.kind))?.msg||last.at(-1)?.msg;
 return unique([topic?.msg,result].filter(Boolean))
}
function battleSheet(b){
 const side=(s,role)=>{
  const list=s.support.map(v=>'<li><span>'+v.site+'<small>'+v.role+'</small></span><b>'+v.dice+'</b></li>').join('');
  return '<div class="army army'+s.side+'"><div class="armyHead"><b>'+role+' · '+title[s.side]+'</b><span>总战力 <strong>'+s.total+'</strong></span></div>'+
   '<ul><li><span>同格影响力</span><b>'+s.local+'</b></li>'+(list||'<li><span>'+(role==='攻方'?'外部支援':'相邻协防')+'</span><b>无</b></li>')+'</ul>'+
   '<div class="math"><span>影响力 <b>'+s.base+'</b></span> ＋ <span>d10 <b class="pip">'+s.roll+'</b></span>'+(s.mod?' <span>修正 '+signed(s.mod)+'</span>':'')+(s.base+s.roll+s.mod<0?' 最低为':' ＝')+' <strong>'+s.total+'</strong></div></div>'
 };
 return '<section class="battleSheet"><div class="fightPlace"><b>'+b.site+'</b><span>'+b.zone+'战区　·　'+b.source+'</span></div>'+
  '<div class="matchup">'+side(b.attack,'攻方')+side(b.defense,'守方')+'</div>'+
  (b.modifiers.length?'<div class="mods">攻方修正　'+b.modifiers.join('、')+'</div>':'')+
  '<div class="verdict"><strong>'+b.tier+'　'+b.outcome+'</strong>'+(b.major?'<small>主力大战</small>':'')+'<div>'+b.effect+'</div></div></section>'
}
const reportTypes={event:'事件',ops:'点数',decision:'选择',unit:'影响力',place:'放置影响力',loss:'损失',convert:'收编',merit:'战功',alert:'警戒',score:'计分',mobil:'动员',roll:'检定',coup:'政变',outcome:'战后',order:'顺序',rail:'铁路'};
function reportItem(row){
 if(row.battle)return battleSheet(row.battle);
 const type=reportTypes[row.kind];
 return '<div class="journalLine">'+(type?'<small>'+type+'</small>':'<i>◆</i>')+'<span>'+row.msg+'</span></div>'
}
function reportGroup(rows,open){
 const h=rows[0],first=h.start,actor=sides.includes(h.p)?h.p:'';
 const phase=h.tag==='回合结算'?h.tag:h.a<0?'部署':h.a===0?'头条新闻':'行动轮 '+h.a;
 const date=h.t?'第 '+h.t+' 回合　·　'+phase:'既有战报';
 const headline=first?h.msg:!h.t?'先前的行动':h.a<0?'开局准备':'行动记录';
 const battles=rows.filter(r=>r.battle),excerpt=battles.length?battleTitle(battles.at(-1).battle):'';
 const tag=h.card&&h.tag?h.tag:'';
 const items=rows.slice(first?1:0);
 const cards=unique(rows.flatMap(r=>[r.card,...(Array.isArray(r.revealed)?r.revealed:[])]).filter(k=>typeof k==='string'&&Object.hasOwn(CARDS,k)));
 const plates=cards.length?'<details class="reportCards"><summary>查看公开牌面　'+cards.join(' ／ ')+'</summary><div>'+cards.map(k=>printed(k).replace('<img ','<img loading="lazy" ')).join('')+'</div></details>':'';
 return '<details class="journalGroup actor'+actor+'"'+(open?' open':'')+'><summary><div class="journalDate">'+date+(tag?'<span>'+tag+'</span>':'')+'</div>'+
  '<div class="journalTitle">'+headline+'</div>'+(excerpt?'<div class="journalPreview">'+excerpt+'</div>':'')+'</summary><div class="journalBody">'+
  plates+items.map(reportItem).join('')+'</div></details>'
}
function showJournal(filter='all',recent=false,at=-1){
 const end=at>=0?S.log.findIndex((r,i)=>i>at&&r.start):-1;
 const rows=at>=0?S.log.slice(actionStart(at),end<0?undefined:end):recent?aiRows():S.log;
 const groups=actionGroups(rows);
 const types={all:'全部',ops:'点数',event:'事件',place:'放置影响力',battle:'会战',coup:'政变',mobil:'动员',score:'计分'};
 const selected=groups.filter(g=>filter==='all'||g.some(l=>l.kind===filter||filter==='ops'&&l.tag==='使用点数'||filter==='place'&&l.deployment));
 const full=!recent&&at<0;
 const tabs=full?'<div class="journalTabs">'+Object.entries(types).map(([k,v])=>btn('log:'+k,v,k===filter?'picked':'')).join('')+'</div>':'';
 const more=full?'':btn('log',icon('log')+' 完整对局记录','sub wide');
 const titleText=at>=0?'会战详情':recent?'AI 战报':'对局记录';
 const caption=recent?faction(S.ai.side)+' · '+levels[S.ai.level]+' AI　':'';
 const actions=full?btn('fold','全部展开','expandLog'):'';
 const intentBox=recent&&watching()&&typeof watchIntentHtml==='function'?watchIntentHtml(S.ai.watch):'';
 popup('<h2>'+titleText+'</h2>'+tabs+'<div class="journalCaption">'+caption+(full?'最新行动在前　·　共 '+selected.length+' 笔':'依结算顺序显示')+actions+'</div>'+intentBox+
  ((full?selected.reverse():selected).map((g,i)=>reportGroup(g,!full||i<2)).join('')||'<p>尚无这类公开记录。</p>')+more,'wideModal journal')
}
function toggleJournal(){
 const el=D.querySelector('.expandLog'),open=el.textContent==='全部展开';
 for(const g of D.querySelectorAll('.journalGroup'))g.open=open;
 el.textContent=open?'全部收合':'全部展开'
}
