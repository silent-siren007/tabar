// Four plain test panes for sprints S1 and S2. The real Globe, Tree, Body and Brain replace them in S3 to S6; ids, names and
// views are already the final ones, so links made now keep working. They draw real data, but only as simple marks.
import { L, num, fmtT } from '../i18n.js';
import { toPos, round10 } from './time.js';
import { aliveAt as alive } from './rules.js';
import { tx, short } from './text.js';

const INK = '#ece6da', MUT = '#9a928c', LINE = '#2e2a31';
const rtl = () => document.documentElement.dir === 'rtl';
function text(g, s, x, y, o = {}) { g.font = `${o.w || 400} ${o.z || 12}px Vazirmatn,system-ui,sans-serif`; g.textAlign = o.a || 'center'; g.direction = rtl() ? 'rtl' : 'ltr'; g.fillStyle = o.c || MUT; g.fillText(s, x, y); }
const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
const ring = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); };
const tag = (g, f, view) => text(g, `${tx('testPane')} · ${view}`, f.W / 2, f.H - 8, { z: 11 });
const viewName = (def, f) => L(def.views.find(v => v.id === f.view).name);
const spItem = s => ({ label: short(s.name), pick: { type: 'sp', id: s.id } });

const globe = { id: 'globe', name: { fa: 'کره', en: 'Globe' },
  views: [{ id: 'all', name: { fa: 'همه با هم', en: 'All together' } }, { id: 'fog', name: { fa: 'مه', en: 'Fog' } }, { id: 'lamps', name: { fa: 'چراغ‌ها', en: 'Lamps' } }],
  draw(g, f, pane) {
    const w = Math.min(f.W - 20, (f.H - 30) * 2), h = w / 2, x0 = (f.W - w) / 2, y0 = (f.H - 16 - h) / 2, P = ([lo, la]) => [x0 + (lo + 180) / 360 * w, y0 + (90 - la) / 180 * h];
    g.strokeStyle = LINE; g.strokeRect(x0, y0, w, h);
    for (const s of f.D.species) if (alive(s, f.T)) { const [x, y] = P(s.home), on = f.focus.species.includes(s.id); g.globalAlpha = on ? .55 : .2; dot(g, x, y, on ? 12 : 8, s.color); g.globalAlpha = 1; }
    for (const s of f.D.sites) { if (f.T > s.time + 1e-9) continue; const [x, y] = P(s.place), c = s.species.length ? f.D.sp(s.species[0]).color : INK; dot(g, x, y, 3, c); pane.hit(x, y, 4, { type: 'site', id: s.id }, L(s.name)); }
    if (f.focus.place) { const [x, y] = P(f.focus.place); ring(g, x, y, 9, INK); }
    tag(g, f, viewName(globe, f));
  },
  items: f => f.D.sites.filter(s => f.T <= s.time + 1e-9).map(s => ({ label: `${L(s.name)}، ${fmtT(s.time)}`, pick: { type: 'site', id: s.id } })) };

const tree = { id: 'tree', name: { fa: 'درخت', en: 'Tree' },
  views: [{ id: 'woven', name: { fa: 'بافته', en: 'Woven' } }, { id: 'harmony', name: { fa: 'هم‌نوایی', en: 'Harmony' } }, { id: 'windows', name: { fa: 'پنجره‌ها', en: 'Windows' } }],
  draw(g, f, pane) {
    const sp = f.D.tree, row = (f.H - 30) / sp.length, X = T => 10 + toPos(T) * (f.W - 20);
    sp.forEach((s, i) => { const y = 8 + (i + .5) * row, a = X(s.start), b = Math.max(a + 3, X(s.end)), on = f.focus.species.includes(s.id);
      g.globalAlpha = on ? 1 : alive(s, f.T) ? .75 : .25; g.fillStyle = s.color; g.fillRect(a, y - row * .3, b - a, row * .6);
      if (on) { g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(a - 2, y - row * .3 - 2, b - a + 4, row * .6 + 4); } g.globalAlpha = 1;
      if (f.main && f.W > 500) text(g, short(s.name), a > f.W / 2 ? a - 8 : b + 8, y + 4, { a: a > f.W / 2 ? 'right' : 'left', c: on ? INK : MUT });
      for (let x = a + 4; x < b + 8; x += 14) pane.hit(Math.min(x, b), y, Math.max(6, row * .5), { type: 'sp', id: s.id }, short(s.name)); });
    const x = X(f.T); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, f.H - 22); g.stroke(); tag(g, f, viewName(tree, f));
  },
  items: f => f.D.tree.map(spItem) };

const body = { id: 'body', name: { fa: 'تن', en: 'Body' },
  views: [{ id: 'one', name: { fa: 'تن', en: 'Body' } }, { id: 'together', name: { fa: 'هم‌زمان‌ها', en: 'Contemporaries' } }, { id: 'face', name: { fa: 'چهره', en: 'Face' } }],
  draw(g, f, pane) {
    const list = f.focus.shown, n = list.length, floor = f.H - 64, k = (floor - 20) / 190;
    list.forEach((q, i) => { const x = f.W * (i + .5) / n, h = (q.h || 0) * k, dim = q.alive ? 1 : .4; g.globalAlpha = dim; g.fillStyle = q.sp.color;
      if (q.h) { g.fillRect(x - 14, floor - h * .82, 28, h * .82); dot(g, x, floor - h * .9, h * .1, q.sp.color); } g.globalAlpha = 1;
      text(g, short(q.sp.name), x, floor + 18, { c: INK, w: 500 }); text(g, (q.h ? `${num(Math.round(q.h))} ${tx('cm')}` : tx('unknown')) + (q.alive ? '' : `، ${tx('notAlive')}`), x, floor + 36);
      pane.hit(x, floor - h / 2, 30, { type: 'sp', id: q.sp.id }, short(q.sp.name)); });
    tag(g, f, viewName(body, f));
  },
  items: f => f.focus.shown.map(q => spItem(q.sp)) };

const brain = { id: 'brain', name: { fa: 'مغز و ذهن', en: 'Brain & mind' },
  views: [{ id: 'all', name: { fa: 'همه با هم', en: 'All together' } }, { id: 'shape', name: { fa: 'اندازه و شکل', en: 'Size and shape' } }, { id: 'symphony', name: { fa: 'سمفونی ذهن', en: 'Symphony of mind' } }],
  draw(g, f, pane) {
    const list = f.focus.shown, n = list.length, R = Math.min(f.W / n * .42, f.H * .3);
    list.forEach((q, i) => { const x = f.W * (i + .5) / n, y = f.H * .38; g.globalAlpha = q.alive ? .8 : .35; dot(g, x, y, R * Math.cbrt((q.cc || 0) / 1450), q.sp.color); g.globalAlpha = 1;
      text(g, q.cc ? `${num(round10(q.cc))} ${tx('cc')}` : tx('unknown'), x, y + 5, { c: '#fff', w: 700, z: 15 }); pane.hit(x, y, R * .5, { type: 'sp', id: q.sp.id }, short(q.sp.name)); });
    const A = f.D.areas, y = f.H - 44, lit = f.D.litAreas(f.T);
    A.forEach((a, i) => { const x = f.W * (i + .5) / A.length, on = lit.includes(a.id); on ? dot(g, x, y, 6, INK) : ring(g, x, y, 5, LINE); if (f.main && f.W > 500) text(g, L(a.name), x, y + 20, { z: 11 }); });
    f.D.regions.forEach((r, i) => { const x = f.W * (i + .5) / f.D.regions.length, on = f.T <= r.time + 1e-9, sel = f.S.pick?.type === 'region' && f.S.pick.id === r.id; g.fillStyle = on ? '#58b7c9' : LINE; g.fillRect(x - 5, y - 32, 10, 10); if (sel) ring(g, x, y - 27, 10, INK); pane.hit(x, y - 27, 10, { type: 'region', id: r.id }, L(r.name)); });
    tag(g, f, viewName(brain, f));
  },
  items: f => [...f.focus.shown.map(q => spItem(q.sp)), ...f.D.regions.map(r => ({ label: L(r.name), pick: { type: 'region', id: r.id } }))] };

export const PANES = [globe, tree, body, brain];
