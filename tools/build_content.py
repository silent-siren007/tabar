"""Build content/*.json from the two exported content documents (English and Persian).

Usage: python3 tools/build_content.py EN.md FA.md
The documents hold the texts; coordinates, route waypoints, colours and skull shape numbers
are authored here and are approximate.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from mdtree import parse

EN, FA = [parse(open(p, encoding='utf8').read())['children'] for p in sys.argv[1:3]]
OUT = os.path.join(os.path.dirname(__file__), '..', 'content')
bi = lambda a, b: {'en': a, 'fa': b}

def T(s):
    """'3.85 million years ago' -> 3.85 (million years); 'today' -> 0."""
    s = s.replace(',', '')
    m = re.search(r'([\d.]+)\s*million', s)
    if m: return float(m.group(1))
    m = re.search(r'([\d.]+)\s*years', s)
    if m: return round(float(m.group(1)) / 1e6, 6)
    return 0.0
def span(s):
    a = re.split(r'\s+to\s+', s, maxsplit=1); return [T(a[0]), T(a[1]) if len(a) > 1 else T(a[0])]
def fld(n, key): return next((f for f in n['fields'] if f['key'] == key), None)
def fidx(n, key): return next((i for i, f in enumerate(n['fields']) if f['key'] == key), None)
def bif(e, f, key):
    i = fidx(e, key); return None if i is None else {**bi(e['fields'][i]['value'], f['fields'][i]['value']), 'refs': e['fields'][i]['refs']}
def paras(e, f): return [{**bi(a['text'], b['text']), 'refs': a['refs']} for a, b in zip(e['paras'], f['paras'])]
def bullets(e, f): return [{'label': bi(a['label'], b['label']) if a['label'] else None, **bi(a['text'], b['text']), 'refs': a['refs']} for a, b in zip(e['bullets'], f['bullets'])]
def sections(e, f): return [{'title': bi(a['title'], b['title']), 'text': paras(a, b), 'items': bullets(a, b)} for a, b in zip(e['children'], f['children'])]
def child(n, title): return next((i for i, c in enumerate(n['children']) if c['title'].startswith(title)), None)

SPID = {'Sahelanthropus tchadensis': 'sahelanthropus', 'Orrorin tugenensis': 'orrorin', 'Ardipithecus ramidus': 'ardipithecus', 'Australopithecus anamensis': 'anamensis',
  'Australopithecus afarensis': 'afarensis', 'Kenyanthropus platyops': 'kenyanthropus', 'Australopithecus deyiremeda': 'deyiremeda', 'Australopithecus africanus': 'africanus',
  'Paranthropus aethiopicus': 'aethiopicus', 'Australopithecus garhi': 'garhi', 'Homo habilis': 'habilis', 'Paranthropus boisei': 'boisei', 'Paranthropus robustus': 'robustus',
  'Homo rudolfensis': 'rudolfensis', 'Australopithecus sediba': 'sediba', 'Homo erectus': 'erectus', 'Homo antecessor': 'antecessor', 'Homo heidelbergensis': 'heidelbergensis',
  'Neanderthals': 'neanderthals', 'Homo naledi': 'naledi', 'Homo sapiens': 'sapiens', 'Denisovans': 'denisovans', 'Homo floresiensis': 'floresiensis', 'Homo luzonensis': 'luzonensis'}
def sp_ids(s): return [SPID[k] for k in SPID if re.search(r'(^|[,;]\s*)' + re.escape(k) + r'(\s*\(|\s*$|\s*[,;])', s)]

# ---- authored, approximate ----
FAMILY = {'earliest': '#9a8fbf', 'paranthropus': '#a3a04a', 'australopiths': '#5fae7a', 'early-homo': '#d9a441', 'erectus': '#e0862f', 'neanderthal': '#4f8fd6', 'sapiens': '#e2557a'}
FAM_IDS = ['earliest', 'paranthropus', 'australopiths', 'early-homo', 'erectus', 'neanderthal', 'sapiens']
# home [lon, lat]; skull [vault, forehead, brow, prognathism, jaw, chin, crest, bun]; fallback brain cc / height cm where the texts give none
AUTH = {
 'sahelanthropus': ([17.5, 16.25], [.78, .15, .9, .7, .65, 0, 0, 0], None, 115), 'orrorin': ([35.9, .75], [.78, .15, .6, .8, .7, 0, 0, 0], 350, 120),
 'ardipithecus': ([40.5, 10.5], [.78, .15, .5, .8, .6, 0, 0, 0], None, 120), 'anamensis': ([36, 3], [.78, .15, .5, .92, .8, 0, .1, 0], None, 125),
 'afarensis': ([40.6, 11.1], [.8, .2, .5, .9, .8, 0, .15, 0], None, None), 'kenyanthropus': ([35.85, 3.9], [.8, .2, .45, .5, .6, 0, 0, 0], 400, 125),
 'deyiremeda': ([40.5, 11.5], [.8, .2, .5, .8, .8, 0, 0, 0], 430, 125), 'africanus': ([27.73, -26], [.82, .25, .45, .85, .75, 0, 0, 0], None, None),
 'aethiopicus': ([35.9, 4.2], [.76, .1, .6, 1, 1, 0, 1, 0], None, 130), 'garhi': ([40.5, 10.2], [.8, .2, .5, .95, .85, 0, .3, 0], None, 130),
 'habilis': ([35.35, -2.99], [.85, .35, .5, .65, .6, 0, 0, 0], None, None), 'boisei': ([36.4, 3.95], [.8, .15, .6, .6, 1, 0, 1, 0], None, None),
 'robustus': ([27.8, -25.9], [.8, .15, .6, .65, .95, 0, .8, 0], None, None), 'rudolfensis': ([36.3, 4.1], [.86, .35, .35, .5, .7, 0, 0, 0], None, 150),
 'sediba': ([27.6, -26.2], [.82, .3, .5, .7, .6, 0, 0, 0], None, None), 'erectus': ([36.2, 3], [.82, .3, 1, .5, .6, 0, 0, .3], None, None),
 'antecessor': ([-3.5, 42.35], [.86, .4, .8, .3, .5, 0, 0, .1], 1000, 170), 'heidelbergensis': ([8.8, 49.3], [.88, .4, 1, .4, .6, 0, 0, .3], None, None),
 'neanderthals': ([5, 45], [.88, .45, .85, .4, .55, 0, 0, 1], None, None), 'naledi': ([27.71, -26.02], [.85, .35, .6, .55, .5, 0, 0, 0], None, None),
 'sapiens': ([30, 5], [1.05, 1, .1, .05, .35, 1, 0, 0], None, None), 'denisovans': ([84.68, 51.4], [.88, .45, .8, .4, .6, 0, 0, .5], 1400, 165),
 'floresiensis': ([120.45, -8.53], [.82, .3, .7, .5, .5, 0, 0, 0], None, None), 'luzonensis': ([121.82, 17.7], [.84, .35, .6, .45, .5, 0, 0, 0], 450, 120)}
RANGES = {'erectus': [[36, 3, 25, 1.9], [44, 41, 10, 1.8], [78, 24, 15, 1.7], [108, 0, 15, 1.6], [112, 35, 14, 1.5]],
 'heidelbergensis': [[25, 5, 30, .7], [10, 46, 18, .6]], 'neanderthals': [[10, 46, 20, .43], [45, 36, 14, .3], [84, 51, 8, .2]], 'denisovans': [[90, 48, 18, .3], [105, 25, 18, .2]],
 'antecessor': [[-3.5, 42.35, 9, 1.2], [1.5, 52.8, 6, .95]],
 'sapiens': [[20, 5, 38, .315], [45, 28, 14, .13], [78, 20, 15, .07], [105, 10, 16, .065], [134, -25, 18, .065], [10, 48, 20, .047], [110, 55, 25, .045], [-100, 45, 28, .023], [-62, -15, 30, .015]]}
COORD = [[17.5, 16.25], [35.9, .75], [40.5, 10.5], [35.2, -3.2], [40.6, 11.1], [24.75, -27.6], [27.73, -26], [27.8, -25.9], [35.85, 3.9], [35.35, -2.99], [36.4, 3.95], [35.85, 4.1], [27.71, -26.02],
 [-8.87, 31.85], [44.34, 41.34], [109.5, 34.2], [110.83, -7.45], [115.93, 39.69], [-3.52, 42.35], [1.53, 52.82], [-3.51, 42.36], [8.8, 49.34], [6.95, 51.23], [34.97, 32.74], [35.2, 32.68],
 [44.22, 36.83], [47.44, 34.39], [46.6, 34.1], [48.2, 33.5], [48.3, 33.55], [84.68, 51.4], [102.57, 35.45], [126.6, 45.75], [120.45, -8.53], [121.82, 17.7], [119.6, -4.98], [103.4, 20.2],
 [113.78, 3.82], [132.9, -12.5], [143.1, -33.72], [35.97, 5.4], [40.55, 10.25], [22.09, -34.2], [21.22, -34.41], [25.43, 42.95], [10.17, 48.55], [4.42, 44.39], [135.4, 70.7], [-140.5, 67.15],
 [-116.4, 45.9], [-106.3, 32.8], [-73.2, -41.5], [38.92, 37.22], [49, 35.7], [47.48, 34.27]]
WAY = [[[36, 4], [32.5, 15], [31, 27], [34, 30], [36, 34], [44.3, 41.3]], [[44.3, 41.3], [52, 33], [68, 27], [80, 22], [98, 17], [103, 5], [110.8, -7.4]],
 [[44.3, 41.3], [60, 40], [75, 40], [95, 38], [109.5, 34.2], [115.9, 39.7]], [[36, 34], [30, 39], [24, 41], [14, 43], [5, 43.5], [-3.5, 42.35]], [[-3.5, 42.35], [1, 46], [2, 50], [1.5, 52.8]],
 [[-8.9, 31.9], [5, 20], [25, 12], [36, 5.4], [30, -10], [22, -34]], [[36, 5], [33, 15], [32, 26], [34.5, 30], [35, 32.7]], [[38, 10], [43, 12.6], [48, 18], [52, 23], [56, 25]],
 [[43, 12.6], [56, 25], [62, 25.5], [72, 21], [80, 13], [92, 22], [98, 12], [103, 3]], [[103, 3], [110, -7], [118, -8.5], [124, -9.5], [130, -12], [133, -13]],
 [[110, 2], [117, 1], [121, -2], [128, -2], [134, -3], [141, -5]], [[36, 34], [42, 36], [45, 35], [47.4, 34.3], [49, 35.5], [54, 36], [60, 36]], [[29, 41], [26, 43], [21, 45], [16, 48], [10.2, 48.5]],
 [[29, 41], [23, 39], [15, 41], [9, 44], [4.4, 44.4], [-2, 43]], [[60, 36], [68, 42], [78, 48], [85, 51.4], [105, 55], [125, 62], [135.4, 70.7]],
 [[135.4, 70.7], [160, 67], [178, 66], [-168, 65.5], [-150, 66], [-140.5, 67.2]], [[-150, 60], [-135, 57], [-128, 51], [-124, 46], [-116.4, 45.9]],
 [[-140.5, 67.2], [-125, 60], [-115, 54], [-110, 48], [-106.3, 40]], [[-124, 46], [-118, 33], [-105, 20], [-88, 13], [-80, 0], [-77, -12], [-72, -28], [-73.2, -41.5]]]

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('ö', 'o').replace('à', 'a').replace('’', '')).strip('-')
def rng(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', s.replace(',', ''))]

# ---- images ----
IMAGES = []
for a, b in zip(EN[10]['bullets'], FA[10]['bullets']):
    m = re.search(r'(.*?)\s*(https://commons\.wikimedia\.org/wiki/File:(\S+))', a['text'])
    if m: IMAGES.append({'caption': bi(a['label'], b['label']), 'credit': m.group(1).strip().rstrip(';'), 'page': m.group(2), 'src': 'https://commons.wikimedia.org/wiki/Special:FilePath/' + m.group(3)})
def images_for(*keys):
    out = []
    for im in IMAGES:
        c = im['caption']['en'].lower()
        if any(k and k.lower() in c for k in keys): out.append(im)
    return out

# ---- species ----
species, sp_detail = [], {}
fam_of = {}
for i, (e, f) in enumerate(zip(EN[2]['children'], FA[2]['children'])):
    for sid in sp_ids(fld(e, 'Species')['value']): fam_of[sid] = FAM_IDS[i]
for e, f in zip(EN[3]['children'], FA[3]['children']):
    name_en = e['title'].split(' — ')[0]; sid = SPID[name_en]; home, sk, cc_fb, h_fb = AUTH[sid]
    latin = e['title'].split(' — ')[-1] if ' — ' in e['title'] else (name_en if name_en[0:4] in ('Homo', 'Aust', 'Para', 'Sahe', 'Orro', 'Ardi', 'Keny') else None)
    s, en_ = span(fld(e, 'Time span')['value'])
    b = fld(e, 'Brain volume (cc)'); h = fld(e, 'Height (cm)'); m = fld(e, 'Mass (kg)'); anc = fld(e, 'Proposed ancestor')
    bn = rng(b['value']) if b else None; hn = rng(h['value']) if h else None
    anc_id = sp_ids(re.sub(r'\s*\(.*', '', anc['value']))[:1] if anc else []
    cert = re.search(r'\((.*?)\)', anc['value']).group(1) if anc and '(' in anc['value'] else None
    summ = {'id': sid, 'name': bi(name_en, f['title'].split(' — ')[0]), 'latin': latin, 'family': fam_of[sid], 'color': FAMILY[fam_of[sid]], 'start': s, 'end': en_,
      'parent': anc_id[0] if anc_id else None, 'parent_certainty': cert, 'home': home,
      'brain_cc': (bn[2] if len(bn) > 2 else sum(bn[:2]) / 2) if bn else cc_fb, 'brain_range': bn[:2] if bn else None, 'brain_estimated': not bn,
      'height_cm': round(sum(hn[:2]) / 2) if hn else h_fb, 'height_range': hn[:2] if hn else None, 'height_estimated': not hn, 'mass_range': rng(m['value'])[:2] if m else None,
      'regions': bif(e, f, 'Regions'), 'glance': bif(e, f, 'At a glance'),
      'major': sid in ('sahelanthropus', 'afarensis', 'boisei', 'habilis', 'erectus', 'heidelbergensis', 'neanderthals', 'denisovans', 'sapiens'),
      'skull': dict(zip(['vault', 'forehead', 'brow', 'prognathism', 'jaw', 'chin', 'crest', 'bun'], sk)), 'ranges': RANGES.get(sid, [[home[0], home[1], 9, s]])}
    P, D, K, O = [child(e, t) for t in ('Profile', 'Deeper', 'Key fossils', 'Open debates')]
    pe, pf = e['children'][P], f['children'][P]
    sub = {t: child(pe, t) for t in ('What was new', 'What was kept', 'Fate', 'Key facts')}
    fate_e, fate_f = pe['children'][sub['Fate']], pf['children'][sub['Fate']]
    fate_kind = {'went extinct': 'extinct', 'evolved into another species': 'evolved', 'absorbed into another population': 'absorbed', 'survives': 'survives'}[fate_e['title'].split(': ')[1]]
    hyps = []
    for a, b2 in zip(fate_e['bullets'], fate_f['bullets']):
        ma = re.search(r'\*?\(([^()]*support)\)\*?\s*$', a['text']); mb = re.search(r'\*?\(([^()]*)\)\*?\s*$', b2['text'])
        hyps.append({**bi(a['text'][:ma.start()].strip() if ma else a['text'], b2['text'][:mb.start()].strip() if (ma and mb) else b2['text']),
          'support': (ma.group(1).split()[0] if ma else None), 'refs': a['refs']})
    summ['fate'] = fate_kind; summ['images'] = images_for(name_en, latin if latin and latin != name_en else None, 'Neanderthal' if sid == 'neanderthals' else None, 'Denisova' if sid == 'denisovans' else None)[:4]
    species.append(summ)
    sp_detail[sid] = {'id': sid, 'profile': paras(pe, pf), 'new': bullets(pe['children'][sub['What was new']], pf['children'][sub['What was new']]),
      'kept': bullets(pe['children'][sub['What was kept']], pf['children'][sub['What was kept']]),
      'fate': {'kind': fate_kind, 'title': bi(fate_e['title'], fate_f['title']), 'text': paras(fate_e, fate_f), 'hypotheses': hyps},
      'facts': bullets(pe['children'][sub['Key facts']], pf['children'][sub['Key facts']]),
      'deeper': sections(e['children'][D], f['children'][D]), 'fossils': bullets(e['children'][K], f['children'][K]), 'debates': sections(e['children'][O], f['children'][O])}

# ---- sites ----
sites, site_detail = [], {}
for i, (e, f) in enumerate(zip(EN[5]['children'], FA[5]['children'])):
    sid = slug(e['title'].split(',')[0]); w = fld(e, 'When')['value']; m = re.match(r'(.*?)\s*\((.*?)\);\s*(.*)', w)
    sp = fld(e, 'Species')
    kind = fld(e, 'Kind')['value']
    sites.append({'id': sid, 'name': bi(e['title'], f['title']), 'kind': bif(e, f, 'Kind'), 'time': T(m.group(1)) if m else T(w), 'range': span(m.group(2)) if m else None,
      'dating': m.group(3) if m else None, 'species': sp_ids(sp['value']) if sp else [], 'place': COORD[i], 'glance': bif(e, f, 'At a glance'),
      'images': images_for(e['title'].split(',')[0].replace(' Cave', '').replace('Mount ', ''))[:3]})
    site_detail[sid] = {'id': sid, 'text': paras(e, f), 'facts': bullets(e, f), 'sections': sections(e, f)}
# importance: a handful shown from far away, the rest as you zoom
MAJOR = {'toros-menalla', 'laetoli', 'hadar', 'lomekwi', 'olduvai-gorge', 'dmanisi', 'jebel-irhoud', 'atapuerca', 'neander-valley', 'shanidar', 'denisova-cave', 'liang-bua', 'blombos-cave', 'chauvet-cave', 'lake-mungo', 'monte-verde', 'gobekli-tepe', 'zhoukoudian', 'rising-star'}
for s in sites: s['level'] = 1 if s['id'] in MAJOR else 2

# ---- the rest ----
chapters = [{'id': i + 1, 'title': bi(re.sub(r'^Chapter \d+:\s*', '', e['title']), re.sub(r'^.*?[:：]\s*', '', f['title'])), 'span': span(fld(e, 'Span')['value']), 'text': paras(e, f)} for i, (e, f) in enumerate(zip(EN[0]['children'], FA[0]['children']))]
MOM_ID = ['bipedal', 'tools', 'first-exit', 'handaxe', 'fire', 'brain', 'sapiens', 'symbols', 'last-exit', 'mixing', 'alone', 'americas', 'dogs', 'monuments']
FAK = {'When': 'زمان', 'Certainty': 'میزان اطمینان', 'In one sentence': 'در یک جمله', 'What it led to': 'پیامدها', 'Why it mattered': 'چرا مهم بود', 'How sure we are': 'چقدر مطمئنیم', 'Outputs of mind and culture from the same period': 'دستاوردهای ذهن و فرهنگ در همین دوره'}
moments = []
for i, (e, f) in enumerate(zip(EN[1]['children'], FA[1]['children'])):
    g = lambda k, e=e, f=f: ((fld(e, k) or {}).get('value'), (fld(f, FAK[k]) or {}).get('value'))
    lead = g('What it led to'); outs = g('Outputs of mind and culture from the same period')
    moments.append({'id': MOM_ID[i], 'name': bi(e['title'], f['title']), 'time': T(g('When')[0]), 'certainty': bi(*g('Certainty')), 'sentence': bi(*g('In one sentence')),
      'chain': [bi(a.strip(), b.strip()) for a, b in zip(lead[0].split('→'), lead[1].split('←'))], 'why': bi(*g('Why it mattered')), 'sure': bi(*g('How sure we are')),
      'outputs': [bi(a.strip(), b.strip()) for a, b in zip(outs[0].split(';'), outs[1].split('؛'))] if outs[0] else []})
families = [{'id': FAM_IDS[i], 'name': bi(e['title'], re.sub(r'\s*\([A-Za-z ,]+\)', '', f['title'])), 'color': FAMILY[FAM_IDS[i]], 'species': sp_ids(fld(e, 'Species')['value']), 'splits': bif(e, f, 'Splits from')} for i, (e, f) in enumerate(zip(EN[2]['children'], FA[2]['children']))]
routes = []
for i, (e, f) in enumerate(zip(EN[6]['children'], FA[6]['children'])):
    s0, s1 = span(fld(e, 'Span')['value']); w = WAY[i]; n = len(w) - 1
    routes.append({'id': i, 'name': bi(e['title'], f['title']), 'species': sp_ids(fld(e, 'Species')['value']), 'certainty': bif(e, f, 'Certainty'), 'text': paras(e, f),
      'pts': [[p[0], p[1], round(s0 + (s1 - s0) * k / n, 5)] for k, p in enumerate(w)]})
mixing = [{'pair': bi(e['title'], f['title']), 'species': sp_ids(e['title'].replace(' and ', ', ')), 'time': T(fld(e, 'When')['value']), 'share': bif(e, f, 'Share'), 'text': paras(e, f)} for e, f in zip(EN[4]['children'], FA[4]['children'])]
myths = [{'id': i, 'claim': bi(e['title'], f['title']), 'verdict': {'False': 'false', 'Half true': 'half', 'Oversimplified': 'simplified'}[fld(e, 'Verdict')['value']], 'verdict_label': bif(e, f, 'Verdict'),
  'sentence': bif(e, f, 'In one sentence'), 'text': paras(e, f)} for i, (e, f) in enumerate(zip(EN[9]['children'], FA[9]['children']))]
be, bf = EN[8], FA[8]
vol = []
for a, b in zip(be['children'][0]['bullets'], bf['children'][0]['bullets']):
    t, name = a['label'].split(' — '); n = rng(a['text'])
    vol.append({'time': T(t), 'species': (sp_ids(name) or [None])[0], 'cc': n[0], 'range': n[1:3], 'note': bi(a['text'], b['text']), 'refs': a['refs']})
def tree(e, f): return {'title': bi(e['title'], f['title']), 'fields': [{'key': bi(x['key'], y['key']), **bi(x['value'], y['value']), 'refs': x['refs']} for x, y in zip(e['fields'], f['fields'])],
  'text': paras(e, f), 'items': bullets(e, f), 'children': [tree(a, b) for a, b in zip(e['children'], f['children'])]}
brain = {'intro': paras(be, bf), 'volumes': vol, 'sections': [tree(a, b) for a, b in zip(be['children'][1:], bf['children'][1:])]}
layers = tree(EN[7], FA[7])
refs = {}
for p in EN[11]['paras']:
    m = re.match(r'\[([a-z0-9_]+)\]\s*(.*)', p['text'])
    if m: refs[m.group(1)] = m.group(2)

def dump(path, obj):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(obj, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); return os.path.getsize(p)
tot = dump('index.json', {'chapters': chapters, 'moments': moments, 'families': families, 'species': species, 'sites': sites, 'routes': routes, 'mixing': mixing, 'myths': myths, 'brain_volumes': vol})
for k, v in sp_detail.items(): dump(f'species/{k}.json', v)
for k, v in site_detail.items(): dump(f'sites/{k}.json', v)
print('index', tot, 'brain', dump('brain.json', brain), 'layers', dump('layers.json', layers), 'refs', dump('refs.json', refs), len(refs))
print(len(species), len(sites), len(routes), len(moments), len(myths), len(IMAGES), sum(1 for s in species if s['images']), sum(1 for s in sites if s['images']))
