// The one info card: what is picked, or the moment we are in and our line. "More" opens the existing full page.
// It is rebuilt only when its content changes; the numbers that move with time are written in place.
import { L, num, t, fmtDur, esc, sep } from '../i18n.js';
import { cert, srcMark } from '../cards.js';
import { label, round10 } from './time.js';
import { record, resolve, aliveAt } from './rules.js';
import { tx, short } from './text.js';

const spBtn = s => `<button type="button" class="sp" data-sp="${s.id}"><i style="background:${s.color}"></i>${esc(short(s.name))}</button>`;
const more = hash => `<a class="more" href="index.html#${hash}">${t('fullPage')}</a>`;
const refs = r => r && r.length ? ' ' + srcMark(t('refs'), r) : '';
const note = (kind, text) => `<p class="note" data-note="${kind}">${esc(text)}</p>`;
const est = on => on ? ' ≈' : '';

function body(D, S, f, mi) {
  const p = S.pick, x = record(D, p), head = (meta, name, color) => `<div class="meta"><span>${meta}</span><button type="button" class="px" data-act="close" aria-label="${t('close')}">✕</button></div><h2${color ? ` style="color:${color}"` : ''}>${esc(name)}</h2>`;
  if (!x) { const m = D.moments[mi], list = D.species.filter(s => aliveAt(s, S.T));
    return `<div class="meta"><span>${t('momentT')} · ${num(mi + 1)} ${t('ofN')} ${num(D.moments.length)}</span></div><h2>${esc(L(m.name))}</h2><p>${esc(L(m.sentence))}</p>
      <button type="button" class="chip" data-moment="${m.id}">${t('whyM')}</button>
      <dl><dt>${t('line')}</dt><dd><b data-n="cc"></b> ${tx('cc')}${sep()}<b data-n="h"></b> ${tx('cm')}</dd></dl><p class="hush">${tx('lineNote')}</p>
      <h3>${t('aliveNow')}</h3><div class="sps">${list.map(spBtn).join('') || `<span class="hush">${tx('gap')}</span>`}</div>`; }
  const r = resolve(D, p, S.T), names = ids => ids.map(id => short(D.sp(id).name)).join(sep());
  const notes = (r.unknown ? note('unknown', tx('makerUnknown')) : '') + (r.outside.length ? note('outside', `${tx('outside')}: ${names(r.outside)}`) : '');
  const sps = r.species.length ? `<div class="sps">${r.species.map(id => spBtn(D.sp(id))).join('')}</div>` : '';
  if (p.type === 'sp') return head(esc(L(D.families.find(q => q.id === x.family).name)), short(x.name), x.color) + (x.latin && x.latin !== short(x.name) ? `<p class="latin" dir="ltr">${esc(x.latin)}</p>` : '') + `<p>${label(x.start)} ${t('to')} ${label(x.end)}</p>`
    + (aliveAt(x, S.T) ? '' : note('gone', tx('notAlive'))) + `<p>${esc(L(x.glance))}</p>
    <dl><dt>${t('brain')}</dt><dd>${x.brain_cc ? `${num(Math.round(x.brain_cc))} ${tx('cc')}${est(x.brain_estimated)}` : tx('unknown')}</dd><dt>${t('height')}</dt><dd>${x.height_cm ? `${num(x.height_cm)} ${tx('cm')}${est(x.height_estimated)}` : tx('unknown')}</dd>
    <dt>${t('where2')}</dt><dd>${esc(L(x.regions))}</dd><dt>${t('fateShort')}</dt><dd>${t('f_' + x.fate)}</dd><dt>${t('lasted')}</dt><dd>${fmtDur(Math.max(x.start - x.end, .001))}</dd></dl>${more('sp-' + x.id)}`;
  if (p.type === 'site') return head(`${esc(L(x.kind))}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.dating, t('d_' + x.dating))}</div>${notes}<p>${esc(L(x.glance))}</p>${sps}${more('site-' + x.id)}`;
  if (p.type === 'm') return head(`${t('momentT')}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.certainty.en, L(x.certainty))}</div>${notes}<p>${esc(L(x.sentence))}</p><ol>${x.chain.map(c => `<li>${esc(L(c))}</li>`).join('')}</ol>${x.why ? `<p>${esc(L(x.why))}</p>` : ''}${x.sure ? `<p class="hush">${esc(L(x.sure))}</p>` : ''}${sps}${more('m-' + x.id)}`;
  if (p.type === 'out') return head(`${esc(L(D.areas.find(a => a.id === x.area).name))}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.certainty_label.en, L(x.certainty_label))}</div>${notes}<p>${esc(L(x.glance))}${refs(x.refs)}</p>`
    + (r.unknown ? (D.makers[x.id].species.length ? `<dl><dt>${tx('candidates')}</dt><dd>${names(D.makers[x.id].species)}</dd></dl>` : '') : sps) + more('brain');
  if (p.type === 'mix') return head(`${tx('meeting')}${sep()}${label(x.time)}`, L(x.pair)) + notes + `<p><b>${esc(L(x.share))}</b></p><p>${esc(L(x.text[0]))}${refs(x.text[0].refs)}</p>`
    + (x.from && x.from !== x.to ? `<dl><dt>${tx('direction')}</dt><dd>${tx('fromTo')(short(D.sp(x.from).name), short(D.sp(x.to).name))}</dd></dl>` : '') + sps;
  return head(`${t('brain')}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.certainty_label.en, L(x.certainty_label))}</div><p>${esc(L(x.text))}${refs(x.refs)}</p>${more('brain')}`;
}

export function createCard(el, D, api) {
  let key = null;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sp) api.pick({ type: 'sp', id: b.dataset.sp }); else if (b.dataset.moment) api.pick({ type: 'm', id: b.dataset.moment }); else if (b.dataset.act === 'close') api.pick(null); });
  return {
    reset() { key = null; },
    draw(S, f, mi) {
      const x = record(D, S.pick), k = (x ? `${S.pick.type}:${S.pick.id}:${S.pick.type === 'sp' && aliveAt(x, S.T)}` : `${mi}:${D.species.filter(s => aliveAt(s, S.T)).map(s => s.id)}`) + document.documentElement.lang;
      if (k !== key) { const had = el.contains(document.activeElement), same = key !== null && had && document.activeElement.dataset.sp; key = k;
        el.innerHTML = body(D, S, f, mi); el.scrollTop = 0; // focus stays in the card: on the same species, else on its first button
        if (had) ((same && el.querySelector(`[data-sp="${same}"]`)) || el.querySelector('button,a'))?.focus({ preventScroll: true }); }
      if (!x) for (const b of el.querySelectorAll('[data-n]')) { const q = f.shown[0], v = num(b.dataset.n === 'cc' ? round10(q.cc) : Math.round(q.h)); if (b.textContent !== v) b.textContent = v; }
    }
  };
}
