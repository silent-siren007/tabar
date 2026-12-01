// The band under the stage: every lineage is a thread on the shared time scale, the defining moments sit
// above the threads, and the whole band is the time slider. Drag anywhere to move through time.
import { TMIN, TMAX, toPos, toTime, TICKS } from './scale.js';
import { L, tickLbl, fmtT, t, esc } from './i18n.js';

export function createBand(svg, wrap, { S, D, onPick, setT, css, tip }) {
  const PAD = 18, TOP = 30, ROW = 7, GAP = 8, FOOT = 30;
  const rows = [], yOf = {}, firstOf = {};
  let y = TOP, fam = null;
  for (const s of D.tree) { if (fam !== null && s.family !== fam) y += GAP; if (s.family !== fam) firstOf[s.family] = s; fam = s.family; rows.push({ s, y: y + ROW / 2 }); yOf[s.id] = y + ROW / 2; y += ROW; }
  const BOT = y + 6, H = BOT + FOOT;
  let W = 0;
  const X = T => PAD + toPos(T) * (W - 2 * PAD);

  function draw() {
    W = wrap.clientWidth; if (!W) return; const c = css(), px = X(S.T);
    let o = '';
    for (const T of TICKS) { const x = X(T); o += `<line x1="${x}" x2="${x}" y1="${TOP - 6}" y2="${BOT}" stroke="${c.line}" opacity=".55"/><text class="tick" x="${x}" y="${H - 6}" text-anchor="${T === TMAX ? 'start' : T === TMIN ? 'end' : 'middle'}">${tickLbl(T)}</text>`; }
    for (const f of D.families) { const s = firstOf[f.id]; if (!s) continue; const x1 = X(s.start), left = x1 > 170;
      o += `<text class="fam" x="${left ? x1 - 9 : X(Math.max(s.end, TMIN)) + 9}" y="${yOf[s.id] + 3.5}" text-anchor="${left ? 'end' : 'start'}" fill="${f.color}" opacity="${S.T <= s.start ? 1 : .6}">${esc(L(f.name))}</text>`; }
    for (const { s } of rows) { if (!s.parent || yOf[s.parent] === undefined) continue; const x = X(s.start);
      o += `<line x1="${x}" x2="${x}" y1="${yOf[s.parent]}" y2="${yOf[s.id]}" stroke="${s.color}" stroke-width="1" stroke-dasharray="${s.parent_certainty === 'likely' ? '0' : '1.5 2.5'}" opacity="${S.T <= s.start ? .7 : .22}"/>`; }
    for (const { s, y } of rows) {
      const x1 = X(s.start), x2 = Math.max(X(Math.max(s.end, TMIN)), x1 + 3), fut = S.T > s.start, al = !fut && S.T >= s.end, on = S.sel && S.sel.type === 'sp' && S.sel.id === s.id, w = s.major ? 3 : 2;
      o += `<g class="thread" data-sp="${s.id}"><rect x="${x1 - 5}" y="${y - ROW / 2}" width="${Math.max(x2 - x1 + 10, 16)}" height="${ROW}" fill="transparent"/>
        <line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="${s.color}" stroke-width="${w}" stroke-linecap="round" opacity=".34"/>
        ${fut ? '' : `<line x1="${x1}" x2="${Math.min(x2, Math.max(px, x1))}" y1="${y}" y2="${y}" stroke="${s.color}" stroke-width="${al || on ? w + 1.5 : w}" stroke-linecap="round" opacity="${al || on ? 1 : .62}"/>`}
        ${on ? `<rect x="${x1 - 5}" y="${y - 6}" width="${x2 - x1 + 10}" height="12" rx="6" fill="none" stroke="${c.fg}" stroke-width="1.2"/>` : ''}
        ${al ? `<circle cx="${px}" cy="${y}" r="${s.major ? 4.6 : 3.8}" fill="${s.color}" stroke="${c.panel}" stroke-width="1.5"/>` : ''}</g>`;
    }
    o += `<line x1="${px}" x2="${px}" y1="6" y2="${BOT + 4}" stroke="${c.accent}" stroke-width="1.5"/>`;
    for (const m of D.moments) { const x = X(m.time), done = S.T <= m.time, on = S.sel && S.sel.type === 'm' && S.sel.id === m.id;
      o += `<g class="mk" data-m="${m.id}" transform="translate(${x} 13)"><rect x="-11" y="-12" width="22" height="24" fill="transparent"/><rect x="${on ? -6 : -4.5}" y="${on ? -6 : -4.5}" width="${on ? 12 : 9}" height="${on ? 12 : 9}" transform="rotate(45)" fill="${done ? c.accent : c.bg}" stroke="${done ? c.accent : c.mut}" stroke-width="1.5"/></g>`; }
    o += `<circle class="grip" cx="${px}" cy="${BOT + 9}" r="8" fill="${c.fg}" stroke="${c.accent}" stroke-width="3"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.innerHTML = o;
    svg.setAttribute('aria-valuetext', fmtT(S.T)); svg.setAttribute('aria-valuenow', Math.round(toPos(S.T) * 1000));
  }

  const at = e => { const b = svg.getBoundingClientRect(); return toTime(Math.max(0, Math.min(1, (e.clientX - b.left - PAD) / (W - 2 * PAD)))); };
  let press = null;
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); press = { x: e.clientX, moved: 0, sp: e.target.closest('.thread'), m: e.target.closest('.mk') }; tip.hide(); });
  svg.addEventListener('pointermove', e => {
    if (press) { press.moved = Math.max(press.moved, Math.abs(e.clientX - press.x)); if (press.moved > 4) setT(at(e), true); return; }
    const th = e.target.closest('.thread'), mk = e.target.closest('.mk');
    if (th) { const s = D.sp(th.dataset.sp); tip.at(`<b style="color:${s.color}">${esc(L(s.name))}</b><span>${fmtT(s.start)} ${t('to')} ${fmtT(s.end)}</span>`, e.clientX, e.clientY); }
    else if (mk) { const m = D.moments.find(x => x.id === mk.dataset.m); tip.at(`<b>${esc(L(m.name))}</b><span>${fmtT(m.time)}</span>`, e.clientX, e.clientY); }
    else tip.hide();
  });
  svg.addEventListener('pointerleave', () => tip.hide());
  svg.addEventListener('pointerup', e => { if (!press) return; const p = press; press = null;
    if (p.moved > 4) return;
    if (p.m) onPick({ type: 'm', id: p.m.dataset.m }); else if (p.sp) onPick({ type: 'sp', id: p.sp.dataset.sp }); else setT(at(e), true); });
  svg.addEventListener('pointercancel', () => { press = null; });
  svg.addEventListener('keydown', e => { const d = { ArrowRight: .01, ArrowLeft: -.01, PageUp: .08, PageDown: -.08 }[e.key];
    if (d) { e.preventDefault(); setT(toTime(Math.max(0, Math.min(1, toPos(S.T) + d))), true); } else if (e.key === 'Home') setT(TMAX, true); else if (e.key === 'End') setT(TMIN, true); });
  new ResizeObserver(() => draw()).observe(wrap);
  return { draw };
}
