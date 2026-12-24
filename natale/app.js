import { Net, newState, newCode, uid } from './net.js?v=2';
import { waiting, phaseKey, actives, present, visible, usable, roomOf, placeTitle, secretText } from './engine.js?v=2';
import { ROOMS, PLACES, TRAITS, STATES, POWERS, FIXES, EFFECTS, PROMPTS, DISASTERS, LURES } from './content.js?v=2';
import { T, nm, cap } from './grammar.js?v=2';
import { itemsUI } from './camera.js?v=2';

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const q = new URLSearchParams(location.search), local = ['localhost', '127.0.0.1'].includes(location.hostname);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let pid = (local && q.get('pid')) || store.get('ntn-pid'); if (!pid) store.set('ntn-pid', pid = uid(10));
let net = null, L = {}, feedSeen = 0, sound = store.get('ntn-mute') !== '1', tv = false, bopN = 0;
const me = { name: store.get('ntn-name') || '', role: '', av: store.get('ntn-av') || '🎅' };
const AV = ['🎅', '🦌', '⛄', '🧦', '🐧', '🍊', '👑', '🦄', '🐻', '🌶️', '🧀', '🚀'];
const rand = a => a[Math.floor(Math.random() * a.length)];
const BOPS = ['Ecco. Appunto.', 'C\'è scritto NON.', 'Ancora?!', 'Lo dico alla nonna.', 'Va bene, ormai…', 'Vedi? Sai già giocare.', 'Basta, dai.'];

/* --- aggiorna solo ciò che cambia: animazioni e campi di testo non si interrompono --- */
function morph(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i]; if (!o) return a.appendChild(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.dataset?.k || '') !== (o.dataset?.k || '')) return a.replaceChild(n, o);
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    for (const t of [...o.attributes]) if (!n.hasAttribute(t.name) && t.name !== 'open') o.removeAttribute(t.name);
    for (const t of [...n.attributes]) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
    if (o.nodeName !== 'INPUT') morph(o, n);
  });
  for (let i = B.length; i < A.length; i++) A[i].remove();
}
function paint(root, html) { const t = document.createElement(root.nodeName); t.innerHTML = html; morph(root, t); }

/* --- suoni sintetizzati, niente file --- */
let ac; const wakeAudio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
function beep(seq, type = 'triangle', v = .12) { if (!sound || !ac) return; let t = ac.currentTime; for (const [f, d] of seq) { if (f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } t += d * .8; } }
const SND = { evento: () => beep([[659, .16], [784, .16], [988, .3]]), mosse: () => beep([[330, .12], [330, .12], [523, .25]]), passo: () => beep([[196, .1], [294, .18]], 'square', .06), bilancio: () => beep([[523, .12], [659, .12], [784, .12], [1047, .35]]), processo: () => beep([[147, .4], [139, .6]], 'sawtooth', .08), bottone: () => beep([[880, .1], [0, .1], [880, .1]], 'square', .06), finale: () => beep([[523, .15], [523, .1], [523, .1], [659, .2], [784, .2], [1047, .6]]), alarm: () => beep([[880, .15], [440, .15], [880, .15], [440, .3]], 'sawtooth', .16) };
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
let lock; async function stayAwake() { try { if (!document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => net && stayAwake());

function speak(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = .95; speechSynthesis.speak(u); } catch {} }
const say = t => 'speechSynthesis' in window ? `<button class="lnk" data-a="say" data-v="${esc(t)}">🔊 Leggimelo</button>` : '';

/* ---------- ingresso ---------- */
const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
function vHome() {
  return `<div class="hero"><div class="thread"></div><button class="ball ${L.bop ? 'hit' : ''}" data-a="bop" data-k="b${bopN}">${bopN ? BOPS[(bopN - 1) % BOPS.length] : 'Ehi. Mani a posto.'}</button><h1 class="sign">NON<br>TOCCARE<br><b>NIENTE!</b></h1></div>
  <p class="c">I bambini hanno i superpoteri.<br>Gli adulti hanno una scopa.</p><div class="grow"></div>
  ${btn('create', 'Apri la casa', 'red')}
  <form class="row" data-f="code"><input type="text" id="code" aria-label="Codice della stanza" placeholder="Hai un codice?" maxlength="6" autocomplete="off" autocapitalize="characters"><button class="btn alt" style="width:auto">Entra</button></form>`;
}
function vJoin() {
  return `<h2>${L.create ? 'Chi apre la casa?' : 'Entra. Piano.'}</h2>
  <label for="name">Come ti chiamano a tavola?</label><input type="text" id="name" maxlength="14" autocomplete="off" placeholder="Nome (o «Nonna e Leo»)" value="${esc(me.name)}">
  <div class="chips" role="group" aria-label="Scegli una faccia">${AV.map(a => `<button class="chip em" data-a="av" data-v="${a}" aria-pressed="${me.av === a}">${a}</button>`).join('')}</div>
  <h3>Stasera sei…</h3><div class="roles">
  <button class="role b" data-a="role" data-v="bambino" aria-pressed="${me.role === 'bambino'}"><i>🦸</i><b>Bambino</b><span class="sm">Poteri assurdi e missioni eroiche. Vale a ogni età.</span></button>
  <button class="role a" data-a="role" data-v="adulto" aria-pressed="${me.role === 'adulto'}"><i>🧹</i><b>Adulto</b><span class="sm">Qualcuno deve pur rimettere a posto. E mentire.</span></button></div>
  ${L.err ? `<p class="net">${esc(L.err)}</p>` : ''}<div class="grow"></div>${btn('enter', L.create ? 'Apri la casa' : 'Entra', 'red')}
  ${L.create ? '' : '<button class="lnk" data-a="tv">Usa questo schermo come tabellone</button>'}`;
}
const link = () => location.origin + location.pathname + (q.get('b') ? '?b=' + encodeURIComponent(q.get('b')) : '') + '#' + net.code;
let qrC = {}; function qr() { const u = link(); if (!qrC[u]) { const c = qrcode(0, 'M'); c.addData(u); c.make(); qrC[u] = c.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } return `<div class="qr" role="img" aria-label="QR code per entrare nella stanza">${qrC[u]}</div>`; }

function vLobby(S, p) {
  const boss = isBoss(S), ps = present(S), li = r => ps.filter(x => x.role === r).map(x => `<li>${x.av} ${esc(x.name)}${x.off ? ' 💤' : ''}</li>`).join('') || '<li class="mut">nessuno…</li>', v = {}; Object.values(S.votes).forEach(k => v[k] = (v[k] || 0) + 1);
  const k = ps.filter(x => x.role === 'bambino').length;
  return `<h2 class="c">Inquadrate e sedetevi</h2>${qr()}<div class="code" aria-label="Codice stanza">${net.code}</div>${tv ? '' : btn('share', 'Manda il link', 'alt')}
  <div class="guests"><div class="gb"><h3>🦸 Bambini</h3><ul>${li('bambino')}</ul></div><div class="ga"><h3>🧹 Adulti</h3><ul>${li('adulto')}</ul></div></div>
  ${tv ? '' : `<button class="lnk" data-a="flip">Passa ${p.role === 'bambino' ? 'dalla parte degli adulti' : 'dalla parte dei bambini'}</button>`}
  <h3>Dove siamo? Votate.</h3><div class="chips">${Object.entries(PLACES).map(([id, o]) => `<button class="chip" data-a="place" data-v="${id}" aria-pressed="${p && S.votes[p.id] === id}">${o.e} ${o.t}${v[id] ? ' · ' + v[id] : ''}</button>`).join('')}</div>
  <form class="row" data-f="place"><input type="text" id="place" aria-label="Nome inventato del posto" maxlength="30" autocomplete="off" placeholder="Oppure date voi un nome alla casa"><button class="btn alt" style="width:auto">Ok</button></form>${S.placeName ? `<p class="c">Stasera siamo a: <b>${esc(S.placeName)}</b></p>` : ''}
  ${boss ? `<div class="row wrap"><span>Durata</span>${[[3, 'Antipasto, 10 min'], [5, 'Cena, 20 min'], [7, 'Cenone, 30 min']].map(([n, t]) => `<button class="chip" data-a="rounds" data-v="${n}" aria-pressed="${S.rounds === n}">${t}</button>`).join('')}</div>
  ${boss ? `<button class="chip" data-a="oggetti" aria-pressed="${!S.noItems}">📷 Oggetti con poteri: ${S.noItems ? 'no' : 'sì'}</button>` : ''}
  ${ps.length < 2 ? '<p class="wait">Serve almeno un\'altra persona. Meglio se siete da 3 in su.</p>' : (!k || k === ps.length) ? `<p class="wait">Funziona meglio con almeno un ${k ? 'adulto' : 'bambino'}. Qualcuno si sacrifica?</p>` : ''}${btn('start', 'Siamo tutti. Via!', 'red', ps.length < 2 ? 'disabled' : '')}` : `<p class="wait">Quando ci siete tutti, ${esc(S.players[S.owner]?.name || 'chi ha aperto la casa')} fa partire la serata.</p>`}`;
}

/* ---------- pezzi comuni ---------- */
const isBoss = S => pid === S.host || pid === S.owner;
const names = (S, ids) => ids.map(i => S.players[i]).filter(Boolean).map(p => esc(p.name)).join(' e ');
const kid = p => p?.role === 'bambino';
const stTxt = (e, k) => Object.keys(e.st).map(s => T(STATES[s][k ? 1 : 2], { x: e })).join(', ');
function house(S) {
  const k = document.body.classList.contains('bambino');
  return `<div class="house"><div class="roof">${esc(placeTitle(S))}</div><div class="rooms">${ROOMS.map(r => { const R = roomOf(S, r); return `<button class="room" data-a="room" data-v="${r}"><span class="toks">${S.ents.filter(e => e.room === r && !e.hid).map(e => `<span class="tok ${Object.keys(e.st).join(' ')}" data-k="${e.id}">${e.emoji}<u>${Object.keys(e.st).filter(s => !['gigante', 'rotto', 'mangiato'].includes(s)).slice(0, 2).map(s => STATES[s][0]).join('')}</u></span>`).join('')}</span>${R.e} ${cap(R.n)}</button>`; }).join('')}</div></div>`;
}
function top(S) {
  const P = S.phase;
  return `<header class="top"><div class="meters"${S.dark === S.round ? ' hidden' : ''}><div>❤️ Meraviglia<span class="met wow"><i style="width:${S.wow}%"></i></span></div><div>🧾 Decoro<span class="met dec"><i style="width:${S.dec}%"></i></span></div></div><button class="menu" data-a="menu" aria-label="Menu">☰</button><div class="time" aria-hidden="true">${P.end ? '<i id="tbar"></i>' : ''}</div></header>${net.online() ? '' : '<p class="net">Linea caduta. Riprovo da solo, non toccare niente.</p>'}`;
}
const waitTxt = S => { const w = waiting(S); return w?.length ? `Manca${w.length > 1 ? 'no' : ''}: ${w.slice(0, 4).map(p => esc(p.name)).join(', ')}${w.length > 4 ? '…' : ''}` : ''; };
const foot = (S, t = 'Fatto') => `<div class="grow"></div>${S.ready?.[pid] ? `<p class="wait">${waitTxt(S) || 'Si parte…'}</p>` : btn('ready', t)}${skip(S)}`;
const skip = S => isBoss(S) ? '<button class="lnk" data-a="next">Vai avanti per tutti</button>' : '';
const secret = (S, p) => p.secret ? `<button class="secret ${L.peek ? 'on' : ''}" data-hold="1"><b>🤐 Il tuo obiettivo segreto</b><span>${esc(secretText(S, p.secret))}</span><small>Tieni premuto per leggere. Copriti.</small></button>` : '';
const claim = (S, p) => p.table && (p.stat.sfide || 0) < 6 ? `<div class="table"><b>🎭 Missione a tavola</b><p>${esc(p.table)}.</p><button class="lnk" data-a="claim">Ce l'ho fatta! (+1 ⭐)</button></div>` : '';
const voice = (p, t, x = '', c = '') => `<div class="card ${kid(p) ? 'kid' : 'adu'} ${c}">${x ? `<span class="tag">${x}</span>` : ''}${esc(t)}</div>`;

/* ---------- fasi ---------- */
function vInvent(S, p) {
  const i = S.inv[pid]; if (!i || i.done) return `<h2>Fatto. Nessuno saprà che è colpa tua.</h2>${voice(p, kid(p) ? 'La tua invenzione si è nascosta nella casa. Shhh!' : 'La sua segnalazione è stata protocollata. Non riceverà risposta.')}<p class="wait">${waitTxt(S)}</p>${skip(S)}`;
  const Q = PROMPTS[i.slot]; L.inv ||= { emoji: Q.em[0], trait: '', fx: '' };
  return `<h2>Inventate la serata</h2><form class="col" data-f="invent"><label for="iname">${Q.q}</label><div class="row"><input type="text" id="iname" maxlength="34" autocomplete="off" placeholder="${Q.ph}"><button type="button" class="chip em" data-a="dice" data-v="iname" aria-label="Suggerimento a caso">🎲</button></div>
  <div class="chips" role="group" aria-label="Che faccia ha">${Q.em.map(e => `<button type="button" class="chip em" data-a="iem" data-v="${e}" aria-pressed="${L.inv.emoji === e}">${e}</button>`).join('')}</div>
  <label>Che carattere ha?</label><div class="chips">${Object.entries(TRAITS).filter(([, t]) => t[2].includes(i.slot)).map(([k, t]) => `<button type="button" class="chip" data-a="itr" data-v="${k}" aria-pressed="${L.inv.trait === k}">${t[0]} ${t[1]}</button>`).join('')}</div>
  <h3>E il tuo disastro personale</h3><label for="idis">Lo potrai scatenare una volta sola.</label><div class="row"><input type="text" id="idis" maxlength="34" autocomplete="off" placeholder="la pioggia di brodo"><button type="button" class="chip em" data-a="dice" data-v="idis" aria-label="Disastro a caso">🎲</button></div>
  <div class="chips">${Object.entries(EFFECTS).map(([k, e]) => `<button type="button" class="chip" data-a="ifx" data-v="${k}" aria-pressed="${L.inv.fx === k}">${e[0]} ${e[1]}</button>`).join('')}</div>
  <button class="btn red">Nascondilo nella casa</button></form>${skip(S)}`;
}
function vEvento(S, p) {
  const P = S.phase, k = kid(p), rd = P.readers.includes(pid), t = k ? P.k : P.a;
  return `<h2>Turno ${S.round} di ${S.rounds}</h2>${rd ? '<div class="read">📣 Leggi ad alta voce!</div>' : P.readers.length ? `<p class="cause">Ascolta ${names(S, P.readers)}: non dicono la stessa cosa.</p>` : ''}
  ${P.back.map(b => voice(p, k ? b.k : b.a, '🧹 ' + esc(b.h))).join('')}${voice(p, t, P.e + (k ? ' Sta succedendo!' : ' Verbale n. ' + S.round))}
  ${voice(p, k ? S.mission.k : S.mission.a, k ? S.mission.icon + ' Missione eroica (solo per bambini)' : '⚠️ Allerta riservata agli adulti', 'miss')}
  ${k ? say(t + ' ' + S.mission.k) : secret(S, p)}${foot(S, k ? 'Pronti!' : 'Preso atto')}`;
}
function vMosse(S, p) {
  const m = S.moves[pid] || {}, k = kid(p), ch = p.chaos;
  if (L.sel === 'chaos') return `<h2>Dove arriva ${esc(nm(ch))}?</h2>${rooms(S, 'chaosgo')}<button class="lnk" data-a="back">Ci ripenso</button>`;
  const chaos = !ch.used && !m.chaos ? `<button class="chaosb" data-a="sel" data-v="chaos"><i>${EFFECTS[ch.fx][0]}</i><span><b>Scatena ${esc(nm(ch))}</b>Oltre alla mossa. Una volta sola in tutta la serata.</span></button>` : m.chaos ? `<p class="wait">${EFFECTS[ch.fx][0]} ${esc(cap(nm(ch)))}: sta arrivando. Fischietta.</p>` : '';
  if (m.v) return `<h2>${k ? 'Potere lanciato! Ora faccia da angioletto.' : 'Mossa fatta. Ora sia naturale.'}</h2>${voice(p, k ? 'Prova a scoprire cosa hanno fatto gli adulti. Non dire la verità subito!' : (S.mission.rel === 'contro' ? 'Interroghi un bambino. Uno a caso. Quello che sorride.' : 'Forse i bambini vogliono la stessa cosa. Forse no. Chieda.'))}${chaos}${claim(S, p)}<p class="wait">${waitTxt(S)}</p>${house(S)}${skip(S)}`;
  if (L.sel) {
    const D = POWERS[L.sel] || FIXES[L.sel], title = POWERS[L.sel] ? (k ? D.k : D.a) : D.t;
    if (D.player) return `<h2>${D.e} A chi dai la colpa?</h2><div class="tgts">${present(S).filter(x => x.id !== pid).map(x => `<button class="tgt" data-a="goP" data-v="${x.id}"><i>${x.av}</i>${esc(x.name)}</button>`).join('')}</div><button class="lnk" data-a="back">Cambio idea</button>`;
    if (L.ent) return `<h2>${D.e} Dove?</h2>${rooms(S, 'goR', S.ents.find(e => e.id === L.ent)?.room)}<button class="lnk" data-a="back">Cambio idea</button>`;
    const list = POWERS[L.sel] ? usable(S) : visible(S).sort((a, b) => Object.keys(b.st).length - Object.keys(a.st).length);
    return `<h2>${D.e} ${title}… cosa?</h2>${k ? `<p>${esc(S.mission.k)}</p>` : ''}<div class="tgts">${list.map(e => `<button class="tgt" data-a="goE" data-v="${e.id}"><i>${e.emoji}</i>${esc(cap(nm(e)))}<small>${esc(stTxt(e, k) || roomOf(S, e.room).in)}</small></button>`).join('')}</div><button class="lnk" data-a="back">Cambio idea</button>`;
  }
  if (k) return `${voice(p, S.mission.k, S.mission.icon + ' La missione', 'miss')}${p.cards.includes(S.mission.power) ? '' : '<p class="cause">Il potere giusto ce l\'ha un altro bambino. Mettetevi d\'accordo sottovoce!</p>'}<h2>Scegli un potere</h2><div class="pow">${p.cards.map(c => `<button class="power" data-a="sel" data-v="${c}"><i>${POWERS[c].e}</i>${POWERS[c].k}</button>`).join('')}</div>${chaos}${skip(S)}`;
  return `${voice(p, S.mission.a, '⚠️ Allerta', 'miss')}<h2>Una mossa. Pazienza: ${'🫖'.repeat(p.paz) || 'finita'}</h2><div class="col" style="gap:8px">${Object.entries(FIXES).map(([id, f]) => `<button class="fix" data-a="sel" data-v="${id}" ${f.c > p.paz ? 'disabled' : ''}><i>${f.e}</i><span><b>${f.t}</b><small>${f.d}</small></span><em>${f.c > 0 ? '−' + f.c : '+' + -f.c} 🫖</em></button>`).join('')}
  ${p.cards.map(c => `<button class="fix sly" data-a="sel" data-v="${c}"><i>${POWERS[c].e}</i><span><b>Di nascosto: ${POWERS[c].a.toLowerCase()}</b><small>Un potere da bambini. Daranno la colpa a loro.</small></span><em>0 🫖</em></button>`).join('')}</div>${secret(S, p)}${chaos}${skip(S)}`;
}
const rooms = (S, a, no) => `<div class="tgts">${ROOMS.filter(r => r !== no).map(r => { const R = roomOf(S, r), es = visible(S).filter(e => e.room === r); return `<button class="tgt" data-a="${a}" data-v="${r}"><i>${R.e}</i>${esc(cap(R.n))}<small>${es.map(e => e.emoji).join(' ') || 'vuoto'}</small></button>`; }).join('')}</div>`;
const vMontaggio = S => `<h2 class="c">Nel frattempo, qualcuno…</h2><div class="list">${S.phase.list.map((l, i) => `<div style="animation-delay:${i * 1.1}s"><i>${l.i}</i>${esc(l.h)}</div>`).join('')}</div><p class="wait">Guardatevi in faccia. Tutti.</p>${skip(S)}`;
function vPasso(S, p) {
  const s = S.steps[S.phase.i], k = kid(p), rd = s.rd.includes(pid), t = k ? s.k : s.a, first = s.rd[0] === pid;
  return `<div class="col" data-k="p${S.phase.i}">${s.cause ? `<p class="cause">⛓️ Tutto perché: ${esc(s.cause)}</p>` : ''}<div class="big pop">${s.i}</div><h2 class="c">${esc(s.h)}</h2>
  ${rd ? `<div class="read">📣 ${s.rd.length > 1 ? (first ? 'Leggi per primo, ad alta voce!' : `Prima ${names(S, [s.rd[0]])}, poi leggi la tua versione!`) : 'Leggi ad alta voce!'}</div>${voice(p, t)}${k ? say(t) : ''}` : `<p class="ears">👂 Ascolta<br>${names(S, s.rd) || 'il silenzio'}</p><details><summary>Non si sente niente</summary>${voice(p, t)}</details>`}${house(S)}</div>
  <div class="grow"></div>${rd && !S.ready[pid] ? btn('ready', 'Letto!') : `<p class="wait">${waitTxt(S)}</p>`}${skip(S)}`;
}
function vBilancio(S, p) {
  const R = S.result, d = (a, b) => (b - a >= 0 ? '+' : '') + Math.round(b - a);
  return `<h2>${R.rel === 'insieme' ? (R.kidsWin ? 'Sorpresa: volevate la stessa cosa!' : 'Volevate la stessa cosa. E niente.') : R.kidsWin ? 'I bambini ce l\'hanno fatta!' : 'Gli adulti hanno tenuto duro.'}</h2>
  <div class="card kid"><span class="tag">Missione dei bambini</span>${esc(S.mission.k)}<br><span class="stamp ${R.kidsWin ? 'ok' : ''}">${R.kidsWin ? 'EROI! +2 ⭐' : 'Mancata'}</span></div>
  <div class="card adu"><span class="tag">Allerta degli adulti</span>${esc(S.mission.a)}<br><br><span class="stamp ${R.adWin ? 'ok' : ''}">${R.adWin ? 'Gestita +2 ⭐' : 'Sfuggita di mano'}</span></div>
  ${R.crash ? '<p class="net">Decoro finito. È passato il vicino: gli adulti ricevono pazienza d\'emergenza.</p>' : ''}<p class="c">❤️ Meraviglia ${d(R.before.wow, R.after.wow)} · 🧾 Decoro ${d(R.before.dec, R.after.dec)}</p>${house(S)}${foot(S, 'Avanti')}`;
}
function vProcesso(S, p) {
  const P = S.phase, me = P.who.includes(pid), v = S.ballots[pid];
  return `<h2>${esc(P.q)}</h2>${me ? voice(p, `La colpa è tua. Nega tutto. Se serve una scusa: «${P.alibi}»`, '🤫 Solo per te') : ''}
  <div class="card adu"><span class="tag">Indizi (uno può essere falso)</span>${P.clues.map(c => `<p>• ${esc(c)}</p>`).join('') || 'Nessuno. Andate a sensazione.'}</div><p class="c">Discutete ad alta voce, poi accusate.</p>
  <div class="tgts">${present(S).filter(x => x.id !== pid).map(x => `<button class="tgt" data-a="vote" data-v="${x.id}" aria-pressed="${v === x.id}"><i>${x.av}</i>${esc(x.name)}<small>${x.sus ? '🚨'.repeat(Math.min(5, x.sus)) : 'incensurato'}</small></button>`).join('')}</div><p class="wait">${v ? waitTxt(S) : ''}</p>${skip(S)}`;
}
function vVersioni(S, p) {
  const P = S.phase, k = P.A === pid ? 'A' : P.B === pid ? 'B' : 0, v = S.ballots[pid], duo = actives(S).length < 3;
  const vote = `<div class="tgts">${['A', 'B'].map(x => `<button class="tgt" data-a="vote" data-v="${x}" aria-pressed="${v === x}"><i>${S.players[P[x]]?.av}</i>La versione di ${esc(S.players[P[x]]?.name)}</button>`).join('')}</div>`;
  return `<h2>${esc(P.h)}: com'è andata davvero?</h2>${k ? `<div class="read">🎙️ Racconta la TUA versione, in 20 secondi</div>${voice(p, kid(p) ? P.k : P.a, 'Il tuo punto di partenza. Esagera pure.')}<div class="table"><b>Infilaci queste parole:</b><p style="font:400 23px/1.2 var(--dis)">${P['w' + k].map(esc).join('<br>')}</p></div>${duo ? `<p>E poi decidete insieme chi mente meglio.</p>${vote}` : ''}` : `<p class="ears">👂 Prima ${names(S, [P.A])},<br>poi ${names(S, [P.B])}</p><p class="c">Votate quale versione diventa la verità ufficiale.</p>${vote}`}<p class="wait">${waitTxt(S)}</p>${skip(S)}`;
}
const vPre = (S, p) => `<h2>Momento «Non toccare»</h2>${voice(p, kid(p) ? 'Fra poco appare un BOTTONE. Guadagni stelle se un ADULTO tocca il suo telefono. Fallo ridere, distrailo, inventa! Ma tu non toccare il tuo.' : 'Tra pochi secondi apparirà un bottone. Non lo tocchi. Non tocchi lo schermo. Qualunque cosa dica il telefono. Qualunque cosa dicano i bambini.', kid(p) ? '🤫 Piano segreto' : '⚠️ Istruzioni di sicurezza', 'miss')}<p class="ears">📱 Telefoni al centro del tavolo, a faccia in su.<br>Mani in alto!</p>`;
function vBottone(S) {
  const h = S.touch[pid] || L.touched, n = Math.floor((net.now() - S.phase.at) / 3200), l = LURES[(n + (S.players[pid]?.ord || 0) * 2) % LURES.length];
  return `<div class="live ${h ? 'hit' : ''}" data-touch="1">${h ? '<h2 style="font-size:46px">HAI<br>TOCCATO!</h2><p class="ears">Tutti a tavola lo sanno.</p>' : `<div class="ball" style="display:grid;place-items:center">NON<br>TOCCARE</div><div class="lure pop" data-k="${n}">${n ? `<span style="font-size:32px">${l[0]}</span><br>${l[1]}<br><b>${l[2]}</b>` : 'Mani in alto!'}</div>`}</div>`;
}
function vEsito(S, p) {
  const P = S.phase; let h = '';
  if (P.t === 'processo') h = `<h2>${P.hit ? 'Preso!' : P.one ? 'Condannato un innocente.' : 'Nessun verdetto. Che giustizia.'}</h2><div class="big pop">${P.who.map(i => S.players[i]?.av).join('')}</div><p class="ears">Tutta colpa di ${names(S, P.who)}</p>${P.hit ? `<div class="card adu"><span class="tag">Penitenza, subito, dal vivo</span>${esc(P.pen)}</div>` : P.one ? `<p class="c">${names(S, [P.one])} riceve le scuse di tutti e 1 ⭐. Chi è stato se ne tiene 2.</p>` : '<p class="c">Chi è stato si tiene 2 ⭐ e un sorrisetto.</p>'}`;
  if (P.t === 'versioni') h = `<h2>${P.w ? `La verità ufficiale è quella di ${names(S, [P[P.w]])}` : 'Pareggio: avete torto tutti e due.'}</h2><div class="big pop">${P.w ? S.players[P[P.w]]?.av : '🤝'}</div>${P.w ? '<p class="c">2 ⭐ e la casa cambia di conseguenza.</p>' : '<p class="c">Compromesso: sale la Meraviglia e sale il Decoro. 1 ⭐ a testa.</p>'}`;
  if (P.t === 'bottone') h = `<h2>${P.hit.length ? 'C\'era scritto NON toccare.' : 'Nessuno ha toccato niente. Incredibile.'}</h2><div class="big pop">${P.hit.map(i => S.players[i]?.av).join('') || '🏆'}</div><p class="ears">${P.hit.length ? names(S, P.hit) : 'Stelle per tutti'}</p>${P.ad ? '<p class="c">Un adulto ha ceduto: stelle extra ai bambini.</p>' : ''}`;
  return h + claim(S, p) + foot(S, S.round >= S.rounds ? 'E il finale?' : 'Prossimo turno');
}
function vFinale(S, p) {
  const P = S.phase, ps = present(S).sort((a, b) => b.stars - a.stars), aw = P.aw[pid];
  return `<div class="big pop">${P.fin[0]}</div><h2 class="c">${P.fin[1]}</h2><p class="c">${P.fin[2]}</p>
  ${aw ? `<div class="card ${kid(p) ? 'kid' : 'adu'} c"><span class="tag">Il tuo premio</span><div class="big">${aw.e}</div><h2>${aw.t}</h2><p>${esc(aw.d)}</p></div>` : ''}
  <h3>La classifica che nessuno accetterà</h3><ol class="rank">${ps.map(x => `<li><i>${x.av}</i><span><b>${esc(x.name)}</b><small>${P.aw[x.id]?.e || ''} ${P.aw[x.id]?.t || ''}</small>${x.secTxt ? `<small>🤐 ${esc(x.secTxt)} <b style="font:inherit;font-weight:900">${x.won ? 'Riuscito, +3' : 'Fallito'}</b></small>` : ''}</span><strong>${x.stars} ⭐</strong></li>`).join('')}</ol>
  <section class="news"><h2>Il Corriere del Panettone</h2>${P.story.map(l => `<article><h3>${l.i} ${esc(l.h)}</h3><div class="two"><p>${esc(l.k)}</p><p>${esc(l.a)}</p></div></article>`).join('')}</section>
  ${tv ? '' : btn('sharenews', 'Manda il giornale ai parenti', 'alt')}${isBoss(S) ? btn('again', 'Ancora una!', 'red') : `<p class="wait">Per la rivincita, chiedete a ${esc(S.players[S.owner]?.name || 'chi ha aperto la casa')}.</p>`}`;
}
const VIEWS = { lobby: vLobby, inventa: vInvent, evento: vEvento, mosse: vMosse, montaggio: vMontaggio, passo: vPasso, bilancio: vBilancio, processo: vProcesso, versioni: vVersioni, bottone_pre: vPre, bottone: vBottone, esito: vEsito, finale: vFinale };
function vTv(S) {
  const P = S.phase; if (P.n === 'lobby') return vLobby(S, null); if (P.n === 'finale') return vFinale(S, null);
  const h = { inventa: 'State inventando la serata', evento: 'Turno ' + S.round, mosse: 'Tutti tramano. Parlate.', montaggio: 'Nel frattempo, qualcuno…', bilancio: 'Com\'è andata?', processo: P.q, versioni: P.h, bottone_pre: 'Telefoni al centro. Mani in alto!', bottone: 'NON TOCCARE', esito: 'Verdetto', passo: S.steps?.[P.i]?.h }[P.n];
  return `${top(S)}<h2 class="c" style="font-size:52px">${esc(h || '')}</h2>${P.n === 'montaggio' ? `<div class="list">${P.list.map(l => `<div><i>${l.i}</i>${esc(l.h)}</div>`).join('')}</div>` : ''}${S.round ? house(S) : ''}<p class="wait">${waitTxt(S)}</p>`;
}

/* ---------- menu ---------- */
function vSheet(S, p) {
  return `<div class="in"><div class="row"><h2 class="grow">Pausa di riflessione</h2><button class="chip em" data-a="menu" aria-label="Chiudi">✕</button></div>
  ${S.round && S.phase.n !== 'finale' ? `${btn('pause', '🍽️ Pausa: è arrivato il piatto')}${secret(S, p)}${claim(S, p)}<details><summary>Chi c'è in casa</summary>${S.ents.map(e => `<p>${e.emoji} <b>${esc(cap(nm(e)))}</b>: ${esc(e.hid ? 'mai vist' + (e.g === 'f' ? 'a' : 'o') : (stTxt(e, kid(p)) || TRAITS[e.trait][1]) + ', ' + roomOf(S, e.room).in)}</p>`).join('')}</details><details><summary>Cosa è successo finora</summary>${[...S.log].filter(l => l.r < S.round || !['passo', 'montaggio'].includes(S.phase.n)).reverse().map(l => `<p><b>${esc(l.h)}</b><br>${esc(kid(p) ? l.k : l.a)}</p>`).join('') || '<p>Ancora niente. Godetevela.</p>'}</details>` : ''}
  <details><summary>Fai entrare qualcun altro</summary>${qr()}<div class="code" style="color:var(--rosso)">${net.code}</div></details>
  <details><summary>Come si gioca</summary><p>Ogni turno bambini e adulti leggono la stessa notizia in due versioni diverse. Ognuno fa una mossa segreta. Poi le conseguenze si incatenano e si leggono ad alta voce. Infine si accusa, si racconta o non si tocca.</p><p>⭐ sono i punti di ciascuno. Meraviglia e Decoro decidono il finale di tutti: se restano alti entrambi, vincete insieme.</p></details>
  ${isBoss(S) && present(S).length > 1 ? `<details><summary>Qualcuno è andato a dormire</summary><div class="chips">${present(S).filter(x => x.id !== pid).map(x => `<button class="chip" data-a="kick" data-v="${x.id}">Saluta ${esc(x.name)}</button>`).join('')}</div></details>` : ''}
  ${btn('sound', sound ? '🔊 Suoni accesi' : '🔇 Suoni spenti', 'alt')}<button class="lnk" data-a="leave">Esci dalla partita</button></div>`;
}

/* ---------- oggetti da foto ---------- */
const bag = itemsUI({ root: document.body, state: () => net?.S, me: () => (tv ? '' : pid), send: a => net?.do(a), room: r => cap(roomOf(net.S, r).n) });
/* ---------- ciclo di disegno ---------- */
let lastKey = '';
function render() { draw(); try { bag.render(); } catch (e) { console.error(e); } }
function draw() {
  if (!net) { document.body.className = me.role && L.scr === 'join' ? me.role : ''; paint(app, L.scr === 'join' ? vJoin() : vHome()); return; }
  const S = net.S, p = S?.players[pid];
  if (!S || (!p && !tv)) { document.body.className = ''; paint(app, `<h2>Busso alla porta…</h2><p class="wait">${!net.online() ? 'Cerco la linea.' : S ? 'Mi siedo a tavola.' : 'Aspetto che qualcuno apra.'}</p>${Date.now() - net.born > 12000 ? `<div class="card adu">${net.online() ? 'Nessuno risponde. Controlla il codice, e che un telefono già in partita abbia lo schermo acceso.' : 'Non riesco a collegarmi. Prova con i dati mobili al posto del Wi-Fi.'}</div><button class="lnk" data-a="leave">Torna all'inizio</button>` : ''}`); return; }
  if (p?.gone) { leave(); return; }
  const key = phaseKey(S) + S.game;
  if (key !== lastKey) { const first = !lastKey; lastKey = key; L = { sheet: L.sheet }; if (S.phase.n === 'bottone') L.sheet = false; scrollTo(0, 0); if (!first) { (SND[S.phase.n] || (() => {}))(); if (['evento', 'mosse', 'processo'].includes(S.phase.n)) buzz(60); } }
  document.body.className = (tv ? 'tv ' : '') + (S.phase.n === 'lobby' || tv ? '' : p.role);
  let h = tv ? vTv(S) : `<section class="col grow" data-k="${key}">${S.round && !['bottone', 'finale'].includes(S.phase.n) ? top(S) : ''}${VIEWS[S.phase.n](S, p)}</section>`;
  if (S.pause) h += `<div class="pausa" data-k="pausa"><div class="big">🍽️</div><h2>Si mangia.</h2><p>${esc(S.pause.by)} ha fermato il tempo. Posate i telefoni, la casa può crollare dopo.</p>${tv ? '' : btn('resume', 'Riprendiamo')}</div>`;
  paint(app, h); paint($('#sheet'), L.sheet && p ? vSheet(S, p) : ''); clock();
  for (const f of S.feed) if (f.id > feedSeen) { if (feedSeen) toast(f.t); feedSeen = f.id; } if (!feedSeen) feedSeen = 1;
}
function clock() { const S = net?.S, b = $('#tbar'); if (!S || !b) return; const P = S.phase, left = S.pause ? S.pause.left : P.end - net.now(); b.style.transform = `scaleX(${Math.max(0, Math.min(1, left / (P.end - P.at)))})`; }
setInterval(() => { clock(); if (net && (!net.S || net.S.phase.n === 'bottone' || !net.S.players[pid])) render(); if (net) toastNet(); }, 400);
let wasOff = 0; function toastNet() { const o = net.online(); if (!!o !== !wasOff) { wasOff = !o; render(); } }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('#toast').append(d); setTimeout(() => d.remove(), 5000); }

/* ---------- connessione ---------- */
function connect(code, create) {
  tv = !!L.tv; store.set('ntn-room', code); lastKey = ''; feedSeen = 0;
  net = new Net({ code, pid, onChange: render, override: local && q.get('b'), create });
  history.replaceState(null, '', '#' + code); stayAwake();
  if (tv) return;
  const join = () => { if (net?.S && !net.S.players[pid]) net.do({ t: 'join', name: me.name, role: me.role || 'adulto', av: me.av }); };
  const n = net; const iv = setInterval(() => { if (net !== n) return clearInterval(iv); if (!n.S && Date.now() - n.born > 9000 && n.online()) n.restore(); if (n.S && !n.S.players[pid] && !n.pend.size) join(); if (n.S?.players[pid] && !L.back) { L.back = 1; if (n.S.players[pid].off) n.do({ t: 'join', name: me.name, role: me.role, av: me.av }); } }, 300);
}
function leave() { const n = net; net = null; if (n) { n.do({ t: 'leave' }); setTimeout(() => n.stop(), 900); } store.set('ntn-room', ''); history.replaceState(null, '', location.pathname + location.search); L = {}; lastKey = ''; paint($('#sheet'), ''); render(); }
const go = m => { net.do({ t: 'move', ...m }); L.sel = L.ent = null; buzz(30); };
const ACT = {
  bop() { bopN++; L.bop = 1; beep([[180 + bopN * 40, .2]], 'square', .07); buzz(25); },
  create() { L = { scr: 'join', create: 1 }; }, av(v) { me.av = v; }, role(v) { me.role = v; L.err = ''; },
  enter() {
    me.name = $('#name').value.trim(); if (!me.name) { L.err = 'Prima il nome. Anche finto.'; render(); $('#name').focus(); return; } if (!me.role) { L.err = 'Bambino o adulto? Decidi con il cuore.'; return; }
    store.set('ntn-name', me.name); store.set('ntn-av', me.av); store.set('ntn-role', me.role);
    if (L.create) { const code = newCode(), S = newState(crypto.getRandomValues(new Uint32Array(1))[0], code); connect(code, S); } else connect(L.code);
  },
  tv() { L.tv = 1; connect(L.code); }, menu() { L.sheet = !L.sheet; },
  async share() { const u = link(); try { if (navigator.share) await navigator.share({ title: 'NON TOCCARE NIENTE!', text: 'Entra in casa. Non toccare niente.', url: u }); else { await navigator.clipboard.writeText(u); toast('Link copiato'); } } catch {} },
  async sharenews() { const P = net.S.phase, t = `IL CORRIERE DEL PANETTONE\n${P.fin[1]}. ${P.fin[2]}\n\n` + P.story.map(l => `${l.i} ${l.h}\nI bambini: ${l.k}\nGli adulti: ${l.a}`).join('\n\n'); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Giornale copiato'); } } catch {} },
  flip() { net.do({ t: 'role', role: me.role = kid(net.S.players[pid]) ? 'adulto' : 'bambino' }); }, place(v) { if (!tv) net.do({ t: 'place', v }); }, rounds(v) { net.do({ t: 'rounds', v: +v }); }, start() { net.do({ t: 'start' }); }, oggetti() { net.do({ t: 'oggetti', v: !!net.S.noItems }); },
  iem(v) { L.inv.emoji = v; }, itr(v) { L.inv.trait = v; }, ifx(v) { L.inv.fx = v; },
  dice(v) { const a = v === 'idis' ? DISASTERS : PROMPTS[net.S.inv[pid].slot].ex; let x; do x = rand(a); while (x === $('#' + v).value); $('#' + v).value = x; },
  ready() { net.do({ t: 'ready', ph: phaseKey(net.S) }); }, next() { net.do({ t: 'next', ph: phaseKey(net.S) }); },
  sel(v) { L.sel = v; L.ent = null; scrollTo(0, 0); }, back() { if (L.ent) L.ent = null; else L.sel = null; },
  goE(v) { const D = POWERS[L.sel] || FIXES[L.sel]; if (D.room) { L.ent = v; scrollTo(0, 0); } else go({ v: L.sel, e: v }); }, goR(v) { go({ v: L.sel, e: L.ent, r: v }); }, goP(v) { go({ v: L.sel, p2: v }); },
  chaosgo(v) { net.do({ t: 'chaos', r: v }); L.sel = null; }, vote(v) { net.do({ t: 'vote', v }); }, claim() { net.do({ t: 'claim' }); beep([[784, .1], [1047, .25]]); },
  pause() { net.do({ t: 'pause' }); L.sheet = false; }, resume() { net.do({ t: 'resume' }); }, sound() { sound = !sound; store.set('ntn-mute', sound ? '0' : '1'); },
  kick(v) { net.do({ t: 'kick', who: v }); }, again() { net.do({ t: 'again' }); }, leave, say: speak,
  room(v) { const S = net.S, k = document.body.classList.contains('bambino'), es = S.ents.filter(e => e.room === v && !e.hid); toast(cap(roomOf(S, v).n) + ': ' + (es.map(e => nm(e) + ' (' + (stTxt(e, k) || (k ? 'annoiat' : 'tranquill') + (e.g === 'f' ? 'a' : 'o')) + ')').join(', ') || 'nessuno, per ora') + '.'); },
};
document.addEventListener('click', e => { wakeAudio(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; ACT[b.dataset.a]?.(b.dataset.v); if (b.dataset.a !== 'leave') { stayAwake(); render(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'code') { const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 6) L = { scr: 'join', code: c }; else toast('Il codice ha 6 lettere.'); }
  if (f === 'place') { net.do({ t: 'placeName', v: $('#place').value }); $('#place').value = ''; $('#place').blur(); }
  if (f === 'invent') net.do({ t: 'invent', name: $('#iname').value, dis: $('#idis').value, ...L.inv });
  render(); scrollTo(0, 0);
});
document.addEventListener('pointerdown', e => {
  if (e.target.closest('[data-hold]')) { L.peek = 1; render(); }
  if (e.target.closest('[data-touch]') && !L.touched && net.now() - net.S.phase.at > 2500) { L.touched = 1; net.do({ t: 'touch' }); SND.alarm(); buzz([200, 80, 200, 80, 400]); render(); }
});
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { if (L.peek) { L.peek = 0; render(); } });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold],[data-touch]')) e.preventDefault(); });
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{6}$/.test(c) && c !== net?.code) location.reload(); });

const hash = location.hash.slice(1).toUpperCase();
if (/^[A-Z]{6}$/.test(hash)) { L = { scr: 'join', code: hash }; if (store.get('ntn-room') === hash && me.name && store.get('ntn-role')) { me.role = store.get('ntn-role'); connect(hash); } }
render();
if (local) window.__ntn = { get net() { return net; }, get L() { return L; } };
