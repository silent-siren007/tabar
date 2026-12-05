// The one info card: what is picked, or the moment we are in and our line. "More" opens the existing full page.
// It is rebuilt only when its content changes; the numbers that move with time are written in place.
import { L, num, t, fmtDur, esc, sep } from '../i18n.js';
import { cert, srcMark } from '../cards.js';
import { label } from './time.js';
import { record, resolve, aliveAt } from './rules.js';
import { tx, short } from './text.js';

const spBtn = s => `<button type="button" class="sp" data-sp="${s.id}"><i style="background:${s.color}"></i>${esc(short(s.name))}</button>`;
const spList = list => list.map(spBtn).join('') || `<span class="hush">${tx('gap')}</span>`;
const more = hash => `<a class="more" href="index.html#${hash}">${t('fullPage')}</a>`;
const refs = r => r && r.length ? ' ' + srcMark(t('refs'), r) : '';
const note = (kind, text) => `<p class="note" data-note="${kind}">${esc(text)}</p>`;
const est = on => on ? ' ≈' : '';
// V2 moments: the first layer is the moment's object and its title (the rail already says which one and when); the rest waits
// behind "Why did it matter?". Brain size and height are not repeated here: the brain and body panes show them.
const figure = m => `<figure class="mfig"><img class="mobj" src="assets/moments/${m.id}.webp" alt="" data-moment="${m.id}" decoding="async"></figure>`;
const deeper = (m, extra) => `<details class="mmore"><summary>${t('whyM')}</summary><div>${cert(m.certainty.en, L(m.certainty))}</div><p>${esc(L(m.sentence))}</p><ol>${m.chain.map(c => `<li>${esc(L(c))}</li>`).join('')}</ol>${m.why ? `<p>${esc(L(m.why))}</p>` : ''}${m.sure ? `<p class="hush">${esc(L(m.sure))}</p>` : ''}${extra}${more('m-' + m.id)}</details>`;

function body(D, S, f, mi) {
  const p = S.pick, x = record(D, p), head = (meta, name, color) => `<div class="meta"><span>${meta}</span><button type="button" class="px" data-act="close" aria-label="${t('close')}">✕</button></div><h2${color ? ` style="color:${color}"` : ''}>${esc(name)}</h2>`;
  if (!x) { const m = D.moments[mi], list = D.species.filter(s => aliveAt(s, S.T));
    return `${figure(m)}<h2>${esc(L(m.name))}</h2>${deeper(m, '')}
      <h3>${t('aliveNow')}</h3><div class="sps">${spList(list)}</div>`; }
  const r = resolve(D, p, S.T), names = ids => ids.map(id => short(D.sp(id).name)).join(sep());
  const notes = (r.unknown ? note('unknown', tx('makerUnknown')) : '') + (r.outside.length ? note('outside', `${tx('outside')}: ${names(r.outside)}`) : '');
  const sps = r.species.length ? `<div class="sps">${r.species.map(id => spBtn(D.sp(id))).join('')}</div>` : '';
  if (p.type === 'sp') return head(esc(L(D.families.find(q => q.id === x.family).name)), short(x.name), x.color) + (x.latin && x.latin !== short(x.name) ? `<p class="latin" dir="ltr">${esc(x.latin)}</p>` : '') + `<p>${label(x.start)} ${t('to')} ${label(x.end)}</p>`
    + (aliveAt(x, S.T) ? '' : note('gone', tx('notAlive'))) + `<p>${esc(L(x.glance))}</p>
    <dl><dt>${t('brain')}</dt><dd>${x.brain_cc ? `${num(Math.round(x.brain_cc))} ${tx('cc')}${est(x.brain_estimated)}` : tx('unknown')}</dd><dt>${t('height')}</dt><dd>${x.height_cm ? `${num(x.height_cm)} ${tx('cm')}${est(x.height_estimated)}` : tx('unknown')}</dd>
    <dt>${t('where2')}</dt><dd>${esc(L(x.regions))}</dd><dt>${t('fateShort')}</dt><dd>${t('f_' + x.fate)}</dd><dt>${t('lasted')}</dt><dd>${fmtDur(Math.max(x.start - x.end, .001))}</dd></dl>${more('sp-' + x.id)}`;
  if (p.type === 'site') return head(`${esc(L(x.kind))}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.dating, t('d_' + x.dating))}</div>${notes}<p>${esc(L(x.glance))}</p>${sps}${more('site-' + x.id)}`;
  if (p.type === 'm') return `<div class="meta"><span></span><button type="button" class="px" data-act="close" aria-label="${t('close')}">✕</button></div>${figure(x)}<h2>${esc(L(x.name))}</h2>${notes}${sps}${deeper(x, '')}`;
  if (p.type === 'out') return head(`${esc(L(D.areas.find(a => a.id === x.area).name))}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.certainty_label.en, L(x.certainty_label))}</div>${notes}<p>${esc(L(x.glance))}${refs(x.refs)}</p>`
    + (r.unknown ? (D.makers[x.id].species.length ? `<dl><dt>${tx('candidates')}</dt><dd>${names(D.makers[x.id].species)}</dd></dl>` : '') : sps) + more('brain');
  if (p.type === 'mix') return head(`${tx('meeting')}${sep()}${label(x.time)}`, L(x.pair)) + notes + `<p><b>${esc(L(x.share))}</b></p><p>${esc(L(x.text[0]))}${refs(x.text[0].refs)}</p>`
    + (x.from && x.from !== x.to ? `<dl><dt>${tx('direction')}</dt><dd>${tx('fromTo')(short(D.sp(x.from).name), short(D.sp(x.to).name))}</dd></dl>` : '') + sps;
  return head(`${t('brain')}${sep()}${label(x.time)}`, L(x.name)) + `<div>${cert(x.certainty_label.en, L(x.certainty_label))}</div><p>${esc(L(x.text))}${refs(x.refs)}</p>${more('brain')}`;
}

export function createCard(el, D, api) {
  let key = null, alive = null;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sp) api.pick({ type: 'sp', id: b.dataset.sp }); else if (b.dataset.act === 'close') api.pick(null); });
  return {
    reset() { key = null; },
    draw(S, f, mi) {
      // The key leaves out who is alive: while Play runs that list changes inside one moment, and a rebuild would shut an open
      // "more" and move focus. The list is written in place instead.
      const x = record(D, S.pick), list = x ? null : D.species.filter(s => aliveAt(s, S.T)), k = (x ? `${S.pick.type}:${S.pick.id}:${S.pick.type === 'sp' && aliveAt(x, S.T)}` : `${mi}`) + document.documentElement.lang;
      if (k !== key) { const had = el.contains(document.activeElement), same = key !== null && had && document.activeElement.dataset.sp; key = k; alive = list && list.map(s => s.id).join();
        el.innerHTML = body(D, S, f, mi); el.scrollTop = 0; // focus stays in the card: on the same species, else on its first button
        if (had) ((same && el.querySelector(`[data-sp="${same}"]`)) || el.querySelector('button,a,summary'))?.focus({ preventScroll: true }); }
      else if (list && list.map(s => s.id).join() !== alive) { alive = list.map(s => s.id).join(); const box = el.querySelector('.sps'), had = box?.contains(document.activeElement) ? document.activeElement.dataset.sp : null;
        if (box) { box.innerHTML = spList(list); if (had) (box.querySelector(`[data-sp="${had}"]`) || box.querySelector('button') || el.querySelector('button,a,summary'))?.focus({ preventScroll: true }); } }
    }
  };
}
