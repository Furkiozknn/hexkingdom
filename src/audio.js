// Bütün sesler WebAudio ile üretilir; ses dosyası yoktur.
import { Score } from './music.js';
let ac, out, score, vol = .8, mood = [false, 0];
const now = () => ac.currentTime;
export function initAudio() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); out.gain.value = vol; score = new Score(ac, out); score.mood(...mood);
    setInterval(() => { if (vol && ac.state === 'running') score.fill(ac.currentTime + .45); }, 120);
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); addEventListener('pointerdown', () => { if (ac.state !== 'running') ac.resume(); }); // arka planda susar
  } catch { ac = null; } }
export function setMuted(v) { vol = v; if (ac) out.gain.setTargetAtTime(v, now(), .05); }
function tone(f, d, { type = 'sine', v = .2, to, at = 0, dst = out, a = .005 } = {}) { const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .02); }
let nb; function noise(d, { f = 1000, q = 1, v = .2, at = 0, to, type = 'bandpass' } = {}) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = now() + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); }
const S = {
  tile() { noise(.35, { f: 500, to: 180, v: .5, q: .7 }); tone(110, .22, { v: .4, to: 60 }); noise(.5, { f: 2400, to: 700, v: .1, at: .1 }); },
  build() { [0, .13, .26].forEach((a, i) => { noise(.06, { f: 1800 + i * 300, v: .35, at: a, q: 3 }); tone(220 + i * 40, .09, { type: 'triangle', v: .25, at: a }); }); },
  coin() { tone(1180, .1, { type: 'triangle', v: .12 }); tone(1760, .22, { type: 'triangle', v: .12, at: .07 }); },
  card() { noise(.09, { f: 3200, to: 1500, v: .14, q: .8 }); }, no() { tone(160, .16, { type: 'square', v: .06, to: 120 }); },
  arrow() { noise(.11, { f: 2600, to: 1200, v: .1, q: 2 }); }, rock() { noise(.25, { f: 300, v: .25 }); tone(90, .3, { v: .22, to: 50 }); }, frost() { tone(1300, .28, { type: 'sine', v: .07, to: 520 }); }, hex() { tone(300, .3, { type: 'sawtooth', v: .045, to: 120 }); },
  bone() { tone(700 + Math.random() * 400, .05, { type: 'square', v: .045 }); noise(.05, { f: 1900, v: .13, q: 4 }); },
  bones() { [0, .05, .11, .16].forEach(a => tone(500 + Math.random() * 700, .05, { type: 'square', v: .04, at: a })); },
  boom() { tone(75, .5, { v: .5, to: 32 }); noise(.45, { f: 260, to: 80, v: .5, q: .5 }); }, thud() { tone(95, .2, { v: .28, to: 50 }); noise(.12, { f: 400, v: .2 }); },
  night() { [0, .5].forEach(a => { tone(146, 1.3, { type: 'sawtooth', v: .07, at: a, a: .15 }); tone(220, 1.3, { type: 'sawtooth', v: .05, at: a, a: .15 }); }); tone(55, 2, { v: .3, at: .1 }); },
  dawn() { [392, 494, 587, 784].forEach((f, i) => tone(f, 1.1, { type: 'triangle', v: .13, at: i * .13 })); }, roar() { tone(85, 1.5, { type: 'sawtooth', v: .28, to: 38, a: .1 }); noise(1.5, { f: 420, to: 120, v: .4, q: .8 }); },
  lose() { [294, 262, 220, 147].forEach((f, i) => tone(f, 1.3, { type: 'sawtooth', v: .08, at: i * .35, a: .06 })); }, win() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, 1.4, { type: 'triangle', v: .15, at: i * .15 })); },
};
const gap = { arrow: .07, bone: .06, bones: .08, thud: .1, frost: .1, hex: .1, coin: .08 }, last = {};
export function sfx(n) { if (!ac || !vol || navigator.userActivation?.hasBeenActive === false) return; const t = now(); if (gap[n] && t - (last[n] || 0) < gap[n]) return; last[n] = t; S[n]?.(); }
export function setMood(night, heat = 0) { mood = [night, heat]; score?.mood(night, heat); }
