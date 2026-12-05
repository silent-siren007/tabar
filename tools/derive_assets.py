#!/usr/bin/env python3
"""Makes assets/ (the pictures of the dashboard's Body and Brain panes) from the local galleries. No downloads, no museum photos.
Run: python3 tools/derive_assets.py [archive folder, default ~/code/tabar] [folder with the species' faces]
Needs cwebp, dwebp and ImageMagick (magick). Every picture is a render made for this project; assets/LICENSES.md says from which model.
The species' faces were rendered with the gallery's own face scene (visual-gallery-v2/render/render.py, hm.params per species).
- body/line/SS-AAA  : our line, 25 steps of the rail, 12 angles      - body/species/ID-AAA : the 24 species, 12 angles
- body/face/SS-AAA, body/face/ID-AAA : heads, 3 angles               - body/joints.json    : where organs are in the pictures
- tools/ID : eight illustrated tools, modelled from scratch
- brain/{base,smooth,occ,frontal,broca,parietal}/AAA : the modern brain, a smooth one, and four region masks"""
import json, pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'assets'
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '~/code/tabar').expanduser()
BODY, CLAY, BRAIN = SRC / 'visual-gallery-v2/img', SRC / 'body3d/img-clay', SRC / 'brain-gallery/img'
KEEP = ['finger3-1.R', 'finger3-1.L', 'oris05', 'jaw', 'spine02', 'head']
def stop(m): sys.exit('derive_assets: ' + m)

def webp(src, dst, width, q, aq):
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        p = pathlib.Path(t) / 'a.png'; subprocess.run(['dwebp', '-quiet', src, '-o', p], check=True)
        if dst.parent.name == 'moments':  # a moment object flies over the page: its floor shadow fades out before the picture's edge
            subprocess.run(['magick', p, '-channel', 'A', '-fx', 'u.intensity>0.12 ? u.a : u.a*max(0,min(1,(0.5-hypot(i/w-0.5,j/h-0.5))/0.16))', '+channel', p], check=True)
        subprocess.run(['cwebp', '-quiet', '-m', '6', '-q', str(q), '-alpha_q', str(aq), '-resize', str(width), '0', p, '-o', dst], check=True)

ids = [s['id'] for s in json.loads((ROOT / 'content/index.json').read_text('utf8'))['species']]
steps = [f'{i:02d}' for i in range(25)]; turn = [f'{a:03d}' for a in range(0, 360, 30)]; face = ['000', '035', '090']
jobs = [(CLAY / f'line/{k}-{a}.webp', OUT / f'body/line/{k}-{a}.webp', 560, 76, 60) for k in steps for a in turn]
jobs += [(CLAY / f'species/{k}-{a}.webp', OUT / f'body/species/{k}-{a}.webp', 440, 76, 60) for k in ids for a in turn]
jobs += [(CLAY / f'face/{k}-{a}.webp', OUT / f'body/face/{k}-{a}.webp', 640, 78, 70) for k in steps + ids for a in face]
MOMENTS = [m['id'] for m in json.loads((ROOT / 'content/index.json').read_text('utf8'))['moments']]
jobs += [(CLAY / f'moments/{k}.webp', OUT / f'moments/{k}.webp', 256, 80, 80) for k in MOMENTS]
for k, w in (('base', 640), ('smooth', 560), ('occ', 360), ('frontal', 360), ('broca', 360), ('parietal', 360)):
    jobs += [(BRAIN / f'{k}/{a}.webp', OUT / f'brain/{k}/{a}.webp', w, 78, 70) for a in turn]
TOOLS = [t['id'] for t in json.loads((ROOT / 'content/final.json').read_text('utf8'))['tools']]
jobs += [(BODY / f'tools/{k}.webp', OUT / f'tools/{k}.webp', 320, 80, 80) for k in TOOLS]
gone = [str(j[0]) for j in jobs if not j[0].exists()]
if gone: stop(f'{len(gone)} pictures missing, first {gone[0]}')
with ThreadPoolExecutor(8) as e: list(e.map(lambda j: webp(*j), jobs))
def joints(f): J = json.loads(f.read_text('utf8'))['J']; return {k: J[k] for k in KEEP}
(OUT / 'body/joints.json').write_text(json.dumps({'line': [joints(CLAY / f'line/{k}.json') for k in steps], 'species': {k: joints(CLAY / f'species/{k}.json') for k in ids}}, separators=(',', ':')), 'utf8')
print(len(jobs), 'pictures', sum(j[1].stat().st_size for j in jobs) // 1024, 'KB')
