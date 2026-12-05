// The body: our line photographed across seven million years (or the picked species), in three views. One body with what
// the mind made growing from the organ that made it possible; everyone alive at once; the face.
import { L, num, t, sep } from '../i18n.js';
import { toPos } from './time.js';
import { aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { INK, clamp, mix, dot, ring, glow, text } from './draw.js';
import { json, angles, lineSet, ahead, turned, blend, sharp, deg, STEPS, BODY_CREDIT } from './pictures.js';

const RAD = Math.PI / 180;
const spHit = (pane, x, y, r, s) => pane.hit(x, y, r, { type: 'sp', id: s.id }, short(s.name));

// ---------- where an organ is in the picture: camera 9 m away, frame 2 m tall, picture 2:3 ----------
function project(v, a, R) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, k = 9 / (9 + y); return [R.x + R.w * (.5 + x * k / (2 * 2 / 3)), R.y + R.h * (.5 - (v[2] - .94) * k / 2)]; }
function joint(own, p, id, name) { if (id) return own.joints.species[id][name]; const s = p * STEPS, i = Math.min(STEPS - 1, Math.floor(s)), A = own.joints.line[i][name], B = own.joints.line[i + 1][name]; return A.map((v, k) => mix(v, B[k], s - i)); }
const ORGAN = { tools: ['finger3-1.R', 0, 0], fire: ['finger3-1.L', 0, 0], diet: ['oris05', 0, 0], language: ['jaw', 0, 0], social: ['spine02', -.1, 0], symbols: ['head', -.04, .12], culture: ['head', .02, .13] };
const FAN = { tools: -.12, fire: Math.PI + .12, diet: -.42, language: -.06, social: Math.PI - .3, symbols: -1.15, culture: -2 };
const maker = (D, o) => { if (D.makers[o.id].unknown) return null; const l = D.makers[o.id].species.map(D.sp); return l.find(s => aliveAt(s, o.time)) || l[0]; };
// Our line gets everything made by now; a picked species only what it is named for.
const made = (f, q) => f.D.outputs.filter(o => o.time >= f.T - 1e-9 && (f.focus.line || (!f.D.makers[o.id].unknown && f.D.makers[o.id].species.includes(q.sp.id))));

function fan(g, f, pane, R, p, q) {
  const own = pane.own, list = made(f, q), reach = Math.min(f.W * .46, R.h * .42), a = own.a, id = f.focus.line ? null : q.sp.id;
  for (const area of f.D.areas) {
    const evs = list.filter(o => o.area === area.id).sort((x, y) => y.time - x.time); if (!evs.length) continue;
    const [n, dy, dz] = ORGAN[area.id], v = joint(own, p, id, n), o0 = project([v[0], v[1] + dy, v[2] + dz], a, R); let an = FAN[area.id];
    if (area.id === 'tools' || area.id === 'fire') an = o0[0] >= f.W / 2 ? -.1 : Math.PI + .1; else if ((area.id === 'diet' || area.id === 'language') && Math.sin(a * RAD) < -.2) an = Math.PI - an;
    evs.forEach((o, j) => { // farther out is younger
      const d = mix(.2, 1, toPos(o.time) ** 1.2) * reach * (Math.abs(Math.cos(an)) > .6 ? .88 : .6), w = an + ((j % 3) - 1) * .2, up = Math.sin(w) < -.5 ? Math.min(d, d / reach * Math.max(0, o0[1] - 14) / -Math.sin(w) * 1.4) : d;
      const x = clamp(o0[0] + Math.cos(w) * up, 14, f.W - 14), y = clamp(o0[1] + Math.sin(w) * up, 14, f.H - 14), s = maker(f.D, o), col = s ? s.color : INK, fresh = clamp(1 - Math.abs(toPos(o.time) - toPos(f.T)) / .04), sel = f.S.pick?.type === 'out' && f.S.pick.id === o.id;
      g.beginPath(); g.moveTo(o0[0], o0[1]); g.quadraticCurveTo(mix(o0[0], x, .5), o0[1], x, y); g.strokeStyle = '#efe9dd55'; g.lineWidth = 1; g.stroke(); glow(g, x, y, 9 + fresh * 22, col, .55);
      if (o.certainty === 'debated') { dot(g, x, y, 5, '#1a181c'); ring(g, x, y, 5, col); } else dot(g, x, y, 5, col); if (sel) ring(g, x, y, 11, '#e8b04b', 3);
      pane.hit(x, y, 13, { type: 'out', id: o.id }, `${L(area.name)}: ${L(o.name)}`); });
    dot(g, o0[0], o0[1], 3, '#fff');
  }
}
function floor(g, f, y) { const q = g.createLinearGradient(0, y - 20, 0, f.H); q.addColorStop(0, 'rgba(70,66,74,0)'); q.addColorStop(.25, 'rgba(70,66,74,.28)'); q.addColorStop(1, 'rgba(20,18,22,0)'); g.fillStyle = q; g.fillRect(0, y - 20, f.W, f.H - y + 20); }
// Our line passes through times when none of its anchors was alive: then it is only "our line".
const lineName = (f, s) => aliveAt(s, f.T) ? short(s.name) : t('line');
const nameOf = (f, q) => f.focus.line ? lineName(f, q.sp) : short(q.sp.name) + (q.alive ? '' : sep() + tx('notAlive'));
// Name and, when there is room, height under a body.
function caption(g, f, q, x, y, max) {
  text(g, nameOf(f, q), x, y, { c: f.focus.line ? INK : q.sp.color, w: 500, z: f.main ? 13 : 11, o: 1, max });
  if (f.main) text(g, q.h ? `${num(Math.round(q.h))} ${tx('cm')}${!f.focus.line && q.sp.height_estimated ? ' ≈' : ''}` : tx('noHeight'), x, y + 17, { o: 1, max });
}
// A species' own render, or our line's when nothing is picked.
const renders = (f, q, p, sub) => f.focus.line ? lineSet('body/line', p, sub) : turned('body/species', q.sp.id, sub);

const VIEW = {
  one(g, f, pane, p, sub) {
    const list = f.focus.shown, n = list.length, foot = f.main ? 34 : 16, cell = f.W / n, h = Math.min(f.H - foot - 2, cell * 1.875), w = h * 2 / 3, y = f.H - foot - h;
    floor(g, f, y + h * .91); if (f.main || f.W > 280) for (const cm of [50, 100, 150]) { const yy = y + h * (.5 - (cm / 100 - .94) / 2); if (yy < 12) continue; g.strokeStyle = '#efe9dd14'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, yy); g.lineTo(f.W - 10, yy); g.stroke(); text(g, num(cm), f.W - 20, yy - 4, { z: 11 }); }
    list.forEach((q, i) => { const x = cell * (i + .5), R = { x: x - w / 2, y, w, h }; blend(g, renders(f, q, p, sub), R.x, R.y, w, h, q.alive ? 1 : .45); caption(g, f, q, x, f.H - foot + 13, f.W);
      for (const k of [.2, .4, .6, .8]) spHit(pane, x, y + h * (.97 - k * (q.h || 120) / 200), f.main ? 12 : 16, q.sp);
      if (n === 1 && f.main && pane.own.joints) fan(g, f, pane, R, p, q); });
    return list.map(q => q.sp.id);
  },
  // Our line in the middle, everyone else alive beside it, all on one scale.
  together(g, f, pane, p, sub) {
    const D = f.D, mid = f.lineNow, picked = f.focus.line ? [] : f.focus.species, others = D.species.filter(s => s.id !== mid.id && (aliveAt(s, f.T) || picked.includes(s.id))), foot = f.main ? 40 : 8, half = Math.ceil(others.length / 2) || 1;
    const h = Math.min(f.H - foot - 2, f.W * 1.6), y = f.H - foot - h, w = h * 2 / 3, gap = Math.min(Math.max(f.W / 2 - w * .34, f.W * .3) / half, w * .62), dim = id => f.S.pick && picked.length && !picked.includes(id) ? .3 : 1, names = []; floor(g, f, y + h * .91);
    const slots = others.map((s, i) => { const k = Math.floor(i / 2) + 1; return { s, x: f.W / 2 + (i % 2 ? 1 : -1) * k * gap, z: Math.max(.6, 1 - .07 * k) }; }).sort((a, b) => a.z - b.z);
    for (const q of slots) { const hh = h * q.z, ww = hh * 2 / 3, yy = f.H - foot - hh - (1 - q.z) * h * .1, al = aliveAt(q.s, f.T); blend(g, turned('body/species', q.s.id, sub), q.x - ww / 2, yy, ww, hh, .94 * dim(q.s.id) * (al ? 1 : .45));
      names.push([q.s, q.x, al]); for (const k of [.35, .65]) spHit(pane, clamp(q.x, 0, f.W), yy + hh * (.97 - k * (q.s.height_cm || 120) / 200), 12, q.s); }
    blend(g, lineSet('body/line', p, sub), f.W / 2 - w / 2, y, w, h, dim(mid.id)); for (const k of [.35, .65]) spHit(pane, f.W / 2, y + h * (.97 - k * (mid.height_cm || 120) / 200), 12, mid);
    if (f.main) { const used = []; for (const [s, x, al] of [[mid, f.W / 2, true], ...names]) { let yy = f.H - foot + 14; while (used.some(u => Math.abs(u[0] - x) < 118 && Math.abs(u[1] - yy) < 13) && yy > y) yy = yy + 13 > f.H - 4 ? f.H - foot - 12 : yy < f.H - foot ? yy - 13 : yy + 13; used.push([x, yy]); text(g, (s === mid ? lineName(f, s) : short(s.name) + (s.height_cm ? '' : sep() + tx('noHeight'))) + (al ? '' : sep() + tx('notAlive')), x, yy, { c: s === mid && f.focus.line ? INK : s.color, w: s === mid ? 600 : 400, z: 11.5, o: 1, max: f.W }); } }
    return [mid.id, ...others.map(s => s.id)];
  },
  face(g, f, pane, p) {
    const list = f.focus.shown, n = list.length, foot = f.main ? 26 : 16, cell = f.W / n, s = Math.min(cell * 1.08, f.H - foot - 4), y = f.H - foot - s, a = deg(pane.own.a), turnedTo = Math.min(90, a > 180 ? 360 - a : a);
    const k = turnedTo <= 35 ? 0 : 1, POS = [0, 35, 90], w = sharp(k ? (turnedTo - 35) / 55 : turnedTo / 35), sub = [[POS[k], 1 - w], [POS[k + 1], w]].filter(q => q[1] > .01);
    list.forEach((q, i) => { const x = cell * (i + .5); g.save(); if (a > 180) { g.translate(x * 2, 0); g.scale(-1, 1); } blend(g, f.focus.line ? lineSet('body/face', p, sub) : turned('body/face', q.sp.id, sub), x - s / 2, y, s, s, q.alive ? 1 : .45); g.restore();
      text(g, nameOf(f, q), x, f.H - foot + 14, { c: f.focus.line ? INK : q.sp.color, w: 500, z: f.main ? 13 : 11, o: 1, max: f.W }); spHit(pane, x, y + s / 2, s * .25, q.sp); });
    if (f.focus.line) ahead('body/face', p, sub); return list.map(q => q.sp.id);
  }
};

const GUESS = { fa: 'قد از تبار است؛ ≈ یعنی برآورد، و جایی که قد نامعلوم است اندازه‌ی تن هم حدس است. پیکره عمداً شماتیک است، از گِل مات: رنگ پوست، چهره و مو از فسیل به دست نمی‌آید، پس نیستند؛ ته‌رنگ کم‌رنگ فقط گونه‌ها را از هم جدا می‌کند. تناسب‌ها از عددهای هر گونه است؛ میان گونه‌ها درون‌یابی شده و گذار واقعی را نشان نمی‌دهد. همه با یک الگوی مرد جوان ساخته شده‌اند تا مقایسه‌پذیر باشند. مدل پایه: MakeHuman (CC0)؛ رندر: Blender.',
  en: 'Heights come from Tabar; ≈ means an estimate, and where the height is unknown the size is a guess too. The figure is schematic on purpose, in matte clay: skin colour, face and hair do not fossilise, so they are left out; the faint tint only tells species apart. Proportions come from each species’ numbers; between species the body is blended and shows no real transition. All are built on one young male template so that they can be compared. Base model: MakeHuman (CC0); rendered with Blender.' };
const note = (fa, en) => ({ fa: `${fa} ${GUESS.fa}`, en: `${en} ${GUESS.en}` });
export const body = { id: 'body', name: { fa: 'تن', en: 'Body' },
  views: [
    { id: 'one', name: { fa: 'تن', en: 'Body' }, credit: BODY_CREDIT, note: note('نشانه‌های ذهن از همان اندامی می‌رویند که ممکنشان کرده: دست، دهان، سینه، سر. دورتر یعنی تازه‌تر؛ توخالی یعنی محل بحث؛ رنگ از سازنده است (سفید: نامعلوم). این پیوند تصویری است، نه علت.', 'What the mind made grows from the organ that made it possible: hand, mouth, chest, head. Farther out is younger; hollow means debated; the colour is the maker’s (white: unknown). The link is a picture, not a cause.') },
    { id: 'together', name: { fa: 'هم‌زمان‌ها', en: 'Contemporaries' }, credit: BODY_CREDIT, note: note('خط ما در میان و همه‌ی گونه‌های دیگرِ همان لحظه کنارش، هم‌مقیاس؛ ردیف‌های دورتر کمی کوچک‌تر کشیده شده‌اند.', 'Our line in the middle with every other species of that moment beside it, on one scale; the outer rows are drawn slightly smaller.') },
    { id: 'face', name: { fa: 'سر', en: 'Head' }, credit: BODY_CREDIT, note: note('مطالعه‌ی سر، بی‌چهره: همان پیکره از نزدیک، از روبه‌رو تا نیم‌رخ. چهره عمداً ساخته نشده؛ آنچه می‌ماند شکل جمجمه، پیشانی و آرواره است. پشت سر ساخته نشده.', 'A faceless head study: the same figure up close, from the front to the side. The face is left out on purpose; what remains is the shape of the skull, brow and jaw. The back of the head is not made.') }],
  setup: () => ({ a: 30, joints: null, last: null }),
  opts: () => [{ id: 'left', mark: '↺', name: tx('turnL') }, { id: 'right', mark: '↻', name: tx('turnR') }],
  isOn: () => false,
  opt(own, id) { own.a = deg(own.a + (id === 'left' ? -30 : 30)); },
  drag(dx, dy, pane) { pane.own.a = deg(pane.own.a + dx * .45); },
  draw(g, f, pane) {
    pane.own.joints = json('body/joints.json'); // asked for only once Body is drawn (V2-Q10)
    const p = toPos(f.T), sub = angles(pane.own.a); f.lineNow = f.D.lineAt(f.T); pane.own.last = { species: VIEW[f.view](g, f, pane, p, sub) };
    if (f.view !== 'face' && (f.focus.line || f.view === 'together')) ahead('body/line', p, sub);
  },
  items: (f, pane) => { const sp = pane.own.last.species.map(id => ({ label: short(f.D.sp(id).name), pick: { type: 'sp', id } })); return f.view === 'one' && f.main && f.focus.shown.length === 1 && pane.own.joints ? [...sp, ...made(f, f.focus.shown[0]).map(o => ({ label: L(o.name), pick: { type: 'out', id: o.id } }))] : sp; } };
