// The globe: routes that grow with time, discovery sites, rough ranges, and a "who lived here?" probe.
import { geoOrthographic, geoPath, geoGraticule10, geoCircle, geoDistance, geoInterpolate, geoContains } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { toPos } from './scale.js';
import { L } from './i18n.js';

export function createGlobe(canvas, zoomEl, { S, D, onPick, onHover, css }) {
  const ctx = canvas.getContext('2d');
  const land = feature(D.land, D.land.objects.land);
  // today's country borders, as a finding aid only; off unless asked for
  const borders = D.borders ? mesh(D.borders, D.borders.objects.countries, (a, b) => a !== b) : null;
  const proj = geoOrthographic().clipAngle(90).precision(.4), path = geoPath(proj, ctx), grat = geoGraticule10();
  const sp = id => D.species.find(s => s.id === id);
  let rot = [-28, -8], rotTarget = null, zoom = 1, zoomT = 1, dirty = true, hit = [], dragged = false;
  const detail = () => zoom < 1.25 ? 1 : zoom < 1.8 ? 2 : 3;
  const vis = loc => geoDistance(loc, [-rot[0], -rot[1]]) < Math.PI / 2 - .03;
  const alive = s => S.T <= s.start && S.T >= s.end;

  function routeGeom(r) {
    const out = []; let head = null;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1]; if (S.T > a[2]) break;
      const f = Math.max(0, Math.min(1, (a[2] - S.T) / (a[2] - b[2]))), ip = geoInterpolate([a[0], a[1]], [b[0], b[1]]);
      const n = Math.max(2, Math.ceil(14 * f)); for (let j = 0; j <= n; j++) out.push(ip(f * j / n)); head = ip(f);
      if (f < 1) break;
    }
    return { line: out, head };
  }
  // Schematic glacial pulse, not a climate reconstruction.
  const iceRadius = () => { const T = S.T; if (T > 2.6) return 9; const per = T < 1 ? .1 : .041, amp = T < 1 ? 11 : 5; return 13 + amp * (.5 + .5 * Math.cos(2 * Math.PI * (T - .02) / per)); };
  function label(t, x, y, c) { const w = ctx.measureText(t).width, g = ctx.globalAlpha; ctx.direction = 'ltr'; ctx.textAlign = 'left';
    ctx.fillStyle = c.panel; ctx.globalAlpha = g * .8; ctx.fillRect(x - 3, y - 8, w + 6, 16); ctx.globalAlpha = g; ctx.fillStyle = c.fg; ctx.fillText(t, x, y); }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), c = css();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const lvl = detail(); proj.translate([w / 2, h / 2]).scale(Math.min(w, h) * .43 * zoom).rotate(rot);
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = c.ocean; ctx.fill();
    ctx.beginPath(); path(grat); ctx.strokeStyle = c.grat; ctx.lineWidth = .6; ctx.stroke();
    ctx.beginPath(); path(land); ctx.fillStyle = c.land; ctx.fill();
    if (S.layers.borders && borders) { ctx.beginPath(); path(borders); ctx.strokeStyle = c.fg; ctx.globalAlpha = .38; ctx.lineWidth = .7; ctx.stroke(); ctx.globalAlpha = 1; }
    hit = [];
    if (S.layers.ice) { ctx.globalAlpha = .8; ctx.fillStyle = c.ice;
      ctx.beginPath(); path(geoCircle().center([0, 90]).radius(iceRadius())()); ctx.fill();
      ctx.beginPath(); path(geoCircle().center([0, -90]).radius(22)()); ctx.fill(); ctx.globalAlpha = 1; }
    const sel = S.sel, spSel = sel && sel.type === 'sp' ? sp(sel.id) : null;
    if (spSel) { ctx.fillStyle = spSel.color; ctx.globalAlpha = .22;
      for (const r of spSel.ranges) { if (S.T > r[3] || S.T < spSel.end) continue; ctx.beginPath(); path(geoCircle().center([r[0], r[1]]).radius(r[2])()); ctx.fill(); }
      ctx.globalAlpha = 1; }
    if (S.layers.routes) for (const r of D.routes) { const s = sp(r.species[0]), g = routeGeom(r); if (g.line.length < 2) continue;
      const dim = S.T < s.end || (spSel && !r.species.includes(spSel.id));
      ctx.globalAlpha = dim ? .3 : 1; ctx.beginPath(); path({ type: 'LineString', coordinates: g.line }); ctx.strokeStyle = s.color; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.setLineDash(r.certainty.en === 'debated' ? [5, 5] : []); ctx.stroke(); ctx.setLineDash([]);
      if (g.head && vis(g.head) && S.T >= s.end) { const p = proj(g.head); ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, 7); ctx.fillStyle = s.color; ctx.fill(); ctx.strokeStyle = c.fg; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.globalAlpha = 1; }
    ctx.font = '500 11px Vazirmatn, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    if (S.layers.sites) for (const s of D.sites) { if (s.level > lvl || S.T > s.time || !vis(s.place)) continue; const p = proj(s.place);
      const on = sel && sel.type === 'site' && sel.id === s.id, fresh = Math.abs(toPos(S.T) - toPos(s.time)) < .03, z = on ? 6 : fresh ? 5 : 3.5;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4); ctx.fillStyle = c.accent; ctx.globalAlpha = on || fresh ? 1 : .75; ctx.fillRect(-z, -z, 2 * z, 2 * z); ctx.strokeStyle = c.bg; ctx.lineWidth = 1; ctx.strokeRect(-z, -z, 2 * z, 2 * z); ctx.restore();
      if (lvl >= 3 || on || (lvl >= 2 && fresh)) label(L(s.name), p[0] + 9, p[1], c);
      hit.push({ x: p[0], y: p[1], sel: { type: 'site', id: s.id } }); }
    for (const s of D.species) { if (!alive(s) || !vis(s.home)) continue; const p = proj(s.home), on = spSel && spSel.id === s.id, dim = false;
      ctx.globalAlpha = dim ? .35 : 1; ctx.beginPath(); ctx.arc(p[0], p[1], on ? 9 : s.major ? 7 : 5.5, 0, 7); ctx.fillStyle = s.color; ctx.fill(); ctx.strokeStyle = c.fg; ctx.lineWidth = on ? 2.5 : 1.5; ctx.stroke();
      if (lvl >= 2 || on || s.major) label(L(s.name), p[0] + 12, p[1], c);
      ctx.globalAlpha = 1; hit.push({ x: p[0], y: p[1], sel: { type: 'sp', id: s.id } }); }
    if (sel && sel.type === 'probe' && vis(sel.loc)) { const p = proj(sel.loc); ctx.strokeStyle = c.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 10, 0, 7); ctx.moveTo(p[0] - 16, p[1]); ctx.lineTo(p[0] + 16, p[1]); ctx.moveTo(p[0], p[1] - 16); ctx.lineTo(p[0], p[1] + 16); ctx.stroke(); }
  }

  const pts = new Map(); let drag = null, pinch = null;
  const pdist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  const clampZ = z => Math.max(1, Math.min(3.2, z));
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { pinch = { d: pdist(), z: zoomT }; drag = null; } else { drag = { x: e.clientX, y: e.clientY, r: rot.slice(), moved: 0 }; rotTarget = null; } });
  canvas.addEventListener('pointermove', e => { if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { zoomT = clampZ(pinch.z * pdist() / pinch.d); return; }
    if (!drag) { if (!pts.size && onHover) { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = 14;
      for (const t of hit) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
      canvas.style.cursor = best ? 'pointer' : ''; onHover(best && best.sel, e.clientX, e.clientY); } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 4) { const k = 63 / (proj.scale() || 200); rot = [drag.r[0] + dx * k, Math.max(-70, Math.min(70, drag.r[1] - dy * k))]; dragged = true; dirty = true; } });
  function up(e) { pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (drag && drag.moved <= 4 && e.type === 'pointerup') { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = 22;
      for (const t of hit) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
      if (best) onPick(best.sel); else { const c = proj.translate(), ll = Math.hypot(x - c[0], y - c[1]) < proj.scale() ? proj.invert([x, y]) : null;
        onPick(ll && geoContains(land, ll) ? { type: 'probe', loc: ll } : null); } }
    drag = null; }
  canvas.addEventListener('pointerleave', () => onHover && onHover(null));
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomT = clampZ(zoomT * Math.exp(-e.deltaY * .0015)); }, { passive: false });
  zoomEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) zoomT = clampZ(zoomT * (b.dataset.z === 'in' ? 1.4 : 1 / 1.4)); });

  (function frame() {
    if (rotTarget) { const dl = ((rotTarget[0] - rot[0] + 540) % 360) - 180, dp = rotTarget[1] - rot[1]; rot = [rot[0] + dl * .09, rot[1] + dp * .09]; dirty = true; if (Math.abs(dl) + Math.abs(dp) < .2) rotTarget = null; }
    if (Math.abs(zoomT - zoom) > .003) { zoom += (zoomT - zoom) * .15; dirty = true; }
    if (dirty) { dirty = false; draw(); }
    requestAnimationFrame(frame);
  })();
  new ResizeObserver(() => { dirty = true; }).observe(canvas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; });

  return {
    draw() { dirty = true; },
    lookAt(loc) { rotTarget = [-loc[0], -Math.max(-55, Math.min(55, loc[1] * .8))]; },
    follow(loc) { if (!dragged) this.lookAt(loc); }, resetFollow() { dragged = false; },
    who(loc) { const out = []; for (const s of D.species) { let from = 0; for (const r of s.ranges) if (geoDistance(loc, [r[0], r[1]]) * 180 / Math.PI < r[2]) from = Math.max(from, Math.min(r[3], s.start)); if (from > s.end) out.push({ s, from }); } return out.sort((a, b) => b.from - a.from); }
  };
}
