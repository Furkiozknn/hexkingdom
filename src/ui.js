import * as D from './data.js';
import { L, lang, setLang } from './i18n.js';
export const $ = s => document.querySelector(s);
const P = {
  wood: ['#e0a066', 'M3 8l12-4 6 3v6l-12 5-6-4zM9 12v6M3 8l6 4 12-5'], stone: ['#c4ccd6', 'M4 15l2-7 6-4 7 3 2 8-6 5H8z M6 8l6 3 7-4M12 11l3 9'],
  food: ['#ffd35c', 'M12 22V8M12 8c-3-1-4-3-4-6 3 1 4 3 4 6zm0 0c3-1 4-3 4-6-3 1-4 3-4 6zM12 14c-4 0-5-2-6-5 4 0 6 2 6 5zm0 0c4 0 5-2 6-5-4 0-6 2-6 5zM12 20c-4 0-5-2-6-5 4 0 6 2 6 5zm0 0c4 0 5-2 6-5-4 0-6 2-6 5z'],
  gold: ['#ffb52e', 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v10M9 9h4.500a1.800 1.800 0 010 3.600H9.500h4a1.800 1.800 0 010 3.400H9'], pop: ['#9fd4ff', 'M12 3l8 3v6c0 5-3.500 8-8 10-4.500-2-8-5-8-10V6z'], keep: ['#ff8f7a', 'M4 21V6h3v3h3V6h4v3h3V6h3v15h-6v-5a2 2 0 00-4 0v5z'],
  bow: ['#8fd05a', 'M5 3c9 1 14 7 15 16M5 3l15 16M4 20L16 8M4 20h4M4 20v-4'], eye: ['#ffd35c', 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0zM12 9a3 3 0 100 6 3 3 0 000-6z'], bolt: ['#a9b8ff', 'M13 2L5 13h6l-1 9 9-12h-6z'], slow: ['#58bfe8', 'M2 9c3-3 5 3 8 0s5 3 8 0 3 1 4 0M2 16c3-3 5 3 8 0s5 3 8 0 3 1 4 0'],
  gift: ['#ffd35c', 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-6-5-3-5 2 0 3 3 3 5zm0 0c5 0 6-5 3-5-2 0-3 3-3 5z'], sun: ['#ffc83a', 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2'], moon: ['#b9c6ff', 'M20 14A9 9 0 1110 4a7 7 0 0010 10z'],
  skull: ['#f6ecd9', 'M12 3a8 8 0 00-5 14v4h10v-4a8 8 0 00-5-14zM9 11v2M15 11v2M12 21v-3'], tree: ['#7fc06a', 'M12 2l7 9h-4l5 7H4l5-7H5zM12 18v4'], hex: ['#d9c76a', 'M12 2l9 5v10l-9 5-9-5V7zM12 8l4 2v4l-4 2-4-2v-4z'], seal: ['#ffe9a0', 'M8 21h8v-9H8zM12 12V8M12 8c-2-2 0-4 0-6 0 2 2 4 0 6z'], crown: ['#ffb52e', 'M3 19h18l1-12-6 5-4-8-4 8-6-5z'],
  low: ['#f6ecd9', 'M6 9v6h4l6 5V4l-6 5z'],
  snd: ['#f6ecd9', 'M4 9v6h4l6 5V4L8 9zM17 8c2 2 2 6 0 8'], mute: ['#f6ecd9', 'M4 9v6h4l6 5V4L8 9zM17 9l5 6M22 9l-5 6'],
};
export const ico = k => `<svg class="i" viewBox="0 0 24 24" fill="${P[k][0]}33" stroke="${P[k][0]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${P[k][1]}"/></svg>`;
export const resTxt = (r, sign = '+') => Object.entries(r).filter(([, v]) => v).map(([k, v]) => `<span style="color:var(--${k})">${sign}${v}</span>${ico(k)}`).join(' ');
export const TCOL = { meadow: '#b9d95c', forest: '#5fa85a', hill: '#d9c76a', mountain: '#a7b1bf', river: '#58bfe8' };

export class UI {
  constructor(app) {
    this.app = app; this.words();
    $('#builds').addEventListener('click', e => { const b = e.target.closest('.bld'); if (b) app.select('b', b.dataset.b); });
    $('#builds').addEventListener('wheel', e => { $('#builds').scrollLeft += e.deltaY; }, { passive: true });
    // Bina çubuğu kayıyorsa kesilen kenarı solar: kaydırma çubuğu gizli olduğu için devamı olduğu başka türlü anlaşılmıyor.
    const bl = $('#builds'); this.edges = () => { const hor = bl.scrollWidth > bl.clientWidth + 2, max = hor ? bl.scrollWidth - bl.clientWidth : bl.scrollHeight - bl.clientHeight, at = hor ? bl.scrollLeft : bl.scrollTop; bl.classList.toggle('s0', at > 4); bl.classList.toggle('s1', at < max - 4); };
    bl.addEventListener('scroll', this.edges, { passive: true }); addEventListener('resize', this.edges);
    $('#hand').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) app.select('c', +c.dataset.i); });
    $('#go').onclick = () => app.night(); $('#redraw').onclick = () => app.redraw(); $('#undo').onclick = () => app.undo(); $('#bolt').onclick = () => app.select('s', 'bolt'); $('#flag').onclick = () => app.select('s', 'flag'); $('#speed').onclick = () => app.setSpeed(); $('#mute').onclick = () => app.mute(); $('#help').onclick = () => this.help();
    $('#info').addEventListener('click', e => { const b = e.target.closest('button'); if (b) app.act(b.dataset.a, b.dataset.r); });
  }
  words() { // Dile bağlı sabit metinler
    $('#builds').innerHTML = Object.keys(D.CATS).map((c, i) => (i ? '<hr>' : '') + Object.entries(D.BUILD).filter(([, b]) => b.cat === c).map(([id, b]) => `<button class="bld" data-b="${id}" title="${b.name}: ${b.rule}"><img alt=""><span>${b.name}</span><em></em></button>`).join('')).join('');
    $('#undo').textContent = L('Geri al', 'Undo'); $('#bolt b').textContent = L('Yıldırım', 'Lightning'); $('#flag b').textContent = L('Toplan', 'Rally'); $('#flag small').textContent = L('Askerleri çağır', 'Call your soldiers');
    [['speed', 'Hız (F)', 'Speed (F)'], ['mute', 'Ses (M)', 'Sound (M)'], ['help', 'Nasıl oynanır', 'How to play'], ['fit', 'Adayı ortala (H)', 'Centre the island (H)']].forEach(([k, a, b]) => { $('#' + k).title = L(a, b); $('#' + k).ariaLabel = L(a, b); });
    if (this.th) this.thumbs(this.th);
  }
  thumbs(t) { this.th = t; document.querySelectorAll('.bld').forEach(b => { b.firstChild.src = t[b.dataset.b]; }); }
  refresh(deal) {
    this.edges(); const g = this.app.g, inc = g.income(), ro = g.roster(), old = this.old || {};
    const cells = Object.keys(D.RES).map(k => [k, g.res[k], g.phase === 'day' ? `+${inc[k]}${L('/gün', '/day')}` : D.RES[k]]); cells.push(['pop', `${ro.list.length}/${ro.cap}`, L('asker', 'army')], ['keep', Math.ceil(g.keepHp), L('kale', 'castle')]);
    const h = cells.map(([k, v, s]) => `<div class="${old[k] !== undefined && old[k] !== v ? 'bump' : ''}" title="${D.RES[k] || s}">${ico(k)}<b>${v}</b><small>${s}</small></div>`).join('');
    if (this.resH !== h) { this.resH = h; $('#res').innerHTML = h; } this.old = Object.fromEntries(cells);
    const total = g.day > D.WIN_NIGHT ? Math.ceil(g.day / 5) * 5 : D.WIN_NIGHT, from = total - D.WIN_NIGHT + 1; let n = `<b>${this.when(g.day, g.phase === 'night')}</b>`; for (let i = from; i <= total; i++) n += `<i class="${g.isBoss(i) ? 'boss ' : D.isMoon(i) ? 'moon ' : ''}${i < g.day ? 'on' : i === g.day ? 'now' : ''}"></i>`; $('#nights').innerHTML = n;
    $('#hand').innerHTML = g.hand.map((c, i) => { const t = D.TERRAIN[c.type]; return `<button class="card ${c.used ? 'used' : ''} ${this.app.sel?.k === 'c' && this.app.sel.v === i ? 'sel' : ''} ${deal ? 'deal' : ''}" style="--t:${TCOL[c.type]};animation-delay:${i * .09}s" data-i="${i}" title="${t.tip}"><img alt="" src="${this.th?.[c.type] || ''}"><b>${t.name}</b><small>${ico(t.gives)} ${D.RES[t.gives]}</small></button>`; }).join('');
    document.querySelectorAll('.bld').forEach(b => { const id = b.dataset.b, ok = g.afford(g.cost(id)), k = g.alive(id).length; const lock = g.day < D.BUILD[id].from; b.classList.toggle('poor', !ok || lock); b.classList.toggle('lock', lock); b.classList.toggle('sel', this.app.sel?.k === 'b' && this.app.sel.v === id); b.lastChild.textContent = lock ? this.when(D.BUILD[id].from) : k || ''; });
    const c = D.redrawCost(g.redraws), left = g.hand.filter(h => !h.used).length; $('#redraw').innerHTML = `${L('Yeniden çek', 'Redraw')}<span>${c} ${ico('gold')}</span>`; $('#undo').disabled = !g.past.length; $('#redraw').disabled = g.res.gold < c || !left;
    const w = Object.values(g.wave).reduce((a, b) => a + b, 0), boss = g.isBoss(g.day); $('#go').innerHTML = `<b>${L('Gece çöksün', 'Start night')}</b><small>${boss ? g.bossName(g.day) + L(' geliyor', ' is coming') : D.isMoon(g.day) ? L(`Kanlı ay, ${w} düşman`, `Blood moon, ${w} foes`) : w + L(' düşman geliyor', ' foes coming')}</small>`; $('#go').classList.toggle('ready', !left);
  }
  when(n, night) { return night ? L(`${n}. gece`, `Night ${n}`) : L(`${n}. gün`, `Day ${n}`); }
  info() {
    const { g, sel, tile, find } = this.app, el = $('#info'); let h = '';
    const cost = (c) => `<div class="cost">${Object.entries(c).map(([k, v]) => `<span class="${g.res[k] < v ? 'no' : ''}">${v} ${ico(k)}</span>`).join('')}</div>`;
    if (sel?.k === 'b') { const b = D.BUILD[sel.v]; h = `<h2>${b.name}</h2><p class="rule">${g.day < b.from ? L(`${b.from}. günde açılır. `, `Opens on day ${b.from}. `) : ''}${b.rule}.</p><p>${b.gain}.</p>${cost(g.cost(sel.v))}`; }
    else if (sel?.k === 'c') { const t = D.TERRAIN[g.hand[sel.v].type]; h = `<h2>${t.name}</h2><p>${t.tip}</p><p class="rule">${L(`Aynı araziye değdikçe daha çok ${D.RES[t.gives]} verir. Bir karonun çevresi dolunca +2 altın.`, `Gives more ${D.RES[t.gives]} for each matching neighbour. Fully surrounding a tile gives +2 gold.`)}</p>`; }
    else if (tile && g.at(tile.q, tile.r) === tile) {
      const b = tile.b && D.BUILD[tile.b.type];
      if (b) {
        const p = g.prod(tile), up = g.upCost(tile), st = b.atk && g.towerStat(tile), day = g.phase === 'day';
        h = `<h2>${tile.b.ruin ? b.name + L(' (yıkık)', ' (ruined)') : b.name}${b.atk ? ' ' + 'I'.repeat(tile.b.lvl) : ''}</h2><p>${b.gain}.</p>` + (Object.values(p).some(Boolean) ? `<p><b>${L('Her sabah', 'Each morning')}: ${resTxt(p)}</b></p>` : '') + (st ? `<p><b>${L(`Hasar ${Math.round(st.dmg)}, menzil ${(st.range / 2).toFixed(1).replace('.', ',')} karo`, `Damage ${Math.round(st.dmg)}, range ${(st.range / 2).toFixed(1)} tiles`)}</b></p>` : '') + (b.troop && !tile.b.ruin ? `<p><b>${b.troop.count(g.count(tile))} ${D.UNITS[b.troop.kind].name.toLowerCase()}</b></p>` : '');
        const A = []; if (day && tile.b.ruin) A.push(`<button data-a="repair" ${g.afford(g.half(tile)) ? '' : 'disabled'}><span>${L('Onar', 'Repair')}</span><span>${resTxt(g.half(tile), '')}</span></button>`);
        if (day && up && !tile.b.ruin) A.push(`<button data-a="up" ${g.afford(up) ? '' : 'disabled'}><span>${L('Güçlendir', 'Upgrade')}</span><span>${resTxt(up, '')}</span></button>`);
        if (day && tile.b.type === 'market' && !tile.b.ruin) for (const r of ['wood', 'stone', 'food']) A.push(`<button data-a="trade" data-r="${r}" ${g.res.gold >= D.TRADE.gold ? '' : 'disabled'}><span>${D.TRADE.gold} ${ico('gold')} ${L('ver', 'for')}</span><span>${D.TRADE.get} ${ico(r)} ${L('al', '')}</span></button>`);
        if (day) A.push(`<button data-a="raze"><span>${L('Yık', 'Demolish')}</span><span>${tile.b.ruin ? '' : resTxt(g.half(tile))}</span></button>`); h += `<div class="acts">${A.join('')}</div>`;
      } else if (tile.type === 'keep') {
        const c = g.keepCost(), l = g.keepLvl; h = `<h2>${D.TERRAIN.keep.name} ${'I'.repeat(l).replace('IIII', 'IV')}</h2><p>${L('Kale düşerse oyun biter. Her sabah biraz onarılır, kilise bunu hızlandırır.', 'If it falls, the game is over. It heals a little every morning; churches speed that up.')}</p><p><b>${L('Her sabah', 'Each morning')}: ${resTxt(g.prod(tile))}</b></p><p><b>${Math.ceil(g.keepHp)} / ${g.keepMax()} ${L('can', 'health')}</b></p>` + (c && g.phase === 'day' ? `<p>${L('Büyütünce: +150 can, daha güçlü oklar, +1 asker yeri, her malzemeden günde +1.', 'Upgrade: +150 health, stronger arrows, +1 soldier, +1 of every good each day.')}</p><div class="acts"><button data-a="keep" ${g.afford(c) ? '' : 'disabled'}><span>${L('Büyüt', 'Upgrade')}</span><span>${resTxt(c, '')}</span></button></div>` : '');
      }
      else if (tile.sealed) h = `<h2>${L('Mühürlü mezarlık', 'Sealed graveyard')}</h2><p>${L('Buradan artık iskelet çıkmaz.', 'No more skeletons rise here.')}</p>`;
      else if (tile.type === 'grave') h = `<h2>${D.TERRAIN.grave.name}</h2><p>${g.phase === 'day' ? L('Bu gece buradan çıkanlar kırmızı oklardaki yoldan kaleye yürüyecek.', 'Tonight the dead will walk from here to the castle along the red arrows.') : L('İskeletler buradan çıkıyor.', 'Skeletons rise here.')}</p><p>${Object.entries(g.wave).map(([k, v]) => `<b>${v} ${D.UNITS[k].name}</b>`).join('<br>')}</p>` + (g.phase === 'day' ? `<div class="acts"><button data-a="seal" ${g.graves().length > 1 && g.afford(g.sealCost()) ? '' : 'disabled'}><span>${g.graves().length > 1 ? L('Mühürle', 'Seal it') : L('Son mezarlık mühürlenmez', 'The last graveyard stays open')}</span><span>${resTxt(g.sealCost(), '')}</span></button></div>` : '');
      else h = `<h2>${D.TERRAIN[tile.type].name}</h2><p>${D.TERRAIN[tile.type].tip}</p>`;
    }
    else if (find && g.findAt(find.q, find.r)) { const f = D.FINDS[find.kind], r = f.give?.(find.day); h = `<h2>${f.name}</h2><p>${f.text}.</p>${r ? `<p><b>${resTxt(r)}</b></p>` : ''}<p class="rule">${find.left > 1 ? L(`${find.left} gün daha burada`, `Stays ${find.left} more days`) : L('Bu gece uzaklaşacak', 'Leaves tonight')}</p>`; }
    el.hidden = !h; el.innerHTML = h && h + `<button class="x" data-a="close" aria-label="${L('Kapat', 'Close')}">×</button>`;
  }
  hint(t, bad) { const h = $('#hint'); clearTimeout(this.ht); if (bad) { h.textContent = t; h.className = 'bad'; this.ht = setTimeout(() => { h.className = ''; h.textContent = this.base || ''; }, 1900); } else { this.base = t; h.className = ''; h.textContent = t; } }
  banner(t, s = '') { const b = $('#banner'); b.innerHTML = t + `<small>${s}</small>`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  toast(b) { const el = document.createElement('div'); el.innerHTML = `${ico(b.icon)}<div><small>${L('Yeni nişan', 'New badge')}</small><b>${b.name}</b></div>`; $('#toasts').append(el); setTimeout(() => el.remove(), 5200); }
  modal(h, cls = 'dim') { const m = $('#modal'); m.className = h ? 'on ' + cls : ''; m.innerHTML = h || ''; }
  bless(altar) {
    const g = this.app.g; if (!g.offer) return; this.modal(`<div class="box"><h2>${altar ? L('Sunağın armağanı', 'Gift of the altar') : L('Şafak armağanı', 'Gift of dawn')}</h2><p>${L('Birini seç, etkisi oyun boyunca sürer.', 'Pick one. It lasts for the whole game.')}</p><div class="perks">${g.offer.map(k => { const p = D.PERKS[k]; return `<button data-p="${k}">${ico(p.icon)}<b>${p.name}</b><span>${p.text}</span></button>`; }).join('')}</div></div>`);
    document.querySelectorAll('.perks button').forEach(b => { b.onclick = () => { this.modal(''); this.app.bless(b.dataset.p); }; });
  }
  title(saved) {
    const best = this.app.best(), all = Object.keys(D.BADGES).length; let d = this.app.lastDiff(); const draw = () => {
      const t = this.app.today(), n = this.app.badges().length, num = v => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR');
      this.modal(`<div class="title"><h1>Hexkingdom</h1><p>${L(`Gündüz adanı büyüt, gece mezardan çıkanlara karşı kaleni savun. ${D.WIN_NIGHT} gece dayan.`, `Grow your island by day. Hold your castle against the dead by night. Survive ${D.WIN_NIGHT} nights.`)}</p>${saved ? `<button class="btn" id="cont">${L('Devam et', 'Continue')} (${this.when(saved)})</button>` : ''}<div class="seg" id="diff">${Object.entries(D.DIFF).map(([k, v]) => `<button data-d="${k}" class="${k === d ? 'sel' : ''}">${v.name}${best[k] ? `<small>${L('en iyi', 'best')} ${best[k]}</small>` : ''}</button>`).join('')}</div><p class="tip">${D.DIFF[d].tip}</p><div class="${saved ? 'pair' : ''}"><button class="btn ${saved ? 'alt' : ''}" id="new">${L('Yeni oyun', 'New game')}</button><button class="btn alt" id="daily">${L('Günün adası', 'Daily island')}<small>${t.run ? L(`${this.when(t.run)}den devam et`, `Continue from ${this.when(t.run).toLowerCase()}`) : t.best ? L(`Bugünkü en iyin ${num(t.best)} puan`, `Your best today: ${num(t.best)} points`) : L(`${t.name}, herkese aynı kartlar`, `${t.name}, same cards for everyone`)}</small></button></div><div class="two"><button class="btn alt" id="how">${L('Nasıl oynanır', 'How to play')}</button><button class="btn alt" id="bdg">${L('Nişanlar', 'Badges')} ${n}/${all}</button><button class="btn alt" id="lang">${L('English', 'Türkçe')}</button></div></div>`, 't');
      document.querySelectorAll('#diff button').forEach(b => { b.onclick = () => { d = b.dataset.d; draw(); }; }); $('#new').onclick = () => this.app.start(d); $('#how').onclick = () => this.help(draw); $('#bdg').onclick = () => this.badges(draw); if (saved) $('#cont').onclick = () => this.app.resume();
      $('#daily').onclick = () => t.run ? this.app.resume(1) : this.app.start('normal', t); $('#lang').onclick = () => { this.app.setLang(lang === 'tr' ? 'en' : 'tr'); draw(); };
    }; draw();
  }
  badges(back) {
    const have = this.app.badges(); this.modal(`<div class="box"><h2>${L('Nişanlar', 'Badges')} <span class="cnt">${have.length}/${Object.keys(D.BADGES).length}</span></h2><div class="bdgs">${Object.entries(D.BADGES).map(([k, b]) => `<div class="${have.includes(k) ? '' : 'no'}">${ico(b.icon)}<b>${b.name}</b><span>${b.text}</span></div>`).join('')}</div><button class="btn" id="ok">${L('Tamam', 'OK')}</button></div>`); $('#ok').onclick = back;
  }
  help(back) {
    if (!back && document.querySelector('#modal.on .help')) return; // ikinci çağrı duraklatmayı kalıcı yapardı
    const was = this.app.paused; this.app.paused = true;
    const li = L([
      '<b>Gündüz</b> üç arazi kartı çekersin. Üçünü de adanın kıyısına koyabilirsin; benzer arazileri yan yana koymak daha çok malzeme verir.', '<b>Binalar</b> komşularına göre çalışır: oduncu orman, maden dağ, su değirmeni nehir ister. Bir bina seçince uygun yerler ve kazancı adada görünür.',
      '<b>Askerler</b> için kışla veya okçu alanı, barınmaları için ev gerekir. Her asker gecede 1 yemek yer; aç asker yarı güçle savaşır.', '<b>Gece</b> iskeletler mezarlıktan kaleye yürür. Dağı dolaşır, nehirde ve ormanda yavaşlarlar; yollarını arazinle sen çizersin.',
      "<b>Gece büyüsü:</b> Yıldırım'ı seçip kalabalığa dokun. Toplan ile askerlerini istediğin yere çağır.", '<b>Kaleye</b> dokunup büyütebilir, <b>mezarlığa</b> dokunup mühürleyebilirsin; en az bir mezarlık açık kalır.', '<b>Denizde</b> beliren sala, kazazedelere ve sunağa doğru adanı büyüt; üstlerine karo koyunca ödül senin. Birkaç gün sonra giderler.', `<b>5, 10 ve 15. gecelerde</b> büyük canavar gelir. 8 ve 13. gecelerde kanlı ay düşmanı hızlandırır, sabahı +${D.MOON.gold} altın getirir.`,
    ], [
      '<b>By day</b> you draw three land cards. You may place all three on the shore; matching neighbours give more goods.', '<b>Buildings</b> work off their neighbours: woodcutters want forest, mines want mountains, water mills want rivers. Pick a building to see where it fits and what it earns.',
      '<b>Soldiers</b> come from barracks and archery ranges and need houses. Each eats 1 food a night; hungry soldiers fight at half strength.', '<b>By night</b> skeletons walk from the graveyards to your castle. They go around mountains and slow down in rivers and forests, so your land shapes their road.',
      '<b>Night magic:</b> pick Lightning and tap a crowd. Rally calls your soldiers to any spot.', 'Tap the <b>castle</b> to upgrade it, or a <b>graveyard</b> to seal it; one graveyard always stays open.', 'Grow your island towards rafts, castaways and altars <b>at sea</b>; placing a tile on them earns the reward. They leave after a few days.', `<b>On nights 5, 10 and 15</b> a huge monster comes. The blood moon on nights 8 and 13 makes the dead faster, and the morning after brings +${D.MOON.gold} gold.`,
    ]);
    this.modal(`<div class="box help"><h2>${L('Nasıl oynanır', 'How to play')}</h2><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul><p>${matchMedia('(pointer:coarse)').matches ? L('Tek parmakla sürükle: gez. İki parmak: döndür ve yakınlaş. Üstteki düğmeler: adayı ortala, hız, ses.', 'Drag with one finger: move. Two fingers: rotate and zoom. Top buttons: centre the island, speed, sound.') : L('Sürükle: gez. Sağ tuş veya iki parmak: döndür ve yakınlaş. Tekerlek: yakınlaş. Boşluk: geceyi başlat. Ctrl+Z: geri al. H: adayı ortala. F: hız. Esc: vazgeç.', 'Drag: move. Right button or two fingers: rotate and zoom. Wheel: zoom. Space: start night. Ctrl+Z: undo. H: centre the island. F: speed. Esc: cancel.')}</p><p class="cred">${L('3D modeller: KayKit, Kay Lousberg (CC0)', '3D models: KayKit by Kay Lousberg (CC0)')}</p><div class="acts"><button class="btn" id="ok">${L('Anladım', 'Got it')}</button>${back ? '' : `<button class="btn alt" id="quit">${L('Ana menü', 'Main menu')}</button>`}</div></div>`);
    $('#ok').onclick = () => { this.app.paused = was; back ? back() : this.modal(''); }; if (!back) $('#quit').onclick = () => { this.app.paused = false; this.app.toTitle(); };
  }
  end(win, back) {
    const g = this.app.g, n = g.day - 1, more = n - D.WIN_NIGHT, num = v => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR'), sc = g.score(), t = g.daily && this.app.today();
    this.modal(`<div class="box end"><h2>${win ? L('Krallık ayakta', 'The kingdom stands') : L('Kale düştü', 'The castle has fallen')}</h2><p>${win ? L(`${D.WIN_NIGHT} geceyi atlattın ve İskelet Kral'ı devirdin. İstersen sonsuz modda devam et; geceler sertleşir, canavarlar birlikte gelir.`, `You survived ${D.WIN_NIGHT} nights and felled the Skeleton King. You can go on in endless mode: nights get harder and monsters come together.`) : g.won ? (more > 0 ? L(`Zaferden sonra ${more} gece daha dayandın.`, `You held out ${more} more night${more > 1 ? 's' : ''} after your victory.`) : L('Zaferin ardından gelen ilk gece kale düştü.', 'The castle fell on the first night after your victory.')) + L(' Sonsuz modda geceler hep sertleşir; hedef kendi rekorunu geçmek.', ' Endless nights only get harder; the aim is to beat your own record.') : L('İskeletler kaleyi aldı. Mezarlığın yolunu dağ ve nehirle uzatmak, tepeye kule kurmak işe yarar.', 'Skeletons took the castle. Lengthen their road with mountains and rivers, and put towers on hills.')}</p><div class="stats"><div class="sc"><b>${num(sc)}</b>${L('puan', 'points')}</div><div><b>${n}</b>${L('gece', 'nights')}</div><div><b>${g.kills}</b>${L('iskelet', 'skeletons')}</div><div><b>${g.tiles.size}</b>${L('karo', 'tiles')}</div></div><div class="acts">${win ? `<button class="btn" id="go2">${L('Sonsuz modda devam et', 'Continue in endless mode')}</button>` : back ? `<button class="btn" id="back">${L('Bu sabaha dön', 'Go back to this morning')}<small>${L('Oyunda bir kez, puan beşte bir azalır', 'Once per game, costs a fifth of your score')}</small></button>` : ''}<button class="btn ${win || back ? 'alt' : ''}" id="share">${L('Sonucu paylaş', 'Share result')}</button><button class="btn alt" id="again">${L('Ana menü', 'Main menu')}</button></div></div>`);
    if (win) $('#go2').onclick = () => { this.modal(''); this.bless(); }; if (back) $('#back').onclick = () => this.app.resume(); $('#again').onclick = () => this.app.toTitle();
    $('#share').onclick = async e => {
      const b = e.currentTarget, head = t ? L(`Hexkingdom, günün adası (${t.name})`, `Hexkingdom daily island (${t.name})`) : `Hexkingdom (${D.DIFF[g.diff].name})`, url = 'https://furkiozknn.github.io/hexkingdom/', txt = L(`${head}: ${num(sc)} puan. ${n} gece dayandım, ${g.kills} iskelet devirdim, ${g.tiles.size} karoluk ada kurdum.`, `${head}: ${num(sc)} points. I lasted ${n} nights, felled ${g.kills} skeletons and built a ${g.tiles.size}-tile island.`);
      if (matchMedia('(pointer:coarse)').matches && navigator.share) try { await navigator.share({ text: txt, url }); return; } catch (x) { if (x.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(txt + ' ' + url); b.textContent = L('Kopyalandı', 'Copied'); } catch { b.textContent = txt + ' ' + url; b.style.userSelect = b.style.webkitUserSelect = 'text'; }
    };
  }
}
