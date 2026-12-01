// The schematic brain: an outline that grows with volume, a dashed outline of a modern brain for scale,
// and neuron dots with their links. Dots and links are schematic: their number follows brain volume.
// Geometry is carried over from the first Tabar. The front of the brain is on the right.
export const CC_MODERN = 1350;
let G = null;

function geom() {
  if (G) return G;
  const BP = new Path2D('M22,92C18,58 48,24 98,19C142,14 192,36 200,80C203,96 196,108 186,112C192,126 178,142 158,140C148,140 140,134 136,128C134,142 132,154 126,166L112,166C114,152 112,140 106,130C88,138 62,134 52,120C36,118 24,108 22,92Z');
  const CER = new Path2D('M50,118C44,134 60,152 84,153C104,153 114,142 108,128C88,138 62,134 50,118Z');
  const SUL = ['M106,20C103,44 112,68 124,98', 'M128,22C126,46 134,70 146,98', 'M156,114C132,108 104,98 72,84', 'M60,26C66,46 62,64 54,80',
    'M172,42C160,54 166,72 152,88', 'M140,124C120,122 100,118 82,108', 'M80,40C84,56 78,70 74,84', 'M186,70C176,76 170,84 160,92'].map(d => new Path2D(d));
  const probe = document.createElement('canvas').getContext('2d');
  let s = 7; // fixed seed: the same dots every time
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const NEU = [], LNK = [];
  for (let i = 0; i < 30000 && NEU.length < 430; i++) {
    const x = 20 + rnd() * 184, y = 16 + rnd() * 126;
    if (!probe.isPointInPath(BP, x, y)) continue;
    if (NEU.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 >= 21)) NEU.push([x, y]);
  }
  for (let a = 0; a < NEU.length; a++) for (let b = 0; b < a; b++) if ((NEU[a][0] - NEU[b][0]) ** 2 + (NEU[a][1] - NEU[b][1]) ** 2 < 95) LNK.push([b, a]);
  return G = { BP, CER, SUL, NEU, LNK };
}

// R: {x, y, w, h} in canvas pixels. o: {cc, c (colours), tint, links: 0 none | 1 still | 2 moving, now}
export function drawBrain(ctx, R, o) {
  const { BP, CER, SUL, NEU, LNK } = geom(), c = o.c;
  const base = Math.min(R.w / 232, R.h / 176), sc = base * Math.cbrt(o.cc / CC_MODERN);
  const n = Math.min(NEU.length, Math.round(NEU.length * o.cc / CC_MODERN));
  ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h / 2); ctx.lineJoin = 'round';
  ctx.save(); ctx.scale(base, base); ctx.translate(-111, -92);
  ctx.setLineDash([3, 4]); ctx.lineWidth = 1.1 / base; ctx.strokeStyle = c.mut; ctx.globalAlpha = .75; ctx.stroke(BP); ctx.restore();
  ctx.scale(sc, sc); ctx.translate(-111, -92); ctx.setLineDash([]);
  ctx.fillStyle = c.panel; ctx.fill(CER); ctx.globalAlpha = .14; ctx.fillStyle = c.fg; ctx.fill(CER);
  ctx.globalAlpha = .6; ctx.strokeStyle = c.fg; ctx.lineWidth = 1.2 / sc; ctx.stroke(CER);
  ctx.globalAlpha = 1; ctx.fillStyle = c.panel; ctx.fill(BP); ctx.globalAlpha = .16; ctx.fillStyle = o.tint; ctx.fill(BP); ctx.globalAlpha = 1;
  ctx.save(); ctx.clip(BP);
  ctx.strokeStyle = c.fg; ctx.globalAlpha = o.links ? .12 : .26; ctx.lineWidth = 1.2 / sc; for (const p of SUL) ctx.stroke(p);
  if (o.links) {
    ctx.strokeStyle = o.tint; ctx.lineWidth = .7 / Math.max(1, sc * .6);
    for (let q = 0; q < LNK.length; q++) {
      const a = NEU[LNK[q][0]], b = NEU[LNK[q][1]]; if (LNK[q][1] >= n) continue;
      ctx.globalAlpha = o.links === 2 ? .3 + .25 * Math.sin(o.now / 700 + q * 1.7) : .3;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (o.links === 2 && q % 6 === 0) { const u = (o.now / 1100 + q * .37) % 1; ctx.globalAlpha = 1; ctx.fillStyle = c.fg; ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, .7, 0, 7); ctx.fill(); }
    }
  }
  ctx.fillStyle = o.tint; ctx.globalAlpha = .95; const r = o.links === 2 ? 1.15 : 1.5;
  for (let m = 0; m < n; m++) { ctx.beginPath(); ctx.arc(NEU[m][0], NEU[m][1], r, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.globalAlpha = 1; ctx.strokeStyle = c.fg; ctx.lineWidth = 1.7 / sc; ctx.stroke(BP);
  ctx.restore();
}
