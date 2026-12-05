// The dashboard's time: the same cube-root stretch as the first screen, but reaching 0 ("today").
import { LINE } from '../scale.js';
import { num, t, fmtT } from '../i18n.js';

export const TMAX = 7, TMIN = 0; // million years ago
export const clampT = T => Math.min(TMAX, Math.max(TMIN, T));
export const toPos = T => 1 - Math.cbrt(clampT(T) / TMAX);
export const toTime = p => TMAX * Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
export { LINE };

// Our line at this moment: the anchors on both sides and the values blended between them.
export function onLine(sp, T) {
  let i = 0; while (i < LINE.length - 2 && T < LINE[i + 1][1]) i++;
  const a = sp(LINE[i][0]), b = sp(LINE[i + 1][0]), pa = toPos(LINE[i][1]), pb = toPos(LINE[i + 1][1]);
  const f = Math.max(0, Math.min(1, (toPos(T) - pa) / (pb - pa))), mix = k => a[k] + (b[k] - a[k]) * f;
  return { near: f < .5 ? a : b, cc: mix('brain_cc'), h: mix('height_cm') };
}
export const round10 = n => Math.round(n / 10) * 10;
export function label(T) {
  if (T < .00005) return t('today');
  if (T < .001) return `${num(Math.max(100, Math.round(T * 1e4) * 100))} ${t('ago')}`;
  return fmtT(T);
}
