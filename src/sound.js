// Every sound is synthesised with Web Audio: oscillators and filtered noise, no audio files.
let ctx = null, master = null, noise = null, wind = null, on = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
  const n = ctx.sampleRate * 2; noise = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
const live = () => on && ctx && ctx.state === 'running';
function env(t, peak, attack, hold) {
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + attack + hold);
  g.connect(master); return g;
}
function tone(f, f1, dur, gain, type = 'sine', at = 0) {
  if (!live()) return; const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(env(t, gain, .006, dur)); o.start(t); o.stop(t + dur + .05);
}
function hiss(f, f1, q, dur, gain, attack = .004, kind = 'bandpass', at = 0) {
  if (!live()) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
  const b = ctx.createBiquadFilter(); b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f, t);
  if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + attack + dur);
  s.connect(b); b.connect(env(t, gain, attack, dur)); s.start(t, Math.random() * 1.5); s.stop(t + attack + dur + .05);
}

export const sound = {
  get on() { return on; },
  set(v) { on = v; if (v) { ensure(); if (ctx && ctx.state !== 'running') ctx.resume(); } else this.wind(false); },
  tap() { tone(520, 700, .05, .05, 'triangle'); },
  step(hard) { hiss(160, 70, .8, .07, hard ? .2 : .11, .003, 'lowpass'); },
  hoof() { hiss(900, 300, 2, .035, .07); tone(140, 80, .04, .05); },
  breath(out, effort) { hiss(out ? 900 : 1500, out ? 500 : 1900, .7, .16 + .1 * (1 - effort), .025 + .07 * effort, .05); },
  pant() { hiss(2100, 1300, 1.4, .07, .06, .02); },
  heart() { tone(62, 40, .09, .28); tone(54, 36, .08, .2, 'sine', .13); },
  good() { [523, 659, 784].forEach((f, i) => tone(f, 0, .22, .07, 'triangle', i * .09)); },
  bad() { tone(220, 150, .3, .08, 'triangle'); },
  wind(start, hot) {
    if (wind) { const w = wind; wind = null; try { w.g.gain.setTargetAtTime(.0001, ctx.currentTime, .3); setTimeout(() => { w.s.stop(); w.l.stop(); }, 900); } catch (e) {} }
    if (!start || !live()) return;
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = hot ? 420 : 620; b.Q.value = 1.4;
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = .17; lg.gain.value = 140; l.connect(lg); lg.connect(b.frequency);
    const g = ctx.createGain(); g.gain.value = .0001; g.gain.setTargetAtTime(.02, ctx.currentTime, .8);
    s.connect(b); b.connect(g); g.connect(master); s.start(); l.start(); wind = { s, l, g };
  }
};
