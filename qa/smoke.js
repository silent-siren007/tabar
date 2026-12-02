// Browser smoke test. Paste into the page's console (or run it through a browser tool) on http://localhost:8000/
// after a fresh load. It drives the first screen through both languages, several times and every pick type,
// then returns { ok, errors, empty }. Colour scheme (light/dark) is set by the browser, so run it once per scheme.
(async () => {
  const Q = window.tabarQA; if (!Q) return { ok: false, errors: ['window.tabarQA missing'] };
  const errors = [], empty = [], wait = ms => new Promise(r => setTimeout(r, ms));
  const onErr = e => errors.push(String(e.message || e.reason || e));
  addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const ce = console.error; console.error = (...a) => { errors.push(a.join(' ')); ce.apply(console, a); };
  const $ = s => document.querySelector(s);
  const check = tag => { for (const id of ['#dock', '#bandSvg', '#bodySvg']) if (!$(id) || !$(id).innerHTML.trim()) empty.push(`${tag} ${id}`); };
  try {
    for (const lang of ['fa', 'en']) {
      if (document.documentElement.lang !== lang) { $('.langbtn').click(); await wait(150); }
      for (const T of [7, 3.3, 1.8, 1, .3, .065, .01]) { Q.setT(T, true); await wait(60); check(`${lang} T=${T}`); }
      for (const sp of Q.D.species) { Q.pick({ type: 'sp', id: sp.id }); await wait(10); }
      for (const m of Q.D.moments) { Q.pick({ type: 'm', id: m.id }); await wait(10); }
      for (const s of Q.D.sites.slice(0, 12)) { Q.pick({ type: 'site', id: s.id }); await wait(10); }
      for (const o of (Q.D.outputs || [])) { Q.pick({ type: 'out', id: o.id }); await wait(5); }
      for (const a of (Q.D.areas || [])) { Q.pick({ type: 'area', id: a.id }); await wait(5); }
      for (const b of (Q.D.branches || [])) { Q.S.open = b.id; Q.draw(); await wait(10); }
      if (Q.D.branches) { Q.S.open = null; }
      Q.pick(null); Q.setStage('brain'); await wait(80); Q.setStage('body'); await wait(80); Q.setStage('globe');
      $('#play').click(); await wait(1500); $('#play').click(); check(`${lang} after play`);
    }
  } catch (e) { errors.push('smoke threw: ' + e.message); }
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); console.error = ce;
  return { ok: !errors.length && !empty.length, errors: errors.slice(0, 20), empty: empty.slice(0, 20) };
})();
