import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { A, fuse } from './assets.js';
import { DIRS, key, toWorld, fromWorld } from './hex.js';
import { BUILD } from './data.js';

const SEA = -.42, C = h => new THREE.Color(h);
const DAY = { sky: C('#8fd3e0'), sea: C('#2f9fb8'), deep: C('#1d7f9e'), shallow: C('#5cc7cb'), foam: C('#eefaf2'), sun: C('#fff0cf'), sunI: 3.1, hemi: C('#d5f0ff'), ground: C('#7a8a4a'), hemiI: 1.45, dir: new THREE.Vector3(9, 15, 7) };
const NIGHT = { sky: C('#14122e'), sea: C('#17254f'), deep: C('#0f173a'), shallow: C('#27437a'), foam: C('#7f9fd0'), sun: C('#93a8ff'), sunI: 2.3, hemi: C('#7f8ce0'), ground: C('#3d3058'), hemiI: 1.7, dir: new THREE.Vector3(-8, 13, -6) };
const RIVERS = { A: [0, 3], A_curvy: [0, 3], B: [3, 5], C: [3, 4], D: [1, 3, 5], E: [0, 3, 5], F: [0, 1, 3], G: [2, 3, 4], H: [0, 2, 3, 4], I: [1, 2, 4, 5], J: [0, 1, 2, 3], K: [1, 2, 3, 4, 5], L: [0, 1, 2, 3, 4, 5] };

export class World {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = DAY.sky.clone(); this.scene.fog = new THREE.Fog(DAY.sky.clone(), 40, 105);
    this.cam = new THREE.PerspectiveCamera(36, 1, .5, 220); this.cam.position.set(9, 15, 17);
    const c = this.ctl = new MapControls(this.cam, canvas);
    Object.assign(c, { enableDamping: true, dampingFactor: .09, minDistance: 7, maxDistance: 52, minPolarAngle: .25, maxPolarAngle: 1.18, zoomSpeed: 1.3, panSpeed: 1.1 });
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 3;
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1.4); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.lamp = new THREE.PointLight('#ffb05e', 0, 9, 1.6); this.lamp.position.set(0, 2.4, 1.9); this.scene.add(this.lamp);
    // Işık sayısı hiç değişmez: değişirse bütün gölgelendiriciler yeniden derlenir ve oyun takılır
    this.flash = new THREE.PointLight('#b9c6ff', 0, 14, 1.4); this.bossL = new THREE.PointLight('#ff3b2f', 0, 5, 1.6); this.scene.add(this.flash, this.bossL);
    this.k = 0; this.kTo = 0; this.t = 0; this.views = new Map(); this.anims = []; this.spins = []; this.shake = 0;
    this.land = new THREE.Group(); this.scene.add(this.land);
    this.sea = new Map(); this.makeSea(); this.makeOverlay();
    this.clouds = []; this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight, m = Math.min(devicePixelRatio || 1, [2, 1.4, 1, .75][this.q || 0]); this.r.setPixelRatio(m); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 36; this.cam.updateProjectionMatrix(); }

  makeSea() {
    this.seaU = { t: { value: 0 }, a: { value: DAY.sea.clone() }, b: { value: DAY.deep.clone() }, s: { value: DAY.foam.clone() }, fogColor: { value: this.scene.fog.color }, k: { value: 0 } };
    const m = this.seaM = new THREE.ShaderMaterial({ defines: { Q: 0 }, uniforms: this.seaU, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 p;uniform float t,k;uniform vec3 a,b,s,fogColor;
      vec2 h2(vec2 q){q=vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)));return fract(sin(q)*43758.5453);}
      float vor(vec2 x){vec2 n=floor(x),f=fract(x);float d=8.,e=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=h2(n+g);o=.5+.42*sin(t*.55+6.28*o);float r=length(g+o-f);if(r<d){e=d;d=r;}else if(r<e)e=r;}return e-d;}
      void main(){float w=sin(p.x*.16+t*.25)*sin(p.z*.13-t*.2)*.5+.5;vec3 c=mix(b,a,w);vec2 q=p.xz+vec2(sin(p.z*.7+t*.5),cos(p.x*.6+t*.4))*.28;float v=vor(q*.62+vec2(t*.05,0.));float D=length(p.xz-cameraPosition.xz);
      #if Q < 2
      float v2=vor(q*.23-vec2(0.,t*.03));
      #else
      float v2=.22; // zayıf ekran kartında ikinci desen atlanır: deniz her pikselde hesaplanır, ilk günlerde ekranın tamamıdır
      #endif
      c=mix(c,a*1.16,smoothstep(.0,.5,v2)*.35);c=mix(c,s,(1.-smoothstep(.0,.07,v))*(.05+.17*smoothstep(.45,.8,w))*(1.-.6*k)*(1.-smoothstep(18.,46.,D)));c=mix(c,fogColor,smoothstep(40.,105.,distance(p,cameraPosition)));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), m); s.position.y = SEA - .05; this.scene.add(s);
    const hex = new THREE.CircleGeometry(1.1547, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6);
    const ring = (y, col) => { const i = new THREE.InstancedMesh(hex, new THREE.MeshBasicMaterial({ color: col }), 400); i.count = 0; i.position.y = y; i.frustumCulled = false; this.scene.add(i); return i; };
    this.shallow = ring(SEA - .03, DAY.shallow); this.foam = ring(SEA - .01, DAY.foam);
  }
  makeOverlay() {
    const ringG = new THREE.RingGeometry(.93, 1.09, 6, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), fillG = new THREE.CircleGeometry(1.05, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6);
    const mk = (g, o) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false }), 300); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; this.scene.add(m); return m; };
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.25, .62], [.55, .2], [1, 0]].forEach(([a, v]) => gr.addColorStop(a, `rgba(255,255,255,${v})`)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    // Gece evlerin, kalenin ve mezarlıkların çevresine düşen ışık; gerçek ışıktan çok daha ucuzdur
    this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), 200); this.pool.count = 0; this.pool.frustumCulled = false; this.pool.renderOrder = 2; this.pool.setColorAt(0, new THREE.Color()); this.scene.add(this.pool);
    this.mark = mk(ringG, .95); this.fill = mk(fillG, .28);
    this.feed = mk(fillG, .5); this.feed.material.color.set('#ffc83a');
    this.hover = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.hover.visible = false; this.hover.renderOrder = 4; this.scene.add(this.hover);
    this.reach = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2d0', transparent: true, opacity: .8, depthWrite: false })); this.reach.visible = false; this.reach.renderOrder = 4; this.scene.add(this.reach);
    this.path = new THREE.InstancedMesh(new THREE.ConeGeometry(.17, .42, 3).rotateX(Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: .85 }), 200); this.path.count = 0; this.path.frustumCulled = false; this.scene.add(this.path);
  }
  marks(list, color) {
    const m = new THREE.Matrix4(), c = C(color); [this.mark, this.fill].forEach(o => { o.count = Math.min(300, list.length); list.slice(0, 300).forEach((p, i) => o.setMatrixAt(i, m.makeTranslation(p.x, p.y ?? .06, p.z))); o.instanceMatrix.needsUpdate = true; o.material.color.copy(c); });
  }
  feedMarks(list) { const m = new THREE.Matrix4(), o = this.feed; o.count = list.length; o.material.depthTest = false; list.forEach((p, i) => o.setMatrixAt(i, m.makeTranslation(p.x, .1, p.z))); o.instanceMatrix.needsUpdate = true; }
  showPath(routes) {
    const o = new THREE.Object3D(); let n = 0; this.pathPts = [];
    for (const r of routes) for (let i = 0; i < r.length - 1 && n < 200; i++) { const a = r[i], b = r[i + 1]; this.pathPts.push({ a, b, an: Math.atan2(b.x - a.x, b.z - a.z) }); n++; }
    this.path.count = n;
  }

  // ── karolar ──
  sync(game, pop) { // Oyun durumundan bütün adayı kurar, yalnızca değişeni yeniler
    for (const [k, v] of this.views) if (!game.tiles.has(k)) { this.drop(v.g); this.views.delete(k); }
    for (const t of game.tiles.values()) {
      const k = key(t.q, t.r), sig = this.sig(game, t), v = this.views.get(k);
      if (v?.sig === sig) continue;
      if (v) this.drop(v.g);
      const g = this.tileMesh(game, t); fuse(g, g.userData.b); g.position.set(t.x, 0, t.z); this.land.add(g); this.views.set(k, { g, sig });
      if (pop) { if (!v) this.anims.push({ g, t: 0, d: .7, f: (g, e) => { g.position.y = -2.2 * (1 - back(e)); } }); else if (t.type === 'keep' || (t.b && !v.sig.includes(t.b.type + t.b.lvl))) { const b = g.userData.b; if (b) this.anims.push({ g: b, t: 0, d: .55, f: (o, e) => { const s = back(e); o.scale.set(o.userData.s * (1.25 - .25 * s) * s, o.userData.s * s, o.userData.s * (1.25 - .25 * s) * s); } }); } }
    }
    this.spins = []; this.land.traverse(o => { if (/fan_blue|wheel_blue|saw_blue/.test(o.name)) this.spins.push(o); });
    const T = [...game.tiles.values()], m = new THREE.Matrix4(); this.shore = T.filter(t => DIRS.some(([a, b]) => !game.at(t.q + a, t.r + b)));
    this.syncFinds(game, pop); this.shore.push(...[...this.sea.values()].filter(v => !v.gone).map(v => ({ x: v.f.x, z: v.f.z, s: v.f.kind === 'raft' ? .48 : .66 }))); this.shallow.count = this.foam.count = Math.min(400, this.shore.length);
    this.center = T.reduce((a, t) => (a.x += t.x / T.length, a.z += t.z / T.length, a), { x: 0, z: 0 }); this.radius = Math.max(9, ...T.map(t => Math.hypot(t.x - this.center.x, t.z - this.center.z))) + 2;
    this.pools = T.filter(t => t.type === 'keep' || (t.type === 'grave' && !t.sealed) || (t.b && !t.b.ruin)).slice(0, 200).map(t => ({ t, y: t.type === 'hill' ? .46 : .06, s: t.type === 'keep' ? 2.9 : t.type === 'grave' ? 2.5 : t.b.type === 'smith' ? 2.1 : 1.8, c: C(t.type === 'grave' ? '#7a3cff' : t.b?.type === 'wizard' ? '#3f9dff' : t.b?.type === 'smith' ? '#ff6a2a' : t.b?.type === 'church' ? '#ffc46a' : '#ff7a2e') })); this.pool.count = this.pools.length; this.poolK = -1;
    this.homes = T.filter(t => t.b && !t.b.ruin); this.game = game; this.fitSun();
  }
  drop(g) { this.land.remove(g); g.children.forEach(o => { if (o.userData.own) o.geometry.dispose(); }); }
  // ── denizdeki buluntular ──
  syncFinds(game, pop) {
    for (const [k, v] of this.sea) if (!v.gone && !game.finds.some(f => key(f.q, f.r) === k && f.kind === v.f.kind)) {
      this.sea.delete(k); const got = game.at(v.f.q, v.f.r); if (got || !pop) { this.scene.remove(v.g); continue; }
      const [dx, dz] = this.away(v.f); this.anims.push({ g: v.g, t: 0, d: 5, f: (g, e) => { g.position.set(v.f.x + dx * e * 14, v.f.kind === 'raft' ? v.y : -1.6 * e, v.f.z + dz * e * (v.f.kind === 'raft' ? 14 : 0)); if (v.f.kind !== 'raft') g.position.x = v.f.x; if (e >= 1) this.scene.remove(g); } }); // süresi dolan sal akıntıya kapılır
    }
    for (const f of game.finds) {
      const k = key(f.q, f.r); if (this.sea.has(k)) continue; const g = this.findMesh(f), v = { g, f, y: SEA, in: pop ? 0 : 1 }; g.position.set(f.x, SEA, f.z); this.scene.add(g); this.sea.set(k, v);
      if (pop) { const [dx, dz] = this.away(f), raft = f.kind === 'raft'; this.anims.push({ g, t: 0, d: raft ? 4 : 1.6, f: (o, e) => { const q = (1 - e) ** 2; v.in = e; if (raft) { o.position.x = f.x + dx * q * 9; o.position.z = f.z + dz * q * 9; } else v.y = SEA - 1.3 * q; } }); }
    }
  }
  away(f) { const x = f.x - (this.center?.x || 0), z = f.z - (this.center?.z || 0), d = Math.hypot(x, z) || 1; return [x / d, z / d]; }
  findMesh(f) {
    const g = new THREE.Group(), P = (n, o) => this.put(g, n, o);
    if (f.kind === 'raft') { P('pallet', { s: 2.6, y: .02 }); P('pallet', { s: 2.6, y: .02, x: .12, z: .5, r: .2 }); P('crate_A_big', { s: 1.25, x: -.2, z: -.05, y: .12, r: .3 }); P('crate_open', { s: 1.2, x: .25, z: .38, y: .12, r: -.4 }); P('barrel', { s: 1.3, x: .28, z: -.12, y: .12 }); P('flag_yellow', { s: 2.6, x: -.12, z: .5, y: .1 }); }
    else {
      const dead = f.kind === 'altar'; P('hex_grass', { s: .56, y: .25, mat: dead ? A.mats.dead : null });
      if (dead) { P('shrine_candles', { s: .26, y: .25 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .6; P('pillar', { s: i % 2 ? .13 : .1, x: Math.cos(a) * .42, z: Math.sin(a) * .42, y: .25, r: a }); } }
      else { P('tent', { s: 1.5, x: -.12, z: -.12, y: .25, r: .5 }); P('barrel', { s: .8, x: .32, z: -.14, y: .25 }); P('flag_yellow', { s: 2, x: .16, z: .34, y: .25 }); P('sack', { s: .8, x: -.3, z: .3, y: .25 }); }
    }
    fuse(g); return g;
  }
  fitSun() { const s = this.sun.shadow.camera, R = this.radius + 1; s.left = s.bottom = -R; s.right = s.top = R; s.near = 1; s.far = 80; s.updateProjectionMatrix(); }
  riverMask(game, t) {
    const m = DIRS.map(([a, b]) => game.at(t.q + a, t.r + b)); let on = [0, 1, 2, 3, 4, 5].filter(e => m[e]?.type === 'river');
    if (on.length === 0) { const s = [0, 1, 2].map(e => [e, !m[e] + !m[e + 3]]).sort((a, b) => b[1] - a[1])[0][0]; on = [s, s + 3]; }
    if (on.length === 1) { const e = on[0], c = [e + 3, e + 2, e + 4].map(x => x % 6); on.push(c.find(x => !m[x]) ?? c[0]); }
    return on.sort();
  }
  sig(game, t) { const n = DIRS.map(([a, b]) => game.at(t.q + a, t.r + b)); return [t.type, t.type === 'keep' ? game.keepLvl : '', t.b ? t.b.type + t.b.lvl + t.b.ruin : '', t.type === 'river' ? this.riverMask(game, t) : '', t.sealed ? 'S' : '', t.type === 'meadow' && !t.b && n.some(o => o?.b?.type === 'windmill' && !o.b.ruin) ? 'G' : ''].join('|'); }
  put(g, name, { x = 0, y = 0, z = 0, s = 1, r = 0, mat } = {}) { const o = A.models[name].clone(); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; if (mat) o.traverse(c => { if (c.isMesh) c.material = mat; }); g.add(o); return o; }
  tileMesh(game, t) {
    const g = new THREE.Group(); let s = t.v; const rnd = () => (s = (s * 16807 + 11) % 2147483647, (s & 65535) / 65536), pick = a => a[(rnd() * a.length) | 0], turn = () => ((rnd() * 6) | 0) * Math.PI / 3;
    if (t.type === 'river') {
      const on = this.riverMask(game, t); let hit = null;
      for (const [k, m] of Object.entries(RIVERS)) { if (m.length !== on.length || (k === 'A' && t.v % 2)) continue; for (let i = 0; i < 6 && !hit; i++) if (m.every(e => on.includes((e - i + 6) % 6))) hit = [k, i]; if (hit) break; }
      this.put(g, 'hex_river_' + hit[0], { r: hit[1] * Math.PI / 3 });
      this.put(g, pick(['waterplant_A', 'waterplant_B', 'waterlily_A']), { x: (rnd() - .5) * .3, z: (rnd() - .5) * .3, y: -.12, s: 1.3 }); return g;
    }
    const up = t.type === 'hill' && t.b ? .4 : 0;
    this.put(g, 'hex_grass', { y: up, mat: t.type === 'grave' && !t.sealed ? A.mats.dead : null });
    if (up) this.put(g, 'hex_grass');
    if (t.type === 'forest') this.put(g, pick(['trees_A_large', 'trees_B_large', 'trees_A_medium', 'trees_B_medium']), { r: turn() });
    if (t.type === 'mountain') this.put(g, t.hm = pick(['mountain_A_grass', 'mountain_B_grass', 'mountain_C_grass']), { r: t.hr = turn() });
    if (t.type === 'hill') { t.hm = pick(['hills_A', 'hills_B', 'hills_C']); t.hr = turn(); if (!t.b) this.put(g, t.hm, { r: t.hr }); }
    if (t.type === 'keep') { const s = .88 + .05 * game.keepLvl, b = this.put(g, 'building_castle_blue', { r: Math.PI / 6, s }); g.userData.b = b; b.userData.s = s; for (let i = 1; i < game.keepLvl; i++) this.put(g, 'flag_blue', { x: Math.cos(i * 2.1 + .5) * .95, z: Math.sin(i * 2.1 + .5) * .95, s: 2.6 }); }
    if (t.sealed) { this.put(g, 'shrine_candles', { s: .3 }); for (let i = 0; i < 5; i++) { const a = t.v + i * 1.257; this.put(g, i % 2 ? 'grave_B' : 'grave_A', { x: Math.cos(a) * .66, z: Math.sin(a) * .66, s: .22, r: -a + Math.PI / 2 }); } return g; }
    if (t.type === 'grave') {
      this.put(g, 'building_dirt', { y: .005, s: .97, mat: A.mats.dead });
      this.put(g, 'crypt', { x: 0, z: 0, s: .13, r: t.v }); const n = 5;
      for (let i = 0; i < n; i++) { const a = t.v + i / n * 6.283 + .6; this.put(g, pick(['grave_A', 'grave_B', 'gravestone', 'gravemarker_A', 'grave_A_destroyed']), { x: Math.cos(a) * .68, z: Math.sin(a) * .68, s: .24, r: -a + Math.PI / 2 }); }
      for (let i = 0; i < 2; i++) { const a = rnd() * 6.28; this.put(g, pick(['tree_dead_medium', 'tree_dead_small', 'post_skull']), { x: Math.cos(a) * .85, z: Math.sin(a) * .85, s: .22, r: a }); }
    }
    if (t.type === 'meadow' && !t.b) {
      if (this.sig(game, t).endsWith('G')) this.put(g, 'building_grain', { s: .9, r: turn() });
      else { const n = 1 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = .35 + rnd() * .4; const m = pick(['rock_single_A', 'rock_single_C', 'tree_single_A', 'tree_single_B', 'rock_single_E']); this.put(g, m, { x: Math.cos(a) * d, z: Math.sin(a) * d, s: m[0] === 't' ? .45 + rnd() * .2 : .8, r: a }); } }
    }
    if (t.b) {
      const d = BUILD[t.b.type], sc = (d.atk ? 1.02 + .13 * (t.b.lvl - 1) : 1) * (t.b.type === 'home' ? 1.05 : .96), out = game.at(0, 0);
      const face = Math.round((Math.atan2(out.x - t.x, out.z - t.z) + Math.PI) / (Math.PI / 3)) * Math.PI / 3;
      const b = this.put(g, t.b.ruin ? 'building_destroyed' : d.model, { y: up, s: t.b.ruin ? .9 : sc, r: face, mat: t.b.ruin ? A.mats.ruin : null }); g.userData.b = b; b.userData.s = b.scale.x;
      if (!t.b.ruin) {
        const deco = { lumber: 'resource_lumber', mine: 'resource_stone', market: 'crate_A_small', windmill: 'sack', watermill: 'barrel', barracks: 'weaponrack', range: 'target', home: 'barrel', church: 'tree_single_A', smith: 'wheelbarrow' }[t.b.type];
        if (deco) this.put(g, deco, { y: up, x: Math.cos(-face + 2.4) * .78, z: Math.sin(-face + 2.4) * .78, r: rnd() * 6, s: deco[0] === 't' && deco !== 'target' ? .4 : .9 });
        for (let i = 1; i < t.b.lvl; i++) this.put(g, 'flag_blue', { y: up, x: Math.cos(i * 2.1 + 1) * .74, z: Math.sin(i * 2.1 + 1) * .74, s: 1.8 });
      }
    }
    return g;
  }
  ground(x, z) { // Birliklerin bastığı yükseklik
    const h = fromWorld(x, z), t = this.game?.at(h.q, h.r); if (!t) return -.1;
    if (t.type === 'river') { const d = Math.hypot(x - t.x, z - t.z); return d < .5 ? -.14 : 0; }
    if (t.type === 'hill' && t.b) return .4;
    if ((t.type === 'hill' || t.type === 'mountain') && t.hm) { const c = Math.cos(t.hr), s = Math.sin(t.hr), dx = x - t.x, dz = z - t.z; return A.height[t.hm](dx * c - dz * s, dx * s + dz * c); }
    return 0;
  }

  addClouds() { for (let i = 0; i < 7; i++) { const o = A.models[i % 2 ? 'cloud_big' : 'cloud_small'].clone(); const a = i / 7 * 6.283; o.position.set(-40 + i * 12, 1.5 + i % 3, -24 - i % 3 * 8); o.scale.setScalar(1.5 + i % 3 * .5); o.traverse(c => { c.castShadow = false; }); this.scene.add(o); this.clouds.push(o); } }
  setNight(on) { this.kTo = on ? 1 : 0; }
  pickHex(ev) { const p = this.pickPoint(ev); return p && fromWorld(p.x, p.z); }
  pickPoint(ev) {
    const v = new THREE.Vector2(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2), rc = this.rc ||= new THREE.Raycaster(); rc.setFromCamera(v, this.cam);
    const p = rc.ray.intersectPlane(this.pl ||= new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); return p;
  }
  screen(x, y, z) { const v = (this.sv ||= new THREE.Vector3()).set(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 }; }

  update(dt, sdt) {
    this.t += dt; const k0 = this.k; this.k += Math.sign(this.kTo - this.k) * Math.min(Math.abs(this.kTo - this.k), dt / 2.2); const k = this.k * this.k * (3 - 2 * this.k), t = this.t;
    if (k0 !== this.k || !this.lit) {
      this.lit = true; const L = (o, a) => o.copy(DAY[a]).lerp(NIGHT[a], k); const dusk = Math.sin(k * Math.PI);
      L(this.scene.background, 'sky').lerp(C('#f08a5d'), dusk * .55); this.scene.fog.color.copy(this.scene.background);
      L(this.seaU.a.value, 'sea'); L(this.seaU.b.value, 'deep'); L(this.seaU.s.value, 'foam'); this.seaU.k.value = k; L(this.shallow.material.color, 'shallow'); L(this.foam.material.color, 'foam');
      L(this.sun.color, 'sun').lerp(C('#ff8a4a'), dusk * .7); if (this.moon) { this.sun.color.lerp(C('#ff5a6a'), k * .75); this.scene.background.lerp(C('#3a0f24'), k * .7); this.scene.fog.color.copy(this.scene.background); this.seaU.a.value.lerp(C('#4a1838'), k * .6); this.seaU.b.value.lerp(C('#2a0c26'), k * .6); } this.sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * k; L(this.hemi.color, 'hemi'); L(this.hemi.groundColor, 'ground'); this.hemi.intensity = DAY.hemiI + (NIGHT.hemiI - DAY.hemiI) * k;
    }
    if (this.center) { const d = DAY.dir.clone().lerp(NIGHT.dir, k).setY(13).normalize().multiplyScalar(36); this.sun.target.position.set(this.center.x, 0, this.center.z); this.sun.position.copy(this.sun.target.position).add(d); }
    this.lamp.intensity = k * (17 + Math.sin(t * 9) * 2);
    if (this.pool.count && (k > 0 || this.poolK !== k)) { // Titreyen sıcak ışıklar
      const m = this.pm ||= new THREE.Matrix4(), c = this.pc ||= new THREE.Color(); this.poolK = k; this.pools.forEach((p, i) => { const gr = p.t.type === 'grave', a = (gr ? .1 + .6 * k : .36 * k) * (1 + .1 * Math.sin(t * (gr ? 2.6 : 7.3) + i * 2.1)); this.pool.setMatrixAt(i, m.makeScale(p.s, 1, p.s).setPosition(p.t.x, p.y, p.t.z)); this.pool.setColorAt(i, c.copy(p.c).multiplyScalar(a)); }); this.pool.instanceMatrix.needsUpdate = this.pool.instanceColor.needsUpdate = true;
    }
    for (const v of this.sea.values()) { const raft = v.f.kind === 'raft', w = t * 1.1 + v.f.q; v.g.position.y = v.y + (raft ? Math.sin(w) * .045 : 0); if (raft) { v.g.rotation.set(Math.sin(w * .8) * .05, v.f.q * 1.3 + Math.sin(w * .3) * .12, Math.cos(w * .9) * .06); } else v.g.rotation.y = v.f.q * 1.047; }
    this.seaU.t.value = t;
    if (this.shore) { const m = new THREE.Matrix4(), f = 1.13 + Math.sin(t * 1.3) * .025, s = 1.42 + Math.sin(t * .9) * .03; this.shore.slice(0, 400).forEach((p, i) => { const n = p.s || 1; this.foam.setMatrixAt(i, m.makeScale(f * n, 1, f * n).setPosition(p.x, 0, p.z)); this.shallow.setMatrixAt(i, m.makeScale(s * n, 1, s * n).setPosition(p.x, 0, p.z)); }); this.foam.instanceMatrix.needsUpdate = this.shallow.instanceMatrix.needsUpdate = true; }
    for (const o of this.spins) { if (o.name.includes('fan')) o.rotation.z += dt * 1.1; else if (o.name.includes('wheel')) o.rotation.z += dt * .8; else o.rotation.x += dt * 5; }
    this.anims = this.anims.filter(a => { a.t += dt; const e = Math.min(1, a.t / a.d); a.f(a.g, e); return e < 1; });
    this.fill.material.opacity = .2 + .12 * Math.sin(t * 4); if (this.hover.visible) this.hover.material.opacity = .75 + .25 * Math.sin(t * 7);
    if (this.path.count) { const o = this.po ||= new THREE.Object3D(); this.pathPts.forEach((p, i) => { const f = (t * .55) % 1, x = p.a.x + (p.b.x - p.a.x) * f, z = p.a.z + (p.b.z - p.a.z) * f; o.position.set(x, this.ground(x, z) + .16, z); o.rotation.y = p.an; o.updateMatrix(); this.path.setMatrixAt(i, o.matrix); }); this.path.instanceMatrix.needsUpdate = true; }
    this.clouds.forEach((c, i) => { c.position.x += dt * (.16 + i * .02); if (c.position.x > 42) c.position.x = -42; });
    const T = this.ctl.target; T.x = Math.max(-34, Math.min(34, T.x)); T.z = Math.max(-34, Math.min(34, T.z)); if (this.shot) this.cine(dt); else this.ctl.update();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const a = this.shake * .22; this.cam.position.x += (Math.random() - .5) * a; this.cam.position.y += (Math.random() - .5) * a; }
  }
  // Canavar gelişinde kamera ona yaklaşır, bekler ve oyuncunun bıraktığı yere döner
  film(x, z, D = 11, hold = 2.1) { if (this.shot) return; const c = this.cam.position.clone(), g = this.ctl.target.clone(), to = new THREE.Vector3(x, .6, z), v = c.clone().sub(g).setY(0).normalize(); this.shot = { t: 0, hold, c, g, tg: to, tc: to.clone().addScaledVector(v, D * .84).setY(D * .55) }; }
  cine(dt) {
    const s = this.shot, A = .9, T = A * 2 + s.hold, ez = q => q * q * (3 - 2 * q); s.t += dt; const e = s.t < A ? ez(s.t / A) : s.t < A + s.hold ? 1 : ez(Math.max(0, (T - s.t) / A));
    this.cam.position.lerpVectors(s.c, s.tc, e); this.ctl.target.lerpVectors(s.g, s.tg, e); this.cam.lookAt(this.ctl.target); if (s.t >= T) this.cut();
  }
  cut() { const s = this.shot; if (!s) return; this.shot = null; this.cam.position.copy(s.c); this.ctl.target.copy(s.g); this.ctl.update(); }
  /** Kale düşünce: sarsılarak çöker, yerinde yıkıntı kalır. */
  collapse() {
    const v = this.views.get('0,0'), b = v?.g.userData.b; if (!b) return; const s = b.userData.s, r = this.put(v.g, 'building_destroyed', { s: .01, r: 1 });
    this.anims.push({ g: b, t: 0, d: 1.7, f: (o, e) => { const q = e * e; o.position.set(Math.sin(e * 60) * .05 * (1 - e), -1.9 * q, Math.cos(e * 47) * .05 * (1 - e)); o.rotation.z = .22 * q; o.rotation.x = .1 * q; r.scale.setScalar(Math.max(.01, 1.7 * Math.max(0, e - .45) / .55)); o.visible = e < 1; if (e >= 1) { v.sig = ''; o.scale.setScalar(s); } } });
  }
  /** Takılan cihazda ayrıntı kademe kademe iner. */
  lower() { if (!(this.q > 2)) this.setQ((this.q || 0) + 1); }
  /** 0 tam ayrıntı; 1 ve 2'de çözünürlük ve gölge dokusu küçülür, 2'den sonra deniz sadeleşir; 3'te çizim ekrandan küçük yapılır, gölgeler dört karede bir yenilenir. */
  setQ(q) { this.q = q; const s = this.sun.shadow, n = [2048, 1024, 1024, 512][q]; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } this.seaM.defines.Q = q; this.seaM.needsUpdate = true; this.resize(); }
  render() { // Gölgeler iki karede bir yenilenir; çizimin yarısı gölge geçişidir
    const s = this.r.shadowMap; s.autoUpdate = !this.half; this.fr = (this.fr || 0) + 1; if (this.half && this.fr % (this.q > 2 ? 4 : 2) === 0) s.needsUpdate = true; this.r.render(this.scene, this.cam);
  }

  // Kartlardaki ve inşa listesindeki resimler: gerçek modellerin küçük render'ları
  thumbs(jobs, w = 176) {
    const r = this.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 50), out = {}; sc.add(new THREE.HemisphereLight('#eaf6ff', '#8a7a5a', 1.7)); const s = new THREE.DirectionalLight('#fff0d0', 3.2); s.position.set(3, 6, 4); sc.add(s);
    const cv = document.createElement('canvas'); cv.width = cv.height = w; const cx = cv.getContext('2d'); r.setPixelRatio(1); r.setSize(w, w, false); r.setClearColor(0, 0);
    for (const [id, make, hgt] of jobs) { const o = make(); sc.add(o); const B = new THREE.Box3().setFromObject(o), S = B.getBoundingSphere(new THREE.Sphere()); const d = (hgt || S.radius) / Math.sin(13 * Math.PI / 180) * .93; cam.position.set(S.center.x + d * .38, S.center.y + d * .55, S.center.z + d * .74); cam.lookAt(S.center); r.render(sc, cam); cx.clearRect(0, 0, w, w); cx.drawImage(r.domElement, 0, 0); out[id] = cv.toDataURL(); sc.remove(o); }
    this.resize(); return out;
  }
}
const back = x => x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
export { toWorld };
