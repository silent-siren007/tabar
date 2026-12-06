// The dashboard: four live panes on one shared state. One pane is main, the others are side panes that can be hidden.
// Every change goes through set(); the next animation frame draws all visible panes together.
import '../count.js';
import { state as lang, setLang, L, t, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { toPos, toTime, clampT, label } from './time.js';
import { KEY, parse, write, hasState, makeMain } from './state.js';
import { createPane } from './pane.js';
import { PANES } from './panes.js';
import { load, known, resolve, focusOf, momentAt, stepMoment } from './rules.js';
import { createRail } from './rail.js';
import { createSound, createLevels, soundKind, EPS, RAMP } from './sound.js';
import { createCard } from './card.js';
import { ANATOMY_CREDIT_ROW } from './body.js';
import { onPicture, stats } from './pictures.js';
import { tx } from './text.js';
import { paneIcon } from './icons.js';

// Old links to the full pages (#sp-…, #site-…) open on the existing page.
const oldLink = () => /^#(sp|m|site|vs)-|^#(moments|brain|myths)$/.test(location.hash);
if (oldLink()) location.replace('index.html' + location.hash);
addEventListener('hashchange', () => { if (oldLink()) location.replace('index.html' + location.hash); });

const $ = s => document.querySelector(s);
let D;
const get = f => fetch(`content/${f}.json`).then(r => { if (!r.ok) throw new Error(`content/${f}.json: ${r.status}`); return r.json(); });
try { D = load(...await Promise.all([get('index'), get('final')])); }
catch (e) { $('#dash').textContent = tx('loadFail'); throw e; }

const spec = { panes: PANES, known: p => known(D, p), timeOf: p => resolve(D, p, 7).T };
const read = text => parse(text, spec);
const saved = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }; // storage can be blocked; the link still works
const S = read(hasState(location.search) ? location.search : saved());

tip.init();
$('#dash').innerHTML = `<header id="top"><span class="brand" id="brand"></span><output id="year"></output><div id="tray" role="group"></div><button type="button" id="credits" aria-haspopup="dialog"></button><div id="lang" role="group"><button type="button" data-lang="fa" lang="fa">فا</button><button type="button" data-lang="en" lang="en">EN</button></div></header>
<aside id="card"></aside><div id="panes"></div><section id="rail"></section><nav id="tabs"></nav>`;
// Credits: where the idea came from, then every picture's source, licence and change, one quiet link away from any pane
// (the "؟" of a pane names only its own).
const CREDITS = {
  title: { fa: 'منابع', en: 'Credits' },
  idea: { fa: 'ایده‌ی آغازین تبار از پادکست «خداحافظ آفریقا» آمده است، به تهیه‌کنندگی سیاوش صفاریان‌پور و با حضور دکتر حامد وحدتی‌نسب، انسان‌دیرینه‌شناس.',
    en: 'The idea for Tabar began with the Persian podcast «Khodahafez Afrigha» (Goodbye, Africa), produced by Siavash Safarianpour with the paleoanthropologist Dr Hamed Vahdati Nasab.' },
  pictures: { fa: 'تصویرها', en: 'Pictures' },
  repo: { fa: 'کد و مشارکت در GitHub', en: 'Code and contributing on GitHub' },
  rows: [
    ANATOMY_CREDIT_ROW,
    { what: { fa: 'تن‌های کوچک در پنجره‌های درخت', en: 'Small bodies in the tree windows' }, who: 'MakeHuman', lic: 'CC0 1.0', href: 'https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md',
      change: { fa: 'با اندازه‌های هر گونه تغییر شکل داده شده، ژست گرفته، چهره صاف شده و با Blender رندر شده است.', en: 'Reshaped with the numbers of each species, posed, the face smoothed away, rendered with Blender.' } },
    { what: { fa: 'مغز', en: 'Brain' }, who: 'BodyParts3D © The Database Center for Life Science (DBCLS)', lic: 'CC BY 4.0', href: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html',
      change: { fa: 'فقط مغز نگه داشته شده؛ بخش‌ها به ناحیه‌ها گروه شده‌اند؛ رنگ، نور و دوربین تازه؛ نسخه‌ی صافِ بی‌چین و ماسک ناحیه‌ها ساخته شده؛ در ۱۲ زاویه با Blender رندر شده و روی صفحه مقیاس و رنگ می‌گیرد. صاحب اثر این استفاده را تأیید نکرده است.', en: 'Only the brain was kept; parts were grouped into regions; new colours, light and camera; a smoothed version without folds and region masks were made; rendered with Blender at 12 angles, and scaled and coloured on screen. The licensor does not endorse this use.' } },
    { what: { fa: 'ابزارها و اشیای لحظه‌ها', en: 'Tools and moment objects' }, who: { fa: 'ساخته و رندرشده برای تبار', en: 'Modelled and rendered for Tabar' }, lic: 'CC BY-NC 4.0', href: 'https://creativecommons.org/licenses/by-nc/4.0/' }],
  close: { fa: 'بستن', en: 'Close' }
};
document.body.insertAdjacentHTML('beforeend', '<dialog id="creditsBox" aria-labelledby="creditsT"></dialog>');
const creditsBox = $('#creditsBox');
function credits() {
  creditsBox.innerHTML = `<div><h2 id="creditsT">${esc(L(CREDITS.title))}</h2><p data-idea>${esc(L(CREDITS.idea))}</p>
    <h3>${esc(L(CREDITS.pictures))}</h3><dl>${CREDITS.rows.map(r => `<dt>${esc(L(r.what))}</dt><dd><span dir="auto">${esc(typeof r.who === 'string' ? r.who : L(r.who))}</span> · <a href="${r.href}" target="_blank" rel="noopener" dir="ltr">${r.lic}</a>${r.change ? `<p class="hush" data-change>${esc(L(r.change))}</p>` : ''}</dd>`).join('')}</dl>
    <p class="hush"><a href="https://github.com/silent-siren007/tabar" target="_blank" rel="noopener">${esc(L(CREDITS.repo))}</a></p>
    <button type="button" class="chip" data-act="close">${esc(L(CREDITS.close))}</button></div>`;
  creditsBox.showModal();
}
$('#credits').addEventListener('click', credits);
creditsBox.addEventListener('click', e => { if (e.target === creditsBox || e.target.closest('[data-act="close"]')) creditsBox.close(); });
creditsBox.addEventListener('close', () => { const c = $('#credits'); (c.getClientRects().length ? c : $('#menu') || c).focus(); });

// A pick that moves time pauses Play; every other pick leaves it running.
function pick(p) { if (!playing) hush(); const T = p ? resolve(D, p, S.T).T : S.T; if (T !== S.T) pause(); set({ pick: p || null, T }); }
const api = { D, S, get, pick, main: id => { const n = { main: S.main, hidden: S.hidden }; makeMain(n, id); const was = document.activeElement; set(n); refocus(id, was); },
  hide: id => { if (id === S.main) return; const at = document.activeElement; set({ hidden: PANES.map(p => p.id).filter(x => x === id || S.hidden.includes(x)) }); if ($('#pane-' + id).contains(at)) $(`#tray [data-show="${id}"]`)?.focus(); },
  view: (id, v) => set({ views: { ...S.views, [id]: v } }), mark };
// Making a pane main disables or hides the very button that did it, so focus moves to the new main pane's view menu.
// was: where focus was before, because the browser drops it as soon as its pane is gone (phone).
function refocus(id, was) { const a = document.activeElement; if (a && a !== document.body && a.offsetWidth && !a.disabled && a.tabIndex >= 0) return; if (!was?.closest?.('#panes')) return;
  const v = [...$(`#pane-${id}`).querySelectorAll('.dots [aria-pressed=true],canvas[tabindex],.popts button')].find(x => x.getClientRects().length); (v || $(`#tabs [data-main="${id}"]`))?.focus(); } // on a phone the mode dots wait in the closed sheet: the tab
// Time moved by hand (the rail, or the tree's time line): it pauses Play, and moving it on counts as a drag for the sound.
function byHand(T) { pause(); const was = S.T; set({ T }); if (S.T !== was) dragged(); }
const rail = createRail($('#rail'), { D, pick, setT: byHand, play: () => playing ? pause() : play(), sound: () => { sound.set(!sound.on); keepSound(); soundChrome(); }, setSpeed: v => { speed = v; rail.chrome(playing, speed); }, step,
  repeat: () => { repeat = !repeat; rail.repeat(repeat); } });
const card = createCard($('#card'), D, api);
const panes = PANES.map(def => createPane(def, $('#panes'), api));

// ---------- phone: one control row, and one options sheet ----------
// At 640 px and under, the rail's row holds Play, Back, Next, ♪, the language and one options button. The button opens a sheet
// at the bottom of the main pane: the pane's own view menu and layer icons (they stay in the pane) and, moved into the sheet,
// the speed and the image credits. Wider screens never move anything.
const phoneMQ = matchMedia('(max-width:640px)');
$('#ctl2').insertAdjacentHTML('beforeend', '<button type="button" class="chip" id="menu" aria-expanded="false" aria-controls="sheet"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button>');
const sheet = document.createElement('div'); sheet.id = 'sheet'; sheet.setAttribute('role', 'group');
const menuBtn = $('#menu'), speedEl = $('#speed'), creditsEl = $('#credits'), langEl = $('#lang'), repEl = $('#rep');
// Opening moves focus to the first control of the sheet (the view menu, or the first button); closing it while focus was in it
// gives focus back to the button.
const inSheet = el => !!el?.closest?.('#sheet,.pane.main header,.pane.main .popts,.pane.main .pmode');
function menu(open) { const was = menuOpen(); $('#dash').classList.toggle('menu', open); menuBtn.setAttribute('aria-expanded', String(open));
  if (!phoneMQ.matches || was === open) return;
  if (open) card.fold(); // the sheet and an open card share the bottom of the stage: one at a time
  if (open) { const m = panes.find(p => p.main)?.el, first = [...(m?.querySelectorAll('.pmode button') || []), ...(m?.querySelectorAll('.popts button,.popts summary') || []), ...sheet.querySelectorAll('button,a')].find(x => x && x.getClientRects().length && !x.hidden); first?.focus(); }
  else if (inSheet(document.activeElement)) menuBtn.focus(); }
const menuOpen = () => $('#dash').classList.contains('menu');
function dock() {
  if (phoneMQ.matches) {
    // v3 phone: one row of controls under the slider: ⏮ ▶ ⏭ … فا|EN, speaker, options; speed, repeat and credits in the sheet
    if (speedEl.parentElement !== sheet) sheet.append(speedEl, repEl, creditsEl);
    if (langEl.parentElement !== $('#ctl2')) $('#ctl2').insertBefore(langEl, $('#snd'));
    const home = panes.find(p => p.main)?.el; if (home && sheet.parentElement !== home) home.append(sheet);
  } else {
    if (speedEl.parentElement !== $('#ctl')) $('#ctl').append(speedEl);
    if (repEl.parentElement !== $('#ctl2')) $('#ctl2').insertBefore(repEl, $('#snd'));
    if (langEl.parentElement !== $('#top')) $('#top').append(langEl);
    if (creditsEl.parentElement !== $('#top')) $('#top').insertBefore(creditsEl, langEl);
    sheet.remove(); menu(false);
  }
}
menuBtn.addEventListener('click', () => menu(!menuOpen()));
// A press anywhere outside the sheet and its button closes it.
addEventListener('pointerdown', e => { if (menuOpen() && !e.target.closest('#sheet,#menu,.pane.main header,.pane.main .popts,#creditsBox')) menu(false); }, true);
phoneMQ.addEventListener('change', () => { dock(); card.fold(); mark(); }); // a card left open would come back opened over the stage

function set(patch) { Object.assign(S, patch); if ('T' in patch) S.T = clampT(S.T); if ('main' in patch || 'hidden' in patch || 'views' in patch) chrome(); save(); mark(); }

// ---------- sound: only while time moves (Play, or a drag), in every pane and view; see sound.js ----------
// One level per species drives both its string in Harmony and its note.
const levels = createLevels(D);
const sound = createSound(D, undefined, () => soundChrome(), s => levels.get(s.id));
const kind = () => soundKind(S);
let lastDrag = -1e9;
// One jump on the rail is not a drag; two changes close together are.
function dragged() { const now = performance.now(), near = now - lastDrag < 250; lastDrag = now; if (near) sound.moved(S.T, kind()); }
const hush = () => { lastDrag = -1e9; sound.close(); };
// Sound is on by default (Al, v3); turning it off is remembered on the device. The browser still waits for a first click.
const SOUND_KEY = 'tabar-sound', keepSound = () => { try { localStorage.setItem(SOUND_KEY, sound.on ? '1' : '0'); } catch (e) { /* storage blocked */ } };
if (sound.available) { let off = false; try { off = localStorage.getItem(SOUND_KEY) === '0'; } catch (e) { /* storage blocked: on */ } if (!off) sound.set(true); }
const tab = () => sound.block(document.hidden); document.addEventListener('visibilitychange', tab); addEventListener('pagehide', hush); tab();
function soundChrome() { rail.sound(sound.available, sound.on); }

// ---------- play ----------
// Play stops at today. With repeat on (off by default) it rests LOOP seconds there, then starts again at 7 million years, until Pause.
const LOOP = 2;
let playing = false, speed = 1, last = 0, resting = 0, movedNow = false, repeat = false;
function play() { hush(); sound.ready(); if (S.T <= 0) set({ T: 7 }); playing = true; last = 0; resting = 0; rail.chrome(playing, speed); mark(); }
function pause() { resting = 0; if (playing) { playing = false; hush(); save(); rail.chrome(playing, speed); } }
function step(d) { const i = stepMoment(D, S.T, d); if (i < 0) return false; pause(); hush(); set({ pick: null, T: D.moments[i].time }); return true; } // the smoke steps through the moments with it
// One full run takes a minute at 1×. A long gap between frames (a hidden tab) never makes time jump.
function advance(now) {
  if (resting) { last = now; if (now >= resting) { resting = 0; set({ T: 7 }); } return; }
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; const p = toPos(S.T) + dt / 60 * speed;
  if (p >= 1) { set({ T: 0 }); if (repeat) { hush(); resting = now + LOOP * 1000; } else pause(); } else { set({ T: toTime(p) }); if (dt) movedNow = true; } }

// ---------- one frame for everything ----------
// mark() asks for a full frame. A pane that only moves by itself (a turning globe, a vibrating string) redraws alone.
let frameNo = 0, asked = 0, lastCost = 0, full = true, lastFrame = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)'); calm.addEventListener('change', mark);
function ask() { if (!asked) asked = requestAnimationFrame(frame); }
function mark() { full = true; ask(); }
function frame(now) {
  cancelAnimationFrame(asked); asked = 0; const t0 = performance.now(); movedNow = false; if (playing && now) advance(now);
  const all = full || !now; full = false; if (all) frameNo++;
  const gap = (t0 - lastFrame) / 1000, dt = gap < .2 ? gap : 1 / 60; lastFrame = t0;
  // the levels first, so the strings and the notes of this frame agree; a slow frame in the middle of a ramp does not stretch it
  levels.update(S.T, levels.moving ? Math.min(RAMP, gap) : dt);
  if (movedNow) sound.moved(S.T, kind()); else sound.follow();
  const still = calm.matches, f = { n: frameNo, T: S.T, t: still ? 0 : t0 / 1000, S, D, focus: focusOf(D, S.pick, S.T), playing, still, levels, byHand };
  const moving = panes.filter(p => p.step(dt, f)); for (const p of panes) if (all || moving.includes(p)) p.draw(f);
  if (moving.length || levels.moving) ask();
  if (!all) { lastCost = performance.now() - t0; return; }
  const mi = momentAt(D, S.T);
  const y = label(S.T); if ($('#year').textContent !== y) $('#year').textContent = y;
  rail.draw(S.T, mi); card.draw(S, f.focus, mi);
  if (playing) mark();
  lastCost = performance.now() - t0;
}

// ---------- link and device ----------
let timer = 0;
function save() { if (!timer) timer = setTimeout(flushSave, playing ? 1000 : 400); } // browsers limit how often a link may change
function flushSave() {
  clearTimeout(timer); timer = 0; const own = write(S);
  try { history.replaceState(history.state, '', `${location.pathname}?${write(S, location.search)}${location.hash}`); } catch (e) { console.warn('link not updated:', e.message); }
  try { localStorage.setItem(KEY, own); } catch (e) { /* storage blocked: the link still carries the state */ }
}
addEventListener('pagehide', () => { if (timer) flushSave(); });

// ---------- words, tray, tabs ----------
function chrome() {
  document.documentElement.lang = lang.lang; document.documentElement.dir = lang.lang === 'fa' ? 'rtl' : 'ltr'; document.title = tx('title');
  $('#brand').textContent = t('brand'); for (const b of $('#lang').children) b.setAttribute('aria-pressed', String(b.dataset.lang === lang.lang)); $('#lang').setAttribute('aria-label', tx('language'));
  $('#credits').textContent = L(CREDITS.title); rail.chrome(playing, speed); rail.repeat(repeat); soundChrome();
  panes.forEach((p, i) => p.chrome(S, i));
  const side = panes.length - 1 - S.hidden.length; $('#panes').style.setProperty('--n', Math.max(1, side)); $('#panes').classList.toggle('solo', !side);
  $('#tray').setAttribute('aria-label', tx('tray'));
  $('#tray').innerHTML = PANES.filter(p => S.hidden.includes(p.id)).map(p => `<button type="button" class="chip ic" data-show="${p.id}" aria-label="+ ${esc(L(p.name))}" data-tip="${esc(L(p.name))}">${paneIcon(p.id)}</button>`).join('')
    + (side ? `<button type="button" class="chip" data-act="hideall">${tx('hideAll')}</button>` : `<button type="button" class="chip" data-act="showall">${tx('showAll')}</button>`);
  $('#tabs').setAttribute('aria-label', tx('tabs'));
  $('#tabs').innerHTML = PANES.map(p => `<button type="button" data-main="${p.id}" aria-pressed="${S.main === p.id}" aria-label="${esc(L(p.name))}">${paneIcon(p.id)}</button>`).join('');
  menuBtn.setAttribute('aria-label', tx('options')); sheet.setAttribute('aria-label', tx('options')); dock();
}
// A redraw of the words replaces the buttons, so focus goes back to the same one, or to the closest that still exists.
function keepFocus(box, pickBtn, fn) { const inside = $(box).contains(document.activeElement); fn(); if (inside) ($(pickBtn) || $(box).querySelector('button'))?.focus(); }
$('#tray').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; keepFocus('#tray', '#none', () =>
  set({ hidden: b.dataset.show ? S.hidden.filter(x => x !== b.dataset.show) : b.dataset.act === 'hideall' ? PANES.map(p => p.id).filter(id => id !== S.main) : [] })); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-main]'); if (b) keepFocus('#tabs', `#tabs [data-main="${b.dataset.main}"]`, () => api.main(b.dataset.main)); });
$('#lang').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === lang.lang) return; setLang(b.dataset.lang); chrome(); mark(); $(`#lang [data-lang="${b.dataset.lang}"]`).focus(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (m) { e.preventDefault(); api.main(PANES[m[1] - 1].id); }
  else if (e.key === 'Escape' && creditsBox.open) return; // the dialog closes itself, and only itself
  else if (e.key === 'Escape' && $('.pane.main details.pnote[open]')) { const d = $('.pane.main details.pnote[open]'); d.open = false; d.querySelector('summary').focus(); }
  else if (e.key === 'Escape' && menuOpen()) { menu(false); menuBtn.focus(); }
  else if (e.key === 'Escape' && card.open) card.close();
  else if (e.key === 'Escape' && S.pick) api.pick(null);
});
new ResizeObserver(mark).observe($('#rail')); panes.forEach(p => new ResizeObserver(mark).observe(p.canvas));
document.fonts?.ready.then(mark); onPicture(mark);

// Read-only handle for qa/final-smoke.js; the page itself never uses it.
window.tabarFinal = { S, D, panes, calm, set, pick, parse: read, get audio() { return sound.handle; }, levels: () => levels.all(), EPS,
  strings: () => ({ ...panes.find(p => p.id === 'tree').own.amp }), get resting() { return resting > 0; }, pictures: stats, flush: () => frame(0), step, speed: v => { speed = v; rail.chrome(playing, speed); }, repeat: v => { repeat = v; rail.repeat(repeat); }, get playing() { return playing; }, get frameNo() { return frameNo; }, get lastCost() { return lastCost; } };
chrome(); mark();
