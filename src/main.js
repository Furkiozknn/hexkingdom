import * as THREE from 'three';
import { loadAssets, A } from './assets.js';
import { World } from './world.js';
import { Actors } from './actors.js';
import { FX } from './fx.js';
import { UI, $, resTxt, ico } from './ui.js';
import { Game } from './sim.js';
import * as D from './data.js';
import { L, lang, setLang } from './i18n.js';
import { toWorld, key } from './hex.js';
import { initAudio, sfx, setMuted, setMood } from './audio.js';

const HOME = 'https://furkiozknn.github.io/hexkingdom/';

// Tarayıcı saklamaya izin vermezse (gizli sekme, kum havuzu) kayıtlar oturum boyunca bellekte durur
const mem = {}, disk = { get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } }, set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { mem[k] = v || null; } } };
// Günün adası ayrı bir kayıtta durur, süren oyunun üstüne yazmaz
const slot = d => d ? 'hexkingdom.save.daily' : 'hexkingdom.save.v1', store = { get: d => disk.get(slot(d)), set: (v, d) => disk.set(slot(d), v) };
// Beklenen türde olmayan (elle bozulmuş, eski sürümden kalmış) ayar yok sayılır
const kind = v => Array.isArray(v) ? 'array' : typeof v, LS = { get(k, d) { try { const v = JSON.parse(disk.get('hexkingdom.' + k)) ?? d; return d === undefined || kind(v) === kind(d) ? v : d; } catch { return d; } }, set(k, v) { disk.set('hexkingdom.' + k, JSON.stringify(v)); } };
const app = window.hexkingdom = {
  sel: null, tile: null, speed: 1, paused: false, muted: false,
  best() { return LS.get('best', {}); },
  record(n) {
    const g = this.g, b = this.best(), k = g.diff, s = g.score(); if (!g.daily && n > (b[k] || 0)) { b[k] = n; LS.set('best', b); }
    if (g.daily) { const d = LS.get('daily', {}); if (d.day !== g.daily || s > d.score) LS.set('daily', { day: g.daily, score: s, nights: n }); }
  },
  /** Günün adası: tarih herkes için aynı kartları, düşmanları ve buluntuları verir. */
  today() { const d = new Date(), id = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'), b = LS.get('daily', {}); let run = 0; try { const s = JSON.parse(store.get(1)); if (s?.daily === id) run = s.day; } catch { /* bozuk kayıt */ } return { id, seed: Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 7919, name: d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' }), best: b.day === id ? b.score : 0, run }; },
  lastDiff() { const b = this.best(), d = LS.get('diff', Object.keys(b).length ? 'normal' : 'easy'); return D.DIFF[d] ? d : 'easy'; }, // ilk kez oynayan kolaydan başlar
  badges() { return LS.get('badges', []); },
  award(e) { // Yeni kazanılan nişanlar ekranın üstünde görünür
    if (document.body.className === 'menu') return; const have = this.badges(), add = Object.keys(D.BADGES).filter(k => !have.includes(k) && D.BADGES[k].test(this.g, e)); if (!add.length) return;
    LS.set('badges', [...have, ...add]); add.forEach(k => this.ui.toast(D.BADGES[k])); sfx('coin');
  },
  setLang(l) { setLang(l); LS.set('lang', l); this.ui.words(); if (this.g) this.ui.refresh(); },
  async boot() {
    setLang(LS.get('lang', /^tr/i.test(navigator.language) ? 'tr' : 'en')); $('#load p').textContent = L('Ada hazırlanıyor', 'Raising the island');
    const W = this.w = new World($('#c')); await loadAssets(p => { $('#load u').style.width = p * 100 + '%'; });
    if (location.href.startsWith(HOME)) for (const [rel, f] of [['apple-touch-icon', 'yayin-gorsel/ikon.png'], ['manifest', 'manifest.webmanifest']]) document.head.append(Object.assign(document.createElement('link'), { rel, href: f })); // ana ekrana eklenince simge
    this.fx = new FX(W, $('#tags')); this.actors = new Actors(W, this.fx); this.ui = new UI(this); W.addClouds();
    const base = f => () => { const g = new THREE.Group(); f(g); return g; }, T = (n, o) => g => { W.put(g, 'hex_grass'); if (n) W.put(g, n, o); };
    this.ui.thumbs(W.thumbs([['meadow', base(g => { T()(g); W.put(g, 'tree_single_B', { x: .35, z: -.3, s: .55 }); W.put(g, 'rock_single_C', { x: -.4, z: .2 }); })], ['forest', base(T('trees_A_large'))], ['hill', base(T('hills_A'))], ['mountain', base(T('mountain_B_grass'))], ['river', base(g => W.put(g, 'hex_river_A_curvy'))],
      ...Object.entries(D.BUILD).map(([id, b]) => [id, base(g => W.put(g, b.model))])]));
    $('#fit').onclick = () => this.fit(); this.setVol(LS.get('vol', 2)); this.bind(); const sq = LS.get('q', {}); if ([1, 2, 3].includes(sq.q) && Date.now() - sq.t < 12096e5) W.setQ(sq.q); // yavaş cihaz ulaştığı kademeyi iki hafta hatırlar, menü baştan takılmaz
    this.toTitle(); $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 700);
    this.last = performance.now(); if (!this.manual) { W.half = true; requestAnimationFrame(t => this.frame(t)); }
  },
  use(g) { this.g = g; g.emit = e => this.on(e); this.actors.clear(); this.fx.shots.forEach(v => this.w.scene.remove(v.o)); this.fx.shots.clear(); this.sel = this.tile = this.find = this.boss = null; $('#bossbar').hidden = true; this.w.cut(); this.w.moon = false; this.w.lit = false; this.w.views.forEach(v => { v.sig = ''; }); this.w.sync(g); this.w.setNight(false); setMood(false); this.marks(); },
  toTitle() { let s = store.get(), d = 0, g = null; try { d = s && JSON.parse(s).day; } catch { store.set(''); } if (d) try { g = Game.load(s); } catch { d = 0; } document.body.className = 'menu'; $('#banner').classList.remove('show'); this.use(g || this.demo()); this.ui.title(d); this.view(); },
  demo() { const g = new Game({ seed: 7 }); for (let k = 0; k < 7; k++) { for (let i = 0; i < 3; i++) { const s = g.openSlots().sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); g.place(i, s[0].q, s[0].r); } g.draw(); } g.gain({ wood: 400, stone: 400, food: 400, gold: 400 }); for (const id of ['lumber', 'mine', 'watermill', 'home', 'wizard', 'barracks', 'tower', 'windmill', 'catapult', 'market', 'home', 'church']) { const t = [...g.tiles.values()].find(t => !g.check(id, t)); if (t) g.build(id, t); } return g; },
  /** Arayüzün örtmediği ekran alanı. Kamera adayı buranın ortasına alır. */
  area() {
    const W = innerWidth, H = innerHeight, box = $('.title');
    if (document.body.className === 'menu') return !box ? [0, 0, W, H] : W < 820 && W < H ? [0, 0, W, box.offsetTop + 20] : [box.offsetLeft + box.offsetWidth, 0, W, H];
    const night = document.body.className === 'night', bl = $('#builds'), aside = getComputedStyle(bl).position === 'fixed', top = $('#top'), low = H <= 620 && W >= 560;
    const x0 = !night && aside ? bl.offsetLeft + bl.offsetWidth : 0, y0 = top.offsetTop + top.offsetHeight + (low || H < 700 ? 4 : 40);
    return [x0, y0, W - (!night && low ? 236 : 0), night ? $('#night').offsetTop : $('#dock').offsetTop - (W <= 820 && !low ? 92 : 0)];
  },
  /** Görüntüyü boş alanın ortasına kaydırır (kademeli). */
  aim(k = 1) { const [a, b, c, d] = this.area(), W = innerWidth, H = innerHeight, o = this.off ||= { x: 0, y: 0 }; o.x += (W / 2 - (a + c) / 2 - o.x) * k; o.y += (H / 2 - (b + d) / 2 - o.y) * k; this.w.cam.setViewOffset(W, H, o.x, o.y, W, H); },
  view(min = 0) {
    this.w.cut(); this.aim(); const w = this.w, C = w.center, [a, b, c, d] = this.area(), R = 1.9 + Math.max(...[...this.g.tiles.values(), ...this.g.finds].map(t => Math.hypot(t.x - C.x, t.z - C.z)));
    const D = Math.min(w.ctl.maxDistance, Math.max(min, innerHeight * Math.max(2 * R / Math.max(120, c - a), (1.42 * R + 1.5) / Math.max(90, d - b)) / (2 * Math.tan(w.cam.fov * Math.PI / 360))));
    w.ctl.target.set(C.x, 0, C.z); w.cam.position.copy(w.ctl.target).add(new THREE.Vector3(.294, .706, .647).multiplyScalar(D));
  },
  start(diff, daily) { initAudio(); if (!daily) LS.set('diff', diff); this.use(new Game(daily ? { diff: 'normal', seed: daily.seed, daily: daily.id } : { diff })); if (!daily) LS.set('morning', this.g.save()); this.play(); this.ui.banner(this.ui.when(1), daily ? L(`Günün adası, ${daily.name}`, `Daily island, ${daily.name}`) : L('Kartlarını seç, adanı büyüt', 'Pick your cards, grow your island')); },
  resume(daily) { initAudio(); try { this.use(Game.load(store.get(daily))); } catch { store.set('', daily); return this.start('easy'); } this.play(); },
  /** Yenilince bir kez, o günün sabahına dönülebilir. */
  chance() { const g = this.g; if (g.daily || g.retried || !D.DIFF[g.diff].retry) return null; try { const m = JSON.parse(LS.get('morning')); return m.day === g.day && m.base === g.base ? JSON.stringify({ ...m, retried: true }) : null; } catch { return null; } },
  play() { document.body.className = ''; this.ui.modal(''); this.paused = false; this.ui.refresh(true); this.view(18); this.guide(); this.save(); sfx('card'); this.ui.bless(); },
  strike(x, z) { // Gökten inen kırık çizgi, parlama ve halka
    const w = this.w, y = w.ground(x, z), P = []; for (let i = 0; i <= 9; i++) P.push(new THREE.Vector3(x + (i ? (Math.random() - .5) * 1.1 : 0), y + i * 1.3, z + (i ? (Math.random() - .5) * 1.1 : 0)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0), 40, .09, 5), new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true })), l = w.flash; l.position.set(x, y + 1.6, z); w.scene.add(m);
    w.anims.push({ g: m, t: 0, d: .45, f: (o, q) => { o.material.opacity = (1 - q) * (Math.random() * .4 + .6); l.intensity = 160 * (1 - q); if (q >= 1) { w.scene.remove(m); m.geometry.dispose(); } } }); this.fx.burst(x, y + .2, z, '#cdd8ff', 34, 3.6, .08, { glow: 1, grav: 3 }); this.fx.puff(x, y + .1, z, '#8d86a8', 12, .8); w.shake = .8; sfx('boom'); sfx('frost');
  },
  save() { if (this.g.phase === 'day') store.set(this.g.save(), this.g.daily); },

  // ── seçim ──
  undo() { if (this.g.undo()) { this.sel = this.tile = this.find = null; this.ghost(null); this.after(); this.save(); sfx('card'); } },
  bless(k) { this.g.bless(k); this.after(); this.save(); sfx('win'); this.ui.banner(D.PERKS[k].name, D.PERKS[k].text); if (this.g.offer) setTimeout(() => { if (!$('#modal').className) this.ui.bless(true); }, this.manual ? 0 : 1500); },
  select(k, v) {
    initAudio(); const g = this.g; if (k === 's') { if (g.phase !== 'night') return; this.sel = this.sel?.v === v ? null : { k, v }; if (this.sel) sfx('card'); this.spells(); return; }
    if (g.phase !== 'day') return; this.tile = this.find = null;
    if (k === 'b' && g.day < D.BUILD[v].from) this.ui.hint(L(`${D.BUILD[v].name} ${D.BUILD[v].from}. günde açılır`, `${D.BUILD[v].name} opens on day ${D.BUILD[v].from}`), true); else
    if (this.sel?.k === k && this.sel.v === v) this.sel = null; else { this.sel = { k, v }; sfx('card'); if (k === 'b' && !g.afford(g.cost(v))) this.ui.hint(L('Bunun için malzemen yetmiyor', 'You need more goods for this'), true); }
    this.after();
  },
  spells() { $('#bolt').classList.toggle('sel', this.sel?.v === 'bolt'); $('#flag').classList.toggle('sel', this.sel?.v === 'flag'); this.w.reach.visible = false; },
  after(deal) { this.ui.refresh(deal); this.ui.info(); this.marks(); this.guide(); },
  marks() {
    $('#info').classList.toggle('c', this.sel?.k === 'c'); $('#info').classList.toggle('mini', !!this.sel);
    const g = this.g, W = this.w, box = $('#labels'); this.valid = new Map(); this.labels = []; box.innerHTML = ''; W.hover.visible = W.reach.visible = false;
    const add = (p, y, h) => { this.valid.set(key(p.q, p.r), p); if (h) { const el = document.createElement('div'); el.innerHTML = h; box.append(el); this.labels.push({ el, x: p.x, y: y + .25, z: p.z }); } };
    if (this.sel?.k === 'c') { const ty = g.hand[this.sel.v].type; for (const p of g.openSlots()) { const r = g.tileReward(ty, p.q, p.r); p.y = -.1; const f = g.findAt(p.q, p.r); add(p, 0, (f ? ico('gift') + ' ' : '') + (r.match || r.closed ? resTxt(r.res) : '')); } W.marks([...this.valid.values()], '#fff3c4'); }
    else if (this.sel?.k === 'b') { const b = D.BUILD[this.sel.v]; for (const t of g.tiles.values()) if (!g.check(this.sel.v, t)) { const n = g.count(t); add({ q: t.q, r: t.r, x: t.x, z: t.z, y: t.type === 'hill' ? .45 : .07, tile: t }, t.type === 'hill' ? .5 : 0, b.prod ? resTxt(g.yields(this.sel.v, t)) : b.troop ? `${b.troop.count(n)} ${ico('pop')}` : b.atk && t.type === 'hill' ? L('uzun menzil', 'long range') : ''); } W.marks([...this.valid.values()], g.afford(g.cost(this.sel.v)) ? '#a5ff6a' : '#ff9a6a'); }
    else W.marks([], '#fff');
    if (g.phase === 'day' && this.sel?.k !== 'b') for (const f of g.finds) if (!this.valid.has(key(f.q, f.r))) { const el = document.createElement('div'); el.className = 'find'; el.innerHTML = `${ico('gift')} ${D.FINDS[f.kind].name}`; box.append(el); this.labels.push({ el, x: f.x, y: 1.05, z: f.z }); }
    if (this.tile?.b && !this.tile.b.ruin) { const b = D.BUILD[this.tile.b.type], r = b.atk ? g.towerStat(this.tile).range : b.aura?.r; if (r) this.reach(this.tile, r); }
    this.glow(this.tile, this.tile?.b && !this.tile.b.ruin && this.tile.b.type);
    if (this.tile) this.hoverAt(this.tile, '#ffffff');
    const show = g.phase === 'day' && document.body.className === '' && !this.sel; W.showPath(show ? g.graves().map(x => g.route(x)) : []);
  },
  feeders(t, id) { // Seçilen binayı besleyen komşu karolar altın renkte parlar
    const W = { lumber: ['forest'], mine: ['mountain', 'hill'], watermill: ['river'], market: ['river'], wizard: ['river'], range: ['forest'], smith: ['mountain'] }[id] || [], B = { home: '*', market: ['home'], barracks: ['home'], church: ['home'], smith: ['mine'], watermill: ['lumber'] }[id];
    return this.g.around(t).filter(o => o && (W.includes(o.type) || (id === 'windmill' && o.type === 'meadow' && !o.b) || (B && o.b && !o.b.ruin && (B === '*' || B.includes(o.b.type))) || (o.type === 'keep' && (id === 'home' || id === 'barracks'))));
  },
  glow(t, id) { this.w.feedMarks(t && id ? this.feeders(t, id) : []); },
  reach(t, r) { const m = this.w.reach; m.visible = true; m.position.set(t.x, .5, t.z); m.scale.set(r, 1, r); },
  hoverAt(t, c) { const h = this.w.hover; h.visible = true; h.position.set(t.x, t.y ?? (t.type === 'hill' ? .45 : .09), t.z); h.material.color.set(c); },
  move(e) {
    if (this.sel?.k === 's') { const p = this.w.pickPoint(e); if (p && e.pointerType !== 'touch') this.reach(p, this.sel.v === 'bolt' ? D.BOLT.r : .6); return; }
    if (e.pointerType === 'touch' || document.body.className) return; const h = this.w.pickHex(e); if (!h) return; const k = key(h.q, h.r); if (k === this.hk) return; this.hk = k; const v = this.valid.get(k); this.ghost(null);
    if (!this.sel) return; this.glow(v?.tile, this.sel.k === 'b' && this.sel.v); if (!v) { this.w.hover.visible = this.w.reach.visible = false; return; }
    this.hoverAt(v, '#ff6a3a'); this.ghost(v); if (this.sel.k === 'b') { const b = D.BUILD[this.sel.v], r = b.atk ? b.atk.range + (v.tile.type === 'hill' ? 1.6 : 0) : b.aura?.r; if (r) this.reach(v, r); }
  },
  ghost(v) { // Fare altındaki yerin önizlemesi
    const W = this.w; if (this.gh) { W.scene.remove(this.gh); this.gh = null; } if (!v || !this.sel) return;
    const g = new THREE.Group(), n = this.sel.k === 'b' ? D.BUILD[this.sel.v].model : null;
    if (n) W.put(g, n); else { const t = this.g.hand[this.sel.v].type; if (t === 'river') W.put(g, 'hex_river_A'); else { W.put(g, 'hex_grass'); const m = { forest: 'trees_A_large', hill: 'hills_A', mountain: 'mountain_B_grass' }[t]; if (m) W.put(g, m); } }
    const M = this.gm ||= Object.assign(A.mats.hexagons.clone(), { transparent: true, opacity: .72 }); g.traverse(o => { if (o.isMesh) { o.material = M; o.castShadow = false; } }); g.position.set(v.x, n ? (v.tile.type === 'hill' ? .4 : 0) : -.12, v.z); W.scene.add(g); this.gh = g;
  },
  tap(e) {
    if (document.body.className === 'menu' || document.body.className === 'over') return; if (this.sel?.k === 's') { const p = this.w.pickPoint(e), g = this.g; if (this.sel.v === 'bolt') { if (!g.bolt(p.x, p.z)) return this.ui.hint(L('Yıldırım henüz hazır değil', 'Lightning is still charging'), true); } else if (!g.rally(p.x, p.z)) return this.ui.hint(L('Bayrak adada, dağ olmayan bir yere dikilir', 'Plant the flag on the island, not on a mountain'), true); this.sel = null; return this.spells(); }
    const h = this.w.pickHex(e); if (!h) return; const g = this.g, k = key(h.q, h.r), v = this.valid.get(k);
    if (this.sel && v) {
      if (this.sel.k === 'c') { const i = this.sel.v; this.sel = null; this.ghost(null); g.place(i, h.q, h.r); const nx = g.hand.findIndex(c => !c.used); if (nx >= 0 && g.day > 1) this.sel = { k: 'c', v: nx }; }
      else { if (!g.afford(g.cost(this.sel.v))) { sfx('no'); return this.ui.hint(L('Malzemen yetmiyor', 'Not enough goods'), true); } g.build(this.sel.v, v.tile); this.ghost(null); if (!g.afford(g.cost(this.sel.v))) this.sel = null; }
      this.hk = null; this.after(); this.save(); return;
    }
    const t = g.at(h.q, h.r); this.find = t ? null : g.findAt(h.q, h.r) || null; if (this.sel && !(this.find && this.sel.k === 'b')) { if (t || this.sel.k === 'c') { sfx('no'); return this.ui.hint(this.sel.k === 'b' ? g.check(this.sel.v, t) : L('Kart, adaya bitişik boş bir yere konur', 'Place the card on an empty spot touching the island'), true); } this.sel = null; this.ghost(null); return this.after(); }
    if (this.find) { this.sel = null; this.ghost(null); } this.tile = t && t !== this.tile ? t : null; if (this.tile || this.find) sfx('card'); this.ui.info(); this.marks();
  },
  act(a, r) { const g = this.g, t = this.tile; if (a === 'close') { this.sel = this.tile = this.find = null; this.ghost(null); } if (a === 'repair') g.repair(t); if (a === 'up') g.upgrade(t); if (a === 'seal') { g.seal(t); this.tile = null; } if (a === 'keep') g.upKeep(); if (a === 'raze') { g.demolish(t); this.tile = null; } if (a === 'trade') g.trade(r); this.after(); this.save(); },
  redraw() { if (!this.g.redraw()) return; this.sel = null; sfx('card'); this.after(true); this.save(); },
  night() { const g = this.g; if (g.phase !== 'day' || document.body.className) return; if (g.offer) return this.ui.bless(); this.sel = this.tile = this.find = null; this.ghost(null); g.startNight(); },
  setSpeed() { this.speed = this.speed % 3 + 1; $('#speed').textContent = this.speed + '×'; },
  mute() { this.setVol((this.vol + 2) % 3); },
  setVol(v) { if (![0, 1, 2].includes(v)) v = 2; this.vol = v; LS.set('vol', v); setMuted([0, .3, .8][v]); $('#mute').innerHTML = ico(['mute', 'low', 'snd'][v]); },
  fit() { this.view(15); },
  guide() {
    const g = this.g; let h = ''; if (g.phase === 'day' && document.body.className === '') {
      const used = g.hand.filter(c => c.used).length;
      if (g.day === 1) { if (this.sel?.k === 'c') h = L('Parlayan yerlerden birine koy', 'Place it on a glowing spot'); else if (!used) h = L('Bir arazi kartı seç', 'Pick a land card'); else if (!g.alive().length) h = this.sel?.k === 'b' ? L('Yeşil yerlerden birine kur', 'Build on a green spot') : L('Şimdi bir bina kur: Oduncu, ormanın yanına', 'Now build: a Woodcutter next to the forest'); else if (used < 3) h = L('Kalan kartlarını da yerleştir', 'Place your other cards too'); else h = L('Hazırsan geceyi başlat. Kırmızı oklar düşmanın yolu', 'Start the night when ready. Red arrows show the enemy road'); }
      else if (g.day === 2 && !g.alive('tower').length && !g.alive('barracks').length) h = L('Kırmızı okların yanına bir okçu kulesi veya kışla kur', 'Build an Archer tower or Barracks near the red arrows');
      else { const r = g.roster(); if (D.isMoon(g.day)) h = L('Bu gece kanlı ay var, düşman daha hızlı', 'Blood moon tonight: the dead move faster'); else if (g.isBoss(g.day)) h = L(`Bu gece ${g.bossName(g.day)} geliyor`, `Tonight: ${g.bossName(g.day)}`); else if (r.list.length > g.res.food) h = L('Yemeğin bütün askerlere yetmiyor', 'Not enough food for all your soldiers'); else if (r.want > r.cap) h = L(`${r.want - r.cap} asker yersiz kaldı, ev kur`, `${r.want - r.cap} soldiers have no room, build a house`); else if (g.finds.length && g.day < 8) { const f = g.finds[g.finds.length - 1]; h = `${D.FINDS[f.kind].name}: ${D.FINDS[f.kind].text}`; } }
    } this.ui.hint(h);
  },

  // ── oyundan gelen olaylar ──
  on(e) {
    const { fx, w, g, ui } = this;
    switch (e.t) {
      case 'tile': { const t = e.tile; w.sync(g, true); setTimeout(() => { fx.burst(t.x, -.3, t.z, '#dff6f2', 16, 2.2, .09); w.shake = .25; }, 260); sfx('tile'); fx.tag(t.x, 1.1, t.z, resTxt(e.res), '', 1.7, .3); break; }
      case 'find': { const f = e.f, n = D.FINDS[f.kind]; w.sync(g, true); setTimeout(() => fx.burst(f.x, .4, f.z, '#ffe08a', 40, 2.6, .07, { glow: 1, grav: 1.5 }), 200); sfx('win'); if (e.res) fx.tag(f.x, 1.9, f.z, resTxt(e.res), 'big', 3, .5);
        ui.banner(n.name, f.kind === 'raft' ? L('Yükü artık senin', 'The cargo is yours') : f.kind === 'camp' ? L('2 okçu her gece kaleni bekleyecek', '2 archers will guard your castle every night') : L('Sunak bir armağan veriyor', 'The altar grants a gift')); if (f.kind === 'altar') setTimeout(() => { if (this.g === g && !$('#modal').className) ui.bless(true); }, this.manual ? 0 : 1700); break; }
      case 'build': w.sync(g, true); fx.puff(e.tile.x, .15, e.tile.z, '#e8d9b8', 14, .7); sfx('build'); break;
      case 'raze': w.sync(g); fx.puff(e.tile.x, .3, e.tile.z, '#a99a92', 14, .6); sfx('boom'); break;
      case 'undo': w.sync(g); break;
      case 'seal': w.sync(g); fx.burst(e.tile.x, .3, e.tile.z, '#ffe9a0', 30, 2, .06, { glow: 1, grav: 1 }); sfx('dawn'); fx.tag(e.tile.x, 1.5, e.tile.z, L('Mühürlendi', 'Sealed'), '', 2); break;
      case 'bless': if (e.k === 'eagle' || e.k === 'mason') w.sync(g); break;
      case 'bolt': this.strike(e.x, e.z); break;
      case 'rally': { const o = this.flagO ||= (() => { const o = A.models.flag_blue.clone(); o.scale.setScalar(4); return o; })(); o.position.set(e.x, w.ground(e.x, e.z), e.z); w.scene.add(o); sfx('night'); break; }
      case 'trade': sfx('coin'); break;
      case 'night': this.flagO?.removeFromParent(); this.spells(); document.body.className = 'night'; w.moon = D.isMoon(g.day); w.setNight(true); setMood(true); sfx('night'); this.marks(); ui.info(); ui.refresh(); ui.hint(''); ui.banner(ui.when(g.day, 1), g.isBoss(g.day) ? L(`${g.bossName(g.day)} uyanıyor`, `${g.bossName(g.day)} is waking`) : D.isMoon(g.day) ? L('Kanlı ay doğdu', 'The blood moon is up') : L('Mezarlar açılıyor', 'The graves are opening')); break;
      case 'spawn': fx.burst(e.u.x, .1, e.u.z, '#4b3a4a', e.u.d.boss ? 40 : 9, e.u.d.boss ? 3.2 : 1.5, e.u.d.boss ? .14 : .07); if (e.u.d.boss) { sfx('roar'); w.shake = 1; if (!this.boss && !matchMedia('(prefers-reduced-motion:reduce)').matches) w.film(e.u.x, e.u.z); this.boss = e.u; ui.banner(e.u.d.name, L('mezarından kalktı', 'has risen from the grave')); $('#bossbar b').textContent = e.u.d.name; $('#bossbar').hidden = false; } else sfx('bones'); break;
      case 'summon': fx.burst(e.u.x, .6, e.u.z, '#c26bff', 24, 2.4, .09, { glow: 1, grav: 0 }); sfx('hex'); break;
      case 'shot': fx.shot(e.s); sfx(e.s.kind); break;
      case 'fire': { const b = w.views.get(key(e.tile.q, e.tile.r))?.g.userData.b?.getObjectByName('catapult_turret_blue'); if (b) { b.rotation.y = Math.atan2(e.target.x - e.tile.x, e.target.z - e.tile.z) - b.parent.rotation.y - (b.parent.parent.rotation.y || 0); const arm = b.getObjectByName('catapult_arm_blue'); if (arm) { const r0 = arm.userData.r0 ??= arm.rotation.x; w.anims.push({ g: arm, t: 0, d: .9, f: (o, q) => { o.rotation.x = r0 + (q < .15 ? q / .15 : 1 - (q - .15) / .85) * 1.3; } }); } } break; }
      case 'impact': { const s = e.s, y = w.ground(s.tx, s.tz); if (s.kind === 'rock') { fx.burst(s.tx, y + .15, s.tz, '#a79c90', 16, 2.6, .1); fx.puff(s.tx, y + .1, s.tz, '#cbbfae', 8, .5); sfx('boom'); w.shake = Math.max(w.shake, .3); } else if (s.kind === 'frost') fx.burst(s.tx, y + .4, s.tz, '#9be9ff', 9, 1.7, .06, { glow: 1, grav: 1 }); else if (s.kind === 'hex') fx.burst(s.tx, y + .5, s.tz, '#c26bff', 9, 1.6, .07, { glow: 1, grav: 1 }); else if (s.kind === 'blow' && s.splash) { fx.burst(s.tx, y + .1, s.tz, '#b8a89a', 14, 2.6, .11); sfx('boom'); w.shake = Math.max(w.shake, .55); } break; }
      case 'hurt': fx.burst(e.u.x, w.ground(e.u.x, e.u.z) + .45, e.u.z, e.u.foe ? '#fff4dc' : '#ff7a6a', 3, 1.3, .045); if (e.dmg > 4 && Math.random() < .5) fx.tag(e.u.x, 1, e.u.z, Math.round(e.dmg), 'dmg', .7); sfx('bone'); break;
      case 'die': this.actors.die(e.u); if (e.u.foe) { sfx('bones'); fx.burst(e.u.x, .4, e.u.z, '#efe6d0', e.u.d.boss ? 60 : 8, e.u.d.boss ? 4 : 1.7, e.u.d.boss ? .15 : .06); if (e.u.d.boss) { sfx('boom'); w.shake = 1; this.boss = g.foes.find(f => f.d.boss && f.hp > 0) || null; $('#bossbar').hidden = !this.boss; if (this.boss) $('#bossbar b').textContent = this.boss.d.name; ui.banner(e.u.d.name + L(' devrildi', ' has fallen'), L('+15 altın, +10 odun, +10 taş', '+15 gold, +10 wood, +10 stone')); } } break;
      case 'keepHit': w.shake = Math.max(w.shake, .3); fx.burst((Math.random() - .5) * 1.4, .6, (Math.random() - .5) * 1.4, '#b9b3ae', 6, 1.6, .08); sfx('thud'); if (!this.kw || performance.now() - this.kw > 9000) { this.kw = performance.now(); ui.hint(L('Kale saldırı altında', 'The castle is under attack'), true); } break;
      case 'tileHit': fx.burst(e.tile.x, .5, e.tile.z, '#a9805a', 4, 1.4, .06); sfx('thud'); break;
      case 'ruin': w.sync(g); fx.burst(e.tile.x, .5, e.tile.z, '#8a6a4e', 26, 2.8, .12); fx.puff(e.tile.x, .3, e.tile.z, '#8d8390', 12, .6); sfx('boom'); w.shake = .6; fx.tag(e.tile.x, 1.4, e.tile.z, D.BUILD[e.tile.b.type].name + L(' yıkıldı', ' destroyed'), 'big', 2.2); break;
      case 'dawn': this.record(e.survived); this.actors.clear(true); this.flagO?.removeFromParent(); this.sel = null; this.spells(); document.body.className = ''; this.boss = null; $('#bossbar').hidden = true; w.setNight(false); setMood(false); w.sync(g, true); sfx('dawn'); if (!g.daily) LS.set('morning', g.save()); // günün adası asıl oyunun sabahını ezmesin
        e.got.forEach(({ tile, res }, i) => { fx.tag(tile.x, 1.5, tile.z, resTxt(res), '', 2.1, .5 + i * .09); }); setTimeout(() => sfx('coin'), 700);
        if (e.grave) { fx.puff(e.grave.x, .3, e.grave.z, '#6b4a86', 16, .7); fx.tag(e.grave.x, 1.6, e.grave.z, L('Yeni mezarlık', 'New graveyard'), 'big', 3.4, 1.2); }
        if (e.gone.length) fx.tag(e.gone[0].x, 1.2, e.gone[0].z, L('Uzaklaştı', 'Gone'), '', 2.6, .8);
        if (e.win) { sfx('win'); this.after(true); ui.end(true); } else { const fn = e.find && D.FINDS[e.find.kind].name; ui.banner(ui.when(g.day), fn && e.grave ? L(`Kıyıda yeni mezarlık, açıkta ${fn.toLowerCase()}`, `New graveyard on the shore, ${fn.toLowerCase()} at sea`) : e.grave ? L('Kıyıda yeni bir mezarlık açıldı', 'A new graveyard opened on the shore') : fn ? L(`${fn} göründü`, `${fn} spotted at sea`) : L('Köy bu geceyi atlattı', 'The village made it through the night')); this.after(true); const G = g, n = g.day; setTimeout(() => { if (this.g === G && g.day === n && !$('#modal').className) ui.bless(); }, this.manual ? 0 : 1900); } this.save(); break;
      case 'lose': { document.body.className = 'over'; $('#bossbar').hidden = true; const back = this.chance(); store.set(back || '', g.daily); this.record(g.day - 1); sfx('lose'); sfx('boom'); setMood(false); w.shake = 1.5; w.collapse(); this.actors.gloat(); w.cut(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) w.film(0, 0, 13, 60);
        for (let i = 0; i < 6; i++) setTimeout(() => { if (this.g !== g) return; fx.burst((Math.random() - .5) * 1.6, 1.4 - i * .2, (Math.random() - .5) * 1.6, '#8a8580', 26, 3.4, .16); fx.puff((Math.random() - .5) * 1.8, .3, (Math.random() - .5) * 1.8, '#a79d96', 9, .9); if (i % 2) { sfx('boom'); w.shake = .9; } }, i * 260);
        ui.refresh(); setTimeout(() => { if (this.g === g) ui.end(false, back); }, this.manual ? 1500 : 3200); break; }
    }
    this.award(e);
  },
  bind() {
    // Boş click dinleyicisi bilerek duruyor: Chrome, dokunuşun değdiği öğe tıklamaya yanıt vermiyorsa dokunuşu 16 piksele kadar yakındaki düğmeye yöneltir.
    // O zaman üst çubuğun ya da kartların hemen yanındaki karoya dokunmak kart koymak yerine Yardım'ı açıyor ya da başka kartı seçiyordu.
    const c = $('#c'); let d = null; c.addEventListener('click', () => {}); c.addEventListener('pointerdown', e => { const night = this.g.phase === 'night', film = night && !!this.w.shot; if (night) this.w.cut(); d = d || film ? { bad: 1 } : { x: e.clientX, y: e.clientY, b: e.button, t: performance.now() }; });
    c.addEventListener('pointermove', e => this.move(e)); addEventListener('pointercancel', () => { d = null; });
    addEventListener('pointerup', e => { const p = d; d = null; if (p && !p.bad && p.b === 0 && e.target === c && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 9 && performance.now() - p.t < 600) this.tap(e); });
    c.addEventListener('contextmenu', e => e.preventDefault());
    this.keys = {}; addEventListener('keyup', e => { this.keys[e.code] = 0; });
    addEventListener('keydown', e => { this.keys[e.code] = 1; if (e.repeat || document.body.className === 'menu' || $('#modal').className) return; const k = e.key; if (k >= '1' && k <= '3') { if (this.g.phase === 'night') return this.select('s', k === '1' ? 'bolt' : 'flag'); if (!this.g.hand[k - 1].used) this.select('c', k - 1); } else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) this.undo(); else if (e.code === 'KeyF') this.setSpeed(); else if (e.code === 'KeyH') this.fit(); else if (e.code === 'KeyM') this.mute(); else if (k === 'Escape') this.act('close'); else if (e.code === 'Space') { e.preventDefault(); this.night(); } });
  },
  frame(t) { requestAnimationFrame(x => this.frame(x)); const dt = Math.min(.05, (t - this.last) / 1000); this.slow = (this.slow || 0) * .97 + ((t - this.last) > 36 ? .03 : 0); this.last = t; if (this.slow > .8 && !(this.w.q > 2)) { this.slow = 0; this.w.lower(); LS.set('q', { q: this.w.q, t: Date.now() }); } this.tick(dt); this.w.render(); },
  tick(dt) {
    const g = this.g, w = this.w, film = g.phase === 'night' && !!w.shot, sd = this.paused ? 0 : film ? dt * .85 : dt * this.speed; document.documentElement.classList.toggle('film', film);
    if (g.phase === 'night') for (let s = sd; s > 1e-6; s -= .04) g.step(Math.min(.04, s));
    const vd = g.phase === 'day' ? dt : sd; this.actors.update(vd, g); this.fx.life(vd, g); if (g.phase === 'night') { const c = Math.max(0, g.boltCd / (g.boltMax || 1)); $('#bolt u').style.width = (1 - c) * 100 + '%'; $('#bolt small').textContent = c > 0 ? Math.ceil(g.boltCd) + L(' sn', ' s') : L('Vuracağın yere dokun', 'Tap where to strike'); } this.fx.update(vd || 0);
    const K = this.keys || {}, mx = (K.KeyD || K.ArrowRight || 0) - (K.KeyA || K.ArrowLeft || 0), mz = (K.KeyS || K.ArrowDown || 0) - (K.KeyW || K.ArrowUp || 0);
    if ((mx || mz) && !w.shot && document.body.className !== 'menu') { const f = new THREE.Vector3().subVectors(w.ctl.target, w.cam.position).setY(0).normalize(), v = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(mx).addScaledVector(f, -mz).multiplyScalar(dt * w.cam.position.distanceTo(w.ctl.target) * .6); w.ctl.target.add(v); w.cam.position.add(v); }
    w.ctl.enabled = document.body.className !== 'menu' && !w.shot; if (document.body.className === 'menu') { const o = w.cam.position.clone().sub(w.ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * .03); w.cam.position.copy(w.ctl.target).add(o); }
    if ((this.at = (this.at || 0) + dt) > .05) { this.aim(Math.min(1, this.at * 5)); this.at = 0; }
    setMood(g.phase === 'night', g.phase === 'night' ? Math.min(1, g.foes.length / 14) + (this.boss ? .6 : 0) : 0); w.update(dt); for (const l of this.labels || []) { const s = w.screen(l.x, l.y, l.z); l.el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%)`; }
    if (this.boss) $('#bossbar u').style.width = Math.max(0, this.boss.hp / this.boss.max * 100) + '%';
    if (g.phase === 'night' && (this.rt = (this.rt || 0) + dt) > .3) { this.rt = 0; const b = $('#res .i') && document.querySelectorAll('#res b'); if (b?.length) { b[4].textContent = `${g.troops.length}/${g.popCap()}`; b[5].textContent = Math.ceil(g.keepHp); } }
  },
};
app.manual = window.__manual; app.boot().catch(e => { console.error(e); $('#load p').textContent = L('Oyun açılamadı: ', 'Could not start: ') + e.message + L('. Güncel bir Chrome, Edge veya Safari dene.', '. Try a recent Chrome, Edge or Safari.'); });
