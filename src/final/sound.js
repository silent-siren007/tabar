// Sound: invented notes, computed here (no recordings). In every pane and view one held note per living species, as in the
// gallery: its loudness is the species' level, the same number that makes its string vibrate in Harmony. When the symphony of
// mind is the main view its seven instruments play instead (round 2, Al: sound in every view while time moves).
// The rule: one master level after all voices, open only while time moves. moved() keeps it open for HOLD seconds on the
// audio clock, so a hand that stops, a hidden tab or a stuck page closes it without anyone's help; close() does it now.
import { aliveAt } from './rules.js';

export const HOLD = .25, FADE = .1, AHEAD = .15, IDLE = 1; // after IDLE seconds of silence the audio itself sleeps
const even = n => 440 * 2 ** ((n - 69) / 12);
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// Each area of mind: its notes (pentatonic) and its pattern of sixteenths, which fills up as its signs appear.
const PART = { tools: { n: [60, 67], p: [0, 4, 8, 12, 6, 14, 2, 10] }, fire: { n: [48], p: [2, 10, 6, 14] }, diet: { n: [48, 55], p: [0, 8, 11] }, social: { n: [52, 57, 60], p: [0, 8, 4, 12] },
  language: { n: [67, 69, 72], p: [3, 7, 11] }, symbols: { n: [76, 79, 81, 84], p: [5, 13, 9, 1, 15, 7] }, culture: { n: [36, 43], p: [0, 6, 12] } };
const BEAT = 60 / 92 / 4;

// Which instrument plays: the symphony when it is the main view, the held notes in every other pane and view.
export const soundKind = S => S.main === 'brain' && S.views.brain === 'symphony' ? 'symphony' : 'held';

// A species' level: 1 while it lives, 0 when not, moving between them in RAMP seconds. Its string vibrates with it and its
// note is as loud as it, so the eye and the ear read one number. Below EPS a string is still and a note is silent.
export const EPS = .01, RAMP = .25;
export function createLevels(D) {
  const v = {}; let first = true, moving = false;
  return {
    // dt: seconds since the last frame; a long gap finishes the ramp
    update(T, dt) { moving = false; const step = Math.min(1, Math.max(0, dt) / RAMP);
      for (const s of D.species) { const goal = aliveAt(s, T) ? 1 : 0, x = first ? goal : v[s.id];
        v[s.id] = goal > x ? Math.min(goal, x + step) : Math.max(goal, x - step); if (v[s.id] !== goal) moving = true; }
      first = false; },
    get: id => v[id] || 0, all: () => ({ ...v }), get moving() { return moving; } };
}

// What sounds at sixteenth k: [area, note]. Pure, so the rules test can read it.
export function symphonyAt(D, T, k) {
  const out = [];
  for (const a of D.areas) { const all = D.outputs.filter(o => o.area === a.id), n = all.filter(o => T <= o.time + 1e-9).length, q = PART[a.id]; if (!n) continue;
    const i = q.p.slice(0, Math.max(1, Math.ceil(n / all.length * q.p.length))).indexOf(k % 16); if (i >= 0) out.push([a.id, q.n[(i + Math.floor(k / 16)) % q.n.length]]); }
  return out;
}

// level(s, T): the species' level (main.js passes its shared levels; alone, a species is 1 while it lives).
export function createSound(D, Ctx = globalThis.AudioContext || globalThis.webkitAudioContext, onFail = () => {}, level = (s, T) => aliveAt(s, T) ? 1 : 0) {
  let c = null, master = null, meter = null, buf = null, noise = null, wave = null, run = null, blocked = false, refusal = '';

  function on() {
    c = new Ctx(); master = c.createGain(); master.gain.value = 0; meter = c.createAnalyser(); meter.fftSize = 2048; buf = new Float32Array(meter.fftSize); master.connect(meter); meter.connect(c.destination);
    const fill = (b, f) => { for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); f(d, k); } return b; }, sr = c.sampleRate;
    const nr = rng(31); noise = fill(c.createBuffer(1, sr * 2, sr), d => { for (let i = 0; i < d.length; i++) d[i] = nr() * 2 - 1; });
    wave = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, .34, .16, .06])); // the gallery's soft timbre
    wake(true); rest();
  }
  // Asked again at most twice a second while the browser refuses; a click (force) asks at once.
  let asleep = false, asked = -1e9, idle = 0;
  function rest() { clearTimeout(idle); idle = setTimeout(() => { if (!c || run) return; asleep = true; asked = -1e9; c.suspend().catch(e => console.warn('sound not paused:', e.message)); }, IDLE * 1000); }
  function wake(force) { if (c.state === 'running' && !asleep) return; const now = performance.now(); if (!force && now - asked < 500) return; asked = now; asleep = false; const ctx = c; c.resume().then(() => { refusal = ''; if (c === ctx && !run) guard(rest)(); }, e => { const m = String(e?.message || e); if (c && m !== refusal) { refusal = m; console.warn('sound not started:', m); } }); } // the browser wants a click first; the next move tries again
  function off() { if (!c) return; close(); dying.clear(); clearTimeout(idle); asleep = false; asked = -1e9; const old = c; c = null; setTimeout(() => old.close().catch(e => console.warn('sound not closed:', e.message)), (FADE + .1) * 1000); }

  // A run is one stretch of moving time with its own voices, so nothing of an earlier stretch is heard in the next.
  // A run that is closing keeps fading beside the next one, so nothing is cut with a click.
  const dying = new Set();
  function drop(r) { clearTimeout(r.timer); dying.delete(r); r.out.disconnect(); }
  function open(kind) {
    clearTimeout(idle); for (const r of dying) { const p = r.out.gain, t = c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + .03); }
    const inp = c.createGain(), out = c.createGain();
    if (kind === 'held') { const lp = c.createBiquadFilter(), cp = c.createDynamicsCompressor(); lp.type = 'lowpass'; lp.frequency.value = 2600; inp.connect(lp); lp.connect(cp); cp.connect(out); }
    else { const cp = c.createDynamicsCompressor(); inp.gain.value = 1.1; inp.connect(cp); cp.connect(out); }
    out.connect(master); const now = c.currentTime;
    run = { kind, inp, out, notes: new Map(), step: 0, at: now + .05, kept: now, live: new Set(), timer: 0, T: null };
    const p = master.gain; p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(1, now + .05); p.setValueAtTime(1, now + HOLD); p.linearRampToValueAtTime(0, now + HOLD + FADE);
  }
  function keep(now) { // push the closing further away; never so soon that it cuts the opening ramp
    if (now < run.kept + .07) return; run.kept = now; const p = master.gain; p.cancelScheduledValues(now); p.setValueAtTime(1, now + HOLD); p.linearRampToValueAtTime(0, now + HOLD + FADE);
  }
  function close() {
    if (!run) return; const r = run, now = c.currentTime, end = now + FADE, p = master.gain; run = null; clearTimeout(r.timer); rest();
    if (now < r.kept + HOLD) { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(0, end); }
    for (const s of r.live) s.stop(end); // also ends the notes that have not begun
    dying.add(r); r.timer = setTimeout(() => drop(r), (FADE + .1) * 1000);
  }

  function voice(r, src, at, end) { r.live.add(src); src.onended = () => r.live.delete(src); src.start(at); if (end !== undefined) src.stop(end); return src; }
  const osc = (f, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const band = (f, q) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
  const hiss = () => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; return s; };

  // Held notes, as in the gallery: one voice per species, made when it first sounds in this run and held until the run
  // closes. Its gain follows the species' level; the loudness is shared out so many voices are not louder than one.
  function held(r, T, now) {
    const lv = D.species.map(s => level(s, T)), norm = Math.sqrt(Math.max(1, lv.reduce((a, b) => a + b, 0)));
    D.species.forEach((s, i) => { let v = r.notes.get(s.id); if (!v) { if (lv[i] <= EPS) return; const f = even(D.notes[s.id]), o = osc(f), g = gain(0), lfo = osc(4.2), lg = gain(f * .0025);
        o.setPeriodicWave(wave); lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(r.inp); voice(r, o, now); voice(r, lfo, now); v = { g, k: (261 / Math.max(130, f)) ** .35, to: 0 }; r.notes.set(s.id, v); }
      const to = lv[i] > EPS ? lv[i] * v.k * .16 / norm : 0; if (Math.abs(to - v.to) > 1e-4 || (to === 0 && v.to !== 0)) { v.to = to; v.g.gain.setTargetAtTime(to, now, .015); } });
  }

  // a: attack, d: decay, as in the gallery
  function strike(r, id, n, at) {
    const f = even(n), g = c.createGain(), env = (v, a, d) => { g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); }; g.connect(r.inp);
    const o = osc(f, { tools: 'square', social: 'triangle', language: 'sawtooth', culture: 'triangle' }[id] || 'sine'); let dur = .4, to = g;
    if (id === 'tools') { env(.05, .004, .09); dur = .12; }
    else if (id === 'fire') { const b = hiss(), fl = band(1500, 1), q = c.createGain(); q.gain.setValueAtTime(.12, at); q.gain.linearRampToValueAtTime(0, at + .05); b.connect(fl); fl.connect(q); q.connect(r.inp); voice(r, b, at, at + .06); env(.03, .01, .1); }
    else if (id === 'diet') env(.16, .005, .35);
    else if (id === 'social') { env(.07, .12, .9); dur = 1.2; }
    else if (id === 'language') { const fl = band(700, 5); fl.frequency.setValueAtTime(700, at); fl.frequency.linearRampToValueAtTime(1300, at + .18); fl.connect(g); to = fl; env(.2, .03, .22); }
    else if (id === 'symbols') { const m = osc(f * 2.76), mg = gain(f * .8); m.connect(mg); mg.connect(o.frequency); voice(r, m, at, at + 1.4); env(.06, .003, 1.1); dur = 1.3; }
    else { env(.22, .02, .8); dur = 1; }
    o.connect(to); voice(r, o, at, at + dur + .15);
  }
  function symphony(r, T, now) {
    if (r.at < now - .5) r.at = now + .05;
    while (r.at < now + AHEAD) { for (const [id, n] of symphonyAt(D, T, r.step)) strike(r, id, n, Math.max(r.at, now)); r.at += BEAT; r.step++; }
  }

  // Time has just moved to T; kind: the instrument of the main view.
  function moved(T, kind) {
    if (!c || blocked) return; wake(); if (asleep || c.state !== 'running') return; // nothing is queued for later
    const now = c.currentTime; if (run && (run.kind !== kind || now >= run.kept + HOLD)) close();
    if (run) keep(now); else open(kind);
    clearTimeout(run.timer); run.timer = setTimeout(guard(close), HOLD * 1000);
    run.T = T; (kind === 'symphony' ? symphony : held)(run, T, now);
  }
  // Every frame: the held notes follow the levels also while the hand rests (the gate is still open for HOLD).
  function follow() { if (c && run && run.kind === 'held' && c.state === 'running') held(run, run.T, c.currentTime); }

  const handle = () => { const ctx = c, m = meter, b = buf; return { // the sound as it leaves for the speakers; a handle outlives ♪ off
    level() { if (ctx.state !== 'running') return 0; m.getFloatTimeDomainData(b); let x = 0; for (const v of b) x = Math.max(x, Math.abs(v)); return x; },
    get state() { return ctx.state; }, get open() { return c === ctx && !!run; }, get kind() { return c === ctx && run ? run.kind : null; }, get queued() { return c === ctx ? (run?.live.size || 0) + [...dying].reduce((n, r) => n + r.live.size, 0) : 0; } }; };
  let shown = null;
  // Sound that breaks must not stop Play: it is said once and the sound is off.
  function fail(e) { console.error('sound stopped:', e); const old = c; clearTimeout(idle); if (run) clearTimeout(run.timer); for (const r of dying) clearTimeout(r.timer); dying.clear(); c = run = shown = null; asleep = false; asked = -1e9;
    if (old) old.close().catch(q => console.warn('sound not closed:', q.message)); onFail(); }
  function guard(fn) { return (...a) => { try { fn(...a); } catch (e) { fail(e); } }; }
  return { available: !!Ctx, moved: guard(moved), follow: guard(follow), close: guard(close), ready: guard(() => { if (c && !blocked) wake(true); if (c && !run) rest(); }), block: guard(v => { blocked = v; if (v) close(); }),
    set: guard(v => { if (v === !!c) return; if (v) { on(); shown = handle(); } else { off(); shown = null; } }), get on() { return !!c; }, get handle() { return shown; } };
}
