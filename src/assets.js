import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, deinterleaveGeometry } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const A = { models: {}, mats: {}, chars: {}, clips: {}, height: {} };
// Paketteki iç içe geçmiş köşe verisi bir kez açılır; yoksa her kopyada yeniden açılır ve konsolu doldurur
const plain = g => { if (Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) deinterleaveGeometry(g); };
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

export async function loadAssets(progress) {
  // Bütün dosyalar tek bir sıkıştırılmış pakette, sayfanın içinde gömülü.
  const el = document.getElementById('pack'), raw = bytes(el.textContent.trim()); el.remove();
  const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), dir = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const file = f => buf.slice(4 + n + dir[f][0], 4 + n + dir[f][0] + dir[f][1]);
  const loader = new GLTFLoader(), glb = f => loader.parseAsync(file(f), '');
  // Paketin hardal sarısı çimeni daha canlı bir yeşile çekilir; öbür renkler aynı kalır.
  const green = im => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 512, 512); const d = x.getImageData(0, 0, 512, 512), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2]; if (g > r * .96 && r > b * 1.6 && g > b * 1.6 && r > 60) { a[i] = r * .66; a[i + 1] = Math.min(255, g * .97); a[i + 2] = b * .9 + 26; } } x.putImageData(d, 0, 0); return c; };
  const tex = f => new Promise((ok, no) => {
    const im = new Image(), u = new Uint8Array(file(f)); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    im.onload = () => { const t = new THREE.Texture(f === 'hexagons.png' ? green(im) : im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; ok(t); };
    im.onerror = no; im.src = 'data:image/png;base64,' + btoa(s);
  });
  progress(.15);
  for (const m of ['hexagons', 'halloween', 'skeleton', 'knight', 'rogue', 'mage', 'barbarian']) A.mats[m] = new THREE.MeshStandardMaterial({ map: await tex(m + '.png'), roughness: .85, metalness: 0 });
  A.mats.dead = A.mats.hexagons.clone(); A.mats.dead.color.set('#7d6f86');
  A.mats.ruin = A.mats.hexagons.clone(); A.mats.ruin.color.set('#9a8f8a');
  progress(.25);
  const lib = async (f, mat) => { for (const o of [...(await glb(f)).scene.children]) { o.traverse(c => { if (c.isMesh) { plain(c.geometry); c.material = mat; c.castShadow = c.receiveShadow = true; } }); o.position.set(0, 0, 0); A.models[o.name] = o; } };
  await lib('world.glb', A.mats.hexagons); progress(.45);
  await lib('grave.glb', A.mats.halloween); await lib('weapons.glb', A.mats.skeleton); progress(.55);
  for (const c of (await glb('anims.glb')).animations) A.clips[c.name] = c;
  const C = (k, mat, keep, extra) => [k, mat, keep, extra];
  const list = [
    C('minion', 'skeleton', null, { handslotr: 'Skeleton_Blade' }), C('srogue', 'skeleton', null, { handslotr: 'Skeleton_Axe' }),
    C('swarrior', 'skeleton', null, { handslotr: 'Skeleton_Axe', handslotl: 'Skeleton_Shield_Large_A' }), C('smage', 'skeleton', null, { handslotr: 'Skeleton_Staff' }),
    C('swarrior_hd', 'skeleton', null, { handslotr: 'Skeleton_Axe', handslotl: 'Skeleton_Shield_Large_A' }), C('smage_hd', 'skeleton', null, { handslotr: 'Skeleton_Staff' }),
    C('villA', 'barbarian', /^Barbarian_(?!Round|Hat)/, {}), C('villB', 'mage', /^Mage_(?!Hat)/, {}),
    C('knight', 'knight', /^(1H_Sword|Badge_Shield|Knight_)/, {}), C('archer', 'rogue', /^(2H_Crossbow|Rogue_)/, {}),
  ];
  let i = 0; for (const [k, m, keep, extra] of list) { A.chars[k] = bake((await glb(`char_${{ villA: 'barbarian', villB: 'mage' }[k] || k}.glb`)).scene, A.mats[m], keep, extra); progress(.55 + .4 * ++i / list.length); }
  for (const k of ['hills_A', 'hills_B', 'hills_C', 'mountain_A_grass', 'mountain_B_grass', 'mountain_C_grass']) A.height[k] = heightmap(A.models[k]);
}

// Bir karonun duran parçalarını malzeme başına tek mesh'te birleştirir
export function fuse(g, skip) {
  g.updateMatrixWorld(true); const by = new Map(), inv = g.matrixWorld.clone().invert(), out = [];
  for (const c of [...g.children]) if (c !== skip) { c.traverse(o => { if (!o.isMesh) return; const q = o.geometry.clone().applyMatrix4(o.matrixWorld.clone().premultiply(inv)); by.has(o.material) ? by.get(o.material).push(q) : by.set(o.material, [q]); }); g.remove(c); }
  for (const [m, L] of by) { const o = new THREE.Mesh(L.length > 1 ? mergeGeometries(L) : L[0], m); o.castShadow = o.receiveShadow = true; o.userData.own = true; g.add(o); out.push(o); } return g;
}
// Gövde parçalarını ve eldeki silahları tek bir iskeletli mesh'e indirger (karakter başına 1-2 çizim).
function bake(scene, mat, keep, extra) {
  scene.updateMatrixWorld(true);
  const skinned = []; scene.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  const sk = skinned[0].skeleton, body = [], eyes = [], drop = [];
  for (const [slot, w] of Object.entries(extra)) { const b = scene.getObjectByName(slot), o = A.models[w].clone(); b.add(o); }
  sk.pose(); scene.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(skinned[0].bindMatrixInverse);
  scene.traverse(o => {
    if (!o.isMesh) return; drop.push(o); plain(o.geometry);
    if (keep && !keep.test(o.name) && !keep.test(o.parent.name)) return;
    if (o.name.includes('Offhand')) return;
    const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, o.geometry.attributes[a].clone());
    g.setIndex(o.geometry.index.clone()); const n = g.attributes.position.count;
    if (o.isSkinnedMesh) {
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), map = o.skeleton.bones.map(b => sk.bones.indexOf(b));
      for (let v = 0; v < n; v++) for (let c = 0; c < 4; c++) { I[v * 4 + c] = Math.max(0, map[si.getComponent(v, c)]); W[v * 4 + c] = sw.getComponent(v, c); }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    } else {
      let b = o; while (b && !sk.bones.includes(b)) b = b.parent; const bi = sk.bones.indexOf(b);
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let v = 0; v < n; v++) { I[v * 4] = bi; W[v * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    }
    (/Eyes/.test(o.name) ? eyes : body).push(g);
  });
  const parent = skinned[0].parent, bind = skinned[0].bindMatrix.clone();
  for (const o of drop) o.removeFromParent();
  const add = (list, m, name) => { if (!list.length) return; const s = new THREE.SkinnedMesh(mergeGeometries(list), m); s.name = name; s.frustumCulled = false; s.castShadow = name === 'body'; parent.add(s); s.updateMatrixWorld(true); s.bind(sk, bind); };
  add(body, mat, 'body'); add(eyes, new THREE.MeshBasicMaterial({ color: '#7ff6ff' }), 'eyes');
  return scene;
}
export const newChar = k => cloneSkinned(A.chars[k]);

function heightmap(o) {
  const N = 28, h = new Float32Array(N * N), rc = new THREE.Raycaster(), d = new THREE.Vector3(0, -1, 0), p = new THREE.Vector3(); o.updateMatrixWorld(true);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { rc.set(p.set((i / (N - 1) - .5) * 2.4, 5, (j / (N - 1) - .5) * 2.4), d); const x = rc.intersectObject(o, true)[0]; h[j * N + i] = x ? Math.max(0, x.point.y) : 0; }
  return (x, z) => { const u = Math.min(N - 1.001, Math.max(0, (x / 2.4 + .5) * (N - 1))), v = Math.min(N - 1.001, Math.max(0, (z / 2.4 + .5) * (N - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j; return (h[j * N + i] * (1 - a) + h[j * N + i + 1] * a) * (1 - b) + (h[(j + 1) * N + i] * (1 - a) + h[(j + 1) * N + i + 1] * a) * b; };
}
