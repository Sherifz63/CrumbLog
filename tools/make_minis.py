#!/usr/bin/env python3
"""Small copies of every trimmed figure, for the Cookie shelves (assets/img/<game>/mini/).

The shelves show dozens of figures at 130-190 px, so they load these; pop-ups and Cookie pages
use the full art. Run after either build script:  python3 tools/make_minis.py
"""
import glob, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIDE = 420

def mini(src):
    out = os.path.join(os.path.dirname(src), 'mini', os.path.basename(src))
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src): return 0
    im = Image.open(src).convert('RGBA'); im.thumbnail((SIDE, SIDE), Image.LANCZOS)
    im.save(out, 'WEBP', quality=80, method=4); return 1

if __name__ == '__main__':
    files = glob.glob(os.path.join(ROOT, 'assets/img/*/cut-*.webp'))
    for d in {os.path.dirname(f) for f in files}: os.makedirs(os.path.join(d, 'mini'), exist_ok=True)
    with ProcessPoolExecutor() as ex: print(sum(ex.map(mini, files, chunksize=8)), 'written of', len(files))
