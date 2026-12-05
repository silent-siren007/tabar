// Round 2: colour samples of a globe skin, by place on the sphere, so a reference picture of another size can be compared.
// px(x, y) -> [r, g, b] in CSS pixels; disk = { cx, cy, r } (r: the sphere's radius); ref = { lon, lat, fixed, bright } from a
// qa/ref/*.json. Fixed samples sit at unit-disk places (u, v) (u, v beyond 1: the rim halo); a "bright" sample is the brightest
// pixel within 18 px of a place on the sphere [lon, lat] (a footprint, a column top), lifted by k (a column grows outward).
// Used on the artifact's own canvas (gallery #explorer, served from explorer-src) to write the reference, and by qa/final-smoke.js.
window.tabarExplorerSample = (px, disk, ref) => {
  const R = Math.PI / 180, l0 = ref.lat * R, out = [];
  for (const [name, u, v] of ref.fixed) out.push({ name, rgb: px(disk.cx + u * disk.r, disk.cy + v * disk.r) });
  for (const [name, lon, lat, k = 1] of ref.bright) { const lo = (lon - ref.lon) * R, la = lat * R, x = Math.cos(la) * Math.sin(lo), y = Math.cos(l0) * Math.sin(la) - Math.sin(l0) * Math.cos(la) * Math.cos(lo);
    const fx = disk.cx + x * disk.r * k, fy = disk.cy - y * disk.r * k; let best = null, bl = -1;
    for (let dy = -18; dy <= 18; dy++) for (let dx = -18; dx <= 18; dx++) { if (dx * dx + dy * dy > 324) continue; const c = px(fx + dx, fy + dy), l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; if (l > bl) { bl = l; best = c; } }
    out.push({ name, rgb: best }); }
  return out;
};
// CIE76 colour difference of two sRGB colours
window.tabarDeltaE = (a, b) => {
  const lab = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, [r, g, bl] = c.map(f);
    const X = (r * .4124 + g * .3576 + bl * .1805) / .95047, Y = r * .2126 + g * .7152 + bl * .0722, Z = (r * .0193 + g * .1192 + bl * .9505) / 1.08883, h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]; };
  const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
