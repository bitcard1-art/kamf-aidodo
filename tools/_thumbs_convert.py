#!/usr/bin/env python3
"""tools/_thumbs_src/<key>.png → assets/thumbs/<key>.webp (240×240, 8~18KB)
   품질을 자동 조절해 목표 크기(기본 12KB 부근, 18KB 이하)로 맞춘다."""
import os, sys, glob
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', '_thumbs_src')
DST = os.path.join(ROOT, 'assets', 'thumbs')

def convert(key, size=240, target_lo=8000, target_hi=18000):
    src = os.path.join(SRC, key + '.png')
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s)//2, (h - s)//2, (w - s)//2 + s, (h - s)//2 + s)).resize((size, size), Image.LANCZOS)
    out = os.path.join(DST, key + '.webp')
    # find quality in [40..92] giving size <= target_hi and as close to ~12KB
    best = None
    for q in range(92, 39, -2):
        im.save(out, 'WEBP', quality=q, method=6)
        sz = os.path.getsize(out)
        if target_lo <= sz <= target_hi:
            best = (q, sz); break
        if sz < target_lo:
            best = (q, sz)
    if best is None:
        best = (q, os.path.getsize(out))
    return best

if __name__ == '__main__':
    keys = sys.argv[1:] or [os.path.basename(p)[:-4] for p in sorted(glob.glob(os.path.join(SRC, '*.png')))]
    for k in keys:
        q, sz = convert(k)
        print(f'{k:14s} q={q} {sz//1024}KB')
