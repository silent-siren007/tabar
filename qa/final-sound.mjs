// Sound engine details on a fake audio clock: routing, fades, held notes and their levels, refusals. node qa/final-sound.mjs
// (The sound rule itself is in final-rules.mjs; what reaches the speakers is measured in final-smoke.js.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSound, createLevels, FADE, EPS, RAMP } from '../src/final/sound.js';

const many = [...Array(24).keys()].map(i => ({ id: 's' + i, start: 3, end: i ? 2 : 1 })); // all but the first leave at 2
const D = { species: many, sp: id => many.find(s => s.id === id), notes: Object.fromEntries(many.map((s, i) => [s.id, 50 + i])), areas: [{ id: 'tools' }], outputs: [{ area: 'tools', time: 2.9 }] };
function rig(t, level) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let ctx; const nodes = [], count = { resume: 0 };
  const param = () => ({ value: 0, ramps: [], targets: [], setValueAtTime() {}, linearRampToValueAtTime(v, at) { this.ramps.push([v, at]); }, exponentialRampToValueAtTime() {}, setTargetAtTime(v, at, k) { this.targets.push([v, at, k]); }, cancelScheduledValues() {} });
  const make = type => { const n = { type_: type, to: [], gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), connect(d) { n.to.push(d); return d; }, disconnect() { n.to = []; n.cut = ctx.currentTime; } }; nodes.push(n); return n; };
  const src = type => { const n = make(type); n.start = v => { n.from = v; }; n.stop = v => { n.until = v; }; n.setPeriodicWave = w => { n.wave = w; }; return n; };
  class Ctx {
    constructor() { ctx = this; this.currentTime = 0; this.sampleRate = 800; this.state = 'running'; this.destination = make('destination'); }
    createGain() { return make('gain'); } createAnalyser() { return make('analyser'); } createConvolver() { return make('convolver'); } createBiquadFilter() { return make('filter'); } createDynamicsCompressor() { return make('compressor'); }
    createOscillator() { return src('osc'); } createBufferSource() { return src('buffer'); } createBuffer(k, n) { const d = new Float32Array(n); return { numberOfChannels: k, getChannelData: () => d }; } createPeriodicWave() { return { wave: 1 }; }
    resume() { count.resume++; return new Promise(() => {}); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  }
  const s = createSound(D, Ctx, undefined, level); s.set(true);
  return { s, nodes, count, get ctx() { return ctx; }, pass(sec) { ctx.currentTime += sec; t.mock.timers.tick(sec * 1000); }, of: k => nodes.filter(n => n.type_ === k), into: d => nodes.filter(n => n.to.includes(d)) };
}
// the note of a species: the oscillator whose frequency is set to its pitch, and the gain it feeds
const tone = (x, n) => x.of('osc').filter(o => o.wave && Math.abs(o.frequency.value - 440 * 2 ** ((n - 69) / 12)) < 1e-6);
const lastTarget = g => g.gain.targets.at(-1)?.[0] ?? g.gain.value;

for (const kind of ['held', 'symphony']) test(`${kind}: only the meter feeds the speakers, only the master feeds the meter`, t => {
  const x = rig(t); x.s.moved(2.5, kind); assert.ok(x.of('osc').length);
  const meter = x.of('analyser')[0]; assert.deepEqual(x.into(x.ctx.destination), [meter]); const up = x.into(meter); assert.equal(up.length, 1);
});
test('changing the instrument ends the old notes and fades the old run, without cutting it', t => {
  const x = rig(t); x.s.moved(2.5, 'held'); const meter = x.of('analyser')[0], master = x.into(meter)[0], out = x.into(master)[0], old = x.of('osc').slice();
  x.pass(.1); const now = x.ctx.currentTime; x.s.moved(2.5, 'symphony');
  assert.ok(old.every(o => o.until <= now + FADE + 1e-9)); assert.ok(out.to.includes(master), 'cut at once'); assert.ok(out.gain.ramps.some(([v, at]) => v === 0 && at <= now + FADE + 1e-9), 'no fade of its own');
  x.pass(FADE + .11); assert.equal(out.to.length, 0);
});
test('♪ off, or three quick restarts, leave no old run connected', t => {
  const x = rig(t), meter = x.of('analyser')[0], master = x.into(meter)[0];
  for (let i = 0; i < 3; i++) { x.s.moved(2.5, 'held'); x.pass(.05); x.s.close(); } x.pass(FADE + .11); assert.equal(x.into(master).length, 0); assert.equal(x.s.handle.queued, 0);
});
// replaces "a species that leaves and returns does not stack a second breath"
test('held: one note per living species, held, however often a species leaves and returns', t => {
  const x = rig(t); for (let i = 0; i < 8; i++) { x.s.moved(2.5, 'held'); x.pass(.02); }
  for (const [i, s] of many.entries()) assert.equal(tone(x, D.notes[s.id]).length, 1, s.id);
  const n = x.of('osc').length; assert.ok(x.of('osc').every(o => o.until === undefined), 'a held note has no end while time moves');
  for (let i = 0; i < 6; i++) { x.s.moved(1.9, 'held'); x.pass(.02); x.s.moved(2.5, 'held'); x.pass(.02); } assert.equal(x.of('osc').length, n);
});
test('held: no note for a species that is not alive', t => {
  const x = rig(t); for (let i = 0; i < 5; i++) { x.s.moved(1.5, 'held'); x.pass(.02); }
  assert.equal(tone(x, D.notes.s0).length, 1); assert.equal(tone(x, D.notes.s5).length, 0);
});
test('held: each note follows the same level as its string, and reaches 0 with it', t => {
  const lv = { s0: 1, s1: .5 }, x = rig(t, s => lv[s.id] || 0); x.s.moved(2.5, 'held'); x.pass(.02);
  const g = id => tone(x, D.notes[id])[0].to[0], a = lastTarget(g('s0')), b = lastTarget(g('s1'));
  assert.ok(a > 0 && b > 0); assert.ok(Math.abs(b / a / .5 - 1) < .05, `${a} ${b}`); // half the level, half the gain (two notes a semitone apart)
  lv.s1 = 0; x.s.follow(); assert.equal(lastTarget(g('s1')), 0); assert.ok(g('s1').gain.targets.at(-1)[2] <= .03, 'the gain follows within a frame or two');
  lv.s0 = 0; x.s.follow(); assert.equal(lastTarget(g('s0')), 0);
});
test('levels: a species ramps in and out in RAMP seconds; below ε within 0.3 s of its end', () => {
  assert.ok(RAMP <= .3 && EPS > 0 && EPS < .05);
  const L = createLevels(D); L.update(2.5, 0); assert.equal(L.get('s1'), 1, 'the first look is not a ramp'); assert.equal(L.moving, false);
  let sec = 0; L.update(1.5, 0); while (L.get('s1') >= EPS && sec < 1) { L.update(1.5, 1 / 60); sec += 1 / 60; } assert.ok(sec <= .3, sec); assert.equal(L.get('s0'), 1);
  for (let k = 0; k < 30; k++) L.update(1.5, 1 / 60); assert.equal(L.get('s1'), 0); assert.equal(L.moving, false);
  L.update(2.5, 1 / 60); assert.ok(L.get('s1') > 0 && L.get('s1') < 1 && L.moving); assert.deepEqual(Object.keys(L.all()).length, 24);
  L.update(1.5, 10); assert.equal(L.get('s1'), 0, 'a long gap between frames finishes the ramp');
});
test('a context that does not start is asked once, not every frame', t => {
  const x = rig(t); x.ctx.state = 'suspended'; const n = x.count.resume; for (let i = 0; i < 60; i++) x.s.moved(2.5, 'held'); assert.ok(x.count.resume - n <= 1, x.count.resume);
});
test('an audio error is said once, turns the sound off and never stops time', t => {
  const x = rig(t), said = []; t.mock.method(console, 'error', (...a) => said.push(a.join(' '))); x.ctx.createOscillator = () => { throw new Error('no more nodes'); };
  for (let i = 0; i < 5; i++) { assert.doesNotThrow(() => x.s.moved(2.5, 'held')); assert.doesNotThrow(() => x.s.follow()); x.pass(.02); } assert.equal(said.length, 1); x.pass(.4); assert.equal(x.s.on, false); assert.equal(x.s.handle, null);
});
