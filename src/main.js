import { TMAX, TMIN, toPos, toTime, TICKS, LINE } from './scale.js';
import { state as lang, setLang, L, num, UI, fmtT, tickLbl } from './i18n.js';
import { ico } from './icons.js';
import { createSkull } from './skull.js';
import { createGlobe } from './globe.js';
import { createTree } from './tree.js';

const load = n => fetch(`content/${n}.json`).then(r => r.json());
const [species, events, sites, routes, population, parts, land] = await Promise.all(['species', 'events', 'sites', 'routes', 'population', 'parts', 'land-110m'].map(load));
const D = { species, events, sites, routes, population, parts, land };

// One shared state. Every view reads it; every change goes through setT / select.
const S = { T: TMAX, sel: null, part: null, depth: 1, playing: false, moved: false, touched: new Set(), ghost: false, front: false,
  layers: { routes: true, sites: true, pop: false, ice: false }, view: 'skull', answers: {}, seen: new Set() };
const $ = s => document.querySelector(s);
const sp = id => species.find(s => s.id === id), ev = id => events.find(e => e.id === id);
const alive = s => S.T <= s.start && S.T >= s.end;
const skullOf = s => ({ cc: s.brain_cc, ...s.skull });
let cssCache = null;
const css = () => { if (!cssCache) { const c = getComputedStyle(document.documentElement); cssCache = {}; for (const k of ['bg', 'panel', 'line', 'fg', 'mut', 'ocean', 'land', 'grat', 'accent', 'ice', 'bone', 'socket']) cssCache[k] = c.getPropertyValue('--' + k).trim(); } return cssCache; };

// What the skull stage shows: the selected species, or the line leading to us at the current time.
function current() {
  if (S.sel && S.sel.type === 'sp') { const s = sp(S.sel.id); return { p: skullOf(s), name: L(s.name), color: s.color, own: true }; }
  let i = 0; while (i < LINE.length - 2 && S.T < LINE[i + 1][1]) i++;
  const A = sp(LINE[i][0]), B = sp(LINE[i + 1][0]), pa = toPos(LINE[i][1]), pb = toPos(LINE[i + 1][1]);
  const f = Math.max(0, Math.min(1, (toPos(S.T) - pa) / (pb - pa))), a = skullOf(A), b = skullOf(B), p = {};
  for (const k in a) p[k] = a[k] + (b[k] - a[k]) * f;
  const near = f < .5 ? A : B; return { p, name: L(near.name), color: near.color, own: false };
}

function setT(T, user) { S.T = Math.min(TMAX, Math.max(TMIN, T)); if (user) { S.moved = true; if (S.playing) { S.playing = false; drawPlay(); } } draw(); }
function select(sel) {
  S.sel = sel; S.part = null; S.depth = 1;
  if (sel) {
    S.playing = false; drawPlay(); S.touched.add(sel.type); if (sel.type !== 'probe') S.seen.add(sel.type + ':' + sel.id);
    if (sel.type === 'ev') { const e = ev(sel.id); S.T = e.time; globe.lookAt(e.place); if (S.answers[e.id] !== undefined) S.depth = 2; }
    else if (sel.type === 'sp') { const s = sp(sel.id); if (S.T > s.start) S.T = s.start - (s.start - s.end) * .15; else if (S.T < s.end) S.T = Math.max(s.end, TMIN); globe.lookAt(s.home); }
    else if (sel.type === 'site') globe.lookAt(sites.find(x => x.id === sel.id).place);
  }
  draw();
}

const skull = createSkull($('#skull'));
skull.setGhost(skullOf(sp('sap')));
skull.onPick(part => { S.part = part; S.depth = 1; if (part) { S.touched.add('part'); S.seen.add('part:' + part); } draw(); });
const globe = createGlobe($('#globe'), $('#zoom'), { S, D, select, css });
const tree = createTree($('#tree'), $('#treeWrap'), { S, D, select, setT, css });
const TOTAL = species.length + events.length + sites.length + Object.keys(parts).length;

function draw() {
  const c = current(); skull.set(c.p); skull.highlight(S.part); globe.draw(); tree.draw();
  const cc = num(Math.round(c.p.cc / 10) * 10) + ' cc';
  $('#skullTitle').innerHTML = c.own ? `<span style="color:${c.color}">${c.name}</span><small>${cc}</small>` : `${L(UI.line)} · <span style="color:${c.color}">${c.name}</span><small>${L(UI.lineSub)} · ${cc}</small>`;
  const p = toPos(S.T), r = $('#time'); r.value = Math.round(p * 1000); r.style.setProperty('--p', p * 100 + '%');
  const al = species.filter(alive);
  $('#now').textContent = fmtT(S.T); $('#nAlive').textContent = num(al.length);
  $('#alive').innerHTML = `<span>${al.map(s => `<i style="background:${s.color}"></i>`).join('')}</span>${num(al.length)} ${L(UI.together)}`;
  $('#evs').innerHTML = events.map(e => `<button class="ev ${e.major ? '' : 'minor'} ${S.T <= e.time ? 'done' : ''} ${S.sel && S.sel.type === 'ev' && S.sel.id === e.id ? 'on' : ''}" data-ev="${e.id}" style="left:${toPos(e.time) * 100}%" title="${L(e.name)}" aria-label="${L(e.name)}">${ico(e.id)}</button>`).join('');
  $('#seen').textContent = `${L(UI.seen)} ${num(S.seen.size)}/${num(TOTAL)}`;
  $('#hint').innerHTML = !S.moved ? L(UI.h0) : !S.touched.has('part') ? L(UI.h1) : !S.touched.has('probe') ? L(UI.h2) : !S.touched.has('ev') ? L(UI.h3) : '';
  $('#ghostBtn').setAttribute('aria-pressed', String(S.ghost)); $('#viewBtn').textContent = L(S.front ? UI.profile : UI.front);
  const pc = document.querySelector('[data-layer="pop"]'); if (pc) { pc.dataset.off = S.T > .3 ? '1' : '0'; pc.title = S.T > .3 ? L(UI.popFrom) : ''; }
  drawCard(c);
}

function figure(s) {
  const us = sp('sap'), c = css(), r = v => Math.sqrt(v / 1500) * 30, hh = h => h / 180 * 62;
  return `<svg class="fig" viewBox="0 0 300 92" role="img" aria-label="${L(UI.brain)} / ${L(UI.height)}">
    <circle cx="50" cy="44" r="${r(us.brain_cc)}" fill="none" stroke="${c.mut}" stroke-dasharray="3 3"/><circle cx="50" cy="${44 + r(us.brain_cc) - r(s.brain_cc)}" r="${r(s.brain_cc)}" fill="${s.color}"/>
    <text x="50" y="88" text-anchor="middle">${L(UI.brain)} · ${num(s.brain_cc)} cc</text><line x1="150" x2="290" y1="72" y2="72" stroke="${c.line}"/>
    <rect x="180" y="${72 - hh(s.height_cm)}" width="18" height="${hh(s.height_cm)}" rx="9" fill="${s.color}"/><rect x="232" y="${72 - hh(us.height_cm)}" width="18" height="${hh(us.height_cm)}" rx="9" fill="none" stroke="${c.mut}" stroke-dasharray="3 3"/>
    <text x="189" y="88" text-anchor="middle">${num(s.height_cm)} cm</text><text x="241" y="88" text-anchor="middle">${L(UI.us)}</text></svg>`;
}
function drawCard(c) {
  const card = $('#card'); if (!S.sel && !S.part) { card.hidden = true; return; }
  card.hidden = false; card.dir = lang.lang === 'fa' ? 'rtl' : 'ltr'; const d = S.depth; let o = '';
  const close = `<button class="x" data-act="close" aria-label="Close">✕</button>`;
  const deeper = max => d < max ? `<button class="more" data-act="more">${L(UI.more)} ↓</button>` : `<p class="end">${L(UI.deepest)}</p>`;
  const lvl = (h, t) => `<div class="lvl"><h3>${L(h)}</h3><p>${L(t)}</p></div>`;
  if (S.part) {
    const part = parts[S.part], us = skullOf(sp('sap')), key = part.metric === 'brain_cc' ? 'cc' : part.metric, max = key === 'cc' ? 1500 : 1;
    const show = x => key === 'cc' ? num(Math.round(x / 10) * 10) + ' cc' : num(Math.round(x * 100)) + '٪';
    o = `<div class="row"><h2>${L(part.name)}</h2>${close}</div>
      <div class="meter"><div><span>${c.name}</span><span class="b"><i style="width:${c.p[key] / max * 100}%;background:${c.color}"></i></span><span>${show(c.p[key])}</span></div>
      <div><span>${L(UI.us)}</span><span class="b"><i style="width:${us[key] / max * 100}%;background:var(--mut)"></i></span><span>${show(us[key])}</span></div></div>
      <p>${L(part.layers[0])}</p>${d >= 2 ? lvl(UI.fate, part.layers[1]).replace(/<h3>.*?<\/h3>/, '') : ''}${d >= 3 ? lvl(UI.science, part.layers[2]) : ''}${deeper(3)}`;
  } else if (S.sel.type === 'sp') { const s = sp(S.sel.id);
    o = `<div class="row"><span class="dot" style="background:${s.color}"></span><h2>${L(s.name)}</h2>${close}</div>
      <div class="when">${fmtT(s.start)} → ${s.end <= 0 ? L(UI.today) : fmtT(s.end)}</div>${figure(s)}
      <div class="traits">${s.abilities.map(k => `<button data-ev="${k}">${ico(k)}${L(ev(k).name)}</button>`).join('')}</div>
      <p>${L(s.layers[0])}</p>${d >= 2 ? lvl(UI.fate, s.layers[1]) : ''}${d >= 3 ? lvl(UI.science, s.layers[2]) : ''}${deeper(3)}
      <div><button class="link" data-act="skull">${L(UI.seeSkull)}</button></div>`;
  } else if (S.sel.type === 'ev') { const e = ev(S.sel.id), q = e.quiz, an = S.answers[e.id];
    o = `<div class="row"><span class="dot" style="background:var(--accent)"></span><h2>${L(e.name)}</h2>${close}</div><div class="when">≈ ${fmtT(e.time)}</div>
      <p class="q">${L(q.question)}</p><div class="opts">${q.options.map((x, i) => `<button data-opt="${i}" ${an !== undefined ? 'disabled' : ''} class="${an === undefined ? '' : i === q.answer ? 'ok' : i === an ? 'no' : ''}">${L(x)}</button>`).join('')}</div>`;
    o += an === undefined ? `<p class="when">${L(UI.guess)}</p>` : `<p>${L(e.layers[0])}</p>
      <div class="traits">${species.filter(s => s.abilities.includes(e.id)).map(s => `<button data-sp="${s.id}"><span class="dot" style="background:${s.color};width:9px;height:9px"></span>${L(s.name)}</button>`).join('')}</div>
      ${lvl(UI.changed, e.layers[1])}${d >= 3 ? lvl(UI.science, e.layers[2]) : ''}${deeper(3)}`;
  } else if (S.sel.type === 'site') { const s = sites.find(x => x.id === S.sel.id);
    o = `<div class="row"><span class="dot" style="background:var(--accent);border-radius:2px;transform:rotate(45deg)"></span><h2>${L(s.name)}</h2>${close}</div><div class="when">${L(UI.site)} · ≈ ${fmtT(s.time)}</div><p>${L(s.note)}</p>`;
  } else { const list = globe.who(S.sel.loc);
    o = `<div class="row"><h2>${L(UI.here)}</h2>${close}</div>` + (!list.length ? `<p>${L(UI.nobody)}</p>` :
      `<div class="plist">${list.map(x => { const a = toPos(x.from) * 100, b = toPos(Math.max(x.s.end, TMIN)) * 100, now = S.T <= x.from && S.T >= x.s.end;
        return `<button data-sp="${x.s.id}"><span style="font-weight:${now ? 700 : 400}">${L(x.s.name)}</span><span class="pt"><i style="left:${a}%;width:${Math.max(2, b - a)}%;background:${x.s.color}"></i><u style="left:${toPos(S.T) * 100}%"></u></span></button>`; }).join('')}</div><p class="when">${L(UI.rough)}</p>`); }
  card.innerHTML = o;
}
function drawPlay() { $('#play').innerHTML = S.playing ? '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/></svg>' : '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1l10 6-10 6z"/></svg>'; }
function chrome() {
  cssCache = null; document.documentElement.lang = lang.lang; document.documentElement.dir = lang.lang === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = L(UI[el.dataset.t]));
  document.querySelectorAll('#langSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang.lang)));
  document.querySelectorAll('#viewSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
  $('main').dataset.view = S.view;
  const LC = { routes: '#e0862f', sites: css().accent, pop: '#e2557a', ice: '#9fd0e0' };
  $('#legend').innerHTML = Object.keys(S.layers).map(k => `<button class="chip" data-layer="${k}" aria-pressed="${S.layers[k]}"><i style="background:${LC[k]}"></i>${L(UI[k])}</button>`).join('');
  $('#ticks').innerHTML = TICKS.map(T => `<span style="left:${toPos(T) * 100}%">${tickLbl(T)}</span>`).join('');
  skull.colors(css().bone, css().socket); drawPlay(); draw();
}

$('#time').addEventListener('input', e => setT(toTime(e.target.value / 1000), true));
$('#play').addEventListener('click', () => { S.playing = !S.playing; if (S.playing) { S.sel = null; S.part = null; S.moved = true; globe.resetFollow(); if (toPos(S.T) > .995) S.T = TMAX; } drawPlay(); draw(); });
$('#evs').addEventListener('click', e => { const b = e.target.closest('.ev'); if (b) select({ type: 'ev', id: b.dataset.ev }); });
$('#card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'close') { if (S.part) { S.part = null; draw(); } else select(null); }
  else if (b.dataset.act === 'more') { S.depth++; draw(); $('#card').scrollTop = 1e4; }
  else if (b.dataset.act === 'skull') { S.view = 'skull'; chrome(); }
  else if (b.dataset.opt !== undefined) { S.answers[S.sel.id] = +b.dataset.opt; S.depth = 2; draw(); }
  else if (b.dataset.ev) select({ type: 'ev', id: b.dataset.ev }); else if (b.dataset.sp) select({ type: 'sp', id: b.dataset.sp }); });
$('#legend').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const k = b.dataset.layer; S.layers[k] = !S.layers[k]; if (k === 'pop' && S.layers.pop && S.T > .3) S.T = .12; chrome(); });
$('#ghostBtn').addEventListener('click', () => { S.ghost = !S.ghost; skull.showGhost(S.ghost); draw(); });
$('#viewBtn').addEventListener('click', () => { S.front = !S.front; skull.view(S.front ? 'front' : 'profile'); draw(); });
$('#langSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setLang(b.dataset.lang); chrome(); } });
$('#viewSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.view = b.dataset.view; chrome(); requestAnimationFrame(draw); } });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', chrome);

// While playing, the globe follows where the action is.
const FOLLOW = [[7, [20, 8]], [1.9, [45, 18]], [1.5, [85, 20]], [.7, [25, 25]], [.3, [25, 5]], [.065, [80, 15]], [.03, [125, 35]], [.016, [-100, 25]]];
let last = performance.now();
(function tick(now) { const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (S.playing) { const p = toPos(S.T) + dt / 38; if (p >= 1) { S.playing = false; drawPlay(); setT(TMIN); } else { setT(toTime(p)); let f = FOLLOW[0][1]; for (const k of FOLLOW) if (S.T <= k[0]) f = k[1]; globe.follow(f); } }
  requestAnimationFrame(tick); })(last);
chrome();
