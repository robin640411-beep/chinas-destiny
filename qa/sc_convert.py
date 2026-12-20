"""Shared Traditional-to-Simplified Chinese converter for 《中国之命运：1927–1949》.

Uses OpenCC (t2s) plus a curated, conservative post-processing glossary for
UI, tabletop wargame, and historical terminology.
"""
from __future__ import annotations

import re
from opencc import OpenCC

_CC = OpenCC('t2s')

# Curated phrase replacements applied AFTER OpenCC('t2s')
# Only unambiguous mainland Simplified Chinese UI/game conventions.
GLOSSARY: list[tuple[str, str]] = [
    # Computing & Web UI terms
    ('视窗', '窗口'),
    ('滑鼠', '鼠标'),
    ('网路', '网络'),
    ('资料夹', '文件夹'),
    ('预设', '默认'),
    ('连结', '链接'),
    ('资讯', '信息'),
    ('讯息', '消息'),
    ('点选', '点击'),
    ('新分页', '新标签页'),
    ('分页', '标签页'),
    ('档案', '文件'),
    ('汇出', '导出'),
    ('汇入', '导入'),
    ('储存', '保存'),
    ('载入', '加载'),
    ('重新整理', '刷新'),
    ('卷动', '滚动'),
    ('剪贴簿', '剪贴板'),
    ('萤幕', '屏幕'),
    ('装置', '设备'),
    ('软体', '软件'),
    ('硬体', '硬件'),
    ('程式码', '代码'),
    ('相容性', '兼容性'),
    ('相容', '兼容'),
    ('非同步', '异步'),
    ('字型', '字体'),
    ('图档', '图片'),
    ('压缩包', '压缩包'),
    ('搜寻', '搜索'),
    ('复核', '复核'),
    ('覆核', '复核'),
    # Consistent historical / game wording
    ('战略佈局', '战略布局'),
    ('佈局', '布局'),
    ('计画', '计划'),
    ('计划书', '计划书'),
    ('透过', '通过'),
    ('紀錄', '记录'),
    ('纪录', '记录'),
    ('台儿庄', '台儿庄'),
    ('台湾', '台湾'),
    ('古宁头', '古宁头'),
    ('辽沈', '辽沈'),
    ('渡江', '渡江'),
    # Context-safe 著->着 and 藉->借 fixes (OpenCC t2s leaves 著 ambiguous)
    ('接著', '接着'),
    ('随著', '随着'),
    ('标志著', '标志着'),
    ('试著', '试着'),
    ('顶著', '顶着'),
    ('背著', '背着'),
    ('凭藉', '凭借'),
    ('仍藉', '仍借'),
    ('藉此', '借此'),
    ('藉机', '借机'),
    ('藉着', '借着'),
    ('藉著', '借着'),
    ('藉口', '借口'),
    ('「', '“'),
    ('」', '”'),
    ('『', '‘'),
    ('』', '’'),
    # Glyph safety for ReportLab SC fonts
    ('・', '·'),
    ('⇒', '→'),
]

# Protect code/identifiers when converting JS/HTML/CSS files if needed
def to_sc(text: str, convert_quotes: bool = False) -> str:
    if not text:
        return text
    out = _CC.convert(text)
    for src, dst in GLOSSARY:
        if not convert_quotes and src in ('「', '」', '『', '』'):
            continue
        if src in out:
            out = out.replace(src, dst)
    # Fix rare OpenCC t2s edge cases in Modern Chinese
    out = out.replace('後', '后')
    out = out.replace('臺', '台')
    out = out.replace('裏', '里')
    out = out.replace('併', '并')
    out = out.replace('覆', '复') if False else out  # keep 覆盖/答复/反复 via OpenCC
    # Normalize 1-character historical name edge cases
    out = re.sub(r'周公(?!恩)', '周公', out)
    return out


# Characters that have strictly different Simplified forms and should NEVER remain
# in a converted Simplified Chinese document (excluding dual-purpose / variant chars).
_AMBIGUOUS = set(
    '乾干後后發发臺台著着覆复併并隻只製制麵面餘余裏里係系歷历摺折鬆松闆板'
    '準准穀谷鬥斗範范矇蒙夥伙託托劃划衝冲醜丑雲云鞦秋錶表鐘钟術术佈布'
    '嚮向佔占剋克獲获匯汇蘇苏週周於于借藉捨舍升昇采採鬱郁禦御曆历'
    '範范藉借游遊沈瀋徵征醜丑鬆松夥伙髮发'
)

def find_residual_trad(text: str) -> list[tuple[str, int]]:
    """Return list of (char, count) that OpenCC('t2s') would still change."""
    counts: dict[str, int] = {}
    for ch in text:
        if '\u4e00' <= ch <= '\u9fff':
            conv = _CC.convert(ch)
            if conv != ch and ch not in _AMBIGUOUS:
                counts[ch] = counts.get(ch, 0) + 1
    return sorted(counts.items(), key=lambda x: -x[1])


if __name__ == '__main__':
    sample = '戰略佈局版：點擊新分頁查看原始版圖，滑鼠移過可檢視資訊與紀錄。覆核計畫完成！'
    res = to_sc(sample)
    print('OUT:', res)
    print('RESIDUAL:', find_residual_trad(res))
