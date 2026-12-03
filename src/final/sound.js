// Sound: invented notes, computed here (no recordings). The bone flute (no. 2 of the globe gallery), one note per living
// species; while the symphony of mind is the main view, its seven instruments play instead.
// The rule: one master level after the reverb, open only while time moves. moved() keeps it open for HOLD seconds on the
// audio clock, so a hand that stops, a hidden tab or a stuck page closes it without anyone's help; close() does it now.
import { aliveAt } from './rules.js';

export const HOLD = .25, FADE = .1, AHEAD = .15, IDLE = 1; // after IDLE seconds of silence the audio itself sleeps
const JUST = [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8]; // pure intervals
export const hz = (n, sh = 0) => { const m = n - 60 + sh; return 261.63 * 2 ** Math.floor(m / 12) * JUST[((m % 12) + 12) % 12]; };
const even = n => 440 * 2 ** ((n - 69) / 12);
const hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// Each area of mind: its notes (pentatonic) and its pattern of sixteenths, which fills up as its signs appear.
const PART = { tools: { n: [60, 67], p: [0, 4, 8, 12, 6, 14, 2, 10] }, fire: { n: [48], p: [2, 10, 6, 14] }, diet: { n: [48, 55], p: [0, 8, 11] }, social: { n: [52, 57, 60], p: [0, 8, 4, 12] },
  language: { n: [67, 69, 72], p: [3, 7, 11] }, symbols: { n: [76, 79, 81, 84], p: [5, 13, 9, 1, 15, 7] }, culture: { n: [36, 43], p: [0, 6, 12] } };
const BEAT = 60 / 92 / 4;

// What sounds at sixteenth k: [area, note]. Pure, so the rules test can read it.
export function symphonyAt(D, T, k) {
  const out = [];
  for (const a of D.areas) { const all = D.outputs.filter(o => o.area === a.id), n = all.filter(o => T <= o.time + 1e-9).length, q = PART[a.id]; if (!n) continue;
    const i = q.p.slice(0, Math.max(1, Math.ceil(n / all.length * q.p.length))).indexOf(k % 16); if (i >= 0) out.push([a.id, q.n[(i + Math.floor(k / 16)) % q.n.length]]); }
  return out;
}

export function createSound(D, Ctx = globalThis.AudioContext || globalThis.webkitAudioContext, onFail = () => {}) {
  let c = null, master = null, meter = null, buf = null, noise = null, echo = null, run = null, blocked = false, refusal = '';

  function on() {
    c = new Ctx(); master = c.createGain(); master.gain.value = 0; meter = c.createAnalyser(); meter.fftSize = 2048; buf = new Float32Array(meter.fftSize); master.connect(meter); meter.connect(c.destination);
    const fill = (b, f) => { for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); f(d, k); } return b; }, sr = c.sampleRate;
    const nr = rng(31); noise = fill(c.createBuffer(1, sr * 2, sr), d => { for (let i = 0; i < d.length; i++) d[i] = nr() * 2 - 1; });
    const n = Math.floor(sr * 2.2); echo = fill(c.createBuffer(2, n, sr), (d, k) => { const r = rng(91 + k); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * (1 - i / n) ** 3; });
    wake(true); rest();
  }
  // Asked again at most twice a second while the browser refuses; a click (force) asks at once.
  let asleep = false, asked = -1e9, idle = 0;
  function rest() { clearTimeout(idle); idle = setTimeout(() => { if (!c || run) return; asleep = true; asked = -1e9; c.suspend().catch(e => console.warn('sound not paused:', e.message)); }, IDLE * 1000); }
  function wake(force) { if (c.state === 'running' && !asleep) return; const now = performance.now(); if (!force && now - asked < 500) return; asked = now; asleep = false; const ctx = c; c.resume().then(() => { refusal = ''; if (c === ctx && !run) guard(rest)(); }, e => { const m = String(e?.message || e); if (c && m !== refusal) { refusal = m; console.warn('sound not started:', m); } }); } // the browser wants a click first; the next move tries again
  function off() { if (!c) return; close(); dying.clear(); clearTimeout(idle); asleep = false; asked = -1e9; const old = c; c = null; setTimeout(() => old.close().catch(e => console.warn('sound not closed:', e.message)), (FADE + .1) * 1000); }

  // A run is one stretch of moving time with its own reverb, so no echo of an earlier stretch is heard in the next.
  // A run that is closing keeps fading beside the next one, so nothing is cut with a click.
  const dying = new Set();
  function drop(r) { clearTimeout(r.timer); dying.delete(r); r.out.disconnect(); }
  function open(kind) {
    clearTimeout(idle); for (const r of dying) { const p = r.out.gain, t = c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + .03); }
    const inp = c.createGain(), out = c.createGain();
    if (kind === 'flute') {
      const dry = c.createGain(), cv = c.createConvolver(), lp = c.createBiquadFilter(), wet = c.createGain(), cp = c.createDynamicsCompressor();
      cv.buffer = echo; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = .35; dry.gain.value = 1 - .35 * .5; cp.threshold.value = -14; cp.ratio.value = 5; out.gain.value = 1.05;
      inp.connect(dry); dry.connect(cp); inp.connect(cv); cv.connect(lp); lp.connect(wet); wet.connect(cp); cp.connect(out);
    } else { const cp = c.createDynamicsCompressor(); inp.gain.value = 1.1; inp.connect(cp); cp.connect(out); }
    out.connect(master); const now = c.currentTime;
    run = { kind, inp, out, next: new Map(), step: 0, at: now + .05, kept: now, live: new Set(), timer: 0 };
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

  function voice(r, src, at, end) { r.live.add(src); src.onended = () => r.live.delete(src); src.start(at); src.stop(end); return src; }
  const osc = (f, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const band = (f, q) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
  const hiss = () => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; return s; };

  // A breath: a tone that slides into tune and wavers, a faint octave and air around it.
  function breath(r, f, at, v, len) {
    const g = c.createGain(), o = osc(f), o2 = osc(f * 2.003, 'triangle'), g2 = gain(.12), vb = osc(4.6), vg = c.createGain(), n = hiss(), bp = band(f * 1.02, 7), ng = gain(1.1);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + len * .18); g.gain.linearRampToValueAtTime(v * .75, at + len * .6); g.gain.linearRampToValueAtTime(.0001, at + len);
    o.frequency.setValueAtTime(f * .975, at); o.frequency.linearRampToValueAtTime(f, at + .18); o.frequency.linearRampToValueAtTime(f * .99, at + len);
    vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(f * .008, at + len * .6); vb.connect(vg); vg.connect(o.frequency);
    n.connect(bp); bp.connect(ng); ng.connect(g); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(r.inp);
    for (const s of [o, o2, vb, n]) voice(r, s, at, at + len + .1);
  }
  function flute(r, T, now) {
    const alive = D.species.filter(s => aliveAt(s, T)), v = 1 / Math.sqrt(Math.max(1, alive.length));
    // a species that ends and comes back (a hand wiggling over its edge) keeps its place: no second breath on top of the first
    const lead = r.next.size === 0; // the first breath comes at once, the others join within a second
    alive.forEach((s, k) => { const i = D.species.indexOf(s), note = D.notes[s.id]; let at = r.next.get(s.id); if (at === undefined || at < now - .3) at = now + .03 + (lead && !k ? 0 : hash(i + 17) * .9);
      while (at < now + AHEAD) { breath(r, hz(note, note > 84 ? -12 : 0), Math.max(at, now), v * .13, 2.4 + hash(i + 9) * 1.4); at += 3.6 + hash(i) * 2.4; }
      r.next.set(s.id, at); });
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

  // Time has just moved to T, and a main view of this kind is open.
  function moved(T, kind) {
    if (!c || blocked) return; wake(); if (asleep || c.state !== 'running') return; // nothing is queued for later
    const now = c.currentTime; if (run && (run.kind !== kind || now >= run.kept + HOLD)) close();
    if (run) keep(now); else open(kind);
    clearTimeout(run.timer); run.timer = setTimeout(guard(close), HOLD * 1000);
    (kind === 'symphony' ? symphony : flute)(run, T, now);
  }

  const handle = () => { const ctx = c, m = meter, b = buf; return { // the sound as it leaves for the speakers; a handle outlives ♪ off
    level() { if (ctx.state !== 'running') return 0; m.getFloatTimeDomainData(b); let x = 0; for (const v of b) x = Math.max(x, Math.abs(v)); return x; },
    get state() { return ctx.state; }, get open() { return c === ctx && !!run; }, get kind() { return c === ctx && run ? run.kind : null; }, get queued() { return c === ctx ? (run?.live.size || 0) + [...dying].reduce((n, r) => n + r.live.size, 0) : 0; } }; };
  let shown = null;
  // Sound that breaks must not stop Play: it is said once and the sound is off.
  function fail(e) { console.error('sound stopped:', e); const old = c; clearTimeout(idle); if (run) clearTimeout(run.timer); for (const r of dying) clearTimeout(r.timer); dying.clear(); c = run = shown = null; asleep = false; asked = -1e9;
    if (old) old.close().catch(q => console.warn('sound not closed:', q.message)); onFail(); }
  function guard(fn) { return (...a) => { try { fn(...a); } catch (e) { fail(e); } }; }
  return { available: !!Ctx, moved: guard(moved), close: guard(close), ready: guard(() => { if (c && !blocked) wake(true); if (c && !run) rest(); }), block: guard(v => { blocked = v; if (v) close(); }),
    set: guard(v => { if (v === !!c) return; if (v) { on(); shown = handle(); } else { off(); shown = null; } }), get on() { return !!c; }, get handle() { return shown; } };
}
