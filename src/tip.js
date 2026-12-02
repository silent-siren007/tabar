// One small tooltip for the whole app. Anything with data-tip shows it on hover or focus;
// data-refs adds the sources behind a number, loaded the first time they are asked for.
import { esc, num } from './i18n.js';

let el = null, refsP = null, shownFor = null;
const loadRefs = () => refsP || (refsP = fetch('content/refs.json').then(r => r.json()));

function place(x, y, below) {
  el.hidden = false; const w = el.offsetWidth, h = el.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)), top = y - h - 12 < 8 || below ? Math.min(innerHeight - h - 8, y + 16) : y - h - 12;
  el.style.left = left + 'px'; el.style.top = top + 'px';
}
function showFor(node) {
  shownFor = node; const r = node.getBoundingClientRect(), keys = (node.dataset.refs || '').split(',').filter(Boolean);
  el.innerHTML = `<p>${esc(node.dataset.tip)}</p>`; place(r.left + r.width / 2, r.top);
  if (keys.length) loadRefs().then(R => { if (shownFor !== node) return;
    el.innerHTML += `<ol>${keys.slice(0, 2).map(k => `<li>${esc(R[k] || k)}</li>`).join('')}</ol>${keys.length > 2 ? `<p class="more">+${num(keys.length - 2)}</p>` : ''}`; place(r.left + r.width / 2, r.top); }).catch(() => {});
}
export const tip = {
  init() {
    el = document.createElement('div'); el.id = 'tip'; el.hidden = true; el.setAttribute('role', 'tooltip'); document.body.append(el);
    const over = e => { const n = e.target.closest && e.target.closest('[data-tip]'); if (n && n !== shownFor) showFor(n); };
    const out = e => { const n = e.target.closest && e.target.closest('[data-tip]'); if (n && n === shownFor && !n.contains(e.relatedTarget)) tip.hide(); };
    document.addEventListener('pointerover', over); document.addEventListener('pointerout', out);
    document.addEventListener('focusin', over); document.addEventListener('focusout', out);
    document.addEventListener('pointermove', () => { if (shownFor && !shownFor.isConnected) tip.hide(); });
    addEventListener('hashchange', () => tip.hide());
  },
  at(html, x, y) { shownFor = null; el.innerHTML = html; place(x, y); },
  hide() { shownFor = null; if (el) el.hidden = true; }
};
