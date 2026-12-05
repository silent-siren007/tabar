// The few lines of TopoJSON the globe needs: plain rings of land, and the borders two countries share.
function arcs(t) {
  const [kx, ky] = t.transform.scale, [x0, y0] = t.transform.translate;
  return t.arcs.map(a => { let x = 0, y = 0; return a.map(d => { x += d[0]; y += d[1]; return [x * kx + x0, y * ky + y0]; }); });
}
const polygons = o => o.type === 'GeometryCollection' ? o.geometries.flatMap(polygons) : o.type === 'MultiPolygon' ? o.arcs : o.type === 'Polygon' ? [o.arcs] : [];

const ringOf = (A, r) => { const out = []; for (const i of r) { const a = i < 0 ? [...A[~i]].reverse() : A[i]; out.push(...(out.length ? a.slice(1) : a)); } return out; };
export function rings(t, name) { const A = arcs(t); return polygons(t.objects[name]).flatMap(p => p.map(r => ringOf(A, r))); }
// The same rings kept by polygon: [outer, ...holes], so a hole (the Caspian) can stay open.
export function polys(t, name) { const A = arcs(t); return polygons(t.objects[name]).map(p => p.map(r => ringOf(A, r))); }
// An arc used by two polygons is an inner border; one used once is a coast.
export function sharedLines(t, name) {
  const A = arcs(t), n = new Map();
  for (const p of polygons(t.objects[name])) for (const r of p) for (const i of r) { const k = i < 0 ? ~i : i; n.set(k, (n.get(k) || 0) + 1); }
  return [...n].filter(([, c]) => c > 1).map(([k]) => A[k]);
}
