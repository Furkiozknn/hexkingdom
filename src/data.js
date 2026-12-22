// Oyunun bütün sayıları ve kuralları burada. Dengeyi değiştirmek için bu dosya yeter.
export const RES = { wood: 'odun', stone: 'taş', food: 'yemek', gold: 'altın' };
export const WIN_NIGHT = 15;
export const BOSS_EVERY = 5;

export const TERRAIN = {
  meadow: { name: 'Çayır', gives: 'food', bag: 5, move: 1, speed: 1, tip: 'Binaların çoğu buraya kurulur.' },
  forest: { name: 'Orman', gives: 'wood', bag: 3, move: 1.6, speed: .7, tip: 'Oduncu ve okçulara gerekir. Düşmanı yavaşlatır.' },
  hill: { name: 'Tepe', gives: 'stone', bag: 2, move: 1.3, speed: .85, tip: 'Üstüne kurulan kule daha uzağa atar.' },
  mountain: { name: 'Dağ', gives: 'stone', bag: 2, move: 25, speed: .3, tip: 'Madene gerekir. İskeletler dolaşmak zorunda kalır.' },
  river: { name: 'Nehir', gives: 'gold', bag: 2, move: 2, speed: .55, tip: 'Su değirmeni ve büyücüye gerekir. Düşmanı çok yavaşlatır.' },
  keep: { name: 'Kale', move: 1, speed: 1 },
  grave: { name: 'Mezarlık', move: 1, speed: 1 },
};
export const CARDS = ['meadow', 'forest', 'hill', 'mountain', 'river'];

// n: komşu sayımları. n.forest, n.river ... arazi; n.b.home ... ayakta bina; n.free boş çayır; n.any bina+kale
export const BUILD = {
  lumber: { from: 1, name: 'Oduncu', cat: 'eco', model: 'building_lumbermill_blue', cost: { wood: 4, gold: 2 }, hp: 60,
    rule: 'Ormana komşu olmalı', gain: 'Komşu orman başına +2 odun',
    need: n => n.forest > 0, prod: n => ({ wood: 2 * n.forest }) },
  mine: { from: 1, name: 'Maden', cat: 'eco', model: 'building_mine_blue', cost: { wood: 6 }, hp: 90,
    rule: 'Dağa veya tepeye komşu olmalı', gain: 'Dağ başına +2 taş +1 altın, tepe başına +1 taş',
    need: n => n.mountain + n.hill > 0, prod: n => ({ stone: 2 * n.mountain + n.hill, gold: n.mountain }) },
  windmill: { from: 1, name: 'Yel değirmeni', cat: 'eco', model: 'building_windmill_blue', cost: { wood: 5, stone: 2 }, hp: 55,
    rule: 'Boş çayıra komşu olmalı', gain: 'Boş çayır başına +2 yemek (en çok 8). Çayırlar tarlaya döner',
    need: n => n.free > 0, prod: n => ({ food: Math.min(8, 2 * n.free) }) },
  watermill: { from: 2, name: 'Su değirmeni', cat: 'eco', model: 'building_watermill_blue', cost: { wood: 6, stone: 4 }, hp: 60,
    rule: 'Nehre komşu olmalı', gain: 'Nehir başına +2 yemek, komşu oduncu başına +2 odun',
    need: n => n.river > 0, prod: n => ({ food: 2 * n.river, wood: 2 * n.b.lumber }) },
  home: { from: 1, name: 'Ev', cat: 'eco', model: 'building_home_B_blue', cost: { wood: 5, stone: 2 }, hp: 50, pop: 2,
    rule: 'Kaleye veya bir binaya komşu olmalı', gain: '2 asker barındırır, her komşu bina için +1 altın',
    need: n => n.any > 0, prod: n => ({ gold: 1 + Math.min(3, n.anyB) }) },
  market: { from: 2, name: 'Pazar', cat: 'eco', model: 'building_market_blue', cost: { wood: 6, stone: 4 }, hp: 60,
    rule: 'Eve komşu olmalı', gain: 'Ev başına +2, nehir başına +1 altın. Altınla takas açar',
    need: n => n.b.home > 0, prod: n => ({ gold: 2 * n.b.home + n.river }) },
  tower: { from: 1, name: 'Okçu kulesi', cat: 'def', model: 'building_tower_A_blue', cost: { wood: 4, stone: 5 }, hp: 130,
    rule: 'Her çayıra veya tepeye kurulur', gain: 'Tek hedefe hızlı ok. Tepede menzili uzar',
    need: () => true, atk: { kind: 'arrow', dmg: 11, rate: 1, range: 5, h: 1.9 } },
  catapult: { from: 4, name: 'Mancınık', cat: 'def', model: 'building_tower_catapult_blue', cost: { wood: 8, stone: 9, gold: 4 }, hp: 140,
    rule: 'Tepede ya da dağa veya tepeye komşu olmalı', gain: 'Uzağa atar, düştüğü yerdeki herkese vurur',
    need: (n, t) => t.type === 'hill' || n.hill + n.mountain > 0, atk: { kind: 'rock', dmg: 27, rate: 3.2, range: 8.5, min: 1.8, splash: 1.35, h: 1.7 } },
  wizard: { from: 3, name: 'Büyücü kulesi', cat: 'def', model: 'building_tower_B_blue', cost: { wood: 4, stone: 7, gold: 7 }, hp: 120,
    rule: 'Nehre komşu olmalı', gain: 'Buz büyüsü: vurur ve %45 yavaşlatır',
    need: n => n.river > 0, atk: { kind: 'frost', dmg: 10, rate: 1.5, range: 5.4, splash: .9, slow: 2.4, h: 2.1 } },
  barracks: { from: 2, name: 'Kışla', cat: 'army', model: 'building_barracks_blue', cost: { wood: 7, stone: 5, food: 4 }, hp: 160,
    rule: 'Eve veya kaleye komşu olmalı', gain: '2 şövalye, komşu ev başına +1 şövalye',
    need: n => n.b.home + n.keep > 0, troop: { kind: 'knight', count: n => 2 + n.b.home } },
  range: { from: 3, name: 'Okçu alanı', cat: 'army', model: 'building_archeryrange_blue', cost: { wood: 8, stone: 3, food: 4 }, hp: 90,
    rule: 'Ormana komşu olmalı', gain: '1 okçu, komşu orman başına +1 okçu',
    need: n => n.forest > 0, troop: { kind: 'archer', count: n => 1 + n.forest } },
  smith: { from: 5, name: 'Demirci', cat: 'army', model: 'building_blacksmith_blue', cost: { wood: 4, stone: 7, gold: 6 }, hp: 80,
    rule: 'Madene veya dağa komşu olmalı', gain: 'Bütün asker ve kulelere +%20 hasar (en çok 3 demirci)',
    need: n => n.b.mine + n.mountain > 0 },
  church: { from: 4, name: 'Kilise', cat: 'army', model: 'building_church_blue', cost: { wood: 6, stone: 9, gold: 6 }, hp: 110,
    rule: 'Eve komşu olmalı', gain: 'Çevresindeki askerleri iyileştirir, iskeletleri yakar',
    need: n => n.b.home > 0, aura: { r: 4.2, heal: 4, burn: 2.5 } },
};
// Şafakta üçünden biri seçilir; hepsi üst üste binebilir (en çok 3).
export const PERKS = {
  timber: { name: 'Bereketli orman', text: 'Oduncular orman başına +1 odun', icon: 'wood' },
  quarry: { name: 'Derin damar', text: 'Madenler dağ ve tepe başına +1 taş', icon: 'stone' },
  tax: { name: 'Şenlikli köy', text: 'Her ev günde +1 altın', icon: 'gold' },
  stock: { name: 'Dolu ambar', text: 'Hemen +20 yemek ve +10 altın', icon: 'food', now: { food: 20, gold: 10 } },
  haul: { name: 'Kervan', text: 'Hemen +14 odun ve +12 taş', icon: 'wood', now: { wood: 14, stone: 12 } },
  drill: { name: 'Eli çabuk nişancı', text: 'Kuleler %15 daha hızlı atar', icon: 'bow' },
  eagle: { name: 'Kartal gözü', text: 'Kulelerin menzili yarım karo uzar', icon: 'eye' },
  steel: { name: 'Kalın zırh', text: 'Askerlerin canı %30 artar', icon: 'pop' },
  camp: { name: 'Gönüllüler', text: '+2 asker barınağı', icon: 'pop' },
  mason: { name: 'Usta duvarcı', text: 'Kale +100 can ve tam onarım', icon: 'keep' },
  storm: { name: 'Fırtına duası', text: 'Yıldırım %40 güçlü, %25 daha sık', icon: 'bolt' },
  mire: { name: 'Çamurlu yollar', text: 'Nehir ve orman düşmanı %20 daha yavaşlatır', icon: 'slow' },
};
export const BOLT = { dmg: 42, r: 1.5, cd: 15 };
export const sealCost = (day, n) => ({ stone: 8 + 2 * day, gold: 10 + 4 * n });
export const CATS = { eco: 'Üretim', def: 'Kuleler', army: 'Ordu' };
export const SITES = ['meadow', 'hill'];
export const MAX_LEVEL = 3;

export const KEEP = { hp: 450, atk: { kind: 'arrow', dmg: 8, rate: 1.1, range: 5.6, h: 3 }, pop: 2, prod: { wood: 2, stone: 1, food: 1, gold: 1 },
  up: [{ wood: 20, stone: 25, gold: 15 }, { wood: 45, stone: 55, gold: 45 }, { wood: 90, stone: 100, gold: 100 }] }; // her seviye: +150 can, +%60 hasar, +1 asker, günlük gelir +1

export const UNITS = {
  knight: { name: 'Şövalye', hp: 75, dmg: 11, rate: 1.05, speed: 1.15, range: .62, leash: 7 },
  archer: { name: 'Okçu', hp: 38, dmg: 9, rate: 1.5, speed: 1.05, range: 4.6, leash: 6, shot: 'arrow' },
  minion: { name: 'İskelet', cost: 1, from: 1, hp: 27, dmg: 5, rate: 1.2, speed: .62, range: .6, w: 5 },
  srogue: { name: 'İskelet haydut', cost: 2, from: 4, hp: 24, dmg: 6, rate: .85, speed: 1.02, range: .6, w: 2 },
  swarrior: { name: 'İskelet savaşçı', cost: 3.2, from: 5, hp: 88, dmg: 13, rate: 1.6, speed: .48, range: .65, w: 2 },
  smage: { name: 'İskelet büyücü', cost: 2.8, from: 6, hp: 36, dmg: 11, rate: 2.2, speed: .5, range: 3.4, shot: 'hex', w: 1.4 },
  brute: { name: 'Zırhlı iskelet', cost: 7, from: 8, hp: 210, dmg: 26, rate: 2, speed: .42, range: .8, splash: .7, w: 1.2 },
  giant: { name: 'Kemik Dev', boss: true, hp: 330, dmg: 28, rate: 2.6, speed: .4, range: 1.35, splash: 1.3 },
  lich: { name: 'Mezar Lordu', boss: true, hp: 950, dmg: 24, rate: 2.4, speed: .36, range: 4, shot: 'hex', splash: 1, summon: 7 },
  king: { name: 'İskelet Kral', boss: true, hp: 1550, dmg: 48, rate: 2.5, speed: .38, range: 1.5, splash: 1.6, summon: 9 },
};
export const FOES = ['minion', 'srogue', 'swarrior', 'smage', 'brute'];
export const TRADE = { gold: 5, get: 4 };
export const DIFF = { easy: { name: 'Kolay', foe: .66 }, normal: { name: 'Normal', foe: 1 }, hard: { name: 'Zor', foe: 1.22 } };
export const START = { wood: 14, stone: 10, food: 8, gold: 9 };
export const redrawCost = n => 3 + 2 * n;
export const waveBudget = n => 4 + 1.7 * n + .42 * n * n;
export const foeHp = n => 1 + .05 * (n - 1) + .011 * (n - 1) ** 2;
// Aynı binadan her yenisi biraz daha pahalıdır
export const costGrow = .16;
// Kanlı ay: canavarsız ara gecelerde düşman hızlanır, sabahı ödüllü olur
export const MOON = { speed: 1.25, gold: 10 };
export const isMoon = n => n > 5 && n % 5 === 3;
