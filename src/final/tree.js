// The tree: 24 species in four views. Genes: one genome as 1000 cells, coloured by what came from Neanderthals and Denisovans. Woven: a thread per species, as thick as its brain, meetings as rings.
// Harmony: a string per species that vibrates while it lives. Windows: lit while it lives.
import { L, num, t } from '../i18n.js';
import { toPos, toTime, LINE } from './time.js';
import { EPS } from './sound.js';
import { aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { stand, BODY_CREDIT } from './pictures.js';
import { INK, MUT, LINE as RULE, TAU, mix, rgba, dot, ring, glow, text, meetName, clamp, rtl } from './draw.js';

const onLineIds = LINE.map(l => l[0]), GAP = .15; // million years kept free between two threads on one row
// Our line runs along the middle; every other species takes the closest free row above or below it.
function rows(D) {
  const row = {}; for (const id of onLineIds) row[id] = 0; const side = D.species.filter(s => !onLineIds.includes(s.id)).sort((a, b) => b.start - a.start);
  for (const s of side) for (let k = 1; !(s.id in row); k++) for (const v of [k, -k]) if (!(s.id in row) && !side.some(q => row[q.id] === v && q.start + GAP >= s.end && q.end - GAP <= s.start)) row[s.id] = v;
  return row;
}
// A pick fades everything it does not name. With no pick, nothing is faded.
const fade = f => f.S.pick && f.S.pick.type !== 'region' && !f.focus.line ? id => f.focus.species.includes(id) ? 1 : .25 : () => 1;
const chosen = (f, id) => !!f.S.pick && !f.focus.line && f.focus.species.includes(id);
const spHit = (pane, x, y, r, s) => pane.hit(x, y, r, { type: 'sp', id: s.id }, short(s.name));
const state = (s, T) => aliveAt(s, T) ? 'on' : T < s.end ? 'gone' : 'later';
// A species' level (sound.js): 1 while it lives, ramping to 0 after. Its string vibrates with it, its note sounds with it.
const levelOf = (f, s) => f.levels ? f.levels.get(s.id) : aliveAt(s, f.T) ? 1 : 0;

// The woven view's time line can be dragged like the rail; a short press still picks (pane.js: a press that moves more than
// 6 px never picks). own.line is where the line was last drawn and how x maps to time.
const GRAB = 16;
function wire(pane) {
  const own = pane.own, cv = pane.canvas; let hold = null;
  const x = e => e.clientX - cv.getBoundingClientRect().left;
  cv.addEventListener('pointerdown', e => { const L = own.line; hold = null;
    if (e.button || !e.isPrimary || !L || Math.abs(x(e) - L.x) > GRAB) return; hold = { id: e.pointerId, x0: e.clientX, on: false }; });
  cv.addEventListener('pointermove', e => { const L = own.line; if (e.pointerType === 'mouse' && !hold && L) cv.style.cursor = Math.abs(x(e) - L.x) <= GRAB / 2 ? 'ew-resize' : cv.style.cursor;
    if (!hold || hold.id !== e.pointerId || !L) return; if (!hold.on && Math.abs(e.clientX - hold.x0) <= 6) return; hold.on = true; own.lineAt = performance.now();
    L.set(toTime((x(e) - L.pad) / L.span)); });
  const end = e => { if (hold && hold.id === e.pointerId) hold = null; };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, end);
}

// The genes view: a genome as 1000 cells (40 × 25), each a tenth of a percent. Shares are the middles of the ranges in
// content (mixing[].share); which cells are coloured is a fixed shuffle (Lehmer, seed 7), so they never jump. A cell takes
// its colour once time has reached the meeting that brought it, and fades in over FADE million years.
const COLS = 40, ROWS = 25, FADE = .002;
const PERM = (() => { const a = [...Array(COLS * ROWS).keys()]; let q = 7; for (let i = a.length - 1; i > 0; i--) { q = q * 16807 % 2147483647; const j = q % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
// Per population: the coloured parts in the order they fill the shuffle, each with its meeting and its share as shown.
const pct = (a, b) => t('brand') === 'تبار' ? (b === undefined ? `حدود ${num(a, 1)}٪` : `${num(a)} تا ${num(b)}٪`) : (b === undefined ? `≈${num(a, 1)}%` : `${num(a)}–${num(b)}%`);
const POPS = [
  { id: 'af', name: 'popAf', parts: [{ sp: 'neanderthals', m: 'neanderthals-sapiens-30', n: 3, share: () => pct(.3) }] },
  { id: 'out', name: 'popOut', parts: [{ sp: 'neanderthals', m: 'neanderthals-sapiens-47', n: 15, share: () => pct(1, 2) }] },
  { id: 'papua', name: 'popPapua', parts: [{ sp: 'neanderthals', m: 'neanderthals-sapiens-47', n: 15, share: () => pct(1, 2) }, { sp: 'denisovans', m: 'sapiens-denisovans-45', n: 50, share: () => pct(4, 6) }] }];
const popOf = own => POPS.find(p => p.id === own.pop) || POPS[1];
const partName = (D, q) => `${short(D.sp(q.sp).name)} ${q.share()}`;
const strength = (D, q, T) => { const m = D.meeting(q.m); return T <= m.time + 1e-9 ? mix(.35, 1, clamp((m.time - T) / FADE)) : 0; };
const font = (g, z, w = 400) => { g.font = `${w} ${z}px Vazirmatn,system-ui,sans-serif`; };
// A population switch stays inside the pane: it never reaches the shared pick or the link. Clicks and keyboard presses on a
// population are caught before pane.js sees them, and the pane redraws itself with the last frame.
function wireGenes(pane) {
  const own = pane.own, cv = pane.canvas, choose = id => { own.pop = id; if (own.f) pane.draw(own.f); };
  pane.el.addEventListener('pointerup', e => { if (e.target !== cv || e.button || own.f?.view !== 'genes') return; const r = cv.getBoundingClientRect(), h = pane.nearest(e.clientX - r.left, e.clientY - r.top);
    if (h?.pick.type === 'pop') { e.stopPropagation(); choose(h.pick.id); } }, true);
  pane.el.addEventListener('click', e => { const b = e.target.closest('.klist button'); if (!b || !b.dataset.k.startsWith('pop:')) return; e.stopPropagation(); choose(b.dataset.k.slice(4)); }, true);
}
function genesItems(f, own) {
  if (!f.main) return []; const pop = popOf(own);
  return [...POPS.map(p => ({ label: tx(p.name), pick: { type: 'pop', id: p.id } })), ...pop.parts.map(q => ({ label: partName(f.D, q), pick: { type: 'mix', id: q.m } }))];
}
function genes(g, f, pane, own) {
  const D = f.D, pop = popOf(own), R = rtl(), main = f.main, pad = main ? 48 : 8, top = main ? 56 : 30, foot = main ? 104 : 8; // room for the pane's own controls at the sides and foot
  // the grid
  // a tall stage (phone) turns the grid on its side: 25 across, 40 down, so the cells are larger
  const tall = f.H - top - foot > (f.W - pad * 2) * 1.2, nc = tall ? ROWS : COLS, nr = tall ? COLS : ROWS;
  const s = Math.min((f.W - pad * 2) / nc, (f.H - top - foot) / nr), gw = s * nc, gh = s * nr, x0 = (f.W - gw) / 2, y0 = top + (f.H - top - foot - gh) / 2, gp = Math.max(1, s * .16), cr = Math.min(3, s * .22);
  const col = new Array(COLS * ROWS).fill(null); let k = 0;
  for (const q of pop.parts) { const a = strength(D, q, f.T), c = D.sp(q.sp).color; for (let i = 0; i < q.n; i++) col[PERM[k++]] = a ? [c, a] : null; }
  const box = (x, y, w, h) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, cr); else g.rect(x, y, w, h); };
  for (let i = 0; i < COLS * ROWS; i++) { const x = x0 + (i % nc) * s + gp / 2, y = y0 + Math.floor(i / nc) * s + gp / 2; box(x, y, s - gp, s - gp); g.fillStyle = RULE; g.fill(); if (col[i]) { g.fillStyle = rgba(col[i][0], col[i][1]); g.fill(); } }
  if (!main) return;
  // the three populations along the top: a dot and a name each, the chosen one filled
  const lay = (list, wOf, y) => { const gap = 22, ws = list.map(wOf), total = ws.reduce((a, b) => a + b, 0) + gap * (list.length - 1); let x = R ? (f.W + total) / 2 : (f.W - total) / 2;
    return list.map((it, i) => { const l = R ? x - ws[i] : x; x += (R ? -1 : 1) * (ws[i] + gap); return [it, l, ws[i], y]; }); };
  // a narrow stage (phone) uses the short names, so all three fit on one line
  font(g, 13, 600); const fits = POPS.reduce((a, p) => a + 16 + g.measureText(tx(p.name)).width + 22, -22) <= f.W - 16, nm = p => tx(fits ? p.name : p.name + 'S'), popW = p => 16 + g.measureText(nm(p)).width;
  for (const [p, l, w, y] of lay(POPS, popW, 28)) { const on = p.id === pop.id, dx = R ? l + w - 5 : l + 5, tx0 = R ? l + w - 16 : l + 16;
    on ? dot(g, dx, y - 4, 5, INK) : ring(g, dx, y - 4, 4.5, MUT, 1.3); text(g, nm(p), tx0, y, { a: R ? 'right' : 'left', z: 13, w: on ? 600 : 400, c: on ? INK : MUT });
    for (let u = 0; u <= w; u += 14) pane.hit(l + Math.min(u, w), y - 4, 10, { type: 'pop', id: p.id }, nm(p)); }
  // the legend along the foot: a swatch and "species share" per coloured part; a click picks the meeting
  const before = pop.parts.every(q => !strength(D, q, f.T)), pickId = f.S.pick?.type === 'mix' ? f.S.pick.id : null;
  font(g, 13); const partW = q => 20 + g.measureText(partName(D, q)).width;
  for (const [q, l, w, y] of lay(pop.parts, partW, f.H - 50)) { const lit = strength(D, q, f.T) > 0, sel = pickId === q.m, c = D.sp(q.sp).color, sx = R ? l + w - 12 : l;
    g.globalAlpha = lit || sel ? 1 : .5; box(sx, y - 13, 12, 12); g.fillStyle = c; g.fill(); if (sel) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    text(g, partName(D, q), R ? l + w - 20 : l + 20, y - 2, { a: R ? 'right' : 'left', z: 13, w: sel ? 600 : 400, c: sel ? '#fff' : INK }); g.globalAlpha = 1;
    for (let u = 0; u <= w; u += 14) pane.hit(l + Math.min(u, w), y - 7, 10, { type: 'mix', id: q.m }, meetName(D.meeting(q.m))); }
  if (before) text(g, tx('genesBefore'), f.W / 2, f.H - 76, { z: 12, c: MUT, max: f.W });
}

const VIEW = {
  genes,
  woven(g, f, pane, own) {
    const D = f.D, pad = f.main ? 30 : 12, top = f.main ? 24 : 8, dy = (f.H - top * 2) / (own.max - own.min + .6), mid = top + (.3 - own.min) * dy, X = T => pad + toPos(T) * (f.W - pad * 2), Y = s => mid + own.row[s.id] * dy;
    const wave = (x, x0) => Math.sin((x - x0) * .02) * dy * .12, k = f.main ? Math.min(12, dy * .42) : Math.min(5, dy * .5), far = fade(f), names = [];
    const wd = s => own.width(s.id) * k, thread = (s, upto) => { const x0 = X(s.start), e = Math.max(s.end, upto), w = wd(s); if (upto > s.start) return;
      const P = s.parent && D.sp(s.parent); g.strokeStyle = s.color; g.lineCap = 'round';
      if (P) { const open = s.parent_certainty === 'debated'; g.setLineDash(open ? [3, 5] : []); g.lineWidth = open ? Math.min(2.5, w * .6) : w * .7; g.beginPath(); g.moveTo(x0 - f.W * .06, Y(P)); g.bezierCurveTo(x0 - f.W * .02, Y(P), x0 - f.W * .03, Y(s), x0, Y(s)); g.stroke(); g.setLineDash([]); }
      g.lineWidth = w; g.beginPath(); g.moveTo(x0, Y(s)); for (let i = 1; i <= 24; i++) { const x = X(mix(s.start, e, i / 24)); g.lineTo(x, Y(s) + wave(x, x0)); } g.stroke(); };
    for (const s of D.species) { g.globalAlpha = .13; thread(s, 0); }
    for (const s of [...D.species].sort((a, b) => far(a.id) - far(b.id))) { g.globalAlpha = .95 * far(s.id); thread(s, f.T); }
    g.globalAlpha = 1;
    for (const s of D.species) { const x0 = X(s.start), x1 = Math.max(x0 + 6, X(s.end)), w = wd(s), n = Math.max(1, Math.ceil((x1 - x0) / 18));
      for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); spHit(pane, x, Y(s) + wave(x, x0), Math.max(10, w), s); }
      g.globalAlpha = far(s.id) < 1 ? .4 : 1; if (aliveAt(s, f.T)) dot(g, X(f.T), Y(s) + wave(X(f.T), x0), w * .75 + 2, chosen(f, s.id) ? '#fff' : INK); g.globalAlpha = 1;
      if (chosen(f, s.id)) ring(g, x0, Y(s), w * .75 + 5, '#fff', 1.5);
      if (f.main && f.W > 620 && f.T <= s.start && (x1 - x0 > 46 || chosen(f, s.id))) names.push([s, own.row[s.id] || !aliveAt(s, f.T) ? (x0 + x1) / 2 : X(f.T) - 60, Y(s) - w / 2 - 8]); }
    for (const m of D.meetings) { const [a, b] = m.species.map(D.sp), on = f.T <= m.time + 1e-9, x = X(m.time), y = (Y(a) + Y(b)) / 2, sel = f.S.pick?.type === 'mix' && f.S.pick.id === m.id; g.globalAlpha = on ? 1 : .15;
      g.beginPath(); g.ellipse(x, y, f.main ? 9 : 4, Math.abs(Y(a) - Y(b)) / 2 + 4, 0, 0, TAU); g.strokeStyle = sel ? '#e8b04b' : INK; g.lineWidth = sel ? 3 : f.main ? 1.6 : 1; g.stroke(); g.globalAlpha = 1; pane.hit(x, y, 11, { type: 'mix', id: m.id }, meetName(m)); }
    const used = []; for (const [s, x, y0] of names) { let y = y0; while (used.some(q => Math.abs(q[0] - x) < 110 && Math.abs(q[1] - y) < 14)) y -= 14; used.push([x, y]); g.globalAlpha = far(s.id); text(g, short(s.name), x, y, { c: s.color, o: 1, max: f.W }); }
    g.globalAlpha = 1; g.strokeStyle = '#ece6da66'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(f.T), 6); g.lineTo(X(f.T), f.H - 6); g.stroke();
    if (f.byHand) { own.line = { x: X(f.T), pad, span: f.W - pad * 2, set: f.byHand }; g.fillStyle = '#ece6da99'; g.beginPath(); g.arc(X(f.T), 6, f.main ? 4 : 2.5, 0, TAU); g.fill(); }
  },
  harmony(g, f, pane, own) {
    const top = f.main ? 22 : 10, foot = f.H - 14, pad = f.main ? 26 : 10, gap = (f.W - pad * 2) / own.byTime.length, far = fade(f); own.amp = {};
    own.byTime.forEach((s, i) => { const x = pad + (i + .5) * gap, lv = levelOf(f, s), sounding = lv > EPS, st = sounding && !aliveAt(s, f.T) ? 'on' : state(s, f.T), note = f.D.notes[s.id], amp = sounding ? gap * .55 * lv : 0, waves = 2 + (91 - note) % 5, phase = f.still ? 1 : Math.sin(f.t * (3 + (note - 48) * .28)), w = mix(f.main ? 5 : 2.6, f.main ? 2 : 1.2, Math.min(1, (note - 48) / 43));
      let most = 0; g.beginPath(); for (let j = 0; j <= 60; j++) { const u = j / 60, dx = amp * Math.sin(u * Math.PI * waves) * phase; most = Math.max(most, Math.abs(dx)); g.lineTo(x + dx, mix(top, foot, u)); }
      own.amp[s.id] = most / (gap * .55); // the largest swing actually drawn in this frame, 0 to 1 (V2-Q6 reads it)
      g.globalAlpha = far(s.id); if (st === 'on') { g.strokeStyle = rgba(s.color, .28); g.lineWidth = w * 3; g.stroke(); } g.strokeStyle = st === 'on' ? s.color : st === 'gone' ? rgba(s.color, .3) : RULE; g.lineWidth = st === 'on' ? w : 1.2; g.stroke();
      if (chosen(f, s.id)) { dot(g, x, top - 2, f.main ? 5 : 3, s.color); ring(g, x, top - 2, f.main ? 8 : 5, '#fff', 1.5); } g.globalAlpha = 1;
      for (let j = 1; j < 8; j++) spHit(pane, x, mix(top, foot, j / 8), Math.max(10, gap / 2), s);
      if (f.main && (st === 'on' || chosen(f, s.id))) { g.save(); g.translate(x - 8, foot - 10); g.rotate(-Math.PI / 2); text(g, short(s.name), 0, 0, { a: 'left', c: INK, z: 13, o: 1 }); g.restore(); } });
  },
  windows(g, f, pane, own) {
    const top = f.main ? 10 : 4, foot = f.main ? 30 : 4, cols = f.W < 500 ? 4 : 6, n = own.byTime.length, rowsN = Math.ceil(n / cols), gp = f.main ? 8 : 4, cw = (f.W - gp * (cols + 1)) / cols, ch = (f.H - top - foot - gp * rowsN) / rowsN, right = t('brand') === 'تبار', far = fade(f);
    own.bodies = 0;
    own.byTime.forEach((s, i) => { const c = i % cols, x = right ? f.W - gp - cw - c * (cw + gp) : gp + c * (cw + gp), y = top + Math.floor(i / cols) * (ch + gp), st = state(s, f.T), sel = chosen(f, s.id); g.globalAlpha = far(s.id);
      g.fillStyle = st === 'on' ? rgba(s.color, .26) : st === 'gone' ? rgba(s.color, .07) : '#0d0c0f'; g.fillRect(x, y, cw, ch);
      if (st === 'on') { g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); glow(g, x + cw / 2, y + ch * .55, Math.max(cw, ch) * .6, s.color, .95); if (stand(g, s.id, x + cw / 2, y + ch * .97, Math.min(ch * 1.13, cw * 2))) own.bodies++; g.restore(); }
      g.strokeStyle = sel ? '#fff' : st === 'on' ? s.color : st === 'gone' ? rgba(s.color, .35) : RULE; g.lineWidth = sel ? 3 : st === 'on' ? 2 : 1; g.strokeRect(x, y, cw, ch);
      g.beginPath(); g.moveTo(x + cw / 2, y); g.lineTo(x + cw / 2, y + ch); g.moveTo(x, y + ch / 2); g.lineTo(x + cw, y + ch / 2); g.lineWidth = 1; g.strokeStyle = '#0b0a0c88'; g.stroke();
      if (f.main) { const name = short(s.name); let z = 12; g.font = `400 ${z}px Vazirmatn,system-ui,sans-serif`; while (z > 9 && g.measureText(name).width > cw - 6) g.font = `400 ${--z}px Vazirmatn,system-ui,sans-serif`; if (g.measureText(name).width <= cw - 6) text(g, name, x + cw / 2, y + ch - 7, { z, c: st === 'on' ? '#fff' : st === 'gone' ? rgba(s.color, .8) : '#6b6470', o: 1 }); }
      g.globalAlpha = 1; spHit(pane, x + cw / 2, y + ch / 2, Math.hypot(cw, ch) / 2, s); });
    if (f.main) text(g, `${num(own.byTime.filter(s => aliveAt(s, f.T)).length)} ${tx('aliveN')}`, f.W / 2, f.H - 8, { c: INK, w: 500, z: 14 });
  }
};

export const tree = { id: 'tree', name: { fa: 'درخت', en: 'Tree' },
  views: [
    { id: 'woven', name: { fa: 'بافته', en: 'Woven' }, note: { fa: 'هر رشته یک گونه و کلفتی‌اش حجم مغز است (برای بعضی گونه‌ها فقط برآورد). خط‌چین یعنی خویشاوندیِ محل بحث. حلقه‌ها شش آمیزشی است که از ژن می‌دانیم. موج رشته‌ها فقط برای دیدن است.', en: 'Each thread is a species, as thick as its brain (for some species only an estimate). A dashed link means the kinship is debated. The rings are the six meetings known from genes. The wave in the threads is only for the eye.' } },
    { id: 'genes', name: { fa: 'ژن‌ها', en: 'Genes' }, note: { fa: 'هر خانه یک‌دهم درصد ژنوم است. سهم‌ها از منابع است: حدود ۰٫۳ درصد نئاندرتالی در آفریقایی‌های امروز، حدود ۱ تا ۲ درصد در غیرآفریقایی‌ها (در پاپوآ هم همین سهم کشیده شده)، و تا حدود ۴ تا ۶ درصد دنیسووایی در پاپوآ و ملانزیایی‌ها که برآوردی اولیه است. میانه‌ی هر بازه کشیده شده و جای خانه‌های رنگی تصادفی است. خانه‌ها از زمان هر آمیختگی رنگ می‌گیرند.', en: 'Each cell is a tenth of a percent of the genome. The shares come from the sources: about 0.3 percent Neanderthal in Africans today, about 1 to 2 percent in non-Africans (drawn for Papua too), and up to about 4 to 6 percent Denisovan in Papuans and Melanesians, an early estimate. The middle of each range is drawn, and which cells are coloured is random. Cells take their colour from the time of each meeting.' } },
    { id: 'harmony', name: { fa: 'هم‌نوایی', en: 'Harmony' }, note: { fa: 'هر سیم یک گونه است و تا زنده است می‌لرزد. نت‌ها ساختگی‌اند و معنای زیستی ندارند. با ♪ فقط هنگام حرکت زمان صدا دارد.', en: 'Each string is a species and vibrates while it lives. The notes are invented and mean nothing in biology. With ♪ it sounds only while time moves.' } },
    { id: 'windows', name: { fa: 'پنجره‌ها', en: 'Windows' }, credit: BODY_CREDIT, note: { fa: 'هر پنجره یک گونه است و تا زنده است روشن. در پایان یک پنجره روشن می‌ماند. بازه‌ی زندگی هر گونه تقریبی است. پوست و تناسب تن حدس است؛ مو عمداً نیست.', en: 'Each window is a species, lit while it lives. In the end one window stays lit. The span of each species is approximate. Skin and proportions are guesses; hair is left out on purpose.' } }],
  setup(D) { const row = rows(D), v = Object.values(row); return { pop: 'out', row, min: Math.min(...v), max: Math.max(...v), width: id => D.sp(id).brain_cc / 1350, byTime: [...D.species].sort((a, b) => b.start - a.start) }; },
  // Strings move while time moves, and in the main pane also while it stands still; only strings above EPS move, and while
  // a level ramps the strings follow it frame by frame.
  step: (dt, f) => f.view === 'harmony' && (f.levels?.moving || !f.still && (f.main || f.playing) && f.D.species.some(s => levelOf(f, s) > EPS)),
  draw(g, f, pane) {
    if (!pane.own.wired) { pane.own.wired = true; wire(pane); wireGenes(pane); }
    pane.own.f = f;
    if (f.view !== 'woven') pane.own.line = null;
    VIEW[f.view](g, f, pane, pane.own);
    if (f.main && !f.D.species.some(s => aliveAt(s, f.T))) text(g, tx('gap'), f.W / 2, f.H / 2, { c: INK, z: 15, o: 1, max: f.W });
  },
  items: (f, pane) => f.view === 'genes' ? genesItems(f, pane.own) : [...f.D.tree.map(s => ({ label: short(s.name), pick: { type: 'sp', id: s.id } })), ...(f.view === 'woven' ? f.D.meetings.map(m => ({ label: meetName(m), pick: { type: 'mix', id: m.id } })) : [])] };
