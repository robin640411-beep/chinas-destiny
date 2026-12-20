'use strict';
// 所有地理位置皆使用原圖像素。縮小時只把擠在一起的地名錯開，地理錨點始終固定。
const world={w:1248,h:832,cx:678,cy:416};
const spaced=[[862,42],[990,81],[1025,185],[924,139],[838,140],[892,215],[784,196],[794,264],[874,319],
 [691,204],[466,226],[574,228],[656,265],[712,326],[536,288],[612,331],[552,390],[467,334],[365,363],
 [675,387],[826,388],[753,449],[667,449],[824,494],[657,512],[745,520],[882,553],[705,585],[807,606],[826,757],
 [375,453],[461,453],[554,453],[573,515],[458,520],[613,578],[519,588],[665,654],[493,667],[370,121],[1036,459]];
const scorePins=[[1082,324],[285,259],[1045,636],[281,594]];
const zoneColors=['#613c83','#974714','#096764','#8c303e'];
const pt=([x,y])=>'left:'+x/world.w*100+'%;top:'+y/world.h*100+'%;';
const bound=(v,l,r)=>Math.max(l,Math.min(r,v));
const zoomMin=.75,zoomMax=5;
let atlasZoom=1,cameraX=world.cx,cameraY=world.cy,sx=0,sy=0,firstLayout=true,focusZone=-1;
function fieldLabel(i){
 if(i>39)return '';
 const edit=fieldChange(i),choice=S.fields?.find(f=>f.i===i);
 if(edit){
  const action=edit.to?'將戰場移往'+name(edit.to):edit.from?'自'+name(edit.from)+'移入戰場':(edit.on?'建立':'移除')+'戰場';
  return '第 '+(edit.turn??S.turn)+' 回合由'+faction(edit.p)+(edit.event?'透過 '+edit.event+' ':'')+action+(!edit.on&&scoreStar(i)?'，事件計分仍為戰場':'')
 }
 if(choice)return faction(choice.p)+'開局選定';
 return star(i)?'起始固定戰場':scoreStar(i)?'事件計分戰場':'一般格'
}
const fieldDescription=i=>i<=39?'<p class="fieldNote">'+fieldLabel(i)+(protectedField(i,R)?' · L46 藍方控制保護':'')+(redTransferBonus(i)?' · L47 紅方攻擊 ＋1':'')+'</p>':'';
const nodeText=i=>code(i)+' '+names[i-1]+(scoreStar(i)?' ★':'')+'　'+fieldLabel(i)+'　'+(control(i)?title[control(i)]+'控制':'無人控制');
function node(i,eligible){
 const c=control(i),foreign=i>39,a=ally(i),active=eligible.has(i)&&!inspect,hit=scoreStar(i);
 const blocked=eligible.size&&!active&&!inspect,sel=cpuTurn()&&aiFocus===i||now()?.a?.includes?.(i)||now()?.i===i||now()?.mode==='shiftField'&&now().from===i||now()?.used?.includes?.(i);
 const pos=coords[i-1];
 const change=star(i)!==initialStar(i)?fieldChange(i):null,picked=S.fields?.some(f=>f.i===i);
 const marker=foreign?(i===40?'蘇':'美'):'';
 const desc=nodeText(i)+'　'+dice(i).map(d=>color[d.c]+d.n).join(' ');
 return '<button data-act="site:'+i+'" aria-label="'+desc+'" style="'+pt(pos)+'" class="node '+(foreign?'foreign ':'')+(hit?'star ':'')+(picked?'chosenField ':'')+(change?(change.on?'newField ':'offField '):'')+(c||'neutral')+(active?' eligible':'')+(blocked?' blocked':'')+(sel?' selected':'')+'">'+
  '<span class="pin">'+marker+'</span><span class="place">'+name(i)+(a?'<small class="partner x'+a+'">'+(a===40?'蘇':'美')+'</small>':'')+'</span>'+
  '<span class="stack">'+showDice(i)+'</span></button>'
}
function graph(){
 const line=(e,cls)=>{let [a,b]=e.split('-'),[x,y]=coords[a-1],[u,v]=coords[b-1];return '<line class="'+cls+'" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"/>'};
 const base=links.map(e=>line(e,'under')).join(''),front=links.map(e=>cut(e)?line(e,'cut'):tracks.includes(e)?line(e,'train')+line(e,'tie'):line(e,sea.includes(e)?'sea':river.includes(e)?'river':zone(+e.split('-')[0])!==zone(+e.split('-')[1])?'cross':'road')).join('');
 const anchors=coords.map(([x,y],j)=>'<g><line class="leader" x1="'+x+'" y1="'+y+'" x2="'+x+'" y2="'+y+'"/><circle class="geo" data-geo="'+(j+1)+'" cx="'+x+'" cy="'+y+'" r="4.2"/></g>').join('');
 return '<svg class="lines" viewBox="0 0 1248 832" preserveAspectRatio="none" aria-hidden="true">'+base+front+anchors+'</svg>'
}
function brokenRailMarkers(){
 const list=tracks.filter(cut);
 if(!list.length)return '';
 return '<div class="railBreaks">'+list.map(e=>{
  const [a,b]=e.split('-').map(Number),[x1,y1]=coords[a-1],[x2,y2]=coords[b-1];
  const why=m35Blocked(e)?'M35 黃河決堤封鎖':S.brokenRails?.includes(e)?'永久破壞':'本回合中斷';
  return '<span class="railBreak" style="left:'+(x1+x2)/2/world.w*100+'%;top:'+(y1+y2)/2/world.h*100+'%" title="'+edgeShort(e)+'（'+why+'）" aria-label="'+edgeShort(e)+' '+why+'"></span>'
 }).join('')+'</div>'
}
const regionScale=(z,sep)=>fieldCount(z)?thresholds[z].join(sep):'只計在場 '+thresholds[z][0];
function regionPin(z){
 const a=stats(z),tag=zones[z]+'計分',v=thresholds[z],locked=pausedZone(z)&&!S.winner,empty=!fieldCount(z);
 const txt=tag+(locked?'，停火中':'')+(empty?'，無戰場，只計在場 '+v[0]:'，在場 '+v[0]+'、支配 '+v[1]+'、全面控制 '+v[2])+'，藍 '+a.B.pts+'、紅 '+a.R.pts;
 return '<button class="regionScore" data-act="region:'+z+'" style="'+pt(scorePins[z])+'--zone:'+zoneColors[z]+'" aria-label="'+txt+'">'+
  '<span class="regionName">'+(locked?zones[z]+'<span class="scoreWord">計分</span><small class="truceFlag">停火</small>':tag)+'<i>›</i></span>'+
  '<span class="regionBase">'+(empty?'<b>只計在場 '+v[0]+'</b>':v.map((n,j)=>'<span><small>'+['在場','支配','全控'][j]+'</small><b>'+n+'</b></span>').join(''))+'</span>'+
  '<span class="projected"><b>藍 '+a.B.pts+'</b><small>預估</small><b>紅 '+a.R.pts+'</b></span></button>'
}
function regionInfo(z){
 const a=stats(z),v=thresholds[z],d=a.R.pts-a.B.pts,fields=area(z).filter(scoreStar);
 const count=fieldCount(z);
 const lead=d?faction(d>0?R:B)+' ＋'+Math.abs(d)+' VP':'平手，國運不變';
 const row=p=>'<tr><td>'+faction(p)+'</td><td>'+a[p].n+'</td><td>'+(fields.length?a[p].s+' / '+fields.length:'—')+'</td><td>'+a[p].label+'</td><td><b>'+a[p].pts+'</b></td></tr>';
 popup('<div class="eyebrow">'+icon('chart')+' 戰區計分試算</div><h2>'+zones[z]+'戰區</h2>'+
  (pausedZone(z)&&!S.winner?'<p class="warning">警戒 '+S.alert+'，本區停火。禁止主動發動會戰；仍可派兵跨區支援、進行政變、放置影響力、戰略佈局或鐵路破修。</p>':'')+
  '<p class="fieldNote">實體戰場 '+count+' 格</p>'+
  (S.round.fieldBlocks?.includes(z)?'<p class="warning">M40　本回合雙方皆不可在此區建立或移入戰場。</p>':'')+
  (count?'':'<p class="warning">本區沒有戰場，只計在場。重新建立戰場後恢復一般計分。</p>')+
  '<div class="baseValues">'+v.map((n,i)=>'<span>'+['在場','支配','全面控制'][i]+'<strong>'+(count||!i?n:'—')+'</strong></span>').join('')+'</div>'+
  '<table class="regionTable"><tr><th>陣營</th><th>控制</th><th>戰場</th><th>等級</th><th>得分</th></tr>'+row(B)+row(R)+'</table>'+
  '<div class="zoneDiff">此刻計分　'+lead+'</div>'+
  (count?'<p>有控制地點即在場。支配須控制更多地點與更多戰場，並至少控制一個一般地點。控制所有戰場且總地點數領先即全面控制。每控制一處戰場另加 1 分。</p>':'<p>控制至少一地即得在場分。暫無戰場加分、支配、全面控制或華東直勝。</p>')+
  (count&&z===2?'<p class="warning">打出後期華東計分牌時，全面控制的一方立即獲勝。前期與終局仍按分數結算。</p>':'')+
  '<div class="fieldList">'+fields.map(i=>btn('locate:'+i,'★ '+name(i)+(!star(i)?' · 計分':!initialStar(i)?' ＋':S.fields?.some(f=>f.i===i)?' · 自選':''),'sub '+(control(i)||''))).join('')+'</div>'+
  area(z).filter(i=>star(i)!==initialStar(i)).map(i=>'<p>'+name(i)+'　'+fieldLabel(i)+'</p>').join('')+
  btn('focus:'+z,icon('target')+'定位'+zones[z]+'戰區','primary wide')+btn('status','全國戰局總覽','sub wide'),'regionModal')
}
function mapView(){
 const eligible=new Set(optionList.map(o=>o.site).filter(Boolean));
 $('#map').innerHTML=graph()+brokenRailMarkers()+compass()+all.map(i=>node(i,eligible)).join('')+zones.map((_,z)=>regionPin(z)).join('')+'<span class="ocean">東　海</span>';
 $('#tools').innerHTML=ib('out','minus','縮小')+btn('scale','100%','zoomRead','設定縮放比例')+ib('in','plus','放大')+ib('fit','fit','顯示全圖')+ib('jump','target','戰區定位')+btn('inspect',icon(inspect?'target':'eye'),'iconbtn '+(inspect?'on':''),inspect?'返回下令':'檢視地點')+ib('bigMap',document.body.classList.contains('bigMap')?'close':'expand',document.body.classList.contains('bigMap')?'返回牌桌':'展開地圖');
 $('#legend').innerHTML=btn('legend','<i class="mk starKey"></i> 戰場 <i class="mk offKey"></i> 移除 <i class="railkey"></i> 鐵路 <i class="mk cutKey"></i> 斷軌 <i class="roadkey"></i> 陸路 <i class="seakey"></i> 水路 '+icon('info'),'mapkey');
 resize()
}
function placeLabels(map,font,compact){
 // 先將每個地名置於原圖錨點，只有兩個標籤（含三顆骰）相交時才各移開一半。
 // spaced 只決定密集處應左右或上下錯開，放大後不需要避讓就會回到錨點。
 const nodes=map.querySelectorAll('.node'),lines=map.querySelectorAll('.leader');
 const points=coords.map(([x,y],i)=>({
  x:x*sx,y:y*sy,width:Math.max(nodes[i].offsetWidth,compact?0:4.62*font),
  height:compact?nodes[i].offsetHeight:3.36*font
 }));
 const gap=compact?1.4:Math.max(3,.32*font);
 for(let pass=0;pass<28;pass++){
  let moved=false;
  for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
   const a=points[i],b=points[j];
   const dx=a.x-b.x,dy=a.y-b.y;
   const width=(a.width+b.width)/2+gap,height=(a.height+b.height)/2;
   const h=width-Math.abs(dx),v=height-Math.abs(dy);
   if(h<=.03||v<=.03)continue;
   const refX=(spaced[i][0]-spaced[j][0])*sx,refY=(spaced[i][1]-spaced[j][1])*sy;
   const horizontal=h-v<Math.min(width,Math.abs(refX))*.38-Math.min(height,Math.abs(refY))*.38;
   const prop=horizontal?'x':'y',delta=horizontal?dx:dy;
   const sign=Math.sign(delta||(horizontal?refX:refY))||1;
   const correction=((horizontal?h:v)/2+.03)*sign;
   a[prop]+=correction;b[prop]-=correction;moved=true
  }
  if(!moved)break
 }
 nodes.forEach((b,j)=>{
  let {x,y}=points[j];x/=sx;y/=sy;
  b.style.left=x/world.w*100+'%';b.style.top=y/world.h*100+'%';
  lines[j].setAttribute('x2',x);lines[j].setAttribute('y2',y)
 })
}
function localScore(w,h){
 const active=focusZone<0?zone(land.reduce((i,j)=>{
  const distance=k=>Math.hypot((coords[k-1][0]-cameraX)*sx,(coords[k-1][1]-cameraY)*sy);
  return distance(i)<distance(j)?i:j
 })):focusZone;
 const [x,y]=scorePins[active],el=$('#localScore');
 const offscreen=Math.abs(x-cameraX)*sx+79>w/2||Math.abs(y-cameraY)*sy+42>h/2;
 el.hidden=!(offscreen&&atlasZoom>1.06);
 const locked=pausedZone(active)&&!S.winner;
 if(!el.hidden&&(el.dataset.zone!==String(active)||el.dataset.locked!==String(locked))){
  el.dataset.zone=active;el.dataset.locked=locked;
  el.innerHTML=btn('region:'+active,'<b>'+zones[active]+(locked?'停火':'')+'</b><span>'+regionScale(active,' · ')+'</span>','regionChip',zones[active]+'計分'+(locked?'，停火中':''));
  el.style.setProperty('--zone',zoneColors[active])
 }
}
function resetView(initial=false){
 cameraX=world.cx;cameraY=world.cy;atlasZoom=1;firstLayout=initial;focusZone=-1;resize()
}
function resize(){
 const box=$('#atlas'),w=box.clientWidth,h=box.clientHeight,map=$('#map');if(!w||!h||!map.firstChild)return;
 const xScale=Math.min(w/1104,h/832*1.43),yScale=Math.min(h/832,xScale*1.14);
 if(firstLayout){
  firstLayout=false;
  if(w<610)atlasZoom=Math.min(2.65,Math.round(808/w*10)/10)
 }
 sx=xScale*atlasZoom;sy=yScale*atlasZoom;
 // 拖曳範圍保留少量邊界，螢幕邊緣的按鈕和骰子也能移到視野內。
 const clampAxis=(c,size,span,scale,mid)=>{
  let half=span/(2*scale);
  return half*2>=size?mid:bound(c,half,size-half)
 };
 cameraX=clampAxis(cameraX,world.w,w,sx,world.w/2);cameraY=clampAxis(cameraY,world.h,h,sy,world.h/2);
 const font=Math.min(20,sx*15.5,sy*18.85,14.4*Math.pow(Math.min(sx*1.12,sy*1.45),.54));
 const compact=font<8.4;
 map.classList.toggle('compact',compact);
 map.classList.toggle('mini',compact&&(sy<.34||sx<.32));
 map.style.cssText='width:'+world.w*sx+'px;height:'+world.h*sy+'px;transform:translate('+(-cameraX*sx)+'px,'+(-cameraY*sy)+'px);font-size:'+font+'px;--score-font:'+Math.min(16,Math.max(9,sx*15.5),Math.max(9,sy*19.5))+'px';
 // 手機全圖時把計分提示靠到兩側，讓台灣和兩個外交格都能直接點選。
 const cards=map.querySelectorAll('.regionScore');
 const inset=compact?cards[0].offsetWidth/2+5:0;
 cards.forEach((el,z)=>{
  const [x,y]=scorePins[z];
  const edgeX=cameraX+((z===1||z===3?inset:w-inset)-w/2)/sx;
  el.style.left=(compact&&atlasZoom<=1?edgeX:x)/world.w*100+'%';
  el.style.top=y/world.h*100+'%'
 });
 placeLabels(map,font,compact);localScore(w,h);
 const read=$('.zoomRead');if(read)read.textContent=Math.round(atlasZoom*100)+'%';
 for(let k of ['in','out']){
  let b=$('#tools [data-act="'+k+'"]');if(b)b.disabled=k==='in'?atlasZoom>=zoomMax:atlasZoom<=zoomMin
 }
 $('#tip').style.display='none';over=-1
}
function magnify(k,x=0,y=0,dx=0,dy=0){
 const z=bound(atlasZoom*k,zoomMin,zoomMax),ratio=z/atlasZoom;
 if(sx&&sy){cameraX+=(x-(x+dx)/ratio)/sx;cameraY+=(y-(y+dy)/ratio)/sy}
 atlasZoom=z;resize()
}
function focusSites(ids){
 focusZone=ids[0]<=39?zone(ids[0]):-1;
 const pts=ids.map(i=>coords[i-1]),xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const box=$('#atlas'),w=box.clientWidth,h=box.clientHeight;
 let z=Math.min((w-Math.min(154,w*.31))/Math.max(1,x1-x0)/sx,(h-122)/Math.max(1,y1-y0)/sy)*atlasZoom;
 atlasZoom=bound(z,1.16,ids.length===1?3.4:3.7);
 cameraX=(x0+x1)/2;cameraY=(y0+y1)/2;resize()
}
function toggleBigMap(){
 document.body.classList.toggle('bigMap');
 if(document.body.classList.contains('bigMap'))window.scrollTo(0,0);
 mapView();scheduleAI()
}
function scaleMenu(){
 const val=Math.round(atlasZoom*100);
 popup('<h2>地圖縮放</h2><div class="scaleSteps">'+[75,100,150,200,300,400,500].map(v=>btn('zoomTo:'+v,v+'%','sub '+(v===val?'primary':''))).join('')+'</div><p>用滾輪或雙指以指定位置為中心縮放，拖曳可平移。按「顯示全圖」回到全區。小螢幕全圖只顯示標記，點選標記可放大查看地名。</p>'+btn('fit','顯示全圖','primary wide'))
}
// 只在確認是拖曳後攔截點擊，避免放置影響力或打開地點詳情。雙指以兩指中點為錨。
const fingers=new Map();
function bindAtlas(box){
 let start;
 const pair=()=>{
  const [a,b]=[...fingers.values()];
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
 };
 box.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});start={x:e.clientX,y:e.clientY};
  allowClick=fingers.size===1;
  if(!allowClick)e.preventDefault()
 });
 window.addEventListener('pointermove',e=>{
  const prev=fingers.get(e.pointerId);if(!prev)return;
  if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)allowClick=false;
  if(allowClick)return;
  focusZone=-1;
  if(!box.hasPointerCapture(e.pointerId)&&e.buttons)try{box.setPointerCapture(e.pointerId)}catch{}
  const a=fingers.size>1?pair():null;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(a){
   const b=pair(),r=box.getBoundingClientRect();
   if(a.d&&b.d)magnify(b.d/a.d,a.x-r.left-r.width/2,a.y-r.top-r.height/2,b.x-a.x,b.y-a.y)
  }else{
   cameraX-=(e.clientX-prev.x)/sx;cameraY-=(e.clientY-prev.y)/sy;resize()
  }
 });
 const end=e=>fingers.delete(e.pointerId);
 for(const k of ['pointerup','pointercancel'])window.addEventListener(k,end);
 window.addEventListener('blur',()=>fingers.clear());
 box.addEventListener('wheel',e=>{
  e.preventDefault();focusZone=-1;
  const b=box.getBoundingClientRect(),rate=e.deltaMode===1?18:e.deltaMode===2?b.height:1;
  magnify(Math.exp(bound(-e.deltaY*rate*(e.ctrlKey?.009:.0024),-.65,.65)),e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
 },{passive:false});
 box.addEventListener('dblclick',e=>{
  if(e.target.closest('button')||!allowClick)return;
  const b=box.getBoundingClientRect();
  magnify(1.65,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
 });
 window.addEventListener('keydown',e=>{
  if(!live||!lobby.hidden||D.open||!$('#curtain').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(['+','=','-','0'].includes(e.key)){
   e.preventDefault();if(e.key==='0')resetView();else magnify(e.key==='-'?.8:1.25)
  }else if(e.key==='Escape'&&document.body.classList.contains('bigMap'))toggleBigMap()
 })
}
