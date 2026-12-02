// The band under the stage. From far away it shows four branches of the family, each a bundle of thin threads
// on the shared time scale; a click opens one branch and its species get their own named rows. The defining
// moments sit above the threads, and the whole band is the time slider: drag anywhere to move through time.
import { TMIN, TMAX, toPos, toTime, TICKS } from './scale.js';
import { L, tickLbl, fmtT, t, esc, num } from './i18n.js';

export function createBand(svg, wrap, { S, D, onPick, setT, css, tip }) {
  const PAD = 18, TOP = 30, GAP = 10, FOOT = 30, STRAND = 2.6, ROW = 15;
  const branchOf = id => D.branches.find(b => b.species.includes(id));
  let W = 0, rows = [], BOT = 0, H = 0;
  const X = T => PAD + toPos(T) * (W - 2 * PAD);

  // Rows for the current state: closed branches are bundles, the open branch lists its species in tree order.
  function layout() {
    rows = []; let y = TOP;
    for (const b of D.branches) {
      const sp = D.tree.filter(s => b.species.includes(s.id)), open = S.open === b.id;
      if (open) { rows.push({ b, head: true, y: y + 7 }); y += 16; for (const s of sp) { rows.push({ b, s, y: y + ROW / 2, named: true }); y += ROW; } }
      else { const h = sp.length * STRAND; rows.push({ b, head: true, bundle: sp.map((s, i) => ({ s, y: y + 3 + i * STRAND })), y: y + 3 + h / 2, h: h + 6 }); y += h + 6; }
      y += GAP;
    }
    BOT = y; H = BOT + FOOT;
  }

  function thread(s, y, w, c, px, named) {
    const x1 = X(s.start), x2 = Math.max(X(Math.max(s.end, TMIN)), x1 + 3), fut = S.T > s.start, al = !fut && S.T >= s.end, on = S.sel && S.sel.type === 'sp' && S.sel.id === s.id;
    let o = `<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="${s.color}" stroke-width="${w}" stroke-linecap="round" opacity=".3"/>`;
    if (!fut) o += `<line x1="${x1}" x2="${Math.min(x2, Math.max(px, x1))}" y1="${y}" y2="${y}" stroke="${s.color}" stroke-width="${al || on ? w + (named ? 1.5 : .6) : w}" stroke-linecap="round" opacity="${al || on ? 1 : .6}"/>`;
    if (on) o += `<rect x="${x1 - 5}" y="${y - 6}" width="${x2 - x1 + 10}" height="12" rx="6" fill="none" stroke="${c.fg}" stroke-width="1.2"/>`;
    if (al && named) o += `<circle cx="${px}" cy="${y}" r="${s.major ? 4.6 : 3.8}" fill="${s.color}" stroke="${c.panel}" stroke-width="1.5"/>`;
    if (named) { const left = x1 > 170; o += `<text class="spn" x="${left ? x1 - 8 : x2 + 8}" y="${y + 3.6}" text-anchor="${left ? 'end' : 'start'}" fill="${fut ? c.mut : c.fg}">${esc(L(s.name))}</text>`; }
    return o;
  }

  function draw() {
    W = wrap.clientWidth; if (!W) return; layout(); const c = css(), px = X(S.T);
    let o = '';
    for (const T of TICKS) { const x = X(T); o += `<line x1="${x}" x2="${x}" y1="${TOP - 6}" y2="${BOT}" stroke="${c.line}" opacity=".55"/><text class="tick" x="${x}" y="${H - 6}" text-anchor="${T === TMAX ? 'start' : T === TMIN ? 'end' : 'middle'}">${tickLbl(T)}</text>`; }
    for (const r of rows) {
      if (!r.head) continue;
      const sp = D.species.filter(s => r.b.species.includes(s.id)), start = Math.max(...sp.map(s => s.start)), open = S.open === r.b.id;
      const end = Math.min(...sp.map(s => Math.max(s.end, TMIN))), x1 = X(start), x2 = X(end), left = x1 > 170, reached = S.T <= start;
      o += `<g class="br" data-br="${r.b.id}" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(L(r.b.name))}، ${num(sp.length)} ${t('speciesN')}">`;
      if (r.bundle) {
        o += `<rect x="${x1 - 6}" y="${r.y - r.h / 2}" width="${x2 - x1 + 12}" height="${r.h}" rx="5" fill="transparent" class="hit"/>`;
        for (const k of r.bundle) o += thread(k.s, k.y, 1.6, c, px, false);
      }
      o += `<text class="fam" x="${left ? x1 - 10 : x2 + 10}" y="${r.y + 4}" text-anchor="${left ? 'end' : 'start'}" fill="${r.b.color}" opacity="${reached ? 1 : .6}">${open ? '▾ ' : ''}${esc(L(r.b.name))} <tspan class="n">${num(sp.length)}</tspan></text></g>`;
    }
    for (const r of rows) {
      if (!r.named) continue; const p = r.s.parent && rows.find(q => q.named && q.s.id === r.s.parent);
      if (p) { const x = X(r.s.start); o += `<line x1="${x}" x2="${x}" y1="${p.y}" y2="${r.y}" stroke="${r.s.color}" stroke-width="1" stroke-dasharray="${r.s.parent_certainty === 'likely' ? '0' : '1.5 2.5'}" opacity="${S.T <= r.s.start ? .7 : .22}"/>`; }
      o += `<g class="thread" data-sp="${r.s.id}"><rect x="${X(r.s.start) - 5}" y="${r.y - ROW / 2}" width="${Math.max(X(Math.max(r.s.end, TMIN)) - X(r.s.start) + 10, 16)}" height="${ROW}" fill="transparent"/>${thread(r.s, r.y, r.s.major ? 3 : 2, c, px, true)}</g>`;
    }
    o += `<line x1="${px}" x2="${px}" y1="6" y2="${BOT + 4}" stroke="${c.accent}" stroke-width="1.5"/>`;
    for (const m of D.moments) { const x = X(m.time), done = S.T <= m.time, on = S.mo === m.id || (S.sel && S.sel.type === 'm' && S.sel.id === m.id);
      o += `<g class="mk" data-m="${m.id}" transform="translate(${x} 13)"><rect x="-11" y="-12" width="22" height="24" fill="transparent"/><rect x="${on ? -6 : -4.5}" y="${on ? -6 : -4.5}" width="${on ? 12 : 9}" height="${on ? 12 : 9}" transform="rotate(45)" fill="${done ? c.accent : c.bg}" stroke="${done ? c.accent : c.mut}" stroke-width="1.5"/></g>`; }
    o += `<circle class="grip" cx="${px}" cy="${BOT + 9}" r="8" fill="${c.fg}" stroke="${c.accent}" stroke-width="3"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    // Redrawing replaces every node, so the branch that held the keyboard focus gets it back.
    const held = svg.contains(document.activeElement) && document.activeElement.closest('.br');
    svg.innerHTML = o;
    if (held) svg.querySelector(`.br[data-br="${held.dataset.br}"]`)?.focus({ preventScroll: true });
    svg.setAttribute('aria-valuetext', fmtT(S.T)); svg.setAttribute('aria-valuenow', Math.round(toPos(S.T) * 1000));
  }

  const toggle = id => { S.open = S.open === id ? null : id; tip.hide(); draw(); };
  const at = e => { const b = svg.getBoundingClientRect(); return toTime(Math.max(0, Math.min(1, (e.clientX - b.left - PAD) / (W - 2 * PAD)))); };
  let press = null;
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); press = { x: e.clientX, moved: 0, sp: e.target.closest('.thread'), m: e.target.closest('.mk'), br: e.target.closest('.br') }; tip.hide(); });
  svg.addEventListener('pointermove', e => {
    if (press) { press.moved = Math.max(press.moved, Math.abs(e.clientX - press.x)); if (press.moved > 4) setT(at(e), true); return; }
    const th = e.target.closest('.thread'), mk = e.target.closest('.mk'), br = e.target.closest('.br');
    if (th) { const s = D.sp(th.dataset.sp); tip.at(`<b style="color:${s.color}">${esc(L(s.name))}</b><span>${fmtT(s.start)} ${t('to')} ${fmtT(s.end)}</span>`, e.clientX, e.clientY); }
    else if (mk) { const m = D.moments.find(x => x.id === mk.dataset.m); tip.at(`<b>${esc(L(m.name))}</b><span>${fmtT(m.time)}</span>`, e.clientX, e.clientY); }
    else if (br) { const b = D.branches.find(x => x.id === br.dataset.br); tip.at(`<b style="color:${b.color}">${esc(L(b.name))}</b><span>${t(S.open === b.id ? 'closeBranch' : 'openBranch')}</span>`, e.clientX, e.clientY); }
    else tip.hide();
  });
  svg.addEventListener('pointerleave', () => tip.hide());
  svg.addEventListener('pointerup', e => { if (!press) return; const p = press; press = null;
    if (p.moved > 4) return;
    if (p.m) onPick({ type: 'm', id: p.m.dataset.m }); else if (p.sp) onPick({ type: 'sp', id: p.sp.dataset.sp }); else if (p.br) toggle(p.br.dataset.br); else setT(at(e), true); });
  svg.addEventListener('pointercancel', () => { press = null; });
  svg.addEventListener('keydown', e => {
    const br = e.target.closest && e.target.closest('.br');
    if (br && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = br.dataset.br; toggle(id); svg.querySelector(`.br[data-br="${id}"]`)?.focus(); return; }
    const d = { ArrowRight: .01, ArrowLeft: -.01, PageUp: .08, PageDown: -.08 }[e.key];
    if (d) { e.preventDefault(); setT(toTime(Math.max(0, Math.min(1, toPos(S.T) + d))), true); } else if (e.key === 'Home') setT(TMAX, true); else if (e.key === 'End') setT(TMIN, true); });
  new ResizeObserver(() => draw()).observe(wrap);
  return { draw, branchOf };
}
