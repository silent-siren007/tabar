// The first screen. One console (time, who is alive, switches), one stage (the globe, or whatever you asked
// more about), one being (body and brain on our line), and one band (every lineage; it is also the time slider).
// Everything reads one shared state and redraws together when time moves.
import './count.js';
import { TMAX, TMIN, toPos, toTime, LINE } from './scale.js';
import { state as lang, setLang, L, num, t, fmtT, yearParts, esc } from './i18n.js';
import { createGlobe } from './globe.js';
import { createBand } from './band.js';
import { createPlates } from './plates.js';
import { drawBrain, CC_MODERN } from './brain.js';
import { silhouette, bodyOf, mixBody } from './figure.js';
import { aliveList, card, srcMark, momentNow } from './cards.js';
import { tip } from './tip.js';
import { renderPage } from './pages.js';

const D = await fetch('content/index.json').then(r => r.json());
D.land = await fetch('content/land-110m.json').then(r => r.json());
D.borders = await fetch('content/countries-110m.json').then(r => r.json()).catch(() => null);
const FAM = D.families.map(f => f.id);
D.tree = [...D.species].sort((a, b) => FAM.indexOf(a.family) - FAM.indexOf(b.family) || b.start - a.start);
D.sp = id => D.species.find(s => s.id === id);
D.skullOf = s => ({ cc: s.brain_cc, ...s.skull });

const S = { T: TMAX, sel: null, open: null, mo: null, showLayers: false, stage: 'globe', playing: false, speed: 1, layers: { routes: true, sites: true, ice: false, borders: false }, seen: new Set() };
try { JSON.parse(localStorage.getItem('tabar-seen') || '[]').forEach(x => S.seen.add(x)); } catch (e) {}
const $ = s => document.querySelector(s);
const alive = s => S.T <= s.start && S.T >= s.end;
let cssCache = null;
const css = () => { if (!cssCache) { const c = getComputedStyle(document.documentElement); cssCache = {}; for (const k of ['bg', 'panel', 'line', 'fg', 'mut', 'ocean', 'land', 'grat', 'accent', 'ice', 'bone', 'socket']) cssCache[k] = c.getPropertyValue('--' + k).trim(); } return cssCache; };
const go = h => { location.hash = h; };
const spChip = s => `<a class="spchip" href="#sp-${s.id}"><i style="background:${s.color}"></i>${esc(L(s.name))}</a>`;
tip.init();

$('#home').innerHTML = `
<aside class="console">
  <div class="c-top"><span class="brand" data-t="brand"></span><button class="chipbtn langbtn" type="button"></button></div>
  <div class="year"><output id="yNum"></output><span id="yUnit"></span><b id="yChap"></b></div>
  <div class="dock" id="dock"></div>
  <div class="layers" id="layers"></div>
  <div class="playrow"><button class="playb" id="play" type="button"></button><div class="seg" id="speed" role="group"></div></div>
</aside>
<section class="scene" id="stage" data-mode="globe">
  <canvas id="globe"></canvas>
  <div class="zoom" id="zoom"><button type="button" data-z="in">+</button><button type="button" data-z="out">−</button></div>
  <div id="plates"></div>
  <button class="chipbtn" id="toGlobe" type="button" hidden></button>
  <p class="hint" id="hint" data-t="hint"></p>
</section>
<section class="being" id="being">
  <svg id="bodySvg"></svg><canvas id="lens"></canvas>
  <div class="who" id="bWho"></div>
  <div class="areas" id="areas"></div>
</section>
<section class="band" id="band"><svg id="bandSvg" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="1000"></svg></section>`;

// Where we are on the line that leads to us: the two anchors around this moment, and everything blended between them.
function onLine() {
  let i = 0; while (i < LINE.length - 2 && S.T < LINE[i + 1][1]) i++;
  const A = D.sp(LINE[i][0]), B = D.sp(LINE[i + 1][0]), pa = toPos(LINE[i][1]), pb = toPos(LINE[i + 1][1]);
  const f = Math.max(0, Math.min(1, (toPos(S.T) - pa) / (pb - pa)));
  const mass = A.mass_range && B.mass_range ? [0, 1].map(k => A.mass_range[k] + (B.mass_range[k] - A.mass_range[k]) * f) : (f < .5 ? A : B).mass_range;
  return { near: f < .5 ? A : B, body: mixBody(bodyOf(A), bodyOf(B), f), mass };
}
// What the being, the lens and the plates show: the chosen species if there is one, otherwise our line at this moment.
function current() {
  const line = onLine(), who = S.sel && S.sel.type === 'sp' ? D.sp(S.sel.id) : null;
  return who ? { near: line.near, sp: who, chosen: true, body: bodyOf(who), cc: who.brain_cc, mass: who.mass_range }
    : { near: line.near, sp: line.near, chosen: false, body: line.body, cc: line.body.cc, mass: line.mass };
}

// The measured brain volume closest to this moment: among the chosen species' own, or else among the species on our line
// (a side branch such as naledi must not stand as the source for our line's number).
function volumeNear(cur) {
  let best = null, bd = 9;
  for (const v of D.brain_volumes) { if (cur.chosen ? v.species !== cur.sp.id : !LINE.some(l => l[0] === v.species)) continue; const d = Math.abs(toPos(v.time) - toPos(S.T)); if (d < bd) { bd = d; best = v; } }
  return best;
}
const volText = v => `${L(D.sp(v.species).name)}، ${fmtT(v.time)}: ${L(v.note)}`;

// ---------- picking: a click that asks for more about one thing ----------
function pick(sel) {
  S.sel = sel || null; $('#hint').hidden = true;
  if (sel && sel.type === 'sp') { const s = D.sp(sel.id), b = D.branches.find(x => x.species.includes(s.id)); if (b) S.open = b.id; if (!alive(s)) S.T = Math.max(TMIN, s.start - (s.start - s.end) * .3); globe.lookAt(s.home); }
  if (sel && sel.type === 'site') globe.lookAt(D.sites.find(x => x.id === sel.id).place);
  if (sel && sel.type === 'm') S.T = D.moments.find(x => x.id === sel.id).time;
  if (sel && S.playing) { S.playing = false; drawPlay(); }
  dockKey = null; draw();
}
function setStage(mode) { S.stage = mode; if (S.sel && S.sel.type !== 'sp') S.sel = null; $('#stage').dataset.mode = mode; $('#toGlobe').hidden = mode === 'globe'; dockKey = null; draw(); }

const hover = (sel, x, y) => { if (!sel) return tip.hide(); const o = sel.type === 'sp' ? D.sp(sel.id) : D.sites.find(s => s.id === sel.id);
  tip.at(`<b${o.color ? ` style="color:${o.color}"` : ''}>${esc(L(o.name))}</b><span>${sel.type === 'sp' ? `${fmtT(o.start)} ${t('to')} ${fmtT(o.end)}` : `${esc(L(o.kind))}، ${fmtT(o.time)}`}</span>`, x, y); };
const globe = createGlobe($('#globe'), $('#zoom'), { S, D, onPick: pick, onHover: hover, css });
const band = createBand($('#bandSvg'), $('#band'), { S, D, onPick: pick, setT, css, tip });
const plates = createPlates($('#plates'), { S, D, css, onPick: pick, setT, tip, current });

// ---------- the being: body at scale beside a modern human, and the brain in a lens ----------
const lens = $('#lens'), lctx = lens.getContext('2d');
function drawBeing() {
  const el = $('#being'), W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
  drawAreas(); const c = css(), cur = current(), ground = H - $('#areas').offsetHeight - 34, k = Math.max(.7, Math.min(1.6, (ground - 200) / 192));
  let o = `<line x1="14" x2="${W - 14}" y1="${ground}" y2="${ground}" stroke="${c.line}"/>`;
  for (const cm of [50, 100, 150]) o += `<line x1="14" x2="${W - 14}" y1="${ground - cm * k}" y2="${ground - cm * k}" stroke="${c.line}" stroke-dasharray="2 6"/><text x="${W - 14}" y="${ground - cm * k - 4}" text-anchor="end">${num(cm)}${cm === 150 ? ' cm' : ''}</text>`;
  const ghost = silhouette(bodyOf(D.sp('sapiens')), { x: W * .27, ground, k, color: c.fg, ghost: true }), fig = silhouette(cur.body, { x: W * .62, ground, k, color: cur.sp.color });
  const lx = 92, ly = 96, lr = 78, dx = fig.head[0] - lx, dy = fig.head[1] - ly, d = Math.hypot(dx, dy) || 1;
  o += `<g class="figs" data-tip="${t('openBody')}" tabindex="0" role="button">${ghost.svg}${fig.svg}<rect x="${W * .08}" y="${ground - 195 * k}" width="${W * .84}" height="${195 * k}" fill="transparent"/></g>`;
  if (d > lr + fig.headR + 6) o += `<line x1="${lx + dx / d * lr}" y1="${ly + dy / d * lr}" x2="${fig.head[0] - dx / d * (fig.headR + 3)}" y2="${fig.head[1] - dy / d * (fig.headR + 3)}" stroke="${c.mut}" stroke-dasharray="1 4" stroke-linecap="round" stroke-width="1.5"/>`;
  o += `<text x="${W * .27 + 8}" y="${ground + 16}" text-anchor="middle">${t('modern')}</text>`;
  const sv = $('#bodySvg'); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.innerHTML = o;

  const dpr = Math.min(2, devicePixelRatio || 1), n = Math.round(156 * dpr); if (lens.width !== n) { lens.width = n; lens.height = n; }
  lctx.setTransform(dpr, 0, 0, dpr, 0, 0); lctx.clearRect(0, 0, 156, 156);
  drawBrain(lctx, { x: 9, y: 16, w: 138, h: 126 }, { cc: cur.cc, c, tint: cur.sp.color, links: 1, now: 0 });

  const s = cur.sp, v = volumeNear(cur), fam = D.families.find(f => f.id === s.family);
  $('#bWho').innerHTML = `<small>${cur.chosen ? esc(L(fam.name)) : t('line')}</small><button type="button" class="name" data-act="sp" data-id="${s.id}" style="color:${s.color}">${esc(L(s.name))}</button>
    <div class="cc"><b>${num(Math.round(cur.cc / 10) * 10)}</b> cc ${v ? srcMark(volText(v), v.refs) : ''}</div>`;
  drawAreas();
}
// Under the body: what minds made, in seven areas. One dot per known output; a dot fills once time has reached it.
// A click on an area lists its outputs in the console; a click on an output opens its short card there.
let areasKey = null;
function drawAreas() {
  const sel = S.sel && S.sel.type === 'area' ? S.sel.id : S.sel && S.sel.type === 'out' ? D.outputs.find(o => o.id === S.sel.id).area : null;
  const key = D.outputs.filter(o => S.T <= o.time).length + ':' + sel + ':' + lang.lang;
  if (key === areasKey) return; areasKey = key;
  $('#areas').innerHTML = `<div class="lbl">${t('areasT')}</div>` + D.areas.map(a => { const os = D.outputs.filter(o => o.area === a.id).sort((x, y) => y.time - x.time), n = os.filter(o => S.T <= o.time).length;
    return `<button type="button" class="area${sel === a.id ? ' on' : ''}${n ? '' : ' none'}" data-area="${a.id}" aria-label="${esc(L(a.name))}: ${num(n)} / ${num(os.length)}"><span>${esc(L(a.name))}</span><span class="pips" aria-hidden="true">${os.map(o => `<i class="${S.T <= o.time ? 'got' : ''}"></i>`).join('')}</span></button>`; }).join('');
}
$('#areas').addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (b) pick(S.sel && S.sel.type === 'area' && S.sel.id === b.dataset.area ? null : { type: 'area', id: b.dataset.area }); });
lens.addEventListener('click', () => setStage(S.stage === 'brain' ? 'globe' : 'brain'));
$('#bodySvg').addEventListener('click', e => { if (e.target.closest('.figs')) setStage(S.stage === 'body' ? 'globe' : 'body'); });
$('#being').addEventListener('click', e => { const b = e.target.closest('[data-act="sp"]'); if (b) pick({ type: 'sp', id: b.dataset.id }); });

// ---------- the dock: the defining moment we are in, or the card for what was picked ----------
// The moment we are in is the last one time has passed. Next and Back step through the fourteen and move time.
const momentIdx = () => { let i = 0; D.moments.forEach((m, k) => { if (S.T <= m.time + 1e-9) i = k; }); return i; };
function stepMoment(d) { const i = momentIdx() + d; if (i < 0 || i >= D.moments.length) return; const m = D.moments[i];
  S.sel = null; if (S.playing) { S.playing = false; drawPlay(); } $('#hint').hidden = true; S.T = m.time;
  const focus = m.sentence && D.sites.find(s => PICT[m.id] === s.id); if (focus) globe.lookAt(focus.place); dockKey = null; draw(); }
const PICT = { bipedal: 'laetoli', tools: 'lomekwi', 'first-exit': 'dmanisi', sapiens: 'jebel-irhoud', symbols: 'blombos-cave', 'last-exit': 'kaldar-cave', alone: 'hohlenstein-stadel', americas: 'white-sands', monuments: 'gobekli-tepe' };
let dockKey = null;
function drawDock() {
  const live = !S.sel && S.stage === 'globe', list = live ? D.species.filter(alive) : null, cur = current(), mi = momentIdx();
  S.mo = D.moments[mi].id;
  const key = live ? `a:${mi}:${list.length}` : S.sel ? `${S.sel.type}:${S.sel.id || S.sel.loc}` + (S.sel.type === 'probe' ? Math.round(toPos(S.T) * 200) : '')
    + (S.sel.type === 'alive' ? D.species.filter(alive).map(s => s.id).join() : '') + (S.sel.type === 'area' ? ':' + D.outputs.filter(o => S.T <= o.time).length : '') : `${S.stage}:${Math.round(cur.cc / 10)}:${cur.sp.id}:${D.brain_volumes.indexOf(volumeNear(cur))}` + (S.stage === 'body' ? `:${Math.round(cur.body.h)}:${cur.mass && Math.round((cur.mass[0] + cur.mass[1]) / 2)}:${cur.chosen}` : '');
  if (key === dockKey) return; dockKey = key;
  $('#dock').innerHTML = live ? momentNow(D, mi, list.length) : card(S.sel, { D, S, who: globe.who, cc: cur.cc, volume: volumeNear(cur), cur });
}
$('#dock').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act; if (a === 'next' || a === 'prev') return stepMoment(a === 'next' ? 1 : -1);
  if (a === 'alive') return pick({ type: 'alive' }); if (a === 'why') return pick({ type: 'm', id: b.dataset.id });
  if (b.dataset.act === 'sp') pick({ type: 'sp', id: b.dataset.id }); else if (b.dataset.act === 'out') pick({ type: 'out', id: b.dataset.id }); else if (b.dataset.act === 'area') pick({ type: 'area', id: b.dataset.id }); else if (S.sel) pick(null); else setStage('globe'); });

function draw() {
  const [n, unit] = yearParts(S.T), ch = D.chapters.find(x => S.T <= x.span[0] && S.T >= x.span[1]) || D.chapters[D.chapters.length - 1];
  $('#yNum').textContent = n; $('#yUnit').textContent = unit; $('#yChap').textContent = L(ch.title);
  drawDock(); drawBeing(); band.draw(); globe.draw(); plates.draw(performance.now());
}
function drawPlay() { const b = $('#play'); b.setAttribute('aria-label', t(S.playing ? 'pauseL' : 'playL'));
  b.innerHTML = S.playing ? '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/></svg>' : '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1l10 6-10 6z"/></svg>'; }
function setT(T, user) { if (user) $('#hint').hidden = true; S.T = Math.min(TMAX, Math.max(TMIN, T)); if (user && S.playing) { S.playing = false; drawPlay(); } draw(); }

const GLYPH = { routes: '<path d="M2 11C5 4 9 12 14 5" fill="none" stroke="#e0862f" stroke-width="2.2" stroke-linecap="round"/>', sites: '<rect x="4.5" y="4.5" width="7" height="7" transform="rotate(45 8 8)" fill="var(--accent)"/>',
  ice: '<circle cx="8" cy="8" r="5.5" fill="var(--ice)" stroke="var(--mut)" stroke-width="1"/>', borders: '<path d="M2.5 3.5h11v9h-11zM8 3.5v9" fill="none" stroke="currentColor" stroke-width="1.1" stroke-dasharray="2 1.5"/>' };
function chrome() {
  cssCache = null; document.documentElement.lang = lang.lang; document.documentElement.dir = lang.lang === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  document.querySelectorAll('.langbtn').forEach(b => b.textContent = lang.lang === 'fa' ? 'English' : 'فارسی');
  $('#layers').innerHTML = `<button type="button" class="chipbtn laytog" aria-expanded="${S.showLayers}">${t('layersT')} <span>${num(Object.values(S.layers).filter(Boolean).length)}/${num(Object.keys(S.layers).length)}</span></button>` + (S.showLayers ? '' : '<!--') + Object.keys(S.layers).map(k => `<button class="sw" type="button" role="switch" aria-checked="${S.layers[k]}" data-layer="${k}" data-tip="${esc(t('tip_' + k))}"><svg viewBox="0 0 16 16" aria-hidden="true">${GLYPH[k]}</svg><span>${t(k)}</span><i></i></button>`).join('') + (S.showLayers ? '' : '-->');
  $('#speed').setAttribute('aria-label', t('speed')); $('#speed').innerHTML = [1, 2, 4].map(v => `<button type="button" data-s="${v}" aria-pressed="${S.speed === v}">${num(v)}×</button>`).join('');
  $('#toGlobe').textContent = t('backGlobe'); $('#lens').dataset.tip = t('openBrain'); $('#bandSvg').setAttribute('aria-label', t('time'));
  $('#zoom').children[0].setAttribute('aria-label', t('zoomIn')); $('#zoom').children[1].setAttribute('aria-label', t('zoomOut'));
  dockKey = null; areasKey = null; drawPlay(); draw();
}
$('#play').addEventListener('click', () => { $('#hint').hidden = true; S.playing = !S.playing; if (S.playing) { globe.resetFollow(); if (toPos(S.T) > .995) S.T = TMAX; } drawPlay(); draw(); });
$('#speed').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { S.speed = +b.dataset.s; chrome(); } });
$('#layers').addEventListener('click', e => { if (e.target.closest('.laytog')) { S.showLayers = !S.showLayers; chrome(); return; } const b = e.target.closest('[data-layer]'); if (b) { S.layers[b.dataset.layer] = !S.layers[b.dataset.layer]; b.setAttribute('aria-checked', S.layers[b.dataset.layer]); globe.draw(); } });
$('#toGlobe').addEventListener('click', () => setStage('globe'));
document.querySelectorAll('.langbtn').forEach(b => b.addEventListener('click', () => { setLang(lang.lang === 'fa' ? 'en' : 'fa'); chrome(); route(true); }));
addEventListener('keydown', e => { if (e.key !== 'Escape' || !$('#page').hidden) return; if (S.sel) pick(null); else if (S.open) { S.open = null; band.draw(); } else if (S.stage !== 'globe') setStage('globe'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { chrome(); route(true); });
new ResizeObserver(() => drawBeing()).observe($('#being'));

const FOLLOW = [[7, [20, 8]], [1.9, [45, 18]], [1.5, [85, 20]], [.7, [25, 25]], [.3, [25, 5]], [.065, [80, 15]], [.03, [125, 35]], [.016, [-100, 25]]];
let last = performance.now();
(function tick(now) { const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (S.playing) { const p = toPos(S.T) + dt / 60 * S.speed; if (p >= 1) { S.playing = false; drawPlay(); setT(TMIN); } else { setT(toTime(p)); let f = FOLLOW[0][1]; for (const k of FOLLOW) if (S.T <= k[0]) f = k[1]; globe.follow(f); } }
  else if (!$('#home').hidden) plates.tick(now);
  requestAnimationFrame(tick); })(last);

// ---------- router: the first screen stays mounted, every other route renders a full page ----------
let lastHash = null;
const api = { D, S, css, go, spChip,
  seen(key) { if (!S.seen.has(key)) { S.seen.add(key); try { localStorage.setItem('tabar-seen', JSON.stringify([...S.seen])); } catch (e) {} } },
  showOnGlobe(loc, T) { if (T != null) S.T = Math.min(TMAX, Math.max(TMIN, T)); S.stage = 'globe'; $('#stage').dataset.mode = 'globe'; $('#toGlobe').hidden = true; go('home'); requestAnimationFrame(() => { draw(); globe.lookAt(loc); }); },
  setTime(T) { S.T = Math.min(TMAX, Math.max(TMIN, T)); go('home'); requestAnimationFrame(draw); } };
function route(rerender) {
  const h = (location.hash || '#home').slice(1), isHome = h === 'home' || h === '';
  if (!rerender && h === lastHash) return;
  $('#home').hidden = !isHome; $('#page').hidden = isHome; $('#bar').hidden = isHome; document.body.classList.toggle('at-home', isHome);
  S.playing = false;
  if (isHome) chrome();
  else { drawPlay(); const pg = $('#page'); pg.style.animation = 'none'; void pg.offsetWidth; pg.style.animation = ''; renderPage(pg, h, api); if (!rerender) scrollTo(0, 0); }
  lastHash = h;
}
$('#back').addEventListener('click', e => { if (history.length > 1) { e.preventDefault(); history.back(); } });
addEventListener('hashchange', () => route(false));
// Read-only handle for the smoke test in qa/smoke.js; the page itself never uses it.
window.tabarQA = { S, D, setT, pick, setStage, draw };
chrome(); route(false);
