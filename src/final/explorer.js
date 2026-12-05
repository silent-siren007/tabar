// Globe skins: the two modes of Al's artifact globe («کره‌ی تبار، دو حالت», #explorer; its gallery.js MODES), drawn on the
// dashboard's own camera and data. «رد پا»: a thin line for the route walked so far with footsteps only at its head, lamps on
// the sample's globe. «ستون‌ها»: the navy lamp globe, a column on every site as tall as its age, no routes. Ported from its
// src/globe.js draw(): sphere with shadow, graticule, shelves, land, ice, range washes, limb shading, lamps, fresh-site names.
// Colours are the artifact's tokens: "cave" for the dark dashboard, "atlas" if the page ever turns light; its species colours
// are the artifact's own (group tokens). The camera follows time as the artifact's did (buildCam / camAt).
import { L } from '../i18n.js';
import { aliveAt } from './rules.js';
import { TAU, clamp, mix, rgba, rtl } from './draw.js';

const RAD = Math.PI / 180;
const PAL = {
  cave: { globeA: '#2D2821', globeB: '#191613', land: '#93896E', line: '#3B352C', ochre: '#E2AE4A', ink: '#EEE7D9', muted: '#A39982', surface: '#23201A', ice: '#D9DEE0', dark: true,
    c: { line: '#E46F45', aus: '#B99673', par: '#8FB07C', nea: '#6FA8D6', den: '#9C97E0', flo: '#E2AE4A', nal: '#9BA3A6', ere: '#EE9466', hab: '#D88BAE', hei: '#D4B07A', sap: '#E46F45', ard: '#C7BC8A' } },
  atlas: { globeA: '#F7F8F5', globeB: '#D6DBD5', land: '#7C8884', line: '#D2D7D2', ochre: '#B07A22', ink: '#1A2224', muted: '#667074', surface: '#FAFAF8', ice: '#FFFFFF', dark: false,
    c: { line: '#A8392A', aus: '#8B6B4C', par: '#5F7A52', nea: '#33658A', den: '#5B579A', flo: '#B07A22', nal: '#6F767A', ere: '#B4562F', hab: '#9A4F6E', hei: '#7A5A2E', sap: '#A8392A', ard: '#7D7247' } }
};
// the artifact's colour key of each species: its own token where it had one, else its group's
const KEY = { sahelanthropus: 'line', orrorin: 'line', ardipithecus: 'ard', anamensis: 'aus', afarensis: 'aus', kenyanthropus: 'aus', deyiremeda: 'aus', africanus: 'aus', aethiopicus: 'par', garhi: 'aus',
  habilis: 'hab', boisei: 'par', robustus: 'par', rudolfensis: 'line', sediba: 'aus', erectus: 'ere', antecessor: 'line', heidelbergensis: 'hei', neanderthals: 'nea', naledi: 'nal', sapiens: 'sap',
  denisovans: 'den', floresiensis: 'flo', luzonensis: 'flo' };
// Read once and kept: a style lookup every frame forces the browser to work out the page's styles. Forgotten when the theme or
// the language can have changed it.
let pal = null; const forget = () => { pal = null; };
if (typeof document !== 'undefined') { // qa/final-rules.mjs imports this file in node
  new MutationObserver(forget).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir', 'class', 'style', 'data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', forget); }
export const palette = () => pal || (pal = (getComputedStyle(document.documentElement).colorScheme || '').trim() === 'light' ? PAL.atlas : PAL.cave);
const spCol = (c, id) => c.c[KEY[id]] || c.ochre;
// The artifact's two modes (gallery.js MODES), and the ground of its navy lamp globe (globe.js GND.navy).
export const MODES = { steps: { foot: 'lead', lamp: 'glow', cols: false, routes: true, fa: 'رد پا', en: 'Footsteps' }, cols: { foot: 'lead', lamp: 'navy', cols: true, routes: false, fa: 'ستون‌ها', en: 'Columns' } };
const GND = { navy: { globeA: '#0d1420', globeB: '#04060a', land: '#141c29', edge: 'rgba(34,48,70,.4)', rim: '#5b7fb5', line: '#22304666' } };

// ---------- small maths ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixRGB = (a, b, wa) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v * wa + B[i] * (1 - wa))).join(',')})`; };
const mixHex = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v * k + hex(b)[i] * (1 - k)).toString(16).padStart(2, '0')).join('');
const L0 = Math.log(7e6), L1 = Math.log(1e4);
export const fOf = T => (L0 - Math.log(clamp(T * 1e6, 1e4, 7e6))) / (L0 - L1); // the artifact's time axis (log years)
const Tof = f => Math.exp(L0 - f * (L0 - L1)) / 1e6;
const vec = ([lo, la]) => { const f = la * RAD, l = lo * RAD, c = Math.cos(f); return [c * Math.cos(l), c * Math.sin(l), Math.sin(f)]; };
const ang = (a, b) => { const A = vec(a), B = vec(b); return Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)); };
function slerp(a, b, k) {
  const A = vec(a), B = vec(b), d = ang(a, b); if (d < 1e-9) return [a[0], a[1]];
  const p = Math.sin((1 - k) * d) / Math.sin(d), q = Math.sin(k * d) / Math.sin(d), v = [0, 1, 2].map(i => p * A[i] + q * B[i]);
  return [Math.atan2(v[1], v[0]) / RAD, Math.asin(clamp(v[2], -1, 1)) / RAD];
}

// ---------- worked out once ----------
// A route as the artifact kept it: dense points every ≤ 1.2° along great circles, each with its share of the length and its time.
export function prepare(D) {
  const routes = D.routes.map(r => {
    const w = r.pts, pts = [[w[0][0], w[0][1]]], us = [0], Ts = [w[0][2]]; let tot = 0;
    for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], d = ang(a, b), n = Math.max(1, Math.ceil(d / (1.2 * RAD)));
      for (let k = 1; k <= n; k++) { pts.push(slerp(a, b, k / n)); us.push(tot + d * k / n); Ts.push(mix(a[2], b[2], k / n)); } tot += d; }
    return { r, sps: r.species, sp: r.species[0], pts, u: us.map(x => tot ? x / tot : 0), T: Ts, tot, debated: r.certainty?.en === 'debated', st: {}, fb: fOf(Ts.at(-1)), mid: pts[pts.length >> 1] };
  });
  const sites = D.sites.map(s => ({ s, f: fOf(s.time), young: Math.min(...s.range) }));
  // a site flares again when the head of a route of its species passes near it (450 km)
  for (const x of sites) { x.pass = []; for (const q of routes) { if (!q.sps.some(id => x.s.species.includes(id))) continue; let b = null;
    q.pts.forEach((p, i) => { const d = ang(p, x.s.place) * 6371; if (d < 450 && (!b || d < b[0])) b = [d, fOf(q.T[i])]; }); if (b && b[1] >= x.f) x.pass.push(b[1]); } }
  return { routes, sites };
}
// how far along its length a route has walked at time T: 0 before it starts, 1 after it ends
function progress(q, T) {
  const t = q.T; if (T > t[0]) return 0; if (T <= t.at(-1)) return 1;
  let j = 0; while (j < t.length - 2 && t[j + 1] > T) j++;
  return q.u[j] + (q.u[j + 1] - q.u[j]) * clamp((t[j] - T) / ((t[j] - t[j + 1]) || 1));
}
export const headAt = (q, T) => { const p = progress(q, T); return p > 0 && p < 1 ? at(q, p) : null; }; // a route's walking head, or null
function at(q, p) { let j = 0; while (j < q.u.length - 2 && q.u[j + 1] < p) j++; return slerp(q.pts[j], q.pts[j + 1], clamp((p - q.u[j]) / ((q.u[j + 1] - q.u[j]) || 1))); }
// fixed places on the sphere, so a step never slides while the globe turns
function steps(q, dg) {
  if (q.st[dg]) return q.st[dg];
  const n = Math.max(2, Math.round(q.tot / RAD / dg)), o = []; for (let i = 0; i <= n; i++) o.push([at(q, i / n), i / n]);
  return (q.st[dg] = o);
}
function life(D, q, f) { // 1 while a species of the route lives, fading after the last one is gone
  let b = null; for (const id of q.sps) { const s = D.sp(id); if (s) b = b === null ? s.end : Math.min(b, s.end); }
  if (b === null || b <= 0) return 1; const fe = fOf(b); return f <= fe ? 1 : clamp(1 - (f - fe) / .03);
}

// ---------- the camera follows time (the artifact's buildCam): toward new sites and walking route heads, smoothed ----------
function buildCam(ex) {
  const N = 260, raw = []; let prev = vec([30, 5]);
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), T = Tof(f), v = [0, 0, 0], add = (ll, w) => { if (w < 1e-4) return; const c = vec(ll); v[0] += c[0] * w; v[1] += c[1] * w; v[2] += c[2] * w; };
    for (const x of ex.sites) { const df = f - x.f; add(x.s.place, df >= 0 ? Math.exp(-Math.pow(df / .05, 2)) + .04 : .5 * Math.exp(-Math.pow(df / .015, 2))); }
    for (const q of ex.routes) { const p = progress(q, T); if (p > 0 && p < 1) { add(at(q, p), 2.6); add(q.mid, .6); } else if (p >= 1) add(q.pts.at(-1), 2.2 * Math.exp(-Math.pow((f - q.fb) / .04, 2))); }
    const m = Math.hypot(...v); raw.push(m > 1e-6 ? v.map(x => x / m) : prev); prev = raw.at(-1);
  }
  return raw.map((_, i) => { const v = [0, 0, 0];
    for (let k = -12; k <= 12; k++) { const j = clamp(i + k, 0, N - 1), w = Math.exp(-k * k / 40); for (let d = 0; d < 3; d++) v[d] += raw[j][d] * w; }
    return [Math.atan2(v[1], v[0]) / RAD, clamp(Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD * .85 + 4, -24, 42)]; });
}
// the centre [lon, lat] the camera looks at, at time T
export function camAt(ex, T) {
  const C = ex.cam || (ex.cam = buildCam(ex)), x = clamp(fOf(T)) * (C.length - 1), i = Math.floor(x), u = x - i, a = C[i], b = C[Math.min(C.length - 1, i + 1)];
  return [((a[0] + (((b[0] - a[0]) + 540) % 360 - 180) * u) + 540) % 360 - 180, a[1] + (b[1] - a[1]) * u];
}

// ---------- one footprint (the artifact's SOLE + toes, style 'print') ----------
const SOLE = 'M-.5 0C-.5-.15-.33-.17-.18-.14C0-.12.1-.22.22-.2C.32-.18.31 0 .28.1C.26.2.16.22.08.17C-.02.11-.1.05-.2.1C-.32.16-.5.14-.5 0Z';
const TOES = [[.4, .13, .09, .068], [.435, .015, .052, .042], [.41, -.065, .046, .038], [.365, -.135, .04, .034], [.31, -.195, .034, .03]];
let FULL = null;
function foot() { if (!FULL) { FULL = new Path2D(SOLE); for (const q of TOES) { FULL.moveTo(q[0] + q[2], q[1]); FULL.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); } } return FULL; }
function print(g, col, c, a) {
  const P = foot(); g.globalAlpha = a * .38; g.fillStyle = c.dark ? '#0b0907' : '#fff'; g.save(); g.scale(1.1, 1.22); g.fill(P); g.restore();
  const k = c.dark ? mixHex(col, '#ffffff', .8) : col; g.globalAlpha = a * .8; g.fillStyle = k; g.fill(P);
  g.globalAlpha = a * .3; g.beginPath(); g.ellipse(-.36, 0, .12, .105, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(.15, -.01, .13, .165, .1, 0, 7); g.fill();
}
// style 'lead' (the artifact's «خط، با گام در سر راه»): a thin line for the part walked so far, prints only on the last 8 steps
function feet(g, C, q, p, o, c) {
  const R = C.r, dg = R > 900 ? 1.6 : R > 520 ? 2.6 : R > 240 ? 3.9 : R > 150 ? 5.5 : 8, st = steps(q, dg), px = dg * RAD * R, Lf = clamp(px * .9, 12, 23), w = clamp(px * .2, 2.2, 5);
  let last = -1; while (last < st.length - 1 && st[last + 1][1] <= p + 1e-9) last++;
  const part = []; for (let i = 0; i < q.pts.length && q.u[i] <= p + 1e-9; i++) part.push(q.pts[i]); if (p < 1) part.push(at(q, p));
  g.beginPath(); curve(g, C, part); g.strokeStyle = o.col; g.globalAlpha = (o.dim ? .15 : .45) * o.life; g.lineWidth = 1.1; g.setLineDash(q.debated ? [4, 3] : []); g.stroke(); g.setLineDash([]);
  for (let i = Math.max(0, last - 7); i <= last; i++) {
    const s = C.P(...st[i][0]); if (s[2] < .015) continue;
    const nx = C.P(...st[Math.min(i + 1, st.length - 1)][0]), pv = C.P(...st[Math.max(0, i - 1)][0]);
    const an = Math.atan2(nx[1] - pv[1], nx[0] - pv[0]), sd = i % 2 ? 1 : -1, back = last - i, rec = p < 1 ? Math.exp(-back / 14) : 0;
    const fs = clamp(Math.hypot(nx[0] - pv[0], nx[1] - pv[1]) / (2 * px || 1), .35, 1), a = (o.dim ? .16 : o.emph ? 1 : .78 + .22 * rec - .3 * o.age) * o.life * (.55 + .45 * fs);
    g.save(); g.translate(s[0] - Math.sin(an) * sd * w, s[1] + Math.cos(an) * sd * w); g.rotate(an + sd * .09); g.scale(Lf * fs, Lf * -sd); print(g, o.col, c, a * (1 - back / 9)); g.restore();
  }
  g.globalAlpha = 1;
}
// columns (the artifact's drawColumns): from each site a column as tall as its age (cube root), growing when it appears
function columns(g, C, f, ex, c, pane) {
  const ff = fOf(f.T), R = C.r, A = [];
  for (const x of ex.sites) { if (ff < x.f) continue; const a = C.P(...x.s.place), gr = clamp((ff - x.f + .012) / .03), k = 1 + .62 * Math.cbrt((x.s.time * 1e6 || 1e4) / 7e6) * gr * gr * (3 - 2 * gr);
    A.push({ x, a, z: a[2], b: [C.cx + (a[0] - C.cx) * k, C.cy + (a[1] - C.cy) * k] }); }
  for (const q of A.sort((p, r) => p.z - r.z)) {
    const s = q.x.s, col = s.species.length ? spCol(c, s.species[0]) : c.ochre; g.globalAlpha = 1;
    if (q.z < -.12) { if (Math.hypot(q.b[0] - C.cx, q.b[1] - C.cy) < R) continue; g.globalAlpha = .35; }
    const gr = g.createLinearGradient(q.a[0], q.a[1], q.b[0] + .01, q.b[1] + .01); gr.addColorStop(0, rgba(col, .15)); gr.addColorStop(1, col);
    g.beginPath(); g.moveTo(q.a[0], q.a[1]); g.lineTo(q.b[0], q.b[1]); g.strokeStyle = gr; g.lineWidth = f.main ? 5 : 2.4; g.lineCap = 'round'; g.stroke();
    const live = f.T >= q.x.young - 1e-9 || ff - q.x.f < .012; g.fillStyle = live ? '#fff' : col; g.beginPath(); g.arc(q.b[0], q.b[1], live ? (f.main ? 6 : 3) : (f.main ? 3.4 : 1.8), 0, TAU); g.fill(); g.globalAlpha = 1;
    if (q.z > -.12) pane.hit(q.b[0], q.b[1], 11, { type: 'site', id: s.id }, L(s.name));
  }
}

// ---------- the sphere's parts ----------
function circle(g, C, r = C.r) { g.beginPath(); g.arc(C.cx, C.cy, r, 0, TAU); }
// a line on the sphere: only its front part
function curve(g, C, pts) { let on = false; for (const q of pts) { const p = C.P(q[0], q[1]); if (p[2] < 0) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } }
const GRAT = (() => { const o = [], span = (a, b) => Array.from({ length: Math.round((b - a) / 2) + 1 }, (_, i) => a + i * 2);
  for (let lo = -180; lo < 180; lo += 30) o.push(span(-80, 80).map(la => [lo, la]));
  for (const lo of [-180, -90, 0, 90]) { o.push(span(-90, -80).map(la => [lo, la])); o.push(span(80, 90).map(la => [lo, la])); }
  for (let la = -60; la <= 60; la += 30) o.push(span(-180, 180).map(lo => [lo, la]));
  return o; })();
// A ring cut at the horizon: its front part, closed along the limb from where it leaves to where it comes back (the shorter way),
// so nothing folds over. A ring wholly behind adds nothing. Land is filled one polygon at a time, its holes open (even-odd).
export function ringPath(g, C, r) {
  const P = r.map(q => C.at(q[0], q[1])), n = P.length, s = P.findIndex(p => p[2] >= 0); if (s < 0) return false;
  const X = p => C.cx + p[0] * C.r, Y = p => C.cy - p[1] * C.r, cut = (a, b) => { const t = a[2] / (a[2] - b[2]), x = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1]), l = Math.hypot(x, y) || 1; return [x / l, y / l, 0]; };
  const ang = p => Math.atan2(-p[1], p[0]); let out = null;
  g.moveTo(X(P[s]), Y(P[s]));
  for (let k = 0; k < n; k++) { const a = P[(s + k) % n], b = P[(s + k + 1) % n];
    if (a[2] >= 0 && b[2] >= 0) g.lineTo(X(b), Y(b));
    else if (a[2] >= 0) { const c = cut(a, b); g.lineTo(X(c), Y(c)); out = ang(c); }
    else if (b[2] >= 0) { const c = cut(a, b), a2 = ang(c); if (out !== null) { const d = ((a2 - out) % TAU + TAU * 1.5) % TAU - Math.PI; g.arc(C.cx, C.cy, C.r, out, a2, d < 0); } g.lineTo(X(c), Y(c)); g.lineTo(X(b), Y(b)); out = null; } }
  g.closePath(); return true;
}
// the palaeo-coastline without the straight lon/lat edges of the extraction window
function coastEdge(ring) {
  const runs = []; let cur = [];
  for (let i = 1; i < ring.length; i++) { const a = ring[i - 1], b = ring[i], straight = (Math.abs(a[0] - b[0]) < 1e-6 || Math.abs(a[1] - b[1]) < 1e-6) && Math.hypot(a[0] - b[0], a[1] - b[1]) > .3;
    if (straight) { if (cur.length > 1) runs.push(cur); cur = []; continue; } if (!cur.length) cur.push(a); cur.push(b); }
  if (cur.length > 1) runs.push(cur); return runs;
}
export function seaAt(geo, T) { const a = geo.sea.series; if (T > a.at(-1)[0]) return null; let i = 0; while (i < a.length - 2 && a[i + 1][0] < T) i++; return mix(a[i][1], a[i + 1][1], clamp((T - a[i][0]) / (a[i + 1][0] - a[i][0]))); }
export const iceNow = (x, T) => x.t[0] === x.t[1] ? Math.abs(T - x.t[0]) < .0012 : T <= x.t[0] && T >= x.t[1];

function declutter(vis, minD) {
  const used = [];
  for (let i = 0; i < vis.length; i++) { if (used[i]) continue; const grp = [i];
    for (let j = i + 1; j < vis.length; j++) if (!used[j] && Math.abs(vis[j].ox - vis[i].ox) < minD && Math.abs(vis[j].oy - vis[i].oy) < minD) grp.push(j);
    if (grp.length < 2) continue; let cx = 0, cy = 0; for (const k of grp) { used[k] = 1; cx += vis[k].ox; cy += vis[k].oy; } cx /= grp.length; cy /= grp.length;
    const rad = 6 + grp.length * 1.6; grp.forEach((k, n) => { const a = -Math.PI / 2 + n * TAU / grp.length; vis[k].x = cx + Math.cos(a) * rad; vis[k].y = cy + Math.sin(a) * rad; }); }
}
// names in small boxes; a box never covers another one, nor the boxes in `keep` (the sea gauge). Returns the boxes drawn.
export function labels(g, list, c, W, H, keep = []) {
  const r2l = rtl(), boxes = [...keep], out = []; g.textBaseline = 'middle'; g.direction = r2l ? 'rtl' : 'ltr';
  const hit = b => boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
  for (const l of list.sort((a, b) => b.pri - a.pri)) {
    if (!l.text) continue; g.font = '600 12px Vazirmatn,system-ui,sans-serif';
    const w = g.measureText(l.text).width, h = 22, left = r2l ? l.x - 12 - w - 14 > 4 : l.x + 12 + w + 14 > W - 4;
    let bx = clamp(left ? l.x - 12 - w - 14 : l.x + 12, 4, W - w - 18), by = clamp(l.y - h / 2, 4, H - h - 4), box = [bx, by, bx + w + 14, by + h];
    for (const q of keep) if (l.sel && box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]) { by = Math.max(4, q[1] - h - 4); box = [bx, by, bx + w + 14, by + h]; }
    if (!l.sel && hit(box)) continue; boxes.push(box); out.push(box);
    g.globalAlpha = .94; g.fillStyle = c.surface; g.beginPath(); g.roundRect ? g.roundRect(bx, by, w + 14, h, 7) : g.rect(bx, by, w + 14, h); g.fill();
    if (l.sel) { g.strokeStyle = c.ink; g.lineWidth = 1; g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = c.ink; g.textAlign = 'center'; g.fillText(l.text, bx + (w + 14) / 2, by + h / 2 + 1);
  }
  g.globalAlpha = 1; g.textBaseline = 'alphabetic'; return out;
}

// ---------- the whole picture ----------
// own: { land, geo, borders, layers, ex: prepare(D), gaugeBox }; t: seconds for small motion (0 when still or frozen); M: a MODES entry
export function draw(g, f, pane, C, own, t, still, M = MODES.steps) {
  const G0 = GND[M.lamp] || null, c = G0 ? { ...palette(), globeA: G0.globeA, globeB: G0.globeB, line: G0.line, surface: '#0b0d10', ink: '#ece8de', dark: true } : palette();
  const D = f.D, R = C.r, ff = fOf(f.T), on = own.layers, ex = own.ex, now = t * 1000, soft = M.lamp === 'glow';
  const spSel = f.S.pick?.type === 'sp' ? f.S.pick.id : null, siteSel = f.S.pick?.type === 'site' ? f.S.pick.id : null;
  g.lineJoin = g.lineCap = 'round'; let q;
  // sphere + soft shadow, then the lit face
  g.save(); g.shadowColor = c.dark ? 'rgba(0,0,0,.55)' : 'rgba(26,34,36,.16)'; g.shadowBlur = R * .12; g.shadowOffsetY = R * .03; circle(g, C); g.fillStyle = c.globeB; g.fill(); g.restore();
  if (G0?.rim) { q = g.createRadialGradient(C.cx, C.cy, R * .96, C.cx, C.cy, R * 1.16); q.addColorStop(0, rgba(G0.rim, .35)); q.addColorStop(1, rgba(G0.rim, 0)); circle(g, C, R * 1.16); g.fillStyle = q; g.fill(); }
  q = g.createRadialGradient(C.cx - R * .35, C.cy - R * .4, R * .05, C.cx, C.cy, R); q.addColorStop(0, c.globeA); q.addColorStop(1, c.globeB); circle(g, C); g.fillStyle = q; g.fill();
  g.beginPath(); for (const l of GRAT) curve(g, C, l); g.strokeStyle = c.line; g.globalAlpha = .9; g.lineWidth = .6; g.stroke(); g.globalAlpha = 1;
  // shelves dried by a low sea go under today's land
  const m = own.geo ? seaAt(own.geo, f.T) : null;
  if (on.ice && m !== null) for (const x of own.geo.land.items) { const s = x.stages.filter(z => m <= z.m && z.ring.length >= 25).sort((a, b) => a.m - b.m)[0]; if (!s) continue; // outlines under 25 points are too coarse to draw (Sunda at −40 m looked like an arrow)
    g.beginPath(); if (!ringPath(g, C, s.ring)) continue; g.globalAlpha = c.dark ? .66 : .6; g.fillStyle = mixRGB(c.land, c.ochre, .82); g.fill();
    g.beginPath(); for (const e of coastEdge(s.ring)) curve(g, C, e); g.globalAlpha = .45; g.strokeStyle = rgba(c.ochre, .8); g.lineWidth = .8; g.stroke(); g.globalAlpha = 1; }
  if (own.landPolys) { g.fillStyle = G0 ? G0.land : mixRGB(c.land, c.globeA, c.dark ? .66 : .72); g.strokeStyle = G0 ? G0.edge : mixRGB(c.land, c.globeB, c.dark ? .8 : .9); g.lineWidth = .6;
    for (const P of own.landPolys) { if (P[0].length < (f.main ? 6 : 12)) continue; g.beginPath(); if (!ringPath(g, C, P[0])) continue; for (const h of P.slice(1)) ringPath(g, C, h); g.fill('evenodd'); g.stroke(); } }
  if (on.ice && own.geo) for (const x of own.geo.ice.items) { if (!iceNow(x, f.T)) continue; g.beginPath(); if (!ringPath(g, C, x.ring)) continue;
    g.globalAlpha = c.dark ? .78 : .92; g.fillStyle = c.ice; g.fill(); g.globalAlpha = .75; g.strokeStyle = rgba(c.c.nea, c.dark ? .8 : .55); g.lineWidth = .9; g.stroke(); g.globalAlpha = 1; }
  // range washes: the soft patches of the first globe gallery
  if (on.range) { g.save(); circle(g, C); g.clip(); if (G0) g.globalCompositeOperation = 'lighter';
    for (const s of D.species) { if (!aliveAt(s, f.T)) continue; const col = spCol(c, s.id);
      for (const r of s.ranges) { if (r[3] < f.T) continue; const p = C.P(r[0], r[1]); if (p[2] < -.15) continue; const rr = R * Math.sin(Math.min(80, r[2]) * RAD);
        g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(p[1] - C.cy, p[0] - C.cx)); g.scale(Math.max(.12, Math.abs(p[2])), 1);
        const d = g.createRadialGradient(0, 0, rr * .15, 0, 0, rr); d.addColorStop(0, rgba(col, .42)); d.addColorStop(.75, rgba(col, .27)); d.addColorStop(1, rgba(col, 0)); g.fillStyle = d; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fill(); g.restore(); } }
    g.restore(); }
  if (on.borders && own.borders) { g.beginPath(); for (const b of own.borders) curve(g, C, b); g.strokeStyle = c.ink; g.globalAlpha = .38; g.lineWidth = .7; g.stroke(); g.globalAlpha = 1; }
  // limb shading and highlight
  g.save(); circle(g, C); g.clip();
  q = g.createRadialGradient(C.cx, C.cy, R * .62, C.cx, C.cy, R); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, c.dark ? 'rgba(0,0,0,.38)' : 'rgba(30,40,44,.13)'); g.fillStyle = q; g.fillRect(C.cx - R, C.cy - R, 2 * R, 2 * R);
  if (!G0?.rim) { q = g.createRadialGradient(C.cx - R * .42, C.cy - R * .48, 0, C.cx - R * .42, C.cy - R * .48, R * .9); q.addColorStop(0, c.dark ? 'rgba(255,240,210,.07)' : 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(C.cx - R, C.cy - R, 2 * R, 2 * R); }
  g.restore(); circle(g, C); g.strokeStyle = c.line; g.lineWidth = 1; g.stroke();

  const names = [];
  // routes: a line walked so far, footprints at its head, a soft light at the walking head
  if (M.routes && on.route) for (const r of ex.routes) {
    const p = progress(r, f.T); if (p <= 0) continue; const lf = life(D, r, ff); if (lf <= .01) continue;
    const col = spCol(c, r.sp), dim = spSel && !r.sps.includes(spSel), emph = !!spSel && !dim, age = p >= 1 ? clamp((ff - fOf(r.T.at(-1))) / .12) : 0;
    feet(g, C, r, p, { col, dim, emph, life: lf, age }, c);
    const h = C.P(...at(r, p)); if (p < 1 && h[2] > .015) { const ph = still ? .5 : (now / 1100) % 1, rr = 9 + ph * 5; q = g.createRadialGradient(h[0], h[1], 0, h[0], h[1], rr); q.addColorStop(0, rgba(col, .55)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.beginPath(); g.arc(h[0], h[1], rr, 0, TAU); g.fill();
      if (aliveAt(D.sp(r.sp), f.T)) pane.hit(h[0], h[1], 10, { type: 'sp', id: r.sp }, L(r.r.name)); }
  }
  // sites: lamps that light at their own time; overlapping ones are fanned out
  const vis = []; for (const x of ex.sites) { if (f.T > Math.max(x.s.time, x.s.range[0]) + 1e-9) continue; const p = C.P(...x.s.place); if (p[2] < .015) continue; vis.push({ x, ox: p[0], oy: p[1] }); }
  const pos = vis.map(v => ({ ox: v.ox, oy: v.oy, x: v.ox, y: v.oy })); if (f.main) declutter(pos, 7);
  const rr = clamp(R / 72, 3, 4.6), Rl = Math.min(R, 420);
  vis.forEach((v, i) => {
    const s = v.x.s, X = pos[i].x, Y = pos[i].y, col = s.species.length ? spCol(c, s.species[0]) : c.ochre, sel = siteSel === s.id, dim = !!spSel && !s.species.includes(spSel), fresh = ff - v.x.f < .035;
    if (f.main && (X !== v.ox || Y !== v.oy)) { g.globalAlpha = .6; g.strokeStyle = c.muted; g.lineWidth = .7; g.beginPath(); g.moveTo(v.ox, v.oy); g.lineTo(X, Y); g.stroke(); g.fillStyle = c.muted; g.beginPath(); g.arc(v.ox, v.oy, 1.1, 0, TAU); g.fill(); }
    if (f.main && fresh && !still) { const ph = (now / 1500 + v.x.f * 37) % 1; g.globalAlpha = (1 - ph) * .7; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, rr + 2 + ph * 13, 0, TAU); g.stroke(); }
    const live = f.T >= v.x.young - 1e-9 || ff - v.x.f < .012; let fr = Math.exp(-Math.pow(Math.max(0, ff - v.x.f) / .03, 2)); for (const z of v.x.pass) if (ff >= z) fr = Math.max(fr, .8 * Math.exp(-Math.pow((ff - z) / .02, 2)));
    const fl = live && !still ? 1 + .12 * Math.sin(now / 200 + i * 2) : 1, rad = Rl * (live ? .1 : .05) * (soft ? .8 : 1) * fl + fr * Rl * .05, a = clamp(.5 * (live ? 1 : .28) + .15 * fr) * (soft ? .8 : 1) * (dim ? .35 : 1);
    q = g.createRadialGradient(X, Y, 0, X, Y, rad); q.addColorStop(0, rgba(col, a * (c.dark ? 1 : .9))); q.addColorStop(1, rgba(col, 0));
    g.save(); if (c.dark) g.globalCompositeOperation = G0 ? 'lighter' : 'screen'; g.globalAlpha = 1; g.fillStyle = q; g.beginPath(); g.arc(X, Y, rad, 0, TAU); g.fill(); g.restore();
    g.globalAlpha = dim ? .35 : 1; g.fillStyle = live ? (c.dark ? '#fff6e0' : col) : col; g.beginPath(); g.arc(X, Y, live ? 3.4 : 1.9, 0, TAU); g.fill(); if (live && !c.dark) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
    const r0 = rr * (sel ? 1.45 : fresh ? 1.2 : 1) * (dim ? .8 : 1);
    if (sel) { g.globalAlpha = 1; g.strokeStyle = c.ink; g.lineWidth = 1.6; g.beginPath(); g.arc(X, Y, r0 + 5, 0, TAU); g.stroke(); g.strokeStyle = col; g.globalAlpha = .5; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, r0 + 8.5, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; pane.hit(X, Y, 11, { type: 'site', id: s.id }, L(s.name));
    if (f.main) { if (sel) names.push({ x: X, y: Y, text: L(s.name), pri: 10, sel: true }); else if (fresh && !dim) names.push({ x: X, y: Y, text: L(s.name), pri: 5 + v.x.f, fresh: true }); }
  });
  // a picked place that is not a site (a moment, an output, a meeting with a site): the artifact's selection rings
  if (f.focus.place && !siteSel) { const p = C.P(...f.focus.place); if (p[2] > 0) { const r0 = rr * 1.45; g.strokeStyle = c.ink; g.lineWidth = 1.6; g.beginPath(); g.arc(p[0], p[1], r0 + 5, 0, TAU); g.stroke(); g.strokeStyle = c.ochre; g.globalAlpha = .5; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], r0 + 8.5, 0, TAU); g.stroke(); g.globalAlpha = 1; } }
  if (M.cols) columns(g, C, f, ex, c, pane);
  if (!f.main) { own.labels = []; return; }
  const shown = names.filter(n => n.sel).concat(names.filter(n => n.fresh).sort((a, b) => b.pri - a.pri).slice(0, f.W < 560 ? 2 : 3));
  own.labels = labels(g, shown, c, f.W, f.H, own.gaugeBox ? [own.gaugeBox] : []);
}
