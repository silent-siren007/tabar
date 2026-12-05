// The globe: one sphere with the two skins of Al's artifact globe (explorer.js): «رد پا» (a line with steps at the head of each
// route, lamps) and «ستون‌ها» (the navy lamp globe with a column on every site, no routes). The view (longitude, latitude,
// zoom) and the layer switches are private to the pane. Its turn follows time: whenever T changes (Play, the rail, the tree's
// time line, Next/Back) it turns toward where things happen at T; paused it stays still. A touch holds it for 3.5 s. A sea
// gauge sits in a bottom corner.
import { L, num, t, fmtT, sep, state as lang } from '../i18n.js';
import { aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { rings, polys, sharedLines } from './topo.js';
import { INK, clamp, ring, text } from './draw.js';
import * as EX from './explorer.js';

const RAD = Math.PI / 180;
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
const siteT = s => Math.max(s.time, s.range[0]), seen = (s, T) => T <= siteT(s) + 1e-9;
function prepare(D) {
  // A meeting with a known site is drawn there; the others at the closest point of the two ranges, which is only a symbol.
  const near = (a, b) => { let best = null; for (const p of a.ranges) for (const q of b.ranges) { const d = km(p, q); if (!best || d < best[0]) best = [d, arc(p, q, 2)[1]]; } return best ? best[1] : b.home; };
  const meets = []; for (const m of D.meetings) { const [a, b] = m.species.map(D.sp); let at = m.site ? D.site(m.site).place : a === b ? a.home : near(a, b);
    if (!m.site) { const n = meets.filter(q => Math.hypot(q.at[0] - at[0], at[1] - q.at[1]) < 5).length; at = [at[0] + n * 8, at[1] - n * 5]; } meets.push({ m, a, b, at }); }
  return { meets };
}
// ---------- the sphere ----------
function camera(f, own, k = 1) { // k: the columns skin draws a smaller sphere, so its columns fit (the artifact's .8)
  const r = Math.min(f.W, f.H - (f.main ? 30 : 12)) * (f.main ? .44 : .46) * (f.main ? own.z : 1) * k, sl = Math.sin(own.lat * RAD), co = Math.cos(own.lat * RAD), cx = f.W / 2, cy = f.H / 2;
  const at = (lo, la) => { const l = (lo - own.lon) * RAD, p = la * RAD, c = Math.cos(p), s = Math.sin(p), z = c * Math.cos(l); return [c * Math.sin(l), co * s - sl * z, sl * s + co * z]; };
  return { r, cx, cy, at, P: (lo, la, k = 1) => { const q = at(lo, la); return [cx + q[0] * r * k, cy - q[1] * r * k, q[2]]; } };
}
const { seaAt } = EX;

// ---------- turning ----------
// The angle is a function of time (EX.camAt): whenever T changes it turns there, easing (reduced motion: at once). A new pick
// turns to its place. A touch, a drag or a zoom holds it for 3.5 s; time that moves after that is followed again. No idle spin.
const HOLD = 3500, PICK_RATE = 4, TIME_RATE = 2.4; // ms; how fast it turns (per second, as the artifact's camera)
const target = (f, own) => { if (f.focus.place) return f.focus.place; const p = f.S.pick; if (!p || f.focus.line) return null; if (p.type === 'mix') { const q = own.pre.meets.find(x => x.m.id === p.id); return q && q.at; } return f.D.sp(f.focus.species[0]).home; };
const placeGoal = p => p && [p[0], clamp(p[1], -70, 70) * .8];
function turn(own, to, k) { const dx = wrap(to[0] - own.lon), dy = to[1] - own.lat; own.lon = wrap(own.lon + dx * k); own.lat += dy * k; return Math.abs(dx) + Math.abs(dy) > .03; }

const LAYERS = [['range', { fa: 'پهنه', en: 'Ranges' }], ['route', { fa: 'راه', en: 'Routes' }], ['ice', { fa: 'یخ و خشکی', en: 'Ice and land' }]];
// monochrome line icons on a 24 grid, from the approved mock (mocks-v2/make_controls.py, variant B)
const ICON = {
  range: '<path d="M4.5 13.5c-.6-3.6 2.2-7 6-7.2 2.6-.1 3.6 1.4 5.6 1.2 2.3-.2 4 1.8 3.6 4.3-.4 2.8-3 3.4-4.4 5.2-1.5 1.9-4.2 2.6-6.4 1.6-2.3-1-4-2.6-4.4-5.1z" fill="currentColor" fill-opacity=".28"/>',
  route: '<path d="M4 19c3-1 4-4 7-5s5 0 6-3 1-4 3-5" stroke-dasharray="2.2 2.4"/><circle cx="4" cy="19" r="1.6" fill="currentColor" stroke="none"/><circle cx="20" cy="6" r="1.6"/>',
  ice: '<path d="M12 3.5v9M8.1 5.75l7.8 4.5M8.1 10.25l7.8-4.5"/><path d="M3.5 17.5c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.2 0 2.9 1.2 4.3 0"/>',
  borders: '<path d="M5 7.5l4.5-3 4 2 5 .5-1 5 1.5 4.5-5 3-4-2.5-4.5.5.5-5z" stroke-dasharray="2.4 1.9"/>'
};
const VIEW_LAYERS = { steps: ['range', 'route', 'ice'], cols: ['range', 'ice'] }; // the columns skin has no routes, as the artifact's
// The sea gauge (approved mock mocks-v2/sea.html): 64 px from +10 m down to −130 m, at the inline start of the bottom edge.
const GAUGE = { top: 10, bot: -130, h: 64, w: 16, side: 12, bottom: 26 };
const gaugeY = m => (GAUGE.top - clamp(m, GAUGE.bot, GAUGE.top)) / (GAUGE.top - GAUGE.bot) * GAUGE.h;
const SEA_NAME = { fa: 'سطح دریا نسبت به امروز', en: 'Sea level compared with today' };
function gauge(el, f, own, canvas) {
  const m = own.geo && own.layers.ice && f.main ? seaAt(own.geo, f.T) : null;
  let g = el.querySelector('.sea'); if (!g) { el.innerHTML = '<div class="sea" role="meter" aria-valuemin="-130" aria-valuemax="10"><div class="track"><div class="water"></div></div><div class="zero"></div><div class="mark"></div><div class="val"></div></div>'; g = el.querySelector('.sea'); g.querySelector('.zero').style.top = gaugeY(0) + 'px'; }
  g.hidden = m === null; own.gauge = m; own.gaugeBox = null; if (m === null) return;
  const k = Math.round(m), s = `\u2066${m < -.5 ? '−' : m > .5 ? '+' : ''}${num(Math.abs(k))}\u2069 ${lang.lang === 'fa' ? 'م' : 'm'}`;
  g.setAttribute('aria-label', L(SEA_NAME)); g.setAttribute('aria-valuenow', String(k)); g.setAttribute('aria-valuetext', s);
  g.querySelector('.water').style.height = (GAUGE.h - gaugeY(m)) + 'px'; g.querySelector('.mark').style.top = (gaugeY(m) - 1) + 'px'; const v = g.querySelector('.val'); if (v.textContent !== s) v.textContent = s;
  // the keep-out box for names is where the gauge and its number really are (both directions), a little wider, inside the picture
  const c = canvas.getBoundingClientRect(), u = [g, v].map(e => e.getBoundingClientRect()), P = 3;
  own.gaugeBox = [Math.max(0, Math.min(u[0].left, u[1].left) - c.left - P), Math.max(0, Math.min(u[0].top, u[1].top) - c.top - P), Math.min(f.W, Math.max(u[0].right, u[1].right) - c.left + P), Math.min(f.H, Math.max(u[0].bottom, u[1].bottom) - c.top + P)];
}
// Test hook (qa/final-smoke.js, the visual baseline): freeze time and the camera, and every small motion of the globe. null lets go.
function hook(own) {
  const Q = window.tabarFinal; if (!Q || Q.freeze) return;
  Q.freeze = o => { if (!o) { own.frozen = false; Q.flush(); return; } if (Q.playing) document.getElementById('play')?.click();
    own.frozen = true; own.goal = null; for (const k of ['lon', 'lat', 'z']) if (Number.isFinite(o[k])) own[k] = o[k]; if (Number.isFinite(o.T)) Q.set({ T: o.T }); Q.flush(); };
}
const SRC = { fa: 'خشکیِ پدیدارشده و یخ فقط ۸۰۰ هزار سال آخر: تراز دریا از Spratt و Lisiecki (۲۰۱۶)، شکل خشکی‌ها از Voris (۲۰۰۰)، یخ از Batchelor (۲۰۱۹)، Davies (۲۰۲۰)، Clark (۲۰۰۹) و Farmer (۲۰۲۳). خط کوچک گوشه سطح دریا نسبت به امروز است. کره همراه زمان به سوی جایی می‌چرخد که در آن زمان چیزی رخ می‌دهد.',
  en: 'Dry shelves and ice only for the last 800,000 years: sea level from Spratt and Lisiecki (2016), shelf shapes from Voris (2000), ice from Batchelor (2019), Davies (2020), Clark (2009) and Farmer (2023). The small line in the corner is the sea level compared with today. The globe turns with time toward where something happens then.' };
const note = (fa, en) => ({ fa: `${fa} ${SRC.fa}`, en: `${en} ${SRC.en}` });
export const globe = { id: 'globe', name: { fa: 'کره', en: 'Globe' },
  views: [
    { id: 'steps', name: { fa: EX.MODES.steps.fa, en: EX.MODES.steps.en }, note: note('همان کره‌ی نسخه‌ی قبلی تبار، حالت «رد پا». خط نازک راهی است که تا این زمان رفته شده و گام‌ها فقط سرِ راه‌اند؛ مسیرها فرض‌اند و گام‌ها نقاشی‌اند، نه ردپای واقعی؛ خط‌چین یعنی محل بحث. هر چراغ یک محوطه است، در زمان خودش روشن و بعد کم‌سو؛ ۵۵ محوطه فقط بخشی از آنچه کشف شده. پهنه‌ها کلی‌اند.',
      'The globe of the earlier Tabar, mode “Footsteps”. The thin line is the way walked so far and the steps are only at its head; the routes are hypotheses and the steps are a drawing, not real tracks; a dashed line means debated. Each lamp is a site, bright in its own time and dim after; the 55 sites are only part of what has been found. Ranges are rough.') },
    { id: 'cols', name: { fa: EX.MODES.cols.fa, en: EX.MODES.cols.en }, note: note('همان کره‌ی نسخه‌ی قبلی تبار، حالت «ستون‌ها»: کره‌ی چراغ‌ها. از هر محوطه ستونی بالا می‌رود که بلندی‌اش سنِ آن است (ریشه‌ی سوم، پس قدیمی‌ترها بلندترند)؛ مسیرها در این حالت نیستند. ۵۵ محوطه فقط بخشی از آنچه کشف شده. پهنه‌ها کلی‌اند.',
      'The globe of the earlier Tabar, mode “Columns”: the lamp globe. From each site rises a column as tall as its age (cube root, so older sites stand taller); this mode has no routes. The 55 sites are only part of what has been found. Ranges are rough.') }],
  setup: D => ({ lon: 34, lat: 12, z: 1, layers: { range: true, route: true, ice: true, borders: false }, land: null, landPolys: null, geo: null, borders: null, pre: prepare(D), ex: EX.prepare(D), goal: null, labels: [], gauge: null, gaugeBox: null, frozen: false, seenPick: undefined, seenT: undefined, failed: false }),
  async load(own, get) {
    const r = await Promise.allSettled([get('land-110m').then(x => { own.land = rings(x, 'land'); own.landPolys = polys(x, 'land'); }), get('final-geo').then(x => { own.geo = x; })]);
    const bad = r.find(x => x.status === 'rejected'); if (bad) { own.failed = true; throw bad.reason; }
  },
  opts: view => [...LAYERS.filter(([id]) => (VIEW_LAYERS[view] || VIEW_LAYERS.steps).includes(id)).map(([id, name]) => ({ id, name: L(name), toggle: true, icon: ICON[id] })), { id: 'borders', name: t('borders'), toggle: true, icon: ICON.borders }],
  isOn: (own, id) => !!own.layers[id],
  async opt(own, id, get) {
    own.layers[id] = !own.layers[id];
    if (id === 'borders' && own.layers.borders && !own.borders) try { own.borders = sharedLines(await get('countries-110m'), 'countries'); own.failed = false; } catch (e) { own.layers.borders = false; own.failed = true; throw e; }
  },
  touch(pane) { pane.own.held = performance.now(); },
  drag(dx, dy, pane) { const own = pane.own, k = .32 / Math.max(.7, pane.main ? own.z : 1); own.lon = wrap(own.lon - dx * k); own.lat = clamp(own.lat + dy * k, -80, 80); own.goal = null; own.held = performance.now(); },
  zoom(k, pane) { pane.own.held = performance.now(); pane.own.z = clamp(pane.own.z * k, .8, 3.2); },
  // A new pick turns to its place; time that moves turns it toward where things happen then (side globes too); held 3.5 s
  // after a touch. The main globe asks for frames while its lamps flicker; reduced motion: none of that, turns in one step.
  step(dt, f, pane) {
    const own = pane.own; if (own.frozen) return false; // picking the same thing again turns back to it: every pick is a new object
    const free = performance.now() - (own.held || -1e9) > HOLD, newT = f.T !== own.seenT; own.seenT = f.T;
    const byTime = () => { own.goal = EX.camAt(own.ex, f.T); own.rate = TIME_RATE; };
    if (f.S.pick !== own.seenPick) { own.seenPick = f.S.pick; own.goal = placeGoal(target(f, own)); own.rate = PICK_RATE; if (!own.goal && newT && free) byTime(); }
    else if (newT && free) byTime();
    if (!free && own.rate === TIME_RATE) own.goal = null; // a touch stops the turn toward time at once (a pick still turns)
    let moved = false;
    if (own.goal) { moved = turn(own, own.goal, f.still ? 1 : 1 - Math.exp(-Math.max(0, dt) * own.rate)); if (!moved || f.still) own.goal = null; }
    return moved || (pane.main && !f.still); // a side globe never moves by itself
  },
  deco: (el, f, pane) => gauge(el, f, pane.own, pane.canvas),
  draw(g, f, pane) {
    const own = pane.own, M = EX.MODES[f.view] || EX.MODES.steps, C = camera(f, own, M.cols ? .8 : 1); hook(own); own.cam = { cx: C.cx, cy: C.cy, r: C.r };
    g.save(); EX.draw(g, f, pane, C, own, own.frozen ? 0 : f.t, f.still || own.frozen, M); g.restore(); // the skin marks its own picks
    if (f.S.pick?.type === 'mix' && !f.focus.place) { const q = own.pre.meets.find(x => x.m.id === f.S.pick.id), p = C.P(...q.at); if (p[2] > 0) ring(g, p[0], p[1], 12, '#e8b04b', 3); }
    if (own.failed && f.main) text(g, tx('loadFail'), f.W / 2, 22, { c: INK, o: 1 });
  },
  items: (f, pane) => [...f.D.sites.filter(s => seen(s, f.T)).map(s => ({ label: `${L(s.name)}${sep()}${fmtT(s.time)}`, pick: { type: 'site', id: s.id } })),
    ...f.D.species.filter(s => (EX.MODES[f.view] || EX.MODES.steps).routes && pane.own.layers.route && aliveAt(s, f.T) && pane.own.ex.routes.some(q => q.sp === s.id && q.T[0] >= f.T)).map(s => ({ label: short(s.name), pick: { type: 'sp', id: s.id } }))]
};
