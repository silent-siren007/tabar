// Brain and mind. All together: the brain of our line (or the pick) with the regions fossils say something about, everyone
// else's brain on one scale, the tool of the moment and seven rivers of the mind. Size and shape: two curves. Symphony: the
// rivers alone (with their own sound, see sound.js).
import { L, num, fmtT, sep } from '../i18n.js';
import { toPos, toTime, onLine, round10, LINE } from './time.js';
import { aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { INK, MUT as MUTED, LINE as RULE, TAU, mix, dot, ring, glow, text } from './draw.js';
import { pic, angles, blend, deg, p3, smooth, BRAIN_CREDIT } from './pictures.js';

const RAD = Math.PI / 180, FULL = 1350, PINK = '#e2557a', lineIds = LINE.map(l => l[0]);
// Design colours, one per area of the mind and one per region of the brain.
const AREA = { tools: '#e8b04b', fire: '#f0613e', diet: '#8fbf5a', social: '#58b7c9', language: '#a98be0', symbols: '#f08bb4', culture: '#e8e2d2' };
const REGION = { occ: '#58b7c9', frontal: '#e8b04b', broca: '#f08bb4', parietal: '#8fbf5a', globe: PINK, child: '#c9c2b4' };
const CENTRE = { broca: [.5, .1, .4], frontal: [.18, .42, .55], parietal: [.36, .25, -.55], occ: [.2, -.2, -.82] }, LIT = Object.keys(CENTRE);
const GRADE = { direct: 1, inferred: .6, debated: .34 };
const REG = { broca: { fa: 'زیرین پیشانی', en: 'Inferior frontal' }, occ: { fa: 'پس‌سر', en: 'Occipital' }, parietal: { fa: 'آهیانه', en: 'Parietal' }, frontal: { fa: 'پیشانی', en: 'Frontal' }, globe: { fa: 'گردی', en: 'Roundness' }, child: { fa: 'کودکی دراز', en: 'Long childhood' } };

// No modern folds before Homo, and the round shape of Homo sapiens: both are schematic.
const smoothAt = T => smooth((T - 1.9) / .6), roundAt = T => T >= .3 ? 0 : smooth((toPos(T) - toPos(.3)) / (toPos(.035) - toPos(.3)));
const lookOf = (s, T) => ({ smooth: ['habilis', 'rudolfensis'].includes(s.id) ? .3 : ['earliest', 'australopiths', 'paranthropus'].includes(s.family) ? 1 : 0, round: s.id === 'sapiens' ? roundAt(T) : 0 });
const ccAt = (D, T) => onLine(D.sp, T).cc, open = (o, T) => o.time >= T - 1e-9;

// A region mask in one colour, kept.
const tints = new Map();
function tint(id, a, col) { const key = id + a, had = tints.get(key); if (had) return had; const o = pic(`brain/${id}/${p3(a)}`); if (!o.ok) return null;
  const c = document.createElement('canvas'); c.width = c.height = 360; const x = c.getContext('2d'); x.drawImage(o.im, 0, 0, 360, 360); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 360, 360); tints.set(key, c); return c; }
// Draws a brain; size is the pixels of 22 cm for a full-size one. Returns where a point of the brain lands.
function draw(g, x, y, size, cc, look, a, o = {}) {
  const sub = angles(a), s = size * Math.cbrt(cc / FULL), el = 1 - look.round, k = Math.abs(Math.sin(a * RAD)), W = s * (1 + .06 * el * k), H = s * (1 - .05 * el), al = o.al ?? 1, set = tag => sub.map(([m, w]) => [pic(`brain/${tag}/${p3(m)}`), w]);
  const q = Math.min(1, look.smooth * 1.6), b = smooth(1 - look.smooth); if (q > .01) blend(g, set('smooth'), x - W / 2, y - H / 2, W, H, al * q); if (b > .01) blend(g, set('base'), x - W / 2, y - H / 2, W, H, al * b);
  for (const [id, v] of o.lit || []) for (const [m, w] of sub) { const c = tint(id, m, REGION[id]); if (!c) continue; g.globalCompositeOperation = 'overlay'; g.globalAlpha = v * .6 * w * al; g.drawImage(c, x - W / 2, y - H / 2, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = v * .3 * w * al; g.drawImage(c, x - W / 2, y - H / 2, W, H); }
  g.globalAlpha = 1; const C = Math.cos(a * RAD), N = Math.sin(a * RAD);
  return (p, side) => { const X = p[0] * side; return [x + (X * C + p[2] * N) * W / 2.2, y - (p[1] - .25) * H / 2.2, p[2] * C - X * N]; };
}

const byOf = (f, o) => f.D.makers[o.id].species, far = f => f.S.pick && !f.focus.line && f.S.pick.type !== 'region' ? o => byOf(f, o).some(id => f.focus.species.includes(id)) ? 1 : .3 : () => 1;
const isPick = (f, type, id) => f.S.pick?.type === type && f.S.pick.id === id;
const evs = (D, a) => D.outputs.filter(o => o.area === a.id).sort((x, y) => y.time - x.time);

// Seven rivers: each rises at its first sign and swells with every one after it.
function rivers(g, f, pane, x0, y0, w, h, big) {
  const D = f.D, rh = h / 7, X = T => x0 + toPos(T) * w, end = X(f.T), fade = far(f), lanes = [];
  D.areas.forEach((a, i) => { const list = evs(D, a), n = list.filter(o => open(o, f.T)).length, y = y0 + rh * (i + .5), start = X(list[0].time), amp = n ? rh * (.06 + .28 * n / list.length) * .8 : 0; if (n) lanes.push(a.id);
    g.beginPath(); for (let k = 0; k <= 90; k++) { const u = k / 90, x = x0 + u * w, on = x >= start && x <= end; g.lineTo(x, y + (on ? Math.sin(u * (30 + i * 13) + f.t * (2 + i * .4)) * amp * smooth((x - start) / 60) * smooth((end - x) / 40) : 0)); }
    g.strokeStyle = n ? AREA[a.id] : RULE; g.lineWidth = n ? (big ? 2 : 1.2) : 1; g.stroke();
    for (const o of list) { if (!open(o, f.T)) continue; const x = X(o.time), r = big ? Math.min(5.5, rh * .3) : 2.2; g.globalAlpha = fade(o); if (o.certainty === 'debated') { dot(g, x, y, r, '#131115'); ring(g, x, y, r, AREA[a.id], big ? 2 : 1); } else dot(g, x, y, r, AREA[a.id]); if (isPick(f, 'out', o.id)) ring(g, x, y, r + 5, '#fff', 2.5); g.globalAlpha = 1;
      if (big) pane.hit(x, y, 10, { type: 'out', id: o.id }, `${L(a.name)}: ${L(o.name)}`); }
    if (big) text(g, L(a.name), x0 + 4, y - rh * .22, { a: 'left', c: n ? '#fff' : '#6b6470', z: Math.min(12, Math.max(10, rh * .5)), o: 1 }); });
  return lanes;
}
// The regions shown in colour: those of our line by now, or of a picked species on our line while it lives. The parietal
// change is described for Homo sapiens only.
const litNow = f => { const q = f.focus.shown[0]; return f.focus.line || (f.focus.shown.length === 1 && q.alive && lineIds.includes(q.sp.id)) ? f.D.regions.filter(r => LIT.includes(r.id) && f.T <= r.time + 1e-9 && (f.focus.line || r.id !== 'parietal' || q.sp.id === 'sapiens')) : []; };
const regHit = (pane, x, y, r) => pane.hit(x, y, 10, { type: 'region', id: r.id }, `${L(r.name)}${sep()}${L(r.certainty_label)}`);
const ccText = (f, q) => q.cc ? `${num(round10(q.cc))} ${tx('cc')}${!f.focus.line && q.sp.brain_estimated ? ' ≈' : ''}` : tx('unknown');

// ---- r2/brain: the side pane. A schematic brain after Al's artifact (src/brain.js, part a): its size follows our line (or the
// pick) by volume, a dashed outline is today's brain, dots stand for neurons (a model estimate: 86 billion scaled by volume,
// shown schematically), lobes are tinted where fossils say something. The only words are the volume. Along the bottom, the
// clay objects of the mind and of the moments join one by one as time reaches them, oldest first.
const NB_MODERN = 86; // billion neurons in a modern adult (Azevedo et al. 2009); others scaled by volume
let GEO = null;
function geo() {
  if (GEO) return GEO;
  const BP = new Path2D('M22,92C18,58 48,24 98,19C142,14 192,36 200,80C203,96 196,108 186,112C192,126 178,142 158,140C148,140 140,134 136,128C134,142 132,154 126,166L112,166C114,152 112,140 106,130C88,138 62,134 52,120C36,118 24,108 22,92Z');
  const CER = new Path2D('M50,118C44,134 60,152 84,153C104,153 114,142 108,128C88,138 62,134 50,118Z');
  const SUL = ['M106,20C103,44 112,68 124,98', 'M128,22C126,46 134,70 146,98', 'M156,114C132,108 104,98 72,84', 'M60,26C66,46 62,64 54,80',
    'M172,42C160,54 166,72 152,88', 'M140,124C120,122 100,118 82,108', 'M80,40C84,56 78,70 74,84', 'M186,70C176,76 170,84 160,92'].map(d => new Path2D(d));
  const poly = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
  // lobes of the artifact; the inferior frontal area (Broca's cap) is the low back corner of the frontal lobe
  const LOBE = { frontal: poly([[104, -10], [260, -10], [260, 112], [152, 112], [124, 100]]), parietal: poly([[56, -10], [104, -10], [124, 100], [74, 86], [54, 80]]),
    occ: poly([[-10, -10], [58, -10], [54, 80], [74, 86], [60, 160], [-10, 160]]), broca: poly([[136, 104], [150, 80], [178, 84], [190, 112], [152, 112]]) };
  const probe = document.createElement('canvas').getContext('2d'); let s = 7; // fixed seed: the same dots every time
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const NEU = []; for (let i = 0; i < 30000 && NEU.length < 430; i++) { const x = 20 + rnd() * 184, y = 16 + rnd() * 126; if (!probe.isPointInPath(BP, x, y)) continue; if (NEU.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 >= 21)) NEU.push([x, y]); }
  return GEO = { BP, CER, SUL, LOBE, NEU };
}
// R: the box; cc the volume; col the colour of the dots; lit [[region id, strength]]; round: the round shape of sapiens (halo)
function schematic(g, R, cc, col, lit, round, al = 1) {
  const { BP, CER, SUL, LOBE, NEU } = geo(), base = Math.min(R.w / 232, R.h / 176), k = Math.cbrt(cc / FULL), sc = base * k, n = Math.min(NEU.length, Math.round(NEU.length * cc / FULL));
  g.save(); g.translate(R.x + R.w / 2, R.y + R.h / 2); g.lineJoin = 'round';
  g.save(); g.scale(base, base); g.translate(-111, -92); g.setLineDash([3, 4]); g.lineWidth = 1.1 / base; g.strokeStyle = '#9a928c'; g.globalAlpha = al * (.6); g.stroke(BP); g.restore(); g.setLineDash([]);
  g.scale(sc, sc); g.translate(-111, -92);
  g.globalAlpha = al * (1); g.fillStyle = '#1b181e'; g.fill(CER); g.globalAlpha = al * (.5); g.strokeStyle = INK; g.lineWidth = 1 / sc; g.stroke(CER);
  g.save(); g.clip(CER); g.globalAlpha = al * (.22); g.lineWidth = .8 / sc; for (let y = 126; y < 156; y += 4.5) { g.beginPath(); g.moveTo(40, y); g.bezierCurveTo(70, y + 5, 90, y + 5, 116, y - 4); g.stroke(); } g.restore();
  g.globalAlpha = al * (1); g.fillStyle = '#1b181e'; g.fill(BP);
  g.save(); g.clip(BP);
  for (const [id, v] of lit) if (LOBE[id]) { g.globalAlpha = al * (.3 * v); g.fillStyle = REGION[id]; g.fill(LOBE[id]); }
  g.globalAlpha = al * (.22); g.strokeStyle = INK; g.lineWidth = 1.1 / sc; for (const p of SUL) g.stroke(p);
  g.globalAlpha = al * (.55); g.fillStyle = col; const r = 1.25 / k; for (let m = 0; m < n; m++) { g.beginPath(); g.arc(NEU[m][0], NEU[m][1], r, 0, TAU); g.fill(); }
  g.restore();
  g.globalAlpha = al * (1); g.strokeStyle = INK; g.lineWidth = 1.4 / sc; g.stroke(BP);
  if (round > .01) { g.globalAlpha = al * (.55 * round); g.strokeStyle = PINK; g.lineWidth = 4 / sc; g.stroke(BP); }
  g.restore(); g.globalAlpha = 1;
}
// The objects: the eight tools at their first sign, and every moment's object but the two that are already tools.
const objectsOf = D => { if (D._mindObjects) return D._mindObjects;
  return D._mindObjects = [...D.tools.map(q => ({ id: q.id, src: `tools/${q.id}`, time: D.out(q.out).time, pick: { type: 'out', id: q.out }, name: D.out(q.out).name })),
    ...D.moments.filter(m => !['tools', 'handaxe'].includes(m.id)).map(m => ({ id: m.id, src: `moments/${m.id}`, time: m.time, pick: { type: 'm', id: m.id }, name: m.name }))]
    .sort((a, b) => b.time - a.time); };
function shelf(g, f, pane) {
  const all = objectsOf(f.D), rows = (f.W - 16) / all.length < 22 ? 2 : 1, per = Math.ceil(all.length / rows), s = Math.min(26, (f.W - 16) / per), out = [], p = toPos(f.T);
  all.forEach((o, i) => { if (o.time < f.T - 1e-9) return; const row = Math.floor(i / per), x = 8 + s * (i % per + .5), y = f.H - 6 - s * (rows - row - .5), im = pic(o.src);
    out.push({ id: o.id, x, y, s }); if (im.ok) { g.globalAlpha = f.still ? 1 : .25 + .75 * smooth((p - toPos(o.time)) / .012); g.drawImage(im.im, x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; }
    pane.hit(x, y, s / 2, o.pick, L(o.name)); });
  return { out, h: rows * s + 8 };
}
function side(g, f, pane) {
  const list = f.focus.shown, n = list.length, lit = litNow(f), line = f.focus.line, rack = shelf(g, f, pane), num0 = 20, top = 4, h = Math.max(24, f.H - top - rack.h - num0), w = f.W / n;
  const round = line && f.T <= .3 ? roundAt(f.T) : 0, lits = n === 1 ? lit.map(r => [r.id, GRADE[r.certainty]]) : [];
  list.forEach((q, i) => { const x = w * i, cc = q.cc || 1; schematic(g, { x: x + 4, y: top, w: w - 8, h }, cc, line ? PINK : q.sp.color, lits, q.sp?.id === 'sapiens' || line ? round : 0, q.alive ? 1 : .45);
    if (q.cc) text(g, `${num(round10(q.cc))} ${tx('cc')}`, x + w / 2, top + h + 14, { c: line ? INK : q.sp.color, w: 500, z: 12.5, o: 1 }); spHit(pane, x + w / 2, top + h / 2, 14, q.sp); });
  return { cc: list[0].cc, lit: lit.map(r => r.id), areas: [], schematic: true, objects: rack.out };
}
// ---- end r2/brain side pane

const VIEW = {
  all(g, f, pane) {
    const D = f.D, own = pane.own, wide = f.main && f.W > 560, top = f.main ? 8 : 4, rv = (f.H - top) * (f.main ? .38 : .3), uh = f.H - top - rv, list = f.focus.shown, n = list.length, x0 = wide ? f.W * .27 : 0, cw = (wide ? f.W * .46 : f.main ? f.W * .82 : f.W) / n;
    const strip = f.main && !wide ? 44 : 0, S = Math.min(cw * 1.05, (uh - 24 - strip) * 1.15), y = top + (uh - 22 - strip) * .5, lit = litNow(f), pulse = r => GRADE[r.certainty] * (r.certainty === 'debated' && !f.still ? .75 + .25 * Math.sin(f.t * 3) : 1);
    list.forEach((q, i) => { const x = x0 + cw * (i + .5); glow(g, x, y, S * .55, f.focus.line ? PINK : q.sp.color, .12);
      const P = draw(g, x, y, S, q.cc || 1, f.focus.line ? { smooth: smoothAt(f.T), round: roundAt(f.T) } : lookOf(q.sp, f.T), own.a, { al: q.alive ? 1 : .45, lit: n === 1 ? lit.map(r => [r.id, pulse(r)]) : [] });
      if (f.main) for (const r of n === 1 ? lit : []) { const p = P(CENTRE[r.id], 1), b = P(CENTRE[r.id], -1), v = p[2] >= b[2] ? p : b; if (v[2] <= -.1) continue; dot(g, v[0], v[1], 4, REGION[r.id]); ring(g, v[0], v[1], isPick(f, 'region', r.id) ? 11 : 7, '#fff', isPick(f, 'region', r.id) ? 2.5 : 1); regHit(pane, v[0], v[1], r); }
      // One line when it fits; otherwise the neuron estimate (and "not alive") go to a second, smaller line under it (phone).
      const cap = (n > 1 || !f.focus.line ? short(q.sp.name) + sep() : '') + ccText(f, q), more = [f.main && n === 1 && q.cc ? `≈ ${num(NB_MODERN * q.cc / FULL)} ${tx('bn')}` : '', q.alive ? '' : tx('notAlive')].filter(Boolean).join(sep()),
        z = f.main ? 14 : 12, ty = top + uh - 8 - strip, o = { c: f.focus.line ? INK : q.sp.color, w: 500, z, o: 1, max: f.W };
      g.font = `500 ${z}px Vazirmatn,system-ui,sans-serif`; const one = more ? cap + sep() + more : cap;
      if (g.measureText(one).width + 10 <= Math.min(f.W, n > 1 ? cw : f.W)) text(g, one, x, ty, o);
      else { text(g, cap, x, ty - z - 2, o); text(g, more, x, ty, { ...o, w: 400, z: z - 2, c: MUTED }); }
      spHit(pane, x, y, 10, q.sp); });
    if (f.main) {
      // everyone alive, on one scale
      const A = D.species.filter(s => aliveAt(s, f.T)), dim = s => f.S.pick && !f.focus.line && !f.focus.species.includes(s.id) ? .35 : 1;
      A.forEach((s, i) => { const step = wide ? (uh - 10) / Math.max(1, A.length) : Math.min(58, (f.W - 8) / A.length), S2 = wide ? Math.min(uh * .28, Math.max(54, step * 1.3)) : 52, x = wide ? S2 * .45 + 8 : f.W / 2 + (i - (A.length - 1) / 2) * step, yy = wide ? top + step * (i + .5) : top + uh - 26; draw(g, x, yy, S2, s.brain_cc, lookOf(s, f.T), 90, { al: dim(s) });
        g.globalAlpha = dim(s); if (wide) text(g, short(s.name) + (s.brain_estimated ? ' ≈' : ''), x + S2 * .45, yy + 4, { a: 'left', c: s.color, z: 11.5, o: 1 }); else dot(g, x, yy + 22, 3, s.color); g.globalAlpha = 1; spHit(pane, x, yy, 14, s); });
      // the regions by name: what fossils say something about by now
      D.regions.filter(r => f.T <= r.time + 1e-9).sort((a, b) => b.time - a.time).forEach((r, i) => { const x = wide ? f.W - 18 : f.W - 14, yy = top + 14 + i * (wide ? 20 : 22), sel = isPick(f, 'region', r.id); if (r.certainty === 'direct') dot(g, x, yy, 5, REGION[r.id]); else { g.setLineDash(r.certainty === 'debated' ? [2, 2] : [4, 2]); ring(g, x, yy, 5, REGION[r.id], 2); g.setLineDash([]); } if (sel) ring(g, x, yy, 9, '#fff', 2); if (wide) text(g, `${L(REG[r.id])}${sep()}${L(r.certainty_label)}`, x - 14, yy + 4, { a: 'right', c: INK, z: 12, o: 1 }); pane.hit(x, yy, 10, { type: 'region', id: r.id }, `${L(r.name)}${sep()}${L(r.certainty_label)}`); });
      // the latest signs of mind by now, newest first, in the colour of their area
      if (wide) { const y0 = top + 14 + D.regions.length * 20 + 16, late = D.outputs.filter(o => open(o, f.T)).sort((a, b) => a.time - b.time).slice(0, 4);
        if (late.length) text(g, tx('lately'), f.W - 18 + 5, y0, { a: 'right', c: '#9a928c', z: 11, o: 1 });
        late.forEach((o, i) => { const yy = y0 + 18 * (i + 1); dot(g, f.W - 18, yy - 4, 3.5, AREA[o.area]); text(g, fit(g, L(o.name), f.W * .26 - 34, 11.5), f.W - 30, yy, { a: 'right', c: INK, z: 11.5, o: 1 }); pane.hit(f.W - 18, yy - 4, 9, { type: 'out', id: o.id }, `${L(o.name)}${sep()}${fmtT(o.time)}`); }); }
      const now = D.tools.map(q => ({ q, o: D.out(q.out) })).filter(q => open(q.o, f.T)).sort((a, b) => a.o.time - b.o.time)[0];
      if (now) { const Z = wide ? Math.min(uh * .36, f.W * .16) : 60, x = wide ? f.W - Z * .62 : 38, yy = wide ? top + uh - Z * .62 - 14 : top + 40, o = pic(`tools/${now.q.id}`); if (o.ok) g.drawImage(o.im, x - Z / 2, yy - Z / 2, Z, Z); if (wide) text(g, L(now.o.name), x, yy + Z * .5 + 12, { c: AREA.tools, z: 12, o: 1, max: f.W }); pane.hit(x, yy, Z * .4, { type: 'out', id: now.o.id }, L(now.o.name)); }
    }
    return { cc: list[0].cc, lit: lit.map(r => r.id), areas: rivers(g, f, pane, 12, f.H - rv, f.W - 24, rv - 2, f.main) };
  },
  // Two things at once: size reaches today's range early, the round shape late.
  shape(g, f, pane) {
    const D = f.D, list = f.focus.shown, n = list.length, q = list[0], line = f.focus.line, sap = line ? q : list.find(x => x.sp.id === 'sapiens'), known = !!sap && sap.alive && f.T <= .3, folds = x => line ? smoothAt(f.T) : lookOf(x.sp, f.T).smooth, top = f.main ? 10 : 4, bh = (f.H - top) * (f.main ? .46 : .5), S = Math.min(f.W * .42, bh * 1.2), y = top + bh * .48, xr = f.W * .26;
    list.forEach((x, i) => { const w = f.W * .48 / n, at = f.W * .5 + w * (i + .5), s = Math.min(S, w * 1.05); draw(g, at, y, s, x.cc || 1, { smooth: folds(x), round: 1 }, 90, { al: x.alive ? 1 : .45 }); if (f.main) { text(g, line ? `${tx('size')}${sep()}${ccText(f, x)}` : short(x.sp.name), at, y + S * .42 + 8, { c: line ? INK : x.sp.color, w: 500, z: n > 1 ? 11 : 13, o: 1 }); if (!line) text(g, ccText(f, x) + (x.alive ? '' : sep() + tx('notAlive')), at, y + S * .42 + 24, { z: 11, o: 1, max: f.W }); } });
    draw(g, xr, y, S, FULL, { smooth: known ? 0 : folds(q), round: known ? roundAt(f.T) * 1.6 - .6 : 1 }, 90, { al: known ? 1 : .18 });
    g.setLineDash([4, 5]); g.beginPath(); g.ellipse(xr, y - S * .02, S * .395, S * .3, 0, 0, TAU); g.strokeStyle = '#e2557a88'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
    if (f.main) { text(g, known ? tx('shapeBig') : tx('noShape'), xr, y + S * .42 + 8, { c: '#f391aa', w: 500, z: 13, o: 1 }); }
    const g0 = f.H - (f.main ? 22 : 6), gt = top + bh + (f.main ? 34 : 6), X = T => 16 + toPos(T) * (f.W - 32), Y = v => g0 - v * (g0 - gt) / 1.15; g.fillStyle = '#e2557a18'; g.fillRect(X(.1), gt, X(.035) - X(.1), g0 - gt);
    const curve = (fn, from, w, c) => { const p0 = toPos(Math.min(7, from)), p1 = toPos(f.T); if (p1 <= p0) return; g.beginPath(); for (let i = 0; i <= 120; i++) { const T = toTime(mix(p0, p1, i / 120)); g.lineTo(X(T), Y(fn(T))); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    curve(T => ccAt(D, T) / FULL, 7, f.main ? 2.5 : 1.5, INK); if (sap) curve(T => .18 + .82 * roundAt(T), .32, f.main ? 3.5 : 2, PINK);
    for (const v of D.brain_volumes) { if (v.time < f.T - 1e-9) continue; const s = D.sp(v.species); g.globalAlpha = f.S.pick && !f.focus.line && !f.focus.species.includes(s.id) ? .35 : 1; dot(g, X(v.time), Y(v.cc / FULL), f.main ? 4 : 2, s.color); if (!f.focus.line && f.focus.species.includes(s.id)) ring(g, X(v.time), Y(v.cc / FULL), 8, '#fff', 1.5); g.globalAlpha = 1; pane.hit(X(v.time), Y(v.cc / FULL), 11, { type: 'sp', id: s.id }, `${short(s.name)}${sep()}${num(round10(v.cc))} ${tx('cc')}${sep()}${fmtT(v.time)}`); }
    if (sap && f.T <= .3) { const r = D.region('globe'), x = X(f.T), yy = Y(.18 + .82 * roundAt(f.T)); ring(g, x, yy, isPick(f, 'region', 'globe') ? 9 : 6, PINK, 2.5); if (f.main) text(g, L(REG.globe), x - 8, yy + 24, { c: '#f391aa', z: 13, o: 1, max: f.W }); regHit(pane, x, yy, r); }
    g.strokeStyle = '#ece6da55'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(f.T), gt); g.lineTo(X(f.T), g0); g.stroke();
    return { cc: q.cc, species: list.map(x => x.sp.id), shape: known, lit: [], areas: [] };
  },
  symphony(g, f, pane) {
    const top = f.main ? 26 : 6, areas = rivers(g, f, pane, 14, top, f.W - 28, f.H - top - 8, f.main); if (f.main) text(g, areas.length ? `${num(areas.length)} ${tx('voices')}` : tx('hush'), f.W / 2, areas.length ? 16 : f.H / 2, { c: INK, w: 500, z: areas.length ? 13 : 18, o: 1 });
    return { cc: f.focus.shown[0].cc, lit: [], areas };
  }
};
// A name cut to a width, with an ellipsis.
function fit(g, s, max, z) { g.font = `400 ${z}px Vazirmatn,system-ui,sans-serif`; if (g.measureText(s).width <= max) return s; let t = s; while (t.length > 3 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trim() + '…'; }
function spHit(pane, x, y, r, s) { pane.hit(x, y, r, { type: 'sp', id: s.id }, short(s.name)); }

const MODEL = { fa: 'مغز: مدل یک مرد امروزی از BodyParts3D، © The Database Center for Life Science، پروانه‌ی CC BY 4.0؛ تغییرها: ساده‌سازی، رنگ و نور تازه، نسخه‌ی صاف، کشیدگی و اندازه. برای همه با حجم کوچک و بزرگ می‌شود؛ پیش از هومو عمداً صاف، چون شیار مغز فسیل نمی‌شود.', en: 'Brain: model of one modern man from BodyParts3D, © The Database Center for Life Science, licence CC BY 4.0; changed: simplified, recoloured and relit, a smooth version made, stretched and scaled. It is scaled by volume for everyone; smooth before Homo on purpose, because folds do not fossilise.' };
export const brain = { id: 'brain', name: { fa: 'مغز و ذهن', en: 'Brain & mind' },
  views: [
    { id: 'all', name: { fa: 'همه با هم', en: 'All together' }, credit: BRAIN_CREDIT, note: { fa: `ناحیه در زمانی رنگ می‌گیرد که فسیل درباره‌اش حرفی دارد، فقط برای خط ما؛ هرچه شاهد قوی‌تر، پررنگ‌تر؛ چشمک یعنی محل بحث. هم‌زمانی علت نیست. نقطه‌ی توخالی یعنی محل بحث. ابزارها بازسازی‌اند و هم‌مقیاس نیستند. ≈ یعنی برآورد. شمار نورون برآورد مدل است (۸۶ میلیارد امروز، به نسبت حجم). در پنجره‌ی کوچک مغز شماتیک است: اندازه با حجم، خط‌چین مغز امروزی، نقطه‌ها نماد نورون‌ها، لوب‌ها جایی رنگ می‌گیرند که فسیل حرفی دارد؛ ابزارها و اشیای لحظه‌ها وقتی زمان به آن‌ها می‌رسد پایین پنجره می‌آیند. ${MODEL.fa}`, en: `A region gains its colour when fossils say something about it, for our line only; the stronger the evidence the stronger the colour; a pulse means debated. Happening together is not a cause. A hollow dot means debated. The tools are reconstructions, not to one scale. ≈ means an estimate. Neurons are a model estimate (86 billion today, scaled by volume). In the small pane the brain is schematic: size follows volume, dashed is today's brain, dots stand for neurons, lobes are tinted where fossils say something; the tools and the moments' objects join along the bottom as time reaches them. ${MODEL.en}` } },
    { id: 'shape', name: { fa: 'اندازه و شکل', en: 'Size and shape' }, credit: BRAIN_CREDIT, note: { fa: `سفید: اندازه؛ نقطه‌ها حجم‌های ثبت‌شده (بعضی برآورد)، خط درون‌یابی. صورتی: گردی؛ فقط زمان آغاز و پایانش داده است (Neubauer 2018، ۲۰ فسیل ساپینس)، راه میانش شماتیک و شکل اغراق‌شده است؛ برای دیگران داده‌ی شکل نداریم. ${MODEL.fa}`, en: `White: size; dots are listed volumes (some are estimates), the line is blended. Pink: roundness; only its start and end are data (Neubauer 2018, 20 sapiens fossils), the way between is schematic and the shape is exaggerated; there is no shape data for the others. ${MODEL.en}` } },
    { id: 'symphony', name: { fa: 'سمفونی ذهن', en: 'Symphony of mind' }, note: { fa: '۲۹ نشانه در هفت حوزه؛ توخالی یعنی محل بحث. بخشی از شلوغی آخر به این خاطر است که شواهد جوان‌تر بهتر مانده‌اند. نت‌ها ساختگی‌اند و موج و نت معنای زیستی ندارند. با ♪ فقط هنگام حرکت زمان صدا دارد.', en: '29 signs in seven areas; hollow means debated. Part of the crowd at the end is there because younger evidence survives better. The notes are invented; waves and notes mean nothing in biology. With ♪ it sounds only while time moves.' } }],
  setup: () => ({ a: 90, last: null }),
  opts: view => view === 'all' ? [{ id: 'left', mark: '↺', name: tx('turnL') }, { id: 'right', mark: '↻', name: tx('turnR') }] : [],
  isOn: () => false,
  opt(own, id) { own.a = deg(own.a + (id === 'left' ? -30 : 30)); },
  drag(dx, dy, pane) { pane.own.a = deg(pane.own.a + dx * .6); },
  // The rivers move in the main pane, unless the reader asked for no motion.
  step: (dt, f) => f.main && !f.still && f.view !== 'shape' && f.D.litAreas(f.T).length > 0,
  draw(g, f, pane) { pane.own.last = !f.main && f.view === 'all' ? side(g, f, pane) : VIEW[f.view](g, f, pane); },
  items(f, pane) { // what the picture has, once each
    const seen = new Set(), out = []; for (const h of pane.hits) { const k = `${h.pick.type}:${h.pick.id}`; if (seen.has(k)) continue; seen.add(k); out.push({ label: h.label, pick: h.pick }); } return out; } };
