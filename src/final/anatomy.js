// The layered body (BodyParts3D, CC BY 4.0) walking on a lit disc: muscle and bone, or skin. Ported from the anatomy3d
// sample Al approved (2026-12-05). One WebGL renderer for the whole page, on a canvas that is never in the page: the pane
// copies each picture into its own 2D canvas. Nothing here loads before the Body pane is first drawn (V2-Q10).
// three.js r128 (MIT) comes from cdnjs with a fixed hash (SRI), like in the sample; the geometry from assets/anatomy/.
import { toPos, LINE } from './time.js';
import { track } from './pictures.js';

const THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', THREE_SRI = 'sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu';
const LIC = 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html';
export const ANATOMY_CREDIT = { text: 'BodyParts3D © DBCLS · CC BY 4.0 · changed', href: LIC };
// For the image-credits dialog (main.js owns it): one row in its format.
export const ANATOMY_CREDIT_ROW = { what: { fa: 'تن', en: 'Body' }, who: 'BodyParts3D © The Database Center for Life Science (DBCLS)', lic: 'CC BY 4.0', href: LIC,
  change: { fa: 'فقط پوست، عضله، استخوان و چشم نگه داشته شده؛ مش‌ها ساده و فشرده شده‌اند؛ اسکلت حرکتی، وزن‌ها و سایه‌ی محیطی ساخته شده؛ کشاله صاف شده؛ رنگ، نور و جنس تازه؛ روی صفحه با عددهای هر گونه تغییر شکل می‌دهد و راه می‌رود. صاحب اثر این استفاده را تأیید نکرده است.',
    en: 'Only skin, muscle, bone and eyes were kept; meshes simplified and packed; a walking rig, weights and ambient occlusion were made; the groin smoothed; new colours, light and surfaces; on screen it is reshaped with the numbers of each species and walks. The licensor does not endorse this use.' } };

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, f) => a + (b - a) * f, TAU = Math.PI * 2;
// ---------- species numbers (the same schematic choices as src/figure.js)
const ARCH = { earliest: 1, australopiths: .85, paranthropus: .9, 'early-homo': .6, erectus: .14, neanderthal: .16, sapiens: 0 }, FIG = { earliest: [17, 13, .5, .87], australopiths: [8, 6, .48, .9], paranthropus: [8, 6, .48, .9], 'early-homo': [4, 3, .465, .94], erectus: [0, 0, .44, 1], neanderthal: [0, 0, .43, .97], sapiens: [0, 0, .44, 1] };
export function params(s) {
  const F = FIG[s.family] || FIG.sapiens, h = s.height_cm || 125, m = s.mass_range ? (s.mass_range[0] + s.mass_range[1]) / 2 : 21 * (h / 100) ** 2, k = ['floresiensis', 'luzonensis'].includes(s.id) ? .5 : (ARCH[s.family] ?? 0), sk = s.skull || {};
  return { h, cc: s.brain_cc || 1350, vault: sk.vault ?? 1, forehead: sk.forehead ?? 1, brow: sk.brow ?? 0, prognathism: sk.prognathism ?? 0, jaw: sk.jaw ?? .35, chin: sk.chin ?? 1, crest: sk.crest ?? 0, bun: sk.bun ?? 0,
    lean: F[0], flex: F[1], arm: F[2], leg: F[3], k, w: cl(Math.sqrt((m / h) / .402) / (h / 168), .92, 1.2), hal: ['sahelanthropus', 'orrorin', 'ardipithecus'].includes(s.id) ? 1 : 0 };
}
const blendP = (a, b, f) => { const o = {}; for (const k in a) o[k] = mix(a[k], b[k], f); return o; };
// Our line at T: the numbers blended between its anchors on the same stretched time as the rail.
export function lineParams(sp, T) {
  let i = 0; while (i < LINE.length - 2 && T < LINE[i + 1][1]) i++;
  const a = sp(LINE[i][0]), b = sp(LINE[i + 1][0]), f = cl((toPos(T) - toPos(LINE[i][1])) / (toPos(LINE[i + 1][1]) - toPos(LINE[i][1])));
  return blendP(params(a), params(b), f);
}
// ---------- small matrix kit (column vectors, row-major 3x3)
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], mul = (a, b) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; }, app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), nrm = v => { const l = len(v) || 1; return v.map(x => x / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rot(ax, deg) { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [x, y, z] = nrm(ax), t = 1 - c; return [c + x * x * t, x * y * t - z * s, x * z * t + y * s, y * x * t + z * s, c + y * y * t, y * z * t - x * s, z * x * t - y * s, z * y * t + x * s, c + z * z * t]; }
function align(a, b) { a = nrm(a); b = nrm(b); const c = crs(a, b), n = len(c); return n < 1e-7 ? I3 : rot(c, Math.atan2(n, dotp(a, b)) * 180 / Math.PI); }
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const EY = 1.597, HU = .125, sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function crownY(p) { const lin = Math.cbrt(p.cc / 1350) * 168 / p.h, c = EY + .05 * HU, y0 = 1.722, f = lin * (.62 + .38 * Math.min(1, p.vault)); let y = c + (y0 - c) * f; y -= (1 - p.forehead) * .36 * HU * lin * sm(-1.75, -.15, -.6) * sm(.18, .95, 1); return y; }

// ---------- pose: a 4x4 per rig bone, the lowest point of the feet, and where a point on a bone went. st: 0 stand, 1 walk.
function pose(M, p, st, ph) {
  const B = M.bones, BI = M.BI, RJ = M.J, RT = M.T, walk = st === 1, amp = walk ? 1 : 0, Q = {}, AB = {}, SL = {}, k = p.k, L = p.lean, f = p.flex;
  const r = (n, m) => { Q[n] = Q[n] ? mul(m, Q[n]) : m; }, c1 = Math.cos(TAU * ph), s1 = Math.sin(TAU * ph), g = (x, m, s) => { let d = x - m; d -= Math.round(d); return Math.exp(-((d / s) ** 2)); };
  const SW = p.w; for (const s of ['.L', '.R']) { SL['hum' + s] = [1 + (p.arm - .44) * 2, SW]; SL['fore' + s] = [1 + (p.arm - .44) * 3.4, SW]; SL['fem' + s] = [p.leg ** 1.15, SW]; SL['shin' + s] = [p.leg ** 1.15, SW]; SL['fing' + s] = [1 + .16 * k, 1]; SL['fingd' + s] = [1 + .16 * k, 1]; SL['hand' + s] = [1 + .06 * k, 1]; SL['thumb' + s] = [1 - .1 * k, 1]; SL['foot' + s] = [1 + .08 * k, 1.02]; SL['toes' + s] = [1 + .35 * k, 1]; SL['clav' + s] = [1 - .05 * k, 1]; }
  SL.neck = [1 - .1 * k, 1 + .08 * k]; SL.lum = [1 - .06 * k, 1];
  const breathe = walk ? 0 : Math.sin(ph * TAU) * .6;
  r('root', mul(rot(Y, amp * 5 * c1), rot(Z, amp * 3 * s1))); r('lum', rot(X, L * .45)); r('thL', mul(rot(Y, -amp * 5 * c1), rot(X, L * .3 + breathe))); r('thU', mul(rot(Y, -amp * 4 * c1), rot(X, L * .25))); r('neck', mul(rot(Y, amp * 2 * c1), rot(X, 4 + 14 * k))); r('head', mul(rot(Y, amp * 2 * c1), rot(X, -L * .9 - 4 - 13 * k + amp * 1.2 * Math.cos(TAU * ph * 2))));
  [['.L', 1, 0], ['.R', -1, .5]].forEach(([s, sg, o]) => {
    const q = ((ph + o) % 1 + 1) % 1, hip = (walk ? 11 + 20 * Math.cos(TAU * q) : 1) + f, knee = (walk ? 4 + 14 * g(q, .14, .09) + 57 * g(q, .72, .12) : 1) + f * 1.7, ank = (walk ? -6 * g(q, .07, .05) + 10 * g(q, .43, .12) - 20 * g(q, .62, .07) : 0) + f * .75, te = walk ? 34 * g(q, .57, .07) : 0;
    r('fem' + s, mul(rot(X, -hip), rot(Z, sg * (1 - 6 * k)))); r('shin' + s, mul(rot(X, knee), rot(Z, sg * 5 * k))); r('foot' + s, rot(X, -ank)); r('toes' + s, rot(X, -te)); r('big' + s, mul(rot(X, -te * .75), rot(Y, sg * -32 * p.hal)));
    r('clav' + s, mul(rot(Z, sg * (1 + 9 * k)), rot(Y, -amp * sg * 3 * c1)));
    const sw = (walk ? -19 * Math.cos(TAU * q) : 0) - L * .35 + 2, el = 15 + 5 * Math.cos(TAU * q) * -amp + 7 * k, ab = 8 + 3 * k, dir = (fw, ou) => { const a = fw * Math.PI / 180, b = ou * Math.PI / 180; return [sg * Math.sin(b), -Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)]; };
    AB['hum' + s] = [sub(RJ[BI['fore' + s]], RJ[BI['hum' + s]]), dir(sw, ab), sg * 18]; AB['fore' + s] = [sub(RJ[BI['hand' + s]], RJ[BI['fore' + s]]), dir(sw + el, ab * .55), sg * 62]; AB['hand' + s] = [sub(RJ[BI['fing' + s]], RJ[BI['hand' + s]]), dir(sw + el * .9 + 4, ab * .4), sg * 80];
    const pa = nrm(sub(RJ[BI['fing' + s]], RJ[BI['hand' + s]])), cu = crs(pa, Z); r('fing' + s, rot(cu, 24 + 8 * k)); r('fingd' + s, rot(cu, 34 + 8 * k)); r('thumb' + s, rot(cu, 10));
  });
  const H = {}, R = {}, out = new Float32Array(B.length * 16);
  B.forEach((n, i) => {
    const pi = M.par[i], h = RJ[i], PR = pi < 0 ? I3 : R[pi]; let nh = h;
    if (pi >= 0) { const a = H[pi]; nh = [a[0] * h[0] + a[4] * h[1] + a[8] * h[2] + a[12], a[1] * h[0] + a[5] * h[1] + a[9] * h[2] + a[13], a[2] * h[0] + a[6] * h[1] + a[10] * h[2] + a[14]]; }
    let Rn = Q[n] ? mul(PR, Q[n]) : PR; if (AB[n]) { const [u0, u1, tw] = AB[n]; Rn = mul(rot(u1, tw), align(u0, u1)); }
    const d = nrm(sub(RT[i], h)), [sl, sw] = SL[n] || [1, 1], Sc = Array(9); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) Sc[a * 3 + b] = (a === b ? sw : 0) + (sl - sw) * d[a] * d[b];
    const A = mul(Rn, Sc), t = sub(nh, app(A, h)), m = [A[0], A[3], A[6], 0, A[1], A[4], A[7], 0, A[2], A[5], A[8], 0, t[0], t[1], t[2], 1]; H[i] = m; R[i] = Rn; out.set(m, i * 16);
  });
  const at = (n, v) => { const m = H[BI[n]]; return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]; };
  let lo = 9; for (const [s, sg] of [['.L', 1], ['.R', -1]]) { for (const v of [[.07 * sg, .002, -.075], [.09 * sg, .004, .02], [.07 * sg, .004, .07]]) lo = Math.min(lo, at('foot' + s, v)[1]); lo = Math.min(lo, at('toes' + s, [.1 * sg, .003, .12])[1], at('big' + s, [.07 * sg, .003, .13])[1]); }
  return { m: out, lo, at };
}
const fit = (M, p) => { const q = pose(M, p, 0, .25), c = q.at('head', [0, crownY(p), -.02])[1]; return p.h / 100 / (c - q.lo); };

// ---------- shader pieces shared by every layer (from the sample, unchanged)
const VHEAD = `attribute vec4 nao;attribute float pid;uniform sampler2D uPart;uniform float uPN;uniform vec4 sA,sB,sC;varying vec3 vRest;varying float vAo;varying vec4 vP0,vP1;varying float vPid;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}float ga(float x,float s){x/=s;return exp(-x*x);}
vec3 field(vec3 v,float tw){const float u=.125;vec3 N=v;
 if(v.y>1.38){float x=v.x,y=(v.y-1.597)/u,z=(v.z-.052)/u,ax=abs(v.x)/u,nk=ss(-1.35,-.75,y),sx=sign(v.x);vec3 c=vec3(0.,1.597+.05*u,.052-.75*u);
  float lin=sA.x,bc=ss(0.,.42,y+.55*ss(.1,-.9,z))*nk;N.x+=bc*(v.x-c.x)*(lin*(1.+.02*sC.x)-1.);if(v.y>c.y)N.y+=bc*(v.y-c.y)*(lin*(.62+.38*min(1.,sA.y))-1.);N.z+=bc*(v.z-c.z)*(lin*(1.05-.05*min(1.,sA.y))-1.);
  float fo=(1.-sA.z)*nk;N.y-=fo*.36*u*lin*ss(-1.75,-.15,z)*ss(.18,.95,y);N.z-=fo*.13*u*ss(.2,.6,y)*ss(-.7,.05,z);
  N.z-=sC.x*.16*u*ga(y-.12,.32)*ss(-.95,-1.5,z)*nk;
  float fc=ss(.05,-.66,y)*ss(-1.05,-.05,z)*nk*(1.-.8*ss(.18,.72,ax));N.z+=sB.x*.42*u*fc*(1.-.25*ss(-.75,-1.1,y));
  float ns=ga(x/u,.17)*ga(y+.4,.24)*nk*ss(0.,.2,z);N.z-=ns*clamp(.3*sB.x+.04*sA.w,0.,.32)*u;
  float jd=sB.y-.35,jm=ss(-.25,-.75,y)*ss(.2,.55,ax)*ss(-1.3,-.5,z)*nk;N.x+=sx*jd*.18*u*jm;float ck=ga(y+.25,.22)*ss(.3,.6,ax)*ss(-.6,-.1,z)*nk;N.x+=sx*jd*.16*u*ck;N.z+=jd*.1*u*ck;N.y-=max(0.,jd)*.09*u*ss(-.6,-1.1,y)*ss(-.9,-.2,z)*nk;
  N.z-=(1.-sB.z)*.2*u*ga(y+.95,.24)*ga(x/u,.42)*ss(-.5,-.1,z)*nk;
  float br=ga(y-.21,.12)*ss(-.4,0.,z)*(1.-.45*ss(.5,.85,ax))*nk;N.z+=sA.w*.12*u*br;N.z-=sA.w*.04*u*ga(y-.48,.18)*ss(-.4,.05,z)*nk;
  N.y+=sB.w*.17*u*ga(x/u,.09)*ss(.55,.9,y)*ss(-1.5,-1.1,z)*nk;
  N.y+=ss(.2,-.1,y)*nk*ss(-1.2,-.4,z)*(v.y-1.597)*.13*(1.-sA.z);}
 float k=sC.y*tw;if(k>.001){float a=ss(1.34,1.14,v.y)*ss(.9,1.1,v.y),b=ss(1.3,1.44,v.y),w=ga(v.y-1.06,.1),p=ga(v.y-.98,.07);N.x*=1.+k*(.15*a-.09*b+.12*w+.07*p);N.z*=1.+k*(.12*a+.1*w);}
 return N;}`;
const VNORM = `vec3 rest=position*.9+vec3(0.,.87,0.);vRest=rest;vAo=nao.w;vPid=pid;float pu=(pid+.5)/uPN;vP0=texture2D(uPart,vec2(.25,pu));vP1=texture2D(uPart,vec2(.75,pu));
float tw=0.;for(int q=0;q<4;q++){if(skinIndex[q]<4.5)tw+=skinWeight[q];}vec3 fp=field(rest,tw);vec3 n0=normalize(nao.xyz);vec3 t0=normalize(abs(n0.y)<.9?cross(n0,vec3(0.,1.,0.)):cross(n0,vec3(1.,0.,0.)));vec3 b0=cross(n0,t0);const float ep=.0015;
vec3 objectNormal=normalize(cross(field(rest+t0*ep,tw)-fp,field(rest+b0*ep,tw)-fp));`;
const FHEAD = `varying vec3 vRest;varying float vAo;varying vec4 vP0,vP1;varying float vPid;uniform float uGhost,uProbe;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gBump;vec3 bumpN(vec3 n,float b,float s){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(b)*r1+dFdy(b)*r2)*s;return normalize(abs(d)*n-g);}`;
const LOOK = {
  bone: 'float nn=n3(vRest*130.),n2=n3(vRest*900.);col=mix(vec3(.80,.72,.585),vec3(.93,.885,.79),nn);col=mix(vec3(.36,.235,.13),col,pow(vAo,.75));ro=.52+.2*n2;gBump=nn*.0007+n2*.00012;',
  muscle: 'vec3 rl=vRest-vP0.xyz;float al=dot(rl,vP1.xyz);vec3 pe=rl-al*vP1.xyz;float st1=n3(vec3(pe*1500.)+vP1.xyz*al*60.),st2=n3(vec3(pe*520.)+vP1.xyz*al*25.);float en=abs(al)/max(vP0.w,.01);float long_=smoothstep(.025,.06,vP0.w);float ten=smoothstep(.74,.98,en+.1*(st2-.5))*long_;ten=max(ten,vP1.w>.5?1.:0.);col=mix(vec3(.40,.145,.115),vec3(.69,.325,.26),.25+.75*(.55*st1+.45*st2));col=mix(col,vec3(.83,.74,.64),ten*.85);col*=mix(vec3(.28,.17,.17),vec3(1.),pow(vAo,.9));ro=mix(.42,.34,ten)+.12*st1;gBump=st1*.00045+st2*.0006;',
  skin: 'float nn=n3(vRest*55.),n2=n3(vRest*1400.);col=mix(vec3(.50,.335,.25),vec3(.57,.385,.295),nn);col*=mix(vec3(.5,.36,.32),vec3(1.),pow(vAo,.8));ro=.5+.12*n2;gBump=n2*.00022+nn*.0005;',
  eye: 'col=vec3(.9,.87,.82);float d=length(vec2(abs(vRest.x)-.031,vRest.y-1.597));if(vRest.z>.06){col=mix(vec3(.012),mix(vec3(.16,.075,.03),col,smoothstep(.0052,.0062,d)),smoothstep(.0022,.003,d));}ro=.08;gBump=0.;' };
// The skin is drawn from the front only. Drawn from both sides (as in the sample), the inside of the skin showed through
// as dark torn patches wherever it folds: the groin (flattened when the data was prepared), the armpits, behind the knees.
export const SKIN_SIDE = 'front';
const ORDER = ['bone', 'muscle', 'eye', 'skin'];

let E = null;
// The engine, made on the first call (that is, when the Body pane is first drawn). redraw() is called when a part arrives.
export function engine() { if (!E) E = make(); return E; }

function make() {
  const E = { ready: false, failed: null, layers: {}, canvas: null, last: null, renders: 0 };
  const three = () => new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement('script'); s.src = THREE_SRC; s.integrity = THREE_SRI; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(new Error('three.js did not load')); document.head.append(s); });
  const gunzip = async r => { if (!r.ok) throw new Error(`${r.url}: ${r.status}`); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
  let M, renderer, scene, cam, key, partTex, disc, rim; const meshes = {}, R = { sk: null, u: null, root: null };
  const shared = { uProbe: { value: 0 } }, sideOf = () => ({ front: THREE.FrontSide, double: THREE.DoubleSide })[E.skinSide || SKIN_SIDE];
  function setUni(u, p) { u.sA.value.set(Math.cbrt(p.cc / 1350) * 168 / p.h, p.vault, p.forehead, p.brow); u.sB.value.set(p.prognathism, p.jaw, p.chin, p.crest); u.sC.value.set(p.bun, p.k, 1, 0); }
  function material(k, ghost) {
    const m = k === 'skin' || k === 'muscle' ? new THREE.MeshPhysicalMaterial({ skinning: true, roughness: .5, metalness: 0, envMapIntensity: .9, clearcoat: k === 'skin' ? .04 : .16, clearcoatRoughness: .5 }) : new THREE.MeshStandardMaterial({ skinning: true, roughness: .5, metalness: 0, envMapIntensity: .9 });
    if (ghost) { m.transparent = true; m.depthWrite = false; m.side = THREE.FrontSide; m.blending = THREE.AdditiveBlending; } else m.side = k === 'skin' ? sideOf() : THREE.DoubleSide;
    m.extensions = { derivatives: true }; const Lu = { uGhost: { value: ghost ? 1 : 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, R.u, shared, Lu, { uPart: { value: partTex }, uPN: { value: M.parts.length } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VHEAD).replace('#include <beginnormal_vertex>', VNORM).replace('#include <begin_vertex>', 'vec3 transformed=fp;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FHEAD).replace('#include <map_fragment>', `vec3 col=vec3(1.);float ro=.5;gBump=0.;${LOOK[k]}diffuseColor.rgb=pow(col,vec3(2.1));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;').replace('#include <normal_fragment_maps>', 'normal=bumpN(normal,gBump,1.);')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat aoF=mix(.35,1.,vAo);gl_FragColor.rgb*=mix(aoF,1.,.35);if(uGhost>.5){float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4);gl_FragColor=vec4(vec3(.50,.60,.74)*fr*.42,fr);}\nif(uProbe>.5)gl_FragColor=vec4(vec3(gl_FrontFacing?1.:0.),1.);');
    };
    m.customProgramCacheKey = () => k + (ghost ? 'g' : '') + m.side; return m;
  }
  function depthMat() {
    const m = new THREE.MeshDepthMaterial({ skinning: true, depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, R.u, { uPart: { value: partTex }, uPN: { value: M.parts.length } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VHEAD.replace(/varying[^;]+;/g, '')).replace('#include <begin_vertex>', 'vec3 rest=position*.9+vec3(0.,.87,0.);float tw=0.;for(int q=0;q<4;q++){if(skinIndex[q]<4.5)tw+=skinWeight[q];}vec3 transformed=field(rest,tw);'); };
    return m;
  }
  // The rig's matrices go to the shader as a float texture, written straight from pose().
  function rig() { const b = M.bones.map(() => new THREE.Bone()), s = new THREE.Skeleton(b, b.map(() => new THREE.Matrix4())), side = 16, buf = new Float32Array(side * side * 4); s.boneMatrices = buf; s.boneTexture = new THREE.DataTexture(buf, side, side, THREE.RGBAFormat, THREE.FloatType); s.boneTextureSize = side; s.boneTexture.needsUpdate = true; s.update = function () { this.boneTexture.needsUpdate = true; }; return s; }
  function body(g, k, ghost) { const m = new THREE.SkinnedMesh(g, material(k, ghost)); m.bindMode = 'detached'; m.bind(R.sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = !ghost; m.receiveShadow = !ghost; m.customDepthMaterial = depthMat(); m.userData.k = k; R.root.add(m); return m; }
  async function layer(k) {
    const raw = await fetch(`assets/anatomy/${k}.bin`).then(gunzip), { v, i } = M.layers[k]; let o = 0;
    const al = x => x + ((4 - x % 4) % 4), take = (C, n) => { const a = new C(raw.buffer, o, n); o += al(n * C.BYTES_PER_ELEMENT); return a; };
    const pos = take(Int16Array, v * 3), nao = take(Int8Array, v * 4), si = take(Uint8Array, v * 4), sw = take(Uint8Array, v * 4), id = take(Uint16Array, v), ix = take(Uint32Array, i), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(nao, 4, true)); g.setAttribute('nao', new THREE.BufferAttribute(nao, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('pid', new THREE.BufferAttribute(id, 1, false)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 2);
    meshes[k] = body(g, k); if (k === 'skin') { meshes.ghost = body(g, k, true); meshes.ghost.renderOrder = 5; } E.layers[k] = true;
  }
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); E.canvas = renderer.domElement;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(1);
    // A phone may drop the WebGL context (backgrounded, short of memory): wait for it to come back, then everything uploads again.
    E.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; E.ready = false; });
    E.canvas.addEventListener('webglcontextrestored', () => { E.lost = false; if (partTex) partTex.needsUpdate = true; if (R.sk) R.sk.boneTexture.needsUpdate = true; E.ready = E.loaded; });
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, .05, 40);
    const es = new THREE.Scene(), box = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); es.add(m); };
    es.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x0e131b, side: THREE.BackSide }))); box(-6, 4, 5, .2, 5, 4, 0xfff0dc, 9); box(7, 3, 2, .2, 6, 3, 0x9db8ff, 3); box(0, 5.8, 0, 6, .2, 6, 0xffffff, 3.2); box(-5, 2, -7, 3, 6, .2, 0xbcd0ff, 6); box(6, 2, -7, 3, 6, .2, 0xffd2a6, 5); box(0, -5.8, 0, 14, .2, 14, 0x3a4250, 1);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(es, .03).texture;
    key = new THREE.DirectionalLight(0xfff1de, 1.75); key.position.set(-1.9, 3.3, 2.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.3, bottom: -1.3, near: .5, far: 8 }); key.shadow.bias = -.0006; key.shadow.normalBias = .006; key.target.position.set(0, .9, 0); scene.add(key, key.target);
    const r1 = new THREE.DirectionalLight(0x9fbcff, 1.5); r1.position.set(2.6, 2.2, -2.8); scene.add(r1); const r2 = new THREE.DirectionalLight(0xffc796, 1); r2.position.set(-2.8, 1.4, -2.4); scene.add(r2);
    disc = new THREE.Mesh(new THREE.CylinderGeometry(.62, .645, .035, 120), new THREE.MeshStandardMaterial({ color: 0x343a44, roughness: .38, metalness: 0 })); disc.position.y = -.0185; disc.receiveShadow = true; scene.add(disc);
    rim = new THREE.Mesh(new THREE.TorusGeometry(.632, .004, 10, 160), new THREE.MeshBasicMaterial({ color: 0xeaf2ff })); rim.rotation.x = Math.PI / 2; rim.position.y = -.004; scene.add(rim);
    const pd = new Float32Array(M.parts.length * 8); M.parts.forEach((q, i) => { const t = /tract|tendon|aponeuros|ligament/i.test(q[0]) ? 1 : 0; pd.set([q[2], q[3], q[4], q[8], q[5], q[6], q[7], t], i * 8); }); partTex = new THREE.DataTexture(pd, 2, M.parts.length, THREE.RGBAFormat, THREE.FloatType); partTex.needsUpdate = true;
    R.sk = rig(); R.u = { sA: { value: new THREE.Vector4() }, sB: { value: new THREE.Vector4() }, sC: { value: new THREE.Vector4() } }; R.root = new THREE.Group(); scene.add(R.root);
  }
  // Muscle and bone first (the default look), then the eyes and the skin.
  E.loading = track((async () => {
    if (!window.DecompressionStream) throw new Error('this browser cannot unpack the body (no DecompressionStream)');
    const [m] = await Promise.all([fetch('assets/anatomy/meta.json').then(r => { if (!r.ok) throw new Error(`assets/anatomy/meta.json: ${r.status}`); return r.json(); }), three()]);
    M = m; M.BI = Object.fromEntries(M.bones.map((b, i) => [b, i])); E.meta = M; init();
    await Promise.all([layer('bone'), layer('muscle'), layer('eye')]); E.loaded = true; E.ready = !E.lost;
  })().catch(e => { E.failed = e; throw e; }), 'anatomy');
  E.skinLoading = E.loading.then(() => track(layer('skin'), 'anatomy/skin'), () => {}).catch(() => {}); E.loading.catch(() => {});

  let pk = null, k = 1;
  // One picture: o = { w, h, ratio, p (params), ph, walk, skin, yaw, pit, shadows }. Returns the canvas, or null before it is ready.
  E.render = o => {
    if (!E.ready) return null;
    const W = Math.max(1, Math.round(o.w * o.ratio)), H = Math.max(1, Math.round(o.h * o.ratio));
    if (E.canvas.width !== W || E.canvas.height !== H) renderer.setSize(W, H, false);
    const key2 = JSON.stringify(o.p); if (key2 !== pk) { pk = key2; k = fit(M, o.p); setUni(R.u, o.p); }
    const z = pose(M, o.p, o.walk ? 1 : 0, o.ph); R.sk.boneMatrices.set(z.m); R.sk.boneTexture.needsUpdate = true; R.root.scale.setScalar(k); R.root.position.y = -z.lo * k;
    const skin = o.skin && !!meshes.skin;
    for (const q of ['bone', 'muscle']) if (meshes[q]) meshes[q].visible = !skin;
    if (meshes.skin) meshes.skin.visible = skin; if (meshes.ghost) meshes.ghost.visible = !skin; if (meshes.eye) meshes.eye.visible = o.eyes !== false;
    disc.visible = rim.visible = o.disc !== false;
    // o.head (v3, pick 8A): the camera comes close to the head instead of framing the whole body.
    const a = o.w / o.h, f = a < .72 ? .72 / a * .96 : 1, hq = o.head ? z.at('head', [0, 1.62, 0]) : null, hc = hq ? [hq[0] * k, (hq[1] - z.lo) * k, hq[2] * k] : [0, .74, 0], d = (o.head ? .95 : 4.15) * f, ty = hc[1];
    cam.aspect = a; cam.position.set(hc[0] + Math.sin(o.yaw) * Math.cos(o.pit) * d, ty + Math.sin(o.pit) * d, hc[2] + Math.cos(o.yaw) * Math.cos(o.pit) * d); cam.lookAt(hc[0], ty, hc[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    shared.uProbe.value = o.probe ? 1 : 0; renderer.setClearColor(0, 0); renderer.render(scene, cam); shared.uProbe.value = 0; E.renders++;
    E.last = { pose: z, k, w: o.w, h: o.h, skin, layers: Object.keys(meshes).filter(q => meshes[q].visible) };
    return E.canvas;
  };
  // Where a point on a rig bone (rest coordinates) is in the last picture, in CSS pixels.
  E.at = (bone, v) => { const l = E.last, q = l.pose.at(bone, v), s = new THREE.Vector3(q[0] * l.k, (q[1] - l.pose.lo) * l.k, q[2] * l.k).project(cam); return [(s.x * .5 + .5) * l.w, (.5 - s.y * .5) * l.h]; };
  // For the tests (o.probe draws what faces the camera white and the inside of a surface black): the pixels of the last picture (read in the same task as the render, before the page shows it).
  E.pixels = () => { const gl = renderer.getContext(), w = E.canvas.width, h = E.canvas.height, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return { w, h, b }; };
  E.setSkinSide = s => { E.skinSide = s; if (meshes.skin) { meshes.skin.material.side = sideOf(); meshes.skin.material.needsUpdate = true; } };
  return E;
}
