// The dashboard's pick table (plan, "What a pick does") and its time, checked without a browser.
// Run: node qa/final-rules.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { load, resolve, focusOf, stepMoment, known } from '../src/final/rules.js';
import { toPos, toTime, onLine, round10, label } from '../src/final/time.js';
import { parse, write, makeMain, fresh } from '../src/final/state.js';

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
