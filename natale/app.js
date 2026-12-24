import { Net, newState, newCode, uid } from './net.js?v=9';
import { Solo } from './solo.js?v=9';
import { waiting, phaseKey, actives, present, roomOf, placeTitle, secretText, roleOf, traitor, LENGTHS } from './engine.js?v=9';
import { ABIL, MOODS } from './ruoli.js?v=9';
import { ROOMS, PLACES, STATES, PROMPTS, DISASTERS, LURES } from './content.js?v=9';
import { nm, cap } from './grammar.js?v=9';
import { musicUI, traduci } from './musica.js?v=9';
import { itemsUI } from './camera.js?v=9';

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const q = new URLSearchParams(location.search), local = ['localhost', '127.0.0.1'].includes(location.hostname);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let pid = (local && q.get('pid')) || store.get('ntn-pid'); if (!pid) store.set('ntn-pid', pid = uid(10));
// Ogni telefono sceglie la sua lingua, anche nella stessa partita
let lang = store.get('ntn-lang') || ((navigator.language || 'it').startsWith('it') ? 'it' : 'en');
const _ = (it, en) => (lang === 'en' ? en : it);
const tx = v => (v == null ? '' : Array.isArray(v) ? v[lang === 'en' ? 1 : 0] : typeof v === 'object' ? v[lang] ?? v.it : v);
const langs = () => `<div class="langs" role="group" aria-label="${_('Lingua', 'Language')}">${[['it', '🇮🇹', 'Italiano'], ['en', '🇬🇧', 'English']].map(([l, f, n]) => `<button data-a="lang" data-v="${l}" aria-pressed="${lang === l}" aria-label="${n}">${f}</button>`).join('')}</div>`;
let net = null, L = {}, feedSeen = 0, sound = store.get('ntn-mute') !== '1', tv = false, bopN = 0;
const me = { name: store.get('ntn-name') || '', role: '', av: store.get('ntn-av') || '' };
const AV = ['🎅', '🦌', '⛄', '🧦', '🐧', '🍊', '🐼', '🦄', '🐻', '🌶️', '🧀', '🚀'];
const rand = a => a[Math.floor(Math.random() * a.length)];
me.av ||= rand(AV);
const BOPS = [['Appunto.', 'Told you.'], ['C\'è scritto NON.', 'It says DON\'T.'], ['Hai problemi con le regole?', 'Trouble with rules?'], ['Ti sto segnando.', 'I\'m writing this down.'], ['Bene. Sei dei nostri.', 'Good. You\'ll fit in.'], ['Basta. Ho una dignità.', 'Stop. I have dignity.']];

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
// Rumori del pasticcio: onde che scivolano e soffi di rumore, niente file
let nz; const noise = () => { if (!nz) { nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nz; };
const slide = (t, f, g, d, ty = 'triangle', v = .16) => { const o = ac.createOscillator(), a = ac.createGain(), T0 = ac.currentTime + t; o.type = ty; o.frequency.setValueAtTime(f, T0); o.frequency.exponentialRampToValueAtTime(g, T0 + d); a.gain.setValueAtTime(.0001, T0); a.gain.linearRampToValueAtTime(Math.min(.4, v * 1.8), T0 + .012); a.gain.exponentialRampToValueAtTime(.001, T0 + d); o.connect(a).connect(ac.destination); o.start(T0); o.stop(T0 + d + .02); };
const hiss = (t, d, f = 1200, v = .3, ty = 'lowpass', g = f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(), T0 = ac.currentTime + t; s.buffer = noise(); s.loop = true; q.type = ty; q.frequency.setValueAtTime(f, T0); q.frequency.exponentialRampToValueAtTime(g, T0 + d); a.gain.setValueAtTime(v, T0); a.gain.exponentialRampToValueAtTime(.001, T0 + d); s.connect(q).connect(a).connect(ac.destination); s.start(T0); s.stop(T0 + d); };
const FX = {
  crash: () => { hiss(0, .5, 5000, .5, 'lowpass', 400); slide(0, 190, 45, .4, 'square', .16); [0, .16, .27, .4].forEach((t, i) => slide(t + .1, 2300 - i * 330, 1500 - i * 200, .09, 'triangle', .1)); }, sbonk: () => { slide(0, 900, 160, .45, 'sine', .14); hiss(.45, .18, 900, .5); slide(.45, 160, 60, .25, 'square', .2); slide(.75, 700, 640, .5, 'sine', .08); },
  splash: () => { hiss(0, .7, 700, .5, 'bandpass', 2600); [.15, .3, .42].forEach(t => slide(t, 400, 1100, .09, 'sine', .12)); }, corsa: () => { [0, .11, .22, .33, .44].forEach((t, i) => slide(t, 280 + i * 50, 200 + i * 50, .07, 'square', .09)); slide(.55, 350, 1700, .35, 'sine', .14); }, vola: () => { slide(0, 280, 1500, .9, 'sine', .16); hiss(0, .9, 600, .14, 'bandpass', 3000); },
  boing: () => { [0, .17, .31, .42].forEach((t, i) => slide(t, 170 + i * 60, 460 + i * 90, .16, 'triangle', .2 - i * .03)); }, gnam: () => { [0, .2, .4].forEach(t => { hiss(t, .1, 1700, .4); slide(t, 210, 110, .1, 'square', .1); }); slide(.8, 130, 62, .55, 'sawtooth', .17); }, balla: () => { [262, 330, 392, 330, 262].forEach((f, i) => slide(i * .15, f, f * .98, .12, 'square', .09)); [0, .3, .6].forEach(t => hiss(t, .06, 6000, .22, 'highpass')); },
  gelo: () => { [2093, 1760, 1568, 1319, 1047, 880].forEach((f, i) => slide(i * .09, f, f * .99, .28, 'sine', .11)); }, molle: () => { slide(0, 520, 70, .95, 'sine', .2); [.3, .55, .8].forEach(t => slide(t, 200, 330, .08, 'sine', .1)); }, russa: () => { slide(0, 72, 105, .55, 'sawtooth', .15); slide(.62, 950, 480, .5, 'sine', .08); }, zap: () => { for (let i = 0; i < 6; i++) slide(i * .06, 1700 - i * 100, 260, .05, 'sawtooth', .1); }, fuoco: () => { hiss(0, .9, 2600, .35, 'bandpass', 600); [.1, .32, .5, .7].forEach(t => hiss(t, .04, 5000, .4, 'highpass')); },
  colla: () => { slide(0, 230, 560, .3, 'sine', .2); hiss(.3, .05, 1300, .5); slide(.4, 560, 190, .3, 'sine', .14); }, amore: () => { slide(0, 440, 880, .4, 'sine', .15); slide(.45, 1400, 2300, .09, 'sine', .16); }, porta: () => { slide(0, 250, 390, .4, 'sawtooth', .04); hiss(.45, .22, 500, .7); slide(.45, 110, 48, .25, 'square', .22); }, shh: () => hiss(0, .75, 4200, .22, 'bandpass'), tlac: () => { hiss(0, .05, 2600, .4); hiss(.13, .05, 3400, .4); slide(.26, 784, 784, .1); slide(.38, 1047, 1047, .3); }, pop: () => slide(0, 300, 1250, .1, 'sine', .25), sveglia: () => { for (let i = 0; i < 8; i++) slide(i * .07, i % 2 ? 1250 : 1560, i % 2 ? 1250 : 1560, .06, 'square', .08); },
  tic: () => slide(0, 660, 640, .13, 'square', .11), via: () => { slide(0, 990, 990, .35, 'square', .13); hiss(0, .3, 3000, .2, 'highpass'); }, clic: () => { hiss(0, .05, 3500, .5, 'highpass'); hiss(.1, .09, 2200, .4); }, giu: () => { [311, 294, 277].forEach((f, i) => slide(i * .3, f, f * .97, .26, 'sawtooth', .1)); slide(.9, 262, 205, .95, 'sawtooth', .12); }, su: () => [523, 659, 784, 1047].forEach((f, i) => slide(i * .11, f, f, i === 3 ? .5 : .12, 'triangle', .16)), rullo: () => { for (let i = 0; i < 26; i++) hiss(i * .08, .06, 1100, .35 + i * .02); }, tada: () => { [523, 659, 784].forEach(f => slide(0, f, f, .16, 'square', .06)); [698, 880, 1047].forEach(f => slide(.2, f, f, .8, 'square', .06)); hiss(.2, .6, 6000, .16, 'highpass'); },
};
const play = n => { if (sound && ac && FX[n]) try { FX[n](); } catch {} };
// Gesto o regola → [rumore, parola da fumetto]: si capisce anche con il telefono muto
const BAM = { rompi: ['crash', 'CRASH!'], mangia: ['gnam', 'GNAM!'], fuoco: ['fuoco', 'FSSSH!'], bagnato: ['splash', 'SPLASH!'], colla: ['colla', 'SCIAF!'], amore: ['amore', 'SMACK!'], doppio: ['pop', 'POP!'], gigante: ['boing', 'BOING!'], libero: ['corsa', 'FIUUU!'], vola: ['vola', 'WOOOSH!'], balla: ['balla', 'UNZ UNZ!'], gelo: ['gelo', 'BRRR!'], sonno: ['russa', 'RONF!'], sistema: ['tlac', 'TLAC!'], ripara: ['tlac', 'TLAC!'], insabbia: ['shh', 'SHHH!'], fuori: ['porta', 'SLAM!'],
  propaga: ['fuoco', 'FSSSH!'], spegne: ['splash', 'PSSSH!'], bis: ['pop', 'POP!'], cade: ['crash', 'SBAM!'], cadesu: ['sbonk', 'SBONK!'], volavia: ['vola', 'WOOOSH!'], schiaccia: ['sbonk', 'SPLAT!'], incastro: ['boing', 'SGNEK!'], corre: ['corsa', 'FIUUU!'], trascina: ['corsa', 'YOINK!'], sveglia: ['sveglia', 'DRIIIN!'], dorme: ['russa', 'RONF!'], trenino: ['balla', 'UNZ UNZ!'], danzarotta: ['crash', 'SBAM!'], segue: ['corsa', 'TIP TAP!'], serenata: ['amore', 'LA LA LAAA!'], scivola: ['sbonk', 'SWIIISH!'], scioglie: ['molle', 'BLOB!'], corto: ['zap', 'BZZZT!'], puzza: ['molle', 'PUAH!'], contagio: ['zap', 'ZAP!'], offeso: ['porta', 'SLAM!'], scandalo: ['sveglia', 'OOOH!'], nevicata: ['gelo', 'BRRR!'], spruzza: ['splash', 'SPLASH!'], banda: ['balla', 'YEAH!'], brucia: ['fuoco', 'FSSSH!'], spettegola: ['tlac', 'CIN CIN!'], curiosa: ['pop', 'OPS!'], caos: ['crash', 'BOOM!'] };
const bam = s => BAM[s.k] || BAM[s.an] || ['pop', 'BUM!'];
const SND = { evento: () => { play((BAM[net.S.trouble.s] || BAM.caos)[0]); }, mosse: () => beep([[330, .12], [330, .12], [523, .25]]), botto: () => beep([[110, .3], [70, .5], [45, .9]], 'sawtooth', .22), processo: () => beep([[147, .4], [139, .6]], 'sawtooth', .08), bottone: () => beep([[880, .1], [0, .1], [880, .1]], 'square', .06), finale: () => beep([[523, .15], [523, .1], [523, .1], [659, .2], [784, .2], [1047, .6]]), alarm: () => beep([[880, .15], [440, .15], [880, .15], [440, .3]], 'sawtooth', .16) };
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
let lock; async function stayAwake() { try { if (!document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => net && stayAwake());

/* ---------- ingresso ---------- */
const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
function vHome() {
  return `${langs()}<div class="hero"><div class="thread"></div><button class="ball ${L.bop ? 'hit' : ''}" data-a="bop" data-k="b${bopN}">${bopN ? tx(BOPS[(bopN - 1) % BOPS.length]) : _('Ci stai già pensando.', 'You\'re already thinking about it.')}</button><h1 class="sign">${_('NON<br>TOCCARE<br><b>NIENTE!</b>', 'DON\'T<br>TOUCH<br><b>ANYTHING!</b>')}</h1></div>
  <div class="grow"></div>
  ${btn('create', _('Apri la casa', 'Open the house'), 'red')}${btn('solo', '🎮 ' + _('Prova da solo', 'Try it alone'), 'alt')}
  <form class="row" data-f="code"><input type="text" id="code" aria-label="${_('Codice della stanza', 'Room code')}" placeholder="${_('Hai un codice?', 'Got a code?')}" maxlength="6" autocomplete="off" autocapitalize="characters"><button class="btn alt" style="width:auto">${_('Entra', 'Join')}</button></form>`;
}
// Regole: quattro righe, niente di più
const vRules = () => `<div class="in"><div class="row"><h2 class="grow">${_('In breve', 'In short')}</h2><button class="chip em" data-a="closesheet" aria-label="${_('Chiudi', 'Close')}">✕</button></div>
  ${[['💣', _('I bambini bruciano la miccia. Gli adulti la salvano.', 'Kids burn the fuse. Adults save it.')], ['🃏', _('Ogni turno giochi una carta, di nascosto.', 'Each round you play one card, in secret.')], ['👉', _('Poi si accusa: chi è stato?', 'Then you accuse: who did it?')], ['🤫', _('Hai una missione segreta. A volte è tradire.', 'You have a secret mission. Sometimes it\'s betrayal.')], ['📷', _('Le foto danno poteri. 🔴 brucia, 🔵 salva.', 'Photos give powers. 🔴 burns, 🔵 saves.')]].map(([e, t]) => `<div class="vig"><i>${e}</i><p>${t}</p></div>`).join('')}${btn('closesheet', _('Capito', 'Got it'), 'red')}</div>`;
function vJoin() {
  return `${langs()}<h2 class="c">${_('Come ti chiami?', 'What\'s your name?')}</h2><input type="text" id="name" maxlength="14" autocomplete="off" aria-label="${_('Nome', 'Name')}" placeholder="${_('Nome', 'Name')}" value="${esc(me.name)}">${L.err ? `<p class="net">${esc(tx(L.err))}</p>` : ''}
  <h2 class="c">${_('Chi sei?', 'Who are you?')}</h2><div class="sides">
  <button class="side b" data-a="go" data-v="bambino"><i>😈</i><b>${_('Bambino', 'Kid')}</b>${_('Fai saltare tutto', 'Blow it all up')}</button>
  <button class="side a" data-a="go" data-v="adulto"><i>🧹</i><b>${_('Adulto', 'Adult')}</b>${_('Salva la cena', 'Save dinner')}</button></div>
  ${L.create || L.solo ? '' : `<div class="grow"></div><button class="lnk" data-a="tv">${_('Questo schermo fa da tabellone', 'Use this screen as the board')}</button>`}`;
}
const link = () => location.origin + location.pathname + (q.get('b') ? '?b=' + encodeURIComponent(q.get('b')) : '') + '#' + net.code;
let qrC = {}; function qr() { const u = link(); if (!qrC[u]) { const c = qrcode(0, 'M'); c.addData(u); c.make(); qrC[u] = c.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } return `<div class="qr" role="img" aria-label="QR code">${qrC[u]}</div>`; }

function vLobby(S, p) {
  const boss = isBoss(S), ps = present(S), k = ps.filter(kid).length, ok = ps.length > 1 && k && k < ps.length;
  return `<h2 class="c">${_('Inquadrate!', 'Scan me!')}</h2>${qr()}<div class="code" aria-label="${_('Codice stanza', 'Room code')}">${net.code}</div>${net.proven() ? '' : `<p class="c sm" id="linea">${Date.now() - net.born < 9000 ? _('🟡 Provo la linea…', '🟡 Testing the line…') : _('🔴 La linea non va. Prova con i dati mobili.', '🔴 No line. Try mobile data.')}</p>`}
  <div class="folla">${ps.map(x => `<button class="${x.role}" ${x.id === pid ? 'data-a="flip"' : 'disabled'}>${x.av} ${esc(x.name)} ${kid(x) ? '😈' : '🧹'}</button>`).join('')}</div>
  <div class="grow"></div>${boss ? (ok ? btn('start', _('Accendi la miccia', 'Light the fuse'), 'red') : `<p class="wait">${ps.length < 2 ? _('Aspetto gli altri…', 'Waiting for the others…') : k ? _('Manca un adulto 🧹', 'You need an adult 🧹') : _('Manca un bambino 😈', 'You need a kid 😈')}</p>`) : `<p class="wait">${_('Si parte quando ci siete tutti', 'We start when everyone\'s in')}</p>`}
  ${tv ? '' : `<div class="row mid"><button class="chip" data-a="share">🔗 ${_('Link', 'Link')}</button><button class="chip" data-a="opz">⚙️ ${esc(placeTitle(S, lang))}</button></div>`}`;
}
// Facoltativo: posto, durata e cose inventate da voi
function vOpz(S) {
  L.ex ||= { kind: 'creatura', emoji: PROMPTS.creatura.em[0], ...(S.extra[pid] || {}) }; const V = L.ex, tile = (id, e, t) => `<button class="place" data-a="place" data-v="${id}" aria-pressed="${S.place === id}"><i>${e}</i>${esc(t)}</button>`;
  return `<div class="in"><div class="row"><h2 class="grow">${_('Dove siamo?', 'Where are we?')}</h2><button class="chip em" data-a="closesheet" aria-label="${_('Chiudi', 'Close')}">✕</button></div>
  <div class="places">${Object.entries(PLACES).map(([id, o]) => tile(id, o.e, tx(o.t))).join('')}${S.custom ? tile('mio', '✨', S.custom.t) : ''}<button class="place new" data-a="custom"><i>✏️</i>${_('Inventalo', 'Make one up')}</button></div>
  ${isBoss(S) ? `<h3>${_('Quanto si gioca?', 'How long?')}</h3><div class="row dur">${LENGTHS.map((n, i) => `<button class="chip" data-a="rounds" data-v="${n}" aria-pressed="${S.rounds === n}">${['5', '10', '15'][i]} min</button>`).join('')}</div>` : ''}
  <h3>${_('Porta qualcuno in casa', 'Bring someone along')}</h3><form class="col" data-f="extra"><div class="chips mid">${Object.values(PROMPTS).flatMap(q => q.em.slice(0, 5)).map(e => `<button type="button" class="chip em" data-a="exem" data-v="${e}" aria-pressed="${V.emoji === e}">${e}</button>`).join('')}</div>
  <input type="text" id="exn" maxlength="24" autocomplete="off" aria-label="${_('Nome', 'Name')}" placeholder="${tx(PROMPTS[V.kind].ex[0])}" value="${esc(V.name || '')}"><h3>${_('Il tuo disastro', 'Your disaster')} ☄️</h3><input type="text" id="exd" maxlength="28" autocomplete="off" aria-label="${_('Disastro', 'Disaster')}" placeholder="${tx(DISASTERS[1])}" value="${esc(V.dis || '')}"><button class="btn red">${_('Fatto', 'Done')}</button></form></div>`;
}
const vCustom = S => `<div class="in"><div class="row"><h2 class="grow">${_('Il vostro posto', 'Your place')}</h2><button class="chip em" data-a="closesheet" aria-label="${_('Chiudi', 'Close')}">✕</button></div><form class="col" data-f="custom"><input type="text" id="cname" maxlength="30" autocomplete="off" aria-label="${_('Nome del posto', 'Name of the place')}" placeholder="${_('Il sottomarino di zia Pina', 'Aunt Pina\'s submarine')}">
  ${[['la cucina', 'the kitchen'], ['la pista da ballo', 'the dance floor'], ['la sala interrogatori', 'the interrogation room'], ['la piscina di gelatina', 'the jelly pool'], ['il tetto', 'the roof'], ['il ripostiglio segreto', 'the secret closet']].map((x, i) => `<div class="row"><span style="font-size:27px">${['🍳', '🍽️', '🛋️', '🛁', '❄️', '🧥'][i]}</span><input type="text" class="cr" maxlength="26" autocomplete="off" aria-label="${_('Stanza', 'Room')} ${i + 1}" placeholder="${tx(x)}"></div>`).join('')}<button class="btn red">${_('Si va qui', 'Let\'s go')}</button></form></div>`;
/* ---------- pezzi comuni ---------- */
const isBoss = S => net?.solo || pid === S.host || pid === S.owner;
const names = (S, ids) => ids.map(i => S.players[i]).filter(Boolean).map(p => esc(p.name)).join(_(' e ', ' and '));
const kid = p => p?.role === 'bambino';
// Occhi a palla per tutti: qualunque emoji diventa un personaggio
const mon = (e, c = '', st = {}) => `<span class="mon ${c} ${Object.keys(st).join(' ')}" aria-hidden="true"><b class="eyes"><i></i><i></i></b><span class="emo">${e}</span></span>`;
// Ruolo e missione: una carta sola
const carta = (S, p) => { const R = roleOf(p); return R ? `<div class="io ${p.role}"><div class="mon0 wob">${R.e}</div><h2>${esc(tx(R.n))}</h2><p>«${esc(tx(R.b))}»</p><div class="mis"><small>${_('Missione segreta', 'Secret mission')} 🤫</small><b>${esc(tx(secretText(S, p.secret)))}</b></div></div>` : ''; };
const SPL = [['ZAC!', 'ZAP!'], ['CRASH!', 'CRASH!'], ['OPS.', 'OOPS.'], ['TIÈ!', 'TAKE THAT!'], ['SGNACK!', 'CRUNCH!'], ['FATTO.', 'DONE.']];
function splat(t) { const d = document.createElement('div'); d.className = 'splat'; d.textContent = t || tx(rand(SPL)); document.body.append(d); setTimeout(() => d.remove(), 900); beep([[rand([220, 330, 440]), .09], [rand([523, 659, 784]), .2]], 'square', .08); }
const rn = R => cap(_(R.n, R.en));
function house(S) {
  return `<div class="house"><div class="roof">${esc(placeTitle(S, lang))}</div><div class="rooms">${ROOMS.map(r => { const R = roomOf(S, r); return `<div class="room"><span class="toks">${S.ents.filter(e => e.room === r && !e.hid).map(e => `<span class="tok ${Object.keys(e.st).join(' ')}" data-k="${e.id}">${e.emoji}<u>${Object.keys(e.st).filter(s => !['gigante', 'rotto', 'mangiato'].includes(s)).slice(0, 2).map(s => STATES[s][0]).join('')}</u></span>`).join('')}</span>${R.e} ${esc(rn(R))}</div>`; }).join('')}</div></div>`;
}
// La miccia: a sinistra la bomba, a destra la scintilla che le corre incontro
const fuse = (S, big) => `<div class="fuse ${big ? 'bigf' : ''} ${S.fuse < 25 ? 'hot' : ''}" role="img" aria-label="${_('Miccia', 'Fuse')}: ${Math.round(S.fuse)}%"><span>${S.boom ? '💥' : '💣'}</span><div><i style="width:${S.dark === S.round ? 100 : Math.max(0, S.fuse)}%">${S.dark === S.round ? '<b>❓</b>' : S.boom ? '' : '<b>🔥</b>'}</i></div></div>`;
function top(S, p) {
  const P = S.phase;
  return `<header class="top">${fuse(P.n === 'passo' ? { ...S, boom: 0, fuse: S.result.before } : S)}<button class="menu" data-a="menu" aria-label="${_('La mia carta e menu', 'My card and menu')}">${roleOf(p)?.e || '☰'}</button>${['mosse', 'processo'].includes(P.n) && !S.moves[pid]?.v ? '<div class="time" aria-hidden="true"><i id="tbar"></i></div>' : ''}</header>${net.online() ? '' : `<p class="net">${_('Linea caduta. Riprovo.', 'Line dropped. Retrying.')}</p>`}`;
}
// Chi manca: solo facce
const waitTxt = S => { const w = waiting(S); return w?.length ? '⏳ ' + w.slice(0, 8).map(p => p.av).join(' ') : ''; };
const tap = (S, html, c = '') => `<button class="tutto ${c}" data-a="ready">${html}</button>`;

/* ---------- fasi: una sola cosa per schermata ---------- */
function vCarta(S, p) {
  if (!p.per) return `<h2 class="c">${_('Come stai?', 'How are you?')}</h2><div class="moods">${Object.entries(MOODS).map(([k, m]) => `<button data-a="mood" data-v="${k}"><i>${m[0]}</i>${tx(m[1])}</button>`).join('')}</div>`;
  return `<p class="c forte">${_('Copri lo schermo!', 'Cover your screen!')}</p>${carta(S, p)}<div class="grow"></div>${S.ready[pid] ? `<p class="wait">${waitTxt(S)}</p>` : btn('ready', _('Capito', 'Got it'), 'red')}`;
}
const AN0 = { vola: 'volavia', gigante: 'incastro', libero: 'corre', balla: 'trenino', bagnato: 'scivola', fuoco: 'x', colla: 'x' };
const vEvento = S => tap(S, `${S.round >= S.rounds ? `<span class="turno">${_('Ultimo turno!', 'Last round!')}</span>` : ''}${stage(S, { an: AN0[S.trouble.s], x: S.trouble.x, y: S.trouble.i, ro: S.trouble.r })}<b class="tit">${esc(tx(S.trouble.h))}!</b>`);

function vMosse(S, p) {
  if (S.moves[pid]?.v) return `<div class="solo1"><div class="mon0 wob">${kid(p) ? '😇' : '🙄'}</div><b class="tit">${_('Faccia innocente!', 'Look innocent!')}</b><p class="wait">${waitTxt(S)}</p></div>`;
  return `<h2 class="c">${kid(p) ? _('Che combini?', 'What will you do?') : _('Che fai?', 'What will you do?')}</h2><div class="carte">${p.cards.map(c => { const b = kid(p) || c.sly, sp = ['ab', 'caos'].includes(c.k); return `<button class="carta ${sp ? 'sp' : b ? 'br' : 'sv'}" data-a="gioca" data-v="${c.i}"><i>${c.e}</i><b>${esc(tx(c.l))}<small>${sp ? _('Una volta sola', 'One use') : (c.sly ? '🤫 ' : '') + (b && !['insabbia', 'ripara', 'fuori'].includes(c.k) ? '🔥' : '🧯').repeat(c.f)}${c.x === S.trouble.e ? ' 🚨' : ''}</small></b>${c.m && !sp ? mon(c.m) : ''}</button>`; }).join('')}</div>`;
}
// Teatrino: ogni regola del motore ha la sua animazione
const ANIM = { corre: 'run', trascina: 'run2', segue: 'chase', puzza: 'flee', offeso: 'run', volavia: 'fly', mangia: 'eat', bis: 'pop', cade: 'fall', cadesu: 'drop', schiaccia: 'squash', incastro: 'grow', trenino: 'dance', danzarotta: 'dance', serenata: 'dance', spettegola: 'dance', nevicata: 'freeze', scivola: 'flee', scioglie: 'melt', dorme: 'sleep', caos: 'boom', foto: 'pop', ruolo: 'fermo' };
const stage = (S, s) => `<span class="stage an-${ANIM[s.an] || 'shake'}"><span class="bg" aria-hidden="true">${s.ro ? roomOf(S, s.ro).e : '🎄'}</span><span class="act">${mon(s.x || s.i, 'x')}${s.y ? mon(s.y, 'y') : ''}</span></span>`;
// Il pasticcio: stesso momento e stessa scena per tutti. Prima la causa, poi il botto e il titolo
const since = S => net.now() - S.phase.at;
const vConto = S => { const n = 3 - Math.floor(Math.max(0, since(S) - 200) / 1000); return `<div class="solo1"><p class="tit">${_('Guardate tutti!', 'Everybody look!')}</p><div class="conto" data-k="c${n}">${n > 0 ? n : '👀'}</div></div>`; };
const LINKS = [['', ''], ['E allora…', 'And so…'], ['E quindi…', 'And then…']];
const vPasso = S => { const i = S.phase.i, s = S.steps[i]; return `<div class="scena" data-k="p${i}"><p class="poi">${tx(LINKS[i] || LINKS[2])}&nbsp;</p><div class="palco">${stage(S, s)}<span class="bam">${bam(s)[1]}</span></div><b class="tit dopo">${esc(tx(s.h))}!</b></div>`; };
function vFermo(S) {
  const R = S.result, late = since(S) > 2300, d = R.after - R.before, bad = d < -1;
  return `<div class="scena"><div class="flash" data-k="flash"></div><div class="foto"><span>${R.who.map(z => mon(z.e, '', z.st)).join('')}</span></div><b class="tit">${esc(tx(R.h))}</b>
  ${fuse({ ...S, boom: late && S.boom, fuse: late ? R.after : R.before, dark: 0 }, 1)}<p class="tit giu ${late ? '' : 'inv'} ${bad ? 'male' : 'bene'}">${S.dark === S.round ? '❓' : bad ? _('Miccia più corta!', 'Shorter fuse!') : d > 1 ? _('Miccia più lunga!', 'Longer fuse!') : _('Miccia ferma!', 'Fuse holds!')}</p>
  ${R.side.length ? `<div class="lati">${R.side.map(x => `<span>${x.e} ${esc(tx(x.h))}</span>`).join('')}</div>` : ''}</div>`;
}
const vBotto = () => `<div class="solo1"><div class="boomx">💥</div><b class="tit gig">${_('BOTTO!', 'BANG!')}</b></div>`;
function vProcesso(S, p) {
  const P = S.phase, v = S.ballots[pid];
  return `<h2 class="c huge2">${esc(tx(P.q))}</h2>${P.who === pid ? `<div class="read">${_('Sei stato TU. Nega!', 'It was YOU. Deny it!')}</div>` : ''}<div class="tgts on facce">${present(S).filter(x => x.id !== pid).map(x => `<button class="tgt" data-a="vote" data-v="${x.id}" aria-pressed="${v === x.id}">${mon(x.av)}${esc(x.name)}</button>`).join('')}</div>${v ? `<p class="wait">${waitTxt(S)}</p>` : ''}`;
}
const vPre = (S, p) => `<div class="solo1"><div class="mon0 wob">📱</div><b class="tit">${_('Telefoni sul tavolo. Mani in alto!', 'Phones on the table. Hands up!')}</b></div>`;
function vBottone(S) {
  const h = S.touch[pid] || L.touched, n = Math.floor((net.now() - S.phase.at) / 3200), l = LURES[(n + (S.players[pid]?.ord || 0) * 2) % LURES.length];
  return `<div class="live ${h ? 'hit' : ''}" data-touch="1">${h ? `<h2 style="font-size:46px">${_('HAI<br>TOCCATO!', 'YOU<br>TOUCHED IT!')}</h2>` : `<div class="ball" style="display:grid;place-items:center">${_('NON<br>TOCCARE', 'DON\'T<br>TOUCH')}</div><div class="lure pop" data-k="${n}">${n ? `<span style="font-size:32px">${l[0]}</span><br>${tx(l[1])}<br><b>${tx(l[2])}</b>` : _('Mani in alto!', 'Hands up!')}</div>`}</div>`;
}
function vEsito(S, p) {
  const P = S.phase, av = i => S.players[i]?.av || '❓', nn = i => esc(S.players[i]?.name || '');
  if (P.t === 'bottone') return tap(S, `<span class="mon0 pop">${P.hit.map(av).join('') || '🧊'}</span><b class="tit">${P.hit.length ? _(`${names(S, P.hit)}: ${P.hit.length > 1 ? 'avete' : 'hai'} toccato!`, `${names(S, P.hit)}: you touched it!`) : _('Nessuno ha toccato. Inquietante.', 'Nobody touched it. Creepy.')}</b>`);
  if (since(S) < 2300) return `<div class="solo1"><b class="tit">${_('È stato…', 'It was…')}</b><div class="facciona">${present(S).map(x => x.av).join('')}</div></div>`;
  return tap(S, `${mon(av(P.who), 'gig pop')}<b class="tit">${P.ok ? _(`Beccato! È stato ${nn(P.who)}`, `Busted! It was ${nn(P.who)}`) : P.sh ? _(`È stato ${nn(P.who)}, ma paga ${nn(P.fall)}`, `It was ${nn(P.who)}, but ${nn(P.fall)} pays`) : _(`Sbagliato! È stato ${nn(P.who)}`, `Wrong! It was ${nn(P.who)}`)}</b>${P.pen ? `<em>${nn(P.fall)}: ${esc(tx(P.pen))}</em>` : ''}`, P.ok ? 'ok' : 'ko');
}
function vFinale(S, p) {
  const P = S.phase, ps = present(S).sort((a, b) => b.stars - a.stars);
  return `<div class="big pop ${P.boom ? 'boomx' : 'mon0'}">${P.fin[0]}</div><h2 class="c huge2">${esc(tx(P.fin[1]))}</h2><p class="c forte">${esc(tx(P.fin[2]))}</p>
  <ol class="rank">${ps.map((x, i) => { const R = roleOf(x); return `<li><i>${x.av}</i><span><b>${i ? '' : '🥇 '}${esc(x.name)}</b><small>${R ? R.e + ' ' + esc(tx(R.n)) : ''}</small><small class="${traitor(x.secret) ? 'trad' : ''}">${x.won ? '✅' : '❌'} ${esc(tx(x.secTxt))}</small></span><strong>${x.stars}</strong></li>`; }).join('')}</ol>
  ${isBoss(S) ? btn('again', _('Rivincita!', 'Rematch!'), 'red') : ''}`;
}
const VIEWS = { lobby: vLobby, inventa: vCarta, evento: vEvento, mosse: vMosse, conto: vConto, passo: vPasso, fermo: vFermo, botto: vBotto, processo: vProcesso, bottone_pre: vPre, bottone: vBottone, esito: vEsito, finale: vFinale };
function vTv(S) {
  const P = S.phase; if (P.n === 'lobby') return vLobby(S, null); if (P.n === 'finale') return vFinale(S, null);
  const h = { inventa: _('Chi siete stasera?', 'Who are you tonight?'), evento: tx(S.trouble?.h), mosse: _('Tutti tramano…', 'Everyone\'s plotting…'), botto: _('BOTTO!', 'BANG!'), processo: tx(P.q), bottone_pre: _('Mani in alto!', 'Hands up!'), bottone: _('NON TOCCARE', 'DON\'T TOUCH'), esito: _('Verdetto', 'Verdict'), passo: tx(S.steps?.[P.i]?.h), conto: _('Guardate tutti!', 'Everybody look!') }[P.n];
  if (P.n === 'conto') return vConto(S); if (P.n === 'fermo') return vFermo(S); if (P.n === 'passo') return vPasso(S); if (P.n === 'esito') return vEsito(S, null); if (P.n === 'botto') return vBotto(S);
  return `${S.round ? fuse(S, 1) : ''}${P.n === 'passo' ? stage(S, S.steps[P.i]) : ''}<h2 class="c" style="font-size:52px">${esc(h || '')}</h2>${S.round && P.n !== 'passo' ? house(S) : ''}`;
}

/* ---------- menu ---------- */
function vSheet(S, p) {
  const run = S.phase.n !== 'lobby' && S.phase.n !== 'finale', b = (a, t, x = '') => `<button class="chip" data-a="${a}" ${x}>${t}</button>`;
  return `<div class="in">${run ? carta(S, p) : ''}${btn('menu', _('Torna al gioco', 'Back to the game'), 'red')}
  <div class="chips mid">${run ? b('pause', '⏸️ ' + _('Pausa', 'Pause')) : ''}${b('sound', sound ? '🔊' : '🔇', `aria-label="${_('Suoni', 'Sound')}"`)}${b('rules', '❓ ' + _('Regole', 'Rules'))}${run && isBoss(S) ? b('next', '⏭️ ' + _('Avanti', 'Skip')) : ''}${b('leave', '🚪 ' + _('Esci', 'Leave'))}</div>${langs()}
  ${net.solo ? '' : `<details><summary>${_('Fai entrare qualcuno', 'Let someone in')}</summary>${qr()}<div class="code" style="color:var(--rosso)">${net.code}</div></details>${isBoss(S) && present(S).length > 1 ? `<details><summary>${_('Togli qualcuno', 'Remove someone')}</summary><div class="chips mid">${present(S).filter(x => x.id !== pid).map(x => b('kick', esc(x.name), `data-v="${x.id}"`)).join('')}</div></details>` : ''}`}</div>`;
}

/* ---------- oggetti da foto ---------- */
const bag = itemsUI({ lang: () => lang, root: document.body, state: () => net?.S, me: () => (tv ? '' : pid), send: a => net?.do(a), room: r => rn(roomOf(net.S, r)) });
/* ---------- orchestra ---------- */
const orch = musicUI({ lang: () => lang, net: () => net, me: () => (tv ? '' : pid), audio: () => ac, sound: () => sound, before: document.querySelector('#sheet') });
/* ---------- ciclo di disegno ---------- */
let lastKey = '';
// Rumori e cambi di scena agganciati all'orologio comune, non a quando arriva il messaggio
let timers = [];
function pasticcio(S) {
  timers.forEach(clearTimeout); timers = []; const P = S.phase, at = (ms, f) => { const w = P.at + ms - net.now(); if (w > -400) timers.push(setTimeout(() => { if (net?.S?.phase.at === P.at) { f(); render(); } }, Math.max(0, w))); };
  if (P.n === 'conto') { [200, 1200, 2200].forEach(t => at(t, () => play('tic'))); at(3200, () => play('via')); }
  if (P.n === 'passo') { const b = bam(S.steps[P.i]); at(1100, () => { play(b[0]); buzz(b[0] === 'crash' || b[0] === 'sbonk' ? [90, 40, 90] : 35); }); }
  if (P.n === 'fermo') { at(0, () => play('clic')); const d = S.result.after - S.result.before; at(2300, () => play(d < -1 ? 'giu' : 'su')); }
  if (P.n === 'esito' && P.t === 'processo') { at(0, () => play('rullo')); at(2300, () => { play(P.ok ? 'tada' : 'giu'); buzz(P.ok ? [60, 40, 160] : 80); }); }
  if (P.n === 'esito' && P.t === 'bottone') at(0, () => play(P.hit.length ? 'giu' : 'su'));
}
function render() { document.documentElement.lang = lang; draw(); try { bag.render(); traduci(lang); } catch (e) { console.error(e); } }
function draw() {
  if (!net) { document.body.className = me.role && L.scr === 'join' ? me.role : ''; paint(app, L.scr === 'join' ? vJoin() : vHome()); paint($('#sheet'), L.sheet === 'rules' ? vRules() : ''); return; }
  const S = net.S, p = S?.players[pid];
  if (!S || (!p && !tv)) { document.body.className = ''; paint(app, `<h2>${_('Busso alla porta…', 'Knocking…')}</h2><p class="wait">${!net.online() ? _('Cerco la linea.', 'Looking for a line.') : S ? _('Mi siedo a tavola.', 'Taking a seat.') : _('Aspetto che qualcuno apra.', 'Waiting for someone to open.')}</p>${Date.now() - net.born > 12000 ? `<div class="card adu">${net.online() ? _('Nessuno risponde. Controlla il codice, e che un telefono già in partita abbia lo schermo acceso.', 'No answer. Check the code, and that a phone already in the game has its screen on.') : _('Non riesco a collegarmi. Prova con i dati mobili al posto del Wi-Fi.', 'Can\'t connect. Try mobile data instead of Wi-Fi.')}</div><button class="lnk" data-a="leave">${_('Torna all\'inizio', 'Back to start')}</button>` : ''}`); return; }
  if (p?.gone) { leave(); return; }
  const key = phaseKey(S) + S.game;
  if (key !== lastKey) { const first = !lastKey; lastKey = key; L = { sheet: S.phase.n === 'lobby' ? false : L.sheet }; if (['bottone', 'bottone_pre'].includes(S.phase.n)) L.sheet = false; scrollTo(0, 0); if (!first) { (SND[S.phase.n] || (() => {}))(); pasticcio(S); if (['evento', 'mosse', 'processo', 'botto', 'conto'].includes(S.phase.n)) buzz(60); } }
  document.body.className = (tv ? 'tv ' : '') + (net.solo ? 'solo ' : '') + (S.phase.n === 'lobby' || tv ? '' : p.role + ' f-' + S.phase.n);
  let h = tv ? vTv(S) : `<section class="col grow" data-k="${key}">${S.round && !['bottone', 'bottone_pre', 'botto', 'finale', 'conto', 'fermo'].includes(S.phase.n) ? top(S, p) : ''}${VIEWS[S.phase.n](S, p)}</section>${net.solo && S.phase.n !== 'bottone' ? vSeats(S) : ''}`;
  if (S.pause) h += `<div class="pausa" data-k="pausa"><div class="big">🍽️</div><h2>${_('Si mangia.', 'Dinner time.')}</h2><p>${esc(S.pause.by)} ${_('ha fermato il tempo.', 'stopped the clock.')}</p>${tv ? '' : btn('resume', _('Riprendiamo', 'Back to it'))}</div>`;
  paint(app, h); paint($('#sheet'), L.sheet === 'rules' ? vRules() : L.sheet === 'custom' && S.phase.n === 'lobby' ? vCustom(S) : L.sheet === 'opz' && S.phase.n === 'lobby' ? vOpz(S) : L.sheet && !['custom', 'opz'].includes(L.sheet) && p ? vSheet(S, p) : ''); clock();
  for (const f of S.feed) if (f.id > feedSeen) { if (feedSeen) toast(tx(f.t)); feedSeen = f.id; } if (!feedSeen) feedSeen = 1;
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
const vSeats = S => { const o = pid === net.seats.bambino ? 'adulto' : 'bambino'; return `<button class="seats" data-k="seats" data-a="see" data-v="${o}">🔄 ${o === 'bambino' ? _('Fai il bambino', 'Be the kid') : _('Fai l\'adulto', 'Be the adult')}</button>`; };
function leave() { pid = home;  const n = net; net = null; if (n) { n.do({ t: 'leave' }); setTimeout(() => n.stop(), 900); } store.set('ntn-room', ''); history.replaceState(null, '', location.pathname + location.search); L = {}; lastKey = ''; paint($('#sheet'), ''); render(); }
function keep() { if (L.ex && $('#exn')) { L.ex.name = $('#exn').value; L.ex.dis = $('#exd').value; } }
const ACT = {
  lang(v) { lang = v; store.set('ntn-lang', v); }, go(v) { me.role = v; ACT.enter(); }, gioca(v) { net.do({ t: 'move', i: +v }); buzz(30); splat(); }, opz() { L.sheet = 'opz'; }, exem(v) { keep(); L.ex.emoji = v; L.ex.kind = Object.keys(PROMPTS).find(k => PROMPTS[k].em.includes(v)); }, mood(v) { net.do({ t: 'mood', v }); splat(MOODS[v][0]); }, 
  bop() { bopN++; L.bop = 1; beep([[180 + bopN * 40, .2]], 'square', .07); buzz(25); },
  create() { L = { scr: 'join', create: 1 }; }, solo() { L = { scr: 'join', solo: 1 }; }, see(v) { pid = net.see(v); L = {}; lastKey = ''; scrollTo(0, 0); splat('👀'); }, av(v) { me.av = v; }, role(v) { me.role = v; L.err = ''; },
  enter() {
    me.name = $('#name').value.trim() || (L.solo ? _('Tu', 'You') : ''); if (!me.name) { L.err = ['Prima il nome. Anche finto.', 'Name first. A fake one will do.']; render(); $('#name').focus(); return; } 
    store.set('ntn-name', me.name); store.set('ntn-av', me.av); store.set('ntn-role', me.role);
    if (L.solo) return playSolo();
    if (L.create) { const code = newCode(), S = newState(crypto.getRandomValues(new Uint32Array(1))[0], code); connect(code, S); } else connect(L.code);
  },
  tv() { L.tv = 1; connect(L.code); }, menu() { L.sheet = !L.sheet; }, rules() { L.sheet = 'rules'; $('#sheet').scrollTop = 0; }, custom() { if (!tv) L.sheet = 'custom'; }, closesheet() { L.sheet = false; },
  async share() { const u = link(); try { if (navigator.share) await navigator.share({ title: _('NON TOCCARE NIENTE!', 'DON\'T TOUCH ANYTHING!'), text: _('Entra in casa. Non toccare niente.', 'Come in. Don\'t touch anything.'), url: u }); else { await navigator.clipboard.writeText(u); toast(_('Link copiato', 'Link copied')); } } catch {} },

  flip() { net.do({ t: 'role', role: me.role = kid(net.S.players[pid]) ? 'adulto' : 'bambino' }); }, place(v) { keep(); net.do({ t: 'place', v }); }, rounds(v) { net.do({ t: 'rounds', v: +v }); }, start() { net.do({ t: 'start' }); }, oggetti() { net.do({ t: 'oggetti', v: !!net.S.noItems }); },
  ready() { net.do({ t: 'ready', ph: phaseKey(net.S) }); }, next() { L.sheet = false; net.do({ t: 'next', ph: phaseKey(net.S) }); },
  vote(v) { net.do({ t: 'vote', v }); },
  pause() { net.do({ t: 'pause' }); L.sheet = false; }, resume() { net.do({ t: 'resume' }); }, sound() { sound = !sound; store.set('ntn-mute', sound ? '0' : '1'); },
  kick(v) { net.do({ t: 'kick', who: v }); }, again() { net.do({ t: 'again' }); }, leave,
};
document.addEventListener('click', e => { wakeAudio(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; ACT[b.dataset.a]?.(b.dataset.v); if (b.dataset.a !== 'leave') { stayAwake(); render(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'code') { const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 6) L = { scr: 'join', code: c }; else toast(_('Il codice ha 6 lettere.', 'The code has 6 letters.')); }
  if (f === 'extra') { keep(); net.do({ t: 'extra', ...L.ex, lang }); L.sheet = false; toast(_('Aggiunto alla casa', 'Added to the house')); }
  if (f === 'custom') { net.do({ t: 'custom', lang, name: $('#cname').value, r: [...document.querySelectorAll('.cr')].map(i => i.value) }); L.sheet = false; }
  render(); scrollTo(0, 0);
});
document.addEventListener('pointerdown', e => {

  if (e.target.closest('[data-touch]') && !L.touched && net.now() - net.S.phase.at > 2500) { L.touched = 1; net.do({ t: 'touch' }); SND.alarm(); buzz([200, 80, 200, 80, 400]); render(); }
});

document.addEventListener('contextmenu', e => { if (e.target.closest('[data-touch]')) e.preventDefault(); });
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{6}$/.test(c) && c !== net?.code) location.reload(); });

const hash = location.hash.slice(1).toUpperCase();
if (/^[A-Z]{6}$/.test(hash)) { L = { scr: 'join', code: hash }; if (store.get('ntn-room') === hash && me.name && store.get('ntn-role')) { me.role = store.get('ntn-role'); connect(hash); } }
render();
if (local) window.__ntn = { orch, FX, BAM, wakeAudio, get ac() { return ac; }, get net() { return net; }, get L() { return L; } };
