// Oggetti da foto. La foto resta sul telefono: qui viaggia solo {id, c: categoria, k: colore}.
export const CATS = ['soft', 'hard', 'kitchen', 'tech', 'nature', 'mystery'];
export const COLS = ['red', 'blue', 'yellow', 'green', 'neutral', 'dark'];
export const HAND = 3;
// [nome, nome semplice, tipo, bersaglio, nome inglese, nome semplice inglese]. Bersagli: self, all, leader (automatici); player, armed (ha oggetti), shielded, room, table (si scelgono)
const M = {
  soft: { red: ['Rimbalzo', 'Boing', 'attack', 'leader', 'Rebound', 'Boing'], blue: ['Scudo Gel', 'Bolla', 'defense', 'self', 'Gel Shield', 'Bubble Shield'], yellow: ['Cuscino Turbo', 'Super carica', 'utility', 'self', 'Turbo Cushion', 'Supercharge'], green: ['Abbraccio', 'Abbraccio furbo', 'defense', 'self', 'Hug', 'Sneaky Hug'], neutral: ['Eco', 'Copione', 'chaos', 'self', 'Echo', 'Copycat'], dark: ['Ninna Nanna', 'A nanna, grazie', 'attack', 'player', 'Lullaby', 'Nighty Night'] },
  hard: { red: ['Botta', 'Bum', 'attack', 'leader', 'Wallop', 'Bonk'], blue: ['Ancora', 'Fermo lì', 'attack', 'player', 'Anchor', 'Hold It'], yellow: ['Martello', 'Spaccabolla', 'attack', 'shielded', 'Hammer', 'Bubble Popper'], green: ['Fondamenta', 'Rimonta', 'utility', 'self', 'Foundations', 'Comeback'], neutral: ['Bilancia', 'Pari e patta', 'utility', 'self', 'Scales', 'Even Steven'], dark: ['Barriera', 'Muro', 'chaos', 'room', 'Barricade', 'Wall'] },
  kitchen: { red: ['Peperoncino', 'Sfida piccante', 'chaos', 'all', 'Chilli', 'Spicy Dare'], blue: ['Acqua', 'Lavata di faccia', 'defense', 'self', 'Water', 'Clean Slate'], yellow: ['Miele', 'Soci in affari', 'utility', 'player', 'Honey', 'Partners in Crime'], green: ['Brodo', 'Brodo per tutti', 'utility', 'self', 'Broth', 'Soup for Everyone'], neutral: ['Svuota', 'Nel cestino', 'attack', 'armed', 'Clear-Out', 'Bin It'], dark: ['Veleno', 'Mani lunghe', 'attack', 'armed', 'Poison', 'Sticky Fingers'] },
  tech: { red: ['Cortocircuito', 'Al contrario', 'chaos', 'all', 'Short Circuit', 'Backwards'], blue: ['Pausa', 'Ferma l\'orologio', 'utility', 'all', 'Pause', 'Stop the Clock'], yellow: ['Overclock', 'Stelle doppie', 'utility', 'self', 'Overclock', 'Double Stars'], green: ['Ricarica', 'Altra foto', 'utility', 'self', 'Recharge', 'Extra Photo'], neutral: ['Reset', 'Mescola tutto', 'attack', 'armed', 'Reset', 'Scrambler'], dark: ['Blackout', 'Luci spente', 'chaos', 'all', 'Blackout', 'Lights Out'] },
  nature: { red: ['Spine', 'Riccio', 'defense', 'self', 'Thorns', 'Hedgehog'], blue: ['Pioggia', 'Pioggia di stelle', 'utility', 'all', 'Rain', 'Star Shower'], yellow: ['Sole', 'Super sole', 'utility', 'self', 'Sun', 'Super Sun'], green: ['Germoglio', 'Paghetta', 'utility', 'self', 'Sprout', 'Pocket Money'], neutral: ['Camaleonte', 'Trasformista', 'chaos', 'self', 'Chameleon', 'Shapeshifter'], dark: ['Rovo', 'Sgambetto', 'attack', 'player', 'Bramble', 'Trip-Up'] },
  mystery: { red: ['Scommessa', 'Testa o croce', 'chaos', 'self', 'Wager', 'Heads or Tails'], blue: ['Bussole', 'Decido io', 'chaos', 'table', 'Compass', 'My Call'], yellow: ['Jackpot', 'Pacco a sorpresa', 'utility', 'self', 'Jackpot', 'Lucky Dip'], green: ['Fortuna', 'Portafortuna', 'defense', 'self', 'Luck', 'Lucky Charm'], neutral: ['Specchio Rotto', 'Facciamo cambio', 'attack', 'player', 'Broken Mirror', 'Swapsies'], dark: ['Maledizione', 'Dispetto', 'attack', 'player', 'Curse', 'Dirty Trick'] },
};
export function resolvePower(category, colorBucket) {
  const r = M[category]?.[colorBucket]; if (!r) return null;
  return { powerId: category + '_' + colorBucket, powerName: r[0], kidName: r[1], powerType: r[2], targetRule: r[3], uses: 1, powerNameEn: r[4], kidNameEn: r[5] };
}
const powOf = i => resolvePower(i.c, i.k);
const here = S => Object.values(S.players).filter(p => !p.gone);
const fx = p => p.fx ||= {}, bag = p => p.items ||= [];
export function pts(p, n) { if (n < 0 && fx(p).luck) { delete p.fx.luck; return; } if (n > 0 && fx(p).x2) n *= 2; p.stars = Math.max(0, p.stars + n); }
const sick = p => p.sus > 0; // l'unico malus che dura è il sospetto
const TABLES = ['processo', 'versioni', 'bottone'];

export function targets(S, p, pow) {
  const o = here(S).filter(q => q.id !== p.id);
  return { player: o, armed: o.filter(q => bag(q).length), shielded: o.filter(q => fx(q).shield) }[pow.targetRule] || null;
}
// null = si può; altrimenti il motivo. La usano sia l'arbitro sia il telefono, per spiegare subito cosa non va.
export function checkAdd(S, p, a) {
  if (S.noItems || ['lobby', 'inventa', 'finale'].includes(S.phase.n)) return 'presto';
  const pow = resolvePower(a.c, a.k); if (!pow || !/^[\w-]{1,24}$/.test(a.id || '')) return 'foto';
  if (bag(p).some(i => i.id === a.id)) return 'doppio';
  if ((p.shots ?? 1) < 1) return 'scatti';
  if (p.seen?.includes(pow.powerId) || bag(p).some(i => powOf(i).powerId === pow.powerId)) return 'giausato';
  if (bag(p).length >= HAND && !bag(p).some(i => i.id === a.drop)) return 'pieno';
  return null;
}
export function checkPlay(S, p, a) {
  if (S.noItems || S.phase.n !== 'mosse') return 'presto';
  if (S.moves[p.id]?.item) return 'unoperturno';
  if (fx(p).stop === S.round) return 'bloccato';
  const it = bag(p).find(i => i.id === a.id); if (!it) return 'manca';
  let pow = powOf(it);
  if (pow.powerId === 'nature_neutral') return COLS.includes(a.k) ? null : 'colore';
  if (pow.powerId === 'soft_neutral') { if (!S.lastPow) return 'eco'; pow = resolvePower(...S.lastPow.split('_')); }
  const t = targets(S, p, pow);
  if (t && !t.length) return 'nessuno';
  if (t && !t.some(q => q.id === a.to)) return 'scegli';
  if (pow.targetRule === 'room' && !S.ents.some(e => e.room === a.r)) return 'stanza';
  if (pow.targetRule === 'table' && !TABLES.includes(a.tb)) return 'momento';
  if (pow.powerId === 'hard_green' && here(S).some(q => q.stars < p.stars)) return 'ultimo';
  if (pow.powerId === 'hard_neutral' && here(S).every(q => q.stars === p.stars)) return 'pari';
  if (pow.powerId === 'kitchen_blue' && !sick(p)) return 'sano';
  if (pow.powerId === 'mystery_dark' && ![1, 2].includes(a.n)) return 'quanto';
  return null;
}
export function addItem(S, p, a) {
  if (checkAdd(S, p, a)) return; if (bag(p).length >= HAND) p.items = p.items.filter(i => i.id !== a.drop);
  p.shots = (p.shots ?? 1) - 1; p.items.push({ id: a.id, c: a.c, k: a.k });
}
export function playItem(S, p, a) {
  if (checkPlay(S, p, a)) return;
  const it = p.items.find(i => i.id === a.id), id = powOf(it).powerId;
  if (id === 'nature_neutral') { it.c = 'mystery'; it.k = a.k; return; } // diventa Jolly e resta in mano
  if (id === 'tech_blue' && S.phase.end) S.phase.end += 30000;            // l'orologio si ferma subito
  p.items = p.items.filter(i => i !== it); (p.seen ||= []).push(id);
  S.moves[p.id] = { ...S.moves[p.id], item: { pw: id === 'soft_neutral' ? S.lastPow : id, eco: id === 'soft_neutral', to: a.to, r: a.r, n: a.n, tb: a.tb } };
}
// Dentro resolve(), prima di carte caos e poteri. Difese, attacchi, poi il resto: chi si protegge in questo turno è già protetto.
export function applyItems(S, { rnd, guard, acts, shuf }) {
  const ORD = { defense: 0, attack: 1, chaos: 2, utility: 3 }, ps = here(S);
  const plays = shuf(ps.filter(p => S.moves[p.id]?.item)).map(p => ({ p, m: S.moves[p.id].item })).map(z => ({ ...z, pow: resolvePower(...z.m.pw.split('_')) })).sort((a, b) => ORD[a.pow.powerType] - ORD[b.pow.powerType]);
  const say = (p, pow, h, i = '🎁') => acts.push({ p: p.id, v: 'item', q: { it: 'ha usato ' + pow.powerName, en: 'used ' + pow.powerNameEn }, h, i, key: 'item' + pow.powerId + p.id });
  const take = t => t.items.splice(Math.floor(rnd() * t.items.length), 1)[0];
  for (const { p, m, pow } of plays) {
    const N = pow.powerName, E = pow.powerNameEn; let t = m.to && S.players[m.to];
    if (pow.targetRule === 'leader') { const o = ps.filter(q => q !== p), top = Math.max(...o.map(q => q.stars)); t = shuf(o.filter(q => q.stars === top))[0]; }
    if (pow.powerType === 'attack') {
      if (!t || t.gone || (pow.targetRule === 'armed' && !bag(t).length) || (pow.targetRule === 'shielded' && !fx(t).shield)) { say(p, pow, { it: N + ': arriva tardi e colpisce l\'aria', en: E + ': too late, hits thin air' }, '💨'); continue; }
      if (fx(t).thorns) { delete t.fx.thorns; pts(p, -1); say(p, pow, { it: 'Ahi: ' + t.name + ' aveva le Spine', en: 'Ouch: ' + t.name + ' had Thorns' }, '🦔'); }
      if (fx(t).shield) { delete t.fx.shield; say(p, pow, pow.powerId === 'hard_yellow' ? { it: N + ' rompe lo scudo: ' + t.name, en: E + ' smashes the shield: ' + t.name } : { it: 'Lo scudo ferma ' + N + ': ' + t.name, en: 'Shield stops ' + E + ': ' + t.name }, '🫧'); continue; }
    }
    const f = fx(p);
    ({
      soft_red: () => { pts(t, -1); pts(p, 1); }, soft_blue: () => { f.shield = 1; }, soft_yellow: () => { f.plus = 1; },
      soft_green: () => { if (sick(p)) heal(p); else pts(p, 1); }, soft_dark: () => { if (S.moves[t.id]) delete S.moves[t.id].v; },
      hard_red: () => pts(t, -2), hard_blue: () => { fx(t).stop = S.round + 1; }, hard_yellow: () => {}, hard_green: () => pts(p, 2),
      hard_neutral: () => { const o = ps.filter(q => q.stars !== p.stars).sort((a, b) => Math.abs(a.stars - p.stars) - Math.abs(b.stars - p.stars) || b.stars - a.stars)[0]; if (o) p.stars = o.stars; },
      hard_dark: () => S.ents.filter(e => e.room === m.r).forEach(e => guard.add(e.id)),
      kitchen_red: () => force(S, 'bottone'), kitchen_blue: () => heal(p), kitchen_yellow: () => { pts(p, 2); if (t) pts(t, 2); },
      kitchen_green: () => ps.filter(q => q.role === p.role).forEach(q => pts(q, 1)), kitchen_neutral: () => { take(t); }, kitchen_dark: () => { const i = take(t); if (bag(p).length < HAND) p.items.push(i); },
      tech_red: () => { S.flip = !S.flip; }, tech_blue: () => {}, tech_yellow: () => { f.x2 = 1; }, tech_green: () => { p.shots = (p.shots ?? 0) + 1; },
      tech_neutral: () => t.items.forEach(i => { i.k = COLS[Math.floor(rnd() * 6)]; }), tech_dark: () => { S.dark = S.round + 1; },
      nature_red: () => { f.thorns = 1; }, nature_blue: () => { const top = Math.max(...ps.map(q => q.stars)), eq = ps.every(q => q.stars === top); ps.filter(q => eq || q.stars < top).forEach(q => pts(q, 1)); },
      nature_yellow: () => pts(p, 3), nature_green: () => { f.grow = 2; }, nature_dark: () => { fx(t).slow = 1; },
      mystery_red: () => pts(p, rnd() < .5 ? 3 : -2), mystery_blue: () => force(S, m.tb), mystery_yellow: () => pts(p, 1 + Math.floor(rnd() * 4)),
      mystery_green: () => { f.luck = 1; }, mystery_neutral: () => { [p.items, t.items] = [bag(t), bag(p)]; }, mystery_dark: () => pts(t, -m.n),
    })[pow.powerId]();
    const on = t && t !== p; say(p, pow, { it: N + (on ? ' su ' + t.name : ''), en: E + (on ? ' on ' + t.name : '') });
  }
  if (plays.length) S.lastPow = plays.at(-1).pow.powerId;
}
function heal(p) { p.sus = Math.max(0, p.sus - 1); }
function force(S, t) { S.deck.unshift(t); if (S.lastT === t) S.lastT = null; }
// Dopo dealCards(): scadenze ed effetti che valgono dal turno nuovo
export function roundItems(S, extraCard) {
  for (const p of here(S)) {
    const f = fx(p); p.shots = Math.max(p.shots ?? 0, 1); delete f.x2; if (f.stop < S.round) delete f.stop;
    if (f.grow) { pts(p, 1); if (!--f.grow) delete f.grow; }
    if (f.plus) { delete f.plus; extraCard(p); }
    if (f.slow) { delete f.slow; if (p.cards.length > 2) p.cards.splice(1, 1); }
  }
}
export function resetItems(p) { Object.assign(p, { items: [], fx: {}, seen: [], shots: 1 }); }
