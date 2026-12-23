// Oyunun müziği: notalar burada, çalgılar WebAudio ile o anda üretilir. Gündüz 7/8'lik ut ve kaval ezgisi, gece Re Hicaz'da davul, dem ve yaylı.
// Gece müziği kalabalığa göre yoğunlaşır (heat: 0 sakin, 1 kalabalık, 1.5 büyük canavar).
const hz = m => 440 * 2 ** ((m - 69) / 12);
const DAY = {
  beat: .232, len: 7,
  chords: [[50, 57, 62, 66], [50, 57, 62, 66], [43, 59, 62, 67], [50, 57, 62, 66], [48, 60, 64, 67], [43, 59, 62, 67], [45, 57, 61, 64], [50, 57, 62, 66]],
  pick: [[0, 0, .9], [1, 2, .5], [2, 3, .62], [3, 1, .72], [4, 2, .48], [5, 3, .66], [6, 2, .44]], // sekizlik, akorun kaçıncı sesi, kuvvet
  A: [[69, 3], [71, 2], [69, 2], [66, 5], [64, 2], [67, 3], [69, 2], [71, 2], [69, 7], [72, 3], [71, 2], [69, 2], [71, 3], [67, 2], [71, 2], [69, 3], [67, 2], [64, 2], [62, 7]],
  B: [[74, 3], [72, 2], [71, 2], [69, 5], [66, 2], [71, 3], [72, 2], [74, 2], [69, 7], [76, 3], [74, 2], [72, 2], [71, 3], [74, 2], [71, 2], [69, 2], [71, 1], [69, 2], [64, 2], [62, 7]],
  form: ['', 'A', '', 'B', 'a', 'B'], // sekizer ölçü: boş, kaval A, boş, kaval B, ut A, kaval B
};
const NIGHT = {
  beat: .2, len: 8,
  low: [[50, 4], [51, 2], [50, 2], [54, 4], [51, 4], [55, 4], [54, 2], [51, 2], [50, 8], [57, 4], [58, 2], [57, 2], [55, 4], [54, 4], [51, 4], [48, 2], [51, 2], [50, 8]],
  lead: [[74, 3], [75, 1], [74, 2], [72, 2], [70, 4], [69, 4], [70, 2], [72, 2], [70, 2], [69, 2], [66, 4], [69, 4], [74, 3], [75, 1], [78, 2], [75, 2], [74, 6], [72, 2], [70, 2], [69, 2], [67, 2], [66, 2], [62, 8]],
  bass: [38, 38, 39, 38, 42, 39, 38, 36],
  dum: [0, 4], tek: [1, 3, 6],
};
// Nota dizisini ölçü+vuruş konumlarına açar
const lay = (seq, len) => { const out = new Map(); let p = 0; for (const [m, d] of seq) { out.set(p, [m, d]); p += d; } out.total = p; out.len = len; return out; };
const MEL = { A: lay(DAY.A, 7), B: lay(DAY.B, 7), low: lay(NIGHT.low, 8), lead: lay(NIGHT.lead, 8) };

export class Score {
  constructor(ac, dst) {
    this.ac = ac; this.night = false; this.heat = 0; this.i = 0; this.at = ac.currentTime + .1; this.bufs = new Map(); this.seed = 7;
    const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.master = g(.55, dst); const len = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const q = i / len; lp += ((this.rnd() * 2 - 1) - lp) * (.65 - .5 * q); a[i] = lp * (1 - q) ** 3.2; } }
    this.rev = ac.createConvolver(); this.rev.buffer = ir; this.rev.connect(g(.5, this.master));
    this.dayBus = g(1, this.master); this.nightBus = g(0, this.master); this.daySend = g(.35, this.rev); this.nightSend = g(.45, this.rev); this.dayBus.connect(this.daySend); this.nightBus.connect(this.nightSend);
    this.air = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const n = this.air.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = this.rnd() * 2 - 1;
    this.wave = ac.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .3, .13, .05, .03]));
  }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  mood(night, heat) {
    this.heat = heat; if (night === this.night) return; this.night = night; this.i = 0; const t = this.ac.currentTime, on = night ? this.nightBus : this.dayBus, off = night ? this.dayBus : this.nightBus;
    this.at = Math.max(this.at, t + (night ? .9 : 1.6)); on.gain.setTargetAtTime(1, t, .3); off.gain.setTargetAtTime(0, t, .45);
  }
  /** t anına kadar olan notaları sıraya koyar. */
  fill(t) {
    if (this.at < this.ac.currentTime) this.at = this.ac.currentTime + .05;
    while (this.at < t) { const M = this.night ? NIGHT : DAY; (this.night ? this.nightStep : this.dayStep).call(this, this.i, this.at, M); this.i++; this.at += M.beat; }
  }
  dayStep(i, t, M) {
    const bar = i / M.len | 0, p = i % M.len, ch = M.chords[bar % 8], part = M.form[(bar / 8 | 0) % M.form.length], pos = i % (8 * M.len), quiet = !part;
    for (const [at, k, v] of M.pick) if (at === p) this.pluck(ch[k], t + this.rnd() * .012, v * (quiet ? .85 : .6), this.dayBus);
    if (p === 0) this.dum(t, .16, this.dayBus); if (p === 3 || p === 5) this.tek(t, .035, this.dayBus);
    if (!part) return; const n = MEL[part.toUpperCase()].get(pos); if (!n) return;
    if (part === 'a') { this.pluck(n[0] + 12, t, .62, this.dayBus); this.pluck(n[0], t + .02, .5, this.dayBus); if (n[1] > 4) [2, 3, 4].forEach(k => this.pluck(n[0] + 12, t + k * M.beat, .3, this.dayBus)); }
    else this.kaval(n[0], t, n[1] * M.beat, .15, this.dayBus);
  }
  nightStep(i, t, M) {
    const p = i % M.len, bar = i / M.len | 0, h = this.heat, pos = i % (8 * M.len);
    if (p === 0) this.drone(t, M.beat * M.len, .05 + .02 * Math.min(1, h));
    if (M.dum.includes(p)) this.dum(t, p ? .42 : .55, this.nightBus);
    if (M.tek.includes(p) && (h > .12 || p === 6)) this.tek(t, .09 + .05 * Math.min(1, h), this.nightBus);
    if (h > .45) { if (p % 2) this.tek(t + M.beat / 2, .06, this.nightBus); this.string(M.bass[p], t, M.beat * .8, .085, 420); }
    if (h > .95 && p % 2 === 0) this.dum(t, .3, this.nightBus);
    const low = MEL.low.get(pos), lead = MEL.lead.get(pos); if (low && bar > 1) this.string(low[0], t, low[1] * M.beat, .075, 900);
    if (lead && h > .8) this.kaval(lead[0], t, lead[1] * M.beat, .1, this.nightBus); else if (h < .3 && lead && bar % 4 < 2) this.pluck(lead[0] - 12, t, .45, this.nightBus);
  }

  // ── çalgılar ──
  pluck(m, t, v, to) { // Ut: Karplus-Strong tel modeli
    let b = this.bufs.get(m); const ac = this.ac, f = hz(m), N = Math.floor(ac.sampleRate / f - .5);
    if (!b) {
      const L = ac.sampleRate * 1.9 | 0, a = new Float32Array(L), dec = Math.min(.9985, .9945 + .0045 * (1 - Math.min(1, f / 900))); let lp = 0, top = 0;
      for (let i = 0; i < N; i++) { lp += ((this.rnd() * 2 - 1) - lp) * .42; a[i] = lp * .55; for (let k = 1; k < 7; k++) a[i] += Math.sin(6.2832 * k * i / N) * .5 / k; } // ilk harmonikler her telde dolgun çıksın diye elle eklenir
      const src = a.slice(0, N), k = N / 7 | 0; for (let i = 0; i < N; i++) a[i] = src[i] - .8 * src[(i - k + N) % N];
      for (let i = N; i < L; i++) a[i] = dec * .5 * (a[i - N] + a[Math.max(0, i - N - 1)]); for (let i = 0; i < N * 4; i++) top = Math.max(top, Math.abs(a[i])); const fade = ac.sampleRate * .3; for (let i = 0; i < L; i++) a[i] *= .5 / top * Math.min(1, (L - i) / fade, i / 40);
      b = ac.createBuffer(1, L, ac.sampleRate); b.copyToChannel(a, 0); this.bufs.set(m, b);
    }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = f * (N + .5) / ac.sampleRate; g.gain.value = v * .55; s.connect(g).connect(to); s.start(Math.max(0, t));
  }
  kaval(m, t, d, v, to) { // Nefesli: yumuşak giriş, sonlara doğru titreşim, hafif nefes sesi
    const ac = this.ac, f = hz(m), o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(), e = t + d;
    o.setPeriodicWave(this.wave); o.frequency.setValueAtTime(f * .971, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .0065, t + Math.max(.2, d * .7)); l.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .07); g.gain.linearRampToValueAtTime(v * .8, Math.max(t + .08, e - .09)); g.gain.linearRampToValueAtTime(0, e + .05);
    n.buffer = this.air; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = f * 2.1; bp.Q.value = 2.5; ng.gain.value = .11; n.connect(bp).connect(ng).connect(g); o.connect(g).connect(to); for (const x of [o, l, n]) { x.start(t); x.stop(e + .1); }
  }
  string(m, t, d, v, cut) { // Pes yaylı: iki akortsuz testere dişi, alçak geçiren süzgeç
    const ac = this.ac, g = ac.createGain(), lp = ac.createBiquadFilter(), e = t + d; lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = .7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.12, d * .3)); g.gain.linearRampToValueAtTime(v * .7, Math.max(t + .13, e - .08)); g.gain.linearRampToValueAtTime(0, e + .06);
    for (const c of [-7, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; o.connect(lp); o.start(t); o.stop(e + .1); } lp.connect(g).connect(this.nightBus);
  }
  drone(t, d, v) { for (const m of [38, 45]) this.string(m, t, d + .1, v, 260); }
  dum(t, v, to) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(58, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + .42); o.connect(g).connect(to); o.start(t); o.stop(t + .45); this.hit(t, v * .25, 420, 1, .05, to); }
  tek(t, v, to) { this.hit(t, v, 2600, 1.6, .07, to); this.hit(t, v * .6, 900, 3, .05, to); }
  hit(t, v, f, q, d, to) { const ac = this.ac, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.air; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(to); s.start(t, this.rnd() * .8); s.stop(t + d + .02); }
}
