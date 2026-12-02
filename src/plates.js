// What takes the stage instead of the globe when you ask for more about the brain or the body.
// Brain: the large brain with moving links, over a chart of every measured brain volume.
// Body: the species on our line, standing side by side at the same scale.
import { TMAX, TMIN, toPos, toTime, TICKS, LINE } from './scale.js';
import { L, num, t, fmtT, tickLbl, esc } from './i18n.js';
import { drawBrain } from './brain.js';
import { silhouette, bodyOf } from './figure.js';

export function createPlates(el, { S, D, css, onPick, setT, tip, current }) {
  el.innerHTML = `<div class="plate brainP"><canvas id="bigBrain"></canvas><svg id="ccChart"></svg></div>
    <div class="plate bodyP"><svg id="lineup"></svg><div class="names" id="lineNames"></div></div>`;
  const cv = el.querySelector('#bigBrain'), ctx = cv.getContext('2d'), chart = el.querySelector('#ccChart'), lineup = el.querySelector('#lineup'), names = el.querySelector('#lineNames');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PL = 46, PR = 18; let CW = 0;
  const X = T => PL + toPos(T) * (CW - PL - PR);

  function drawBig(now) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); const cur = current();
    drawBrain(ctx, { x: 10, y: 6, w: w - 20, h: h - 12 }, { cc: cur.cc, c: css(), tint: cur.sp.color, links: still ? 1 : 2, now });
  }
  function drawChart() {
    CW = chart.clientWidth; const H = chart.clientHeight; if (!CW || !H) return; const c = css(), cur = current(), y0 = H - 26, Y = cc => y0 - cc / 1600 * (y0 - 12);
    let o = '';
    for (const v of [500, 1000, 1500]) o += `<line x1="${PL}" x2="${CW - PR}" y1="${Y(v)}" y2="${Y(v)}" stroke="${c.line}" stroke-dasharray="2 5"/><text class="tick" x="${PL - 8}" y="${Y(v) + 3.5}" text-anchor="end">${num(v)}</text>`;
    o += `<text class="tick" x="${PL - 8}" y="${Y(1500) - 12}" text-anchor="end">cc</text><line x1="${PL}" x2="${CW - PR}" y1="${y0}" y2="${y0}" stroke="${c.line}"/>`;
    for (const T of TICKS) o += `<text class="tick" x="${X(T)}" y="${H - 6}" text-anchor="${T === TMAX ? 'start' : T === TMIN ? 'end' : 'middle'}">${tickLbl(T)}</text>`;
    o += `<polyline points="${LINE.map(a => `${X(a[1])},${Y(D.sp(a[0]).brain_cc)}`).join(' ')}" fill="none" stroke="${c.fg}" stroke-width="1.5" opacity=".45"/>`;
    D.brain_volumes.forEach((v, i) => { const s = D.sp(v.species), x = X(v.time), past = S.T <= v.time;
      o += `<g class="vol" data-v="${i}" opacity="${past ? 1 : .32}"><rect x="${x - 9}" y="${Y(v.range ? v.range[1] : v.cc) - 6}" width="18" height="${Y(v.range ? v.range[0] : v.cc) - Y(v.range ? v.range[1] : v.cc) + 12}" fill="transparent"/>
        ${v.range ? `<line x1="${x}" x2="${x}" y1="${Y(v.range[0])}" y2="${Y(v.range[1])}" stroke="${s.color}" stroke-width="1.5"/>` : ''}<circle cx="${x}" cy="${Y(v.cc)}" r="4.5" fill="${s.color}" stroke="${c.bg}" stroke-width="1.5"/></g>`; });
    const px = X(S.T); o += `<line x1="${px}" x2="${px}" y1="6" y2="${y0}" stroke="${c.accent}" stroke-width="1.5"/><circle cx="${px}" cy="${Y(cur.cc)}" r="7" fill="none" stroke="${c.accent}" stroke-width="2"/>`;
    chart.setAttribute('viewBox', `0 0 ${CW} ${H}`); chart.innerHTML = o;
  }
  function drawLineup() {
    const W = lineup.clientWidth, H = lineup.clientHeight; if (!W || !H) return; const c = css(), n = LINE.length, ground = H - 14, k = Math.min(2.4, (ground - 26) / 190, W / n / 62), near = current().near.id;
    let o = `<line x1="8" x2="${W - 8}" y1="${ground}" y2="${ground}" stroke="${c.line}"/>`;
    for (const cm of [50, 100, 150]) o += `<line x1="8" x2="${W - 8}" y1="${ground - cm * k}" y2="${ground - cm * k}" stroke="${c.line}" stroke-dasharray="2 6"/><text class="tick" x="10" y="${ground - cm * k - 4}">${num(cm)} cm</text>`;
    LINE.forEach((a, i) => { const s = D.sp(a[0]), col = W / n;
      o += `<g class="fig" data-sp="${s.id}" opacity="${s.id === near ? 1 : .42}"><rect x="${col * i}" y="0" width="${col}" height="${H}" fill="transparent"/>${silhouette(bodyOf(s), { x: col * (i + .44), ground, k, color: s.color }).svg}</g>`; });
    lineup.setAttribute('viewBox', `0 0 ${W} ${H}`); lineup.innerHTML = o;
    names.innerHTML = LINE.map(a => { const s = D.sp(a[0]); return `<button type="button" data-sp="${s.id}" class="${s.id === near ? 'on' : ''}"><b style="color:${s.color}">${esc(L(s.name))}</b><span>${num(s.height_cm)} cm</span><span>${s.mass_range ? `${num((s.mass_range[0] + s.mass_range[1]) / 2)} ${t('kg')}` : '—'}</span></button>`; }).join('');
  }

  chart.addEventListener('pointermove', e => { const g = e.target.closest('.vol'); if (!g) return tip.hide(); const v = D.brain_volumes[+g.dataset.v];
    tip.at(`<b style="color:${D.sp(v.species).color}">${esc(L(D.sp(v.species).name))}</b><span>${fmtT(v.time)}</span><p>${esc(L(v.note))}</p>`, e.clientX, e.clientY); });
  chart.addEventListener('pointerleave', () => tip.hide());
  chart.addEventListener('click', e => { const g = e.target.closest('.vol'), b = chart.getBoundingClientRect();
    if (g) onPick({ type: 'sp', id: D.brain_volumes[+g.dataset.v].species }); else setT(toTime(Math.max(0, Math.min(1, (e.clientX - b.left - PL) / (CW - PL - PR)))), true); });
  const pickFig = e => { const g = e.target.closest('[data-sp]'); if (g) onPick({ type: 'sp', id: g.dataset.sp }); };
  lineup.addEventListener('click', pickFig); names.addEventListener('click', pickFig);
  new ResizeObserver(() => draw(performance.now())).observe(el);

  function draw(now) { if (S.stage === 'brain') { drawBig(now); drawChart(); } else if (S.stage === 'body') drawLineup(); }
  return { draw, tick(now) { if (S.stage === 'brain' && !still) drawBig(now); } };
}
