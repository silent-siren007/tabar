// The dashboard's pick table (plan, "What a pick does") and its time, checked without a browser.
// Run: node qa/final-rules.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { load, resolve, focusOf, stepMoment, known } from '../src/final/rules.js';
import { toPos, toTime, onLine, round10, label } from '../src/final/time.js';
import { parse, write, makeMain, fresh } from '../src/final/state.js';
import { fmtT, yearParts, state as lang } from '../src/i18n.js';

const read = f => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const D = load(read('index'), read('final')), TIMES = [7, 5, 3.3, 1.85, 1, .3, .1, .05, .04, .01, 0];
const inside = (s, T) => T <= s.start && T >= s.end;

test('species: time stays if alive, otherwise just inside the nearest end', () => {
  for (const s of D.species) for (const T of TIMES) {
    const r = resolve(D, { type: 'sp', id: s.id }, T);
    assert.deepEqual(r.species, [s.id]); assert.ok(inside(s, r.T), `${s.id} at ${T} -> ${r.T}`);
    if (inside(s, T)) assert.equal(r.T, T); else { const edge = T > s.start ? s.start : s.end; assert.ok(Math.abs(r.T - edge) <= edge * .006 && r.T !== edge, `${s.id} ${T} ${r.T}`); }
  }
});
test('Q6 Neanderthal at today: just inside 40,000 years, 1,450 cc, 160 cm', () => {
  const r = resolve(D, { type: 'sp', id: 'neanderthals' }, 0), f = focusOf(D, { type: 'sp', id: 'neanderthals' }, r.T);
  assert.ok(r.T > .04 && r.T < .0405); assert.equal(f.shown.length, 1); assert.equal(f.shown[0].cc, 1450); assert.equal(f.shown[0].h, 160); assert.equal(f.shown[0].alive, true);
});
test('Q7 site: own time; its species, or our line and "maker unknown"; outside its span is said', () => {
  for (const s of D.sites) for (const T of TIMES) {
    const r = resolve(D, { type: 'site', id: s.id }, T); assert.equal(r.T, s.time); assert.deepEqual(r.place, s.place);
    const f = focusOf(D, { type: 'site', id: s.id }, r.T);
    if (s.species.length) { assert.deepEqual(r.species, s.species); assert.deepEqual(f.species, s.species); assert.equal(f.shown.length, s.species.length); assert.equal(r.unknown, false); }
    else { assert.deepEqual(r.species, []); assert.equal(r.unknown, true); assert.deepEqual(f.species, [onLine(D.sp, s.time).near.id]); }
    assert.deepEqual(r.outside, s.species.filter(id => !inside(D.sp(id), s.time)));
  }
  assert.deepEqual(resolve(D, { type: 'site', id: 'sterkfontein' }, 1).outside, ['africanus']);
  assert.equal(resolve(D, { type: 'site', id: 'olduvai-gorge' }, 1).species.length, 3);
  assert.equal(resolve(D, { type: 'site', id: 'shangchen' }, 1).unknown, true);
});
test('output, moment, meeting: own time; maker if known, else our line', () => {
  for (const o of D.outputs) { const r = resolve(D, { type: 'out', id: o.id }, 5); assert.equal(r.T, o.time); assert.ok(r.unknown !== r.species.length > 0, o.id); }
  for (const m of D.moments) assert.equal(resolve(D, { type: 'm', id: m.id }, 5).T, m.time);
  for (const m of D.meetings) { const r = resolve(D, { type: 'mix', id: m.id }, 5); assert.equal(r.T, m.time); assert.deepEqual([...r.species].sort(), [...new Set(m.species)].sort()); }
  assert.equal(resolve(D, { type: 'out', id: 'lomekwian-stone-tools' }, 1).unknown, true);
  assert.deepEqual(resolve(D, { type: 'out', id: 'the-lion-man' }, 1).place, D.sites.find(s => s.id === 'hohlenstein-stadel').place);
  assert.deepEqual(resolve(D, { type: 'm', id: 'last-exit' }, 1).species, ['sapiens']);
  assert.deepEqual(resolve(D, { type: 'm', id: 'alone' }, 1).species, ['sapiens']);
  assert.equal(resolve(D, { type: 'm', id: 'bipedal' }, 1).place, null); // Laetoli is far younger than this moment
  const alt = D.meetings.find(m => m.time === .09); assert.deepEqual(resolve(D, { type: 'mix', id: alt.id }, 1).place, D.site('denisova-cave').place); // Denisova 11
  assert.ok(D.meetings.filter(m => m !== alt).every(m => resolve(D, { type: 'mix', id: m.id }, 1).place === null));
  assert.equal(D.meetings.find(m => m.time === .27).from, null); // "perhaps pre-sapiens", "exchanged": no direction claimed
  assert.equal(D.tools.length, 8); assert.ok(D.tools.every(x => known(D, { type: 'out', id: x.out })));
});
test('brain region and nothing: time unchanged, our line', () => {
  for (const T of TIMES) { for (const r of D.regions) { const x = resolve(D, { type: 'region', id: r.id }, T); assert.equal(x.T, T); assert.deepEqual(focusOf(D, { type: 'region', id: r.id }, T), focusOf(D, null, T)); }
    assert.equal(resolve(D, null, T).T, T); }
  assert.equal(D.regions.length, 6);
});
test('a species stays picked while time moves past it, marked not alive', () => {
  const f = focusOf(D, { type: 'sp', id: 'naledi' }, 1); assert.equal(f.shown[0].alive, false); assert.deepEqual(f.species, ['naledi']);
});
test('Q8 and Q9: our line', () => {
  assert.equal(round10(focusOf(D, null, .3).shown[0].cc), 1290); assert.equal(round10(focusOf(D, null, 7).shown[0].cc), 360);
  assert.equal(D.litAreas(7).length, 0); assert.equal(D.litAreas(0).length, 7);
});
test('time reaches today and comes back unchanged', () => {
  for (const T of TIMES) assert.ok(Math.abs(toTime(toPos(T)) - T) < 1e-9); assert.equal(toTime(1), 0); assert.equal(label(0), 'امروز'); assert.notEqual(label(.0003), 'امروز');
});
test('Back and Next', () => {
  let T = 7; const seen = [0]; for (let k = 0; k < 13; k++) { const i = stepMoment(D, T, 1); seen.push(i); T = D.moments[i].time; }
  assert.deepEqual(seen, [...Array(14).keys()]); assert.equal(stepMoment(D, T, 1), -1); assert.equal(stepMoment(D, 7, -1), -1);
  assert.equal(stepMoment(D, 0, -1), 13); assert.equal(stepMoment(D, .5, -1), D.moments.findIndex(m => m.time === 1));
});
test('state text round trip, every pick', () => {
  const spec = { panes: [{ id: 'globe', views: [{ id: 'all' }, { id: 'fog' }] }, { id: 'tree', views: [{ id: 'woven' }] }], known: p => known(D, p) };
  const picks = [null, ...[['sp', D.species], ['site', D.sites], ['out', D.outputs], ['m', D.moments], ['mix', D.meetings], ['region', D.regions]].flatMap(([type, l]) => l.map(x => ({ type, id: x.id })))];
  for (const pick of picks) { const S = { T: .0468, pick, main: 'tree', hidden: ['globe'], views: { globe: 'fog' } }; assert.deepEqual(parse(write(S), spec), S); }
  assert.ok(Math.abs(parse('?pick=sp:neanderthals', { ...spec, timeOf: p => resolve(D, p, 7).T }).T - .43) < .003); // a link with a pick but no time
  for (const bad of ['?t=', '?t=NaN', '?t=1e999', '?pick=sp:__proto__', '?pick=constructor:x', '?main=&hide=,,&v=.,.']) assert.deepEqual(parse(bad, spec), fresh());
  const S = { main: 'globe', hidden: ['tree'] }; makeMain(S, 'tree'); assert.deepEqual(S, { main: 'tree', hidden: [] });
  assert.equal(write(fresh(), '?x=1&t=3'), 'x=1&t=7&main=globe');
});

// ---- the sound rule on a fake audio clock (what reaches the speakers is measured in final-smoke.js)
const { createSound, symphonyAt, soundKind, HOLD, FADE } = await import('../src/final/sound.js');
function fakeAudio() {
  const all = { gains: [], ctx: null, params: [], sources: [] };
  class P { constructor(v = 0) { this.base = v; this.ev = []; }
    get value() { return this.at(all.ctx.currentTime); } set value(v) { this.base = v; }
    at(t) { let v = this.base, t0 = 0; for (const e of this.ev) { if (e.t <= t) { v = e.v; t0 = e.t; } else { if (e.ramp) v += (e.v - v) * (t - t0) / (e.t - t0); break; } } return v; }
    setValueAtTime(v, t) { this.ev.push({ v, t }); } linearRampToValueAtTime(v, t) { this.ev.push({ v, t, ramp: true }); } exponentialRampToValueAtTime(v, t) { this.ev.push({ v, t, ramp: true }); } setTargetAtTime(v, t) { this.ev.push({ v, t }); }
    cancelScheduledValues(t) { this.ev = this.ev.filter(e => e.t < t); } }
  const node = x => ({ gain: new P(1), frequency: new P(), Q: new P(), threshold: new P(), ratio: new P(), to: [], connect(n) { this.to.push(n); }, disconnect() { this.to = []; }, ...x });
  const source = (x = {}) => { const s = node({ from: Infinity, until: Infinity, start(t) { this.from = t; }, stop(t) { this.until = t; }, ...x }); all.sources.push(s); return s; };
  class Ctx { constructor() { all.ctx = this; this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = node(); }
    createGain() { const n = node(); if (all.broken) throw new Error('broken'); all.gains.push(n); if (!all.master) all.master = n; return n; } createAnalyser() { return node({ getFloatTimeDomainData(b) { b.fill(all.master.gain.value); } }); }
    createConvolver() { return node(); } createBiquadFilter() { return node(); } createDynamicsCompressor() { return node(); } createOscillator() { return source({ setPeriodicWave() {} }); } createPeriodicWave() { return {}; } createBufferSource() { return source(); }
    createBuffer(k, n) { const d = new Float32Array(n); return { numberOfChannels: k, getChannelData: () => d }; } resume() { if (this.state === 'closed') return Promise.reject(new Error('closed')); return new Promise(r => { all.granted = () => { this.state = 'running'; r(); }; if (!all.refuse) queueMicrotask(all.granted); }); } suspend() { if (this.state === 'closed') return Promise.reject(new Error('closed')); this.state = 'suspended'; return Promise.resolve(); } close() { this.state = 'closed'; return Promise.resolve(); } }
  return { Ctx, all };
}
function scene(t, kind = 'held', T = 1.85) {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { Ctx, all } = fakeAudio(), s = createSound(D, Ctx, () => { all.failed = (all.failed || 0) + 1; });
  const pass = sec => { for (let k = 0; k < Math.round(sec * 100); k++) { all.ctx.currentTime += .01; for (const q of all.sources) if (q.until <= all.ctx.currentTime && q.onended) { q.onended(); q.onended = null; } t.mock.timers.tick(10); } };
  const play = sec => { for (let k = 0; k < Math.round(sec * 50); k++) { s.moved(T, kind); pass(.02); } };
  const level = () => all.master.gain.value, live = () => all.sources.filter(q => q.until > all.ctx.currentTime).length;
  return { s, all, pass, play, level, live };
}
test('sound: off until asked, silent until time moves', t => {
  const { Ctx, all } = fakeAudio(), s = createSound(D, Ctx); s.moved(1, 'held'); assert.equal(all.ctx, null); assert.equal(s.handle, null);
  const x = scene(t); x.s.set(true); x.pass(2); assert.equal(x.level(), 0); assert.equal(x.all.sources.length, 0);
});
for (const kind of ['held', 'symphony']) for (const [how, act] of [['close', x => x.s.close()], ['hidden tab', x => x.s.block(true)], ['nothing moves', () => {}], ['♪ off', x => x.s.set(false)]])
  test(`sound: ${kind}, ${how}: level 0 within 0.5 s, every note ended, and it stays so`, async t => {
    const x = scene(t, kind, kind === 'held' ? 1.85 : .05); x.s.set(true); x.play(2); assert.equal(x.level(), 1); assert.ok(x.live() > 0); const h = x.s.handle;
    act(x); x.pass(.45); assert.equal(x.level(), 0); assert.equal(x.live(), 0); assert.equal(h.queued, 0); x.pass(5); assert.equal(x.level(), 0); assert.equal(x.live(), 0);
    if (how === 'hidden tab') { x.play(1); assert.equal(x.level(), 0); x.s.block(false); } if (how === '♪ off') { x.play(1); assert.equal(x.s.handle, null); return; }
    x.s.ready(); for (let k = 0; k < 5; k++) await null; // it slept meanwhile
    x.play(1); assert.equal(x.level(), 1); assert.ok(x.live() > 0);
  });
test('sound: a stuck page falls silent by the audio clock alone', t => {
  const x = scene(t); x.s.set(true); x.play(1); x.all.ctx.currentTime += HOLD + FADE + .01; assert.equal(x.level(), 0); // no timer ran
});
test('sound: the level never dips while time keeps moving, and follows the instrument', t => {
  const x = scene(t); x.s.set(true); x.play(.2); for (let k = 0; k < 100; k++) { x.play(.02); assert.equal(x.level(), 1); } assert.equal(x.s.handle.kind, 'held');
  const old = x.all.sources.filter(q => q.until > x.all.ctx.currentTime), from = x.all.sources.length; assert.ok(old.length);
  x.s.moved(.05, 'symphony'); assert.equal(x.s.handle.kind, 'symphony'); assert.ok(old.every(q => q.until <= x.all.ctx.currentTime + FADE + 1e-9), 'the held notes end');
  for (let k = 0; k < 50; k++) { x.s.moved(.05, 'symphony'); x.pass(.02); } assert.ok(x.all.sources.length > from); assert.equal(x.level(), 1);
});
test('sound: the symphony is silent before the first sign and fills up', () => {
  const n = T => [...Array(64).keys()].reduce((a, k) => a + symphonyAt(D, T, k).length, 0);
  assert.equal(n(7), 0); assert.ok(n(3.3) > 0); assert.ok(n(1) > n(3.3)); assert.ok(n(0) > n(1)); assert.equal(new Set([...Array(64).keys()].flatMap(k => symphonyAt(D, 0, k).map(q => q[0]))).size, 7);
});

test('sound: every voice goes through the master level', t => {
  for (const kind of ['held', 'symphony']) { const x = scene(t, kind, .05); x.s.set(true); x.play(2); t.mock.timers.reset(); let n = 0;
    const walk = (q, seen = new Set()) => { if (!q.to || seen.has(q) || q === x.all.master) return; seen.add(q); n++; assert.notEqual(q, x.all.ctx.destination); for (const r of q.to) walk(r, seen); };
    for (const q of x.all.sources) walk(q); assert.ok(n > 20); }
});
test('sound: the audio sleeps while silent and wakes when time moves', async t => {
  const x = scene(t), tick = async () => { for (let k = 0; k < 5; k++) await null; }; x.s.set(true); x.pass(2); assert.equal(x.s.handle.state, 'suspended');
  x.s.moved(1.85, 'held'); await tick(); assert.equal(x.s.handle.state, 'running'); assert.equal(x.s.handle.open, false); x.pass(1.5); assert.equal(x.s.handle.state, 'suspended', 'one move that only woke it');
  x.all.refuse = true; x.s.moved(1.85, 'held'); x.pass(3); x.all.granted(); await tick(); x.pass(1.5); assert.equal(x.s.handle.state, 'suspended', 'allowed late'); x.all.refuse = false;
  x.s.ready(); await tick(); x.play(.6); assert.equal(x.s.handle.state, 'running'); assert.equal(x.level(), 1);
  x.s.close(); x.pass(.3); assert.equal(x.level(), 0); x.pass(1.5); assert.equal(x.s.handle.state, 'suspended');
  const cw = console.warn; let warned = 0; console.warn = () => { warned++; }; try { x.s.set(false); x.pass(2); await tick(); } finally { console.warn = cw; } assert.equal(x.all.ctx.state, 'closed'); assert.equal(warned, 0);
});
test('sound: an exception never reaches Play; it is said once and the sound is off', t => {
  const x = scene(t), ce = console.error; let said = 0; console.error = () => { said++; }; try { x.s.set(true); x.all.broken = true; x.play(.5); assert.equal(x.s.on, false); assert.equal(x.s.handle, null); assert.equal(said, 1); assert.equal(x.all.failed, 1); x.s.close(); x.s.block(true); } finally { console.error = ce; }
});
test('sound: opening again right after closing lets the old run fade, it is not cut', t => {
  const x = scene(t); x.s.set(true); x.play(1); const outs = () => x.all.ctx && [...x.all.gains].filter(g => g.to.includes(x.all.master)); const old = outs()[0]; x.s.close(); x.pass(.02); x.s.moved(1.85, 'held');
  assert.ok(old.to.includes(x.all.master)); x.pass(.04); assert.equal(old.gain.value, 0); x.pass(.3); assert.ok(!old.to.length);
});
// replaces "wiggling over the edge of a species does not stack its breaths": a held note is one voice, whatever the hand does
test('sound: wiggling over the edge of a species keeps one held voice for it', t => {
  const s = D.species.find(q => q.id === 'neanderthals'), count = (A, B) => { const x = scene(t); x.s.set(true); for (let k = 0; k < 600; k++) { x.s.moved(k % 100 < 50 ? A : B, 'held'); x.pass(.02); } t.mock.timers.reset(); return x.all.sources.length; };
  const inside = count(s.end * 1.01, s.end * 1.01), wiggle = count(s.end * 1.01, s.end * .99); assert.ok(wiggle <= inside, `${wiggle} sources, ${inside} without the wiggle`);
});
// R2 (Al, 2026-12-05): sound in every pane and view while time moves; the symphony only when it is the main brain view
test('R2 sound: every pane and view has the held notes; the symphony only as the main brain view (V2-Q7, round 2)', () => {
  const k = (main, views = {}) => soundKind({ main, views });
  assert.equal(k('brain', { brain: 'symphony' }), 'symphony');
  for (const [m, v] of [['globe'], ['globe', { globe: 'cols' }], ['globe', { tree: 'harmony', brain: 'symphony' }], ['tree'], ['tree', { tree: 'harmony' }], ['tree', { tree: 'woven' }], ['tree', { tree: 'windows' }], ['brain'], ['brain', { brain: 'shape' }], ['body'], ['body', { brain: 'symphony' }]]) assert.equal(k(m, v), 'held', `${m} ${JSON.stringify(v)}`);
});

// ---- R2 globe: the two skins of Al's artifact, and a turn that follows time (no idle spin)
const R2G = async () => { const G = await import('../src/final/globe.js'), EX = await import('../src/final/explorer.js'); return { globe: G.globe, EX }; };
const angD = (a, b) => { const r = Math.PI / 180, v = ([lo, la]) => [Math.cos(la * r) * Math.cos(lo * r), Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r)], A = v(a), B = v(b); return Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])) / r; };
test('R2 globe: exactly the two modes of the artifact, «رد پا» and «ستون‌ها»', async () => {
  const { globe, EX } = await R2G();
  assert.deepEqual(globe.views.map(v => [v.id, v.name.fa, v.name.en]), [['steps', 'رد پا', 'Footsteps'], ['cols', 'ستون‌ها', 'Columns']]);
  assert.deepEqual(EX.MODES, { steps: { foot: 'lead', lamp: 'glow', cols: false, routes: true, fa: 'رد پا', en: 'Footsteps' }, cols: { foot: 'lead', lamp: 'navy', cols: true, routes: false, fa: 'ستون‌ها', en: 'Columns' } });
  for (const v of globe.views) assert.ok(v.note?.fa && v.note?.en, v.id);
  assert.deepEqual(globe.opts('steps').map(o => o.id), ['range', 'route', 'ice', 'borders']); assert.deepEqual(globe.opts('cols').map(o => o.id), ['range', 'ice', 'borders']);
});
function rigGlobe(globe, o = {}) {
  const own = globe.setup(D), pane = { own, main: true }, frame = (T, x = {}) => ({ T, t: 0, S: { pick: null, T }, D, focus: { line: true, species: [], shown: [] }, playing: false, still: false, view: 'steps', main: true, ...x });
  own.held = -1e9; return { own, pane, step: (T, x, n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) globe.step(dt, frame(T, x), pane); } };
}
test('R2 globe: the camera is a function of time, toward where things happen', async () => {
  const { EX, globe } = await R2G(), ex = globe.setup(D).ex, Ts = [7, 5, 3.3, 2.5, 1.85, 1.2, .8, .4, .2, .1, .06, .045, .02, .005];
  const ex2 = globe.setup(D).ex; // a pure function of time: a fresh globe asked in the other order gives the same angles
  const back = [...Ts].reverse().map(T => EX.camAt(ex2, T)).reverse(); Ts.forEach((T, i) => assert.deepEqual(EX.camAt(ex, T), back[i]));
  assert.ok(angD(EX.camAt(ex, 3.3), EX.camAt(ex, .045)) > 20, 'the camera moves with time');
  // where things happen (the artifact's camera, a smoothed mean of new sites and walking route heads): at every time a site that
  // appeared in the last stretch of time, or a route head walking now, is within 60° of the centre, well inside the visible disc
  // (the mean of far-apart events can sit between them: 55° at 10,000 years, between Göbekli Tepe and the Americas)
  for (let i = 0; i <= 400; i++) { const T = 7 * (1 - i / 400) ** 3, c = EX.camAt(ex, T), f = EX.fOf(T), near = [...ex.sites.filter(x => x.f <= f + 1e-9 && f - x.f < .12).map(x => x.s.place), ...ex.routes.map(q => EX.headAt(q, T)).filter(Boolean)];
    assert.ok(near.length && Math.min(...near.map(p => angD(c, p))) < 60, `${T}: ${c} ${Math.min(...near.map(p => angD(c, p)))}`); }
});
test('R2 globe: paused it does not spin; a new time turns it; a hold waits; reduced motion jumps', async () => {
  const { EX, globe } = await R2G();
  { const x = rigGlobe(globe); x.step(1.85, {}, 600); const a = [x.own.lon, x.own.lat]; x.step(1.85, {}, 600); assert.deepEqual([x.own.lon, x.own.lat], a, 'no idle spin while paused'); }
  for (const playing of [false, true]) { const x = rigGlobe(globe); x.step(3.3, { playing }, 2); const to = EX.camAt(x.own.ex, .045); x.step(.045, { playing }, 1);
    const d1 = angD([x.own.lon, x.own.lat], to); assert.ok(d1 > 1, 'eases, does not jump'); x.step(.045, { playing }, 400); assert.ok(angD([x.own.lon, x.own.lat], to) < .5, `${playing ? 'Play' : 'a drag'}: turns to the time's place`); }
  { const x = rigGlobe(globe); x.step(3.3, {}, 400); const a = [x.own.lon, x.own.lat]; x.own.held = performance.now(); x.step(.045, {}, 60); assert.deepEqual([x.own.lon, x.own.lat], a, 'a touch holds it'); }
  { const x = rigGlobe(globe); x.step(3.3, {}, 600); x.step(.045, {}, 5); x.own.held = performance.now(); const a = [x.own.lon, x.own.lat]; x.step(.045, {}, 60); assert.deepEqual([x.own.lon, x.own.lat], a, 'a touch in the middle of a turn stops it'); }
  { const x = rigGlobe(globe); x.step(3.3, { still: true }); x.step(.045, { still: true }); assert.ok(angD([x.own.lon, x.own.lat], EX.camAt(x.own.ex, .045)) < 1e-6, 'reduced motion: one step'); }
  { const x = rigGlobe(globe), s = D.site('shangchen'), pick = { type: 'site', id: s.id }, foc = { place: s.place, species: [], shown: [], line: true };
    x.step(s.time, { S: { pick, T: s.time }, focus: foc, still: true }); assert.ok(angD([x.own.lon, x.own.lat], [s.place[0], s.place[1] * .8]) < 1e-6, 'a pick turns to its place');
    x.step(1, { S: { pick, T: 1 }, focus: foc, still: true }); assert.ok(angD([x.own.lon, x.own.lat], EX.camAt(x.own.ex, 1)) < 1e-6, 'then moving time follows time'); }
});
test('times just under 1 million years round to the million form, never "1,000 thousand"', () => {
  const was = lang.lang;
  try { for (const [l, want] of [['en', '1 million years ago'], ['fa', '۱ میلیون سال پیش']]) { lang.lang = l;
    for (const T of [.999, .9976]) { assert.equal(fmtT(T), want, `${l} ${T}`); assert.equal(yearParts(T).join(' '), want, `${l} ${T} parts`); }
    assert.ok(!/1,000|۱٬۰۰۰/.test(fmtT(.9974)), fmtT(.9974)); } }
  finally { lang.lang = was; }
});
