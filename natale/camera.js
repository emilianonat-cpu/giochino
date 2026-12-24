// Fotocamera, mano da 3 e uso dei poteri. Autonomo: stile incluso, nessuna dipendenza dall'interfaccia del gioco.
// const ui = itemsUI({ root, state: () => S, me: () => mioId, send: a => ..., room: r => 'in cucina', lang: () => 'it' }); ui.render() a ogni nuovo stato.
import { CATS, COLS, HAND, resolvePower, checkAdd, checkPlay, targets } from './items.js?v=7';
import { dominantColor } from './color.js?v=7';

// Ogni testo è una coppia [italiano, inglese]
const CAT = { soft: ['🧸', ['Morbido', 'Soft']], hard: ['🪨', ['Duro', 'Hard']], kitchen: ['🍳', ['Cucina', 'Kitchen']], tech: ['🎮', ['Tasti', 'Gadget']], nature: ['🌿', ['Natura', 'Nature']], mystery: ['❓', ['Boh', 'No idea']] };
const COL = { red: ['#d8322f', ['Rosso', 'Red']], blue: ['#2f62d8', ['Blu', 'Blue']], yellow: ['#f2c230', ['Giallo', 'Yellow']], green: ['#2f9a4c', ['Verde', 'Green']], neutral: ['#e4e0d8', ['Chiaro', 'Light']], dark: ['#26242b', ['Scuro', 'Dark']] };
const DESC = {
  soft_red: ['Chi è in testa perde 1 stella. Indovina chi la prende.', 'The leader loses 1 star. Guess who gets it.'], soft_blue: ['Ferma il prossimo attacco contro di te. Sorridi pure.', 'Stops the next attack on you. Feel free to smirk.'],
  soft_yellow: { bambino: ['Al prossimo turno hai una carta in più.', 'Next round you get an extra card.'], adulto: ['Al prossimo turno hai 2 di pazienza in più. Ti serviranno.', 'Next round you get 2 extra patience. You will need them.'] },
  soft_green: ['Toglie un sospetto. Se sei pulito, 1 stella.', 'Clears one suspicion. Already innocent? 1 star.'], soft_neutral: ['Copia l\'ultimo potere del turno prima. Zero idee, massima resa.', 'Copies the last power from the previous round. No ideas needed.'], soft_dark: ['Chi scegli si addormenta e la sua mossa non vale.', 'Your target dozes off and their move doesn\'t count.'],
  hard_red: ['Chi è in testa perde 2 stelle. Niente di personale.', 'The leader loses 2 stars. Nothing personal.'], hard_blue: ['Chi scegli non usa oggetti al prossimo turno.', 'Your target can\'t use items next round.'], hard_yellow: ['Rompe lo scudo di qualcuno che si sentiva al sicuro.', 'Breaks the shield of someone who felt safe.'], hard_green: ['Sei ultimo? 2 stelle di consolazione.', 'In last place? 2 consolation stars.'], hard_neutral: ['Vai alle stelle di chi ti è più vicino. Anche se ne ha meno: controlla.', 'You match the closest score to yours. Even if it\'s lower, so check.'], hard_dark: ['Una stanza resta fuori dai guai per questo turno.', 'One room stays out of trouble this round.'],
  kitchen_red: ['Dopo questo turno, sfida del bottone per tutti.', 'After this round, everyone faces the button.'], kitchen_blue: ['Toglie un sospetto. La coscienza è affar tuo.', 'Clears one suspicion. Your conscience is your problem.'], kitchen_yellow: ['2 stelle a te e 2 a chi scegli. Fatti restituire il favore.', '2 stars for you, 2 for someone you pick. They owe you one.'],
  kitchen_green: { bambino: ['1 stella a tutti i bambini.', '1 star for every kid.'], adulto: ['1 stella a tutti gli adulti.', '1 star for every grown-up.'] }, kitchen_neutral: ['Chi scegli perde un oggetto a caso. Peccato.', 'Your target loses a random item. What a shame.'], kitchen_dark: ['Rubi un oggetto a caso. Tecnicamente è un prestito.', 'You steal a random item. Technically, it\'s borrowing.'],
  tech_red: ['La miccia va al contrario per questo turno.', 'The fuse runs backwards this round.'], tech_blue: ['Mezzo minuto in più per tutti, subito.', 'Half a minute more for everyone, right now.'], tech_yellow: ['Le stelle che guadagni in questo turno valgono doppio.', 'Stars you earn this round count double.'], tech_green: ['Un\'altra foto da scattare.', 'One more photo to take.'], tech_neutral: ['Gli oggetti di chi scegli cambiano colore a caso.', 'Your target\'s items change colour at random.'], tech_dark: ['Al prossimo turno nessuno vede la miccia.', 'Next round nobody can see the fuse.'],
  nature_red: ['Chi ti attacca perde 1 stella. Fai la faccia innocente.', 'Whoever attacks you loses 1 star. Look innocent.'], nature_blue: ['1 stella a tutti, tranne a chi è in testa.', '1 star for everyone except the leader.'], nature_yellow: ['3 stelle. Così, senza merito.', '3 stars. For doing nothing at all.'], nature_green: ['1 stella al prossimo turno e 1 a quello dopo.', '1 star next round and 1 the round after.'], nature_neutral: ['Diventa un oggetto «Boh» del colore che vuoi.', 'Becomes a "No idea" item in any colour you like.'],
  nature_dark: { bambino: ['Al prossimo turno chi scegli parte con qualcosa in meno.', 'Next round your target starts with something missing.'], adulto: ['Al prossimo turno chi scegli ha una carta o una pazienza in meno.', 'Next round your target has one less card or patience.'] },
  mystery_red: ['Testa o croce: +3 stelle oppure -2.', 'Heads or tails: +3 stars or -2.'], mystery_blue: ['Scegli tu il prossimo momento a tavola.', 'You choose what happens at the table next.'], mystery_yellow: ['Da 1 a 4 stelle. Decide la sorte, non tu.', '1 to 4 stars. Luck decides, not you.'], mystery_green: ['La prossima volta che dovresti perdere stelle, non succede.', 'Next time you should lose stars, you don\'t.'], mystery_neutral: ['Scambi tutti gli oggetti con chi scegli.', 'You swap all your items with someone.'], mystery_dark: ['Chi scegli perde 1 o 2 stelle. Quanto sei cattivo?', 'Your target loses 1 or 2 stars. How mean are you?'],
};
const FUSE = { red: ['🔴 accorcia la miccia', '🔴 shortens the fuse'], blue: ['🔵 allunga la miccia', '🔵 lengthens the fuse'] };
const TB = { processo: ['⚖️ Processo', '⚖️ Trial'], versioni: ['🎙️ Due versioni', '🎙️ Two stories'], bottone: ['🔴 Bottone', '🔴 Button'] };
const WHY = {
  presto: ['Calma: si usa quando tutti scelgono la mossa.', 'Easy: you can use it when everyone picks a move.'], unoperturno: ['Uno per turno. Il tuo l\'hai già usato.', 'One per round. You\'ve had yours.'], bloccato: ['Qualcuno ti ha bloccato gli oggetti per questo turno.', 'Someone has locked your items this round.'], eco: ['Non c\'è ancora niente da copiare.', 'Nothing to copy yet.'], ultimo: ['Funziona solo se sei ultimo. Complimenti, non lo sei.', 'Only works in last place. Congratulations, you\'re not.'], pari: ['Siete già tutti pari.', 'You\'re all level already.'], sano: ['Nessun sospetto su di te. Per ora.', 'Nobody suspects you. Yet.'], manca: ['Questo oggetto non è più nella tua mano.', 'This item is no longer in your hand.'],
  scegli: ['Scegli una persona.', 'Pick a person.'], stanza: ['Scegli una stanza.', 'Pick a room.'], momento: ['Scegli un momento.', 'Pick what\'s next.'], colore: ['Scegli un colore.', 'Pick a colour.'], quanto: ['Scegli quante stelle.', 'Pick how many stars.'],
  scatti: ['Foto finite per questo turno. Al prossimo ne hai un\'altra.', 'No photos left this round. You get another next round.'], giausato: ['Questo potere l\'hai già avuto. Cambia tipo o colore.', 'You\'ve had this power already. Change type or colour.'], doppio: ['Foto già usata.', 'Photo already used.'], foto: ['Foto non riuscita. Riprova.', 'That photo didn\'t work. Try again.'],
};
const NOBODY = { armed: ['Nessuno ha oggetti in mano. Tienilo per dopo.', 'Nobody has any items. Save it for later.'], shielded: ['Nessuno ha uno scudo da rompere. Tienilo per dopo.', 'Nobody has a shield to break. Save it for later.'], player: ['Non c\'è nessun altro in gioco.', 'There\'s nobody else playing.'] };
const UI = {
  ok: ['Ho capito', 'Got it'], wait: ['📷 Ancora un attimo', '📷 Not just yet'], waitT: ['Le foto si fanno durante la partita.', 'Photos happen during the game.'], out: ['📷 Foto finite', '📷 Out of photos'], shot: ['📸 Scatta', '📸 Snap'], shotT: ['Fotografa un oggetto', 'Photograph an object'], fill: ['Riempi il cerchio con l\'oggetto', 'Fill the circle with the object'], prev: ['Anteprima della fotocamera', 'Camera preview'], cancel: ['Annulla', 'Cancel'], phone: ['Usa la fotocamera del telefono', 'Use the phone\'s camera app'], below: ['Usa il pulsante qui sotto per scattare.', 'Use the button below to take a photo.'],
  what: ['Che cos\'è?', 'What is it?'], yours: ['La tua foto', 'Your photo'], type: ['Tipo', 'Type'], color: ['Colore', 'Colour'], full: ['Hai le mani piene. Quale lasci?', 'Your hands are full. Which one goes?'], drop: ['Butta la foto', 'Bin the photo'], turn: ['Trasforma!', 'Transform!'], fresh: ['Nuovo potere', 'New power'], yes: ['Ottimo', 'Excellent'],
  gone: ['Oggetto sparito', 'Item gone'], whatc: ['Che colore diventa?', 'Which colour does it become?'], who: ['Su chi?', 'On whom?'], where: ['Quale stanza?', 'Which room?'], when: ['Quale momento?', 'What\'s next?'], many: ['Quante stelle?', 'How many stars?'], copy: ['Ora copia', 'Now copies'], keep: ['Tienilo', 'Keep it'], use: ['Usa!', 'Use it!'], ready: ['è pronto', 'is ready'], readyT: ['Non dirlo a nessuno: si scopre a fine turno. Ora scegli la tua mossa, con disinvoltura.', 'Tell nobody: it comes out at the end of the round. Now pick your move and act natural.'],
  empty: ['vuoto', 'empty'], useA: ['Usa', 'Use'], photo: ['Foto', 'Photo'], none: ['Finite', 'None left'], have: ['Hai', 'You:'],
};
const CSS = `.of,.of *{box-sizing:border-box}.of{font:inherit;color:#2b1d14}.of button{font:inherit;color:inherit;border:0;cursor:pointer;touch-action:manipulation}.of button:focus-visible{outline:3px solid #1c5fd1;outline-offset:2px}
.of-bar{position:sticky;bottom:0;z-index:5;max-width:560px;margin:0 auto;padding-bottom:calc(8px + env(safe-area-inset-bottom))!important;background:#1f1828;border-radius:18px 18px 0 0;display:flex;gap:8px;align-items:stretch;padding:8px}.of-slot,.of-shot{flex:1;min-width:0;height:76px;border-radius:14px;background:#fff7e8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;font-size:12px;line-height:1.1;overflow:hidden}
.of .of-slot{border:2px solid var(--c,#cbb999)}.of-slot.vuoto{border-style:dashed!important;background:#4a4150;color:#fff4df}.of-slot img{width:40px;height:40px;object-fit:cover;border-radius:8px}.of-slot i{font-style:normal;font-size:28px;line-height:40px}.of-slot span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.of-shot small{font-size:11px;font-weight:600}.of .of-shot{background:#b3261e;color:#fff;font-weight:700}.of-shot b{font-size:22px;line-height:26px}.of .of-shot.fine{background:#7d6b60}
.of-veil{position:fixed;inset:0;z-index:9000;background:rgba(20,10,8,.72);display:flex;align-items:flex-end;justify-content:center}.of-sheet{width:100%;max-width:520px;max-height:100%;overflow:auto;background:#fffaf0;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))}
.of-sheet h2{margin:0 0 8px;font-size:22px;line-height:1.2;text-align:center}.of-sheet h3{margin:12px 0 6px;font-size:15px}.of-sheet p{margin:8px 0;text-align:center;font-size:17px;line-height:1.35}.of-foto{display:block;margin:0 auto;width:132px;height:132px;object-fit:cover;border-radius:18px;border:5px solid var(--c,#cbb999)}.of-foto.e{font-size:72px;line-height:122px;text-align:center;background:#fff}
.of video{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:18px;background:#000}.of-cam{position:relative}.of-cam::after{content:'';position:absolute;inset:22%;border:4px dashed #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.35);pointer-events:none}.of-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.of .of-g button{min-height:62px;border-radius:14px;background:#f3e7d0;border:3px solid transparent;font-size:14px;padding:4px;overflow-wrap:anywhere}.of-g b{display:block;font-size:26px;line-height:30px;font-weight:400}.of .of-g button[aria-pressed=true]{border-color:#2b1d14;background:#fff;font-weight:700}
.of-dot{display:block;width:30px;height:30px;border-radius:50%;margin:0 auto 2px;border:2px solid rgba(0,0,0,.25)}.of-row{display:flex;gap:8px;margin-top:14px}.of-row:last-child{position:sticky;bottom:calc(-16px - env(safe-area-inset-bottom));padding:8px 0 16px;margin-bottom:-16px;background:#fffaf0}.of .of-row button{flex:1;min-height:54px;border-radius:16px;background:#eadbc0;font-size:17px;font-weight:700}.of .of-row .ok{flex:2;background:#1f7a3d;color:#fff}.of .of-row .ok:disabled{background:#7d6b60;cursor:default}.of-msg{min-height:24px;color:#8c1d18;font-weight:700}.of-tag{display:block;text-align:center;font-size:14px;opacity:.75}`;

const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) n === 'on' ? e.addEventListener('click', v) : n === 'css' ? e.style.cssText = v : v != null && v !== false && e.setAttribute(n, v === true ? '' : v); e.append(...k.filter(x => x != null)); return e; };
// Miniature solo su questo telefono; se la memoria del browser è piena o vietata restano finché la pagina è aperta
const mem = {}, KEY = 'ntn-foto-';
const save = (id, u) => { mem[id] = u; try { const old = Object.keys(localStorage).filter(k => k.startsWith(KEY)).sort((a, b) => a < b ? -1 : 1); while (old.length > 23) localStorage.removeItem(old.shift()); localStorage.setItem(KEY + id, u); } catch {} };
const load = id => { if (mem[id]) return mem[id]; try { return localStorage.getItem(KEY + id); } catch { return null; } };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function square(src, w, h) {
  const s = Math.min(w, h), draw = n => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n); return [c, x]; };
  return { thumb: draw(240)[0].toDataURL('image/jpeg', .72), color: dominantColor(draw(48)[1].getImageData(0, 0, 48, 48).data, 48, 48) };
}
export async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try { const i = new Image(); i.src = url; await i.decode(); return square(i, i.naturalWidth, i.naturalHeight); } finally { URL.revokeObjectURL(url); }
}

export function itemsUI({ root, state, me, send, room = r => r, lang = () => 'it' }) {
  if (!document.getElementById('of-css')) document.head.append(el('style', { id: 'of-css' }, CSS));
  const bar = el('div', { class: 'of of-bar' }); root.append(bar);
  let veil = null, stop = null, redraw = null, relang = null, back = null;
  const L = () => lang() === 'en' ? 1 : 0, t = p => p ? p[L()] : '', u = k => t(UI[k]);
  const P = () => state()?.players?.[me()], kid = () => P()?.role === 'bambino';
  const name = pw => L() ? (kid() ? pw.kidNameEn : pw.powerNameEn) : kid() ? pw.kidName : pw.powerName, desc = id => { const d = DESC[id]; return t(Array.isArray(d) ? d : d[kid() ? 'bambino' : 'adulto']); };
  const fuse = k => FUSE[k] && el('span', { class: 'of-tag' }, t(FUSE[k]));
  const pic = (i, cls = '') => { const u = load(i.id); return u ? el('img', { src: u, alt: '', class: cls }) : el(cls ? 'div' : 'i', { class: cls && cls + ' e', 'aria-hidden': 'true' }, CAT[i.c][0]); };
  const close = () => { stop?.(); stop = null; veil?.remove(); veil = redraw = relang = null; back?.isConnected && back.focus(); back = null; };
  const sheet = (label, ...kids) => { stop?.(); stop = null; redraw = relang = null; if (!veil) { back = document.activeElement; veil = el('div', { class: 'of of-veil' }); veil.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); document.body.append(veil); } const s = el('div', { class: 'of-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }, ...kids.filter(Boolean)); veil.replaceChildren(s); s.focus({ preventScroll: true }); return s; };
  const grid = (list, cur, set) => el('div', { class: 'of-g' }, ...list.map(([v, top, txt]) => el('button', { type: 'button', 'aria-pressed': String(v === cur), on: () => set(v) }, top, txt)));
  const cols = (cur, set) => grid(COLS.map(k => [k, el('span', { class: 'of-dot', css: 'background:' + COL[k][0] }), t(COL[k][1])]), cur, set);
  const row = (...b) => el('div', { class: 'of-row' }, ...b), btn = (t, on, cls, off) => el('button', { type: 'button', class: cls, on, disabled: off }, t);
  const note = (h, x) => { sheet(h(), el('h2', {}, h()), el('p', {}, x()), row(btn(u('ok'), close, 'ok'))); relang = () => note(h, x); };

  function shoot() {
    const p = P(); if (!p) return;
    const s = state(); if (['lobby', 'inventa', 'finale'].includes(s.phase.n)) return note(() => u('wait'), () => u('waitT'));
    if ((p.shots ?? 1) < 1) return note(() => u('out'), () => t(WHY.scatti));
    const file = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, 'data-of': 'file' });
    const msg = el('p', { class: 'of-msg', role: 'status' });
    file.addEventListener('change', async () => { if (!file.files[0]) return; try { choose(await readPhoto(file.files[0])); } catch { msg.textContent = t(WHY.foto); } });
    const video = el('video', { playsinline: true, muted: true, 'aria-label': u('prev') }); video.muted = true;
    const go = btn(u('shot'), () => { if (video.videoWidth) choose(square(video, video.videoWidth, video.videoHeight)); }, 'ok', true);
    const sh = sheet(u('shotT'), el('h2', {}, u('fill')), el('div', { class: 'of-cam' }, video), msg, row(btn(u('cancel'), close), go), el('div', { class: 'of-row' }, btn(u('phone'), () => file.click())), file);
    // Fotocamera dentro la pagina: così il telefono arbitro non va in secondo piano mentre si scatta
    relang = shoot; let dead = false, stream = null; stop = () => { dead = true; stream?.getTracks().forEach(t => t.stop()); };
    const fail = () => { if (dead) return; video.parentElement?.remove(); go.remove(); msg.textContent = u('below'); };
    if (!navigator.mediaDevices?.getUserMedia) return fail();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(async st => { stream = st; if (dead || !sh.isConnected) return st.getTracks().forEach(t => t.stop()); video.srcObject = st; await video.play(); go.disabled = false; }).catch(fail);
  }
  function choose(ph) {
    const id = newId(); let c = null, k = ph.color, drop = null, err = '';
    const draw = () => {
      const p = P(), full = (p.items?.length || 0) >= HAND; if (drop && !p.items.some(i => i.id === drop)) drop = null;
      const a = { t: 'photo', id, c, k, drop }, why = c && checkAdd(state(), p, a);
      const s = sheet(u('what'), el('h2', {}, u('what')), el('img', { src: ph.thumb, alt: u('yours'), class: 'of-foto', css: '--c:' + COL[k][0] }),
        el('h3', {}, u('type')), grid(CATS.map(x => [x, el('b', {}, CAT[x][0]), t(CAT[x][1])]), c, v => { c = v; err = ''; draw(); }),
        el('h3', {}, u('color')), cols(k, v => { k = v; err = ''; draw(); }),
        full && el('h3', {}, u('full')), full && grid(p.items.map(i => [i.id, el('b', {}, CAT[i.c][0]), name(resolvePower(i.c, i.k))]), drop, v => { drop = v; draw(); }),
        el('p', { class: 'of-msg', role: 'status' }, t(WHY[err]) || (why && why !== 'pieno' ? t(WHY[why]) : '')),
        row(btn(u('drop'), close), btn(u('turn'), () => { const w = checkAdd(state(), P(), a); if (w) { err = w; return draw(); } save(id, ph.thumb); send(a); reveal({ id, c, k }); }, 'ok', !c || !!why)));
      s.querySelectorAll('p.of-msg:empty').forEach(e => e.remove()); relang = draw;
    }; draw();
  }
  function reveal(i) { const pw = resolvePower(i.c, i.k); sheet(u('fresh'), el('h2', {}, '✨ ' + name(pw) + ' ✨'), pic(i, 'of-foto'), el('p', {}, desc(pw.powerId)), fuse(i.k), row(btn(u('yes'), close, 'ok'))); relang = () => reveal(i); }

  function open(id) {
    const a = { t: 'item', id }; let top = 0;
    const draw = () => {
      const S = state(), p = P(), i = p?.items?.find(x => x.id === id); if (!i) return note(() => u('gone'), () => t(WHY.manca));
      const own = resolvePower(i.c, i.k), eco = own.powerId === 'soft_neutral' && S.lastPow, pw = eco ? resolvePower(...S.lastPow.split('_')) : own;
      const T = targets(S, p, pw), ready = S.phase.n === 'mosse', set = (k, v) => { a[k] = v; draw(); }; let pick = null;
      if (a.to && !T?.some(q => q.id === a.to)) delete a.to;
      if (own.powerId === 'nature_neutral') pick = [u('whatc'), cols(a.k, v => set('k', v))];
      else if (T?.length) pick = [u('who'), grid(T.map(q => [q.id, el('b', {}, q.av || '🎅'), q.name]), a.to, v => set('to', v))];
      else if (pw.targetRule === 'room') pick = [u('where'), grid([...new Set(S.ents.map(e => e.room))].map(r => [r, '', room(r)]), a.r, v => set('r', v))];
      else if (pw.targetRule === 'table') pick = [u('when'), grid(Object.entries(TB).map(([v, x]) => [v, '', t(x)]), a.tb, v => set('tb', v))];
      const w = checkPlay(S, p, a), msg = w === 'nessuno' ? t(NOBODY[pw.targetRule]) : t(WHY[w]);
      top = veil?.firstChild?.scrollTop || 0;
      const s = sheet(name(own), el('h2', {}, name(own)), pic(i, 'of-foto'), el('span', { class: 'of-tag' }, t(CAT[i.c][1]) + ' · ' + t(COL[i.k][1])), el('p', {}, desc(own.powerId)), fuse(i.k), eco && el('p', {}, u('copy') + ' ' + name(pw) + ': ' + desc(pw.powerId)),
        ready && pick && el('h3', {}, pick[0]), ready && pick && pick[1], ready && pw.powerId === 'mystery_dark' && T?.length && el('h3', {}, u('many')), ready && pw.powerId === 'mystery_dark' && T?.length && grid([[1, '', '-1'], [2, '', '-2']], a.n, v => set('n', v)),
        msg && el('p', { class: 'of-msg', role: 'status' }, msg), row(btn(u('keep'), close), btn(u('use'), () => { if (checkPlay(state(), P(), a)) return draw(); send({ ...a }); if (own.powerId === 'nature_neutral') close(); else sent(own); }, 'ok', !!w)));
      s.scrollTop = top; redraw = relang = draw;
    }; draw();
  }
  function sent(pw) { note(() => '🤫 ' + name(pw) + ' ' + u('ready'), () => u('readyT')); }

  let shown = '', said = L(); const tongue = () => { if (said !== L()) { said = L(); relang?.(); } };
  function render() {
    const S = state(), p = P(); bar.hidden = !p || !S || S.noItems || !!S.pause || !['evento', 'mosse', 'bilancio', 'esito'].includes(S.phase.n); bar.style.display = bar.hidden ? 'none' : '';
    if (bar.hidden) { if (veil && (S?.noItems || S?.pause || !p || ['bottone_pre', 'bottone', 'lobby', 'finale'].includes(S.phase.n))) close(); shown = ''; tongue(); return; }
    const items = p.items || [], n = p.shots ?? 1, k = JSON.stringify([items, n, p.role, p.stars, L()]);
    if (k !== shown) { shown = k; bar.replaceChildren(...Array.from({ length: HAND }, (_, x) => { const i = items[x]; if (!i) return el('div', { class: 'of-slot vuoto' }, u('empty')); const nm = name(resolvePower(i.c, i.k)); return el('button', { type: 'button', class: 'of-slot', css: '--c:' + COL[i.k][0], 'aria-label': u('useA') + ' ' + nm, on: () => open(i.id) }, pic(i), el('span', {}, nm)); }),
      el('button', { type: 'button', class: n < 1 ? 'of-shot fine' : 'of-shot', on: shoot }, el('b', {}, '📷'), n < 1 ? u('none') : n > 1 ? u('photo') + ' ×' + n : u('photo'), el('small', {}, u('have') + ' ' + p.stars + ' ⭐'))); }
    tongue();
    // Un foglio aperto si aggiorna solo se cambia qualcosa che conta, per non spostare i pulsanti sotto le dita
    if (redraw) { const z = JSON.stringify([S.phase.n, S.round, items, S.moves?.[p.id]?.item, Object.values(S.players).map(q => [q.id, q.gone, q.items?.length, q.fx, q.stars])]); if (z !== render.z) { render.z = z; redraw(); } }
  }
  return { render, close };
}
