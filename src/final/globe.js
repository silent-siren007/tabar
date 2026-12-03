// The globe: one turning sphere with three views. All together: ranges, routes, ice and dry land, homes, sites, meetings.
// Fog: land appears only where a trace has been found by now. Lamps: each site is a light. The view (longitude, latitude,
// zoom) and the layer switches are private to the pane.
import { L, num, t, fmtT, sep } from '../i18n.js';
import { record, aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { rings, sharedLines } from './topo.js';
import { stand, BODY_CREDIT } from './pictures.js';
import { INK, TAU, clamp, mix, rgba, dot, ring, glow, text, since, meetName } from './draw.js';

const RAD = Math.PI / 180, KM = 1300; // a trace lights land up to this far away: a convention, said on screen
const wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
const vec = ([lo, la]) => { const f = la * RAD, l = lo * RAD, c = Math.cos(f); return [c * Math.cos(l), c * Math.sin(l), Math.sin(f)]; };
const degs = v => [Math.atan2(v[1], v[0]) / RAD, Math.asin(clamp(v[2], -1, 1)) / RAD];
const dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const km = (a, b) => 6371 * Math.acos(clamp(dotp(vec(a), vec(b)), -1, 1));
function arc(a, b, n) { // points along the great circle
  const A = vec(a), B = vec(b), d = Math.acos(clamp(dotp(A, B), -1, 1)); if (d < 1e-6) return [a, b];
  return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, p = Math.sin((1 - f) * d) / Math.sin(d), q = Math.sin(f * d) / Math.sin(d); return degs([0, 1, 2].map(k => p * A[k] + q * B[k])); });
}

// ---------- what is worked out once ----------
const siteT = s => Math.max(s.time, s.range[0]), seen = (s, T) => T <= siteT(s) + 1e-9, lit = (s, T) => seen(s, T) && T >= s.range[1] - 1e-9;
const colour = (D, s) => s.species.length ? D.sp(s.species[0]).color : INK;
function prepare(D) {
  const routes = D.routes.map(r => ({ r, s: D.sp(r.species[0]), P: r.pts.slice(1).flatMap((b, i) => { const a = r.pts[i]; return arc(a, b, 10).map((q, j) => [q[0], q[1], mix(a[2], b[2], j / 10)]).slice(i ? 1 : 0); }) }));
  // A meeting with a known site is drawn there; the others at the closest point of the two ranges, which is only a symbol.
  const near = (a, b) => { let best = null; for (const p of a.ranges) for (const q of b.ranges) { const d = km(p, q); if (!best || d < best[0]) best = [d, arc(p, q, 2)[1]]; } return best ? best[1] : b.home; };
  const meets = []; for (const m of D.meetings) { const [a, b] = m.species.map(D.sp); let at = m.site ? D.site(m.site).place : a === b ? a.home : near(a, b);
    if (!m.site) { const n = meets.filter(q => Math.hypot(q.at[0] - at[0], at[1] - q.at[1]) < 5).length; at = [at[0] + n * 8, at[1] - n * 5]; } meets.push({ m, a, b, at }); }
  return { routes, meets };
}
// A grid of land points, each with the oldest trace close enough to light it.
function landGrid(D, land) {
  const boxes = land.map(r => { let a = 180, b = -180, c = 90, d = -90; for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return { r, a, b, c, d }; });
  const inside = (x, y) => { let on = false; for (const { r, a, b, c, d } of boxes) { if (x < a || x > b || y < c || y > d) continue;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) on = !on; } } return on; };
  const ev = [...D.sites.map(s => [vec(s.place), siteT(s), colour(D, s)]), ...D.routes.flatMap(r => r.pts.map(q => [vec(q), q[2], D.sp(r.species[0]).color]))];
  const out = [], cosMax = Math.cos(KM / 6371);
  for (let la = -55; la <= 80; la += 2.4) { const st = 2.4 / Math.cos(la * RAD); for (let lo = -179; lo < 180; lo += st) { if (!inside(lo, la)) continue;
    const v = vec([lo, la]); let T = -1, c = INK; for (const e of ev) { const k = dotp(v, e[0]); if (k < cosMax) continue; const q = e[1] * (1 - .25 * Math.acos(Math.min(1, k)) * 6371 / KM); if (q > T) { T = q; c = e[2]; } }
    out.push({ p: [lo, la], T, c }); } }
  return out;
}
const STARS = (() => { let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; return Array.from({ length: 120 }, () => [r(), r(), r()]); })();

// ---------- the sphere ----------
function camera(f, own) {
  const r = Math.min(f.W, f.H - (f.main ? 30 : 12)) * (f.main ? .44 : .46) * (f.main ? own.z : 1), sl = Math.sin(own.lat * RAD), co = Math.cos(own.lat * RAD), cx = f.W / 2, cy = f.H / 2;
  const at = (lo, la) => { const l = (lo - own.lon) * RAD, p = la * RAD, c = Math.cos(p), s = Math.sin(p), z = c * Math.cos(l); return [c * Math.sin(l), co * s - sl * z, sl * s + co * z]; };
  return { r, cx, cy, at, P: (lo, la, k = 1) => { const q = at(lo, la); return [cx + q[0] * r * k, cy - q[1] * r * k, q[2]]; } };
}
// A ring's points behind the limb are pushed out to it, so the part in front stays a closed shape.
function trace(g, C, r) {
  let front = false; g.beginPath();
  for (let i = 0; i < r.length; i++) { let [x, y, z] = C.at(r[i][0], r[i][1]); if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } else front = true; i ? g.lineTo(C.cx + x * C.r, C.cy - y * C.r) : g.moveTo(C.cx + x * C.r, C.cy - y * C.r); }
  g.closePath(); return front;
}
function fillRings(g, C, list, fill, stroke, small = 0) { for (const r of list || []) { if (r.length < small || !trace(g, C, r)) continue; if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = .8; g.stroke(); } } }
function line(g, C, pts, until = null) { // the visible part of a line; returns its last point when that is in front
  let on = false, head = null; g.beginPath();
  for (const q of pts) { if (until !== null && q[2] < until) break; const p = C.P(q[0], q[1], 1.002); if (p[2] < 0) { on = false; head = null; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; head = p; }
  g.stroke(); return head;
}
function sphere(g, C, a, b, rim) {
  let q = g.createRadialGradient(C.cx, C.cy, C.r * .96, C.cx, C.cy, C.r * 1.16); q.addColorStop(0, rgba(rim, .35)); q.addColorStop(1, rgba(rim, 0)); dot(g, C.cx, C.cy, C.r * 1.16, q);
  q = g.createRadialGradient(C.cx - C.r * .4, C.cy - C.r * .45, C.r * .1, C.cx, C.cy, C.r); q.addColorStop(0, a); q.addColorStop(1, b); dot(g, C.cx, C.cy, C.r, q);
}
function ranges(g, C, f, dim) {
  g.save(); g.beginPath(); g.arc(C.cx, C.cy, C.r, 0, TAU); g.clip();
  for (const s of f.D.species) { if (!aliveAt(s, f.T)) continue; const a = dim(s.id) ? .12 : .36;
    for (const q of s.ranges) { if (q[3] < f.T) continue; const p = C.P(q[0], q[1]); if (p[2] < -.15) continue; const r = C.r * Math.sin(Math.min(80, q[2]) * RAD);
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(p[1] - C.cy, p[0] - C.cx)); g.scale(Math.max(.12, Math.abs(p[2])), 1);
      const d = g.createRadialGradient(0, 0, r * .15, 0, 0, r); d.addColorStop(0, rgba(s.color, a)); d.addColorStop(.75, rgba(s.color, a * .65)); d.addColorStop(1, rgba(s.color, 0)); dot(g, 0, 0, r, d); g.restore(); } }
  g.restore();
}
function seaAt(geo, T) { const a = geo.sea.series; if (T > a.at(-1)[0]) return null; let i = 0; while (i < a.length - 2 && a[i + 1][0] < T) i++; return mix(a[i][1], a[i + 1][1], clamp((T - a[i][0]) / (a[i + 1][0] - a[i][0]))); }
const iceNow = (x, T) => x.t[0] === x.t[1] ? Math.abs(T - x.t[0]) < .0012 : T <= x.t[0] && T >= x.t[1];

// Who is faded when something is picked: everything that has nothing to do with the pick.
const dimmer = f => f.S.pick && !f.focus.line ? id => !f.focus.species.includes(id) : () => false;
const siteDim = (f, s) => f.S.pick?.type === 'site' ? s.id !== f.S.pick.id && !s.species.some(id => f.focus.species.includes(id)) : !!f.S.pick && !f.focus.line && !s.species.some(id => f.focus.species.includes(id));
const hitSite = (pane, p, s) => pane.hit(p[0], p[1], 11, { type: 'site', id: s.id }, L(s.name));

const VIEW = {
  all(g, f, pane, C, own) {
    const on = own.layers, D = f.D, dim = dimmer(f); sphere(g, C, '#16283a', '#070d14', '#9cc3e6');
    if (on.ice && own.geo) { const m = seaAt(own.geo, f.T); if (m !== null) for (const x of own.geo.land.items) { const s = x.stages.filter(q => m <= q.m).sort((a, b) => a.m - b.m)[0]; if (s) fillRings(g, C, [s.ring], '#8f7a4d'); } }
    fillRings(g, C, own.land, '#2c352f', '#46514a88', f.main ? 6 : 12);
    if (on.range) ranges(g, C, f, dim);
    if (on.ice && own.geo) fillRings(g, C, own.geo.ice.items.filter(x => iceNow(x, f.T)).map(x => x.ring), '#eef6ffdd');
    borders(g, C, own, on);
    // sites first: where targets overlap exactly, the first one wins
    for (const s of D.sites) { if (!seen(s, f.T)) continue; const p = C.P(...s.place); if (p[2] < .02) continue; const now = lit(s, f.T), c = colour(D, s); g.globalAlpha = siteDim(f, s) ? .3 : 1;
      if (now) glow(g, p[0], p[1], C.r * .07, c, .8); dot(g, p[0], p[1], now ? (f.main ? 3.4 : 2) : 1.5, now ? '#fff' : rgba(c, .75)); g.globalAlpha = 1; hitSite(pane, p, s); }
    if (on.route) for (const q of own.pre.routes) { const al = aliveAt(q.s, f.T); g.globalAlpha = dim(q.s.id) ? .12 : al ? 1 : .22; g.strokeStyle = q.s.color; g.lineWidth = f.main ? 2 : 1.2; g.lineCap = g.lineJoin = 'round'; g.setLineDash(q.r.certainty.en === 'debated' ? [4, 4] : []);
      const h = line(g, C, q.P, f.T); g.setLineDash([]); if (h && al) { if (q.P.at(-1)[2] < f.T) { glow(g, h[0], h[1], f.main ? 18 : 9, q.s.color, .9); dot(g, h[0], h[1], f.main ? 4 : 2.4, '#fff'); } pane.hit(h[0], h[1], 10, { type: 'sp', id: q.s.id }, L(q.r.name)); } g.globalAlpha = 1; }
    for (const q of own.pre.meets) { if (!on.meet || f.T > q.m.time + 1e-9) continue; const p = C.P(...q.at); if (p[2] < .05) continue; const sel = f.S.pick?.type === 'mix' && f.S.pick.id === q.m.id; g.globalAlpha = f.S.pick && !sel ? .5 : 1; ring(g, p[0], p[1], sel ? 12 : f.main ? 8 : 4.5, sel ? '#e8b04b' : '#fff', sel ? 3 : 2); g.globalAlpha = 1; pane.hit(p[0], p[1], 10, { type: 'mix', id: q.m.id }, meetName(q.m)); }
    if (on.folk) homes(g, f, pane, C, dim);
  },
  fog(g, f, pane, C, own) {
    sphere(g, C, '#1a2330', '#080b10', '#b9c6d8'); if (!own.grid && own.land) own.grid = landGrid(f.D, own.land); const k = C.r * .0185;
    (own.grid || []).forEach((d, i) => { const p = C.P(d.p[0], d.p[1]); if (p[2] < .03) return; const z = .4 + .6 * p[2];
      if (d.T >= f.T && d.T > 0) { const age = clamp(since(f.T, d.T) / .1); g.globalAlpha = z * mix(1, .8, age); dot(g, p[0], p[1], k * 1.12 * z, age < .4 ? '#fff' : d.c); }
      else { const dr = Math.sin(f.t * .35 + i * 1.7); g.globalAlpha = .055 * z * (1 + .3 * dr); dot(g, p[0] + dr * k, p[1], k * 3.6, '#cfd8e4'); } });
    g.globalAlpha = 1; borders(g, C, own, own.layers);
    for (const s of f.D.sites) { if (!seen(s, f.T)) continue; const p = C.P(...s.place); if (p[2] < .02) continue; g.globalAlpha = siteDim(f, s) ? .4 : 1;
      if (lit(s, f.T)) { dot(g, p[0], p[1], f.main ? 3.5 : 2, '#fff'); ring(g, p[0], p[1], (f.main ? 8 : 4.5) + Math.sin(f.t * 3) * 1.5, '#ffffffaa', 1); } else dot(g, p[0], p[1], f.main ? 2 : 1.2, '#000c'); g.globalAlpha = 1; hitSite(pane, p, s); }
  },
  lamps(g, f, pane, C, own) {
    sphere(g, C, '#0d1420', '#04060a', '#5b7fb5'); fillRings(g, C, own.land, '#141c29', '#22304666', f.main ? 6 : 12); borders(g, C, own, own.layers); g.globalCompositeOperation = 'lighter';
    f.D.sites.forEach((s, i) => { if (!seen(s, f.T)) return; const p = C.P(...s.place); if (p[2] < .02) return; const now = lit(s, f.T), fresh = clamp(1 - since(f.T, s.time) / .06), c = colour(f.D, s), k = (now ? 1 : .28) * (siteDim(f, s) ? .35 : 1), fl = 1 + (now ? .12 * Math.sin(f.t * 5 + i * 2) : 0);
      glow(g, p[0], p[1], C.r * (now ? .1 : .05) * fl + fresh * C.r * .05, c, clamp(.5 * k + .15 * fresh)); dot(g, p[0], p[1], now ? (f.main ? 3.4 : 2) : f.main ? 1.8 : 1.2, now ? '#fff6e0' : c); hitSite(pane, p, s); });
    g.globalCompositeOperation = 'source-over';
  }
};
function borders(g, C, own, on) { if (!on.borders || !own.borders) return; g.strokeStyle = '#ece6da70'; g.lineWidth = .7; for (const b of own.borders) line(g, C, b); }
// One body per living species, standing where it is at home (a point that stands for its range), all on one scale.
function homes(g, f, pane, C, dim) {
  const used = [], tall = C.r * .34; pane.own.bodies = 0;
  for (const s of f.D.species) { if (!aliveAt(s, f.T)) continue; const p = C.P(...s.home); if (p[2] < .02) continue; g.globalAlpha = dim(s.id) ? .35 : 1; if (stand(g, s.id, p[0], p[1], tall)) pane.own.bodies++; dot(g, p[0], p[1], f.main ? 5 : 3, s.color); ring(g, p[0], p[1], f.main ? 7 : 4.5, '#fff', 1.2);
    if (f.main) { let y = p[1] + 20; while (used.some(q => Math.abs(q[1] - y) < 16 && Math.abs(q[0] - p[0]) < 120)) y += 16; used.push([p[0], y]); text(g, short(s.name), p[0], y, { c: '#fff', o: 1, max: f.W }); }
    g.globalAlpha = 1; pane.hit(p[0], p[1], 10, { type: 'sp', id: s.id }, short(s.name)); if (f.main) pane.hit(p[0], p[1] - tall * .35, 12, { type: 'sp', id: s.id }, short(s.name)); }
}

// ---------- turning ----------
const target = (f, own) => { if (f.focus.place) return f.focus.place; const p = f.S.pick; if (!p || f.focus.line) return null; if (p.type === 'mix') { const q = own.pre.meets.find(x => x.m.id === p.id); return q && q.at; } return f.D.sp(f.focus.species[0]).home; };
function turn(own, to, k) { const dx = wrap(to[0] - own.lon), dy = clamp(to[1], -70, 70) * .8 - own.lat; own.lon = wrap(own.lon + dx * k); own.lat += dy * k; return Math.abs(dx) + Math.abs(dy) > .4; }

const LAYERS = [['range', { fa: 'پهنه', en: 'Ranges' }], ['route', { fa: 'راه', en: 'Routes' }], ['ice', { fa: 'یخ و خشکی', en: 'Ice and land' }], ['folk', { fa: 'ساکنان', en: 'Residents' }], ['meet', { fa: 'آمیزش', en: 'Meetings' }]];
export const globe = { id: 'globe', name: { fa: 'کره', en: 'Globe' },
  views: [
    { id: 'all', name: { fa: 'همه با هم', en: 'All together' }, credit: BODY_CREDIT, note: { fa: 'خود مسیرها فرض‌اند؛ خط‌چین یعنی محل بحث. پهنه‌ها کلی‌اند. تنِ ساکنان رندر است: پوست و تناسب و بعضی قدها حدس، مو عمداً نیست. جای بیشتر حلقه‌های آمیزش نمادین است، نه محلِ دانسته. یخ و خشکی فقط ۸۰۰ هزار سال آخر: تراز دریا از Spratt و Lisiecki (۲۰۱۶)، خطای میانگین ۹ تا ۱۲ متر و صفرِ منحنی جابه‌جاست؛ یخ از Batchelor (۲۰۱۹)، Davies (۲۰۲۰)، Clark (۲۰۰۹) و Farmer (۲۰۲۳)، فقط در لحظه‌های تاریخ‌دار؛ شکل خشکی‌ها از Voris (۲۰۰۰) و عمق امروز دریا (ETOPO1). پیش از آن داده نداریم.', en: 'The routes are hypotheses; a dashed line means debated. Ranges are rough. The residents’ bodies are renders: skin, proportions and some heights are guesses, hair is left out on purpose. Most meeting rings are placed as symbols, not at a known place. Ice and dry land only for the last 800,000 years: sea level from Spratt and Lisiecki (2016), mean error 9 to 12 m, and the curve’s zero is offset; ice from Batchelor (2019), Davies (2020), Clark (2009) and Farmer (2023), only at dated moments; dry-land shapes from Voris (2000) and today’s sea depth (ETOPO1). Earlier there is no data here.' } },
    { id: 'fog', name: { fa: 'مه', en: 'Fog' }, note: { fa: 'مه یعنی «نمی‌دانیم»، نه «نبود». شعاع ۱۳۰۰ کیلومتر دور هر رد قراردادی است؛ خشکیِ دورتر تا یک‌چهارم دیرتر روشن می‌شود و رنگ از همان رد است. این‌ها انتخاب تصویرند، نه داده. ۵۵ محوطه فقط بخشی از آنچه کشف شده، و مسیرها فرض‌اند.', en: 'Fog means “we do not know”, not “no one was there”. The 1,300 km around each trace is a convention; land lights up to a quarter later the farther it is, in the colour of the trace that lights it. These are choices of the picture, not data. The 55 sites are only part of what has been found, and the routes are hypotheses.' } },
    { id: 'lamps', name: { fa: 'چراغ‌ها', en: 'Lamps' }, note: { fa: 'هر چراغ یک محوطه است، در زمان خودش روشن و بعد کم‌سو. تاریکی یعنی «نمی‌دانیم». ۵۵ محوطه فقط بخشی از آنچه کشف شده.', en: 'Each lamp is a site, bright in its own time and dim after. Darkness means “we do not know”. The 55 sites are only part of what has been found.' } }],
  setup: D => ({ lon: 34, lat: 12, z: 1, layers: { range: true, route: true, ice: true, folk: true, meet: true, borders: false }, land: null, geo: null, borders: null, grid: null, pre: prepare(D), goal: null, seenPick: undefined, failed: false }),
  async load(own, get) {
    const r = await Promise.allSettled([get('land-110m').then(x => { own.land = rings(x, 'land'); }), get('final-geo').then(x => { own.geo = x; })]);
    const bad = r.find(x => x.status === 'rejected'); if (bad) { own.failed = true; throw bad.reason; }
  },
  opts: view => [{ id: 'in', mark: '+', name: t('zoomIn') }, { id: 'out', mark: '−', name: t('zoomOut') }, ...(view === 'all' ? LAYERS.map(([id, name]) => ({ id, name: L(name), toggle: true })) : []), { id: 'borders', name: t('borders'), toggle: true }],
  isOn: (own, id) => !!own.layers[id],
  async opt(own, id, get) {
    if (id === 'in' || id === 'out') { own.z = clamp(own.z * (id === 'in' ? 1.3 : 1 / 1.3), .8, 3.2); return; }
    own.layers[id] = !own.layers[id];
    if (id === 'borders' && own.layers.borders && !own.borders) try { own.borders = sharedLines(await get('countries-110m'), 'countries'); own.failed = false; } catch (e) { own.layers.borders = false; own.failed = true; throw e; }
  },
  drag(dx, dy, pane) { const own = pane.own, k = .32 / Math.max(.7, pane.main ? own.z : 1); own.lon = wrap(own.lon - dx * k); own.lat = clamp(own.lat + dy * k, -80, 80); own.goal = null; own.held = performance.now(); },
  zoom(k, pane) { pane.own.held = performance.now(); pane.own.z = clamp(pane.own.z * k, .8, 3.2); },
  // A new pick turns the globe to its place; Play follows the newest site, unless the reader has just turned the globe.
  step(dt, f, pane) {
    const own = pane.own; // picking the same thing again turns back to it: every pick is a new object
    if (f.S.pick !== own.seenPick) { own.seenPick = f.S.pick; own.goal = target(f, own); }
    let go = null, rate = 4; if (own.goal) go = own.goal;
    else if (f.playing && !f.still && !f.S.pick && performance.now() - (own.held || -1e9) > 3500) { let n = null; for (const s of f.D.sites) if (s.time >= f.T && (!n || s.time < n.time)) n = s; go = n ? [n.place[0], n.place[1] * .75] : null; rate = 1.2; }
    let moved = false; if (go) { moved = turn(own, go, f.still ? 1 : Math.min(1, dt * rate)); if (!moved) own.goal = null; else if (f.still) { own.goal = null; } }
    return moved || (pane.main && !f.still && f.view !== 'all');
  },
  draw(g, f, pane) {
    const own = pane.own, C = camera(f, own); if (f.main) { for (const s of STARS) { g.globalAlpha = .1 + s[2] * .35; dot(g, s[0] * f.W, s[1] * f.H, .4 + s[2] * .8, '#fff'); } g.globalAlpha = 1; }
    g.save(); VIEW[f.view](g, f, pane, C, own); g.restore();
    if (f.focus.place) { const p = C.P(...f.focus.place); if (p[2] > 0) { ring(g, p[0], p[1], f.main ? 12 : 8, '#e8b04b', 2.5); if (f.main) { const x = record(f.D, f.S.pick), s = f.D.sites.find(q => q.place === f.focus.place); text(g, s ? L(s.name) : L(x.name), p[0], p[1] - 18, { c: '#fff', w: 500, z: 13, o: 1, max: f.W }); } } }
    else if (f.S.pick?.type === 'sp') { const q = f.focus.shown[0], p = C.P(...q.sp.home); if (p[2] > 0) ring(g, p[0], p[1], f.main ? 13 : 8, q.sp.color, 2.5); }
    if (f.S.pick?.type === 'mix' && !f.focus.place && f.view !== 'all') { const q = own.pre.meets.find(x => x.m.id === f.S.pick.id), p = C.P(...q.at); if (p[2] > 0) ring(g, p[0], p[1], 12, '#e8b04b', 3); }
    if (own.failed && f.main) text(g, tx('loadFail'), f.W / 2, 22, { c: INK, o: 1 });
    if (f.main && f.view === 'all' && own.layers.ice && own.geo) { const m = seaAt(own.geo, f.T), y = f.H - 10; if (m !== null) text(g, Math.abs(m) <= 10 ? tx('seaNow') : tx(m < 0 ? 'seaLow' : 'seaHigh')(num(Math.round(Math.abs(m)))), f.W - 10, y, { a: 'right', o: 1 }); }
  },
  items: (f, pane) => [...f.D.sites.filter(s => seen(s, f.T)).map(s => ({ label: `${L(s.name)}${sep()}${fmtT(s.time)}`, pick: { type: 'site', id: s.id } })),
    ...f.D.species.filter(s => f.view === 'all' && aliveAt(s, f.T) && (pane.own.layers.folk || pane.own.layers.route && pane.own.pre.routes.some(q => q.s === s && q.P[0][2] >= f.T))).map(s => ({ label: short(s.name), pick: { type: 'sp', id: s.id } })), ...f.D.meetings.filter(m => f.view === 'all' && pane.own.layers.meet && f.T <= m.time + 1e-9).map(m => ({ label: meetName(m), pick: { type: 'mix', id: m.id } }))]
};
