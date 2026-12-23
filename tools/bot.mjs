// Denge testi: normal malzemeyle oynayan bot oyuncular kaç gece dayanıyor?
// node tools/bot.mjs <oyun sayısı> <easy|normal|hard> <usta|orta|acemi> [x: gece tablosu]
import { Game } from '../src/sim.js'; import * as D from '../src/data.js';
const N = +process.argv[2] || 12, diff = process.argv[3] || 'normal', who = process.argv[4] || 'orta';
// noise: seçimlerdeki rastgelelik, acts: günde en çok inşaat, bolt: yıldırımı kaç saniyede bir hatırlar, def: savunmaya verdiği önem
const S = { usta: { noise: .1, acts: 20, bolt: 0, def: 1 }, orta: { noise: .5, acts: 6, bolt: 8, def: .8 }, acemi: { noise: .9, acts: 4, bolt: 25, def: .6 } }[who];
const val = { wood: 1, stone: 1.1, food: .8, gold: 1 }, good = ['drill', 'timber', 'steel', 'quarry', 'camp', 'storm', 'eagle'];
// Buluntuya giden ya da üstüne düşen yer daha çekicidir; dikkatsiz oyuncu daha az fark eder
const lure = (g, o) => g.finds.reduce((s, f) => { const d = (Math.abs(f.q - o.q) + Math.abs(f.r - o.r) + Math.abs(f.q + f.r - o.q - o.r)) / 2; return s + (d < 3 ? [9, 3.2, 1.2][d] * (1 - S.noise * .7) : 0); }, 0);
const finds = [];
const out = [], night = Array.from({ length: 16 }, () => ({ n: 0, dmg: 0, ruin: 0, t: 0, left: 0, lost: 0 })), built = {};
for (let s = 0; s < N; s++) {
  const g = new Game({ seed: 1000 + s * 77, diff }); let seed = s * 991 + 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, fuzz = v => v * (1 - S.noise * R());
  while (g.phase !== 'over' && g.day <= 15) {
    if (g.offer) g.bless(R() > S.noise && g.offer.find(k => good.includes(k)) || g.offer[(R() * 3) | 0]);
    for (let i = 0; i < 3; i++) { let b, bv = -1e9; for (const o of g.openSlots()) { const r = g.tileReward(g.hand[i].type, o.q, o.r), v = fuzz(Object.values(r.res).reduce((a, x) => a + x)) - .12 * Math.hypot(o.x, o.z) + lure(g, o); if (v > bv) { bv = v; b = o; } } g.place(i, b.q, b.r); if (g.offer) g.bless(g.offer.find(k => good.includes(k)) || g.offer[0]); }
    for (const t of g.tiles.values()) if (t.b?.ruin) g.repair(t);
    for (let k = 0; k < S.acts; k++) {
      let best = null, bv = 2; const inc = g.income(), nT = g.alive().filter(t => D.BUILD[t.b.type].atk).length, ro = g.roster();
      for (const id in D.BUILD) { const d = D.BUILD[id]; if (g.day < d.from || !g.afford(g.cost(id))) continue;
        for (const t of g.tiles.values()) { if (g.check(id, t)) continue; let v = 0;
          const p = g.yields(id, t); for (const r in p) v += p[r] * val[r] * (inc[r] < (r === 'wood' ? 9 : 5) ? (r === 'wood' ? 3 : 2) : inc[r] > 14 ? .3 : 1);
          if (d.atk) v += ((nT < g.day * .9 ? 7 : 2) + (t.type === 'hill' ? 1.5 : 0) + (id !== 'tower' ? 1 : 0) - Math.min(...g.graves().map(x => Math.hypot(x.x - t.x, x.z - t.z))) * .3) * S.def;
          if (d.troop) v += ro.want < ro.cap ? 7 * S.def : 0; if (id === 'home') v += ro.want > ro.cap ? 6 : 1; if (id === 'smith') v += g.alive('smith').length < 3 ? 6 * S.def : 0; if (id === 'church') v += g.alive('church').length < 1 ? 5 * S.def : 0;
          v = fuzz(v); if (v > bv) { bv = v; best = [id, t]; } } }
      if (best) { g.build(...best); built[best[0]] = (built[best[0]] || 0) + 1; continue; }
      if (g.day > 3 && g.upKeep()) { built.keep = (built.keep || 0) + 1; continue; }
      const u = g.alive().find(t => g.upCost(t) && g.afford(g.upCost(t))); if (u && R() > S.noise * .5) { g.upgrade(u); built.up = (built.up || 0) + 1; } else break;
    }
    const st = night[g.day], h = g.keepHp, r0 = [...g.tiles.values()].filter(t => t.b?.ruin).length; st.n++; st.left += Object.values(g.res).reduce((a, b) => a + b); g.startNight(); let t = 0, wait = S.bolt;
    while (g.phase === 'night' && t < 600) { g.step(.05); t += .05; if (g.boltCd <= 0 && g.foes.length > 1 && (wait -= .05) <= 0) { const f = g.foes.find(f => !(f.wake > 0)); if (f) { g.bolt(f.x + (R() - .5) * S.noise * 2, f.z + (R() - .5) * S.noise * 2); wait = S.bolt; } } }
    if (t >= 600) { console.log('TAKILDI', s, g.day); break; }
    st.dmg += Math.max(0, h - g.keepHp); st.t += t; st.ruin += [...g.tiles.values()].filter(t => t.b?.ruin).length - r0; if (g.phase === 'over') st.lost++;
  }
  out.push(g.day > 15 ? 16 : g.day); finds.push(g.found / Math.max(1, Math.floor(g.day / 2)));
}
console.log(`${diff}/${who}: kazanma %${Math.round(100 * out.filter(x => x === 16).length / N)}  kayıp geceleri: ${night.map((n, i) => n.lost ? `${i}×${n.lost}` : '').filter(Boolean).join(' ')}`);
if (process.argv[5]) { console.log('alınan buluntu oranı', (finds.reduce((a, b) => a + b, 0) / N).toFixed(2)); console.log('gece  süre  kaleHasar  yıkılan  artan'); night.forEach((n, i) => n.n && console.log(`${i}  ${(n.t / n.n).toFixed(0)}s  ${(n.dmg / n.n).toFixed(0)}  ${(n.ruin / n.n).toFixed(1)}  ${(n.left / n.n).toFixed(0)}`)); console.log(JSON.stringify(built)); }
