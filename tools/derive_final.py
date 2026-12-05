#!/usr/bin/env python3
"""Writes content/final.json and content/final-geo.json, the extra data the dashboard (final.html) needs. No new facts:
every entry is taken from content that already exists, or is marked "design".
Run after tools/derive_first_screen.py:  python3 tools/derive_final.py [path of the archive folder, default ~/code/tabar]
The archive is only read. Running it twice gives the same files.

- design   : one shade and one note per species. Invented for the picture and the sound; not facts.
- makers   : which species an output's own "Species" field names; unknown when its own text says so.
- places   : the site an output or a moment happened at (authored map; the output's text must name the place, and a
             moment must fall inside the site's dates).
- moments  : species of each moment (see moment_species).
- meetings : the six meetings with an id and the direction of the gene flow (authored from each item's own text).
- tools    : the eight stone, wood and bone tools, as outputs.
- regions  : the six brain regions of content/brain.json, with their time and certainty.
- geo      : sea level, ice, land bridges and humid periods, with the sources of each layer."""
import json, re, sys, pathlib, subprocess, colorsys

ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / 'content'
ARCH = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '~/code/tabar').expanduser()
load = lambda f: json.loads((C / f).read_text(encoding='utf8'))
ix, brain, refs = load('index.json'), load('brain.json'), load('refs.json')
def stop(msg): sys.exit('derive_final: ' + msg)
def rf(keys):
    for k in keys or []:
        if k not in refs: stop(f'unknown reference {k!r}')
    return list(keys or [])
SP = {s['id']: s for s in ix['species']}
SITE = {s['id']: s for s in ix['sites']}
OUT = {o['id']: o for o in ix['outputs']}

# ---- design: shades of the family colour (same formula as the galleries) and the galleries' notes
def shade(hexa, i, n):
    r, g, b = [int(hexa[k:k + 2], 16) / 255 for k in (1, 3, 5)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    f = 0 if n == 1 else i / (n - 1) - .5
    h = (h + f * .085) % 1; l = min(.8, max(.4, l + f * .3)); s = min(.95, s * (1.05 + .25 * (i % 2)))
    return '#' + ''.join(f'{round(v * 255):02x}' for v in colorsys.hls_to_rgb(h, l, s))
fam = {}
for s in sorted(ix['species'], key=lambda s: -s['start']): fam.setdefault(s['color'], []).append(s['id'])
shades = {i: shade(c, k, len(v)) if len(v) > 1 else c for c, v in fam.items() for k, i in enumerate(v)}
shades['sapiens'] = SP['sapiens']['color']
if len(set(shades.values())) != len(SP): stop('two species share a shade')
gal = (ARCH / 'visual-gallery-v2' / 'data.js').read_text(encoding='utf8')
gal = json.loads(gal[gal.index('=') + 1:].strip().rstrip(';'))
notes = {s['id']: s['note'] for s in gal['species']}
if set(notes) != set(SP): stop('the gallery notes do not cover the 24 species')

# ---- makers: from each output's own Species field
NAME = {s['latin']: s['id'] for s in ix['species']} | {'Neanderthals': 'neanderthals', 'Denisovans': 'denisovans'}
UNKNOWN = {'lomekwian-stone-tools': 'The species that made them is unknown'}
makers = {}
for o in ix['outputs']:
    ids = []
    for n in (o['species'] or {}).get('en', '').split(','):
        n = n.strip()
        if n and n not in NAME: stop(f"{o['id']}: cannot read the species {n!r}")
        if n: ids.append(NAME[n])
    if o['id'] in UNKNOWN and UNKNOWN[o['id']] not in o['glance']['en']: stop(f"{o['id']}: its text no longer says the maker is unknown")
    makers[o['id']] = {'species': ids, 'unknown': o['id'] in UNKNOWN or not ids, 'source': f"index.outputs.{o['id']}.species"}
if set(UNKNOWN) - set(OUT): stop('an output marked unknown does not exist')

# ---- places
AT = {'lomekwian-stone-tools': ('lomekwi', 'Lomekwi'), 'care-at-dmanisi': ('dmanisi', 'Dmanisi'), 'deliberate-burial-homo-naledi': ('rising-star', 'Rising Star'),
      'ochre-engraving-and-drawing-on-stone': ('blombos-cave', 'Blombos'), 'the-cave-art-of-sulawesi': ('maros-caves', 'Sulawesi'),
      'the-lion-man': ('hohlenstein-stadel', 'Hohlenstein'), 'chauvet-cave': ('chauvet-cave', 'Chauvet'),
      'gobekli-tepe-monumental-architecture-before-farming': ('gobekli-tepe', 'Göbekli')}
places = {}
for o, (site, word) in AT.items():
    if site not in SITE or word not in OUT[o]['glance']['en']: stop(f'{o}: its text does not name {word!r}')
    places[o] = {'site': site, 'source': f'index.outputs.{o}.glance'}
MOMENT_AT = {'tools': 'lomekwi', 'first-exit': 'dmanisi', 'sapiens': 'jebel-irhoud', 'alone': 'hohlenstein-stadel', 'americas': 'white-sands', 'monuments': 'gobekli-tepe'}
for m in MOMENT_AT:
    if m not in [x['id'] for x in ix['moments']]: stop(f'no moment {m!r}')

# ---- meetings: who gave genes to whom. Same order as index.mixing; null means the text gives no single direction.
DIR = [('Neanderthals and Homo sapiens', .047, 'neanderthals', 'sapiens'), ('Denisovans and Homo sapiens', .045, 'denisovans', 'sapiens'),
       ('Neanderthals and Denisovans', .09, None, None), ('Homo sapiens and Neanderthals', .27, None, None),
       ('Homo sapiens and Neanderthals', .1, 'sapiens', 'neanderthals'), ('Neanderthals and Homo sapiens', .03, 'sapiens', 'sapiens')]
if len(DIR) != len(ix['mixing']): stop('index.mixing changed: check the directions')
MEET_AT = {2: ('denisova-cave', 'Denisova 11')}  # only where the text names the place of the meeting itself, inside the site's dates
meetings = []
for k, (x, (pair, time, a, b)) in enumerate(zip(ix['mixing'], DIR)):
    if (x['pair']['en'], x['time']) != (pair, time): stop(f"meeting {k} is now {x['pair']['en']!r} at {x['time']}: check its direction")
    site, word = MEET_AT.get(k, (None, ''))
    if site and (word not in x['text'][0]['en'] or not SITE[site]['range'][1] <= time <= SITE[site]['range'][0]): stop(f'meeting {k}: {site} does not fit')
    meetings.append({'id': '-'.join(x['species'] + [str(round(x['time'] * 1000))]), 'index': k, 'from': a, 'to': b, 'site': site, 'source': f'index.mixing[{k}].text', 'refs': rf(x['text'][0]['refs'])})

# ---- moments: species named by outputs of the same time (2%), by the place, or by a meeting of the same time, if alive then
def moment_species(m, site):
    named = {x if isinstance(x, str) else x['en'] for x in m['outputs']}
    if named - {o['name']['en'] for o in ix['outputs']}: stop(f"moment {m['id']}: an output is not in index.outputs")
    same = [o for o in ix['outputs'] if o['name']['en'] in named and abs(o['time'] - m['time']) <= .02 * m['time']]
    if any(makers[o['id']]['unknown'] for o in same): return [], True
    ids = [i for o in same for i in makers[o['id']]['species']] + (SITE[site]['species'] if site else []) + [i for x in ix['mixing'] if x['time'] == m['time'] for i in x['species']]
    return [i for i in dict.fromkeys(ids) if SP[i]['end'] <= m['time'] <= SP[i]['start']], False
moments = {}
for m in ix['moments']:
    site = MOMENT_AT.get(m['id'])
    if site and not SITE[site]['range'][1] <= m['time'] <= SITE[site]['range'][0]: stop(f"moment {m['id']}: {site} has other dates")
    ids, unknown = moment_species(m, site)
    moments[m['id']] = {'species': ids, 'unknown': unknown, 'site': site, 'source': f"index.moments.{m['id']}.outputs"}

# ---- tools
TOOLS = ['lomekwian-stone-tools', 'oldowan-systematic-stone-tools', 'acheulean-the-two-faced-hand-axe', 'hafted-spear-points',
         'the-levallois-technique', 'the-schoningen-wooden-spears', 'bow-and-arrow', 'eyed-needles-and-sewn-clothing']
KEYS = ['lomekwi', 'oldowan', 'handaxe', 'spearpoint', 'levallois', 'spear', 'arrow', 'needle']
if set(TOOLS) != {o['id'] for o in ix['outputs'] if o['area'] == 'tools'}: stop('the tool outputs changed')
tools = [{'id': k, 'out': o} for k, o in zip(KEYS, TOOLS)]

# ---- brain regions
RID = {'Inferior frontal region (“Broca’s cap”)': 'broca', 'The lunate sulcus and reorganisation of the occipital lobe': 'occ', 'Parietal expansion': 'parietal',
       'Late closure of the metopic suture and frontal reorganisation': 'frontal', 'Globularisation of the brain in Homo sapiens': 'globe', 'Longer brain growth and childhood': 'child'}
CERT = {'direct evidence': 'direct', 'inferred': 'inferred', 'debated': 'debated'}
sec = next((s for s in brain['sections'] if s['title']['en'] == 'Brain regions'), None)
if not sec or {c['title']['en'] for c in sec['children']} != set(RID): stop('brain.json: the brain regions changed')
regions = []
for c in sec['children']:
    f = next(x for x in c['fields'] if x['key']['en'] == 'From')
    g = re.match(r'^([\d.,]+) (million )?years ago; (direct evidence|inferred|debated)$', f['en'])
    if not g: stop(f"cannot read the time of {c['title']['en']!r}: {f['en']!r}")
    regions.append({'id': RID[c['title']['en']], 'name': c['title'], 'time': round(float(g.group(1).replace(',', '')) / (1 if g.group(2) else 1e6), 6), 'certainty': CERT[g.group(3)],
                    'certainty_label': {'en': g.group(3), 'fa': f['fa'].split('؛')[-1].strip()},
                    'text': {'en': c['text'][0]['en'], 'fa': c['text'][0]['fa']}, 'refs': rf(c['text'][0].get('refs')), 'source': 'brain.sections[Brain regions]'})

out = {'design': {'note': 'Shades and notes are invented for the picture and the sound. They are not facts.', 'shades': {i: shades[i] for i in SP}, 'notes': {i: notes[i] for i in SP}},
       'makers': makers, 'places': places, 'moments': moments, 'meetings': meetings, 'tools': tools, 'regions': regions}
(C / 'final.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')

# ---- geography, from the first Tabar's layers
js = """global.window=global;require(process.argv[1]);const L=Object.fromEntries(TABAR.data.layers.map(l=>[l.id,l])),M=x=>x/1e6,n=f=>({en:f.la,fa:f.fa});
console.log(JSON.stringify({sea:{refs:L.sealevel.refs,series:L.sealevel.series.map(s=>[M(s.t),s.m])},
ice:{refs:L.ice.refs,items:L.ice.features.map(f=>({id:f.id,name:n(f),t:f.tRange.map(M),ring:f.ring,refs:f.refs||[]}))},
land:{refs:L.land_bridges.refs,items:L.land_bridges.regions.map(r=>({id:r.id,name:n(r),stages:r.stages.map(s=>({m:s.below,ring:s.ring,rings:s.rings})),refs:r.refs||[]}))},
humid:{refs:L.humid.refs,items:L.humid.features.map(f=>({id:f.id,name:n(f),windows:(f.windows||[]).map(w=>w.map(M)),pulses:(f.pulses||[]).map(M),ring:f.ring,refs:f.refs||[]}))}}))"""
geo = json.loads(subprocess.run(['node', '-e', js, str(ARCH / 'app' / 'data' / 'geo.js')], capture_output=True, text=True, check=True).stdout)
for k, layer in geo.items():
    rf(layer['refs'])
    for x in layer.get('items', []):
        rf(x['refs'])
        if not x['name'].get('en') or not x['name'].get('fa'): stop(f"geo {k} {x['id']}: a name is missing")
(C / 'final-geo.json').write_text(json.dumps(geo, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(f"{len(makers)} makers, {len(places)} output places, {len(moments)} moments, {len(meetings)} meetings, {len(tools)} tools, {len(regions)} regions, geo: " + ', '.join(f"{k} {len(v.get('items', v.get('series', [])))}" for k, v in geo.items()))
