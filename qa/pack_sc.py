"""Standalone offline bundler for Simplified Chinese web edition."""
from pathlib import Path
import base64, json, re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'destiny' / 'dist' / 'sc'
SHARED = ROOT / 'destiny' / 'dist' / 'assets'
LOCAL = SRC / 'assets'
OUT = ROOT / 'output'
OUT.mkdir(exist_ok=True)

mime_map = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf'}

# Build single assets dict matching normalized keys
assets = {}
for p in SHARED.rglob('*'):
    if p.is_file() and not p.name.startswith('.'):
        rel = p.relative_to(SHARED).as_posix()
        if rel.startswith('cards/') or rel.startswith('rules/') or rel in ('aid.pdf', 'guide.pdf'):
            continue
        assets['../assets/' + rel] = [mime_map[p.suffix], base64.b64encode(p.read_bytes()).decode()]
for p in LOCAL.rglob('*'):
    if p.is_file() and not p.name.startswith('.'):
        rel = p.relative_to(LOCAL).as_posix()
        assets['assets/' + rel] = [mime_map[p.suffix], base64.b64encode(p.read_bytes()).decode()]

css = (SRC / 'style.css').read_text(encoding='utf-8')
html = (SRC / 'index.html').read_text(encoding='utf-8')
# Remove language switch link inside standalone single-file HTML (no sibling folder offline)
html = re.sub(r'<a class="langSwitch"[^>]*>.*?</a>\s*', '', html)

init = """
const bundledFiles=%s;
const cache=new Map();
function asset(path){
 if(!cache.has(path)){
  const entry=bundledFiles[path]||bundledFiles['../'+path]||bundledFiles[path.replace(/^\\.\\.\\//,'')];
  if(!entry)throw new Error('Missing bundled asset: '+path);
  const [mime,raw]=entry,bin=atob(raw);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  cache.set(path,URL.createObjectURL(new Blob([bytes],{type:mime})));
 }
 return cache.get(path)
}
const sheet=document.createElement('style');
sheet.textContent=%s.replace(/url[(]((?:\\.\\.\\/)?assets[/][^)]+)[)]/g,(_,path)=>'url('+asset(path)+')');
document.head.append(sheet);
""" % (json.dumps(assets, separators=(',', ':')), json.dumps(css, ensure_ascii=False))

html = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">', lambda m: '<script>' + init + '</script>', html)

def inline(m):
    code = (SRC / m[1]).read_text(encoding='utf-8')
    if m[1] == 'ui.js':
        code = code.replace("src=\"'+assetUrl('assets/cards/'+id+'.webp')+'\"", "src=\"'+asset('assets/cards/'+id+'.webp')+'\"")
        code = code.replace("assetUrl('../assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))", "asset('../assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))")
        code = code.replace("assetUrl('../assets/board.webp')", "asset('../assets/board.webp')")
        code = code.replace("assetUrl('assets/aid.pdf')", "asset('assets/aid.pdf')")
        code = code.replace("assetUrl('assets/rules/p-'+i+'.jpg')", "asset('assets/rules/p-'+i+'.jpg')")
    core = m[1] in ['cards.js', 'board.js', 'engine.js', 'actions.js', 'events.js', 'ai.js', 'match.js', 'sim-worker.js']
    return ('<script data-core>' if core else '<script>') + code + '</script>'

html = re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>', inline, html)
out_ai = OUT / '中国之命运_AI对战_简体中文.html'
out_ai.write_text(html, encoding='utf-8')

teaching = html.replace('<title>中国之命运 ｜ AI 对战', '<title>中国之命运 ｜ 互动教学').replace(
    '</body></html>', '<script>TableGuide.start()</script></body></html>'
)
out_tu = OUT / '中国之命运_互动教学_简体中文.html'
out_tu.write_text(teaching, encoding='utf-8')
print(f'Bundled {len(assets)} assets:')
print(' ', out_ai, out_ai.stat().st_size, 'bytes')
print(' ', out_tu, out_tu.stat().st_size, 'bytes')
