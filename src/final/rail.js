// The time rail: play, speed, Back / Next, the fourteen moments, and the slider itself (a native range, for keyboard and touch).
// It is always drawn left to right, oldest first.
import { L, num, t, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { toPos, toTime, label } from './time.js';
import { tx } from './text.js';

const PAD = 13, TICKS = [7, 4, 2, 1, .3, .05, 0], FEW = [7, 2, .3, 0];
// Music-player icons (14 grid for the transport, 24 grid for repeat and the speaker).
const ICON = { play: '<path d="M3 1l10 6-10 6z"/>', pause: '<rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/>',
  prev: '<path d="M12 2L5 7l7 5z"/><rect x="2" y="2" width="2" height="10"/>', next: '<path d="M2 2l7 5-7 5z"/><rect x="10" y="2" width="2" height="10"/>' };
const LINE = { repeat: '<path d="M4 10V9a3 3 0 0 1 3-3h12l-3-3M20 14v1a3 3 0 0 1-3 3H5l3 3"/>',
  on: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  off: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>' };
const svg14 = i => `<svg viewBox="0 0 14 14" width="14" height="14" fill="currentColor" aria-hidden="true">${i}</svg>`;
const svg24 = i => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i}</svg>`;
export const SPEEDS = [1, 2, 4];

// One row, as a music player (Al's pick 1A): Back, Play, Next and the speed before the slider; repeat and the speaker after it.
export function createRail(el, { D, setT, pick, play, sound, setSpeed, step, repeat }) {
  el.innerHTML = `<div id="ctl"><button type="button" class="chip ic" id="prev">${svg14(ICON.prev)}</button><button type="button" class="chip" id="play"></button><button type="button" class="chip ic" id="next">${svg14(ICON.next)}</button><div id="speed" role="group"></div></div>
    <div id="track"><canvas></canvas><input type="range" id="time" min="0" max="1000" step="1"></div>
    <div id="ctl2"><button type="button" class="chip ic" id="rep" aria-pressed="false">${svg24(LINE.repeat)}</button><button type="button" class="chip ic" id="snd" aria-pressed="false"></button></div>`;
  // #speed is kept by reference: on a phone it moves into the options sheet (main.js), outside the rail.
  const own = {}, $ = s => s[0] === '#' ? (own[s] ||= el.querySelector(s)) : el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), time = $('#time'), track = $('#track'), speedEl = $('#speed');
  const X = T => PAD + toPos(T) * (cv.clientWidth - PAD * 2);
  time.addEventListener('input', () => setT(toTime(time.value / 1000)));
  $('#play').addEventListener('click', () => play()); $('#snd').addEventListener('click', () => sound()); $('#rep').addEventListener('click', () => repeat());
  $('#prev').addEventListener('click', () => step(-1)); $('#next').addEventListener('click', () => step(1));
  speedEl.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) setSpeed(SPEEDS[(SPEEDS.indexOf(+b.dataset.s) + 1) % SPEEDS.length]); }); // one chip: each press goes to the next speed
  // The strip above the slider: the closest moment within reach. The keyboard reaches the same moments with Back and Next.
  const near = e => { const x = e.clientX - cv.getBoundingClientRect().left; let best = null, bd = 14; for (const m of D.moments) { const d = Math.abs(X(m.time) - x); if (d < bd) { bd = d; best = m; } } return best; };
  cv.addEventListener('click', e => { const m = near(e); if (m) pick({ type: 'm', id: m.id }); });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const m = near(e); cv.style.cursor = m ? 'pointer' : ''; m ? tip.at(`${esc(L(m.name))}<br>${label(m.time)}`, e.clientX, e.clientY) : tip.hide(); });
  cv.addEventListener('pointerleave', () => tip.hide());

  return {
    draw(T, mi, can) {
      const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
      const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const y = 34, x = X(T);
      g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = '#2e2a31'; g.beginPath(); g.moveTo(PAD, y); g.lineTo(W - PAD, y); g.stroke();
      g.strokeStyle = '#e8b04b'; g.beginPath(); g.moveTo(PAD, y); g.lineTo(x, y); g.stroke();
      D.moments.forEach((m, i) => { const past = T <= m.time + 1e-9; g.beginPath(); g.arc(X(m.time), 12, i === mi ? 5 : 3.2, 0, 7); g.fillStyle = past ? '#ece6da' : '#5a535e'; g.fill(); });
      g.font = '11px Vazirmatn,system-ui,sans-serif'; g.fillStyle = '#9a928c'; g.direction = document.documentElement.dir;
      for (const k of W < 520 ? FEW : TICKS) { g.textAlign = k === 7 ? 'left' : k === 0 ? 'right' : 'center'; g.fillText(k === 0 ? t('today') : k >= 1 ? `${num(k)} ${tx('M')}` : `${num(k * 1000)} ${tx('K')}`, k === 7 ? 2 : k === 0 ? W - 2 : X(k), 58); }
      const v = String(Math.round(toPos(T) * 1000)); if (time.value !== v) time.value = v; time.setAttribute('aria-valuetext', label(T));
      for (const [id, on] of [['prev', can.prev], ['next', can.next]]) { const b = $('#' + id); if (b.disabled !== on) continue; const had = document.activeElement === b; b.disabled = !on; if (had && !on) $(id === 'prev' ? '#next' : '#prev').focus(); }
    },
    sound(can, on) { const b = $('#snd'); b.hidden = !can; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', tx('sound')); b.dataset.tip = tx(on ? 'soundOn' : 'soundOff'); const k = on ? 'on' : 'off'; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = svg24(LINE[k]); } },
    repeat(on) { const b = $('#rep'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', tx('repeat')); b.dataset.tip = tx('repeat'); },
    chrome(playing, speed) {
      time.setAttribute('aria-label', t('time')); for (const [id, k] of [['prev', 'prevM'], ['next', 'nextM']]) { $('#' + id).setAttribute('aria-label', t(k)); $('#' + id).dataset.tip = t(k); }
      const p = $('#play'); p.setAttribute('aria-label', t(playing ? 'pauseL' : 'playL')); p.innerHTML = `<svg viewBox="0 0 14 14" width="14" height="14" fill="currentColor" aria-hidden="true">${ICON[playing ? 'pause' : 'play']}</svg>`;
      const sp = speedEl; sp.setAttribute('aria-label', t('speed'));
      const k = document.documentElement.lang + speed; if (sp.dataset.k !== k) { const had = sp.contains(document.activeElement); sp.dataset.k = k; sp.innerHTML = `<button type="button" class="chip" data-s="${speed}" aria-label="${t('speed')}: ${num(speed)}×">${num(speed)}×</button>`; if (had) sp.firstChild.focus(); }
    }
  };
}
