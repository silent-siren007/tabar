// The lineage chart. Its x-axis is the same non-linear scale as the time rail, so dragging on it scrubs time.
import { TMIN, toPos, toTime, TICKS } from './scale.js';
import { L, tickLbl } from './i18n.js';

export function createTree(svg, wrap, { S, D, select, setT, css }) {
  let geom = { pad: 14, W: 100 };
  function draw() {
    const W = wrap.clientWidth; if (!W) return; const c = css(), list = D.species, top = 22, pad = 14;
    const rh = Math.max(17, Math.min(46, (wrap.clientHeight - top - 8) / list.length)), H = top + rh * list.length + 8;
    const X = T => pad + toPos(T) * (W - 2 * pad), yOf = i => top + rh * i + rh * .62, idx = {}; list.forEach((s, i) => idx[s.id] = i);
    const evSel = S.sel && S.sel.type === 'ev' ? D.events.find(e => e.id === S.sel.id) : null; let o = '';
    for (const T of TICKS) { const x = X(T); o += `<line x1="${x}" x2="${x}" y1="${top - 4}" y2="${H}" stroke="${c.line}" opacity=".6"/><text class="tick" x="${x}" y="11" text-anchor="${T === 7 ? 'start' : T === .01 ? 'end' : 'middle'}">${tickLbl(T)}</text>`; }
    for (const e of D.events) { if (S.T > e.time) continue; const x = X(e.time); o += `<line x1="${x}" x2="${x}" y1="${top}" y2="${H}" stroke="${c.accent}" stroke-width="${evSel && evSel.id === e.id ? 2 : 1}" stroke-dasharray="1 4" opacity=".7"/>`; }
    for (const s of list) { if (!s.parent) continue; const x = X(s.start);
      o += `<line x1="${x}" x2="${x}" y1="${yOf(idx[s.parent])}" y2="${yOf(idx[s.id])}" stroke="${s.color}" stroke-width="1.5" stroke-dasharray="2 3" opacity="${S.T <= s.start ? .8 : .2}"/>`; }
    list.forEach((s, i) => { const y = yOf(i), x1 = X(s.start), x2 = X(Math.max(s.end, TMIN)), fut = S.T > s.start, ext = S.T < s.end, al = !fut && !ext;
      const on = S.sel && S.sel.type === 'sp' && S.sel.id === s.id, dim = evSel && !s.abilities.includes(evSel.id);
      const op = (fut ? .22 : ext ? .5 : 1) * (dim ? .35 : 1), xl = fut ? x1 : Math.min(x2, X(S.T)), bh = s.major ? 9 : 6, late = toPos(s.start) > .55;
      o += `<g class="bar" data-sp="${s.id}" opacity="${op}">
        <rect x="${x1 - 4}" y="${y - rh * .55}" width="${Math.max(x2 - x1 + 8, 60)}" height="${rh * .9}" fill="transparent"/>
        <rect x="${x1}" y="${y - bh / 2}" width="${Math.max(3, x2 - x1)}" height="${bh}" rx="${bh / 2}" fill="none" stroke="${s.color}"/>
        ${fut ? '' : `<rect x="${x1}" y="${y - bh / 2}" width="${Math.max(3, xl - x1)}" height="${bh}" rx="${bh / 2}" fill="${s.color}"/>`}
        ${al ? `<circle cx="${X(S.T)}" cy="${y}" r="6" fill="${s.color}" stroke="${c.fg}" stroke-width="1.5"/>` : ''}
        ${ext && s.end > TMIN ? `<path d="M${x2 - 4} ${y - 4}l8 8m0-8l-8 8" stroke="${c.fg}" stroke-width="1.5"/>` : ''}
        ${on ? `<rect x="${x1 - 3}" y="${y - 8}" width="${Math.max(9, x2 - x1 + 6)}" height="16" rx="8" fill="none" stroke="${c.fg}" stroke-width="1.5"/>` : ''}
        <text x="${late ? Math.max(x2, x1 + 3) : x1}" y="${y - 9}" text-anchor="${late ? 'end' : 'start'}" font-weight="${on || al ? 700 : 400}">${L(s.name)}</text></g>`; });
    const px = X(S.T); o += `<line x1="${px}" x2="${px}" y1="${top - 6}" y2="${H}" stroke="${c.accent}" stroke-width="1.5"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.innerHTML = o; geom = { pad, W };
  }
  let scrub = null;
  const at = e => { const b = svg.getBoundingClientRect(); return toTime(Math.max(0, Math.min(1, (e.clientX - b.left - geom.pad) / (geom.W - 2 * geom.pad)))); };
  svg.addEventListener('pointerdown', e => { scrub = { x: e.clientX, y: e.clientY, moved: 0, bar: e.target.closest('.bar') }; });
  svg.addEventListener('pointermove', e => { if (!scrub || !(e.buttons || e.pointerType === 'touch')) return; const dx = Math.abs(e.clientX - scrub.x), dy = Math.abs(e.clientY - scrub.y); scrub.moved = Math.max(scrub.moved, dx);
    if (dx > 6 && dx > dy) setT(at(e), true); });
  svg.addEventListener('pointerup', e => { if (scrub && scrub.moved <= 6) { if (scrub.bar) select({ type: 'sp', id: scrub.bar.dataset.sp }); else setT(at(e), true); } scrub = null; });
  new ResizeObserver(draw).observe(wrap);
  return { draw };
}
