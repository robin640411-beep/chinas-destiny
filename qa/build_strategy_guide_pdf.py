"""《中國之命運：1927–1949》新手實戰攻略手冊 PDF 生成器（繁體／簡體雙版本，11 頁精裝重排版）。

基於 100 局進階 AI 對戰實測（R2 vs B2，種子 20261220–20261319，紅 51% : 藍 49%）。
內建嚴格頁底邊界檢查（SAFE_BOTTOM = 281.0 mm）與英數詞元防截斷換行，確保零吃字、零重疊、零遮蓋頁尾。
"""
from __future__ import annotations

import re
import shutil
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
DOCS_PDF = ROOT / 'docs' / 'pdf'
DOCS_PDF.mkdir(parents=True, exist_ok=True)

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
            s = s.replace('臺', '台').replace('臺灣', '台湾').replace('急著', '急着').replace('踩煞车', '踩刹车')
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
    prefix = 'sc_' if is_sc else 'tc_'
    for nm, file, ix in specs:
        key = prefix + nm
        if key not in fm.getRegisteredFontNames():
            fm.registerFont(TTFont(key, '/System/Library/Fonts/' + file, subfontIndex=ix))
    return {'m': prefix + 'm', 'r': prefix + 'r', 's': prefix + 's'}


class GuidePDF:
    def __init__(self, out_path: Path, is_sc: bool, cards_dir: Path):
        self.out_path = out_path
        self.is_sc = is_sc
        self.tx = make_text_fn(is_sc)
        self.fonts = register_fonts(is_sc)
        self.cards_dir = cards_dir
        self._img_cache: dict[str, ImageReader] = {}
        self.c = canvas.Canvas(str(out_path), pagesize=(PAGE_W * mm, PAGE_H * mm), pageCompression=1)
        self.c.setTitle(self.tx('中國之命運 1927–1949｜新手實戰攻略手冊（100 局進階實測）'))
        self.c.setAuthor(self.tx('中國之命運 戰略佈局版編輯組'))
        self.page_num = 0
        self.total_pages = 11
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
            raise ValueError(f'Missing glyphs p.{self.page_num} {role}: {miss} in {text[:50]!r}')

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
        """Smart CJK + alphanumeric-token wrapping so numbers/codes/words never split mid-token."""
        s = self.tx(str(s))
        no_start = set('，。、；：？！）」』】》〉·,.);:!?)%]')
        no_end = set('（《「【〈〔‘“([')
        token_re = re.compile(r'\([0-9a-zA-Z.%±+\-/:～]{1,10}\)|[0-9a-zA-Z±≥≤＋+−×/·\-～:%]+(?:[.:/～\-][0-9a-zA-Z%]+)*|.')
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
        im.save(buf, format='JPEG', quality=84, optimize=True)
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
        self.text(MX, 8.5, '中國之命運 · 1927–1949  ｜  新手實戰攻略手冊', 7.9, 'm', LIGHT_GOLD, check=False)
        if section_label:
            self.text(PAGE_W - MX, 8.5, section_label, 7.5, 'm', WHITE, align='r', check=False)
        # Footer
        self.line(MX, FOOTER_LINE_Y, PAGE_W - MX, FOOTER_LINE_Y, RULE_LINE, 0.55)
        self.text(MX, PAGE_H - 7.5, '數據來源：100 局進階 AI 對戰實測（R2 vs B2 · 種子 20261220–20261319 · 紅 51% : 藍 49%）', 6.4, 'r', MUTED, check=False)
        self.text(PAGE_W - MX, PAGE_H - 7.5, f'第 {self.page_num} / {self.total_pages} 頁', 6.8, 'm', NAVY, align='r', check=False)

        if title:
            self.text(MX, 23.6, title, 16.0, 'm', NAVY)
            if subtitle:
                self.text(MX, 29.0, subtitle, 7.6, 'r', TAN)
            self.line(MX, 31.6, PAGE_W - MX, 31.6, GOLD, 1.0)
            self.rect(MX, 31.2, 24, 1.5, fill=CRIMSON)

    def section_bar(self, x, y, w, label, accent=NAVY, bg=IVORY) -> float:
        self.rect(x, y, w, 5.8, fill=bg, stroke=RULE_LINE, lw=0.45)
        self.rect(x, y, 2.2, 5.8, fill=accent)
        self.text(x + 4.2, y + 4.05, label, 8.1, 'm', accent)
        return y + 7.2

    def callout(self, x, y, w, title, body, border=GOLD, bg=GOLD_SOFT, title_color=CRIMSON, fsize=7.1) -> float:
        lead = fsize * 0.49
        lines = self.wrap(body, w - 7.6, fsize, 'r')
        h = 6.6 + len(lines) * lead + 2.4
        self.rect(x, y, w, h, fill=bg, stroke=border, lw=0.65, r=1.0)
        self.rect(x, y, 2.0, h, fill=border)
        self.text(x + 4.0, y + 4.5, title, 7.6, 'm', title_color)
        cy = y + 8.3
        for ln in lines:
            self.text(x + 4.0, cy, ln, fsize, 'r', INK)
            cy += lead
        return y + h + 2.6

    def table(self, x, y, col_ws, headers, rows, header_bg=NAVY, row_h=5.6, fsize=6.8, aligns=None, highlight_cols=None, zebra=True) -> float:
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
            rh = max(row_h, max_lines * line_h + 2.5)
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

    # -------- Page 1: Cover --------
    def build_cover(self):
        self.page_num = 1
        c = self.c
        self.rect(0, 0, PAGE_W, PAGE_H, fill=DEEP_NAVY, check=False)
        c.saveState()
        c.setFillColor(hx('15385F'))
        p = c.beginPath()
        p.moveTo(0, (PAGE_H - 125) * mm)
        p.lineTo(PAGE_W * mm, (PAGE_H - 85) * mm)
        p.lineTo(PAGE_W * mm, (PAGE_H - 210) * mm)
        p.lineTo(0, (PAGE_H - 245) * mm)
        p.close()
        c.drawPath(p, stroke=0, fill=1)
        c.restoreState()

        self.rect(10, 10, PAGE_W - 20, PAGE_H - 20, stroke=GOLD, lw=1.6, check=False)
        self.rect(13, 13, PAGE_W - 26, PAGE_H - 26, stroke=LIGHT_GOLD, lw=0.45, check=False)

        self.rect(PAGE_W / 2 - 44, 29, 88, 9, fill=CRIMSON, stroke=LIGHT_GOLD, lw=0.8, r=1.5, check=False)
        self.text(PAGE_W / 2, 35.2, '100 局進階 AI 實戰數據精編', 9.0, 'm', WHITE, align='c', check=False)

        self.text(PAGE_W / 2, 70, '中國之命運', 38, 's', LIGHT_GOLD, align='c', check=False)
        self.text(PAGE_W / 2, 83, '1927  —  1949', 15, 'm', WHITE, align='c', check=False)
        self.line(48, 92, PAGE_W - 48, 92, GOLD, 1.2)
        self.text(PAGE_W / 2, 109, '新手實戰攻略手冊', 25, 'm', WHITE, align='c', check=False)
        self.text(PAGE_W / 2, 120, '開局選點 · 頭條策略 · 出牌決策 · 初中後期攻略 · 強卡評析 · 實局復盤', 9.0, 'r', LIGHT_GOLD, align='c', check=False)

        for cid, cx, cy, w, h in [('L33', 56, 133, 29, 41), ('E32', 90.5, 129, 29, 41), ('M20', 125, 133, 29, 41)]:
            self.draw_card_thumb(cid, cx, cy, w, h)

        kpis = [
            ('100 局', '進階 AI 對戰實測', 'R2 vs B2 固定種子'),
            ('51% : 49%', '紅藍實測總勝率', '紅 51 勝 ／ 藍 49 勝'),
            ('5.85 回合', '平均終局回合', '86% 進入後期決戰'),
            ('1,274 場', '累計會戰紀錄', '另含 988 政變 · 600 破修鐵路'),
        ]
        bw = 39.0
        gap = 4.0
        sx = (PAGE_W - (bw * 4 + gap * 3)) / 2
        for i, (big, lbl, sub) in enumerate(kpis):
            bx = sx + i * (bw + gap)
            self.rect(bx, 189, bw, 24.5, fill='0A1B31', stroke=GOLD, lw=0.75, r=1.5, check=False)
            self.text(bx + bw / 2, 199.2, big, 13.2, 'm', LIGHT_GOLD, align='c', check=False)
            self.text(bx + bw / 2, 205.5, lbl, 7.5, 'm', WHITE, align='c', check=False)
            self.text(bx + bw / 2, 210.0, sub, 6.1, 'r', 'CBD5E1', align='c', check=False)

        self.rect(24, 223, PAGE_W - 48, 44, fill='0A1B31', stroke=RULE_LINE, lw=0.5, r=1.5, check=False)
        self.text(PAGE_W / 2, 230.2, '手冊章節總覽（共 11 頁 · 精裝重排版）', 8.8, 'm', LIGHT_GOLD, align='c', check=False)
        toc = [
            ('P.2', '實測總覽與 VP 軌跡圖'), ('P.3', '開局選點與起始佈兵'),
            ('P.4', '頭條排行與四大避雷針'), ('P.5', '行動占比與出牌決策樹'),
            ('P.6', '政變／會戰／鐵路／佈局'), ('P.7', '初 · 中 · 後期完整攻略'),
            ('P.8', '強卡評析（一）：紅方核心'), ('P.9', '強卡評析（二）：藍方核心'),
            ('P.10', '強卡評析（三）：白／黃關鍵牌'), ('P.11', '兩局關鍵復盤與檢核清單'),
        ]
        for idx, (pg, desc) in enumerate(toc):
            col = idx % 2
            row = idx // 2
            txp = 32 + col * 77
            typ = 237.2 + row * 5.6
            self.text(txp, typ, pg, 7.4, 'm', LIGHT_GOLD, check=False)
            self.text(txp + 12.5, typ, desc, 7.4, 'r', WHITE, check=False)

        self.text(PAGE_W / 2, 277.5, '規則版本：128 張戰略佈局版（含鐵路破修、停戰區政變／事件會戰與受降平衡修訂）', 7.2, 'r', 'D4DFEB', align='c', check=False)
        self.text(PAGE_W / 2, 282.5, 'AI 版本：浮動評分與牌序 v5.5  ·  繁體／簡體同步編印', 6.8, 'r', '9EB2C8', align='c', check=False)

    # -------- Page 2: Overview & Vector VP Chart --------
    def build_p2(self):
        self.new_page('第一章 · 100 局實測總覽', '一、100 局實測總覽：先看懂「雙方怎麼贏」', '紅藍雙方擁有截然不同的勝利節奏——懂節奏，比背卡牌更重要。')

        hw = (CW - 6) / 2
        bx = MX + hw + 6
        self.rect(MX, 35.0, hw, 22.0, fill=RED_SOFT, stroke=RED, lw=0.7, r=1.2)
        self.rect(MX, 35.0, 2.5, 22.0, fill=RED)
        self.text(MX + 4.8, 40.6, '紅方（中共）勝利方程式 · 51 勝', 8.8, 'm', RED)
        self.para(MX + 4.8, 45.2, '前期落後 4–8 VP 屬正常！穩住東北與動員進度，熬到第 6–7 回合啟動三大戰役＋鐵路絞殺，T7 勝率高達 39 : 18，100 局中有 32 次落後 ≥5 VP 大逆轉！', hw - 7.8, 6.9, 3.45)

        self.rect(bx, 35.0, hw, 22.0, fill=BLUE_SOFT, stroke=BLUE, lw=0.7, r=1.2)
        self.rect(bx, 35.0, 2.5, 22.0, fill=BLUE)
        self.text(bx + 4.8, 40.6, '藍方（國府）勝利方程式 · 49 勝', 8.8, 'm', BLUE)
        self.para(bx + 4.8, 45.2, '掌握前期會戰優勢、華東基本盤（場均淨贏 +4.07）與藍白聯防。取得領先後別拖進 T7，改用非停戰區 ★ 政變把警戒壓到 1 搶「全面和平停戰」（19 勝）！', hw - 7.8, 6.9, 3.45)

        y = self.section_bar(MX, 60.5, hw, '1.1 終局方式分布（100 局）', NAVY)
        y1 = self.table(MX, y, [37, 13, 19, 20], ['終局方式', '局數', '紅勝', '藍勝'], [
            ['1949 年終局計分', '36', '21 (58%)', '15 (42%)'],
            ['天命國運達 20 VP', '34', '23 (68%)', '11 (32%)'],
            ['全面和平停戰（警戒 1）', '26', '7 (27%)', '19 (73%)'],
            ['華東全面控制（L03）', '4', '0', '4 (100%)'],
        ], row_h=5.2, fsize=6.6, aligns=['l', 'c', 'c', 'c'], highlight_cols={1: NAVY})

        self.section_bar(bx, 60.5, hw, '1.2 終局回合時期分布', CRIMSON)
        y2 = self.table(bx, y, [33, 15, 20, 21], ['結束時期', '局數', '紅勝', '藍勝'], [
            ['初／中期（T1–T4）', '14', '4 (29%)', '10 (71%)'],
            ['後期前半（T5–T6）', '29', '8 (28%)', '21 (72%)'],
            ['決戰回合（T7）', '57', '39 (68%)', '18 (32%)'],
            ['平均終局 / 進後期', '5.85', '86% 進 T5+', '逆轉 32:14'],
        ], header_bg=CRIMSON, row_h=5.2, fsize=6.6, aligns=['l', 'c', 'c', 'c'], highlight_cols={1: CRIMSON})

        # Vector VP Chart (compact & clean labels!)
        y = max(y1, y2) + 4.0
        y = self.section_bar(MX, y, CW, '1.3 各回合結束時平均國運 VP 曲線（正＝紅領先／負＝藍領先）', NAVY)
        cx0, cy0, cw0, ch0 = MX + 12, y + 4.5, CW - 18, 43.0
        self.rect(MX, y, CW, ch0 + 15.5, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.0)
        vals = [-1.59, -3.97, -2.77, -2.12, -1.85, -0.45, 7.88]
        vmin, vmax = -6.0, 10.0

        def map_y(v):
            return cy0 + (vmax - v) / (vmax - vmin) * ch0

        for gv in [-6, -4, -2, 0, 2, 4, 6, 8, 10]:
            gy = map_y(gv)
            self.line(cx0, gy, cx0 + cw0, gy, '9B8E74' if gv == 0 else 'E6DFCF', 0.8 if gv == 0 else 0.35, dash=[3, 2] if gv != 0 else None)
            self.text(cx0 - 2.0, gy + 1.0, f'{gv:+d}' if gv else '0', 6.2, 'm' if gv == 0 else 'r', NAVY if gv == 0 else MUTED, align='r')

        step_x = cw0 / 7.0
        for i, v in enumerate(vals):
            bx_bar = cx0 + i * step_x + step_x * 0.28
            bw_bar = step_x * 0.44
            y_zero = map_y(0)
            y_val = map_y(v)
            if v >= 0:
                self.rect(bx_bar, y_val, bw_bar, y_zero - y_val, fill=RED, stroke='8A161A', lw=0.4)
            else:
                self.rect(bx_bar, y_zero, bw_bar, y_val - y_zero, fill=BLUE, stroke='0E427A', lw=0.4)
            self.text(bx_bar + bw_bar / 2, cy0 + ch0 + 4.6, f'T{i + 1} 末', 6.8, 'm', NAVY, align='c')

        for i in range(len(vals) - 1):
            x1 = cx0 + i * step_x + step_x * 0.5
            x2 = cx0 + (i + 1) * step_x + step_x * 0.5
            self.line(x1, map_y(vals[i]), x2, map_y(vals[i + 1]), GOLD, 1.3)
        for i, v in enumerate(vals):
            px = cx0 + i * step_x + step_x * 0.5
            py_v = map_y(v)
            self.c.saveState()
            self.c.setFillColor(hx(LIGHT_GOLD))
            self.c.setStrokeColor(hx(DEEP_NAVY))
            self.c.setLineWidth(0.7)
            self.c.circle(px * mm, self.y_pt(py_v), 1.35 * mm, stroke=1, fill=1)
            self.c.restoreState()
            if v >= 0:
                self.text(px, py_v - 2.5, f'{v:+.2f}', 6.4, 'm', RED, align='c')
            else:
                self.text(px, py_v + 4.5, f'{v:+.2f}', 6.4, 'm', BLUE, align='c')

        y = y + ch0 + 18.8
        y = self.section_bar(MX, y, CW, '1.4 各回合核心數據快照（場均兵力／警戒／領先者最終勝率）', NAVY)
        y = self.table(MX, y, [16, 15, 19, 17, 19, 29, 29, 40],
                       ['回合', '樣本', '平均 VP', '平均警戒', '場均戰場', '場均兵力 (紅/藍)', '場均動員 (紅/藍)', '領先者勝率 (紅/藍)'],
                       [
                           ['T1 末', '100', '−1.59', '4.05', '18.47', '19.5 / 22.6', '0.32 / 0.39', '81% / 61%'],
                           ['T2 末', '97', '−3.97', '3.86', '19.49', '22.7 / 28.2', '0.77 / 0.80', '76% / 58%'],
                           ['T3 末', '91', '−2.77', '3.96', '21.33', '32.4 / 31.3', '1.43 / 1.42', '74% / 62%'],
                           ['T4 末', '88', '−2.12', '3.82', '22.53', '37.1 / 35.0', '1.89 / 1.91', '79% / 63%'],
                           ['T5 末', '86', '−1.85', '3.85', '23.10', '45.2 / 47.2', '2.38 / 2.38', '76% / 63%'],
                           ['T6 末', '66', '−0.45', '4.38', '23.30', '49.4 / 50.2', '3.03 / 2.97', '80% / 59%'],
                           ['T7 末', '57', '+7.88', '4.11', '24.19', '55.3 / 50.9', '3.53 / 3.46', '100% / 100%'],
                       ], row_h=4.9, fsize=6.5, aligns=['c'] * 8, highlight_cols={0: NAVY})

        y += 3.5
        y = self.section_bar(MX, y, CW, '1.5 四大戰區長期計分價值（100 局累計）', TEAL)
        y = self.table(MX, y, [26, 22, 22, 22, 24, 34, 34],
                       ['戰區', '計分次數', '紅均分', '藍均分', '淨差 (紅−藍)', '紅支配 / 全控', '藍支配 / 全控'],
                       [
                           ['東北戰區', '190', '7.64', '3.83', '+3.82', '90 / 19', '25 / 0'],
                           ['華北戰區', '181', '5.72', '5.27', '+0.45', '59 / 0', '44 / 0'],
                           ['華中戰區', '179', '5.27', '4.05', '+1.22', '75 / 1', '35 / 2'],
                           ['華東戰區', '180', '4.11', '8.18', '−4.07', '15 / 0', '105 / 8'],
                       ], header_bg=TEAL, row_h=5.0, fsize=6.6, aligns=['c'] * 7, highlight_cols={4: CRIMSON})

        y += 3.2
        self.callout(MX, y, CW, '新手第一堂心法：四大戰區分工明確',
                     '東北是紅方生命線（場均淨贏 +3.82），華東是藍方命脈（場均淨贏 +4.07），華北與華中則是決定勝負的絞肉機。玩紅方只要守穩東北、頂住前中期壓力；玩藍方則要保住華東並隨時盯緊警戒線收割和平終局！', fsize=7.0)

    # -------- Page 3: Opening Draft & Setup (Zero clipping!) --------
    def build_p3(self):
        self.new_page('第二章 · 開局選點與佈兵', '二、開局教學：1927 戰場選點與起始佈兵', '底圖固定 13 顆戰場，紅藍輪選 4 顆後共 17 顆；開局放好第一顆骰，決定前兩回合節奏。')

        y = self.section_bar(MX, 35.0, CW, '2.1 四步戰場選點（Draft）進階 AI 偏好與實測勝率', NAVY)
        y = self.table(MX, y, [12, 14, 70, 88], ['順位', '操作方', '進階 AI 實測選點（次數 / 勝率）', '背後戰略邏輯'], [
            ['#1', '紅方', '36 大別山（81 次 / 51%）· 28 皖南（19 次 / 53%）', '兩地開局皆為紅控（大別山紅 2、皖南紅 1）。優先立星於自家穩固山區根據地，直接墊高保底分與防守門檻。'],
            ['#2', '藍方', '29 杭州（81 次 / 49%）· 34 豫東（19 次 / 47%）', '紅選 36 大別山後，藍立刻鎖定鐵控的 29 杭州（藍 2），強化華東戰場密度、逼近支配與全控門檻。'],
            ['#3', '紅方', '03 長白山 (38/55%) · 10 熱河 (30/43%)\n15 晉察冀 (26/58%) · 17 太行 (6/33%)', '擴充東北或華北根據地戰場。實測顯示 15 晉察冀（58%）與 03 長白山（55%）長期表現最佳。'],
            ['#4', '藍方', '05 四平 (24/67%) · 07 遼西 (22/27%) · 11 綏遠 (20/40%)\n16 石家莊 (18/50%) · 08 錦州 (16/62%)', '搶占鐵路關鍵節點卡死紅方交通線！05 四平（67%）與 08 錦州（62%）明顯優於孤懸的 07 遼西（27%）。'],
        ], row_h=7.8, fsize=6.6, aligns=['c', 'c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 3.5
        y = self.section_bar(MX, y, CW, '2.2 起始增援佈兵（Setup）四戰區兵力分配比例', NAVY)
        self.rect(MX, y, CW, 27.5, fill='FFFFFF', stroke=RULE_LINE, lw=0.5, r=1.0)
        znames = ['東北', '華北', '華東', '華中']
        zcols = ['1B4F72', 'B7791F', '9B1E24', '0C595B']
        for ri, (label, pcts, clr) in enumerate([
            ('紅方（自由佈兵 7 點）', [28.4, 34.3, 25.7, 11.6], RED),
            ('藍方（自由佈兵 6 點）', [16.7, 16.7, 34.8, 31.8], BLUE),
        ]):
            ry = y + 4.5 + ri * 9.5
            self.text(MX + 4.0, ry + 4.0, label, 7.2, 'm', clr)
            bx_s = MX + 44.0
            bw_s = CW - 49.0
            for zi, pct in enumerate(pcts):
                sw = bw_s * pct / 100.0
                self.rect(bx_s, ry, sw, 6.2, fill=zcols[zi], stroke='FFFFFF', lw=0.55)
                lbl_s = f'{znames[zi]} {pct:.1f}%' if pct >= 15 else f'{pct:.1f}%'
                self.text(bx_s + sw / 2, ry + 4.2, lbl_s, 6.0 if pct >= 15 else 5.6, 'm', WHITE, align='c')
                bx_s += sw
        lx = MX + 44.0
        for zi in range(4):
            self.rect(lx, y + 23.5, 2.8, 2.2, fill=zcols[zi])
            self.text(lx + 3.8, y + 25.5, znames[zi], 6.1, 'r', MUTED)
            lx += 16.0

        y += 30.8
        hw = (CW - 6) / 2
        bx = MX + hw + 6
        yt_l = self.section_bar(MX, y, hw, '紅方 Top 6 起始佈兵地點', RED, RED_SOFT)
        yl_end = self.table(MX, yt_l, [28, 15, 15, 31], ['地點', '次數', '勝率', '目的'], [
            ['03 長白山', '100', '51%', '築牢東北後方'],
            ['19 延安', '100', '51%', '集中非鐵路基地'],
            ['26 南京', '97', '52%', '干擾藍控首都'],
            ['37 武漢', '81', '51%', '卡位華中樞紐'],
            ['24 蘇北', '59', '54%', '華東潛伏跳板'],
            ['15 晉察冀', '48', '50%', '華北根據地'],
        ], header_bg=RED, row_h=4.9, fsize=6.5, aligns=['l', 'c', 'c', 'l'])

        yt_r = self.section_bar(bx, y, hw, '藍方 Top 6 起始佈兵地點', BLUE, BLUE_SOFT)
        yr_end = self.table(bx, yt_r, [28, 15, 15, 31], ['地點', '次數', '勝率', '目的'], [
            ['26 南京', '138', '43%', '守穩首都控制'],
            ['12 張家口', '99', '49%', '卡死華北門戶'],
            ['36 大別山', '81', '49%', '壓制紅方新星'],
            ['34 豫東', '60', '55%', '搶進華中防線'],
            ['02 哈爾濱', '57', '44%', '東北釘子戶'],
            ['28 皖南', '54', '50%', '圍堵江南紅軍'],
        ], header_bg=BLUE, row_h=4.9, fsize=6.5, aligns=['l', 'c', 'c', 'l'])

        y = max(yl_end, yr_end) + 3.5
        y = self.section_bar(MX, y, CW, '2.3 新手開局照抄模板（前 10 秒完成部署）', GOLD)
        y = self.table(MX, y, [20, 82, 82], ['陣營', '開局優先佈兵配置', '千萬別做的開局失誤'], [
            ['紅方模板', '● 非鐵路可集中：19 延安＋03 長白山各先穩固。\n● 鐵路潛伏（限 3 處各 1 點）：優先插 26 南京、37 武漢，第三點放 24 蘇北或 02 哈爾濱牽制。', '把 7 點全堆在 19 延安或 36 大別山後方，讓藍方在 26 南京與 37 武漢無人干擾，開局就白送華東與華中！'],
            ['藍方模板', '● 華東／華中：重守 26 南京（補到 2 顆或高點防政變），同時於 36 大別山／34 豫東佈防。\n● 華北／東北（各限 1 點避日控）：必插 12 張家口，另一點放 02 哈爾濱或 04 長春。', '漏防 26 南京導致被紅方 1 點滲透解除控制（原本 2 OP 變 1 OP），或把北方名額浪費在無連接價值的孤點。'],
        ], header_bg=TAN, row_h=9.5, fsize=6.6, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 2.8
        y = self.callout(MX, y, CW, '記憶小口訣：紅先佈「後方＋釘子」，藍先佈「首都＋卡口」',
                         '紅方開局雖只能放 3 個鐵路點（各 1 點），但直接插在藍方大城 26 南京、37 武漢能讓對方被迫浪費早期 OP 回防；藍方只要死守南京、插住 12 張家口，就能順利把優勢帶進前中期！', fsize=6.8)

        # Compact 2-column rules reminder box (guaranteed well above SAFE_BOTTOM!)
        box_h = 28.5
        self.rect(MX, y, CW, box_h, fill=IVORY, stroke=RULE_LINE, lw=0.6, r=1.2)
        self.text(MX + 4.0, y + 4.8, '開局規則速查（避免擺錯違規）', 7.6, 'm', NAVY)
        col_w = (CW - 12.0) / 2
        left_r = [
            '1. 選點順序：紅 → 藍 → 紅 → 藍。每區限選 1 顆一般格（禁外交格）。',
            '2. 自由佈兵：30 台灣與外交格（40、41）禁配；每格限 3 骰，滿 6 點才溢位。',
            '3. 紅方配點：非鐵路（01/03/10/15/17/19/22/24/28/30/36）與 38 南昌可集中；其餘鐵路最多 3 處各 1 點。',
        ]
        right_r = [
            '4. 藍方配點：華東／華中須已有藍骰或直接相鄰；華北／東北合計最多 2 處各 1 點且禁日控格。',
            '5. 控制權：嚴格數「顆數」而非點數！白骰永不控制但可擋敵控。',
            '6. 外交牌 C00：開局交紅方且不占手牌上限；前／中／後期補滿 8／9／10 張。',
        ]
        cy = y + 9.2
        for ln in left_r:
            cy = self.para(MX + 4.0, cy, ln, col_w, 6.2, 3.15)
        cy = y + 9.2
        for ln in right_r:
            cy = self.para(MX + 8.0 + col_w, cy, ln, col_w, 6.2, 3.15)

    # -------- Page 4: Headline Strategy --------
    def build_p4(self):
        self.new_page('第三章 · 頭條選擇策略', '三、頭條選擇策略（初期／中期／後期）', '頭條依印製 OP 由 4 → 0 結算，計分牌最後，同點紅先。搶先權往往比點數更值錢！')

        self.rect(MX, 35.0, CW, 11.2, fill=IVORY, stroke=GOLD, lw=0.6, r=1.0)
        self.text(MX + 4.0, 39.6, '計分頭條比例實測：', 7.5, 'm', NAVY)
        self.text(MX + 34.0, 39.6, '紅方 54 次計分頭條（佔所有計分牌 19.8%）  ｜  藍方 84 次計分頭條（佔 28.6%）', 7.2, 'r', INK)
        self.text(MX + 4.0, 44.0, '何時拍計分頭條？', 7.1, 'm', CRIMSON)
        self.text(MX + 30.5, 44.0, '優勢已穩、或擔心對手在 AR1 改星／滲透拉低分差時；反之分數還能靠 1–2 手拉高時，優先把計分留到 AR5–AR8！', 6.9, 'r', MUTED)

        y = self.section_bar(MX, 49.5, CW, '3.1 紅方各時期最佳頭條排行（進階 AI 實測）', RED, RED_SOFT)
        y = self.table(MX, y, [13, 46, 20, 13, 15, 77],
                       ['時期', '推薦頭條牌', '屬性 / OP', '次數', '勝率', '為何適合當頭條？'],
                       [
                           ['初期', 'E01 東北計分（前期）', '計分 / −1', '11', '72.7%', '開局東北紅方優勢明顯，提早兌現鎖分並減少被攪局風險。'],
                           ['初期', 'E14 龍潭三傑·中央特科', '紅 / 0', '28', '64.3%', '0 OP 奇兵：看光藍手牌＋空降紅 2＋免費保護政變，完全不虧點數。'],
                           ['初期', 'E33 清黨與肅反', '白 / 4', '23', '56.5%', '4 OP 最高頭條優先權，先手重塑盤面。'],
                           ['初期', 'E38 農村包圍城市', '紅 / 3', '28', '46.4%', '非鐵路格補紅 2 並移／拆同區鐵路戰場，開局打亂藍方結構。'],
                           ['中期', 'M24 百團大戰', '紅 / 4', '19', '68.4%', '4 OP 壓制藍方中期頭條，搶回先手勢頭。'],
                           ['中期', 'M29 敵後摩擦泥淖', '紅 / 3', '12', '66.7%', '穩定干擾藍方擴張與支援節奏。'],
                           ['中期', 'M22 潘漢年情報與偽軍反正', '紅 / 0', '10', '60.0%', '0 OP 奇兵二代目：看藍 2 張牌＋空降紅 2＋免費保護政變。'],
                           ['中期', 'M25 論持久戰', '紅 / 3', '10', '60.0%', '駐場強化越早開效益越久，鞏固抗戰期防線。'],
                           ['後期', 'L32 遼瀋戰役·關門打狗', '紅 / 4', '10', '80.0%', '4 OP 先手！東北補紅 2＋免費會戰打錦州／瀋陽，控錦州再 +2 VP。'],
                           ['後期', 'L24 孟良崮戰役·圍點打援', '紅 / 2', '10', '80.0%', '廢除 L09、沂蒙山有紅即清華東藍 3 補紅 2 並 +1 VP、戰功 +1。'],
                           ['後期', 'L33 淮海戰役·中原大決戰', '紅 / 4', '21', '66.7%', '4 OP 先手圍攻徐州／蚌埠／鄭州，獲勝另 +2 VP 並解除 L46。'],
                           ['後期', 'L01 東北計分（後期）', '計分 / −1', '9', '100.0%', '東北優勢確立後頭條鎖分，9 局全勝！'],
                       ], header_bg=RED, row_h=5.3, fsize=6.5, aligns=['c', 'l', 'c', 'c', 'c', 'l'], highlight_cols={4: RED})

        y += 4.2
        y = self.section_bar(MX, y, CW, '3.2 藍方各時期最佳頭條排行（進階 AI 實測）', BLUE, BLUE_SOFT)
        y = self.table(MX, y, [13, 46, 20, 13, 15, 77],
                       ['時期', '推薦頭條牌', '屬性 / OP', '次數', '勝率', '為何適合當頭條？'],
                       [
                           ['初期', 'E35 化整為零·游擊擴編', '白 / 2', '10', '70.0%', '藍方高點骰多，拆骰把 1 格變 2 格搶控制權，瞬間拉開華東華中。'],
                           ['初期', 'E32 西安事變', '白 / 4', '31', '64.5%', '4 OP 先手取消 E10／E27、警戒設 3、立即 +1 VP，穩定掌握節奏。'],
                           ['初期', 'E09 德國軍事顧問團', '藍 / 3', '11', '63.6%', '超強駐場會戰強化卡，越早開啟整場吃越久。'],
                           ['初期', 'E03 華東計分（前期）', '計分 / −1', '33', '54.5%', '華東開局領先最多，先兌現得分避免紅方滲透改星。'],
                           ['中期', 'M20 中國遠征軍與美械整訓', '藍 / 4', '19', '73.7%', '藍方中期最強頭條！4 OP 先手確立正面戰力優勢。'],
                           ['中期', 'M17 開羅宣言', '藍 / 3', '18', '50.0%', '駐場越早越賺：美格 +1、立即 +1～+2 VP、保護台灣並強化受降。'],
                           ['後期', 'L17 全面戡亂總動員令', '藍 / 4', '19', '63.2%', '後期 4 OP 搶回主動權，壓制紅軍攻勢與準備收官。'],
                       ], header_bg=BLUE, row_h=5.3, fsize=6.5, aligns=['c', 'l', 'c', 'c', 'c', 'l'], highlight_cols={4: BLUE})

        y += 4.2
        y = self.section_bar(MX, y, CW, '3.3 頭條四大避雷針（實測勝率偏低，建議改在行動輪 AR 打出）', CRIMSON, GOLD_SOFT)
        y = self.table(MX, y, [47, 12, 13, 15, 97],
                       ['陷阱頭條牌', '陣營', '次數', '頭條勝率', '為什麼別盲目搶頭條？（改進打法）'],
                       [
                           ['E16 井岡山會師與朱毛紅軍', '紅', '12', '8.3%', '（小樣本警示）開局搶頭條常放棄更有價值的情報或佈局牌；改於 AR 看準缺口補到南昌或非鐵路山區拆骰搶控更賺。'],
                           ['L05 保密局破獲地下交通站', '藍', '11', '18.2%', '0 OP 雖省點數，但對手若握有 L33／L32 等 4 OP 戰役牌會先炸開；改在對手準備打關鍵牌的中後輪使用。'],
                           ['L13 新一軍新六軍出關攻堅', '藍', '15', '26.7%', '若紅方已切斷錦津鐵路或備好 L32 遼瀋，頭條強攻東北容易陷入包圍；改在 AR 先修路／破陣後出擊。'],
                           ['M15 台兒莊大捷', '藍', '22', '31.8%', '打黃軍免費會戰若缺乏相鄰白骰協防或兵力不足，常拿不到 +1 VP 反而浪費中期頭條格；先鋪兵再於 AR 打更穩。'],
                       ], header_bg=CRIMSON, row_h=6.4, fsize=6.5, aligns=['l', 'c', 'c', 'c', 'l'], highlight_cols={3: CRIMSON})

        y += 3.5
        self.callout(MX, y, CW, '頭條進階技巧：E13 的反制與「4 OP 優先權」',
                     '藍方前期握有 E13《中統破獲地下電台》作為頭條時，可直接取消紅方頭條！因此紅方懷疑藍方有 E13 時，盡量別把唯一的核心王牌孤注一擲放上頭條。此外，頭條同點由紅方先結算，藍方想搶先手必須出印製 OP 更高的牌（尤其是 4 OP）。', fsize=6.9)

    # -------- Page 5: Action Modes & Decision Flowchart (Dynamic y, zero touch!) --------
    def build_p5(self):
        self.new_page('第四章 · 出牌策略與行動選擇', '四、出牌策略與行動選擇心法', '先懂「該做什麼行動」，再挑「用哪張牌做」。別把 4 OP 敵牌白白浪費在低價值動作上！')

        y = self.section_bar(MX, 35.0, CW, '4.1 進階 AI 行動模式占比（初／中／後期，100 局完整統計）', NAVY)
        y = self.table(MX, y, [44, 23, 23, 23, 23, 24, 24],
                       ['行動模式', '紅 T1–2', '藍 T1–2', '紅 T3–4', '藍 T3–4', '紅 T5–7', '藍 T5–7'],
                       [
                           ['放置影響力 place', '26.4%', '17.0%', '36.4%', '37.6%', '10.0%', '10.6%'],
                           ['發動事件 event', '23.4%', '30.6%', '14.9%', '14.7%', '23.8%', '21.3%'],
                           ['會戰 battle', '8.0%', '19.8%', '3.7%', '7.2%', '12.2%', '14.7%'],
                           ['政變 coup', '6.2%', '8.5%', '6.7%', '4.4%', '14.6%', '16.9%'],
                           ['政經動員 mobil', '12.2%', '12.1%', '13.2%', '13.5%', '10.8%', '10.8%'],
                           ['建立戰場 establish', '15.4%', '7.7%', '13.1%', '10.4%', '5.5%', '6.7%'],
                           ['轉移戰場 shiftField', '6.3%', '3.0%', '2.9%', '3.9%', '6.6%', '3.2%'],
                           ['移除戰場 revoke', '1.5%', '1.0%', '1.5%', '2.5%', '1.5%', '2.0%'],
                           ['破壞鐵路 breakRail', '0.5%', '0.1%', '0.9%', '0.0%', '12.7%', '3.3%'],
                           ['修復鐵路 repairRail', '0.1%', '0.3%', '0.0%', '0.6%', '2.1%', '10.3%'],
                       ], row_h=5.0, fsize=6.6, aligns=['l', 'c', 'c', 'c', 'c', 'c', 'c'], highlight_cols={0: NAVY})

        y += 4.0
        y = self.section_bar(MX, y, CW, '4.2 新手每回合出牌決策樹（照順序問 3 個問題就不會出錯）', TEAL)
        box_h = 72.5
        self.rect(MX, y, CW, box_h, fill='FFFFFF', stroke=RULE_LINE, lw=0.6, r=1.2)

        def fbox(bx, by, bw, bh, txt, fill=IVORY, stroke=NAVY, tc=INK, fs=6.6):
            self.rect(bx, by, bw, bh, fill=fill, stroke=stroke, lw=0.68, r=1.4)
            ls = self.wrap(txt, bw - 3.0, fs, 'm')
            lh_f = fs * 0.45
            sy = by + (bh - len(ls) * lh_f) / 2 + fs * 0.34
            for i, ln in enumerate(ls):
                self.text(bx + bw / 2, sy + i * lh_f, ln, fs, 'm', tc, align='c')

        def arrow(x1, y1, x2, y2, lbl='', lx=None, ly=None):
            self.line(x1, y1, x2, y2, NAVY, 0.72)
            c = self.c
            c.saveState()
            c.setFillColor(hx(NAVY))
            p = c.beginPath()
            if abs(x2 - x1) < 0.2 and y2 > y1:
                p.moveTo(x2 * mm, self.y_pt(y2))
                p.lineTo((x2 - 1.1) * mm, self.y_pt(y2 - 2.0))
                p.lineTo((x2 + 1.1) * mm, self.y_pt(y2 - 2.0))
            elif abs(y2 - y1) < 0.2 and x2 > x1:
                p.moveTo(x2 * mm, self.y_pt(y2))
                p.lineTo((x2 - 2.0) * mm, self.y_pt(y2 - 1.1))
                p.lineTo((x2 - 2.0) * mm, self.y_pt(y2 + 1.1))
            p.close()
            c.drawPath(p, stroke=0, fill=1)
            c.restoreState()
            if lbl:
                self.text(lx if lx is not None else (x1 + x2) / 2, ly if ly is not None else (y1 + y2) / 2 - 0.9, lbl, 5.9, 'm', CRIMSON, align='c')

        fx = MX + 6.0
        fbox(fx, y + 4.5, 48, 11.2, '1. 手上有計分牌嗎？', GOLD_SOFT, GOLD, NAVY, 6.8)
        arrow(fx + 48, y + 10.1, fx + 62, y + 10.1, '有', fx + 55, y + 8.7)
        fbox(fx + 62, y + 4.5, 56, 11.2, '最後一輪或優勢已見頂？', GOLD_SOFT, GOLD, INK, 6.5)
        arrow(fx + 118, y + 10.1, fx + 131, y + 10.1, '是', fx + 124.5, y + 8.7)
        fbox(fx + 131, y + 4.5, 41, 11.2, '立刻打出計分！\n(禁留至回合末)', RED_SOFT, RED, RED, 6.3)

        arrow(fx + 90, y + 15.7, fx + 90, y + 21.8, '否', fx + 93.5, y + 19.6)
        fbox(fx + 62, y + 21.8, 110, 8.6, '先用 1–2 手立星 / 轉移 / 放點拉大分差，留至 AR5–AR8 再計分', BLUE_SOFT, BLUE, NAVY, 6.3)

        arrow(fx + 24, y + 15.7, fx + 24, y + 32.0, '無', fx + 20.5, y + 24.5)
        fbox(fx, y + 32.0, 48, 11.2, '2. 有敵方強事件牌？', GOLD_SOFT, GOLD, NAVY, 6.8)
        arrow(fx + 48, y + 37.6, fx + 62, y + 37.6, '有', fx + 55, y + 36.2)
        fbox(fx + 62, y + 32.0, 56, 11.2, '本回合還有動員額度？', GOLD_SOFT, GOLD, INK, 6.5)
        arrow(fx + 118, y + 37.6, fx + 131, y + 37.6, '有', fx + 124.5, y + 36.2)
        fbox(fx + 131, y + 32.0, 41, 11.2, '投入動員 mobil\n壓制敵事件！', TEAL_SOFT, TEAL, TEAL, 6.3)

        arrow(fx + 90, y + 43.2, fx + 90, y + 48.5, '滿了', fx + 95, y + 46.8)
        fbox(fx + 62, y + 48.5, 110, 8.0, '安全牌夠打完剩餘 AR → 留手帶去下回合動員；否則挑損失最小時點硬吃事件', IVORY, TAN, INK, 6.0)

        arrow(fx + 24, y + 43.2, fx + 24, y + 57.5, '無', fx + 20.5, y + 51.0)
        fbox(fx, y + 57.5, 48, 11.0, '3. 依時期選最佳 OP', DEEP_NAVY, GOLD, LIGHT_GOLD, 6.7)
        arrow(fx + 48, y + 63.0, fx + 62, y + 63.0)
        fbox(fx + 62, y + 58.0, 34, 10.2, '初期 T1–2\n紅放點 / 藍會戰', RED_SOFT, RED, INK, 6.0)
        fbox(fx + 99, y + 58.0, 35, 10.2, '中期 T3–4\n狂卡位迎受降', GOLD_SOFT, GOLD, INK, 6.0)
        fbox(fx + 137, y + 58.0, 35, 10.2, '後期 T5–7\n破修鐵路+決戰', BLUE_SOFT, BLUE, INK, 6.0)

        y += box_h + 4.0
        hw = (CW - 6) / 2
        bx = MX + hw + 6
        yt_l = self.section_bar(MX, y, hw, '4.3 紅方最常「動員壓制」的藍牌', RED, RED_SOFT)
        yl_end = self.table(MX, yt_l, [53, 17, 19], ['藍方牌（共壓制 459 次）', '次數', '關鍵效果'], [
            ['E08 江浙財閥與中央銀行', '35', '解鎖 E10'],
            ['M17 開羅宣言', '32', '台灣+VP'],
            ['M15 台兒莊大捷', '30', '打黃+VP'],
            ['E06 寧漢合流', '29', '補 3+VP'],
            ['M18 皖南／M21 長沙', '26 / 26', '核心中牌'],
            ['E09 德國顧問／E37 粵漢', '25 / 25', '強化佈局'],
            ['L13 新一軍／M20 遠征軍', '25 / 22', '王牌軍'],
        ], header_bg=RED, row_h=5.2, fsize=6.4, aligns=['l', 'c', 'c'])

        yt_r = self.section_bar(bx, y, hw, '4.4 藍方最常「動員壓制」的紅牌', BLUE, BLUE_SOFT)
        yr_end = self.table(bx, yt_r, [53, 17, 19], ['紅方牌（共壓制 450 次）', '次數', '關鍵效果'], [
            ['E38 農村包圍城市', '34', '拆移星'],
            ['E17 中華蘇維埃共和國', '32', '駐場強化'],
            ['M23 平型關大捷', '31', '中期主力'],
            ['M28 新四軍東進黃橋', '26', '華東翻盤'],
            ['M26 南泥灣／E16 井岡山', '25 / 25', '經濟拆骰'],
            ['M24 百團大戰', '24', '4 OP 強牌'],
            ['L33 淮海／L34 百萬雄師', '22 / 19', '後期大招'],
        ], header_bg=BLUE, row_h=5.2, fsize=6.4, aligns=['l', 'c', 'c'])

        y = max(yl_end, yr_end) + 3.5
        self.callout(MX, y, CW, '黃金統計：96% 以上的動員都只燒對手的牌！',
                     '實測 100 局中，紅方用對手牌動員 459 次（己牌僅 1 次、中立 5 次，98.7%！）；藍方用對手牌動員 450 次（己牌 3 次、中立 14 次，96.4%！）。動員不是拿來碰運氣賺 VP 的，是你的「強事件消音器」！另外，計分牌的最佳打出輪次集中在 AR5–AR8（紅 AR6 共 50 次、AR8 共 31 次；藍 AR6 共 42 次、AR5 共 36 次）。', fsize=6.8)

    # -------- Page 6: Coups, Battles, Rail, Layout & C00 --------
    def build_p6(self):
        self.new_page('第五章 · 進階行動要點', '五、政變、會戰、鐵路破修與戰略佈局', '掌握最新規則的風險收益——哪些政變無痛試錯？何時炸斷哪條鐵路？一次看懂！')

        y = self.section_bar(MX, 35.0, CW, '5.1 政變新規則實戰矩陣（100 局累計 988 次）', NAVY)
        y = self.table(MX, y, [37, 22, 33, 33, 59],
                       ['政變類型', '次數 / 成功率', '成功額外效果', '失敗（平手）額外效果', '實戰應用建議'],
                       [
                           ['非停戰區 ★（非白骰）', '407 / 68.6%', '警戒 −1（到 1 和平終局！）', '無額外懲罰（僅撤骰）', '藍方領先時最安全收官武器，失敗也不送分！'],
                           ['停戰區 ★（非白骰）', '82 / 75.6%', '警戒 +1（可能解除停火）', '對手 +1 VP（警戒不變）', '雙刃劍！僅在高 OP 穩贏時使用（共送 20 VP）。'],
                           ['一般格（非 ★）', '229 / 62.4%', '無', '無', '低風險搶點，熱點：29 杭州、10 熱河、18 太原。'],
                           ['紅打白骰（W）', '370 / 65.9%', '無論何時何地皆無', '無論何時何地皆無', '紅方中期唯一穩定且零風險的政變目標。'],
                           ['中期對黃骰（Y）', '170 / 56.5%', '依戰場格警戒 ±1', '停戰區失敗仍送 +1 VP', '中期就算只打黃骰，停戰區 ★ 沒把握別亂賭！'],
                       ], row_h=6.6, fsize=6.5, aligns=['l', 'c', 'c', 'c', 'l'], highlight_cols={1: NAVY})

        y += 3.8
        y = self.section_bar(MX, y, CW, '5.2 會戰實戰數據（累計 1,274 場）與停戰區事件會戰', CRIMSON)
        self.rect(MX, y, CW, 23.0, fill=IVORY, stroke=RULE_LINE, lw=0.55, r=1.0)
        stats_b = [
            ('52.4% / 68.9%', '攻方勝率（紅 / 藍）'),
            ('+9.23 點', '平均進攻基礎戰力差'),
            ('116 場', '停戰區事件會戰（紅 63 / 藍 53）'),
            ('280 次', '會戰推升警戒格數'),
        ]
        sbw = CW / 4
        for i, (big, lbl) in enumerate(stats_b):
            self.text(MX + i * sbw + sbw / 2, y + 8.4, big, 10.2, 'm', CRIMSON if i in (0, 2) else NAVY, align='c')
            self.text(MX + i * sbw + sbw / 2, y + 13.6, lbl, 6.3, 'r', MUTED, align='c')
            if i < 3:
                self.line(MX + (i + 1) * sbw, y + 3.5, MX + (i + 1) * sbw, y + 15.8, RULE_LINE, 0.4)
        self.text(MX + 4.0, y + 19.8, '核心新規：卡牌事件觸發的會戰可凌駕停戰區封鎖！攻方可正常派兵支援，停戰區守方不得協防。十大絞肉機：鄭州 (109)、武漢 (91)、徐州 (71)、長沙 (66)、張家口 (63)。', 6.3, 'm', INK)

        y += 26.8
        y = self.section_bar(MX, y, CW, '5.3 鐵路破壞與修復（72% 對局出現，高達 93.3% 集中在後期 T5–T7！）', TEAL)
        self.rect(MX, y, CW, 46.5, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.0)
        self.text(MX + 4.5, y + 5.5, '紅方主攻「破襲」（破 307 / 修 35）—— 切斷藍軍鐵路遠援幹線', 7.1, 'm', RED)
        r_edges = [('23 徐州－25 蚌埠', 45), ('08 錦州－14 天津', 41), ('14 天津－20 濟南', 29), ('33 鄭州－35 南陽', 27), ('25 蚌埠－26 南京', 24), ('13 北平－14 天津', 22)]
        for idx, (el, cnt) in enumerate(r_edges):
            ey = y + 8.6 + idx * 5.8
            self.text(MX + 4.5, ey + 3.3, el, 6.4, 'r', INK)
            bw_r = 44.0 * cnt / 45.0
            self.rect(MX + 34.0, ey, bw_r, 4.0, fill=RED, r=0.6)
            self.text(MX + 35.2 + bw_r, ey + 3.2, f'{cnt} 次', 6.1, 'm', RED)

        self.line(MX + CW / 2, y + 3.5, MX + CW / 2, y + 43.0, RULE_LINE, 0.5)
        rx0 = MX + CW / 2 + 4.0
        self.text(rx0, y + 5.5, '藍方主攻「搶修」（修 193 / 破 65）—— 保通幹線與反切後方', 7.1, 'm', BLUE)
        b_edges = [('修 23 徐州－25 蚌埠', 34), ('修 08 錦州－14 天津', 32), ('修 14 天津－20 濟南', 18), ('修 33 鄭州－35 南陽', 17), ('破 35 南陽－37 武漢', 13), ('破 13 北平－16 石家莊', 12)]
        for idx, (el, cnt) in enumerate(b_edges):
            ey = y + 8.6 + idx * 5.8
            is_brk = el.startswith('破')
            self.text(rx0, ey + 3.3, el, 6.3, 'r', INK)
            bw_b = 41.0 * cnt / 34.0
            self.rect(rx0 + 34.0, ey, bw_b, 4.0, fill=CRIMSON if is_brk else BLUE, r=0.6)
            self.text(rx0 + 35.2 + bw_b, ey + 3.2, f'{cnt} 次', 6.1, 'm', CRIMSON if is_brk else BLUE)

        y += 50.0
        y = self.section_bar(MX, y, CW, '5.4 戰略佈局（場均 15.6 次變更）與 C00 美蘇外交牌用法', GOLD)
        y = self.table(MX, y, [24, 80, 80], ['項目', '紅方進階習慣', '藍方進階習慣'], [
            ['建立戰場\n(3 OP)', '愛立非鐵路／邊區：38 南昌 (53)、24 蘇北 (49)、35 南陽 (47)、19 延安 (31)、28 皖南 (31)、15 晉察冀 (30)、22 沂蒙山 (30)。', '愛立鐵路樞紐：34 豫東 (39)、25 蚌埠 (38)、16 石家莊 (26)、05 四平 (22)、20 濟南 (19)、10 熱河 (18)。'],
            ['移除 / 轉移\n(2 / 4 OP)', '招牌神技：把藍控 26 南京★ 搬至 28 皖南 (12) / 24 蘇北 (12) / 38 南昌 (7)，一進一出扭轉華東分數！', '優先移除紅方戰場：36 大別山 (15)、28 皖南 (9)、23 徐州 (8)；轉移 36 大別山 → 34 豫東 (9)。'],
            ['C00 外交牌\n(4–6 OP)', 'place (105) ＞ shiftField (66，4 OP 搬星！) ＞ breakRail (46，一次切兩段！) ＞ establish (34)。', 'place (119) ＞ battle (47) ＞ shiftField (42) ＞ coup (30) ＞ repairRail (13)。'],
        ], header_bg=TAN, row_h=9.6, fsize=6.5, aligns=['c', 'l', 'l'], highlight_cols={0: NAVY})

        y += 3.2
        y = self.callout(MX, y, CW, '使用 C00 的最高原則',
                         'C00 永遠不占手牌上限，但打出後就會交給對手！只有「放置影響力」才會因控制外交格（40 莫斯科／41 華盛頓）獲得額外 +1～+2 OP（最高 6 OP）。別隨手用 C00 做 1–2 OP 的小動作——留到需要 4 OP 戰略轉移敵星、連炸兩段鐵路或計分前夕搶控時再出！', fsize=6.8)

        self.callout(MX, y, CW, '鐵路破修規則小提醒',
                     '破壞與修復每段皆耗費 2 OP（4 OP 牌可一口氣處理兩段），必須至少一端有己方骰子。斷軌永久保留至被修復（或 L43 搶修）；只阻斷「鐵路遠援／機動」，兩端點仍視為直接相鄰，不阻斷放置影響力，也不改變控制與警戒！', border=TEAL, bg=TEAL_SOFT, title_color=TEAL, fsize=6.8)

    # -------- Page 7: Era Guides (Early, Mid, Late) --------
    def build_p7(self):
        self.new_page('第六章 · 分時期完整攻略', '六、初期 · 中期 · 後期完整戰略指南', '每個時期都有完全不同的規則重心與得分節奏。看清時期任務，一步步把優勢滾大。')

        hw = (CW - 6) / 2
        bx = MX + hw + 6

        def era_block(y, badge_txt, title_txt, rule_note, accent, r_points, b_points):
            self.rect(MX, y, CW, 7.8, fill=accent, r=1.0)
            self.text(MX + 4.5, y + 5.1, f'{badge_txt}  ｜  {title_txt}', 9.1, 'm', WHITE)
            self.text(PAGE_W - MX - 4, y + 5.0, rule_note, 6.6, 'r', LIGHT_GOLD, align='r')
            cy = y + 9.0
            rh = 57.5
            self.rect(MX, cy, hw, rh, fill=RED_SOFT, stroke=RED, lw=0.6, r=1.0)
            self.rect(MX, cy, 2.3, rh, fill=RED)
            self.text(MX + 5, cy + 5.2, '紅方（中共）行動清單', 7.8, 'm', RED)
            py = cy + 10.0
            for pt in r_points:
                py = self.para(MX + 5, py, pt, hw - 8, 6.75, 3.75)

            self.rect(bx, cy, hw, rh, fill=BLUE_SOFT, stroke=BLUE, lw=0.6, r=1.0)
            self.rect(bx, cy, 2.3, rh, fill=BLUE)
            self.text(bx + 5, cy + 5.2, '藍方（國府）行動清單', 7.8, 'm', BLUE)
            py = cy + 10.0
            for pt in b_points:
                py = self.para(bx + 5, py, pt, hw - 8, 6.75, 3.75)
            return cy + rh + 4.8

        y = 35.5
        y = era_block(y, '初期（T1–T2）', '內戰前期：搶節奏與打地基', '補滿 8 張 · 6 行動輪 · 禁打黃骰', NAVY, [
            '1. 【別怕落後】T2 結束平均 −3.97 VP 完全正常，優先守住東北與華北基本盤、避免被藍方提早滾出 20 VP 或和平終局。',
            '2. 【放點＋立星】place (26.4%)＋establish (15.4%)。重點爭奪 23 徐州 (81)、33 鄭州 (66)、02 哈爾濱 (50)、04 長春 (47)、24 蘇北 (39)。',
            '3. 【善用奇兵】E14 龍潭三傑看光藍手牌兼空降政變；E38 農村包圍拆移華東／華北鐵路戰場打亂藍節奏。',
            '4. 【燒掉藍方鏈】摸到 E08 江浙財閥、E09 德國顧問、E37 黃金十年，立刻優先丟進動員壓制！',
            '5. 【目標】穩住 T1–T2 警戒 ≥3、保留東北支配，活進中期就是勝利一半。',
        ], [
            '1. 【趁強勢壓制】初期事件 (30.6%)＋會戰 (19.8%) 合計破 50%！善用藍白聯防與點數優勢猛壓紅軍。',
            '2. 【開通前置鏈】E08 江浙財閥不只給 VP＋補藍 3，更解鎖 4 OP 王牌 E10 五次圍剿，抽到務必保護並搶先觸發！',
            '3. 【搶先兌現華東】E03 華東計分搶頭條或趁紅方未滲透前結算；卡位 16 石家莊 (53)、05 四平 (40)、23 徐州 (36)。',
            '4. 【控管 E32 西安事變】自己抽到可於警戒 ≤2 或想擋 E10/E27 變數時搶頭條打出（+1 VP、警戒定在 3）。',
            '5. 【目標】拉開國運優勢（−4 VP 以上），逼紅方消耗點數補防。',
        ])

        y = era_block(y, '中期（T3–T4）', '全面抗戰：卡位戰與 1945 受降前瞻', '補滿 9 張 · 7 行動輪 · 禁互政變 · 只打黃', '7D5B0F', [
            '1. 【全員卡位】中期無法互政變，放置影響力飆到 36.4%！重點搶進 16 石家莊 (81)、23 徐州 (52)、38 南昌 (52)、33 鄭州 (47)、36 大別山 (46)。',
            '2. 【受降前瞻黃金法則】平衡修訂後：東北黃格自動補紅 1、關內黃格自動補藍 1！T4 末別在東北黃格浪費點數，改搶插關內黃軍 ★（鄭州／西安／大別山／武漢）！',
            '3. 【零風險政變白骰】中期雖禁打藍，但紅仍可政變同格白骰（無警戒與 VP 副作用）；對黃骰政變在停戰區失敗仍送藍 +1 VP，切勿亂試！',
            '4. 【善用黃卡雙刃劍】T3–T4 黃牌先由藍方決定目標，盡量挑己方在該區較薄時打出高 OP 黃牌。',
        ], [
            '1. 【死守華北華中要點】place 飆到 37.6%！重點卡位 18 太原 (79)、16 石家莊 (62)、38 南昌 (62)、33 鄭州 (47)、15 晉察冀 (44)。',
            '2. 【搶出中期兩王牌】M20 中國遠征軍（頭條勝率 75%！）與 M17 開羅宣言（美格 +1、+1～+2 VP、台灣護盾＋T4 受降額外藍 1）。',
            '3. 【善用 M15 / M14 抗戰牌】M15 務必確保相鄰白骰足夠再於 AR 出擊；M14 八百壯士在黃骰旁無視敵控補藍 2。',
            '4. 【防範紅方偷襲受降】T4 末注意觀察紅方有無意圖偷插關內黃軍 ★，保持關鍵城鎮的藍軍兵力領先。',
        ])

        y = era_block(y, '後期（T5–T7）', '國共決戰：鐵路絞殺、和平 vs 20 VP', '補滿 10 張 · 8 行動輪 · 已無黃骰', CRIMSON, [
            '1. 【全面破襲鐵路】breakRail 飆升至 12.7%！優先切斷 23-25（徐蚌）、08-14（錦津）、14-20（津濟）、33-35（鄭南），癱瘓藍軍支援網。',
            '2. 【三大戰役連發】將 L32 遼瀋、L33 淮海、L34 百萬雄師、L31 平津、L24 孟良崮串成組合拳，T6–T7 單回合可轟出 +15～+22 VP！',
            '3. 【用佈局破壞華東全控】緊盯華東藍控戰場數，防止 L03 直勝（100 局藍靠此贏 4 局）。必要時搬走 26 南京★！',
            '4. 【守護警戒底線】藍方領先且警戒 ≤3 時，別讓藍方輕鬆連點非停戰區 ★ 政變降到 1——必要時用會戰推回警戒 4–5！',
        ], [
            '1. 【把握 T5–T6 收尾窗】藍方在 T5–T6 贏 21 局（vs 紅 8 局）！若國運領先，立刻把 coup 拉高（16.9%），連點非停戰區 ★ 把警戒壓到 1！',
            '2. 【搶修關鍵動脈】repairRail 拉高至 10.3%，重點搶修 23-25、08-14、14-20、33-35，維持大型會戰遠援優勢。',
            '3. 【無情燒掉三大戰役】摸到 L33、L34、L32 立刻拿去動員，絕對別留給紅方在頭條連爆！',
            '4. 【L46 護盾保華東】打出 L46《重點進攻與清剿》鎖死藍控戰場不讓紅移除／移出，同時留意能否湊出 L03 華東全面控制直勝。',
        ])

        self.callout(MX, y + 1.0, CW, '一句話記住三個時期的核心轉折',
                     '初期看「節奏與前置鏈」（藍強紅守），中期看「卡位與受降差」（東北補紅 1、關內補藍 1），後期看「鐵路與終局選擇」（紅打三大戰役衝 20 VP／T7 計分，藍壓警戒搶和平停戰）！', fsize=6.9)

    # -------- Helper for strong card rows on Pages 8–10 --------
    def card_entry(self, x, y, w, h, cid, title_line, badge_txt, stats_txt, desc, accent, gap=2.0):
        self.rect(x, y, w, h, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.2)
        self.rect(x, y, 1.8, h, fill=accent)
        th = min(21.2, h - 1.6)
        tw = th * (600 / 835)
        self.draw_card_thumb(cid, x + 3.2, y + (h - th) / 2, tw, th)
        tx0 = x + tw + 5.2
        tw_txt = w - (tw + 7.4)
        self.text(tx0, y + 4.9, title_line, 8.0, 'm', accent)
        self.text(x + w - 2.6, y + 4.8, badge_txt, 6.1, 'm', MUTED, align='r')
        self.rect(tx0, y + 6.4, tw_txt, 4.4, fill=IVORY, r=0.6)
        self.text(tx0 + 1.8, y + 9.5, stats_txt, 6.1, 'm', NAVY)
        self.para(tx0, y + 14.3, desc, tw_txt, 6.5, 3.35, color=INK)
        return y + h + gap

    # -------- Page 8: Red Core Strong Cards (10 cards, crisp margins!) --------
    def build_p8(self):
        self.new_page('第七章 · 強卡評析（一）：紅方核心', '七、強卡分析與實戰應用（一）：紅方核心王牌', '以下數據皆來自 100 局進階實測（ev＝事件發動次數、avgVP＝平均即時國運擺幅、mapΔ＝版面評分擺幅）。')
        red_cards = [
            ('L33', 'L33 淮海戰役 · 中原大決戰', '紅 / 4 OP · 移除',
             'ev=26 ｜ 勝 73.1% ｜ avgVP +1.15 ｜ mapΔ +6.81 ｜ 藍壓制 22 次',
             '紅方第一王牌。華東／華中加紅 3，免費圍攻徐州／蚌埠／鄭州（全相鄰＋2 條鐵路支援），獲勝另 +2 VP 並解除 L46。強烈推薦搶 T6–T7 頭條發動！'),
            ('L32', 'L32 遼瀋戰役 · 關門打狗', '紅 / 4 OP · 移除',
             'ev=25 ｜ 勝 68.0%（頭條 80%）｜ avgVP +1.12 ｜ ctlΔ +1.52 ｜ 藍壓制 11 次',
             '東北加紅 2，免費 4 OP +2 會戰攻錦州／瀋陽；控下錦州再 +2 VP 並削東北藍 2。打前若能先斷 08-14 錦津鐵路，幾乎十拿九穩！'),
            ('L24', 'L24 孟良崮戰役 · 圍點打援', '紅 / 2 OP · 移除',
             'ev=30 ｜ 勝 73.3%（頭條 80%）｜ avgVP +0.83 ｜ 藍壓制 11 次',
             '2 OP 神卡！永久廢除藍方 L09 整編七十四師並解除 L46；只要先在 22 沂蒙山留有紅骰，就能清華東藍 3、補紅 2、+1 VP 且戰功 +1。'),
            ('L34', 'L34 百萬雄師過大江', '紅 / 4 OP · 駐場',
             'ev=25 ｜ 勝 64.0% ｜ avgVP +0.80 ｜ mapΔ +6.72 ｜ 藍壓制 19 次',
             '摧毀 L15、加紅 2、免費 4 OP +2 會戰（勝 +2 VP）；紅控南京時藍方所有牌 −1 OP，是 T7 終極壓制武器。'),
            ('L31', 'L31 平津戰役 · 北平解放', '紅 / 3 OP · 移除',
             'ev=34 ｜ 勝 64.7% ｜ mapΔ +5.18 ｜ 藍壓制 12 次',
             '永久廢除 L16。只要紅同時控制 14 天津與 12 張家口，即可和平收編北平最多 2 顆藍／白骰並獲 +1 VP——發動前務必湊齊津張控制！'),
            ('M22', 'M22 潘漢年情報與偽軍反正', '紅 / 0 OP · 移除',
             'ev=49 ｜ 勝 67.3% ｜ mapΔ +4.00 ｜ 0 OP 免被動員壓制',
             '中期最強偷襲卡。隨機看藍 2 張手牌，無視敵控空降紅 2 並免費發動 +2 且失敗免移除的政變。永遠拿去當事件或搶頭條！'),
            ('M24', 'M24 百團大戰', '紅 / 4 OP',
             'ev=41 ｜ 勝 61.0%（頭條 69.6%）｜ 藍壓制 24 次',
             '紅方中期頭條第一首選，擁有 4 OP 最高先手優先權，正面壓過絕大多數藍方中期事件。'),
            ('E38', 'E38 農村包圍城市', '紅 / 3 OP · 移除',
             'ev=49 ｜ 勝 55.1% ｜ mapΔ +4.06 ｜ 藍壓制 34 次（第 1 名！）',
             '戰略佈局版神牌：在非鐵路一般格加紅 2（可拆 1 次），並轉移或移除同區鐵路戰場。藍方最討厭看到的紅牌第 1 名！'),
            ('E14', 'E14 龍潭三傑 · 中央特科', '紅 / 0 OP · 移除',
             'ev=60 ｜ 頭條勝 63.3% ｜ mapΔ +5.05 ｜ 0 OP 免被壓制',
             '前期情報神卡：看光藍方全部手牌＋無視敵控空降紅 2＋免費保護政變，T1–T2 頭條極強，能幫你精準決定整回合留牌策略！'),
            ('L47', 'L47 十大軍事原則', '紅 / 3 OP · 駐場',
             'ev=41 ｜ 勝 51.2% ｜ mapΔ +4.73 ｜ 藍壓制 10 次',
             '紅方戰略佈局引擎：移 1 個紅骰戰場至紅骰一般格並放紅 1；駐場期間戰略轉移降為 3 OP，當回合攻移入地擲骰 +1（防藍同時控延安＋太行）。'),
        ]
        y = 34.8
        for cid, tline, btxt, stxt, dsc in red_cards:
            y = self.card_entry(MX, y, CW, 22.0, cid, tline, btxt, stxt, dsc, RED, gap=1.9)

    # -------- Page 9: Blue Core Strong Cards (7 cards + dedicated combo guide!) --------
    def build_p9(self):
        self.new_page('第七章 · 強卡評析（二）：藍方核心', '七、強卡分析與實戰應用（二）：藍方核心王牌', '藍方以駐場強化、王牌軍與戰場護盾建立前中期統治力，再以和平終局或 20 VP 鎖定勝局！')

        blue_cards = [
            ('M20', 'M20 中國遠征軍與美械整訓', '藍 / 4 OP',
             'ev=38 ｜ 勝 57.9%（頭條 75.0%）｜ 藍抽到勝率 63.2% ｜ 紅壓制 22 次',
             '藍方全場最高勝率王牌！擁有 4 OP 最高頭條優先權，能直接消除對手「敵後摩擦泥淖」，並為中後期正面會戰建立壓倒性戰力優勢。'),
            ('M17', 'M17 開羅宣言', '藍 / 3 OP · 駐場',
             'ev=34 ｜ 勝 52.9% ｜ avgVP +1.56 ｜ 紅壓制 32 次',
             '美格 +1 並立即 +1 VP（持外交牌 +2 VP），駐場禁紅政變台灣，T4 日本受降台灣再額外加藍 1；越早拍駐場，滾雪球收益越大！'),
            ('L17', 'L17 全面戡亂總動員令', '藍 / 4 OP',
             'ev=32 ｜ 頭條勝 63.2% ｜ 紅壓制 16 次',
             '後期 4 OP 先手大牌，有效遏止紅方動能、拉開戰力與節奏優勢，協助藍方取得領先後轉進「全面和平停戰」收尾。'),
            ('E09', 'E09 德國軍事顧問團', '藍 / 3 OP',
             'ev=37 ｜ 勝 51.4%（頭條 63.6%）｜ 紅壓制 25 次',
             '前期駐場強化核心，T1–T2 搶頭條或 AR1 發動可大幅提升國軍正面會戰勝率（100 局藍攻方勝率高達 68.9%）。'),
            ('E08', 'E08 江浙財閥與中央銀行', '藍 / 2 OP · 移除',
             'ev=40 ｜ avgVP +0.80 ｜ 紅壓制 35 次（第 1 名！）',
             '控上海得 +1 VP 並補藍 3，更關鍵是解鎖 4 OP 大招 E10《五次圍剿》！這是紅方最常動員燒掉的藍牌第 1 名，藍方抽到務必保護開鏈。'),
            ('E10', 'E10 五次圍剿 · 碉堡戰術', '藍 / 4 OP · 駐場',
             'ev=45 ｜ 藍抽到勝率 56.2% ｜ 須由 E08 解鎖（防 E32 取消）',
             '開啟 E08 後解鎖的前期 4 OP 王牌！壓迫紅方在華中／華東的放點與反擊成本；留意對手握有 E32《西安事變》時可能會取消本牌。'),
            ('E37', 'E37 黃金十年 · 粵漢通車', '藍 / 3 OP · 移除',
             'ev=54 ｜ mapΔ +3.11 ｜ 紅壓制 25 次',
             '戰略佈局版藍方神卡：在有藍骰的鐵路一般格加藍 2，並優先將同區非鐵路戰場轉移到該鐵路格，大幅放大藍軍鐵路支援優勢！'),
            ('L46', 'L46 重點進攻與清剿', '藍 / 3 OP · 駐場',
             'ev=30 ｜ mapΔ +3.13 ｜ 紅壓制 17 次',
             '藍方戰場護盾！於藍骰一般格立星或戰場補藍 2 並扣紅 1；駐場期間紅方禁移除或移出藍控戰場（有效保護華東全控威脅），直到紅打出 L24／L33。'),
        ]
        y = 35.0
        for cid, tline, btxt, stxt, dsc in blue_cards:
            y = self.card_entry(MX, y, CW, 24.0, cid, tline, btxt, stxt, dsc, BLUE, gap=2.3)

        y += 1.5
        self.callout(MX, y, CW, '藍方牌組連動心法：E08 → E10 前置鏈、L46 護星與 E13 反制頭條',
                     '1. 藍方前期有兩組黃金組合：「E08 江浙財閥 → E10 五次圍剿」與「E09 德國顧問團＋高點會戰」，只要順利展開就能在 T1–T2 拉出 4–8 VP 領先。\n'
                     '2. E13《中統破獲地下電台》（藍 1 OP，抽到勝率 56.8%）作為頭條可直接取消紅方頭條，是前期最具威懾力的反制牌。\n'
                     '3. 進入後期 T5–T6 若已靠上述強卡取得領先，搭配 L46 護住華東戰場，隨時準備用非停戰區 ★ 政變收割全面和平停戰！', border=BLUE, bg=BLUE_SOFT, title_color=BLUE, fsize=6.85)

    # -------- Page 10: White / Neutral & Yellow Key Cards (8 cards with real thumbnails!) --------
    def build_p10(self):
        self.new_page('第七章 · 強卡評析（三）：白／黃關鍵牌', '七、強卡分析與實戰應用（三）：中立與黃方雙刃劍', '白星雙向卡往往在關鍵一輪決定勝負；黃方卡先由對手決策，更需要算清盤面再打！')

        y = self.section_bar(MX, 35.0, CW, '白星雙向關鍵強卡（8 張全附卡圖，紅藍皆必搶！）', TEAL, TEAL_SOFT)
        neu_cards = [
            ('E32', 'E32 西安事變', '白 / 4 OP · 移除',
             '藍頭條 31 次勝 64.5% ｜ avgVP +1.00',
             '取消 E10 與 E27、重塑西安／延安控制、警戒定為 3 並 +1 VP。時代轉折總開關！'),
            ('E35', 'E35 化整為零 · 游擊擴編', '白 / 2 OP · 循環',
             '藍頭條勝 70% ｜ 藍 mapΔ +7.32 ｜ 紅 +5.05',
             '最強「拆骰搶控」卡：無視滿 6 限制把 ≥2 點己骰拆成 2 顆，瞬間搶下兩處戰場控制權！'),
            ('E36', 'E36 收縮防線 · 整編併營', '白 / 2 OP · 循環',
             '藍事件勝率 71.4% ｜ mapΔ +5.43',
             '隱藏高手神卡：最多 2 處指定單色，將總點數 ≤6 的敵／白／黃多骰強制併為 1 顆，直接剝奪控制權！'),
            ('L37', 'L37 雅爾達與美蘇對峙', '白 / 3 OP · 移除',
             '紅 ev=11 勝 81.8% ｜ 雙向 avgVP +2.00',
             '每控 1 個美／蘇外交格立即 +2 VP（雙控 +4）；若皆未控則於任一外交格免費補 2 點！'),
            ('L39', 'L39 接收大員五子登科', '白 / 2 OP · 移除',
             '紅 ev=24 勝 66.7% ｜ avgVP +1.00 ｜ mapΔ +6.71',
             '紅打在 2 座薄藍城放紅 1 並扣藍 −1 VP；藍打棄 ≥2 OP 牌整肅，於南京／北平補藍 2 並 +1 VP。'),
            ('L42', 'L42 司徒雷登與美國白皮書', '白 / 2 OP · 移除',
             '紅 ev=14 勝 71.4% ｜ avgVP +2.00',
             '紅控南京或國運領先時打可削美格藍 2 並 +2 VP（牽動 L18）；藍打美格 +1 並取回外交牌。'),
            ('L48', 'L48 三人小組與軍調部', '白 / 2 OP · 移除',
             '紅 ev=9 勝 77.8% ｜ 藍 avgVP +0.94',
             '戰略佈局版神卡！同區拆 1–2 個無人或同在合格戰場共得 1 VP；若戰場 ≤2 格可反向立星＋補 1 點。'),
            ('M34', 'M34 美蘇援華折衝', '白 / 2 OP · 移除',
             '紅 avgVP +1.59 ｜ 藍 avgVP +1.21',
             '已持外交牌 C00 則立即翻正並 +2 VP；否則自對手奪取外交牌（回合末翻正），搶終局決勝權！'),
        ]
        hw = (CW - 4.0) / 2
        card_h = 37.0
        for idx, (cid, tline, btxt, stxt, dsc) in enumerate(neu_cards):
            cx = MX + (idx % 2) * (hw + 4.0)
            cy = y + (idx // 2) * (card_h + 3.0)
            self.rect(cx, cy, hw, card_h, fill='FFFFFF', stroke=RULE_LINE, lw=0.55, r=1.1)
            self.rect(cx, cy, 1.8, card_h, fill=TEAL)
            th = 28.5
            tw = th * (600 / 835)
            self.draw_card_thumb(cid, cx + 3.0, cy + (card_h - th) / 2, tw, th)
            tx0 = cx + tw + 5.0
            tw_t = hw - (tw + 7.2)
            self.text(tx0, cy + 5.5, tline, 7.6, 'm', TEAL)
            self.text(tx0, cy + 9.4, btxt, 6.0, 'm', MUTED)
            self.rect(tx0, cy + 11.2, tw_t, 4.4, fill=IVORY, r=0.6)
            self.text(tx0 + 1.5, cy + 14.3, stxt, 5.7, 'm', NAVY)
            self.para(tx0, cy + 19.0, dsc, tw_t, 6.2, 3.25)

        y += 4 * (card_h + 3.0) + 2.0
        y = self.section_bar(MX, y, CW, '黃方日軍 4 OP 雙刃劍操作指南（E25 · M02 · M11）', '8B6510', GOLD_SOFT)
        y_cards = [
            ('E25', 'E25 九一八事變（4 OP）', '清空瀋陽白骰改設黃 4＋黃 1，對手選東北 3 處各放黃 2。紅方在東北兵多時小心被塞黃；藍方反可藉此干擾紅方東北！'),
            ('M02', 'M02 八一三淞滬與南京淪陷（4 OP）', '重創京滬非黃 3 點並設黃 4，對手選蚌埠／杭州加黃 2 或令藍 −1 VP。紅方抽到極賺（頭條勝 57%）；藍方盡量在華東分數落袋後再出。'),
            ('M11', 'M11 一號作戰豫湘桂潰敗（4 OP）', '鄭州、洛陽、長沙藍白各減 2 點並放黃 3，藍失控額外 −1 VP。對藍方極痛（紅抽勝率 66%），藍方摸到請選受損最輕的 AR 打出。'),
        ]
        # 3-column mini card strip for Yellow 4 OP cards
        yw3 = (CW - 6.0) / 3
        yh = 44.5
        for i, (cid, ttl, dsc) in enumerate(y_cards):
            cx = MX + i * (yw3 + 3.0)
            self.rect(cx, y, yw3, yh, fill=GOLD_SOFT, stroke='8B6510', lw=0.55, r=1.0)
            self.draw_card_thumb(cid, cx + 2.5, y + 3.2, 14.5, 20.2)
            self.para(cx + 18.8, y + 6.0, ttl, yw3 - 20.8, 6.5, 3.3, role='m', color='684A0A')
            self.para(cx + 2.8, y + 26.8, dsc, yw3 - 5.6, 5.9, 3.05, color=INK)

        y += yh + 3.0
        self.text(MX, y + 2.5, '※ 記住：黃牌無法用動員壓制！T1–T4 打出必先結算日軍事件且目標由對手決定；T5–T7 日本已投降，殘留黃牌事件自動失效，變成純 2–4 OP 好牌！', 6.5, 'm', CRIMSON)

    # -------- Page 11: Two Real Walkthroughs & Checklist --------
    def build_p11(self):
        self.new_page('第八章 · 實局復盤與檢核清單', '八、兩局真實關鍵回合復盤與新手檢核清單', '從 100 局真實數據中挑出的兩場教科書級終局——看懂高手的每一步連動思維。')

        y = self.section_bar(MX, 35.0, CW, '案例 A｜第 1 局（種子 20261220）：紅方 T7 從 −1 轟到 +21 VP！', RED, RED_SOFT)
        self.rect(MX, y, CW, 60.5, fill='FFFFFF', stroke=RED, lw=0.6, r=1.0)
        steps_a = [
            ('T7 AR0', '−1 → +1', '紅亮出 L33 淮海戰役（4 OP），優先權壓過藍 L46（3 OP）！空降徐州、武漢並拿下 23 徐州★（+2 VP）。'),
            ('T7 AR1', '+1', '紅方乘勝打 L31 平津戰役，攻克 13 北平★，徹底翻轉華北防線。'),
            ('T7 AR2', '+1 → +2', '教科書級操作！紅政變非停戰區 27 上海★ 成功（警戒 5→4，華東停火）；藍在停戰區反政變失敗（9 vs 11），白送紅 +1 VP！'),
            ('T7 AR3–4', '+2 → +12', '紅打 L01 東北計分 +7 VP，下一輪 AR4 投入 4 OP 衝上動員第 5 格再拿 +3 VP！'),
            ('T7 AR5–6', '+12', '紅用戰略佈局於 32 洛陽、24 蘇北永久建立戰場，把華東試算從輸 6:11 強行扳平為 7:7。'),
            ('T7 AR7', '+12 → +15', '紅打 L48 三人小組 +1 VP；隨後藍方被迫觸發紅 L34 百萬雄師，失 29 杭州★ 再送 +2 VP 並解開警戒 5。'),
            ('T7 AR8', '+15 → +21', '紅方亮出 L03 華東計分（後期），11 : 5 拿下 +6 VP → 總計 +21 VP 達標絕殺獲勝！'),
        ]
        cy = y + 5.4
        for tag, vpt, desc in steps_a:
            self.rect(MX + 3.5, cy - 3.2, 18.0, 4.9, fill=RED, r=0.8)
            self.text(MX + 12.5, cy + 0.1, tag, 6.1, 'm', WHITE, align='c')
            self.rect(MX + 23.0, cy - 3.2, 18.5, 4.9, fill=GOLD_SOFT, stroke=GOLD, lw=0.35, r=0.8)
            self.text(MX + 32.25, cy + 0.1, vpt, 6.0, 'm', CRIMSON, align='c')
            self.para(MX + 44.0, cy + 0.1, desc, CW - 48.0, 6.5, 3.5)
            cy += 8.0

        y += 64.5
        y = self.section_bar(MX, y, CW, '案例 B｜第 17 局（種子 20261236）：藍方 T6 連環政變觸發和平終局！', BLUE, BLUE_SOFT)
        self.rect(MX, y, CW, 41.5, fill='FFFFFF', stroke=BLUE, lw=0.6, r=1.0)
        steps_b = [
            ('賽況背景', '−4 → −2', 'T5 結束時藍領先 −4 VP、警戒 3。T6 頭條紅打 L33 淮海戰役追到 −2 VP，將警戒推回 4。'),
            ('T6 AR1', '−2 → −4', '藍方先砸 3 OP 衝上動員第 3 格拿 +2 VP 拉開安全墊，確保和平終局穩贏！'),
            ('T6 AR2', '警戒 4→3', '拿黃卡 M39 的 3 OP 政變非停戰區 04 長春★ 成功（華北停火）。'),
            ('T6 AR5', '警戒 3→2', '拿 L39 的 2 OP 政變非停戰區 03 長白山★ 成功（東北停火）。'),
            ('T6 AR6', '警戒 2→1', '拿 L30 的 3 OP 政變非停戰區 35 南陽★ 成功 → 立即觸發全面和平停戰，藍方領先 4 VP 獲勝！'),
        ]
        cy = y + 5.6
        for tag, vpt, desc in steps_b:
            self.rect(MX + 3.5, cy - 3.2, 18.0, 4.9, fill=BLUE, r=0.8)
            self.text(MX + 12.5, cy + 0.1, tag, 6.1, 'm', WHITE, align='c')
            self.rect(MX + 23.0, cy - 3.2, 18.5, 4.9, fill=BLUE_SOFT, stroke=BLUE, lw=0.35, r=0.8)
            self.text(MX + 32.25, cy + 0.1, vpt, 6.0, 'm', BLUE, align='c')
            self.para(MX + 44.0, cy + 0.1, desc, CW - 48.0, 6.5, 3.5)
            cy += 7.5

        y += 45.5
        y = self.section_bar(MX, y, CW, '九、新手實戰檢核清單（8 大常見失誤對照表）', NAVY)
        y = self.table(MX, y, [78, 106], ['新手常見失誤', '進階玩家正確做法（100 局數據驗證）'], [
            ['隨手拿對手 3–4 OP 強事件牌直接放點／會戰', '先看動員額度！實測 >96% 動員都用來燒敵方強事件牌，這才是動員核心價值。'],
            ['國運領先時還猛打大型會戰把警戒推回 5', '藍方領先要學會「踩煞車」，改點非停戰區 ★ 政變降警戒（失敗無懲罰）收和平勝。'],
            ['在停戰區 ★ 隨便賭 1 OP 政變（含中期打黃骰）', '停戰區 ★ 失敗送對手 +1 VP（100 局送 20 VP）！無絕對點數優勢就別亂賭。'],
            ['T4 末把點數全塞進東北黃軍格', '受降新規：東北補紅 1、關內補藍 1！紅方應改搶關內黃軍 ★ 防藍白拿控制。'],
            ['後期完全忘了破壞／修復鐵路', '紅拆 23-25 / 08-14 / 14-20 / 33-35 癱瘓藍軍遠援；藍軍要盯緊關鍵幹線搶修。'],
            ['摸到計分牌 AR1 就急著打掉', '除非優勢見頂或最後一輪，先用 1–2 手立星／移星拉大分差，AR5–AR8 再結算。'],
            ['忽略 E35 拆骰與 E36 併骰的控盤威力', 'E35 無視滿 6 拆雙骰搶控；E36 把敵多顆小骰併為 1 顆瞬間奪控！'],
            ['紅方前期落後 5–8 VP 就想投降', '紅方 100 局中有 32 次落後 ≥5 VP 大逆轉！守住東北與動員、撐進 T7 就是主場。'],
        ], row_h=6.6, fsize=6.5, aligns=['l', 'l'], highlight_cols={0: CRIMSON})

        self.rect(MX, y + 4.5, CW, 15.0, fill=IVORY, stroke=GOLD, lw=0.65, r=1.0)
        self.text(PAGE_W / 2, y + 10.6, '「先懂何時止損，再談何時決戰。」', 9.2, 's', NAVY, align='c')
        self.text(PAGE_W / 2, y + 15.8, '本手冊對應網頁版「實戰攻略」分頁  ·  原始 100 局數據：simulations/2026-12-20_R2vB2_100g_truce-coup-rail-v5-5.json', 6.3, 'r', MUTED, align='c')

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
        self.c.save()
        if self.is_sc:
            joined = ''.join(self.all_text)
            res = find_residual_trad(joined)
            print(f'[SC] residual trad chars: {res}')
        margins = {p: round(SAFE_BOTTOM - y, 1) for p, y in sorted(self.page_max_y.items())}
        print(f'Generated {self.out_path.name} ({self.out_path.stat().st_size:,} bytes, {self.page_num} pages)')
        print(f'  Bottom clearance above SAFE_BOTTOM ({SAFE_BOTTOM}mm): {margins}')


def main():
    tc_out = OUT_DIR / '中國之命運_新手實戰攻略手冊_100局進階實測.pdf'
    tc_cards = ROOT / 'destiny' / 'dist' / 'assets' / 'cards'
    GuidePDF(tc_out, is_sc=False, cards_dir=tc_cards).build()

    sc_out = OUT_DIR / '中国之命运_新手实战攻略手册_100局进阶实测_简体中文.pdf'
    sc_cards = ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'cards'
    GuidePDF(sc_out, is_sc=True, cards_dir=sc_cards).build()

    shutil.copy2(tc_out, ROOT / 'destiny' / 'dist' / 'assets' / 'guide.pdf')
    shutil.copy2(sc_out, ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'guide.pdf')
    shutil.copy2(tc_out, WORK / 'destiny' / 'dist' / 'assets' / 'guide.pdf')
    shutil.copy2(sc_out, WORK / 'destiny' / 'dist' / 'sc' / 'assets' / 'guide.pdf')
    shutil.copy2(tc_out, DOCS_PDF / tc_out.name)
    shutil.copy2(sc_out, DOCS_PDF / sc_out.name)
    print('Synced guide.pdf into dist/, sc/, root dist/, and docs/pdf/!')


if __name__ == '__main__':
    main()
