import { TMAX, TMIN, toPos, toTime, TICKS, LINE } from './scale.js';
import { createSkull } from './skull.js';

const UI = {
  brand: { fa: 'تبار', en: 'Tabar' }, sub: { fa: 'نسخه‌ی اولیه · محتوا آزمایشی', en: 'early build · placeholder content' },
  proto: { fa: 'کره و درخت (نسخه‌ی آزمایشی)', en: 'Globe and tree (prototype)' },
  note: { fa: 'مقیاس زمان فشرده شده: هرچه به امروز نزدیک‌تر، کشیده‌تر', en: 'Time scale is stretched toward today' },
  ago: { fa: 'سال پیش', en: 'years ago' }, mil: { fa: 'میلیون', en: 'million' }, tho: { fa: 'هزار', en: 'thousand' },
  together: { fa: 'گونه‌ی انسانی هم‌زمان روی زمین', en: 'human species alive at once' },
  line: { fa: 'تبار ما', en: 'Our line' }, lineSub: { fa: 'با زمان تغییر می‌کند', en: 'morphs with time' },
  ghost: { fa: 'ما را روی هم بینداز', en: 'Overlay us' }, profile: { fa: 'نیم‌رخ', en: 'Profile' }, front: { fa: 'روبه‌رو', en: 'Front' },
  more: { fa: 'عمیق‌تر', en: 'Go deeper' }, deepest: { fa: 'به عمیق‌ترین لایه رسیدی', en: 'You reached the deepest layer' },
  us: { fa: 'ما', en: 'us' }, this: { fa: 'این', en: 'this' },
  h0: { fa: '<b>اسلایدر زمان</b> را بکش و ببین جمجمه چطور عوض می‌شود', en: 'Drag the <b>time slider</b> and watch the skull change' },
  h1: { fa: 'جمجمه را <b>بچرخان</b> و روی هر بخشش <b>بزن</b>', en: '<b>Rotate</b> the skull and <b>tap</b> any part of it' },
  h2: { fa: 'یک <b>گونه</b> را از پایین انتخاب کن و با ما مقایسه‌اش کن', en: 'Pick a <b>species</b> below and compare it with us' }
};
const S = { lang: 'fa', T: TMAX, sp: null, part: null, depth: 1, playing: false, moved: false, picked: false, ghost: false, front: false };
try { const l = localStorage.getItem('tabar-lang'); if (l === 'en' || l === 'fa') S.lang = l; } catch (e) {}
const $ = s => document.querySelector(s);
const L = o => o[S.lang];
const num = (n, d = 0) => n.toLocaleString(S.lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
function fmtT(T) {
  if (T >= 1) return `${num(T, 1)} ${L(UI.mil)} ${L(UI.ago)}`;
  const k = T * 1000, v = k >= 100 ? Math.round(k / 10) * 10 : k >= 20 ? Math.round(k) : Math.round(k * 2) / 2;
  return `${num(v, v % 1 ? 1 : 0)} ${L(UI.tho)} ${L(UI.ago)}`;
}
const tickLbl = T => T >= 1 ? num(T) + (S.lang === 'fa' ? ' م' : 'M') : num(T * 1000) + (S.lang === 'fa' ? ' هـ' : 'k');

const [SP, PARTS] = await Promise.all(['content/species.json', 'content/parts.json'].map(u => fetch(u).then(r => r.json())));
const byId = id => SP.find(s => s.id === id);
const alive = s => S.T <= s.start && S.T >= s.end;
const skullOf = s => ({ cc: s.brain_cc, ...s.skull });

// What the stage shows: a chosen species, or the line leading to us at the current time.
function current() {
  if (S.sp) { const s = byId(S.sp); return { p: skullOf(s), name: L(s.name), color: s.color, own: true }; }
  let i = 0; while (i < LINE.length - 2 && S.T < LINE[i + 1][1]) i++;
  const A = byId(LINE[i][0]), B = byId(LINE[i + 1][0]), pa = toPos(LINE[i][1]), pb = toPos(LINE[i + 1][1]);
  const f = Math.max(0, Math.min(1, (toPos(S.T) - pa) / (pb - pa))), a = skullOf(A), b = skullOf(B), p = {};
  for (const k in a) p[k] = a[k] + (b[k] - a[k]) * f;
  const near = f < .5 ? A : B; return { p, name: L(near.name), color: near.color, own: false };
}

const skull = createSkull($('#skull'));
skull.setGhost(skullOf(byId('sap')));
skull.onPick(part => { S.part = part; S.depth = 1; if (part) S.picked = true; draw(); });

function draw() {
  const c = current(); skull.set(c.p); skull.highlight(S.part);
  $('#skullTitle').innerHTML = c.own ? `<span style="color:${c.color}">${c.name}</span><small>${num(Math.round(c.p.cc / 10) * 10)} cc</small>`
    : `${L(UI.line)} · <span style="color:${c.color}">${c.name}</span><small>${L(UI.lineSub)} · ${num(Math.round(c.p.cc / 10) * 10)} cc</small>`;
  const p = toPos(S.T), r = $('#time'); r.value = Math.round(p * 1000); r.style.setProperty('--p', p * 100 + '%');
  $('#now').textContent = fmtT(S.T);
  $('#alive').textContent = `${num(SP.filter(alive).length)} ${L(UI.together)}`;
  $('#picker').innerHTML = `<button data-sp="" aria-pressed="${!S.sp}">${L(UI.line)}</button>` +
    SP.map(s => `<button data-sp="${s.id}" class="${alive(s) ? '' : 'gone'}" aria-pressed="${S.sp === s.id}"><i style="background:${s.color}"></i>${L(s.name)}</button>`).join('');
  $('#hint').innerHTML = !S.moved ? L(UI.h0) : !S.picked ? L(UI.h1) : !S.sp ? L(UI.h2) : '';
  $('#ghostBtn').setAttribute('aria-pressed', String(S.ghost)); $('#viewBtn').textContent = L(S.front ? UI.profile : UI.front);
  drawCard(c);
}
function drawCard(c) {
  const card = $('#card'); if (!S.part) { card.hidden = true; return; }
  const part = PARTS[S.part], us = skullOf(byId('sap')), key = part.metric === 'brain_cc' ? 'cc' : part.metric;
  const max = key === 'cc' ? 1500 : 1, v = c.p[key], u = us[key], show = x => key === 'cc' ? num(Math.round(x / 10) * 10) + ' cc' : num(Math.round(x * 100)) + '٪';
  card.hidden = false; card.dir = S.lang === 'fa' ? 'rtl' : 'ltr';
  card.innerHTML = `<div class="row"><h2>${L(part.name)}</h2><button class="x" data-act="close" aria-label="Close">✕</button></div>
    <div class="meter"><div><span>${c.name}</span><span class="b"><i style="width:${v / max * 100}%;background:${c.color}"></i></span><span>${show(v)}</span></div>
    <div><span>${L(UI.us)}</span><span class="b"><i style="width:${u / max * 100}%;background:var(--mut)"></i></span><span>${show(u)}</span></div></div>
    ${part.layers.slice(0, S.depth).map((t, i) => i ? `<div class="lvl"><p>${L(t)}</p></div>` : `<p>${L(t)}</p>`).join('')}
    ${S.depth < part.layers.length ? `<button class="more" data-act="more">${L(UI.more)} ↓</button>` : `<p class="end">${L(UI.deepest)}</p>`}`;
}
function chrome() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = L(UI[el.dataset.t]));
  document.querySelectorAll('#langSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang)));
  $('#ticks').innerHTML = TICKS.map(T => `<span style="left:${toPos(T) * 100}%">${tickLbl(T)}</span>`).join('');
  const cs = getComputedStyle(document.documentElement); skull.colors(cs.getPropertyValue('--bone').trim(), cs.getPropertyValue('--socket').trim());
  drawPlay(); draw();
}
function drawPlay() { $('#play').innerHTML = S.playing ? '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/></svg>' : '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3 1l10 6-10 6z"/></svg>'; }
function setT(T, user) { S.T = Math.min(TMAX, Math.max(TMIN, T)); if (user) S.moved = true; draw(); }

$('#time').addEventListener('input', e => { S.playing = false; drawPlay(); setT(toTime(e.target.value / 1000), true); });
$('#play').addEventListener('click', () => { S.playing = !S.playing; if (S.playing) { S.sp = null; S.moved = true; if (toPos(S.T) > .995) S.T = TMAX; } drawPlay(); draw(); });
$('#picker').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.sp = b.dataset.sp || null; S.playing = false; drawPlay();
  if (S.sp) { const s = byId(S.sp); if (S.T > s.start) S.T = s.start - (s.start - s.end) * .15; else if (S.T < s.end) S.T = Math.max(s.end, TMIN); } draw(); });
$('#card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'close') S.part = null; else S.depth++; draw(); });
$('#ghostBtn').addEventListener('click', () => { S.ghost = !S.ghost; skull.showGhost(S.ghost); draw(); });
$('#viewBtn').addEventListener('click', () => { S.front = !S.front; skull.view(S.front ? 'front' : 'profile'); draw(); });
$('#langSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.lang = b.dataset.lang; try { localStorage.setItem('tabar-lang', S.lang); } catch (e) {} chrome(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', chrome);

let last = performance.now();
(function tick(now) { const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (S.playing) { const p = toPos(S.T) + dt / 30; if (p >= 1) { S.playing = false; drawPlay(); setT(TMIN); } else setT(toTime(p)); }
  requestAnimationFrame(tick); })(last);
chrome();
