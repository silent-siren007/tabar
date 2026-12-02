// A schematic walking silhouette, built the same way for every species so that height, build,
// limb proportions and posture can be compared. Posture and proportions are schematic, not reconstructions.
const rad = d => d * Math.PI / 180, sin = Math.sin, cos = Math.cos;

// lean: forward lean of the trunk (deg). flex: bent hip and knee (deg). arm: arm length as a share of height.
// leg: leg length relative to ours. belly: how wide the lower trunk is.
export const BODY = {
  earliest: { lean: 17, flex: 13, arm: .5, leg: .87, belly: 1.3 },
  australopiths: { lean: 8, flex: 6, arm: .48, leg: .9, belly: 1.28 },
  paranthropus: { lean: 8, flex: 6, arm: .48, leg: .9, belly: 1.32 },
  'early-homo': { lean: 4, flex: 3, arm: .465, leg: .94, belly: 1.15 },
  erectus: { lean: 0, flex: 0, arm: .44, leg: 1, belly: 1 },
  neanderthal: { lean: 0, flex: 0, arm: .43, leg: .97, belly: 1.08 },
  sapiens: { lean: 0, flex: 0, arm: .44, leg: 1, belly: 1 }
};
export function bodyOf(s) {
  return { h: s.height_cm || 125, mass: s.mass_range ? (s.mass_range[0] + s.mass_range[1]) / 2 : null, cc: s.brain_cc, prog: s.skull.prognathism, ...BODY[s.family] };
}
export function mixBody(a, b, f) {
  const o = {}; for (const k in a) o[k] = a[k] == null || b[k] == null ? (f < .5 ? a[k] : b[k]) : a[k] + (b[k] - a[k]) * f; return o;
}

// One limb segment: two circles and the quad that joins their sides.
function cap(a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = v => v.toFixed(1);
  return `<path d="M${n(a[0] + nx * ra)} ${n(a[1] + ny * ra)}L${n(b[0] + nx * rb)} ${n(b[1] + ny * rb)}L${n(b[0] - nx * rb)} ${n(b[1] - ny * rb)}L${n(a[0] - nx * ra)} ${n(a[1] - ny * ra)}Z"/><circle cx="${n(a[0])}" cy="${n(a[1])}" r="${n(ra)}"/><circle cx="${n(b[0])}" cy="${n(b[1])}" r="${n(rb)}"/>`;
}

// p: body numbers. o: {x: where the hip sits, ground: y of the ground, k: pixels per cm, color, ghost}
export function silhouette(p, o) {
  const g = Math.sqrt(((p.mass || 21 * (p.h / 100) ** 2) / p.h) / .4);           // build: mass per cm of height, ours = 1
  const f = Math.cbrt(p.cc / 1350), hx = 9.6 * f / p.h, hy = 8.5 * f / p.h;      // braincase half-axes, as a share of height
  const thigh = .245 * p.leg, shin = .245 * p.leg, ankle = .04, torso = .3 + (1 - p.leg) * .22, neck = .045, L = rad(p.lean);
  const t1 = rad(15 + p.flex), s1 = rad(-5 - p.flex * .7), t2 = rad(-17 + p.flex * .4), s2 = rad(-33);
  // the body is laid out with height 1, then shrunk so that the top of the head lands exactly on the height
  const hipY = ankle + shin * cos(s1) + thigh * cos(t1), top = hipY + torso * cos(L) + neck * cos(L * .6);
  const b = (1 - hy * 1.75) / top, S = v => v * b;
  const hip = [0, S(hipY)], kn1 = [hip[0] + S(thigh) * sin(t1), hip[1] - S(thigh) * cos(t1)], an1 = [kn1[0] + S(shin) * sin(s1), kn1[1] - S(shin) * cos(s1)];
  const kn2 = [hip[0] + S(thigh) * sin(t2), hip[1] - S(thigh) * cos(t2)], an2 = [kn2[0] + S(shin) * sin(s2), kn2[1] - S(shin) * cos(s2)];
  const sh = [hip[0] + S(torso) * sin(L), hip[1] + S(torso) * cos(L)], nk = [sh[0] + S(neck) * sin(L * .6 + .1), sh[1] + S(neck) * cos(L * .6)];
  const head = [nk[0] + hx * .3 + sin(L) * hy * .4, nk[1] + hy * .75];
  const A = p.arm * b, up = A * .45, fo = A * .38, js = [sh[0] - .012, sh[1] - .028 * g];
  const arm = (a, e) => { const el = [js[0] + up * sin(a), js[1] - up * cos(a)], wr = [el[0] + fo * sin(e), el[1] - fo * cos(e)]; return [el, wr, [wr[0] + .035 * sin(e), wr[1] - .035 * cos(e)]]; };
  const a1 = arm(rad(-16) + L * .3, rad(2) + L * .3), a2 = arm(rad(22) + L * .3, rad(40) + L * .3);
  const P = q => [o.x + q[0] * p.h * o.k, o.ground - q[1] * p.h * o.k], R = r => r * g * p.h * o.k, U = r => r * p.h * o.k;
  const seg = (a, ra, c, rc) => cap(P(a), R(ra), P(c), R(rc));
  const at = (u, v) => [hip[0] + (sh[0] - hip[0]) * u + v * cos(L), hip[1] + (sh[1] - hip[1]) * u - v * sin(L)];
  const far = seg(hip, .05, kn2, .034) + seg(kn2, .032, an2, .02) + cap(P(an2), U(.02), P([an2[0] + .075, an2[1] - .04]), U(.013))
    + seg(js, .028, a2[0], .022) + seg(a2[0], .021, a2[1], .016) + cap(P(a2[1]), R(.017), P(a2[2]), R(.014));
  const near = seg(hip, .056, kn1, .036) + seg(kn1, .034, an1, .021) + cap(P([an1[0] - .012, .022]), U(.022), P([an1[0] + .1, .014]), U(.014))
    + seg(at(0, -.004), .06, at(.36, .012 * p.belly), .052 * p.belly) + seg(at(.36, .012 * p.belly), .052 * p.belly, at(.74, .006), .064) + seg(at(.74, .006), .064, at(1, -.004), .048)
    + seg(sh, .034, head, .03)
    + seg(js, .03, a1[0], .023) + seg(a1[0], .022, a1[1], .017) + cap(P(a1[1]), R(.018), P(a1[2]), R(.015));
  const hp = P(head), tilt = -(p.lean * .5 + p.prog * 14), fx = hx * (.5 + .55 * p.prog), fy = hy * .62;
  const fc = P([head[0] + hx * (.38 + .42 * p.prog), head[1] - hy * .52]);
  const skull = `<g transform="rotate(${tilt} ${hp[0]} ${hp[1]})"><ellipse cx="${hp[0]}" cy="${hp[1]}" rx="${hx * p.h * o.k}" ry="${hy * p.h * o.k}"/><ellipse cx="${fc[0]}" cy="${fc[1]}" rx="${fx * p.h * o.k}" ry="${fy * p.h * o.k}"/></g>`;
  const svg = o.ghost
    ? `<g fill="${o.color}" opacity=".16">${far}${near}${skull}</g>`
    : `<g fill="${o.color}"><g opacity=".5">${far}</g>${near}${skull}</g>`;
  return { svg, head: hp, headR: hx * p.h * o.k };
}
