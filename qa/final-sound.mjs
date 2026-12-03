// Sound engine details on a fake audio clock: routing, fades, returning species, refusals. node qa/final-sound.mjs
// (The sound rule itself is in final-rules.mjs; what reaches the speakers is measured in final-smoke.js.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSound, FADE } from '../src/final/sound.js';

const many = [...Array(24).keys()].map(i => ({ id: 's' + i, start: 3, end: i ? 2 : 1 })); // all but the first leave at 2
const D = { species: many, notes: Object.fromEntries(many.map((s, i) => [s.id, 50 + i])), areas: [{ id: 'tools' }], outputs: [{ area: 'tools', time: 2.9 }] };
function rig(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let ctx; const nodes = [], count = { resume: 0 };
  const param = () => ({ value: 0, ramps: [], setValueAtTime() {}, linearRampToValueAtTime(v, at) { this.ramps.push([v, at]); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const make = type => { const n = { type_: type, to: [], gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), connect(d) { n.to.push(d); }, disconnect() { n.to = []; n.cut = ctx.currentTime; } }; nodes.push(n); return n; };
  const src = type => { const n = make(type); n.start = v => { n.from = v; }; n.stop = v => { n.until = v; }; return n; };
  class Ctx {
    constructor() { ctx = this; this.currentTime = 0; this.sampleRate = 800; this.state = 'running'; this.destination = make('destination'); }
    createGain() { return make('gain'); } createAnalyser() { return make('analyser'); } createConvolver() { return make('convolver'); } createBiquadFilter() { return make('filter'); } createDynamicsCompressor() { return make('compressor'); }
    createOscillator() { return src('osc'); } createBufferSource() { return src('buffer'); } createBuffer(k, n) { const d = new Float32Array(n); return { numberOfChannels: k, getChannelData: () => d }; }
    resume() { count.resume++; return new Promise(() => {}); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  }
  const s = createSound(D, Ctx); s.set(true);
  return { s, nodes, count, get ctx() { return ctx; }, pass(sec) { ctx.currentTime += sec; t.mock.timers.tick(sec * 1000); }, of: k => nodes.filter(n => n.type_ === k), into: d => nodes.filter(n => n.to.includes(d)) };
}

for (const kind of ['flute', 'symphony']) test(`${kind}: only the meter feeds the speakers, only the master feeds the meter`, t => {
  const x = rig(t); x.s.moved(2.5, kind); assert.ok(x.of('osc').length);
  const meter = x.of('analyser')[0]; assert.deepEqual(x.into(x.ctx.destination), [meter]); const up = x.into(meter); assert.equal(up.length, 1);
});
test('changing the instrument ends the old notes and fades the old run, without cutting it', t => {
  const x = rig(t); x.s.moved(2.5, 'flute'); const meter = x.of('analyser')[0], master = x.into(meter)[0], out = x.into(master)[0], old = x.of('osc').slice();
  x.pass(.1); const now = x.ctx.currentTime; x.s.moved(2.5, 'symphony');
  assert.ok(old.every(o => o.until <= now + FADE + 1e-9)); assert.ok(out.to.includes(master), 'cut at once'); assert.ok(out.gain.ramps.some(([v, at]) => v === 0 && at <= now + FADE + 1e-9), 'no fade of its own');
  x.pass(FADE + .11); assert.equal(out.to.length, 0);
});
test('♪ off, or three quick restarts, leave no old run connected', t => {
  const x = rig(t), meter = x.of('analyser')[0], master = x.into(meter)[0];
  for (let i = 0; i < 3; i++) { x.s.moved(2.5, 'flute'); x.pass(.05); x.s.close(); } x.pass(FADE + .11); assert.equal(x.into(master).length, 0); assert.equal(x.s.handle.queued, 0);
});
test('a species that leaves and returns does not stack a second breath', t => {
  const x = rig(t); for (let i = 0; i < 8; i++) { x.s.moved(2.5, 'flute'); x.pass(.15); } const n = x.of('osc').length;
  for (let i = 0; i < 3; i++) { x.s.moved(1.9, 'flute'); x.pass(.1); x.s.moved(2.5, 'flute'); x.pass(.1); } assert.equal(x.of('osc').length, n);
});
test('a context that does not start is asked once, not every frame', t => {
  const x = rig(t); x.ctx.state = 'suspended'; const n = x.count.resume; for (let i = 0; i < 60; i++) x.s.moved(2.5, 'flute'); assert.ok(x.count.resume - n <= 1, x.count.resume);
});
test('an audio error is said once, turns the sound off and never stops time', t => {
  const x = rig(t), said = []; t.mock.method(console, 'error', (...a) => said.push(a.join(' '))); x.ctx.createOscillator = () => { throw new Error('no more nodes'); };
  for (let i = 0; i < 5; i++) { assert.doesNotThrow(() => x.s.moved(2.5, 'flute')); x.pass(.02); } assert.equal(said.length, 1); x.pass(.4); assert.equal(x.s.on, false); assert.equal(x.s.handle, null);
});
