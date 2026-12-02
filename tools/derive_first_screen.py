#!/usr/bin/env python3
"""Adds what the first screen needs to content/index.json, from content that already exists. No new facts.
Run after tools/build_content.py:  python3 tools/derive_first_screen.py

- outputs : the 29 outputs of the brain (mind and culture) from content/brain.json, each with an id, its area,
            its time and certainty parsed from its own "When" field, its species line and its first paragraph.
- areas   : the seven areas, in the order brain.json gives them.
- branches: four branches over the seven families (authored grouping; names are the families' own).
- moments : one picture each where the same picture is already used for a site or species (authored map below).
Running it twice gives the same file."""
import json, re, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
IX = ROOT / 'content' / 'index.json'
ix = json.loads(IX.read_text(encoding='utf8'))
brain = json.loads((ROOT / 'content' / 'brain.json').read_text(encoding='utf8'))

AREA_ID = {'Tools': 'tools', 'Fire': 'fire', 'Diet': 'diet', 'Social life': 'social', 'Language': 'language',
           'Symbols and art': 'symbols', 'Culture': 'culture'}
CERT = {'direct evidence': 'direct', 'inferred': 'inferred', 'debated': 'debated'}
WHEN = re.compile(r'^from ([\d.,]+) (million )?years ago; (direct evidence|inferred|debated)$')

def field(n, key):
    return next((f for f in n['fields'] if f['key']['en'] == key), None)

def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('ö', 'o').replace('‘', '').replace('’', '')).strip('-')

sec = next((s for s in brain['sections'] if s['title']['en'].startswith('Outputs of the brain')), None)
if not sec: sys.exit('brain.json: no "Outputs of the brain" section')
areas, outputs = [], []
for a in sec['children']:
    label = a['title']['en'].removeprefix('Area: ')
    if label not in AREA_ID: sys.exit(f'brain.json: unknown area {label!r}')
    areas.append({'id': AREA_ID[label], 'name': {'en': label, 'fa': a['title']['fa'].removeprefix('زمینه: ')}})
    for n in a['children']:
        w = field(n, 'When')
        m = WHEN.match(w['en'] if w else '')
        if not m: sys.exit(f"brain.json: cannot read the time of {n['title']['en']!r}: {w and w['en']!r}")
        t = float(m.group(1).replace(',', '')) / (1 if m.group(2) else 1e6)
        sp = field(n, 'Species')
        outputs.append({'id': slug(n['title']['en']), 'area': AREA_ID[label], 'name': n['title'], 'time': round(t, 6),
                        'certainty': CERT[m.group(3)], 'certainty_label': {'en': m.group(3), 'fa': w['fa'].split('؛')[-1].strip()},
                        'species': {'en': sp['en'], 'fa': sp['fa']} if sp else None,
                        'glance': {'en': n['text'][0]['en'], 'fa': n['text'][0]['fa']} if n.get('text') else None,
                        'refs': n['text'][0].get('refs', []) if n.get('text') else []})

FAM = {f['id']: f for f in ix['families']}
BRANCHES = [('earliest', ['earliest']), ('australopiths', ['australopiths']), ('paranthropus', ['paranthropus']),
            ('homo', ['early-homo', 'erectus', 'neanderthal', 'sapiens'])]
HOMO = {'en': 'Homo', 'fa': 'هومو'}  # the genus name, as the species pages already use it
branches = [{'id': b, 'name': HOMO if b == 'homo' else FAM[fs[0]]['name'], 'color': FAM[fs[-1] if b == 'homo' else fs[0]]['color'],
             'families': fs} for b, fs in BRANCHES]
for b in branches:
    b['species'] = [s for f in b['families'] for s in FAM[f]['species']]

# moment -> where its picture is already used (site or species), first image of that record
PICTURE = {'bipedal': ('site', 'laetoli'), 'tools': ('site', 'lomekwi'), 'first-exit': ('site', 'dmanisi'),
           'brain': ('species', 'heidelbergensis'), 'sapiens': ('site', 'jebel-irhoud'), 'symbols': ('site', 'blombos-cave'),
           'last-exit': ('site', 'kaldar-cave'), 'mixing': ('species', 'neanderthals'), 'alone': ('site', 'hohlenstein-stadel'),
           'americas': ('site', 'white-sands'), 'monuments': ('site', 'gobekli-tepe')}
REC = {('site', s['id']): s for s in ix['sites']} | {('species', s['id']): s for s in ix['species']}
for m in ix['moments']:
    src = PICTURE.get(m['id'])
    rec = REC.get(src) if src else None
    if src and not rec: sys.exit(f'moment {m["id"]}: picture source {src} not found')
    if rec and rec.get('images'): m['image'] = rec['images'][0]
    else: m.pop('image', None)

ix['areas'], ix['outputs'], ix['branches'] = areas, outputs, branches
IX.write_text(json.dumps(ix, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(f'{len(outputs)} outputs in {len(areas)} areas, {len(branches)} branches, {sum(1 for m in ix["moments"] if m.get("image"))} moment pictures')
