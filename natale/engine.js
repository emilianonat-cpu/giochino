// Motore del gioco. Un turno: guaio in corso, una carta a testa, reazione a catena, "chi è stato?". Tutto lo stato è un oggetto JSON.
import { makeName, T, lowT, nm, cap, clean } from './grammar.js?v=8';
import { ROOMS, PLACES, TRAITS, STATES, POWERS, CARDS, FACES, EFFECTS, PROMPTS, DISASTERS, PENANCE, EXCUSES } from './content.js?v=8';
import { ROLES_X, ABIL, MOODS, TROUBLE, moodRoles, adultRoles } from './ruoli.js?v=8';
import { RULES, odd } from './rules.js?v=8';
import { addItem, playItem, applyItems, roundItems, resetItems, pts } from './items.js?v=8';

export const VERSION = 2;
const DUR = { inventa: 60, evento: 6, mosse: 45, conto: 4, passo: 5.5, fermo: 8, processo: 45, bottone_pre: 8, bottone: 18, esito: 14, botto: 6 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROLES = ['bambino', 'adulto'];
const AVS = ['🎅', '🦌', '⛄', '🧦', '🐧', '🍊', '🐼', '🦄', '🐻', '🌶️', '🧀', '🚀', '🐸', '🦊', '🍩', '🐷'];
export const LENGTHS = [3, 5, 8];

export function newState(seed, code) {
  return { v: VERSION, code, seed: seed >>> 0, rev: 0, epoch: 1, players: {}, phase: { n: 'lobby' }, place: 'casa', rounds: 5, round: 0, custom: null, extra: {}, ents: [], fuse: 100, boom: 0, used: {}, feed: [], deck: [], log: [], eid: 0, game: 0 };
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
export const visible = S => S.ents.filter(e => !e.hid);
export const usable = S => visible(S).filter(e => !e.st.rotto && !e.st.mangiato);
const ent = (S, id) => S.ents.find(e => e.id === id);
export const placeTitle = (S, l) => (S.place === 'mio' && S.custom?.t) || (PLACES[S.place] || PLACES.casa).t[l === 'en' ? 1 : 0];
const both = v => ({ it: v[0], en: v[1] }), two = s => s.split('|');
const isKid = p => p.role === 'bambino';
export const roleOf = p => ROLES_X[p?.per];
function setPhase(S, now, n, extra = {}, dur = DUR[n]) { S.phase = { n, at: now, end: dur ? now + dur * 1000 : 0, ...extra }; S.ready = {}; }

// La miccia: 100 è lunga, 0 è il botto. Prima del penultimo turno resta sempre una scintilla.
// Elastico: chi è troppo avanti rallenta, così si decide tutto alla fine
const G = { 3: 1.6, 5: 1.62, 8: 1.77 };
const minBoom = S => Math.max(2, S.rounds - 1);
function burn(S, n) {
  if (S.boom || !n) return; const f = clamp(1 + (S.fuse - 100 + 88 * (S.round - .5) / S.rounds) / 60, .45, 1.7);
  n *= (n > 0 ? G[S.rounds] * f : 1 / Math.max(.7, f)) * 4 / S.rounds; S.fuse = clamp(S.fuse - n, S.round >= minBoom(S) ? 0 : 7, 100); if (S.fuse <= 0) S.boom = S.round;
}

/* ---------- preparazione ---------- */
function cast(S, p, m) { if (isKid(p)) p.mood = MOODS[m] ? m : pick(S, Object.keys(MOODS)); const all = isKid(p) ? moodRoles(p.mood) : adultRoles, used = present(S).filter(q => q !== p).map(q => q.per), free = all.filter(k => !used.includes(k) && k !== p.lastPer); p.per = pick(S, free.length ? free : all); p.abUsed = false; }
function addEnt(S, kind, raw, emoji, lang) {
  const g = makeName(raw, kind, lang, PROMPTS[kind].ex); if (!g || S.ents.some(e => nm(e).toLowerCase() === nm(g).toLowerCase())) return null;
  const i = PROMPTS[kind].ex.findIndex(q => q === raw), trait = pick(S, Object.keys(TRAITS).filter(t => TRAITS[t][2].includes(kind)));
  const e = { id: 'e' + (++S.eid), kind, ...g, trait, emoji: i >= 0 ? FACES[kind][i] : emoji || pick(S, PROMPTS[kind].em), st: {}, hid: 0, room: pick(S, { cibo: ['cucina', 'tavola'], creatura: ['fuori', 'salotto', 'bagno'], ospite: ['salotto', 'tavola'], oggetto: ['salotto', 'camera', 'tavola'] }[kind]) };
  S.ents.push(e); return e;
}
function start(S, now) {
  S.game++; S.ents = [];
  for (const x of shuf(S, Object.values(S.extra)).slice(0, 6)) if (x.name && PROMPTS[x.kind]) addEnt(S, x.kind, x.name, x.emoji, x.lang);
  for (const [k, want] of [['creatura', 2], ['ospite', 1], ['oggetto', 2], ['cibo', 1]]) { let g = 0; while (S.ents.filter(e => e.kind === k).length < want && g++ < 9) addEnt(S, k, fresh(S, 'ex' + k, PROMPTS[k].ex)); }
  const ps = present(S); ps.forEach(p => { p.lastPer = p.per; p.per = null; }); ps.forEach(p => { if (!isKid(p)) cast(S, p); setup(S, p); }); dealSecrets(S, ps);
  S.btn = 2 + Math.floor(rnd(S) * (S.rounds - 2)); setPhase(S, now, 'inventa');
}
function setup(S, p) { const x = S.extra[p.id], d = x?.dis ? makeName(x.dis, 'oggetto', x.lang) : null; p.chaos = { ...(d || makeName(fresh(S, 'dis', DISASTERS), 'oggetto')), fx: pick(S, Object.keys(EFFECTS)), used: false }; }
// Missioni segrete per tutti. Ogni tanto a qualcuno tocca tradire la propria squadra
function dealSecrets(S, ps) {
  const th = shuf(S, S.ents.filter(e => ['oggetto', 'cibo'].includes(e.kind))), deck = shuf(S, th.flatMap(e => [{ t: 'salva', e: e.id }, { t: 'elimina', e: e.id }]));
  shuf(S, ps).forEach(p => { const o = present(S).filter(q => q.id !== p.id), k = rnd(S); p.secret = k < .3 && o.length > 1 ? { t: 'incastra', p: pick(S, o).id } : k < .45 && o.length > 1 ? { t: 'pulito' } : deck.pop() || { t: 'salva', e: th[0].id }; });
  if (rnd(S) < .45) { const p = pick(S, ps.length > 2 ? ps : ps.slice(0, 1)); p.secret = { t: isKid(p) ? 'pace' : 'caos' }; }
}
export function secretText(S, s) {
  if (!s) return ''; const x = s.e && ent(S, s.e), f = (a, c) => T(two(a), c);
  return { salva: () => f('Salva {x}|Save {x}', { x }), elimina: () => f('Fai sparire {x}|Get rid of {x}', { x }), incastra: () => f('Fai accusare {p}|Get {p} accused', { p: S.players[s.p]?.name }), pulito: () => f('Non farti mai accusare|Never get accused'), caos: () => f('Tradisci: fai scoppiare tutto|Betray them: blow it all up'), pace: () => f('Tradisci: niente botto|Betray them: no bang') }[s.t]();
}
export const traitor = s => s?.t === 'caos' || s?.t === 'pace';
export function secretDone(S, p) {
  const s = p.secret, x = s?.e && ent(S, s.e); if (!s) return false;
  return { salva: () => !x.st.rotto && !x.st.mangiato, elimina: () => !!(x.st.rotto || x.st.mangiato), incastra: () => (S.players[s.p]?.acc || 0) > 0, pulito: () => !p.acc, caos: () => !!S.boom, pace: () => !S.boom }[s.t]();
}

/* ---------- turno ---------- */
function nextRound(S, now) {
  S.round++; S.moves = {}; S.steps = []; S.acts = []; S.result = null; let back = null;
  for (const e of S.ents) if (e.hid && --e.hid <= 0) { e.hid = 0; const s = pick(S, ['gigante', 'libero', 'balla']); if (!e.st.rotto && !e.st.mangiato) { e.st = { [s]: 1 }; back = [e, s]; } }
  let pool = shuf(S, usable(S)); if (pool.length < 3) { const br = S.ents.filter(e => e.st.rotto || e.st.mangiato); br.filter(e => !Object.values(S.players).some(p => p.secret?.e === e.id)).concat(br).slice(0, 2).forEach(e => { e.st = {}; }); pool = shuf(S, usable(S)); }
  const tk = shuf(S, Object.keys(TROUBLE)).filter(s => s !== S.trouble?.s), g = back?.[0] || pool.find(e => e.id !== S.trouble?.e && !odd(e)) || pool.find(e => e.id !== S.trouble?.e) || pool[0], ts = back?.[1] || tk.find(s => !g.st[s]);
  g.st = { ...g.st, [ts]: 1 }; if (ts === 'fuoco') delete g.st.gelo;
  S.trouble = { e: g.id, s: ts, i: TROUBLE[ts][0], x: g.emoji, r: g.room, h: T(back ? ['{x} è tornat{x:o/a}. Peggio di prima', '{x} is back. Worse than before'] : TROUBLE[ts][1], { x: g }) };
  present(S).forEach(p => deal(S, p)); roundItems(S, p => p.cards.push(card(S, p, null, usable(S), p.cards)));
  setPhase(S, now, 'evento');
}
// Una carta: gesto e bersaglio già scelti
function mk(S, k, x, sly) {
  const c = CARDS[k], P = POWERS[k], l = T(two(c[1]), { x }), y = k === 'doppio' ? { ...x, art: '', rest: x.g === 'f' ? 'la gemella' : 'il gemello', en: 'the twin' } : x;
  return { k, e: P?.e || c[2], x: x.id, m: x.emoji, f: c[0], l, h: T(P ? P.h : two(c[4]), { x, y }), q: P ? lowT(T(P.q, { x })) : c[3] ? lowT(T(two(c[3]), { x })) : null, sly: sly ? 1 : 0 };
}
const breaker = x => (x.kind === 'cibo' ? 'mangia' : 'rompi');
function kidCard(S, x, no, sly) { const ks = Object.keys(POWERS).filter(k => CARDS[k] && !x.st[k] && !no.includes(k) && !(k === 'doppio' && (x.tw || S.ents.length > 9)) && !(k === 'fuoco' && x.kind === 'ospite')); if (['cibo', 'oggetto'].includes(x.kind) && rnd(S) < .22 && !no.includes('rompi') && !no.includes('mangia')) return mk(S, breaker(x), x, sly); return mk(S, pick(S, ks), x, sly); }
function fixCard(S, x, no) { const ks = x.st.rotto || x.st.mangiato ? ['ripara'] : ['insabbia', 'fuori', ...(odd(x) ? ['sistema', 'sistema'] : [])].filter(k => !no.includes(k) && !(k === 'fuori' && x.room === 'fuori')); return mk(S, pick(S, ks.length ? ks : ['insabbia']), x); }
function card(S, p, x, pool, has) { const no = has.map(c => c.k), busy = has.map(c => c.x); x ||= pick(S, pool.filter(e => !busy.includes(e.id)).concat(pool.length > busy.length ? [] : pool)) || pool[0]; return isKid(p) ? kidCard(S, x, no) : fixCard(S, x, no); }
function deal(S, p) {
  const pool = usable(S), tr = ent(S, S.trouble.e), R = roleOf(p), s = p.secret, mine = s?.e && ent(S, s.e), h = [card(S, p, tr, pool, [])];
  // La seconda carta aiuta spesso la missione segreta
  if (mine && !mine.hid && rnd(S) < .6 && s.t === 'elimina' && !mine.st.rotto && !mine.st.mangiato) h.push(mk(S, breaker(mine), mine, !isKid(p)));
  else if (mine && !mine.hid && rnd(S) < .6 && s.t === 'salva') h.push(mk(S, mine.st.rotto || mine.st.mangiato ? 'ripara' : 'insabbia', mine));
  else h.push(card(S, p, null, pool, h));
  if (!p.abUsed && R) h.push({ k: 'ab', e: R.e, f: 0, l: both(ABIL[R.ab][1]), ab: R.ab });
  else if (!p.chaos.used && (isKid(p) || s?.t === 'caos')) h.push({ k: 'caos', e: '☄️', m: EFFECTS[p.chaos.fx][0], f: 3, l: { it: cap(nm(p.chaos)), en: cap(p.chaos.en) }, sly: isKid(p) ? 0 : 1 });
  else h.push(isKid(p) ? card(S, p, null, pool, h) : kidCard(S, pick(S, pool), [], 1)); // l'adulto ha sempre anche una tentazione
  p.cards = shuf(S, h).map((c, i) => ({ ...c, i }));
}

/* ---------- risoluzione ---------- */
function other(S, r) { return pick(S, ROOMS.filter(x => x !== r)); }
function hit(S, x, k) {
  if (k === 'rompi') x.st = { rotto: 1 }; else if (k === 'mangia') x.st = { mangiato: 1 }; else if (k === 'amore') x.st.amore = pick(S, S.ents.filter(e => e.id !== x.id)).id;
  else if (k === 'doppio') { if (x.tw || S.ents.length > 9) x.st.gigante = 1; else { const t = { ...x, id: 'e' + (++S.eid), art: 'il ', rest: 'clone ' + T(['{x.di}', '-'], { x }).it.replace(/^./, z => z.toLowerCase()), g: 'm', en: x.en + '\'s clone', st: { libero: 1 }, tw: 1 }; S.ents.push(t); return t; } }
  else { x.st[k] = 1; if (k === 'gelo') delete x.st.fuoco; if (k === 'fuoco') delete x.st.gelo; } return x;
}
function resolve(S, now) {
  const acts = [], hot = new Map(), guard = new Set(), before = S.fuse, full = [], heat = (id, h) => hot.set(id, h);
  const ps = present(S), nk = Math.max(1, ps.filter(isKid).length), na = Math.max(1, ps.filter(p => !isKid(p)).length), sc = Math.min(1, 4 / ps.length), tr = S.trouble; // conta la squadra, non quanti siete
  const its = []; applyItems(S, { rnd: () => rnd(S), guard, acts: its, shuf: a => shuf(S, a) });
  for (const p of ps) { const it = S.moves[p.id]?.item; if (it && !it.eco) { if (it.pw.endsWith('_red')) burn(S, 4 * sc); if (it.pw.endsWith('_blue')) burn(S, -4 * sc); } }
  const side = its.slice(0, 2).map(a => ({ e: '📷', h: a.h })); // succede a margine: si legge nel fermo immagine
  const mv = q => S.moves[q.id]?.c, live = q => S.moves[q.id]?.v && mv(q), shield = []; let video = 0;
  // Abilità: prima di tutto, con la loro battuta
  for (const p of shuf(S, ps.filter(p => live(p) && mv(p).k === 'ab'))) {
    const R = roleOf(p), o = shuf(S, ps.filter(q => q.id !== p.id && live(q))); p.abUsed = true;
    ({ miccia: () => burn(S, 9), allunga: () => burn(S, -9), scudo: () => shield.push(p.id), video: () => { video = 1; },
      ladra: () => { const t = ps.filter(q => q !== p).sort((a, b) => b.stars - a.stars)[0]; if (t?.stars > 0) pts(t, -1); pts(p, 1); },
      annullaA: () => { const t = o.find(q => !isKid(q) && mv(q).k !== 'ab'); if (t) delete S.moves[t.id].v; }, annullaB: () => { const t = o.find(q => isKid(q) && mv(q).k !== 'ab'); if (t) delete S.moves[t.id].v; },
      bis: () => { for (const x of shuf(S, usable(S)).slice(0, 2)) { const c = kidCard(S, x, ['doppio']); hit(S, x, c.k); heat(x.id, c.h); burn(S, 3); acts.push({ p: p.id, q: c.q, f: 2 }); } },
      scambio: () => { const [a, b] = o.filter(q => mv(q).x); if (a && b) { const m = S.moves[a.id], n = S.moves[b.id], X = ent(S, m.c.x), Y = ent(S, n.c.x); if (X && Y && ![m, n].some(z => ['mangia', 'rompi', 'ripara'].includes(z.c.k))) { m.c = mk(S, m.c.k, Y, m.c.sly); n.c = mk(S, n.c.k, X, n.c.sly); } } } })[R.ab]?.();
    side.push({ e: R.e, h: both(R.n) });
  }
  S.shield = shield;
  for (const p of shuf(S, ps.filter(p => live(p) && mv(p).k === 'caos'))) {
    const ch = p.chaos, r = pick(S, ROOMS.filter(r => usable(S).some(e => e.room === r))) || 'salotto', xs = usable(S).filter(e => e.room === r), h = T(['{x}! {r} ' + EFFECTS[ch.fx][2][0], '{x}! {r}, ' + EFFECTS[ch.fx][2][1]], { x: ch, r: roomOf(S, r) }); ch.used = true;
    xs.forEach(e => { hit(S, e, ch.fx); heat(e.id, h); }); burn(S, 11 * Math.max(.75, sc)); full.push({ an: 'caos', k: ch.fx, x: '☄️', y: EFFECTS[ch.fx][0], h, ents: xs.map(e => e.id) }); acts.push({ p: p.id, q: lowT(T(['ha scatenato {x}', 'unleashed {x}'], { x: ch })), f: 3 });
  }
  const norm = shuf(S, ps.filter(p => live(p) && mv(p).x)); let best = null;
  for (const p of norm.filter(p => POWERS[mv(p).k] || ['rompi', 'mangia'].includes(mv(p).k))) {
    const c = mv(p), x = ent(S, c.x); if (!x) continue; if (x.st.rotto || x.st.mangiato) { burn(S, 2 / nk); continue; }
    const z = hit(S, x, c.k); heat(z.id, c.h); burn(S, c.f * (isKid(p) ? 7.5 / nk : 3 / na) + (tr.e === x.id ? 3 / nk : 0)); acts.push({ p: p.id, q: c.q, f: c.f }); if (!best || c.f > best.f) best = { f: c.f, k: c.k, an: { mangia: 'mangia', rompi: 'schiaccia', vola: 'volavia', gigante: 'incastro', libero: 'corre', balla: 'trenino', gelo: 'nevicata', sonno: 'dorme' }[c.k] || 'x', ...(['mangia', 'rompi'].includes(c.k) ? { x: c.e, y: x.emoji } : { x: x.emoji, y: c.e }), ro: x.room, h: c.h, ents: [x.id] };
  }
  let bf = null;
  for (const p of norm.filter(p => ['sistema', 'insabbia', 'ripara', 'fuori'].includes(mv(p).k))) {
    const c = mv(p), x = ent(S, c.x); if (!x) continue; const own = S.players[p.id].secret?.e === x.id;
    if (c.k === 'sistema') { x.st = x.st.rotto || x.st.mangiato ? x.st : {}; guard.add(x.id); } if (c.k === 'ripara') { x.st = {}; guard.add(x.id); } if (c.k === 'insabbia') x.hid = own ? 1 : 2; if (c.k === 'fuori') { x.room = 'fuori'; if (tr.e === x.id) delete x.st[tr.s]; }
    if (c.k !== 'fuori') hot.delete(x.id); burn(S, -c.f * 2.4 / (isKid(p) ? nk : na)); if (c.q) acts.push({ p: p.id, q: c.q, f: c.f - 1 }); if (!bf || tr.e === x.id) bf = { k: c.k, an: c.k === 'insabbia' ? 'scioglie' : 'x', x: x.emoji, y: c.e, ro: x.room, h: c.h, ents: [x.id] };
  }
  full.splice(best ? 1 : 2); if (best) full.push(best); if (bf && full.length < 2) full.push(bf);
  const hx = ent(S, tr.e), calm = !hx || hx.hid || !hx.st[tr.s]; burn(S, calm ? -2 : 8);
  // 4. Catena: ogni conseguenza scalda chi ha coinvolto, e la prossima parte più facilmente da lì
  const seen = new Set(), want = Math.max(1, 3 - full.length); let link = full.at(-1)?.ents || null;
  for (let i = 0; i < want; i++) {
    const c = [], free = usable(S).filter(e => !guard.has(e.id));
    for (const R of RULES) {
      const pool = R.id === 'bis' ? visible(S) : free;
      if (R.once && seen.has(R.id)) continue;
      for (const x of (R.id === 'bis' ? free : pool)) {
        const ys = R.n === 1 ? [null] : pool.filter(y => y.id !== x.id && (R.far ? y.room !== x.room : y.room === x.room));
        for (const y of ys) {
          const key = R.id + x.id + (y?.id || ''); if (seen.has(key) || !R.c(x, y) || (R.id === 'bis' && hot.has(y.id))) continue;
          const hx = hot.has(x.id), hy = y && hot.has(y.id);
          const lk = link && (link.includes(x.id) || (y && link.includes(y.id)));
          c.push({ R, x, y, key, w: R.w * (hx || hy ? 5 : 1) * (lk ? 14 : 1) * Math.pow(.3, S.used['r' + R.id] || 0) * (seen.has('id' + R.id) ? .15 : 1) / Math.sqrt(ys.length) });
        }
      }
    }
    if (!c.length) break;
    const { R, x, y, key } = weighted(S, c, z => z.w), r = roomOf(S, x.room), cause = hot.get(x.id) || (y && hot.get(y.id)) || null;
    seen.add(key); seen.add('id' + R.id); S.used['r' + R.id] = (S.used['r' + R.id] || 0) + 1;
    R.d(x, y, { all: S.ents, other: z => other(S, z) }); burn(S, clamp((R.m - R.o * 1.2) * .4, -3, 6));
    const mv = R.id === 'scivola' || R.id === 'puzza' ? y : x, ctx = { x, y, r, r2: roomOf(S, mv.room) };
    const h = T(R.h, ctx); full.push({ i: x.emoji + (y ? y.emoji : ''), an: R.id, x: x.emoji, y: y?.emoji, ro: x.room, h, cause, ents: [x.id, y?.id].filter(Boolean) });
    heat(x.id, h); if (y) heat(y.id, h); link = [x.id, y?.id].filter(Boolean);
  }
  if (S.flip) { const d = S.fuse - before; S.boom = 0; S.fuse = clamp(before - d, S.round >= minBoom(S) ? 0 : 7, 100); if (S.fuse <= 0) S.boom = S.round; S.flip = false; }
  if (video) { const a = shuf(S, acts)[0]; if (a) side.push({ e: '📹', h: { it: S.players[a.p].name + ' ' + a.q.it, en: S.players[a.p].name + ' ' + a.q.en } }); }
  full.forEach(s => S.log.push({ r: S.round, i: s.x, h: s.h })); S.fuse = Math.round(S.fuse * 10) / 10; S.acts = acts; S.steps = full.slice(0, 3);
  // Il titolo del disastro, uguale per tutti
  const inv = [...new Set(S.steps.flatMap(s => s.ents || []))].map(id => ent(S, id)).filter(Boolean), dead = inv.find(e => e.st.rotto || e.st.mangiato), wild = inv.find(e => odd(e)) || inv[0], bad = S.fuse < before - 1;
  const t = S.boom ? ['Ecco. Appunto.', 'There it goes.'] : dead ? ['{x} non ce l\'ha fatta', '{x} didn\'t make it'] : bad && wild ? pick(S, [['{x} è fuori controllo', '{x} is out of control'], ['Fermate {x}!', 'Stop {x}!'], ['{x} ha vinto. Noi no', '{x} won. We didn\'t']]) : pick(S, [['Salvi. Per ora', 'Safe. For now'], ['Ha funzionato?!', 'That worked?!'], ['Quasi normale', 'Almost normal']]);
  S.result = { before, after: S.fuse, calm, h: T(t, { x: dead || wild }), who: inv.slice(0, 4).map(e => ({ e: e.emoji, st: e.hid ? {} : e.st })), side: side.slice(-3) };
  setPhase(S, now, 'conto');
}
function startStep(S, now, i) { if (i < S.steps.length) return setPhase(S, now, 'passo', { i }, DUR.passo); setPhase(S, now, 'fermo'); }

/* ---------- a tavola ---------- */
function startTable(S, now) {
  const act = actives(S), cand = S.acts.filter(a => S.players[a.p] && !S.players[a.p].off), forced = S.deck.shift(); S.ballots = {};
  if (forced === 'bottone' || (!forced && S.round === S.btn)) return setPhase(S, now, 'bottone_pre');
  if (act.length < 3 || !cand.length) return S.round % 2 && !forced ? next(S, now) : setPhase(S, now, 'bottone_pre');
  const a = weighted(S, cand, a => a.f * a.f + 1); // più è grossa, più è facile finire a processo
  setPhase(S, now, 'processo', { q: { it: 'Chi ' + a.q.it + '?', en: 'Who ' + a.q.en + '?' }, who: a.p, alibi: both(pick(S, EXCUSES)) });
}
function endTable(S, now) {
  const P = S.phase;
  if (P.n === 'processo') {
    const c = {}; Object.values(S.ballots).forEach(v => { c[v] = (c[v] || 0) + 1; });
    const top = Math.max(0, ...Object.values(c)), acc = Object.keys(c).filter(k => c[k] === top), one = top && acc.length === 1 ? acc[0] : null, g = S.players[P.who], sh = one === P.who && S.shield?.includes(one), ok = one === P.who && !sh; let fall = one;
    if (sh) fall = pick(S, actives(S).filter(q => q.id !== one)).id; if (fall) { S.players[fall].acc = (S.players[fall].acc || 0) + 1; S.players[fall].sus++; }
    if (!ok) g.stars += 2; for (const [v, t] of Object.entries(S.ballots)) if (t === P.who && v !== P.who && S.players[v]) S.players[v].stars++;
    burn(S, isKid(g) === ok ? -6 : 6); S.fuse = Math.round(S.fuse * 10) / 10;
    return setPhase(S, now, 'esito', { t: 'processo', who: P.who, one, ok, sh: !!sh, fall, pen: fall ? T(fresh(S, 'pen', PENANCE), { x: pick(S, S.ents) }) : null });
  }
  const act = actives(S), h = act.filter(p => S.touch[p.id]); act.forEach(p => { if (!S.touch[p.id]) p.stars++; }); burn(S, h.length ? Math.min(9, 3 * h.length) : -8); S.fuse = Math.round(S.fuse * 10) / 10;
  setPhase(S, now, 'esito', { t: 'bottone', hit: h.map(p => p.id) });
}
function next(S, now) { if (S.boom || S.round >= S.rounds) finale(S, now); else nextRound(S, now); }
function finale(S, now) {
  const ps = present(S), kw = !!S.boom; ps.forEach(p => { if (isKid(p) === kw) p.stars += 3; p.won = secretDone(S, p); p.secTxt = secretText(S, p.secret); if (p.won) p.stars += traitor(p.secret) ? 5 : 3; });
  const spy = ps.find(p => traitor(p.secret) && p.won), pn = spy?.name;
  const sub = spy ? `${pn} ha tradito gli altri. Dall'inizio.|${pn} betrayed the others. All along.` : kw ? 'La casa non c\'è più. Ne è valsa la pena.|The house is gone. Worth it.' : S.fuse < 18 ? 'Per un pelo. Le tende fumano ancora.|By a hair. The curtains are still smoking.' : 'Tutto a posto. Dal tappeto si sente respirare.|All good. The rug is breathing.';
  setPhase(S, now, 'finale', { boom: kw, fin: [kw ? '💥' : '🍰', both(two(kw ? 'BOTTO! Vincono i bambini|BANG! The kids win' : 'Si arriva al dolce! Vincono gli adulti|Dessert is served! The adults win')), both(two(sub))] }, 0);
}

/* ---------- comandi dai telefoni ---------- */
const str = (s, n) => clean(s).slice(0, n);
export function act(S, a, now) {
  const P = S.phase, p = S.players[a.p]; S.dirty = true;
  if (a.t === 'join') {
    const name = str(a.name, 14) || 'Ospite', role = ROLES.includes(a.role) ? a.role : 'adulto';
    if (p) { p.gone = false; p.off = false; p.name = name; if (P.n === 'lobby') p.role = role; return; }
    if (Object.keys(S.players).length >= 16) return;
    let nn = name, i = 2; while (Object.values(S.players).some(q => q.name.toLowerCase() === nn.toLowerCase())) nn = name.slice(0, 12) + ' ' + i++;
    const q = S.players[a.p] = { id: a.p, name: nn, role, av: (v => { const used = Object.values(S.players).map(q => q.av); return v && !used.includes(v) ? v : AVS.find(x => !used.includes(x)) || '🎅'; })(str(a.av, 8)), stars: 0, sus: 0, acc: 0, stat: {}, cards: [], ord: Object.keys(S.players).length };
    if (P.n !== 'lobby' && P.n !== 'finale') { setup(S, q); q.secret = { t: 'pulito' }; if (!isKid(q) || S.round) cast(S, q); if (S.round) deal(S, q); }
    return;
  }
  if (!p) return;
  const boss = a.p === S.host || a.p === S.owner, lob = P.n === 'lobby', key = P.n + (P.i ?? '') + S.round;
  switch (a.t) {
    case 'leave': p.gone = true; break;
    case 'kick': if (boss && S.players[a.who] && a.who !== a.p) S.players[a.who].gone = true; break;
    case 'role': if (lob && ROLES.includes(a.role)) p.role = a.role; break;
    case 'place': if (lob && (PLACES[a.v] || (a.v === 'mio' && S.custom))) S.place = a.v; break;
    case 'custom': if (lob && Array.isArray(a.r)) {
      const en = a.lang === 'en', r = {}; ROOMS.forEach((k, i) => { const n = makeName(str(a.r[i], 26), 'stanza', a.lang), base = PLACES.casa.r[k], em = ['🍳', '🍽️', '🛋️', '🛁', '❄️', '🧥'][i]; r[k] = n ? { n: nm(n), in: en ? 'in «' + n.en.replace(/^the /, '') + '»' : n.pl ? 'tra ' + nm(n) : T(['vicino {x.a}', '-'], { x: n }).it.replace('V', 'v'), e: em, en: n.en, enIn: 'near ' + n.en } : base; });
      S.custom = { t: str(a.name, 30) || (en ? 'Our place' : 'Il nostro posto'), r }; S.place = 'mio'; } break;
    case 'extra': if (lob) S.extra[p.id] = { name: str(a.name, 34), kind: a.kind, emoji: PROMPTS[a.kind]?.em.includes(a.emoji) ? a.emoji : '', dis: str(a.dis, 34), lang: a.lang === 'en' ? 'en' : 'it' }; break;
    case 'rounds': if (boss && lob && LENGTHS.includes(a.v)) S.rounds = a.v; break;
    case 'start': if (boss && lob && actives(S).length >= 2) start(S, now); break;
    case 'mood': if (P.n === 'inventa' && isKid(p) && !p.per) cast(S, p, a.v); break;
    case 'move': if (P.n === 'mosse' && !S.moves[p.id]?.v) { const c = p.cards.find(c => c.i === a.i); if (c) S.moves[p.id] = { ...S.moves[p.id], v: c.k, c }; } break;
    case 'photo': addItem(S, p, a); break;
    case 'item': playItem(S, p, a); break;
    case 'musica': if (a.off !== undefined) { if (boss) S.noMus = !!a.off; } else if (!(now - S.mus?.at < 2500)) { let k = Math.round(+a.k) || 0; if (k > 6) k = -4; if (k < -4) k = 6; S.mus = { k, d: a.d ? 1 : 0, pk: S.mus?.k || 0, pd: S.mus?.d || 0, at: now }; } break;
    case 'ready': if (a.ph === key) S.ready[p.id] = 1; break;
    case 'vote': if (P.n === 'processo' && S.players[a.v] && a.v !== p.id) S.ballots[p.id] = a.v; break;
    case 'touch': if (P.n === 'bottone') S.touch[p.id] = 1; break;
    case 'pause': if (P.end && !S.pause) S.pause = { by: p.name, left: P.end - now, at: now }; break;
    case 'resume': if (S.pause) { const dt = now - S.pause.at; P.at += dt; P.end = now + S.pause.left; S.pause = null; } break;
    case 'next': if (boss && !lob && P.n !== 'finale' && !S.pause && a.ph === key) advance(S, now); break;
    case 'again': if (boss && P.n === 'finale') { const keep = {}; for (const k of ['players', 'code', 'seed', 'rev', 'epoch', 'host', 'owner', 'noMus', 'used', 'game', 'rounds', 'place', 'custom', 'extra', 'eid', 'noItems']) keep[k] = S[k]; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, newState(keep.seed, keep.code), keep); Object.keys(S.used).forEach(k => { if (k[0] === 'r') delete S.used[k]; }); for (const q of Object.values(S.players)) { Object.assign(q, { stars: 0, sus: 0, acc: 0, cards: [], secret: null, won: false }); resetItems(q); if (q.gone) delete S.players[q.id]; } S.dirty = true; } break;
  }
}
function advance(S, now) {
  const P = S.phase;
  ({ inventa: () => { present(S).forEach(p => { if (!p.per) cast(S, p); }); nextRound(S, now); }, evento: () => setPhase(S, now, 'mosse'), mosse: () => resolve(S, now), conto: () => startStep(S, now, 0), fermo: () => (S.boom ? setPhase(S, now, 'botto') : startTable(S, now)), passo: () => startStep(S, now, P.i + 1), botto: () => finale(S, now), processo: () => endTable(S, now), bottone_pre: () => { S.touch = {}; setPhase(S, now, 'bottone'); }, bottone: () => endTable(S, now), esito: () => next(S, now) }[P.n] || (() => {}))();
  S.dirty = true;
}
// Chi stiamo aspettando: serve anche all'interfaccia
export function waiting(S) {
  const a = actives(S);
  switch (S.phase.n) { case 'inventa': case 'evento': case 'esito': return a.filter(p => !S.ready[p.id]); case 'mosse': return a.filter(p => !S.moves[p.id]?.v); case 'processo': return a.filter(p => !S.ballots[p.id]); default: return null; }
}
const MIN = { evento: 2, esito: 5, processo: 6, mosse: 2 };
export function tick(S, now) {
  const P = S.phase; if (S.pause || P.n === 'lobby' || P.n === 'finale' || !actives(S).length) return;
  if (P.end && now >= P.end) return advance(S, now);
  const w = waiting(S); if (w && !w.length && now - P.at > (MIN[P.n] || 1) * 1000) advance(S, now);
}
export const phaseKey = S => S.phase.n + (S.phase.i ?? '') + S.round;
