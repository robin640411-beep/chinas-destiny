"""《中国之命运：1927–1949》卡牌手册 PDF 生成器。

从 qa/卡牌手册资料.json 与 destiny/dist/assets/cards/*.webp 产生
A4 直式典藏版《中国之命运_卡牌手册_128张历史考据与出处.pdf》。
"""
from __future__ import annotations

import json
import math
import re
from io import BytesIO
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / 'qa' / '卡牌手冊資料_SC.json'
CARDS_IMG_DIR = ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'cards'
OUT_DIR = ROOT / 'output' / 'pdf'
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT_PDF = OUT_DIR / '中国之命运_卡牌手册_128张历史考据与出处_简体中文.pdf'

# Register macOS system CJK fonts matching qa/战略布局规则书.py
for nm, file, ix in [
    ('m', 'STHeiti Medium.ttc', 1),
    ('r', 'STHeiti Light.ttc', 1),
    ('s', 'Supplemental/Songti.ttc', 1),
]:
    fm.registerFont(TTFont(nm, '/System/Library/Fonts/' + file, subfontIndex=ix))

# Palette matching 《中国之命运：1927–1949 正式规则书·战略布局版》
NAVY = '103056'
DEEP_NAVY = '0D213D'
CRIMSON = '9B1E24'
BLUE = '1357A0'
RED = 'B41F24'
GOLD = 'B88F3D'
LIGHT_GOLD = 'ECCA78'
INK = '211E19'
TAN = '695B42'
MUTED = '5B5346'
WHITE = 'FFF9E9'
PAPER = 'FBF9F4'
IVORY = 'FBF6E6'
RULE_LINE = 'D4C4A0'

# Faction color schemes: (header_bg, border, light_tint, badge_bg)
COL_THEME = {
    'B': (BLUE, '7EA2C9', 'EFF5FC', '0E427A'),
    'R': (RED, 'CF8A8C', 'FCEFEF', '8A161A'),
    'Y': ('8B6510', 'C9AF6B', 'FBF4DF', '684A0A'),
    'W': ('4A5563', 'A3ACB8', 'F1F3F6', '343C47'),
    'S': ('0C595B', '76A9A8', 'EAF4F3', '094042'),
    'D': ('4D3270', 'A38EC0', 'F3EFF8', '382254'),
}
COL_LABEL = {
    'B': '蓝方·国军',
    'R': '红方·中共',
    'Y': '黄方·日军',
    'W': '白方·中立／军阀',
    'S': '战区计分',
    'D': '美苏外交',
}

PAGE_W = 210.0
PAGE_H = 297.0
MARGIN_X = 14.0
CONTENT_W = PAGE_W - MARGIN_X * 2  # 182 mm

# Glyph normalization for STHeiti / Songti completeness
CHAR_FIX = {
    '·': '·',
    '→': '→',
    '〜': '～',
    '\u200b': '',
    '\ufeff': '',
}

def norm_text(s: str) -> str:
    if not s:
        return ''
    for a, b in CHAR_FIX.items():
        s = s.replace(a, b)
    return s

def hx(c: str) -> HexColor:
    return HexColor('#' + c)

def check_glyphs(t: str, f: str, page_num: int):
    face = fm.getFont(f).face
    miss = [ch for ch in set(t) if ch not in ('\n', '\t') and not face.charToGlyph.get(ord(ch))]
    if miss:
        raise ValueError(f'Missing glyphs on page {page_num} font {f}: {miss} in {t[:40]!r}')

# Drawing primitives (top-down mm coordinate system, like rulebook generator)
class Builder:
    def __init__(self, out_path: Path):
        self.out_path = out_path
        self.c = canvas.Canvas(str(out_path), pagesize=(PAGE_W * mm, PAGE_H * mm), pageCompression=1)
        self.c.setTitle('中国之命运 1927–1949｜卡牌手册（全 128 张历史考据与出处）')
        self.c.setAuthor('中国之命运 战略布局版编辑组')
        self.c.setSubject('全 128 张卡牌历史背景、文献出处、连动取消链与设计导览')
        self.page_num = 0
        self.total_pages = 0
        self.img_cache: dict[tuple[str, int], ImageReader] = {}
        self.warnings: list[str] = []

    def get_card_img(self, cid: str, max_px: int = 420) -> ImageReader:
        key = (cid, max_px)
        if key not in self.img_cache:
            p = CARDS_IMG_DIR / f'{cid}.webp'
            im = Image.open(p).convert('RGB')
            w, h = im.size
            scale = min(1.0, max_px / float(max(w, h)))
            if scale < 1.0:
                im = im.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)
            buf = BytesIO()
            im.save(buf, format='JPEG', quality=88, optimize=True)
            buf.seek(0)
            self.img_cache[key] = ImageReader(buf)
        return self.img_cache[key]

    def begin_page(self, page_num: int):
        self.page_num = page_num
        self.c.saveState()
        self.c.scale(mm, mm)

    def end_page(self):
        self.c.restoreState()
        self.c.showPage()

    def bookmark(self, title: str, key: str, level: int = 0):
        self.c.bookmarkPage(key)
        self.c.addOutlineEntry(title, key, level=level, closed=(level > 0))

    def rect(self, x, y, w, h, fill=None, stroke=None, rad=0.0, lw=0.32, cut=0.0, alpha=1.0):
        c = self.c
        c.saveState()
        if alpha < 1.0:
            c.setFillAlpha(alpha)
            c.setStrokeAlpha(alpha)
        if fill:
            c.setFillColor(hx(fill))
        if stroke:
            c.setStrokeColor(hx(stroke))
            c.setLineWidth(lw)
        if cut > 0:
            p = c.beginPath()
            p.moveTo(x + cut, PAGE_H - y)
            for u, v in [
                (x + w - cut, y), (x + w, y + cut),
                (x + w, y + h - cut), (x + w - cut, y + h),
                (x + cut, y + h), (x, y + h - cut),
                (x, y + cut),
            ]:
                p.lineTo(u, PAGE_H - v)
            p.close()
            c.drawPath(p, fill=int(bool(fill)), stroke=int(bool(stroke)))
        elif rad > 0:
            c.roundRect(x, PAGE_H - y - h, w, h, rad, fill=int(bool(fill)), stroke=int(bool(stroke)))
        else:
            c.rect(x, PAGE_H - y - h, w, h, fill=int(bool(fill)), stroke=int(bool(stroke)))
        c.restoreState()

    def line(self, x1, y1, x2, y2, clr=GOLD, lw=0.25, dash=None):
        c = self.c
        c.saveState()
        c.setStrokeColor(hx(clr))
        c.setLineWidth(lw)
        if dash:
            c.setDash(dash)
        c.line(x1, PAGE_H - y1, x2, PAGE_H - y2)
        c.restoreState()

    def circle(self, cx, cy, r, fill=None, stroke=None, lw=0.3):
        c = self.c
        c.saveState()
        if fill:
            c.setFillColor(hx(fill))
        if stroke:
            c.setStrokeColor(hx(stroke))
            c.setLineWidth(lw)
        c.circle(cx, PAGE_H - cy, r, fill=int(bool(fill)), stroke=int(bool(stroke)))
        c.restoreState()

    def arrow(self, x1, y1, x2, y2, clr=NAVY, lw=0.38, head=1.8, bi=False):
        self.line(x1, y1, x2, y2, clr=clr, lw=lw)
        ang = math.atan2(y2 - y1, x2 - x1)
        def tip(tx, ty, a):
            p = self.c.beginPath()
            p.moveTo(tx, PAGE_H - ty)
            for off in (2.6, -2.6):
                p.lineTo(tx + head * math.cos(a + off), PAGE_H - (ty + head * math.sin(a + off)))
            p.close()
            self.c.saveState()
            self.c.setFillColor(hx(clr))
            self.c.drawPath(p, fill=1, stroke=0)
            self.c.restoreState()
        tip(x2, y2, ang)
        if bi:
            tip(x1, y1, ang + math.pi)

    def wid(self, t: str, z: float, f: str = 'r') -> float:
        return fm.stringWidth(norm_text(t), f, z)

    def put(self, x, y, t, z=3.0, f='r', clr=INK, align='left', maxw=None, tracking=0.0):
        t = norm_text(str(t))
        if not t:
            return 0.0
        check_glyphs(t, f, self.page_num)
        w = self.wid(t, z, f) + tracking * max(0, len(t) - 1)
        if maxw and w > maxw + 0.08:
            self.warnings.append(f'WIDE p{self.page_num} +{w-maxw:.2f}mm y={y:.1f}: {t[:32]}')
        if align == 'center':
            x -= w / 2.0
        elif align == 'right':
            x -= w
        self.c.setFillColor(hx(clr))
        o = self.c.beginText(x, PAGE_H - y - z * 0.846)
        o.setFont(f, z)
        if tracking:
            o.setCharSpace(tracking)
        o.textOut(t)
        if tracking:
            o.setCharSpace(0)
        self.c.drawText(o)
        return w

    def wrap(self, t: str, maxw: float, z: float, f: str = 'r') -> list[str]:
        t = norm_text(t)
        tokens = re.findall(r'[0-9a-zA-Z±≥≤＋+−×/·\-]+(?:[.:/～\-][0-9a-zA-Z]+)*|.', t)
        lines: list[str] = []
        cur: list[str] = []
        lw = 0.0
        no_start = set('），。、；！）》」】〉？：’”）]')
        no_end = set('（《「【〈〔‘“([')
        for tok in tokens:
            if tok == '\n':
                lines.append(''.join(cur).rstrip())
                cur = []
                lw = 0.0
                continue
            tw = self.wid(tok, z, f)
            if cur and lw + tw > maxw + 0.02:
                if tok != ' ':
                    tail: list[str] = []
                    while len(cur) > 1 and (cur[-1] in no_end or tok in no_start):
                        if cur[-1] not in no_end and len(tail) >= 1:
                            break
                        tail.insert(0, cur.pop())
                        if tail[0] in no_end:
                            break
                    while cur and cur[-1] == ' ':
                        cur.pop()
                    lines.append(''.join(cur))
                    cur = tail
                    lw = sum(self.wid(q, z, f) for q in cur)
                else:
                    lines.append(''.join(cur).rstrip())
                    cur = []
                    lw = 0.0
                    continue
            if tok == ' ' and not cur:
                continue
            cur.append(tok)
            lw += tw
        if cur:
            lines.append(''.join(cur).rstrip())
        return lines

    def para(self, x, y, w, t, z=2.7, lh=3.85, f='r', clr=INK, max_lines=None, label=None, label_f='m', label_clr=NAVY, gap_after_label=1.2) -> float:
        """Draw optional inline bold label + wrapped text; returns bottom y."""
        t = norm_text(t)
        if not label:
            lines = self.wrap(t, w, z, f)
            if max_lines and len(lines) > max_lines:
                self.warnings.append(f'LINES p{self.page_num} {len(lines)}>{max_lines}: {t[:28]}')
            for ln in lines:
                self.put(x, y, ln, z, f, clr)
                y += lh
            return y
        # First line shares space with label
        lw = self.wid(label, z, label_f) + gap_after_label
        self.put(x, y, label, z, label_f, label_clr)
        # Estimate first line capacity
        first_w = max(10.0, w - lw)
        # Greedy take prefix for line 1
        tokens = re.findall(r'[0-9a-zA-Z±≥≤＋+−×/·\-]+(?:[.:/～\-][0-9a-zA-Z]+)*|.', t)
        no_start = set('），。、；！）》」】〉？：’”）]')
        no_end = set('（《「【〈〔‘“([')
        l1: list[str] = []
        cw = 0.0
        idx = 0
        while idx < len(tokens):
            tok = tokens[idx]
            tw = self.wid(tok, z, f)
            if l1 and cw + tw > first_w + 0.02:
                # avoid orphan opening punct at end of l1
                while len(l1) > 1 and l1[-1] in no_end:
                    l1.pop()
                    idx -= 1
                while len(l1) > 1 and tok in no_start:
                    # pull one back if safe? better just let wrap handle if tiny
                    break
                break
            if tok == ' ' and not l1:
                idx += 1
                continue
            l1.append(tok)
            cw += tw
            idx += 1
        self.put(x + lw, y, ''.join(l1).rstrip(), z, f, clr)
        y += lh
        rest = ''.join(tokens[idx:]).lstrip()
        if rest:
            rlines = self.wrap(rest, w, z, f)
            total_lines = 1 + len(rlines)
            if max_lines and total_lines > max_lines:
                self.warnings.append(f'LINES p{self.page_num} {label} {total_lines}>{max_lines}: {t[:28]}')
            for ln in rlines:
                self.put(x, y, ln, z, f, clr)
                y += lh
        return y

    def draw_card_image(self, cid: str, x, y, w, h, shadow=True, border_clr=GOLD, border_lw=0.28, max_px=420):
        if shadow:
            self.rect(x + 0.75, y + 0.85, w, h, fill='D8D1C2', stroke=None, rad=1.1, alpha=0.65)
        img = self.get_card_img(cid, max_px=max_px)
        self.c.saveState()
        p = self.c.beginPath()
        p.roundRect(x, PAGE_H - y - h, w, h, 1.0)
        self.c.clipPath(p, stroke=0, fill=0)
        self.c.drawImage(img, x, PAGE_H - y - h, width=w, height=h, preserveAspectRatio=True, anchor='c')
        self.c.restoreState()
        if border_clr:
            self.rect(x, y, w, h, fill=None, stroke=border_clr, rad=1.0, lw=border_lw)

    def draw_page_chrome(self, chapter_title: str):
        # Warm paper background
        self.rect(0, 0, PAGE_W, PAGE_H, fill=PAPER)
        # Double archival outer border
        self.rect(8.0, 8.0, PAGE_W - 16.0, PAGE_H - 16.0, fill=None, stroke=GOLD, lw=0.35)
        self.rect(9.2, 9.2, PAGE_W - 18.4, PAGE_H - 18.4, fill=None, stroke='D8C8A4', lw=0.18)
        # Running header
        self.put(MARGIN_X, 12.2, '《中国之命运：1927–1949》卡牌手册', 2.6, 's', NAVY, tracking=0.08)
        self.put(PAGE_W - MARGIN_X, 12.2, chapter_title, 2.55, 'm', TAN, align='right')
        self.line(MARGIN_X, 16.7, PAGE_W - MARGIN_X, 16.7, GOLD, 0.32)
        # Tiny corner diamond accents
        for cx in (MARGIN_X, PAGE_W - MARGIN_X):
            self.circle(cx, 16.7, 0.45, fill=GOLD)
        # Running footer
        self.line(MARGIN_X, 279.0, PAGE_W - MARGIN_X, 279.0, RULE_LINE, 0.25)
        self.put(MARGIN_X, 281.2, '战略布局版 · 历史考据与文献出处', 2.35, 'r', MUTED)
        self.put(PAGE_W / 2, 281.0, f'—  {self.page_num} / {self.total_pages}  —', 2.55, 'm', NAVY, align='center')
        self.put(PAGE_W - MARGIN_X, 281.2, '全 128 张完整收录', 2.35, 'r', MUTED, align='right')

    def section_bar(self, x, y, w, text, bg=NAVY, h=7.4, z=3.45):
        self.rect(x, y, w, h, fill=bg, stroke=LIGHT_GOLD, lw=0.38, cut=1.6)
        self.put(x + 3.6, y + (h - z) * 0.45, text, z, 's', WHITE, tracking=0.1)

    def badge(self, x_right, y, text, bg, fg=WHITE, z=2.15, h=4.4, pad_x=1.8, stroke=None):
        tw = self.wid(text, z, 'm')
        bw = tw + pad_x * 2
        x = x_right - bw
        self.rect(x, y, bw, h, fill=bg, stroke=stroke, rad=0.9, lw=0.22)
        self.put(x + bw / 2, y + (h - z) * 0.46, text, z, 'm', fg, align='center')
        return x - 1.15  # next right edge

    def draw_card_entry(self, card: dict, x: float, y: float, w: float = CONTENT_W, h: float = 59.8):
        col = card['col']
        hdr_bg, bdr, tint, bdg_bg = COL_THEME[col]
        cid = card['id']
        # Outer archival card box
        self.rect(x, y, w, h, fill='FFFDFA', stroke=bdr, rad=1.4, lw=0.34)
        # Left color spine
        self.rect(x, y + 1.0, 1.35, h - 2.0, fill=hdr_bg, rad=0.4)

        # Card image on left (600x835 ratio => 37.5 x 52.19 mm)
        iw = 37.5
        ih = iw * (835.0 / 600.0)
        ix = x + 3.3
        iy = y + (h - ih) / 2.0
        self.draw_card_image(cid, ix, iy, iw, ih, shadow=True, border_clr=GOLD, border_lw=0.28, max_px=430)

        # Right content column
        rx = x + 43.3
        rw = w - 45.8

        # Header strip
        hh = 8.4
        self.rect(rx, y + 2.2, rw, hh, fill=hdr_bg, stroke=None, rad=1.0)
        # Card ID chip
        self.rect(rx + 1.5, y + 3.6, 11.4, 5.6, fill=WHITE, stroke=LIGHT_GOLD, rad=0.8, lw=0.22)
        self.put(rx + 7.2, y + 4.85, cid, 2.85, 'm', hdr_bg, align='center')

        # Badges on right of header strip
        br = rx + rw - 1.6
        by = y + 4.2
        if card.get('expansion'):
            br = self.badge(br, by, '扩充', LIGHT_GOLD, DEEP_NAVY, z=2.05, h=4.35, pad_x=1.55)
        if card.get('once'):
            br = self.badge(br, by, '* 移出', '231F1B', LIGHT_GOLD, z=2.05, h=4.35, pad_x=1.55)
        if card.get('stay'):
            br = self.badge(br, by, '驻场', WHITE, hdr_bg, z=2.05, h=4.35, pad_x=1.55)
        if col == 'S':
            op_txt = '计分'
        elif col == 'D':
            op_txt = '外交 4 OP'
        else:
            op_txt = f"{card['ops']} OP"
        br = self.badge(br, by, op_txt, bdg_bg, WHITE, z=2.1, h=4.35, pad_x=1.7, stroke=LIGHT_GOLD)

        # Card Name
        name = norm_text(card['name'])
        name_maxw = br - (rx + 14.3) - 1.2
        nz = 3.55
        while nz > 2.65 and self.wid(name, nz, 's') > name_maxw:
            nz -= 0.12
        self.put(rx + 14.5, y + 2.2 + (hh - nz) * 0.44, name, nz, 's', WHITE, maxw=name_maxw, tracking=0.04)

        # Metadata row: 时间 / 人物 / 地点
        my = y + 12.1
        self.put(rx, my, '时间', 2.28, 'm', hdr_bg)
        time_str = norm_text(card['time'])
        tz = 2.28
        max_time_w = 46.0
        while tz > 1.92 and self.wid(time_str, tz, 'r') > max_time_w:
            tz -= 0.08
        tw_time = self.put(rx + 5.7, my + (2.28 - tz) * 0.4, time_str, tz, 'r', INK, maxw=max_time_w + 0.5)
        x_ppl = rx + 5.7 + tw_time + 3.0
        self.line(x_ppl - 1.5, my + 0.1, x_ppl - 1.5, my + 2.6, RULE_LINE, 0.2)
        self.put(x_ppl, my, '人物', 2.28, 'm', hdr_bg)
        ppl_str = norm_text(card['people'])
        ppl_maxw = max(20.0, rx + rw - (x_ppl + 5.7))
        pz = 2.25
        while pz > 1.88 and self.wid(ppl_str, pz, 'r') > ppl_maxw:
            pz -= 0.08
        self.put(x_ppl + 5.7, my + (2.25 - pz) * 0.4, ppl_str, pz, 'r', INK, maxw=ppl_maxw + 0.5)

        my2 = my + 3.7
        self.put(rx, my2, '地点', 2.28, 'm', hdr_bg)
        self.put(rx + 5.7, my2, card['places'], 2.25, 'r', MUTED, maxw=rw - 5.7)
        self.line(rx, my2 + 3.4, rx + rw, my2 + 3.4, RULE_LINE, 0.22)

        # History narrative body (auto-fit font slightly if text runs long)
        hy = my2 + 4.9
        hist_text = norm_text(card['history'])
        src_h = 4.6
        des_h = 9.0
        box_bottom = y + h - 2.3
        src_y = box_bottom - src_h - des_h - 1.3
        max_hist_h = src_y - hy - 0.8

        hz, hlh = 2.66, 3.88
        hlines = self.wrap(hist_text, rw - 0.4, hz, 'r')
        while (len(hlines) + 0.15) * hlh > max_hist_h + 0.8 and hz > 2.18:
            hz -= 0.08
            hlh -= 0.13
            hlines = self.wrap(hist_text, rw - 0.4, hz, 'r')

        end_hy = self.para(rx, hy, rw, hist_text, z=hz, lh=hlh, f='r', clr=INK,
                           label='历史事件', label_f='m', label_clr=hdr_bg, gap_after_label=1.5)
        if end_hy > src_y + 0.35:
            self.warnings.append(f'HIST_CROWD {cid} p{self.page_num}: {end_hy - src_y:.2f}mm')

        # Bottom tinted info strip for 文献出处 & 机制设计
        strip_y = y + h - 15.6
        strip_h = 13.4
        self.rect(rx, strip_y, rw, strip_h, fill=tint, stroke=bdr, rad=0.85, lw=0.2)
        sy = strip_y + 1.35
        self.put(rx + 1.6, sy, '文献出处', 2.18, 'm', TAN)
        src_txt = norm_text(card['sources'])
        sz = 2.18
        while sz > 1.88 and self.wid(src_txt, sz, 'r') > rw - 13.5:
            sz -= 0.06
        self.put(rx + 11.9, sy + (2.18 - sz) * 0.4, src_txt, sz, 'r', TAN, maxw=rw - 13.2)

        self.line(rx + 1.6, strip_y + 4.9, rx + rw - 1.6, strip_y + 4.9, bdr, 0.16)

        dy = strip_y + 6.0
        des_txt = norm_text(card['design'])
        dz, dlh = 2.22, 3.2
        test_lines = self.wrap('机制设计  ' + des_txt, rw - 3.2, dz, 'r')
        if len(test_lines) > 2:
            dz, dlh = 2.08, 2.95
        end_dy = self.para(rx + 1.6, dy, rw - 3.2, des_txt, z=dz, lh=dlh, f='r', clr=INK,
                           label='机制设计', label_f='m', label_clr=hdr_bg, gap_after_label=1.4)
        if end_dy > strip_y + strip_h + 0.25:
            self.warnings.append(f'DES_CROWD {cid} p{self.page_num}: {end_dy - (strip_y + strip_h):.2f}mm')


def render_cover(b: Builder):
    b.begin_page(1)
    b.bookmark('封面', 'cover', level=0)
    # Full archival navy background
    b.rect(0, 0, PAGE_W, PAGE_H, fill=DEEP_NAVY)
    # Subtle warm panel inset
    b.rect(9.0, 9.0, PAGE_W - 18.0, PAGE_H - 18.0, fill=NAVY, stroke=LIGHT_GOLD, lw=0.65)
    b.rect(11.6, 11.6, PAGE_W - 23.2, PAGE_H - 23.2, fill=None, stroke=GOLD, lw=0.28)
    # Corner L-ornaments
    for cx, dx in [(14.5, 1), (PAGE_W - 14.5, -1)]:
        for cy, dy in [(14.5, 1), (PAGE_H - 14.5, -1)]:
            b.line(cx, cy, cx + 8 * dx, cy, LIGHT_GOLD, 0.55)
            b.line(cx, cy, cx, cy + 8 * dy, LIGHT_GOLD, 0.55)
            b.circle(cx, cy, 0.7, fill=LIGHT_GOLD)

    # Top crimson emblem ribbon
    b.rect(58.0, 26.5, 94.0, 8.6, fill=CRIMSON, stroke=LIGHT_GOLD, lw=0.45, cut=2.0)
    b.put(PAGE_W / 2, 28.9, '战 略 布 局 版  ·  典 藏 资 料 集', 3.0, 'm', WHITE, align='center', tracking=0.28)

    # Main Title
    b.put(PAGE_W / 2, 46.0, '中国之命运', 14.5, 's', WHITE, align='center', tracking=0.9)
    b.line(44.0, 66.5, PAGE_W - 44.0, 66.5, LIGHT_GOLD, 0.45)
    b.put(PAGE_W / 2, 69.5, '1 9 2 7  —  1 9 4 9', 4.6, 'm', LIGHT_GOLD, align='center', tracking=0.55)
    b.line(44.0, 77.8, PAGE_W - 44.0, 77.8, LIGHT_GOLD, 0.45)

    # Handbook Title
    b.put(PAGE_W / 2, 87.5, '卡 牌 手 册', 11.2, 's', LIGHT_GOLD, align='center', tracking=1.1)
    b.put(PAGE_W / 2, 105.0, '全 128 张历史事件 · 背景考据 · 文献出处与机制导览', 3.6, 'r', 'EFE7D2', align='center', tracking=0.14)

    # Archival paper showcase tray for 4 iconic cards
    b.rect(20.0, 120.5, PAGE_W - 40.0, 88.0, fill='143A66', stroke=GOLD, lw=0.42, rad=2.0)
    b.rect(22.2, 122.7, PAGE_W - 44.4, 83.6, fill=None, stroke='365A85', lw=0.22, rad=1.4)
    showcase = [
        ('C00', 29.5, 130.5, -5.5),
        ('E19', 68.0, 127.0, -1.8),
        ('M01', 107.0, 127.0, 1.8),
        ('L32', 145.5, 130.5, 5.5),
    ]
    cw = 34.5
    ch = cw * (835.0 / 600.0)
    for cid, sx, sy, ang in showcase:
        c = b.c
        c.saveState()
        cx = sx + cw / 2
        cy = PAGE_H - (sy + ch / 2)
        c.translate(cx, cy)
        c.rotate(ang)
        # shadow
        c.setFillColor(hx('071426'))
        c.setFillAlpha(0.55)
        c.roundRect(-cw / 2 + 1.0, -ch / 2 - 1.2, cw, ch, 1.0, fill=1, stroke=0)
        c.setFillAlpha(1.0)
        # clip & image
        p = c.beginPath()
        p.roundRect(-cw / 2, -ch / 2, cw, ch, 1.0)
        c.clipPath(p, stroke=0, fill=0)
        img = b.get_card_img(cid, max_px=520)
        c.drawImage(img, -cw / 2, -ch / 2, width=cw, height=ch, preserveAspectRatio=True, anchor='c')
        c.restoreState()
        c.saveState()
        c.translate(cx, cy)
        c.rotate(ang)
        c.setStrokeColor(hx(LIGHT_GOLD))
        c.setLineWidth(0.42)
        c.roundRect(-cw / 2, -ch / 2, cw, ch, 1.0, fill=0, stroke=1)
        c.restoreState()

    captions = [
        (46.7, 'C00 · 美苏外交牌'),
        (85.2, 'E19 · 二万五千里长征'),
        (124.2, 'M01 · 卢沟桥事变'),
        (162.7, 'L32 · 辽沈战役'),
    ]
    for cx, cap in captions:
        b.put(cx, 198.2, cap, 2.35, 'm', LIGHT_GOLD, align='center')

    # Key statistics strip
    stats = [
        ('128', '张完整收录卡牌', '1 外交 + 38 前期 + 41 中期 + 48 后期'),
        ('22 年', '风云历史跨度', '1927 清党北伐 至 1949 渡江建政'),
        ('4 大', '战略核心战区', '东北 · 华北 · 华东 · 华中（39 地点）'),
        ('13 份', '核心参考史料', '通史 · 军史 · 民国史稿 · 经典设计'),
    ]
    sw = 40.5
    gap = 2.4
    sx0 = (PAGE_W - (sw * 4 + gap * 3)) / 2
    for i, (num, lbl, sub) in enumerate(stats):
        bx = sx0 + i * (sw + gap)
        b.rect(bx, 219.5, sw, 24.5, fill='0B1C33', stroke=GOLD, lw=0.32, rad=1.4)
        b.put(bx + sw / 2, 222.8, num, 6.2, 's', LIGHT_GOLD, align='center')
        b.put(bx + sw / 2, 231.6, lbl, 2.6, 'm', WHITE, align='center')
        b.put(bx + sw / 2, 236.7, sub, 1.85, 'r', 'C7D3E3', align='center')

    # Editorial statement
    b.line(30.0, 255.0, PAGE_W - 30.0, 255.0, GOLD, 0.28)
    b.put(PAGE_W / 2, 259.5, '本书汇整游戏内全部 128 张卡牌之历史背景、关键人物、地理战区、文献出处与机制设计，', 2.75, 'r', 'E6DEC8', align='center')
    b.put(PAGE_W / 2, 264.8, '并附「连动取消链与台湾三部曲」及「战略布局版 8 张扩充卡对照表」，供玩家与史料研究者参阅。', 2.75, 'r', 'E6DEC8', align='center')
    b.put(PAGE_W / 2, 274.2, 'EDITION  2026  ·  BALANCED RULEBOOK COMPANION  ·  CHINA’S DESTINY 1927–1949', 2.15, 'm', GOLD, align='center', tracking=0.12)
    b.end_page()


def render_toc(b: Builder, toc_items: list[tuple[str, str, int, str]]):
    b.begin_page(2)
    b.bookmark('目录、体例与参考文献', 'toc', level=0)
    b.draw_page_chrome('目录、体例图例与核心参考文献')

    # Left column: TOC (width 94) + Legend
    b.section_bar(MARGIN_X, 21.5, 92.0, '目　录', bg=NAVY)
    ty = 32.5
    for title, sub, pnum, accent in toc_items:
        b.rect(MARGIN_X, ty, 1.4, 8.8, fill=accent, rad=0.3)
        b.put(MARGIN_X + 3.4, ty + 0.8, title, 3.05, 's', INK)
        b.put(MARGIN_X + 3.4, ty + 5.0, sub, 2.15, 'r', MUTED)
        # dot leader
        tw_r = b.wid(f'P. {pnum}', 2.8, 'm')
        b.put(MARGIN_X + 91.2, ty + 2.5, f'P. {pnum}', 2.8, 'm', accent, align='right')
        b.line(MARGIN_X + 3.4, ty + 9.6, MARGIN_X + 91.2, ty + 9.6, 'E3D9C4', 0.16)
        ty += 11.4

    # Legend box below TOC
    ly = ty + 4.5
    b.section_bar(MARGIN_X, ly, 92.0, '阵 营 与 标 签 图 例', bg=CRIMSON)
    legend_rows = [
        ('B', '蓝方·国军', '国民政府、国军主力及美援体系事件。'),
        ('R', '红方·中共', '苏区、八路军、新四军与解放军事件。'),
        ('Y', '黄方·日军', '关东军、华北/华中派遣军与抗战冲击。'),
        ('W', '白方·中立／军阀', '跨阵营博弈、地方军阀与政治转折。'),
        ('S', '战区计分牌', '前期与后期各 4 张，结算时依控区计分。'),
        ('D', '美苏外交牌', 'C00 唯一外交筹码，可免触事件抢先机。'),
    ]
    ry = ly + 10.6
    for code, name, desc in legend_rows:
        bg, bdr, tint, _ = COL_THEME[code]
        b.rect(MARGIN_X, ry, 23.5, 6.2, fill=bg, rad=0.8)
        b.put(MARGIN_X + 11.75, ry + 1.9, name, 2.22, 'm', WHITE, align='center')
        b.put(MARGIN_X + 26.0, ry + 1.9, desc, 2.22, 'r', INK, maxw=66.0)
        ry += 7.8

    # Badge legend
    ry += 2.2
    b.rect(MARGIN_X, ry, 92.0, 29.0, fill=IVORY, stroke=GOLD, lw=0.28, rad=1.2)
    b.put(MARGIN_X + 3.2, ry + 2.5, '卡 面 与 手 册 标 签 说 明', 2.55, 'm', NAVY)
    badge_notes = [
        ('3 OP', BLUE, WHITE, '该卡作为行动点数使用时之基础 OP 值。'),
        ('驻场', WHITE, NAVY, '事件效果持续停留场上，直到满足取消条件。'),
        ('* 移出', '231F1B', LIGHT_GOLD, '作为事件触发后，本局永久移出游戏不再洗回。'),
        ('扩充', LIGHT_GOLD, DEEP_NAVY, '战略布局版新增之 8 张平衡扩充卡牌。'),
    ]
    by = ry + 8.0
    for txt, bg, fg, note in badge_notes:
        b.rect(MARGIN_X + 3.2, by, 13.0, 4.3, fill=bg, stroke=GOLD if bg == WHITE else None, rad=0.8, lw=0.2)
        b.put(MARGIN_X + 9.7, by + 1.0, txt, 2.0, 'm', fg, align='center')
        b.put(MARGIN_X + 18.2, by + 0.9, note, 2.15, 'r', INK, maxw=71.0)
        by += 5.2

    # Right column: Reading guide + Full Bibliography
    rx = MARGIN_X + 97.0
    rw = CONTENT_W - 97.0  # 85 mm
    b.section_bar(rx, 21.5, rw, '编 辑 体 例', bg=NAVY)
    b.rect(rx, 31.8, rw, 39.5, fill=IVORY, stroke=GOLD, lw=0.28, rad=1.2)
    guide_items = [
        ('时间·人物·地点', '标注事件主要发生年月、关键参与者与对应图板编号（01–39），方便边玩边对照地图。'),
        ('历史事件', '以中立史学视角摘述背景、经过与战略意义，兼顾国民政府与中国共产党双方行动。'),
        ('文献出处', '对应本专案收录之核心史料与设计档，区分通史、军史、民国史稿与系统原典。'),
        ('机制设计', '说明卡牌如何转译为 OP、驻场、取消链、战场（★）及最新平衡修订后之效果。'),
    ]
    gy = 34.4
    for lbl, desc in guide_items:
        b.put(rx + 3.0, gy, f'◆ {lbl}', 2.35, 'm', CRIMSON)
        gy = b.para(rx + 3.0, gy + 3.3, rw - 6.0, desc, z=2.12, lh=3.05, clr=INK) + 1.4

    # Bibliography
    by0 = 76.0
    b.section_bar(rx, by0, rw, '核 心 参 考 文 献', bg=DEEP_NAVY)
    b.rect(rx, by0 + 9.8, rw, 187.5, fill='FFFDFA', stroke=RULE_LINE, lw=0.3, rad=1.2)
    bib_groups = [
        ('一、通史与中华民国史', [
            '徐中约《中国近代史：1600–2000 中国的奋斗》',
            '《中华民国史稿》（精校版）— 政军、会战与战后接收史料',
        ]),
        ('二、中国人民解放军军史与战史', [
            '《中国人民解放军军史》第 1 卷（1927 年 8 月–1937 年 7 月）',
            '《中国人民解放军军史》第 3 卷（1945 年 9 月–1949 年 9 月）',
            '《中国人民解放军全国解放战争史》第 1–5 卷',
            '《中国人民解放军全史》第 5 卷：全国解放战争时期',
            '《中国人民解放军全史》第 9、10 卷：组织沿革与领导名录',
        ]),
        ('三、一手文献与专题补充', [
            '毛泽东《目前形势和我们的任务》（十大军事原则）',
            '专案整理《中国之命运_卡牌设计总表》与规则书修订记录',
            '专案《来源与链接总览》（NotebookLM 史料与对话备份）',
        ]),
        ('四、战棋机制与卡片驱动原典', [
            'GMT Games《Twilight Struggle: 20th Anniversary Hall of Fame Edition》官方规则书、背景手册与帮助卡（2026）',
            '《For the People》（2024 Web 版规则书）',
            '《MARIA》桌游规则书（bgg50017）',
        ]),
    ]
    cy = by0 + 13.0
    for grp, items in bib_groups:
        b.put(rx + 3.0, cy, grp, 2.48, 'm', NAVY)
        b.line(rx + 3.0, cy + 3.8, rx + rw - 3.0, cy + 3.8, GOLD, 0.2)
        cy += 5.4
        for it in items:
            b.put(rx + 3.2, cy, '•', 2.25, 'm', CRIMSON)
            cy = b.para(rx + 6.2, cy, rw - 9.2, it, z=2.22, lh=3.28, clr=INK) + 2.0
        cy += 2.6

    # Balance note strip at bottom left
    b.rect(MARGIN_X, 241.5, 92.0, 31.8, fill='EFF5FC', stroke=BLUE, lw=0.28, rad=1.2)
    b.rect(MARGIN_X, 242.5, 1.35, 29.8, fill=BLUE, rad=0.3)
    b.put(MARGIN_X + 3.8, 244.5, '最新平衡修订与版本说明', 2.6, 'm', BLUE)
    b.para(MARGIN_X + 3.8, 249.2, 85.2,
           '本手册已完全同步「战略布局版」128 张牌库架构、永久铁路破坏／修复规则、第 4 回合末日本受降修正（东北红 1、关内蓝 1、台湾蓝 2），以及决战后期 L08、L11、L32、L34 之 VP 与条件平衡调整，并依 destiny/dist/events.js 实码复核 8 张扩充卡效果。',
           z=2.18, lh=3.35, clr=INK)
    b.end_page()


def render_chapter_divider(b: Builder, page_num: int, ch_no: str, title: str, period: str,
                           summary: str, theme_bg: str, accent_bg: str,
                           timeline: list[tuple[str, str]],
                           stats_rows: list[tuple[str, str, str]],
                           preview_ids: list[tuple[str, str]],
                           bm_key: str):
    b.begin_page(page_num)
    b.bookmark(f'{ch_no}　{title}（{period}）', bm_key, level=0)
    b.rect(0, 0, PAGE_W, PAGE_H, fill=PAPER)
    # Top rich banner
    b.rect(0, 0, PAGE_W, 96.0, fill=theme_bg)
    b.rect(0, 96.0, PAGE_W, 2.2, fill=LIGHT_GOLD)
    b.rect(11.0, 11.0, PAGE_W - 22.0, 76.0, fill=None, stroke=GOLD, lw=0.35)
    b.put(PAGE_W / 2, 23.0, ch_no, 3.6, 'm', LIGHT_GOLD, align='center', tracking=0.45)
    b.line(68.0, 31.0, PAGE_W - 68.0, 31.0, GOLD, 0.32)
    b.put(PAGE_W / 2, 38.0, title, 10.2, 's', WHITE, align='center', tracking=0.55)
    b.put(PAGE_W / 2, 57.5, period, 4.1, 'm', LIGHT_GOLD, align='center', tracking=0.35)
    b.para(26.0, 68.5, PAGE_W - 52.0, summary, z=2.72, lh=4.05, clr='EFE7D2')

    # Timeline horizontal bar
    b.section_bar(MARGIN_X, 110.0, CONTENT_W, '历 史 转 折 脉 络', bg=accent_bg)
    tl_y = 131.5
    b.line(MARGIN_X + 10.0, tl_y, PAGE_W - MARGIN_X - 10.0, tl_y, GOLD, 0.65)
    n = len(timeline)
    step = (CONTENT_W - 20.0) / max(1, n - 1)
    for i, (yr, ev) in enumerate(timeline):
        tx = MARGIN_X + 10.0 + i * step
        b.circle(tx, tl_y, 2.1, fill=theme_bg, stroke=LIGHT_GOLD, lw=0.5)
        b.put(tx, tl_y - 7.8, yr, 2.75, 'm', theme_bg, align='center')
        ev_lines = []
        for seg in ev.split('\n'):
            ev_lines.extend(b.wrap(seg, 28.0, 2.25, 'r'))
        for j, el in enumerate(ev_lines):
            b.put(tx, tl_y + 4.4 + j * 3.25, el, 2.25, 'r', INK, align='center')

    # Deck composition table + key focus
    b.section_bar(MARGIN_X, 154.0, CONTENT_W, '本 章 牌 组 结 构 与 战 略 焦 点', bg=NAVY)
    # Table on left (96 mm)
    tw = [32.0, 16.0, 48.0]
    tx0 = MARGIN_X
    ty0 = 165.0
    b.rect(tx0, ty0, sum(tw), 7.0, fill=theme_bg, rad=0.7)
    for idx, hdr in enumerate(['阵营／类别', '张数', '战略角色']):
        cx = tx0 + sum(tw[:idx]) + tw[idx] / 2
        b.put(cx, ty0 + 2.1, hdr, 2.4, 'm', WHITE, align='center')
    ry = ty0 + 7.0
    for r_idx, (cat, cnt, role) in enumerate(stats_rows):
        row_bg = 'F3EFE6' if r_idx % 2 == 0 else 'FFFDFA'
        b.rect(tx0, ry, sum(tw), 6.9, fill=row_bg, stroke='DFD5C0', lw=0.14)
        b.put(tx0 + 2.5, ry + 2.1, cat, 2.32, 'm', INK)
        b.put(tx0 + tw[0] + tw[1] / 2, ry + 2.1, cnt, 2.4, 'm', theme_bg, align='center')
        b.put(tx0 + tw[0] + tw[1] + 2.0, ry + 2.1, role, 2.15, 'r', MUTED, maxw=tw[2] - 3.5)
        ry += 6.9

    # Iconic card previews on right
    px0 = MARGIN_X + 101.0
    pw = CONTENT_W - 101.0
    b.rect(px0, 165.0, pw, 98.0, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.4)
    b.put(px0 + pw / 2, 168.5, '代 表 性 核 心 卡 牌', 2.7, 'm', theme_bg, align='center', tracking=0.15)
    cw, ch = 31.0, 31.0 * (835.0 / 600.0)
    pos_grid = [(px0 + 7.0, 175.0), (px0 + 43.0, 175.0)]
    if len(preview_ids) >= 4:
        pos_grid = [(px0 + 7.2, 175.0), (px0 + 42.8, 175.0), (px0 + 7.2, 224.0), (px0 + 42.8, 224.0)]
        cw, ch = 26.5, 26.5 * (835.0 / 600.0)
        pos_grid = [(px0 + 10.5, 175.0), (px0 + 44.0, 175.0), (px0 + 10.5, 219.5), (px0 + 44.0, 219.5)]
    for (cid, cap), (gx, gy) in zip(preview_ids, pos_grid):
        b.draw_card_image(cid, gx, gy, cw, ch, shadow=True, border_clr=GOLD, border_lw=0.25, max_px=420)
        b.put(gx + cw / 2, gy + ch + 1.4, cap, 2.05, 'm', INK, align='center')

    # Footer on divider
    b.line(MARGIN_X, 279.0, PAGE_W - MARGIN_X, 279.0, RULE_LINE, 0.25)
    b.put(PAGE_W / 2, 281.0, f'—  {page_num} / {b.total_pages}  —', 2.55, 'm', NAVY, align='center')
    b.end_page()


def render_card_page(b: Builder, page_num: int, chapter_title: str, cards: list[dict], extra_fn=None):
    b.begin_page(page_num)
    # Bookmark first card range
    rng = f"{cards[0]['id']}–{cards[-1]['id']}" if len(cards) > 1 else cards[0]['id']
    b.bookmark(f'{rng}', f'p{page_num}_{cards[0]["id"]}', level=1)
    b.draw_page_chrome(f'{chapter_title}  ｜  {rng}')

    ys = [21.6, 84.8, 148.0, 211.2]
    for card, cy in zip(cards, ys):
        b.draw_card_entry(card, MARGIN_X, cy, CONTENT_W, 59.8)

    if extra_fn:
        extra_fn(b, ys[len(cards)])
    b.end_page()


def extra_early_notes(b: Builder, y0: float):
    """Fill remaining 4th slot on last Early chapter page (3 cards)."""
    h = 59.8
    b.rect(MARGIN_X, y0, CONTENT_W, h, fill=IVORY, stroke=GOLD, lw=0.35, rad=1.4)
    b.rect(MARGIN_X, y0 + 1.0, 1.4, h - 2.0, fill=NAVY, rad=0.3)
    b.put(MARGIN_X + 5.0, y0 + 4.0, '前期关键转折与开局提示（1927–1936）', 3.4, 's', NAVY)
    b.line(MARGIN_X + 5.0, y0 + 9.4, PAGE_W - MARGIN_X - 5.0, y0 + 9.4, GOLD, 0.25)

    cols = [
        ('E08 → E10 与红方反制', BLUE,
         '前期蓝方经济王牌 E08《江浙财阀与中央银行》不仅提供财税红利，亦是 E10《五次围剿·碉堡战术》驻场之前置条件。红方可借由打响 E19《二万五千里长征》突围，或待 E32《西安事变》逼蒋联共，提前终结围剿封锁。'),
        ('日军侵华与前期扩充卡', '8B6510',
         'E23《皇姑屯事件》至 E28《华北自治》层层推进，将东北与华北推入战争阴影。战略布局版新增之 E37《黄金十年·粤汉通车》强化铁路据点连动，E38《农村包围城市》则体现红军在非铁路乡村地区扎根与削弱铁路控制之战略。'),
        ('外交牌 C00 之灵活运用', '4D3270',
         'C00《美苏外交牌》于开局起即在双方间流转。持有者既可将其当作 4 OP 大牌推动布局，也可在必要时用来垫出对手高威胁事件而不触发负面效果；第 7 回合末仍持有外交牌者，另获 1 VP 加成。'),
    ]
    cw = (CONTENT_W - 18.0) / 3
    for i, (title, clr, body) in enumerate(cols):
        cx = MARGIN_X + 5.0 + i * (cw + 4.0)
        b.rect(cx, y0 + 12.6, cw, 41.5, fill='FFFDFA', stroke=RULE_LINE, lw=0.22, rad=1.0)
        b.rect(cx, y0 + 12.6, cw, 6.2, fill=clr, rad=0.8)
        b.put(cx + cw / 2, y0 + 14.3, title, 2.38, 'm', WHITE, align='center')
        b.para(cx + 3.0, y0 + 21.4, cw - 6.0, body, z=2.24, lh=3.48, clr=INK)


def extra_mid_notes(b: Builder, y0: float):
    """Fill slots 2–4 on last Mid chapter page (after M41)."""
    h_tot = 271.0 - y0
    # Upper box: 第 4 回合末：日本受降规则（平衡修订版）
    b.section_bar(MARGIN_X, y0 + 2.0, CONTENT_W, '专 题 ： 第 4 回 合 末 日 本 受 降 与 接 收 规 则 （ 平 衡 修 订 版 ）', bg=CRIMSON, h=8.0, z=3.2)
    b.rect(MARGIN_X, y0 + 11.4, CONTENT_W, 74.0, fill=IVORY, stroke=GOLD, lw=0.32, rad=1.4)

    rows = [
        ('1. 东北日军控区', RED, '清空黄骰后，依「东北红军先入、贴近苏军」之历史局势，每一原日控格改放 **红 1**（含战场格）。'),
        ('2. 关内日军控区', BLUE, '华北、华东、华中清空黄骰后，每一原日控格改放 **蓝 1**（每格上限 1 点，避免蓝方过度爆发）。'),
        ('3. 台湾（#30）接收', BLUE, '日军撤离台湾后，改放 **蓝 2**，搭配 M17《开罗宣言》可另行再加蓝 1，重现战后光复接管。'),
        ('4. 残余黄骰与停战', '8B6510', '全面清除盘面剩余所有黄骰；M09、M27 等抗战专属黄方驻场效果亦于此时退场，转入国共决战后期。'),
    ]
    ry = y0 + 16.0
    for title, clr, desc in rows:
        b.rect(MARGIN_X + 4.5, ry, 34.0, 12.2, fill=clr, rad=1.0)
        b.put(MARGIN_X + 21.5, ry + 4.6, title, 2.55, 'm', WHITE, align='center')
        b.rect(MARGIN_X + 40.5, ry, CONTENT_W - 45.0, 12.2, fill='FFFDFA', stroke=RULE_LINE, lw=0.2, rad=0.9)
        clean_desc = desc.replace('**', '')
        b.para(MARGIN_X + 44.0, ry + 2.9, CONTENT_W - 52.0, clean_desc, z=2.45, lh=3.65, clr=INK)
        ry += 16.2

    # Note under受降
    b.put(MARGIN_X + 4.5, y0 + 80.2, '平衡数据：经 100 局双进阶 AI（v5.5）实测，受降修订加上后期 L08／L11／L32／L34 调整后，红蓝总胜率由 47:53 转为 58:42，第 5–7 回合呈现符合史实之大后期逆转趋势。',
          2.18, 'm', TAN, maxw=CONTENT_W - 9.0)

    # Lower box: 抗战中期代表取消链与铁路战略
    ly = y0 + 91.5
    b.section_bar(MARGIN_X, ly, CONTENT_W, '抗 战 中 期 机 制 焦 点 ： 铁 路 破 修 与 敌 后 反 扫 荡', bg=NAVY, h=8.0, z=3.2)
    b.rect(MARGIN_X, ly + 9.4, CONTENT_W, 85.0, fill='FFFDFA', stroke=RULE_LINE, lw=0.3, rad=1.4)

    cards_info = [
        ('M09 ↔ M24', '8B6510', '囚笼政策与百团大战',
         '日军借 M09 建立铁路碉堡封锁华北交通线；红方打出 M24《百团大战》可立即取消囚笼并重创日军据点、瘫痪华北铁路一回合。配合新增之“永久破坏／修复铁路”行动（2 OP／段，4 OP 两段），重现华北破袭战。'),
        ('M18 → M31', BLUE, '皖南事变与统一战线',
         'M31《抗日民族统一战线》驻场期间谁先主动打内战即扣 −1 VP，重现战时脆弱合作。蓝方打出 M18《皖南事变》则立即取消 M31、重创皖南红军并升高警戒，揭示国共合作裂痕。'),
        ('M19 ↔ M26', RED, '封锁陕甘宁与南泥湾',
         '蓝方 M19《十万大军封锁陕甘宁》为持续泥淖卡，迫使红方弃牌掷骰脱困；红方打出 M26《南泥湾大生产运动》则可立即破解封锁并强化延安补给，重现敌后自力更生。'),
        ('M39–M41', CRIMSON, '中期三张扩充卡定位',
         'M39《日军进驻上海租界》强势重开华东焦点；M40《浙赣会战·毁城拆轨》示范「拆星锁区」战术；M41《关东军特别大演习》强化东北压力并连动失守惩罚，三卡皆丰富了中期星位拉锯。'),
    ]
    gx_gap = 4.6
    gw = (CONTENT_W - 13.6) / 2
    gh = 36.2
    for idx, (tag, clr, head, txt) in enumerate(cards_info):
        col_i = idx % 2
        row_i = idx // 2
        bx = MARGIN_X + 4.5 + col_i * (gw + gx_gap)
        by = ly + 13.6 + row_i * (gh + 4.4)
        b.rect(bx, by, gw, gh, fill=IVORY, stroke=GOLD, lw=0.24, rad=1.1)
        b.rect(bx, by, gw, 7.2, fill=clr, rad=0.9)
        b.put(bx + 3.0, by + 2.1, tag, 2.38, 'm', LIGHT_GOLD)
        b.put(bx + 26.0, by + 2.1, head, 2.48, 'm', WHITE, maxw=gw - 28.5)
        b.para(bx + 3.2, by + 10.2, gw - 6.4, txt, z=2.3, lh=3.55, clr=INK)


def render_appendix_chains(b: Builder, page_num: int):
    b.begin_page(page_num)
    b.bookmark('附录一　取消链、前置解锁与台湾三部曲', 'app_chains', level=0)
    b.draw_page_chrome('附录一  ｜  卡牌连动取消链、前置解锁与台湾三部曲')

    def node(x, y, w, h, cid, title, bg, fg=WHITE, sub=None):
        b.rect(x, y, w, h, fill=bg, stroke=GOLD, lw=0.3, rad=1.2)
        if sub:
            b.put(x + w / 2, y + 1.8, f'{cid} · {title}', 2.45, 'm', fg, align='center', maxw=w - 2.4)
            b.put(x + w / 2, y + 5.7, sub, 1.98, 'r', 'F4EBDA' if fg == WHITE else MUTED, align='center', maxw=w - 2.4)
        else:
            b.put(x + w / 2, y + (h - 2.45) * 0.44, f'{cid} · {title}', 2.42, 'm', fg, align='center', maxw=w - 2.4)

    # 1. 前期连锁
    b.section_bar(MARGIN_X, 21.5, CONTENT_W, '一、前 期 连 动 与 取 消 链 （ 1 9 2 7 – 1 9 3 6 ）', bg=NAVY, h=7.6)
    b.rect(MARGIN_X, 30.6, CONTENT_W, 44.5, fill=IVORY, stroke=GOLD, lw=0.28, rad=1.3)

    node(20.0, 36.5, 44.0, 11.2, 'E08', '江浙财阀与中央银行', BLUE, sub='前置经济基础')
    b.arrow(64.0, 42.1, 79.0, 42.1, clr=BLUE, lw=0.45)
    b.put(71.5, 38.2, '解锁', 2.0, 'm', BLUE, align='center')
    node(79.0, 36.5, 45.0, 11.2, 'E10', '五次围剿·碉堡战术', BLUE, sub='驻场：围剿封锁')
    b.arrow(124.0, 39.8, 141.0, 39.8, clr=RED, lw=0.45, bi=True)
    b.put(132.5, 35.8, '取消', 2.0, 'm', RED, align='center')
    node(141.0, 34.0, 49.0, 10.2, 'E19', '二万五千里长征', RED, sub='突围并终结围剿')
    b.arrow(124.0, 45.0, 141.0, 52.0, clr='4A5563', lw=0.45, bi=True)
    node(141.0, 47.0, 49.0, 10.2, 'E32', '西安事变', '4A5563', sub='逼蒋停战·取消 E10')

    node(20.0, 59.5, 50.0, 10.6, 'E17', '中华苏维埃共和国', RED, sub='驻场：南昌额外星号（可被削弱）')
    node(76.0, 59.5, 54.0, 10.6, 'E27', '长城抗战与塘沽协定', '8B6510', sub='驻场：华北防线退缩与停战压力')
    node(136.0, 59.5, 54.0, 10.6, 'E09', '德国军事顾问团', BLUE, sub='驻场会战 +2 → 见中期 M03 取消')

    # 2. 中期连锁
    b.section_bar(MARGIN_X, 79.5, CONTENT_W, '二、中 期 抗 战 连 动 与 取 消 链 （ 1 9 3 7 – 1 9 4 5 ）', bg='8B6510', h=7.6)
    b.rect(MARGIN_X, 88.6, CONTENT_W, 56.5, fill=IVORY, stroke=GOLD, lw=0.28, rad=1.3)

    pairs_mid = [
        (20.0, 93.8, 'M03', '日德防共撤顾问', '8B6510', '取消', 'E09', '德国军事顾问团', BLUE, False),
        (108.0, 93.8, 'M24', '百团大战', RED, '取消', 'M09', '囚笼政策铁路碉堡', '8B6510', False),
        (20.0, 110.2, 'M18', '皖南事变', BLUE, '取消', 'M31', '抗日民族统一战线', '4A5563', False),
        (108.0, 110.2, 'M26', '南泥湾大生产', RED, '破解', 'M19', '封锁陕甘宁泥淖', BLUE, False),
        (20.0, 126.6, 'M20', '远征军与美械', BLUE, '破解', 'M29', '敌后摩擦泥淖', RED, False),
        (108.0, 126.6, 'M27', '延安整风运动', RED, '离场', '19', '蓝控延安即解除', BLUE, False),
    ]
    for x0, y0, c1, t1, bg1, rel, c2, t2, bg2, bi in pairs_mid:
        node(x0, y0, 35.0, 10.6, c1, t1, bg1)
        b.arrow(x0 + 35.0, y0 + 5.3, x0 + 47.0, y0 + 5.3, clr=CRIMSON, lw=0.42, bi=bi)
        b.put(x0 + 41.0, y0 + 1.3, rel, 1.92, 'm', CRIMSON, align='center')
        node(x0 + 47.0, y0, 35.0, 10.6, c2, t2, bg2)

    # 3. 后期连锁
    b.section_bar(MARGIN_X, 149.5, CONTENT_W, '三、后 期 决 战 连 动 与 取 消 链 （ 1 9 4 5 – 1 9 4 9 ）', bg=CRIMSON, h=7.6)
    b.rect(MARGIN_X, 158.6, CONTENT_W, 60.5, fill=IVORY, stroke=GOLD, lw=0.28, rad=1.3)

    pairs_late = [
        (20.0, 164.0, 'L34', '百万雄师过大江', RED, '摧毁', 'L15', '长江舰队与江阴防线', BLUE, False),
        (108.0, 164.0, 'L24', '孟良崮战役', RED, '废除', 'L09', '整编七十四师', BLUE, False),
        (20.0, 180.5, 'L31', '平津战役·北平解放', RED, '废除', 'L16', '傅作义与华北剿总', BLUE, False),
        (108.0, 180.5, 'L24/L33', '孟良崮／淮海', RED, '解除', 'L46', '重点进攻与清剿', BLUE, False),
        (20.0, 197.0, 'L42', '司徒雷登与白皮书', '4A5563', '牵动', 'L18', '国民政府迁台防线', BLUE, False),
        (108.0, 197.0, 'L47', '十大军事原则', RED, '失效', '19+17', '蓝控延安与太行', BLUE, False),
    ]
    for x0, y0, c1, t1, bg1, rel, c2, t2, bg2, bi in pairs_late:
        node(x0, y0, 35.0, 10.6, c1, t1, bg1)
        b.arrow(x0 + 35.0, y0 + 5.3, x0 + 47.0, y0 + 5.3, clr=NAVY, lw=0.42, bi=bi)
        b.put(x0 + 41.0, y0 + 1.3, rel, 1.92, 'm', NAVY, align='center')
        node(x0 + 47.0, y0, 35.0, 10.6, c2, t2, bg2)
    b.put(MARGIN_X + 4.5, 212.0, '另注：后期 L03《华东计分》结算时若红方或蓝方达成华东全面控制，即刻宣告直接胜利；因此 L18 等事件对华东与台湾星位之影响极具胜负分量。',
          2.18, 'm', TAN, maxw=CONTENT_W - 9.0)

    # 4. 台湾三部曲专栏
    b.section_bar(MARGIN_X, 223.8, CONTENT_W, '四、专 栏 ： 台 湾 （ 地 点 # 3 0 ） 历 史 叙 事 三 部 曲', bg='0C595B', h=7.6)
    b.rect(MARGIN_X, 232.9, CONTENT_W, 40.5, fill='EAF4F3', stroke='0C595B', lw=0.32, rad=1.3)
    tw_nodes = [
        ('E31', '雾社事件与台湾抗争', '1930 · 首部曲', '4A5563', '台湾原住民抗日行动，削台湾黄 2 点并解除日控。'),
        ('M04／M17', '渡海轰炸 · 开罗宣言', '1937–1943 · 二部曲', '8B6510', '日军台湾基地空袭；T4 受降改放蓝 2，M17 再加蓝 1。'),
        ('L11／L18／L25', '古宁头 · 迁台 · 二二八', '1945–1949 · 终章', BLUE, 'L11 移除无条件 VP 改重防御；L18 与 L25 牵动华东第 5 ★。'),
    ]
    nw = 53.0
    gap = 5.5
    sx = MARGIN_X + 6.0
    for i, (cid, ttl, era, bg, desc) in enumerate(tw_nodes):
        nx = sx + i * (nw + gap)
        b.rect(nx, 238.5, nw, 29.5, fill='FFFDFA', stroke='76A9A8', lw=0.28, rad=1.1)
        b.rect(nx, 238.5, nw, 7.0, fill=bg, rad=0.9)
        b.put(nx + nw / 2, 240.6, f'{cid}', 2.38, 'm', LIGHT_GOLD, align='center')
        b.put(nx + nw / 2, 247.5, ttl, 2.48, 's', INK, align='center')
        b.put(nx + nw / 2, 252.2, era, 2.02, 'm', MUTED, align='center')
        b.para(nx + 3.0, 256.8, nw - 6.0, desc, z=2.06, lh=2.95, clr=INK)
        if i < 2:
            b.arrow(nx + nw + 0.6, 253.2, nx + nw + gap - 0.6, 253.2, clr='0C595B', lw=0.5)
    b.end_page()


def render_appendix_index(b: Builder, page_num: int, all_cards: list[dict], card_pages: dict[str, int]):
    b.begin_page(page_num)
    b.bookmark('附录二　扩充卡对照表与 128 张全卡索引', 'app_index', level=0)
    b.draw_page_chrome('附录二  ｜  8 张战略布局扩充卡与全 128 张快速索引')

    # 1. 8 Expansion cards table
    b.section_bar(MARGIN_X, 21.5, CONTENT_W, '一、战 略 布 局 版 新 增 8 张 扩 充 卡 实 码 核 对 表', bg=CRIMSON, h=7.4)
    exp_ids = ['E37', 'E38', 'M39', 'M40', 'M41', 'L46', 'L47', 'L48']
    exp_map = {c['id']: c for c in all_cards if c['id'] in exp_ids}
    col_w = [13.0, 34.0, 14.0, 108.0, 13.0]
    ty = 30.6
    b.rect(MARGIN_X, ty, CONTENT_W, 6.4, fill=NAVY, rad=0.6)
    for i, hdr in enumerate(['编号', '牌名', '阵营 / OP', '实码核对后核心效果', '页码']):
        cx = MARGIN_X + sum(col_w[:i]) + col_w[i] / 2
        b.put(cx, ty + 1.9, hdr, 2.28, 'm', WHITE, align='center')
    ty += 6.4
    exp_short = {
        'E37': '有蓝骰铁路一般格加蓝 2，优先自同区非铁路战场转移 ★ 至该格。',
        'E38': '非铁路一般格加红 2（可拆 1 次），并转移或移除同区铁路战场。',
        'M39': '上海设 ★ 并放黄 3；格满且三方同格时红蓝掷 d10 输者撤 1 骰换黄 3。',
        'M40': '撤除华东／华中黄相关 ★，扣非黄最多 2 放黄 2；剩 ≤2 ★ 则当回合锁区。',
        'M41': '东北黄加 2 并可转移 1 个黄骰 ★；结算后日控 ≥3 ★ 则出牌者 −1 VP。',
        'L46': '驻场：蓝格立星或战场加蓝 2，蓝控战场扣红 1；护蓝控 ★（L24／L33 解）。',
        'L47': '驻场：红 ★ 移至红格放红 1；红转移降 3 OP 且当回合攻移入地 +1。',
        'L48': '同区移除 1–2 个无人控或争议 ★ 共得 1 VP；≤2 格时亦可于己格立星加 1。',
    }
    for r_i, eid in enumerate(exp_ids):
        c = exp_map[eid]
        rh = 6.3
        b.rect(MARGIN_X, ty, CONTENT_W, rh, fill='F3EFE6' if r_i % 2 == 0 else 'FFFDFA', stroke='E0D6C2', lw=0.14)
        bg = COL_THEME[c['col']][0]
        b.put(MARGIN_X + col_w[0] / 2, ty + 1.95, eid, 2.25, 'm', bg, align='center')
        b.put(MARGIN_X + col_w[0] + 1.6, ty + 1.95, norm_text(c['name']), 2.2, 'm', INK, maxw=col_w[1] - 2.6)
        b.put(MARGIN_X + sum(col_w[:2]) + col_w[2] / 2, ty + 1.95, f"{c['col']} / {c['ops']}", 2.15, 'm', bg, align='center')
        b.put(MARGIN_X + sum(col_w[:3]) + 1.8, ty + 1.95, exp_short[eid], 2.08, 'r', INK, maxw=col_w[3] - 3.2)
        b.put(MARGIN_X + sum(col_w[:4]) + col_w[4] / 2, ty + 1.95, f"P.{card_pages[eid]}", 2.15, 'm', NAVY, align='center')
        ty += rh

    # 2. Deck count & OP summary bar
    ty += 4.5
    b.section_bar(MARGIN_X, ty, CONTENT_W, '二、全 128 张 牌 库 数 量 与 构 成 总 表', bg=NAVY, h=7.0)
    ty += 8.6
    sum_w = [36.0, 20.0, 24.0, 24.0, 24.0, 24.0, 30.0]
    b.rect(MARGIN_X, ty, CONTENT_W, 6.2, fill=DEEP_NAVY, rad=0.5)
    for i, hdr in enumerate(['时期牌组', '总张数', '蓝方 (B)', '红方 (R)', '黄方 (Y)', '白方 (W)', '计分／外交']):
        cx = MARGIN_X + sum(sum_w[:i]) + sum_w[i] / 2
        b.put(cx, ty + 1.8, hdr, 2.2, 'm', WHITE, align='center')
    ty += 6.2
    summary_rows = [
        ('外交筹码 C00', '1', '—', '—', '—', '—', '外交 1'),
        ('前期牌堆 E01–E38', '38', '10', '10', '6', '8', '计分 4'),
        ('中期牌堆 M01–M41', '41', '9', '9', '15', '8', '—'),
        ('后期牌堆 L01–L48', '48', '16', '16', '—', '12', '计分 4'),
        ('合　计', '128', '35', '35', '21', '28', '计分 8 + 外交 1'),
    ]
    for r_i, row in enumerate(summary_rows):
        rh = 5.6
        is_tot = (r_i == len(summary_rows) - 1)
        b.rect(MARGIN_X, ty, CONTENT_W, rh, fill=IVORY if is_tot else ('F3EFE6' if r_i % 2 == 0 else 'FFFDFA'), stroke=GOLD if is_tot else 'E0D6C2', lw=0.25 if is_tot else 0.14)
        for i, val in enumerate(row):
            cx = MARGIN_X + sum(sum_w[:i]) + sum_w[i] / 2
            b.put(cx, ty + 1.7, val, 2.15, 'm' if (i == 0 or is_tot) else 'r', CRIMSON if (is_tot and i == 1) else INK, align='center')
        ty += rh

    # 3. Full 128-card 4-column quick reference index
    ty += 4.5
    b.section_bar(MARGIN_X, ty, CONTENT_W, '三、全 128 张 卡 牌 编 号 快 速 索 引（ 依 牌 号 排 序 ）', bg='0C595B', h=7.0)
    ty += 8.6
    cols = 4
    per_col = 32  # 4 * 32 = 128 exact!
    iw = (CONTENT_W - 4.5) / cols  # 44.375 mm each
    rh = 4.32
    for ci in range(cols):
        cx = MARGIN_X + ci * (iw + 1.5)
        b.rect(cx, ty, iw, per_col * rh + 0.8, fill='FFFDFA', stroke='DDD2BC', lw=0.2, rad=0.6)
        chunk = all_cards[ci * per_col:(ci + 1) * per_col]
        for ri, c in enumerate(chunk):
            ry = ty + 0.4 + ri * rh
            if ri % 2 == 1:
                b.rect(cx + 0.15, ry, iw - 0.3, rh, fill='F6F2E8')
            cid = c['id']
            clr = COL_THEME[c['col']][0]
            b.put(cx + 1.0, ry + 1.15, cid, 1.9, 'm', clr)
            nm = norm_text(c['name'])
            if b.wid(nm, 1.88, 'r') > 29.0:
                while len(nm) > 2 and b.wid(nm + '…', 1.88, 'r') > 29.0:
                    nm = nm[:-1]
                nm = nm + '…'
            b.put(cx + 7.2, ry + 1.15, nm, 1.88, 'r', INK)
            b.put(cx + iw - 1.0, ry + 1.15, f'{card_pages[cid]}', 1.88, 'm', TAN, align='right')
    b.end_page()


def build_handbook():
    raw = json.loads(DATA_PATH.read_text(encoding='utf-8'))
    order = (
        ['C00']
        + [f'E{i:02d}' for i in range(1, 39)]
        + [f'M{i:02d}' for i in range(1, 42)]
        + [f'L{i:02d}' for i in range(1, 49)]
    )
    all_cards = [raw[k] for k in order]
    assert len(all_cards) == 128

    early_cards = [c for c in all_cards if c['id'] == 'C00' or c['id'].startswith('E')]  # 39
    mid_cards = [c for c in all_cards if c['id'].startswith('M')]  # 41
    late_cards = [c for c in all_cards if c['id'].startswith('L')]  # 48

    def chunk4(lst):
        return [lst[i:i + 4] for i in range(0, len(lst), 4)]

    e_chunks = chunk4(early_cards)  # 10 pages (last 3)
    m_chunks = chunk4(mid_cards)    # 11 pages (last 1)
    l_chunks = chunk4(late_cards)   # 12 pages (full)

    # Calculate exact page numbers
    p = 1
    p_cover = p; p += 1
    p_toc = p; p += 1
    p_ch1 = p; p += 1
    p_e_start = p; p += len(e_chunks)
    p_ch2 = p; p += 1
    p_m_start = p; p += len(m_chunks)
    p_ch3 = p; p += 1
    p_l_start = p; p += len(l_chunks)
    p_app1 = p; p += 1
    p_app2 = p; p += 1
    total_pages = p - 1

    card_pages: dict[str, int] = {}
    for idx, ch in enumerate(e_chunks):
        for c in ch:
            card_pages[c['id']] = p_e_start + idx
    for idx, ch in enumerate(m_chunks):
        for c in ch:
            card_pages[c['id']] = p_m_start + idx
    for idx, ch in enumerate(l_chunks):
        for c in ch:
            card_pages[c['id']] = p_l_start + idx

    b = Builder(OUT_PDF)
    b.total_pages = total_pages

    # P.1 Cover
    render_cover(b)

    # P.2 TOC
    toc_items = [
        ('目录、体例图例与核心参考文献', '阵营色码、标签说明、编辑体例与 13 份史料清单', p_toc, NAVY),
        ('第一章　外交与前期阶段（C00 · E01–E38）', '1927–1936　清党、北伐、围剿长征与九一八（39 张）', p_ch1, BLUE),
        ('第二章　抗战中期阶段（M01–M41）', '1937–1945　全面抗战、敌后游击与日本受降（41 张）', p_ch2, '8B6510'),
        ('第三章　国共决战后期（L01–L48）', '1945–1949　调处破裂、三大战役与渡江建政（48 张）', p_ch3, CRIMSON),
        ('附录一　取消链、前置解锁与台湾三部曲', '全牌库驻场取消图谱与台湾地点历史叙事专栏', p_app1, '0C595B'),
        ('附录二　扩充卡对照表与 128 张全卡索引', '8 张新增扩充卡实码核对、构成统计与快速页码检索', p_app2, '4D3270'),
    ]
    render_toc(b, toc_items)

    # Chapter 1 Divider + Entry pages
    render_chapter_divider(
        b, p_ch1, 'CHAPTER  I  ·  第 一 章', '外交与前期阶段', '1927 — 1936  ·  C00、E01–E38（共 39 张）',
        '国民革命军北伐告终后，国共分裂、军阀混战与日本东北侵略交织并进。十年之间，南京建立中央政权并推行围剿与经济建设；中共则在井冈山与中央苏区开辟农村根据地，最终踏上二万五千里长征，直到西安事变迫出抗日转机。',
        BLUE, NAVY,
        [('1927', '四一二清党\n宁汉合流'), ('1928', '二次北伐\n东北易帜'), ('1931', '九一八事变\n中华苏维埃'), ('1934', '第五次围剿\n长征突围'), ('1936', '西安事变\n停战转向')],
        [
            ('外交筹码 C00', '1', '双方争夺 4 OP 筹码与终局 +1 VP'),
            ('战区计分 E01–E04', '4', '东北·华北·华东·华中前期结算'),
            ('蓝方 E05–E13, E37', '10', '清党建政、围剿碉堡与铁路建设'),
            ('红方 E14–E22, E38', '10', '起义建军、土地革命与农村包围'),
            ('黄方 E23–E28', '6', '皇姑屯、九一八与华北自治蚕食'),
            ('白方 E29–E36', '8', '易帜、中原大战、雾社与西安事变'),
            ('本章合计', '39', '含 2 张扩充卡（E37、E38）'),
        ],
        [('E05', 'E05 · 四一二清党'), ('E16', 'E16 · 井冈山会师'), ('E25', 'E25 · 九一八事变'), ('E32', 'E32 · 西安事变')],
        'ch1',
    )
    for idx, ch in enumerate(e_chunks):
        render_card_page(
            b, p_e_start + idx, '第一章　外交与前期阶段', ch,
            extra_fn=extra_early_notes if idx == len(e_chunks) - 1 else None,
        )

    # Chapter 2 Divider + Entry pages
    render_chapter_divider(
        b, p_ch2, 'CHAPTER  II  ·  第 二 章', '抗战中期阶段', '1937 — 1945  ·  M01–M41（共 41 张）',
        '卢沟桥砲声点燃全面抗战，淞沪、太原、徐州、武汉诸大会战重挫日军速胜企图，却也迫使国民政府西迁重庆。敌后战场爆发百团大战与扫荡反扫荡拉锯，直至豫湘桂一号作战后迎来国际同盟反攻与第 4 回合末日本无条件投降。',
        '8B6510', CRIMSON,
        [('1937', '卢沟桥事变\n淞沪与南京'), ('1938', '徐州武汉会战\n战略相持'), ('1940', '囚笼政策\n百团大战'), ('1941', '皖南事变\n太平洋爆发'), ('1944–45', '一号作战\n日本受降')],
        [
            ('黄方 M01–M12, M39–M41', '15', '全面侵华、扫荡、租界与关东军'),
            ('蓝方 M13–M21', '9', '军统、四行仓库、开罗与美援'),
            ('红方 M22–M30', '9', '敌后游击、百团大战与根据地'),
            ('白方 M31–M38', '8', '摩擦、粮荒、公路与战时折冲'),
            ('第 4 回合末转折', '—', '东北红 1·关内蓝 1·台湾蓝 2'),
            ('本章合计', '41', '含 3 张扩充卡（M39–M41）'),
        ],
        [('M01', 'M01 · 卢沟桥事变'), ('M07', 'M07 · 武汉会战'), ('M17', 'M17 · 开罗宣言'), ('M24', 'M24 · 百团大战')],
        'ch2',
    )
    for idx, ch in enumerate(m_chunks):
        render_card_page(
            b, p_m_start + idx, '第二章　抗战中期阶段', ch,
            extra_fn=extra_mid_notes if idx == len(m_chunks) - 1 else None,
        )

    # Chapter 3 Divider + Entry pages
    render_chapter_divider(
        b, p_ch3, 'CHAPTER  III  ·  第 三 章', '国共决战后期', '1945 — 1949  ·  L01–L48（共 48 张）',
        '抗战胜利并未带来长久和平。在重庆谈判、军调部调处接连触礁后，内战自东北与华东全面爆发。历经蓝方重点进攻、孟良崮反转，再到辽沈、淮海、平津三大决战与渡江战役，二十二年的中国政局迎来历史性终章。',
        CRIMSON, NAVY,
        [('1945', '重庆谈判\n双十协定'), ('1946', '军调部调处\n内战全面化'), ('1947', '孟良崮战役\n转入反攻'), ('1948', '辽沈与淮海\n平津合围'), ('1949', '渡江战役\n终局建政')],
        [
            ('战区计分 L01–L04', '4', '含 L03 华东全控直接胜利条件'),
            ('蓝方 L05–L19, L46', '16', '美援整编、江防计划与台湾防线'),
            ('红方 L20–L34, L47', '16', '土地改革、三大战役与渡江王牌'),
            ('白方 L35–L45, L48', '12', '谈判、军调、白皮书与折冲'),
            ('后期平衡重点', '—', 'L08/L11/L32/L34 条件与 VP 修订'),
            ('本章合计', '48', '含 3 张扩充卡（L46–L48）'),
        ],
        [('L03', 'L03 · 华东计分'), ('L18', 'L18 · 迁台防线'), ('L32', 'L32 · 辽沈战役'), ('L34', 'L34 · 百万雄师过大江')],
        'ch3',
    )
    for idx, ch in enumerate(l_chunks):
        render_card_page(b, p_l_start + idx, '第三章　国共决战后期', ch)

    # Appendix pages
    render_appendix_chains(b, p_app1)
    render_appendix_index(b, p_app2, all_cards, card_pages)

    b.c.save()
    print(f'SUCCESS: {OUT_PDF}')
    print(f'Pages: {total_pages}, Size: {OUT_PDF.stat().st_size:,} bytes')
    if b.warnings:
        print(f'WARNINGS ({len(b.warnings)}):')
        for w in b.warnings:
            print(' ', w)
    else:
        print('WARNINGS: 0 (clean layout!)')


if __name__ == '__main__':
    build_handbook()
