// Oyunun mantığı. three.js'ten habersizdir; olayları emit ile bildirir, böylece tarayıcısız da çalışır.
import { DIRS, key, toWorld, fromWorld, dist } from './hex.js';
import * as D from './data.js';
import { L } from './i18n.js';

const hyp = Math.hypot;
export class Game {
  constructor({ diff = 'normal', seed = (Math.random() * 1e9) | 0, daily = '', emit = () => {} } = {}) {
    this.emit = emit; this.diff = diff; this.seed = this.base = seed; this.daily = daily;
    this.day = 1; this.phase = 'day'; this.won = false;
    this.res = { ...D.START }; this.tiles = new Map(); this.keepHp = D.KEEP.hp;
    this.keepLvl = 1; this.perks = {}; this.offer = null; this.past = []; this.boltCd = 0;
    this.hand = []; this.redraws = 0; this.kills = 0; this.nextId = 1;
    this.finds = []; this.found = 0; this.guests = 0; this.closed = 0; this.more = 0; this.retried = false;
    this.foes = []; this.troops = []; this.shots = []; this.queue = [];
    [[0, 0, 'keep'], [1, 0, 'meadow'], [0, 1, 'forest'], [-1, 1, 'meadow'], [-1, 0, 'meadow'], [0, -1, 'hill'], [1, -1, 'meadow'],
      [2, -2, 'meadow'], [3, -3, 'grave']].forEach(([q, r, t]) => this.put(q, r, t));
    this.draw(); this.wave = this.planWave(1);
  }
  rnd() { let t = this.seed = (this.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  pick(a) { return a[(this.rnd() * a.length) | 0]; }
  shuffle(a) { for (let i = a.length; i-- > 1;) { const j = (this.rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // Kartlar, düşmanlar ve armağanlar yalnızca adanın tohumuna ve güne bağlıdır: günün adası herkese aynı gelir.
  reseed(tag, n = 0) { let h = this.base ^ 0x9E3779B9; for (const c of tag + n) { h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995); h ^= h >>> 13; } this.seed = h | 0; }

  // ── harita ──
  at(q, r) { return this.tiles.get(key(q, r)); }
  put(q, r, type) { const t = { q, r, type, v: (this.rnd() * 1e6) | 0, b: null, ...toWorld(q, r) }; this.tiles.set(key(q, r), t); return t; }
  around(t) { return DIRS.map(([a, b]) => this.at(t.q + a, t.r + b)); }
  count(t) {
    const n = { meadow: 0, forest: 0, hill: 0, mountain: 0, river: 0, keep: 0, grave: 0, free: 0, any: 0, anyB: 0, b: Object.fromEntries(Object.keys(D.BUILD).map(k => [k, 0])) };
    for (const o of this.around(t)) if (o) {
      n[o.type]++;
      if (o.type === 'keep') n.any++;
      if (o.b && !o.b.ruin) { n.b[o.b.type]++; n.any++; n.anyB++; }
      if (o.type === 'meadow' && !o.b) n.free++;
    }
    return n;
  }
  openSlots() {
    const out = new Map();
    for (const t of this.tiles.values()) if (t.type !== 'grave') for (const [a, b] of DIRS) {
      const q = t.q + a, r = t.r + b, k = key(q, r);
      if (!this.tiles.has(k)) out.set(k, { q, r, ...toWorld(q, r) });
    }
    return [...out.values()];
  }

  // ── kartlar ──
  deck(tag, n) { this.reseed(tag, n); return this.shuffle(D.CARDS.flatMap(c => Array(D.TERRAIN[c].bag).fill(c))); }
  draw() { // Deste bitince yeniden karılır
    const at = 3 * (this.day - 1);
    this.hand = [0, 1, 2].map(i => { const d = this.deck('deste', 0), n = at + i, c = Math.floor(n / d.length); return { type: (c ? this.deck('deste', c) : d)[n % d.length], used: false }; });
  }
  redraw() {
    const c = D.redrawCost(this.redraws), left = this.hand.filter(h => !h.used), sig = a => a.map(h => h.type || h).sort().join();
    if (this.phase !== 'day' || this.res.gold < c || !left.length) return false;
    this.res.gold -= c; this.redraws++; this.past = []; const old = sig(left);
    for (let i = 0; i < 12; i++) { const d = this.deck(`yeni${this.day}.${this.redraws}.`, i).slice(0, left.length); if (sig(d) !== old || i === 11) { left.forEach((h, j) => { h.type = d[j]; }); break; } }
    this.emit({ t: 'cards' }); return true;
  }
  tileReward(type, q, r) {
    let match = 0; const closed = [];
    for (const [a, b] of DIRS) {
      const o = this.at(q + a, r + b); if (!o) continue;
      if (o.type === type) match++;
      if (DIRS.every(([c, d]) => (o.q + c === q && o.r + d === r) || this.at(o.q + c, o.r + d))) closed.push(o);
    }
    if (DIRS.every(([a, b]) => this.at(q + a, r + b))) closed.push({ q, r });
    const res = { [D.TERRAIN[type].gives]: 1 + match };
    if (closed.length) res.gold = (res.gold || 0) + 2 * closed.length;
    return { res, match, closed: closed.length };
  }
  canPlace(q, r) { return !this.at(q, r) && DIRS.some(([a, b]) => { const o = this.at(q + a, r + b); return o && o.type !== 'grave'; }); }
  place(i, q, r) {
    const c = this.hand[i];
    if (this.phase !== 'day' || !c || c.used || !this.canPlace(q, r)) return null;
    this.mark(); const rw = this.tileReward(c.type, q, r), f = this.findAt(q, r); c.used = true;
    const t = this.put(q, r, c.type); this.gain(rw.res); this.closed += rw.closed;
    this.emit({ t: 'tile', tile: t, ...rw }); if (f) this.collect(f); return t;
  }
  group(t) { const seen = new Set([t]), q = [t]; while (q.length) for (const o of this.around(q.pop())) if (o && o.type === t.type && !seen.has(o)) { seen.add(o); q.push(o); } return [...seen]; }

  // ── denizdeki buluntular ──
  findAt(q, r) { return this.finds.find(f => f.q === q && f.r === r); }
  collect(f) {
    const d = D.FINDS[f.kind], res = d.give?.(f.day); this.finds = this.finds.filter(o => o !== f); this.found++;
    if (res) this.gain(res); if (d.archers) this.guests += d.archers; if (f.kind === 'altar') { if (this.offer) this.more++; else this.offer = this.offers('sunak'); }
    this.emit({ t: 'find', f, res });
  }
  addFind() {
    const n = (this.day - D.FIND.first) / D.FIND.every, k = Object.keys(D.FINDS), T = [...this.tiles.values()].filter(t => t.type !== 'grave'), O = { q: 0, r: 0 };
    this.reseed('sıra', Math.floor((n - 1) / 3)); const kind = n ? this.shuffle([...k])[(n - 1) % 3] : 'raft', gap = D.FINDS[kind].gap + 1;
    this.reseed('buluntu', this.day); const R = Math.max(...T.map(t => dist(t, O))) + gap, far = Math.min(R, 3 + Math.ceil(this.day / 3) + gap), S = [];
    for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) { const o = { q, r }; if (dist(o, O) > far || this.at(q, r)) continue; if (Math.min(...T.map(t => dist(t, o))) === gap && this.finds.every(f => dist(f, o) > 2) && this.around(o).every(a => a?.type !== 'grave')) S.push(o); }
    if (!S.length) return null; const f = { ...this.pick(S), kind, day: this.day, left: D.FIND.life }; Object.assign(f, toWorld(f.q, f.r)); this.finds.push(f); return f;
  }
  offers(tag) { this.reseed(tag, this.day); return this.shuffle(Object.keys(D.PERKS).filter(k => this.perk(k) < 3)).slice(0, 3); }
  score() { const S = D.SCORE; return Math.round(((this.day - 1) * S.night + this.kills * S.kill + this.tiles.size * S.tile + this.found * S.find + (this.won ? S.win : 0)) * D.DIFF[this.diff].score * (this.retried ? S.retry : 1)); }
  gain(r, m = 1) { for (const k in r) this.res[k] += m * r[k]; }
  mark() { this.past.push(this.save()); if (this.past.length > 30) this.past.shift(); }
  undo() { if (this.phase !== 'day' || !this.past.length) return false; this.restore(this.past.pop()); this.emit({ t: 'undo' }); return true; }
  perk(k) { return this.perks[k] || 0; }
  bless(k) {
    if (!this.offer?.includes(k)) return false; const p = D.PERKS[k]; this.past = [];
    this.perks[k] = this.perk(k) + 1; this.offer = this.more ? (this.more--, this.offers('sunak')) : null; if (p.now) this.gain(p.now); if (k === 'mason') this.keepHp = this.keepMax();
    this.emit({ t: 'bless', k }); return true;
  }
  keepMax() { return D.KEEP.hp + 150 * (this.keepLvl - 1) + 100 * this.perk('mason'); }
  sealed() { return [...this.tiles.values()].filter(t => t.sealed); }
  sealCost() { return D.sealCost(this.day, this.sealed().length); }
  seal(t) {
    if (this.phase !== 'day' || t?.type !== 'grave' || t.sealed || this.graves().length < 2 || !this.afford(this.sealCost())) return false;
    this.mark(); this.gain(this.sealCost(), -1); t.sealed = true; this.emit({ t: 'seal', tile: t }); return true;
  }
  afford(c) { return Object.keys(c).every(k => this.res[k] >= c[k]); }

  // ── binalar ──
  cost(id) { const k = 1 + D.costGrow * [...this.tiles.values()].filter(t => t.b?.type === id).length; return Object.fromEntries(Object.entries(D.BUILD[id].cost).map(([r, v]) => [r, Math.round(v * k)])); }
  keepCost() { return D.KEEP.up[this.keepLvl - 1] || null; }
  upKeep() {
    const c = this.keepCost(); if (this.phase !== 'day' || !c || !this.afford(c)) return false;
    this.mark(); this.gain(c, -1); this.keepLvl++; this.keepHp = Math.min(this.keepMax(), this.keepHp + 150); this.emit({ t: 'build', tile: this.at(0, 0), up: true }); return true;
  }
  check(id, t) {
    const d = D.BUILD[id];
    if (this.day < d.from) return L(`${d.from}. günde açılır`, `Opens on day ${d.from}`);
    if (!t) return L('Ada dışında', 'Outside the island');
    if (t.b) return L('Burada bina var', 'Already built here');
    if (!D.SITES.includes(t.type)) return L('Çayıra veya tepeye kurulur', 'Goes on a meadow or hill');
    if (!d.need(this.count(t), t)) return d.rule;
    return null;
  }
  build(id, t) {
    const d = D.BUILD[id];
    if (this.phase !== 'day' || this.check(id, t) || !this.afford(this.cost(id))) return false;
    this.mark(); this.gain(this.cost(id), -1); t.b = { type: id, lvl: 1, hp: d.hp, max: d.hp, ruin: false, cd: 0 };
    this.emit({ t: 'build', tile: t }); return true;
  }
  upCost(t) { const d = D.BUILD[t.b.type]; if (!d.atk || t.b.lvl >= D.MAX_LEVEL) return null; return Object.fromEntries(Object.entries(d.cost).map(([k, v]) => [k, Math.ceil(v * (t.b.lvl === 1 ? 1.2 : 2.2))])); }
  upgrade(t) {
    const c = this.upCost(t); if (this.phase !== 'day' || !c || t.b.ruin || !this.afford(c)) return false;
    this.mark(); this.gain(c, -1); t.b.lvl++; t.b.max = Math.round(D.BUILD[t.b.type].hp * (1 + .45 * (t.b.lvl - 1))); t.b.hp = t.b.max;
    this.emit({ t: 'build', tile: t, up: true }); return true;
  }
  half(t) { return Object.fromEntries(Object.entries(D.BUILD[t.b.type].cost).map(([k, v]) => [k, Math.floor(v / 2)]).filter(([, v]) => v)); }
  repair(t) {
    if (this.phase !== 'day' || !t.b?.ruin || !this.afford(this.half(t))) return false;
    this.mark(); this.gain(this.half(t), -1); t.b.ruin = false; t.b.hp = t.b.max; this.emit({ t: 'build', tile: t }); return true;
  }
  demolish(t) {
    if (this.phase !== 'day' || !t.b) return false;
    this.mark(); if (!t.b.ruin) this.gain(this.half(t)); t.b = null; this.emit({ t: 'raze', tile: t }); return true;
  }
  trade(r) { // Pazarı olan, altını malzemeye çevirir
    if (this.phase !== 'day' || !this.alive('market').length || this.res.gold < D.TRADE.gold) return false;
    this.mark(); this.res.gold -= D.TRADE.gold; this.res[r] += D.TRADE.get; this.emit({ t: 'trade' }); return true;
  }
  prod(t) { if (t.type === 'keep') return Object.fromEntries(Object.entries(D.KEEP.prod).map(([k, v]) => [k, v + this.keepLvl - 1])); const b = t.b; if (!b || b.ruin) return {}; return this.yields(b.type, t); }
  yields(id, t) {
    const d = D.BUILD[id], n = this.count(t), p = d.prod ? d.prod(n) : {};
    if (id === 'lumber') p.wood += n.forest * this.perk('timber'); if (id === 'mine') p.stone += (n.mountain + n.hill) * this.perk('quarry'); if (id === 'home') p.gold += this.perk('tax');
    return p;
  }
  income() { const o = { wood: 0, stone: 0, food: 0, gold: 0 }; for (const t of this.tiles.values()) { const p = this.prod(t); for (const k in p) o[k] += p[k]; } return o; }
  alive(id) { return [...this.tiles.values()].filter(t => t.b && !t.b.ruin && (!id || t.b.type === id)); }
  popCap() { return D.KEEP.pop + this.guests + this.keepLvl - 1 + 2 * this.perk('camp') + this.alive('home').length * D.BUILD.home.pop; }
  // Barınma sınırı kadar asker, bina kurulma sırasına göre çıkar.
  roster() {
    let left = this.popCap() - this.guests, want = this.guests; const list = Array.from({ length: this.guests }, () => ({ kind: 'archer', tile: this.at(0, 0) })); // kazazedeler kalede bekler
    for (const t of this.alive()) { const tr = D.BUILD[t.b.type].troop; if (!tr) continue; const n = tr.count(this.count(t)); want += n; for (let i = 0; i < n && left > 0; i++, left--) list.push({ kind: tr.kind, tile: t }); }
    return { list, want, cap: this.popCap() };
  }
  dmgMul() { return 1 + .2 * Math.min(3, this.alive('smith').length); }

  // ── gece ──
  isBoss(n) { return n % D.BOSS_EVERY === 0; }
  bossName(n) { return D.bosses(n).map(k => D.UNITS[k].name).join(' + '); }
  planWave(n) {
    this.reseed('dalga', n); let pts = D.waveBudget(n) * D.DIFF[this.diff].foe; const w = {};
    if (this.isBoss(n)) { for (const k of D.bosses(n)) w[k] = 1; pts *= .62; }
    const pool = D.FOES.filter(k => D.UNITS[k].from <= n), wt = k => n > D.WIN_NIGHT ? D.LATE[k] : D.UNITS[k].w, W = pool.reduce((s, k) => s + wt(k), 0);
    while (pts >= 1) {
      let x = this.rnd() * W, k = pool[0]; for (const p of pool) { if ((x -= wt(p)) < 0) { k = p; break; } }
      if (D.UNITS[k].cost > pts) k = 'minion';
      w[k] = (w[k] || 0) + 1; pts -= D.UNITS[k].cost;
    }
    return w;
  }
  graves() { return [...this.tiles.values()].filter(t => t.type === 'grave' && !t.sealed); }
  flow() { // Kaleye giden en ucuz yol: her karo için sonraki karo
    const cost = new Map([['0,0', 0]]), next = new Map(), open = [this.at(0, 0)];
    while (open.length) {
      open.sort((a, b) => cost.get(key(b.q, b.r)) - cost.get(key(a.q, a.r)));
      const t = open.pop(), c = cost.get(key(t.q, t.r));
      const step = D.TERRAIN[t.type].move + (t.b && !t.b.ruin ? 2.5 : 0);
      for (const o of this.around(t)) if (o) { const k = key(o.q, o.r), nc = c + step; if (!(cost.get(k) <= nc)) { cost.set(k, nc); next.set(k, t); if (!open.includes(o)) open.push(o); } }
    }
    return next;
  }
  route(g) { const n = this.next || this.flow(), out = [g]; let t = g; while (t && t.type !== 'keep' && out.length < 200) { t = n.get(key(t.q, t.r)); if (t) out.push(t); } return out; }
  startNight() {
    if (this.phase !== 'day' || this.offer) return false;
    this.phase = 'night'; this.past = []; this.boltCd = 0; this.flag = null; this.time = 0; this.next = this.flow(); this.reseed('gece', this.day); this.keepHurt = 0;
    this.foes = []; this.troops = []; this.shots = []; this.queue = [];
    const g = this.graves(), all = [];
    for (const k in this.wave) for (let i = 0; i < this.wave[k]; i++) all.push(k);
    const small = all.filter(k => !D.UNITS[k].boss).sort(() => this.rnd() - .5);
    const span = 12 + 1.1 * this.day + small.length * .45;
    small.forEach((k, i) => { const wv = Math.floor(i / small.length * 3); this.queue.push({ k, at: 1.5 + wv * span / 3 + this.rnd() * span / 5, g: g[i % g.length] }); });
    const far = [...g].sort((a, b) => dist(b, { q: 0, r: 0 }) - dist(a, { q: 0, r: 0 }));
    all.filter(k => D.UNITS[k].boss).forEach((k, i) => this.queue.push({ k, at: 9 + i * 9, g: far[i % far.length] }));
    this.queue.sort((a, b) => a.at - b.at); this.total = this.queue.length;
    // Askerler yemek yer; yemeği yetmeyen yarı güçle savaşır.
    const { list } = this.roster(); const seen = new Map();
    list.forEach(({ kind, tile }) => {
      const fed = this.res.food >= 1; if (fed) this.res.food--;
      const i = seen.get(tile) || 0; seen.set(tile, i + 1);
      // Kışlanın kale yönündeki değil, en yakın mezarlık yönündeki kenarında toplanırlar.
      const gr = g.reduce((a, b) => dist(a, tile) <= dist(b, tile) ? a : b), an = Math.atan2(gr.z - tile.z, gr.x - tile.x) + (i % 5 - 2) * .42;
      const px = tile.x + Math.cos(an) * 1.05, pz = tile.z + Math.sin(an) * 1.05, h = fromWorld(px, pz), ok = this.at(h.q, h.r);
      this.troops.push(this.unit(kind, ok ? px : tile.x + Math.cos(an) * .75, ok ? pz : tile.z + Math.sin(an) * .75, { fed, hpMul: (fed ? 1 : .5) * (1 + .3 * this.perk('steel')), dmgMul: this.dmgMul() * (fed ? 1 : .5) }));
    });
    this.emit({ t: 'night' }); return true;
  }
  unit(kind, x, z, o = {}) {
    const d = D.UNITS[kind], hp = Math.round(d.hp * (o.hpMul || 1));
    return { id: this.nextId++, kind, d, x, z, hx: x, hz: z, hp, max: hp, dmg: d.dmg * (o.dmgMul || 1), cd: .4, slow: 0, face: 0, state: 'idle', born: this.time, fed: o.fed !== false };
  }
  spawn(kind, t, x = t.x, z = t.z) {
    const u = this.unit(kind, x + (this.rnd() - .5) * .9, z + (this.rnd() - .5) * .9, { hpMul: D.foeHp(this.day) * (D.UNITS[kind].boss ? D.DIFF[this.diff].foe * (this.day > D.WIN_NIGHT ? 1 + (this.day - D.WIN_NIGHT) * .08 : 1) : 1) });
    u.foe = true; u.cur = t; u.ox = (this.rnd() - .5) * .8; u.oz = (this.rnd() - .5) * .8; u.cd = 0; u.wake = 1.5; u.sum = u.d.summon || 0; u.face = Math.atan2(-u.x, -u.z);
    if (u.d.boss) { u.wake = 2.6; u.ox = u.oz = 0; u.x = x; u.z = z; }
    this.foes.push(u); this.emit({ t: 'spawn', u }); return u;
  }
  bolt(x, z) {
    if (this.phase !== 'night' || this.boltCd > 0) return false; const p = this.perk('storm');
    this.boltCd = this.boltMax = D.BOLT.cd * Math.pow(.75, p); this.emit({ t: 'bolt', x, z });
    const k0 = this.kills; for (const f of this.foes) if (hyp(f.x - x, f.z - z) < D.BOLT.r + (f.d.boss ? .5 : 0)) this.hurt(f, D.BOLT.dmg * (1 + .4 * p) * (1 + .05 * this.day));
    this.emit({ t: 'struck', n: this.kills - k0 }); return true;
  }
  rally(x, z) { // Bütün askerler bayrağın çevresinde toplanır
    const h = fromWorld(x, z), t = this.at(h.q, h.r); if (this.phase !== 'night' || !t || t.type === 'mountain') return false;
    this.flag = { x, z }; this.troops.forEach((u, i) => { const a = i * 2.4, r = .3 * Math.sqrt(i), g = fromWorld(x + Math.cos(a) * r, z + Math.sin(a) * r), ok = this.at(g.q, g.r); u.hx = ok ? x + Math.cos(a) * r : x; u.hz = ok ? z + Math.sin(a) * r : z; });
    this.emit({ t: 'rally', x, z }); return true;
  }
  step(dt) {
    if (this.phase !== 'night') return;
    this.time += dt; this.boltCd -= dt;
    while (this.queue.length && this.queue[0].at <= this.time) { const s = this.queue.shift(); this.spawn(s.k, s.g); }
    for (const f of this.foes) this.foeStep(f, dt);
    for (const s of this.troops) if (s.hp > 0) this.troopStep(s, dt);
    this.towers(dt); this.auras(dt); this.shotsStep(dt); this.spread(dt);
    if (this.foes.some(f => f.hp <= 0)) this.foes = this.foes.filter(f => f.hp > 0);
    if (this.troops.some(f => f.hp <= 0)) this.troops = this.troops.filter(f => f.hp > 0);
    if (this.phase === 'night' && !this.queue.length && !this.foes.length) { this.calm = (this.calm || 0) + dt; if (this.calm > 1.6) { this.calm = 0; this.dawn(); } }
  }
  spread(dt) {
    for (const L of [this.foes, this.troops]) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = a.x - b.x, dz = a.z - b.z, m = a.d.boss || b.d.boss ? .85 : .36, d = hyp(dx, dz);
      if (d < m && d > 1e-4) { const p = (m - d) / d * Math.min(.5, dt * 5), ab = a.d.boss ? 0 : b.d.boss ? 1 : .5; a.x += dx * p * ab; a.z += dz * p * ab; b.x -= dx * p * (1 - ab); b.z -= dz * p * (1 - ab); }
    }
  }
  go(u, x, z, sp, dt) {
    const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz); if (d < 1e-4) return 0;
    const h = fromWorld(u.x, u.z), t = this.at(h.q, h.r);
    const m = Math.min(d, sp * dt * (t ? D.TERRAIN[t.type].speed : 1) * (u.foe && t && (t.type === 'river' || t.type === 'forest') ? 1 - .2 * this.perk('mire') : 1) * (u.slow > 0 ? .55 : 1) * (u.foe && D.isMoon(this.day) ? D.MOON.speed : 1));
    u.x += dx / d * m; u.z += dz / d * m; u.face = Math.atan2(dx, dz); u.state = 'walk'; return d - m;
  }
  near(list, u, r) { let b = null, bd = r; for (const o of list) if (o.hp > 0) { const d = hyp(o.x - u.x, o.z - u.z) - (o.d?.boss ? .5 : 0); if (d < bd) { bd = d; b = o; } } return b; }
  foeStep(u, dt) {
    if (u.wake > 0) { u.wake -= dt; u.state = 'spawn'; return; }
    u.cd -= dt; u.slow -= dt;
    if (u.sum && (u.sum -= dt) <= 0) { u.sum = u.d.summon; if (this.foes.length > 70) return; u.state = 'cast'; u.lock = 1; for (let i = 0; i < 2; i++) this.spawn('minion', u.cur, u.x + (i ? .7 : -.7), u.z); this.emit({ t: 'summon', u }); }
    if (u.lock > 0) { u.lock -= dt; return; }
    const s = this.near(this.troops, u, Math.max(1, u.d.range));
    if (s) { u.face = Math.atan2(s.x - u.x, s.z - u.z); if (hyp(s.x - u.x, s.z - u.z) > u.d.range) this.go(u, s.x, s.z, u.d.speed, dt); else this.hitWith(u, s, dt); return; }
    // Yanından geçtiği binaya bazen sapar.
    if (u.aim && (!u.aim.b || u.aim.b.ruin)) u.aim = null;
    const goal = u.aim || this.next.get(key(u.cur.q, u.cur.r)) || this.at(0, 0);
    const solid = goal.type === 'keep' || (goal.b && !goal.b.ruin), d = hyp(goal.x - u.x, goal.z - u.z);
    const reach = (goal.type === 'keep' ? 1.35 : 1.05) + Math.max(0, u.d.range - .6);
    if (solid && d <= reach) { u.face = Math.atan2(goal.x - u.x, goal.z - u.z); this.hitWith(u, goal, dt); return; }
    const left = solid ? this.go(u, goal.x, goal.z, u.d.speed, dt) : this.go(u, goal.x + u.ox, goal.z + u.oz, u.d.speed, dt);
    if (!solid && left < .12) {
      u.cur = goal;
      if (!u.d.boss && this.rnd() < .3) { const c = this.around(goal).filter(o => o?.b && !o.b.ruin); if (c.length) u.aim = this.pick(c); }
    }
  }
  hitWith(u, target, dt) {
    if (u.state !== 'hit') u.state = 'aim';
    if (u.cd > 0) return; u.cd = u.d.rate; u.state = 'hit'; u.swing = (u.swing || 0) + 1;
    if (u.d.shot) { this.shoot(u.d.shot, u, u.d.boss ? 1.6 : .5, target, u.dmg, { splash: u.foe ? u.d.splash : 0, foe: u.foe }); return; }
    this.emit({ t: 'swing', u });
    // Darbe, savurma animasyonunun ortasında iner.
    this.shots.push({ kind: 'blow', by: u, target, dmg: u.dmg, t: 0, dur: u.d.boss ? .55 : .35, foe: u.foe, splash: u.d.splash });
  }
  shoot(kind, from, h, target, dmg, o) {
    const d = hyp(target.x - from.x, target.z - from.z), sp = { arrow: 11, rock: 5.5, frost: 8, hex: 6 }[kind];
    const s = { id: this.nextId++, kind, x: from.x, z: from.z, h, target, tx: target.x, tz: target.z, dmg, t: 0, dur: Math.max(.15, d / sp), ...o };
    this.shots.push(s); this.emit({ t: 'shot', s });
  }
  shotsStep(dt) {
    const done = [];
    for (const s of this.shots) { s.t += dt; if (s.kind !== 'rock' && s.target.hp > 0) { s.tx = s.target.x; s.tz = s.target.z; } if (s.t >= s.dur) done.push(s); }
    if (!done.length) return;
    this.shots = this.shots.filter(s => s.t < s.dur);
    for (const s of done) {
      if (s.by && s.by.hp <= 0) continue;
      this.emit({ t: 'impact', s });
      if (s.foe) {
        if (s.target.d) { for (const o of s.splash ? this.troops.filter(o => hyp(o.x - s.tx, o.z - s.tz) < s.splash) : [s.target]) this.hurt(o, s.dmg); }
        else this.hurtTile(s.target, s.dmg);
      } else {
        const L = s.splash ? this.foes.filter(o => o.hp > 0 && hyp(o.x - s.tx, o.z - s.tz) < s.splash + (o.d.boss ? .5 : 0)) : [s.target];
        for (const o of L) { if (s.slow) o.slow = s.slow; this.hurt(o, s.dmg); }
      }
    }
  }
  hurt(u, dmg) {
    if (u.hp <= 0) return; u.hp -= dmg; this.emit({ t: 'hurt', u, dmg });
    if (u.hp <= 0) { if (u.foe) { this.kills++; if (u.d.boss) this.gain({ gold: 15, stone: 10, wood: 10 }); } this.emit({ t: 'die', u }); }
  }
  hurtTile(t, dmg) {
    if (t.type === 'keep') { if (this.phase !== 'night') return; this.keepHp = Math.max(0, this.keepHp - dmg); this.keepHurt += dmg; this.emit({ t: 'keepHit', dmg }); if (!this.keepHp) { this.phase = 'over'; this.emit({ t: 'lose' }); } return; }
    if (!t.b || t.b.ruin) return; t.b.hp -= dmg; this.emit({ t: 'tileHit', tile: t });
    if (t.b.hp <= 0) { t.b.hp = 0; t.b.ruin = true; this.next = this.flow(); this.emit({ t: 'ruin', tile: t }); }
  }
  troopStep(u, dt) {
    u.cd -= dt;
    const home = { x: u.hx, z: u.hz };
    let e = this.near(this.foes.filter(f => !(f.wake > .5) && hyp(f.x - u.hx, f.z - u.hz) < u.d.leash), u, 99);
    if (e) {
      const d = hyp(e.x - u.x, e.z - u.z) - (e.d.boss ? .5 : 0); u.face = Math.atan2(e.x - u.x, e.z - u.z);
      if (d <= u.d.range) { this.hitWith(u, e, dt); return; }
      this.walkTo(u, e.x, e.z, dt); return;
    }
    if (hyp(u.x - home.x, u.z - home.z) > .1) this.walkTo(u, home.x, home.z, dt);
    else u.state = 'idle';
  }
  // Suya girmeden, karo karo hedefe yürür.
  walkTo(u, x, z, dt) {
    const a = fromWorld(u.x, u.z), b = fromWorld(x, z), A = this.at(a.q, a.r), B = this.at(b.q, b.r);
    if (!A || !B || dist(a, b) <= 1) { this.go(u, x, z, u.d.speed, dt); return; }
    const k = key(b.q, b.r);
    if (u.pk !== k || u.pa !== A || !u.pn) {
      const from = new Map([[k, null]]), q = [B]; let n = null;
      while (q.length && !n) { const t = q.shift(); for (const o of this.around(t)) if (o && !from.has(key(o.q, o.r)) && (o.type !== 'mountain' || o === A)) { from.set(key(o.q, o.r), t); if (o === A) { n = t; break; } q.push(o); } }
      u.pk = k; u.pa = A; u.pn = n;
    }
    if (u.pn) this.go(u, u.pn.x, u.pn.z, u.d.speed, dt); else this.go(u, x, z, u.d.speed, dt);
  }
  towerStat(t) { const a = D.BUILD[t.b.type].atk, l = t.b.lvl - 1; return { ...a, dmg: a.dmg * (1 + .6 * l) * this.dmgMul(), rate: a.rate * Math.pow(.85, this.perk('drill')), range: a.range + this.perk('eagle') + .5 * l + (t.type === 'hill' ? 1.6 : 0) }; }
  towers(dt) {
    const fire = (t, a, st) => {
      if ((st.cd -= dt) > 0) return;
      let best = null, bs = 1e9;
      for (const f of this.foes) if (f.hp > 0 && !(f.wake > .6)) { const d = hyp(f.x - t.x, f.z - t.z); if (d > a.range || d < (a.min || 0)) continue; const s = hyp(f.x, f.z) + (a.slow && f.slow > 0 ? 6 : 0); if (s < bs) { bs = s; best = f; } }
      if (!best) return; st.cd = a.rate; this.emit({ t: 'fire', tile: t, target: best });
      this.shoot(a.kind, t, a.h + (t.type === 'hill' ? .4 : 0), best, a.dmg, { splash: a.splash, slow: a.slow });
    };
    for (const t of this.tiles.values()) if (t.b && !t.b.ruin && D.BUILD[t.b.type].atk) fire(t, this.towerStat(t), t.b);
    this.keepSt ||= { cd: 0 }; fire(this.at(0, 0), { ...D.KEEP.atk, dmg: D.KEEP.atk.dmg * (1 + .6 * (this.keepLvl - 1)) * this.dmgMul(), range: D.KEEP.atk.range + .4 * (this.keepLvl - 1) }, this.keepSt);
  }
  auras(dt) {
    this.auraT = (this.auraT || 0) + dt; if (this.auraT < .5) return; this.auraT -= .5;
    for (const t of this.alive('church')) {
      const a = D.BUILD.church.aura;
      for (const u of this.troops) if (u.hp > 0 && hyp(u.x - t.x, u.z - t.z) < a.r) u.hp = Math.min(u.max, u.hp + a.heal / 2);
      for (const u of this.foes) if (u.hp > 0 && !(u.wake > 0) && hyp(u.x - t.x, u.z - t.z) < a.r) this.hurt(u, a.burn / 2);
    }
  }
  dawn() {
    const survived = this.day; this.phase = 'day'; this.day++; this.redraws = 0; this.troops = []; this.shots = []; this.next = null;
    const got = [];
    for (const t of this.tiles.values()) if (t.b || t.type === 'keep') { const p = this.prod(t); if (Object.values(p).some(Boolean)) { this.gain(p); got.push({ tile: t, res: p }); } if (t.b && !t.b.ruin) t.b.hp = t.b.max; }
    if (D.isMoon(survived)) this.gain({ gold: D.MOON.gold });
    this.keepHp = Math.min(this.keepMax(), this.keepHp + Math.round(this.keepMax() * (.12 + .06 * this.alive('church').length)));
    this.offer = this.offers('armağan'); if (!this.offer.length) this.offer = null;
    this.draw(); let grave = null, find = null; for (const f of this.finds) f.left--;
    const gone = this.finds.filter(f => f.left <= 0); this.finds = this.finds.filter(f => f.left > 0);
    if (this.day % 3 === 0 && this.graves().length < 7) grave = this.addGrave();
    if (this.day >= D.FIND.first && (this.day - D.FIND.first) % D.FIND.every === 0) find = this.addFind();
    this.wave = this.planWave(this.day);
    const win = survived === D.WIN_NIGHT && !this.won; if (win) this.won = true;
    this.emit({ t: 'dawn', got, grave, find, gone, win, survived, hurt: this.keepHurt });
  }
  addGrave() {
    this.reseed('mezar', this.day); const g = [...this.tiles.values()].filter(t => t.type === 'grave'), O = { q: 0, r: 0 };
    const s = this.openSlots().map(o => ({ o, s: Math.min(5, dist(o, O)) + .8 * Math.min(4, ...g.map(x => dist(x, o))) + this.rnd() - (DIRS.some(([a, b]) => { const n = this.at(o.q + a, o.r + b); return n && n.type !== 'grave' && n.type !== 'mountain'; }) ? 0 : 9) })).filter(x => dist(x.o, O) >= 2 && this.finds.every(f => dist(f, x.o) > 1));
    if (!s.length) return null; s.sort((a, b) => b.s - a.s); return this.put(s[0].o.q, s[0].o.r, 'grave');
  }

  // ── kayıt ── (yalnızca gündüz alınır)
  save() { return JSON.stringify({ v: 1, diff: this.diff, seed: this.seed, day: this.day, won: this.won, res: this.res, keepHp: this.keepHp, hand: this.hand, base: this.base, daily: this.daily, finds: this.finds, found: this.found, guests: this.guests, closed: this.closed, more: this.more, retried: this.retried, redraws: this.redraws, kills: this.kills, keepLvl: this.keepLvl, wave: this.wave, perks: this.perks, offer: this.offer, tiles: [...this.tiles.values()].map(t => [t.q, t.r, t.type, t.v, t.b, t.sealed]) }); }
  restore(str) {
    const s = JSON.parse(str); if (s.v !== 1) throw new Error('eski kayıt');
    for (const k of ['diff', 'seed', 'day', 'won', 'res', 'keepHp', 'hand', 'redraws', 'kills', 'wave', 'perks', 'offer']) this[k] = s[k];
    // v0.2 kayıtlarında bu alanlar yok
    this.keepLvl = s.keepLvl || 1; this.base = s.base ?? s.seed; this.daily = s.daily || ''; this.finds = s.finds || []; this.found = s.found || 0; this.guests = s.guests || 0; this.closed = s.closed || 0; this.more = s.more || 0; this.retried = !!s.retried;
    this.tiles = new Map(); for (const [q, r, type, v, b, sealed] of s.tiles) this.tiles.set(key(q, r), { q, r, type, v, b, sealed, ...toWorld(q, r) }); return this;
  }
  static load(str, emit) { return new Game({ emit }).restore(str); }
}
