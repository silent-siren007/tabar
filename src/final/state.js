// The one shared state {T, pick, main, hidden, views}, and its text form. The text form is a query string, the same
// in the link and on the device, so old #sp-… links stay free. No DOM here, so it can be tested alone.
import { TMAX, clampT } from './time.js';

export const KEY = 'tabar-final';
const OWN = ['t', 'main', 'pick', 'hide', 'v'];
export const fresh = () => ({ T: TMAX, pick: null, main: 'globe', hidden: [], views: {} });
export const hasState = search => { const q = new URLSearchParams(search); return OWN.some(k => q.has(k)); };

// spec: { panes: [{ id, views: [{ id }] }], known: pick => boolean, timeOf?: pick => T }. Anything unknown falls back, never throws.
export function parse(text, spec) {
  const q = new URLSearchParams(text), S = fresh(), ids = spec.panes.map(p => p.id);
  const T = q.get('t'); if (T && Number.isFinite(+T)) S.T = clampT(+T);
  if (ids.includes(q.get('main'))) S.main = q.get('main');
  const m = /^([a-z]+):(.+)$/.exec(q.get('pick') || ''); if (m && spec.known({ type: m[1], id: m[2] })) S.pick = { type: m[1], id: m[2] };
  if (S.pick && !T && spec.timeOf) S.T = spec.timeOf(S.pick);
  const hide = (q.get('hide') || '').split(','); S.hidden = ids.filter(id => hide.includes(id) && id !== S.main);
  for (const x of (q.get('v') || '').split(',')) { const [id, v] = x.split('.'), p = spec.panes.find(p => p.id === id); if (p && p.views.some(w => w.id === v)) S.views[id] = v; }
  return S;
}

// Time and main are always written, so a link never mixes with what the reader's own device remembers.
export function write(S, keep = '') {
  const q = new URLSearchParams(keep); OWN.forEach(k => q.delete(k));
  q.set('t', String(+S.T.toFixed(6))); q.set('main', S.main);
  if (S.pick) q.set('pick', `${S.pick.type}:${S.pick.id}`);
  if (S.hidden.length) q.set('hide', S.hidden.join(','));
  const v = Object.entries(S.views).map(([a, b]) => `${a}.${b}`); if (v.length) q.set('v', v.join(','));
  return q.toString().replace(/%3A/g, ':').replace(/%2C/g, ',');
}

// Make one pane main. The old main becomes a side pane, and the new one is never left in the hidden list.
export function makeMain(S, id) { S.main = id; S.hidden = S.hidden.filter(x => x !== id); }
