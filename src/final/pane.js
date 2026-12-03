// The pane contract. A pane definition is
//   { id, name: {fa, en}, views: [{ id, name: {fa, en} }], setup?() -> own, draw(g, f, pane), items(f, pane) -> [{ label, pick }], drag?(dx, dy, pane), wheel?(dy, pane) }
// draw gets a fitted 2D context g and the frame f = { n, T, W, H, S, D, focus, view, main }; it never keeps state outside
// pane.own and reports what can be clicked with pane.hit(x, y, r, pick, label). items is the same things as a list for the keyboard.
import { L, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { tx } from './text.js';

export function createPane(def, host, api) {
  const el = document.createElement('section'); el.className = 'pane'; el.dataset.pane = def.id; el.id = 'pane-' + def.id;
  el.innerHTML = `<header><button type="button" class="pname" data-act="main"></button><select class="pview"></select><button type="button" class="px" data-act="hide">✕</button></header>
    <canvas></canvas><div class="klist" role="group"></div>`;
  host.append(el);
  const canvas = el.querySelector('canvas'), ctx = canvas.getContext('2d'), list = el.querySelector('.klist'), sel = el.querySelector('.pview');
  let sig = null, broken = false, press = null, over = null;
  const pane = { id: def.id, def, el, canvas, hits: [], own: def.setup ? def.setup() : {}, drawnFrame: -1, drawnT: null, drawnFocus: null, draw, chrome, nearest,
    hit(x, y, r, pick, label) { pane.hits.push({ x, y, r, pick, label }); } };

  // The closest target the point is inside of (a target's radius is at least 10 px, so a finger can reach it).
  function nearest(x, y) { let best = null, bd = 0;
    for (const h of pane.hits) { const d = Math.hypot(h.x - x, h.y - y) - Math.max(10, h.r); if (d < bd) { bd = d; best = h; } } return best; }

  // The canvas drops its backing store size when the element changes size; a pane that is not on screen is skipped.
  function draw(f) {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return false;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(W * d), h = Math.round(H * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H); pane.hits = [];
    const frame = { ...f, W, H, view: f.S.views[def.id] || def.views[0].id, main: f.S.main === def.id };
    ctx.save();
    try { def.draw(ctx, frame, pane); keys(def.items(frame, pane)); broken = false; }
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
  canvas.addEventListener('pointerdown', e => { if (e.button) return; press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, m: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events cannot be captured */ } });
  canvas.addEventListener('pointermove', e => {
    if (press && press.id === e.pointerId) { const dx = e.clientX - press.x, dy = e.clientY - press.y; press.m = Math.max(press.m, Math.hypot(e.clientX - press.x0, e.clientY - press.y0)); press.x = e.clientX; press.y = e.clientY;
      if (press.m > 6 && def.drag) { def.drag(dx, dy, pane); api.mark(); } return; }
    if (e.pointerType !== 'mouse') return; const [x, y] = at(e), h = nearest(x, y); canvas.style.cursor = h ? 'pointer' : '';
    if (h) { over = { x, y, label: h.label }; tip.at(esc(h.label), e.clientX, e.clientY); } else if (over) { over = null; tip.hide(); } });
  canvas.addEventListener('pointerup', e => { const p = press; press = null; if (!p || p.id !== e.pointerId || p.m > 6) return;
    const h = nearest(...at(e)); if (h) api.pick(h.pick); else if (el.classList.contains('main')) api.pick(null); else api.main(def.id); });
  canvas.addEventListener('pointercancel', () => { press = null; });
  canvas.addEventListener('pointerleave', () => { if (over) { over = null; tip.hide(); } });
  if (def.wheel) canvas.addEventListener('wheel', e => { e.preventDefault(); def.wheel(e.deltaY, pane); api.mark(); }, { passive: false });
  el.querySelector('header').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) a.dataset.act === 'main' ? api.main(def.id) : api.hide(def.id); });
  sel.addEventListener('change', () => api.view(def.id, sel.value));

  // Names, and which parts of the header make sense right now.
  function chrome(S, i) {
    const main = S.main === def.id, name = L(def.name); el.classList.toggle('main', main); el.classList.toggle('off', S.hidden.includes(def.id));
    el.setAttribute('aria-label', name); canvas.setAttribute('aria-hidden', 'true'); list.setAttribute('aria-label', `${name}: ${tx('listOf')}`);
    const b = el.querySelector('.pname'); b.textContent = name; b.disabled = main; b.setAttribute('aria-label', main ? name : `${tx('makeMain')}: ${name} (${i + 1})`);
    const x = el.querySelector('.px'); x.hidden = main; x.setAttribute('aria-label', `${tx('hide')}: ${name}`);
    sel.hidden = def.views.length < 2; sel.setAttribute('aria-label', `${tx('view')}: ${name}`);
    sel.innerHTML = def.views.map(v => `<option value="${v.id}">${esc(L(v.name))}</option>`).join(''); sel.value = S.views[def.id] || def.views[0].id;
  }
  return pane;
}
