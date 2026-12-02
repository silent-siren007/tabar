// What the console shows under the year. With nothing chosen: who is alive right now.
// After a click that asks for more: one short card about that thing, with a way down to its full page.
// Every text is escaped here before it reaches the page.
import { TMIN, toPos } from './scale.js';
import { L, num, t, fmtT, fmtDur, esc, sep } from './i18n.js';
import { CC_MODERN } from './brain.js';

const CERT = { 'direct evidence': 'direct', dated: 'direct', inferred: 'inferred', likely: 'inferred', estimated: 'inferred', debated: 'debated' };
// How sure we are, in the words the field uses. The ring is solid, dashed or dotted.
export const cert = (key, label) => `<span class="cert ${CERT[key] || 'inferred'}"><i></i>${esc(label)}</span>`;
export const srcMark = (text, refs) => `<button class="src" type="button" aria-label="${t('source')}" data-tip="${esc(text)}"${refs && refs.length ? ` data-refs="${esc(refs.join(','))}"` : ''}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 2.5h3.3c.7 0 1.2.5 1.2 1.2V10c0-.6-.5-1-1.2-1H1.5zM10.5 2.5H7.2C6.5 2.5 6 3 6 3.7V10c0-.6.5-1 1.2-1h3.3z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg></button>`;
const head = meta => `<div class="brief-h"><span class="meta">${meta}</span><button class="x" type="button" data-act="close" aria-label="${t('close')}">✕</button></div>`;
const thumb = im => im ? `<figure class="thumb"><img src="${esc(im.src)}?width=560" alt="${esc(L(im.caption))}" onerror="this.closest('figure').remove()">${srcMark(`${L(im.caption)}${sep()}${im.credit}`)}</figure>` : '';
const spBtn = s => `<button class="pick" type="button" data-act="sp" data-id="${s.id}"><i style="background:${s.color}"></i>${esc(L(s.name))}</button>`;
const full = href => `<a class="go" href="#${href}">${t('fullPage')}</a>`;

// With nothing picked: the defining moment we are in (picture, one sentence), a way one level down,
// Next / Back through the fourteen, and one count of who is alive that opens the list.
export function momentNow(D, i, nAlive) {
  const m = D.moments[i], n = D.moments.length;
  return `<article class="mnow"><div class="lbl">${t('momentT')} · ${num(i + 1)} ${t('ofN')} ${num(n)}</div>${thumb(m.image)}
    <h2>${esc(L(m.name))}</h2><p>${esc(L(m.sentence))}</p>
    <div class="mnav"><button type="button" class="chipbtn" data-act="prev"${i ? '' : ' disabled'} aria-label="${t('prevM')}">${t('prevM')}</button>
    <button type="button" class="chipbtn" data-act="why" data-id="${m.id}">${t('whyM')}</button>
    <button type="button" class="chipbtn" data-act="next"${i < n - 1 ? '' : ' disabled'} aria-label="${t('nextM')}">${t('nextM')}</button></div>
    <button type="button" class="alivec" data-act="alive"><b>${num(nAlive)}</b> ${t('aliveCount')}</button></article>`;
}
export function aliveList(D, list) {
  return `<div class="lbl">${t('aliveNow')}</div>` + (list.length ? `<div class="rows">${list.map(spBtn).join('')}</div>` : `<p class="hush">${t('nobody')}</p>`);
}

export function card(sel, { D, S, who, cc, volume, cur }) {
  if (sel && sel.type === 'sp') { const s = D.sp(sel.id), f = D.families.find(x => x.id === s.family);
    return `<article class="brief">${head(`<i class="dot" style="background:${s.color}"></i>${esc(L(f.name))}`)}
      <h2 style="color:${s.color}">${esc(L(s.name))}</h2>${s.latin && L(s.name) !== s.latin ? `<div class="latin">${esc(s.latin)}</div>` : ''}
      <div class="span">${fmtT(s.start)} ${t('to')} ${fmtT(s.end)}</div>${thumb(s.images[0])}
      <p>${esc(L(s.glance))}</p>
      <ul class="outline"><li><b>${t('where2')}</b>${esc(L(s.regions))}</li><li><b>${t('fateShort')}</b>${t('f_' + s.fate)}</li><li><b>${t('lasted')}</b>${fmtDur(Math.max(s.start - s.end, .001))}</li></ul>
      <div class="brief-f">${full('sp-' + s.id)}${s.id !== 'sapiens' ? `<a class="chipbtn" href="#vs-${s.id}-sapiens">${t('compareUs')}</a>` : ''}</div></article>`; }
  if (sel && sel.type === 'site') { const s = D.sites.find(x => x.id === sel.id);
    return `<article class="brief">${head(`${esc(L(s.kind))}${sep()}${fmtT(s.time)}`)}
      <h2>${esc(L(s.name))}</h2><div>${cert(s.dating, t('d_' + s.dating))}</div>${thumb(s.images[0])}
      <p>${esc(L(s.glance))}</p><div class="rows">${s.species.map(id => spBtn(D.sp(id))).join('')}</div>
      <div class="brief-f">${full('site-' + s.id)}</div></article>`; }
  if (sel && sel.type === 'alive') { const list = D.species.filter(s => S.T <= s.start && S.T >= s.end);
    return `<article class="brief">${head('')}${aliveList(D, list)}</article>`; }
  if (sel && sel.type === 'm') { const m = D.moments.find(x => x.id === sel.id);
    return `<article class="brief">${head(fmtT(m.time))}
      <h2>${esc(L(m.name))}</h2><div>${cert(m.certainty.en, L(m.certainty))}</div>
      <ol class="steps">${m.chain.map(x => `<li>${esc(L(x))}</li>`).join('')}</ol>
      ${m.why ? `<p>${esc(L(m.why))}</p>` : ''}${m.sure ? `<p class="hush">${esc(L(m.sure))}</p>` : ''}
      <div class="brief-f">${full('m-' + m.id)}</div></article>`; }
  if (sel && sel.type === 'probe') { const list = who(sel.loc);
    return `<article class="brief">${head('')}<h2>${t('here')}</h2>` + (list.length ? `<div class="rows wide">${list.map(x => { const a = toPos(x.from) * 100, b = toPos(Math.max(x.s.end, TMIN)) * 100;
      return `<button class="pick" type="button" data-act="sp" data-id="${x.s.id}"><i style="background:${x.s.color}"></i>${esc(L(x.s.name))}<span class="pt"><i style="left:${a}%;width:${Math.max(2, b - a)}%;background:${x.s.color}"></i><u style="left:${toPos(S.T) * 100}%"></u></span></button>`; }).join('')}</div><p class="hush">${t('rough')}</p>`
      : `<p>${t('hereNone')}</p>`) + '</article>'; }
  if (S.stage === 'brain') return `<article class="brief">${head('')}<h2>${t('brainT')}</h2>
      <div class="bignum"><b>${num(Math.round(cc / 10) * 10)}</b> cc<small>${num(Math.round(cc / CC_MODERN * 100))}٪ ${t('ofModern')}</small></div>
      ${volume ? `<div class="near"><small>${t('nearest')}</small><b style="color:${D.sp(volume.species).color}">${esc(L(D.sp(volume.species).name))}</b><span>${fmtT(volume.time)}</span><p>${esc(L(volume.note))} ${srcMark(t('refs'), volume.refs)}</p></div>` : ''}
      <p class="hush">${t('neuronsNote')}</p><div class="brief-f">${full('brain')}</div></article>`;
  if (sel && sel.type === 'area') { const a = D.areas.find(x => x.id === sel.id), os = D.outputs.filter(o => o.area === a.id).sort((x, y) => y.time - x.time);
    return `<article class="brief">${head(t('areasT'))}<h2>${esc(L(a.name))}</h2>
      <div class="rows outs">${os.map(o => `<button class="pick${S.T <= o.time ? '' : ' later'}" type="button" data-act="out" data-id="${o.id}"><span class="when">${fmtT(o.time)}</span><b>${esc(L(o.name))}</b>${cert(o.certainty_label.en, L(o.certainty_label))}</button>`).join('')}</div></article>`; }
  if (sel && sel.type === 'out') { const o = D.outputs.find(x => x.id === sel.id), a = D.areas.find(x => x.id === o.area);
    return `<article class="brief">${head(`<button type="button" class="crumb" data-act="area" data-id="${a.id}">${esc(L(a.name))}</button>${sep()}${fmtT(o.time)}`)}
      <h2>${esc(L(o.name))}</h2><div>${cert(o.certainty_label.en, L(o.certainty_label))}</div>
      ${o.glance ? `<p>${esc(L(o.glance))} ${o.refs.length ? srcMark(t('refs'), o.refs) : ''}</p>` : ''}
      ${o.species ? `<ul class="outline"><li><b>${t('who2')}</b>${esc(L(o.species))}</li></ul>` : ''}
      <div class="brief-f">${full('brain')}</div></article>`; }
  if (S.stage === 'body') { const c = cur, s = c && c.sp;
    const mass = c && c.mass ? (c.mass[0] === c.mass[1] || !c.chosen ? num(Math.round((c.mass[0] + c.mass[1]) / 2)) : `${num(c.mass[0])} ${t('to')} ${num(c.mass[1])}`) : '—';
    return `<article class="brief">${head('')}<h2>${t('bodyT')}</h2>
      ${c ? `<div class="stats2"><div><small>${t('height')}</small><b>${num(Math.round(c.body.h))}</b><span>cm${s.height_estimated ? ' ≈' : ''}</span></div><div><small>${t('mass')}</small><b>${mass}</b><span>${c.mass ? t('kg') : t('noData')}</span></div></div>` : ''}
      <p class="hush">${t('bodyNote')}</p></article>`; }
  return '';
}
