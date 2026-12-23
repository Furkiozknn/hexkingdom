// Türkçe/İngilizce. Kod içindeki metinler L('türkçe', 'english') ile, veri tablosu aşağıdaki sözlükle çevrilir.
import * as D from './data.js';
export let lang = 'tr';
export const L = (tr, en) => lang === 'en' ? en : tr;
const EN = {
  RES: { wood: 'wood', stone: 'stone', food: 'food', gold: 'gold' },
  TERRAIN: { meadow: ['Meadow', 'Most buildings go here.'], forest: ['Forest', 'Needed by woodcutters and archers. Slows the dead down.'], hill: ['Hill', 'Towers built here shoot farther.'], mountain: ['Mountain', 'Needed by mines. Skeletons must walk around it.'], river: ['River', 'Needed by water mills and wizards. Slows the dead a lot.'], keep: ['Castle'], grave: ['Graveyard'] },
  BUILD: {
    lumber: ['Woodcutter', 'Must touch a forest', '+2 wood per adjacent forest'], mine: ['Mine', 'Must touch a mountain or hill', '+2 stone +1 gold per mountain, +1 stone per hill'],
    windmill: ['Windmill', 'Must touch an empty meadow', '+2 food per empty meadow (up to 8). Those meadows become fields'], watermill: ['Water mill', 'Must touch a river', '+2 food per river, +2 wood per adjacent woodcutter'],
    home: ['House', 'Must touch the castle or a building', 'Houses 2 soldiers, +1 gold per adjacent building'], market: ['Market', 'Must touch a house', '+2 gold per house, +1 per river. Lets you trade gold for goods'],
    tower: ['Archer tower', 'Any meadow or hill', 'Fast arrows at one target. Longer range on a hill'], catapult: ['Catapult', 'On a hill, or next to a hill or mountain', 'Long range, hits everyone where the rock lands'], wizard: ['Wizard tower', 'Must touch a river', 'Frost magic: damages and slows by 45%'],
    barracks: ['Barracks', 'Must touch a house or the castle', '2 knights, +1 knight per adjacent house'], range: ['Archery range', 'Must touch a forest', '1 archer, +1 archer per adjacent forest'], smith: ['Blacksmith', 'Must touch a mine or mountain', '+20% damage for all soldiers and towers (up to 3 smiths)'], church: ['Church', 'Must touch a house', 'Heals nearby soldiers and burns skeletons'],
  },
  CATS: { eco: 'Economy', def: 'Towers', army: 'Army' },
  PERKS: { timber: ['Rich woods', 'Woodcutters get +1 wood per forest'], quarry: ['Deep vein', 'Mines get +1 stone per mountain and hill'], tax: ['Merry village', 'Every house gives +1 gold a day'], stock: ['Full larder', '+20 food and +10 gold right now'], haul: ['Caravan', '+14 wood and +12 stone right now'], drill: ['Quick hands', 'Towers shoot 15% faster'], eagle: ['Eagle eye', 'Towers reach half a tile farther'], steel: ['Thick armour', 'Soldiers have 30% more health'], camp: ['Volunteers', 'Room for 2 more soldiers'], mason: ['Master mason', 'Castle +100 health and fully repaired'], storm: ['Storm prayer', 'Lightning 40% stronger, 25% more often'], mire: ['Muddy roads', 'Rivers and forests slow the dead 20% more'] },
  UNITS: { knight: 'Knight', archer: 'Archer', minion: 'Skeleton', srogue: 'Skeleton raider', swarrior: 'Skeleton warrior', smage: 'Skeleton mage', brute: 'Armoured skeleton', giant: 'Bone Giant', lich: 'Grave Lord', king: 'Skeleton King' },
  DIFF: { easy: ['Easy', 'For your first game. A third fewer foes'], normal: ['Normal', 'Balanced. Expect crowded nights'], hard: ['Hard', 'More foes and no second chance'] },
  FINDS: { raft: ['Drifting raft', 'Place a tile on it and the cargo is yours'], camp: ['Castaways', 'Connect them and 2 archers guard your castle every night'], altar: ['Old altar', 'Connect it to choose one extra gift'] },
  BADGES: { first: ['First dawn', 'Survive a night'], giant: ['Giant slayer', 'Fell the Bone Giant'], clean: ['Not a scratch', 'After night 8, finish a night with no castle damage'], storm: ['Thunderstruck', 'Fell 5 skeletons with one lightning'], sea: ['Child of the sea', 'Reach 4 finds in one game'], woods: ['Great forest', 'Grow an unbroken forest of 8 tiles'], map: ['Master mapper', 'Surround 14 tiles in one game'], seal: ['Seal keeper', 'Seal 3 graveyards in one game'], rich: ['Full purse', 'Save up 150 gold'], king: ['Kingslayer', 'Survive 15 nights'], hard: ['Iron crown', 'Survive 15 nights on Hard'], endless: ['Endless night', 'Survive night 20'] },
};
const F = { TERRAIN: ['name', 'tip'], BUILD: ['name', 'rule', 'gain'], PERKS: ['name', 'text'], UNITS: ['name'], DIFF: ['name', 'tip'], FINDS: ['name', 'text'], BADGES: ['name', 'text'] }, TR = {};
for (const t in EN) { TR[t] = {}; for (const k in EN[t]) TR[t][k] = F[t] ? F[t].map(f => D[t][k][f]) : D[t][k]; }
export function setLang(l) {
  lang = l; const S = l === 'en' ? EN : TR;
  for (const t in S) for (const k in S[t]) { if (F[t]) [].concat(S[t][k]).forEach((v, i) => { D[t][k][F[t][i]] = v; }); else D[t][k] = S[t][k]; }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}
