#!/usr/bin/env python3
"""Cut Noto Serif SC down to the characters these pages use, and write fonts/*.woff2 + fonts/chars.txt.

Run again after a page gains a new character (tests/font_test.js says when):
  python3 -m venv /tmp/ft && /tmp/ft/bin/pip install "fonttools[woff]"
  /tmp/ft/bin/python tools/subset-font.py <folder with NotoSerifSC-Regular.otf and NotoSerifSC-Bold.otf>
The two files come from https://github.com/notofonts/noto-cjk/tree/main/Serif/SubsetOTF/SC (SIL OFL 1.1).
"""
import glob, os, sys
from fontTools import subset
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = sys.argv[1]
chars = {chr(c) for c in range(32, 127)}
for f in sorted(glob.glob(root + '/*.html') + glob.glob(root + '/cities/*.html')) + [root + '/shared.js', root + '/shared.css']:
    chars |= set(open(f, encoding='utf-8').read())
chars = sorted(c for c in chars if ord(c) >= 32)
for weight, name in ((400, 'Regular'), (700, 'Bold')):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'locl', 'ccmp', 'liga', 'mark', 'mkmk']; o.name_IDs = ['*']; o.notdef_outline = True
    font = subset.load_font(f'{src}/NotoSerifSC-{name}.otf', o); have = font.getBestCmap()
    s = subset.Subsetter(o); s.populate(text=''.join(chars)); s.subset(font)
    out = f'{root}/fonts/noto-serif-sc-{weight}.woff2'; subset.save_font(font, out, o); print(out, os.path.getsize(out))
missing = [c for c in chars if ord(c) not in have]
open(root + '/fonts/chars.txt', 'w', encoding='utf-8').write(''.join(c for c in chars if ord(c) in have) + '\n' + ''.join(missing) + '\n')
print(len(chars), 'characters; not in the font:', ' '.join(missing))
