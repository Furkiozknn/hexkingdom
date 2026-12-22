import * as THREE from 'three';
import { A } from './assets.js';
// Parçacıklar (tek InstancedMesh), uçan oklar ve ekrandaki sayılar
export class FX {
  constructor(world, layer) {
    this.w = world; this.layer = layer; this.p = []; this.N = 500; this.shots = new Map(); this.tags = [];
    this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, emissive: '#fff', emissiveIntensity: 0 }), this.N); this.m.frustumCulled = false; this.m.count = 0;
    this.g = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), this.N); this.g.frustumCulled = false; this.g.count = 0;
    this.m.setColorAt(0, new THREE.Color()); this.g.setColorAt(0, new THREE.Color()); world.scene.add(this.m, this.g); this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  add(x, y, z, vx, vy, vz, s, life, color, o = {}) { if (this.p.length < 700) this.p.push({ x, y, z, vx, vy, vz, s, t: 0, life, color, grav: o.grav ?? 5, glow: o.glow, grow: o.grow || 0 }); }
  burst(x, y, z, color, n = 8, sp = 1.6, s = .06, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.4 + Math.random() * .8); this.add(x, y, z, Math.cos(a) * v, sp * (.5 + Math.random()), Math.sin(a) * v, s * (.6 + Math.random() * .8), o.life || .7, color, o); } }
  puff(x, y, z, color = '#e9dcc0', n = 6, r = .5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; this.add(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * .7, .35 + Math.random() * .4, Math.sin(a) * .7, .07 + Math.random() * .08, .8, color, { grav: -.2, grow: .5 }); } }
  shot(s) {
    let o; const M = c => new THREE.Mesh(this.ball ||= new THREE.IcosahedronGeometry(.11, 1), new THREE.MeshBasicMaterial({ color: c }));
    if (s.kind === 'arrow') { o = new THREE.Group(); const a = A.models.Skeleton_Arrow.clone(); a.scale.setScalar(.42); a.rotation.x = Math.PI / 2; o.add(a); }
    else if (s.kind === 'rock') { o = A.models.projectile_catapult.clone(); o.scale.setScalar(1.5); }
    else o = M(s.kind === 'frost' ? '#9be9ff' : '#c26bff');
    const base = this.w.ground(s.x, s.z); o.position.set(s.x, base + s.h, s.z); this.w.scene.add(o); this.shots.set(s, { o, y0: base + s.h });
  }
  life(dt, game) { // Baca dumanı, mezar ışıkları
    if ((this.lt = (this.lt || 0) + dt) < .28) return; this.lt = 0;
    for (const t of game.tiles.values()) { if (t.type === 'forest' && this.w.k > .5 && Math.random() < .12) this.add(t.x + Math.random() * 1.4 - .7, .5 + Math.random() * .6, t.z + Math.random() * 1.4 - .7, Math.random() * .3 - .15, .06, Math.random() * .3 - .15, .022, 2.6, '#d8ff7a', { glow: 1, grav: 0 }); /* ateş böcekleri */ if (t.b && !t.b.ruin && (t.b.type === 'smith' || t.b.type === 'home') && Math.random() < (t.b.type === 'smith' ? .8 : .3)) this.add(t.x, t.b.type === 'smith' ? 1.05 : 1.3, t.z, .12, .38, .05, .06, 2.2, '#f2ede6', { grav: -.05, grow: .7 }); if (t.type === 'grave' && !t.sealed && Math.random() < .35 + this.w.k * .6) this.add(t.x + Math.random() * 1.4 - .7, .1, t.z + Math.random() * 1.4 - .7, 0, .5, 0, .035, 1.8, '#a06bff', { glow: 1, grav: 0 }); }
  }
  update(dt) {
    for (const [s, v] of this.shots) {
      const f = Math.min(1, s.t / s.dur); if (f >= 1 || s.dead) { this.w.scene.remove(v.o); this.shots.delete(s); continue; }
      const y1 = this.w.ground(s.tx, s.tz) + (s.kind === 'rock' ? .1 : .4), arc = s.kind === 'rock' ? 2.6 : s.kind === 'arrow' ? .35 * s.dur * 2 : .1, X = s.x + (s.tx - s.x) * f, Z = s.z + (s.tz - s.z) * f, Y = v.y0 + (y1 - v.y0) * f + Math.sin(f * Math.PI) * arc;
      if (s.kind === 'arrow') v.o.lookAt(X, Y, Z); else v.o.rotation.x += dt * 6; v.o.position.set(X, Y, Z);
      if ((s.kind === 'frost' || s.kind === 'hex') && Math.random() < dt * 60) this.add(X, Y, Z, 0, .1, 0, .07, .35, s.kind === 'frost' ? '#6fd6ff' : '#a04bff', { glow: 1, grav: 0 });
    }
    let a = 0, b = 0;
    this.p = this.p.filter(p => { p.t += dt; if (p.t >= p.life) return false; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .02 && p.grav > 0) { p.y = .02; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
      const q = p.t / p.life, m = p.glow ? this.g : this.m, i = p.glow ? b++ : a++; if (i >= this.N) return true; this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(p.t * 5, p.t * 4, 0); this.o.scale.setScalar(p.s * (1 + p.grow * q * 3) * (1 - q * q)); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); m.setColorAt(i, this.c.set(p.color)); return true; });
    this.m.count = Math.min(a, this.N); this.g.count = Math.min(b, this.N); for (const m of [this.m, this.g]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    this.tags = this.tags.filter(t => { t.t += dt; const q = t.t / t.d; if (q >= 1) { t.el.remove(); return false; } const s = this.w.screen(t.x, t.y + q * .9, t.z); t.el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%)`; t.el.style.opacity = q < 0 ? 0 : Math.min(1, (1 - q) * 3); return true; });
  }
  tag(x, y, z, html, cls = '', d = 1.6, delay = 0) { if (this.tags.length > 60) return; const el = document.createElement('div'); el.className = 'tag ' + cls; el.innerHTML = html; el.style.opacity = 0; this.layer.append(el); this.tags.push({ x, y, z, el, t: -delay, d }); }
}
