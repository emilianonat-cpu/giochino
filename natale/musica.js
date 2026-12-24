// Orchestra di telefoni: ogni telefono suona una parte diversa della stessa musichetta, sullo stesso orologio. Il dito prende il controllo dello strumento.
import { SONGS, PARTS, INST, IDS, part, tune, ladder, hz, bus, playNote } from './suoni.js?v=9';
export const canPlay = S => !!S && !S.noMus && !S.pause && !!SONGS[S.phase.n];
// Posizione nella canzone: dipende solo dallo stato condiviso, quindi è uguale su tutti i telefoni
export function songAt(S) { const g = SONGS[S.phase.n], q = 60000 / g.bpm; return { ...g, q, t0: S.phase.at ? S.phase.at + 900 : 0, len: g.s.length }; }
export function barAt(G, i) { return G.s[((i % G.len) + G.len) % G.len]; }
export function keyAt(S, G, t) { const m = S.mus; if (!m) return { k: 0, d: 0 }; const B = G.q * 4, from = G.t0 + Math.ceil((m.at + 350 - G.t0) / B) * B; return t >= from - 1 ? { k: m.k, d: m.d } : { k: m.pk, d: m.pd }; }
// Chi suona cosa: le parti si distribuiscono tra i presenti, così melodia e basso ci sono sempre
export function myParts(S, id) { const l = Object.values(S.players).filter(p => !p.gone && !p.off).sort((a, b) => a.ord - b.ord).map(p => p.id), i = l.indexOf(id), n = l.length; return i < 0 ? { i: 0, parts: [] } : { i, parts: n >= PARTS.length ? [PARTS[i % PARTS.length]] : PARTS.filter((_, j) => j % n === i) }; }
// Note della parte tra due istanti dell'orologio comune
export function notes(S, G, parts, a, b) { const B = G.q * 4, out = []; for (let i = Math.max(S.phase.at ? 0 : -Infinity, Math.floor((a - G.t0) / B)); G.t0 + i * B < b; i++) for (const [j, p] of parts.entries()) for (const e of part(p, barAt(G, i))) { const t = G.t0 + i * B + e.b * G.q; if (t >= a && t < b) { const K = keyAt(S, G, t); out.push({ ...e, t, extra: j > 0, m: e.drum ? 0 : tune(e.m, K.k, K.d) }); } } return out.sort((x, y) => x.t - y.t); }

// Orologio comune: domanda e risposta con il telefono arbitro, si tiene lo scambio più veloce degli ultimi
export class Clock {
  constructor(id) { this.id = id; this.off = null; this.s = []; this.next = 0; this.n = 0; }
  now() { return Date.now() + (this.off ?? this.net?.off ?? 0); }
  tick(net) {
    if (net !== this.net) { this.net = net; this.off = null; this.s = []; this.n = 0; this.next = 0; this.host = ''; net.onTime = m => this.on(m); }
    if (!net.S) return; if (net.S.host !== this.host) { this.host = net.S.host; this.s = []; this.n = 0; this.next = 0; }
    if (net.hosting) { this.off ??= net.off; return; }
    if (Date.now() >= this.next && net.key) { this.n++; this.next = Date.now() + (this.n < 9 ? 350 : 6000); net.send({ k: 'T', p: this.id, c: Date.now() }); }
  }
  on(m) {
    const t = Date.now(), n = this.net;
    if (!m.to) { if (n.hosting) { const r = this.now(); n.send({ k: 'T', p: this.id, to: m.p, c: m.c, r, s: this.now() }); } return; }
    if (m.to !== this.id || n.hosting || m.p !== n.S?.host) return;
    const rtt = t - m.c - (m.s - m.r); if (rtt < 0 || rtt > 3000) return;
    this.s.push({ rtt, off: ((m.r - m.c) + (m.s - t)) / 2 }); this.s = this.s.slice(-12);
    const best = this.s.reduce((a, b) => (b.rtt < a.rtt ? b : a)); this.off = best.off; this.rtt = best.rtt;
  }
}

const CSS = `.mu-bar{position:sticky;z-index:6;max-width:560px;margin:0 auto;padding:0 12px 6px;display:flex;justify-content:flex-end;gap:8px;pointer-events:none}
.mu button{font:400 18px/1 var(--dis,system-ui);color:var(--ink,#1f1828);border:3px solid var(--ink,#1f1828);border-radius:16px;background:#fff;min-height:48px;min-width:48px;padding:4px 10px;touch-action:manipulation;cursor:pointer;-webkit-user-select:none;user-select:none}
.mu-bar button{pointer-events:auto;background:var(--senape,#f7b928);box-shadow:0 4px 0 var(--ink,#1f1828);display:flex;align-items:center;gap:8px;font-size:19px}.mu-bar i,.mu-in i{font-style:normal;font-size:28px;line-height:1;display:inline-block}
.mu-pop{animation:mu .16s}@keyframes mu{40%{transform:scale(1.28) rotate(-7deg)}}
.mu-in{position:fixed;left:0;right:0;bottom:0;z-index:14;max-width:560px;margin:0 auto;background:var(--rosso,#d3202f);border:3px solid var(--ink,#1f1828);border-bottom:0;border-radius:26px 26px 0 0;padding:12px 12px calc(12px + env(safe-area-inset-bottom));display:grid;gap:10px}
.mu-row{display:flex;gap:6px;align-items:center;justify-content:space-between}.mu .mu-row>button{flex:1;min-width:0;padding:4px 0}.mu [aria-pressed=true]{background:var(--senape,#f7b928);box-shadow:inset 0 0 0 2px #fff}
.mu-pad{position:relative;height:min(34vh,230px);border:3px solid var(--ink,#1f1828);border-radius:20px;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer;background:linear-gradient(#fff6,#0000 50%,#0003),linear-gradient(90deg,#ff5d5d 0 12.5%,#ff9f43 0 25%,#feca57 0 37.5%,#7bd66f 0 50%,#48c9b0 0 62.5%,#54a0ff 0 75%,#a06cff 0 87.5%,#ff7ac8 0)}
.mu-pad b{position:absolute;left:50%;top:50%;margin:-45px 0 0 -45px;width:90px;height:90px;font:400 76px/90px system-ui;text-align:center;pointer-events:none}
.mu-pad small{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:400 17px var(--dis,system-ui);color:var(--ink,#1f1828);pointer-events:none}
.mu-pad.on small{display:none}.mu [hidden]{display:none!important}
@media(prefers-reduced-motion:reduce){.mu-pop{animation:none}}`;
// Testi del foglio musica nelle due lingue: si scambiano sul posto, senza ricostruire nulla
const DUE = [['Suona!', 'Play!'], ['Suona il tuo strumento', 'Play your instrument'], ['Tieni premuto e scivola', 'Hold and slide'], ['Tieni premuto e scivola per suonare', 'Hold and slide to play'], ['Tonalità più bassa per tutti', 'Lower key for everyone'], ['Tonalità più alta per tutti', 'Higher key for everyone'], ['Umore per tutti', 'Mood for everyone'], ['Il mio telefono suona', 'My phone plays'], ['⏱️ Sei fuori tempo?', '⏱️ Out of sync?'], ['Anticipa', 'Earlier'], ['Ritarda', 'Later'], ['Chiudi', 'Close'], ['Tu', 'You'], ['Tutti', 'All'], ['Voce grossa', 'Deep voice'], ['Voce normale', 'Normal voice'], ['Voce da elio', 'Helium voice'], ['Accendi la musica per tutti', 'Music on for everyone'], ['Spegni la musica per tutti', 'Music off for everyone']];
export function traduci(l) {
  const D = new Map(DUE.map(p => (l === 'en' ? p : [p[1], p[0]])));
  document.querySelectorAll('.mu, .mu *').forEach(n => { const a = D.get(n.getAttribute('aria-label')); if (a) n.setAttribute('aria-label', a); if (n.childNodes.length === 1 && n.firstChild.nodeType === 3) { const t = D.get(n.firstChild.data); if (t) n.firstChild.data = t; } });
}
const mk = (t, a = {}, ...c) => { const n = document.createElement(t); for (const k in a) n.setAttribute(k, a[k]); n.append(...c); return n; };
const rd = k => { try { return localStorage.getItem(k); } catch { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

export function musicUI({ net, me, audio, sound, before }) {
  document.head.append(mk('style', {}, CSS));
  const clock = new Clock(me()); let ac = null, out = null, lat = .04, A = null, done = 0, key = '', open = false, inst = rd('ntn-str'), oct = 0, mine = rd('ntn-zitto') !== '1', trim = +rd('ntn-rit') || 0;
  let fin = null, last = 0, from = 0, air = 0, puff = 0;
  const btnI = mk('i', {}, '🐱'), goT = mk('span', {}, 'Suona!'), go = mk('button', { type: 'button', 'aria-label': 'Suona il tuo strumento' }, btnI, goT), offB = mk('button', { type: 'button' }), bar = mk('div', { class: 'mu mu-bar' }, offB, go);
  const face = mk('b', {}), pad = mk('div', { class: 'mu-pad', role: 'application', 'aria-label': 'Tieni premuto e scivola per suonare' }, face, mk('small', {}, 'Tieni premuto e scivola'));
  const B = (txt, label, fn) => { const b = mk('button', { type: 'button', 'aria-label': label }, txt); b.onclick = fn; return b; };
  const pick = IDS.map(id => B(INST[id][0], id, () => { inst = id; wr('ntn-str', id); from = 0; ui(); }));
  const voc = [['🦍', -12, 'Voce grossa'], ['🙂', 0, 'Voce normale'], ['🎈', 12, 'Voce da elio']].map(([e, o, l]) => { const b = B(e, l, () => { oct = o; ui(); }); b.o = o; return b; });
  const sh = d => { const S = net()?.S; if (S) net().do({ t: 'musica', k: (S.mus?.k || 0) + (d.k || 0), d: d.d ?? (S.mus?.d || 0) }); };
  const dn = B('⬇️', 'Tonalità più bassa per tutti', () => sh({ k: -2 })), up = B('⬆️', 'Tonalità più alta per tutti', () => sh({ k: 2 })), mood = B('😇', 'Umore per tutti', () => sh({ d: net().S.mus?.d ? 0 : 1 }));
  const mute = B('🔈', 'Il mio telefono suona', () => { mine = !mine; wr('ntn-zitto', mine ? '0' : '1'); ui(); });
  const tm = d => () => { trim = Math.max(-300, Math.min(300, trim + d)); wr('ntn-rit', trim); ms.textContent = trim + ' ms'; }, ms = mk('span', {}, trim + ' ms');
  const row = (...c) => mk('div', { class: 'mu-row' }, ...c), sp = t => mk('span', { style: 'font:400 15px var(--dis,system-ui);color:#fff;width:44px;flex:none' }, t);
  const more = mk('details', { style: 'color:#fff' }, mk('summary', {}, '⏱️ Sei fuori tempo?'), row(B('⏪', 'Anticipa', tm(-15)), ms, B('⏩', 'Ritarda', tm(15))));
  const sheet = mk('div', { class: 'mu mu-in' }, row(...pick, B('✕', 'Chiudi', () => { open = false; ui(); })), pad, row(sp('Tu'), ...voc, mute), row(sp('Tutti'), dn, mood, up), more); sheet.hidden = true; bar.hidden = true;
  before ? before.before(bar) : document.body.append(bar); document.body.append(sheet);
  go.onclick = () => { open = true; ui(); }; offB.onclick = () => net()?.do({ t: 'musica', off: !net().S.noMus });
  const pop = () => { for (const n of [btnI, face]) { n.classList.remove('mu-pop'); void n.offsetWidth; n.classList.add('mu-pop'); } };
  const cur = () => (INST[inst] ? inst : IDS[myParts(net().S, me()).i % IDS.length]);
  function ui() {
    const N = net(), S = N?.S, id = me(), p = S?.players[id], can = canPlay(S) && !!p && !p.gone && sound(), boss = p && (id === S.host || id === S.owner);
    bar.hidden = !p || p.gone || !(can || (boss && S.noMus && SONGS[S.phase.n])); bar.style.display = bar.hidden ? 'none' : ''; go.hidden = !can || open; go.style.display = go.hidden ? 'none' : '';
    const show = boss && S.phase.n === 'lobby' || S?.noMus; offB.style.display = show ? '' : 'none'; offB.textContent = S?.noMus ? '🔇' : '🎵'; offB.setAttribute('aria-label', DUE[S?.noMus ? 17 : 18][document.documentElement.lang === 'en' ? 1 : 0]);
    if (!can) { open = false; fin = null; } sheet.hidden = !open; if (!can) return;
    bar.style.bottom = ([...document.querySelectorAll('.of-bar')].reduce((a, n) => a + n.offsetHeight, 0)) + 'px';
    goT.style.display = ['lobby', 'finale'].includes(S.phase.n) ? '' : 'none'; const c = cur(); btnI.textContent = INST[c][0]; face.textContent = puff ? '😮‍💨' : INST[c][0]; pick.forEach((b, i) => b.setAttribute('aria-pressed', IDS[i] === c)); voc.forEach(b => b.setAttribute('aria-pressed', b.o === oct));
    mute.textContent = mine ? '🔈' : '🔇'; mood.textContent = S.mus?.d ? '😈' : '😇';
  }
  // Dal tempo comune (ms) all'istante audio di questo telefono, tolto il ritardo di uscita
  const at = t => (t + A + trim) / 1000 - lat;
  function sync() {
    const L = ac.outputLatency || (ac.baseLatency || 0) + .02; lat += (Math.min(.4, L) - lat) * .1;
    const a = ac.currentTime * 1000 - clock.now(); A = A === null || Math.abs(a - A) > 60 ? a : A + (a - A) * .08;
  }
  function solo(t, S, G) {
    const B4 = G.q * 4, i = Math.floor((t - G.t0) / B4), beat = (t - G.t0 - i * B4) / G.q, K = keyAt(S, G, t), l = ladder(barAt(G, i), beat), step = fin.y > .72 ? 1 : fin.y > .3 ? .5 : .25;
    const f = hz(tune(l[Math.min(7, Math.floor(fin.x * 8))], K.k, K.d) + oct); return { f, step, beat, d: step * G.q / 1000 * .92 };
  }
  function hit(T, n) { playNote(ac, out, Math.max(T, ac.currentTime + .005), { v: 1 }, n.d, n.f, cur(), 1 - fin.y, from); from = n.f; pop(); }
  function loop() {
    const N = net(), S = N?.S; if (N) clock.tick(N); const can = canPlay(S) && S.players[me()] && !S.players[me()].gone && sound() && !document.hidden, c = audio();
    if (c && c !== ac) { ac = c; out = bus(ac, 0); A = null; } if (!ac || ac.state !== 'running') { A = null; done = 0; return; }
    out.gain.setTargetAtTime(can && mine ? .5 : 0, ac.currentTime, .05); if (!can) { done = 0; return; } sync();
    const G = songAt(S), now = clock.now(), k = G.t0 + S.phase.n, end = now + (lat + .2) * 1000 - Math.min(0, trim); if (k !== key) { key = k; done = 0; last = 0; }
    const a = Math.max(done || now, G.t0 || 0, now - 40); if (end > a) { const P = myParts(S, me()); for (const e of notes(S, G, P.parts, a, end)) { if (fin && !e.drum && !e.extra) continue; const T = at(e.t); if (T < ac.currentTime - .02) continue; const id = e.extra ? (e.d > 1 ? 'fantasma' : 'bicchieri') : cur(), m = e.m + (e.extra || e.drum ? 0 : oct); playNote(ac, out, Math.max(T, ac.currentTime), e.extra && !e.drum ? { ...e, v: e.v * .45 } : e, e.d * G.q / 1000 * .92, hz(m), id); if (!e.extra) setTimeout(pop, Math.max(0, e.t - now)); } done = end; }
    if (puff && now > puff) { puff = 0; air = 0; ui(); } if (!fin) { air = Math.max(0, air - 12); return; }
    air += 25; if (air > 10000) { fin = null; puff = now + 2200; pad.classList.remove('on'); ui(); return; }
    const n = solo(Math.max(now, G.t0), S, G), g = n.step * G.q, tt = G.t0 + Math.ceil((Math.max(now, last + g * .55) - G.t0) / g) * g;
    if (tt >= G.t0 && tt - now < lat * 1000 + 45 - Math.min(0, trim)) { last = tt; hit(at(tt), solo(tt + 1, S, G)); }
  }
  const mv = e => { const r = pad.getBoundingClientRect(); fin = { x: Math.max(0, Math.min(.999, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; face.style.left = fin.x * 100 + '%'; face.style.top = fin.y * 100 + '%'; face.style.fontSize = 60 + (1 - fin.y) * 26 + 'px'; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); const S = net()?.S; if (puff || !canPlay(S)) return; try { pad.setPointerCapture(e.pointerId); } catch {} mv(e); pad.classList.add('on'); const c = audio(); if (!c || c.state !== 'running' || !ac || A === null) return; const G = songAt(S), t = clock.now(); if (t < G.t0) return; from = 0; hit(0, solo(t, S, G)); last = t; });
  pad.addEventListener('pointermove', e => { if (fin) mv(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, () => { fin = null; pad.classList.remove('on'); face.style.left = face.style.top = '50%'; });
  pad.addEventListener('contextmenu', e => e.preventDefault());
  setInterval(() => { try { loop(); } catch (e) { console.error(e); } }, 25); setInterval(() => { try { ui(); } catch (e) { console.error(e); } }, 250);
  return { clock, at, get lat() { return lat; }, get ready() { return A !== null; } };
}
