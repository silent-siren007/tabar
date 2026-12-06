// Visit and click counts with GoatCounter (https://tabar.goatcounter.com): no cookies, no script from another site, no
// personal data; each count is one image request. Nothing is sent from a local copy, from an automated browser (the QA
// runs), or once someone opens the site with ?nocount (remembered on that browser; ?count turns it back on).
const END = 'https://tabar.goatcounter.com/count';
const q = new URLSearchParams(location.search);
try { if (q.has('nocount')) localStorage.setItem('skipgc', 't'); if (q.has('count')) localStorage.removeItem('skipgc'); } catch {}
const off = (() => {
  if (!/(^|\.)github\.io$/.test(location.hostname) || navigator.webdriver) return true;
  try { return localStorage.getItem('skipgc') === 't'; } catch { return false; }
})();
const send = params => {
  if (off) return;
  const u = new URLSearchParams({ ...params, s: `${screen.width},${screen.height},${devicePixelRatio || 1}`, rnd: Math.random().toString(36).slice(2) });
  new Image().src = `${END}?${u}`;
};
// one page view: the page's own path, the site that sent the visitor, and a source tag if the link had ?s=x
const page = location.pathname.replace(/\/index\.html$/, '/') + (q.get('s') ? `?s=${q.get('s')}` : '');
send({ p: page, t: document.title, r: document.referrer });

// clicks: a short, stable name for each control; repeats inside one visit are counted once
const seen = new Set();
export function count(name) { if (!name || seen.has(name)) return; seen.add(name); send({ p: name, t: name, e: 'true' }); }
const NAME = [
  ['#play', () => 'play'], ['#speed', () => 'speed'], ['#rep', () => 'repeat'], ['#snd', () => 'sound'],
  ['#lang [data-lang]', b => `lang-${b.dataset.lang}`], ['#credits', () => 'credits'], ['#menu', () => 'options'],
  ['#tabs [data-main]', b => `pane-${b.dataset.main}`], ['#tray [data-show]', b => `show-${b.dataset.show}`],
  ['.pname', b => `pane-${b.closest('[id^="pane-"]')?.id.slice(5)}`], ['.px', b => `hide-${b.closest('[id^="pane-"]')?.id.slice(5)}`],
  ['.chev', b => `mode-${b.closest('[id^="pane-"]')?.id.slice(5)}`], ['.dots [data-v]', b => `view-${b.closest('[id^="pane-"]')?.id.slice(5)}-${b.dataset.v}`],
  ['.popts [data-opt]', b => `option-${b.dataset.opt}`], ['#card', () => 'card'],
  ['a[href*="github.com/silent-siren007/tabar"]', () => 'github'], ['#track,input[type=range]', () => 'scrub']
];
addEventListener('pointerdown', e => { for (const [sel, name] of NAME) { const b = e.target.closest?.(sel); if (b) { count(name(b)); return; } } }, true);
