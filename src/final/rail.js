// The time rail: play, speed, Back / Next, the fourteen moments, and the slider itself (a native range, for keyboard and touch).
// It is always drawn left to right, oldest first.
import { L, num, t, esc } from '../i18n.js';
import { tip } from '../tip.js';
import { toPos, toTime, label } from './time.js';
import { tx } from './text.js';

const PAD = 13, TICKS = [7, 4, 2, 1, .3, .05, 0], FEW = [7, 2, .3, 0];
const ICON = { play: '<path d="M3 1l10 6-10 6z"/>', pause: '<rect x="2" y="1" width="4" height="12"/><rect x="8" y="1" width="4" height="12"/>' };

// V2: where a moment's mark is on screen (the card's flying objects land there). Null while the rail is not laid out.
let markOf = null;
export const railMark = T => markOf ? markOf(T) : null;

export function createRail(el, { D, setT, pick, play, sound, setSpeed, step }) {
  el.innerHTML = `<div id="ctl"><button type="button" class="chip" id="play"></button><div id="speed" role="group"></div>
    <button type="button" class="chip" id="prev"></button><button type="button" class="chip" id="next"></button><button type="button" class="chip" id="snd" aria-pressed="false">♪</button><span id="mname"></span></div>
    <div id="track"><canvas></canvas><input type="range" id="time" min="0" max="1000" step="1"></div>`;
  const $ = s => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), time = $('#time'), track = $('#track');
  const X = T => PAD + toPos(T) * (cv.clientWidth - PAD * 2);
  markOf = T => { const r = cv.getBoundingClientRect(); return r.width ? { x: r.left + X(T), y: r.top + 12 } : null; };
  time.addEventListener('input', () => setT(toTime(time.value / 1000)));
  $('#play').addEventListener('click', () => play()); $('#snd').addEventListener('click', () => sound());
  $('#prev').addEventListener('click', () => step(-1)); $('#next').addEventListener('click', () => step(1));
  $('#speed').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) setSpeed(+b.dataset.s); });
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
      $('#mname').textContent = L(D.moments[mi].name);
      for (const [id, on] of [['prev', can.prev], ['next', can.next]]) { const b = $('#' + id); if (b.disabled !== on) continue; const had = document.activeElement === b; b.disabled = !on; if (had && !on) $(id === 'prev' ? '#next' : '#prev').focus(); }
    },
    sound(can, on) { const b = $('#snd'); b.hidden = !can; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', tx('sound')); },
    chrome(playing, speed) {
      time.setAttribute('aria-label', t('time')); $('#prev').textContent = t('prevM'); $('#next').textContent = t('nextM');
      const p = $('#play'); p.setAttribute('aria-label', t(playing ? 'pauseL' : 'playL')); p.innerHTML = `<svg viewBox="0 0 14 14" width="14" height="14" fill="currentColor" aria-hidden="true">${ICON[playing ? 'pause' : 'play']}</svg>`;
      const sp = $('#speed'); sp.setAttribute('aria-label', t('speed'));
      if (sp.dataset.k !== document.documentElement.lang) { sp.dataset.k = document.documentElement.lang; sp.innerHTML = [1, 2, 4].map(v => `<button type="button" class="chip" data-s="${v}">${num(v)}×</button>`).join(''); }
      for (const b of sp.children) b.setAttribute('aria-pressed', String(+b.dataset.s === speed));
    }
  };
}
