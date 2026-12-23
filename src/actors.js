import * as THREE from 'three';
import { A, newChar } from './assets.js';

const SCALE = .3, LOOK = {
  minion: ['minion', 1], srogue: ['srogue', 1], swarrior: ['swarrior', 1.16], smage: ['smage', 1.05], villA: ['villA', .8], villB: ['villB', .8], knight: ['knight', 1], archer: ['archer', .95],
  brute: ['swarrior', 1.8], giant: ['swarrior_hd', 3.5], lich: ['smage_hd', 3.3], king: ['swarrior_hd', 4.3],
};
const EYE = { brute: '#ff9a3d', giant: '#ff3b2f', lich: '#d06bff', king: '#ffd23f' };
const ATT = { knight: '1H_Melee_Attack_Slice_Diagonal', archer: '2H_Ranged_Shoot', minion: '1H_Melee_Attack_Chop', srogue: '1H_Melee_Attack_Slice_Diagonal', swarrior: '1H_Melee_Attack_Chop', smage: 'Spellcast_Shoot', brute: '2H_Melee_Attack_Chop', giant: '2H_Melee_Attack_Chop', lich: 'Spellcast_Shoot', king: '2H_Melee_Attack_Spin' };

export class Actors {
  constructor(world, fx) {
    this.w = world; this.fx = fx; this.live = new Map(); this.dead = []; this.pool = {};
    this.ringM = new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: .5, depthWrite: false }); this.ringG = new THREE.RingGeometry(.2, .26, 24).rotateX(-Math.PI / 2);
    // Can çubukları: tek çizimde hepsi
    const g = new THREE.PlaneGeometry(1, 1), m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, vertexShader: `attribute vec4 d;attribute vec3 c;varying vec2 u;varying float f;varying vec3 k;void main(){u=uv;f=d.w;k=c;vec4 p=viewMatrix*vec4(d.xyz,1.);p.xy+=position.xy*vec2(c.z>2.?1.7:.52,c.z>2.?.17:.085);gl_Position=projectionMatrix*p;}`, fragmentShader: `varying vec2 u;varying float f;varying vec3 k;void main(){vec3 c=k.z>2.?vec3(.95,.25,.45):k;c=u.x<f?c:vec3(.1,.05,.12);if(u.y<.16||u.y>.84)c=vec3(.08,.04,.1);gl_FragColor=vec4(c,.95);}` });
    this.barN = 240; const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.attributes.uv = g.attributes.uv;
    this.bd = new THREE.InstancedBufferAttribute(new Float32Array(this.barN * 4), 4); this.bc = new THREE.InstancedBufferAttribute(new Float32Array(this.barN * 3), 3); ig.setAttribute('d', this.bd); ig.setAttribute('c', this.bc); ig.instanceCount = 0;
    this.bars = new THREE.Mesh(ig, m); this.bars.frustumCulled = false; this.bars.renderOrder = 8; world.scene.add(this.bars);
  }
  make(kind) {
    const p = this.pool[kind]?.pop(); if (p) { this.w.scene.add(p.o); p.mix.stopAllAction(); p.act = null; return p; }
    const [ch, s] = LOOK[kind], o = newChar(ch); o.scale.setScalar(SCALE * s); const v = { o, kind, mix: new THREE.AnimationMixer(o), acts: {}, h: s * .68 };
    if (EYE[kind]) this.dress(o, kind);
    if (kind === 'knight' || kind === 'archer') { const r = new THREE.Mesh(this.ringG, this.ringM); r.scale.setScalar(1 / (SCALE * s)); r.position.y = .1; o.add(r); }
    this.w.scene.add(o); return v;
  }
  dress(o, kind) { // Büyük canavarlar: boynuz, sırt dikenleri, taç ve renkli gözler
    const bone = new THREE.MeshStandardMaterial({ color: kind === 'lich' ? '#5a3c78' : '#efe3c4', roughness: .7 }), gold = new THREE.MeshStandardMaterial({ color: '#f6b73c', roughness: .35, metalness: .5, emissive: '#7a3c00' });
    const body = o.getObjectByName('body'), eyes = o.getObjectByName('eyes'); body.material = body.material.clone(); body.material.color.set({ brute: '#8f8aa3', giant: '#ffb9a0', lich: '#b99cff', king: '#ffe0a0' }[kind]); eyes.material = new THREE.MeshBasicMaterial({ color: EYE[kind] });
    const head = o.getObjectByName('head'), chest = o.getObjectByName('chest'), cone = (r, h, m = bone) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), m); c.castShadow = true; return c; };
    for (const s of [-1, 1]) for (let i = 0; i < (kind === 'brute' ? 1 : 3); i++) { const c = cone(.17 - i * .045, .5); c.position.set(s * (.55 + i * .2), .55 + i * .27 + i * i * .06, .05); c.rotation.z = -s * (1.05 - i * .42); head.add(c); }
    for (let i = 0; i < 4; i++) { const c = cone(.13, .55 - i * .07); c.position.set(0, .5 - i * .22, -.42); c.rotation.x = -1.15 - i * .1; chest.add(c); }
    if (kind === 'king') for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = cone(.1, .42, gold); c.position.set(Math.cos(a) * .5, 1.12, Math.sin(a) * .5); head.add(c); }
  }
  play(v, name, { once, fade = .15, speed = 1 } = {}) {
    if (v.cur === name && !once && v.act) { v.act.timeScale = speed; return; }
    const a = v.acts[name] ||= v.mix.clipAction(A.clips[name]); a.reset(); a.timeScale = speed; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once;
    if (v.act && v.act !== a) { v.act.fadeOut(fade); a.fadeIn(fade); } a.play(); v.act = a; v.cur = name;
  }
  spawn(u) {
    const v = this.make(u.kind); this.live.set(u.id, v); v.u = u; v.swing = u.swing || 0; v.busy = 0; v.o.rotation.y = u.face;
    if (u.foe) { this.play(v, 'Spawn_Ground_Skeletons', { once: true, speed: u.d.boss ? .55 : 1 }); v.mix.update(0); }
  }
  die(u) { const v = this.live.get(u.id); if (!v) return; this.live.delete(u.id); this.play(v, u.foe ? 'Death_C_Skeletons' : 'Death_A', { once: true, speed: u.d.boss ? .6 : 1.2, fade: .08 }); v.gone = u.d.boss ? 4 : 2; this.dead.push(v); }
  free(v) { this.w.scene.remove(v.o); (this.pool[v.kind] ||= []).push(v); }
  clear(cheer) { for (const v of this.live.values()) { if (cheer) { this.play(v, 'Cheer'); v.gone = 2.6; v.cheer = true; this.dead.push(v); } else this.free(v); } this.live.clear(); if (!cheer) { this.dead.forEach(v => this.free(v)); this.dead = []; } }
  // Gündüz köylüler: bina sayısı kadar kişi karolar arasında gezinir, gece evlerine girer
  village(dt, game) {
    const L = this.folk ||= [], n = game.phase === 'day' ? Math.min(12, 2 + game.alive().length) : 0, ok = t => t && !['mountain', 'river', 'grave', 'keep'].includes(t.type) && !t.b;
    while (L.length > n) this.free(L.pop());
    while (L.length < n) { const S = [...game.tiles.values()].filter(ok); if (!S.length) break; const t = S[(Math.random() * S.length) | 0], v = this.make(Math.random() < .5 ? 'villA' : 'villB'); v.t = t; v.x = t.x; v.z = t.z; v.wait = Math.random() * 3; v.o.scale.setScalar(SCALE * .8); L.push(v); }
    for (const v of L) {
      if (game.at(v.t.q, v.t.r) !== v.t || !ok(v.t)) { v.wait = 0; v.goal = null; const S = [...game.tiles.values()].filter(ok); if (!S.length) continue; v.t = S[0]; v.x = v.t.x; v.z = v.t.z; }
      if ((v.wait -= dt) > 0) this.play(v, 'Idle'); else {
        if (!v.goal) { const N = game.around(v.t).filter(ok); v.t = N.length && Math.random() < .8 ? N[(Math.random() * N.length) | 0] : v.t; v.goal = { x: v.t.x + (Math.random() - .5) * 1.1, z: v.t.z + (Math.random() - .5) * 1.1 }; }
        const dx = v.goal.x - v.x, dz = v.goal.z - v.z, d = Math.hypot(dx, dz), m = Math.min(d, dt * .42); if (d < .05) { v.goal = null; v.wait = 1 + Math.random() * 4; } else { v.x += dx / d * m; v.z += dz / d * m; v.o.rotation.y = Math.atan2(dx, dz); this.play(v, 'Walking_A'); }
      }
      v.o.position.set(v.x, this.w.ground(v.x, v.z), v.z); v.mix.update(dt);
    }
  }
  gloat() { for (const v of this.live.values()) if (v.u.foe) { this.play(v, 'Cheer'); v.busy = 1e9; } }
  update(dt, game) {
    this.village(dt, game); const B = this.w.bossL; B.intensity = 0;
    for (const u of game.troops) if (!this.live.has(u.id)) this.spawn(u);
    for (const u of game.foes) if (!this.live.has(u.id) && u.hp > 0) this.spawn(u);
    let n = 0; const bar = (x, y, z, f, c) => { if (n >= this.barN) return; this.bd.setXYZW(n, x, y, z, Math.max(0, f)); this.bc.setXYZ(n, ...c); n++; };
    for (const v of this.live.values()) {
      const u = v.u, o = v.o, y = this.w.ground(u.x, u.z);
      o.position.set(u.x, u.state === 'spawn' ? y : o.position.y + (y - o.position.y) * Math.min(1, dt * 12), u.z); if (!v.init) { o.position.y = y; v.init = 1; }
      let d = u.face - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 9);
      v.busy -= dt;
      if (u.state === 'cast') { if (v.cur !== 'Spellcast_Summon') this.play(v, 'Spellcast_Summon', { once: true }); v.busy = 1; }
      else if ((u.swing || 0) !== v.swing) { v.swing = u.swing; const sp = u.d.boss ? .85 : Math.max(1, .95 / u.d.rate); this.play(v, ATT[u.kind], { once: true, fade: .08, speed: sp }); v.busy = u.d.boss ? 1.3 : Math.min(u.d.rate * .85, .9); }
      else if (v.busy <= 0 && u.state !== 'spawn') { if (u.state === 'walk') this.play(v, u.foe ? (u.d.speed > .9 ? 'Running_A' : 'Walking_D_Skeletons') : 'Running_A', { speed: (u.d.boss ? .55 : u.foe ? 1.15 : 1) * (u.slow > 0 ? .5 : 1) }); else this.play(v, u.foe ? 'Idle_Combat' : 'Idle'); }
      v.mix.update(dt); if (u.d.boss && u.hp > 0) { B.position.set(u.x, y + 1.4, u.z); B.color.set(EYE[u.kind]); B.intensity = 16; }
      if (u.slow > 0 && Math.random() < dt * 5) this.fx.puff(u.x, y + .4, u.z, '#aee8ff', 1, .3);
      if (u.hp < u.max && !u.d.boss) bar(u.x, y + v.h + .22, u.z, u.hp / u.max, u.d.boss ? [0, 0, 3] : u.foe ? [1, .42, .3] : [.45, .85, .5]);
    }
    if (game.phase !== 'day') for (const t of this.w.homes || []) if (t.b && !t.b.ruin && t.b.hp < t.b.max) bar(t.x, 1.75, t.z, t.b.hp / t.b.max, [1, .8, .35]);
    this.dead = this.dead.filter(v => { v.gone -= dt; v.mix.update(dt); if (v.gone < .6 && !v.cheer) v.o.position.y -= dt * .6; if (v.gone <= 0) { this.free(v); v.init = 0; return false; } return true; });
    this.bars.geometry.instanceCount = n; this.bd.needsUpdate = this.bc.needsUpdate = true;
  }
}
