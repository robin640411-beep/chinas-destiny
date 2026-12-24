"""Render all 128 Simplified Chinese card faces + card back (00.webp) to destiny/dist/sc/assets/cards/.

Sources:
- Full-resolution historical artwork: 全套120張正式卡牌_300DPI/歷史原圖庫/*.jpg
- Clean background map for scoring cards: destiny/dist/assets/map.jpg
- Card metadata: destiny/dist/cards.js
- Base 120 card texts: 中國之命運_卡牌設計總表.md (synced Dec 20, 2026)
- Latest balanced card overrides (L08, L11, L32, L34, E01-E04, L01-L04, C00) & 8 expansion cards (E37-E38, M39-M41, L46-L48)
"""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

from sc_convert import find_residual_trad, to_sc

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT.parent
_ART_CANDS = [
    ROOT / '全套120張正式卡牌_300DPI' / '歷史原圖庫',
    WORK / '01_中國之命運_實體與發行' / '02_正式卡牌_128張_300DPI' / '歷史原圖庫',
]
ART_DIR = next((p for p in _ART_CANDS if p.exists()), _ART_CANDS[0])
MAP_JPG = ROOT / 'destiny' / 'dist' / 'assets' / 'map.jpg'
CARDS_JS = ROOT / 'destiny' / 'dist' / 'cards.js'
_MD_CANDS = [
    ROOT / '中國之命運_卡牌設計總表.md',
    WORK / '01_中國之命運_實體與發行' / '05_設計文件與原始素材' / '設計規劃' / '中國之命運_卡牌設計總表.md',
]
DESIGN_MD = next((p for p in _MD_CANDS if p.exists()), _MD_CANDS[0])
OUT_DIR = ROOT / 'destiny' / 'dist' / 'sc' / 'assets' / 'cards'
OUT_DIR.mkdir(parents=True, exist_ok=True)

# 2x supersampling for crisp anti-aliased text & borders -> final 600x835 RGB WebP
SS = 2
W, H = 600 * SS, 835 * SS

FONT_HEI_M = '/System/Library/Fonts/STHeiti Medium.ttc'
FONT_HEI_L = '/System/Library/Fonts/STHeiti Light.ttc'
FONT_SONG = '/System/Library/Fonts/Supplemental/Songti.ttc'

def f_hei_m(sz: int): return ImageFont.truetype(FONT_HEI_M, sz, index=1)
def f_hei_l(sz: int): return ImageFont.truetype(FONT_HEI_L, sz, index=1)
def f_song_b(sz: int): return ImageFont.truetype(FONT_SONG, sz, index=1)
def f_song_r(sz: int): return ImageFont.truetype(FONT_SONG, sz, index=6)

# Exact card palette matching Traditional Chinese original WebPs
PALETTES = {
    'B': dict(frame='#0A2A52', banner='#0D3F7A', ribbon='#14559E', ribbon_hi='#3B82D6',
              star='#5BA8F5', star_dk='#0C3F7A', id_bg='#0D3F7A', accent='#9B1E24', era_bg='#35241D'),
    'R': dict(frame='#5E0F12', banner='#8B1A1E', ribbon='#B52227', ribbon_hi='#E04F54',
              star='#F06A6A', star_dk='#7D1215', id_bg='#8B1A1E', accent='#8B1A1E', era_bg='#2E1818'),
    'Y': dict(frame='#5C4308', banner='#8A640E', ribbon='#B08314', ribbon_hi='#D6AC40',
              star='#F3CF65', star_dk='#6B4B05', id_bg='#8A640E', accent='#7A1C1C', era_bg='#3B2D12'),
    'W': dict(frame='#2F3B47', banner='#455463', ribbon='#576878', ribbon_hi='#8395A7',
              star='#D8DEE6', star_dk='#44515E', id_bg='#455463', accent='#7A1C1C', era_bg='#2C2422'),
    'S': dict(frame='#183133', banner='#4B2D73', ribbon='#5C378A', ribbon_hi='#8D66BF',
              star='#D8DEE6', star_dk='#475569', id_bg='#4B2D73', accent='#8B1A1E', era_bg='#4A4336'),
    'D': dict(frame='#0D2E54', banner='#8B1A1E', ribbon='#B52227', ribbon_hi='#14559E',
              star='#F06A6A', star_dk='#5BA8F5', id_bg='#2B231E', accent='#8B1A1E', era_bg='#2B231E'),
}

ERA_LABEL = {
    'C': '常驻传递',
    'E': '内战前期',
    'M': '全面抗战',
    'L': '国共决战',
}

SCORE_ZONE = {
    'E01': ('东北', '3', '7', '9', (0.72, 0.0, 1.0, 0.36), False),
    'E02': ('华北', '3', '6', '8', (0.28, 0.16, 0.72, 0.52), False),
    'E03': ('华东', '3', '7', '10', (0.48, 0.42, 0.88, 0.86), False),
    'E04': ('华中', '2', '6', '8', (0.24, 0.48, 0.68, 0.88), False),
    'L01': ('东北', '3', '7', '9', (0.72, 0.0, 1.0, 0.36), False),
    'L02': ('华北', '3', '6', '8', (0.28, 0.16, 0.72, 0.52), False),
    'L03': ('华东', '3', '7', '立即获胜', (0.48, 0.42, 0.88, 0.86), True),
    'L04': ('华中', '2', '6', '8', (0.24, 0.48, 0.68, 0.88), False),
}

# Exact concise overrides matching the latest balanced card faces (Simplified Chinese)
CARD_OVERRIDES: dict[str, tuple[str, str]] = {
    'C00': (
        '美苏外交牌',
        '__RED__开局由红方持有（不计入手牌上限，不可作头条）。\n'
        '① 折冲大国外交（4 点）：仅于美、苏外交格放置／增加影响力（亲善大国每点 1 Ops；对手大国或敌控每点 2 Ops），或发动【政变】。\n'
        '② 强权外援总攻（4～6 点）：于中国版图执行常规行动；每控制 1 个外交格额外 +1 点。\n'
        '__ITAL__打出结算后背面朝上传给对手，回合末翻正。'
    ),
    'E05': (
        '四一二清党*',
        '__RED__零点牌：用点数可发动同格无支援战斗或 0 点政变。\n'
        '蓝方选择最多 3 个已有蓝骰的地点，在每处各直接移除 1 点红骰。\n'
        '使【大局警戒轨】上升 +1 格（最高至 5）。'
    ),
    'L08': (
        '中美商约与物资接收*',
        '在【美国外交格】增加 1 点蓝骰，并于最多 2 个带 [美] 标记且非红方控制的地点各增加 1 点蓝骰。\n'
        '若蓝方同时控制【美国外交格】与 南京，获得 +1 VP。'
    ),
    'M31': (
        '抗日民族统一战线*',
        '__RED__取消“五次围剿”与“塘沽协定”；\n__RED__此事件被“皖南事变”取消，或后期移出。\n'
        '发动方于已有己骰地点分配 +2 点并获 +1 VP；\n对手于已有己骰地点 +1 点。\n'
        '持续效果：任一方每回合首次对对手（红／蓝骰）\n发动会战、政变或 E05／E12 事件时，先扣 1 VP。'
    ),
    'M37': (
        '地方实力派抗战起义',
        '选 1 个有白骰或邻近日军且有空槽之地点择一：\n'
        '① 该处白骰 +2 点，并指挥其对相邻黄骰发动免费会战（掷骰 +2，可带 1 格相邻己军协攻）；获胜得 +1 战功、+1 VP 并于会战格放 1 点己方影响力（3:1 黄转白）。\n'
        '② 红方限定：若该格已有红白同格，立即对白骰免费发动 2 OP 安全政变（失败免撤骰）。'
    ),
    'L11': (
        '古宁头与登步岛大捷*',
        '于上海、杭州／浙东、台湾自由分配 3 点蓝骰，\n并可于其中 1 处增援地点执行 1 次拆骰。\n'
        '持续效果：任何对台湾发动的跨海【联合会战】\n攻方掷骰 −3；红方对台湾【政变】掷骰 −2。'
    ),
    'L32': (
        '辽沈战役·关门打狗*',
        '先于东北分配加 2 点红骰，再对 锦州 或 沈阳 免费发动 4 点规格【联合会战】（掷骰 +2）。\n'
        '结算后若红方控制 锦州，红方 +2 VP，且东北其余各地蓝骰各减 2 点。'
    ),
    'L34': (
        '百万雄师过大江*',
        '__RED__立即取消并摧毁场上的“长江舰队与江阴防线”。\n'
        '加 2 点红骰并对 南京、上海、武汉 或 杭州 免费发动 4 点规格会战（掷骰 +2，获胜 +2 VP）。\n'
        '持续效果：红方控制 南京 期间，蓝方所有牌 −1 Ops（最低降至 1，0 点维持 0）。'
    ),
    # 8 Expansion cards (exact verbatim from latest WebPs, converted to Simplified Chinese)
    'E37': (
        '黄金十年·粤汉通车*',
        '选择 1 个有蓝骰的铁路一般格增加 2 点蓝骰。\n'
        '若该战区有非铁路地点带有 ★，可无视移出地有无蓝骰，将其中 1 处的 ★ 直接移至该铁路格；若无，直接将该铁路格设为 ★ 战场。'
    ),
    'E38': (
        '农村包围城市*',
        '在 1 个有红骰或相邻的非铁路一般格（台湾除外）加 2 点红骰（达 3 点且有空槽可拆为 2 颗）。\n'
        '随后择一：① 将任意 1 个有红骰的铁路 ★ 移至该格；② 若红方在该战区控制 ≥2 个非铁路格，移除该区 1 个铁路地点的 ★。'
    ),
    'M39': (
        '日军进驻上海租界*',
        '__RED__若上海已有 ★ 战场标记，直接忽略此事件。\n'
        '将上海设为 ★ 战场：\n'
        '• 若有空槽，直接放入 1 颗 3 点黄骰；\n'
        '• 若已有黄骰并与红、蓝共处，各掷 1d10：平手无事；输家移除上海该骰并放入 3 点黄骰。\n'
        '__ITAL__（其余满三槽情况由未出牌方移除 1 颗非黄骰放入。）'
    ),
    'M40': (
        '浙赣会战·毁城拆轨*',
        '由未出牌对手选华东或华中 1 个有黄骰（或与黄骰相邻）的实体 ★：移除该处 ★，并移除该格最多 2 点非黄色骰、增加 2 点黄骰。\n'
        '__ITAL__若该战区剩余实体 ★ ≤2 格，本回合双方禁于该区立星或移入 ★。'
    ),
    'M41': (
        '关东军特别大演习*',
        '由未出牌对手在东北 1 个有黄骰格加 2 点黄骰，并可将场上 1 个有黄骰的实体 ★ 直接转移至另 1 个有黄骰的一般格（可同区或跨区）。\n'
        '__ITAL__结算后若黄骰控制的实体 ★ 达 ≥3 处，打出此牌者 −1 VP。'
    ),
    'L46': (
        '重点进攻与清剿*',
        '__RED__此事件在“孟良崮战役”或“淮海战役”发动时取消。\n'
        '选 1 个有蓝骰的中国地点：若为一般格，免费设为 ★ 战场；若已是 ★ 则加 2 点蓝骰。随后在任一蓝方控制的 ★ 战场移除 1 点红骰。\n'
        '持续效果：凡由蓝方控制的实体 ★，红方即使同格有骰，亦不得移除该 ★ 或将其作为战略转移起点。'
    ),
    'L47': (
        '十大军事原则*',
        '__RED__若蓝方同时控制延安与太行·西柏坡，此牌取消。\n'
        '红方立即免费执行 1 次【战略转移】（两端须有红骰，可同区或跨区），并在移入的新 ★ 加 1 点红骰。\n'
        '持续效果：① 红方以点数执行战略转移降为 3 OP；② 红方于转移 ★ 当回合攻打该移入地时掷骰 +1。'
    ),
    'L48': (
        '三人小组与军调部*',
        '指定 1 个战区（无须有己方骰），择一执行：\n'
        '① 调处撤星：移除该区最多 2 个“红蓝同格对峙或无人控制”的实体 ★；若有移除则得 1 VP。\n'
        '② 重启焦点：若该区实体 ★ ≤2 格（含零战场），在该区 1 个有己方骰的一般格建立 ★ 并加 1 点。'
    ),
}

def clean_md_effect(raw: str) -> str:
    """Clean Markdown table effect text into crisp, readable card face prose."""
    t = raw
    t = t.replace('<br>', '\n')
    # Strip design-only meta notes like 【致敬原版...】
    t = re.sub(r'\*?【致敬原版[^】]*】\*?', '', t)
    t = re.sub(r'\*\(註：[^)]*\)\*', '', t)
    t = re.sub(r'\*\(注：[^)]*\)\*', '', t)
    # Remove markdown formatting
    t = t.replace('**', '').replace('`', '').replace('*', '')
    # Remove numeric site IDs before city names (e.g. "26 南京★" -> "南京")
    t = re.sub(r'\b\d{2}\s+([\u4e00-\u9fff])', r'\1', t)
    # Strip trailing fixed-star markers attached directly to place names
    t = re.sub(r'([\u4e00-\u9fff／·])★', r'\1', t)
    # Keep "★ 戰場" / "★ 格" / "實體 ★" intact; normalize spaces
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\n +', '\n', t)
    t = re.sub(r'\n{2,}', '\n', t)
    t = t.strip()
    # Fix minor awkward punctuation from stripping
    t = t.replace('  ', ' ')
    t = to_sc(t, convert_quotes=True)
    # Replace single-space noise
    t = re.sub(r'([，。；：、！？]) +', r'\1', t)
    # Convert leading bracketed sub-notes to red-italic highlight marker if concise
    lines = []
    for ln in t.split('\n'):
        ln = ln.strip()
        if not ln:
            continue
        if ln.startswith('（') and ln.endswith('）') and len(ln) <= 44:
            ln = '__ITAL__' + ln
        lines.append(ln)
    return '\n'.join(lines)


def parse_all_cards() -> dict[str, dict]:
    cards_js = json.loads(re.search(r'const CARDS = (\{.*\});', CARDS_JS.read_text(encoding='utf-8'), re.S).group(1))
    md_text = DESIGN_MD.read_text(encoding='utf-8')
    md_effects: dict[str, str] = {}
    for raw in md_text.splitlines():
        if not re.match(r'^\| \*\*[CEML]\d\d\*\*', raw):
            continue
        parts = [p.strip() for p in raw.split('|')[1:-1]]
        cid = re.search(r'[CEML]\d\d', parts[0]).group(0)
        md_effects[cid] = parts[-1]

    result = {}
    for cid, meta in cards_js.items():
        name_sc = to_sc(meta['name'].replace('_', '·'))
        if meta['once'] and meta['col'] not in ('D', 'S'):
            display_title = name_sc + '*'
        elif meta['col'] == 'S':
            display_title = name_sc + ' *'
        else:
            display_title = name_sc
        if cid in CARD_OVERRIDES:
            display_title, body = CARD_OVERRIDES[cid]
        elif cid in SCORE_ZONE:
            display_title = name_sc + ' *'
            body = ''
        else:
            body = clean_md_effect(md_effects[cid])
        result[cid] = {
            'id': cid,
            'title': display_title,
            'body': body,
            'ops': meta['ops'],
            'col': meta['col'],
            'once': meta['once'],
            'stay': meta['stay'],
        }
    assert len(result) == 128, len(result)
    return result


def draw_star(draw: ImageDraw.ImageDraw, cx: float, cy: float, r_out: float, fill: str, stroke: str = '#FFFFFF', lw: int = 3):
    r_in = r_out * 0.40
    pts = []
    for k in range(10):
        ang = -math.pi / 2 + k * math.pi / 5
        r = r_out if k % 2 == 0 else r_in
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    draw.polygon(pts, fill=fill)
    if stroke:
        draw.line(pts + [pts[0]], fill=stroke, width=lw, joint='curve')


def octagon(x1, y1, x2, y2, cut):
    return [
        (x1 + cut, y1), (x2 - cut, y1),
        (x2, y1 + cut), (x2, y2 - cut),
        (x2 - cut, y2), (x1 + cut, y2),
        (x1, y2 - cut), (x1, y1 + cut),
    ]


def wrap_line(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    tokens = re.findall(r'[0-9a-zA-Z±≥≤＋+−×/·\-～]+(?:[.:/～\-][0-9a-zA-Z]+)*|.', text)
    no_start = set('），。、；！）》」】〉？：’”）]')
    no_end = set('（《「【〈〔‘“([')
    lines: list[str] = []
    cur: list[str] = []
    for tok in tokens:
        cand = ''.join(cur) + tok
        w = draw.textlength(cand, font=font)
        if cur and w > max_w:
            if tok == ' ':
                lines.append(''.join(cur).rstrip())
                cur = []
                continue
            tail: list[str] = []
            while len(cur) > 1 and (cur[-1] in no_end or tok in no_start):
                if cur[-1] not in no_end and tok in no_start:
                    tail.insert(0, cur.pop())
                    # Pull one extra char if we just moved punctuation alone
                    if len(cur) > 1 and all(c in no_start for c in tail):
                        tail.insert(0, cur.pop())
                    break
                tail.insert(0, cur.pop())
                if tail[0] in no_end:
                    break
            while cur and cur[-1] == ' ':
                cur.pop()
            lines.append(''.join(cur))
            cur = tail
        if tok == ' ' and not cur:
            continue
        cur.append(tok)
    if cur:
        lines.append(''.join(cur).rstrip())
    return lines


def load_cover_art(path: Path, target_w: int, target_h: int) -> Image.Image:
    im = Image.open(path).convert('RGB')
    sw, sh = im.size
    scale = max(target_w / sw, target_h / sh)
    nw, nh = round(sw * scale), round(sh * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = max(0, int((nh - target_h) * 0.35))
    return im.crop((left, top, left + target_w, top + target_h))


def render_ribbon(draw: ImageDraw.ImageDraw, col: str, ops: int, era_text: str):
    pal = PALETTES[col]
    rx1, rx2 = 44 * SS, 108 * SS
    top_y, bot_y, notch = 0, 292 * SS, 268 * SS
    if col == 'D':
        mid = (rx1 + rx2) // 2
        draw.polygon([(rx1, top_y), (mid, top_y), (mid, notch), (rx1, bot_y)], fill=pal['ribbon'])
        draw.polygon([(mid, top_y), (rx2, top_y), (rx2, bot_y), (mid, notch)], fill=pal['ribbon_hi'])
        draw.line([(rx1 + 3 * SS, top_y), (rx1 + 3 * SS, bot_y - 3 * SS)], fill='#ECCA78', width=2 * SS)
        draw.line([(rx2 - 3 * SS, top_y), (rx2 - 3 * SS, bot_y - 3 * SS)], fill='#ECCA78', width=2 * SS)
        draw_star(draw, rx1 + 22 * SS, 42 * SS, 18 * SS, '#E83A3A', '#FFFFFF', 2 * SS)
        draw_star(draw, rx2 - 22 * SS, 42 * SS, 18 * SS, '#4A9AF5', '#FFFFFF', 2 * SS)
        op_txt = '4–6'
        op_f = f_song_b(26 * SS)
    else:
        draw.polygon([(rx1, top_y), (rx2, top_y), (rx2, bot_y), ((rx1 + rx2) // 2, notch), (rx1, bot_y)], fill=pal['ribbon'])
        draw.line([(rx1 + 4 * SS, top_y), (rx1 + 4 * SS, bot_y - 4 * SS)], fill='#F3DFAA', width=2 * SS)
        draw.line([(rx2 - 4 * SS, top_y), (rx2 - 4 * SS, bot_y - 4 * SS)], fill='#F3DFAA', width=2 * SS)
        draw_star(draw, (rx1 + rx2) / 2, 46 * SS, 23 * SS, pal['star'], '#FFFFFF', 2 * SS)
        op_txt = '计分' if col == 'S' else str(ops)
        op_f = f_hei_m(20 * SS) if col == 'S' else f_song_b(38 * SS)

    cx = (rx1 + rx2) / 2
    draw.text((cx, 99 * SS), op_txt, font=op_f, fill='#FFFFFF', anchor='mm')

    # Vertical era pill
    px1, py1, px2, py2 = rx1 + 12 * SS, 128 * SS, rx2 - 12 * SS, 250 * SS
    draw.rounded_rectangle([px1, py1, px2, py2], radius=6 * SS, fill=pal['era_bg'], outline='#ECCA78', width=2 * SS)
    ef = f_hei_m(18 * SS) if col != 'S' else f_hei_m(18 * SS)
    ecolor = '#FFF5DC' if col != 'S' else '#2B2418'
    if col == 'S':
        draw.rounded_rectangle([px1, py1, px2, py2], radius=6 * SS, fill='#D5CCBA', outline='#ECCA78', width=2 * SS)
    for idx, ch in enumerate(era_text):
        cy = py1 + 20 * SS + idx * 27 * SS
        draw.text((cx, cy), ch, font=ef, fill=ecolor, anchor='mm')


def render_regular_card(card: dict):
    cid = card['id']
    col = card['col']
    pal = PALETTES[col]
    img = Image.new('RGB', (W, H), pal['frame'])
    draw = ImageDraw.Draw(img)

    # Top artwork (exact aspect strip)
    art_h = 415 * SS
    art = load_cover_art(ART_DIR / f'{cid}.jpg', W, art_h)
    img.paste(art, (0, 0))

    # Parchment body card box with cream inner border
    bx1, by1, bx2, by2 = 22 * SS, 405 * SS, W - 22 * SS, H - 30 * SS
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=14 * SS, fill='#FAF5E8', outline='#E8D6AE', width=3 * SS)
    # Soft drop border inside top
    draw.rounded_rectangle([bx1 + 4 * SS, by1 + 4 * SS, bx2 - 4 * SS, by2 - 4 * SS], radius=12 * SS, fill=None, outline='#E5D9BF', width=1 * SS)

    # Ribbon overlay on artwork
    render_ribbon(draw, col, card['ops'], ERA_LABEL[cid[0]])

    # Octagonal title banner
    tx1, ty1, tx2, ty2 = 58 * SS, 368 * SS, W - 58 * SS, 434 * SS
    if col == 'D':
        mid = W // 2
        draw.polygon([(tx1 + 14 * SS, ty1), (mid, ty1), (mid, ty2), (tx1 + 14 * SS, ty2), (tx1, ty2 - 14 * SS), (tx1, ty1 + 14 * SS)], fill='#8B1A1E')
        draw.polygon([(mid, ty1), (tx2 - 14 * SS, ty1), (tx2, ty1 + 14 * SS), (tx2, ty2 - 14 * SS), (tx2 - 14 * SS, ty2), (mid, ty2)], fill='#0D3F7A')
        draw.polygon(octagon(tx1, ty1, tx2, ty2, 14 * SS), outline='#ECCA78', width=3 * SS)
    else:
        draw.polygon(octagon(tx1, ty1, tx2, ty2, 14 * SS), fill=pal['banner'], outline='#ECCA78', width=3 * SS)

    # Title + optional 驻场 badge
    title = card['title']
    has_stay = bool(card['stay'])
    stay_pad = 64 * SS if has_stay else 0
    max_tw = (tx2 - tx1) - 36 * SS - stay_pad
    tsz = 35
    tf = f_hei_m(tsz * SS)
    while tsz > 22 and draw.textlength(title, font=tf) > max_tw:
        tsz -= 1
        tf = f_hei_m(tsz * SS)
    title_cx = (tx1 + tx2 - stay_pad) / 2
    draw.text((title_cx, (ty1 + ty2) / 2 - 1 * SS), title, font=tf, fill='#FFF9E9', anchor='mm')
    if has_stay:
        # Gold underline accent
        tw_real = draw.textlength(title, font=tf)
        draw.line([(title_cx - tw_real / 2, ty2 - 11 * SS), (title_cx + tw_real / 2, ty2 - 11 * SS)], fill='#FFF3C4', width=3 * SS)
        sx1, sy1, sx2, sy2 = tx2 - 66 * SS, (ty1 + ty2) // 2 - 12 * SS, tx2 - 20 * SS, (ty1 + ty2) // 2 + 12 * SS
        draw.rounded_rectangle([sx1, sy1, sx2, sy2], radius=5 * SS, fill='#ECCA78')
        draw.text(((sx1 + sx2) / 2, (sy1 + sy2) / 2), '驻场', font=f_hei_m(15 * SS), fill='#1C1A16', anchor='mm')

    # Body text auto-fit cleanly inside parchment box
    px_left, px_right = bx1 + 24 * SS, bx2 - 24 * SS
    max_bw = px_right - px_left
    area_top = ty2 + 22 * SS
    area_bot = by2 - 42 * SS
    max_bh = area_bot - area_top

    raw_paras = [p for p in card['body'].split('\n') if p.strip()]
    bsz = 22
    lh_ratio = 1.48
    gap_ratio = 0.55

    while bsz >= 13:
        fm_reg = f_hei_m(bsz * SS)
        fm_it = f_hei_l(bsz * SS)
        total_h = 0
        layout = []
        for idx, para in enumerate(raw_paras):
            mode = 'normal'
            txt = para
            if para.startswith('__RED__'):
                mode = 'red'
                txt = para[7:]
            elif para.startswith('__ITAL__'):
                mode = 'ital'
                txt = para[8:]
            fnt = fm_it if mode == 'ital' else fm_reg
            lns = wrap_line(draw, txt, fnt, max_bw)
            lh = round(bsz * SS * lh_ratio)
            gap = round(bsz * SS * gap_ratio) if idx < len(raw_paras) - 1 else 0
            layout.append((mode, lns, fnt, lh, gap))
            total_h += len(lns) * lh + gap
        if total_h <= max_bh:
            break
        bsz -= 1

    # Vertically center block inside parchment area
    cur_y = area_top + max(0, (max_bh - total_h) // 2)
    for mode, lns, fnt, lh, gap in layout:
        fill = pal['accent'] if mode in ('red', 'ital') else '#1F1C18'
        for ln in lns:
            draw.text((W / 2, cur_y + lh // 2), ln, font=fnt, fill=fill, anchor='mm')
            cur_y += lh
        cur_y += gap

    # Bottom ID pill
    id_w, id_h = 84 * SS, 28 * SS
    ix1, iy1 = (W - id_w) // 2, by2 - id_h // 2 - 4 * SS
    draw.rounded_rectangle([ix1, iy1, ix1 + id_w, iy1 + id_h], radius=8 * SS, fill=pal['id_bg'], outline='#ECCA78', width=2 * SS)
    draw.text((W / 2, iy1 + id_h / 2), cid, font=f_song_b(16 * SS), fill='#FFF9E9', anchor='mm')

    out = img.resize((600, 835), Image.Resampling.LANCZOS)
    out.save(OUT_DIR / f'{cid}.webp', 'WEBP', quality=90, method=4)


def render_scoring_card(card: dict):
    cid = card['id']
    zname, s_pres, s_dom, s_full, crop_box, is_late_east = SCORE_ZONE[cid]
    pal = PALETTES['S']
    img = Image.new('RGB', (W, H), pal['frame'])
    draw = ImageDraw.Draw(img)

    # Cropped map top
    mp = Image.open(MAP_JPG).convert('RGB')
    mw, mh = mp.size
    cx1, cy1, cx2, cy2 = int(mw * crop_box[0]), int(mh * crop_box[1]), int(mw * crop_box[2]), int(mh * crop_box[3])
    crop = mp.crop((cx1, cy1, cx2, cy2)).resize((W, 415 * SS), Image.Resampling.LANCZOS)
    crop = ImageEnhance.Color(crop).enhance(1.12)
    img.paste(crop, (0, 0))

    # Red "不可保留在手中" banner
    draw.rectangle([0, 32 * SS, W, 86 * SS], fill='#9C1E1E')
    draw.text((W * 0.56, 59 * SS), '不可保留在手中', font=f_hei_m(22 * SS), fill='#FFF9E9', anchor='mm')

    # Ribbon
    render_ribbon(draw, 'S', -1, ERA_LABEL[cid[0]])

    # Parchment box
    bx1, by1, bx2, by2 = 22 * SS, 405 * SS, W - 22 * SS, H - 30 * SS
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=14 * SS, fill='#FAF5E8', outline='#E8D6AE', width=3 * SS)

    # Octagonal title
    tx1, ty1, tx2, ty2 = 58 * SS, 368 * SS, W - 58 * SS, 434 * SS
    draw.polygon(octagon(tx1, ty1, tx2, ty2, 14 * SS), fill=pal['banner'], outline='#ECCA78', width=3 * SS)
    draw.text((W / 2, (ty1 + ty2) / 2 - 1 * SS), card['title'], font=f_hei_m(34 * SS), fill='#FFF9E9', anchor='mm')

    # Score table rows (no hardcoded battlefield names — dynamic battlefields!)
    draw.text((W / 2, 462 * SS), '红蓝双方同时结算净差额：', font=f_hei_m(20 * SS), fill='#231F1B', anchor='mm')
    rows = [('在场', s_pres, '#4B2D73'), ('支配', s_dom, '#4B2D73'), ('全面控制', s_full, '#9C1E1E' if is_late_east else '#4B2D73')]
    ry = 486 * SS
    for lbl, val, vbg in rows:
        draw.rounded_rectangle([156 * SS, ry, 362 * SS, ry + 42 * SS], radius=5 * SS, fill='#1D2430')
        draw.text((259 * SS, ry + 21 * SS), lbl, font=f_hei_m(22 * SS), fill='#FFF9E9', anchor='mm')
        draw.rounded_rectangle([368 * SS, ry, 462 * SS, ry + 42 * SS], radius=5 * SS, fill=vbg)
        val_f = f_hei_m(18 * SS) if len(val) > 2 else f_song_b(25 * SS)
        draw.text((415 * SS, ry + 21 * SS), val, font=val_f, fill='#FFF9E9', anchor='mm')
        ry += 49 * SS

    # Dynamic battlefield +1 VP strip
    draw.rounded_rectangle([42 * SS, 648 * SS, W - 42 * SS, 700 * SS], radius=8 * SS, fill='#FFFFFF', outline='#DFD6C2', width=2 * SS)
    draw.text((W / 2, 674 * SS), f'+1 VP：每控制{zname}战区 1 个战场格（★）。', font=f_hei_m(19 * SS), fill='#1F1C18', anchor='mm')

    # Bottom note strip
    draw.rounded_rectangle([42 * SS, 714 * SS, W - 42 * SS, 768 * SS], radius=8 * SS, fill='#FFFFFF', outline='#DFD6C2', width=2 * SS)
    if cid == 'E03':
        draw.text((W / 2, 732 * SS), '前期全面控制得 10 VP；', font=f_hei_l(16 * SS), fill='#9B1E24', anchor='mm')
        draw.text((W / 2, 752 * SS), '后期版达成全面控制立即获胜。', font=f_hei_m(16 * SS), fill='#9B1E24', anchor='mm')
    elif cid == 'L03':
        draw.text((W / 2, 741 * SS), '达成“全面控制”者直接赢得整场游戏胜利！', font=f_hei_m(17 * SS), fill='#9B1E24', anchor='mm')
    else:
        draw.text((W / 2, 741 * SS), '作为事件结算后移出游戏（回合末留手立即战败）。', font=f_hei_l(16 * SS), fill='#9B1E24', anchor='mm')

    # ID pill
    id_w, id_h = 84 * SS, 28 * SS
    ix1, iy1 = (W - id_w) // 2, by2 - id_h // 2 - 4 * SS
    draw.rounded_rectangle([ix1, iy1, ix1 + id_w, iy1 + id_h], radius=8 * SS, fill=pal['id_bg'], outline='#ECCA78', width=2 * SS)
    draw.text((W / 2, iy1 + id_h / 2), cid, font=f_song_b(16 * SS), fill='#FFF9E9', anchor='mm')

    img.resize((600, 835), Image.Resampling.LANCZOS).save(OUT_DIR / f'{cid}.webp', 'WEBP', quality=90, method=4)


def render_card_back():
    # Base darkened vintage map matching original 00.webp
    mp = Image.open(MAP_JPG).convert('RGB').resize((W, H), Image.Resampling.LANCZOS)
    mp = ImageEnhance.Brightness(mp).enhance(0.28)
    mp = ImageEnhance.Color(mp).enhance(0.55)
    img = mp.copy()
    draw = ImageDraw.Draw(img)

    # Double gold frame
    draw.rectangle([28 * SS, 28 * SS, W - 28 * SS, H - 28 * SS], outline='#D6B46C', width=3 * SS)
    draw.rectangle([38 * SS, 38 * SS, W - 38 * SS, H - 38 * SS], outline='#A8894A', width=2 * SS)

    # 4 corner stars matching original
    draw_star(draw, 68 * SS, 74 * SS, 24 * SS, '#4A9AF5', '#FFFFFF', 2 * SS)
    draw_star(draw, W - 68 * SS, 74 * SS, 24 * SS, '#D9433E', '#FFFFFF', 2 * SS)
    draw_star(draw, 68 * SS, H - 74 * SS, 24 * SS, '#E5B742', '#FFFFFF', 2 * SS)
    draw_star(draw, W - 68 * SS, H - 74 * SS, 24 * SS, '#DCE3EA', '#FFFFFF', 2 * SS)

    # Center compass rings
    cx, cy = W / 2, H / 2
    draw.ellipse([cx - 170 * SS, cy - 170 * SS, cx + 170 * SS, cy + 170 * SS], outline='#B89756', width=2 * SS)
    draw.ellipse([cx - 150 * SS, cy - 150 * SS, cx + 150 * SS, cy + 150 * SS], outline='#8D7340', width=1 * SS)

    # Dark navy octagonal center plaque
    px1, py1, px2, py2 = 90 * SS, cy - 72 * SS, W - 90 * SS, cy + 72 * SS
    draw.polygon(octagon(px1, py1, px2, py2, 16 * SS), fill='#101B2B', outline='#ECCA78', width=3 * SS)
    draw.polygon(octagon(px1 + 8 * SS, py1 + 8 * SS, px2 - 8 * SS, py2 - 8 * SS, 12 * SS), outline='#9B7D44', width=1 * SS)

    draw.text((cx, cy - 18 * SS), '中国之命运', font=f_song_b(58 * SS), fill='#F5E2B2', anchor='mm')
    draw.line([(cx - 140 * SS, cy + 20 * SS), (cx + 140 * SS, cy + 20 * SS)], fill='#B89756', width=2 * SS)
    draw.text((cx, cy + 44 * SS), '1927  —  1949', font=f_song_b(20 * SS), fill='#E8D39E', anchor='mm')

    # Bottom motto
    draw.text((cx, H - 74 * SS), '山河竞逐 · 天命谁属', font=f_song_r(22 * SS), fill='#DFCCA0', anchor='mm')

    img.resize((600, 835), Image.Resampling.LANCZOS).save(OUT_DIR / '00.webp', 'WEBP', quality=90, method=4)


def main():
    cards = parse_all_cards()
    residual_hits = []
    for cid, c in cards.items():
        r = find_residual_trad(c['title'] + c['body'])
        if r:
            residual_hits.append((cid, r))
    print(f'Parsed {len(cards)} cards; residual trad check hits: {len(residual_hits)}')
    for h in residual_hits[:10]:
        print('  RESIDUAL:', h)

    render_card_back()
    for cid in sorted(cards):
        c = cards[cid]
        if c['col'] == 'S':
            render_scoring_card(c)
        else:
            render_regular_card(c)
    total_files = len(list(OUT_DIR.glob('*.webp')))
    total_bytes = sum(p.stat().st_size for p in OUT_DIR.glob('*.webp'))
    print(f'DONE: {total_files} card WebPs in {OUT_DIR} ({total_bytes / 1024 / 1024:.2f} MB)')


if __name__ == '__main__':
    main()
