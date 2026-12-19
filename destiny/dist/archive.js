'use strict';
// 完局、戰報、待同步佇列及增量游標。勝率舊表繼續獨立使用，不拿累計值推算個別對局。
const Archive=(()=>{
 const remote=document.body.dataset.winApi?'/api/matches':'';
 let db,writing=Promise.resolve(),syncing,timer,status=remote?'等待同步':'保存在此瀏覽器';
 const cache=new Map(),processed=new Set();
 const sendStatus=s=>{status=s;const el=document.getElementById('archiveStatus');if(el)el.textContent=s};
 const open=()=>db??=new Promise((ok,no)=>{
  const q=indexedDB.open('destiny.matches.v1',1);
  q.onupgradeneeded=()=>{for(const name of ['games','logs','pending','meta'])q.result.createObjectStore(name)};
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);
 });
 const request=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
 const commit=tx=>new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error)});
 const tx=async(names,mode='readonly')=>(await open()).transaction(names,mode);
 async function get(name,id){return request((await tx(name)).objectStore(name).get(id))}
 async function pack(log){
  if(!log)return '';
  const raw=JSON.stringify(log);
  if(!globalThis.CompressionStream||!globalThis.DecompressionStream)return raw;
  try{
   const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
   let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
   return 'z'+btoa(s)
  }catch{return raw}
 }
 async function reportData(id){
  const raw=cache.get(id)?.report??await get('logs',id);
  if(!raw)return null;
  if(raw[0]!=='z')return JSON.parse(raw);
  const bytes=Uint8Array.from(atob(raw.slice(1)),c=>c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 }
 async function report(id){
  const saved=await reportData(id);
  return Array.isArray(saved)?{log:saved}:saved||{log:null}
 }
 async function journal(id){return (await report(id)).log||[]}
 function stage(data){
  if(!data||processed.has(data.game.id))return writing;
  const {game,log}=data;
  processed.add(game.id);
  if(processed.size>200)processed.delete(processed.values().next().value);
  writing=writing.then(async()=>{
   const report=await pack(data.trace?{log,trace:data.trace}:log),id=game.id;
   try{
    const t=await tx(['games','logs','pending'],'readwrite'),done=commit(t);
    const check=t.objectStore('games').getKey(id);
    check.onsuccess=()=>{
     if(check.result!==undefined)return;
     t.objectStore('games').put(game,id);if(report)t.objectStore('logs').put(report,id);
     if(remote)t.objectStore('pending').put(1,id)
    };
    await done;
    if(remote){sendStatus('等待同步');schedule()}
   }catch{
    cache.set(id,{game,report});sendStatus('裝置無法寫入，請於關閉前匯出 JSON')
   }
  });
  return writing
 }
 function schedule(){if(remote&&!timer)timer=setTimeout(()=>{timer=null;sync()},1600)}
 async function transfer(){
  sendStatus('同步中…');
  try{
   await writing;
   let cursor=await get('meta','cursor')||0;
   for(let pass=0;pass<100;pass++){
    const keys=await request((await tx('pending')).objectStore('pending').getAllKeys(null,10));
    const rows=await Promise.all(keys.map(async id=>({game:await get('games',id),report:await get('logs',id)||''})));
    const r=await fetch(remote,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cursor,rows}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)throw Error('sync '+r.status);
    const data=await r.json();
    const t=await tx(['games','logs','pending','meta'],'readwrite'),done=commit(t);
    for(const id of keys)t.objectStore('pending').delete(id);
    for(const {game,report} of data.page){
     t.objectStore('games').put(game,game.id);
     if(report)t.objectStore('logs').put(report,game.id)
    }
    cursor=data.cursor;
    t.objectStore('meta').put(cursor,'cursor');await done;
    if(!data.more&&keys.length<10){
     if(await request((await tx('pending')).objectStore('pending').count()))continue;
     sendStatus(cache.size?'部分紀錄僅暫存，請匯出':'私人站已同步');return
    }
   }
   schedule()
  }catch{sendStatus(cache.size?'部分紀錄僅暫存，請匯出':'同步未完成，已保留本機紀錄')}
 }
 function sync(){
  if(!remote)return writing;
  return syncing??=transfer().finally(()=>{syncing=null})
 }
 async function scan(fn){
  await writing;
  try{
   const store=(await tx('games')).objectStore('games');
   await new Promise((ok,no)=>{
    const q=store.openCursor();
    q.onsuccess=()=>{
     const c=q.result;if(!c)return ok();
     try{if(!cache.has(c.key))fn(c.value);c.continue()}catch(e){no(e)}
    };
    q.onerror=()=>no(q.error)
   })
  }catch(e){console.error(e);sendStatus('無法讀取本機資料庫')}
  for(const a of cache.values())fn(a.game)
 }
 function save(){
  if(S.winner&&S.match&&!processed.has(S.match.id))stage(Match.result(null,true))
 }
 function failure(e){
  try{if(S?.match)stage(Match.result(null,true,e?.message||'操作異常'))}catch{}
 }
 if(remote){window.addEventListener('online',sync);schedule()}
 return {stage,scan,save,failure,journal,report,sync,remote,get status(){return status},
  game:async id=>cache.get(id)?.game??await get('games',id)}
})();
