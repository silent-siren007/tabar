// Smoke test of the dashboard (final.html). On a fresh load, run in the browser:
// (a full run takes about half a minute; it needs a visible window, because the Play checks use real animation frames)
//   await (0,eval)(await fetch('/qa/final-smoke.js',{cache:'reload'}).then(r=>r.text()))
// It returns { ok, passed, failed, errors, p95 }. Run it once per viewport and colour scheme. Q numbers are the plan's.
(async () => {
  const Q = window.tabarFinal, failed = [], errors = []; let passed = 0;
  if (!Q) return { ok: false, failed: ['window.tabarFinal missing'], errors, passed };
  const ok = (name, cond, got) => { if (cond) passed++; else failed.push(got === undefined ? name : `${name} (got ${JSON.stringify(got)})`); };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], wait = ms => new Promise(r => setTimeout(r, ms));
  const onErr = e => errors.push(String(e.message || e.reason || e));
  addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const ce = console.error; console.error = (...a) => { errors.push(a.join(' ')); ce.apply(console, a); };
  const raf = () => Promise.race([new Promise(r => requestAnimationFrame(r)), wait(250)]), settle = async () => { await wait(10); await raf(); Q.flush(); };
  const phone = matchMedia('(max-width:640px)').matches, shown = el => el.offsetWidth > 0 && el.offsetHeight > 0;
  const pane = id => Q.panes.find(p => p.id === id), key = (code, k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true }));
  const clickHit = (p, h) => { const r = p.canvas.getBoundingClientRect(), o = { clientX: r.left + h.x, clientY: r.top + h.y, bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0 };
    p.canvas.dispatchEvent(new PointerEvent('pointerdown', o)); p.canvas.dispatchEvent(new PointerEvent('pointerup', o)); };
  const reset = () => Q.set({ T: 7, pick: null, main: 'globe', hidden: [], views: {} });
  const drag = v => { const r = $('#time'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
  const area = el => el.offsetWidth * el.offsetHeight;
  const sees = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; };
  try {
    for (const lang of ['fa', 'en']) {
      if (document.documentElement.lang !== lang) { $('#lang').click(); await settle(); }
      ok(`${lang} direction`, document.documentElement.dir === (lang === 'fa' ? 'rtl' : 'ltr'));
      // Q1
      reset(); await settle();
      ok(`${lang} Q1 globe main`, $$('.pane.main').length === 1 && $('.pane.main').dataset.pane === 'globe');
      ok(`${lang} Q1 panes shown`, $$('.pane').filter(shown).length === (phone ? 1 : 4), $$('.pane').filter(shown).length);
      ok(`${lang} Q1 silent`, !Q.audio && !$$('audio,video').length);
      ok(`${lang} no empty names`, $$('button,select,input').filter(shown).every(b => (b.getAttribute('aria-label') || b.textContent || '').trim()));
      ok(`${lang} no sideways scroll`, document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth);
      ok(`${lang} main and rail on screen`, sees($('.pane.main')) && sees($('#rail')) && (!phone || sees($('#tabs'))));
      // Q2, and the keys 1 to 4
      Q.set({ T: 1 }); await settle();
      const toTree = $(phone ? '#tabs [data-main="tree"]' : '.pane[data-pane="tree"] [data-act="main"]'); toTree.focus(); toTree.click(); await settle();
      ok(`${lang} focus after make main`, document.activeElement && document.activeElement !== document.body && !document.activeElement.disabled);
      ok(`${lang} Q2 tree is main, same time`, Q.S.main === 'tree' && Q.S.T === 1);
      if (!phone) ok(`${lang} Q2 tree large, globe small`, area(pane('tree').el) > 2 * area(pane('globe').el));
      for (const [i, id] of ['globe', 'tree', 'body', 'brain'].entries()) { key(`Digit${i + 1}`, String(i + 1)); await settle(); ok(`${lang} key ${i + 1}`, Q.S.main === id && shown(pane(id).el), Q.S.main); }
      key('Digit1', '۱'); await settle(); ok(`${lang} Persian digit key`, Q.S.main === 'globe');
      // Q3
      if (!phone) {
        $('#tray [data-act="hideall"]').click(); await settle();
        ok(`${lang} Q3 main fills`, $$('.pane').filter(shown).length === 1 && pane('globe').el.offsetWidth >= $('#panes').clientWidth - 2);
        Q.set({ T: .5 }); await settle(); $('#tray [data-show="brain"]').click(); await settle();
        ok(`${lang} Q3 brain back at the current time`, $$('.pane').filter(shown).length === 2 && pane('brain').drawnT === .5, pane('brain').drawnT);
        $('.pane[data-pane="brain"] [data-act="hide"]').focus(); $('.pane[data-pane="brain"] [data-act="hide"]').click(); await settle(); ok(`${lang} hide one`, Q.S.hidden.includes('brain'));
        ok(`${lang} focus after hide`, document.activeElement?.dataset.show === 'brain');
        key('Digit4', '4'); await settle(); ok(`${lang} key brings a hidden pane back as main`, Q.S.main === 'brain' && !Q.S.hidden.includes('brain'));
      }
      // Q4: the link alone gives the same state; a broken link falls back
      Q.set({ T: .3, pick: { type: 'sp', id: 'naledi' }, main: 'body', hidden: ['tree'], views: { globe: 'fog' } }); await wait(700);
      const back = Q.parse(location.search), flat = s => JSON.stringify([s.T, s.pick, s.main, s.hidden, s.views]);
      ok(`${lang} Q4 link`, flat(back) === flat(Q.S), [flat(back), location.search]);
      ok(`${lang} Q4 device`, flat(Q.parse(localStorage.getItem('tabar-final') || '')) === flat(Q.S));
      const bad = Q.parse('?t=abc&main=zzz&pick=sp:nobody&hide=globe,zzz&v=globe.nope,zzz.x');
      ok(`${lang} broken link falls back`, bad.T === 7 && bad.main === 'globe' && !bad.pick && !bad.hidden.length && !Object.keys(bad.views).length, bad);
      // Q5
      reset(); await settle(); const cost = []; let step = true;
      for (let i = 0; i <= 60; i++) { drag(Math.round(i / 60 * 1000)); await wait(4); Q.flush(); cost.push(Q.lastCost);
        if (!Q.panes.filter(p => shown(p.el)).every(p => p.drawnFrame === Q.frameNo && p.drawnT === Q.S.T)) step = false; }
      ok(`${lang} Q5 all visible panes draw in one frame`, step);
      cost.sort((a, b) => a - b); Q.p95 = cost[Math.floor(cost.length * .95)]; ok(`${lang} Q5 p95 draw under 33 ms`, Q.p95 < 33, Q.p95);
      ok(`${lang} Q5 the rail reaches today`, Q.S.T === 0, Q.S.T);
      // every pane has its own hits and its own keyboard list; a click in either of two canvases picks
      reset(); Q.set({ T: 1.85 }); await settle();
      for (const id of ['globe', 'tree']) {
        if (phone) { Q.set({ main: id }); await settle(); }
        const p = pane(id), other = pane(id === 'globe' ? 'tree' : 'globe');
        ok(`${lang} ${id} own hits`, p.hits.length > 0 && p.hits !== other.hits);
        Q.set({ pick: null, T: 1.85 }); await settle(); const h = p.hits[0], top = p.nearest(h.x, h.y).pick; clickHit(p, h); await settle();
        ok(`${lang} ${id} canvas click picks`, Q.S.pick && Q.S.pick.type === top.type && Q.S.pick.id === top.id, Q.S.pick);
        Q.set({ pick: null, T: 1.85 }); await settle(); const b = p.el.querySelector('.klist button'); ok(`${lang} ${id} keyboard list`, !!b);
        if (b) { b.click(); await settle(); ok(`${lang} ${id} keyboard pick`, !!Q.S.pick); } }
      // ---- S2. Q6 to Q9, live on the page
      const card = () => $('#card').textContent, latin = x => x.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g, '');
      const has = (...w) => w.every(x => latin(card()).includes(x)), year = () => latin($('#year').textContent);
      reset(); Q.set({ T: 0 }); await settle(); ok(`${lang} today`, year() === (lang === 'fa' ? 'امروز' : 'today'), year());
      Q.pick({ type: 'sp', id: 'neanderthals' }); await settle();
      ok(`${lang} Q6 time`, Q.S.T > .04 && Q.S.T < .0405 && year().startsWith('40 '), [Q.S.T, year()]); ok(`${lang} Q6 card`, has('1450', '160'), card());
      ok(`${lang} Q6 every visible pane drew it`, Q.panes.filter(p => shown(p.el)).every(p => p.drawnFocus.species.join() === 'neanderthals'));
      for (const [id, sp, note] of [['sterkfontein', 'africanus', 'outside'], ['olduvai-gorge', 'habilis,boisei,erectus', ''], ['shangchen', '', 'unknown']]) {
        Q.set({ T: 5 }); Q.pick({ type: 'site', id }); await settle(); const site = Q.D.site(id), f = pane(Q.S.main).drawnFocus;
        ok(`${lang} Q7 ${id}`, Q.S.T === site.time && (sp ? f.species.join() === sp : f.line) && f.place === site.place, [Q.S.T, f.species]);
        ok(`${lang} Q7 ${id} note`, ['outside', 'unknown'].every(k => !!$(`#card [data-note="${k}"]`) === (k === note))); }
      Q.pick(null); Q.set({ T: .3 }); await settle(); ok(`${lang} Q8`, has('1290'), card());
      Q.set({ T: 7 }); await settle(); ok(`${lang} Q9`, has('360') && Q.D.litAreas(Q.S.T).length === 0, card());
      // Play, and what pauses it
      $('#play').click(); await wait(700); ok(`${lang} play moves time`, Q.playing && Q.S.T < 7, Q.S.T);
      Q.pick({ type: 'site', id: 'hadar' }); ok(`${lang} a pick that moves time pauses`, !Q.playing);
      Q.pick(null); $('#play').click(); await wait(100); Q.pick({ type: 'region', id: 'broca' }); ok(`${lang} a region pick does not pause`, Q.playing); drag(500); ok(`${lang} the rail pauses`, !Q.playing);
      Q.pick(null); Q.set({ T: .0005 }); $('#speed [data-s="4"]').click(); $('#play').click(); for (let i = 0; i < 40 && Q.playing; i++) await wait(100); ok(`${lang} play ends at today`, !Q.playing && Q.S.T === 0, Q.S.T); $('#speed [data-s="1"]').click();
      // Back and Next through the fourteen
      reset(); await settle(); ok(`${lang} Back off at the start`, $('#prev').disabled); let n = 0; while (!$('#next').disabled && n < 20) { $('#next').click(); n++; await settle(); } ok(`${lang} 13 steps of Next`, n === 13 && Q.S.T === Q.D.moments[13].time, n);
      // every kind of pick gives a full card in this language, with no hole in it
      for (const [type, l] of [['sp', Q.D.species], ['site', Q.D.sites], ['out', Q.D.outputs], ['m', Q.D.moments], ['mix', Q.D.meetings], ['region', Q.D.regions]])
        for (const x of l) { Q.pick({ type, id: x.id }); Q.flush(); if (!$('#card h2')?.textContent.trim() || /undefined|NaN|null|\[object/.test($('#card').innerHTML + $('#year').textContent)) failed.push(`${lang} card ${type}:${x.id}`); else passed++; }
      Q.pick({ type: 'sp', id: 'naledi' }); Q.flush(); ok(`${lang} more opens the old page`, $('#card a.more')?.getAttribute('href') === 'index.html#sp-naledi');
    }
  } catch (e) { errors.push('smoke threw: ' + e.stack); }
  reset(); removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); console.error = ce;
  return { ok: !failed.length && !errors.length, passed, failed: failed.slice(0, 30), errors: errors.slice(0, 20), p95: Q.p95 };
})();
