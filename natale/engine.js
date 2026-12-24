import { parseName, T, nm, cap, clean } from './grammar.js?v=3';
import { ROOMS, PLACES, TRAITS, POWERS, FIXES, EFFECTS, PROMPTS, DISASTERS, EVENTS, MISSION_ST, TABLE, PENANCE, EXCUSES, MAGIC, MAGIC_EM, MAGIC_EX } from './content.js?v=3';
import { RULES, odd } from './rules.js?v=3';
import { addItem, playItem, applyItems, roundItems, resetItems, pts } from './items.js?v=3';

export const VERSION = 1;
const DUR = { inventa: 100, evento: 32, mosse: 55, montaggio: 12, passo: 20, bilancio: 14, processo: 50, versioni: 60, bottone_pre: 11, bottone: 18, esito: 13 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROLES = ['bambino', 'adulto'];

export function newState(seed, code) {
  return { v: VERSION, code, seed: seed >>> 0, rev: 0, epoch: 1, players: {}, phase: { n: 'lobby' }, place: 'casa', placeName: '', votes: {}, rounds: 4, round: 0, pow: {}, custom: null, ents: [], inv: {}, wow: 50, dec: 70, used: {}, late: [], log: [], feed: [], deck: [], eid: 0, game: 0 };
}
/* --- caso riproducibile: lo stato contiene il seme, quindi un altro telefono può continuare la partita --- */
export function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) >>> 0; let t = S.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const shuf = (S, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const weighted = (S, a, f) => { const w = a.map(f), t = w.reduce((x, y) => x + y, 0); let r = rnd(S) * t; for (let i = 0; i < a.length; i++) if ((r -= w[i]) <= 0) return a[i]; return a.at(-1); };
// Pesca senza ripetere finché il mazzo non è finito
function fresh(S, key, arr) { const u = S.used[key] ||= []; let free = arr.map((_, i) => i).filter(i => !u.includes(i)); if (!free.length) { u.length = 0; free = arr.map((_, i) => i); } const i = pick(S, free); u.push(i); return arr[i]; }

export const actives = S => Object.values(S.players).filter(p => !p.gone && !p.off);
export const present = S => Object.values(S.players).filter(p => !p.gone);
export const roomOf = (S, r) => (S.place === 'mio' && S.custom?.r[r]) || (PLACES[S.place] || PLACES.casa).r[r];
// Poteri di serie più quelli inventati a tavola
export const powerOf = (S, v) => POWERS[v] || S.pow?.[v] || null;
const allPowers = S => [...Object.keys(POWERS), ...Object.keys(S.pow || {}), ...Object.keys(S.pow || {})]; // gli inventati escono il doppio
const low = s => s[0].toLowerCase() + s.slice(1);
const uniq = a => [...new Set(a)];
export const visible = S => S.ents.filter(e => !e.hid);
export const usable = S => visible(S).filter(e => !e.st.rotto && !e.st.mangiato);
const ent = (S, id) => S.ents.find(e => e.id === id);
export const placeTitle = S => S.placeName || (S.place === 'mio' && S.custom?.t) || (PLACES[S.place] || PLACES.casa).t;

function setPhase(S, now, n, extra = {}, dur = DUR[n]) { S.phase = { n, at: now, end: dur ? now + dur * 1000 : 0, ...extra }; S.ready = {}; }

// Più un indicatore è vicino al bordo, più è difficile spingerlo oltre: il finale resta aperto
const soft = (v, d) => clamp(v + d * Math.min(1, (d > 0 ? 100 - v : v) / 45), 0, 100);
function meters(S, m, o) { S.wow = soft(S.wow, m); S.dec = soft(S.dec, o); }

/* ---------- preparazione ---------- */
const SLOTS = ['creatura', 'oggetto', 'ospite', 'cibo', 'creatura', 'oggetto'];
function assignPrompts(S, ps) { ps = shuf(S, ps); ps.forEach((p, i) => { S.inv[p.id] = { slot: SLOTS[i % SLOTS.length], done: false }; }); }
function addEnt(S, kind, raw, trait, emoji, by, room) {
  const g = parseName(raw, kind); if (!g) return null;
  if (S.ents.some(e => nm(e).toLowerCase() === nm(g).toLowerCase())) return null;
  const okT = Object.keys(TRAITS).filter(t => TRAITS[t][2].includes(kind));
  if (!okT.includes(trait)) trait = pick(S, okT);
  if (!PROMPTS[kind].em.includes(emoji)) emoji = pick(S, PROMPTS[kind].em);
  const e = { id: 'e' + (++S.eid), kind, ...g, trait, emoji, by, st: {}, hid: 0, room: room || pick(S, { cibo: ['cucina', 'tavola'], creatura: ['fuori', 'salotto', 'bagno'], ospite: ['salotto', 'tavola'], oggetto: ['salotto', 'camera', 'tavola'] }[kind]) };
  S.ents.push(e); return e;
}
function beginGame(S, now) {
  const tally = {}; Object.values(S.votes).forEach(v => { if (PLACES[v] || (v === 'mio' && S.custom)) tally[v] = (tally[v] || 0) + 1; });
  const best = Math.max(0, ...Object.values(tally)); if (best) S.place = pick(S, Object.keys(tally).filter(k => tally[k] === best));
  for (const p of present(S)) {
    const i = S.inv[p.id] || {};
    const slot = PROMPTS[i.kind] ? i.kind : i.slot || 'oggetto';
    if (i.pname && MAGIC[i.pfx]) { const n = parseName(i.pname, 'oggetto'), two = MAGIC[i.pfx2] && i.pfx2 !== i.pfx ? i.pfx2 : null; if (n) S.pow['c' + p.ord] = { e: MAGIC_EM.includes(i.pem) ? i.pem : '🪄', k: nm(n).toUpperCase(), a: cap(nm(n)), fx: [i.pfx, two].filter(Boolean), q: 'ha usato ' + nm(n) + ' su', h: cap(nm(n)) + ' colpisce {x}', by: p.id, mine: 1 }; }
    if (i.name) addEnt(S, slot, i.name, i.trait, i.emoji, p.id);
    const d = parseName(i.dis || '', 'oggetto') || parseName(fresh(S, 'dis', DISASTERS), 'oggetto');
    p.chaos = { ...d, fx: EFFECTS[i.fx] ? i.fx : pick(S, Object.keys(EFFECTS)), used: false };
  }
  if (Object.keys(S.pow).length < 2) for (let j = 0; j < 2; j++) { const n = fresh(S, 'mag', MAGIC_EX), f = shuf(S, Object.keys(MAGIC)); S.pow['x' + j] = { e: pick(S, MAGIC_EM), k: n.toUpperCase(), a: cap(n), fx: f.slice(0, 2), q: 'ha usato ' + n + ' su', h: cap(n) + ' colpisce {x}', mine: 1 }; }
  // Il mondo minimo: sempre abbastanza cose, e mai troppe da ricordare
  for (const k of ['creatura', 'creatura', 'ospite', 'oggetto', 'oggetto', 'cibo']) {
    const want = ['creatura', 'oggetto'].includes(k) ? 2 : 1;
    let guard = 0; while (S.ents.filter(e => e.kind === k).length < want && guard++ < 9) addEnt(S, k, fresh(S, 'ex' + k, PROMPTS[k].ex));
  }
  S.ents = S.ents.slice(0, 10);
  dealSecrets(S);
  nextRound(S, now);
}
function dealSecrets(S) {
  const ad = shuf(S, present(S).filter(p => p.role === 'adulto')), ob = shuf(S, S.ents.filter(e => e.kind === 'oggetto' || e.kind === 'cibo'));
  const cr = shuf(S, S.ents.filter(e => e.kind === 'creatura' || e.kind === 'ospite'));
  ad.forEach((p, i) => { p.secret = i === 0 ? { t: 'salva', e: ob[0].id } : i === 1 ? { t: 'elimina', e: ob[0].id } : soloSecret(S, p, i, ob, cr); });
  if (ad.length === 1 && rnd(S) < .6) ad[0].secret = soloSecret(S, ad[0], 2 + Math.floor(rnd(S) * 5), ob, cr);
}
function soloSecret(S, p, i, ob, cr) {
  const others = present(S).filter(q => q.id !== p.id);
  return [{ t: 'stanza', e: cr[i % cr.length].id, r: pick(S, ROOMS.filter(r => r !== cr[i % cr.length].room)) }, { t: 'insabbia', n: 2 }, others.length ? { t: 'sospetto', p: pick(S, others).id } : { t: 'insabbia', n: 2 }, { t: 'caos' }, { t: 'elimina', e: ob.at(-1).id }][i % 5];
}
export function secretText(S, s) {
  if (!s) return '';
  const x = s.e && ent(S, s.e);
  return { salva: () => T('🛡️ {x} deve arrivare inter{x:o/a} al finale.', { x }), elimina: () => T('🔨 {x} deve rompersi o finire in pancia a qualcuno.', { x }),
    stanza: () => T('📍 Al finale {x} deve stare {r}.', { x, r: roomOf(S, s.r) }), insabbia: () => `🧹 Insabbia ${s.n} volt${s.n > 1 ? 'e' : 'a'}.`,
    sospetto: () => `🚨 Al finale ${S.players[s.p]?.name} deve avere più sospetti di te.`, caos: () => '🫠 Decoro sotto 36. Tanto non è casa tua.' }[s.t]();
}
export function secretDone(S, p) {
  const s = p.secret, x = s?.e && ent(S, s.e); if (!s) return false;
  return { salva: () => !x.st.rotto && !x.st.mangiato, elimina: () => !!(x.st.rotto || x.st.mangiato), stanza: () => x.room === s.r, insabbia: () => (p.stat.insabbia || 0) >= s.n, sospetto: () => (S.players[s.p]?.sus || 0) > p.sus, caos: () => S.dec < 36 }[s.t]();
}

/* ---------- turno: evento e missioni ---------- */
const test = (S, q) => { const x = q.e && ent(S, q.e); return { st: () => !!x.st[q.s] && !x.hid, room: () => x.room === q.r && !x.hid }[q.t](); };
function nextRound(S, now) {
  S.round++; S.moves = {}; S.steps = []; S.acts = []; S.clues = [];
  const back = [];
  for (const e of S.ents) if (e.hid && --e.hid <= 0) {
    e.hid = 0; const s = pick(S, ['gigante', 'libero', 'balla'].filter(s => !e.st[s])) || 'libero'; if (!e.st.rotto && !e.st.mangiato) e.st[s] = 1; S.dec = clamp(S.dec - 5, 0, 100);
    back.push({ e: e.id, h: T('{x} salta fuori dal tappeto', { x: e }), k: T('{x} è TORNAT{x:O/A}! Era nascost{x:o/a} sotto il tappeto e adesso è ancora più fort{x:e/e}!', { x: e }), a: T('{x} è riemers{x:o/a} da sotto il tappeto, dove qualcuno l\'aveva mess{x:o/a}. È peggiorat{x:o/a}.', { x: e }) });
  }
  let pool = shuf(S, usable(S)); if (pool.length < 3) { S.ents.filter(e => e.st.rotto || e.st.mangiato).slice(0, 2).forEach(e => { e.st = {}; }); pool = shuf(S, usable(S)); }
  const last = S.mission?.q.e, x = pool.find(e => e.id !== last && !odd(e)) || pool.find(e => e.id !== last) || pool[0];
  let q, k, power;
  const c = Object.keys(MISSION_ST).filter(s => !x.st[s] && s !== S.mission?.q.s && !(s === 'amore' && !['creatura', 'ospite'].includes(x.kind)));
  if (c.length && rnd(S) < .72) {
    const s = pick(S, c); q = { t: 'st', e: x.id, s }; power = s; k = T(pick(S, MISSION_ST[s]), { x });
  } else { const r = pick(S, ROOMS.filter(r => r !== x.room)); q = { t: 'room', e: x.id, r }; power = 'sposta'; k = T('{x} ha un appuntamento segreto {r}. LANCIATE{x:LO/LA} lì!', { x, r: roomOf(S, r) }); }
  const relR = rnd(S), others = pool.filter(e => e.id !== x.id).slice(0, 2);
  let rel, a;
  if (relR < .62 && others.length) { rel = 'contro'; const names = shuf(S, [x, ...others]); a = 'I bimbi puntano a uno di questi. Scopri quale e proteggilo!'; S.suspects = names.map(e => e.id); }
  else {
    rel = 'insieme'; S.suspects = [x.id];
    const why = { vola: 'Sotto {x} c\'è una macchia. Deve restare IN ARIA.', gigante: 'Hai detto a tutti che {x} è ENORME. Rendilo vero.', balla: 'Lo zio racconta le vacanze. Serve {x} che BALLA, subito.', libero: '{x} deve SCAPPARE da qui. Non fare domande.', gelo: 'Il frigo è pieno. {x} va CONGELAT{x:O/A} lo stesso.', amore: '{x} ha il muso. Serve un AMORE.', sonno: '{x} parla da due ore. NANNA.', bagnato: '{x} ha una macchia di sugo. ACQUA!' };
    a = q.t === 'room' ? T('{x} sta malissimo dov\'è. Va portat{x:o/a} {r}.', { x, r: roomOf(S, q.r) }) : T(why[q.s], { x });
  }
  S.mission = { q, k, a, rel, power, icon: q.t === 'st' ? POWERS[q.s].e : roomOf(S, q.r).e, x: x.emoji };
  const ev = fresh(S, 'ev', EVENTS), r = roomOf(S, x.room);
  dealCards(S);
  roundItems(S, p => { const c = shuf(S, uniq(allPowers(S))).find(c => !p.cards.includes(c)); if (c) p.cards.push(c); });
  const pool2 = shuf(S, actives(S)), kid = pool2.find(p => p.role === 'bambino'), ad = pool2.find(p => p.role === 'adulto');
  setPhase(S, now, 'evento', { e: ev[0], k: T(ev[1], { r }), a: T(ev[2], { r }), back, readers: [kid?.id, ad?.id].filter(Boolean) });
}
function dealCards(S) {
  const all = allPowers(S), kids = shuf(S, present(S).filter(p => p.role === 'bambino')), n = usable(S).length;
  kids.forEach((p, i) => {
    const base = uniq(shuf(S, all.filter(k => k !== S.mission.power))).slice(0, i === 0 ? 2 : 3); // almeno un bambino può davvero farcela
    p.cards = shuf(S, i === 0 ? [S.mission.power, ...base] : base);
  });
  for (const p of present(S).filter(p => p.role === 'adulto')) { p.cards = [!kids.length && rnd(S) < .5 ? S.mission.power : pick(S, all)]; p.paz = clamp(p.paz + 1, 0, 6); }
  void n;
}

/* ---------- risoluzione ---------- */
function other(S, r) { return pick(S, ROOMS.filter(x => x !== r)); }
function resolve(S, now) {
  const acts = [], hot = new Map(), guard = new Set(), before = { wow: S.wow, dec: S.dec }, full = [];
  const heat = (id, h) => hot.set(id, h);
  const ps = present(S), sc = Math.min(1, 4 / Math.max(1, ps.length)); // in tanti, ogni mossa pesa meno
  const D = (m, o) => meters(S, m, o), d1 = (m, o) => D(m * sc, o * sc);
  applyItems(S, { rnd: () => rnd(S), guard, acts, shuf: a => shuf(S, a) });
  D(-19, 6); // la meraviglia svanisce, l'ordine un po' ritorna
  // 1. Carte caos: hanno sempre un momento tutto loro
  const late = S.late || []; S.late = [];
  const queue = [...late.filter(z => ps.some(p => p.id === z.p)), ...shuf(S, ps.filter(p => S.moves[p.id]?.chaos)).map(p => ({ p: p.id, r: S.moves[p.id].chaos }))], cap2 = S.round >= S.rounds ? 4 : 2;
  S.late = queue.slice(cap2);
  for (const z of queue.slice(0, cap2)) {
    const p = S.players[z.p], r = z.r, ch = p.chaos; if (ch.used) continue; ch.used = true;
    const hit = usable(S).filter(e => e.room === r); if (!hit.length) { const e = pick(S, usable(S)); if (e) { e.room = r; hit.push(e); } }
    const h = T('Arriva {x}: ' + EFFECTS[ch.fx][1], { x: ch });
    hit.forEach(e => { e.st[ch.fx] = 1; if (ch.fx === 'fuoco') delete e.st.gelo; heat(e.id, h); });
    d1(8, -8); p.stat.caos = (p.stat.caos || 0) + 1;
    const names = hit.map(nm).slice(0, 3).join(', ') || 'nessuno';
    full.push({ i: EFFECTS[ch.fx][0], an: 'caos', x: EFFECTS[ch.fx][0], y: hit[0]?.emoji, ro: r, h, big: 1, ents: hit.map(e => e.id), k: T('ARRIVA {x}! {r} ' + { bagnato: 'si NUOTA', fuoco: 'è tutto un FUOCO D\'ARTIFICIO', vola: 'non c\'è più il PAVIMENTO', balla: 'è DISCOTECA', libero: 'c\'è la GRANDE FUGA', gelo: 'si PATTINA', gigante: 'sono tutti GIGANTI', sonno: 'russano TUTTI', colla: 'è tutto APPICCICOSO' }[ch.fx] + '!', { x: ch, r: roomOf(S, r) }), a: T(pick(S, ['{x} {r}. Nessuno aveva prenotato.', '{r}: {x}. L\'assicurazione ha riso.', '{x}. {r}. Io vado a prendere il cappotto.']) + ' Vittime: ' + names + '.', { x: ch, r: roomOf(S, r) }) });
    acts.push({ p: p.id, v: 'caos', q: low(T('ha scatenato {x}', { x: ch })), h, key: 'caos' + p.id });
  }
  // 2. Poteri (bambini, e adulti di nascosto), 3. rimedi
  const power = shuf(S, ps.filter(p => powerOf(S, S.moves[p.id]?.v))), fix = shuf(S, ps.filter(p => FIXES[S.moves[p.id]?.v]));
  for (const p of power) {
    const m = S.moves[p.id], x = ent(S, m.e), P = powerOf(S, m.v); if (!x) continue; let twin = null;
    if (m.v === 'sposta') x.room = m.r; else if (m.v === 'amore') { const c = S.ents.filter(e => e.id !== x.id && !e.hid); const same = c.filter(e => e.room === x.room); x.st.amore = pick(S, same.length && rnd(S) < .5 ? same : c).id; } else if (m.v === 'doppio') { if (S.ents.length < 13) { twin = { ...x, id: 'e' + (++S.eid), art: x.g === 'f' ? 'la ' : 'il ', rest: (x.g === 'f' ? 'gemella ' : 'gemello ') + low(T('{x.di}', { x })), st: { libero: 1 }, by: p.id }; S.ents.push(twin); heat(twin.id, 'La casa è più affollata'); } else x.st.gigante = 1; } else for (const f of P.fx || [m.v]) { if (f === 'amore') x.st.amore = pick(S, S.ents.filter(e => e.id !== x.id && !e.hid)).id; else x.st[f] = 1; if (f === 'gelo') delete x.st.fuoco; if (f === 'fuoco') delete x.st.gelo; }
    x.hid = 0;
    const h = m.v === 'doppio' && !twin ? T('{x} diventa enorme', { x }) : T(P.h, { x, y: twin, r: roomOf(S, x.room) }); heat(x.id, h); d1(3, -3);
    if (p.role === 'adulto') p.stat.sotto = (p.stat.sotto || 0) + 1; else p.stat.poteri = (p.stat.poteri || 0) + 1;
    acts.push({ p: p.id, v: m.v, q: P.mine ? T(P.q.replace(/ su$/, ' {x.su}'), { x }).replace(/^H/, 'h') : P.q + ' ' + nm(x) + (m.v === 'sposta' ? ' ' + roomOf(S, m.r).in : ''), h, i: P.e, e: x.id, key: m.v + x.id });
  }
  for (const p of fix) {
    const m = S.moves[p.id], F = FIXES[m.v], x = ent(S, m.e); if (!x && m.v !== 'colpa') continue;
    p.paz = clamp(p.paz - F.c, 0, 6);
    if (m.v === 'sistema') { x.st = {}; guard.add(x.id); hot.delete(x.id); d1(-1, 6); }
    if (m.v === 'accompagna') { x.room = m.r; delete x.st.colla; heat(x.id, T(F.h, { x, r: roomOf(S, x.room) })); d1(0, 2); }
    if (m.v === 'insabbia') { x.hid = 2; hot.delete(x.id); d1(-1, 5); }
    if (m.v === 'occhio') d1(4, -2);
    if (m.v === 'colpa') { const t = S.players[m.p2]; if (t) { t.sus++; S.clues.push({ t: '✉️ Biglietto anonimo: «Tutta colpa di ' + t.name + '!»', f: 1 }); } }
    p.stat[m.v] = (p.stat[m.v] || 0) + 1;
    acts.push({ p: p.id, v: m.v, q: m.v === 'insabbia' ? 'ha insabbiato ' + nm(x) : '', h: T(F.h, { x, r: x && roomOf(S, x.room) }), i: F.e, e: x?.id, key: m.v + x?.id });
  }
  const idle = ps.filter(p => !S.moves[p.id]); idle.forEach(p => { p.stat.fermo = (p.stat.fermo || 0) + 1; });
  // 4. Catena: ogni conseguenza scalda chi ha coinvolto, e la prossima parte più facilmente da lì
  const seen = new Set(), want = 2 + (rnd(S) < .55 ? 1 : 0) - Math.min(1, Math.max(0, full.length - 1)); let link = null;
  for (let i = 0; i < want; i++) {
    const c = [], free = usable(S).filter(e => !guard.has(e.id));
    for (const R of RULES) {
      const pool = R.id === 'bis' ? visible(S) : free;
      if (R.once && seen.has(R.id)) continue;
      for (const x of (R.id === 'bis' ? free : pool)) {
        const ys = R.n === 1 ? [null] : pool.filter(y => y.id !== x.id && (R.far ? y.room !== x.room : y.room === x.room));
        for (const y of ys) {
          const key = R.id + x.id + (y?.id || ''); if (seen.has(key) || !R.c(x, y)) continue;
          const hx = hot.has(x.id), hy = y && hot.has(y.id);
          const lk = link && (link.includes(x.id) || (y && link.includes(y.id)));
          c.push({ R, x, y, key, w: R.w * (hx || hy ? 4 : 1) * (lk ? 3 : 1) * Math.pow(.3, S.used['r' + R.id] || 0) * (seen.has('id' + R.id) ? .15 : 1) / Math.sqrt(ys.length) });
        }
      }
    }
    if (!c.length) break;
    const { R, x, y, key } = weighted(S, c, z => z.w), r = roomOf(S, x.room), cause = hot.get(x.id) || (y && hot.get(y.id)) || null;
    seen.add(key); seen.add('id' + R.id); S.used['r' + R.id] = (S.used['r' + R.id] || 0) + 1;
    R.d(x, y, { all: S.ents, other: z => other(S, z) }); D(R.m * .6, R.o * .52);
    const mv = R.id === 'scivola' || R.id === 'puzza' ? y : x, ctx = { x, y, r, r2: roomOf(S, mv.room) };
    const h = T(R.h, ctx); full.push({ i: x.emoji + (y ? y.emoji : ''), an: R.id, x: x.emoji, y: y?.emoji, ro: x.room, h, k: T(pick(S, R.k), ctx), a: T(pick(S, R.a), ctx), cause, ents: [x.id, y?.id].filter(Boolean) });
    heat(x.id, h); if (y) heat(y.id, h); link = [x.id, y?.id].filter(Boolean);
  }
  // 5. Missioni
  const done = test(S, S.mission.q), kidsWin = done, adWin = S.mission.rel === 'contro' ? !done : done;
  ps.forEach(p => { if (p.role === 'bambino' ? kidsWin : adWin) { pts(p, 2); p.stat.missioni = (p.stat.missioni || 0) + 1; } });
  D(kidsWin ? 5 : 0, adWin ? 5 : 0);
  if (S.flip) { const w = S.wow - before.wow, o = S.dec - before.dec; S.wow = clamp(before.wow + o, 0, 100); S.dec = clamp(before.dec + w, 0, 100); S.flip = false; }
  let crash = null; if (S.dec <= 9) { S.dec = 30; ps.forEach(p => { if (p.role === 'adulto') p.paz = 6; }); crash = 1; S.crash = (S.crash || 0) + 1; }
  // Lettori ad alta voce: a ogni passo un bambino e un adulto raccontano la stessa cosa a modo loro
  const kids = shuf(S, actives(S).filter(p => p.role === 'bambino')), ads = shuf(S, actives(S).filter(p => p.role === 'adulto'));
  full.forEach((s, i) => { s.rd = [kids.length && kids[i % kids.length].id, ads.length && ads[i % ads.length].id].filter(Boolean); S.log.push({ r: S.round, i: s.i, h: s.h, k: s.k, a: s.a, w: (s.big ? 3 : 1) + (s.cause ? 1 : 0) }); });
  S.acts = acts; S.steps = full; S.wow = Math.round(S.wow); S.dec = Math.round(S.dec); S.result = { kidsWin, adWin, rel: S.mission.rel, before, after: { wow: S.wow, dec: S.dec }, crash };
  const mont = shuf(S, acts.filter(a => a.v !== 'caos')).map(a => ({ i: a.i, h: a.h }));
  if (mont.length) setPhase(S, now, 'montaggio', { list: mont }, 4 + Math.min(8, mont.length) * 1); else startStep(S, now, 0);
}
function startStep(S, now, i) { if (i >= S.steps.length) return setPhase(S, now, 'bilancio'); setPhase(S, now, 'passo', { i }); }

/* ---------- momento a tavola ---------- */
function startTable(S, now) {
  const act = actives(S), n = act.length;
  if (!S.deck.length) S.deck = S.lastT ? shuf(S, ['processo', 'versioni', 'bottone']) : ['versioni', ...shuf(S, ['processo', 'bottone'])];
  const cand = S.acts.filter(a => a.q && S.players[a.p] && !S.players[a.p].off && (a.v !== 'insabbia' || act.filter(p => p.role === 'adulto').length > 1));
  const okT = { processo: n >= 3 && cand.length > 0, versioni: n >= 2 && S.steps.length > 0, bottone: true };
  let idx = S.deck.findIndex(t => okT[t] && t !== S.lastT); if (idx < 0) idx = S.deck.findIndex(t => okT[t]);
  const t = idx < 0 ? 'bottone' : S.deck.splice(idx, 1)[0]; S.lastT = t; S.ballots = {};
  if (t === 'processo') {
    const a = pick(S, cand), who = S.acts.filter(b => b.key === a.key).map(b => b.p), g = S.players[a.p], clues = [];
    const letters = [...new Set(g.name.toUpperCase().replace(/[^A-ZÀ-Ù]/g, ''))];
    if (letters.length) clues.push(`🔤 Nel nome c'è una «${pick(S, letters)}»`);
    const ms = Object.values(S.moves).map(m => m.ms).sort((a, b) => a - b), mine = S.moves[a.p]?.ms;
    if (ms.length > 2 && mine != null) clues.push(mine <= ms[Math.floor((ms.length - 1) / 2)] ? '⚡ Ha deciso in fretta' : '🐌 Ci ha pensato parecchio');
    if (S.round > 1) clues.push(g.sus >= 2 ? '🚨 Ha dei precedenti' : '😇 Sembrava una brava persona');
    const cl = shuf(S, clues).slice(0, 2); const fake = S.clues.find(c => c.f); if (fake) cl.push(fake.t);
    return setPhase(S, now, 'processo', { q: 'Chi ' + a.q + '?', who, clues: shuf(S, cl), ex: a.e, alibi: pick(S, EXCUSES) });
  }
  if (t === 'versioni') {
    const s = S.steps.reduce((b, c) => (c.big || c.ents.length > 1) && !b.big ? c : b), least = r => shuf(S, act.filter(p => p.role === r)).sort((a, b) => (a.stat.palco || 0) - (b.stat.palco || 0))[0];
    let A = least('bambino'), B = least('adulto'); const rest = shuf(S, act); A ||= rest.find(p => p.id !== B?.id); B ||= rest.find(p => p.id !== A.id);
    [A, B].forEach(p => { p.stat.palco = (p.stat.palco || 0) + 1; });
    const w = shuf(S, [...S.ents.map(e => e.rest), 'mia zia', 'il regolamento', 'un calzino', 'la Finlandia', 'le istruzioni', 'il commercialista']);
    return setPhase(S, now, 'versioni', { h: s.h, k: s.k, a: s.a, A: A.id, B: B.id, wA: w.slice(0, 2), wB: w.slice(2, 4) });
  }
  setPhase(S, now, 'bottone_pre');
}
function tally(S) { const c = {}; Object.values(S.ballots).forEach(v => { c[v] = (c[v] || 0) + 1; }); return c; }
function endTable(S, now) {
  const P = S.phase, c = tally(S), D = (m, o) => meters(S, m, o);
  if (P.n === 'processo') {
    const top = Math.max(0, ...Object.values(c)), acc = Object.keys(c).filter(k => c[k] === top), one = top && acc.length === 1 ? acc[0] : null, hit = one && P.who.includes(one), g = S.players[P.who[0]];
    P.who.forEach(id => { const p = S.players[id]; if (!p) return; if (hit) p.sus += 2; else { p.stars += 2; p.stat.impunito = (p.stat.impunito || 0) + 1; } });
    for (const [v, t] of Object.entries(S.ballots)) if (P.who.includes(t) && !P.who.includes(v) && S.players[v]) { S.players[v].stars++; S.players[v].stat.fiuto = (S.players[v].stat.fiuto || 0) + 1; }
    if (one && !hit && S.players[one]) { S.players[one].stars++; S.players[one].stat.innocente = (S.players[one].stat.innocente || 0) + 1; }
    const x = ent(S, P.ex) || pick(S, S.ents); if (hit) D(2, 5); else D(3, -4);
    return setPhase(S, now, 'esito', { t: 'processo', who: P.who, one, hit, c, pen: hit ? T(fresh(S, 'pen', PENANCE), { x }) : null, q: P.q });
  }
  if (P.n === 'versioni') {
    const a = c.A || 0, b = c.B || 0, w = a > b ? 'A' : b > a ? 'B' : null; [['A', P.A], ['B', P.B]].forEach(([k, id]) => { const p = S.players[id]; if (p) { if (w === k) { p.stars += 2; p.stat.storie = (p.stat.storie || 0) + 1; } if (!w) p.stars++; } });
    D(w === 'A' ? 9 : w ? 0 : 5, w === 'B' ? 9 : w ? 0 : 5);
    return setPhase(S, now, 'esito', { t: 'versioni', w, A: P.A, B: P.B, c: { A: a, B: b }, txt: w === 'A' ? P.k : P.a, h: P.h, ak: S.players[P.A]?.role, bk: S.players[P.B]?.role });
  }
  const act = actives(S), hit = act.filter(p => S.touch[p.id]), ad = hit.filter(p => p.role === 'adulto').length;
  act.forEach(p => { if (S.touch[p.id]) { p.sus++; p.stat.tocchi = (p.stat.tocchi || 0) + 1; } else p.stars++; if (p.role === 'bambino') p.stars += Math.min(2, ad); });
  D(hit.length * 3, hit.length ? -3 * hit.length : 8);
  setPhase(S, now, 'esito', { t: 'bottone', hit: hit.map(p => p.id), ad });
}
function afterTable(S, now) { S.wow = Math.round(S.wow); S.dec = Math.round(S.dec); if (S.round >= S.rounds) finale(S, now); else nextRound(S, now); }

/* ---------- finale ---------- */
const AWARDS = [['caos', '🌪️', 'Protezione Incivile', 'per il caos portato da casa'], ['insabbia', '🧹', 'Tappeto d\'Oro', 'sotto il quale c\'è di tutto'], ['sistema', '🧯', 'Santo Subito', 'per aver rimesso a posto il mondo'], ['tocchi', '👆', 'Dito Più Veloce', 'c\'era scritto NON TOCCARE'], ['impunito', '😇', 'Faccia d\'Angelo', 'colpevole, e nessuno l\'ha capito'], ['fiuto', '🕵️', 'Naso da Detective', 'per aver smascherato i colpevoli'], ['storie', '🎙️', 'Voce Ufficiale', 'la sua versione è diventata storia'], ['occhio', '😌', 'Occhio Chiuso', 'e anche l\'altro, ogni tanto'], ['sfide', '🎭', 'Oscar a Tavola', 'per le missioni compiute dal vivo'], ['sotto', '🤫', 'Doppio Gioco', 'adulto solo sulla carta'], ['colpa', '👉', 'Penna Anonima', 'per i biglietti non firmati'], ['innocente', '⚖️', 'Vittima della Giustizia', 'era innocente, davvero'], ['poteri', '⚡', 'Supereroe di Casa', 'nessuno ha usato più poteri'], ['accompagna', '🚪', 'Buttafuori Gentile', 'per ogni «prego, da questa parte»']];
function finale(S, now) {
  const ps = present(S);
  ps.forEach(p => { if (p.role === 'adulto') { p.won = secretDone(S, p); p.secTxt = secretText(S, p.secret); if (p.won) p.stars += 3; } });
  const left = [...ps], aw = {};
  const deck = AWARDS.map(a => ({ a, m: Math.max(0, ...ps.map(p => p.stat[a[0]] || 0)) })).filter(z => z.m > 0);
  for (const { a, m } of shuf(S, deck)) { const c = left.filter(p => (p.stat[a[0]] || 0) === m); if (!c.length) continue; const p = pick(S, c); aw[p.id] = { e: a[1], t: a[2], d: a[3] }; left.splice(left.indexOf(p), 1); }
  left.forEach(p => { aw[p.id] = { e: '🪴', t: 'Pianta Ornamentale', d: 'c\'era, e questo conta' }; });
  const hi = S.wow >= 60, ok = S.dec >= 40;
  const end = hi && ok ? ['🌟', 'Natale leggendario', 'La casa è in piedi, i bambini volano (alcuni davvero). Avete vinto TUTTI, e non vi crederà nessuno.'] : hi ? ['🎆', 'Hanno vinto i bambini', 'La casa non c\'è quasi più, ma è stato il Natale più bello di sempre. Il conto arriverà a gennaio.'] : ok ? ['🧾', 'Hanno vinto gli adulti', 'Tutto è in ordine. Tutto è al suo posto. Dal tappeto si sente respirare.'] : ['🫠', 'Ha vinto il caos', 'Né meraviglia né decoro. L\'anno prossimo si va al ristorante. Se ci fanno entrare.'];
  const story = [...S.log].map((l, i) => ({ l, i })).sort((a, b) => b.l.w - a.l.w || a.i - b.i).filter((z, i, all) => all.findIndex(y => y.l.r === z.l.r) === i).slice(0, 5).sort((a, b) => a.i - b.i).map(z => z.l);
  setPhase(S, now, 'finale', { aw, fin: end, story }, 0);
}

/* ---------- comandi dai telefoni ---------- */
const str = (s, n) => clean(s).slice(0, n);
export function validMove(S, p, m) {
  if (!m) return false; const v = m.v;
  const isP = powerOf(S, v) && p.cards?.includes(v), F = FIXES[v];
  if (!isP && !(F && p.role === 'adulto')) return false;
  if (F && F.c > p.paz) return false;
  if (v === 'colpa') return !!S.players[m.p2] && m.p2 !== p.id;
  const x = ent(S, m.e); if (!x || x.hid) return false;
  if ((v === 'sposta' || v === 'accompagna') && (!ROOMS.includes(m.r) || m.r === x.room)) return false;
  if (powerOf(S, v) && !FIXES[v] && (x.st.rotto || x.st.mangiato)) return false;
  return true;
}
export function act(S, a, now) {
  const P = S.phase, p = S.players[a.p]; S.dirty = true;
  if (a.t === 'join') {
    const name = str(a.name, 14) || 'Ospite', role = ROLES.includes(a.role) ? a.role : 'adulto';
    if (p) { p.gone = false; p.off = false; p.name = name; if (P.n === 'lobby') p.role = role; return; }
    if (Object.keys(S.players).length >= 16) return;
    let nn = name, i = 2; while (Object.values(S.players).some(q => q.name.toLowerCase() === nn.toLowerCase())) nn = name.slice(0, 12) + ' ' + i++;
    const q = S.players[a.p] = { id: a.p, name: nn, role, av: str(a.av, 8) || '🎅', stars: 0, sus: 0, paz: 3, stat: {}, cards: [], ord: Object.keys(S.players).length };
    if (P.n === 'inventa') assignPrompts(S, [q]);
    if (S.round) { q.chaos = { ...parseName(fresh(S, 'dis', DISASTERS), 'oggetto'), fx: pick(S, Object.keys(EFFECTS)), used: false }; q.cards = role === 'bambino' ? shuf(S, Object.keys(POWERS)).slice(0, 3) : [pick(S, Object.keys(POWERS))]; if (role === 'adulto') q.secret = { t: 'insabbia', n: 1 }; q.table = fresh(S, 't' + role, TABLE[role]); }
    return;
  }
  if (!p) return;
  const boss = a.p === S.host || a.p === S.owner;
  switch (a.t) {
    case 'leave': p.gone = true; break;
    case 'kick': if (boss && S.players[a.who] && a.who !== a.p) S.players[a.who].gone = true; break;
    case 'role': if (P.n === 'lobby' && ROLES.includes(a.role)) p.role = a.role; break;
    case 'place': if (P.n === 'lobby' && (PLACES[a.v] || (a.v === 'mio' && S.custom))) S.votes[p.id] = a.v; break;
    case 'placeName': if (P.n === 'lobby') S.placeName = str(a.v, 30); break;
    case 'custom': if (P.n === 'lobby' && Array.isArray(a.r)) {
      const r = {}; ROOMS.forEach((k, i) => { const n = parseName(a.r[i], 'stanza'), base = PLACES.casa.r[k], em = ['🍳', '🍽️', '🛋️', '🛁', '❄️', '🧥'][i]; r[k] = n ? { n: nm(n), in: n.pl ? 'tra ' + nm(n) : low(T('vicino {x.a}', { x: n })), e: em } : base; });
      S.custom = { t: str(a.name, 30) || 'Il nostro posto', r }; S.placeName = ''; S.votes[p.id] = 'mio'; } break;
    case 'rounds': if (boss && P.n === 'lobby' && [3, 4, 5].includes(a.v)) S.rounds = a.v; break;
    case 'start': if (boss && P.n === 'lobby' && actives(S).length >= 2) { S.game++; S.inv = {}; present(S).forEach(q => { q.table = fresh(S, 't' + q.role, TABLE[q.role]); }); assignPrompts(S, present(S)); setPhase(S, now, 'inventa'); } break;
    case 'invent': if (P.n === 'inventa' && S.inv[p.id]) { S.inv[p.id] = { slot: S.inv[p.id].slot, done: true, name: str(a.name, 34), trait: a.trait, emoji: a.emoji, kind: a.kind, dis: str(a.dis, 34), fx: a.fx, pname: str(a.pname, 26), pem: a.pem, pfx: a.pfx, pfx2: a.pfx2 }; } break;
    case 'move': if (P.n === 'mosse' && !S.moves[p.id]?.v) { const m = { v: a.v, e: a.e, r: a.r, p2: a.p2 }; if (validMove(S, p, m)) S.moves[p.id] = { ...S.moves[p.id], ...m, ms: now - P.at }; } break;
    case 'chaos': if (P.n === 'mosse' && !p.chaos.used && !S.late?.some(z => z.p === p.id) && ROOMS.includes(a.r) && !S.moves[p.id]?.chaos) S.moves[p.id] = { ...S.moves[p.id], chaos: a.r }; break;
    case 'photo': addItem(S, p, a); break;
    case 'item': playItem(S, p, a); break;
    case 'oggetti': if (boss && P.n === 'lobby') S.noItems = !a.v; break;
    case 'musica': if (a.off !== undefined) { if (boss) S.noMus = !!a.off; } else if (!(now - S.mus?.at < 2500)) { let k = Math.round(+a.k) || 0; if (k > 6) k = -4; if (k < -4) k = 6; S.mus = { k, d: a.d ? 1 : 0, pk: S.mus?.k || 0, pd: S.mus?.d || 0, at: now }; } break;
    case 'ready': if (a.ph === P.n + (P.i ?? '') + S.round) S.ready[p.id] = 1; break;
    case 'vote': if ((P.n === 'processo' && S.players[a.v] && a.v !== p.id) || (P.n === 'versioni' && ['A', 'B'].includes(a.v) && (![P.A, P.B].includes(p.id) || actives(S).length < 3))) S.ballots[p.id] = a.v; break;
    case 'touch': if (P.n === 'bottone') S.touch[p.id] = 1; break;
    case 'claim': if (S.round && P.n !== 'finale' && p.table && (p.stat.sfide || 0) < 6) { p.stars++; p.stat.sfide = (p.stat.sfide || 0) + 1; S.feed.push({ id: ++S.eid, t: p.name + ' ha compiuto una missione segreta: «' + p.table + '»' }); S.feed = S.feed.slice(-3); p.table = fresh(S, 't' + p.role, TABLE[p.role]); } break;
    case 'pause': if (P.end && !S.pause) S.pause = { by: p.name, left: P.end - now, at: now }; break;
    case 'resume': if (S.pause) { const dt = now - S.pause.at; P.at += dt; P.end = now + S.pause.left; S.pause = null; } break;
    case 'next': if (boss && P.n !== 'lobby' && P.n !== 'finale' && !S.pause && a.ph === P.n + (P.i ?? '') + S.round) advance(S, now); break;
    case 'again': if (boss && P.n === 'finale') { const keep = { players: S.players, code: S.code, seed: S.seed, rev: S.rev, epoch: S.epoch, host: S.host, owner: S.owner, noMus: S.noMus, used: S.used, game: S.game, rounds: S.rounds, place: S.place, votes: S.votes, placeName: S.placeName, eid: S.eid, noItems: S.noItems, custom: S.custom }; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, newState(keep.seed, keep.code), keep); Object.keys(S.used).forEach(k => { if (k[0] === 'r') delete S.used[k]; }); for (const q of Object.values(S.players)) { Object.assign(q, { stars: 0, sus: 0, paz: 3, stat: {}, cards: [], secret: null, won: false }); resetItems(q); if (q.gone) delete S.players[q.id]; } S.dirty = true; } break;
  }
}
function advance(S, now) {
  const P = S.phase;
  ({ inventa: () => beginGame(S, now), evento: () => setPhase(S, now, 'mosse'), mosse: () => resolve(S, now), montaggio: () => startStep(S, now, 0), passo: () => startStep(S, now, P.i + 1), bilancio: () => startTable(S, now), processo: () => endTable(S, now), versioni: () => endTable(S, now), bottone_pre: () => { S.touch = {}; setPhase(S, now, 'bottone'); }, bottone: () => endTable(S, now), esito: () => afterTable(S, now) }[P.n] || (() => {}))();
  S.dirty = true;
}
// Chi stiamo aspettando: serve anche all'interfaccia
export function waiting(S) {
  const a = actives(S), P = S.phase;
  switch (P.n) {
    case 'inventa': return a.filter(p => !S.inv[p.id]?.done);
    case 'mosse': return a.filter(p => !S.moves[p.id]?.v);
    case 'evento': case 'bilancio': case 'esito': return a.filter(p => !S.ready[p.id]);
    case 'passo': { const rd = a.filter(p => S.steps[P.i].rd.includes(p.id)); return (rd.length ? rd : a).filter(p => !S.ready[p.id]); }
    case 'processo': return a.filter(p => !S.ballots[p.id]);
    case 'versioni': return (a.length < 3 ? a : a.filter(p => ![P.A, P.B].includes(p.id))).filter(p => !S.ballots[p.id]);
    default: return null;
  }
}
const MIN = { evento: 4, passo: 3, bilancio: 3, esito: 4, versioni: 8, processo: 6, mosse: 3 };
export function tick(S, now) {
  const P = S.phase; if (S.pause || P.n === 'lobby' || P.n === 'finale' || !actives(S).length) return;
  if (P.end && now >= P.end) return advance(S, now);
  const w = waiting(S); if (w && !w.length && now - P.at > (MIN[P.n] || 1) * 1000) advance(S, now);
}
export const phaseKey = S => S.phase.n + (S.phase.i ?? '') + S.round;
