// Oyun mantığı testleri: node --test test/
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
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

// ── v0.3 ──
const X = (q, r) => { const g = new Game({ seed: 1 }), t = g.at(1, 0); return { x: t.x * (q + r / 2), z: g.at(0, 1).z * r }; };
const find = (g, kind, q = -2, r = 0) => { const f = { q, r, kind, day: g.day, left: 3, ...X(q, r) }; g.finds.push(f); return f; };
const skip = g => { g.phase = 'night'; g.dawn(); g.bless(g.offer[0]); };
test('günün adası: farklı oynanışta bile kartlar, düşmanlar ve armağanlar aynı', () => {
  const a = new Game({ seed: 99, daily: 'x' }), b = new Game({ seed: 99, daily: 'x' });
  for (let d = 0; d < 12; d++) {
    placeAll(b); b.res.gold = 99; b.redraw(); for (const g of [a, b]) { g.phase = 'night'; g.dawn(); }
    assert.deepEqual(a.hand, b.hand); assert.deepEqual(a.wave, b.wave); assert.deepEqual(a.offer, b.offer); for (const g of [a, b]) g.bless(g.offer[0]);
  }
});
test('yeniden çekilen kartlar eskisinden farklıdır', () => {
  for (let s = 0; s < 40; s++) { const g = new Game({ seed: s }), o = g.hand.map(h => h.type).sort().join(); g.res.gold = 50; assert.ok(g.redraw()); assert.notEqual(g.hand.map(h => h.type).sort().join(), o); }
});
test('buluntu ikinci günden sonra belirir, adaya değmez ve süresi dolunca gider', () => {
  const g = new Game({ seed: 4 }); skip(g); assert.equal(g.finds.length, 1); const f = g.finds[0]; assert.equal(f.kind, 'raft'); assert.ok(!g.canPlace(f.q, f.r));
  skip(g); skip(g); assert.ok(g.finds.includes(f)); skip(g); assert.ok(!g.finds.includes(f));
});
test('sal yükünü verir, geri alınca sal da yerine döner', () => {
  const g = new Game({ seed: 4 }), f = find(g, 'raft'), w = g.res.wood, gift = D.FINDS.raft.give(1).wood; g.hand[0].type = 'meadow';
  assert.ok(g.place(0, f.q, f.r)); assert.equal(g.res.wood, w + gift); assert.equal(g.finds.length, 0); assert.equal(g.found, 1);
  g.undo(); assert.equal(g.res.wood, w); assert.equal(g.finds.length, 1); assert.equal(g.found, 0);
});
test('kazazedeler her gece iki okçu olur, sunak bekleyen armağanı ezmez', () => {
  const g = new Game({ seed: 4 }); find(g, 'camp'); g.place(0, -2, 0); assert.equal(g.roster().list.length, 2); g.startNight(); assert.equal(g.troops.filter(t => t.kind === 'archer').length, 2);
  const h = new Game({ seed: 4 }); h.phase = 'night'; h.dawn(); find(h, 'altar'); h.place(0, -2, 0); h.bless(h.offer[0]); assert.equal(h.offer.length, 3); h.bless(h.offer[0]); assert.equal(h.offer, null);
});
test('takas geri alınabilir', () => {
  const g = new Game({ seed: 3 }); rich(g); g.day = 9; g.build('home', [...g.tiles.values()].find(t => !g.check('home', t))); g.build('market', [...g.tiles.values()].find(t => !g.check('market', t)));
  const b = { ...g.res }; assert.ok(g.trade('wood')); g.undo(); assert.deepEqual(g.res, b);
});
test('sonsuz modda canavarlar birlikte gelir', () => { assert.deepEqual([5, 10, 15, 20, 25, 30, 35].map(n => D.bosses(n).length), [1, 1, 1, 2, 2, 3, 2]); assert.deepEqual(D.bosses(7), []); });
test('ikinci şans puanı beşte bir düşürür', () => { const g = new Game({ seed: 3 }); g.day = 11; const s = g.score(); g.retried = true; assert.ok(Math.abs(g.score() - s * .8) <= 1); });
test('v0.2 kaydı açılır ve oynanır', () => {
  const eski = Game.load(fs.readFileSync(new URL('./v02-gun13.json', import.meta.url), 'utf8')); if (eski.offer) eski.bless(eski.offer[0]); night(eski); assert.ok(eski.phase === 'over' || eski.day === 14); // gerçek bir v0.2 oyunu
  const g = new Game({ seed: 8 }), s = JSON.parse(g.save()); for (const k of ['base', 'daily', 'finds', 'found', 'guests', 'closed', 'more', 'retried']) delete s[k];
  const h = Game.load(JSON.stringify({ ...s, bag: [] })); placeAll(h); night(h); assert.equal(h.day, 2); assert.equal(h.hand.length, 3);
});
test('çeviri işlevi L hiçbir yerde gölgelenmez', () => {
  // v0.2'de marks() içindeki yerel bir L değişkeni çeviri işlevini örtüyordu; kule seçilince oyun hata veriyordu.
  for (const f of ['main.js', 'ui.js']) { const s = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/^import .*$/gm, '');
    assert.equal(s.match(/(?:\b(?:const|let|var)\s|,\s*|\(\s*|\bof\s+|\bin\s+)L\s*(?:=[^=>]|,|\)\s*=>|\sof\b|\sin\b)|\bL\s*=>/g), null, f); }
});
