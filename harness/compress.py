#!/usr/bin/env python3
"""Shrink harness PNGs in place: lossless-looking 256-colour palette, no dithering.

    python harness/compress.py harness/shots/baseline   (needs: pip install pillow)

UI screenshots have few colours, so a per-image adaptive palette keeps them
visually identical while cutting the size by ~3-4x. Optional: shots.cjs output
is valid as-is; run this before committing a large set.
"""
import sys
from pathlib import Path
from PIL import Image

total_in = total_out = 0
for p in sorted(Path(sys.argv[1] if len(sys.argv) > 1 else '.').glob('*.png')):
    before = p.stat().st_size
    im = Image.open(p).convert('RGB')
    q = im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q.save(p, optimize=True)
    after = p.stat().st_size
    total_in += before
    total_out += after
print(f'{total_in / 1e6:.1f} MB -> {total_out / 1e6:.1f} MB')
