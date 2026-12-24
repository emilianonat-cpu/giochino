// Prova da soli: stesso motore della partita vera, ma gli altri giocatori sono simulati su questo telefono. Niente rete.
import { act, tick, newState, phaseKey, waiting, usable, visible } from './engine.js?v=5';
import { ROOMS, FIXES } from './content.js?v=5';
const pk = a => a[Math.floor(Math.random() * a.length)];
const CAST = [['p-leo', 'Leo', 'bambino', '🐻'], ['p-zia', 'Zia Pina', 'adulto', '👑'], ['p-mia', 'Mia', 'bambino', '🦄'], ['p-ugo', 'Ugo', 'adulto', '🧀']];

export class Solo {
  constructor({ pid, name, role, av, onChange }) {
    Object.assign(this, { solo: true, code: 'PROVA', onChange, off: 0, pend: new Map(), born: Date.now(), hosting: true, last: {}, plan: {} });
    const S = this.S = newState(crypto.getRandomValues(new Uint32Array(1))[0], 'PROVA'), now = Date.now(); S.host = S.owner = pid; S.rounds = 3;
    act(S, { t: 'join', p: pid, name, role, av }, now);
    const twin = CAST.find(c => c[2] !== role), rest = CAST.filter(c => c !== twin); this.seats = { [role]: pid, [twin[2]]: twin[0] }; this.pid = pid;
    for (const [p, n, r, a] of [twin, ...rest]) act(S, { t: 'join', p, name: n, role: r, av: a }, now);
    act(S, { t: 'start', p: pid }, now); this.timer = setInterval(() => this.beat(), 250);
  }
  now() { return Date.now(); } online() { return 1; } proven() { return 1; } send() {} hello() {} restore() { return false; }
  stop() { clearInterval(this.timer); this.dead = true; }
  do(a) { if (this.dead) return; a.p = this.pid; act(this.S, a, Date.now()); this.S.rev++; this.beat(); this.onChange(); }
  see(role) { this.pid = this.seats[role]; return this.pid; }
  beat() {
    if (this.dead) return; const S = this.S, now = Date.now(), P = S.phase, key = phaseKey(S) + S.game; let ch = false;
    if (P.n === 'lobby') { act(S, { t: 'start', p: S.owner }, now); ch = true; }
    if (S.pause || P.n === 'finale') { if (ch) this.onChange(); return; }
    if (key !== this.key) { this.key = key; this.plan = {}; for (const id in S.players) this.plan[id] = now + 1200 + Math.random() * 3800; if (P.n === 'montaggio') P.end = now + 6000; }
    for (const id in S.players) if (id !== this.pid && this.plan[id] < now) { this.plan[id] = now + 1500; this.bot(S, S.players[id], now); ch = true; }
    // Chi prova deve poter leggere con calma: il tempo aspetta sempre lui
    if (!['montaggio', 'bottone_pre', 'bottone'].includes(P.n) && P === S.phase && P.end - now < 15000) P.end = now + 15000;
    S.dirty = false; const mine = P.n === 'passo' ? !S.ready[this.pid] : waiting(S)?.some(p => p.id === this.pid); if (!mine) tick(S, now); ch ||= S.dirty; delete S.dirty;
    if (ch) { S.rev++; this.onChange(); }
  }
  bot(S, p, now) {
    const P = S.phase, k = p.role === 'bambino', A = a => act(S, { ...a, p: p.id }, now), ids = Object.keys(S.players).filter(i => i !== p.id);
    if (P.n === 'inventa') { if (!S.inv[p.id]?.done) A({ t: 'invent', name: '', dis: '', trait: '' }); }
    else if (P.n === 'mosse') {
      if (S.moves[p.id]?.v) return; const M = S.mission, xs = usable(S), sus = visible(S).filter(e => S.suspects.includes(e.id)), smart = p.cards.includes(M.power) && Math.random() < .7;
      if (!p.chaos.used && Math.random() < .22) A({ t: 'chaos', r: pk(ROOMS) });
      if (k || Math.random() < .2) A({ t: 'move', v: smart ? M.power : pk(p.cards), e: smart ? M.q.e : pk(xs).id, r: (smart && M.q.r) || pk(ROOMS) });
      else A({ t: 'move', v: pk(Object.keys(FIXES).filter(f => FIXES[f].c <= p.paz)), e: pk(sus.length && Math.random() < .7 ? sus : visible(S)).id, r: pk(ROOMS), p2: pk(ids) });
      if (!S.moves[p.id]?.v) A({ t: 'move', v: pk(p.cards), e: pk(xs).id, r: pk(ROOMS) });
    } else if (P.n === 'processo') { if (!S.ballots[p.id]) A({ t: 'vote', v: Math.random() < .4 && P.who[0] !== p.id ? P.who[0] : pk(ids) }); }
    else if (P.n === 'versioni') { if (!S.ballots[p.id] && now - P.at > ([P.A, P.B].includes(this.pid) ? 14000 : 2000)) A({ t: 'vote', v: pk(['A', 'B']) }); }
    else if (P.n === 'bottone') { if (now - P.at > 4000 && Math.random() < .03) A({ t: 'touch' }); }
    else if (P.n === 'esito' && Math.random() < .12) A({ t: 'claim' });
    if (['evento', 'passo', 'bilancio', 'esito'].includes(P.n)) A({ t: 'ready', ph: P.n + (P.i ?? '') + S.round });
  }
}
