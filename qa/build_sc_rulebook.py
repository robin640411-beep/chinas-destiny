"""《中国之命运：1927–1949》正式规则书・战略布局版（简体中文原生重排版）。

使用 macOS 原生简体中文字体（STHeitiSC / STSongti-SC）从零排印 8 页 A4 规则书，
彻底消除原版繁体子集字库限制，并统一同步最新平衡修订（128 张卡牌、永久铁路破修、
蓝白同阵营、停战区开放政变与支援（★ 政变非白骰：停战区成功警戒 +1／失败对手 +1 VP，非停战区成功 −1／失败无惩罚；事件会战可入停战区且守方禁协防）、1945 受降红1/蓝1/台湾2+1、L08/L11/L32/L34）。
输出：
- output/pdf/中国之命运_正式规则书_战略布局版_简体中文.pdf
- output/pdf/中国之命运_玩家桌面速查表_战略布局版_A4单页_简体中文.pdf
- destiny/dist/sc/assets/aid.pdf
"""
from __future__ import annotations

import shutil
from io import BytesIO
from pathlib import Path
import re

import pypdf
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
SC_CARDS = ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'cards'
ASSETS = ROOT / 'destiny' / 'dist' / 'assets'
OUT_DIR = ROOT / 'output' / 'pdf'
OUT_DIR.mkdir(parents=True, exist_ok=True)
SC_ASSETS = ROOT / 'destiny' / 'dist' / 'sc' / 'assets'
SC_ASSETS.mkdir(parents=True, exist_ok=True)

BOOK_PDF = OUT_DIR / '中国之命运_正式规则书_战略布局版_简体中文.pdf'
AID_PDF = OUT_DIR / '中国之命运_玩家桌面速查表_战略布局版_A4单页_简体中文.pdf'

# Native Simplified Chinese macOS fonts
for nm, file, ix in [
    ('m', 'STHeiti Medium.ttc', 1),
    ('r', 'STHeiti Light.ttc', 1),
    ('s', 'Supplemental/Songti.ttc', 1),
    ('sr', 'Supplemental/Songti.ttc', 6),
]:
    fm.registerFont(TTFont(nm, '/System/Library/Fonts/' + file, subfontIndex=ix))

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
BL = 'ECF3FA'
RO = 'FBEEEE'
OCHRE = '8B6510'
OCHRE_BG = 'FBF3DC'
GREEN = '0C595B'
GREEN_BG = 'EAF4F3'
RULE_LINE = 'D4C4A0'

PW, PH = 210.0, 297.0
MX = 13.0
CW = PW - MX * 2  # 184 mm

def hx(c): return HexColor('#' + c)

class RuleBuilder:
    def __init__(self, path: Path):
        self.c = canvas.Canvas(str(path), pagesize=(PW * mm, PH * mm), pageCompression=1)
        self.c.setTitle('中国之命运 1927–1949｜正式规则书・战略布局版（简体中文）')
        self.c.setSubject('128张卡牌、开局轮选、永久战略布局、铁路破修与最新平衡规则')
        self.page = 0
        self.warnings: list[str] = []
        self.img_cache: dict[str, ImageReader] = {}

    def img(self, path: Path, max_px: int = 800, jpeg: bool = True) -> ImageReader:
        k = f'{path}:{max_px}:{jpeg}'
        if k not in self.img_cache:
            im = Image.open(path)
            if jpeg:
                im = im.convert('RGB')
            else:
                im = im.convert('RGBA')
            w, h = im.size
            s = min(1.0, max_px / float(max(w, h)))
            if s < 1.0:
                im = im.resize((round(w * s), round(h * s)), Image.Resampling.LANCZOS)
            buf = BytesIO()
            im.save(buf, format='JPEG' if jpeg else 'PNG', **({'quality': 88} if jpeg else {}))
            buf.seek(0)
            self.img_cache[k] = ImageReader(buf)
        return self.img_cache[k]

    def begin(self, p: int, bm_title: str):
        self.page = p
        self.c.saveState()
        self.c.scale(mm, mm)
        self.c.bookmarkPage(f'p{p}')
        self.c.addOutlineEntry(bm_title, f'p{p}', level=0)
        self.rect(0, 0, PW, PH, fill=PAPER)
        self.rect(7.5, 7.5, PW - 15, PH - 15, stroke=GOLD, lw=0.35)
        self.rect(8.7, 8.7, PW - 17.4, PH - 17.4, stroke='D8C8A4', lw=0.18)

    def header(self, sub: str):
        self.put(MX, 11.4, '《中国之命运：1927–1949》正式规则书', 2.65, 's', NAVY, tracking=0.06)
        self.put(PW - MX, 11.5, sub, 2.45, 'm', TAN, align='right')
        self.line(MX, 15.8, PW - MX, 15.8, GOLD, 0.34)
        self.footer()

    def footer(self):
        self.line(MX, 281.0, PW - MX, 281.0, RULE_LINE, 0.25)
        self.put(PW / 2, 283.0, f'—  第 {self.page} 页  ／  共 8 页  —', 2.45, 'm', NAVY, align='center')
        self.put(MX, 283.2, '战略布局版 · 简体中文', 2.2, 'r', MUTED)
        self.put(PW - MX, 283.2, '128 张卡牌 · 平衡修订版', 2.2, 'r', MUTED, align='right')

    def end(self):
        self.c.restoreState()
        self.c.showPage()

    def rect(self, x, y, w, h, fill=None, stroke=None, rad=0.0, lw=0.3, cut=0.0):
        c = self.c
        c.saveState()
        if fill: c.setFillColor(hx(fill))
        if stroke:
            c.setStrokeColor(hx(stroke))
            c.setLineWidth(lw)
        if cut:
            p = c.beginPath()
            p.moveTo(x + cut, PH - y)
            for u, v in [(x+w-cut, y), (x+w, y+cut), (x+w, y+h-cut), (x+w-cut, y+h), (x+cut, y+h), (x, y+h-cut), (x, y+cut)]:
                p.lineTo(u, PH - v)
            p.close()
            c.drawPath(p, fill=int(bool(fill)), stroke=int(bool(stroke)))
        elif rad:
            c.roundRect(x, PH - y - h, w, h, rad, fill=int(bool(fill)), stroke=int(bool(stroke)))
        else:
            c.rect(x, PH - y - h, w, h, fill=int(bool(fill)), stroke=int(bool(stroke)))
        c.restoreState()

    def line(self, x1, y1, x2, y2, clr=GOLD, lw=0.25, dash=None):
        c = self.c
        c.saveState()
        c.setStrokeColor(hx(clr)); c.setLineWidth(lw)
        if dash: c.setDash(dash)
        c.line(x1, PH - y1, x2, PH - y2)
        c.restoreState()

    def circle(self, cx, cy, r, fill=None, stroke=None, lw=0.28):
        c = self.c
        c.saveState()
        if fill: c.setFillColor(hx(fill))
        if stroke: c.setStrokeColor(hx(stroke)); c.setLineWidth(lw)
        c.circle(cx, PH - cy, r, fill=int(bool(fill)), stroke=int(bool(stroke)))
        c.restoreState()

    def wid(self, t: str, z: float, f: str = 'r') -> float:
        return fm.stringWidth(str(t), f, z)

    def put(self, x, y, t, z=2.8, f='r', clr=INK, align='left', maxw=None, tracking=0.0):
        t = str(t)
        if not t: return 0.0
        face = fm.getFont(f).face
        miss = [ch for ch in set(t) if ch != '\n' and not face.charToGlyph.get(ord(ch))]
        if miss:
            raise ValueError(f'Missing glyph p{self.page} font {f}: {miss} in {t[:30]!r}')
        w = self.wid(t, z, f) + tracking * max(0, len(t) - 1)
        if maxw and w > maxw + 0.1:
            self.warnings.append(f'WIDE p{self.page} +{w-maxw:.2f}: {t[:32]}')
        if align == 'center': x -= w / 2
        elif align == 'right': x -= w
        self.c.setFillColor(hx(clr))
        o = self.c.beginText(x, PH - y - z * 0.846)
        o.setFont(f, z)
        if tracking: o.setCharSpace(tracking)
        o.textOut(t)
        if tracking: o.setCharSpace(0)
        self.c.drawText(o)
        return w

    def draw_img(self, path: Path, x, y, w, h, max_px=700, rad=0.0, border=None, jpeg=True):
        ir = self.img(path, max_px=max_px, jpeg=jpeg)
        c = self.c
        c.saveState()
        if rad:
            p = c.beginPath(); p.roundRect(x, PH - y - h, w, h, rad); c.clipPath(p, stroke=0, fill=0)
        c.drawImage(ir, x, PH - y - h, width=w, height=h, preserveAspectRatio=True, anchor='c', mask='auto' if not jpeg else None)
        c.restoreState()
        if border:
            self.rect(x, y, w, h, stroke=border, rad=rad, lw=0.28)

    def heading(self, x, y, w, text, bg=NAVY, h=7.4, z=3.45):
        self.rect(x, y, w, h, fill=bg, stroke=LIGHT_GOLD, lw=0.38, cut=1.6)
        self.put(x + 3.4, y + (h - z) * 0.45, text, z, 's', WHITE, tracking=0.08, maxw=w - 6.8)

    def sub(self, x, y, w, text, clr=NAVY, z=3.15):
        self.put(x, y, text, z, 's', clr, maxw=w, tracking=0.05)
        self.line(x, y + z + 1.15, x + w, y + z + 1.15, GOLD if clr == NAVY else clr, 0.24)

    def wrap_runs(self, t: str, maxw: float, z: float, f: str = 'r', clr: str = INK):
        opts = {'*': ('m', INK), '^': ('m', RED), '~': ('m', BLUE), '@': ('m', NAVY), '#': ('m', OCHRE)}
        runs = []
        cf, cc = f, clr
        for piece in re.split(r'(?<!\\)([\*\^~@#])', t):
            if piece in opts:
                cf, cc = opts[piece] if (cf, cc) == (f, clr) else (f, clr)
                continue
            piece = piece.replace('\\*', '*')
            for q in re.findall(r'[0-9a-zA-Z±≥≤＋+−×/·\-～:]+(?:[.:/～\-][0-9a-zA-Z]+)*|.', piece):
                runs.append((q, cf, cc))
        lines, cur, lw = [], [], 0.0
        no_start = set('），。、；！）》」】〉？：’”）]')
        no_end = set('（《「【〈〔‘“([')
        for a in runs:
            q, b, _ = a
            tw = self.wid(q, z, b)
            if cur and lw + tw > maxw + 0.02:
                if q == ' ':
                    lines.append(cur); cur = []; lw = 0.0; continue
                tail = []
                while len(cur) > 1 and (cur[-1][0] in no_end or q in no_start):
                    if cur[-1][0] not in no_end and q in no_start:
                        tail.insert(0, cur.pop()); break
                    tail.insert(0, cur.pop())
                    if tail[0][0] in no_end: break
                while cur and cur[-1][0] == ' ': cur.pop()
                lines.append(cur); cur = tail
                lw = sum(self.wid(u, z, v) for u, v, _ in cur)
            if q == ' ' and not cur: continue
            cur.append(a); lw += tw
        if cur: lines.append(cur)
        return lines

    def para(self, x, y, w, t, z=2.55, lh=3.65, f='r', clr=INK, gap=0.9) -> float:
        for s in t.split('\n'):
            for row in self.wrap_runs(s, w, z, f, clr):
                cx = x
                i = 0
                while i < len(row):
                    ff, kk = row[i][1], row[i][2]
                    j = i
                    while j < len(row) and (row[j][1], row[j][2]) == (ff, kk): j += 1
                    seg = ''.join(u[0] for u in row[i:j])
                    cx += self.put(cx, y, seg, z, ff, kk)
                    i = j
                y += lh
            y += gap
        return y - gap

    def bullets(self, x, y, w, items, z=2.5, lh=3.55, space=1.15, dot_clr=NAVY) -> float:
        for it in items:
            self.put(x, y, '•', z, 'm', dot_clr)
            y = self.para(x + 3.0, y, w - 3.0, it, z=z, lh=lh, gap=0.4) + space
        return y - space

    def panel(self, x, y, w, h, color=NAVY, fill=BL):
        self.rect(x, y, w, h, fill=fill, stroke=color, rad=1.3, lw=0.32)
        self.rect(x - 0.05, y + 0.8, 1.1, h - 1.6, fill=color, rad=0.35)

    def draw_die(self, x: float, y: float, n: int, color: str = BLUE, k: float = 8.2):
        """Draw authentic rounded six-sided die with classic pip dots matching the original rulebook."""
        fill_map = {
            BLUE: 'E4EEFC',
            RED: 'FDEAE6',
            '4A5563': 'F8F7F4',
            OCHRE: 'FCF4D8',
        }
        dot_map = {
            BLUE: BLUE,
            RED: RED,
            '4A5563': '2E353E',
            OCHRE: '9A6B0A',
        }
        bg = fill_map.get(color, 'F8F7F4')
        dc = dot_map.get(color, color)
        self.rect(x, y, k, k, fill=bg, stroke=color, rad=k * 0.13, lw=max(0.28, k * 0.044))
        dots = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}
        c = self.c
        c.saveState()
        c.setFillColor(hx(dc))
        for d in dots[n]:
            cx = x + k * (0.245 + 0.255 * (d % 3))
            cy = PH - y - k * (0.245 + 0.255 * (d // 3))
            c.circle(cx, cy, k * 0.088, fill=1, stroke=0)
        c.restoreState()

    def draw_site(self, x: float, y: float, label: str, dice: list[tuple[int, str]],
                  color: str = NAVY, w: float = 40.0, h: float = 18.0, tag: str | None = None):
        """Draw authentic 3-slot site diagram matching original rulebook (header bar + 3 slots + pip dice)."""
        hdr_h = min(5.1, h * 0.29)
        self.rect(x, y, w, h, fill=color, rad=1.4)
        self.rect(x + 0.45, y + hdr_h, w - 0.9, h - hdr_h - 0.45, fill='FDFBF7', rad=1.05)
        self.put(x + 2.0, y + (hdr_h - 2.45) * 0.46, label, 2.55, 'm', WHITE)
        if tag:
            self.rect(x + w - 7.0, y + 0.5, 5.8, hdr_h - 1.0, fill=BLUE if tag == '美' else RED, stroke=GOLD, rad=0.75, lw=0.15)
            self.put(x + w - 4.1, y + (hdr_h - 2.2) * 0.46, tag, 2.25, 'm', 'FFFFFF', align='center')
        slot_area_y = y + hdr_h + 0.75
        slot_h = h - hdr_h - 1.85
        slot_w = (w - 3.0) / 3.0
        for i in range(3):
            sx = x + 1.1 + i * (slot_w + 0.4)
            self.rect(sx, slot_area_y, slot_w, slot_h, fill='F0E8D8', stroke='B7AA90', rad=0.65, lw=0.19)
            if i < len(dice):
                d_sz = min(slot_w - 1.3, slot_h - 1.1)
                self.draw_die(sx + (slot_w - d_sz) / 2, slot_area_y + (slot_h - d_sz) / 2, dice[i][0], dice[i][1], k=d_sz)

    def draw_rail_link(self, x1: float, x2: float, y: float, blocked: bool = False):
        """Draw railroad track with sleepers matching original page 5 battle diagram."""
        clr = '7A7265' if blocked else '3B352D'
        self.line(x1, y, x2, y, clr, 0.55)
        step = 2.0
        cx = x1 + 1.4
        while cx < x2 - 0.8:
            self.line(cx, y - 1.15, cx, y + 1.15, clr, 0.35)
            cx += step

    def table(self, x, y, widths, rows, heights, clr=NAVY, z=2.32, lh=3.25, head=2.38, align='', pad=1.35):
        w = sum(widths); h = sum(heights)
        self.rect(x, y, w, h, fill='F8F5EE', rad=0.9)
        cy = y
        for j, row in enumerate(rows):
            hh = heights[j]
            if j == 0:
                self.rect(x, cy, w, hh, fill=clr, rad=0.6)
            elif j % 2 == 0:
                self.rect(x + 0.1, cy, w - 0.2, hh, fill='F0ECE3')
            if j > 1:
                self.line(x + 0.1, cy, x + w - 0.1, cy, 'CBB991', 0.14)
            cx = x
            for i, cell in enumerate(row):
                if i and j:
                    self.line(cx, cy, cx, cy + hh, 'CBB991', 0.12)
                cw_i = widths[i]
                fs = head if j == 0 else z
                ff = 'm' if (j == 0 or i == 0) else 'r'
                ink = WHITE if j == 0 else INK
                mode = 'c' if j == 0 else (align[i] if i < len(align) else 'l')
                lns = []
                for seg in str(cell).split('\n'):
                    lns.extend(self.wrap_runs(seg, cw_i - pad * 2, fs, ff, ink))
                th = (len(lns) - 1) * lh + fs
                if th > hh - 0.5:
                    self.warnings.append(f'CROWD p{self.page} y={cy:.1f}: {str(cell)[:20]}')
                ty = cy + (hh - th) * 0.48
                for rparts in lns:
                    rw_l = sum(self.wid(a, fs, b) for a, b, _ in rparts)
                    tx = cx + ((cw_i - rw_l) / 2 if mode == 'c' else pad)
                    k = 0
                    while k < len(rparts):
                        fn, kk = rparts[k][1], rparts[k][2]
                        m = k
                        while m < len(rparts) and (rparts[m][1], rparts[m][2]) == (fn, kk): m += 1
                        tx += self.put(tx, ty, ''.join(u[0] for u in rparts[k:m]), fs, fn, kk)
                        k = m
                    ty += lh
                cx += cw_i
            cy += hh
        return cy


def build_all():
    b = RuleBuilder(BOOK_PDF)

    # ===================== PAGE 1: COVER & OVERVIEW =====================
    b.begin(1, '游戏背景、配件与核心机制')
    b.rect(8.7, 8.7, PW - 17.4, 54.0, fill=DEEP_NAVY)
    b.rect(8.7, 62.7, PW - 17.4, 1.8, fill=LIGHT_GOLD)
    # Top-left archival seal (matching original p1)
    b.rect(17.5, 19.0, 17.5, 17.5, fill=CRIMSON, stroke=LIGHT_GOLD, lw=0.5, rad=1.2)
    b.put(26.25, 22.0, '天命', 4.0, 's', WHITE, align='center')
    b.put(26.25, 28.6, '国运', 4.0, 's', WHITE, align='center')
    # Top-right 4 faction pip dice showcase (matching original p1)
    b.draw_die(168.0, 18.0, 6, BLUE, k=8.6)
    b.draw_die(178.4, 18.0, 6, RED, k=8.6)
    b.draw_die(168.0, 28.4, 2, '4A5563', k=8.6)
    b.draw_die(178.4, 28.4, 4, OCHRE, k=8.6)

    b.put(PW / 2, 14.5, '战 略 布 局 版  ·  简 体 中 文 正 式 规 则 书', 2.65, 'm', LIGHT_GOLD, align='center', tracking=0.25)
    b.put(PW / 2, 22.8, '中 国 之 命 运', 11.2, 's', WHITE, align='center', tracking=0.65)
    b.line(48, 39.2, PW - 48, 39.2, LIGHT_GOLD, 0.35)
    b.put(PW / 2, 41.8, "CHINA'S DESTINY :  1927 – 1949", 3.2, 'm', LIGHT_GOLD, align='center', tracking=0.28)
    b.put(PW / 2, 50.0, '近代中国内战与抗日战争 · 双人卡牌驱动历史战略桌游', 2.8, 'r', 'EFE7D2', align='center')
    b.put(PW / 2, 55.8, '玩家人数：2 人（国民政府 vs 中国共产党） ｜ 游戏时间：90–120 分钟 ｜ 7 回合三时期 · 128 张历史卡牌', 2.18, 'm', LIGHT_GOLD, align='center')

    # Clean visual showcase: map + 4 SC cards
    b.draw_img(ASSETS / 'map.jpg', MX, 68.5, 114.0, 74.0, max_px=950, rad=1.4, border=GOLD)
    b.rect(MX, 136.0, 114.0, 6.5, fill='0D213D')
    b.put(MX + 57.0, 137.8, '▲  A2 四大战区（39 地点＋美苏双外交格）16mm 三槽主版图', 2.2, 'm', LIGHT_GOLD, align='center')

    # Right side: 4 SC cards in 2x2 grid
    b.rect(130.5, 68.5, 66.5, 74.0, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.4)
    b.put(163.75, 71.0, '四大阵营卡牌示意', 2.4, 'm', NAVY, align='center')
    samples = [('E05', 134.5, 76.5, '蓝星·0点'), ('L34', 166.0, 76.5, '红星·驻场*'), ('M01', 134.5, 110.5, '黄星·日军'), ('C00', 166.0, 110.5, '外交·4–6点')]
    cw_s, ch_s = 22.8, 22.8 * (835 / 600)
    for cid, cx, cy, lbl in samples:
        b.draw_img(SC_CARDS / f'{cid}.webp', cx + 2.0, cy, cw_s * 0.85, ch_s * 0.85, max_px=320, rad=0.7, border=GOLD)
        b.put(cx + 11.7, cy + ch_s * 0.85 + 0.9, lbl, 1.95, 'm', INK, align='center')

    # Key innovation banner
    b.panel(MX, 146.5, CW, 17.0, CRIMSON, RO)
    b.put(MX + 4.2, 149.2, '★ 核心设计革新：六面骰标记实力，十面骰裁决战场', 2.85, 's', CRIMSON)
    b.bullets(MX + 4.2, 154.0, CW - 8.4, [
        '场上 16mm 六面骰 (d6) *绝不投掷*！点数 (1–6) 代表兵力与政治厚度；控场与计分只看骰子颜色颗数。',
        '战斗、政变与动员皆掷十面骰 (d10：0–9)，骰面 *0 永远代表 0*（绝非 10），重现近代战场变量！',
    ], z=2.3, lh=3.25, space=0.8, dot_clr=CRIMSON)

    # Left column: 壹、背景 / 右列：贰、配件 + 战略布局版
    b.heading(MX, 167.0, 89.0, '壹、游戏背景与核心博弈', NAVY)
    b.para(MX, 176.2, 89.0,
           '《中国之命运》重现 1927 年宁汉分裂至 1949 年国共决战的二十二年历史洪流。双方分别执掌~国民政府（蓝方）~与^中国共产党（红方）^，在东北、华北、华东（含台湾）与华中四大战区展开政治渗透、铁路会战与美苏外交折冲。',
           z=2.38, lh=3.45)
    b.sub(MX, 196.2, 89.0, '三时期历史演进（7 回合 2＋2＋3）', NAVY, 2.75)
    b.bullets(MX, 202.2, 89.0, [
        '*内战前期（T1–2｜1927–1936）：*地方军阀（白骰）割据，日军（黄骰）盘踞旅大、沈阳、津、青与台湾。常规会战禁打黄骰。',
        '*全面抗战（T3–4｜1937–1945）：*中期无计分牌！进入抗日统一战线，禁国共互打与互政变、只能打黄骰。T4 末执行“1945 日本投降”。',
        '*国共决战（T5–7｜1945–1949）：*黄骰清空后引爆三大战役、渡江决战与台海攻防。第 7 回合末进行终局总计分。',
    ], z=2.28, lh=3.35, space=1.1, dot_clr=BLUE)

    b.panel(MX, 236.5, 89.0, 27.5, NAVY, BL)
    b.put(MX + 3.8, 239.2, '设计师提示：40 颗骰池的“战略取舍”', 2.55, 'm', NAVY)
    b.para(MX + 3.8, 244.0, 81.4,
           '全图共有 39 个中国地点＋2 个外交格（共 123 个骰槽），但红蓝双方各仅 40 颗骰子！单骰极易被对手塞入 1 骰追平或政变夺取；稳控枢纽需投入双骰（≥7 点防并骰），意味着你无法守住每一寸土地，必须果断取舍。',
           z=2.24, lh=3.32)

    rx, rw = MX + 94.0, 90.0
    b.heading(rx, 167.0, rw, '贰、游戏配件清单', CRIMSON)
    b.table(rx, 176.2, [24.0, 12.0, 54.0], [
        ['配件名称', '数量', '规格与用途说明'],
        ['A2 主版图', '1 张', '四大战区 39 格、美苏 2 外交格与五指挥轨'],
        ['蓝／红骰', '各 40 颗', '16mm d6（1–6 点实力标记，不投掷）'],
        ['军阀白骰', '10 颗', '中立割据（蓝白同格助蓝防御当炮灰）'],
        ['日军黄骰', '20 颗', 'T1 在场，T4 末日本投降全数退场'],
        ['十面判定骰', '2 颗', 'd10（0–9，0 为零），供会战／政变／动员'],
        ['历史与计分牌', '128 张', '外交 1＋前期 38＋中期 41＋后期 48 张'],
        ['轨道指示物', '8 枚', '国运×1、回合×1、行动轮×1、警戒×1、战功×2、动员×2'],
    ], [6.2, 6.4, 6.4, 6.4, 6.4, 6.4, 6.4, 6.8], clr=NAVY, z=2.12, lh=2.95, head=2.22, align='ccl', pad=1.0)

    b.panel(rx, 230.0, rw, 23.0, OCHRE, OCHRE_BG)
    b.put(rx + 3.8, 232.6, '天命国运轨（VP 拔河计分制）', 2.55, 'm', OCHRE)
    b.para(rx + 3.8, 237.2, rw - 7.6,
           '双方共用 1 枚国运标记，开局置于 *0*。蓝方得分向左移、红方得分向右移，净差额直接抵销。任何一刻踏入任一方 *20 VP* 终点即刻获胜！',
           z=2.24, lh=3.28)

    # New graphic marker strip
    b.rect(rx, 255.8, rw, 20.5, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.1)
    b.put(rx + 3.0, 257.8, '全新复古图符标记（桌面与网页版同步）', 2.25, 'm', NAVY)
    mk_list = [
        ('field-star.webp', '实体战场 ★'),
        ('field-removed.webp', '已移除战场'),
        ('rail-broken.webp', '铁路破坏'),
        ('mob-red.webp', '红方动员'),
        ('mob-blue.webp', '蓝方动员'),
    ]
    for i, (fn, lbl) in enumerate(mk_list):
        mx_i = rx + 2.6 + i * 17.4
        b.draw_img(ASSETS / 'markers' / fn, mx_i + 2.5, 261.8, 10.2, 10.2, max_px=160, jpeg=False)
        b.put(mx_i + 7.6, 272.6, lbl, 1.85, 'm', INK, align='center')

    b.footer()
    b.end()

    # ===================== PAGE 2: BOARD & 1927 SETUP =====================
    b.begin(2, '版图结构与 1927 开局设置')
    b.header('版图结构与 1927 开局设置')
    b.heading(MX, 20.0, CW, '参、版图结构、地点与铁路连线', NAVY)
    b.rect(MX, 28.8, CW, 24.5, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.2)
    b.draw_site(MX + 3.0, 31.2, '26 ★ 南京', [(6, BLUE), (1, BLUE)], GREEN, w=40.5, h=16.8, tag='美')
    b.put(MX + 23.25, 49.4, '地点编号、战场、外援与三个骰槽', 2.05, 'm', TAN, align='center')
    b.para(MX + 47.0, 31.0, CW - 50.0,
           '39 个中国地点分属 *东北（紫）*、*华北（橘）*、*华东（青）* 及 *华中（赭红）*。*★* 代表当前实体战场，影响政变、会战与计分，与铁路或控制权分开判定。\n'
           '全图含 *28 格铁路*、*11 格非铁路*（共 31 段铁路连线）。陆路、跨江及跨海线表示直接相邻；攻打铁路格时，援军可沿未敌控且未破坏的铁路远援。两外交格独立于战区外，向带“[美]”或“[苏]”标记的地点投射外援。',
           z=2.3, lh=3.35)

    b.heading(MX, 56.2, CW, '肆、1927 年开局设置（五步骤）', CRIMSON)
    b.bullets(MX, 65.2, CW, [
        '*步骤一　准备轨道与骰池：*国运、双方战功与政经动员皆置 0，回合置 1，行动轮置头条，警戒置 5。备妥蓝 40、红 40、白 10、黄 20 颗 d6 及 2 颗 d10。',
        '*步骤二　发放手牌：*将 *C00《美苏外交牌》* 正面朝上交红方（不计手牌上限）。洗匀前期 38 张牌，双方各抽 8 张；中期 41 张、后期 48 张分开备用。',
        '*步骤三　摆放固定起始骰（24 颗）：*依下表放置；地名后的数字为骰面朝上的点数。',
    ], z=2.3, lh=3.25, space=0.85, dot_clr=CRIMSON)

    b.table(MX, 86.0, [30.0, 26.0, 128.0], [
        ['势力', '颗数／点数', '起始地点与骰面点数'],
        ['地方军阀（白）', '7 颗／14 点', '06 沈阳 2、13 北平 2、18 太原 3、20 济南 2、31 西安 2、32 洛阳 1、39 长沙 2'],
        ['日本军队（黄）', '5 颗／10 点', '06 沈阳 1、09 旅大 3、14 天津 1、21 青岛 1、30 台湾 4'],
        ['国民政府（蓝）', '6 颗／13 点', '25 蚌埠 1、26 南京 4、27 上海 3、29 杭州 2、37 武汉 2、美国外交格 1'],
        ['共产党（红）', '6 颗／10 点', '28 皖南 1、35 南阳 1、36 大别山 2、38 南昌／井冈山 3、39 长沙 1、苏联外交格 2'],
    ], [6.2, 6.8, 6.8, 6.8, 6.8], clr=NAVY, z=2.24, lh=3.1, head=2.3, align='ccl')

    b.sub(MX, 123.0, CW, '步骤四　轮选四个开局战场（固定 13 格 ＋ 自选 4 格 ＝ 开局 17 ★）', NAVY, 2.8)
    b.para(MX, 129.0, CW,
           '检视手牌后，红蓝各取两枚战场标记，依 *红 → 蓝 → 红 → 蓝* 顺序各放一枚。轮到你时，在尚未放过标记的战区任选 1 个非固定中国地点设为实体 ★（无须己骰，每区只选一次，不花 OP）。原版纸图先遮住 08 锦州、19 延安、20 济南、36 大别山的印刷星号。',
           z=2.3, lh=3.3)
    b.table(MX, 142.8, [28.0, 82.0, 48.0, 26.0], [
        ['战区（编号）', '固定起始战场（共 13 ★）', '非铁路地点编号', '选完后 ★'],
        ['东北 (01–09)', '02 哈尔滨、04 长春、06 沈阳', '01、03', '4 ★'],
        ['华北 (10–19)', '12 张家口、13 北平、14 天津、18 太原', '10、15、17、19', '5 ★'],
        ['华东 (20–30)', '23 徐州、26 南京、27 上海', '22、24、28、30', '4 ★'],
        ['华中 (31–39)', '31 西安、33 郑州、37 武汉', '36', '4 ★'],
    ], [6.2, 6.6, 6.6, 6.6, 6.6], clr=OCHRE, z=2.24, lh=3.05, head=2.28, align='clcc')

    b.sub(MX, 179.5, CW, '步骤五　自由部署影响力（先选战场，再配点）', CRIMSON, 2.8)
    b.para(MX, 185.5, CW, '双方均不得在 *30 台湾* 或 *美苏外交格* 自由配点，须遵守三槽上限与满 6 点溢位规则（见第 3 页）。', z=2.3, lh=3.3)
    b.panel(MX, 192.2, 89.5, 42.5, RED, RO)
    b.put(MX + 4.0, 195.2, '① 红方先分配 7 点', 2.8, 's', RED)
    b.bullets(MX + 4.0, 200.8, 81.5, [
        '非铁路地点及 *38 南昌／井冈山* 可集中配点，无须相邻。',
        '其余铁路地点无须相邻限制，但每处最多 *1 点*，四区合计最多选 *3 处*。',
        '*示例：*上海、南京、武汉各放 1 点后，余下 4 点可全放延安或分散至多处非铁路格。',
    ], z=2.26, lh=3.32, space=1.4, dot_clr=RED)

    b.panel(MX + 94.5, 192.2, 89.5, 42.5, BLUE, BL)
    b.put(MX + 98.5, 195.2, '② 蓝方后分配 6 点', 2.8, 's', BLUE)
    b.bullets(MX + 98.5, 200.8, 81.5, [
        '华东、华中可放在已有蓝骰或直接相邻格（南京蓝 4 加 3 点变为蓝 6＋蓝 1）。',
        '华北、东北合计最多 *2 点*，每格最多 *1 点*；可无视相邻，但禁放日军控制格。',
        '*示例：*华北放 1 点，东北最多再放 1 点；华北放 2 点则东北不能配点。',
    ], z=2.26, lh=3.32, space=1.4, dot_clr=BLUE)

    b.panel(MX, 239.0, CW, 36.5, GREEN, GREEN_BG)
    b.put(MX + 4.0, 241.8, '战略布局版 · 关键升级一览（与原版差异速记）', 2.65, 's', GREEN)
    b.bullets(MX + 4.0, 247.4, CW - 8.0, [
        '*取消回合星数增减上限：*同一回合可在同区或跨区不限次数建立、移除或转移 ★，盘面即完整状态，零记账负担。',
        '*新增永久“破坏／修复铁路”：*每段 2 OP（4 OP 可两段），仅阻断铁路远援与机动，不改变控制权或直接相邻关系。',
        '*128 张完整牌库：*在 120 张基础上新增 8 张扩展卡（E37–E38、M39–M41、L46–L48），强化铁路／农村与星位博弈。',
        '*平衡修订：*蓝白全期同阵营、中期禁国共互政变、停战区开放政变／支援且事件会战守方禁协防、1945 受降东北红 1／关内蓝 1／台湾蓝 2（M17 再＋1）。',
    ], z=2.2, lh=3.18, space=0.85, dot_clr=GREEN)
    b.end()

    # ===================== PAGE 3: DICE, WARLORDS & CARDS =====================
    b.begin(3, '三槽控制权、军阀白骰与卡牌系统')
    b.header('三槽控制权、军阀白骰与卡牌系统')
    b.heading(MX, 20.0, CW, '伍、三槽六面骰实力、控制权与“满 6 点溢位”铁律', NAVY)
    # Authentic 4-box pip dice panel matching original p3
    b.rect(MX, 29.0, CW, 27.5, fill=IVORY, stroke=GOLD, lw=0.35, rad=1.3)
    boxes = [
        ('26 ★ 南京', '蓝方控制 (1:0)', '单骰脆弱，易遭抢平', BLUE, [(6, BLUE)]),
        ('26 ★ 南京', '蓝方稳控 (2:0)', '满 6+1 溢位，≥7 防并骰', BLUE, [(6, BLUE), (1, BLUE)]),
        ('27 ★ 上海', '无人控制 (1:1平手)', '点数 6>1 但颗数 1=1', TAN, [(6, BLUE), (1, RED)]),
        ('37 ★ 武汉', '蓝方控制 (2:1)', '三槽已满，外部禁挤入', BLUE, [(6, BLUE), (1, BLUE), (5, RED)]),
    ]
    bw = (CW - 15.0) / 4
    for i, (t1, t2, t3, clr, dlist) in enumerate(boxes):
        bx = MX + 3.0 + i * (bw + 3.0)
        b.draw_site(bx, 31.2, t1, dlist, NAVY, w=bw, h=16.8)
        b.put(bx + bw / 2, 49.4, t2, 2.15, 'm', clr, align='center')
        b.put(bx + bw / 2, 52.8, t3, 1.85, 'r', MUTED, align='center')

    # Left column: 伍 rules + 陆 Warlords + 转移前 (matching original p3 2-column magazine layout!)
    lx, lw = MX, 89.0
    rx, rw = MX + 94.0, 90.0
    b.bullets(lx, 59.5, lw, [
        '*单格三槽上限：*每个地点（含外交格）四色骰子合计最多 *3 颗*。三槽已满时，未在场颜色无法通过常规放点挤入。',
        '*控制权判定（只看颗数、不看点数）：*某色（红、蓝或黄）骰子颗数*严格大于*格内其余每一种颜色（1:0、2:0、3:0、2:1）即控制该地；最高颗数并列（1:1、1:1:1）则无人控制！',
        '*满 6 点溢位生新骰：*常规放置禁止自行拆并骰。新增点数须先加在同一颗未满 6 点的己骰上；唯有当每颗己骰皆已满 6 点且有空槽时，再 +1 点才放入新的 1 点骰。',
        '*7 点防并线与 40 颗骰池：*部分事件允许把敌方总点数 ≤6 的多骰合并为 1 颗，养至 ≥7 点即可免疫；备池归零却须放新骰时，必须从版图他处拔除 1 颗己骰调用。',
    ], z=2.24, lh=3.22, space=0.85, dot_clr=NAVY)

    b.heading(lx, 121.0, lw, '陆、地方军阀（白骰 10 颗）与蓝白同阵营', '4A5563', h=7.0, z=3.25)
    b.bullets(lx, 129.8, lw, [
        '*1. 中立割据：*单独白骰或 [蓝1]+[白1] 平手均不算蓝方控制，计分时不计入蓝方。',
        '*2. 永不跨格支援：*无论进攻或防守，双方一律禁止调动其他地点的白骰跨格支援。',
        '*3. 同格联防＋炮灰特权：*红攻蓝白同格时，白骰点数自动加入蓝方战力；蓝方承担伤亡时有权优先扣除同格白骰！',
        '*4. 蓝白同阵营（全期禁打禁政变）：*任何回合~蓝方~皆不可对白骰发动会战或政变（历史事件照牌面；“白＋红”同格蓝只打红）。^红方^不限（前／后期可打白，全期可政变白）。',
    ], z=2.18, lh=3.12, space=0.8, dot_clr='4A5563')

    # Left bottom: 转移前 with authentic pip dice!
    b.panel(lx, 196.5, lw, 78.5, GOLD, IVORY)
    b.put(lx + 3.6, 199.5, '转移前　青岛是战场，南京是一般格', 2.8, 'm', NAVY)
    b.draw_site(lx + 3.6, 206.0, '21 ★ 青岛', [(2, BLUE), (1, BLUE), (1, RED)], GREEN, w=39.0, h=17.5, tag='美')
    b.draw_site(lx + 46.2, 206.0, '26  南京', [(4, RED)], GREEN, w=39.0, h=17.5, tag='美')
    b.put(lx + 23.1, 225.2, '蓝方控制（2 比 1）', 2.2, 'm', BLUE, align='center')
    b.put(lx + 65.7, 225.2, '红方控制（1 比 0）', 2.2, 'm', RED, align='center')
    b.para(lx + 3.6, 231.5, lw - 7.2,
           '此例中，南京的 ★ 已在先前回合移除。青岛虽由蓝方控制，但两地均有红骰，红方可花 *4 OP* 将 ★ 从青岛移到南京。\n'
           '若蓝方先通过政变收编青岛唯一的红骰，红方便无法从青岛转移战场，即使红方仍控制南京。\n'
           '@行动规则见第 4 页，计分结果见第 7 页。@',
           z=2.24, lh=3.35, gap=1.4)

    # Right column: 柒、卡牌解剖 (with 3 real SC card images!) + 转移后 with authentic pip dice!
    b.heading(rx, 59.5, rw, '柒、卡牌解剖与四种阵营星徽规则', CRIMSON, h=7.0, z=3.25)
    b.rect(rx, 68.5, rw, 44.5, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.1)
    sample3 = [('M17', '蓝星·驻场*'), ('M08', '黄星·0点日军'), ('L03', '计分牌·禁留手')]
    c3w, c3h = 25.0, 25.0 * (835 / 600)
    for i, (cid, lbl) in enumerate(sample3):
        cx = rx + 3.5 + i * 29.0
        b.draw_img(SC_CARDS / f'{cid}.webp', cx, 70.6, c3w, c3h, max_px=340, rad=0.7, border=GOLD)
        b.put(cx + c3w / 2, 70.6 + c3h + 1.2, lbl, 2.0, 'm', INK, align='center')
    b.put(rx + rw / 2, 109.2, '左上绶带：星徽＋点数(0–4)＋时期 ｜ 标题尾「*」：事件后移出游戏', 1.92, 'r', MUTED, align='center')

    b.table(rx, 115.5, [22.0, 68.0], [
        ['阵营星徽', '出牌选择权与事件触发铁律'],
        ['白星\n(中立/军阀)', '红蓝任一方打出，皆可自由二选一：“使用行动点数 (OP)”或“发动事件”。'],
        ['蓝星 / 红星', '己方牌二选一；打出对手牌只能用 OP 且*强制触发对手事件*（自选先后；投入动员轨可合法压制对手事件！）。'],
        ['黄星\n(日本军队)', '双方打出皆只能用 OP 且*必定强制触发日军事件*（动员也无法压掉！）；目标选择权一律归“未出牌对手”。'],
        ['计分牌\n(无点数)', '前期 4 张、后期 4 张。须在当回合头条或行动轮打出并移出游戏，回合末留手者立即战败！'],
    ], [6.2, 11.2, 16.5, 16.5, 13.0], clr=NAVY, z=2.14, lh=3.05, head=2.22, align='cl', pad=1.1)

    b.panel(rx, 182.0, rw, 35.0, OCHRE, OCHRE_BG)
    b.put(rx + 3.6, 184.8, '「*」移出游戏标记  vs  金章「[驻场]」持续牌', 2.45, 'm', OCHRE)
    b.bullets(rx + 3.6, 190.2, rw - 7.2, [
        '标题尾带 *「\\*」* 的卡牌：作为事件触发结算后永久移出游戏；若仅用点数未发事件则进入弃牌堆，洗牌后可再抽到。',
        '带 *「[驻场]」* 金章：事件触发后亮面停留场上持续改变规则，直到被特定卡牌取消或时期结束。',
    ], z=2.15, lh=3.12, space=0.9, dot_clr=OCHRE)

    # Right bottom: 转移后 with authentic pip dice!
    b.panel(rx, 221.0, rw, 54.0, NAVY, BL)
    b.put(rx + 3.6, 224.2, '转移后　只有战场标记移到南京', 2.8, 'm', NAVY)
    b.draw_site(rx + 3.6, 231.0, '21  青岛', [(2, BLUE), (1, BLUE), (1, RED)], GREEN, w=39.5, h=17.5, tag='美')
    b.draw_site(rx + 46.8, 231.0, '26 ★ 南京', [(4, RED)], GREEN, w=39.5, h=17.5, tag='美')
    b.put(rx + 23.35, 250.4, '蓝方仍控制青岛', 2.25, 'm', BLUE, align='center')
    b.put(rx + 66.55, 250.4, '红方仍控制南京', 2.25, 'm', RED, align='center')
    b.para(rx + 3.6, 257.2, rw - 7.2, '战略转移不改变控制权、影响力与警戒，也不立即计分；可同区或跨区转移，两端同时生效。', z=2.18, lh=3.2)
    b.end()

    # ===================== PAGE 4: TURN FLOW, PLACEMENT, MOBILIZATION, LAYOUT & RAIL =====================
    b.begin(4, '回合流程、放置影响力、动员、战略布局与铁路破修')
    b.header('回合流程、放置影响力、政经动员与战略布局')
    b.heading(MX, 20.0, CW, '捌、七回合三时期与每回合五阶段', NAVY)
    b.table(MX, 29.0, [24.0, 14.0, 26.0, 14.0, 38.0, 68.0], [
        ['时期', '回合', '牌库扩充', '补满', '基本出牌数', '会战限制与计分'],
        ['内战前期', '1、2', '前期 38 张', '8 张', '7 张（头条＋AR1–6）', '禁打黄骰，前期 4 张计分牌'],
        ['全面抗战', '3、4', '加入中期 41 张', '9 张', '8 张（头条＋AR1–7）', '只打黄骰，中期无新增计分牌'],
        ['国共决战', '5–7', '加入后期 48 张', '10 张', '9 张（头条＋AR1–8）', '后期 4 张计分牌，华东可直胜'],
    ], [6.2, 6.4, 6.4, 6.4], clr=NAVY, z=2.18, lh=3.0, head=2.24, align='cccccl')

    b.bullets(MX, 57.5, CW, [
        '*1 补牌：*T3、T5 先洗入新时期牌再补满手牌；外交牌不计上限。牌库抽空洗匀弃牌重组。',
        '*2 头条：*各暗选一张同时亮牌，只发事件（外交牌禁作头条）；依印制点数 4→0 结算，计分牌最后，同点红先。动员第 4 格领先者可后选。',
        '*3 行动轮：*每轮红先蓝后，各出一张手牌或亮面外交牌执行事件或一种 OP 行动。通常留 1 张至下回合，计分牌禁留手。动员第 8 格领先者可打留牌执行 AR9。',
        '*4 战功与休兵：*战功领先方获得差额 VP 后双方归零；若原本双方皆为 0，警戒下降 1 格。',
        '*5 推进回合：*T4 末执行日本受降，T7 末进行终局计分；其余回合进入下一回合。',
    ], z=2.28, lh=3.25, space=0.85, dot_clr=CRIMSON)

    b.heading(MX, 88.5, CW, '玖、点数行动 ①：放置影响力', BLUE)
    b.para(MX, 97.6, CW,
           '0 OP 不能放置影响力。限中国境内已有己骰或直接相邻格（可跨江跨海，不可沿铁路跳格），须有空槽或己骰未满 6 点。境内全无己骰时，蓝可从南京、红可从延安或南昌／井冈山重建。\n'
           '*逐点计价：*己控、无人控制或仅白骰地点 *1 OP／点*；对手或日军控制地点 *2 OP／点*。放骰使颗数追平后，后续点数立即恢复 1 OP。例：目标格仅 1 蓝骰，红先花 2 OP 放红 1 追平，再花 1 OP 加至红 2。',
           z=2.3, lh=3.35)

    b.heading(MX, 117.5, CW, '拾、点数行动 ④：政经动员（每回合一次，第 2 格领先者可两次）', OCHRE)
    b.para(MX, 126.5, CW, '投入一张有效 OP 达下一格门槛的牌（外交牌与 0、1 OP 牌禁投）。*投入对手红／蓝牌可合法压制该事件*；黄牌无法压制，须先结算有效日军事件。掷 1d10（0 为零）达标则前进一格：', z=2.28, lh=3.3)
    b.table(MX, 136.0, [14.0, 18.0, 20.0, 132.0], [
        ['格', 'OP', 'd10 门槛', '首达／次达 VP 或领先特权（仅领先对手时生效，被追上即失效）'],
        ['1 / 3', '2 OP', '≥ 5', '第 1 格首达 +2 VP／次达 +1 VP；第 3 格首达 +2 VP／次达 0 VP'],
        ['2 / 4', '2 OP', '≥ 3', '第 2 格 ★ 每回合可投动员两次；第 4 格 ★ 头条由对手先亮牌，自己后选'],
        ['5 / 7', '3 OP', '≥ 5', '第 5 格首达 +3 VP／次达 +1 VP；第 7 格首达 +4 VP／次达 +2 VP'],
        ['6 / 8', '3 / 4 OP', '≥ 3 / 7', '第 6 格 ★ 回合末可弃留牌（计分牌除外）；第 8 格 ★ 可打出留牌多执行 1 次额外行动轮'],
    ], [6.2, 6.8, 6.8, 6.8, 6.8], clr=OCHRE, z=2.22, lh=3.05, head=2.28, align='cccl')

    b.heading(MX, 173.5, CW, '拾之一、点数行动 ⑤ 战略布局  ＆  ⑥ 永久破坏／修复铁路', CRIMSON)
    b.para(MX, 182.6, CW, '每次出牌只能从放置影响力、会战、政变、动员、战略布局或铁路破修中择一执行。战略布局限有己骰的中国地点（无须控制，停火区可用，余点作废，强制事件照常结算）。', z=2.28, lh=3.3)

    # 3 strategic layout boxes
    lw3 = (CW - 6.0) / 3
    cards_ly = [
        ('移除战场', '2 OP', '移除 1 个实体 ★ 变为一般格。即使是固定起始战场或本区最后一个 ★，也可移除。', BLUE),
        ('建立战场', '3 OP', '选 1 个一般格加上 ★ 成为实体战场。可重建曾移除的战场，也可在零战场区建立。', CRIMSON),
        ('战略转移', '4 OP', '将 1 个实体 ★ 移到另一一般格。两端须有己骰，可同区或跨区、不必相邻。', NAVY),
    ]
    for i, (ttl, cost, desc, clr) in enumerate(cards_ly):
        bx = MX + i * (lw3 + 3.0)
        b.rect(bx, 192.0, lw3, 27.5, fill=IVORY, stroke=clr, lw=0.34, rad=1.2)
        b.rect(bx, 192.0, lw3, 7.2, fill=clr, rad=0.9)
        b.put(bx + 3.2, 194.2, ttl, 2.75, 's', WHITE)
        b.put(bx + lw3 - 3.2, 194.3, cost, 2.55, 'm', LIGHT_GOLD, align='right')
        b.para(bx + 3.2, 202.0, lw3 - 6.4, desc, z=2.26, lh=3.35)

    # Permanent rail cut/repair box
    b.panel(MX, 224.0, CW, 49.0, GREEN, GREEN_BG)
    b.draw_img(ASSETS / 'markers' / 'rail-broken.webp', MX + 4.5, 228.5, 13.5, 13.5, max_px=180, jpeg=False)
    b.put(MX + 21.0, 228.2, '点数行动 ⑥：破坏／修复铁路（永久生效 · 每回合不限次数）', 2.85, 's', GREEN)
    b.bullets(MX + 21.0, 234.0, CW - 25.0, [
        '*费用与上限：*破坏或修复每段各需 *2 OP*（使用 *4 OP* 牌可单次连续操作两段，余点作废）。',
        '*合法目标：*全图共 *31 段*铁路，限*至少一端有己方骰*即可；不限控制权、停火区可执行、不改警戒与时期。',
        '*永久保留：*被破坏路段永久维持中断，直到被 OP 修复或 *L43《铁路抢修》* 全清。',
        '*阻断范围：*仅阻断 *“铁路远援”与“铁路机动”*；两端点仍视为直接相邻，不阻断放置影响力、不改变控制权。',
        '*M35《黄河决堤》限制：*驻场期间锁定 *23-34、33-34* 两段，不可用 OP 修复，须由 L43 解除。',
    ], z=2.26, lh=3.3, space=1.15, dot_clr=GREEN)
    b.put(MX + 4.5, 266.2, '星数无回合增减限制：所有战区 ★ 数量均无每回合增减上限，可连续建立、转移或减至零战场，跨回合永久保留。', z=2.22, f='m', clr=NAVY)
    b.end()

    # ===================== PAGE 5: JOINT BATTLE & RAIL SUPPORT =====================
    b.begin(5, '联合会战与铁路支援')
    b.header('点数行动 ②：联合会战与铁路支援')
    b.heading(MX, 20.0, CW, '拾壹、点数行动 ②：联合会战（0–4 Ops，《外交牌》4–6 Ops）', CRIMSON)

    # Diagram: Jinpu Rail support (authentic pip dice + railroad sleepers matching original p5!)
    b.rect(MX, 29.0, CW, 41.0, fill=IVORY, stroke=GOLD, lw=0.35, rad=1.2)
    b.put(MX + 4.0, 31.2, '【图解：津浦铁路会战支援与敌控／断轨阻断】  例：红方 2 OP 攻 23 徐州 ★（最多调 N＝2 格外部支援）', 2.32, 'm', NAVY)
    nodes_r = [
        (16.5, '13 ★ 北平 (蓝控2:1)', [(4, BLUE), (2, BLUE), (3, RED)], '× 被蓝方2:1控制\n红3被锁死且阻断铁路', NAVY, '7A4D45'),
        (62.2, '14 ★ 天津 (红控1:0)', [(4, RED)], '● 支援① (+4点)\n沿铁路穿过1:1济南远援', RED, RED),
        (107.9, '20 ★ 济南 (1:1平手)', [(5, BLUE), (2, RED)], '● 支援② (+2点)\n1:1平手格可支援可通车', TAN, GREEN),
        (153.6, '23 ★ 徐州 (目标战场)', [(3, BLUE)], '★ 守方蓝3＋相邻协防\n济南蓝5免费协防守方', GREEN, BLUE),
    ]
    sw_n = 39.2
    for i, (nx, nm, dlist, ds, hclr, tclr) in enumerate(nodes_r):
        if i < 3:
            b.draw_rail_link(nx + sw_n, nx + sw_n + 6.5, 45.8, blocked=(i == 0))
        b.draw_site(nx, 36.2, nm, dlist, hclr, w=sw_n, h=17.5)
        for j, l in enumerate(ds.split('\n')):
            b.put(nx + sw_n / 2, 55.2 + j * 3.1, l, 1.88, 'm' if j == 0 else 'r', tclr if j == 0 else MUTED, align='center')
    b.put(MX + 4.0, 64.8, '※ 若天津–济南或济南–徐州路段已被“破坏铁路”，则天津无法铁路远援（但济南仍直接相邻徐州，双方相邻支援照常）。', 1.98, 'm', GREEN)

    b.sub(MX, 73.2, CW, '1. 三时期交战对象铁律与支援上限', NAVY, 2.75)
    b.bullets(MX, 79.0, CW, [
        '*前期（T1–2 攘外安内）：*禁打日本黄骰！红打蓝（含同格联防白骰）或独立白骰；蓝只打红（*蓝白同阵营，禁打白骰*）。',
        '*中期（T3–4 共同抗战）：*禁国共互打（亦不打白骰、禁互政变），只能攻打日本黄骰！守方仅计战场与相邻合格格黄骰。',
        '*后期（T5–7 国共决战）：*黄骰已退场，红可打蓝或残存白骰，蓝只能打红。',
        '*至少 1 颗参战骰 ＆ N 点＝外部支援上限：*同格己骰自动免费参战；N 点 OP 最多再调集 N 格外部合格己骰（0 OP 须同格已有己骰方可开战）。',
    ], z=2.22, lh=3.18, space=0.75, dot_clr=CRIMSON)

    b.sub(MX, 109.2, CW, '2. 攻守不对称支援与伤亡自由分配', NAVY, 2.75)
    b.bullets(MX, 115.0, CW, [
        '*敌控／断轨阻断 vs 1:1 畅通：*非己方控制格禁止向外支援并切断铁路；*被破坏的铁路段阻断远援*；停火区仍可跨区支援；1:1 平手格既可支援也可通车！',
        '*攻方铁路远援 vs 守方全相邻协防：*攻方 N 格支援可选相邻格或沿畅通铁路不限距远援；守方相邻未敌控同阵营骰自动免费协防（*停战区事件会战守方禁协防*）。',
        '*自由分配己方伤亡：*攻方从参战己骰中自选扣除；守方从目标格守军中自选扣除（蓝白同格仅蓝可先扣白骰；黄／白由未出牌对手代分）。',
    ], z=2.22, lh=3.18, space=0.75, dot_clr=BLUE)

    b.sub(MX, 139.5, CW, '3. 五阶对称 d10（0–9）兵力比血战表', CRIMSON, 2.75)
    b.para(MX, 145.2, CW, 'A＝参战己方点数＋1d10＋适用修正；D＝目标守方点数＋相邻协防点数＋1d10（0 为零）。*凡于实体 ★ 战场分出 ≥2:1 胜负，或任何地点双方总战力皆达 10，警戒立即 +1（单次最多 +1，上限 5）！*', z=2.2, lh=3.15)
    b.table(MX, 153.2, [36.0, 148.0], [
        ['A : D 战力比', '对称裁决结果（伤亡皆由该方玩家自行分配）'],
        ['攻 ≥ 3 : 1\n(A ≥ 3D)', '*【攻方全歼收编】*：目标格守方骰原位换成同点数攻方色！攻方无伤，攻方战功 *+1*。'],
        ['攻 2 : 1\n(2D ≤ A < 3D)', '*【攻方击溃胜】*：目标守方骰扣 max(1, A − 2D) 点；攻方无伤，攻方战功 *+1*。'],
        ['双方 1 : 1\n(A<2D 且 D<2A)', '*【两败俱伤】*（无战功）：一般战双方各扣 *1 点*；主力大战（A≥10 且 D≥10）双方惨烈各扣 *2 点*！'],
        ['被 2 : 1\n(2A ≤ D < 3A)', '*【攻势溃败】*：守方无伤；攻方参战骰扣 max(1, D − 2A) 点！红／蓝守方战功 *+1*。'],
        ['被 3 : 1\n(D ≥ 3A)', '*【反包围歼灭】*：守方无伤；同格攻骰原位换成守方色（对黄／白则移除）；无同格攻骰则支援骰扣 max(2, D − 2A) 点！红／蓝守方战功 *+1*。'],
    ], [6.2, 11.0, 10.4, 11.8, 10.4, 13.5], clr=CRIMSON, z=2.2, lh=3.1, head=2.26, align='cl')

    b.panel(MX, 221.0, CW, 50.0, NAVY, BL)
    b.put(MX + 4.0, 224.0, '实战算例与判例（承上图 “23 徐州 ★” 铁路会战）', 2.65, 's', NAVY)
    b.bullets(MX + 4.0, 230.0, CW - 8.0, [
        '*基础战力：*红方调天津 [红 4]＋济南 [红 2]＝6 点；蓝方徐州 [蓝 3]＋相邻济南 [蓝 5] 协防＝8 点。',
        '*主力大战 1:1：*若红掷 6（A=12）、蓝掷 4（D=12），因双方皆 ≥10 且落入 1:1，触发主力大战双方各扣 2 点（红自选扣 2，蓝徐州剩 1）。',
        '*反包围被 2:1：*若红掷 0（A=6）、蓝掷 6（D=14），D ≥ 2A（14≥12），红反遭溃败扣 max(1, 14−12)=2 点，蓝守方战功 +1！',
        '*0 OP 同格单挑：*零点牌无外部支援，须目标格已有己骰方可开战。',
        '*判例（非战场格）：*若徐州 ★ 已移走仍可会战，分出 2:1 胜负不会单独升高警戒；但双方皆达 10 时无论有无 ★ 警戒仍 +1。',
    ], z=2.24, lh=3.25, space=1.05, dot_clr=NAVY)
    b.end()

    # ===================== PAGE 6: COUP, ALERT & DIPLOMACY =====================
    b.begin(6, '政变、警戒和平轨与美苏外交')
    b.header('政变（公式 B）、警戒和平轨与美苏外交')
    b.heading(MX, 20.0, CW, '拾贰、点数行动 ③：政变（0–4 Ops）与三时期合法目标', NAVY)
    b.para(MX, 29.0, CW,
           '选择同时有“己方骰”与合法“目标骰”的地点（*停战区亦可发动政变*；外交格限打《美苏外交牌》或特定事件时政变）。格内若有 3 颗骰，掷骰前须指明己方哪 1 颗对决目标哪 1 颗。*蓝白同阵营，任何回合蓝方皆禁政变白骰！*',
           z=2.28, lh=3.3)
    b.bullets(MX, 38.0, CW, [
        '*前期（T1–2）：*红方对蓝／白／黄；蓝方对红／黄。',
        '*中期（T3–4 共同抗战禁国共互政变）：*红方仅对黄／白；蓝方*只能对日军黄骰*。',
        '*后期（T5–7 日军已投降无黄骰）：*红方对蓝／白；蓝方*只能对红骰*。',
    ], z=2.26, lh=3.2, space=0.6, dot_clr=CRIMSON)

    b.panel(MX, 53.5, CW, 34.5, CRIMSON, RO)
    b.put(MX + 4.0, 56.2, '政变对决公式（公式 B）与成败生死奖惩（最新平衡修订）', 2.75, 's', CRIMSON)
    b.put(MX + 4.0, 61.8, '发动方 ＝ 1d10 (0–9) ＋ 己方指定骰点数 ＋ 卡牌 Ops (0–4)     vs     目标方 ＝ 1d10 (0–9) ＋ 目标指定骰点数', 2.38, 'm', INK)
    b.bullets(MX + 4.0, 67.5, CW - 8.0, [
        '*成功（发动方 ＞ 目标方）：*目标骰原位改为己方颜色（点数不变）。可用 0 OP 牌发动！',
        '*失败（发动方 ≤ 目标方，平手算失败）：*移除整颗发动骰（事件保护除外）；*非停战区无额外惩罚，停战区 ★ 战场（非白骰）对手立即 +1 VP*！',
        '*★ 战场格（目标非白骰）联动警戒：*非停战区成功警戒 *−1*、失败无惩罚；停战区成功警戒 *+1*（上限 5）、失败对手 *+1 VP*（含中期对黄骰）。*红方对白骰政变、一般格与外交格均无额外影响。*',
    ], z=2.26, lh=3.25, space=0.85, dot_clr=CRIMSON)

    b.heading(MX, 92.5, CW, '拾叁、军事战功轨与大局警戒（和平）轨', OCHRE)
    b.para(MX, 101.6, CW,
           '*军事战功轨（0 → 5）：*会战达成 ≥2:1 胜仗（含攻胜或红／蓝守方反胜；黄／白守方无战功）则战功 *+1*（上限 5）。回合末领先方获得差额 VP 后归零。\n'
           '*大局警戒轨（5 → 1）升降铁律：*① *即时 +1（上限 5）：*实体 ★ 战场 ≥2:1 胜负、主力大战（双方皆 ≥10）、或*停战区*实体 ★ 战场政变（非白骰）成功；② *即时 −1：*非停战区实体 ★ 战场政变（非白骰）成功，或回合末双方战功皆为 0。',
           z=2.28, lh=3.32)
    b.table(MX, 118.0, [14.0, 26.0, 144.0], [
        ['警戒', '局势状态', '分区停火锁定与全面和平终局效果'],
        ['5', '全面烽火', '四大战区皆可自由发动联合会战与政变。'],
        ['4', '华东停火', '华东禁主动发动会战（仍可政变、派兵支援、放置影响力、战略布局、铁路破修与事件）。'],
        ['3', '+华北停火', '华东、华北皆禁主动发动会战（仍可政变、派兵支援）。'],
        ['2', '+东北停火', '华东、华北、东北皆禁主动发动会战（仅华中可主动开战；停火区仍可政变与支援）。'],
        ['1', '全面和平', '国共全面和解（不分时期），游戏*立即结束*！国运领先者获胜（0 VP 平手则持《美苏外交牌》者胜）。'],
    ], [6.2, 6.4, 6.4, 6.4, 6.4, 7.6], clr=OCHRE, z=2.24, lh=3.15, head=2.3, align='ccl')

    b.heading(MX, 161.5, CW, '拾肆、《美苏外交牌》与美苏双外交格', '4D3270')
    b.draw_img(SC_CARDS / 'C00.webp', MX + 1.0, 170.5, 16.5, 16.5 * (835 / 600), max_px=260, rad=0.7, border=GOLD)
    b.bullets(MX + 20.5, 171.6, CW - 20.5, [
        '*开局归属与限制：*开局亮面交红方，不计手牌上限；*禁作头条、禁投政经动员*，仅能于行动轮打出。',
        '*流转与终局加成：*结算后背面朝上传给对手，回合末翻正；终局计分持有者 *+1 VP*（和平停战 0 VP 平手直接胜）。',
    ], z=2.26, lh=3.25, space=1.1, dot_clr='4D3270')

    b.panel(MX, 195.5, 89.5, 41.5, '4D3270', 'F3EFF8')
    b.put(MX + 3.8, 198.0, '模式 ①　折冲大国外交（固定 4 OP）', 2.62, 's', '4D3270')
    b.para(MX + 3.8, 203.0, 81.9,
           '限*美国、苏联外交格*（即使双控仍仅 4 OP），二选一：\n'
           '*• 外交放置影响力：*无须相邻。己方亲善大国且未敌控 *1 OP／点*；对手亲善大国或敌控 *2 OP／点*。\n'
           '*• 外交政变：*同格须有双方骰（中期共同抗战暂停），依公式 B 加 *4 OP*；失败（含平手）撤骰，无额外警戒或 VP 惩罚。',
           z=2.18, lh=3.2, gap=0.6)

    b.panel(MX + 94.5, 195.5, 89.5, 41.5, NAVY, BL)
    b.put(MX + 98.3, 198.0, '模式 ②　强权外援总攻（4–6 OP）', 2.62, 's', NAVY)
    b.para(MX + 98.3, 203.0, 81.9,
           '限*中国 39 格*。基础 4 OP，出牌时*每控 1 个外交格再 +1 OP*。可选：\n'
           '*• 放置影响力：*额外点数限放对应“[美]”或“[苏]”投射点。\n'
           '*• 会战／政变：*可调集 4–6 格支援；政变直接加 4–6 OP。\n'
           '*• 战略布局／铁路破修：*余点作废，外交格不能设战场。',
           z=2.18, lh=3.2, gap=0.6)

    b.table(MX, 240.0, [42.0, 142.0], [
        ['外交格（开局）', '外援投射地点（带 [苏] 或 [美] 标记）'],
        ['苏联 · 莫斯科（红 2）', '01 北满、02 哈尔滨、11 绥远／晋北、19 延安／陕北'],
        ['美国 · 华盛顿（蓝 1）', '14 天津、21 青岛、26 南京、27 上海、29 杭州、30 台湾'],
    ], [6.0, 6.4, 6.4], clr='4D3270', z=2.24, lh=3.1, head=2.28, align='cl')

    b.panel(MX, 261.2, CW, 15.8, GREEN, GREEN_BG)
    b.put(MX + 3.8, 263.8, '战术小贴士：', 2.35, 'm', GREEN)
    b.para(MX + 22.0, 263.8, CW - 26.0, '先用 *2 OP* 移除实体战场，再于后续行动轮在一般格发动政变，无论成败皆不影响警戒也不送 VP；若由卡牌事件在停战区触发会战，攻方可派兵支援、守方禁协防。', z=2.2, lh=3.15)
    b.end()

    # ===================== PAGE 7: 1945 SURRENDER, SCORING & VICTORY =====================
    b.begin(7, '1945 日本投降、区域计分与胜利条件')
    b.header('1945 日本投降、区域计分与胜利条件')
    b.heading(MX, 20.0, CW, '拾伍、第四回合结束：1945 日本无条件投降（平衡修订版三大转换）', CRIMSON)
    sur_boxes = [
        ('① 东北战区 (01–09)', '有黄格各放 红 1', '清除东北所有黄骰。凡有撤除黄骰的东北地点，各放入 *1 颗红 1*（红军先入接收日伪军械）。', RED, RO),
        ('② 关内三战区 (10–29, 31–39)', '有黄格各放 蓝 1', '清除华北、华东（不含台湾）、华中所有黄骰。凡有撤黄的关内格，不论原颗数，*各放 1 颗蓝 1*。', BLUE, BL),
        ('③ 30 台湾光复接收', '蓝 2（M17 再＋蓝 1）', '移除台湾黄骰并放 *蓝 2*；若蓝方驻场卡 *M17《开罗宣言》* 在场，再放 *蓝 1*（仍受三槽限制）。', '0C595B', GREEN_BG),
    ]
    sw3 = (CW - 6.0) / 3
    for i, (ttl, sub_t, desc, clr, bg) in enumerate(sur_boxes):
        bx = MX + i * (sw3 + 3.0)
        b.rect(bx, 29.2, sw3, 35.5, fill=bg, stroke=clr, lw=0.35, rad=1.2)
        b.rect(bx, 29.2, sw3, 7.2, fill=clr, rad=0.9)
        b.put(bx + sw3 / 2, 31.3, ttl, 2.28, 'm', WHITE, align='center')
        b.put(bx + sw3 / 2, 39.0, sub_t, 2.95, 's', clr, align='center')
        b.para(bx + 3.2, 46.2, sw3 - 6.4, desc, z=2.18, lh=3.22)
    b.put(MX + 1.0, 66.8, '附注：受降时残存白骰维持原状；T5–T7 若抽到残留黄星日本牌，其日军事件自动失效，仅作为纯 OP 行动点数牌使用。', 2.15, 'm', TAN)

    # Left column: 拾陆、战区计分
    b.heading(MX, 72.5, 90.0, '拾陆、战区计分与事件星号', NAVY)
    b.para(MX, 81.6, 90.0, '结算计分牌或终局计分时，以*当前实体战场*为准（取代旧牌面名单）。双方各取最高一级基本分，再加有效战场分，净差额移至国运轨。', z=2.24, lh=3.2)
    b.bullets(MX, 93.0, 90.0, [
        '*在场：*控制本区至少 1 个地点。',
        '*支配：*控制地点数、战场数都严格多于对手，且至少控 1 个一般格。',
        '*全面控制：*控制本区全部有效战场，且控制地点总数严格多于对手。',
        '*战场加分：*每控制 1 个有效战场另加 *1 VP*。',
    ], z=2.2, lh=3.12, space=0.6, dot_clr=NAVY)
    b.table(MX, 114.5, [21.0, 14.0, 14.0, 14.0, 27.0], [
        ['战区', '开局 ★', '在场', '支配', '全面控制'],
        ['东北 9 格', '4', '3', '7', '9'],
        ['华北 10 格', '5', '3', '6', '8'],
        ['华东 11 格', '4', '3', '7', '10／直胜'],
        ['华中 9 格', '4', '2', '6', '8'],
    ], [6.0, 6.2, 6.2, 6.2, 6.2], clr=NAVY, z=2.2, head=2.24, align='ccccc')

    b.panel(MX, 148.5, 90.0, 28.0, OCHRE, OCHRE_BG)
    b.put(MX + 3.6, 151.0, '零战场区：只计在场分', 2.55, 'm', OCHRE)
    b.para(MX + 3.6, 156.0, 82.8, '本区无实体 ★ 时，控至少一地者各得在场分（无地得 0）。*不计战场加分、不能支配或全面控制，华东也不能直胜*。重建或移入首个实体 ★ 后立即恢复一般计分。', z=2.2, lh=3.2)

    b.panel(MX, 180.0, 90.0, 44.0, GREEN, GREEN_BG)
    b.put(MX + 3.6, 182.6, '事件星号（仅在计分时生效）', 2.55, 'm', GREEN)
    b.bullets(MX + 3.6, 188.0, 82.8, [
        '*E17《中华苏维埃共和国》*驻场且红控 *38 南昌／井冈山* 时，计为华中战场。',
        '*L18《国民政府迁台防线》*驻场、蓝控 *30 台湾* 且红未控美国外交格时，台湾计为华东战场（红即使控其余战场也无法全控华东）。',
        '同一格只计一次。事件星号不计入实体战场数，不能单独移除或转移，不改警戒；零战场时暂停计入。',
    ], z=2.16, lh=3.12, space=0.8, dot_clr=GREEN)

    # Right column: 拾柒、游戏结束与四种胜利
    rx, rw = MX + 94.0, 90.0
    b.heading(rx, 72.5, rw, '拾柒、游戏结束与四种胜利途径', CRIMSON)
    wins = [
        ('① 国运达 20 VP', BLUE, '任何时候结算完分数，国运轨抵达蓝方或红方的 *20 VP* 终点，该方立即获胜！'),
        ('② 后期华东全面控制', CRIMSON, 'T5–T7 打出 *L03《华东计分（后期）》* 时达成全面控制者直接获胜（终局总计分不触发直胜）。'),
        ('③ 全面和平', GREEN, '任何时候警戒降至 *1*，游戏立即结束！国运领先者胜；平手则持《美苏外交牌》者胜。'),
        ('④ 第 7 回合末总计分', NAVY, '确认无人违规留计分牌后依序：① 结算战功差额与休兵（若警戒降 1 即判和平）；② 依东北→华北→华东→华中计分（华东按 3/7/10）；③ 持 C00 者 +1 VP；仍为 0 VP 则*红方胜*。'),
    ]
    wy = 82.5
    for ttl, clr, desc in wins:
        b.rect(rx, wy, rw, 27.5 if '④' in ttl else 21.0, fill=IVORY, stroke=clr, lw=0.28, rad=1.1)
        b.rect(rx, wy, 1.3, 27.5 if '④' in ttl else 21.0, fill=clr, rad=0.3)
        b.put(rx + 4.0, wy + 2.5, ttl, 2.52, 's', clr)
        b.para(rx + 4.0, wy + 7.2, rw - 7.5, desc, z=2.16, lh=3.15)
        wy += (27.5 if '④' in ttl else 21.0) + 3.0

    b.panel(rx, 185.0, rw, 39.0, NAVY, BL)
    b.put(rx + 3.8, 187.8, '计分牌优先级 ＆ 判例“华东第一颗星”', 2.48, 'm', NAVY)
    b.para(rx + 3.8, 193.0, rw - 7.6,
           '回合末仍留计分牌即战败（最后行动轮因事件抽入且无出牌机会者除外）。事件特例优先，可无视敌控加点、拆并骰或在停火区开战（仍受三槽及 40 骰池限制）。\n'
           '*判例：*华东初无战场，红控 4 地、蓝控 3 地各得 3 分。蓝花 3 OP 在青岛立唯一 ★（计分变红 3 蓝 4）；红花 4 OP 移 ★ 至南京，若无事件加星，须等到结算 *L03* 时仍全控才直接获胜。',
           z=2.14, lh=3.12)

    b.panel(MX, 229.0, CW, 44.0, CRIMSON, RO)
    b.put(MX + 4.0, 232.0, '后期四张重点平衡修订卡速查（同步 128 张简体卡面与卡牌手册）', 2.68, 's', CRIMSON)
    bal_rows = [
        ['卡牌', 'OP / 类型', '平衡修订后核心效果', '历史设计意图'],
        ['L08 中美商约与物资接收*', '2 OP · 蓝 · 移出', '美格 +1，最多 2 个非红控 [美] 格各 +1；须同时控美格与南京才获 +1 VP。', '避免无条件送分，强化南京枢纽价值'],
        ['L11 古宁头与登步岛大捷*', '2 OP · 蓝 · 驻场', '上海／杭州／台湾分配蓝 3 并可拆骰 1 次；渡海攻台 −3，红政变台湾 −2。', '以海岛与华东沿岸控格防卫取代送分'],
        ['L32 辽沈战役·关门打狗*', '4 OP · 红 · 移出', '东北加红 2 并免费 4 OP +2 攻锦州／沈阳；控锦州另加红 +2 VP 并削蓝 2。', '凸显锦州关门打狗战略转折'],
        ['L34 百万雄师过大江*', '4 OP · 红 · 驻场', '摧毁 L15、加红 2、免费 4 OP +2 会战（胜 +2 VP）；控南京蓝全牌 −1 OP。', '强化渡江战役决战气势与后期压制'],
    ]
    b.table(MX + 3.5, 238.0, [40.0, 24.0, 74.0, 39.0], bal_rows, [5.8, 6.8, 6.8, 6.8, 6.8], clr=CRIMSON, z=2.04, lh=2.82, head=2.12, align='ccll', pad=0.9)
    b.end()

    # ===================== PAGE 8: ONE-PAGE PLAYER AID =====================
    b.begin(8, '封底：一页式玩家桌面速查表 (Player Aid)')
    b.rect(8.7, 8.7, PW - 17.4, 11.2, fill=NAVY)
    b.rect(8.7, 19.9, PW - 17.4, 1.0, fill=LIGHT_GOLD)
    b.put(PW / 2, 11.6, '《 中 国 之 命 运 》 玩 家 桌 面 速 查 表   ｜   1927–1949  战略布局版（简体中文）', 3.45, 's', WHITE, align='center', tracking=0.14)

    # Left column (x=13, w=90)
    lx, lw = MX, 90.0
    b.sub(lx, 24.0, lw, '一、开局与七回合流程', NAVY, 2.85)
    b.para(lx, 29.6, lw, 'C00 交红方，各抽 8 张，摆 24 起始骰。遮住 08/19/20/36 旧星留 13 固定 ★。红蓝红蓝轮选各加 1 ★（共 17 ★）。红先配 7 点、蓝后配 6 点（台湾与外交格禁配）。', z=2.18, lh=3.05)
    b.table(lx, 41.0, [16.0, 14.0, 15.0, 45.0], [
        ['回合', '补／打', '行动轮', '会战与计分'],
        ['1、2', '8／7', 'AR1–6', '禁打黄骰，前期 4 张计分'],
        ['3、4', '9／8', 'AR1–7', '只打黄骰，T4 末日本受降'],
        ['5–7', '10／9', 'AR1–8', '国共决战，后期 4 张计分'],
    ], [5.4, 5.6, 5.6, 5.6], clr=NAVY, z=2.08, head=2.12, align='cccl', pad=0.8)
    b.para(lx, 65.2, lw,
           '*头条：*暗选同时亮牌只发事件，依 4→0 结算，计分最后，同点红先（外交禁头条）。\n'
           '*行动轮：*红先蓝后。白／己牌二选一；对手牌用 OP 并强制触发（动员可压）；黄牌强制由对手决定（动员不可压）。\n'
           '*回合末：*战功差额入国运归零；留计分牌即败。',
           z=2.12, lh=3.02, gap=0.6)

    b.sub(lx, 87.5, lw, '二、六种点数行动（每牌选一种）', CRIMSON, 2.85)
    b.table(lx, 93.2, [22.0, 68.0], [
        ['行动', '费用与操作规则'],
        ['① 放置影响力', '己骰或相邻格 +1 点，非敌控 1 OP、敌控 2 OP。满 6 点再溢位生新骰。'],
        ['② 联合会战', '至少 1 己骰参战。0 OP 限同格；每 1 OP 可选 1 处支援。攻可沿畅通铁路，敌控／断轨阻断；守方相邻全援。'],
        ['③ 政变', '停战区亦可政变（蓝禁白；中期禁互政变、蓝仅黄；后期蓝仅红）。★ 战场（非白骰）：非停战区成功警戒 −1、失败无惩罚；停战区成功警戒 +1、失败对手 +1 VP。'],
        ['④ 政经动员', '按右表检定，每回合 1 次（第 2 格领先可 2 次）。外交牌禁投。'],
        ['⑤ 战略布局', '*2 OP 移除、3 OP 建立、4 OP 转移*。永久生效，每回合不限次数。'],
        ['⑥ 铁路破修', '*破坏／修复各 2 OP／段*（4 OP 可两段）。至少一端有己骰，永久保留；仅阻断铁路远援与机动（两端仍相邻）。'],
    ], [5.4, 8.6, 12.2, 12.8, 8.2, 8.4, 12.4], clr=CRIMSON, z=2.04, lh=2.82, head=2.1, align='cl', pad=0.85)

    b.panel(lx, 165.0, lw, 41.5, NAVY, BL)
    b.put(lx + 3.2, 167.5, '战略布局 · 重要判例', 2.38, 'm', NAVY)
    b.para(lx + 3.2, 172.0, lw - 6.4,
           '限有己骰的中国地点，无须控制，停火区可用，可用外交牌外援模式。强制事件照常，余点作废。不改影响力、控制权与警戒，不立即计分。\n'
           '*4 OP 转移：*从 ★ 移至一般格，两端须有己骰，可跨区不必相邻，星数无回合增减上限，可减至零战场。\n'
           '*M35 黄河决堤：*锁定 23-34、33-34，须 L43 解除。',
           z=2.08, lh=2.98, gap=0.7)

    b.panel(lx, 210.0, lw, 30.5, '4A5563', 'F1F3F6')
    b.put(lx + 3.2, 212.5, '军阀白骰 ＆ 第 4 回合末日本受降', 2.38, 'm', '4A5563')
    b.para(lx + 3.2, 217.2, lw - 6.4,
           '*白骰：*蓝白同阵营，不控制、不跨格援。蓝白同格助蓝防且可先扣白；任何回合蓝禁攻打／政变白骰（红不限）。\n'
           '*T4 受降：*东北有黄格清黄放*红 1*；关内有黄格清黄放*蓝 1*（上限 1）；台湾撤黄放*蓝 2*（M17 驻场再*＋蓝 1*）。白骰不变。',
           z=2.08, lh=2.98, gap=0.6)

    b.panel(lx, 244.0, lw, 31.0, OCHRE, OCHRE_BG)
    b.put(lx + 3.2, 246.4, '三大时期政变与会战合法目标', 2.35, 'm', OCHRE)
    b.table(lx + 2.8, 251.2, [18.0, 32.0, 34.4], [
        ['时期', '红方目标', '蓝方目标'],
        ['前期 T1–2', '蓝 ／ 白 ／ 黄（会战禁黄）', '仅红（会战禁黄，禁打白）'],
        ['中期 T3–4', '会战仅黄；政变黄／白', '会战＆政变*只能对黄*'],
        ['后期 T5–7', '蓝 ／ 白（黄已退场）', '会战＆政变*只能对红*'],
    ], [5.0, 5.4, 5.4, 5.4], clr=OCHRE, z=1.94, head=2.0, align='ccc', pad=0.55)

    # Right column (x=107, w=90)
    rx, rw = MX + 94.0, 90.0
    b.sub(rx, 24.0, rw, '三、会战结果（攻方 A、守方 D）', CRIMSON, 2.85)
    b.para(rx, 29.6, rw, '各以参战点数＋1d10（0–9）及修正计总战力。攻方由参战骰自选扣损，守方只扣目标格守军。', z=2.12, lh=2.95)
    b.table(rx, 37.2, [24.0, 66.0], [
        ['总战力比', '结果'],
        ['A ≥ 3D', '攻方收编目标守军，点数不变。攻方战功 +1。'],
        ['2D ≤ A < 3D', '目标守军扣 max(1, A − 2D) 点。攻方战功 +1。'],
        ['A<2D 且 D<2A', '各扣 1 点；A、D 皆 ≥10 时各扣 2 点。无战功。'],
        ['2A ≤ D < 3A', '攻方参战骰扣 max(1, D − 2A) 点。红／蓝守方战功 +1。'],
        ['D ≥ 3A', '同格攻骰被收编（黄白则移除）；无同格则支援扣 max(2, D − 2A) 点。红／蓝守方战功 +1。'],
    ], [5.4, 8.2, 8.2, 9.2, 9.2, 13.0], clr=CRIMSON, z=2.06, lh=2.84, head=2.1, align='cl', pad=0.8)

    b.sub(rx, 94.5, rw, '四、政经动员（掷 1d10 达标前进一格）', NAVY, 2.85)
    b.table(rx, 100.2, [15.0, 14.0, 13.0, 48.0], [
        ['格', 'OP', '门槛', '首达／次达或领先特权'],
        ['1 / 3', '2', '≥5', '第 1 格 +2/+1，第 3 格 +2/0'],
        ['2 / 4', '2', '≥3', '2 格投两次，4 格对手先亮头条'],
        ['5 / 7', '3', '≥5', '第 5 格 +3/+1，第 7 格 +4/+2'],
        ['6 / 8', '3 / 4', '≥3 / 7', '6 格可弃留牌，8 格可打留牌多一轮'],
    ], [5.4, 6.4, 6.4, 6.4, 6.4], clr=NAVY, z=2.02, head=2.08, align='cccl', pad=0.7)

    b.sub(rx, 135.5, rw, '五、战区计分（每控 1 个有效 ★ 加 1 VP）', GREEN, 2.85)
    b.table(rx, 141.2, [21.0, 14.0, 14.0, 14.0, 27.0], [
        ['战区', '开局 ★', '在场', '支配', '全面控制'],
        ['东北 9 格', '4', '3', '7', '9'],
        ['华北 10 格', '5', '3', '6', '8'],
        ['华东 11 格', '4', '3', '7', '10／直胜'],
        ['华中 9 格', '4', '2', '6', '8'],
    ], [5.4, 5.8, 5.8, 5.8, 5.8], clr=GREEN, z=2.06, head=2.08, align='ccccc', pad=0.6)
    b.para(rx, 172.0, rw,
           '*以当前战场为准：*在场控 ≥1 地；支配地点及战场皆多且有一般格；全控控全部战场且地点更多。\n'
           '^零战场只计在场：^不加星、无支配／全控。重建首个 ★ 恢复。\n'
           '*事件星号：*E17 南昌、L18 台湾依条件计星，零战场暂停。',
           z=2.08, lh=2.95, gap=0.6)

    b.panel(rx, 198.0, rw, 50.5, CRIMSON, RO)
    b.put(rx + 3.4, 200.6, '六、大局警戒与四种胜利', 2.65, 's', CRIMSON)
    b.para(rx + 3.4, 206.0, rw - 6.8,
           '*5 全开、4 华东停火、3 加华北、2 加东北。*停火区禁主动会战，仍可政变、派兵支援、放置影响力、布局与铁路破修（事件会战可破例进入，守方禁协防）。\n'
           '*升降：*★ 会战 ≥2:1、双方皆 ≥10、或*停战区* ★ 政变（非白骰）成功，警戒 *+1*（上限 5）；*非停战区* ★ 政变成功或回合末战功皆零，警戒 *−1*。白骰政变无额外影响。\n'
           '*即时胜利：*国运达 *20 VP* 或结算后期 *L03* 时全控华东即胜。警戒降至 *1* 立即和平，国运领先胜，平手持外交牌胜。\n'
           '*第 7 回合末：*计四区分数，持外交牌者 *+1 VP*；仍平手则*红方胜*。',
           z=2.08, lh=2.98, gap=0.75)

    # Bottom markers key on player aid
    b.rect(rx, 252.0, rw, 23.0, fill=IVORY, stroke=GOLD, lw=0.3, rad=1.1)
    b.put(rx + 3.2, 254.0, '图符与关键速记', 2.25, 'm', NAVY)
    for i, (fn, lbl) in enumerate([
        ('field-star.webp', '实体战场'),
        ('field-removed.webp', '已移战场'),
        ('rail-broken.webp', '铁路中断'),
        ('mob-red.webp', '红方动员'),
        ('mob-blue.webp', '蓝方动员'),
    ]):
        mx_i = rx + 2.8 + i * 17.2
        b.draw_img(ASSETS / 'markers' / fn, mx_i + 2.8, 258.5, 9.8, 9.8, max_px=150, jpeg=False)
        b.put(mx_i + 7.7, 269.4, lbl, 1.85, 'm', INK, align='center')

    b.footer()
    b.end()

    b.c.save()

    # Fix tiny accidental Traditional char check in literal string (直勝 -> 直胜)
    # Build standalone 1-page Aid PDF from page 8
    r = pypdf.PdfReader(BOOK_PDF)
    w = pypdf.PdfWriter()
    w.add_page(r.pages[7])
    w.add_metadata({'/Title': '中国之命运｜玩家桌面速查表・战略布局版（简体中文）'})
    w.write(AID_PDF)
    shutil.copyfile(AID_PDF, SC_ASSETS / 'aid.pdf')

    print(f'SUCCESS BOOK: {BOOK_PDF} ({len(r.pages)} pages, {BOOK_PDF.stat().st_size:,} bytes)')
    print(f'SUCCESS AID:  {AID_PDF} ({AID_PDF.stat().st_size:,} bytes)')
    print(f'WARNINGS: {len(b.warnings)}')
    for wg in b.warnings:
        print(' ', wg)

if __name__ == '__main__':
    build_all()
