// Every tappable thing opens a full page. Pages go from visual and short at the top to text and references at the bottom.
import { TMAX, TMIN, toPos } from './scale.js';
import { sep, state as lang, L, num, t, fmtT, fmtDur, esc } from './i18n.js';
import { createSkull } from './skull.js';
import { renderLesson } from './lesson-chase.js';

const cache = {};
const load = p => cache[p] || (cache[p] = fetch(`content/${p}.json`).then(r => r.json()));
let skull = null, skullCanvas = null;
const txt = ps => ps.map(p => `<p>${esc(L(p))}</p>`).join('');
const collect = (acc, ...lists) => { for (const l of lists) for (const x of l || []) for (const r of x.refs || []) acc.add(r); return acc; };
const details = (title, body, open) => `<details${open ? ' open' : ''}><summary>${esc(title)}</summary><div class="body">${body}</div></details>`;
function refsBlock(set) {
  if (!set.size) return '';
  return `<section class="sec"><details id="refsBox"><summary>${t('refs')} (${num(set.size)})</summary><div class="body"><ol class="refs" data-refs="${[...set].join(',')}"><li>${t('loading')}…</li></ol></div></details></section>`;
}
function wireRefs(root) {
  const box = root.querySelector('#refsBox'); if (!box) return;
  box.addEventListener('toggle', async () => { if (!box.open) return; const ol = box.querySelector('ol'), R = await load('refs');
    ol.innerHTML = ol.dataset.refs.split(',').map(k => `<li>${esc(R[k] || k)}</li>`).join(''); }, { once: true });
}
const photos = ims => (ims || []).map(im => `<figure><img loading="lazy" src="${im.src}?width=900" alt="${esc(L(im.caption))}" onerror="this.closest('figure').remove()"><figcaption>${esc(L(im.caption))}${sep()}<a href="${im.page}" target="_blank" rel="noopener">${esc(im.credit)}</a></figcaption></figure>`).join('');
const dots = k => { const n = { weak: 1, moderate: 2, strong: 3 }[k] || 0; return n ? `<span class="dots">${t('support')}: ${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')} ${t('s_' + k)}</span>` : ''; };

// schematic standing figure, same parameters for every species so shapes are comparable
function figure(x, G, k, p, col, ghost) {
  const leg = p.h * .48 * k, tor = p.h * .32 * k, r = (4.2 + Math.cbrt(p.cc) * .55) * k, a = p.lean * Math.PI / 180, sw = Math.max(4, Math.min(11, 5 * k));
  const hx = x, hy = G - leg, sx = hx + Math.sin(a) * tor, sy = hy - Math.cos(a) * tor, cx = sx + Math.sin(a) * (r + 2) + p.jaw * 2 * k, cy = sy - Math.cos(a) * (r + 2), al = p.arm * .44 * p.h * k;
  const st = ghost ? `stroke="${col}" stroke-width="1.5" stroke-dasharray="4 4" fill="none"` : `stroke="${col}" stroke-width="${sw}" fill="none"`;
  return `<g stroke-linecap="round" stroke-linejoin="round"><path d="M${hx} ${hy}L${hx - 6 * k} ${G}M${hx} ${hy}L${hx + 9 * k} ${G}l${7 * k} 0M${hx} ${hy}L${sx} ${sy}M${sx} ${sy}l${5 * k + Math.sin(a) * al * .5} ${al}" ${st}/>
    <ellipse cx="${cx + r * (.5 + .45 * p.jaw)}" cy="${cy + r * .45}" rx="${r * .42 * (.6 + p.jaw)}" ry="${r * .34}" ${ghost ? st : `fill="${col}"`}/><circle cx="${cx}" cy="${cy}" r="${r}" ${ghost ? st : `fill="${col}"`}/></g>`;
}
const BODY = { earliest: [20, 1.05], australopiths: [8, .95], paranthropus: [8, .95], 'early-homo': [4, .88], erectus: [0, .75], neanderthal: [0, .73], sapiens: [0, .72] };
function bodySvg(s, you, c) {
  const W = 300, H = 190, G = H - 22, k = (H - 40) / 200, b = BODY[s.family];
  let o = `<line x1="8" x2="${W - 8}" y1="${G}" y2="${G}" stroke="${c.line}"/>`;
  for (const cm of [50, 100, 150]) o += `<line x1="8" x2="${W - 8}" y1="${G - cm * k}" y2="${G - cm * k}" stroke="${c.line}" stroke-dasharray="2 5"/><text x="10" y="${G - cm * k - 3}">${num(cm)}</text>`;
  o += figure(W * .36, G, k, { h: s.height_cm, cc: s.brain_cc, lean: b[0], arm: b[1], jaw: s.skull.prognathism }, s.color, false) + figure(W * .7, G, k, { h: you, cc: 1350, lean: 0, arm: .72, jaw: .05 }, c.mut, true);
  o += `<text x="${W * .36}" y="${H - 6}" text-anchor="middle">${num(s.height_cm)} cm</text><text x="${W * .7}" y="${H - 6}" text-anchor="middle">${t('you')}${sep()}${num(you)} cm</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('height')}">${o}</svg>`;
}

function mountSkull(cv, D, c) {
  if (!skull) { skull = createSkull(cv); skullCanvas = cv; skull.setGhost(D.skullOf(D.sp('sapiens'))); } else { cv.replaceWith(skullCanvas); }
  skull.colors(c.bone, c.socket);
}

// ---------- compare: one skull morphs into another ----------
function vsPage(root, a, b, api) {
  const { D, css } = api, A = D.sp(a), B = D.sp(b); if (!A || !B) return api.go('home');
  const c = css(), pa = D.skullOf(A), pb = D.skullOf(B), KEYS = ['vault', 'forehead', 'brow', 'prognathism', 'jaw', 'chin', 'crest', 'bun'];
  const opts = sel => D.tree.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(L(s.name))}</option>`).join('');
  const row = (label, va, vb, max, show) => `<div class="row"><span>${label}</span><div class="bars"><span style="width:${Math.max(1, va / max * 100)}%;background:${A.color}" title="${show(va)}"></span><span style="width:${Math.max(1, vb / max * 100)}%;background:${B.color};opacity:.75" title="${show(vb)}"></span></div></div>`;
  root.innerHTML = `<div class="wrap"><section class="phero"><span class="eyebrow">${t('compare')}</span>
      <div class="vshead"><select id="vA" aria-label="${t('pick')}">${opts(a)}</select><span>↔</span><select id="vB" aria-label="${t('pick')}">${opts(b)}</select></div></section>
    <div class="stage"><canvas id="pSkull"></canvas><div class="tools"><button class="pill" id="pView">${t('front')}</button></div><div class="cue">${t('morph')}</div></div>
    <div class="morph" style="padding-top:12px"><a href="#sp-${a}" style="color:${A.color}">${esc(L(A.name))}</a><input type="range" id="vM" min="0" max="100" value="0" aria-label="${t('morph')}"><a href="#sp-${b}" style="color:${B.color}">${esc(L(B.name))}</a></div>
    <section class="sec"><div class="tile"><div class="vs">
      ${row(`${t('brain')} (cc)`, A.brain_cc, B.brain_cc, 1750, v => num(v) + ' cc')}${row(`${t('height')} (cm)`, A.height_cm, B.height_cm, 200, v => num(v) + ' cm')}
      ${row(t('lasted'), A.start - A.end, B.start - B.end, Math.max(A.start - A.end, B.start - B.end), fmtDur)}</div>
      <p class="est" style="margin-top:8px"><span style="color:${A.color}">■</span> ${esc(L(A.name))}: ${num(A.brain_cc)} cc${sep()}${num(A.height_cm)} cm${sep()}${fmtT(A.start)}<br><span style="color:${B.color}">■</span> ${esc(L(B.name))}: ${num(B.brain_cc)} cc${sep()}${num(B.height_cm)} cm${sep()}${fmtT(B.start)}</p></div></section>
    <section class="sec"><h2>${t('shape')}</h2><div class="tile"><div class="vs">${KEYS.map(k => row(t('p_' + k), pa[k], pb[k], 1.05, v => num(v * 100) + '٪')).join('')}</div></div></section></div>`;
  mountSkull(root.querySelector('#pSkull'), D, c); skull.showGhost(false); skull.view('profile');
  const set = f => { const p = {}; for (const k in pa) p[k] = pa[k] + (pb[k] - pa[k]) * f; skull.set(p); }; set(0);
  root.querySelector('#vM').oninput = e => set(e.target.value / 100);
  let front = false; root.querySelector('#pView').onclick = e => { front = !front; skull.view(front ? 'front' : 'profile'); e.currentTarget.textContent = t(front ? 'profile' : 'front'); };
  const ch = () => api.go(`vs-${root.querySelector('#vA').value}-${root.querySelector('#vB').value}`);
  root.querySelector('#vA').onchange = ch; root.querySelector('#vB').onchange = ch;
}

// ---------- knapping toy for the two tool moments ----------
function knap(el, mode, c) {
  const N = 30, ang = i => i / N * Math.PI * 2 - Math.PI / 2;
  const target = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return 112 * (.3 + .7 * Math.pow(Math.abs(Math.cos(a / 2)), 3)); });
  let r, n, scars;
  const init = () => { r = Array.from({ length: N }, (_, i) => 86 + 9 * Math.sin(i * 2.3) + 6 * Math.cos(i * 1.1)); n = 0; scars = []; };
  const d0 = () => target.reduce((s, v, i) => s + Math.abs((86 + 9 * Math.sin(i * 2.3) + 6 * Math.cos(i * 1.1)) - v), 0);
  const pt = (i, rr) => [150 + Math.cos(ang(i)) * rr, 150 + Math.sin(ang(i)) * rr];
  const path = rs => rs.map((v, i) => (i ? 'L' : 'M') + pt(i, v).map(x => x.toFixed(1)).join(' ')).join('') + 'Z';
  function draw(flake) {
    const fit = Math.max(0, Math.round((1 - target.reduce((s, v, i) => s + Math.abs(r[i] - v), 0) / d0()) * 100)), ok = mode === 'tools' ? n >= 3 : fit >= 88;
    el.innerHTML = `<svg viewBox="0 0 300 270" role="img" aria-label="${t('knapT')}">
      ${mode === 'handaxe' ? `<path d="${path(target)}" fill="none" stroke="${c.accent}" stroke-width="1.5" stroke-dasharray="5 5"/>` : ''}
      <path d="${path(r)}" fill="${c.mut}" stroke="${c.fg}" stroke-width="2" stroke-linejoin="round"/>
      ${scars.map(i => { const a = pt(i, r[i]), b = pt(i, r[i] * .55), l = pt(i - 2, r[(i - 2 + N) % N] * .8), q = pt(i + 2, r[(i + 2) % N] * .8); return `<path d="M${l[0]} ${l[1]}Q${b[0]} ${b[1]} ${q[0]} ${q[1]}" fill="none" stroke="${c.fg}" stroke-width="1" opacity=".45"/>`; }).join('')}
      ${flake || ''}</svg>
      <div class="msg ${ok ? 'ok' : ''}">${ok ? t(mode === 'tools' ? 'knap1ok' : 'knap2ok') : t(mode === 'tools' ? 'knap1' : 'knap2')}</div>
      <div class="chips"><span class="pill quiet">${num(n)} ${t('strikes')}${mode === 'handaxe' ? `${sep()}${t('match')} ${num(fit)}٪` : ''}</span><button class="pill" data-reset>${t('reset')}</button></div>`;
  }
  el.addEventListener('click', e => {
    if (e.target.closest('[data-reset]')) { init(); draw(); return; }
    const svg = e.target.closest('svg'); if (!svg) return; const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 300 - 150, y = (e.clientY - b.top) / b.height * 270 - 150;
    const i = ((Math.round((Math.atan2(y, x) + Math.PI / 2) / (Math.PI * 2) * N) % N) + N) % N, w = [.35, .7, 1, .7, .35], before = pt(i, r[i]);
    for (let j = -2; j <= 2; j++) { const k = (i + j + N) % N; r[k] = mode === 'tools' ? Math.max(48, r[k] - 15 * w[j + 2]) : r[k] + (target[k] - r[k]) * .85 * w[j + 2]; }
    n++; scars.push(i); if (scars.length > 14) scars.shift();
    draw(`<path class="flake" style="--dx:${(Math.cos(ang(i)) * 60).toFixed(0)}px;--dy:${(Math.sin(ang(i)) * 60 + 30).toFixed(0)}px;transform-origin:${before[0]}px ${before[1]}px" d="M${before[0] - 9} ${before[1] - 4}l18 2l-8 10z" fill="${c.mut}" stroke="${c.fg}"/>`);
  });
  init(); draw();
}

// ---------- species ----------
async function speciesPage(root, id, api) {
  const { D, css, spChip } = api, s = D.sp(id); if (!s) return api.go('home');
  api.seen('sp:' + id); const c = css(), us = D.sp('sapiens');
  let you = 170; try { you = +localStorage.getItem('tabar-height') || 170; } catch (e) {}
  const r = v => Math.sqrt(v / 1750) * 44;
  const kids = D.species.filter(x => x.parent === id), nb = D.species.filter(x => x.id !== id && x.start >= s.end && x.end <= s.start), at = D.sites.filter(x => x.species.includes(id));
  const fateCol = { extinct: 'var(--no)', evolved: 'var(--accent)', absorbed: 'var(--accent)', survives: 'var(--ok)' }[s.fate];
  root.innerHTML = `<div class="wrap">
    <section class="phero"><span class="eyebrow">${esc(L(D.families.find(f => f.id === s.family).name))}${sep()}${fmtT(s.start)} ${t('to')} ${fmtT(s.end)}</span>
      <h1 style="color:${s.color}">${esc(L(s.name))}</h1>${s.latin && lang.lang === 'fa' ? `<div class="latin">${esc(s.latin)}</div>` : ''}
      <p class="lead">${esc(L(s.glance))}</p><div><span class="badge" style="color:${fateCol}">${t('f_' + s.fate)}</span></div></section>
    <div class="stage"><canvas id="pSkull"></canvas>
      <div class="tools"><button class="pill" id="pGhost" aria-pressed="false">${t('overlay')}</button><a class="pill" href="#vs-${id}-${id === 'sapiens' ? 'neanderthals' : 'sapiens'}">${t(id === 'sapiens' ? 'compare' : 'compareUs')}</a><button class="pill" id="pView">${t('front')}</button></div>
      <div class="cue">${t('rotate')}</div></div>
    <section class="sec"><div class="grid">
      <div class="tile"><h3>${t('brain')}</h3><div class="big">${num(s.brain_cc)} <small>cc</small></div>
        <svg viewBox="0 0 300 100" role="img"><circle cx="150" cy="${96 - r(us.brain_cc)}" r="${r(us.brain_cc)}" fill="none" stroke="${c.mut}" stroke-dasharray="3 3"/><circle cx="150" cy="${96 - r(s.brain_cc)}" r="${r(s.brain_cc)}" fill="${s.color}"/><text x="${150 + r(us.brain_cc) + 6}" y="20">${t('us')}${sep()}${num(us.brain_cc)}</text></svg>
        ${s.brain_estimated ? `<p class="est">${t('estimated')}</p>` : s.brain_range ? `<p class="est">${num(s.brain_range[0])}–${num(s.brain_range[1])} cc</p>` : ''}</div>
      <div class="tile"><h3>${t('height')}</h3><div class="big">${num(s.height_cm)} <small>cm</small></div><div id="bodyBox">${bodySvg(s, you, c)}</div>
        <label class="est" for="youH">${t('yourHeight')}</label><input type="range" id="youH" min="140" max="205" value="${you}">
        ${s.height_estimated ? `<p class="est">${t('estimated')}</p>` : ''}</div>
      <div class="tile"><h3>${t('lasted')}</h3><div class="big">${fmtDur(Math.max(s.start - s.end, .001))}</div>
        <svg viewBox="0 0 300 46" role="img"><rect x="4" y="14" width="292" height="8" rx="4" fill="${c.line}"/><rect x="${4 + toPos(s.start) * 292}" y="14" width="${Math.max(4, (toPos(Math.max(s.end, TMIN)) - toPos(s.start)) * 292)}" height="8" rx="4" fill="${s.color}"/>
          <text x="4" y="40">${fmtT(TMAX)}</text><text x="296" y="40" text-anchor="end">${t('today')}</text></svg>
        <button class="pill" id="pTime">${t('atTime')}</button>${s.mass_range ? `<p class="est" style="margin-top:8px">${t('mass')}: ${num(s.mass_range[0])}–${num(s.mass_range[1])} ${t('kg')}</p>` : ''}</div>
    </div></section>
    <div id="pMore"><p class="sub" style="padding-top:20px">${t('loading')}…</p></div></div>`;
  // the skull is one WebGL instance moved between species pages
  const cv = root.querySelector('#pSkull');
  mountSkull(cv, D, c); skull.set(D.skullOf(s)); skull.showGhost(false); skull.view('profile');
  let front = false;
  root.querySelector('#pGhost').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); skull.showGhost(on); };
  root.querySelector('#pView').onclick = e => { front = !front; skull.view(front ? 'front' : 'profile'); e.currentTarget.textContent = t(front ? 'profile' : 'front'); };
  root.querySelector('#youH').oninput = e => { you = +e.target.value; try { localStorage.setItem('tabar-height', you); } catch (x) {} root.querySelector('#bodyBox').innerHTML = bodySvg(s, you, c); };
  root.querySelector('#pTime').onclick = () => api.showOnGlobe(s.home, s.start - (s.start - s.end) * .3);
  const d = await load('species/' + id); if (!root.querySelector('#pMore')) return;
  const refs = collect(new Set(), d.profile, d.new, d.kept, d.fate.text, d.fate.hypotheses, d.fossils, ...d.deeper.map(x => x.text), ...d.debates.map(x => x.text));
  const li = xs => xs.map(x => `<li>${esc(L(x))}</li>`).join('');
  root.querySelector('#pMore').innerHTML = `
    <section class="sec"><div class="two"><div class="list"><h3><b>+</b>${t('isNew')}</h3><ul>${li(d.new)}</ul></div><div class="list kept"><h3><b>↺</b>${t('kept')}</h3><ul>${li(d.kept)}</ul></div></div></section>
    ${s.images.length ? `<section class="sec"><h2>${t('photos')}</h2><div class="two">${photos(s.images)}</div></section>` : ''}
    <section class="sec"><h2>${t('family')}</h2><div class="rel">
      ${s.parent ? `<div><h3>${t('ancestor')}${s.parent_certainty ? ` (${esc(s.parent_certainty)})` : ''}</h3><div class="chips">${spChip(D.sp(s.parent))}</div></div>` : ''}
      ${kids.length ? `<div><h3>${t('descendants')}</h3><div class="chips">${kids.map(spChip).join('')}</div></div>` : ''}
      ${nb.length ? `<div><h3>${t('neighbours')}</h3><div class="chips">${nb.map(spChip).join('')}</div></div>` : ''}
      ${at.length ? `<div><h3>${t('foundAt')}</h3><div class="chips">${at.map(x => `<a class="spchip" href="#site-${x.id}"><i style="background:var(--accent);border-radius:2px;transform:rotate(45deg)"></i>${esc(L(x.name))}</a>`).join('')}</div></div>` : ''}</div></section>
    <section class="sec"><h2>${t('fate')}</h2>${txt(d.fate.text)}${d.fate.hypotheses.map(h => `<div class="hyp"><p>${esc(L(h))}</p>${dots(h.support)}</div>`).join('')}</section>
    <section class="sec"><h2>${t('deeper')}</h2>${details(L(s.name), txt(d.profile))}${d.deeper.map(x => details(L(x.title), txt(x.text))).join('')}</section>
    <section class="sec"><h2>${t('fossils')}</h2><div class="two">${d.fossils.map(x => `<div class="fos"><b>${esc(L(x.label))}</b>${esc(L(x))}</div>`).join('')}</div></section>
    ${d.debates.length ? `<section class="sec"><h2>${t('debates')}</h2>${d.debates.map(x => details(L(x.title), txt(x.text))).join('')}</section>` : ''}
    <section class="sec"><h2>${t('facts')}</h2><div class="facts">${d.facts.map(x => `<div class="fact"><b>${esc(L(x.label))}</b>${esc(L(x))}</div>`).join('')}</div></section>
    ${refsBlock(refs)}`;
  wireRefs(root);
}

// ---------- moments ----------
function momentsIndex(root, api) {
  root.innerHTML = `<div class="wrap"><section class="phero"><h1>${t('turning')}</h1></section><div class="mgrid">${api.D.moments.map(m => `<a class="mcard" href="#m-${m.id}"><span class="when">${fmtT(m.time)}</span><h3>${esc(L(m.name))}</h3><p>${esc(L(m.sentence))}</p></a>`).join('')}</div></div>`;
}
function momentPage(root, id, api) {
  const { D, spChip } = api, i = D.moments.findIndex(m => m.id === id), m = D.moments[i]; if (!m) return api.go('moments');
  api.seen('m:' + id); const al = D.species.filter(s => m.time <= s.start && m.time >= s.end), pv = D.moments[i - 1], nx = D.moments[i + 1];
  root.innerHTML = `<div class="wrap"><section class="phero"><span class="eyebrow">${fmtT(m.time)}${sep()}${t('certainty')}: ${esc(L(m.certainty))}</span><h1>${esc(L(m.name))}</h1><p class="lead">${esc(L(m.sentence))}</p></section>
    ${id === 'tools' || id === 'handaxe' ? `<section class="sec"><h2>${t('knapT')}</h2><div class="knap" id="knap"></div></section>` : ''}
    <section class="sec"><h2>${t('ledTo')}</h2><p class="sub">${t('tapChain')}</p><div class="chain">${m.chain.map((x, k) => `<button class="${k === 0 ? 'on' : k === 1 ? 'nextup' : ''}" data-k="${k}">${esc(L(x))}</button>`).join('')}</div></section>
    <div id="mRest" hidden>
      <section class="sec"><h2>${t('why')}</h2><p class="lead" style="font-size:17px;font-weight:400">${esc(L(m.why))}</p></section>
      <section class="sec">${details(t('sure'), `<p>${esc(L(m.sure))}</p>`)}${m.outputs.length ? details(t('outputs'), `<ul>${m.outputs.map(o => `<li>${esc(L(o))}</li>`).join('')}</ul>`) : ''}</section>
      <section class="sec"><h2>${t('aliveThen')}</h2><div class="chips">${al.map(spChip).join('')}</div><div><button class="pill" id="mTime">${t('atTime')}</button></div></section></div>
    <div class="nav2">${pv ? `<a href="#m-${pv.id}">${t('prev')}<b>${esc(L(pv.name))}</b></a>` : '<span></span>'}${nx ? `<a href="#m-${nx.id}">${t('next')}<b>${esc(L(nx.name))}</b></a>` : '<span></span>'}</div></div>`;
  const btns = [...root.querySelectorAll('.chain button')]; let shown = 1;
  const reveal = () => { if (shown >= btns.length) root.querySelector('#mRest').hidden = false; };
  btns.forEach(b => b.onclick = () => { if (+b.dataset.k !== shown) return; b.className = 'on'; shown++; if (btns[shown]) btns[shown].className = 'nextup'; reveal(); }); reveal();
  root.querySelector('#mTime').onclick = () => api.setTime(m.time);
  const kn = root.querySelector('#knap'); if (kn) knap(kn, id, api.css());
}

// ---------- sites ----------
async function sitePage(root, id, api) {
  const { D, spChip } = api, s = D.sites.find(x => x.id === id); if (!s) return api.go('home');
  api.seen('site:' + id);
  root.innerHTML = `<div class="wrap"><section class="phero"><span class="eyebrow">${esc(L(s.kind))}${sep()}${fmtT(s.time)}${s.dating ? `${sep()}${esc(s.dating)}` : ''}</span><h1>${esc(L(s.name))}</h1><p class="lead">${esc(L(s.glance))}</p>
      <div class="chips">${s.species.map(x => spChip(D.sp(x))).join('')}<button class="pill" id="sGlobe">${t('onGlobe')}</button></div></section>
    ${s.images.length ? `<section class="sec"><div class="two">${photos(s.images)}</div></section>` : ''}<div id="sMore"></div></div>`;
  root.querySelector('#sGlobe').onclick = () => api.showOnGlobe(s.place, s.time);
  const d = await load('sites/' + id); if (!root.querySelector('#sMore')) return;
  const refs = collect(new Set(), d.text, d.facts, ...d.sections.map(x => x.text));
  root.querySelector('#sMore').innerHTML = `<section class="sec"><div class="facts">${d.facts.map(x => `<div class="fact"><b>${esc(L(x.label))}</b>${esc(L(x))}</div>`).join('')}</div></section>
    <section class="sec"><h2>${t('deeper')}</h2>${details(L(s.name), txt(d.text))}${d.sections.map(x => details(L(x.title), txt(x.text))).join('')}</section>${refsBlock(refs)}`;
  wireRefs(root);
}

// ---------- myth or fact ----------
let game = null;
function mythsPage(root, api) {
  const M = api.D.myths; if (!game || game.i >= M.length) game = { i: 0, res: [], answered: false, more: false };
  const draw = () => {
    if (game.i >= M.length) { const ok = game.res.filter(Boolean).length;
      root.innerHTML = `<div class="wrap"><div class="myth"><div class="card"><span class="eyebrow">${t('done')}</span><div class="claim">${t('score')}: ${num(ok)} / ${num(M.length)}</div></div><div class="btns"><button id="again">${t('again')}</button><a class="go" style="text-align:center;padding:14px" href="#home">${t('home')}</a></div></div></div>`;
      root.querySelector('#again').onclick = () => { game = { i: 0, res: [], answered: false, more: false }; draw(); }; return; }
    const m = M[game.i], isTrue = false; // none of the listed beliefs is simply true
    root.innerHTML = `<div class="wrap"><div class="myth"><div class="prog">${M.map((_, k) => `<i class="${k < game.res.length ? (game.res[k] ? 'ok' : 'no') : k === game.i ? 'cur' : ''}"></i>`).join('')}</div>
      <div class="card"><span class="eyebrow">${t('myths')}${sep()}${num(game.i + 1)}/${num(M.length)}</span><div class="claim">«${esc(L(m.claim))}»</div>
      ${game.answered ? `<div class="verdict ${game.res[game.i] ? 'ok' : 'no'}">${t(game.res[game.i] ? 'right' : 'wrong')}${sep()}${esc(L(m.verdict_label))}</div><p class="lead" style="font-size:17px">${esc(L(m.sentence))}</p>${game.more ? txt(m.text) : ''}` : ''}</div>
      <div class="btns">${game.answered ? `${game.more ? '<span></span>' : `<button id="more">${t('more')}</button>`}<button id="nx" style="background:var(--accent);color:var(--accent-fg);border-color:var(--accent)">${t('nextCard')}</button>`
        : `<button data-a="1">${t('v_true')}</button><button data-a="0">${t('v_not')}</button>`}</div></div></div>`;
    root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { game.res[game.i] = (b.dataset.a === '1') === isTrue; game.answered = true; api.seen('myth:' + m.id); draw(); });
    const mo = root.querySelector('#more'); if (mo) mo.onclick = () => { game.more = true; draw(); };
    const nx = root.querySelector('#nx'); if (nx) nx.onclick = () => { game.i++; game.answered = false; game.more = false; draw(); scrollTo(0, 0); };
  };
  draw();
}

export function renderPage(root, hash, api) {
  if (skullCanvas && skullCanvas.isConnected) skullCanvas.remove();
  const [kind, ...rest] = hash.split('-'), id = rest.join('-');
  if (hash === 'lesson-chase') return renderLesson(root, api);
  if (kind === 'sp') return speciesPage(root, id, api);
  if (kind === 'm') return momentPage(root, id, api);
  if (kind === 'site') return sitePage(root, id, api);
  if (kind === 'vs') return vsPage(root, rest[0], rest[1], api);
  if (hash === 'moments') return momentsIndex(root, api);
  if (hash === 'myths') return mythsPage(root, api);
  api.go('home');
}
