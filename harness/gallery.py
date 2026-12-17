#!/usr/bin/env python3
"""Build the screenshot gallery page (harness/gallery.html) for one or more shot sets.

    python harness/gallery.py <outDir> <name>=<shotsDir>[:<label>] [<name>=<shotsDir>[:<label>] ...]
    python harness/gallery.py harness/gallery baseline=harness/shots/baseline:"Baseline (main)"
    python harness/gallery.py harness/gallery baseline=harness/shots/baseline:Before after=harness/shots/after:After

Writes <outDir>/index.html, manifest.json, img/<name>/*.png and thumb/<name>/*.jpg.
Open it through any static server (python -m http.server -d harness/gallery 8000);
with two sets the page offers a side-by-side view. Needs Pillow.
Optional: GALLERY_TITLE, GALLERY_SUBTITLE, GALLERY_DEFAULT_SET (a set name, or __compare).
"""
import json
import shutil
import sys
from pathlib import Path
from PIL import Image

if len(sys.argv) < 3:
    sys.exit(__doc__)
out = Path(sys.argv[1])
here = Path(__file__).parent
sets = []
for arg in sys.argv[2:]:
    name, rest = arg.split('=', 1)
    folder, _, label = rest.partition(':')
    src = Path(folder)
    files = sorted(p.name for p in src.glob('*.png') if not p.name.startswith('_'))
    (out / 'img' / name).mkdir(parents=True, exist_ok=True)
    (out / 'thumb' / name).mkdir(parents=True, exist_ok=True)
    for f in files:
        shutil.copy2(src / f, out / 'img' / name / f)
        im = Image.open(src / f).convert('RGB')
        phone = '__390' in f
        w = 240 if phone else 560
        h = round(im.height * w / im.width)
        im = im.resize((w, h), Image.LANCZOS).crop((0, 0, w, min(h, round(w * (2.2 if phone else 0.7)))))
        im.save(out / 'thumb' / name / f.replace('.png', '.jpg'), quality=80, optimize=True)
    sets.append({'name': name, 'label': label or name, 'files': files})
    print(f'{name}: {len(files)} captures')
shutil.copy2(here / 'gallery.html', out / 'index.html')
import os
meta = {k: os.environ[v] for k, v in (('title', 'GALLERY_TITLE'), ('subtitle', 'GALLERY_SUBTITLE'), ('defaultSet', 'GALLERY_DEFAULT_SET')) if os.environ.get(v)}
(out / 'manifest.json').write_text(json.dumps({**meta, 'sets': sets}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'-> {out}/index.html')
