// KayKit kaynak paketlerinden oyunun kullandığı modelleri seçip küçük .glb dosyalarına paketler.
// Kullanım: node tools/pack-assets.mjs <kaykit-klasörü>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition, prune, dedup, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

const K = process.argv[2];
const OUT = path.resolve(import.meta.dirname, '../assets');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const HEX = `${K}/kaykit-medieval-hexagon-pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf`;
const HAL = `${K}/kaykit-halloween-bits-1.0/addons/kaykit_halloween_bits/Assets/gltf`;
const SKE = `${K}/kaykit-character-pack-skeletons-1.0/addons/kaykit_character_pack_skeletons`;
const ADV = `${K}/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures`;

const hex = [
  'tiles/base/hex_grass',
  ...'A,A_curvy,B,C,D,E,F,G,H,I,J,K,L'.split(',').map(v => `tiles/rivers/hex_river_${v}`),
  ...'archeryrange,barracks,blacksmith,castle,church,home_A,home_B,lumbermill,market,mine,tower_A,tower_B,tower_catapult,watermill,windmill,well'.split(',').map(b => `buildings/blue/building_${b}_blue`),
  'buildings/neutral/building_destroyed', 'buildings/neutral/building_grain', 'buildings/neutral/building_dirt', 'buildings/neutral/projectile_catapult',
  ...'cloud_big,cloud_small,hills_A,hills_B,hills_C,hills_A_trees,mountain_A_grass,mountain_B_grass,mountain_C_grass,rock_single_A,rock_single_C,rock_single_E,tree_single_A,tree_single_B,trees_A_large,trees_B_large,trees_A_medium,trees_B_medium,waterlily_A,waterplant_A,waterplant_B'.split(',').map(n => `decoration/nature/${n}`),
  ...'barrel,crate_A_small,crate_A_big,crate_open,pallet,flag_blue,flag_yellow,resource_lumber,resource_stone,sack,wheelbarrow,tent,weaponrack,target'.split(',').map(n => `decoration/props/${n}`),
];
const hal = 'crypt,grave_A,grave_B,grave_A_destroyed,gravestone,gravemarker_A,gravemarker_B,tree_dead_medium,tree_dead_small,tree_dead_large,fence_broken,fence_seperate_broken,post_skull,lantern_standing,skull,bone_A,ribcage,shrine_candles,pillar'.split(',');
const weapons = 'Skeleton_Axe,Skeleton_Blade,Skeleton_Shield_Large_A,Skeleton_Shield_Small_A,Skeleton_Staff,Skeleton_Crossbow,Skeleton_Arrow'.split(',');

function strip(doc) {
  const r = doc.getRoot();
  r.listMeshes().forEach(m => m.listPrimitives().forEach(p => { p.setMaterial(null); for (const s of p.listSemantics()) if (/^(TANGENT|COLOR|TEXCOORD_[1-9])/.test(s)) p.setAttribute(s, null); }));
  r.listMaterials().forEach(m => m.dispose());
  r.listTextures().forEach(t => t.dispose());
}
function dropAnim(x) { x.listChannels().forEach(c => c.dispose()); x.listSamplers().forEach(q => q.dispose()); x.dispose(); }
async function bundle(files, out, ratio) {
  const target = (await io.read(files[0])); 
  const name = f => path.basename(f, '.gltf');
  const rootName = (d, f) => { const s = d.getRoot().listScenes()[0]; const n = d.createNode(name(f)); for (const c of s.listChildren()) { s.removeChild(c); n.addChild(c); } s.addChild(n); };
  rootName(target, files[0]);
  const main = target.getRoot().listScenes()[0];
  for (const f of files.slice(1)) {
    const d = await io.read(f); rootName(d, f);
    mergeDocuments(target, d);
  }
  for (const s of target.getRoot().listScenes()) if (s !== main) { for (const c of s.listChildren()) main.addChild(c); s.dispose(); }
  strip(target);
  if (ratio) await target.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: .01 }));
  await target.transform(dedup(), unpartition(), prune({ keepLeaves: true }));
  await io.write(`${OUT}/${out}`, target);
}
await bundle(hex.map(f => `${HEX}/${f}.gltf`), 'world.glb');
await bundle(hal.map(f => `${HAL}/${f}.gltf`), 'grave.glb');
await bundle(weapons.map(f => `${SKE}/Assets/gltf/${f}.gltf`), 'weapons.glb', .35);

const chars = { minion: [SKE, 'Skeleton_Minion'], srogue: [SKE, 'Skeleton_Rogue'], smage: [SKE, 'Skeleton_Mage'], swarrior: [SKE, 'Skeleton_Warrior'],
  knight: [ADV, 'Knight'], archer: [ADV, 'Rogue_Hooded'], mage: [ADV, 'Mage'], barbarian: [ADV, 'Barbarian'] };
// _hd: büyük canavarlar için sadeleştirilmemiş kopya
chars.swarrior_hd = chars.swarrior; chars.smage_hd = chars.smage;
for (const [k, [dir, f]] of Object.entries(chars)) {
  const d = await io.read(`${dir}/Characters/gltf/${f}.glb`);
  d.getRoot().listAnimations().forEach(dropAnim);
  strip(d);
  if (!k.endsWith('_hd')) await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .3, error: .012 }));
  await d.transform(prune({ keepLeaves: true }), dedup(), unpartition());
  await io.write(`${OUT}/char_${k}.glb`, d);
}
const keep = ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spin', '2H_Ranged_Shoot', 'Cheer', 'Death_A', 'Death_C_Skeletons', 'Hit_A', 'Idle', 'Idle_Combat', 'Running_A', 'Walking_A', 'Walking_D_Skeletons', 'Spawn_Ground_Skeletons', 'Spellcast_Shoot', 'Spellcast_Summon', 'Taunt_Longer'];
const a = await io.read(`${SKE}/Characters/gltf/Skeleton_Warrior.glb`);
a.getRoot().listAnimations().forEach(x => { if (!keep.includes(x.getName())) dropAnim(x); });
a.getRoot().listNodes().forEach(n => { n.setMesh(null); n.setSkin(null); });
a.getRoot().listSkins().forEach(s => s.dispose());
// IK/kontrol kemikleri modeli deforme etmez; ölçek yalnızca doğma/ölme kliplerinde kullanılır.
a.getRoot().listAnimations().forEach(x => x.listChannels().forEach(c => { const n = c.getTargetNode()?.getName() ?? ''; if (/IK|control/.test(n) || (c.getTargetPath() === 'scale' && !/Spawn|Death/.test(x.getName()))) { const q = c.getSampler(); c.dispose(); q?.dispose(); } }));
strip(a);
await a.transform(resample({ tolerance: 1e-3 }));
for (const acc of new Set(a.getRoot().listAnimations().flatMap(x => x.listChannels().filter(c => c.getTargetPath() === 'rotation').map(c => c.getSampler().getOutput())))) {
  acc.setArray(Int16Array.from(acc.getArray(), v => Math.round(v * 32767))).setNormalized(true);
}
await a.transform(prune({ keepLeaves: true }), dedup(), unpartition());
await io.write(`${OUT}/anims.glb`, a);

for (const [o, f] of [['hexagons.png', `${HEX}/tiles/base/hexagons_medieval.png`], ['halloween.png', `${HAL}/halloweenbits_texture.png`], ['skeleton.png', `${SKE}/Textures/skeleton_texture.png`],
  ['knight.png', `${ADV}/Textures/knight_texture.png`], ['rogue.png', `${ADV}/Textures/rogue_texture.png`], ['mage.png', `${ADV}/Textures/mage_texture.png`], ['barbarian.png', `${ADV}/Textures/barbarian_texture.png`]]) fs.copyFileSync(f, `${OUT}/${o}`);
