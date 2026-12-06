// The rendered pictures in assets/ (licences: assets/LICENSES.md). A picture is fetched the first time a pane draws it and
// kept; when it is ready the page draws again. A picture that fails is reported once and never asked for again.
import { clamp } from './draw.js';

const cache = new Map(), failed = []; let pending = 0, ready = () => {};
export const onPicture = fn => { ready = fn; };
export const stats = { get pending() { return pending; }, get failed() { return failed; } };
export const asset = f => fetch(`assets/${f}`).then(r => { if (!r.ok) throw new Error(`assets/${f}: ${r.status}`); return r.json(); });

export function pic(path) {
  let o = cache.get(path); if (o) return o;
  o = { im: new Image(), ok: false }; cache.set(path, o); pending++; o.im.src = `assets/${path}${path.endsWith(".svg") ? "" : ".webp"}`;
  o.im.decode().then(() => { o.ok = true; }, e => { failed.push(path); console.error(`picture ${path}:`, e.message); }).finally(() => { pending--; ready(); });
  return o;
}
// V2: a JSON asset asked for the first time a pane draws with it, so nothing of a closed pane loads; null until it is here.
const jsons = new Map();
export function json(f) {
  let o = jsons.get(f); if (o) return o.v; o = { v: null }; jsons.set(f, o); pending++;
  asset(f).then(v => { o.v = v; }, e => { failed.push(f); console.error(`asset ${f}:`, e.message); }).finally(() => { pending--; ready(); });
  return null;
}
// V2 body: any other asset that takes a while (the 3D body). Counted as pending, reported once if it fails, page redrawn when done.
export function track(promise, name) {
  pending++; return promise.then(v => v, e => { failed.push(name); console.error(`asset ${name}:`, e.message); throw e; }).finally(() => { pending--; ready(); });
}
const had = path => { const o = cache.get(path); return o && o.ok ? o : null; };

export const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
export const sharp = f => smooth((f - .5) * 2.2 + .5); // two renders are mixed only around the middle between them
export const deg = a => ((a % 360) + 360) % 360, p2 = n => String(n).padStart(2, '0'), p3 = n => String(n).padStart(3, '0');
export const STEPS = 24; // our line was rendered at 25 steps of the rail

// The renders around an angle: [[angle, weight]]. Angles are 30 degrees apart.
export function angles(a) { const q = deg(a) / 30, j = Math.floor(q) % 12, w = sharp(q - Math.floor(q)); return [[j * 30, 1 - w], [(j + 1) % 12 * 30, w]].filter(x => x[1] > .01); }
// The renders of our line around a place p (0 to 1) on the rail, times the given suffixes [[suffix, weight]].
export function lineSet(dir, p, sub) {
  const s = p * STEPS, i = Math.min(STEPS - 1, Math.floor(s)), w = sharp(s - i), out = [];
  for (const [k, a] of [[i, 1 - w], [i + 1, w]]) for (const [m, b] of sub) if (a * b > .01) out.push([pic(`${dir}/${p2(k)}-${p3(m)}`), a * b]);
  if (out.some(q => q[0].ok)) return out;
  for (let d = 1; d <= STEPS; d++) for (const k of [i - d, i + d]) { const o = k >= 0 && k <= STEPS && had(`${dir}/${p2(k)}-${p3(sub[0][0])}`); if (o) return [[o, 1]]; }
  return out;
}
// Asks for the next steps before time gets there.
export function ahead(dir, p, sub) { const s = Math.round(p * STEPS); for (const k of [s + 1, s + 2]) if (k <= STEPS) for (const [m] of sub) pic(`${dir}/${p2(k)}-${p3(m)}`); }
export const turned = (dir, id, sub) => sub.map(([m, w]) => [pic(`${dir}/${id}-${p3(m)}`), w]);

// Mixes renders into one picture, so that time and angle glide. False when none is here yet.
const off = document.createElement('canvas'), ox = off.getContext('2d');
export function blend(g, list, x, y, w, h, alpha = 1) {
  const on = list.filter(q => q[0].ok && q[1] > .01); if (!on.length || alpha <= .01) return false;
  const was = g.globalAlpha; g.globalAlpha = was * alpha;
  if (on.length === 1) g.drawImage(on[0][0].im, x, y, w, h);
  else { const m = g.getTransform(), k = Math.hypot(m.a, m.b), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), sum = on.reduce((s, q) => s + q[1], 0);
    if (off.width < W || off.height < H) { off.width = Math.max(off.width, W); off.height = Math.max(off.height, H); }
    ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, W, H); ox.globalCompositeOperation = 'lighter';
    for (const q of on) { ox.globalAlpha = q[1] / sum; ox.drawImage(q[0].im, 0, 0, W, H); }
    ox.globalAlpha = 1; g.drawImage(off, 0, 0, W, H, x, y, w, h); }
  g.globalAlpha = was; return true;
}
// A body stands with its feet on y; height is the height of the whole 2 m frame.
export function stand(g, id, x, y, height) { const o = pic(`body/species/${id}-090`); if (o.ok) g.drawImage(o.im, x - height / 3, y - height * .97, height * 2 / 3, height); return o.ok; }
export const BODY_CREDIT = { text: 'MakeHuman · CC0', href: 'https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md' };
export const BRAIN_CREDIT = { text: 'BodyParts3D © DBCLS · CC BY 4.0', href: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html' };
