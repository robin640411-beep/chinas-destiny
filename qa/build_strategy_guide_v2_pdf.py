#!/usr/bin/env python3
"""《中國之命運：1927–1949》新手實戰攻略手冊 2.0 PDF 生成器（繁體／簡體雙版本，12 頁大師實測精裝版）。

基於 100 局大師 AI 對戰實測（R3 vs B3 · 大師對抗搜尋 v6.6 · 紅 59% : 藍 41%），
完整對照 1.0 進階 AI（v5.5）實測數據，呈現 2.0 時代的開局封區定式、手牌經濟、政變停戰博弈與三場真實復盤。
內建嚴格頁底邊界檢查（SAFE_BOTTOM = 282.0 mm）、字形完整性檢查與簡體殘留字檢查。
"""
from __future__ import annotations

import re
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sc_convert import find_residual_trad, to_sc

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT.parent
OUT_DIR = WORK / 'output' / 'pdf'
OUT_DIR.mkdir(parents=True, exist_ok=True)

NAVY = '103056'
DEEP_NAVY = '0D213D'
CRIMSON = '9B1E24'
BLUE = '1357A0'
BLUE_SOFT = 'EAF2FA'
RED = 'B41F24'
RED_SOFT = 'FBECEC'
GOLD = 'B88F3D'
LIGHT_GOLD = 'ECCA78'
GOLD_SOFT = 'FBF4DF'
INK = '211E19'
TAN = '695B42'
MUTED = '5B5346'
SLATE = '64748B'
WHITE = 'FFF9E9'
PAPER = 'FBF9F4'
IVORY = 'F5EFE0'
RULE_LINE = 'D4C4A0'
TEAL = '0C595B'
TEAL_SOFT = 'E8F3F2'

PAGE_W = 210.0
PAGE_H = 297.0
MX = 13.0
CW = PAGE_W - MX * 2  # 184 mm
FOOTER_LINE_Y = PAGE_H - 11.8  # 285.2 mm
SAFE_BOTTOM = PAGE_H - 15.0    # 282.0 mm strict ceiling for ALL page content

CHAR_FIX = {
    '・': '·',
    '⇒': '→',
    '〜': '～',
    '✓': '●',
    '⚔': '★',
    '\u200b': '',
    '\ufeff': '',
}


def hx(c: str) -> HexColor:
    return HexColor('#' + c)


def make_text_fn(is_sc: bool):
    def tx(s: str) -> str:
        if not s:
            return ''
        for a, b in CHAR_FIX.items():
            s = s.replace(a, b)
        if is_sc:
            s = to_sc(s, convert_quotes=False)
            s = (
                s.replace('臺', '台')
                .replace('臺灣', '台湾')
                .replace('急著', '急着')
                .replace('踩煞车', '踩刹车')
                .replace('压着', '压着')
                .replace('锁着', '锁着')
                .replace('佔', '占')
                .replace('裡', '里')
                .replace('於', '于')
                .replace('為', '为')
                .replace('著', '着')
                .replace('並', '并')
                .replace('對', '对')
                .replace('壓', '压')
            )
        return s
    return tx


def register_fonts(is_sc: bool):
    if is_sc:
        specs = [
            ('m', 'STHeiti Medium.ttc', 1),
            ('r', 'STHeiti Light.ttc', 1),
            ('s', 'Supplemental/Songti.ttc', 6),
        ]
    else:
        specs = [
            ('m', 'STHeiti Medium.ttc', 0),
            ('r', 'STHeiti Light.ttc', 0),
            ('s', 'Supplemental/Songti.ttc', 2),
        ]
    prefix = 'sc2_' if is_sc else 'tc2_'
    for nm, file, ix in specs:
        key = prefix + nm
        if key not in fm.getRegisteredFontNames():
            fm.registerFont(TTFont(key, '/System/Library/Fonts/' + file, subfontIndex=ix))
    return {'m': prefix + 'm', 'r': prefix + 'r', 's': prefix + 's'}


class GuideV2PDF:
    def __init__(self, out_path: Path, is_sc: bool, cards_dir: Path):
        self.out_path = out_path
        self.is_sc = is_sc
        self.tx = make_text_fn(is_sc)
        self.fonts = register_fonts(is_sc)
        self.cards_dir = cards_dir
        self._img_cache: dict[str, ImageReader] = {}
        self.c = canvas.Canvas(str(out_path), pagesize=(PAGE_W * mm, PAGE_H * mm), pageCompression=1)
        self.c.setTitle(self.tx('中國之命運 1927–1949｜新手實戰攻略手冊 2.0（100 局大師實測）'))
        self.c.setAuthor(self.tx('中國之命運 戰略佈局版編輯組'))
        self.page_num = 0
        self.total_pages = 12
        self.all_text: list[str] = []
        self.page_max_y: dict[int, float] = {}

    def track_y(self, bottom_y: float):
        if self.page_num <= 1:
            return
        prev = self.page_max_y.get(self.page_num, 0.0)
        if bottom_y > prev:
            self.page_max_y[self.page_num] = bottom_y
        if bottom_y > SAFE_BOTTOM:
            raise RuntimeError(
                f'Layout overflow on page {self.page_num}: bottom {bottom_y:.2f} mm > SAFE_BOTTOM {SAFE_BOTTOM:.2f} mm'
            )

    def y_pt(self, y_mm: float) -> float:
        return (PAGE_H - y_mm) * mm

    def f(self, role: str) -> str:
        return self.fonts[role]

    def check_glyphs(self, text: str, role: str):
        face = fm.getFont(self.f(role)).face
        miss = [ch for ch in set(text) if ch not in ('\n', '\t') and not face.charToGlyph.get(ord(ch))]
        if miss:
            raise ValueError(f'Missing glyphs p.{self.page_num} {role}: {miss} in {text[:60]!r}')

    def rect(self, x, y, w, h, fill=None, stroke=None, lw=0.6, r=0, check=True):
        if check and self.page_num > 1 and h < PAGE_H - 10:
            self.track_y(y + h)
        c = self.c
        c.saveState()
        c.setLineWidth(lw)
        if fill:
            c.setFillColor(hx(fill))
        if stroke:
            c.setStrokeColor(hx(stroke))
        yy = (PAGE_H - y - h) * mm
        if r > 0:
            c.roundRect(x * mm, yy, w * mm, h * mm, r * mm, stroke=1 if stroke else 0, fill=1 if fill else 0)
        else:
            c.rect(x * mm, yy, w * mm, h * mm, stroke=1 if stroke else 0, fill=1 if fill else 0)
        c.restoreState()

    def line(self, x1, y1, x2, y2, stroke=RULE_LINE, lw=0.6, dash=None):
        c = self.c
        c.saveState()
        c.setStrokeColor(hx(stroke))
        c.setLineWidth(lw)
        if dash:
            c.setDash(dash)
        c.line(x1 * mm, self.y_pt(y1), x2 * mm, self.y_pt(y2))
        c.restoreState()

    def text(self, x, y, s, size=8.0, role='r', color=INK, align='l', check=True):
        s = self.tx(str(s))
        self.all_text.append(s)
        self.check_glyphs(s, role)
        if check and self.page_num > 1:
            self.track_y(y + size * 0.12)
        c = self.c
        c.saveState()
        c.setFont(self.f(role), size)
        c.setFillColor(hx(color))
        yy = (PAGE_H - y) * mm
        if align == 'c':
            c.drawCentredString(x * mm, yy, s)
        elif align == 'r':
            c.drawRightString(x * mm, yy, s)
        else:
            c.drawString(x * mm, yy, s)
        c.restoreState()

    def sw(self, s: str, size: float, role: str) -> float:
        return fm.stringWidth(s, self.f(role), size) / mm

    def wrap(self, s: str, max_w: float, size: float, role: str) -> list[str]:
        s = self.tx(str(s))
        no_start = set('，。、；：？！）」』】》〉·,.);:!?)%]')
        no_end = set('（《「【〈〔‘“([')
        token_re = re.compile(r'\([0-9a-zA-Z.%±+\-/:～]{1,12}\)|[0-9a-zA-Z±≥≤＋+−×/·\-～:%]+(?:[.:/～\-][0-9a-zA-Z%]+)*|.')
        lines: list[str] = []
        for para in s.split('\n'):
            tokens = token_re.findall(para)
            cur: list[str] = []
            cur_w = 0.0
            for tok in tokens:
                tw = self.sw(tok, size, role)
                if cur and cur_w + tw > max_w + 0.05:
                    if tok == ' ':
                        lines.append(''.join(cur).rstrip())
                        cur, cur_w = [], 0.0
                        continue
                    tail: list[str] = []
                    while len(cur) > 1 and (cur[-1] in no_end or tok in no_start):
                        if cur[-1] not in no_end and tok in no_start:
                            tail.insert(0, cur.pop())
                            break
                        tail.insert(0, cur.pop())
                        if tail[0] in no_end:
                            break
                    while cur and cur[-1] == ' ':
                        cur.pop()
                    lines.append(''.join(cur))
                    cur = tail
                    cur_w = sum(self.sw(t, size, role) for t in cur)
                if tok == ' ' and not cur:
                    continue
                cur.append(tok)
                cur_w += tw
            if cur:
                lines.append(''.join(cur))
        return lines

    def para(self, x, y, s, w, size=7.8, leading=None, role='r', color=INK, align='l') -> float:
        if leading is None:
            leading = size * 0.49
        ls = self.wrap(s, w, size, role)
        cy = y
        for ln in ls:
            self.text(x if align == 'l' else x + w / 2 if align == 'c' else x + w, cy, ln, size, role, color, align)
            cy += leading
        return cy

    def card_img(self, cid: str) -> ImageReader:
        if cid in self._img_cache:
            return self._img_cache[cid]
        p = self.cards_dir / f'{cid}.webp'
        im = Image.open(p).convert('RGB')
        im.thumbnail((220, 310), Image.Resampling.LANCZOS)
        buf = BytesIO()
        im.save(buf, format='JPEG', quality=85, optimize=True)
        buf.seek(0)
        reader = ImageReader(buf)
        self._img_cache[cid] = reader
        return reader

    def draw_card_thumb(self, cid: str, x: float, y: float, w: float, h: float):
        reader = self.card_img(cid)
        self.rect(x - 0.5, y - 0.5, w + 1.0, h + 1.0, fill='FFFFFF', stroke=RULE_LINE, lw=0.45, r=0.8)
        self.c.drawImage(reader, x * mm, (PAGE_H - y - h) * mm, width=w * mm, height=h * mm, preserveAspectRatio=True, anchor='c')

    def new_page(self, section_label: str = '', title: str = '', subtitle: str = ''):
        if self.page_num > 0:
            self.c.showPage()
        self.page_num += 1
        self.rect(0, 0, PAGE_W, PAGE_H, fill=PAPER, check=False)
        # Running header
        self.rect(0, 0, PAGE_W, 13.0, fill=DEEP_NAVY, check=False)
        self.rect(0, 13.0, PAGE_W, 0.95, fill=GOLD, check=False)
        self.text(MX, 8.5, '中國之命運 · 1927–1949  ｜  新手實戰攻略手冊 2.0（大師實測版）', 7.7, 'm', LIGHT_GOLD, check=False)
        if section_label:
            self.text(PAGE_W - MX, 8.5, section_label, 7.4, 'm', WHITE, align='r', check=False)
        # Footer
        self.line(MX, FOOTER_LINE_Y, PAGE_W - MX, FOOTER_LINE_Y, RULE_LINE, 0.55)
        self.text(MX, PAGE_H - 7.5, '數據來源：100 局大師 AI 對戰實測（R3 vs B3 · 大師對抗搜尋 v6.6 · 紅 59% : 藍 41% · 2026-12-24）', 6.3, 'r', MUTED, check=False)
        self.text(PAGE_W - MX, PAGE_H - 7.5, f'第 {self.page_num} / {self.total_pages} 頁', 6.8, 'm', NAVY, align='r', check=False)

        if title:
            self.text(MX, 23.4, title, 15.5, 'm', NAVY)
            if subtitle:
                self.text(MX, 28.8, subtitle, 7.45, 'r', TAN)
            self.line(MX, 31.4, PAGE_W - MX, 31.4, GOLD, 1.0)
            self.rect(MX, 31.0, 26, 1.5, fill=CRIMSON)

    def section_bar(self, x, y, w, label, accent=NAVY, bg=IVORY) -> float:
        self.rect(x, y, w, 5.7, fill=bg, stroke=RULE_LINE, lw=0.45)
        self.rect(x, y, 2.2, 5.7, fill=accent)
        self.text(x + 4.2, y + 4.0, label, 8.0, 'm', accent)
        return y + 7.0

    def callout(self, x, y, w, title, body, border=GOLD, bg=GOLD_SOFT, title_color=CRIMSON, fsize=7.0) -> float:
        lead = fsize * 0.49
        lines = self.wrap(body, w - 7.6, fsize, 'r')
        h = 6.5 + len(lines) * lead + 2.3
        self.rect(x, y, w, h, fill=bg, stroke=border, lw=0.65, r=1.0)
        self.rect(x, y, 2.0, h, fill=border)
        self.text(x + 4.0, y + 4.4, title, 7.5, 'm', title_color)
        cy = y + 8.1
        for ln in lines:
            self.text(x + 4.0, cy, ln, fsize, 'r', INK)
            cy += lead
        return y + h + 2.5

    def table(self, x, y, col_ws, headers, rows, header_bg=NAVY, row_h=5.5, fsize=6.7, aligns=None, highlight_cols=None, zebra=True) -> float:
        if aligns is None:
            aligns = ['l'] * len(col_ws)
        if highlight_cols is None:
            highlight_cols = {}
        tot_w = sum(col_ws)
        hh = row_h + 0.5
        self.rect(x, y, tot_w, hh, fill=header_bg)
        cx = x
        for i, htxt in enumerate(headers):
            al = aligns[i]
            txp = cx + 1.8 if al == 'l' else cx + col_ws[i] / 2 if al == 'c' else cx + col_ws[i] - 1.8
            self.text(txp, y + hh * 0.68, htxt, fsize + 0.1, 'm', WHITE, align=al)
            cx += col_ws[i]
        cy = y + hh
        line_h = fsize * 0.47
        for ri, row in enumerate(rows):
            wrapped = []
            max_lines = 1
            for i, val in enumerate(row):
                ls = self.wrap(str(val), col_ws[i] - 3.2, fsize, 'r')
                wrapped.append(ls)
                if len(ls) > max_lines:
                    max_lines = len(ls)
            rh = max(row_h, max_lines * line_h + 2.4)
            bg = IVORY if (zebra and ri % 2 == 1) else 'FFFFFF'
            self.rect(x, cy, tot_w, rh, fill=bg, stroke=RULE_LINE, lw=0.35)
            cx = x
            for i, ls in enumerate(wrapped):
                al = aligns[i]
                col_clr = highlight_cols.get(i, INK)
                role = 'm' if i in highlight_cols else 'r'
                txp = cx + 1.7 if al == 'l' else cx + col_ws[i] / 2 if al == 'c' else cx + col_ws[i] - 1.7
                block_h = len(ls) * line_h
                base_y = cy + (rh - block_h) / 2 + fsize * 0.34
                for li, ln in enumerate(ls):
                    self.text(txp, base_y + li * line_h, ln, fsize, role, col_clr, align=al)
                cx += col_ws[i]
                if i < len(wrapped) - 1:
                    self.line(cx, cy, cx, cy + rh, 'E4DAC3', 0.25)
            cy += rh
        return cy

    # -------- Page 1: Cover (2.0 Master Edition) --------
    def build_cover(self):
        self.page_num = 1
        c = self.c
        self.rect(0, 0, PAGE_W, PAGE_H, fill=DEEP_NAVY, check=False)
        c.saveState()
        c.setFillColor(hx('15385F'))
        p = c.beginPath()
        p.moveTo(0, (PAGE_H - 122) * mm)
        p.lineTo(PAGE_W * mm, (PAGE_H - 82) * mm)
        p.lineTo(PAGE_W * mm, (PAGE_H - 208) * mm)
        p.lineTo(0, (PAGE_H - 242) * mm)
        p.close()
        c.drawPath(p, stroke=0, fill=1)
        c.restoreState()

        self.rect(10, 10, PAGE_W - 20, PAGE_H - 20, stroke=GOLD, lw=1.6, check=False)
        self.rect(13, 13, PAGE_W - 26, PAGE_H - 26, stroke=LIGHT_GOLD, lw=0.45, check=False)

        self.rect(PAGE_W / 2 - 52, 27, 104, 9.2, fill=CRIMSON, stroke=LIGHT_GOLD, lw=0.85, r=1.5, check=False)
        self.text(PAGE_W / 2, 33.4, '100 局大師 AI 實戰數據精編 · 2.0 全面升級版', 8.8, 'm', WHITE, align='c', check=False)

        self.text(PAGE_W / 2, 67, '中國之命運', 38, 's', LIGHT_GOLD, align='c', check=False)
        self.text(PAGE_W / 2, 80, '1927  —  1949', 15, 'm', WHITE, align='c', check=False)
        self.line(44, 89, PAGE_W - 44, 89, GOLD, 1.2)
        self.text(PAGE_W / 2, 106, '新手實戰攻略手冊 2.0', 25, 'm', WHITE, align='c', check=False)
        self.text(PAGE_W / 2, 117, '封區開局定式 · 手牌經濟封印 · 政變與停戰博弈 · 鐵路破修真相 · 128 卡實戰評析 · 三大史詩復盤', 8.2, 'r', LIGHT_GOLD, align='c', check=False)

        for cid, cx, cy, w, h in [('L32', 56, 130, 29, 41), ('L35', 90.5, 126, 29, 41), ('M17', 125, 130, 29, 41)]:
            self.draw_card_thumb(cid, cx, cy, w, h)

        kpis = [
            ('100 局', '大師 AI 對戰實測', 'R3 vs B3 · 對抗搜尋 v6.6'),
            ('59% : 41%', '紅藍實測總勝率', '紅 59 勝 ／ 藍 41 勝'),
            ('5.37 回合', '平均終局回合', '77% 靠 20 VP 或和平收官'),
            ('1,393 政變', '累計 1,306 場會戰', '鐵路破修僅 43 次（顛覆 1.0）'),
        ]
        bw = 40.0
        gap = 3.5
        sx = (PAGE_W - (bw * 4 + gap * 3)) / 2
        for i, (big, lbl, sub) in enumerate(kpis):
            bx = sx + i * (bw + gap)
            self.rect(bx, 184.5, bw, 24.5, fill='0A1B31', stroke=GOLD, lw=0.75, r=1.5, check=False)
            self.text(bx + bw / 2, 194.5, big, 12.6, 'm', LIGHT_GOLD, align='c', check=False)
            self.text(bx + bw / 2, 200.8, lbl, 7.3, 'm', WHITE, align='c', check=False)
            self.text(bx + bw / 2, 205.5, sub, 5.8, 'r', 'CBD5E1', align='c', check=False)

        self.rect(22, 217, PAGE_W - 44, 51, fill='0A1B31', stroke=RULE_LINE, lw=0.5, r=1.5, check=False)
        self.text(PAGE_W / 2, 224.0, '手冊 2.0 章節總覽（共 12 頁 · 含 1.0 → 2.0 觀念進化對照）', 8.6, 'm', LIGHT_GOLD, align='c', check=False)
        toc = [
            ('P.2', '大師總覽與 1.0 vs 2.0 VP 曲線'), ('P.3', '封區開局定式與光束佈兵'),
            ('P.4', '頭條排行、計分時機與五大避雷針'), ('P.5', '行動占比與「手牌經濟」封印術'),
            ('P.6', '1,393 政變、會戰翻控與和平停戰'), ('P.7', '鐵路破修真相、佈局拆星與 C00 正解'),
            ('P.8', '初 · 中 · 後期 2.0 指南與受降實測'), ('P.9', '強卡評析（一）：紅方十大核心'),
            ('P.10', '強卡評析（二）：藍方八大王牌'), ('P.11', '強卡評析（三）：白／黃關鍵雙刃劍'),
            ('P.12', '三大史詩大師實局復盤'), ('P.12', '2.0 十大新手檢核對照清單'),
        ]
        for idx, (pg, desc) in enumerate(toc):
            col = idx % 2
            row = idx // 2
            txp = 28 + col * 81
            typ = 231.0 + row * 5.7
            self.text(txp, typ, pg, 7.2, 'm', LIGHT_GOLD, check=False)
            self.text(txp + 12.0, typ, desc, 7.1, 'r', WHITE, check=False)

        self.text(PAGE_W / 2, 277.5, '規則版本：128 張戰略佈局版（鐵路破修＋1945 受降與後期 VP 平衡修訂）', 7.1, 'r', 'D4DFEB', align='c', check=False)
        self.text(PAGE_W / 2, 282.5, 'AI 版本：大師對抗搜尋 v6.6（統一勝率估值＋手牌經濟＋進階 v5.5） · 繁體／簡體同步編印', 6.6, 'r', '9EB2C8', align='c', check=False)

    # -------- Page 2: Overview & Dual Vector VP Chart (2.0 Master vs 1.0 Advanced) --------
    def build_p2(self):
        self.new_page('第一章 · 100 局大師實測總覽', '一、100 局大師實測總覽：2.0 勝負觀念大翻轉', '從 1.0 進階 AI（v5.5）跨入 2.0 大師對抗搜尋（v6.6），終局節奏與勝負方程式全面洗牌！')

        hw = (CW - 6) / 2
        bx = MX + hw + 6
        self.rect(MX, 34.5, hw, 23.0, fill=RED_SOFT, stroke=RED, lw=0.7, r=1.2)
        self.rect(MX, 34.5, 2.5, 23.0, fill=RED)
        self.text(MX + 4.8, 39.8, '紅方（中共）2.0 勝利方程式 · 59 勝', 8.6, 'm', RED)
        self.para(MX + 4.8, 44.3, '徹底告別 1.0「前六回合挨打撐 T7」劇本！開局封鎖華東 28 皖南、T1 末即能反超 +0.66 VP；T5–T6 瘋狂收割 24:8 (75%)，連「全面和平停戰」也反客為主拿下 18:13，落後 ≥5 VP 仍逆轉 31 局（最大翻盤 19 VP）！', hw - 7.8, 6.7, 3.3)

        self.rect(bx, 34.5, hw, 23.0, fill=BLUE_SOFT, stroke=BLUE, lw=0.7, r=1.2)
        self.rect(bx, 34.5, 2.5, 23.0, fill=BLUE)
        self.text(bx + 4.8, 39.8, '藍方（國府）2.0 勝利方程式 · 41 勝', 8.6, 'm', BLUE)
        self.para(bx + 4.8, 44.3, '前中期 T1–T4 仍握有優勢（15:10），但微幅領先極不安全（T4 末領先者勝率僅 51%！）。必須靠 86.2% 控制翻轉率的高效會戰、雙步拆星搶 L03 華東全控，或在領先時用零戰功休兵＋政變搶下和平終局！', hw - 7.8, 6.7, 3.3)

        y = self.section_bar(MX, 60.5, hw, '1.1 終局方式分布（2.0 大師 vs 1.0 進階）', NAVY)
        y1 = self.table(MX, y, [35, 15, 19, 20], ['終局方式', '局數(1.0)', '紅勝', '藍勝'], [
            ['天命國運達 20 VP', '46 (34)', '31 (67%)', '15 (33%)'],
            ['全面和平停戰（警戒 1）', '31 (26)', '18 (58%)', '13 (42%)'],
            ['1949 年終局計分', '20 (36)', '10 (50%)', '10 (50%)'],
            ['華東全面控制（L03）', '3 (4)', '0 (0%)', '3 (100%)'],
        ], row_h=5.1, fsize=6.4, aligns=['l', 'c', 'c', 'c'], highlight_cols={1: NAVY})

        self.section_bar(bx, 60.5, hw, '1.2 終局時期與逆轉分布（節奏大幅提速）', CRIMSON)
        y2 = self.table(bx, y, [32, 16, 20, 21], ['結束時期', '局數(1.0)', '紅勝', '藍勝'], [
            ['初／中期（T1–T4）', '25 (14)', '10 (40%)', '15 (60%)'],
            ['後期前半（T5–T6）', '32 (29)', '24 (75%)', '8 (25%)'],
            ['決戰回合（T7）', '43 (57)', '25 (58%)', '18 (42%)'],
            ['平均終局 / 逆轉≥5', '5.37(5.85)', '紅逆轉 31 局', '藍逆轉 7 局'],
        ], header_bg=CRIMSON, row_h=5.1, fsize=6.4, aligns=['l', 'c', 'c', 'c'], highlight_cols={1: CRIMSON})

        # Dual Vector VP Chart: 2.0 Master (bars + gold line) vs 1.0 Advanced (dashed slate reference line)
        y = max(y1, y2) + 3.6
        y = self.section_bar(MX, y, CW, '1.3 各回合結束時平均國運 VP 雙曲線對照（實心柱＋金線＝2.0 大師 v6.6 ／ 灰虛線＝1.0 進階 v5.5）', NAVY)
        cx0, cy0, cw0, ch0 = MX + 12, y + 5.0, CW - 18, 43.0
        self.rect(MX, y, CW, ch0 + 16.5, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.0)
        v2 = [0.66, -0.57, 0.00, 0.31, 2.11, 2.51, 3.88]
        v1 = [-1.59, -3.97, -2.77, -2.12, -1.85, -0.45, 7.88]
        vmin, vmax = -5.0, 9.0

        def map_y(v):
            return cy0 + (vmax - v) / (vmax - vmin) * ch0

        for gv in [-4, -2, 0, 2, 4, 6, 8]:
            gy = map_y(gv)
            self.line(cx0, gy, cx0 + cw0, gy, '9B8E74' if gv == 0 else 'E6DFCF', 0.85 if gv == 0 else 0.35, dash=[3, 2] if gv != 0 else None)
            self.text(cx0 - 2.0, gy + 1.0, f'{gv:+d}' if gv else '0', 6.1, 'm' if gv == 0 else 'r', NAVY if gv == 0 else MUTED, align='r')

        step_x = cw0 / 7.0
        # Bars for 2.0 Master
        for i, v in enumerate(v2):
            bx_bar = cx0 + i * step_x + step_x * 0.30
            bw_bar = step_x * 0.40
            y_zero = map_y(0)
            y_val = map_y(v)
            if v > 0:
                self.rect(bx_bar, y_val, bw_bar, y_zero - y_val, fill=RED, stroke='8A161A', lw=0.4)
            elif v < 0:
                self.rect(bx_bar, y_zero, bw_bar, y_val - y_zero, fill=BLUE, stroke='0E427A', lw=0.4)
            else:
                self.line(bx_bar, y_zero, bx_bar + bw_bar, y_zero, GOLD, 1.4)
            self.text(bx_bar + bw_bar / 2, cy0 + ch0 + 4.5, f'T{i + 1} 末', 6.7, 'm', NAVY, align='c')

        # Dashed 1.0 Advanced reference line
        for i in range(len(v1) - 1):
            x1 = cx0 + i * step_x + step_x * 0.5
            x2 = cx0 + (i + 1) * step_x + step_x * 0.5
            self.line(x1, map_y(v1[i]), x2, map_y(v1[i + 1]), SLATE, 0.95, dash=[3, 2])
        for i, v in enumerate(v1):
            px = cx0 + i * step_x + step_x * 0.5
            py_v = map_y(v)
            self.c.saveState()
            self.c.setFillColor(hx('FFFFFF'))
            self.c.setStrokeColor(hx(SLATE))
            self.c.setLineWidth(0.7)
            self.c.circle(px * mm, self.y_pt(py_v), 1.0 * mm, stroke=1, fill=1)
            self.c.restoreState()
            if i in (1, 6):
                lbl_y = py_v + 3.6 if v < 0 else py_v - 2.3
                self.text(px + (4.0 if i == 6 else 0), lbl_y, f'1.0: {v:+.2f}', 5.6, 'r', SLATE, align='c')

        # Solid gold 2.0 Master line & labels
        for i in range(len(v2) - 1):
            x1 = cx0 + i * step_x + step_x * 0.5
            x2 = cx0 + (i + 1) * step_x + step_x * 0.5
            self.line(x1, map_y(v2[i]), x2, map_y(v2[i + 1]), GOLD, 1.4)
        for i, v in enumerate(v2):
            px = cx0 + i * step_x + step_x * 0.5
            py_v = map_y(v)
            self.c.saveState()
            self.c.setFillColor(hx(LIGHT_GOLD))
            self.c.setStrokeColor(hx(DEEP_NAVY))
            self.c.setLineWidth(0.7)
            self.c.circle(px * mm, self.y_pt(py_v), 1.3 * mm, stroke=1, fill=1)
            self.c.restoreState()
            if v >= 0:
                self.text(px, py_v - 2.5, f'{v:+.2f}' if v else '0.00', 6.3, 'm', RED if v > 0 else TAN, align='c')
            else:
                self.text(px, py_v + 4.3, f'{v:+.2f}', 6.3, 'm', BLUE, align='c')

        # Legend inside chart top-left
        self.rect(cx0 + 2, cy0 - 1.2, 3.0, 2.2, fill=RED)
        self.text(cx0 + 6.2, cy0 + 0.7, '2.0 大師 AI（v6.6）', 5.9, 'm', NAVY)
        self.line(cx0 + 36, cy0 - 0.1, cx0 + 42, cy0 - 0.1, SLATE, 1.0, dash=[3, 2])
        self.text(cx0 + 43.5, cy0 + 0.7, '1.0 進階 AI（v5.5 基準）', 5.9, 'r', SLATE)

        y = y + ch0 + 19.6
        y = self.section_bar(MX, y, CW, '1.4 各回合核心數據快照（領先者勝率排除已終局與平手，嚴格呈現預測力）', NAVY)
        y = self.table(MX, y, [15, 13, 18, 16, 18, 28, 28, 48],
                       ['回合', '樣本', '平均 VP', '平均警戒', '場均戰場', '場均兵力(紅/藍)', '場均動員(紅/藍)', '進行中領先者勝率(紅/藍)'],
                       [
                           ['T1 末', '100', '+0.66', '3.83', '17.11', '23.1 / 22.4', '0.11 / 0.25', '77% (33/43) / 49% (23/47)'],
                           ['T2 末', '96', '−0.57', '3.71', '17.30', '25.9 / 26.7', '0.38 / 0.52', '84% (32/38) / 52% (23/44)'],
                           ['T3 末', '83', '0.00', '3.82', '17.64', '33.0 / 30.1', '0.93 / 1.10', '82% (32/39) / 54% (21/39)'],
                           ['T4 末', '81', '+0.31', '3.70', '18.26', '37.4 / 32.5', '1.32 / 1.58', '85% (29/34) / 51% (20/39)'],
                           ['T5 末', '75', '+2.11', '3.80', '18.29', '44.7 / 44.0', '1.61 / 1.97', '92% (24/26) / 60% (18/30)'],
                           ['T6 末', '59', '+2.51', '4.15', '18.61', '47.8 / 45.6', '1.81 / 2.44', '95% (19/20) / 74% (17/23)'],
                           ['T7 末', '43', '+3.88', '4.30', '18.81', '49.8 / 47.2', '2.16 / 2.95', '終局 (註:1局紅+8遭L03翻盤)'],
                       ], row_h=4.8, fsize=6.3, aligns=['c'] * 8, highlight_cols={0: NAVY})

        y += 3.2
        y = self.section_bar(MX, y, CW, '1.5 四大戰區長期計分價值（100 局累計，含前期 vs 後期趨勢）', TEAL)
        y = self.table(MX, y, [22, 16, 18, 18, 22, 30, 29, 29],
                       ['戰區', '計分次', '紅均分', '藍均分', '總淨差(紅−藍)', '前期 / 後期淨差', '紅支配 / 全控', '藍支配 / 全控'],
                       [
                           ['東北戰區', '169', '6.46', '3.09', '+3.37', '+2.19 / +4.59', '70 / 14', '20 / 1'],
                           ['華北戰區', '157', '4.59', '3.83', '+0.75', '+1.47 / −0.03', '39 / 0', '24 / 5'],
                           ['華中戰區', '157', '4.25', '3.08', '+1.17', '+1.66 / +0.67', '49 / 2', '22 / 1'],
                           ['華東戰區', '162', '3.38', '6.91', '−3.53', '−4.92 / −2.17', '12 / 1', '81 / 9'],
                       ], header_bg=TEAL, row_h=4.9, fsize=6.4, aligns=['c'] * 8, highlight_cols={4: CRIMSON})

        y += 2.8
        self.callout(MX, y, CW, '2.0 第一堂大師心法：紅方能早贏、藍方須拉大安全墊！',
                     '對比 1.0，大師對局場均戰場數由 24.19 瘦身至 18.81、動員由 3.5 降至 2.16/2.95，所有資源全部砸進「即時控制翻轉」與「斬殺線」。紅方只要 T1–T2 搶到領先，最終勝率即衝上 77%–84%；藍方若前中期只領先 1–3 VP，仍有一半機率遭翻盤！', fsize=6.8)

    # -------- Page 3: Opening Revolution (100% Lockout Draft + Beam Setup) --------
    def build_p3(self):
        self.new_page('第二章 · 開局革命與佈兵定式', '二、開局教學 2.0：大師「反制封區選點」與光束佈兵', '1.0 選「自家最肥的點」，2.0 大師選「一舉封死對手最肥戰區的點」——第一步就決定整盤節奏！')

        y = self.section_bar(MX, 34.5, CW, '2.1 四步戰場選點（Draft）：大師 100 局 100% 統一的「反制封區定式」', NAVY)
        y = self.table(MX, y, [11, 13, 44, 116], ['順位', '操作方', '2.0 大師實測（對照 1.0）', '大師對抗搜尋（Minimax）背後邏輯'], [
            ['#1', '紅方', '28 皖南（100/100！）\n[1.0 為 36 大別山 81%]', '【最震撼進化！】每區限選 1 顆！紅首選華東紅控的 28 皖南，一舉同時做到兩件事：① 直接在藍方命脈華東插進紅星、大幅削弱 L03 全控威脅；② 直接封死華東區，剝奪藍方 #2 選 29 杭州（1.0 藍 81% 首選）的權利！'],
            ['#2', '藍方', '34 豫東（100/100！）\n[1.0 為 29 杭州 81%]', '華東被紅鎖死後，藍立刻反封華中，選鐵路要衝 34 豫東（領先洛陽／長沙），徹底阻止紅方 #3 選 36 大別山，並卡死華中鐵路十字路口！'],
            ['#3', '紅方', '01 北滿（100/100！）\n[1.0 為長白山/熱河/晉察冀]', '華東、華中已滿，紅先鎖東北最安全的非鐵路大後方 01 北滿（背靠 40 莫斯科外援投射），同步封死東北讓藍無法選 05 四平或 08 錦州。（註：東北 6 格初評接近，實戰亦可視手牌微調 03 長白山）'],
            ['#4', '藍方', '10 熱河（100/100！）\n[1.0 為四平/遼西/綏遠]', '僅剩華北可選！藍選取連接東北與京津張家口的 10 熱河作為戰場（華北 6 格初評接近，實戰亦常依風格選 16 石家莊或 11 綏遠）。'],
        ], row_h=8.0, fsize=6.4, aligns=['c', 'c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 3.2
        y = self.section_bar(MX, y, CW, '2.2 起始增援佈兵（Setup）四戰區分配比例（紅 7 點 · 藍 6 點）', NAVY)
        self.rect(MX, y, CW, 26.5, fill='FFFFFF', stroke=RULE_LINE, lw=0.5, r=1.0)
        znames = ['東北', '華北', '華東', '華中']
        zcols = ['1B4F72', 'B7791F', '9B1E24', '0C595B']
        for ri, (label, pcts, clr) in enumerate([
            ('紅方大師（7 點）', [29.4, 28.7, 21.6, 20.3], RED),
            ('藍方大師（6 點）', [16.7, 16.7, 36.8, 29.8], BLUE),
        ]):
            ry = y + 4.2 + ri * 9.2
            self.text(MX + 4.0, ry + 4.0, label, 7.1, 'm', clr)
            bx_s = MX + 42.0
            bw_s = CW - 47.0
            for zi, pct in enumerate(pcts):
                sw = bw_s * pct / 100.0
                self.rect(bx_s, ry, sw, 6.0, fill=zcols[zi], stroke='FFFFFF', lw=0.55)
                lbl_s = f'{znames[zi]} {pct:.1f}%' if pct >= 15 else f'{pct:.1f}%'
                self.text(bx_s + sw / 2, ry + 4.1, lbl_s, 5.9 if pct >= 15 else 5.5, 'm', WHITE, align='c')
                bx_s += sw
        lx = MX + 42.0
        for zi in range(4):
            self.rect(lx, y + 22.8, 2.8, 2.1, fill=zcols[zi])
            self.text(lx + 3.8, y + 24.7, znames[zi], 6.0, 'r', MUTED)
            lx += 16.0

        y += 29.6
        hw = (CW - 6) / 2
        bx = MX + hw + 6
        yt_l = self.section_bar(MX, y, hw, '紅方大師 Top 6 佈兵地點（共 700 點）', RED, RED_SOFT)
        yl_end = self.table(MX, yt_l, [25, 16, 15, 33], ['地點', '投入點', '勝率', '2.0 戰術意圖'], [
            ['01 北滿', '100', '59.0%', '鎖穩自選東北大後方'],
            ['10 熱河', '100', '59.0%', '搶控藍方新立華北星'],
            ['37 武漢', '100', '59.0%', '鐵釘插進華中藍心臟'],
            ['26 南京', '99', '59.6%', '1 點即拔除藍控首都'],
            ['19 延安', '89', '56.2%', '鞏固陝北非鐵路基地'],
            ['03 長白山', '58', '62.1%', '備選 24 蘇北(52/62%)'],
        ], header_bg=RED, row_h=4.9, fsize=6.35, aligns=['l', 'c', 'c', 'l'])

        yt_r = self.section_bar(bx, y, hw, '藍方大師 Top 6 佈兵地點（共 600 點）', BLUE, BLUE_SOFT)
        yr_end = self.table(bx, yt_r, [25, 16, 15, 33], ['地點', '投入點', '勝率', '2.0 戰術意圖'], [
            ['12 張家口', '100', '41.0%', '必搶華北鐵路北門戶'],
            ['28 皖南', '100', '41.0%', '立刻反釘紅方新華東星'],
            ['34 豫東', '100', '41.0%', '搶控自家華中新戰場'],
            ['23 徐州', '100', '41.0%', '鎖死華東中樞交通線'],
            ['33 鄭州', '79', '45.6%', '搶先卡位全場最大絞肉機'],
            ['04 長春', '58', '37.9%', '或 02 哈爾濱(42/45.2%)'],
        ], header_bg=BLUE, row_h=4.9, fsize=6.35, aligns=['l', 'c', 'c', 'l'])

        y = max(yl_end, yr_end) + 3.2
        y = self.section_bar(MX, y, CW, '2.3 新手 2.0 開局照抄模板（重大修正 1.0 藍方「狂補南京」誤區！）', GOLD)
        y = self.table(MX, y, [19, 83, 82], ['陣營', '2.0 大師優先佈兵照抄配方', '1.0 → 2.0 必須立刻改正的開局誤區'], [
            ['紅方 2.0\n（7 點）', '● 非鐵路 4 點：01 北滿(1)＋10 熱河(1)＋19 延安(1)＋03 長白山／24 蘇北。\n● 鐵路潛伏 3 處各 1 點：必插 26 南京、37 武漢，第三點放 08 錦州／34 豫東。', '別把點數浪費在沒有星的偏遠後方！直接反插藍選新星（10 熱河、34 豫東）與首都南京、武漢，開局就讓藍方四處救火！'],
            ['藍方 2.0\n（6 點）', '● 華東／華中 4 點：必放 28 皖南(1)、23 徐州(1)、34 豫東(1)、33 鄭州(1)。\n● 華北／東北 2 點：必放 12 張家口(1)，東北放 02 哈爾濱(1) 或 04 長春(1)。', '【重大修正！】1.0 叫藍方狂補 26 南京（138 次勝率僅 43%！）。南京天生已有藍 4 重兵，大師 100 局「0 次」起手補南京，全改壓前線星格搶控！'],
        ], header_bg=TAN, row_h=9.6, fsize=6.4, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 2.6
        y = self.callout(MX, y, CW, '2.0 開局口訣：紅搶「封華東＋插京漢熱河」，藍搶「壓皖南＋控徐鄭豫東張家口」',
                         '起手選點與佈兵完全連動！紅方選 28 皖南封華東後，藍方立刻放 1 點進皖南中和控制，再一口氣拿下徐州、豫東、鄭州與張家口四顆空星（東北優先放 02 哈爾濱勝率 45.2%，優於 04 長春 37.9%）！', fsize=6.7)

        box_h = 26.5
        self.rect(MX, y, CW, box_h, fill=IVORY, stroke=RULE_LINE, lw=0.6, r=1.2)
        self.text(MX + 4.0, y + 4.5, '開局規則速查（128 張戰略佈局版現行規則）', 7.4, 'm', NAVY)
        col_w = (CW - 12.0) / 2
        left_r = [
            '1. 選點順序：紅 → 藍 → 紅 → 藍；每戰區限選 1 處一般格（禁外交格），共 17 ★。',
            '2. 自由佈兵：30 台灣與外交格（40、41）禁配；每格限 3 骰，滿 6 點才溢位。',
            '3. 紅方配點：非鐵路 11 格與 38 南昌可集中；其餘鐵路最多 3 處各 1 點。',
        ]
        right_r = [
            '4. 藍方配點：華東／華中須已有藍骰或相鄰；華北／東北合計最多 2 處各 1 點且禁日控格。',
            '5. 控制權：嚴格比「顆數」而非點數！白骰永不控制但可擋敵控。',
            '6. 外交牌 C00：開局交紅方且不占手牌上限；前／中／後期補滿 8／9／10 張。',
        ]
        cy = y + 8.8
        for ln in left_r:
            cy = self.para(MX + 4.0, cy, ln, col_w, 6.05, 3.0)
        cy = y + 8.8
        for ln in right_r:
            cy = self.para(MX + 8.0 + col_w, cy, ln, col_w, 6.05, 3.0)

    # -------- Page 4: Headline Strategy 2.0 & Scoring Timing --------
    def build_p4(self):
        self.new_page('第三章 · 頭條策略與計分時機', '三、頭條選擇策略 2.0：告別盲搶計分頭條，精準卡點發動', '頭條依印製 OP 由 4 → 0 結算、計分牌最後、同點紅先。2.0 最大共識：把計分留到 AR6 / AR8！')

        self.rect(MX, 34.5, CW, 12.5, fill=IVORY, stroke=GOLD, lw=0.65, r=1.0)
        self.text(MX + 4.0, 39.0, '2.0 計分頭條大瘦身：', 7.4, 'm', NAVY)
        self.text(MX + 35.0, 39.0, '紅方計分頭條僅 6.5%（17/263，1.0 為 19.8%） ｜ 藍方僅 4.7%（13/274，勝率僅 38.5%，1.0 為 28.6%）', 6.9, 'r', INK)
        self.text(MX + 4.0, 44.0, '大師最佳結算輪次：', 7.1, 'm', CRIMSON)
        self.text(MX + 33.5, 44.0, '超過 80% 計分牌壓到 AR5–AR8 結算（紅 AR6 100 次 / AR8 61 次；藍 AR6 107 次 / AR8 54 次），先用整回合把分差拉到極限！', 6.75, 'r', MUTED)

        y = self.section_bar(MX, 50.0, CW, '3.1 紅方各時期大師推薦頭條（僅計實際成功發動 · 基準紅勝率 59%）', RED, RED_SOFT)
        y = self.table(MX, y, [12, 46, 19, 13, 15, 79],
                       ['時期', '推薦頭條牌', '屬性 / OP', '發動次', '勝率', '2.0 大師為何搶頭條？'],
                       [
                           ['初期', 'E18 古田會議·黨指揮槍', '紅 / 3·駐', '12', '75.0%', '【2.0 新王！】全場被政變防禦 +2 兼打 0 重擲，1,393 政變環境早拍必賺！'],
                           ['初期', 'E14 龍潭三傑·中央特科', '紅 / 0·移', '40', '70.0%', '0 OP 神偷襲：全透視藍手牌＋空降紅 2＋保護政變，完全不虧點數。'],
                           ['初期', 'E33 清黨與肅反', '白 / 4', '17', '64.7%', '4 OP 最高優先權先手降藍全回合 −1 OP，壓死初期節奏。'],
                           ['初期', 'E38 農村包圍城市', '紅 / 3·移', '17', '58.8%', '非鐵路格補紅 2 並移／拆敵鐵路戰場，直接重創華東／華北。'],
                           ['中期', 'M25 論持久戰', '紅 / 3·駐', '11', '72.7%', '日佔格放點一律 1 OP（無視敵控）＋打黃政變 +1，中期卡位神引擎！'],
                           ['中期', 'M22 潘漢年情報與偽軍反正', '紅 / 0·移', '23', '69.6%', '0 OP 偷襲二代目：看藍 2 牌＋空降紅 2＋免費保護政變。'],
                           ['中期', 'M23 平型關 / M24 百團大戰', '紅 / 2·4', '12 / 9', '66.7%', 'M23 穩拿 +1 VP＋戰功；M24 擁有 4 OP 先手壓制藍方中期頭條。'],
                           ['後期', 'L24 孟良崮戰役·圍點打援', '紅 / 2·移', '7', '85.7%', '廢除 L09 並解 L46；沂蒙山有紅即清華東藍 3 補紅 2＋1 VP＋戰功 +1！'],
                           ['後期', 'L32 遼瀋戰役·關門打狗', '紅 / 4·移', '10', '70.0%', '4 OP 先手！控錦州 +2 VP 並掃清東北藍軍，接 L01 單回合可轟 +15 VP！'],
                           ['後期', 'L33 淮海戰役·中原大決戰', '紅 / 4·移', '16', '68.8%', '4 OP 壓過藍 L46（3 OP）並解除護星，圍攻徐蚌鄭全相鄰＋鐵路支援！'],
                       ], header_bg=RED, row_h=5.0, fsize=6.35, aligns=['c', 'l', 'c', 'c', 'c', 'l'], highlight_cols={4: RED})

        y += 3.6
        y = self.section_bar(MX, y, CW, '3.2 藍方各時期大師推薦頭條（僅計實際成功發動 · 基準藍勝率 41%）', BLUE, BLUE_SOFT)
        y = self.table(MX, y, [12, 46, 19, 13, 15, 79],
                       ['時期', '推薦頭條牌', '屬性 / OP', '發動次', '勝率', '2.0 大師為何搶頭條？'],
                       [
                           ['初期', 'E32 西安事變', '白 / 4·移', '25', '52.0%', '4 OP 先手 +1 VP、警戒定 3、取消 E10/E27，超額勝率 +11% 穩抓主導！'],
                           ['初期', 'E05 四一二清黨', '藍 / 0·移', '24', '50.0%', '【2.0 大爆發！】0 OP 清 3 格紅點＋推升警戒，平均版面擺幅高達 +9.49！'],
                           ['初期', 'E35 化整為零·游擊擴編', '白 / 2', '8', '50.0%', '無視滿 6 拆雙骰搶控，藍打平均版面擺幅 +7.13，瞬間拉開華東華中。'],
                           ['中期', 'E36 收縮防線·整編併營', '白 / 2', '5', '80.0%', '（小樣本亮眼）合併敵／黃多顆小骰為 1 顆直接剝奪控制權。'],
                           ['中期', 'M13 戴笠 / M15 台兒莊', '藍 / 0·3', '5 / 7', '60 / 57%', 'M13 零點制裁黃軍 +1 VP 或保護政變；M15 鋪足白骰後頭條搶攻超穩。'],
                           ['中期', 'M17 開羅宣言', '藍 / 3·駐', '17', '47.1%', '美格 +1、+1～+2 VP、台灣護盾＋T4 受降額外加藍 1，越早駐場越賺。'],
                           ['後期', 'L18 遷台防線 / L42 白皮書', '藍4 / 白2', '8 / 5', '50 / 60%', 'L18 台灣升格第 5 ★ 防紅華東速勝；L42 補美格並立刻取回外交牌 C00！'],
                           ['後期', 'L14 馬歇爾停戰 / L17 戡亂', '藍 / 3·4', '14 / 7', '42.9%', '領先用 L14 降警戒兼封區保分；落後用 4 OP L17 強拉警戒 5 反撲。'],
                       ], header_bg=BLUE, row_h=5.0, fsize=6.35, aligns=['c', 'l', 'c', 'c', 'c', 'l'], highlight_cols={4: BLUE})

        y += 3.6
        y = self.section_bar(MX, y, CW, '3.3 2.0 頭條五大避雷針（大師實測勝率偏低，多張打破 1.0 迷思！）', CRIMSON, GOLD_SOFT)
        y = self.table(MX, y, [44, 11, 13, 14, 102],
                       ['陷阱頭條牌', '陣營', '次數', '頭條勝率', '為什麼 2.0 不再推薦盲搶頭條？（改進打法）'],
                       [
                           ['E09 德國軍事顧問團', '藍', '20', '20.0%', '【打破 1.0！】T1–T2 頭條過早拍出會讓出節奏、被紅 E14/E18 先手搶控；改於 AR 先卡位或等有大型鐵路會戰時再拍！'],
                           ['E29 東北易幟', '藍', '15', '20.0%', '開局東北紅兵密集，若無足夠東北／華北支撐就硬搶頭條，易被紅反手政變收割；先鋪點再於 AR 發動。'],
                           ['M20 中國遠征軍與美械整訓', '藍', '14', '28.6%', '【打破 1.0！】1.0 頭條勝 75%，但在 2.0 大師對局中 M20 是唯一能立刻解除紅方 M29 陷阱的救命卡！未見 M29 前盲拍頭條等於自毀護身符！'],
                           ['L46 重點進攻與清剿', '藍', '11', '27.3%', '僅 3 OP！後期若紅手握 4 OP L33 淮海戰役，頭條必被紅先手壓過並當場拆除 L46 護星；建議確認 L33 離場或改 AR 打！'],
                           ['L31 平津戰役·北平解放', '紅', '11', '36.4%', '必須「同時控制 14 天津＋12 張家口」才能和平收編北平並 +1 VP！未湊齊津張前千萬別盲拍頭條，改於 AR 先奪津張再發動！'],
                       ], header_bg=CRIMSON, row_h=5.9, fsize=6.25, aligns=['l', 'c', 'c', 'c', 'l'], highlight_cols={3: CRIMSON})

        y += 2.6
        self.callout(MX, y, CW, '大師頭條秘技：E13 100% 封殺律與 L35《劃江而治》的雙重用法',
                     '1. 實測藍方 14 次將 E13《中統破獲地下電台》放上頭條，14/14 = 100% 直接取消紅方頭條（連 3 OP M29、4 OP M01 都秒殺）！紅方懷疑對手有 E13 時請用次要牌試探。\n'
                     '2. L35《劃江而治》（白 4 OP）僅在警戒＝2 時生效（讓對手 +5 VP 立即終局）。警戒≠2 時大師常把 L35 當「安全清牌頭條」（紅 9 局全勝），不留給對手 4 OP，同時保住己方 AR 高點手牌！', fsize=6.6)

    # -------- Page 5: Action Modes & CDG Hand Economy ("Prisoner Hold") --------
    def build_p5(self):
        self.new_page('第四章 · 出牌行動與手牌經濟', '四、出牌策略與「CDG 手牌經濟模型」', '大師 AI 贏進階 AI 22% 勝率的真正秘密：不只算盤面，更精算每張手牌是「資產」還是「負債」！')

        y = self.section_bar(MX, 34.5, CW, '4.1 大師 AI (v6.6) 行動模式占比（初／中／後期，100 局完整統計 · 比較 1.0 大變革）', NAVY)
        y = self.table(MX, y, [44, 23, 23, 23, 23, 24, 24],
                       ['行動模式（非頭條／非強制）', '紅 T1–2', '藍 T1–2', '紅 T3–4', '藍 T3–4', '紅 T5–7', '藍 T5–7'],
                       [
                           ['放置影響力 place（光束搜尋）', '46.6%', '34.4%', '34.2%', '38.3%', '28.3%', '21.9%'],
                           ['政變 coup（壓警戒／搶控）', '13.5%', '18.1%', '16.6%', '9.3%', '22.1%', '23.1%'],
                           ['會戰 battle（高翻控進攻）', '13.3%', '15.8%', '4.5%', '4.9%', '19.2%', '24.1%'],
                           ['主動發動事件 event', '17.3%', '20.4%', '12.0%', '12.7%', '15.0%', '12.8%'],
                           ['政經動員 mobil（精準消音）', '5.3%', '7.9%', '12.4%', '14.0%', '5.7%', '8.4%'],
                           ['戰略佈局（立／移／撤合計）', '3.7%', '3.0%', '19.8%', '18.5%', '9.2%', '9.3%'],
                           ['破壞／修復鐵路（僅 43 次！）', '0.3%', '0.4%', '0.5%', '0.7%', '0.4%', '0.6%'],
                       ], row_h=4.9, fsize=6.5, aligns=['l', 'c', 'c', 'c', 'c', 'c', 'c'], highlight_cols={0: NAVY})

        y += 3.5
        y = self.section_bar(MX, y, CW, '4.2 新手 2.0 每回合出牌決策樹（升級「四問手牌經濟法」！）', TEAL)
        box_h = 74.0
        self.rect(MX, y, CW, box_h, fill='FFFFFF', stroke=RULE_LINE, lw=0.6, r=1.2)

        def fbox(bx, by, bw, bh, txt, fill=IVORY, stroke=NAVY, tc=INK, fs=6.4):
            self.rect(bx, by, bw, bh, fill=fill, stroke=stroke, lw=0.65, r=1.4)
            ls = self.wrap(txt, bw - 2.8, fs, 'm')
            lh_f = fs * 0.45
            sy = by + (bh - len(ls) * lh_f) / 2 + fs * 0.34
            for i, ln in enumerate(ls):
                self.text(bx + bw / 2, sy + i * lh_f, ln, fs, 'm', tc, align='c')

        def arrow(x1, y1, x2, y2, lbl='', lx=None, ly=None):
            self.line(x1, y1, x2, y2, NAVY, 0.7)
            c = self.c
            c.saveState()
            c.setFillColor(hx(NAVY))
            p = c.beginPath()
            if abs(x2 - x1) < 0.2 and y2 > y1:
                p.moveTo(x2 * mm, self.y_pt(y2))
                p.lineTo((x2 - 1.05) * mm, self.y_pt(y2 - 1.9))
                p.lineTo((x2 + 1.05) * mm, self.y_pt(y2 - 1.9))
            elif abs(y2 - y1) < 0.2 and x2 > x1:
                p.moveTo(x2 * mm, self.y_pt(y2))
                p.lineTo((x2 - 1.9) * mm, self.y_pt(y2 - 1.05))
                p.lineTo((x2 - 1.9) * mm, self.y_pt(y2 + 1.05))
            p.close()
            c.drawPath(p, stroke=0, fill=1)
            c.restoreState()
            if lbl:
                self.text(lx if lx is not None else (x1 + x2) / 2, ly if ly is not None else (y1 + y2) / 2 - 0.8, lbl, 5.8, 'm', CRIMSON, align='c')

        fx = MX + 5.5
        fbox(fx, y + 3.8, 46, 10.6, '1. 手上有計分牌嗎？', GOLD_SOFT, GOLD, NAVY, 6.6)
        arrow(fx + 46, y + 9.1, fx + 59, y + 9.1, '有', fx + 52.5, y + 7.8)
        fbox(fx + 59, y + 3.8, 55, 10.6, '是最後一輪，或優勢見頂？', GOLD_SOFT, GOLD, INK, 6.3)
        arrow(fx + 114, y + 9.1, fx + 127, y + 9.1, '是', fx + 120.5, y + 7.8)
        fbox(fx + 127, y + 3.8, 46, 10.6, '立刻計分（禁留手）\n否則壓至 AR6 / AR8！', RED_SOFT, RED, RED, 6.1)

        arrow(fx + 23, y + 14.4, fx + 23, y + 21.8, '無', fx + 19.5, y + 18.8)
        fbox(fx, y + 21.8, 46, 11.4, '2. 有 0–1 OP 敵毒牌？\n(E05/E14/M22/E22)', RED_SOFT, CRIMSON, CRIMSON, 6.1)
        arrow(fx + 46, y + 27.5, fx + 59, y + 27.5, '有', fx + 52.5, y + 26.2)
        fbox(fx + 59, y + 21.8, 114, 11.4, '【2.0 大師留牌封印術！】無法用動員燒掉 → 直接鎖在手裡當「終身留牌囚犯」不打出去，讓敵方王牌永遠卡死在你的手牌格！', GOLD_SOFT, CRIMSON, INK, 6.15)

        arrow(fx + 23, y + 33.2, fx + 23, y + 40.6, '無', fx + 19.5, y + 37.6)
        fbox(fx, y + 40.6, 46, 11.4, '3. 有 2–4 OP 敵核彈？\n(M19/M29/E17/E18)', GOLD_SOFT, GOLD, NAVY, 6.1)
        arrow(fx + 46, y + 46.3, fx + 59, y + 46.3, '有', fx + 52.5, y + 45.0)
        fbox(fx + 59, y + 40.6, 55, 11.4, '實盤試算損失極痛\n且本回合有動員額度？', GOLD_SOFT, GOLD, INK, 6.1)
        arrow(fx + 114, y + 46.3, fx + 127, y + 46.3, '是', fx + 120.5, y + 45.0)
        fbox(fx + 127, y + 40.6, 46, 11.4, '投入動員壓制！\n否則挑無痛點硬吃', TEAL_SOFT, TEAL, TEAL, 6.1)

        arrow(fx + 23, y + 52.0, fx + 23, y + 59.0, '無', fx + 19.5, y + 56.2)
        fbox(fx, y + 59.0, 46, 10.8, '4. 依時期執行最佳行動', DEEP_NAVY, GOLD, LIGHT_GOLD, 6.4)
        arrow(fx + 46, y + 64.4, fx + 59, y + 64.4)
        fbox(fx + 59, y + 59.3, 36, 10.2, '初期 T1–2\n光束放點＋搶政變', RED_SOFT, RED, INK, 5.95)
        fbox(fx + 98, y + 59.3, 36, 10.2, '中期 T3–4\n卡位＋佈局迎受降', GOLD_SOFT, GOLD, INK, 5.95)
        fbox(fx + 137, y + 59.3, 36, 10.2, '後期 T5–7\n會戰翻控＋壓警戒', BLUE_SOFT, BLUE, INK, 5.95)

        y += box_h + 3.5
        hw = (CW - 6) / 2
        bx = MX + hw + 6
        yt_l = self.section_bar(MX, y, hw, '4.3 政經動員壓制榜（2.0 精準版：共 624 次，>92% 燒敵牌）', RED, RED_SOFT)
        yl_end = self.table(MX, yt_l, [44, 45], ['紅燒藍 Top 6（273 次 · 敵牌 93.8%）', '藍燒紅 Top 6（351 次 · 敵牌 92.0%）'], [
            ['M19 封鎖陝甘寧 (31 #1)', 'E17 中華蘇維埃 (33 #1)'],
            ['E09 德國顧問團 (28)', 'M29 敵後摩擦泥淖 (33 #1)'],
            ['M17 開羅宣言 (23)', 'E18 古田會議 (26)'],
            ['M18 皖南事變 (18)', 'E38 農村包圍城市 (23)'],
            ['E37 黃金十年 (17)', 'M25 論持久戰 (20)'],
            ['M15 台兒莊 / L46 清剿 (16/16)', 'E16 井岡山 / L47 原則 (14/14)'],
        ], header_bg=RED, row_h=4.9, fsize=6.2, aligns=['l', 'l'])

        yt_r = self.section_bar(bx, y, hw, '4.4 大師獨家「回合末留牌封印黑名單」（1,044 次留牌！）', BLUE, BLUE_SOFT)
        yr_end = self.table(bx, yt_r, [44, 45], ['紅方最常封印不打（570 次）', '藍方最常封印不打（474 次）'], [
            ['E05 四一二清黨 (92 次！0 OP)', 'E22 一二九學運 (57 次！1 OP)'],
            ['E23 皇姑屯事件 (29 次！0 OP 黃)', 'E14 龍潭三傑 (52 次！0 OP)'],
            ['E13 中統破獲電台 (27 次！1 OP)', 'E23 皇姑屯事件 (48 次！0 OP 黃)'],
            ['E06 寧漢合流 (24 次)', 'M22 潘漢年情報 (42 次！0 OP)'],
            ['M14 八百壯士 (21 次！1 OP)', 'M08 汪精衛偽政權 (24 次！0 OP 黃)'],
            ['M04 轟炸 / M13 戴笠 (18 / 17)', 'E15 南昌 / E16 / E21 (14/11/11)'],
        ], header_bg=BLUE, row_h=4.9, fsize=6.2, aligns=['l', 'l'])

        y = max(yl_end, yr_end) + 3.5
        y = self.section_bar(MX, y, CW, '4.5 政經動員里程碑實測（為何 2.0 雙方 0 局打到第 8 格？）', GOLD)
        y = self.table(MX, y, [32, 24, 24, 24, 24, 56],
                       ['陣營（總動員次）', '達第 1 格 / 勝率', '達第 2 格 / 勝率', '達第 3 格 / 勝率', '達第 5 格 / 勝率', '2.0 大師動員節奏解析'],
                       [
                           ['紅方（273 次）', '75 局 / 62.7%', '47 局 / 61.7%', '22 局 / 63.6%', '3 局 / 33.3%', '動員非衝分賽道：僅燒最痛藍駐場，第 6/8 格皆 0 局！'],
                           ['藍方（351 次）', '71 局 / 43.7%', '53 局 / 45.3%', '36 局 / 47.2%', '11 局 / 54.5%', '燒紅駐場略多（達第 5 格勝率升至 54.5%），第 8 格 0 局！'],
                       ], header_bg=TAN, row_h=5.8, fsize=6.3, aligns=['c', 'c', 'c', 'c', 'c', 'l'], highlight_cols={0: NAVY})

        y += 3.5
        self.callout(MX, y, CW, '2.0 黃金手牌法則：動員只燒「強制駐場核彈」，0–1 OP 敵毒牌直接關進「留牌小黑屋」！',
                     '1.0 雙方狂衝 932 次動員（場均衝到第 3.5 格）；2.0 大師總動員驟降至 624 次（紅僅 273 次、0 局打到第 8 格），因為每手只燒「會滾雪球整場的敵方駐場陷阱」（如 M19/M29/E17/E18/E09/M17/L46）！至於不能動員的 0 OP 敵牌（E05/E14/M22/E23/M08）和低點毒牌（E22/E13），大師絕不幫對手免費打出，直接靠回合末「合法留 1 張非計分牌」把對方王牌永遠封印！', fsize=6.7)

    # -------- Page 6: Coups (1,393), Battles (1,306 Expectimax), Peace Truce (31) --------
    def build_p6(self):
        self.new_page('第五章 · 政變、會戰與和平停戰', '五、1,393 政變、1,306 會戰與全面和平停戰 2.0 博弈', '大師 AI 徹底解放政變與低點差高翻控會戰——讀懂「控制翻轉率」與「警戒線時鐘」，勝率立刻翻倍！')

        y = self.section_bar(MX, 34.5, CW, '5.1 政變現行規則實戰矩陣（2.0 大師累計 1,393 次，較 1.0 暴增 +41%！）', NAVY)
        y = self.table(MX, y, [34, 24, 15, 29, 28, 54],
                       ['政變類型', '次數 (紅/藍)', '成功率', '成功額外效果', '失敗（平手）額外', '2.0 大師實戰應用與熱點'],
                       [
                           ['非停戰區 ★（非白）', '854 (449/405)', '63.2%', '警戒 −1（到 1 和平！）', '無（僅撤骰，0 VP）', '領先方最安全收官神技！熱點：37 武漢(85)、04 長春(80)、02 哈爾濱(66)。'],
                           ['停戰區 ★（非白）', '272 (152/120)', '69.5%', '警戒 +1（破停火！）', '對手 +1 VP（共 83）', '雙刃劍！落後方平均 2.28 OP 強破停火防敵搶和！熱點：26 南京(53)、23 徐州(33)。'],
                           ['一般格（非 ★）', '242 (110/132)', '59.9%', '無', '無（0 VP）', '低 OP (均 1.38) 零風險搶控制！熱點：29 杭州(33)、38 南昌(30)、08 錦州(18)。'],
                           ['紅打白骰（W）', '25 (25/0)', '40.0%', '無論何地皆無', '無論何地皆無', '【顛覆 1.0！】由 370 次暴跌至 25 次！只挑 39 長沙(17) 搶華中，不再亂浪費 OP。'],
                           ['[子集]中期打黃骰', '294 (169/125)', '57.5%', '依戰場格警戒 ±1', '停戰區仍送 +1 VP', '2.0 中期打黃大幅增加（1.0 為 170 次），停戰區失敗共送 18 VP，務必算清點數！'],
                       ], row_h=6.8, fsize=6.25, aligns=['l', 'c', 'c', 'c', 'c', 'l'], highlight_cols={2: NAVY})

        y += 3.8
        y = self.section_bar(MX, y, CW, '5.2 聯合會戰實戰數據（1,306 場）：揭秘大師「Expectimax 低點差高翻控哲學」', CRIMSON)
        self.rect(MX, y, CW, 42.5, fill=IVORY, stroke=RULE_LINE, lw=0.55, r=1.0)
        stats_b = [
            ('+3.94 點', '平均進攻基礎戰力差\n(1.0 為 +9.23 點！)'),
            ('79.9% / 86.2%', '會戰控制翻轉率 (紅/藍)\n(雖僅 36% 攻勝卻狂翻控！)'),
            ('1.1%', '弱方以弱勝強爆冷率\n(13 / 1,228 場)'),
            ('84 場 / 357 格', '停戰區事件會戰 (紅55/藍29)\n會戰累計推升警戒格數'),
        ]
        sbw = CW / 4
        for i, (big, lbl) in enumerate(stats_b):
            self.text(MX + i * sbw + sbw / 2, y + 8.0, big, 9.8, 'm', CRIMSON if i in (0, 1) else NAVY, align='c')
            self.para(MX + i * sbw + 2.0, y + 12.8, lbl, sbw - 4.0, 5.9, 3.0, color=MUTED, align='c')
            if i < 3:
                self.line(MX + (i + 1) * sbw, y + 3.0, MX + (i + 1) * sbw, y + 19.5, RULE_LINE, 0.4)

        self.line(MX + 4, y + 21.0, MX + CW - 4, y + 21.0, RULE_LINE, 0.4)
        self.para(MX + 4.5, y + 25.0,
                  '● 【2.0 核心頓悟——為何大師只領先 +3.94 點就果斷開戰？】1,306 場會戰結果分布：攻勝（2:1/3:1）36.2%（473 場）、1:1 兩敗俱傷 58.7%（767 場，含 352 場主力大會戰推升警戒！）、守勝僅 5.1%（66 場）。對著對手 1–2 點薄骰開戰時，就算只打出「1:1 消耗」，照樣清空對方控制權（紅翻控 79.9%、藍高達 86.2%！）——這遠比等 +9 點溢殺更省 OP！\n'
                  '● 鐵路遠援依賴度：紅攻 56.1% / 藍攻 71.4% 使用鐵路遠援（攻均支援 6.47 / 7.31 點）。五大絞肉機：33 鄭州(223 場遙遙領先！)、12 張家口(94)、37 武漢(85)、34 豫東(77)、06 瀋陽(60)。',
                  CW - 9.0, 6.3, 3.45, color=INK)

        y += 46.2
        y = self.section_bar(MX, y, CW, '5.3 全面和平停戰 31 局全解析：紅方反超 18:13，主動政變收官 21/21 全勝！', TEAL, TEAL_SOFT)
        self.rect(MX, y, CW, 49.0, fill='FFFFFF', stroke=TEAL, lw=0.6, r=1.0)
        # Left half: Visual horizontal breakdown bars of the 31 Peace Truce games
        self.text(MX + 4.5, y + 5.6, '31 局全面和平停戰「觸發途徑 × 勝方」實測統計', 7.2, 'm', TEAL)
        p_bars = [
            ('紅方政變壓警戒 2→1（主動收割）', 15, RED),
            ('回合休兵 0 戰功（自然滑落·藍勝）', 7, BLUE),
            ('藍方政變壓警戒 2→1（主動收割）', 6, BLUE),
            ('回合休兵 0 戰功（自然滑落·紅勝）', 3, RED),
        ]
        for idx, (lbl, cnt, clr) in enumerate(p_bars):
            by = y + 9.2 + idx * 7.6
            self.text(MX + 4.5, by + 3.4, lbl, 6.2, 'r', INK)
            bw_p = 36.0 * cnt / 15.0
            self.rect(MX + 53.0, by, bw_p, 4.4, fill=clr, r=0.6)
            self.text(MX + 54.4 + bw_p, by + 3.4, f'{cnt} 局', 6.2, 'm', clr)
        self.text(MX + 4.5, y + 43.2, '※ 和平終局平均分差僅 5.29 VP；主動按政變觸發停戰的 21 局，發動方 21/21 = 100% 全勝！', 6.1, 'm', CRIMSON)

        # Right half: Alert dynamics table / tips
        rx0 = MX + CW / 2 + 12.0
        self.line(rx0 - 4.0, y + 3.5, rx0 - 4.0, y + 45.5, RULE_LINE, 0.5)
        self.text(rx0, y + 5.6, '大局警戒 5 ↔ 1 雙向引擎（100 局統計）', 7.2, 'm', NAVY)
        al_rows = [
            '● 降警戒主力：非停戰 ★ 政變 540 次（418 次領先方發動）、回合休兵 158 次、E32 西安 53 次、L14 馬歇爾 19 次。',
            '● 升警戒主力：會戰推升 357 格（292 次落後方發動！）、停戰區 ★ 政變破停火 189 次（167 次落後方！）、E05 34 次、M01 22 次。',
            '● 【2.0 新殺招：算準「零戰功休兵」！】高達 10 局（藍 7 / 紅 3）是在雙方本回合 0 戰功時，領先方最後一輪壓警戒到 2，借回合末自動休兵 2→1 絕殺（詳見 P.12 第 67 局）！',
        ]
        cy_r = y + 10.6
        for rtxt in al_rows:
            cy_r = self.para(rx0, cy_r, rtxt, CW / 2 - 15.5, 6.1, 3.25)

        y += 52.5
        hw = (CW - 6) / 2
        bx = MX + hw + 6
        yt_l = self.section_bar(MX, y, hw, '5.4 會戰五階結果分布（1,306 場實測）', CRIMSON, RED_SOFT)
        yl_end = self.table(MX, yt_l, [32, 16, 15, 26], ['會戰結果階級', '場次', '占比', '實戰戰略效果'], [
            ['3:1 全殲收編', '190', '14.5%', '原地收編＋推升警戒'],
            ['2:1 擊潰勝', '283', '21.7%', '重創守軍＋推升警戒'],
            ['1:1 兩敗俱傷', '767', '58.7%', '352 場升級主力大會戰！'],
            ['1:2 守方反擊', '34', '2.6%', '攻方反遭重創（極少）'],
            ['1:3 守方反殲', '32', '2.5%', '弱方爆冷僅 1.1%'],
        ], header_bg=CRIMSON, row_h=5.2, fsize=6.25, aligns=['l', 'c', 'c', 'l'], highlight_cols={1: CRIMSON})

        yt_r = self.section_bar(bx, y, hw, '5.5 全場六大絞肉機戰場（累計會戰場次）', NAVY, BLUE_SOFT)
        yr_end = self.table(bx, yt_r, [26, 18, 45], ['戰場地點', '會戰場次', '為何成為兵家必爭咽喉？'], [
            ['33 鄭州★', '223 場', '全圖第一絞肉機！華中鐵路總樞紐'],
            ['12 張家口★', '94 場', '華北北門戶兼 L31 平津必控條件'],
            ['37 武漢★', '85 場', '華中大城，開局紅必插鐵釘焦點'],
            ['34 豫東★', '77 場', '2.0 藍 #2 首選新星，連通華中華東'],
            ['06 瀋陽 / 23 徐州', '60 / 57', '東北與華東核心幹線，遠援交會口'],
        ], header_bg=NAVY, row_h=5.2, fsize=6.25, aligns=['l', 'c', 'l'], highlight_cols={1: NAVY})

        y = max(yl_end, yr_end) + 3.5
        self.callout(MX, y, CW, '2.0 警戒線實戰口訣：「領先踩政變，落後打會戰；雙零戰功時，警戒 2 就是終點線！」',
                     '新手最常犯的錯是「只以為藍方能打和平停戰」，或忘記「雙方戰功皆為 0 時回合末會自動降 1 格警戒」。實測 31 局和平終局中，紅方在 T5 靠和平停戰狂拿 7 勝、T2 拿 4 勝！只要己方領先＋警戒 ≤ 3，無論執紅執藍都要立刻切換收官思維！', fsize=6.7)

    # -------- Page 7: Rail Truth (600 -> 43), Strategic Layout (936), C00 Corrected Rules --------
    def build_p7(self):
        self.new_page('第五章 · 鐵路真相、佈局與外交牌', '六、鐵路破修真相、戰略佈局拆星與 C00 外交牌正解', '對比 1.0 與 2.0 落差最大的三大進階系統——幫你省下無數浪費的 2–4 OP，並修正 1.0 的 C00 規則誤讀！')

        y = self.section_bar(MX, 34.5, CW, '6.1 鐵路破壞與修復真相：為何從 1.0 的 600 次暴跌至 2.0 大師僅 43 次？', TEAL, TEAL_SOFT)
        self.rect(MX, y, CW, 49.0, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.0)
        # Visual 1.0 vs 2.0 comparison bar block on left
        self.text(MX + 4.5, y + 5.8, '100 局累計鐵路破修次數：1.0 進階 vs 2.0 大師', 7.1, 'm', TEAL)
        self.text(MX + 4.5, y + 11.8, '1.0 進階 AI (v5.5)', 6.3, 'm', MUTED)
        self.rect(MX + 34.0, y + 8.5, 52.0, 4.8, fill=SLATE, r=0.6)
        self.text(MX + 87.5, y + 11.9, '600 次（72% 局出現）', 6.2, 'm', SLATE)

        self.text(MX + 4.5, y + 19.2, '2.0 大師 AI (v6.6)', 6.3, 'm', CRIMSON)
        self.rect(MX + 34.0, y + 15.9, 3.8, 4.8, fill=CRIMSON, r=0.6)
        self.text(MX + 39.2, y + 19.3, '43 次（僅 25% 局 · 破 39 / 修 4）', 6.2, 'm', CRIMSON)

        self.line(MX + 4.5, y + 23.8, MX + CW - 4.5, y + 23.8, RULE_LINE, 0.4)
        self.para(MX + 4.5, y + 27.6,
                  '● 【大師經濟學揭秘——為何幾乎不花 2 OP 炸鐵路？】破壞／修復 1 段鐵路需消耗整整 2 OP（相當於放棄 2 次放點、1 次移除戰場或 1 次中強度政變），且只阻斷「鐵路遠援」、不改控制、不加 VP、不改警戒！大師用統一淨 VP 估值反覆驗證：多數時候花 2 OP 炸軌的淨收益遠低於直接搶點／政變／打會戰！\n'
                  '● 【什麼時候才真正值得破／修鐵路？】2.0 僅在 25% 對局中精準出招（T1–2 12次、T3–4 15次、T5–7 16次）：① 紅炸 33-34（鄭豫，4次）、02-04（哈長）、23-25（徐蚌）阻斷藍方關鍵戰場的遠援大軍；② 藍炸 33-35（鄭南，4次）、08-14（錦津）防紅從華中／東北鐵路遠援突襲！新手請改掉「後期無腦猛炸鐵路」的 1.0 習慣，改為「準備守關鍵大城或發動大戰役前才精準切 1 刀」！',
                  CW - 9.0, 6.25, 3.45, color=INK)

        y += 52.5
        y = self.section_bar(MX, y, CW, '6.2 戰略佈局 2.0（累計 936 次 · 場均 9.36 次）：雙步連拆縮星與 L46 護星 124 格次！', GOLD)
        y = self.table(MX, y, [24, 80, 80], ['佈局動作', '紅方大師習慣（共 485 次：立 221 / 移 154 / 撤 110）', '藍方大師習慣（共 451 次：立 172 / 撤 154 / 移 125）'], [
            ['建立戰場\n(3 OP)', '專攻紅控非鐵路／邊區：35 南陽(35)、22 沂蒙山(22)、24 蘇北(21)、36 大別山(19)、38 南昌(14)、19 延安(13)。', '專攻藍控鐵路樞紐與台灣：25 蚌埠(20)、37 武漢(12)、07 遼西(12)、05 四平(10)、20 濟南(10)、27 上海/29 杭州(9)、30 台灣(8)。'],
            ['移除戰場\n(2 OP)', '【雙步破全控！】拆藍控大城：27 上海(15)、37 武漢(14)、26 南京(13)、04 長春(10)，壓低藍方華東／華中得分並瓦解 L03 威脅。', '【反殺紅星！】狂拆紅方華東釘子：23 徐州(21)、26 南京(14)、28 皖南(13)、24 蘇北(10)、22 沂蒙山(10)——單回合連撤兩次逼出 L03 直勝！'],
            ['戰略轉移\n(4 OP)', '招牌搬星：把 26 南京★(30次!) 搬至 22 沂蒙山(6)/24 蘇北(5)/19 延安(4)；搬 37 武漢★(15次) 或 34 豫東★(10次) 瞬間逆轉兩區計分！', '反搬開局紅星：把 28 皖南★(19次!) 搬至 25 蚌埠(11)/29 杭州(4)；把 10 熱河★(13次) 搬至 16 石家莊(4)，把 01 北滿★(11次) 搬至四平／遼西！'],
        ], header_bg=TAN, row_h=10.5, fsize=6.35, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 3.2
        self.callout(MX, y, CW, '戰略佈局實戰關鍵指標：L46 護星 124 格次 · L47 省 20 OP · 取消單回合 ±1 上限',
                     '現行規則「不限同一回合戰場增減次數」！這使得 2.0 大師發展出極具殺傷力的「雙步連拆（Double-Revoke）」戰術（見 P.12 第 36 局，藍方 T7 連拆 23 徐州★ 兩次逆轉 L03 絕殺）。而藍方 L46《重點進攻與清剿》在 100 局共觸發 124 格次護星（駐場期間紅禁拆／移藍控戰場），是防守紅方搬南京★ 的唯一鐵壁！', border=GOLD, bg=GOLD_SOFT, title_color=CRIMSON, fsize=6.55)

        y += 23.0
        y = self.section_bar(MX, y, CW, '6.3 美蘇外交牌 C00（紅用 200 次 / 藍用 161 次）：重要規則修正與大師用法！', NAVY)
        y = self.table(MX, y, [30, 77, 77], ['指標 / 項目', '紅方大師（共 200 次 · 97.5% 為 5 OP！）', '藍方大師（共 161 次 · 97.5% 為 5 OP！）'], [
            ['外交格控制率', '40 莫斯科紅方控制率高達 95.5%（513/537 回合快照）', '41 華盛頓藍方控制率高達 98.9%（531/537 回合快照）'],
            ['行動模式排行', 'place (142 · 71%) ＞ shiftField (25) ＞ coup (19) ＞ battle (9) ＞ establish (4)', 'place (77 · 48%) ＞ coup (35 · 22%!) ＞ battle (21) ＝ shiftField (21) ＞ establish (5)'],
            ['2.0 最高價值用法', '5 OP 光束放點一口氣翻轉 2–3 格控制權，或 4 OP 搬走 26 南京★（不虧手牌！）。', '【5 OP 絕殺政變！】藍方高達 22% 用於 5 OP 高成功率政變壓警戒收官（見 P.12 第 67 局）！'],
        ], header_bg=NAVY, row_h=6.6, fsize=6.35, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 3.0
        y = self.callout(MX, y, CW, '【2.0 規則重大勘誤！】C00 的 5–6 OP 加成適用於「所有中國本土行動」，不只限放置影響力！',
                         '1.0 手冊誤寫「只有放置影響力才能獲 5–6 OP」；經核對遊戲核心引擎與 100 局戰報確認：每控制 1 座外交格（40 莫斯科／41 華盛頓），打出 C00 執行放置影響力、聯合會戰、政變或戰略佈局皆享 +1 OP（最高 6 OP！僅操作外交格本身固定 4 OP；若用於放置影響力，額外點數限定投入對應外交投射區）。此外，1949 終局計分持有 C00 另得 +1 VP，若總分平手則由紅方勝出！', border=BLUE, bg=BLUE_SOFT, title_color=BLUE, fsize=6.5)

        y += 1.2
        y = self.section_bar(MX, y, CW, '6.4 一表看懂「1.0 進階 AI (v5.5) → 2.0 大師 AI (v6.6)」核心實戰觀念升級', DEEP_NAVY, IVORY)
        self.table(MX, y, [34, 62, 88],
                   ['核心面向', '1.0 進階實測（v5.5 · 紅51:藍49）', '2.0 大師實測（v6.6 · 紅59:藍41）'],
                   [
                       ['開局選點與佈兵', '紅選大別山(81%)、藍選杭州並狂補南京(138次)', '100% 封區定式 28皖南→34豫東→01北滿→10熱河；藍 0 次補南京！'],
                       ['計分牌結算時機', '計分頭條高（紅 19.8% / 藍 28.6%）', '計分頭條暴跌至 6.5% / 4.7%，>80% 壓到 AR5–AR8 放大分差！'],
                       ['動員與手牌封印', '狂衝 932 次動員（均 3.5 格），未利用留牌封印', '精準縮至 624 次只燒駐場核彈；0–1 OP 敵毒牌留手封印 1,044 次！'],
                       ['政變與和平停戰', '988 次政變；和平停戰藍大勝（藍 19 : 紅 7）', '暴增至 1,393 次；和平停戰紅反超（紅 18 : 藍 13），主動收官 21/21 全勝！'],
                       ['會戰與鐵路破修', '均差 +9.23 才開戰；後期狂破修鐵路 600 次', '均差 +3.94 即打（翻控率 80–86%！）；鐵路破修銳減至僅 43 次！'],
                   ], header_bg=DEEP_NAVY, row_h=5.6, fsize=6.15, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

    # -------- Page 8: Era Guides 2.0 (Early, Mid + Exact Surrender Swing, Late) --------
    def build_p8(self):
        self.new_page('第六章 · 分時期 2.0 完整攻略', '七、初期 · 中期 · 後期 2.0 完整戰略指南（含 1945 受降精算）', '結合 100 局大師對戰的時期節奏、熱點格與受降前後盤面精確擺幅，每時期照表操課不迷路！')

        hw = (CW - 6) / 2
        bx = MX + hw + 6

        def era_block(y, badge_txt, title_txt, rule_note, accent, r_points, b_points, rh=56.0):
            self.rect(MX, y, CW, 7.4, fill=accent, r=1.0)
            self.text(MX + 4.5, y + 4.9, f'{badge_txt}  ｜  {title_txt}', 8.9, 'm', WHITE)
            self.text(PAGE_W - MX - 4, y + 4.8, rule_note, 6.4, 'r', LIGHT_GOLD, align='r')
            cy = y + 8.5
            self.rect(MX, cy, hw, rh, fill=RED_SOFT, stroke=RED, lw=0.6, r=1.0)
            self.rect(MX, cy, 2.3, rh, fill=RED)
            self.text(MX + 5, cy + 4.9, '紅方（中共）2.0 行動清單', 7.6, 'm', RED)
            py = cy + 9.4
            for pt in r_points:
                py = self.para(MX + 5, py, pt, hw - 8, 6.55, 3.55)

            self.rect(bx, cy, hw, rh, fill=BLUE_SOFT, stroke=BLUE, lw=0.6, r=1.0)
            self.rect(bx, cy, 2.3, rh, fill=BLUE)
            self.text(bx + 5, cy + 4.9, '藍方（國府）2.0 行動清單', 7.6, 'm', BLUE)
            py = cy + 9.4
            for pt in b_points:
                py = self.para(bx + 5, py, pt, hw - 8, 6.55, 3.55)
            return cy + rh + 4.0

        y = 34.2
        y = era_block(y, '初期（T1–T2）', '內戰前期：反制搶攻、手牌封印與光束搶控', '補滿 8 張 · 6 行動輪 · 禁打黃骰', NAVY, [
            '1. 【主動爭先】T1 末大師紅方已能平均領先 +0.66 VP！place 飆至 46.6%，重點搶 33 鄭州(131)、12 張家口(124)、02 哈爾濱(90)、23 徐州(89)。',
            '2. 【早開 E18 與 E14】E18 古田會議頭條勝率 75%（全場防政變 +2）；E14 龍潭三傑看光藍牌兼免費空降政變（勝 70%）。',
            '3. 【封印 0–1 OP 藍毒牌】摸到 E05 四一二清黨（mapΔ 高達 9.49！）、E13 中統、E23 皇姑屯，優先留在手裡當留牌封印！',
            '4. 【少盲立星、壓計分】初期立星僅佔 2.9%，把 OP 全拿去搶現有戰場；計分牌盡量壓到 AR6 最後一輪結算！',
        ], [
            '1. 【速戰搶 T1–T2】藍在 T1–T4 戰績 15:10（含 T1–T2 和平勝 9 局！）。趁開局點數強勢搶放 01 北滿(69)、10 熱河(62)、33 鄭州(52)、15 晉察冀(52)。',
            '2. 【頭條打 E32／E05】E32 西安事變 (52%) 與 E05 四一二清黨 (50%) 遠勝盲拍 E09 顧問團 (20%)！',
            '3. 【關死紅方情報王牌】摸到 0 OP 的 E14 龍潭三傑（藍封印 52 次）與 1 OP 的 E22 一二九（封印 57 次），絕不隨手送給紅方！',
            '4. 【壓制紅駐場核彈】摸到 E17 蘇維埃、E18 古田會議、E38 農村包圍，第一時間用動員燒掉！',
        ], rh=52.0)

        y = era_block(y, '中期（T3–T4）', '全面抗戰：佈局卡位、陷阱大戰與 1945 受降精算', '補滿 9 張 · 7 行動輪 · 禁互政變 · 只打黃', '7D5B0F', [
            '1. 【中期雙重心：佈局＋打黃政變】紅佈局升至 19.8%、政變飆至 16.6%（狂清黃骰奪控），重點放 23 徐州(42)、07 遼西(39)、18 太原(31)。',
            '2. 【1945 受降前瞻】關內自動補藍高達 +7.85 點（東北僅補紅 +3.71 點）！T4 末別在東北黃格浪費點數，改搶插關內黃軍 ★ 防藍白拿暴增！',
            '3. 【防死 M19、早開 M25】M19 封鎖陝甘寧是紅方動員燒除第 1 名 (31 次)；自己早開 M25 論持久戰（頭條 72.7%），無痛鑽日佔格！',
            '4. 【封印 M08／M13】繼續把 0 OP 的 M13 戴笠、M04 轟炸與低點藍卡鎖在留牌小黑屋。',
        ], [
            '1. 【收割受降紅利】T4 末關內自動補藍 +7.85 點是藍方最大中期紅利（且 M17 開羅宣言在 21/75 局再加台灣藍 1）！卡位 18 太原(61)、33 鄭州(53)、07 遼西(40)。',
            '2. 【M20 留著解 M29！】別在紅方 M29 敵後摩擦進場前就盲打 M20 頭條；摸到 M29 本尊立刻動員燒掉（33 次並列 #1）！',
            '3. 【封印 M22 潘漢年】0 OP 的 M22 無法動員，藍方大師封印高達 42 次，切勿白白交給紅方偷襲！',
            '4. 【嚴守黃牌風險】紅抽到 M01 盧溝橋勝率高達 76.5%、藍抽 M11 一號作戰勝率僅 26.7%——摸到 M11 務必找受損最輕的 AR 硬吃！',
        ], rh=54.5)

        y = era_block(y, '後期（T5–T7）', '國共決戰：20 VP 斬殺線、和平收官與雙步拆星', '補滿 10 張 · 8 行動輪 · 已無黃骰', CRIMSON, [
            '1. 【T5–T6 搶先終局】紅在 T5–T6 轟出 24:8 (75%) 恐怖勝率！領先後別執著拖 T7，警戒 ≤ 3 就直接連點非停戰 ★ 政變搶和平終局（紅靠此贏 18 局）！',
            '2. 【高翻控會戰＋三大戰役】會戰 (19.2%)＋政變 (22.1%) 合計破 41%！L24 孟良崮 (85.7%)、L32 遼瀋 (70%)、L33 淮海 (68.8%) 串聯一波衝 20 VP！',
            '3. 【嚴防藍方雙步連拆 L03】就算領先 +8 VP 仍會被藍方連拆華東星秒殺（見 P.12 第 36 局）！華東務必維持 ≥ 2 格紅控安全星，別把 L03 留到 AR8 自爆！',
            '4. 【少炸鐵路、多搶鄭津徐】放棄盲目炸軌，集中點數爭奪 33 鄭州(73)、14 天津(52)、23 徐州(36)、26 南京(33)。',
        ], [
            '1. 【三大絕殺路線】藍方後期絕不跟紅方打慢節奏消耗！鎖定三條收官線：① 領先時壓警戒＋0 戰功休兵搶和平；② L46 護星＋雙步拆紅華東星逼出 L03 全控；③ 高點會戰 (24.1%) 速衝 −20 VP！',
            '2. 【L18＋L11 台灣鐵壁】L18 遷台防線（把台灣升格為華東第 5 ★）搭配 L11 古寧頭（上海／杭州／台灣補藍 3＋拆骰，跨海攻 −3、政變 −2），鎖死華東不崩盤！',
            '3. 【燒 L47／L33／L34】摸到紅方後期引擎與三大戰役果斷動員燒除，別留給紅方在 AR0–AR1 連爆（L32→L01 單回合可轟 +15 VP）！',
            '4. 【善用 5 OP C00 政變】關鍵回合留住 C00 當 5 OP 必中政變，打進非停戰 ★ 一擊定勝負！',
        ], rh=54.5)

        # Compact T4 1945 Surrender KPI strip
        self.rect(MX, y, CW, 17.5, fill=IVORY, stroke=GOLD, lw=0.6, r=1.0)
        self.text(MX + 4.0, y + 4.6, 'T4 末「1945 日本投降」實測盤面精確擺幅（75 局進入 T5 統計）', 7.1, 'm', '7D5B0F')
        surr = [
            ('−37.39 點', '全場清空日軍黃骰'),
            ('+3.71 點', '東北黃格自動補紅 1'),
            ('+7.85 點', '關內黃格自動補藍 1'),
            ('+2.25 點', '台灣補藍（21 局享 M17 +1）'),
        ]
        sw4 = CW / 4
        for i, (big, lbl) in enumerate(surr):
            self.text(MX + i * sw4 + sw4 / 2, y + 10.6, big, 8.8, 'm', RED if i == 1 else BLUE if i in (2, 3) else TAN, align='c')
            self.text(MX + i * sw4 + sw4 / 2, y + 14.8, lbl, 5.9, 'r', MUTED, align='c')
            if i < 3:
                self.line(MX + (i + 1) * sw4, y + 6.5, MX + (i + 1) * sw4, y + 15.5, RULE_LINE, 0.4)

        self.callout(MX, y + 20.0, CW, '一句話掌握 2.0 三時期精髓',
                     '初期看「封區開局＋手牌封印」（紅搶先機、藍搶速勝），中期看「受降 +7.85 關內藍紅利＋陷阱消音」，後期看「高翻控會戰＋雙向和平＋雙步拆星」！', fsize=6.7)

    # -------- Helper for strong card rows on Pages 9–11 --------
    def card_entry(self, x, y, w, h, cid, title_line, badge_txt, stats_txt, desc, accent, gap=1.85):
        self.rect(x, y, w, h, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.2)
        self.rect(x, y, 1.8, h, fill=accent)
        th = min(21.0, h - 1.6)
        tw = th * (600 / 835)
        self.draw_card_thumb(cid, x + 3.1, y + (h - th) / 2, tw, th)
        tx0 = x + tw + 5.0
        tw_txt = w - (tw + 7.2)
        self.text(tx0, y + 4.8, title_line, 7.9, 'm', accent)
        self.text(x + w - 2.6, y + 4.7, badge_txt, 6.0, 'm', MUTED, align='r')
        self.rect(tx0, y + 6.2, tw_txt, 4.3, fill=IVORY, r=0.6)
        self.text(tx0 + 1.8, y + 9.2, stats_txt, 6.0, 'm', NAVY)
        self.para(tx0, y + 13.9, desc, tw_txt, 6.35, 3.25, color=INK)
        return y + h + gap

    # -------- Page 9: Red Core 10 Strong Cards (2.0 Master Rankings!) --------
    def build_p9(self):
        self.new_page('第七章 · 強卡評析（一）：紅方核心', '八、強卡分析與實戰應用（一）：紅方十大核心王牌', '數據全數取自 100 局大師實測（基準紅勝 59%；ev＝發動次數、mapΔ＝平均版面擺幅、B壓／B留＝藍動員壓制／留牌封印次數）。')
        red_cards = [
            ('E18', 'E18 古田會議 · 黨指揮槍【2.0 新登頂！】', '紅 / 3 OP · 駐場',
             'ev=29 ｜ 勝 75.9%（全場紅 #1！）｜ 頭條 75% ｜ 藍壓制 26 次 · 藍封印 10 次',
             '2.0 政變狂潮下的紅方第一神駐場！全場所有紅骰被政變防禦 +2 且進攻擲 0 可重擲（無 E10 或有 M27 時）。T1–T2 抽到立刻搶頭條拍出！'),
            ('M30', 'M30 減租減息與冀中地道戰【2.0 黑馬！】', '紅 / 1 OP · 循環',
             'ev=40 ｜ 勝 75.0%（#2！）｜ mapΔ +1.48 ｜ ctlΔ +0.75 ｜ 藍封印 10 次',
             '低調卻超強的 1 OP 神卡！在紅控非鐵路格補紅 2（≥3 可破規拆雙骰搶控），且本回合敵方攻該格擲骰 −2，性價比冠絕中期！'),
            ('M25', 'M25 論持久戰', '紅 / 3 OP · 駐場',
             'ev=19 ｜ 勝 73.7%（頭條 72.7%）｜ mapΔ +3.16 ｜ 藍壓制 20 次',
             '中期無敵滲透引擎！駐場期間紅方在任何「有日軍黃骰」地點放點一律只要 1 OP（無視敵控加倍！）且對黃政變 +1，輕鬆鑽滿華北華東！'),
            ('L47', 'L47 十大軍事原則', '紅 / 3 OP · 駐場',
             'ev=18 ｜ 勝 72.2% ｜ mapΔ +5.33 ｜ 持有勝 68% ｜ 藍壓制 14 次（100 局省 20 OP）',
             '戰略佈局核心引擎！駐場期間紅方戰略轉移降為 3 OP 且當回合進攻移入地擲骰 +1，配合 C00 搬南京★ 或搬武漢★ 威力倍增！'),
            ('L29', 'L29 千里躍進大別山【2.0 新入榜！】', '紅 / 3 OP · 駐場',
             'ev=18 ｜ 勝 72.2% ｜ mapΔ +1.28 ｜ 持有勝 66.7% ｜ 藍壓制 8 次',
             '無視相鄰直接於 36 大別山補紅 3 並可拆雙骰奪控！控大別山期間攻武漢、南京、蚌埠會戰擲骰一律 +1，直插國府心腹！'),
            ('L24', 'L24 孟良崮戰役 · 圍點打援', '紅 / 2 OP · 移除',
             'ev=24 ｜ 勝 70.8%（頭條 85.7%！）｜ avgVP +0.83 ｜ 持有勝 76.9%（全紅最高！）',
             '2 OP 核彈！永久廢 L09 並解 L46 護星；只要 22 沂蒙山留 1 點紅骰，即可清華東藍 3、補紅 2、+1 VP 且戰功 +1！'),
            ('L32', 'L32 遼瀋戰役 · 關門打狗', '紅 / 4 OP · 移除',
             'ev=29 ｜ 勝 69.0%（頭條 70%）｜ avgVP +1.03 ｜ mapΔ +5.34 ｜ ctlΔ +2.48',
             '4 OP 破局大招！東北加紅 2＋免費 4 OP +2 會戰攻錦州／瀋陽，控下錦州再 +2 VP 並削光東北藍 2，接 L01 東北計分單回合可轟 +15 VP！'),
            ('E14', 'E14 龍潭三傑 · 中央特科', '紅 / 0 OP · 移除',
             'ev=77 ｜ 勝 68.8%（頭條 70%）｜ mapΔ +5.34 ｜ 藍封印 52 次（防不勝防！）',
             '前期全透視神卡：看光藍方整手牌＋無視敵控空降紅 2＋免費保護政變！0 OP 無法被動員，逼得大師藍方只能鎖在手牌封印 52 次！'),
            ('L33', 'L33 淮海戰役 · 中原大決戰', '紅 / 4 OP · 移除',
             'ev=29 ｜ 勝 62.1%（頭條 68.8%）｜ avgVP +0.83 ｜ mapΔ +6.59（紅最高！）｜ 藍壓 13',
             '華東／華中加紅 3＋免費圍攻徐州／蚌埠／鄭州（全相鄰＋2 條鐵路支援），勝再 +2 VP 並解除 L46 護星，T6–T7 頭條最強先手之一！'),
            ('M29', 'M29 敵後摩擦泥淖（附：E17 中華蘇維埃）', '紅 / 3 OP · 駐場',
             'M29 藍壓制 33 次（並列 #1！）｜ E17 藍壓制 33 次（並列 #1！）· ev=38 勝 60.5%',
             '藍方最痛恨的兩大駐場核彈！M29 鎖死藍方每輪須棄 ≥2 OP 牌擲骰脫困（直到藍打 M20）；E17 讓 38 南昌自動升格為 ★ 且每回合補紅 1！'),
        ]
        y = 34.4
        for cid, tline, btxt, stxt, dsc in red_cards:
            y = self.card_entry(MX, y, CW, 22.1, cid, tline, btxt, stxt, dsc, RED, gap=1.85)

    # -------- Page 10: Blue Core 8 Strong Cards (2.0 Master Rankings!) --------
    def build_p10(self):
        self.new_page('第七章 · 強卡評析（二）：藍方核心', '八、強卡分析與實戰應用（二）：藍方八大核心王牌', '數據取自 100 局大師實測（基準藍勝 41%）；凡發動勝率 ≥46% 或逼紅狂燒／封印者皆為藍方翻盤支柱！')

        blue_cards = [
            ('L11', 'L11 古寧頭與登步島大捷【2.0 藍勝率王！】', '藍 / 2 OP · 駐場',
             '主動勝率 60% ｜ 紅動員壓制高達 52% ｜ 華東控格＋台灣鐵壁',
             '上海／杭州／台灣自由分配藍 3 並可於其中 1 處拆骰 1 次奪控；駐場跨海攻台 −3、紅政變台灣 −2，徹底鎖死華東沿岸與 L18 遷台防線！'),
            ('L18', 'L18 國民政府遷台防線', '藍 / 4 OP · 駐場',
             'ev=16 ｜ 勝 50.0%（頭條 50%）｜ mapΔ +1.62 ｜ 紅壓制 14 次',
             '台灣補藍 3 並可拆雙骰，只要藍控台灣且紅未控美國外交格，台灣計分時自動升格為華東第 5 ★ 戰場，粉碎紅方華東速勝並放大藍計分！'),
            ('L13', 'L13 新一軍新六軍出關攻堅', '藍 / 3 OP · 移除',
             'ev=24 ｜ 勝 50.0% ｜ mapΔ +5.50 ｜ ctlΔ +1.62 ｜ 紅壓制 7 次',
             '藍方最強進攻王牌！錦州／瀋陽／四平補藍 3（可拆骰）並免費接東北會戰或政變。切記「改在 AR 發動」遠比盲拍頭條（36%）強大！'),
            ('L09', 'L09 整編七十四師 · 王牌突擊', '藍 / 2 OP · 循環',
             'ev=18 ｜ 勝 50.0% ｜ mapΔ +3.22 ｜ ctlΔ +0.72 ｜ 紅封印 5 次',
             '2 OP 華東快打循環卡！在有藍骰的華東格補藍 1 並以此地為起點發動免費強襲會戰，在紅方打出 L24 孟良崮廢除前，每次循環都極具威懾！'),
            ('M17', 'M17 開羅宣言', '藍 / 3 OP · 駐場',
             'ev=34 ｜ 勝 47.1% ｜ avgVP +1.50（藍最高！）｜ 紅壓制 23 次 · 紅封印 8 次',
             '美格 +1、立即 +1 VP（持 C00 為 +2 VP）、禁紅政變台灣，且 T4 受降台灣額外加藍 1（21/75 局觸發）。藍方最穩定的中期滾雪球核心！'),
            ('E08', 'E08 江浙財閥與中央銀行（連動 E10 五次圍剿）', '藍 / 2 OP · 移除',
             'ev=43 ｜ 勝 46.5% ｜ avgVP +0.51 ｜ E10 藍持有勝率高達 52.9%（全藍最高持有率！）',
             '控上海即 +1 VP 並補藍 3，更解鎖 4 OP 駐場核彈 E10《五次圍剿》！大師紅方對 E08 採留牌封印 16 次＋壓制 7 次，藍抽到務必先保上海開鏈！'),
            ('E05', 'E05 四一二清黨【紅方最懼怕的 0 OP 核彈！】', '藍 / 0 OP · 移除',
             'ev=53 ｜ 頭條勝 50.0% ｜ mapΔ +9.49（全牌庫 #1！）｜ ctlΔ +2.85 ｜ 紅封印高達 92 次！',
             '單卡版面擺幅 +9.49 冠絕 128 張全牌庫！直接於最多 3 處藍格各拔 1 點紅骰並推升警戒 +1。逼得大師紅方狂封印 92 次不敢打出！'),
            ('M19', 'M19 十萬大軍封鎖陝甘寧（連動 L46 重點進攻）', '藍 / 3 OP · 駐場',
             'M19 紅壓制 31 次（紅燒藍 #1！）｜ L46 護星 124 格次 · mapΔ +3.81 · 紅壓制 16 次',
             '兩張紅方最頭疼的藍駐場！M19 讓紅方每輪須棄 ≥2 OP 牌擲骰脫困（M26 解）；L46 護星鎖死藍控戰場不給紅拆移，為藍方搶 L03 華東全控護航！'),
        ]
        y = 34.4
        for cid, tline, btxt, stxt, dsc in blue_cards:
            y = self.card_entry(MX, y, CW, 23.8, cid, tline, btxt, stxt, dsc, BLUE, gap=2.1)

        y += 1.2
        self.callout(MX, y, CW, '2.0 藍方核心連動心法：別盲拍 E09／M20 頭條，改打「E05／E08 搶節奏 ＋ 留 M20 解 M29 ＋ L46／L18 鐵壁」',
                     '1. E09 德國顧問團（紅壓 28 次）與 M20 中國遠征軍（mapΔ +4.22、ctlΔ +1.56）仍是藍方超強卡，但 2.0 數據證明「改在 AR 打出」與「留 M20 秒解紅方 M29 陷阱」的勝率遠高於盲搶頭條！\n'
                     '2. E13《中統破獲地下電台》（1 OP，紅封印 27 次）放頭條 14/14 = 100% 取消紅頭條；M13 戴笠（0 OP）與 L05 保密局（0 OP，mapΔ +4.43）皆不可被動員，是撕裂紅手牌的利器！\n'
                     '3. 後期務必結合 L18 台灣第 5 ★、L11 古寧頭與 L46 護星 124 格次，守死華東並隨時盯緊警戒線＋雙步拆星偷勝！', border=BLUE, bg=BLUE_SOFT, title_color=BLUE, fsize=6.55)

    # -------- Page 11: White / Neutral (8 Cards incl. L35!) & Yellow Double-Edged Swords --------
    def build_p11(self):
        self.new_page('第七章 · 強卡評析（三）：白／黃關鍵牌', '八、強卡分析與實戰應用（三）：白星雙向神卡與黃軍雙刃劍', '2.0 白星雙向牌的博弈更加白熱化；黃軍牌無法用動員「消音」，摸到時務必看懂實測持有勝率差！')

        y = self.section_bar(MX, 34.5, CW, '白星雙向關鍵強卡（8 張全附實卡圖，紅藍皆必爭！）', TEAL, TEAL_SOFT)
        neu_cards = [
            ('E32', 'E32 西安事變', '白 / 4 OP · 移除',
             '藍頭條 25 次勝 52% ｜ 紅 20 次勝 55% ｜ +1 VP',
             '取消 E10 與 E27、藍收西安白骰／紅補延安 3 並拆骰、警戒定為 3 並 +1 VP。初期必爭的 4 OP 時代總開關！'),
            ('E35', 'E35 化整為零 · 游擊擴編', '白 / 2 OP · 循環',
             '藍 mapΔ +7.13（頭條 50%）｜ 紅 mapΔ +5.11',
             '最強「拆骰搶控」神卡：無視滿 6 限制把 ≥2 點己骰拆成 2 顆，瞬間翻轉兩處戰場控制權，計分前夕威力驚人！'),
            ('E36', 'E36 收縮防線 · 整編併營', '白 / 2 OP · 循環',
             '紅勝 67% · mapΔ +6.44 ｜ 藍勝 56%（頭條 80%）',
             '2.0 高手最愛神卡！最多 2 處把總點數 ≤6 的敵／白／黃多骰併為 1 顆，一刀剝奪對手控制權！'),
            ('M33', 'M33 情報截獲與策反奪牌', '白 / 2 OP · 循環',
             '紅 ev=20 勝 70.0% ｜ 藍 ev=21 勝 28.6%',
             '強迫對手交出點數最高手牌並立刻視狀況發動（紅方用 M33 搶藍 4 OP 牌或白牌勝率飆到 70%！）。'),
            ('M34', 'M34 美蘇援華折衝', '白 / 2 OP · 移除',
             '紅勝 75% · avgVP +1.12 ｜ 藍勝 47% · avgVP +0.71',
             '已持 C00 立即翻正並 +2 VP；未持則自對手奪取 C00（下回合翻正），搶下 5 OP 外交核彈與終局 +1 VP！'),
            ('L35', 'L35 劃江而治 · 北平和談', '白 / 4 OP · 移除',
             '僅警戒＝2 時生效 ｜ 紅頭條清牌 9/9 全勝！',
             '警戒＝2 時讓對手 +5 VP 立即終局（領先 ≥6 VP 直接贏！）；警戒≠2 時大師常丟頭條安全清牌防對手白拿 4 OP！'),
            ('L39', 'L39 接收大員五子登科', '白 / 2 OP · 移除',
             '紅 ev=22 勝 64% · mapΔ +6.05 · avgVP +1.00',
             '紅打在 2 座薄藍鐵路城插紅 1 並扣藍 −1 VP（極度致命！）；藍打須棄 ≥2 OP 牌才於京平補 2 並 +1 VP，對紅極有利！'),
            ('L42', 'L42 司徒雷登白皮書（附 L40 復盤）', '白 / 2 OP · 移除',
             'L42 紅 7/7 全勝(+2 VP) · 藍頭條 60% ｜ L40 紅勝 88%',
             'L42 紅控南京或領先時削美格藍 2 並 +2 VP；藍打補美格並即奪 C00！L40 撈棄牌堆神卡重啟，紅打勝率高達 87.5%！'),
        ]
        hw = (CW - 4.0) / 2
        card_h = 36.2
        for idx, (cid, tline, btxt, stxt, dsc) in enumerate(neu_cards):
            cx = MX + (idx % 2) * (hw + 4.0)
            cy = y + (idx // 2) * (card_h + 2.6)
            self.rect(cx, cy, hw, card_h, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.1)
            self.rect(cx, cy, 1.8, card_h, fill=TEAL)
            th = 28.0
            tw = th * (600 / 835)
            self.draw_card_thumb(cid, cx + 2.8, cy + (card_h - th) / 2, tw, th)
            tx0 = cx + tw + 4.8
            tw_t = hw - (tw + 6.8)
            self.text(tx0, cy + 5.2, tline, 7.4, 'm', TEAL)
            self.text(tx0, cy + 9.0, btxt, 5.9, 'm', MUTED)
            self.rect(tx0, cy + 10.7, tw_t, 4.3, fill=IVORY, r=0.6)
            self.text(tx0 + 1.4, cy + 13.7, stxt, 5.55, 'm', NAVY)
            self.para(tx0, cy + 18.2, dsc, tw_t, 6.05, 3.15)

        y += 4 * (card_h + 2.6) + 2.0
        y = self.section_bar(MX, y, CW, '黃方日軍雙刃劍 2.0 操作指南（實測「持有勝率差」最懸殊的四張必看黃卡！）', '8B6510', GOLD_SOFT)
        y_cards = [
            ('M01', 'M01 盧溝橋事變 (4 OP)', '紅持有勝 76.5% / 藍 35.3%！重創京津並補黃，警戒強制升 5。紅抽到極賺（留牌或反手打藍），藍摸到務必算清京津兵力再出！'),
            ('M11', 'M11 一號作戰 (4 OP)', '藍持有勝僅 26.7%（全場最痛黃牌）！重創鄭洛長藍白各 2 並放黃 3，藍失控再扣 VP。紅抽搶頭條 5/5 全勝！'),
            ('M40', 'M40 浙贛會戰 (2 OP)', '100 局共移除 78 點、鎖區 1 次！專拆華東／華中黃鄰星格並扣點，紅持有勝 67.7% vs 藍 34.2%！'),
            ('M41', 'M41 關東軍演習 (3 OP)', '100 局扣分 29 次！藍持有勝僅 33.3%，藍方常留牌 7 次；紅方則可藉日軍壓力逼藍讓出東北或華北要點！'),
        ]
        yw4 = (CW - 6.0) / 4
        yh = 46.5
        for i, (cid, ttl, dsc) in enumerate(y_cards):
            cx = MX + i * (yw4 + 2.0)
            self.rect(cx, y, yw4, yh, fill=GOLD_SOFT, stroke='8B6510', lw=0.55, r=1.0)
            self.draw_card_thumb(cid, cx + 2.2, y + 2.8, 12.6, 17.5)
            self.para(cx + 16.0, y + 5.6, ttl, yw4 - 17.6, 6.0, 3.1, role='m', color='684A0A')
            self.para(cx + 2.4, y + 23.2, dsc, yw4 - 4.8, 5.65, 2.9, color=INK)

        y += yh + 2.8
        self.text(MX, y + 2.4, '※ 黃牌動員正解：T1–T4 黃牌雖可拿去動員（共 16 次），但「無法壓制日軍事件」——必先結算日軍事件再擲動員！T5–T7 日本投降後黃牌事件失效，變純 2–4 OP 神牌！', 6.3, 'm', CRIMSON)

    # -------- Page 12: Three Real Master Case Studies + 2.0 Ten-Point Checklist --------
    def build_p12(self):
        self.new_page('第八章 · 大師實局復盤與 2.0 檢核清單', '九、三大教科書級大師實局復盤與 2.0 新手檢核清單', '從 100 局真實大師對局精選三場極致經典——親眼見證 20 VP 大翻盤、雙步拆星偷全控與雙向和平停戰！')

        # Case A: Game #45 (-18 VP -> +20 VP Red Blitz)
        y = self.section_bar(MX, 34.2, CW, '案例 A｜第 45 局（種子 117108465）：紅方從 −18 VP 絕境轟至 +20 VP（單手東北 +13 VP 核爆！）', RED, RED_SOFT)
        self.rect(MX, y, CW, 37.5, fill='FFFFFF', stroke=RED, lw=0.6, r=1.0)
        steps_a = [
            ('T3–T6 潛伏', '−18 → +2', 'T3 末慘輸 −15（最低 −18 VP），紅穩守中南不崩；T6 AR7 亮出 E04 華中計分（8:0）一口氣扳平，T6 末憑戰功差反超至 +2 VP！'),
            ('T7 AR0 頭條', '+2 → 0', '紅拍出 L32 遼瀋戰役！攻錦州雖僅 1:1 卻清空藍 1 奪控，觸發「關門打狗」+2 VP 並掃平東北 6 城所有藍軍！藍頭條 L02 華北追回 4 分。'),
            ('T7 AR1 核爆', '0 → +13', '紅不等藍補防，AR1 立刻拍出 L01 東北計分——紅控 8 格全面控制 9 ＋ 戰場 4 ＝ 13 分 vs 藍 0 分，單手暴轟 +13 VP！'),
            ('T7 AR8 絕殺', '+11 → +20', '藍拚命奪戰功差追至 +11 VP，但終局東北再計 9:0 → 紅方總計 +20 VP 達標絕殺，寫下 38 VP 史詩大翻盤！'),
        ]
        cy = y + 5.2
        for tag, vpt, desc in steps_a:
            self.rect(MX + 3.0, cy - 3.1, 21.0, 4.8, fill=RED, r=0.8)
            self.text(MX + 13.5, cy + 0.1, tag, 6.0, 'm', WHITE, align='c')
            self.rect(MX + 25.2, cy - 3.1, 17.5, 4.8, fill=GOLD_SOFT, stroke=GOLD, lw=0.35, r=0.8)
            self.text(MX + 33.95, cy + 0.1, vpt, 5.9, 'm', CRIMSON, align='c')
            self.para(MX + 44.5, cy + 0.1, desc, CW - 47.5, 6.4, 3.35)
            cy += 8.6

        # Case B: Game #36 (Red leading +8 VP in T7 -> Blue Double-Revoke L03 East China Full Control Steal!)
        y += 40.8
        y = self.section_bar(MX, y, CW, '案例 B｜第 36 局（種子 3570371558）：紅方 T7 領先 +8 VP，慘遭藍方「雙步連拆徐州星」L03 絕殺！', BLUE, BLUE_SOFT)
        self.rect(MX, y, CW, 37.5, fill='FFFFFF', stroke=BLUE, lw=0.6, r=1.0)
        steps_b = [
            ('T7 AR5 拆一', '華東 3→2★', '紅曾領先 +14 VP！但藍狠砸 4 OP 紅牌 L32 花 2 OP 移除 23 徐州★（華東試算藍 9→12），寧硬吃錦州會戰也要縮星逼全控！'),
            ('T7 AR6 拆二', '華東 2→1★', '紅急掏 C00 (5 OP) 把 27 上海★ 移回徐州救火（試算扳回 4:4）；藍立刻接 M35 (2 OP) 第二度移除 23 徐州★，華東只剩 1 顆純藍星！'),
            ('T7 AR7 清控', '紅 +8 VP', '紅打 L01 東北計分 (+7) 拉至領先 +8 VP；藍用 1 OP L21 猛攻 23 徐州，借 1:1 主力會戰各扣 2 點清空徐州兩顆紅 1，紅華東控制歸零！'),
            ('T7 AR8 反殺', 'L03 絕殺！', '紅手上最後一張被迫打出 L03 華東計分——紅 0 格 vs 藍 6 格全面控制（11:0）→ 無視紅領先 +8 VP，藍當場華東全控逆天偷勝！'),
        ]
        cy = y + 5.2
        for tag, vpt, desc in steps_b:
            self.rect(MX + 3.0, cy - 3.1, 21.0, 4.8, fill=BLUE, r=0.8)
            self.text(MX + 13.5, cy + 0.1, tag, 6.0, 'm', WHITE, align='c')
            self.rect(MX + 25.2, cy - 3.1, 17.5, 4.8, fill=BLUE_SOFT, stroke=BLUE, lw=0.35, r=0.8)
            self.text(MX + 33.95, cy + 0.1, vpt, 5.9, 'm', BLUE, align='c')
            self.para(MX + 44.5, cy + 0.1, desc, CW - 47.5, 6.4, 3.35)
            cy += 8.6

        # Case C: Dual Peace Truce Masterclasses (Game #98 Red Peace vs Game #67 Blue C00 + 0-Merit Buzzer-Beater)
        y += 40.8
        y = self.section_bar(MX, y, CW, '案例 C｜和平停戰雙巔峰：第 98 局（紅方 −10 翻盤搶停戰）＆ 第 67 局（藍方 0 戰功休兵 1 VP 壓哨絕殺）', TEAL, TEAL_SOFT)
        self.rect(MX, y, CW, 30.5, fill='FFFFFF', stroke=TEAL, lw=0.6, r=1.0)
        hw = (CW - 8.0) / 2
        self.text(MX + 4.0, y + 5.2, '紅方主動搶停戰｜第 98 局（種子 2105448765）', 7.0, 'm', RED)
        self.para(MX + 4.0, y + 9.6,
                  '紅曾慘輸 −10 VP，T5 頭條 L24 追至 −1，AR4 打 L37 雅爾達 (+2) 反超 +1 VP，同輪藍在停戰區 10 熱河★ 政變失敗再白送紅 +1 VP！紅瞬間棄攻轉和，AR5–6 連砸 M20(4 OP) 與 L28(3 OP) 兩度政變非停戰 38 南昌★ 成功（警戒 3→2→1），以 +2 VP 鎖定和平停戰勝！',
                  hw - 2.0, 6.2, 3.35)
        self.line(MX + CW / 2, y + 3.0, MX + CW / 2, y + 27.5, RULE_LINE, 0.5)
        rx0 = MX + CW / 2 + 4.0
        self.text(rx0, y + 5.2, '藍方 0 戰功壓哨｜第 67 局（種子 489602859）', 7.0, 'm', BLUE)
        self.para(rx0, y + 9.6,
                  'T6 AR6 主力會戰推警戒回 5（國運平手、雙方戰功皆 0）。AR7 紅政變 02 哈爾濱★ (5→4)，藍立刻反政變哈爾濱奪控 (4→3)；AR8 紅被迫打 L01 反倒輸 3:4（藍 +1 VP）！藍壓軸甩出 C00（5 OP！）政變 34 豫東★ 壓警戒到 2 → 觸發 0 戰功休兵 2→1，以 1 VP 絕殺！',
                  hw - 2.0, 6.2, 3.35)

        # 2.0 Ten-Point Checklist
        y += 33.8
        y = self.section_bar(MX, y, CW, '十、2.0 新手實戰檢核清單（十大常見失誤 × 大師 100 局正解對照）', NAVY)
        y = self.table(MX, y, [78, 106], ['新手常見失誤（含部分 1.0 舊觀念）', '2.0 大師正確做法（100 局 R3 vs B3 驗證）'], [
            ['開局 #1 紅還選大別山、#2 藍起手狂補 26 南京', '紅 #1 搶 28 皖南封死華東！藍起手 0 次補南京，改壓皖南、徐州、豫東、鄭州與張家口。'],
            ['摸到計分牌就搶頭條或 AR1 急著打掉', '大師計分頭條僅 4.7%–6.5%！除非見頂或最後一輪，超過 80% 壓至 AR5–AR8 再結算。'],
            ['把 0–1 OP 敵方毒牌（E05/E14/M22/E22）白送打出', '不能動員的敵方低點毒牌直接「留牌封印」關進手牌小黑屋，切勿幫對手免費觸發！'],
            ['迷信 1.0 舊招「後期花大量 OP 猛炸／搶修鐵路」', '2.0 全場破修鐵路驟降至 43 次！2 OP 拿去搶點／政變／會戰更賺，只在關鍵大城前精準切 1 刀。'],
            ['執紅以為只能拖 T7、執藍以為小幅領先就穩贏', '和平停戰紅反超 18:13！紅 T1–T2 搶領先勝率即衝 77–84%；藍微幅領先須加速拉開或收和。'],
            ['會戰一定要湊到 +9 點絕對優勢才敢進攻', '大師均差 +3.94 就打，靠 1:1 消耗清薄骰達成 80–86% 控制翻轉率（守勝僅 5.1%）！'],
            ['在停戰區 ★ 隨便賭 1 OP 政變，白送對手分數', '停戰區失敗送 +1 VP（100 局共送 83 VP），僅在急須破停火且平均 ≥2.3 OP 時出手！'],
            ['誤以為 C00 只有「放置影響力」才能拿 5–6 OP', 'C00 控外交格 +1/+2 OP 適用所有中國本土行動！藍方 22% 用 C00 打 5 OP 必中政變收官！'],
            ['未見 M29 先盲拍 M20 頭條，或未控津張先拍 L31', 'M20 留著秒解 M29；L31 必先湊齊 14 天津＋12 張家口控制；L46 避開紅 4 OP L33 頭條！'],
            ['忘了算「雙方 0 戰功回合休兵」與「雙步連拆 L03」', '雙方 0 戰功時警戒 2 回合末必自動滑到 1！華東務必維持 ≥2 紅星防藍連拆逼出 L03！'],
        ], row_h=6.1, fsize=6.3, aligns=['l', 'l'], highlight_cols={0: CRIMSON})

        self.rect(MX, y + 3.8, CW, 13.0, fill=IVORY, stroke=GOLD, lw=0.65, r=1.0)
        self.text(PAGE_W / 2, y + 9.2, '「手牌是資產，警戒是時鐘，每一點 OP 都要算清控制與終局。」', 8.9, 's', NAVY, align='c')
        self.text(PAGE_W / 2, y + 14.0, '中國之命運 1927–1949 新手實戰攻略手冊 2.0  ·  原始數據：中國之命運_對戰資訊_軍事分析_2026-12-24.json（100 局大師 AI v6.6）', 6.0, 'r', MUTED, align='c')

    def build(self):
        self.build_cover()
        self.build_p2()
        self.build_p3()
        self.build_p4()
        self.build_p5()
        self.build_p6()
        self.build_p7()
        self.build_p8()
        self.build_p9()
        self.build_p10()
        self.build_p11()
        self.build_p12()
        self.c.save()
        if self.is_sc:
            joined = ''.join(self.all_text)
            res = find_residual_trad(joined)
            print(f'[SC] residual trad chars: {res}')
        margins = {p: round(SAFE_BOTTOM - y, 1) for p, y in sorted(self.page_max_y.items())}
        print(f'Generated {self.out_path.name} ({self.out_path.stat().st_size:,} bytes, {self.page_num} pages)')
        print(f'  Bottom clearance above SAFE_BOTTOM ({SAFE_BOTTOM}mm): {margins}')


def main():
    tc_out = OUT_DIR / '中國之命運_新手實戰攻略手冊2.0_100局大師實測.pdf'
    tc_cards = ROOT / 'destiny' / 'dist' / 'assets' / 'cards'
    GuideV2PDF(tc_out, is_sc=False, cards_dir=tc_cards).build()

    sc_out = OUT_DIR / '中国之命运_新手实战攻略手册2.0_100局大师实测_简体中文.pdf'
    sc_cards = ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'cards'
    GuideV2PDF(sc_out, is_sc=True, cards_dir=sc_cards).build()


if __name__ == '__main__':
    main()
