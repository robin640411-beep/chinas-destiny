"""離線封裝。使用 Python 標準函式庫，從專案根目錄執行。"""
from pathlib import Path
import json,base64,re,zipfile,hashlib
src=Path('destiny/dist')
out=Path('output')
out.mkdir(exist_ok=True)
assets={p.relative_to(src).as_posix():[{'jpg':'image/jpeg','webp':'image/webp','pdf':'application/pdf'}[p.suffix[1:]],base64.b64encode(p.read_bytes()).decode()] for p in (src/'assets').rglob('*') if p.is_file() and not p.name.startswith('.')}
file=out/'中國之命運_AI對戰.html'
css=(src/'style.css').read_text()
html=(src/'index.html').read_text()
init="""
const bundledFiles=%s;
const cache=new Map();
function asset(path){
 if(!cache.has(path)){
  const [mime,raw]=bundledFiles[path],bin=atob(raw);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  cache.set(path,URL.createObjectURL(new Blob([bytes],{type:mime})));
 }
 return cache.get(path)
}
const sheet=document.createElement('style');
sheet.textContent=%s.replace(/url[(](assets[/][^)]+)[)]/g,(_,path)=>'url('+asset(path)+')');
document.head.append(sheet);
"""%(json.dumps(assets,separators=(',',':')),json.dumps(css,ensure_ascii=False))
html=re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',lambda m:'<script>'+init+'</script>',html)
def inline(m):
 code=(src/m[1]).read_text()
 if m[1]=='ui.js':
  code=code.replace('src="assets/cards/\'+id+\'.webp"','src="\'+asset(\'assets/cards/\'+id+\'.webp\')+\'"')
  code=code.replace("url(assets/'+(scoring(id)?'map.jpg);background-position:'","url('+(scoring(id)?asset('assets/map.jpg')+');background-position:'").replace(":'art/'+id+'.webp)')",":asset('assets/art/'+id+'.webp')+')')")
  code=code.replace("let path='assets/rules/p-'+i+'.jpg';","let path=asset('assets/rules/p-'+i+'.jpg');")
  for fn in ['assets/board.webp','assets/aid.pdf','assets/guide.pdf']:
   code=code.replace('"'+fn+'"','"\'+asset(\''+fn+'\')+\'"')
 if m[1]=='strategy.js':
  code=code.replace("assetUrl('assets/guide.pdf')","asset('assets/guide.pdf')")
 # 單檔版由同一份規則程式建立背景模擬，無須連網讀取 Worker。
 core=m[1] in ['cards.js','board.js','engine.js','actions.js','events.js','ai.js','match.js','sim-worker.js']
 return ('<script data-core>' if core else '<script>')+code+'</script>'
html=re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>',inline,html)
file.write_text(html)
# Standalone tutorial edition opens directly in the course. Closing it returns to the same game.
teaching=html.replace('<title>中國之命運 ｜ AI 對戰','<title>中國之命運 ｜ 互動教學').replace('</body></html>', '<script>TableGuide.start()</script></body></html>')
(out/'中國之命運_互動教學.html').write_text(teaching)
print(len(assets),'assets',file.stat().st_size,'bytes')
zipfilePath=out/'中國之命運_AI對戰_原始碼與素材.zip'
with zipfile.ZipFile(zipfilePath, 'w', compression=zipfile.ZIP_DEFLATED,compresslevel=6) as arch:
 for p in sorted(src.rglob('*')):
  if p.is_file() and not p.name.startswith('.'):arch.write(p)
 for p in ['qa/rules-book-test.cjs','qa/diplomat-test.cjs','qa/complete-simulation.cjs','qa/verify-simulation.cjs','qa/test.cjs','qa/tutorial-browser.cjs','qa/walkthrough-browser.cjs','qa/scenarios.js','qa/alert-scenarios.js','qa/report-scenarios.js','qa/pack.py','qa/pieces.png','qa/素材說明.md','qa/操作與判例.md','qa/event-evaluation-test.cjs','qa/ai-events.cjs','qa/coup-vp-test.cjs','qa/ai-test.cjs','qa/ai-scenarios.js','qa/ai-browser.cjs','qa/ai-results.json','qa/watch-browser.cjs','qa/watch-results.json','qa/atlas-browser.cjs','qa/atlas-results.json','qa/alert-browser.cjs','qa/alert-results.json','qa/report-browser.cjs','qa/report-results.json','qa/simulation-browser.cjs','qa/simulation-test.cjs','qa/matches-test.cjs','qa/matches-browser.cjs','qa/對戰資訊.md','qa/expansion-test.cjs','qa/expansion-browser.cjs','qa/fields-test.cjs','qa/fields-browser.cjs','qa/layout-study.cjs','qa/longterm-ai-test.cjs']:
  if Path(p).is_file():arch.write(p)
with zipfile.ZipFile(zipfilePath) as z:
 assert z.testzip() is None
 print(len(z.namelist()),'files verified')
