#!/usr/bin/env python3
"""Checks the generated content before it reaches the page. Run: python3 tools/check_content.py
Exits 1 and lists every problem. No third-party packages."""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / 'content'
errs = []
def err(msg): errs.append(msg)

ix = json.loads((C / 'index.json').read_text(encoding='utf8'))
refs = json.loads((C / 'refs.json').read_text(encoding='utf8'))
REF_IDS = set(refs) if isinstance(refs, dict) else {r.get('id') for r in refs}

def walk(o, path):
    """Every {en, fa} text has both languages; every refs list points at known references."""
    if isinstance(o, dict):
        if ('en' in o) != ('fa' in o) and set(o) <= {'en', 'fa', 'refs', 'key', 'label', 'title'}:
            err(f'{path}: only one language')
        for k in ('en', 'fa'):
            if k in o and isinstance(o[k], str) and ('en' in o and 'fa' in o) and not o[k].strip() and o['en' if k == 'fa' else 'fa'].strip():
                err(f'{path}.{k}: empty while the other language has text')
        if isinstance(o.get('refs'), list):
            for r in o['refs']:
                if r not in REF_IDS: err(f'{path}: unknown reference {r!r}')
        for k, v in o.items(): walk(v, f'{path}.{k}')
    elif isinstance(o, list):
        for i, v in enumerate(o): walk(v, f'{path}[{i}]')

walk(ix, 'index')
for f in sorted((C / 'species').glob('*.json')) + sorted((C / 'sites').glob('*.json')) + [C / 'brain.json']:
    walk(json.loads(f.read_text(encoding='utf8')), f.relative_to(ROOT).as_posix())

SP = {s['id'] for s in ix['species']}
for s in ix['species']:
    if s.get('parent') and s['parent'] not in SP: err(f"species {s['id']}: unknown parent {s['parent']}")
    if not (0 <= s['end'] <= s['start'] <= 7.5): err(f"species {s['id']}: dates out of range")

# --- what the first screen needs (sprints S1–S3) ---
AREAS = ['tools', 'fire', 'diet', 'social', 'language', 'symbols', 'culture']
outs = ix.get('outputs')
if not isinstance(outs, list) or not outs:
    err('index.outputs: missing (the brain areas on the first screen need it)')
else:
    ids = [o.get('id') for o in outs]
    if len(set(ids)) != len(ids): err('index.outputs: duplicate ids')
    if len(outs) != 29: err(f'index.outputs: {len(outs)} items, expected 29')
    for o in outs:
        tag = f"outputs.{o.get('id')}"
        if o.get('area') not in AREAS: err(f'{tag}: unknown area {o.get("area")!r}')
        if not isinstance(o.get('time'), (int, float)) or not 0 < o['time'] <= 7: err(f'{tag}: bad time')
        if o.get('certainty') not in ('direct', 'inferred', 'debated'): err(f'{tag}: bad certainty')
        for k in ('name', 'glance'):
            if not (o.get(k) or {}).get('en') or not (o.get(k) or {}).get('fa'): err(f'{tag}: {k} missing a language')
    names = {o['name']['en'] for o in outs if o.get('name')}
    for m in ix['moments']:
        for t in m.get('outputs', []):
            if (t if isinstance(t, str) else t.get('en')) not in names: err(f"moment {m['id']}: output {t!r} not in index.outputs")
    if isinstance(ix.get('areas'), list):
        if [a['id'] for a in ix['areas']] != AREAS: err('index.areas: wrong order or ids')
    else: err('index.areas: missing')

br = ix.get('branches')
if not isinstance(br, list) or len(br) != 4:
    err('index.branches: missing or not 4 (the band shows 4 branches first)')
else:
    fams = [f for b in br for f in b.get('families', [])]
    if sorted(fams) != sorted(f['id'] for f in ix['families']): err('index.branches: families not covered exactly once')
    for b in br:
        if not b.get('name', {}).get('en') or not b.get('name', {}).get('fa'): err(f"branch {b.get('id')}: name missing a language")

for m in ix['moments']:
    im = m.get('image')
    if im is not None and not (im.get('src', '').startswith('https://commons.wikimedia.org/') and im.get('credit') and im.get('caption')):
        err(f"moment {m['id']}: image without Wikimedia source, credit or caption")

# --- what the dashboard (final.html) needs; written by tools/derive_final.py ---
try:
    fin, geo = (json.loads((C / f).read_text(encoding='utf8')) for f in ('final.json', 'final-geo.json'))
except (OSError, ValueError) as e:
    err(f'final.json or final-geo.json: {e}')
else:
    walk(fin, 'final'); walk(geo, 'final-geo')
    SITES, OUTS, MOMS = ({x['id'] for x in ix[k]} for k in ('sites', 'outputs', 'moments'))
    for k in ('shades', 'notes'):
        if set(fin['design'][k]) != SP: err(f'final.design.{k}: not exactly the species')
    for k, want in (('makers', OUTS), ('moments', MOMS)):
        if set(fin[k]) != want: err(f'final.{k}: ids differ from index.json')
        for i, x in fin[k].items():
            if set(x['species']) - SP: err(f'final.{k}.{i}: unknown species')
            if not x.get('source'): err(f'final.{k}.{i}: no source')
    for i, x in fin['places'].items():
        if i not in OUTS or x['site'] not in SITES: err(f'final.places.{i}: unknown output or site')
    for i, x in fin['moments'].items():
        if x['site'] and x['site'] not in SITES: err(f'final.moments.{i}: unknown site')
    if [x['index'] for x in fin['meetings']] != list(range(len(ix['mixing']))): err('final.meetings: not the meetings of index.mixing')
    if len({x['id'] for x in fin['meetings']}) != len(fin['meetings']): err('final.meetings: duplicate ids')
    for x in fin['meetings']:
        if {x['from'], x['to']} - SP - {None}: err(f"final.meetings.{x['id']}: unknown species")
        if x['site'] and x['site'] not in SITES: err(f"final.meetings.{x['id']}: unknown site")
    if {x['out'] for x in fin['tools']} - OUTS: err('final.tools: unknown output')
    if len(fin['regions']) != 6: err(f"final.regions: {len(fin['regions'])}, expected 6")

# --- pictures: every file belongs to a folder with a known licence, and the credits reach the screen ---
A = ROOT / 'assets'
LIC = {'moments-line': ('CC BY-NC 4.0', 'drawn by hand'), 'body': ('CC0 1.0', 'MakeHuman'), 'brain': ('CC BY 4.0', 'BodyParts3D, © The Database Center for Life Science'), 'tools': ('CC BY-NC 4.0', 'modelled from scratch'),
       'moments': ('CC BY-NC 4.0', 'rendered by the author of Tabar'), 'anatomy': ('CC BY 4.0', 'BodyParts3D, © The Database Center for Life Science')}
ANATOMY = {'meta.json', 'bone.bin', 'muscle.bin', 'skin.bin', 'eye.bin'}  # r2/anatomy: 3D geometry, not pictures
try: lic = (A / 'LICENSES.md').read_text(encoding='utf8')
except OSError as e: err(f'assets/LICENSES.md: {e}'); lic = ''
for d, (name, credit) in LIC.items():
    row = next((l for l in lic.splitlines() if l.startswith(f'| `{d}/` |')), '')
    if name not in row: err(f'assets/LICENSES.md: no {name} row for {d}/')
    if credit not in lic: err(f'assets/LICENSES.md: {d}/ has no credit {credit!r}')
    if d == 'anatomy':
        if {f.name for f in (A / d).glob('*')} != ANATOMY: err(f'assets/anatomy: expected exactly {sorted(ANATOMY)}')
    elif not list((A / d).rglob('*.svg' if d == 'moments-line' else '*.webp')): err(f'assets/{d}: no pictures')
for m in ix['moments']:  # V2: one object per moment, small enough for the first screen
    f = A / 'moments' / f"{m['id']}.webp"
    if not f.exists(): err(f'assets/moments: no object for moment {m["id"]}')
    elif f.stat().st_size > 40 * 1024: err(f'assets/moments/{f.name}: {f.stat().st_size // 1024} KB, over 40 KB')
# r2/brain: the eight tools are clay renders too, one per tool of final.json, each at most 40 KB, with their own licence note
for q in (globals().get('fin') or {}).get('tools', []):
    f = A / 'tools' / f"{q['id']}.webp"
    if not f.exists(): err(f'assets/tools: no render for tool {q["id"]}')
    elif f.stat().st_size > 40 * 1024: err(f'assets/tools/{f.name}: {f.stat().st_size // 1024} KB, over 40 KB')
if '## tools/' not in lic or 'tools_clay.py' not in lic: err('assets/LICENSES.md: no tools/ section naming its script')
if 'Changes made for Tabar' not in lic: err('assets/LICENSES.md: no note of the changes (CC BY 4.0 asks for it)')
for f in sorted(A.rglob('*')):
    if f.is_dir() or f.name == '.DS_Store': continue
    r = f.relative_to(A)
    if r.as_posix() in ('LICENSES.md', 'body/joints.json'): continue
    if r.parts[0] == 'anatomy' and r.name in ANATOMY: continue
    if r.parts[0] not in LIC or f.suffix != ('.svg' if r.parts[0] == 'moments-line' else '.webp'): err(f'assets/{r.as_posix()}: no licence covers it')
for f, words in {'src/final/pictures.js': ['MakeHuman · CC0', 'BodyParts3D © DBCLS · CC BY 4.0'], 'src/final/body.js': ['ANATOMY_CREDIT'], 'src/final/anatomy.js': ['BodyParts3D © DBCLS · CC BY 4.0', 'The Database Center for Life Science', 'does not endorse', 'three.js r128 (MIT)', 'integrity'], 'src/final/brain.js': ['BRAIN_CREDIT', 'The Database Center for Life Science', 'changed: simplified'],
                 'src/final/tree.js': ['BODY_CREDIT'], 'LICENSE-CONTENT.md': ['assets/LICENSES.md'], 'README.md': ['assets/LICENSES.md']}.items():
    src = (ROOT / f).read_text(encoding='utf8')
    for w in words:
        if w not in src: err(f'{f}: credit {w!r} is missing')

if errs:
    print(f'{len(errs)} problem(s):'); [print(' -', e) for e in errs[:80]]; sys.exit(1)
print(f"content ok: {len(ix['species'])} species, {len(ix['sites'])} sites, {len(ix['moments'])} moments, {len(outs)} outputs, {len(REF_IDS)} references")
