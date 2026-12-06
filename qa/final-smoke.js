// Smoke test of the dashboard (final.html). On a fresh load, run in the browser:
// (a full run takes about four minutes; it needs a visible window, for real animation frames and for sound, and one real
// click on the page first, because browsers keep sound off until then. Store the result: window.R = await ...)
//   await (0,eval)(await fetch('/qa/final-smoke.js',{cache:'reload'}).then(r=>r.text()))
// It returns { ok, passed, failed, errors, p95 }. Load the page with the cache off (DevTools, or fetch each src/ file with
// {cache:'reload'} and reload): a stale cached module fails the first check. Run it once per viewport and colour scheme. Q numbers are the plan's.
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
  // S2: on a phone the view menu, the layers, the "?" note, the speed and the credits live in the options sheet; open it first
  const sheet = () => { const m = $('#menu'); if (phone && m && m.getAttribute('aria-expanded') !== 'true') m.click(); };
  const noteSeen = (p, n) => { sheet(); const d = p.el.querySelector('.pnote'); if (d) d.open = true; const q = p.el.querySelector('.pnote p'); ok(`${document.documentElement.lang} ${n} note on screen`, !!q && shown(q) && !!q.textContent.trim()); if (d) d.open = false; };
  const area = el => el.offsetWidth * el.offsetHeight;
  // clientWidth, not innerWidth: a phone widens innerWidth to fit content that overflows, which would hide the overflow.
  const sees = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= document.documentElement.clientHeight + 1 && r.right <= document.documentElement.clientWidth + 1; };
  try {
    // The local server sends no cache headers, so a browser may run modules it cached before the last merge (seen: an old
    // card.js and body.js after the v2/body merge, which failed every V2 body check). Every loaded file must match the disk.
    { const stale = []; for (const r of performance.getEntriesByType('resource').filter(r => /\/src\/.*\.(js|css)$/.test(r.name) && r.decodedBodySize)) {
        const n = (await fetch(r.name, { cache: 'no-store' }).then(x => x.arrayBuffer())).byteLength; if (n !== r.decodedBodySize) stale.push(`${r.name.split('/src/')[1]} ${r.decodedBodySize}≠${n}`); }
      ok('the page runs the files on disk (else reload with the cache off)', !stale.length, stale); }
    for (const lang of ['fa', 'en']) {
      if (document.documentElement.lang !== lang) { $('#lang [aria-pressed=false]').click(); await settle(); }
      ok(`${lang} direction`, document.documentElement.dir === (lang === 'fa' ? 'rtl' : 'ltr'));
      // Q1
      reset(); await settle();
      ok(`${lang} Q1 globe main`, $$('.pane.main').length === 1 && $('.pane.main').dataset.pane === 'globe');
      ok(`${lang} Q1 panes shown`, $$('.pane').filter(shown).length === (phone ? 1 : 4), $$('.pane').filter(shown).length);
      ok(`${lang} Q1 silent`, !Q.audio?.open && !$$('audio,video').length);
      ok(`${lang} no empty names`, $$('button,select,input').filter(shown).every(b => (b.getAttribute('aria-label') || b.textContent || '').trim()));
      ok(`${lang} no sideways scroll`, document.documentElement.scrollWidth <= document.documentElement.clientWidth, document.documentElement.scrollWidth);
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
      Q.set({ T: .3, pick: { type: 'sp', id: 'naledi' }, main: 'body', hidden: ['tree'], views: { globe: 'cols' } }); await wait(700); /* R2: the globe's views are steps and cols */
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
      // Q8 / Q9 read the brain pane (the card's "our line" number was removed in r2/brain)
      { const Bq = pane('brain'), main0 = Q.S.main; if (!shown(Bq.el)) Q.set({ main: 'brain' });
        Q.pick(null); Q.set({ T: .3 }); await settle(); ok(`${lang} Q8`, Math.round(Bq.own.last?.cc / 10) * 10 === 1290, Bq.own.last?.cc);
        Q.set({ T: 7 }); await settle(); ok(`${lang} Q9`, Math.round(Bq.own.last?.cc) === 360 && !Bq.own.last.lit.length && Q.D.litAreas(Q.S.T).length === 0, Bq.own.last); Q.set({ main: main0 }); }
      // ---- S3. The real globe: Q7 by canvas click, views, layers, borders, turning
      reset(); const G = pane('globe'), own = G.own; for (let i = 0; i < 60 && !own.land; i++) await wait(50); ok(`${lang} globe land loaded`, own.land?.length > 50, own.land?.length);
      const still = async () => { for (let i = 0; i < 80; i++) { await wait(40); Q.flush(); if (!own.goal) return; } };
      for (const [id, sp] of [['sterkfontein', 'africanus'], ['olduvai-gorge', 'habilis,boisei,erectus'], ['shangchen', '']]) {
        const site = Q.D.site(id); Q.pick({ type: 'site', id }); await still(); const at = G.hits.find(h => h.pick.type === 'site' && h.pick.id === id), c = [G.canvas.clientWidth / 2, G.canvas.clientHeight / 2];
        ok(`${lang} Q7 globe turned to ${id}`, at && Math.hypot(at.x - c[0], at.y - c[1]) < Math.min(...c) * .75, at && [at.x, at.y, ...c]);
        for (const view of ['steps', 'cols']) { Q.set({ pick: null, T: site.time, views: { globe: view } }); await settle(); const h = G.hits.find(x => x.pick.type === 'site' && x.pick.id === id); ok(`${lang} Q7 ${view} shows ${id}`, !!h); if (!h) continue;
          const top = G.nearest(h.x, h.y); if (view === 'cols') { clickHit(G, h); await settle(); ok(`${lang} Q7 click picks ${id}`, Q.S.pick?.type === top.pick.type && Q.S.pick.id === top.pick.id && top.pick.id === id && (sp ? G.drawnFocus.species.join() === sp : G.drawnFocus.line), [Q.S.pick, G.drawnFocus.species]); } } }
      Q.set({ pick: null, T: .02, views: {} }); await settle(); const ink = () => { const d = G.canvas.getContext('2d').getImageData(0, 0, G.canvas.width, G.canvas.height).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 7) n = (n * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return n; };
      Q.freeze?.({}); const looks = {}; for (const v of ['steps', 'cols']) { Q.set({ views: { globe: v } }); await settle(); looks[v] = ink(); } ok(`${lang} two globe views differ`, new Set(Object.values(looks)).size === 2);
      const optB = k => G.el.querySelector(`[data-opt="${k}"]`);
      for (const [v, ks] of [['steps', ['range', 'route', 'ice', 'borders']], ['cols', ['range', 'ice', 'borders']]]) { Q.set({ views: { globe: v } }); await settle(); ok(`${lang} ${v}: exactly these layers ${ks}`, [...G.el.querySelectorAll('[data-opt]')].map(b => b.dataset.opt).join() === ks.join(), [...G.el.querySelectorAll('[data-opt]')].map(b => b.dataset.opt));
        for (const k of ks) { sheet(); const b = optB(k); ok(`${lang} ${v} layer ${k}`, !!b && shown(b)); if (!b) continue; const was = b.getAttribute('aria-pressed'); const a = ink(); b.click(); if (k === 'borders') for (let i = 0; i < 40 && !own.borders; i++) await wait(50); await settle(); ok(`${lang} ${v} layer ${k} changes the picture`, ink() !== a && optB(k).getAttribute('aria-pressed') !== was); optB(k).click(); await settle(); ok(`${lang} ${v} layer ${k} back`, optB(k).getAttribute('aria-pressed') === was); } }
      Q.freeze?.(null); noteSeen(G, 'globe');
      Q.set({ views: { globe: 'cols' } }); await settle(); ok(`${lang} the keyboard list has only what the columns draw (no routes)`, G.el.querySelectorAll('.klist [data-k^="mix:"],.klist [data-k^="sp:"]').length === 0);
      Q.pick({ type: 'site', id: 'hadar' }); await still(); const l0 = own.lon; G.def.drag(300, 0, G); Q.pick({ type: 'site', id: 'hadar' }); await still(); ok(`${lang} the same pick again turns back`, Math.abs(own.lon - l0) < 2, [l0, own.lon]); Q.set({ pick: null, views: {} }); await settle();
      // ---- v2 S3 (round 2: the two skins of Al's artifact): V2-Q1 each skin like the artifact, V2-Q2 turning by itself, V2-Q3 no + / −, V2-Q4 one row of icon buttons, V2-Q13 sea gauge
      { ok(`${lang} R2 «رد پا» is the first view`, G.def.views[0].id === 'steps' && G.el.querySelector('.dots [aria-pressed=true]')?.dataset.v === 'steps', G.el.querySelector('.dots [aria-pressed=true]')?.dataset.v);
        const wrapD = d => ((d + 540) % 360 + 360) % 360 - 180, keep = { lon: own.lon, lat: own.lat, z: own.z, layers: { ...own.layers } };
        // V2-Q1: time and angle frozen by the hook; sampled colours within ΔE 6 of the reference rendered from the old artifact
        ok(`${lang} V2-Q1 freeze hook`, typeof Q.freeze === 'function');
        if (!phone && typeof Q.freeze === 'function') {
          await (0, eval)(await fetch('qa/ref/explorer-sample.js', { cache: 'reload' }).then(r => r.text()));
          const ref = await fetch('qa/ref/globe-skins-1.6ma.json', { cache: 'reload' }).then(r => r.json());
          for (const [view, sk] of Object.entries(ref.skins)) {
            Object.assign(own.layers, { range: true, route: true, ice: false, borders: false }); Q.set({ pick: null, views: { globe: view } }); Q.freeze({ T: ref.T, lon: ref.lon, lat: ref.lat, z: 1 });
            const cam = own.cam || { r: 0 }; Q.freeze({ T: ref.T, lon: ref.lon, lat: ref.lat, z: sk.R / (cam.r || 1) }); await settle();
            const c = G.canvas, k = c.width / c.clientWidth, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, px = (x, y) => { const i = (Math.round(y * k) * c.width + Math.round(x * k)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
            const got = tabarExplorerSample(px, own.cam || { cx: c.clientWidth / 2, cy: c.clientHeight / 2, r: sk.R }, { lon: ref.lon, lat: ref.lat, ...sk });
            ok(`${lang} V2-Q1 ${view}: the frozen globe has the reference's size`, Math.abs((own.cam?.r || 0) - sk.R) < .5, own.cam?.r);
            for (const [i, x] of sk.samples.entries()) { const e = tabarDeltaE(x.rgb, got[i].rgb); ok(`${lang} V2-Q1 ${view} ${x.name} ΔE ≤ 6`, e <= 6, [Math.round(e * 10) / 10, x.rgb, got[i].rgb]); }
            const a = ink(); await wait(300); Q.flush(); ok(`${lang} V2-Q1 ${view} frozen: the picture does not move`, ink() === a && Q.S.T === ref.T && own.lon === ref.lon); }
          Q.freeze(null); Q.set({ views: {} }); Object.assign(own, { lon: keep.lon, lat: keep.lat, z: keep.z }); own.layers = keep.layers; Q.set({ T: .02 }); await settle();
        }
        // V2-Q3: no + / − buttons in any pane or view; two pointers zoom the globe within 0.8 to 3.2
        for (const def of Q.panes) for (const v of def.def.views) { Q.set({ main: def.id, views: { [def.id]: v.id } }); await settle();
          const pm = $$('.pane.main .popts button,.pane.main .popts summary').filter(b => /^[+−-]$/.test(b.textContent.trim()) || /^(in|out)$/.test(b.dataset.opt || '')); ok(`${lang} V2-Q3 ${def.id} ${v.id}: no + / − buttons`, !pm.length, pm.map(b => b.outerHTML));
          // V2-Q4 (desktop): every control under the main pane at least 44 px, on one row, nothing cut off
          if (!phone) { const row = G && $('.pane.main .popts'), bs = [...row.querySelectorAll('button,summary')].filter(shown);
            ok(`${lang} V2-Q4 ${def.id} ${v.id}: taps ≥ 44 px`, bs.length > 0 && bs.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44), bs.map(b => [b.offsetWidth, b.offsetHeight]));
            ok(`${lang} V2-Q4 ${def.id} ${v.id}: one row, no wrap, no scroll`, new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size === 1 && row.scrollWidth <= row.clientWidth + 1 && getComputedStyle(row).flexWrap === 'nowrap', [row.scrollWidth, row.clientWidth]);
            if (bs[0]) { bs[0].dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); ok(`${lang} v3 ${def.id} ${v.id}: one tooltip on a layer icon (tip.js stays hidden)`, $('#tip').hidden); bs[0].dispatchEvent(new PointerEvent('pointerout', { bubbles: true })); }
            ok(`${lang} V2-Q4 ${def.id} ${v.id}: icons only, named, 32 px ring, tip`, bs.every(b => !(b.textContent.trim().length > 1) && b.getAttribute('aria-label') && b.dataset.name && !b.dataset.tip && getComputedStyle(b, '::before').width === '32px'), bs.map(b => b.textContent)); /* v3: the name shows once, by CSS; tip.js stays out (the double tooltip) */
            const on = bs.find(b => b.getAttribute('aria-pressed') === 'true'); if (on) ok(`${lang} V2-Q4 ${def.id} ${v.id}: pressed is filled`, getComputedStyle(on, '::before').backgroundColor === getComputedStyle(document.body).color, getComputedStyle(on, '::before').backgroundColor); } }
        Q.set({ main: 'globe', views: {} }); await settle();
        { const r = G.canvas.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, fe = (type, id, x) => G.canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: cy, isPrimary: id === 21, pointerType: 'touch', bubbles: true }));
          own.z = 1; fe('pointerdown', 21, cx - 10); fe('pointerdown', 22, cx + 10); for (let x = 10; x <= 400; x += 10) { fe('pointermove', 21, cx - x); fe('pointermove', 22, cx + x); } ok(`${lang} V2-Q3 two pointers zoom in, at most 3.2`, own.z === 3.2, own.z);
          for (let x = 400; x >= 2; x -= 2) { fe('pointermove', 21, cx - x); fe('pointermove', 22, cx + x); } ok(`${lang} V2-Q3 two pointers zoom out, at least 0.8`, own.z === .8, own.z); fe('pointercancel', 21, cx); fe('pointercancel', 22, cx); own.z = 1; }
        ok(`${lang} V2-Q3 the key hint says + and − keys`, /\+/.test(G.canvas.getAttribute('aria-label')) && /−/.test(G.canvas.getAttribute('aria-label')));
        // credits are in "؟", with their link, and not beside the pictures
        { for (const v of ['steps', 'cols']) { Q.set({ views: { globe: v } }); await settle(); ok(`${lang} R2 ${v}: no body credit, the globe has no bodies`, !G.el.querySelector('a.credit')); } Q.set({ views: {} }); await settle(); }
        // V2-Q13: the sea gauge = seaAt(T) ± 1 m, hidden before 800,000 years, never over a label, the picture keeps its size
        { const S2 = own.geo.sea.series, sea = T => { if (T > S2.at(-1)[0]) return null; let i = 0; while (i < S2.length - 2 && S2[i + 1][0] < T) i++; const a = S2[i], b = S2[i + 1]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (T - a[0]) / (b[0] - a[0]))); };
          const gauge = () => G.el.querySelector('.sea'), h0 = (Q.set({ T: 1 }), await settle(), G.canvas.clientHeight); ok(`${lang} V2-Q13 no gauge before 800,000 years`, !gauge() || !shown(gauge()));
          for (const view of ['steps', 'cols']) for (const T of [.02, .021, .135, .45, .7]) { Q.set({ T, views: { globe: view } }); await settle(); const g = gauge(), m = sea(T), v = g ? +g.getAttribute('aria-valuenow') : NaN;
            ok(`${lang} V2-Q13 ${view} ${T}: gauge = seaAt ± 1 m`, !!g && shown(g) && Math.abs(v - m) <= 1, [v, m]);
            ok(`${lang} V2-Q13 ${view} ${T}: value written, sign and unit`, !!g && g.querySelector('.val').textContent.includes(m < -.5 ? '−' : m > .5 ? '+' : '') && /[مm]$/.test(g.querySelector('.val').textContent), g?.querySelector('.val').textContent);
            if (!g) continue; const c = G.canvas.getBoundingClientRect(), u = [g, g.querySelector('.val')].map(e => e.getBoundingClientRect()), gb = [Math.min(...u.map(r => r.left)) - c.left, Math.min(...u.map(r => r.top)) - c.top, Math.max(...u.map(r => r.right)) - c.left, Math.max(...u.map(r => r.bottom)) - c.top], kb = own.gaugeBox;
            ok(`${lang} V2-Q13 ${view} ${T}: the keep-out box holds the gauge and its number, inside the picture`, !!kb && kb[0] <= gb[0] + .5 && kb[1] <= gb[1] + .5 && kb[2] >= gb[2] - .5 && kb[3] >= gb[3] - .5 && kb[0] >= -.5 && kb[2] <= G.canvas.clientWidth + .5, [kb, gb.map(Math.round)]);
            ok(`${lang} V2-Q13 ${view} ${T}: gauge covers no label`, (own.labels || []).every(q => !(q[0] < gb[2] && q[2] > gb[0] && q[1] < gb[3] && q[3] > gb[1])), [gb, own.labels]);
            ok(`${lang} V2-Q13 ${view} ${T}: the picture keeps its size`, G.canvas.clientHeight === h0, [G.canvas.clientHeight, h0]); }
          Q.set({ views: {}, T: .02 }); await settle(); }
        // V2-Q2 (round 2): no idle spin; the angle follows time (Play, the rail); a touch holds it 3.5 s; a pick turns to its place
        if (document.hidden) failed.push(`${lang} V2-Q2 window hidden: turning not measured`); else {
          const EX = await import(new URL('src/final/explorer.js', location.href).href), cam = T => EX.camAt(own.ex, T), off = T => Math.abs(wrapD(cam(T)[0] - own.lon)) + Math.abs(cam(T)[1] - own.lat);
          const settled = async () => { await settle(); for (let i = 0; i < 200 && own.goal; i++) await wait(40); }; /* the frame after a change sets the goal */
          Q.set({ pick: null, T: 1.85, views: {} }); own.held = -1e9; await settled(); let a = own.lon; await wait(1000); ok(`${lang} V2-Q2 paused: no spin`, own.lon === a, wrapD(own.lon - a));
          Q.set({ T: .045 }); await settled(); ok(`${lang} V2-Q2 paused, time moved: turned to the time's place`, off(.045) < 1, [own.lon, own.lat, cam(.045)]);
          const fe = t => G.canvas.dispatchEvent(new PointerEvent(t, { pointerId: 31, clientX: 5, clientY: 5, isPrimary: true, pointerType: 'touch', bubbles: true })); fe('pointerdown'); fe('pointercancel'); a = own.lon; Q.set({ T: 1.85 }); await wait(2500); ok(`${lang} V2-Q2 a touch holds it, also when time moves`, Math.abs(wrapD(own.lon - a)) < .05, wrapD(own.lon - a));
          await wait(1500); ok(`${lang} V2-Q2 after 3.5 s it stays where it is until time moves`, Math.abs(wrapD(own.lon - a)) < .05, wrapD(own.lon - a));
          for (const pick of [null, { type: 'region', id: 'broca' }]) { Q.set({ pick: null, T: 1.85 }); await settle(); own.lon = wrapD(cam(1.85)[0] + 100); own.held = -1e9; const d0 = off(1.85); $('#play').click(); if (pick) Q.pick(pick); await wait(1500); const d1 = off(Q.S.T); if (Q.playing) $('#play').click();
            ok(`${lang} V2-Q2 Play turns toward the time's place${pick ? ' with a pick that has no place' : ''}`, d1 < d0 - 40 && d1 < 15, [d0, d1]); }
          Q.set({ pick: null, T: 1.85 }); await settle(); Q.pick({ type: 'site', id: 'hadar' }); await still(); a = own.lon; await wait(800); ok(`${lang} V2-Q2 paused with a pick: no spin`, Math.abs(wrapD(own.lon - a)) < .05, wrapD(own.lon - a)); Q.pick(null); }
        Object.assign(own, { lon: keep.lon, lat: keep.lat, z: keep.z }); reset(); await settle(); }
      // ---- S4. The real tree: thickness is the brain, three views, Q6 live with the globe
      reset(); Q.set({ T: 0, main: 'tree' }); await settle(); const Tr = pane('tree'), inkT = () => { const d = Tr.canvas.getContext('2d').getImageData(0, 0, Tr.canvas.width, Tr.canvas.height).data; let n = 0; for (let i = 0; i < d.length; i += 28) n = (n * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return n; };
      const w = Tr.own.width; ok(`${lang} tree thickness follows the brain`, !!w && Q.D.species.every(a => Math.abs(w(a.id) / w('sapiens') - a.brain_cc / Q.D.sp('sapiens').brain_cc) < 1e-6));
      ok(`${lang} tree rows: two species alive together never share one, off our line`, !!Tr.own.row && Q.D.species.every(a => Q.D.species.every(b => a === b || Tr.own.row[a.id] === 0 || Tr.own.row[a.id] !== Tr.own.row[b.id] || a.start <= b.end + 1e-9 || b.start <= a.end + 1e-9)));
      const ids = type => new Set(Tr.hits.filter(h => h.pick.type === type && Tr.nearest(h.x, h.y).pick.id === h.pick.id).map(h => h.pick.id)).size; ok(`${lang} tree: all 24 and 6 meetings clickable`, ids('sp') === 24 && ids('mix') === 6, [ids('sp'), ids('mix')]);
      ok(`${lang} tree fits its pane`, Tr.hits.every(h => h.x >= 0 && h.y >= 0 && h.x <= Tr.canvas.clientWidth && h.y <= Tr.canvas.clientHeight));
      const seenT = new Set(); for (const v of ['woven', 'harmony', 'windows']) {
        Q.set({ pick: null, T: .05, views: { tree: v } }); await settle(); seenT.add(inkT());
        Q.set({ T: 0 }); await settle(); const h = Tr.hits.filter(x => x.pick.id === 'neanderthals' && Tr.nearest(x.x, x.y)?.pick.id === 'neanderthals')[0]; ok(`${lang} Q6 ${v} has Neanderthals`, !!h); if (!h) continue;
        clickHit(Tr, h); await settle(); ok(`${lang} Q6 ${v} click: time, globe and tree together`, Q.S.pick?.id === 'neanderthals' && Q.S.T > .04 && Q.S.T < .0405 && Q.panes.filter(p => shown(p.el)).every(p => p.drawnFocus.species.join() === 'neanderthals' && p.drawnT === Q.S.T), [Q.S.pick, Q.S.T]);
        ok(`${lang} Q6 ${v} card`, has('1450', '160')); 
        // strings move by themselves, so harmony is compared only in the strip above them, where the mark of a pick is
        const look = () => v === 'harmony' ? Tr.canvas.getContext('2d').getImageData(0, Math.round(11 * Tr.canvas.width / Tr.canvas.clientWidth), Tr.canvas.width, 4).data.join() : inkT(), a = look(); Q.set({ pick: { type: 'sp', id: 'sapiens' } }); await settle(); ok(`${lang} ${v} shows the pick`, look() !== a); noteSeen(Tr, v); }
      ok(`${lang} three tree views differ`, seenT.size === 3, seenT.size);
      Q.set({ views: { tree: 'woven' }, T: .05, pick: { type: 'mix', id: Q.D.meetings[0].id } }); await settle(); ok(`${lang} a meeting lights both`, Tr.drawnFocus.species.length === 2); Q.set({ main: 'globe', views: {}, pick: null });
      // ---- S5. The real body: rendered pictures, three views, a fan of what the mind made, turning, credits
      const inkOf = p => { const d = p.canvas.getContext('2d').getImageData(0, 0, p.canvas.width, p.canvas.height).data; let n = 0; for (let i = 0; i < d.length; i += 28) n = (n * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return n; };
      const pics = async () => { await settle(); for (let i = 0; i < 100 && (!Q.pictures || Q.pictures.pending); i++) { await wait(Q.pictures ? 50 : 1); Q.flush(); } await settle(); };
      const inside = p => p.hits.every(h => h.x >= 0 && h.y >= 0 && h.x <= p.canvas.clientWidth && h.y <= p.canvas.clientHeight);
      const idsOf = (p, type, can) => new Set(p.hits.filter(h => h.pick.type === type && (!can || p.nearest(h.x, h.y).pick.id === h.pick.id)).map(h => h.pick.id)).size;
      const fetched = part => performance.getEntriesByType('resource').some(r => r.name.includes(part));
      const credit = (p, ...w) => { sheet(); const d = p.el.querySelector('.pnote'); if (d) d.open = true; const a = p.el.querySelector('.pnote a.credit'); if (d) setTimeout(() => { d.open = false; }); ok(`${lang} ${p.id} ${Q.S.views[p.id] || ''} credit on screen`, !!a && shown(a) && w.every(x => a.textContent.includes(x)) && a.href.startsWith('https://'), a && a.textContent); };
      ok(`${lang} pictures are known to the test handle`, !!Q.pictures); const Bo = pane('body');
      // (r2/anatomy: the clay renders, their three views, turn buttons and contemporaries gave way to the walking anatomy model; its own checks are V2-B1..B4 below)
      reset(); Q.set({ T: .05, main: 'body' }); await pics(); ok(`${lang} body model loaded`, !!Bo.own.last?.ready); ok(`${lang} body model comes from assets`, fetched('assets/anatomy/'));
      noteSeen(Bo, 'body'); credit(Bo, 'BodyParts3D', 'CC BY 4.0'); ok(`${lang} body inside its pane`, inside(Bo));
      Q.pick({ type: 'sp', id: 'neanderthals' }); await pics(); ok(`${lang} body shows the pick`, Bo.own.last?.species.includes('neanderthals'), Bo.own.last); Q.pick(null);
      Q.set({ T: 0, views: {} }); await pics(); ok(`${lang} body: all 29 outputs at today`, idsOf(Bo, 'out') === Q.D.outputs.length && idsOf(Bo, 'out', true) >= 20, [idsOf(Bo, 'out'), idsOf(Bo, 'out', true)]);
      Q.set({ T: 7 }); await pics(); ok(`${lang} body: nothing grows from it at 7 million`, idsOf(Bo, 'out') === 0);
      Q.set({ T: 0 }); await pics(); { const h = Bo.hits.find(x => x.pick.type === 'out' && Bo.nearest(x.x, x.y).pick.id === x.pick.id); clickHit(Bo, h || { x: 0, y: 0 }); await settle(); ok(`${lang} body: an output is picked by click`, h && Q.S.pick?.id === h.pick.id && Q.S.T === Q.D.out(h.pick.id).time, Q.S.pick); }
      reset(); /* R2: no residents' bodies on the globe, no contemporaries/clay views in Body (anatomy model) */
      Q.set({ main: 'tree', T: .05, views: { tree: 'windows' } }); await pics(); ok(`${lang} windows have bodies`, Tr.own.bodies === Q.D.species.filter(s => s.start >= .05 && s.end <= .05).length, Tr.own.bodies); credit(Tr, 'MakeHuman');
      ok(`${lang} no picture failed`, Q.pictures && !Q.pictures.failed.length, Q.pictures?.failed);
      // review fixes: the mirrored face, honest names, unknown makers, credits beside small pictures
      { const m0 = Q.S.main; Q.set({ views: {}, main: 'body', T: 3.31, pick: { type: 'sp', id: 'kenyanthropus' } }); await pics(); Q.set({ T: 3.3 }); await pics(); Q.flush(); ok(`${lang} an output of unknown maker grows from no candidate`, Bo.main && !Bo.hits.some(h => h.pick.id === 'lomekwian-stone-tools')); Q.set({ main: m0 }); } // body as main: the fan is drawn only there (a phone keeps a hidden side pane's old hits)
      if (!phone) { reset(); await pics(); for (const id of ['body', 'brain']) ok(`${lang} ${id} no credit beside the small picture (it is in the note)`, ![...pane(id).el.querySelectorAll('a.credit')].some(shown)); }
      { const B = pane('brain'); Q.set({ main: 'brain', T: .25, pick: { type: 'sp', id: 'heidelbergensis' } }); await pics(); ok(`${lang} parietal is not lit on another species`, !B.own.last.lit.includes('parietal'), B.own.last); Q.set({ T: 1.85, views: { brain: 'shape' } }); Q.pick({ type: 'site', id: 'olduvai-gorge' }); await pics(); ok(`${lang} size shows all three picked species, no shape`, B.own.last.species?.length === 3 && !B.own.last.shape, B.own.last); }
      // ---- S6. The real brain: Q9, three views, six regions, seven areas, silent
      const Br = pane('brain'); reset(); Q.set({ main: 'brain', T: 7 }); await pics(); ok(`${lang} Q9 brain 360 cc, nothing lit`, Br.own.last && Math.round(Br.own.last.cc) === 360 && !Br.own.last.lit.length && !Br.own.last.areas.length && !idsOf(Br, 'out') && !idsOf(Br, 'region'), Br.own.last);
      ok(`${lang} brain pictures come from assets`, fetched('assets/brain/smooth/')); Q.set({ T: 0 }); await pics();
      ok(`${lang} today: four areas of the brain lit, seven areas of mind`, Br.own.last?.lit.length === 4 && Br.own.last.areas.length === 7, Br.own.last); ok(`${lang} today: 6 regions and 29 outputs clickable`, idsOf(Br, 'region', true) === 6 && idsOf(Br, 'out') === 29 && idsOf(Br, 'out', true) >= 24, [idsOf(Br, 'region', true), idsOf(Br, 'out'), idsOf(Br, 'out', true)]);
      Q.set({ T: 2.5 }); await pics(); ok(`${lang} 2.5 million: occipital and frontal only`, Br.own.last?.lit.slice().sort().join() === 'frontal,occ', Br.own.last?.lit);
      const brainLooks = new Set(); for (const v of ['all', 'shape', 'symphony']) { Q.set({ T: .05, views: { brain: v } }); await pics(); brainLooks.add(inkOf(Br)); noteSeen(Br, `brain ${v}`); ok(`${lang} brain ${v} inside its pane`, inside(Br)); if (v !== 'symphony') credit(Br, 'BodyParts3D', 'CC BY 4.0');
        ok(`${lang} brain ${v} silent`, !Q.audio?.open && !$$('audio,video').length); ok(`${lang} brain ${v} keyboard list matches the picture`, [...Br.el.querySelectorAll('.klist [data-k^="out:"],.klist [data-k^="region:"]')].every(b => Br.hits.some(h => `${h.pick.type}:${h.pick.id}` === b.dataset.k)));
        if (v !== 'symphony') { Q.pick({ type: 'sp', id: 'neanderthals' }); await pics(); ok(`${lang} brain ${v} shows the pick`, Math.round(Br.own.last?.cc) === 1450, Br.own.last); Q.pick(null); } }
      ok(`${lang} three brain views differ`, brainLooks.size === 3);
      Q.set({ T: .3, views: { brain: 'shape' } }); await settle(); ok(`${lang} Q8 brain 1,290 cc`, Math.round(Br.own.last?.cc / 10) * 10 === 1290); Q.set({ T: 0 }); await settle(); ok(`${lang} shape: every measured volume`, Br.hits.filter(h => h.pick.type === 'sp').length >= Q.D.brain_volumes.length, Br.hits.length);
      Q.set({ views: {}, T: 0 }); await pics(); { const a = inkOf(Br); Br.def.drag?.(60, 0, Br); await pics(); ok(`${lang} brain turns`, inkOf(Br) !== a); const h = Br.hits.find(x => x.pick.type === 'region'); Q.set({ T: .01 }); if (h) clickHit(Br, h); await settle(); ok(`${lang} a region pick keeps the time`, Q.S.pick?.type === 'region' && Q.S.T === .01, [Q.S.pick, Q.S.T]); }
      ok(`${lang} no picture failed after the brain`, Q.pictures && !Q.pictures.failed.length, Q.pictures?.failed); reset();
      // ---- S7. Sound, measured after the master level. Needs one real click on the page before (browsers keep sound off until then).
      { const snd = $('#snd'); if (lang === 'fa') ok(`v3 ♪ on the rail, on by default`, !!snd && shown(snd) && snd.getAttribute('aria-pressed') === 'true' && !!Q.audio); if (snd && Q.audio) snd.click(); ok(`${lang} ♪ on the rail, turned off`, !!snd && shown(snd) && snd.getAttribute('aria-pressed') === 'false' && !Q.audio);
        for (const [p, v] of [['tree', 'harmony'], ['brain', 'symphony']]) { Q.set({ main: p, views: { [p]: v } }); await settle(); const n = pane(p).el.querySelector('.pnote p').textContent; ok(`${lang} ${v}: notes said to be invented, no "no sound yet"`, /ساختگی|invented/.test(n) && !/صدا هنوز|no sound yet/.test(n), n); }
        if (snd) {
          const peak = async ms => { let m = 0; for (const end = performance.now() + ms; performance.now() < end;) { m = Math.max(m, Q.audio?.level() ?? NaN); await wait(15); } return m; };
          const loud = async (ms = 5000) => { for (const end = performance.now() + ms; performance.now() < end;) { if (Q.audio.level() > .003) return true; await wait(15); } return false; };
          const hush = async (n, act) => { const on = await loud(), h = Q.audio; await act(); if (h.open) failed.push(`${lang} ${n}: not closed at once`); else passed++; await wait(450); const l = await peak(120), later = await peak(350); if (h.state !== 'suspended') passed++; else failed.push(`${lang} ${n}: level not measured, audio asleep`); await wait(1300); ok(`${lang} ${n}: heard, then silent within 0.5 s and after, queue empty`, on && l < 1e-4 && later < 1e-4 && Q.audio.queued === 0, { on, l, later, queued: Q.audio.queued }); };
          const start = async (o = {}) => { if (Q.playing) $('#play').click(); Q.set({ T: 1.85, pick: null, main: 'tree', views: { tree: 'harmony' }, ...o }); /* R2: sound in every view; Harmony here */ await settle(); $('#play').click(); }, stop = () => { if (Q.playing) $('#play').click(); };
          Q.set({ T: 1.85, pick: null, main: 'globe', views: {} }); $('#play').click(); await wait(500); ok(`${lang} Play without ♪ makes no sound`, !Q.audio); stop();
          snd.click(); for (let i = 0; i < 40 && Q.audio?.state !== 'running'; i++) await wait(50);
          ok(`${lang} ♪ on, audio running`, Q.audio?.state === 'running' && snd.getAttribute('aria-pressed') === 'true', Q.audio?.state);
          for (const T of [7, ...Q.D.moments.map(m => m.time), 1.234567, .123456, 0]) { Q.set({ T }); await settle(); ok(`${lang} no sideways scroll with ♪ on at ${T}`, document.documentElement.scrollWidth <= document.documentElement.clientWidth && [snd, $('#lang'), $('#year')].every(sees), document.documentElement.scrollWidth); }
          ok(`${lang} Q12 ♪ alone is silent`, await peak(1200) < 1e-4);
          await start(); await hush('Q11 pause', stop);
          await wait(800); ok(`${lang} the audio sleeps while silent`, Q.audio.state === 'suspended', Q.audio.state);
          { await start(); await loud(); const A = window.AudioContext || window.webkitAudioContext, proto = Object.getPrototypeOf(A.prototype), own0 = Object.getOwnPropertyDescriptor(proto, 'createGain'); let quiet = console.error, said = 0; console.error = () => { said++; }; const t = Q.S.T, P = AudioParam.prototype, own1 = Object.getOwnPropertyDescriptor(P, 'cancelScheduledValues'); proto.createGain = () => { throw new Error('test'); }; P.cancelScheduledValues = () => { throw new Error('test'); }; /* V2: held notes make no new nodes per frame */ await wait(4000); Object.defineProperty(proto, 'createGain', own0); Object.defineProperty(P, 'cancelScheduledValues', own1); console.error = quiet;
            ok(`${lang} a sound that breaks leaves Play running, says so once and turns ♪ off`, Q.playing && Q.S.T < t - .05 && said === 1 && !Q.audio && snd.getAttribute('aria-pressed') === 'false', [Q.playing, said, !!Q.audio]); stop(); if (!Q.audio) snd.click(); for (let i = 0; i < 40 && Q.audio?.state !== 'running'; i++) await wait(50); }
          await start(); await hush('Q12 Next', () => Q.step(1));
          await start(); await hush('Q12 Back', () => Q.step(-1));
          await start(); await hush('Q12 a pick', () => Q.pick({ type: 'site', id: 'hadar' }));
          await start({ T: .0006 }); await hush('Q12 end of time', async () => { for (let i = 0; i < 400 && Q.S.T > 0; i++) await wait(20); setTimeout(stop, 1500); }); /* V2: Play rests 2 s at today, then loops; paused before that */
          let v = 480; const move = async ms => { for (const end = performance.now() + ms; performance.now() < end; v = v > 600 ? 480 : v + 1) { drag(v); await wait(30); } };
          stop(); Q.set({ T: 1.85, pick: null }); await settle(); let heard = false; const w0 = move(1500).then(() => { heard = true; }); ok(`${lang} Q12 dragging is heard`, await loud(1500)); await w0; await wait(450); ok(`${lang} Q12 hold still after a drag: silent`, heard && await peak(2500) < 1e-4 && Q.audio.queued === 0, Q.audio.queued);
          { const m = move(800); await m; const on = Q.audio.open; Q.pick({ type: 'sp', id: 'erectus' }); ok(`${lang} Q12 drag, then a pick: closed at once`, on && !Q.audio.open); await wait(450); ok(`${lang} Q12 drag, then a pick: silent`, await peak(1500) < 1e-4); Q.pick(null); }
          for (const b of ['next', 'prev']) { await move(800); const on = Q.audio.open; Q.step(b === 'next' ? 1 : -1); ok(`${lang} Q12 drag, then ${b}: closed at once`, on && !Q.audio.open); await wait(300); }
          drag(300); ok(`${lang} Q12 one jump on the rail is silent`, await peak(1200) < 1e-4);
          await start(); await hush('Q12 hidden tab', () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
          delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); await start(); ok(`${lang} heard again after the tab comes back`, await loud());
          // a page that stops running cannot leave a note sounding: the level falls by the audio clock
          { const on = await loud(), end = performance.now() + 700; while (performance.now() < end); ok(`${lang} Q12 a stuck page falls silent`, on && Q.audio.level() < 1e-4, Q.audio.level()); }
          await start({ main: 'brain', views: { brain: 'symphony' }, T: .05 }); ok(`${lang} symphony plays in its own view`, await loud() && Q.audio.kind === 'symphony', Q.audio.kind); await hush('Q11 symphony pause', stop);
          await start({ main: 'brain', views: { brain: 'symphony' }, T: 3.9 }); ok(`${lang} no sign of the mind yet: the symphony is silent`, await peak(1500) < 1e-4 && Q.playing, Q.S.T); stop();
          await start({ main: 'tree', views: { tree: 'harmony', brain: 'symphony' } }); ok(`${lang} harmony uses the held notes`, await loud() && Q.audio.kind === 'held', Q.audio.kind);
          Q.set({ main: 'brain', views: { brain: 'symphony' }, T: .05 }); await wait(300); ok(`${lang} the instrument follows the main view`, Q.audio.kind === 'symphony', Q.audio.kind); stop();
          await start(); await hush('♪ off', async () => { const a = Q.audio; snd.click(); ok(`${lang} ♪ off`, snd.getAttribute('aria-pressed') === 'false'); await wait(500); ok(`${lang} ♪ off level`, a.level() < 1e-4); snd.click(); stop(); });
          if (Q.audio) snd.click(); await wait(300); ok(`${lang} ♪ off again`, !Q.audio); reset(); } }
      // ---- V2 (S4, branch v2/sound): held notes, every view heard (round 2), the loop, the tree's time line. Time-based checks need a visible window.
      { const snd = $('#snd'), Tr = pane('tree'), E = Q.EPS, halt = () => { if (Q.playing) $('#play').click(); }, lvl = () => Q.audio?.level() ?? 0;
        const peakV = async ms => { let m = 0; for (const end = performance.now() + ms; performance.now() < end;) { m = Math.max(m, lvl()); await wait(15); } return m; };
        if (snd && !Q.audio) { snd.click(); for (let i = 0; i < 40 && Q.audio?.state !== 'running'; i++) await wait(50); }
        ok(`${lang} V2 ♪ on for the V2 checks`, Q.audio?.state === 'running', Q.audio?.state);
        // V2-Q6: in Harmony every string swings exactly while its level is above ε (150 ms allowed around each change); a species that ends is below ε within 0.3 s
        halt(); Q.set({ T: 2.2, pick: null, main: 'tree', hidden: [], views: { tree: 'harmony' } }); await settle(); Q.speed(4); $('#play').click();
        const log = []; for (const end = performance.now() + 6000; performance.now() < end;) { await raf(); log.push({ t: performance.now(), T: Q.S.T, lv: Q.levels(), amp: Q.strings(), loud: lvl(), kind: Q.audio?.kind }); }
        halt(); Q.speed(1);
        let bad = [], ends = 0, slow = [];
        for (const s of Q.D.species) { const on = (r, k) => r[k][s.id] > E, flips = log.filter((r, i) => i && on(r, 'lv') !== on(log[i - 1], 'lv')).map(r => r.t);
          // amp is the largest swing actually drawn in the frame, so a string caught at the still point of its swing reads 0: it swings if it moved within 100 ms
          const swings = r => log.some(q => Math.abs(q.t - r.t) <= 100 && q.amp[s.id] > E);
          for (const r of log) if (swings(r) !== on(r, 'lv') && !flips.some(c => Math.abs(c - r.t) <= 150)) bad.push(s.id);
          for (let i = 1; i < log.length; i++) if (log[i - 1].T >= s.end && log[i].T < s.end) { ends++; const q = log.slice(i).find(r => r.lv[s.id] < E); if (!q || q.t - log[i].t > 300) slow.push([s.id, q ? Math.round(q.t - log[i].t) : null]); } }
        ok(`${lang} V2-Q6 string swings ⇔ level > ε`, log.length > 60 && !bad.length, [log.length, [...new Set(bad)]]);
        ok(`${lang} V2-Q6 species ends: level < ε within 0.3 s`, ends >= 3 && !slow.length, [ends, slow]);
        ok(`${lang} V2-Q6 Harmony is heard with held notes`, log.some(r => r.loud > .003) && log.every(r => !r.kind || r.kind === 'held'), log.map(r => r.kind).filter(Boolean)[0]);
        // V2-Q7 (round 2): every pane and view plays while time moves, and is silent within 0.3 s of a stop
        for (const [main, views] of [['globe', {}], ['globe', { tree: 'harmony', brain: 'symphony' }], ...Q.panes.flatMap(p => p.def.views.map(v => [p.id, { [p.id]: v.id }])).filter(([m, v]) => !(m === 'tree' && v.tree === 'harmony') && !(m === 'brain' && v.brain === 'symphony'))]) {
          halt(); await wait(400); Q.set({ T: .05, pick: null, main, views }); await settle(); $('#play').click(); const pk = await peakV(1500), kind = Q.audio?.kind; halt(); await wait(300); const after = await peakV(400);
          ok(`${lang} V2-Q7 ${main} ${JSON.stringify(views)}: heard while time moves, held notes`, pk > .003 && kind === 'held', [pk, kind]);
          ok(`${lang} V2-Q7 ${main} ${JSON.stringify(views)}: silent within 0.3 s of a stop`, after < 1e-4 && !Q.audio.open, [after, Q.audio.open]); }
        // V2-Q8: Play reaching today rests 2 s, starts again at 7 million years and goes on until Pause
        halt(); Q.repeat(true); Q.set({ T: .0005, pick: null, main: 'tree', views: { tree: 'harmony' } }); await settle(); Q.speed(4); $('#play').click();
        for (let i = 0; i < 400 && Q.S.T > 0; i++) await wait(10); const t0 = performance.now(), atZero = Q.S.T === 0 && Q.playing; await wait(300); const quiet = !Q.audio.open && Q.S.T === 0;
        for (let i = 0; i < 400 && Q.S.T === 0; i++) await wait(10); const rest = performance.now() - t0, T1 = Q.S.T;
        ok(`${lang} V2-Q8 rests 2 s at today, silent`, atZero && quiet && rest > 1850 && rest < 2400, [atZero, quiet, Math.round(rest)]);
        ok(`${lang} V2-Q8 starts again at 7 M and plays on`, T1 > 6.5 && Q.playing, T1); await wait(400); ok(`${lang} V2-Q8 time moves after the restart`, Q.playing && Q.S.T < T1, Q.S.T);
        $('#play').click(); const Tp = Q.S.T; await wait(400); ok(`${lang} V2-Q8 Pause stops it`, !Q.playing && Q.S.T === Tp && !Q.resting); Q.speed(1); Q.repeat(false);
        // V2-Q9: drag the tree's time line from 7 M to 1 M: rail, year and all panes at 1 M ± 2 %; a short press still picks
        Q.set({ T: 1, pick: null, main: 'tree', hidden: [], views: { tree: 'woven' } }); await settle(); const year1 = [$('#year').textContent]; /* one label at 1 M: just under it rounds to the million form too (qa/final-rules.mjs) */ Q.set({ T: 7 }); await settle();
        const L = Tr.own.line, r = Tr.canvas.getBoundingClientRect(), ptr = (type, x) => Tr.canvas.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + Tr.canvas.clientHeight / 2, bubbles: true, pointerId: 7, pointerType: 'mouse', button: 0, isPrimary: true }));
        const toX = T => L.pad + (1 - Math.cbrt(T / 7)) * L.span;
        if (!L) failed.push(`${lang} V2-Q9 no time line in the woven view`); else {
          ptr('pointerdown', L.x); for (let i = 1; i <= 30; i++) { ptr('pointermove', L.x + (toX(1) - L.x) * i / 30); await wait(16); } ptr('pointerup', toX(1)); await settle();
          const railT = 7 * (1 - $('#time').value / 1000) ** 3;
          ok(`${lang} V2-Q9 drag the tree line to 1 M: time, rail, year, all panes`, Math.abs(Q.S.T - 1) <= .02 && Math.abs(railT - 1) <= .02 && year1.includes($('#year').textContent) && Q.panes.filter(p => shown(p.el)).every(p => Math.abs(p.drawnT - 1) <= .02), [Q.S.T, railT, $('#year').textContent, year1, Q.panes.map(p => p.drawnT)]);
          ok(`${lang} V2-Q9 a drag does not pick`, !Q.S.pick, Q.S.pick);
          const h = Tr.hits.find(x => x.pick.type === 'sp' && Math.abs(x.x - Tr.own.line.x) > 40 && Tr.nearest(x.x, x.y)?.pick.id === x.pick.id); if (h) { clickHit(Tr, h); await settle(); } ok(`${lang} V2-Q9 a short press still picks`, !!h && Q.S.pick?.id === h.pick.id, Q.S.pick);
          // dragging the tree's line moves time for the sound too: heard in the symphony, with the tree beside it
          Q.set({ T: .3, pick: null, main: 'brain', views: { brain: 'symphony', tree: 'woven' } }); await settle(); if (shown(Tr.el)) { const r2 = Tr.canvas.getBoundingClientRect(), L2 = Tr.own.line; let heard = 0;
          const p2 = (type, x) => Tr.canvas.dispatchEvent(new PointerEvent(type, { clientX: r2.left + x, clientY: r2.top + 10, bubbles: true, pointerId: 8, pointerType: 'mouse', button: 0, isPrimary: true }));
          if (L2) { p2('pointerdown', L2.x); for (let i = 1; i <= 60; i++) { p2('pointermove', L2.x + i * 1.5); await wait(25); heard = Math.max(heard, lvl()); } p2('pointerup', L2.x + 90); }
          ok(`${lang} V2-Q9 dragging the tree line is heard in the symphony`, !!L2 && heard > .003 && Q.S.T < .3, [heard, Q.S.T]); await wait(500); ok(`${lang} V2-Q9 still after the drag: silent`, await peakV(800) < 1e-4); } }
        halt(); if (Q.audio) snd.click(); await wait(300); reset(); await settle(); }
      // ==== R2 globe2 (branch r2/globe2): the globe turns with the slider, Next and Back; never by itself ====
      if (document.hidden) failed.push(`${lang} R2 window hidden: turning not measured`); else {
        const G = pane('globe'), own = G.own, wrapD = d => ((d + 540) % 360 + 360) % 360 - 180, EX = await import(new URL('src/final/explorer.js', location.href).href), cam = T => EX.camAt(own.ex, T), off = T => Math.abs(wrapD(cam(T)[0] - own.lon)) + Math.abs(cam(T)[1] - own.lat);
        reset(); await settle();
          { let v = 400; Q.set({ pick: null, T: 1.85 }); await settle(); own.lon = wrapD(cam(1.85)[0] + 100); own.held = -1e9; const d0 = off(1.85); for (let i = 0; i < 40; i++) { drag(v += 4); await wait(30); } await wait(1500);
            ok(`${lang} R2 dragging the rail turns the globe to the time's place`, d0 > 50 && off(Q.S.T) < 5, [d0, off(Q.S.T), Q.S.T]); }
          for (const b of ['next', 'prev']) { Q.set({ pick: null, T: 1.85 }); await settle(); own.lon = wrapD(cam(1.85)[0] + 100); own.held = -1e9; Q.step(b === 'next' ? 1 : -1); await wait(2000); ok(`${lang} R2 ${b} turns the globe to the time's place`, off(Q.S.T) < 2, [off(Q.S.T), Q.S.T]); }
        reset(); await settle(); }
      // ==== end R2 globe2 ====
      // ---- S8. Q13: the phone. Every control inside the screen and at least 24 px, in every view; two fingers zoom the globe.
      const finger = (p, type, id, x, y) => { const r = p.canvas.getBoundingClientRect(); p.canvas.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: id, pointerType: 'touch', button: 0, isPrimary: id === 11 })); };
      if (phone) for (const def of Q.panes) for (const v of def.def.views) { Q.set({ T: .05, pick: null, main: def.id, views: { [def.id]: v.id } }); await settle();
        const bad = $$('button,select,input,summary,a').filter(b => shown(b) && !b.closest('.klist') && !(b.closest('#card,.popts'))).filter(b => !sees(b)); ok(`${lang} Q13 ${def.id} ${v.id}: every control on screen`, !bad.length, bad.map(b => b.id || b.className));
        const small = $$('button,select,input,summary,a').filter(b => shown(b) && !b.disabled && !b.closest(".klist")).filter(b => b.offsetHeight < 24 || b.offsetWidth < 24); ok(`${lang} Q13 ${def.id} ${v.id}: every control at least 24 px`, !small.length, small.map(b => b.id || b.className));
        ok(`${lang} Q13 ${def.id} ${v.id}: main, rail, tabs, no sideways scroll`, sees($('.pane.main')) && sees($('#rail')) && sees($('#tabs')) && document.documentElement.scrollWidth <= document.documentElement.clientWidth); }
      reset(); Q.set({ T: 1.85 }); await settle(); own.z = 1;
      { const cx = G.canvas.clientWidth / 2, cy = G.canvas.clientHeight / 2, lon = own.lon; finger(G, 'pointerdown', 11, cx - 20, cy); finger(G, 'pointerdown', 12, cx + 20, cy);
        for (let d = 20; d <= 40; d += 4) { finger(G, 'pointermove', 11, cx - d, cy); finger(G, 'pointermove', 12, cx + d, cy); } const z = own.z; ok(`${lang} Q13 pinch out zooms the globe by the same factor`, Math.abs(z - 2) < .01, z); ok(`${lang} Q13 a pinch does not turn it`, Math.abs(own.lon - lon) < .01, own.lon - lon);
        for (let d = 40; d >= 20; d -= 4) { finger(G, 'pointermove', 11, cx - d, cy); finger(G, 'pointermove', 12, cx + d, cy); } ok(`${lang} Q13 pinch in zooms back`, Math.abs(own.z - 1) < .01, own.z);
        finger(G, 'pointerup', 12, cx + 20, cy); finger(G, 'pointermove', 11, cx - 60, cy); const one = own.lon; ok(`${lang} Q13 the finger that stays turns the globe, without a jump`, one !== lon && Math.abs(one - lon) < 20, one - lon);
        finger(G, 'pointerup', 11, cx - 60, cy); { own.held = -1e9; G.def.zoom(1, G); ok(`${lang} Q13 zooming holds the turn of Play`, performance.now() - own.held < 1000); }
        ok(`${lang} Q13 a pinch picks nothing`, Q.S.pick === null, Q.S.pick);
        finger(G, 'pointerdown', 11, cx, cy); finger(G, 'pointerdown', 12, cx + 40, cy); finger(G, 'pointercancel', 11, cx, cy); finger(G, 'pointercancel', 12, cx, cy); const z2 = own.z; finger(G, 'pointermove', 12, cx + 90, cy); ok(`${lang} Q13 a cancelled pinch is over`, own.z === z2);
        Q.set({ T: 1.85, pick: null }); await settle(); const h = G.hits.find(x => G.nearest(x.x, x.y)?.pick.id === x.pick.id); finger(G, 'pointerdown', 11, h.x, h.y); finger(G, 'pointerup', 11, h.x, h.y); ok(`${lang} Q13 a tap after a pinch still picks`, Q.S.pick?.id === h.pick.id, Q.S.pick); own.z = 1; }
      // Q14: whatever a canvas lets the pointer pick, its keyboard list picks; the globe turns and zooms by keys
      for (const T of [7, 1.85, .05, 0]) for (const def of Q.panes) for (const v of def.def.views) { Q.set({ T, pick: null, main: def.id, views: { [def.id]: v.id } }); await settle(); const p = pane(def.id), have = new Set([...p.el.querySelectorAll('.klist button')].map(b => b.dataset.k)), miss = [...new Set(p.hits.map(h => `${h.pick.type}:${h.pick.id}`))].filter(k => !have.has(k));
        ok(`${lang} Q14 ${def.id} ${v.id} at ${T}: the keyboard list has every target`, !miss.length, miss); }
      reset(); Q.set({ T: .05, views: { globe: 'steps' } }); await settle(); { const have = new Set([...G.el.querySelectorAll('.klist button')].map(b => b.dataset.k)), miss = G.hits.map(h => `${h.pick.type}:${h.pick.id}`).filter(k => !have.has(k)); ok(`${lang} Q14 route heads are in the list`, !miss.length && G.hits.some(h => h.pick.type === 'sp'), miss); }
      { const c = G.canvas, press = k => { c.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true })); }, at = () => [own.lon, own.lat, own.z]; ok(`${lang} Q14 the globe takes focus and has a name`, c.tabIndex === 0 && (c.focus(), document.activeElement === c) && !!c.getAttribute('aria-label') && c.getAttribute('aria-hidden') !== 'true');
        for (const [k, i, sign] of [['ArrowRight', 0, 1], ['ArrowLeft', 0, -1], ['ArrowUp', 1, 1], ['ArrowDown', 1, -1], ['+', 2, 1], ['-', 2, -1]]) { own.lon = 34; own.lat = 12; own.z = 1.2; const a = at(); press(k); const b = at(); ok(`${lang} Q14 ${k} on the globe`, (b[i] - a[i]) * sign > .05 && b.every((x, j) => j === i || x === a[j]), [a, b]); } own.lon = 34; own.lat = 12; own.z = 1;
        key('Digit2', '2'); await settle(); ok(`${lang} Q14 focus moves on when the globe is no longer main`, document.activeElement !== document.body && document.activeElement !== c && !c.hasAttribute('tabindex'), document.activeElement.className);
        for (const [code, k, id] of [['Digit3', '3', 'body'], ['Digit1', '1', 'globe']]) { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true })); await settle(); ok(`${lang} Q14 key ${k} works from where focus went`, Q.S.main === id, [Q.S.main, document.activeElement.className]); }
        Q.pick({ type: 'sp', id: 'sapiens' }); $('.pane.main .dots button').focus(); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); ok(`${lang} Q14 Escape clears the pick from a menu`, Q.S.pick === null);
        ok(`${lang} Q14 no hidden canvas takes focus`, $$('.pane canvas[aria-hidden]').every(x => !x.hasAttribute('tabindex'))); reset(); await settle(); }
      { const bad = $$('button,select,input,summary,a').filter(b => shown(b) && !b.disabled && !b.closest('.klist') && b.tabIndex < 0); ok(`${lang} Q14 every control is a tab stop`, !bad.length, bad.map(b => b.className)); ok(`${lang} Q14 every list has exactly one tab stop`, $$('.klist').filter(k => shown(k) && k.children.length).every(k => k.querySelectorAll('[tabindex="0"]').length === 1)); }
      // reduced motion: nothing draws again by itself, in any view, with or without a pick; a pick turns the globe at once
      ok(`${lang} Q14 the motion setting is known to the test handle`, !!Q.calm);
      // real frames, however slow the window is: a late resize report comes before, a loop that draws shows after
      const frames = async k => { while (k--) await Promise.race([new Promise(r => requestAnimationFrame(r)), wait(4000)]); await wait(30); };
      if (Q.calm) { Object.defineProperty(Q.calm, 'matches', { configurable: true, get: () => true }); const count = Q.panes.map(p => { const d = p.draw; p.n = 0; p.draw = f => { p.n++; return d(f); }; return () => { p.draw = d; }; });
        for (const def of Q.panes) for (const v of def.def.views) for (const pick of [null, { type: 'sp', id: 'sapiens' }]) { Q.set({ T: .05, pick, main: def.id, views: { [def.id]: v.id } }); await pics(); await frames(2); const n = Q.panes.map(p => p.n), l = ink(); await frames(2); await wait(150); ok(`${lang} Q14 ${def.id} ${v.id}${pick ? ' picked' : ''}: no automatic motion`, Q.panes.every((p, i) => p.n === n[i]) && ink() === l, Q.panes.map((p, i) => p.n - n[i])); }
        reset(); await settle(); Q.pick({ type: 'site', id: 'shangchen' }); Q.flush(); const l1 = own.lon; await wait(300); ok(`${lang} Q14 a pick turns the globe in one step`, Math.abs(l1 - Q.D.site('shangchen').place[0]) < 1 && own.lon === l1, [l1, own.lon]);
        ok(`${lang} Q14 nothing is animated by style`, document.getAnimations().length === 0); reset(); $('#play').click(); await wait(400); if (Q.playing) $('#play').click(); { const EX = await import(new URL('src/final/explorer.js', location.href).href), c = EX.camAt(own.ex, Q.S.T); Q.flush(); ok(`${lang} Q14 Play moves time, the globe is at the time's place without easing (R2)`, Q.S.T < 7 && Math.abs(((c[0] - own.lon + 540) % 360) - 180) < 1e-6 && Math.abs(c[1] - own.lat) < 1e-6, [c, own.lon, own.lat]); }
        count.forEach(f => f()); delete Q.calm.matches; reset(); await settle(); }
      // Play, and what pauses it
      $('#play').click(); await wait(700); ok(`${lang} play moves time`, Q.playing && Q.S.T < 7, Q.S.T);
      Q.pick({ type: 'site', id: 'hadar' }); ok(`${lang} a pick that moves time pauses`, !Q.playing);
      Q.pick(null); $('#play').click(); await wait(100); Q.pick({ type: 'region', id: 'broca' }); ok(`${lang} a region pick does not pause`, Q.playing); drag(500); ok(`${lang} the rail pauses`, !Q.playing);
      Q.pick(null); Q.set({ T: .0005 }); Q.speed(4); $('#play').click(); for (let i = 0; i < 40 && Q.S.T > 0; i++) await wait(100); ok(`${lang} v3 play reaches today and stops there (repeat off)`, !Q.playing && Q.S.T === 0 && !Q.resting, [Q.playing, Q.S.T]);
      Q.repeat(true); Q.set({ T: .0005 }); $('#play').click(); for (let i = 0; i < 40 && Q.S.T > 0; i++) await wait(100); ok(`${lang} with repeat on it rests at today (V2-Q8)`, Q.playing && Q.S.T === 0 && Q.resting, [Q.playing, Q.S.T]); if (Q.playing) $('#play').click(); Q.repeat(false); Q.speed(1);
      // real frames while time plays, all visible panes live (needs a visible window)
      if (document.hidden) failed.push('window hidden: frame time not measured'); else { Q.set({ T: 1, pick: null, main: 'globe' }); $('#play').click(); const gap = []; let a = performance.now(); for (const end = a + 2500; a < end;) { await new Promise(r => requestAnimationFrame(r)); const b = performance.now(); gap.push(b - a); a = b; } if (Q.playing) $('#play').click();
        gap.sort((x, y) => x - y); Q.frameP95 = gap[Math.floor(gap.length * .95)]; ok(`${lang} Q5 p95 frame under 33 ms while playing`, Q.frameP95 < 33, Q.frameP95); }
      // Back and Next through the fourteen
      reset(); await settle(); ok(`${lang} no Back at the start`, Q.step(-1) === false); let n = 0; while (n < 20 && Q.step(1)) { n++; await settle(); } ok(`${lang} 13 steps of Next`, n === 13 && Q.S.T === Q.D.moments[13].time, n);
      // every kind of pick gives a full card in this language, with no hole in it
      for (const [type, l] of [['sp', Q.D.species], ['site', Q.D.sites], ['out', Q.D.outputs], ['m', Q.D.moments], ['mix', Q.D.meetings], ['region', Q.D.regions]])
        for (const x of l) { Q.pick({ type, id: x.id }); Q.flush(); if (!$('#card h2')?.textContent.trim() || /undefined|NaN|null|\[object/.test($('#card').innerHTML + $('#year').textContent)) failed.push(`${lang} card ${type}:${x.id}`); else passed++; }
      Q.pick({ type: 'sp', id: 'naledi' }); Q.flush(); ok(`${lang} more opens the old page`, $('#card a.more')?.getAttribute('href') === 'index.html#sp-naledi');
    }
    // ==== V2 body/moments checks (branch v2/body; PLAN-v2 V2-Q10, V2-Q11). Replaces the old moment-card text checks. ====
    {
      const { toPos, toTime } = await import(new URL('src/final/time.js', location.href));
      const settle2 = async () => { await wait(10); await raf(); Q.flush(); };
      // V2-Q10: a cold load with Body closed stays under 3 MB and asks for none of the Body pane's own pictures; opening Body asks
      const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:1440px;height:900px;border:0'; fr.src = 'final.html?t=7&main=globe&hide=body'; document.body.append(fr);
      await new Promise(r => fr.onload = r); for (let i = 0; i < 100 && !fr.contentWindow.tabarFinal; i++) await wait(50);
      const F = fr.contentWindow, FQ = F.tabarFinal; for (let i = 0; i < 60 && (!FQ?.pictures || FQ.pictures.pending); i++) { await wait(100); FQ?.flush(); } await wait(300);
      const res = () => F.performance.getEntriesByType('resource'), own = r => /assets\/anatomy\/|three\.min\.js/.test(r.name) /* r2/anatomy: the Body pane's own files */;
      const bytes = res().reduce((n, r) => n + (r.encodedBodySize || r.transferSize || 0), F.performance.getEntriesByType('navigation')[0]?.encodedBodySize || 0);
      ok('V2-Q10 cold load with Body closed is at most 3 MB', bytes > 0 && bytes <= 3 * 1024 * 1024, Math.round(bytes / 1024) + ' KB');
      ok('V2-Q10 no Body pictures before Body opens', !res().some(own), res().filter(own).map(r => r.name).slice(0, 3));
      FQ.set({ main: 'body', hidden: [] }); for (let i = 0; i < 60; i++) { await wait(100); FQ.flush(); if (res().some(own) && !FQ.pictures.pending) break; }
      ok('V2-Q10 Body pictures come once Body opens', res().some(own)); fr.remove();
      // V2-Q11: every moment's object is on the card; at most two lines of moment text on screen (no flight since r2/brain, see V2-R1)
      const lines = el => { const r = el.getBoundingClientRect(); if (!r.height) return 0; const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; return Math.round(r.height / lh); };
      const mtext = () => $$('#card h2, #card .meta > span').filter(el => shown(el) && el.textContent.trim()).reduce((n, el) => n + lines(el), 0);
      for (const lang of ['fa', 'en']) {
        if (document.documentElement.lang !== lang) { $('#lang [aria-pressed=false]').click(); await settle2(); }
        reset(); await settle2();
        for (const [i, m] of Q.D.moments.entries()) {
          if (i) { Q.step(1); await settle2(); } else { Q.set({ T: m.time }); await settle2(); }
          const pic = $('#card img.mobj'); ok(`V2 ${lang} ${m.id}: its object is on the card`, !!pic && pic.getAttribute('src') === `assets/moments-line/${m.id}.svg`, pic?.getAttribute('src'));
          const text = mtext(), para = (m.sentence[lang] || '').slice(0, 30);
          const shownPara = $$('#card p, #card li').filter(el => shown(el) && !el.closest('details:not([open])')).some(el => para && el.textContent.includes(para));
          if (!phone) ok(`V2-Q11 ${lang} ${m.id}: at most two lines of moment text`, text <= 2 && !shownPara, [text, shownPara]);
        }
        // "more" opens the paragraph; a picked moment shows the same two lines
        $('#card .mmore summary')?.click(); await settle2(); ok(`V2 ${lang} more opens the paragraph`, $('#card .mmore')?.open && $$('#card .mmore p').some(shown));
        const mm = Q.D.moments[4]; Q.pick({ type: 'm', id: mm.id }); await settle2();
        ok(`V2 ${lang} picked moment: object and at most two lines`, $('#card img.mobj')?.dataset.moment === mm.id && mtext() <= 2);
        Q.pick(null);
      }
      // reduced motion: the object is simply on the card
      const MQ = MediaQueryList.prototype, was = Object.getOwnPropertyDescriptor(MQ, 'matches');
      Object.defineProperty(MQ, 'matches', { configurable: true, get() { return /reduce/.test(this.media) || was.get.call(this); } });
      try { reset(); await settle2(); Q.step(1); await settle2();
        ok('V2 reduced motion: the object is on the card', $('#card img.mobj')?.dataset.moment === Q.D.moments[1].id && getComputedStyle($('#card img.mobj')).opacity === '1'); }
      finally { Object.defineProperty(MQ, 'matches', was); }
      reset(); await settle2();
    }
    // ==== end V2 body/moments checks ====
    // ==== r2/brain (PLAN-v2 Round 2, items 4 and 5): V2-R1 card without "our line" and without flight, V2-R2 the side brain
    // pane has no text but the volume, V2-R3 its objects appear in time order ====
    for (const lang of ['fa', 'en']) {
      if (document.documentElement.lang !== lang) { $('#lang [aria-pressed=false]').click(); await settle(); }
      const { toTime } = await import(new URL('src/final/time.js', location.href));
      const latin = x => x.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g, '');
      // V2-R1: every moment on the card: object and title, the rest behind "why", no "our line" numbers, nothing flies
      reset(); await settle(); let flew = 0; const spot = new MutationObserver(() => { if ($('.mfly')) flew++; }); spot.observe(document.body, { childList: true });
      for (const [i, m] of Q.D.moments.entries()) { if (i) { Q.step(1); } else Q.set({ T: m.time }); await settle(); await wait(60);
        const c = $('#card'), word = lang === 'fa' ? 'تبار ما' : 'Our line', outer = [...c.children].filter(el => !el.matches('details.mmore')).map(el => el.textContent).join(' '); // the moment's own text behind "why" may say "our line"
        ok(`V2-R1 ${lang} ${m.id}: no "${word}" line and no blended note`, !c.querySelector('[data-n]') && !outer.includes(word) && !/درون‌یابی|Blended between/.test(outer), outer.slice(0, 120));
        ok(`V2-R1 ${lang} ${m.id}: object, title, "why" behind a fold`, c.querySelector('img.mobj')?.dataset.moment === m.id && !!c.querySelector('h2')?.textContent.trim() && !!c.querySelector('details.mmore summary')); }
      Q.pick({ type: 'm', id: Q.D.moments[5].id }); await settle(); await wait(400); spot.disconnect();
      ok(`V2-R1 ${lang} no object flies to the rail (Next, pick)`, !flew && !$('.mfly'), flew);
      { const rail = await import(new URL('src/final/rail.js', location.href)), css = [...document.styleSheets].some(x => { try { return [...x.cssRules].some(r => /mfly/.test(r.selectorText || '')); } catch (e) { return false; } });
        ok(`V2-R1 ${lang} no flight code left (rail marks, CSS)`, !('railMark' in rail) && !css, ['railMark' in rail, css]); }
      // V2-R2 and V2-R3 need the brain as a side pane (not on a phone, where only the main pane is shown)
      reset(); await settle(); const Br = pane('brain');
      if (!shown(Br.el)) { ok(`V2-R2 ${lang} phone: brain side pane not shown`, phone); continue; }
      const g = Br.canvas.getContext('2d'), said = [], wrap = k => { const f = g[k]; g[k] = function (t, ...a) { said.push(String(t)); return f.call(this, t, ...a); }; return () => { g[k] = f; }; };
      const heard = async S => { said.length = 0; const un = [wrap('fillText'), wrap('strokeText')]; try { Q.set(S); await settle(); await pics(); Q.set({ T: Q.S.T }); Q.flush(); } finally { un.forEach(f => f()); } return [...new Set(said)]; };
      const pics = async () => { for (let i = 0; i < 60 && Q.pictures?.pending; i++) { await wait(50); Q.flush(); } };
      for (const [T, pick] of [[7, null], [1.85, null], [.3, null], [0, null], [.04, { type: 'sp', id: 'neanderthals' }], [1.85, { type: 'site', id: 'olduvai-gorge' }]]) {
        Q.set({ pick: null }); if (pick) Q.pick(pick); const words = await heard(pick ? { main: 'globe' } : { T, main: 'globe' });
        const want = Br.drawnFocus.shown.map(q => q.cc ? Math.round(q.cc / 10) * 10 : null).filter(Boolean), nums = words.map(w => latin(w).match(/^(\d+) (سی‌سی|cc)$/));
        ok(`V2-R2 ${lang} T ${Q.S.T}${pick ? ' ' + pick.id : ''}: side brain says only its volume`, words.length > 0 && nums.every(Boolean), words);
        ok(`V2-R2 ${lang} T ${Q.S.T}${pick ? ' ' + pick.id : ''}: the volume is the brain's`, want.every(v => nums.some(n => n && +n[1] === v)), [want, words]);
        ok(`V2-R2 ${lang} T ${Q.S.T}: schematic, no text layer`, Br.own.last?.schematic === true && !Br.el.querySelector('.pdeco')?.textContent.trim(), Br.own.last); }
      Q.pick(null); await heard({ T: .3 }); ok(`V2-R2 ${lang} Q8 side: 1,290 cc`, Math.round(Br.own.last.cc / 10) * 10 === 1290, Br.own.last.cc);
      await heard({ T: 7 }); ok(`V2-R2 ${lang} Q9 side: 360 cc, no lobe lit`, Math.round(Br.own.last.cc) === 360 && !Br.own.last.lit.length, Br.own.last);
      await heard({ T: 0 }); ok(`V2-R2 ${lang} today: lobes lit with evidence`, Br.own.last.lit.length >= 3, Br.own.last.lit);
      // v3 (Al): the side pane keeps only the newest object reached by now; each new one replaces the one before
      { const timeOf = id => Q.D.tools.some(t => t.id === id) ? Q.D.out(Q.D.tools.find(t => t.id === id).out).time : Q.D.moment(id).time, bad = [];
        for (let k = 0; k <= 160; k++) { const T = toTime(k / 160); Q.set({ T }); Q.flush(); const now = (Br.own.last?.objects || []).map(o => o.id);
          if (now.length > 1) bad.push(['more than one', T, now]); if (now.some(id => timeOf(id) < T - 1e-9)) bad.push(['early', T, now]); }
        const all = Br.own.last?.objects || []; ok(`v3 ${lang} the side brain shows at most one object, never early`, !bad.length, bad.slice(0, 2));
        ok(`v3 ${lang} today: one object, the newest`, all.length === 1, all.map(o => o.id));
        ok(`V2-R3 ${lang} object at the bottom, inside the pane`, all.every(o => o.y > Br.canvas.clientHeight * .7 && o.x >= 0 && o.x <= Br.canvas.clientWidth), all);
        Q.set({ T: 1 }); Q.flush();
        await pics(); ok(`v3 ${lang} moment objects are the line pictograms`, performance.getEntriesByType('resource').some(r => /assets\/moments-line\/fire\.svg/.test(r.name)) && !Q.pictures.failed.length, Q.pictures.failed); }
      // as the main pane the brain keeps its words: names, regions, outputs
      Q.set({ main: 'brain', T: 0 }); await settle(); ok(`V2-R2 ${lang} main brain keeps its richer view`, !Br.own.last?.schematic && Br.own.last?.lit.length === 4, Br.own.last);
      reset(); await settle();
    }
    // ==== end r2/brain ====
    // ==== PR 9 review, round 2: the card's "more", the idle globe, icon long press, image credits (its flight check went with the flight, r2/brain) ====
    for (const lang of ['fa', 'en']) {
      if (document.documentElement.lang !== lang) { $('#lang [aria-pressed=false]').click(); await settle(); }
      const G = pane('globe');
      // Play changes who is alive but not the moment: an open "more" stays open and keeps focus
      { let pair = null; for (const s of Q.D.species) { if (!(s.end > 0)) continue; Q.set({ T: s.end * 1.004 }); await settle(); const a = [$('#card img.mobj')?.dataset.moment, $('#card .sps')?.textContent];
          Q.set({ T: s.end * .996 }); await settle(); const b = [$('#card img.mobj')?.dataset.moment, $('#card .sps')?.textContent]; if (a[0] && a[0] === b[0] && a[1] !== b[1]) { pair = [s.end * 1.004, s.end * .996]; break; } }
        ok(`${lang} a moment where the living species change`, !!pair);
        if (pair) { Q.set({ T: pair[0] }); await settle(); const d = $('#card .mmore'); d.open = true; d.querySelector('summary').focus(); Q.set({ T: pair[1] }); await settle();
          ok(`${lang} "more" stays open while the living species change`, $('#card .mmore') === d && d.open, [$('#card .mmore') === d, d.open]);
          ok(`${lang} focus stays on "more"`, document.activeElement === d.querySelector('summary'), document.activeElement?.outerHTML.slice(0, 60)); d.open = false; } }
      // a side globe does not turn by itself; the Explorer reads the page colours once, not every frame
      reset(); Q.set({ T: 1.85, main: 'tree', views: { tree: 'woven' } }); await settle(); G.own.held = -1e9; for (let i = 0; i < 200 && G.own.goal; i++) await wait(40); /* R2: first the turn to the new time ends */
      { const l0 = G.own.lon, more = G.step(1 / 60, { n: Q.frameNo, T: Q.S.T, t: performance.now() / 1000, S: Q.S, D: Q.D, focus: { line: true, species: [], shown: [] }, playing: false, still: false });
        ok(`${lang} a paused side globe: no spin, no frames asked`, !more && G.own.lon === l0, [more, G.own.lon - l0]); }
      reset(); await settle();
      { const gcs = window.getComputedStyle; let n = 0; window.getComputedStyle = function (el, ...a) { if (el === document.documentElement) n++; return gcs.call(this, el, ...a); };
        try { for (let i = 0; i < 10; i++) { G.own.held = -1e9; Q.flush(); } } finally { window.getComputedStyle = gcs; } ok(`${lang} the Explorer reads the page colours once, not every frame`, n === 0, n); }
      // icon buttons: a slow mouse click presses; a long press shows the name, and one that slides off does not eat the next Enter
      Q.set({ views: { globe: 'steps' } }); await settle();
      { const b = () => G.el.querySelector('[data-opt="range"]'), on = () => b().getAttribute('aria-pressed'), pe = (t, type) => b().dispatchEvent(new PointerEvent(t, { pointerId: 41, pointerType: type, isPrimary: true, bubbles: true, button: 0 }));
        let a = on(); pe('pointerdown', 'mouse'); await wait(520); pe('pointerup', 'mouse'); b().click(); await settle(); ok(`${lang} a slow mouse click still presses`, on() !== a, [a, on()]); if (on() !== a) { b().click(); await settle(); }
        a = on(); pe('pointerdown', 'touch'); await wait(520); pe('pointerup', 'touch'); b().click(); await settle(); ok(`${lang} a long press shows the name and does not press`, on() === a && b().classList.contains('show'), [a, on()]);
        await wait(20); b().click(); await settle(); ok(`${lang} the next tap after a long press presses`, on() !== a, [a, on()]); if (on() !== a) { b().click(); await settle(); }
        a = on(); pe('pointerdown', 'touch'); await wait(520); pe('pointercancel', 'touch'); b().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true })); b().click(); await settle();
        ok(`${lang} a long press that slides off does not eat the next Enter`, on() !== a, [a, on()]); if (on() !== a) { b().click(); await settle(); }
        ok(`${lang} keyboard focus shows an icon's name`, [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => /\.ib:focus-visible::after/.test(r.selectorText || '')); } catch (e) { return false; } })); }
      // image credits: a quiet link in the top bar opens every source, licence and change
      { sheet(); const c = $('#credits'); ok(`${lang} image credits link in the top bar (phone: in the options sheet, S2)`, !!c && shown(c) && sees(c) && !!c.closest(phone ? '#sheet' : '#top'));
        ok(`${lang} the credits link is quiet`, !!c && parseFloat(getComputedStyle(c).fontSize) <= 12.5, c && getComputedStyle(c).fontSize);
        if (c) { c.focus(); c.click(); await settle(); const d = $('#creditsBox'), text = d?.textContent || '';
          ok(`${lang} image credits open`, !!d && d.open && shown(d) && sees(d.querySelector('div') || d));
          ok(`${lang} credits name every source and licence`, ['MakeHuman', 'CC0', 'BodyParts3D', 'DBCLS', 'CC BY 4.0', 'CC BY-NC'].every(w => text.includes(w)), text.slice(0, 200));
          ok(`${lang} credits link the BodyParts3D licence`, !!d?.querySelector('a[href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html"]'));
          ok(`${lang} credits name the podcast the idea came from`, /Safarianpour|صفاریان‌پور/.test(text) && /Vahdati Nasab|وحدتی‌نسب/.test(text), d?.querySelector('[data-idea]')?.textContent);
          ok(`${lang} credits link the repository`, !!d?.querySelector('a[href="https://github.com/silent-siren007/tabar"]'));
          ok(`${lang} credits say what was changed`, !!d?.querySelector('[data-change]')?.textContent.trim());
          d?.querySelector('[data-act="close"]')?.click(); await settle(); ok(`${lang} credits close, focus back on the link`, !!d && !d.open && document.activeElement === c, document.activeElement?.id); } }
      reset(); await settle();
    }
    // ==== V2 R2 anatomy body (branch r2/anatomy; PLAN-v2 "Round 2 corrections", body): V2-B1..B4, side pane ====
    {
      const Bo = pane('body'), rafB = () => Promise.race([new Promise(r => requestAnimationFrame(r)), wait(250)]);
      const ready = async () => { for (let i = 0; i < 400 && (!Bo.own.last?.ready || Q.pictures.pending); i++) { await wait(50); Q.flush(); } await rafB(); Q.flush(); };
      const { engine, lineParams } = await import(new URL('src/final/anatomy.js', location.href));
      if (document.documentElement.lang !== 'en') { $('#lang [aria-pressed=false]').click(); await settle(); }
      reset(); Q.set({ T: 0, main: 'body' }); await ready(); const E = engine();
      ok('V2-B0 the anatomy model is ready', E.ready && !E.failed && !!Bo.own.last?.ready, String(E.failed));
      const opts = () => [...Bo.el.querySelectorAll('.popts [data-opt]')];
      // V2-B1: walking only. No stand/walk/run pill or turn buttons; it walks by itself; asked for no motion, it stands still.
      ok('V2-B1 no stand/walk/run pill', !Bo.el.querySelector('.pill, #gait') && !opts().some(b => /stand|walk|run|left|right/i.test(b.dataset.opt + ' ' + b.getAttribute('aria-label'))), opts().map(b => b.dataset.opt));
      { const p0 = Bo.own.ph; for (let i = 0; i < 8; i++) { Q.flush(); await wait(16); } ok('V2-B1 it walks by itself', Bo.own.last.walk && Bo.own.ph > p0 + .02, [p0, Bo.own.ph]); }
      { const MQ = MediaQueryList.prototype, was = Object.getOwnPropertyDescriptor(MQ, 'matches');
        Object.defineProperty(MQ, 'matches', { configurable: true, get() { return /reduce/.test(this.media) || was.get.call(this); } });
        try { Q.flush(); await rafB(); const p0 = Bo.own.ph; for (let i = 0; i < 6; i++) { await rafB(); Q.flush(); } ok('V2-B1 reduced motion: it stands still', !Bo.own.last.walk && Bo.own.ph === p0, [Bo.own.last.walk, p0, Bo.own.ph]); }
        finally { Object.defineProperty(MQ, 'matches', was); } Q.flush(); }
      // V2-B2: one option only, «Skin», an icon toggle like the globe's; off by default (muscle and bone)
      { const all = () => [...Bo.el.querySelectorAll('.popts [data-opt]')], hb = () => all().find(x => x.dataset.opt === 'head'), wb = () => all().find(x => x.dataset.opt === 'whole');
        ok('v3 body options: whole body, head, skin', all().map(x => x.dataset.opt).join() === 'whole,head,skin', all().map(x => x.dataset.opt));
        ok('v3 whole body by default', wb()?.getAttribute('aria-pressed') === 'true' && hb()?.getAttribute('aria-pressed') === 'false' && !Bo.own.last.head);
        hb()?.click(); await rafB(); Q.flush(); ok('v3 head only: pressed, the camera on the head', hb()?.getAttribute('aria-pressed') === 'true' && wb()?.getAttribute('aria-pressed') === 'false' && Bo.own.last.head === true);
        wb()?.click(); await rafB(); Q.flush(); ok('v3 whole body again', wb()?.getAttribute('aria-pressed') === 'true' && !Bo.own.last.head);
        const opts = () => all().filter(x => x.dataset.opt === 'skin'), b = opts(); ok('V2-B2 one skin toggle', b.length === 1 && b[0].classList.contains('ib') && !!b[0].querySelector('svg'), b.map(x => x.dataset.opt));
        ok('V2-B2 skin is off by default: muscle and bone', b[0]?.getAttribute('aria-pressed') === 'false' && ['muscle', 'bone'].every(l => Bo.own.last.layers?.includes(l)) && !Bo.own.last.layers?.includes('skin'), Bo.own.last.layers);
        b[0]?.click(); await ready(); await rafB(); Q.flush();
        ok('V2-B2 skin on: skin only', opts()[0]?.getAttribute('aria-pressed') === 'true' && Bo.own.last.layers?.includes('skin') && !Bo.own.last.layers?.includes('muscle') && !Bo.own.last.layers?.includes('bone'), Bo.own.last.layers);
        ok('V2-B2 the name is «Skin»', opts()[0]?.getAttribute('aria-label') === 'Skin', opts()[0]?.getAttribute('aria-label'));
        opts()[0]?.click(); await rafB(); Q.flush(); ok('V2-B2 skin off again', opts()[0]?.getAttribute('aria-pressed') === 'false' && Bo.own.last.layers?.includes('muscle'), Bo.own.last.layers); }
      // V2-B3: with skin on, no near-black pixels inside the skin's silhouette in a probe picture that draws every pixel
      // whose surface faces the camera white and every pixel where the inside of the skin shows black (the torn patches at
      // groin, arms and knees were the skin's inside). A whole step, three sides, today and 3.2 million years. The same
      // check must see the patches when the skin is drawn from both sides as before, or it proves nothing.
      if (E.layers.skin) {
        const probe = side => { E.setSkinSide(side); let inside = 0, dark = 0;
          for (const T of [0, 3.2]) for (const yaw of [-.62, .5, 2.8]) for (const ph of [0, .125, .25, .375, .5, .625, .75, .875]) {
            E.render({ w: 360, h: 640, ratio: 1, p: lineParams(Q.D.sp, T), ph, walk: true, skin: true, yaw, pit: .06, disc: false, eyes: false, probe: true });
            const { b } = E.pixels(); for (let i = 0; i < b.length; i += 4) if (b[i + 3] === 255) { inside++; if (Math.max(b[i], b[i + 1], b[i + 2]) < 24) dark++; } }
          return { inside, dark }; };
        const good = probe(undefined), bad = probe('double'); E.setSkinSide(undefined); Q.flush(); // undefined: the side the page ships
        ok('V2-B3 the check sees the old torn patches', bad.dark > 50, bad);
        ok('V2-B3 skin: no near-black pixels inside its silhouette', good.inside > 100000 && good.dark === 0, good);
      } else ok('V2-B3 skin loaded', false);
      // V2-B4: five fingers on each hand: five digits in the bones (thumb two phalanges, the others three, no part twice)
      { const M = E.meta, names = M.parts.map(q => q[0]);
        for (const side of ['left', 'right']) {
          const by = {}; for (const [n, layer] of M.parts) { const m = n.match(new RegExp(`^(proximal|middle|distal) phalanx of ${side} (thumb|index finger|middle finger|ring finger|little finger)$`, 'i')); if (m && layer === 'bone') (by[m[2]] = by[m[2]] || []).push(m[1]); }
          const all = names.filter(n => new RegExp(`phalanx of ${side} (?!.*toe)`, 'i').test(n)), meta = names.filter(n => new RegExp(`^${side} \\w+ metacarpal bone$`, 'i').test(n));
          ok(`V2-B4 ${side} hand: five digits`, Object.keys(by).length === 5 && by.thumb?.length === 2 && ['index finger', 'middle finger', 'ring finger', 'little finger'].every(d => by[d]?.length === 3), by);
          ok(`V2-B4 ${side} hand: 14 phalanges and 5 metacarpals, none twice`, all.length === 14 && new Set(all).size === 14 && meta.length === 5 && new Set(meta).size === 5, [all.length, meta.length]); } }
      // The side pane: the same live model, no options, a lower resolution and a few pictures a second, the one renderer
      if (!phone) { Q.set({ main: 'globe', hidden: [] }); await ready(); const n0 = E.renders, t0 = performance.now(); for (let i = 0; i < 60; i++) { Q.flush(); await wait(16); } /* 60 drawn frames, whatever the browser's own frame rate */ const fps = (E.renders - n0) / ((performance.now() - t0) / 1000);
        ok('V2-B5 side pane: the live model, no options', Bo.own.last?.ready && !opts().some(shown) && !!Bo.own.snap, Bo.own.last);
        ok('V2-B5 side pane: at most one CSS pixel per pixel', Bo.own.snap && Bo.own.snap.width <= Math.ceil(Bo.canvas.clientWidth) + 1, [Bo.own.snap?.width, Bo.canvas.clientWidth]);
        ok('V2-B5 side pane: a few pictures a second', fps > 2 && fps <= 15, Math.round(fps)); }
      { ok('V2-B5 one WebGL renderer for the page', engine() === E && !document.contains(E.canvas) && $$('canvas').every(c => c.getContext('2d') !== null), $$('canvas').length); } // a canvas with a WebGL context returns null for '2d'
      reset(); await settle();
    }
    // ==== end V2 R2 anatomy body ====
  } catch (e) { errors.push('smoke threw: ' + e.stack); }
  reset(); removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); console.error = ce;
  return { ok: !failed.length && !errors.length, passed, failed: failed.slice(0, 80), errors: errors.slice(0, 20), p95: Q.p95, frameP95: Q.frameP95 };
})();
