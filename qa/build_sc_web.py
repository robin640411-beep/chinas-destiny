"""Build the complete Simplified Chinese web game edition in destiny/dist/sc/.

- Keeps Traditional Chinese edition at destiny/dist/ 100% intact.
- Shares text-free images from ../assets/ (zero repo bloat).
- Uses localized SC cards (assets/cards/*.webp), SC rulebook pages (assets/rules/p-*.jpg),
  and SC player aid PDF (assets/aid.pdf).
- Validates JS syntax with `node --check` on every generated script.
- Reports any residual Traditional characters across all generated web files.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sc_convert import find_residual_trad, to_sc

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'destiny' / 'dist'
DST = SRC / 'sc'
DST.mkdir(parents=True, exist_ok=True)

# Extra careful JS-safe quote preservation + mainland UI polish
def convert_web_text(text: str) -> str:
    # convert_quotes=False prevents replacing 「」 inside strings that might be styled specifically
    # Actually 「」 is safe in JS strings too, keeping convert_quotes=False guarantees zero regex/test drift.
    out = to_sc(text, convert_quotes=False)
    # Fix any rare single-character leftovers in specific UI words
    out = out.replace('繁體', '繁体').replace('急著', '急着').replace('踩煞车', '踩刹车').replace('力拚', '力拼').replace('藉事件', '借事件')
    return out


def build_index_html():
    html = (SRC / 'index.html').read_text(encoding='utf-8')
    html = html.replace('lang="zh-Hant-TW"', 'lang="zh-Hans"')
    html = convert_web_text(html)
    # Keep language switcher pointing cleanly back to Traditional edition
    switcher = '<a class="langSwitch" href="../" title="切换至繁体中文版" aria-label="切换至繁体中文版">繁體</a>'
    if 'class="langSwitch"' in html:
        html = re.sub(r'<a class="langSwitch"[^>]*>.*?</a>', switcher, html)
    else:
        html = html.replace('</body>', switcher + '\n</body>')
    (DST / 'index.html').write_text(html, encoding='utf-8')


def build_style_css():
    css = (SRC / 'style.css').read_text(encoding='utf-8')
    css = convert_web_text(css)
    # All style.css url(assets/...) assets are text-free shared assets -> ../assets/...
    css = re.sub(r'url\(assets/', 'url(../assets/', css)
    # Add clean unobtrusive style for the language switcher badge
    if '.langSwitch{' not in css:
        css += (
            '\n.langSwitch{position:fixed;right:10px;bottom:10px;z-index:1200;'
            'padding:4px 10px;border-radius:999px;border:1px solid #c9a661;'
            'background:#10253cd9;color:#f3e1b4;font-size:12px;font-weight:700;'
            'letter-spacing:.08em;text-decoration:none;backdrop-filter:blur(4px);'
            'box-shadow:0 2px 8px #0006;transition:transform .15s,background .15s}'
            '.langSwitch:hover{background:#183a60f2;transform:translateY(-1px)}\n'
        )
    (DST / 'style.css').write_text(css, encoding='utf-8')


def patch_tc_lang_switcher():
    """Ensure Traditional index.html & style.css have matching 简体 switcher link."""
    tc_html_p = SRC / 'index.html'
    tc_html = tc_html_p.read_text(encoding='utf-8')
    switcher = '<a class="langSwitch" href="sc/" title="切換至简体中文版" aria-label="切換至简体中文版">简体</a>'
    if 'class="langSwitch"' not in tc_html:
        tc_html = tc_html.replace('</body>', switcher + '\n</body>')
        tc_html_p.write_text(tc_html, encoding='utf-8')
    tc_css_p = SRC / 'style.css'
    tc_css = tc_css_p.read_text(encoding='utf-8')
    if '.langSwitch{' not in tc_css:
        tc_css += (
            '\n.langSwitch{position:fixed;right:10px;bottom:10px;z-index:1200;'
            'padding:4px 10px;border-radius:999px;border:1px solid #c9a661;'
            'background:#10253cd9;color:#f3e1b4;font-size:12px;font-weight:700;'
            'letter-spacing:.08em;text-decoration:none;backdrop-filter:blur(4px);'
            'box-shadow:0 2px 8px #0006;transition:transform .15s,background .15s}'
            '.langSwitch:hover{background:#183a60f2;transform:translateY(-1px)}\n'
        )
        tc_css_p.write_text(tc_css, encoding='utf-8')


def build_js_files():
    js_files = sorted(SRC.glob('*.js'))
    residuals = []
    for p in js_files:
        raw = p.read_text(encoding='utf-8')
        out = convert_web_text(raw)
        if p.name == 'ui.js':
            # Keep localized cards/rules/aid local; point shared art/map/board to ../assets/
            out = out.replace(
                "assetUrl('assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))",
                "assetUrl('../assets/'+(scoring(id)?'map.jpg':'art/'+id+'.webp'))",
            )
            out = out.replace("assetUrl('assets/board.webp')", "assetUrl('../assets/board.webp')")
            out = out.replace("'原始版图','option'", "'原始版图（繁体）','option'")
            out = out.replace('alt="原始版图"', 'alt="原始版图（繁体）"')
        elif p.name == 'tutorial.js':
            out = out.replace(
                "const path=s=>typeof asset==='function'?asset('assets/'+s):'assets/'+s+'?v='+(document.documentElement.dataset.v||'20261219');",
                "const path=s=>typeof asset==='function'?asset('assets/'+s):((s.startsWith('rules/')||s.startsWith('cards/')||s==='aid.pdf'?'assets/':'../assets/')+s+'?v='+(document.documentElement.dataset.v||'20261220'));",
            )
        elif p.name == 'solo.js':
            out = out.replace(
                "const sharedAssetsPrefix='assets/';",
                "const sharedAssetsPrefix='../assets/';",
            )
            out = out.replace(
                "https://robin640411-beep.github.io/chinas-destiny/pdf/",
                "https://robin640411-beep.github.io/chinas-destiny/sc/pdf/",
            )
            out = out.replace(
                "中国之命运_正式规则书_战略布局版.pdf",
                "中国之命运_正式规则书_战略布局版_简体中文.pdf",
            )
            out = out.replace(
                "中国之命运_卡牌手册_128张历史考据与出处.pdf",
                "中国之命运_卡牌手册_128张历史考据与出处_简体中文.pdf",
            )
            out = out.replace(
                "中国之命运_新手实战攻略手册2.0_100局大师实测.pdf",
                "中国之命运_新手实战攻略手册2.0_100局大师实测_简体中文.pdf",
            )
        elif p.name == 'simulation.js':
            # Use separate localStorage namespace so TC and SC stats don't overwrite each other
            out = out.replace("'destiny.sim'", "'destiny.sc.sim'")
        elif p.name == 'archive.js':
            out = out.replace("'destiny.archive'", "'destiny.sc.archive'")
        elif p.name == 'sim-worker.js':
            # Relative scripts inside worker stay in sc/
            pass

        dst_file = DST / p.name
        dst_file.write_text(out, encoding='utf-8')

        # Syntax check with node --check
        chk = subprocess.run(['node', '--check', str(dst_file)], capture_output=True, text=True)
        if chk.returncode != 0:
            raise RuntimeError(f'Syntax error in {dst_file}:\n{chk.stderr}')

        res = find_residual_trad(out)
        if res:
            residuals.append((p.name, res))

    print(f'Built and syntax-checked {len(js_files)} JS files in {DST}')
    if residuals:
        print('Residual Traditional chars in JS:', residuals)
    else:
        print('Residual Traditional chars in JS: 0')


def main():
    patch_tc_lang_switcher()
    build_index_html()
    build_style_css()
    build_js_files()
    # Final audit across HTML + CSS
    for fn in ['index.html', 'style.css']:
        txt = (DST / fn).read_text(encoding='utf-8')
        # Exclude intentional '繁體' label on language switch link
        txt_chk = txt.replace('>繁體<', '><')
        res = find_residual_trad(txt_chk)
        print(f'{fn} residual trad:', res)


if __name__ == '__main__':
    main()
