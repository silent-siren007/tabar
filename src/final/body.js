// The body: the layered anatomy model (BodyParts3D) walking on a lit disc, reshaped by our line's numbers at the shared time
// (or by the picked species). Muscle and bone by default, skin as the one option. What the mind made grows from the organ
// that made it possible. The 3D model lives in anatomy.js; this pane only asks it for pictures and draws them.
import { L, num, t, sep } from '../i18n.js';
import { toPos } from './time.js';
import { aliveAt } from './rules.js';
import { tx, short } from './text.js';
import { INK, clamp, mix, dot, ring, glow, text } from './draw.js';
import { engine, params, lineParams, ANATOMY_CREDIT } from './anatomy.js';

export { ANATOMY_CREDIT_ROW } from './anatomy.js'; // the image-credits dialog's row (main.js)
const SKIN = { fa: 'پوست', en: 'Skin' };
const HEAD = { fa: 'فقط سر', en: 'Head only' }, WHOLE = { fa: 'کل بدن', en: 'Whole body' };
const ICON = { whole: '<circle cx="12" cy="3.8" r="2"/><path d="M12 6.5v7.5M8 9.5l4-1.5 4 1.5M9.5 21l2.5-7 2.5 7"/>', head: '<path d="M12 3.5a6 6 0 0 1 6 6c0 2-1 3.2-1.4 4.4L16 20.5H9.5v-3H7.6a1.5 1.5 0 0 1-1.5-1.5v-2.2L5 12.6l1.2-2.2A6 6 0 0 1 12 3.5z"/>', skin: '<circle cx="12" cy="4.6" r="2.3"/><path d="M8.2 21l.9-6.6-1.6-.6.5-4.4c.2-1.3 1.3-2.2 2.6-2.2h2.8c1.3 0 2.4.9 2.6 2.2l.5 4.4-1.6.6.9 6.6"/>' };
const SIDE_FPS = 12, WALK = .92;
let late = false; // true once the page has loaded and been idle a moment: a side body may load then
const idle = new Promise(res => { const go = () => (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => { late = true; res(); }, { timeout: 4000 }); document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }); }); // a side pane is a small, slower copy of the same live model

// ---------- what the mind made, growing from the organ that made it possible (rest coordinates of the rig)
const ANCH = { tools: ['hand.R', [-.26, .84, .03]], fire: ['hand.L', [.26, .84, .03]], diet: ['jaw', [0, 1.535, .075]], language: ['neck', [0, 1.46, .03]], social: ['thU', [0, 1.3, .08]], symbols: ['head', [.02, 1.68, .06]], culture: ['head', [0, 1.7, -.06]] };
const FAN = { tools: -.12, fire: Math.PI + .12, diet: -.42, language: -.06, social: Math.PI - .3, symbols: -1.15, culture: -2 };
const maker = (D, o) => { if (D.makers[o.id].unknown) return null; const l = D.makers[o.id].species.map(D.sp); return l.find(s => aliveAt(s, o.time)) || l[0]; };
// Our line gets everything made by now; a picked species only what it is named for.
const made = (f, q) => f.D.outputs.filter(o => o.time >= f.T - 1e-9 && (f.focus.line || (!f.D.makers[o.id].unknown && f.D.makers[o.id].species.includes(q.sp.id))));
function fan(g, f, pane, E, q) {
  const list = made(f, q), reach = Math.min(f.W * .46, f.H * .42), yaw = pane.own.yaw;
  for (const area of f.D.areas) {
    const evs = list.filter(o => o.area === area.id).sort((x, y) => y.time - x.time); if (!evs.length) continue;
    const o0 = E.at(...ANCH[area.id]); let an = FAN[area.id];
    if (area.id === 'tools' || area.id === 'fire') an = o0[0] >= f.W / 2 ? -.1 : Math.PI + .1; else if ((area.id === 'diet' || area.id === 'language') && Math.sin(yaw) > .1) an = Math.PI - an;
    evs.forEach((o, j) => { // farther out is younger
      const d = mix(.2, 1, toPos(o.time) ** 1.2) * reach * (Math.abs(Math.cos(an)) > .6 ? .88 : .6), w = an + ((j % 3) - 1) * .2, up = Math.sin(w) < -.5 ? Math.min(d, d / reach * Math.max(0, o0[1] - 14) / -Math.sin(w) * 1.4) : d;
      const x = clamp(o0[0] + Math.cos(w) * up, 14, f.W - 14), y = clamp(o0[1] + Math.sin(w) * up, 14, f.H - 14), s = maker(f.D, o), col = s ? s.color : INK, fresh = clamp(1 - Math.abs(toPos(o.time) - toPos(f.T)) / .04), sel = f.S.pick?.type === 'out' && f.S.pick.id === o.id;
      g.beginPath(); g.moveTo(o0[0], o0[1]); g.quadraticCurveTo(mix(o0[0], x, .5), o0[1], x, y); g.strokeStyle = '#efe9dd55'; g.lineWidth = 1; g.stroke(); glow(g, x, y, 9 + fresh * 22, col, .55);
      if (o.certainty === 'debated') { dot(g, x, y, 5, '#1a181c'); ring(g, x, y, 5, col); } else dot(g, x, y, 5, col); if (sel) ring(g, x, y, 11, '#e8b04b', 3);
      pane.hit(x, y, 13, { type: 'out', id: o.id }, `${L(area.name)}: ${L(o.name)}`); });
    dot(g, o0[0], o0[1], 3, '#fff');
  }
}
// Our line passes through times when none of its anchors was alive: then it is only "our line".
const lineName = (f, s) => aliveAt(s, f.T) ? short(s.name) : t('line');
const nameOf = (f, q) => f.focus.line ? lineName(f, q.sp) : short(q.sp.name) + (q.alive ? '' : sep() + tx('notAlive'));

const NOTE = { fa: 'کالبد یک مرد امروزی (BodyParts3D) که با عددهای هر گونه تغییر شکل می‌دهد: قد، وزن، اندازه‌ی مغز، شکل جمجمه، درازی دست و پا، خمیدگی. میان گونه‌ها درون‌یابی شده و گذار واقعی را نشان نمی‌دهد. عضله و استخوانِ گونه‌های کهن همان الگوی امروزی است، کشیده و فشرده؛ راه رفتن یک گام عمومی است، نه بازسازی. رنگ پوست از فسیل به دست نمی‌آید. نشانه‌های ذهن از همان اندامی می‌رویند که ممکنشان کرده: دست، دهان، سینه، سر. دورتر یعنی تازه‌تر؛ توخالی یعنی محل بحث؛ رنگ از سازنده است (سفید: نامعلوم). این پیوند تصویری است، نه علت. فقط پوست، عضله، استخوان و چشم نگه داشته شده، مش‌ها ساده شده‌اند و اسکلت حرکتی و نور تازه دارند؛ صاحب اثر این استفاده را تأیید نکرده است.',
  en: 'The anatomy of one modern man (BodyParts3D), reshaped with the numbers of each species: height, weight, brain size, skull shape, arm and leg length, stoop. Between species it is blended and shows no real transition. The muscles and bones of old species are the modern pattern, stretched and squeezed; the walk is a generic gait, not a reconstruction. Skin colour does not fossilise. What the mind made grows from the organ that made it possible: hand, mouth, chest, head. Farther out is younger; hollow means debated; the colour is the maker’s (white: unknown). The link is a picture, not a cause. Only skin, muscle, bone and eyes were kept, the meshes simplified, a walking rig and new light added; the licensor does not endorse this use.' };

export const body = { id: 'body', name: { fa: 'تن', en: 'Body' },
  views: [{ id: 'one', name: { fa: 'تن', en: 'Body' }, credit: ANATOMY_CREDIT, note: NOTE }],
  // Opened as a side pane on the first screen, the body loads only once the page is idle; then the pane is drawn again.
  load: () => idle,
  setup: () => ({ yaw: -.62, ph: .25, skin: false, head: false, h: 168, snap: null, shot: 0, sig: '', pts: null, last: null }),
  opts: () => [{ id: 'whole', name: L(WHOLE), toggle: true, icon: ICON.whole }, { id: 'head', name: L(HEAD), toggle: true, icon: ICON.head }, { id: 'skin', name: L(SKIN), toggle: true, icon: ICON.skin }],
  isOn: (own, id) => id === 'skin' ? own.skin : id === 'head' ? own.head : id === 'whole' ? !own.head : false,
  opt(own, id) { if (id === 'head' || id === 'whole') { own.head = id === 'head'; own.sig = ''; return; } if (id !== 'skin') return; own.skin = !own.skin; own.sig = ''; if (own.skin) return engine().skinLoading.then(() => { if (!engine().layers.skin) own.skin = false; }); }, // no skin to show: the button stays off
  drag(dx, dy, pane) { pane.own.yaw -= dx * .008; pane.own.sig = ''; },
  // Always walking, at the pace of its height; a reader who asked for no motion sees it stand still.
  step(dt, f, pane) { if (f.still) return false; pane.own.ph += dt * WALK * Math.sqrt(168 / pane.own.h); return true; },
  draw(g, f, pane) {
    if (!f.main && !late) return; // a side body waits until the first screen has loaded (5 MB of geometry)
    const own = pane.own, E = engine(), q = f.focus.shown[0], p = f.focus.line ? lineParams(f.D.sp, f.T) : params(q.sp), walk = !f.still;
    own.h = p.h; own.last = { species: [q.sp.id], skin: own.skin, head: f.main && own.head, walk, ph: own.ph, ready: E.ready }; f.lineNow = f.D.lineAt(f.T);
    if (!E.ready) { if (E.failed) text(g, tx('loadFail'), f.W / 2, f.H / 2, { o: 1, max: f.W - 20 }); return; }
    // The main pane renders every frame; a side pane at a lower resolution and a few times a second, from a kept copy. Moving
    // time (and the walk) waits for the side pane's next tick; only a change the reader made (skin, turning, size) draws at once.
    const ratio = f.main ? Math.min(1.5, devicePixelRatio || 1) : Math.min(1, devicePixelRatio || 1), head = f.main && own.head, sig = [f.main, f.W, f.H, own.skin, own.yaw, q.sp.id, E.layers.skin, head].join('|'), now = performance.now();
    if (f.main || sig !== own.sig || now - own.shot > 1000 / SIDE_FPS || !own.snap) {
      const c = E.render({ w: f.W, h: f.H, ratio, p, ph: walk ? own.ph : .25, walk, skin: own.skin, yaw: own.yaw, pit: .06, head }); own.sig = sig; own.shot = now;
      own.pts = ['head', 'thU', 'root'].map((b, i) => E.at(b, [[0, 1.62, 0], [0, 1.25, .04], [0, .93, 0]][i])); own.last.layers = E.last.layers;
      if (f.main) { own.snap = null; g.drawImage(c, 0, 0, f.W, f.H); }
      else { const s = own.snap || (own.snap = document.createElement('canvas')); if (s.width !== c.width || s.height !== c.height) { s.width = c.width; s.height = c.height; } const x = s.getContext('2d'); x.clearRect(0, 0, s.width, s.height); x.drawImage(c, 0, 0); }
    }
    if (!f.main) g.drawImage(own.snap, 0, 0, f.W, f.H);
    for (const [x, y] of own.pts) pane.hit(x, y, f.main ? 14 : 18, { type: 'sp', id: q.sp.id }, short(q.sp.name));
    if (f.main) {
      if (!head) fan(g, f, pane, E, q);
      text(g, nameOf(f, q), f.W / 2, f.H - 12, { c: f.focus.line ? INK : q.sp.color, w: 500, z: 13, o: 1, max: f.W });
      // v3 (Al): the height is written as a number above the head, with a short line at the top of the head.
      if (!head) { const crown = E.at('head', [0, 1.74, 0]), x = crown[0], y = crown[1] - 6;
        g.strokeStyle = '#e8b04b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x + 22, y); g.stroke();
        text(g, q.h ? `${num(Math.round(q.h))} ${tx('cm')}${!f.focus.line && q.sp.height_estimated ? ' ≈' : ''}` : tx('noHeight'), x, y - 9, { c: '#e8b04b', w: 700, z: q.h ? 20 : 13, o: 1, max: f.W }); }
    }
  },
  items: (f, pane) => { const q = f.focus.shown[0], sp = [{ label: short(q.sp.name), pick: { type: 'sp', id: q.sp.id } }]; return f.main && pane.own.pts ? [...sp, ...made(f, q).map(o => ({ label: L(o.name), pick: { type: 'out', id: o.id } }))] : sp; } };
