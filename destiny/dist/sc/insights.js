'use strict';
const Insights=(()=>{
 const tabs=['战绩总览','局势演变','卡牌研究','策略分析','战区分析','军事分析','历史对局'];
 const modes={pair:'同机双人',solo:'玩家对 AI',watch:'AI 观战',fast:'快速模拟'};
 const actions={place:'放置影响力',battle:'联合会战',coup:'政变',mobil:'政经动员',establish:'建立战场',revoke:'移除战场',shiftField:'战略转移',breakRail:'破坏铁路',repairRail:'修复铁路',dplace:'外交影响力',dcoup:'外交政变',pass:'放弃点数'};
 const tags={direct:'主动',forced:'强制',head:'头条',chain:'连锁'};
 const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
 const date=ms=>new Date(ms+28800000).toISOString().slice(0,16).replace('T',' ');
 const day=ms=>date(ms).slice(0,10);
 const rank=x=>levels[x]||'玩家';
 const pct=(n,d)=>d?(n/d*100).toFixed(1)+'%':'—';
 const mean=(n,d)=>d?(n/d).toFixed(2):'—';
 const seconds=ms=>ms<1000?Math.round(ms)+' 毫秒':ms<60000?(ms/1000).toFixed(1)+' 秒':Math.floor(ms/60000)+' 分 '+Math.floor(ms/1000%60)+' 秒';
 const score=v=>v?color[v>0?R:B]+' +'+Math.abs(v):'平手';
 const matchReason=g=>g.reason?.includes('留有计分牌')?'计分牌留手':g.reason;
 const hue=p=>'<b class="txt'+p+'">'+(color[p]||'无')+'</b>';
 const plus=(o,k,d=1)=>o[k]=(o[k]||0)+d;
 const row=(o,k)=>o[k]??={};
 const grouped=(o,k,w)=>{let a=row(o,k);plus(a,'n');plus(a,w)};
 const total=(a,fn)=>a.reduce((s,v)=>s+fn(v),0);
 const label=id=>id+' '+cardName(id);
 const choice=(id,items,value)=>'<select aria-label="'+esc(id)+'" data-filter="'+id+'">'+items.map(([k,v])=>'<option value="'+esc(k)+'" '+(String(value)===String(k)?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
 const button=(key,txt,cls='')=>'<button class="miBtn '+cls+'" data-mi="'+esc(key)+'">'+esc(txt)+'</button>';
 const note=txt=>'<p class="miNote">'+esc(txt)+'</p>';
 const section=(s,body)=>'<section class="miBlock"><h3>'+esc(s)+'</h3>'+body+'</section>';
 const table=(headers,rows,cls='')=>'<div class="miScroll"><table class="'+cls+'"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+(x??0)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const metrics=a=>'<div class="miMetrics">'+a.map(([k,v,c])=>'<div><small>'+esc(k)+'</small><strong class="'+(c||'')+'">'+esc(v)+'</strong></div>').join('')+'</div>';
 const legend=()=>'<span class="miLegend"><i></i>红方 <i></i>蓝方</span>';
 const valid=m=>m?.v===1&&/^[a-f0-9]{32}$/.test(m.id)&&Number.isSafeInteger(m.start)&&Number.isSafeInteger(m.rng)&&['moves','plays','draws','battles','coups','alerts','scores','edits','rounds'].every(k=>Array.isArray(m[k]));
 let tab=0,chart='vp',heat='draft',pin=0,page=0,query='',order='draw',focus='',cardSide='',batch,filters={},data,serial=0,selected='';
 const empty=()=>({n:0,list:[],victory:{},groups:{},versions:{},rounds:[],cards:{},special:{},actions:{R:{},B:{}},
  sites:Array.from({length:40},()=>({})),zones:zones.map(()=>({})),army:{R:{},B:{}},alerts:{},alertRounds:{}, totalActions:0});
 const point=(r,key,k)=>key==='vp'?r.vp:key==='alert'?r.alert:key==='land'?r.sites.split(sides[k]).length-1:key==='star'?r.fields.filter(i=>r.sites[i-1]===sides[k]).length:r[key][k];
 function collect(d,g){
  const {winner:w,mode,rating,turn,ar,end,id,reason,vp,behind,full,rules,ai,batch}=g;
  d.list.push({id,end,mode,rating,turn,ar,reason,vp,winner:w,behind,full,rules,ai,batch,partial:g.partial});
  if(!w)return;
  d.n++;plus(d,w);plus(d,'turn',turn);plus(d,'margin',Math.abs(vp));plus(d,'time',Math.max(0,end-g.start));
  if(behind>0)plus(d,'rev');if(reason!=='1949 年终局计分')plus(d,'early');
  grouped(d.victory,matchReason(g),w);grouped(d.groups,mode+'|'+rating.join('|'),w);
  grouped(d.versions,rules+' ／ '+(mode==='pair'?'玩家':ai),w);
  if(g.partial)plus(d,'partial');
  d.totalActions+=g.actions;
  for(const r of g.rounds){
   const a=row(d.rounds,r.t);plus(a,'n');
   if(r.t<turn&&r.vp){plus(a,'eligible');if((r.vp>0?R:B)===w)plus(a,'led')}
   for(const key of ['vp','alert','land','star','mob','power','merit'])for(const [k,p] of sides.entries())plus(a,key+p,point(r,key,k));
   plus(a,'dip'+r.dip);plus(a,'dipWin',+(w===r.dip));
   for(const i of land){const s=d.sites[i];plus(s,'samples');plus(s,r.sites[i-1]);if(r.sites[i-1]===w)plus(s,'winner')}
   r.z.forEach(([fields,red,blue],z)=>{
    const a=d.zones[z];plus(a,'n');plus(a,'fields',fields);
    if(!fields)plus(a,'zero');
    if(red===3||blue===3)plus(a,'full');
    if(red>=2||blue>=2){plus(a,'strong');if((red>=2?R:B)===w)plus(a,'won')}
   })
  }
  for(const [z,v] of g.scores){plus(d.zones[z],'scored');plus(d.zones[z],'net',v)}
  for(const f of g.draft)plus(d.sites[f.i],'draft');
  const voids=new Set();
  for(const [,p,i,on,from,event,n,m] of g.edits){
   if(from){plus(d.sites[from],'from');plus(d.sites[i],'to')}
   else plus(d.sites[i],on?'add':'drop');
   if(event)plus(d.special,event+(from?'move':on?'add':'drop'));
   const z=zone(i),lost=from?zone(from):z;
   if((from?m:n)===0){plus(d.zones[lost],'cleared');voids.add(lost)}
   if(on&&voids.delete(z))plus(d.zones[z],'rebuilt')
  }
  for(const [key,value] of Object.entries(g.special))plus(d.special,key,value);
  const cards=d.cards,allow=p=>!cardSide||p===cardSide;
  const held=new Set();
  for(const [id,p] of g.draws)if(allow(p)){plus(row(cards,id),'draw');held.add(p+id)}
  for(const key of held){const a=row(cards,key.slice(1));plus(a,'held');if(w===key[0])plus(a,'heldWon')}
  for(const [id,p,type] of g.plays)if(allow(p)){
   const a=row(cards,id);plus(a,'played');if(type==='head')plus(a,'head');
   if(type!=='event'&&type!=='head')plus(a,'ops');if(type==='mobil')plus(a,'mobil')
  }
  for(const [id,p,mode,invest,cost,delta,controlDelta,mapDelta,source,kind,fired,effect,before,t,ar,preMap] of g.moves){
   if(mode==='event'){
    if(id==='M39'){plus(d.special,'M39try');if(!fired)plus(d.special,'M39fail')}
    if(!allow(source))continue;
    const a=row(cards,id);if(kind!=='head')plus(a,kind);
    if(!fired){plus(a,'failed');continue}
    plus(a,'fired');plus(a,'effective',effect);plus(a,'won',+(w===p));plus(a,'sourceWin',+(w===source));
    plus(a,'vp',delta);plus(a,'map',mapDelta);
    const lead=before*(p===R?1:-1),context=lead>0?'ahead':lead<0?'behind':'tie';
    plus(a,context);plus(a,context+'Win',+(p===w));plus(a,'lead',lead);plus(a,'preMap',preMap*(p===R?1:-1));
   }else{
    const a=row(d.actions[p],mode);plus(a,'n');plus(a,'invest',invest);plus(a,'cost',cost);
    plus(a,'vp',delta);plus(a,'land',controlDelta);plus(a,'map',mapDelta);
    if(mode==='mobil'&&g.plays.some(x=>x[0]===id&&x[1]===p&&x[2]==='choose')&&allow(p))plus(row(cards,id),'mobil')
   }
  }
  for(const b of g.battles){
   const a=d.army[b.p];plus(a,'n');plus(a,'won',+(b.res>0));plus(a,'tie',+(b.res===0));plus(d.sites[b.i],'battle');
   for(const j of [0,1]){
    plus(a,'force'+j,b.total[j]);plus(a,'roll'+j,b.roll[j]);plus(a,'mod'+j,b.mod[j]);plus(a,'loss'+j,b.loss?.[j]||0);
    plus(a,'support'+j,total(b.support[j],v=>v[1]));
    for(const [i,n] of b.support[j])if(d.sites[i])plus(d.sites[i],'support',n)
   }
   if(b.power[0]!==b.power[1]){plus(a,'unequal');if((b.power[0]-b.power[1])*b.res<0)plus(a,'upset')}
   if(b.after!==undefined&&b.before!==b.after)plus(a,'flip')
  }
  for(const c of g.coups){
   const a=d.army[c.p];plus(a,'coup');plus(a,'given',c.vp||0);if(c.A>c.D)plus(a,'success');if(c.star)plus(a,'star');
   if(c.before!==c.after)plus(a,'change');if(c.i<=39)plus(d.sites[c.i],'coup')
  }
  let reached=false;
  for(const [old,n,cause,p,v,step,changeTurn] of g.alerts){
   const a=row(d.alerts,cause),lead=p?v*(p===R?1:-1):0;
   const byTurn=row(d.alertRounds,changeTurn);
   plus(byTurn,n>old?'up':'down');plus(byTurn,'steps',n-old);
   plus(a,n>old?'up':'down');
   if(n<old&&lead>0)plus(a,'ahead');if(n>old&&lead<0)plus(a,'behind');
   if(n===2&&!reached){reached=true;plus(d,'at2');plus(d,'left',g.actions-step)}
   if(n===1&&p){plus(d,'trigger');if(p===w)plus(d,'triggerWin')}
  }
 }

 const groupTable=(groups,fn=k=>k)=>table(['分类','局数','红胜','蓝胜','红方胜率','蓝方胜率','占比'],Object.entries(groups).sort((a,b)=>b[1].n-a[1].n).map(([k,a])=>[esc(fn(k)),a.n,a.R,a.B,pct(a.R||0,a.n),pct(a.B||0,a.n),pct(a.n,data.n)]));
 const sidePair=(a,b)=>rank(a)+' ／ '+rank(b);
 function overview(d){
  const n=d.n;
  return '<div class="miDuel"><div><span>红方胜率</span><strong>'+pct(d.R||0,n)+'</strong><span>'+ (d.R||0)+' 胜</span></div><b>'+n+' 局完赛</b><div><span>蓝方胜率</span><strong>'+pct(d.B||0,n)+'</strong><span>'+(d.B||0)+' 胜</span></div></div>'+
   '<div class="miBar"><i style="width:'+100*(d.R||0)/n+'%"></i></div>'+
   metrics([['平均结束回合',mean(d.turn,n)],['终局平均分差',mean(d.margin,n)+' VP'],['逆转胜',pct(d.rev||0,n)],['提前结束',pct(d.early||0,n)],['平均经过时间',seconds(d.time/n)]])+
   note('逆转胜指胜方曾在国运落后。提前结束指未以第七回合四区总计分结束。时间包括暂停，快速模拟记录运算耗时。')+
   section('胜利方式',groupTable(d.victory))+
   section('对战模式与难度',groupTable(d.groups,k=>{const [m,a,b]=k.split('|');return modes[m]+' · '+sidePair(+a,+b)}))+
   section('规则与 AI 版本',groupTable(d.versions))+note('同一组合连续试局可用来比较版本。玩家选边、难度或样本量不同时，请分组解读。')
 }
 const chartNames={vp:'国运 VP',alert:'大局警戒',land:'控制地点',star:'控制实体战场',power:'影响力点数',mob:'政经动员',merit:'军事战功'};
 function timeline(d){
  const series=d.rounds.filter(Boolean),duo=!['vp','alert'].includes(chart);
  const values=series.map(a=>(duo?sides:[R]).map(p=>a[chart+p]/a.n));
  const min=Math.min(0,...values.flat().map(Math.floor)),max=Math.max(1,...values.flat().map(Math.ceil));
  const small=D.clientWidth<610,width=small?382:750,right=width-24,x=i=>50+i*(right-50)/6,y=n=>170-(n-min)*146/(max-min);
  const grids=Array.from({length:5},(_,k)=>min+(max-min)*k/4).map(n=>'<path d="M43 '+y(n)+' H'+right+'" stroke="#c9d7e028"/><text x="36" y="'+(y(n)+5)+'" text-anchor="end">'+(+n.toFixed(1))+'</text>').join('');
  const line=(k,c)=>'<polyline fill="none" stroke="'+c+'" stroke-width="3" points="'+values.map((v,i)=>[x(i),y(v[k])].join(',')).join(' ')+'"/>'+
   values.map((v,i)=>'<circle fill="'+c+'" stroke="#1b2630" stroke-width="1.5" cx="'+x(i)+'" cy="'+y(v[k])+'" r="5"><title>T'+(i+1)+'　'+v[k].toFixed(2)+'</title></circle>').join('');
  const svg='<svg class="miTrend" viewBox="0 0 '+width+' 213" role="img" aria-label="'+chartNames[chart]+'变化">'+grids+(chart==='vp'?'<path d="M43 '+y(0)+'H'+right+'" stroke="#e6cf9b88"/>':'')+
   (duo?line(0,'#fa8880')+line(1,'#80bdfd'):line(0,'#f1c774'))+range(1,7).map(i=>'<text x="'+x(i-1)+'" y="199" text-anchor="middle">T'+i+'</text>').join('')+'</svg>';
  return '<div class="miLine">'+choice('曲线',Object.entries(chartNames),chart)+(duo?legend():note(chart==='vp'?'正值为红方领先，负值为蓝方领先。':'警戒值越低，越接近全面和平停战。'))+'</div><div class="miScroll">'+svg+'</div>'+
   table(['回合','样本','平均国运','警戒','控制格','战场','影响力','动员','战功','红持外交牌','持牌胜率','领先胜率','领先样本'],
   d.rounds.map((a,i)=>['T'+i,a.n,mean(a.vpR,a.n),mean(a.alertR,a.n),...['land','star','power','mob','merit'].map(k=>sides.map(p=>mean(a[k+p],a.n)).join(' / ')),pct(a.dipR||0,a.n),pct(a.dipWin||0,a.n),pct(a.led||0,a.eligible),a.eligible]).filter(Boolean))+
   note('成对数字依红／蓝排列。每局仅计实际进入的回合，末回合取终局盘面。领先胜率排除平手及已结束的对局，避免把终局结果当成预测。')
 }
 function cards(d){
  const a=d.cards,s=d.special;
  const ids=Object.keys(CARDS).filter(id=>label(id).toLowerCase().includes(query.toLowerCase())).sort((x,y)=>(a[y]?.[order]||0)-(a[x]?.[order]||0)||x.localeCompare(y));
  const specials=[['E37','建立 '+(s.E37add||0)+' · 转移 '+(s.E37move||0)],['E38','拆骰 '+(s.E38split||0)+' · 转移 '+(s.E38move||0)+' · 撤星 '+(s.E38drop||0)],
   ['M39','进驻 '+(s.M39entry||0)+' 次（'+pct(s.M39entry||0,s.M39try)+'） · 失效率 '+pct(s.M39fail||0,s.M39try)],['M40','移除 '+(s.M40loss||0)+' 点 · 封锁 '+(s.M40lock||0)+' 次'],
   ['M41','转移 '+(s.M41move||0)+' · 扣分 '+(s.M41vp||0)+' 次'],['L46','驻场 '+(s.L46turn||0)+' 回合 · 护星 '+(s.L46guard||0)+' 格次 · 清剿 '+(s.L46loss||0)+' 点'],
   ['L47','驻场 '+(s.L47turn||0)+' 回合 · 省 '+(s.L47save||0)+' OP · 会战加成 '+(s.L47battle||0)+' 次'],['L48','撤星 '+(s.L48drop||0)+' · 立星 '+(s.L48add||0)+' · 得 '+(s.L48vp||0)+' VP']];
  const f=a[focus]||{};
  return '<div class="miLine"><input aria-label="搜索卡牌" placeholder="牌号或名称" data-filter="搜索" value="'+esc(query)+'">'+choice('出牌方',[['','双方出牌'],[R,'红方出牌'],[B,'蓝方出牌']],cardSide)+
   choice('排序',[['draw','抽到最多'],['played','使用最多'],['fired','发动最多'],['failed','失效最多'],['ops','使用 OP 最多']],order)+'<span>'+ids.length+' 张</span></div>'+
   (focus?section(label(focus),metrics([['执行方事前平均领先',mean(f.lead,f.fired)+' VP'],['发动前四区预估差',mean(f.preMap,f.fired)],['平均即时 VP',mean(f.vp,f.fired)],['平均版图分差变化',mean(f.map,f.fired)]])+
    table(['执行方发动时','样本','最终胜率'],[['ahead','领先'],['tie','平手'],['behind','落后']].map(([k,v])=>[v,f[k],pct(f[k+'Win']||0,f[k])]))):'')+
   note('点牌名可比较领先、平手与落后时的结果。持有胜率按抽到该牌的阵营与对局去重，发动胜率按事件操作者计。有效指观察到局面改变或取得情报，相关性不代表因果。')+
   table(['卡牌','抽到','使用','头条','主动','强制','连锁','用 OP','动员','失效','已发动','有效','持有胜率','执行方胜率','出牌方胜率'],ids.map(id=>{
    const c=a[id]||{};return [button('card:'+id,label(id),'miText'),id==='C00'?'另持':c.draw,c.played,c.head,c.direct,c.forced,c.chain,c.ops,c.mobil,c.failed,c.fired,c.effective,pct(c.heldWon||0,c.held),pct(c.won||0,c.fired),pct(c.sourceWin||0,c.fired)]
   }),'miCards')+section('战略布局八张新牌 · 所选对局双方合计',table(['事件','实际效果'],specials.map(([id,s])=>[label(id),s])))+
   note('护星为每回合末受保护的蓝方控制战场格次。外交牌独立持有，不参与抽牌统计。')
 }
 function strategy(d){
  const dist=sides.map(p=>total(Object.values(d.actions[p]),a=>a.n));
  const costs=sides.map(p=>total(Object.values(d.actions[p]),a=>a.cost));
  return metrics([['红方 OP 行动',dist[0]+' 次','txtR'],['红方消耗',costs[0]+' OP'],['蓝方 OP 行动',dist[1]+' 次','txtB'],['蓝方消耗',costs[1]+' OP']])+
   section('点数行动分布',table(['用途','红方次数','红方占比','红方 OP','蓝方次数','蓝方占比','蓝方 OP'],Object.entries(actions).map(([k,v])=>[v,...sides.flatMap((p,i)=>{const a=d.actions[p][k]||{};return [a.n,pct(a.n||0,dist[i]),a.cost]})])))+
   sides.map(p=>section(faction(p)+'行动收益',table(['用途','投入 OP','消耗 OP','平均控制格变化','平均版图分差变化','平均即时 VP'],Object.entries(d.actions[p]).map(([k,a])=>[actions[k],a.invest,a.cost,mean(a.land,a.n),mean(a.map,a.n),mean(a.vp,a.n)])))).join('')+
   note('投入为可用点数，消耗依实际行动计算。版图分差以行动前后四区试算的净变化表示，并未即时入帐。外援放置并入放置影响力，外交格行动单列。')
 }

 const layers={draft:'开局自选战场',R:'红方控制率',B:'蓝方控制率',battle:'会战次数',coup:'政变次数',add:'建立战场',drop:'移除战场',from:'转移来源',to:'转移目的地',winner:'胜方控制率',support:'支援影响力'};
 function regions(d){
  const rate=[R,B,'winner'].includes(heat);
  const value=i=>(d.sites[i][heat]||0)/(rate?d.sites[i].samples||1:1);
  const fmt=i=>rate?pct(d.sites[i][heat]||0,d.sites[i].samples):value(i);
  const sorted=land.slice().sort((a,b)=>value(b)-value(a));
  const high=value(sorted[0])||1,site=pin||sorted[0],a=d.sites[site];
  const map='<div class="miMap" style="--ink:'+(heat===B?'19,83,175':heat===R?'173,31,32':'155,64,10')+'">'+land.map(i=>{
   const v=value(i)/high;
   return '<button data-mi="pin:'+i+'" class="'+(site===i?'pinned':'')+'" style="'+pt(spaced[i-1])+'--heat:'+v.toFixed(3)+'" title="'+name(i)+' · '+fmt(i)+'" aria-label="'+name(i)+' '+fmt(i)+'">'+code(i)+'</button>'
  }).join('')+'</div>';
  return '<div class="miLine">'+choice('图层',Object.entries(layers),heat)+choice('地点',land.map(i=>[i,code(i)+' '+name(i)]),site)+note('颜色越深，数值越高。点地图查看各地。')+'</div>'+
   '<div class="miGeo"><div class="miScroll">'+map+'</div><div><h3>'+zones[zone(site)]+' · '+name(site)+'</h3>'+table(['指标','数值'],Object.entries(layers).map(([k,v])=>[v,[R,B,'winner'].includes(k)?pct(a[k]||0,a.samples):a[k]]))+'</div></div>'+
   section('四大战区',table(['战区','平均战场数','计分次数','平均净分（红）','零战场率','全控率','归零次数','重建率','支配／全控方胜率'],d.zones.map((a,i)=>[zones[i],mean(a.fields,a.n),a.scored,mean(a.net,a.scored),pct(a.zero||0,a.n),pct(a.full||0,a.n),a.cleared,pct(a.rebuilt||0,a.cleared),pct(a.won||0,a.strong)])))+
   note('控制率及战场比率按实际回合快照统计，重建率按每次归零后同局是否重建。转移两端独立统计，未并入建立或移除。')+
   section(layers[heat]+'排名',table(['地点','战区',layers[heat],'红方控制','蓝方控制','胜方控制'],sorted.map(i=>{
    const a=d.sites[i];return [button('pin:'+i,code(i)+' '+name(i),'miText'),zones[zone(i)],fmt(i),...['R','B','winner'].map(k=>pct(a[k]||0,a.samples))]
   })))
 }
 function army(d){
  const both=k=>total(sides,p=>d.army[p][k]||0);
  const duo=(a,k)=>[0,1].map(i=>mean(a[k+i],a.n)).join(' / ');
  return metrics([['会战',both('n')+' 次'],['弱方胜率',pct(both('upset'),both('unequal'))],['首次降至 2 后平均行动数',mean(d.left,d.at2)],['停战发动方胜率',pct(d.triggerWin||0,d.trigger)]])+
   section('会战 · 依发动方分组',table(['发动方','次数','攻胜率','两败俱伤','平均战力','平均支援','平均掷骰','平均修正','平均损失','控制改变'],sides.map(p=>{
    const a=d.army[p];return [faction(p),a.n,pct(a.won||0,a.n),a.tie,...['force','support','roll','mod','loss'].map(k=>duo(a,k)),a.flip]
   })))+note('成对数字为攻／守。弱方按掷骰及修正前的影响力区分，排除同影响力。损失包含被收编的影响力。支援来源可在战区图层及单局明细查看。')+
   section('政变',table(['发动方','次数','成功','成功率','战场政变','控制改变','送出 VP'],sides.map(p=>{const a=d.army[p];return [faction(p),a.coup,a.success,pct(a.success||0,a.coup),a.star,a.change,a.given||0]})))+
   section('警戒变化原因',table(['来源','下降','上升','领先方降警戒','落后方升警戒'],Object.entries(d.alerts).map(([k,a])=>[esc(CARDS[k]?label(k):k),a.down,a.up,a.ahead,a.behind])))+
   section('各回合警戒',table(['回合','样本','上升次数','下降次数','平均净变化','回合末平均'],d.rounds.map((a,i)=>{
    const r=d.alertRounds[i]||{};return ['T'+i,a.n,r.up,r.down,mean(r.steps||0,a.n),mean(a.alertR,a.n)]
   }).filter(Boolean)))+
   note('警戒由事件或行动改变时归给实际操作者，回合休兵不归给任何一方。停战发动方胜率只计能判定操作者的对局。')
 }
 function history(d){
  const all=d.list,items=all.slice(page*25,page*25+25);
  return '<div class="miLine"><span>共 '+all.length+' 笔 · 第 '+(page+1)+' 页</span>'+(page?button('prev','上一页'):'')+((page+1)*25<all.length?button('next','下一页'):'')+'</div>'+
   table(['编号／日期','对战模式','红 ／ 蓝','胜方','结束方式','回合','国运','最大逆转','战报'],items.map(g=>[
    button('entry:'+g.id,'#'+g.id.slice(0,7)+' · '+date(g.end),'miText'),modes[g.mode],sidePair(...g.rating),g.winner?hue(g.winner):'异常',esc(g.reason)+(g.partial?'（续局）':''),'T'+g.turn+' · '+phase(g.ar),score(g.vp),g.behind+' VP',g.full?'完整':'摘要'
   ]),'miHistory')+note('点击编号查看单局。关闭或手动停止的模拟不列入胜率，异常记录单列。')
 }
 const phase=a=>a<0?'部署':a===0?'头条':'AR'+a;
 const supporters=arr=>arr.map(([i,n,type])=>name(i)+'＋'+n+' '+esc(type)).join('、')||'无';
 async function detail(id){
  const g=await Archive.game(id);if(!g||!active())return;
  selected=id;
  const log=g.full?await Archive.journal(id):[];
  if(!active()||selected!==id)return;
  const title=g.winner?faction(g.winner)+'胜 · '+g.reason:'异常 · '+g.error;
  $('#miView').innerHTML='<div class="miLine">'+button('back','返回统计')+button('json','导出本局 JSON')+button('csv','导出本局 CSV')+(g.batch?button('batch','查看同批报告'):'')+'</div>'+
   section('#'+id.slice(0,7)+'　'+title, note(date(g.end)+'　'+modes[g.mode]+'　红／蓝 '+sidePair(...g.rating)+'　'+g.rules+'　'+(g.mode==='pair'?'':g.ai)+'　乱数种子 '+(g.partial?'续局':g.seed??'—'))+
    metrics([['结束','T'+g.turn+' · '+phase(g.ar)],['国运',score(g.vp)],['警戒',g.alert],['胜方最大落后',g.behind+' VP'],['时间',seconds(g.end-g.start)]])+
    note('开局战场　'+g.draft.map(f=>faction(f.p)+' '+name(f.i)).join('　')))+
   section('回合记录',table(['回合','国运','警戒','红／蓝方控制制','红／蓝战场','影响力','动员','战功','外交牌'],g.rounds.map(r=>[r.t,score(r.vp),r.alert,...['land','star','power','mob','merit'].map(k=>[0,1].map(j=>point(r,k,j)).join(' / ')),hue(r.dip)])))+
   section('会战明细 · 攻／守',table(['回合','地点','攻／守','总战力','掷骰','修正','结果','损失','控制变化','攻方支援','守方支援'],g.battles.map(b=>['T'+b.t+' '+phase(b.a),name(b.i),hue(b.att)+'／'+hue(b.def),b.total.join(' / '),b.roll.join(' / '),b.mod.join(' / '),b.res>0?'攻胜':b.res<0?'守胜':'两败俱伤',b.loss?.join(' / ')||'—',hue(b.before)+' → '+hue(b.after),...b.support.map(supporters)])))+
   section('政变明细',table(['回合','地点','发动方','掷骰','总值','结果','失败得分方','控制变化'],g.coups.map(c=>['T'+c.t+' '+phase(c.a),name(c.i)+(c.star?' ★':''),hue(c.p),c.x+' / '+c.y,c.A+' / '+c.D,c.A>c.D?'成功':c.A===c.D?'平手失败':'失败',c.vp?hue(c.vpTo)+' ＋'+c.vp+' VP':'—',hue(c.before)+' → '+hue(c.after)])))+
   section('战场变动',table(['回合','行动方','来源','操作','地点','所属区剩余战场'],g.edits.map(([t,p,i,on,from,ev,n,m,a])=>['T'+t+' '+phase(a),hue(p),ev?esc(label(ev)):'OP',from?'转移':on?'建立':'移除',(from?name(from)+' → ':'')+name(i),zones[zone(i)]+' '+n+(from&&zone(from)!==zone(i)?' ／ '+zones[zone(from)]+' '+m:'')])))+
   section('用牌明细',table(['回合','卡牌','出牌方','操作者','用途','结算','事前国运','即时 VP','控制格变化','版图分差变化'],g.moves.map(([id,p,mode,,cost,v,n,delta,source,k,fired,effect,before,t,a])=>[
    'T'+t+' '+phase(a),esc(label(id)),hue(source),hue(p),k?tags[k]+'事件':actions[mode],k?!fired?'失效':effect?'有变化':'无可见变化':cost+' OP',score(before),signed(v),signed(n),signed(delta)
   ])))+section('警戒记录',table(['回合','来源','警戒','当时国运'],g.alerts.map(([a,b,k,p,v,,t,j])=>['T'+t+' '+phase(j),hue(p)+' '+esc(k),a+' → '+b,score(v)])))+
   section('完整战报',log.length?'<div class="miLog">'+log.map(([t,a,text])=>'<div><small>T'+t+' · '+phase(a)+'</small><span>'+esc(text)+'</span></div>').join('')+'</div>':(note('本局采摘要保存。出牌、会战与回合资料仍可查阅。')+(g.mode==='fast'&&g.ai===Match.ai&&g.rules===Match.rules?button('replay','从种子重现战报'):'')));
  D.scrollTop=0
 }

 const active=()=>D.open&&!!document.getElementById('miView');
 function meets(g){
  const f=filters;
  if(batch&&!batch.has(g.id))return false;
  if(f.from&&day(g.end)<f.from||f.to&&day(g.end)>f.to)return false;
  return (!f.mode||g.mode===f.mode)&&(!f.rules||g.rules===f.rules)&&(!f.ai||f.ai===(g.mode==='pair'?'玩家':g.ai))&&
   (!f.reason||matchReason(g)===f.reason)&&(!f.R||String(g.rating[0])===f.R)&&(!f.B||String(g.rating[1])===f.B)&&
   (!f.winner||(g.winner||'-')===f.winner)
 }
 function filterControls(values){
  const options=k=>Array.from(values[k],x=>[x,x]);
  const ratings=[[-1,'玩家'],...levels.map((v,i)=>[i,v])];
  const select=(k,title,items)=>'<label>'+title+choice(k,[['','全部'],...items],filters[k]||'')+'</label>';
  return ['from','to'].map((k,i)=>'<label>'+(i?'结束日':'开始日')+'<input type="date" data-filter="'+k+'" value="'+esc(filters[k])+'"></label>').join('')+
   select('mode','对战模式',Object.entries(modes))+select('R','红方',ratings)+select('B','蓝方',ratings)+select('rules','规则版本',options('rules'))+
   select('ai','AI 版本',options('ai'))+select('reason','结束方式',options('reason'))+select('winner','胜方',[[R,'红方'],[B,'蓝方'],['-','异常']])+button('reset','清除筛选')
 }
 function paint(){
  if(!active())return;
  selected='';
  for(const b of D.querySelectorAll('.miTabs button'))b.setAttribute('aria-pressed',String(+b.dataset.mi.split(':')[1]===tab));
  const d=data;
  $('#miCount').textContent=(batch?'本次报告':'全部历史')+' · '+d.n+' 局'+(d.list.length>d.n?' · '+(d.list.length-d.n)+' 笔异常':'');
  $('#miView').innerHTML=(d.partial?note('含 '+d.partial+' 局旧存档，仅统计升级后可观察到的部分。'):'')+
   (!d.n&&!(tab===6&&d.list.length)?'<div class="miEmpty">'+icon('log')+'<h3>'+(d.list.length?'此范围仅有异常记录':d.any?'没有符合条件的完局':'尚无逐局记录')+'</h3>'+
    note(d.list.length?'请在历史对局查看异常详情。':d.any?'调整日期、模式或胜利方式，即可检视其他对局。':'完成一局游戏或进行快速模拟，这里会显示胜率、战局走势与策略分析。旧版累计胜场仍保留在快速模拟。')+
    (d.any?button('reset','查看全部'):button('sim','开启快速模拟'))+'</div>':[overview,timeline,cards,strategy,regions,army,history][tab](d));
  const dot=D.querySelector('.miMap .pinned');
  if(dot){const scroller=dot.parentElement.parentElement;scroller.scrollLeft=dot.offsetLeft-scroller.clientWidth/2}
 }
 async function refresh(latest){
  const run=++serial;
  const d=empty(),values={rules:new Set(),ai:new Set(),reason:new Set()};
  await Archive.scan(g=>{
   d.any=true;
   values.rules.add(g.rules);values.ai.add(g.mode==='pair'?'玩家':g.ai);values.reason.add(matchReason(g));
   if(meets(g))collect(d,g)
  });
  if(!active()||run!==serial)return;
  data=d;data.list.sort((a,b)=>b.end-a.end);
  $('#miFields').innerHTML=filterControls(values);
  $('#miBatch').hidden=!batch;
  $('#miFilters summary').textContent='筛选条件'+(Object.values(filters).filter(Boolean).length?' · 已套用':'');
  page=0;paint();
  if(latest&&d.list.some(g=>g.id===latest))await detail(latest)
 }
 async function open(arg){
  clearTimeout(botTimer);
  tab=0;selected='';chart='vp';heat='draft';pin=0;focus='';query='';cardSide='';filters={};
  batch=Array.isArray(arg)?new Set(arg):null;
  const latest=arg==='latest'?S.match?.id:null;
  data=empty();
  popup('<div class="miTitle"><h2>对战信息</h2><span id="miCount"></span><div id="miBatch" hidden>'+button('reset','查看全部')+'</div></div>'+
   '<div class="miControls"><details id="miFilters"><summary>筛选条件</summary><div id="miFields"></div></details><div class="miTools"><span id="archiveStatus" role="status">'+esc(Archive.status)+'</span>'+
   (Archive.remote?button('sync','同步'):'')+button('csv','CSV')+button('json','JSON')+'</div></div>'+
   '<div class="miTabs">'+tabs.map((x,i)=>button('tab:'+i,x)).join('')+'</div><div id="miView">'+note('读取对局中…')+'</div>','miDialog');
  const sync=Archive.sync();
  await refresh(latest);
  if(Archive.remote){
   const key=serial;await sync;
   if(active()&&key===serial&&!selected)await refresh(latest)
  }
 }
 function download(parts,format){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(parts,{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));
  a.download='中国之命运_对战信息_'+(selected?selected.slice(0,7):tabs[tab])+'_'+day(Date.now())+'.'+format;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 async function exportData(format){
  const games=selected?[{id:selected}]:data.list;
  if(!games.length)return flash('目前没有符合的记录');
  if(format==='csv'){
   const lines=[],write=xs=>lines.push(xs.map(x=>{let s=String(x??'');if(/^[=+@-]/.test(s)&&!Number.isFinite(Number(s)))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')+'\r\n');
   for(const t of D.querySelectorAll('#miView table')){
    write([t.closest('section')?.querySelector('h3')?.textContent||tabs[tab]]);
    for(const tr of t.rows)write(Array.from(tr.cells,c=>c.textContent));write([])
   }
   write(['编号','台北时间','模式','红方','蓝方','规则','AI 版本','胜方','原因','回合','行动轮','红方国运','最大逆转 VP','完整战报','乱数种子','经过毫秒','警戒','异常']);
   const ids=new Set(games.map(g=>g.id));
   await Archive.scan(g=>{if(ids.has(g.id))write([g.id,date(g.end),modes[g.mode],...g.rating.map(rank),g.rules,g.ai,color[g.winner],g.reason,g.turn,g.ar,g.vp,g.behind,g.full?'是':'否',g.seed,g.end-g.start,g.alert,g.error])});
   download(['\ufeff',...lines],format);return
  }
  const status=$('#archiveStatus'),buttons=[...D.querySelectorAll('[data-mi="json"]')];
  if(buttons.some(b=>b.disabled))return;
  const expected=!selected&&batch&&!Object.values(filters).some(Boolean)?batch.size:games.length;
  const parts=[],issues=[],seen=new Set();
  const legend={sites:Object.fromEntries(all.map(i=>[i,name(i)])),zones,cardNames:Object.fromEntries(Object.keys(CARDS).map(id=>[id,cardName(id)])),
   guide:'game 为原统计，log 为公开战报。trace 为完整模拟资料。索引由 0 起，区间不含终点。states.board 以地点编号索引，0 留空，每颗为 [编号,阵营,影响力]。control 从地点 1 起。hand 是双方手牌，外交牌另看 diplomat、ready。国运红正蓝负。',
   decisions:'before、after 指向 states。selected 指向 candidates。raw 原始行动估值，event 事件估值，adjusted 策略调整后，base 含前瞻，score 为 base 加 noise。支援比较战力增量。未评分选项为 null。log 与 drawStart、drawEnd 对应战报及 game.draws。',
   cards:'每次出牌的 step 指向 decisions。before 是出牌前，after 是下一张出牌前或终局，包含期间的事件及回合结算。头条先暗选，亮牌后合并结算。',
   events:'step 指向触发决策。battle 会战、coup 政变、layout 战略布局、score 战区计分、vp 国运变动。game.battles 另含结算损失。'};
  try{
   buttons.forEach(b=>b.disabled=true);
   for(const {id} of games){
    status.textContent='核对中 '+(seen.size+1)+' / '+expected;
    const game=await Archive.game(id);
    if(!game||seen.has(id)||game.id!==id)throw Error('对局遗失或重复 '+id);
    const {log,trace}=game.full?await Archive.report(id):{log:null};
    const problem=verifyTrace(game,log,trace);
    if(problem)issues.push({id,problem});
    parts.push(new Blob([(parts.length?',':'')+JSON.stringify({game,log,trace})]));
    seen.add(id)
   }
   if(seen.size!==expected)throw Error('只读到 '+seen.size+' / '+expected+' 局，请重新加载');
   const complete=seen.size-issues.length,validation={expected,complete,issues};
   status.textContent=complete+' / '+expected+' 局完整'+(issues.length?'，其余见 JSON 缺项清单':'');
   const head=JSON.stringify({version:2,validation,legend});
   download([head.slice(0,-1)+',"games":[',...parts,']}'],format)
  }catch(e){status.textContent='未导出，'+e.message}
  finally{buttons.forEach(b=>b.disabled=false)}
 }
 function verifyTrace(g,log,tr){
  if(g.error||g.partial||!g.winner||g.rounds.length!==g.turn)return '对局未完整结算';
  if(!log?.length)return '只有摘要，未保留战报';
  if(!tr)return '有战报，无逐步模拟资料';
  const {states,decisions,cards,events}=tr,last=states.at(-1);
  if(!decisions.length||last?.winner!==g.winner||last.vp!==g.vp||last.turn!==g.turn||last.alert!==g.alert||last.reason!==g.reason||
    !log.at(-1)[2].includes(g.reason))return '终局不一致';
  if(states.some(s=>s.board.length!==42||!s.board.every(Array.isArray)||!sides.every(p=>Array.isArray(s.hand[p]))||s.control.length!==41))return '缺少盘面或手牌';
  if(g.draws.length<16||!sides.every(p=>JSON.stringify(states[0].hand[p])===JSON.stringify(g.draws.slice(0,16).filter(x=>x[1]===p).map(x=>x[0]))))return '起手牌不符';
  let state=0,line=decisions[0].log[0],draw=16,plays=0;
  for(const [i,d] of decisions.entries()){
   const c=d.candidates[d.selected];
   if(d.before!==state||!states[d.after]||d.log[0]!==line||d.drawStart!==draw||!c||!d.reason||!d.action||
    d.candidates.some(o=>o.base!==undefined&&!o.excluded&&(!Number.isFinite(o.score)||o.base+o.noise!==o.score)))return '决策或评分缺漏 #'+i;
   if(d.action.kind==='play'){
    const a=cards[plays],p=g.plays[plays++];
    if(!a||!p||a.step!==i||p[0]!==a.id||p[1]!==a.side||c.id!==a.id||a.before!==state||a.after!==(cards[plays]?.before??states.length-1))return '出牌前后资料不符 #'+i
   }
   state=d.after;line=d.log[1];draw=d.drawEnd
  }
  if(plays!==g.plays.length||plays!==cards.length||line!==log.length||draw!==g.draws.length||state!==states.length-1)return '行动序列不完整';
  for(const [kind,key] of Object.entries({battle:'battles',coup:'coups',layout:'edits',score:'scores'})){
   if(events.filter(e=>e.kind===kind).length!==g[key].length)return key+' 次数不符'
  }
  if(events.some(e=>!decisions[e.step]))return '事件缺少对应决策';
  return ''
 }
 async function click(command){
  const [k,v]=command.split(':');
  if(k==='reset'){filters={};batch=null;cardSide='';query='';focus='';return refresh()}
  if(k==='sync'){await Archive.sync();return refresh()}
  if(k==='sim')return simulation.command();
  if(k==='csv'||k==='json')return exportData(k);
  if(k==='entry')return detail(v);
  if(k==='batch'){
   const id=(await Archive.game(selected)).batch;
   const ids=new Set();await Archive.scan(g=>{if(g.batch===id)ids.add(g.id)});
   filters={};cardSide='';batch=ids;tab=0;return refresh()
  }
  if(k==='replay'){
   const g=await Archive.game(selected);
   if(!g||g.full||g.mode!=='fast'||g.ai!==Match.ai||g.rules!==Match.rules)return;
   const replay=simulateMatch({R:g.rating[0],B:g.rating[1]},{seed:g.seed,full:true});
   if(!['winner','moves','rounds','battles','coups','edits','alerts','draws'].every(key=>JSON.stringify(g[key])===JSON.stringify(replay.game[key]))){
    flash('重现结果与原记录不同，保留原摘要');return
   }
   const b=D.querySelector('[data-mi="replay"]');
   if(b)b.parentElement.innerHTML='<h3>重现战报 · 已核对原记录</h3><div class="miLog">'+replay.log.map(([t,a,s])=>'<div><small>T'+t+' · '+phase(a)+'</small><span>'+esc(s)+'</span></div>').join('')+'</div>';
   return
  }
  if(k==='prev')page--;if(k==='next')page++;
  if(k==='tab'){tab=+v;page=0}
  if(k==='pin')pin=+v;
  if(k==='card')focus=focus===v?'':v;
  paint();D.scrollTop=0
 }
 function fail(e){console.error(e);flash('读取或导出未完成，请重试')}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-mi]');if(b&&active())click(b.dataset.mi).catch(fail)});
 document.addEventListener('change',e=>{
  const k=e.target.dataset.filter,v=e.target.value;
  if(!k||!active())return;
  if(k==='曲线')chart=v;
  else if(k==='图层'){heat=v;pin=0}
  else if(k==='地点')pin=+v;
  else if(k==='排序')order=v;
  else if(k==='搜索')query=v.trim();
  else if(k==='出牌方'){cardSide=v;refresh().catch(fail);return}
  else{filters[k]=v;refresh().catch(fail);return}
  paint()
 });
 return {open:arg=>open(arg).catch(fail),valid}
})();
