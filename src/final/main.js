// The dashboard: four live panes on one shared state. One pane is main, the others are side panes that can be hidden.
// Every change goes through set(); the next animation frame draws all visible panes together.
import { state as lang, setLang, L, t, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { toPos, toTime, clampT, label, onLine, round10 } from './time.js';
import { KEY, parse, write, hasState, makeMain } from './state.js';
import { createPane } from './pane.js';
import { PANES, litAreas } from './testpanes.js';
import { tx } from './text.js';

// Old links to the full pages (#sp-…, #site-…) open on the existing page.
const oldLink = () => /^#(sp|m|site|vs)-|^#(moments|brain|myths)$/.test(location.hash);
if (oldLink()) location.replace('index.html' + location.hash);
addEventListener('hashchange', () => { if (oldLink()) location.replace('index.html' + location.hash); });

const $ = s => document.querySelector(s);
let D;
try { D = await fetch('content/index.json').then(r => { if (!r.ok) throw new Error(`content/index.json: ${r.status}`); return r.json(); }); }
catch (e) { $('#dash').textContent = tx('loadFail'); throw e; }
const FAM = D.families.map(f => f.id), spById = Object.fromEntries(D.species.map(s => [s.id, s]));
D.sp = id => spById[id];
D.tree = [...D.species].sort((a, b) => FAM.indexOf(a.family) - FAM.indexOf(b.family) || b.start - a.start);

const spec = { panes: PANES, known: p => ({ sp: D.species, site: D.sites }[p.type] || []).some(x => x.id === p.id) };
const read = text => parse(text, spec);
const saved = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }; // storage can be blocked; the link still works
const S = read(hasState(location.search) ? location.search : saved());

tip.init();
$('#dash').innerHTML = `<header id="top"><span class="brand" id="brand"></span><output id="year"></output><div id="tray" role="group"></div><button type="button" class="chip" id="lang"></button></header>
<div id="panes"></div><section id="rail"><input type="range" id="time" min="0" max="1000" step="1" dir="ltr"></section><nav id="tabs"></nav>`;

function focus() {
  const one = S.pick && S.pick.type === 'sp' ? D.sp(S.pick.id) : null, l = onLine(D.sp, S.T);
  return one ? { species: [one.id], place: null, shown: [{ sp: one, cc: one.brain_cc, h: one.height_cm, alive: S.T <= one.start && S.T >= one.end }] }
    : { species: [l.near.id], place: null, shown: [{ sp: l.near, cc: l.cc, h: l.h, alive: true }] };
}

const api = { pick: p => set({ pick: p }), main: id => { const n = { main: S.main, hidden: S.hidden }; makeMain(n, id); set(n); },
  hide: id => id !== S.main && set({ hidden: PANES.map(p => p.id).filter(x => x === id || S.hidden.includes(x)) }),
  view: (id, v) => set({ views: { ...S.views, [id]: v } }), mark };
const panes = PANES.map(def => createPane(def, $('#panes'), api));

function set(patch) { Object.assign(S, patch); if ('T' in patch) S.T = clampT(S.T); if ('main' in patch || 'hidden' in patch || 'views' in patch) chrome(); save(); mark(); }

// ---------- one frame for everything ----------
let frameNo = 0, asked = false, lastCost = 0;
function mark() { if (!asked) { asked = true; requestAnimationFrame(frame); } }
function frame() {
  asked = false; const t0 = performance.now(), f = { n: ++frameNo, T: S.T, S, D, focus: focus() };
  for (const p of panes) p.draw(f);
  $('#year').textContent = label(S.T); const r = $('#time'), v = String(Math.round(toPos(S.T) * 1000)); if (r.value !== v) r.value = v; r.setAttribute('aria-valuetext', label(S.T));
  lastCost = performance.now() - t0;
}

// ---------- link and device ----------
let timer = 0;
function save() { if (!timer) timer = setTimeout(flushSave, 250); }
function flushSave() {
  clearTimeout(timer); timer = 0; const own = write(S);
  history.replaceState(history.state, '', `${location.pathname}?${write(S, location.search)}${location.hash}`);
  try { localStorage.setItem(KEY, own); } catch (e) { /* storage blocked: the link still carries the state */ }
}
addEventListener('pagehide', () => { if (timer) flushSave(); });

// ---------- words, tray, tabs ----------
function chrome() {
  document.documentElement.lang = lang.lang; document.documentElement.dir = lang.lang === 'fa' ? 'rtl' : 'ltr'; document.title = tx('title');
  $('#brand').textContent = t('brand'); $('#lang').textContent = lang.lang === 'fa' ? 'English' : 'فارسی'; $('#time').setAttribute('aria-label', t('time'));
  panes.forEach((p, i) => p.chrome(S, i));
  const side = panes.length - 1 - S.hidden.length; $('#panes').style.setProperty('--n', Math.max(1, side)); $('#panes').classList.toggle('solo', !side);
  $('#tray').setAttribute('aria-label', tx('tray'));
  $('#tray').innerHTML = PANES.filter(p => S.hidden.includes(p.id)).map(p => `<button type="button" class="chip" data-show="${p.id}">+ ${esc(L(p.name))}</button>`).join('')
    + (side ? `<button type="button" class="chip" data-act="hideall">${tx('hideAll')}</button>` : `<button type="button" class="chip" data-act="showall">${tx('showAll')}</button>`);
  $('#tabs').setAttribute('aria-label', tx('tabs'));
  $('#tabs').innerHTML = PANES.map(p => `<button type="button" data-main="${p.id}" aria-pressed="${S.main === p.id}">${esc(L(p.name))}</button>`).join('');
}
// A redraw of the words replaces the buttons, so focus goes back to the same one, or to the closest that still exists.
function keepFocus(box, pickBtn, fn) { const inside = $(box).contains(document.activeElement); fn(); if (inside) ($(pickBtn) || $(box).querySelector('button'))?.focus(); }
$('#tray').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; keepFocus('#tray', '#none', () =>
  set({ hidden: b.dataset.show ? S.hidden.filter(x => x !== b.dataset.show) : b.dataset.act === 'hideall' ? PANES.map(p => p.id).filter(id => id !== S.main) : [] })); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-main]'); if (b) keepFocus('#tabs', `#tabs [data-main="${b.dataset.main}"]`, () => api.main(b.dataset.main)); });
$('#lang').addEventListener('click', () => { setLang(lang.lang === 'fa' ? 'en' : 'fa'); chrome(); mark(); });
$('#time').addEventListener('input', e => set({ T: toTime(e.target.value / 1000) }));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select')) return;
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (m) { e.preventDefault(); api.main(PANES[m[1] - 1].id); }
  else if (e.key === 'Escape' && S.pick) api.pick(null);
});
new ResizeObserver(mark).observe($('#panes')); panes.forEach(p => new ResizeObserver(mark).observe(p.canvas));
document.fonts?.ready.then(mark);

// Read-only handle for qa/final-smoke.js; the page itself never uses it.
window.tabarFinal = { S, D, panes, set, parse: read, litAreas, round10, audio: null, flush: frame, get frameNo() { return frameNo; }, get lastCost() { return lastCost; } };
chrome(); mark();
