// Small canvas helpers shared by the panes. No state here.
import { toPos } from './time.js';
import { L, fmtT, sep } from '../i18n.js';

export const INK = '#ece6da', MUT = '#9a928c', LINE = '#2e2a31', TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, f) => a + (b - a) * f;
export const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
export const rtl = () => document.documentElement.dir === 'rtl';
export const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = c; g.fill(); };
export const ring = (g, x, y, r, c, w = 2) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
export function glow(g, x, y, r, c, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
// o: z size, w weight, a align, c colour, o outline, max: keep a centred text inside this width
export function text(g, s, x, y, o = {}) {
  g.font = `${o.w || 400} ${o.z || 12}px Vazirmatn,system-ui,sans-serif`; g.textAlign = o.a || 'center'; g.direction = rtl() ? 'rtl' : 'ltr';
  if (o.max) { const m = g.measureText(s).width / 2 + 5; if (m * 2 < o.max) x = clamp(x, m, o.max - m); }
  if (o.o) { g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#0b0a0ccc'; g.strokeText(s, x, y); }
  g.fillStyle = o.c || MUT; g.fillText(s, x, y);
}
// How far time has moved on since T0, in rail lengths.
export const since = (T, T0) => toPos(T) - toPos(T0);
export const meetName = m => `${L(m.pair)}${sep()}${fmtT(m.time)}`; // two meetings can share one pair of names
