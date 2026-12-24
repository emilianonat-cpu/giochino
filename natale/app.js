import { Net, newState, newCode, uid } from './net.js?v=5';
import { Solo } from './solo.js?v=5';
import { waiting, phaseKey, actives, present, visible, usable, roomOf, placeTitle, secretText, powerOf } from './engine.js?v=5';
import { ROOMS, PLACES, TRAITS, STATES, FIXES, EFFECTS, PROMPTS, DISASTERS, LURES, MAGIC, MAGIC_EM, MAGIC_EX } from './content.js?v=5';
import { T, nm, cap } from './grammar.js?v=5';
import { musicUI } from './musica.js?v=5';
import { itemsUI } from './camera.js?v=5';

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const q = new URLSearchParams(location.search), local = ['localhost', '127.0.0.1'].includes(location.hostname);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let pid = (local && q.get('pid')) || store.get('ntn-pid'); if (!pid) store.set('ntn-pid', pid = uid(10));
let net = null, L = {}, feedSeen = 0, sound = store.get('ntn-mute') !== '1', tv = false, bopN = 0;
const me = { name: store.get('ntn-name') || '', role: '', av: store.get('ntn-av') || '' };
const AV = ['🎅', '🦌', '⛄', '🧦', '🐧', '🍊', '👑', '🦄', '🐻', '🌶️', '🧀', '🚀'];
const rand = a => a[Math.floor(Math.random() * a.length)];
me.av ||= rand(AV);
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
  <p class="c">🦸 I bambini hanno i superpoteri.<br>🧹 Gli adulti hanno una scopa.</p><div class="grow"></div>
  ${btn('create', 'Apri la casa', 'red')}
  ${btn('solo', '🎮 Prova da solo', 'alt')}
  <form class="row" data-f="code"><input type="text" id="code" aria-label="Codice della stanza" placeholder="Hai un codice?" maxlength="6" autocomplete="off" autocapitalize="characters"><button class="btn alt" style="width:auto">Entra</button></form>
  <button class="lnk" data-a="rules">Come si gioca?</button>`;
}
// Regole a fumetti: quattro vignette, quasi senza parole
const vRules = () => `<div class="in"><div class="row"><h2 class="grow">Si gioca così</h2><button class="chip em" data-a="closesheet" aria-label="Chiudi">✕</button></div>
  ${[['👂', 'Ascoltate', 'Stessa notizia, due versioni: una per i bambini, una per gli adulti.'], ['🤫', 'Mossa segreta', 'Scegli un potere o un rimedio, poi tocca il bersaglio.'], ['💥', 'BUM!', 'Un guaio tira l\'altro. Chi ha il megafono 📣 legge ad alta voce.'], ['👉', 'A tavola!', 'Si accusa, si racconta, oppure NON si tocca il bottone.']].map(([e, t, d], i) => `<div class="vig"><i>${e}</i><p><b>${i + 1}. ${t}</b>${d}</p></div>`).join('')}
  <div class="roles"><div class="role b" style="opacity:1"><i>🦸</i><b>Bambini</b><span class="sm">Compite la missione: 2 ⭐ a testa</span></div><div class="role a" style="opacity:1"><i>🧹</i><b>Adulti</b><span class="sm">Salvate il salvabile: 2 ⭐. Obiettivo segreto: 3 ⭐</span></div></div>
  <div class="vig"><i>☄️</i><p><b>Il tuo disastro</b>Lo lanci una volta sola. Scegli bene.</p></div><div class="vig"><i>📷</i><p><b>Foto</b>Fotografa un oggetto vero: diventa un potere.</p></div><div class="vig"><i>🏆</i><p><b>Chi vince?</b>Chi ha più ⭐. Ma se ❤️ Meraviglia e 🧾 Decoro restano alti, vincete tutti insieme!</p></div>${btn('closesheet', 'Capito!')}</div>`;
function vJoin() {
  return `<h2>${L.solo ? 'Partita di prova' : L.create ? 'Chi apre la casa?' : 'Entra. Piano.'}</h2>
  ${L.solo ? '<p class="c">Un solo telefono. Gli altri quattro li faccio io, e puoi passare da bambino ad adulto quando vuoi.</p>' : ''}<label for="name">Come ti chiamano a tavola?</label><input type="text" id="name" maxlength="14" autocomplete="off" placeholder="Nome (o «Nonna e Leo»)" value="${esc(me.name)}">
  <div class="chips" role="group" aria-label="Scegli una faccia">${AV.map(a => `<button class="chip em" data-a="av" data-v="${a}" aria-pressed="${me.av === a}">${a}</button>`).join('')}</div>
  <h3>Stasera sei…</h3><div class="roles">
  <button class="role b" data-a="role" data-v="bambino" aria-pressed="${me.role === 'bambino'}"><i>🦸</i><b>Bambino</b><span class="sm">Superpoteri! A qualsiasi età.</span></button>
  <button class="role a" data-a="role" data-v="adulto" aria-pressed="${me.role === 'adulto'}"><i>🧹</i><b>Adulto</b><span class="sm">Scopa, scuse e segreti.</span></button></div>
  ${L.err ? `<p class="net">${esc(L.err)}</p>` : ''}<div class="grow"></div>${btn('enter', L.solo ? 'Comincia' : L.create ? 'Apri la casa' : 'Entra', 'red')}
  ${L.create || L.solo ? '' : '<button class="lnk" data-a="tv">Usa questo schermo come tabellone</button>'}`;
}
const link = () => location.origin + location.pathname + (q.get('b') ? '?b=' + encodeURIComponent(q.get('b')) : '') + '#' + net.code;
let qrC = {}; function qr() { const u = link(); if (!qrC[u]) { const c = qrcode(0, 'M'); c.addData(u); c.make(); qrC[u] = c.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } return `<div class="qr" role="img" aria-label="QR code per entrare nella stanza">${qrC[u]}</div>`; }

function vLobby(S, p) {
  const boss = isBoss(S), ps = present(S), li = r => ps.filter(x => x.role === r).map(x => `<li>${x.av} ${esc(x.name)}${x.off ? ' 💤' : ''}</li>`).join('') || '<li class="mut">nessuno…</li>', v = {}; Object.values(S.votes).forEach(k => v[k] = (v[k] || 0) + 1);
  const k = ps.filter(x => x.role === 'bambino').length, tile = (id, e, t) => `<button class="place" data-a="place" data-v="${id}" aria-pressed="${!!p && S.votes[p.id] === id}"><i>${e}</i>${esc(t)}<small>${'❤️'.repeat(Math.min(4, v[id] || 0))}</small></button>`;
  return `<h2 class="c">Inquadrate e sedetevi</h2>${qr()}<div class="code" aria-label="Codice stanza">${net.code}</div><p class="c sm" id="linea">${net.proven() ? '🟢 Linea provata: potete entrare' : Date.now() - net.born < 9000 ? '🟡 Provo la linea…' : '🔴 La linea non risponde. Prova con i dati mobili.'}</p>${tv ? '' : btn('share', 'Manda il link', 'alt')}
  <div class="guests"><div class="gb"><h3>🦸 Bambini</h3><ul>${li('bambino')}</ul></div><div class="ga"><h3>🧹 Adulti</h3><ul>${li('adulto')}</ul></div></div>
  ${tv ? '' : `<button class="lnk" data-a="flip">${p.role === 'bambino' ? '🧹 Passo con gli adulti' : '🦸 Passo con i bambini'}</button>`}
  <h3>Dove si va stasera?</h3><div class="places">${Object.entries(PLACES).map(([id, o]) => tile(id, o.e, o.t)).join('')}${S.custom ? tile('mio', '✨', S.custom.t) : ''}<button class="place new" data-a="custom"><i>✏️</i>${S.custom ? 'Cambiatelo' : 'Inventatelo voi'}</button></div>
  ${boss ? `<div class="row dur">${[[3, '10'], [4, '15'], [5, '20']].map(([n, t]) => `<button class="chip" data-a="rounds" data-v="${n}" aria-pressed="${S.rounds === n}">⏱️ ${t} min</button>`).join('')}</div>
  ${ps.length < 2 ? '<p class="wait">Serve almeno un\'altra persona. In 3 o più è meglio.</p>' : (!k || k === ps.length) ? `<p class="wait">Manca almeno un ${k ? 'adulto' : 'bambino'}. Chi si sacrifica?</p>` : ''}${btn('start', 'Via!', 'red', ps.length < 2 ? 'disabled' : '')}` : `<p class="wait">${esc(S.players[S.owner]?.name || 'Chi ha aperto la casa')} preme «Via!» quando ci siete tutti.</p>`}<button class="lnk" data-a="rules">Come si gioca?</button>`;
}
const vCustom = S => `<div class="in"><div class="row"><h2 class="grow">Il vostro posto</h2><button class="chip em" data-a="closesheet" aria-label="Chiudi">✕</button></div><form class="col" data-f="custom"><input type="text" id="cname" maxlength="30" autocomplete="off" aria-label="Nome del posto" placeholder="Il sottomarino di zia Pina"><p>E sei stanze. Quelle vuote restano normali.</p>
  ${['la cucina', 'la pista da ballo', 'la sala delle torture', 'la piscina di gelatina', 'il tetto', 'il ripostiglio segreto'].map((x, i) => `<div class="row"><span style="font-size:27px">${['🍳', '🍽️', '🛋️', '🛁', '❄️', '🧥'][i]}</span><input type="text" class="cr" maxlength="26" autocomplete="off" aria-label="Stanza ${i + 1}" placeholder="${x}"></div>`).join('')}<button class="btn red">Si va qui!</button></form></div>`;
/* ---------- pezzi comuni ---------- */
const isBoss = S => net?.solo || pid === S.host || pid === S.owner;
const names = (S, ids) => ids.map(i => S.players[i]).filter(Boolean).map(p => esc(p.name)).join(' e ');
const kid = p => p?.role === 'bambino';
// Occhi a palla per tutti: qualunque emoji diventa un personaggio
const mon = (e, c = '', st = {}) => `<span class="mon ${c} ${Object.keys(st).join(' ')}" aria-hidden="true"><b class="eyes"><i></i><i></i></b><span class="emo">${e}</span></span>`;
const badges = e => Object.keys(e.st).map(s => STATES[s][0]).join('');
function mission(S, p) {
  const M = S.mission, k = kid(p), who = id => S.ents.find(e => e.id === id), eq = `<div class="eq">${mon(M.x)}<span>➜</span><span class="ico">${M.icon}</span></div>`;
  if (k) return `<div class="card kid miss"><span class="tag">🤫 Missione segreta</span>${eq}<p class="c">${esc(M.k)}</p></div>`;
  return `<div class="card adu miss"><span class="tag">🚨 ${M.rel === 'contro' ? 'Allarme bambini' : 'Emergenza segreta'}</span>${M.rel === 'contro' ? `<div class="sus">${S.suspects.map(who).filter(Boolean).map(e => `<div>${mon(e.emoji)}<small>${esc(nm(e))}</small></div>`).join('')}</div>` : eq}<p class="c">${esc(M.a)}</p></div>`;
}
const SPL = ['ZAP!', 'SPLAT!', 'BOING!', 'PUFF!', 'TIÈ!', 'SGNACK!', 'PROT!'];
function splat(t) { const d = document.createElement('div'); d.className = 'splat'; d.textContent = t || rand(SPL); document.body.append(d); setTimeout(() => d.remove(), 900); beep([[rand([220, 330, 440]), .09], [rand([523, 659, 784]), .2]], 'square', .08); }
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
const foot = (S, t = 'Fatto') => `<div class="grow"></div>${S.ready?.[pid] ? `<p class="wait">${waitTxt(S) || 'Si parte…'}</p>` : `<div class="stick">${btn('ready', t)}</div>`}${skip(S)}`;
const skip = S => isBoss(S) ? '<button class="lnk" data-a="next">Vai avanti per tutti</button>' : '';
const secret = (S, p) => p.secret ? `<button class="secret ${L.peek ? 'on' : ''}" data-hold="1"><b>🤐 Obiettivo segreto</b><span>${esc(secretText(S, p.secret))}</span><small>Tieni premuto. Copriti!</small></button>` : '';
const claim = (S, p) => p.table && (p.stat.sfide || 0) < 6 ? `<div class="table"><b>🎭 Sfida a tavola</b><p>${esc(p.table)}</p><button class="chip" data-a="claim">Fatto! +1 ⭐</button></div>` : '';
const voice = (p, t, x = '', c = '') => `<div class="bub ${c}"><i class="who">${kid(p) ? '🧝' : '👵'}</i><div class="card ${kid(p) ? 'kid' : 'adu'}">${x ? `<span class="tag">${x}</span>` : ''}${esc(t)}</div></div>`;

/* ---------- fasi ---------- */
const KINDS = { creatura: ['🦖', 'Bestia'], ospite: ['🧙', 'Ospite'], oggetto: ['🎁', 'Oggetto'], cibo: ['🍝', 'Cibo'] };
const TR1 = { goloso: 'goloso', rumoroso: 'rumoroso', permaloso: 'permaloso', dormiglione: 'dormiglione', puzzolente: 'puzzolente', fragile: 'fragile', infiammabile: 'esplosivo', appiccicoso: 'appiccicoso', magico: 'magico' };
function vInvent(S, p) {
  const i = S.inv[pid]; if (!i || i.done) return `<div class="big pop">🙊</div><h2 class="c">Nascosto! Fai finta di niente.</h2><p class="wait">${waitTxt(S)}</p>${skip(S)}`;
  L.inv ||= { step: 0, kind: i.slot, emoji: rand(PROMPTS[i.slot].em), trait: '', pem: rand(MAGIC_EM), pfx: '', pfx2: '', fx: '' };
  const V = L.inv, Q = PROMPTS[V.kind], dots = `<div class="dots" aria-label="Passo ${V.step + 1} di 3">${[0, 1, 2].map(n => `<i class="${n <= V.step ? 'on' : ''}"></i>`).join('')}</div>`;
  const chip = (a, v, on, t, c = '') => `<button type="button" class="chip ${c}" data-a="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  const field = (id, val, ph) => `<div class="row"><input type="text" id="${id}" maxlength="${id === 'ipow' ? 26 : 34}" autocomplete="off" aria-label="Nome" placeholder="${ph}" value="${esc(val || '')}"><button type="button" class="chip em" data-a="dice" data-v="${id}" aria-label="Suggerimento a caso">🎲</button></div>`;
  const body = [() => `<h2 class="c">Chi c'è in casa?</h2><div class="c">${mon(V.emoji, 'huge')}</div><div class="chips mid">${Object.entries(KINDS).map(([k, [e, t]]) => chip('ikind', k, V.kind === k, e + ' ' + t)).join('')}</div>${field('iname', V.name, Q.ph)}<div class="chips mid">${Q.em.map(e => chip('iem', e, V.emoji === e, e, 'em')).join('')}</div><h3 class="c">Com'è?</h3><div class="chips mid">${Object.entries(TRAITS).filter(([, t]) => t[2].includes(V.kind)).map(([k, t]) => chip('itr', k, V.trait === k, t[0] + ' ' + TR1[k])).join('')}</div>`,
    () => `<h2 class="c">Inventa un superpotere</h2><div class="c">${mon(V.pem, 'huge')}</div>${field('ipow', V.pname, 'la puzzetta cosmica')}<div class="chips mid">${MAGIC_EM.map(e => chip('ipem', e, V.pem === e, e, 'em')).join('')}</div><h3 class="c">Che cosa fa? (anche due cose)</h3><div class="chips mid">${Object.entries(MAGIC).map(([k, e]) => chip('ipfx', k, V.pfx === k || V.pfx2 === k, e[0] + ' ' + e[1])).join('')}</div>`,
    () => `<h2 class="c">Il tuo disastro ☄️</h2><p class="c">Lo lanci una volta sola!</p>${field('idis', V.dis, 'la pioggia di brodo')}<div class="chips mid">${Object.entries(EFFECTS).map(([k, e]) => chip('ifx', k, V.fx === k, e[0] + ' ' + e[1])).join('')}</div>`][V.step]();
  return `${dots}<form class="col" data-f="invent" data-k="inv${V.step}">${body}<button class="btn red">${V.step < 2 ? 'Avanti' : 'Nascondi tutto!'}</button><button type="button" class="lnk" data-a="lazy">🎲 Fai tu</button></form>${skip(S)}`;
}
function vEvento(S, p) {
  const P = S.phase, k = kid(p), rd = P.readers.includes(pid), t = k ? P.k : P.a;
  return `<div class="turno">Turno ${S.round} di ${S.rounds}</div><div class="big wob">${P.e}</div>${rd ? '<div class="read">📣 Leggi ad alta voce!</div>' : ''}${voice(p, t)}
  ${P.back.map(b => `<p class="cause">🧹 ${esc(b.h)}!</p>`).join('')}${mission(S, p)}${k ? say(t + ' ' + S.mission.k) : secret(S, p)}${foot(S, 'Pronti!')}`;
}
function vMosse(S, p) {
  const m = S.moves[pid] || {}, k = kid(p), ch = p.chaos;
  if (L.sel === 'chaos') return `<h2 class="c">${EFFECTS[ch.fx][0]} Dove?</h2>${rooms(S, 'chaosgo')}<button class="lnk" data-a="back">Ci ripenso</button>`;
  const queued = m.chaos || S.late?.some(z => z.p === pid), chaos = !ch.used && !queued ? `<button class="chaosb" data-a="sel" data-v="chaos"><i>☄️</i><span><b>${esc(nm(ch))}</b>${EFFECTS[ch.fx][1]}. Una volta sola!</span></button>` : queued ? `<p class="wait">☄️ ${esc(cap(nm(ch)))}: in arrivo. Fischietta.</p>` : '';
  if (m.v) return `<div class="big wob">${k ? '😇' : '🙄'}</div><h2 class="c">${k ? 'Faccia da angioletto!' : 'Ora faccia l\'indifferente.'}</h2><p class="ears">${k ? '👀 Scopri cosa tramano gli adulti!' : S.mission.rel === 'contro' ? '👀 Interroga il bambino che ride!' : '👀 E se volessero la stessa cosa?'}</p>${chaos}${claim(S, p)}<p class="wait">${waitTxt(S)}</p>${house(S)}${skip(S)}`;
  const D = L.sel && (powerOf(S, L.sel) || FIXES[L.sel]), isP = L.sel && !!powerOf(S, L.sel) && !FIXES[L.sel];
  if (L.ent) return `<h2 class="c">${D.e} Dove?</h2>${rooms(S, 'goR', S.ents.find(e => e.id === L.ent)?.room)}<button class="lnk" data-a="back">Cambio idea</button>`;
  const pb = c => { const P = powerOf(S, c); return `<button class="power ${P.mine ? 'mine' : ''}" data-a="sel" data-v="${c}" aria-pressed="${L.sel === c}"><i>${P.e}</i>${esc(P.k)}</button>`; };
  const acts = k ? `<div class="pow n${p.cards.length}">${p.cards.map(pb).join('')}</div>` : `<div class="paz" aria-label="Pazienza ${p.paz}">Pazienza ${'🫖'.repeat(p.paz) || '😤 finita'}</div><div class="fixes">${Object.entries(FIXES).map(([id, f]) => `<button class="fix" data-a="sel" data-v="${id}" aria-pressed="${L.sel === id}" ${f.c > p.paz ? 'disabled' : ''}><i>${f.e}</i>${f.t}<small>${f.c > 0 ? '−' + f.c : '+' + -f.c} 🫖</small></button>`).join('')}${p.cards.map(c => { const P = powerOf(S, c); return `<button class="fix sly" data-a="sel" data-v="${c}" aria-pressed="${L.sel === c}"><i>${P.e}</i>${esc(P.a)}<small>🤫 gratis</small></button>`; }).join('')}</div>`;
  const list = !D || isP ? usable(S) : visible(S), hint = !L.sel ? '' : isP ? (k ? '' : 'Potere da bambini. Daranno la colpa a loro!') : D.d;
  const tg = D?.player ? present(S).filter(x => x.id !== pid).map(x => `<button class="tgt" data-a="goP" data-v="${x.id}">${mon(x.av)}${esc(x.name)}</button>`).join('') : list.map(e => `<button class="tgt ${!k && S.suspects.includes(e.id) && S.mission.rel === 'contro' ? 'hot' : ''}" data-a="goE" data-v="${e.id}" ${L.sel ? '' : 'disabled'}>${mon(e.emoji, '', e.st)}${esc(nm(e))}<small>${badges(e)}</small></button>`).join('');
  return `${k ? `<div class="mini">${S.mission.icon} ${esc(S.mission.k)}</div>${p.cards.includes(S.mission.power) ? '' : '<p class="cause">Il potere giusto ce l\'ha un altro bimbo. Sussurrate!</p>'}` : `<div class="mini adu2">🚨 ${esc(S.mission.a)}</div>`}
  <h3 class="c"><span class="n">1</span> ${k ? 'Scegli un potere' : 'Che si fa?'}</h3>${acts}<h3 class="c ${L.sel ? 'go' : 'mut'}"><span class="n">2</span> ${D?.player ? 'A chi dai la colpa?' : 'Tocca il bersaglio!'}</h3>${hint ? `<p class="c sm">${hint}</p>` : ''}<div class="tgts t3 ${L.sel ? 'on' : ''}">${tg}</div>${chaos}${k ? '' : secret(S, p)}${skip(S)}`;
}
const rooms = (S, a, no) => `<div class="tgts">${ROOMS.filter(r => r !== no).map(r => { const R = roomOf(S, r), es = visible(S).filter(e => e.room === r); return `<button class="tgt" data-a="${a}" data-v="${r}"><i>${R.e}</i>${esc(cap(R.n))}<small>${es.map(e => e.emoji).join(' ') || 'vuoto'}</small></button>`; }).join('')}</div>`;
const vMontaggio = S => `<h2 class="c">Intanto, qualcuno…</h2><div class="list">${S.phase.list.map((l, i) => `<div style="animation-delay:${i * .8}s"><i>${l.i}</i>${esc(l.h)}</div>`).join('')}</div><p class="ears">👀 Guardatevi in faccia!</p>${skip(S)}`;
function vPasso(S, p) {
  const s = S.steps[S.phase.i], k = kid(p), rd = s.rd.includes(pid), t = k ? s.k : s.a, first = s.rd[0] === pid;
  return `<div class="col" data-k="p${S.phase.i}">${stage(S, s)}<h2 class="c">${esc(s.h)}</h2>${s.cause ? `<p class="cause">⛓️ ${esc(s.cause)}</p>` : ''}
  ${rd ? `<div class="read">📣 ${s.rd.length > 1 && !first ? `Leggi dopo ${names(S, [s.rd[0]])}!` : 'Leggi ad alta voce!'}</div>${voice(p, t)}${k ? say(t) : ''}` : `<p class="ears">👂 ${names(S, s.rd) || 'Silenzio…'}</p><details ${net.solo ? 'open' : ''}><summary>Non si sente</summary>${voice(p, t)}</details>`}</div>
  <div class="grow"></div>${(rd || net.solo) && !S.ready[pid] ? btn('ready', rd ? 'Letto!' : 'Avanti') : `<p class="wait">${waitTxt(S)}</p>`}${skip(S)}`;
}
// Teatrino: ogni regola del motore ha la sua animazione
const ANIM = { corre: 'run', trascina: 'run2', segue: 'chase', puzza: 'flee', offeso: 'run', volavia: 'fly', mangia: 'eat', bis: 'pop', cade: 'fall', cadesu: 'drop', schiaccia: 'squash', incastro: 'grow', trenino: 'dance', danzarotta: 'dance', serenata: 'dance', spettegola: 'dance', nevicata: 'freeze', scivola: 'flee', scioglie: 'melt', dorme: 'sleep', caos: 'boom' };
const stage = (S, s) => `<div class="stage an-${ANIM[s.an] || 'shake'}"><span class="bg" aria-hidden="true">${s.ro ? roomOf(S, s.ro).e : '🎄'}</span><div class="act">${mon(s.x || s.i, 'x')}${s.y ? mon(s.y, 'y') : ''}</div></div>`;
function vBilancio(S, p) {
  const R = S.result, d = (a, b) => (b - a >= 0 ? '+' : '') + Math.round(b - a), ok = v => v ? '<span class="stamp ok">+2 ⭐</span>' : '<span class="stamp">Ops!</span>';
  return `<h2 class="c">${R.rel === 'insieme' ? (R.kidsWin ? 'Volevate la STESSA cosa!' : 'Volevate la stessa cosa. E niente.') : R.kidsWin ? 'Bambini 1, adulti 0!' : 'Gli adulti resistono!'}</h2>
  <div class="card kid miss"><div class="eq">${mon(S.mission.x)}<span>➜</span><span class="ico">${S.mission.icon}</span></div><p class="c">${esc(S.mission.k)}</p></div>
  <div class="roles"><div class="res gb">🦸 Bambini ${ok(R.kidsWin)}</div><div class="res ga">🧹 Adulti ${ok(R.adWin)}</div></div>
  ${R.crash ? '<p class="net">Decoro finito! Gli adulti respirano a fondo: pazienza al massimo.</p>' : ''}<p class="ears">❤️ ${d(R.before.wow, R.after.wow)} · 🧾 ${d(R.before.dec, R.after.dec)}</p>${house(S)}${foot(S, 'Avanti')}`;
}
function vProcesso(S, p) {
  const P = S.phase, me = P.who.includes(pid), v = S.ballots[pid];
  return `<div class="big wob">⚖️</div><h2 class="c">${esc(P.q)}</h2>${me ? `<div class="read">🤫 La colpa è TUA. Nega!</div><p class="c">«${esc(P.alibi)}»</p>` : ''}
  <div class="clues">${P.clues.map(c => `<span>${esc(c)}</span>`).join('')}</div><p class="ears">Litigate, poi accusate!</p>
  <div class="tgts t3 on">${present(S).filter(x => x.id !== pid).map(x => `<button class="tgt" data-a="vote" data-v="${x.id}" aria-pressed="${v === x.id}">${mon(x.av)}${esc(x.name)}<small>${'🚨'.repeat(Math.min(4, x.sus))}</small></button>`).join('')}</div><p class="wait">${v ? waitTxt(S) : ''}</p>${skip(S)}`;
}
function vVersioni(S, p) {
  const P = S.phase, k = P.A === pid ? 'A' : P.B === pid ? 'B' : 0, v = S.ballots[pid], duo = actives(S).length < 3;
  const vote = `<div class="tgts on">${['A', 'B'].map(x => `<button class="tgt" data-a="vote" data-v="${x}" aria-pressed="${v === x}">${mon(S.players[P[x]]?.av, 'huge')}${esc(S.players[P[x]]?.name)}</button>`).join('')}</div>`;
  return `<h2 class="c">Com'è andata DAVVERO?</h2><p class="cause">${esc(P.h)}</p>${k ? `<div class="read">🎙️ 20 secondi: racconta TU!</div>${voice(p, kid(p) ? P.k : P.a)}<div class="table c"><b>Parole obbligatorie:</b><p style="font:400 25px/1.2 var(--dis)">${P['w' + k].map(esc).join('<br>')}</p></div>${duo ? vote : ''}` : `<p class="ears">👂 ${names(S, [P.A])}, poi ${names(S, [P.B])}</p><h3 class="c">Chi mente meglio?</h3>${vote}`}<p class="wait">${waitTxt(S)}</p>${skip(S)}`;
}
const vPre = (S, p) => `<div class="big wob">📱</div><h2 class="c">Telefoni al centro.<br>Mani in ALTO!</h2>${voice(p, kid(p) ? 'Fai toccare il bottone a un ADULTO: vale stelle! Tu però non toccare il tuo.' : 'Non toccare lo schermo. Nemmeno se piange. Nemmeno se piange un bambino.', '', 'miss')}`;
function vBottone(S) {
  const h = S.touch[pid] || L.touched, n = Math.floor((net.now() - S.phase.at) / 3200), l = LURES[(n + (S.players[pid]?.ord || 0) * 2) % LURES.length];
  return `<div class="live ${h ? 'hit' : ''}" data-touch="1">${h ? '<h2 style="font-size:46px">HAI<br>TOCCATO!</h2><p class="ears">Tutti a tavola lo sanno.</p>' : `<div class="ball" style="display:grid;place-items:center">NON<br>TOCCARE</div><div class="lure pop" data-k="${n}">${n ? `<span style="font-size:32px">${l[0]}</span><br>${l[1]}<br><b>${l[2]}</b>` : 'Mani in alto!'}</div>`}</div>`;
}
function vEsito(S, p) {
  const P = S.phase; let h = '';
  if (P.t === 'processo') h = `<h2>${P.hit ? 'Preso!' : P.one ? 'Condannato un innocente.' : 'Nessun verdetto. Che giustizia.'}</h2><div class="big pop">${P.who.map(i => S.players[i]?.av).join('')}</div><p class="ears">Tutta colpa di ${names(S, P.who)}</p>${P.hit ? `<div class="card adu"><span class="tag">Penitenza, SUBITO!</span>${esc(P.pen)}</div>` : P.one ? `<p class="ears">Scuse a ${names(S, [P.one])}: +1 ⭐</p>` : '<p class="ears">+2 ⭐ e un sorrisetto.</p>'}`;
  if (P.t === 'versioni') h = `<h2>${P.w ? `Ha ragione ${names(S, [P[P.w]])}. Per forza.` : 'Pari: avete torto in due.'}</h2><div class="big pop">${P.w ? S.players[P[P.w]]?.av : '🤝'}</div>${P.w ? '<p class="ears">+2 ⭐</p>' : '<p class="ears">1 ⭐ a testa</p>'}`;
  if (P.t === 'bottone') h = `<h2>${P.hit.length ? 'C\'era scritto NON toccare.' : 'Nessuno ha toccato niente. Incredibile.'}</h2><div class="big pop">${P.hit.map(i => S.players[i]?.av).join('') || '🏆'}</div><p class="ears">${P.hit.length ? names(S, P.hit) : 'Stelle per tutti'}</p>${P.ad ? '<p class="c">Un adulto ha ceduto: stelle extra ai bambini.</p>' : ''}`;
  return h + claim(S, p) + foot(S, S.round >= S.rounds ? 'E il finale?' : 'Prossimo turno');
}
function vFinale(S, p) {
  const P = S.phase, ps = present(S).sort((a, b) => b.stars - a.stars), aw = P.aw[pid];
  return `<div class="big pop">${P.fin[0]}</div><h2 class="c">${P.fin[1]}</h2><p class="c">${P.fin[2]}</p>
  ${aw ? `<div class="card ${kid(p) ? 'kid' : 'adu'} c"><span class="tag">Il tuo premio</span><div class="big">${aw.e}</div><h2>${aw.t}</h2><p>${esc(cap(aw.d))}</p></div>` : ''}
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
  return `<div class="in"><div class="row"><h2 class="grow">Eccoci</h2><button class="chip em" data-a="menu" aria-label="Chiudi">✕</button></div>
  ${S.round && S.phase.n !== 'finale' ? `${btn('pause', '🍽️ Pausa: si mangia!')}${secret(S, p)}${claim(S, p)}<details><summary>Chi c'è in casa</summary>${S.ents.map(e => `<p>${e.emoji} <b>${esc(cap(nm(e)))}</b>: ${esc(e.hid ? 'mai vist' + (e.g === 'f' ? 'a' : 'o') : (stTxt(e, kid(p)) || TRAITS[e.trait][1]) + ', ' + roomOf(S, e.room).in)}</p>`).join('')}</details><details><summary>Cosa è successo finora</summary>${[...S.log].filter(l => l.r < S.round || !['passo', 'montaggio'].includes(S.phase.n)).reverse().map(l => `<p><b>${esc(l.h)}</b><br>${esc(kid(p) ? l.k : l.a)}</p>`).join('') || '<p>Ancora niente. Godetevela.</p>'}</details>` : ''}
  ${net.solo ? '' : `<details><summary>Fai entrare qualcun altro</summary>${qr()}<div class="code" style="color:var(--rosso)">${net.code}</div></details>`}
  <button class="btn alt" data-a="rules">Come si gioca?</button>
  ${!net.solo && isBoss(S) && present(S).length > 1 ? `<details><summary>Qualcuno è andato a dormire</summary><div class="chips">${present(S).filter(x => x.id !== pid).map(x => `<button class="chip" data-a="kick" data-v="${x.id}">Saluta ${esc(x.name)}</button>`).join('')}</div></details>` : ''}
  ${btn('sound', sound ? '🔊 Suoni accesi' : '🔇 Suoni spenti', 'alt')}<button class="lnk" data-a="leave">Esci dalla partita</button></div>`;
}

/* ---------- oggetti da foto ---------- */
const bag = itemsUI({ root: document.body, state: () => net?.S, me: () => (tv ? '' : pid), send: a => net?.do(a), room: r => cap(roomOf(net.S, r).n) });
/* ---------- orchestra ---------- */
const orch = musicUI({ net: () => net, me: () => (tv ? '' : pid), audio: () => ac, sound: () => sound, before: document.querySelector('#sheet') });
/* ---------- ciclo di disegno ---------- */
let lastKey = '';
function render() { draw(); try { bag.render(); } catch (e) { console.error(e); } }
function draw() {
  if (!net) { document.body.className = me.role && L.scr === 'join' ? me.role : ''; paint(app, L.scr === 'join' ? vJoin() : vHome()); paint($('#sheet'), L.sheet === 'rules' ? vRules() : ''); return; }
  const S = net.S, p = S?.players[pid];
  if (!S || (!p && !tv)) { document.body.className = ''; paint(app, `<h2>Busso alla porta…</h2><p class="wait">${!net.online() ? 'Cerco la linea.' : S ? 'Mi siedo a tavola.' : 'Aspetto che qualcuno apra.'}</p>${Date.now() - net.born > 12000 ? `<div class="card adu">${net.online() ? 'Nessuno risponde. Controlla il codice, e che un telefono già in partita abbia lo schermo acceso.' : 'Non riesco a collegarmi. Prova con i dati mobili al posto del Wi-Fi.'}</div><button class="lnk" data-a="leave">Torna all'inizio</button>` : ''}`); return; }
  if (p?.gone) { leave(); return; }
  const key = phaseKey(S) + S.game;
  if (key !== lastKey) { const first = !lastKey; lastKey = key; L = { sheet: L.sheet }; if (S.phase.n === 'bottone') L.sheet = false; scrollTo(0, 0); if (!first) { (SND[S.phase.n] || (() => {}))(); if (['evento', 'mosse', 'processo'].includes(S.phase.n)) buzz(60); } }
  document.body.className = (tv ? 'tv ' : '') + (net.solo ? 'solo ' : '') + (S.phase.n === 'lobby' || tv ? '' : p.role);
  let h = tv ? vTv(S) : `${net.solo ? vSeats(S) : ''}<section class="col grow" data-k="${key}">${S.round && !['bottone', 'finale'].includes(S.phase.n) ? top(S) : ''}${VIEWS[S.phase.n](S, p)}</section>`;
  if (S.pause) h += `<div class="pausa" data-k="pausa"><div class="big">🍽️</div><h2>Si mangia.</h2><p>${esc(S.pause.by)} ha fermato il tempo.</p>${tv ? '' : btn('resume', 'Riprendiamo')}</div>`;
  paint(app, h); paint($('#sheet'), L.sheet === 'rules' ? vRules() : L.sheet === 'custom' && S.phase.n === 'lobby' ? vCustom(S) : L.sheet && L.sheet !== 'custom' && p ? vSheet(S, p) : ''); clock();
  for (const f of S.feed) if (f.id > feedSeen) { if (feedSeen) toast(f.t); feedSeen = f.id; } if (!feedSeen) feedSeen = 1;
}
function clock() { const S = net?.S, b = $('#tbar'); if (!S || !b) return; const P = S.phase, left = S.pause ? S.pause.left : P.end - net.now(); b.style.transform = `scaleX(${Math.max(0, Math.min(1, left / (P.end - P.at)))})`; }
setInterval(() => { clock(); if (net && (!net.S || ['bottone', 'lobby'].includes(net.S.phase.n) || !net.S.players[pid])) render(); if (net) toastNet(); }, 400);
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
// Prova da soli: nessuna connessione, e la vista passa da un posto all'altro del tavolo
const home = pid;
function playSolo() { tv = false; lastKey = ''; feedSeen = 0; net = new Solo({ pid, name: me.name, role: me.role, av: me.av, onChange: render }); stayAwake(); }
const vSeats = S => `<nav class="seats" data-k="seats" aria-label="Che cosa vedi"><span aria-hidden="true">👁️</span>${['bambino', 'adulto'].map(r => { const x = S.players[net.seats[r]]; return `<button data-a="see" data-v="${r}" aria-pressed="${pid === x.id}">${r === 'bambino' ? '🦸' : '🧹'} ${esc(x.name)}</button>`; }).join('')}<button class="x" data-a="leave" aria-label="Esci dalla prova">✕</button></nav>`;
function leave() { pid = home;  const n = net; net = null; if (n) { n.do({ t: 'leave' }); setTimeout(() => n.stop(), 900); } store.set('ntn-room', ''); history.replaceState(null, '', location.pathname + location.search); L = {}; lastKey = ''; paint($('#sheet'), ''); render(); }
const go = m => { net.do({ t: 'move', ...m }); L.sel = L.ent = null; buzz(30); splat(); scrollTo(0, 0); };
function keep() { const I = L.inv; if (!I) return; for (const [id, k] of [['iname', 'name'], ['ipow', 'pname'], ['idis', 'dis']]) if ($('#' + id)) I[k] = $('#' + id).value; }
function invNext() { keep(); const I = L.inv; if (I.step < 2) { if (I.step === 1 && I.pname && !I.pfx) I.pfx = rand(Object.keys(MAGIC)); I.step++; } else net.do({ t: 'invent', ...I }); scrollTo(0, 0); }
const ACT = {
  bop() { bopN++; L.bop = 1; beep([[180 + bopN * 40, .2]], 'square', .07); buzz(25); },
  create() { L = { scr: 'join', create: 1 }; }, solo() { L = { scr: 'join', solo: 1 }; }, see(v) { pid = net.see(v); const s = L.sheet; L = { sheet: s }; lastKey = ''; scrollTo(0, 0); splat('👀'); }, av(v) { me.av = v; }, role(v) { me.role = v; L.err = ''; },
  enter() {
    me.name = $('#name').value.trim(); if (!me.name) { L.err = 'Prima il nome. Anche finto.'; render(); $('#name').focus(); return; } if (!me.role) { L.err = 'Bambino o adulto? Decidi con il cuore.'; return; }
    store.set('ntn-name', me.name); store.set('ntn-av', me.av); store.set('ntn-role', me.role);
    if (L.solo) return playSolo();
    if (L.create) { const code = newCode(), S = newState(crypto.getRandomValues(new Uint32Array(1))[0], code); connect(code, S); } else connect(L.code);
  },
  tv() { L.tv = 1; connect(L.code); }, menu() { L.sheet = !L.sheet; }, rules() { L.sheet = 'rules'; $('#sheet').scrollTop = 0; }, custom() { if (!tv) L.sheet = 'custom'; }, closesheet() { L.sheet = false; },
  async share() { const u = link(); try { if (navigator.share) await navigator.share({ title: 'NON TOCCARE NIENTE!', text: 'Entra in casa. Non toccare niente.', url: u }); else { await navigator.clipboard.writeText(u); toast('Link copiato'); } } catch {} },
  async sharenews() { const P = net.S.phase, t = `IL CORRIERE DEL PANETTONE\n${P.fin[1]}. ${P.fin[2]}\n\n` + P.story.map(l => `${l.i} ${l.h}\nI bambini: ${l.k}\nGli adulti: ${l.a}`).join('\n\n'); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Giornale copiato'); } } catch {} },
  flip() { net.do({ t: 'role', role: me.role = kid(net.S.players[pid]) ? 'adulto' : 'bambino' }); }, place(v) { if (!tv) net.do({ t: 'place', v }); }, rounds(v) { net.do({ t: 'rounds', v: +v }); }, start() { net.do({ t: 'start' }); }, oggetti() { net.do({ t: 'oggetti', v: !!net.S.noItems }); },
  ikind(v) { keep(); Object.assign(L.inv, { kind: v, emoji: rand(PROMPTS[v].em), trait: '', name: '' }); const i = $('#iname'); if (i) i.value = ''; }, iem(v) { L.inv.emoji = v; }, itr(v) { L.inv.trait = v; }, ifx(v) { L.inv.fx = v; }, ipem(v) { L.inv.pem = v; },
  ipfx(v) { const I = L.inv; if (I.pfx === v) { I.pfx = I.pfx2; I.pfx2 = ''; } else if (I.pfx2 === v) I.pfx2 = ''; else if (!I.pfx) I.pfx = v; else I.pfx2 = v; },
  dice(v) { const a = v === 'idis' ? DISASTERS : v === 'ipow' ? MAGIC_EX : PROMPTS[L.inv.kind].ex; let x; do x = rand(a); while (x === $('#' + v).value); $('#' + v).value = x; keep(); },
  lazy() { ACT.dice(['iname', 'ipow', 'idis'][L.inv.step]); const I = L.inv; if (I.step === 0) I.trait = rand(Object.keys(TRAITS).filter(t => TRAITS[t][2].includes(I.kind))); if (I.step === 1) { I.pfx = rand(Object.keys(MAGIC)); I.pfx2 = rand(Object.keys(MAGIC)); } if (I.step === 2) I.fx = rand(Object.keys(EFFECTS)); invNext(); },
  ready() { net.do({ t: 'ready', ph: phaseKey(net.S) }); }, next() { net.do({ t: 'next', ph: phaseKey(net.S) }); },
  sel(v) { L.sel = v; L.ent = null; buzz(15); if (v === 'chaos') scrollTo(0, 0); else setTimeout(() => { const t = $('.tgts'), r = t?.getBoundingClientRect(); if (r && r.top + 230 > innerHeight - 95) scrollTo({ top: scrollY + r.top - 130, behavior: 'smooth' }); }, 60); }, back() { if (L.ent) L.ent = null; else L.sel = null; },
  goE(v) { if (!L.sel) return; const D = powerOf(net.S, L.sel) || FIXES[L.sel]; if (D.room) { L.ent = v; scrollTo(0, 0); } else go({ v: L.sel, e: v }); }, goR(v) { go({ v: L.sel, e: L.ent, r: v }); }, goP(v) { go({ v: L.sel, p2: v }); },
  chaosgo(v) { net.do({ t: 'chaos', r: v }); L.sel = null; splat('☄️'); }, vote(v) { net.do({ t: 'vote', v }); }, claim() { net.do({ t: 'claim' }); beep([[784, .1], [1047, .25]]); },
  pause() { net.do({ t: 'pause' }); L.sheet = false; }, resume() { net.do({ t: 'resume' }); }, sound() { sound = !sound; store.set('ntn-mute', sound ? '0' : '1'); },
  kick(v) { net.do({ t: 'kick', who: v }); }, again() { net.do({ t: 'again' }); }, leave, say: speak,
  room(v) { const S = net.S, k = document.body.classList.contains('bambino'), es = S.ents.filter(e => e.room === v && !e.hid); toast(cap(roomOf(S, v).n) + ': ' + (es.map(e => nm(e) + ' (' + (stTxt(e, k) || (k ? 'annoiat' : 'tranquill') + (e.g === 'f' ? 'a' : 'o')) + ')').join(', ') || 'nessuno, per ora') + '.'); },
};
document.addEventListener('click', e => { wakeAudio(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; ACT[b.dataset.a]?.(b.dataset.v); if (b.dataset.a !== 'leave') { stayAwake(); render(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'code') { const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 6) L = { scr: 'join', code: c }; else toast('Il codice ha 6 lettere.'); }
  if (f === 'invent') invNext();
  if (f === 'custom') { net.do({ t: 'custom', name: $('#cname').value, r: [...document.querySelectorAll('.cr')].map(i => i.value) }); L.sheet = false; }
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
if (local) window.__ntn = { orch, get net() { return net; }, get L() { return L; } };
