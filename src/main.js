import { TMAX, TMIN, toPos, toTime, TICKS, LINE } from './scale.js';
import { sep, state as lang, setLang, L, num, t, fmtT, tickLbl, esc } from './i18n.js';
import { createSkull } from './skull.js';
import { createGlobe } from './globe.js';
import { createTree } from './tree.js';
import { renderPage } from './pages.js';

const D = await fetch('content/index.json').then(r => r.json());
D.land = await fetch('content/land-110m.json').then(r => r.json());
D.stories = await fetch('content/stories.json').then(r => r.json());
const FAM = D.families.map(f => f.id);
D.tree = [...D.species].sort((a, b) => FAM.indexOf(a.family) - FAM.indexOf(b.family) || b.start - a.start);
D.sp = id => D.species.find(s => s.id === id);
D.skullOf = s => ({ cc: s.brain_cc, ...s.skull });

// One shared state. Home views read it; every change goes through setT.
const S = { T: TMAX, sel: null, playing: false, layers: { routes: true, sites: true, ice: false }, seen: new Set(), probe: null };
try { JSON.parse(localStorage.getItem('tabar-seen') || '[]').forEach(x => S.seen.add(x)); } catch (e) {}
const $ = s => document.querySelector(s);
const alive = s => S.T <= s.start && S.T >= s.end;
let cssCache = null;
const css = () => { if (!cssCache) { const c = getComputedStyle(document.documentElement); cssCache = {}; for (const k of ['bg', 'panel', 'line', 'fg', 'mut', 'ocean', 'land', 'grat', 'accent', 'ice', 'bone', 'socket']) cssCache[k] = c.getPropertyValue('--' + k).trim(); } return cssCache; };
const go = h => { location.hash = h; };
const spChip = s => `<a class="spchip" href="#sp-${s.id}"><i style="background:${s.color}"></i>${esc(L(s.name))}</a>`;

// ---------- home ----------
$('#home').innerHTML = `
<div class="wrap">
  <section class="hero">
    <canvas id="heroSkull"></canvas>
    <div class="txt"><span class="eyebrow" id="hChap"></span><h1 id="hNow"></h1><div class="who" id="hWho"></div><div class="cc" id="hCC"></div></div>
    <span class="cue" id="hCue"></span>
    <div class="tools"><button class="pill" id="hGhost" aria-pressed="false"></button><a class="pill" id="hOpen"></a></div>
  </section>
  <div class="sub" id="aliveLbl"></div><div class="alive" id="alive"></div>
  <section class="block" id="globeBlock"><h2 id="gT"></h2><p class="sub" id="gS"></p>
    <div class="pane" id="globePane"><canvas id="globe"></canvas><div class="legend" id="legend"></div>
      <div class="zoom" id="zoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button></div>
      <div class="probe" id="probe" hidden></div></div></section>
  <section class="block"><h2 id="tT"></h2><p class="sub" id="tS"></p><div class="pane" id="treePane"><svg id="tree"></svg></div></section>
  <section class="block"><h2 id="mT"></h2><div class="strip" id="strip"></div></section>
  <section class="block"><h2 id="sT"></h2><div class="strip" id="stories"></div></section>
  <section class="block"><div class="cta"><div><span class="eyebrow" id="lE"></span><h2 id="lT"></h2><p class="sub" id="lS"></p></div><a class="go" href="#lesson-chase" id="lGo"></a></div></section>
  <section class="block"><div class="cta"><div><span class="eyebrow" id="yE"></span><h2 id="yT"></h2></div><a class="go" href="#myths" id="yGo"></a></div></section>
  <p class="foot" id="foot"></p>
</div>
<div id="rail"><div class="in">
  <div class="read"><button class="playb" id="play" aria-label="Play"></button><div><div id="now"></div><div id="chap"></div></div></div>
  <div class="railbox"><div class="marks" id="marks"></div><input type="range" id="time" min="0" max="1000" step="1" value="0" aria-label="Time"></div>
  <div class="ticks" id="ticks"></div></div></div>`;

function current() {
  let i = 0; while (i < LINE.length - 2 && S.T < LINE[i + 1][1]) i++;
  const A = D.sp(LINE[i][0]), B = D.sp(LINE[i + 1][0]), pa = toPos(LINE[i][1]), pb = toPos(LINE[i + 1][1]);
  const f = Math.max(0, Math.min(1, (toPos(S.T) - pa) / (pb - pa))), a = D.skullOf(A), b = D.skullOf(B), p = {};
  for (const k in a) p[k] = a[k] + (b[k] - a[k]) * f;
  return { p, near: f < .5 ? A : B };
}
const skull = createSkull($('#heroSkull'));
skull.setGhost(D.skullOf(D.sp('sapiens')));
const onPick = sel => {
  if (!sel) { S.probe = null; drawProbe(); globe.draw(); return; }
  if (sel.type === 'sp') go('sp-' + sel.id); else if (sel.type === 'site') go('site-' + sel.id);
  else { S.probe = sel.loc; S.sel = sel; drawProbe(); globe.draw(); }
};
const globe = createGlobe($('#globe'), $('#zoom'), { S, D, onPick, css });
const tree = createTree($('#tree'), $('#treePane'), { S, D, onPick, setT, css });

function drawProbe() {
  const el = $('#probe'); if (!S.probe) { el.hidden = true; if (S.sel && S.sel.type === 'probe') S.sel = null; return; }
  const list = globe.who(S.probe); el.hidden = false;
  el.innerHTML = `<h3>${t('here')}<button data-x aria-label="Close">✕</button></h3>` + (!list.length ? `<p class="sub">${t('hereNone')}</p>` :
    `<div class="plist">${list.map(x => { const a = toPos(x.from) * 100, b = toPos(Math.max(x.s.end, TMIN)) * 100, now = S.T <= x.from && S.T >= x.s.end;
      return `<a href="#sp-${x.s.id}"><span style="font-weight:${now ? 700 : 400}">${esc(L(x.s.name))}</span><span class="pt"><i style="left:${a}%;width:${Math.max(2, b - a)}%;background:${x.s.color}"></i><u style="left:${toPos(S.T) * 100}%"></u></span></a>`; }).join('')}</div><p class="sub">${t('rough')}</p>`);
}
$('#probe').addEventListener('click', e => { if (e.target.closest('[data-x]')) onPick(null); });

function draw() {
  const c = current(); skull.set(c.p); globe.draw(); tree.draw();
  const ch = D.chapters.find(x => S.T <= x.span[0] && S.T >= x.span[1]) || D.chapters[D.chapters.length - 1];
  $('#hChap').textContent = `${t('chapter')} ${num(ch.id)}${sep()}${L(ch.title)}`;
  $('#hNow').textContent = fmtT(S.T);
  $('#hWho').innerHTML = `${t('line')}: <b style="color:${c.near.color}">${esc(L(c.near.name))}</b>`;
  $('#hCC').textContent = `${t('brain')} ≈ ${num(Math.round(c.p.cc / 10) * 10)} cc`;
  $('#hOpen').href = '#sp-' + c.near.id; $('#hOpen').textContent = `${L(c.near.name)} ←`.replace('←', lang.lang === 'fa' ? '←' : '→');
  const al = D.species.filter(alive);
  $('#aliveLbl').textContent = `${t('aliveNow')}: ${num(al.length)} ${t('together')}`;
  $('#alive').innerHTML = al.length ? al.map(spChip).join('') : `<span class="sub">${t('nobody')}</span>`;
  const p = toPos(S.T), r = $('#time'); r.value = Math.round(p * 1000); r.style.setProperty('--p', p * 100 + '%');
  $('#now').textContent = fmtT(S.T); $('#chap').innerHTML = `<b>${esc(L(ch.title))}</b>${sep()}${num(al.length)} ${t('together')}`;
  document.querySelectorAll('#marks a').forEach(a => a.classList.toggle('done', S.T <= +a.dataset.t));
  document.querySelectorAll('#strip .mcard').forEach(a => a.classList.toggle('future', S.T > +a.dataset.t));
  if (S.probe) drawProbe();
}
function drawPlay() { $('#play').innerHTML = S.playing ? '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/></svg>' : '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1l10 6-10 6z"/></svg>'; }
function setT(T, user) { S.T = Math.min(TMAX, Math.max(TMIN, T)); if (user && S.playing) { S.playing = false; drawPlay(); } draw(); }
function chrome() {
  cssCache = null; document.documentElement.lang = lang.lang; document.documentElement.dir = lang.lang === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  $('#lang').textContent = lang.lang === 'fa' ? 'EN' : 'فا';
  $('#hCue').textContent = t('rotate'); $('#hGhost').textContent = t('overlay');
  $('#gT').textContent = t('where'); $('#gS').textContent = t('whereSub'); $('#tT').textContent = t('who'); $('#tS').textContent = t('whoSub'); $('#mT').textContent = t('turning');
  $('#sT').textContent = t('stories'); $('#stories').innerHTML = D.stories.map(x => `<a class="mcard story" href="#${x.link}"><h3>${esc(L(x.title))}</h3><p>${esc(L(x.text))}</p></a>`).join('');
  $('#lE').textContent = t('lessonE'); $('#lT').textContent = t('lessonT'); $('#lS').textContent = t('lessonS'); $('#lGo').textContent = t('play');
  $('#yE').textContent = t('myths'); $('#yT').textContent = t('mythsTitle'); $('#yGo').textContent = t('play'); $('#foot').textContent = `${t('note')}. ${t('placeholderNote')}`;
  const LC = { routes: '#e0862f', sites: css().accent, ice: '#9fd0e0' };
  $('#legend').innerHTML = Object.keys(S.layers).map(k => `<button class="pill" data-layer="${k}" aria-pressed="${S.layers[k]}"><i style="background:${LC[k]}"></i>${t(k)}</button>`).join('');
  $('#ticks').innerHTML = TICKS.map(T => `<span style="left:${toPos(T) * 100}%">${tickLbl(T)}</span>`).join('');
  $('#marks').innerHTML = D.moments.map(m => `<a href="#m-${m.id}" data-t="${m.time}" style="left:${toPos(m.time) * 100}%" title="${esc(L(m.name))}" aria-label="${esc(L(m.name))}"></a>`).join('');
  $('#strip').innerHTML = D.moments.map(m => `<a class="mcard" href="#m-${m.id}" data-t="${m.time}"><span class="when">${fmtT(m.time)}</span><h3>${esc(L(m.name))}</h3><p>${esc(L(m.sentence))}</p></a>`).join('');
  $('#found').textContent = `${t('found')} ${num(S.seen.size)}/${num(D.species.length + D.sites.length + D.moments.length + D.myths.length)}`;
  skull.colors(css().bone, css().socket); drawPlay(); draw();
}
$('#time').addEventListener('input', e => setT(toTime(e.target.value / 1000), true));
$('#play').addEventListener('click', () => { S.playing = !S.playing; if (S.playing) { globe.resetFollow(); if (toPos(S.T) > .995) S.T = TMAX; } drawPlay(); draw(); });
$('#legend').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (b) { S.layers[b.dataset.layer] = !S.layers[b.dataset.layer]; chrome(); } });
$('#hGhost').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); skull.showGhost(on); });
$('#lang').addEventListener('click', () => { setLang(lang.lang === 'fa' ? 'en' : 'fa'); chrome(); route(true); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { chrome(); route(true); });

const FOLLOW = [[7, [20, 8]], [1.9, [45, 18]], [1.5, [85, 20]], [.7, [25, 25]], [.3, [25, 5]], [.065, [80, 15]], [.03, [125, 35]], [.016, [-100, 25]]];
let last = performance.now();
(function tick(now) { const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (S.playing) { const p = toPos(S.T) + dt / 45; if (p >= 1) { S.playing = false; drawPlay(); setT(TMIN); } else { setT(toTime(p)); let f = FOLLOW[0][1]; for (const k of FOLLOW) if (S.T <= k[0]) f = k[1]; globe.follow(f); } }
  requestAnimationFrame(tick); })(last);

// ---------- router: home stays mounted, every other route renders a page ----------
let homeScroll = 0, lastHash = null;
const api = { D, S, css, go, spChip,
  seen(key) { if (!S.seen.has(key)) { S.seen.add(key); try { localStorage.setItem('tabar-seen', JSON.stringify([...S.seen])); } catch (e) {} } },
  showOnGlobe(loc, T) { if (T != null) S.T = Math.min(TMAX, Math.max(TMIN, T)); go('home'); requestAnimationFrame(() => { draw(); globe.lookAt(loc); $('#globeBlock').scrollIntoView({ block: 'center' }); }); },
  setTime(T) { S.T = Math.min(TMAX, Math.max(TMIN, T)); go('home'); requestAnimationFrame(() => { draw(); scrollTo(0, 0); }); } };
function route(rerender) {
  const h = (location.hash || '#home').slice(1), isHome = h === 'home' || h === '';
  if (!rerender && h === lastHash) return;
  if (lastHash !== null && (lastHash === 'home' || lastHash === '') && !isHome) homeScroll = scrollY;
  $('#home').hidden = !isHome; $('#page').hidden = isHome; $('#back').hidden = isHome;
  if (isHome) { S.playing = false; chrome(); if (!rerender) scrollTo(0, homeScroll); }
  else { S.playing = false; drawPlay(); const pg = $('#page'); pg.style.animation = 'none'; void pg.offsetWidth; pg.style.animation = ''; renderPage(pg, h, api); if (!rerender) scrollTo(0, 0);
    $('#found').textContent = `${t('found')} ${num(S.seen.size)}/${num(D.species.length + D.sites.length + D.moments.length + D.myths.length)}`; }
  lastHash = h;
}
$('#back').addEventListener('click', e => { if (history.length > 1) { e.preventDefault(); history.back(); } });
addEventListener('hashchange', () => route(false));
chrome(); route(false);
