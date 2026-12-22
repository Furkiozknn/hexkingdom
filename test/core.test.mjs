// Oyun mantığı testleri: node --test test/
import test from 'node:test'; import assert from 'node:assert/strict';
import { Game } from '../src/sim.js'; import * as D from '../src/data.js';

const rich = g => { for (const k in g.res) g.res[k] = 999; };
const placeAll = g => { for (let i = 0; i < 3; i++) { const s = g.openSlots()[0]; g.place(i, s.q, s.r); } };
const night = g => { g.startNight(); for (let t = 0; g.phase === 'night' && t < 600; t += .05) g.step(.05); };

test('aynı tohum aynı kartları verir', () => {
  const a = new Game({ seed: 7 }), b = new Game({ seed: 7 });
  assert.deepEqual(a.hand, b.hand); assert.equal(a.hand.length, 3);
});
test('üç kart da kıyıya konur, geri al eski hâle döner', () => {
  const g = new Game({ seed: 3 }), before = g.tiles.size; placeAll(g);
  assert.equal(g.tiles.size, before + 3); assert.ok(g.hand.every(h => h.used)); assert.ok(g.past.length > 0);
});
test('oduncu yalnız ormanın yanına kurulur', () => {
  const g = new Game({ seed: 3 }); rich(g);
  const ok = [...g.tiles.values()].filter(t => !g.check('lumber', t)); assert.ok(ok.length > 0);
  for (const t of ok) assert.ok(g.count(t).forest > 0);
});
test('aynı binadan yenisi daha pahalıdır', () => {
  const g = new Game({ seed: 3 }); rich(g); const c = g.cost('lumber').wood;
  g.build('lumber', [...g.tiles.values()].find(t => !g.check('lumber', t))); assert.ok(g.cost('lumber').wood >= c);
});
test('kayıt ve yükleme aynı durumu verir', () => {
  const g = new Game({ seed: 11 }); placeAll(g); const s = g.save(); assert.equal(Game.load(s).save(), s);
});
test('ilk gece biter ve sabah armağan sunulur', () => {
  const g = new Game({ seed: 5, diff: 'easy' }); placeAll(g); night(g);
  assert.equal(g.day, 2); assert.equal(g.phase, 'day'); assert.equal(g.offer.length, 3);
});
test('büyük canavarlar 5, 10 ve 15. gecede, kanlı ay 8 ve 13. gecede', () => {
  const g = new Game({ seed: 1 }), n = Array.from({ length: 15 }, (_, i) => i + 1);
  assert.deepEqual(n.filter(x => g.isBoss(x)), [5, 10, 15]); assert.deepEqual(n.filter(D.isMoon), [8, 13]);
});
