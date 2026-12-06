// The pane contract. A pane definition is
//   { id, name: {fa, en}, views: [{ id, name: {fa, en}, note?: {fa, en}, credit?: {text, href} }], setup?(D) -> own, draw(g, f, pane), items(f, pane) -> [{ label, pick }], drag?(dx, dy, pane), zoom?(factor, pane): the wheel, two fingers and the keys (with drag) all use these two,
//     load?(own, get): fetch what the pane alone needs, opts?(view) -> [{ id, name, icon? (svg inner, 24 grid), mark? (a glyph), toggle? }] with isOn(own, id)
//     and opt(own, id, get): icon buttons under the main pane; a view's note and credit open from its "؟" button,
//     touch?(pane): a finger or the mouse went down on the canvas, deco?(el, f, pane): fill a layer over the canvas (called before draw),
//     step?(dt, f, pane) -> true while the pane still moves by itself (f.still: the reader asked for no motion) }
// draw gets a fitted 2D context g and the frame f = { n, T, t, W, H, S, D, focus, view, main, playing, still }; t is seconds for
// small motion, always 0 when still. It never keeps state outside pane.own and reports what can be clicked with
// pane.hit(x, y, r, pick, label). items is the same things as a list for the keyboard.
import { L, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { tx } from './text.js';
import { paneIcon } from './icons.js';

const EDGE = 36, SWIPE = 56;
export function createPane(def, host, api) {
  const el = document.createElement('section'); el.className = 'pane'; el.dataset.pane = def.id; el.id = 'pane-' + def.id;
  // No titles (Al, v3): a side pane shows only its picture as a button that makes it main, and ✕. The main pane's modes are
  // switched with the chevrons on both edges of the stage and the dots (pick 3A); their names are only in the labels.
  el.innerHTML = `<header><button type="button" class="pname" data-act="main">${paneIcon(def.id)}</button><button type="button" class="px" data-act="hide">✕</button></header>
    <canvas></canvas><div class="pdeco"></div><div class="pmode"><button type="button" class="chev" data-step="-1"></button><div class="dots" role="group"></div><button type="button" class="chev" data-step="1"></button></div><div class="popts"></div><div class="klist" role="group"></div>`;
  host.append(el);
  const canvas = el.querySelector('canvas'), deco = el.querySelector('.pdeco'), ctx = canvas.getContext('2d'), list = el.querySelector('.klist'), mode = el.querySelector('.pmode'), dots = mode.querySelector('.dots');
  let sig = null, broken = false, stuck = false, press = null, over = null;
  const pane = { id: def.id, def, el, canvas, hits: [], own: def.setup ? def.setup(api.D) : {}, main: false, drawnFrame: -1, drawnT: null, drawnFocus: null, draw, step, chrome, nearest,
    hit(x, y, r, pick, label) { pane.hits.push({ x, y, r, pick, label }); } };

  // The closest target the point is inside of (a target's radius is at least 10 px, so a finger can reach it).
  function nearest(x, y) { let best = null, bd = 0;
    for (const h of pane.hits) { const d = Math.hypot(h.x - x, h.y - y) - Math.max(10, h.r); if (d < bd) { bd = d; best = h; } } return best; }

  const frameOf = f => ({ ...f, W: canvas.clientWidth, H: canvas.clientHeight, view: viewId(f.S), main: f.S.main === def.id });
  const viewId = S => S.views[def.id] || def.views[0].id;
  // One bad step must not stop the other panes; it is reported once, with the drawing errors.
  function step(dt, f) { if (!def.step || !canvas.clientWidth) return false; try { return !!def.step(dt, frameOf(f), pane); } catch (e) { if (!stuck) { stuck = true; console.error(`pane ${def.id}:`, e); } return false; } }

  // The canvas drops its backing store size when the element changes size; a pane that is not on screen is skipped.
  function draw(f) {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return false;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(W * d), h = Math.round(H * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H); pane.hits = [];
    const frame = frameOf(f);
    ctx.save();
    try { if (def.deco) { deco.style.top = canvas.offsetTop + 'px'; deco.style.height = H + 'px'; def.deco(deco, frame, pane); } def.draw(ctx, frame, pane); keys(def.items(frame, pane)); broken = false; }
    catch (e) { if (!broken) { broken = true; console.error(`pane ${def.id}:`, e); } } // reported once; the other panes go on
    ctx.restore(); pane.drawnFrame = f.n; pane.drawnT = f.T; pane.drawnFocus = f.focus;
    if (over) { const h2 = nearest(over.x, over.y); if (!h2 || h2.label !== over.label) { over = null; tip.hide(); } }
    return true;
  }

  // Keyboard list: one tab stop, arrows inside. Rebuilt only when it changes, and focus stays on the same thing.
  function keys(items) {
    const s = items.map(i => i.pick.type + ':' + i.pick.id + i.label).join('|'); if (s === sig) return; sig = s;
    const had = list.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    list.innerHTML = items.map(i => `<button type="button" tabindex="-1" data-k="${esc(i.pick.type + ':' + i.pick.id)}">${esc(i.label)}</button>`).join('');
    const all = [...list.children], keep = had && (all.find(b => b.dataset.k === had) || all[0]);
    (keep || all[0])?.setAttribute('tabindex', '0'); if (keep) keep.focus({ preventScroll: true });
  }
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = b.dataset.k.indexOf(':'); api.pick({ type: b.dataset.k.slice(0, i), id: b.dataset.k.slice(i + 1) }); });
  list.addEventListener('keydown', e => { const all = [...list.children], i = all.indexOf(document.activeElement); if (i < 0) return;
    const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (j === undefined || !all[j]) return;
    e.preventDefault(); all[i].setAttribute('tabindex', '-1'); all[j].setAttribute('tabindex', '0'); all[j].focus(); });

  // Pointer: a still press picks the closest target. On empty canvas it clears the pick (main) or makes the pane main (side).
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // Two fingers zoom; they never pick. When one of them is lifted, the other goes on turning from where it is.
  const fingers = new Map(), gap = () => { const [a, b] = fingers.values(); return Math.hypot(a.x - b.x, a.y - b.y); }, lift = id => { fingers.delete(id); const [left] = fingers; if (fingers.size === 1) press = { id: left[0], x0: left[1].x, y0: left[1].y, x: left[1].x, y: left[1].y, m: 99 }; else if (!fingers.size) press = null; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; def.touch?.(pane); if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); press = fingers.size > 1 ? null : { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, m: 0, t0: performance.now(), edge: (x => x < EDGE || x > canvas.clientWidth - EDGE)(at(e)[0]), touch: e.pointerType !== 'mouse' };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events cannot be captured */ } });
  canvas.addEventListener('pointermove', e => { const q = fingers.get(e.pointerId);
    if (q) { const two = fingers.size === 2, was = two ? gap() : 0; q.x = e.clientX; q.y = e.clientY; if (two) { const d = gap(); if (def.zoom && pane.main && was > 0 && d > 0) { def.zoom(d / was, pane); api.mark(); } return; } }
    if (press && press.id === e.pointerId) { const dx = e.clientX - press.x, dy = e.clientY - press.y; press.m = Math.max(press.m, Math.hypot(e.clientX - press.x0, e.clientY - press.y0)); press.x = e.clientX; press.y = e.clientY;
      if (press.m > 6 && def.drag && !(press.touch && press.edge)) { def.drag(dx, dy, pane); api.mark(); } return; }
    if (e.pointerType !== 'mouse') return; const [x, y] = at(e), h = nearest(x, y); canvas.style.cursor = h ? 'pointer' : '';
    if (h) { over = { x, y, label: h.label }; tip.at(esc(h.label), e.clientX, e.clientY); } else if (over) { over = null; tip.hide(); } });
  canvas.addEventListener('pointerup', e => { const p = press; lift(e.pointerId); if (p && p.id === e.pointerId && swipe(p, e)) return; if (!p || p.id !== e.pointerId || p.m > 6) return;
    const h = nearest(...at(e)); if (h) api.pick(h.pick); else if (el.classList.contains('main')) api.pick(null); else api.main(def.id); });
  canvas.addEventListener('pointercancel', e => lift(e.pointerId)); canvas.addEventListener('lostpointercapture', e => lift(e.pointerId));
  canvas.addEventListener('pointerleave', () => { if (over) { over = null; tip.hide(); } });
  if (def.zoom) canvas.addEventListener('wheel', e => { if (!pane.main) return; e.preventDefault(); def.zoom(Math.exp(-e.deltaY * .0015), pane); api.mark(); }, { passive: false });
  // Keys for whatever can be turned or zoomed (the body and the brain turn only: no zoom keys there).
  if (def.zoom || def.drag) canvas.addEventListener('keydown', e => { if (!pane.main || e.ctrlKey || e.metaKey || e.altKey) return; const turn = { ArrowRight: [-30, 0], ArrowLeft: [30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key], z = def.zoom && { '+': 1.3, '=': 1.3, '-': 1 / 1.3, '−': 1 / 1.3 }[e.key];
    if (!(turn && def.drag) && !z) return; e.preventDefault(); turn ? def.drag(...turn, pane) : def.zoom(z, pane); api.mark(); });
  el.querySelector('header').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) a.dataset.act === 'main' ? api.main(def.id) : api.hide(def.id); });
  // A finger swipe across the main stage switches the mode (pick 3A): from an edge on a pane that turns by dragging (globe,
  // body, brain), from anywhere on one that does not (the tree), and never while the tree's time line is being dragged.
  function swipe(p, e) { const dx = e.clientX - p.x0, dy = e.clientY - p.y0, n = def.views.length;
    if (!p.touch || !pane.main || n < 2 || Math.abs(dx) < SWIPE || Math.abs(dy) > Math.abs(dx) * .6 || performance.now() - p.t0 > 700) return false;
    if (def.drag && !p.edge) return false; if (performance.now() - (pane.own.lineAt || 0) < 300) return false;
    const rtl = document.documentElement.dir === 'rtl', step = (dx < 0) !== rtl ? 1 : -1; goView(nowIndex() + step); return true; }
  const goView = i => { const n = def.views.length; api.view(def.id, def.views[(i + n) % n].id); };
  const nowIndex = () => def.views.findIndex(v => v.id === viewId(api.S));
  mode.addEventListener('click', e => { const c = e.target.closest('[data-step]'), d = e.target.closest('[data-v]'); if (c) goView(nowIndex() + +c.dataset.step); else if (d) api.view(def.id, d.dataset.v); });

  // Icon buttons under the main pane (layers, turning; approved mock B: 44 px to hit, a 32 px ring, filled when on, the name on
  // hover or a long press), and "؟": a note on what the picture does and does not claim, with the credit of its pictures.
  const opts = el.querySelector('.popts'); let optSig = null;
  const svg = i => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${i}</svg>`;
  function options(S) {
    const v = def.views.find(x => x.id === viewId(S)), list = def.opts ? def.opts(v.id) : [], s = document.documentElement.lang + v.id; opts.hidden = !(list.length || v.note || v.credit);
    if (s !== optSig) { optSig = s; const open = opts.querySelector('details')?.open;
      opts.innerHTML = `<div class="grp" role="group" aria-label="${esc(tx('layers'))}: ${esc(L(def.name))}">` + list.map(o => `<button type="button" class="ib" data-opt="${o.id}" aria-label="${esc(o.name)}" data-name="${esc(o.name)}">${o.icon ? svg(o.icon) : `<span aria-hidden="true">${esc(o.mark || '')}</span>`}</button>`).join('') + '</div>'
        + (v.note || v.credit ? `<details class="pnote"${open ? ' open' : ''}><summary class="ib q" aria-label="${tx('about')}: ${esc(L(v.name))}" data-name="${esc(tx('aboutSrc'))}"><span aria-hidden="true">${tx('ask')}</span></summary><div class="pbox" tabindex="0">${v.note ? `<p>${esc(L(v.note))}</p>` : ''}${v.credit ? `<a class="credit" dir="ltr" href="${esc(v.credit.href)}" target="_blank" rel="noopener">${esc(v.credit.text)}</a>` : ''}</div></details>` : ''); }
    for (const o of list) if (o.toggle) opts.querySelector(`[data-opt="${o.id}"]`).setAttribute('aria-pressed', String(def.isOn(pane.own, o.id)));
  }
  // A long press shows the name instead of pressing (touch screens have no hover). Not for the mouse: it has hover, and a slow
  // click must still press. The click that ends a long press is swallowed; anything after it (the next tap, a key) is not.
  let longT = 0, long = false;
  opts.addEventListener('pointerdown', e => { const b = e.target.closest('.ib'); long = false; clearTimeout(longT); if (!b || e.pointerType === 'mouse') return;
    longT = setTimeout(() => { long = true; opts.querySelectorAll('.show').forEach(x => x.classList.remove('show')); b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 1600); }, 450); });
  opts.addEventListener('pointerleave', () => clearTimeout(longT));
  for (const n of ['pointerup', 'pointercancel']) opts.addEventListener(n, () => { clearTimeout(longT); if (long) setTimeout(() => { long = false; }, 0); });
  opts.addEventListener('keydown', () => { long = false; });
  opts.addEventListener('contextmenu', e => { if (e.target.closest('.ib')) e.preventDefault(); });
  opts.addEventListener('click', async e => { if (long && e.target.closest('.ib')) { long = false; e.preventDefault(); return; } const b = e.target.closest('[data-opt]'); if (!b) return;
    const done = def.opt(pane.own, b.dataset.opt, api.get); options(api.S); api.mark(); try { await done; } catch (err) { console.error(`pane ${def.id}:`, err); } options(api.S); api.mark(); });
  if (def.load) def.load(pane.own, api.get).catch(e => console.error(`pane ${def.id}:`, e)).finally(() => api.mark());

  // Names, and which parts of the header make sense right now.
  function chrome(S, i) {
    const main = S.main === def.id, name = L(def.name); pane.main = main; options(S); el.classList.toggle('main', main); el.classList.toggle('off', S.hidden.includes(def.id));
    el.setAttribute('aria-label', name); if (main && (def.zoom || def.drag)) { canvas.tabIndex = 0; canvas.removeAttribute('aria-hidden'); canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', `${name}: ${tx(def.zoom ? 'keys' : 'turnKeys')}`); } else { canvas.removeAttribute('tabindex'); canvas.setAttribute('aria-hidden', 'true'); canvas.removeAttribute('role'); canvas.removeAttribute('aria-label'); } list.setAttribute('aria-label', `${name}: ${tx('listOf')}`);
    const b = el.querySelector('.pname'); b.hidden = main; b.setAttribute('aria-label', `${tx('makeMain')}: ${name} (${i + 1})`); b.dataset.tip = name;
    const x = el.querySelector('.px'); x.hidden = main; x.setAttribute('aria-label', `${tx('hide')}: ${name}`);
    const n = def.views.length, cur = def.views.findIndex(v => v.id === viewId(S)), nm = k => L(def.views[(cur + k + n) % n].name); mode.hidden = n < 2;
    for (const c of mode.querySelectorAll('.chev')) { const k = +c.dataset.step; c.setAttribute('aria-label', `${tx(k < 0 ? 'prevView' : 'nextView')}: ${nm(k)}`); c.dataset.tip = nm(k); }
    dots.setAttribute('aria-label', `${tx('view')}: ${name}`); const had = dots.contains(document.activeElement);
    dots.innerHTML = def.views.map((v, j) => `<button type="button" data-v="${v.id}" aria-pressed="${j === cur}" aria-label="${esc(L(v.name))}"></button>`).join(''); if (had) dots.querySelector('[aria-pressed=true]')?.focus();
  }
  return pane;
}
