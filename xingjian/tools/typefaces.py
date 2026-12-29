"""Optional display font regeneration, using fonttools[woff].
Run from the root with paths to Google Fonts MaShanZheng-Regular.ttf and
ZCOOLXiaoWei-Regular.ttf. No font processing is required for normal builds.
"""
import argparse
from pathlib import Path
import re
from fontTools import subset
from fontTools.ttLib import TTFont

def emit(file, characters, dest):
    font = TTFont(file)
    selected = set(map(ord, characters)) & set(font.getBestCmap())
    opts = subset.Options()
    opts.hinting = False
    opts.layout_features = []
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    keep = subset.Subsetter(options=opts)
    keep.populate(unicodes=selected)
    keep.subset(font)
    font.flavor = 'woff2'
    font.save('static/'+dest+'.woff2')
    print(dest, len(selected), 'characters,', Path('static/'+dest+'.woff2').stat().st_size, 'bytes')
    return set(map(chr, selected))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('brush')
    parser.add_argument('display')
    cfg = parser.parse_args()
    ink = set('星笺今日一牌凭直觉，选一张牌')
    if ink - emit(cfg.brush, ink, 'brush'):
        raise ValueError('Brush font lacks a required character.')
    text = Path('star/catalog.ts').read_text(encoding='utf-8')
    titles = re.findall(r"'(?:[a-z-]+)',\s*(?:east|west|world),\s*'([^']+)'", text)
    if not titles:
        raise ValueError('Check the catalog format.')
    first = set('探索占算一问多算星笺今日牌分享扫码打开，免登录' + ''.join(titles))
    early = emit(cfg.display, first, 'display')
    extra = set(Path('tools/heading-glyphs.txt').read_text(encoding='utf-8'))
    emit(cfg.display, extra - early, 'chapters')
    print('Use system fallback for', ''.join(sorted(first-early)))
