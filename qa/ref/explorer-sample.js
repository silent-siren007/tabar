// V2-Q1: colour samples of the Explorer globe, by place on the sphere (unit disk u, v), so a reference picture of another size
// can be compared. px(x, y) -> [r, g, b] in CSS pixels; disk = { cx, cy, r }. Used by qa/final-smoke.js and, once, on the
// reference picture qa/ref/explorer-1.9ma.png (the old artifact globe at 1.9 million years, centre 36° E 10° N, R 312.55 px).
// Returns [{ name, rgb }]. "foot" is the brightest pixel near a footprint of the first erectus route (both start at 36° E 4° N).
window.tabarExplorerSample = (px, disk) => {
  const P = [['sea Indian Ocean', .435, .477], ['sea Atlantic', -.75, .32], ['land Europe', -.43, -.645], ['land Russia', .435, -.74], ['sea Arabian Sea', .755, -.13],
    ['rim west', -.985, 0], ['rim south-east', .695, .695]];
  const out = P.map(([name, u, v]) => ({ name, rgb: px(disk.cx + u * disk.r, disk.cy + v * disk.r) }));
  const R = Math.PI / 180, lo = (34.5 - 36) * R, la = 8 * R, l0 = 10 * R, x = Math.cos(la) * Math.sin(lo), y = Math.cos(l0) * Math.sin(la) - Math.sin(l0) * Math.cos(la) * Math.cos(lo);
  const fx = disk.cx + x * disk.r, fy = disk.cy - y * disk.r; let best = null, bl = -1;
  for (let dy = -18; dy <= 18; dy++) for (let dx = -18; dx <= 18; dx++) { if (dx * dx + dy * dy > 324) continue; const c = px(fx + dx, fy + dy), l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; if (l > bl) { bl = l; best = c; } }
  out.push({ name: 'foot', rgb: best }); return out;
};
// CIE76 colour difference of two sRGB colours
window.tabarDeltaE = (a, b) => {
  const lab = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, [r, g, bl] = c.map(f);
    const X = (r * .4124 + g * .3576 + bl * .1805) / .95047, Y = r * .2126 + g * .7152 + bl * .0722, Z = (r * .0193 + g * .1192 + bl * .9505) / 1.08883, h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]; };
  const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
