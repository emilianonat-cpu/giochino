// Fotocamera, mano da 3 e uso dei poteri. Autonomo: stile incluso, nessuna dipendenza dall'interfaccia del gioco.
// const ui = itemsUI({ root, state: () => S, me: () => mioId, send: a => ..., room: r => 'in cucina' }); ui.render() a ogni nuovo stato.
import { CATS, COLS, HAND, resolvePower, checkAdd, checkPlay, targets } from './items.js?v=3';
import { dominantColor } from './color.js?v=3';

const CAT = { soft: ['🧸', 'Morbido'], hard: ['🪨', 'Duro'], kitchen: ['🍳', 'Cucina'], tech: ['🎮', 'Tasti'], nature: ['🌿', 'Natura'], mystery: ['❓', 'Mistero'] };
const COL = { red: ['#d8322f', 'Rosso'], blue: ['#2f62d8', 'Blu'], yellow: ['#f2c230', 'Giallo'], green: ['#2f9a4c', 'Verde'], neutral: ['#e4e0d8', 'Chiaro'], dark: ['#26242b', 'Scuro'] };
const DESC = {
  soft_red: 'Chi è in testa perde 1 stella e tu ne prendi 1.', soft_blue: 'Ferma il prossimo dispetto contro di te.', soft_yellow: { bambino: 'Al prossimo turno hai una carta in più.', adulto: 'Al prossimo turno hai 2 di pazienza in più.' }, soft_green: 'Toglie un sospetto. Se non ne hai, prendi 1 stella.', soft_neutral: 'Copia l\'ultimo potere del turno prima.', soft_dark: 'Chi scegli si addormenta: la sua mossa non vale.',
  hard_red: 'Chi è in testa perde 2 stelle.', hard_blue: 'Chi scegli non usa oggetti al prossimo turno.', hard_yellow: 'Rompe lo scudo di qualcuno.', hard_green: 'Se sei ultimo, prendi 2 stelle.', hard_neutral: 'Vai alle stelle di chi ti è più vicino. Anche se ne ha meno!', hard_dark: 'Protegge una stanza da tutti i guai del turno.',
  kitchen_red: 'Dopo questo turno, sfida del bottone per tutti!', kitchen_blue: 'Toglie un sospetto.', kitchen_yellow: '2 stelle a te e 2 a chi scegli.', kitchen_green: { bambino: '1 stella a tutti i bambini.', adulto: '1 stella a tutti gli adulti.' }, kitchen_neutral: 'Chi scegli perde un oggetto a caso.', kitchen_dark: 'Rubi un oggetto a caso.',
  tech_red: 'Meraviglia e Decoro si scambiano gli effetti del turno.', tech_blue: 'Mezzo minuto in più per tutti, subito.', tech_yellow: 'Le stelle che guadagni in questo turno valgono doppio.', tech_green: 'Un\'altra foto da scattare.', tech_neutral: 'Gli oggetti di chi scegli cambiano colore a caso.', tech_dark: 'Al prossimo turno nessuno vede Meraviglia e Decoro.',
  nature_red: 'Chi ti attacca perde 1 stella.', nature_blue: '1 stella a tutti, tranne a chi è in testa.', nature_yellow: 'Prendi 3 stelle!', nature_green: '1 stella al prossimo turno e 1 a quello dopo.', nature_neutral: 'Diventa un oggetto Mistero del colore che vuoi.', nature_dark: { bambino: 'Chi scegli parte più lento al prossimo turno.', adulto: 'Chi scegli ha una carta o una pazienza in meno al prossimo turno.' },
  mystery_red: 'Testa o croce: +3 stelle oppure -2.', mystery_blue: 'Scegli tu il prossimo momento a tavola.', mystery_yellow: 'Da 1 a 4 stelle, a sorpresa.', mystery_green: 'La prossima volta non perdi stelle.', mystery_neutral: 'Scambi tutti gli oggetti con chi scegli.', mystery_dark: 'Chi scegli perde 1 o 2 stelle. Decidi tu quante.',
};
const TB = { processo: '⚖️ Processo', versioni: '🎙️ Due versioni', bottone: '🔴 Bottone' };
const WHY = {
  presto: 'Si usa quando tutti scelgono la mossa.', unoperturno: 'Un oggetto per turno: ne hai già usato uno.', bloccato: 'Un\'Ancora ti blocca gli oggetti per questo turno.', eco: 'Non c\'è ancora niente da copiare.', ultimo: 'Funziona solo se sei ultimo.', pari: 'Siete già tutti pari.', sano: 'Non hai sospetti da togliere.', manca: 'Questo oggetto non è più nella tua mano.',
  scegli: 'Scegli una persona.', stanza: 'Scegli una stanza.', momento: 'Scegli un momento.', colore: 'Scegli un colore.', quanto: 'Scegli quante stelle.',
  scatti: 'Foto finite per questo turno. Al prossimo ne hai un\'altra.', giausato: 'Questo potere lo hai già avuto. Cambia tipo o colore!', doppio: 'Foto già usata.', foto: 'Foto non riuscita, riprova.',
};
const NOBODY = { armed: 'Nessuno ha oggetti in mano. Tienilo per dopo!', shielded: 'Nessuno ha uno scudo da rompere. Tienilo per dopo!', player: 'Non c\'è nessun altro in gioco.' };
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

export function itemsUI({ root, state, me, send, room = r => r }) {
  if (!document.getElementById('of-css')) document.head.append(el('style', { id: 'of-css' }, CSS));
  const bar = el('div', { class: 'of of-bar' }); root.append(bar);
  let veil = null, stop = null, redraw = null, back = null;
  const P = () => state()?.players?.[me()], kid = () => P()?.role === 'bambino';
  const name = pw => kid() ? pw.kidName : pw.powerName, desc = id => { const d = DESC[id]; return typeof d === 'string' ? d : d[kid() ? 'bambino' : 'adulto']; };
  const pic = (i, cls = '') => { const u = load(i.id); return u ? el('img', { src: u, alt: '', class: cls }) : el(cls ? 'div' : 'i', { class: cls && cls + ' e', 'aria-hidden': 'true' }, CAT[i.c][0]); };
  const close = () => { stop?.(); stop = null; veil?.remove(); veil = redraw = null; back?.isConnected && back.focus(); back = null; };
  const sheet = (label, ...kids) => { stop?.(); stop = null; redraw = null; if (!veil) { back = document.activeElement; veil = el('div', { class: 'of of-veil' }); veil.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); document.body.append(veil); } const s = el('div', { class: 'of-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }, ...kids.filter(Boolean)); veil.replaceChildren(s); s.focus({ preventScroll: true }); return s; };
  const grid = (list, cur, set) => el('div', { class: 'of-g' }, ...list.map(([v, top, txt]) => el('button', { type: 'button', 'aria-pressed': String(v === cur), on: () => set(v) }, top, txt)));
  const cols = (cur, set) => grid(COLS.map(k => [k, el('span', { class: 'of-dot', css: 'background:' + COL[k][0] }), COL[k][1]]), cur, set);
  const row = (...b) => el('div', { class: 'of-row' }, ...b), btn = (t, on, cls, off) => el('button', { type: 'button', class: cls, on, disabled: off }, t);
  const note = (h, t) => sheet(h, el('h2', {}, h), el('p', {}, t), row(btn('Ho capito', close, 'ok')));

  function shoot() {
    const p = P(); if (!p) return;
    const s = state(); if (['lobby', 'inventa', 'finale'].includes(s.phase.n)) return note('📷 Ancora un attimo', 'Le foto si fanno durante la partita.');
    if ((p.shots ?? 1) < 1) return note('📷 Foto finite', WHY.scatti);
    const file = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, 'data-of': 'file' });
    const msg = el('p', { class: 'of-msg', role: 'status' });
    file.addEventListener('change', async () => { if (!file.files[0]) return; try { choose(await readPhoto(file.files[0])); } catch { msg.textContent = WHY.foto; } });
    const video = el('video', { playsinline: true, muted: true, 'aria-label': 'Anteprima della fotocamera' }); video.muted = true;
    const go = btn('📸 Scatta', () => { if (video.videoWidth) choose(square(video, video.videoWidth, video.videoHeight)); }, 'ok', true);
    const sh = sheet('Fotografa un oggetto', el('h2', {}, 'Riempi il cerchio con l\'oggetto'), el('div', { class: 'of-cam' }, video), msg, row(btn('Annulla', close), go), el('div', { class: 'of-row' }, btn('Usa la fotocamera del telefono', () => file.click())), file);
    // Fotocamera dentro la pagina: così il telefono arbitro non va in secondo piano mentre si scatta
    let dead = false, stream = null; stop = () => { dead = true; stream?.getTracks().forEach(t => t.stop()); };
    const fail = () => { if (dead) return; video.parentElement?.remove(); go.remove(); msg.textContent = 'Usa il pulsante qui sotto per scattare.'; };
    if (!navigator.mediaDevices?.getUserMedia) return fail();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(async st => { stream = st; if (dead || !sh.isConnected) return st.getTracks().forEach(t => t.stop()); video.srcObject = st; await video.play(); go.disabled = false; }).catch(fail);
  }
  function choose(ph) {
    const id = newId(); let c = null, k = ph.color, drop = null, err = '';
    const draw = () => {
      const p = P(), full = (p.items?.length || 0) >= HAND; if (drop && !p.items.some(i => i.id === drop)) drop = null;
      const a = { t: 'photo', id, c, k, drop }, why = c && checkAdd(state(), p, a);
      const s = sheet('Che cos\'è?', el('h2', {}, 'Che cos\'è?'), el('img', { src: ph.thumb, alt: 'La tua foto', class: 'of-foto', css: '--c:' + COL[k][0] }),
        el('h3', {}, 'Tipo'), grid(CATS.map(x => [x, el('b', {}, CAT[x][0]), CAT[x][1]]), c, v => { c = v; err = ''; draw(); }),
        el('h3', {}, 'Colore'), cols(k, v => { k = v; err = ''; draw(); }),
        full && el('h3', {}, 'Hai le mani piene! Quale lasci?'), full && grid(p.items.map(i => [i.id, el('b', {}, CAT[i.c][0]), name(resolvePower(i.c, i.k))]), drop, v => { drop = v; draw(); }),
        el('p', { class: 'of-msg', role: 'status' }, err || (why && why !== 'pieno' ? WHY[why] || '' : '')),
        row(btn('Butta la foto', close), btn('Trasforma!', () => { const w = checkAdd(state(), P(), a); if (w) { err = WHY[w] || ''; return draw(); } save(id, ph.thumb); send(a); reveal({ id, c, k }); }, 'ok', !c || !!why)));
      s.querySelectorAll('p.of-msg:empty').forEach(e => e.remove());
    }; draw();
  }
  function reveal(i) { const pw = resolvePower(i.c, i.k); sheet('Nuovo potere', el('h2', {}, '✨ ' + name(pw) + ' ✨'), pic(i, 'of-foto'), el('p', {}, desc(pw.powerId)), row(btn('Evviva!', close, 'ok'))); }

  function open(id) {
    const a = { t: 'item', id }; let top = 0;
    const draw = () => {
      const S = state(), p = P(), i = p?.items?.find(x => x.id === id); if (!i) return note('Oggetto sparito', WHY.manca);
      const own = resolvePower(i.c, i.k), eco = own.powerId === 'soft_neutral' && S.lastPow, pw = eco ? resolvePower(...S.lastPow.split('_')) : own;
      const T = targets(S, p, pw), ready = S.phase.n === 'mosse', set = (k, v) => { a[k] = v; draw(); }; let pick = null;
      if (a.to && !T?.some(q => q.id === a.to)) delete a.to;
      if (own.powerId === 'nature_neutral') pick = ['Che colore diventa?', cols(a.k, v => set('k', v))];
      else if (T?.length) pick = ['Su chi?', grid(T.map(q => [q.id, el('b', {}, q.av || '🎅'), q.name]), a.to, v => set('to', v))];
      else if (pw.targetRule === 'room') pick = ['Quale stanza?', grid([...new Set(S.ents.map(e => e.room))].map(r => [r, '', room(r)]), a.r, v => set('r', v))];
      else if (pw.targetRule === 'table') pick = ['Quale momento?', grid(Object.entries(TB).map(([v, t]) => [v, '', t]), a.tb, v => set('tb', v))];
      const w = checkPlay(S, p, a), msg = w === 'nessuno' ? NOBODY[pw.targetRule] : WHY[w] || '';
      top = veil?.firstChild?.scrollTop || 0;
      const s = sheet(name(own), el('h2', {}, name(own)), pic(i, 'of-foto'), el('span', { class: 'of-tag' }, CAT[i.c][1] + ' · ' + COL[i.k][1]), el('p', {}, desc(own.powerId)), eco && el('p', {}, 'Ora copia ' + name(pw) + ': ' + desc(pw.powerId)),
        ready && pick && el('h3', {}, pick[0]), ready && pick && pick[1], ready && pw.powerId === 'mystery_dark' && T?.length && el('h3', {}, 'Quante stelle?'), ready && pw.powerId === 'mystery_dark' && T?.length && grid([[1, '', '-1'], [2, '', '-2']], a.n, v => set('n', v)),
        msg && el('p', { class: 'of-msg', role: 'status' }, msg), row(btn('Tienilo', close), btn('Usa!', () => { if (checkPlay(state(), P(), a)) return draw(); send({ ...a }); if (own.powerId === 'nature_neutral') close(); else sent(own); }, 'ok', !!w)));
      s.scrollTop = top; redraw = draw;
    }; draw();
  }
  function sent(pw) { note('🤫 ' + name(pw) + ' è pronto', 'Non dirlo a nessuno: si scopre quando finisce il turno. Ora scegli la tua mossa.'); }

  let shown = '';
  function render() {
    const S = state(), p = P(); bar.hidden = !p || !S || S.noItems || !!S.pause || !['evento', 'mosse', 'bilancio', 'esito'].includes(S.phase.n); bar.style.display = bar.hidden ? 'none' : '';
    if (bar.hidden) { if (veil && (S?.noItems || S?.pause || !p || ['bottone_pre', 'bottone', 'lobby', 'finale'].includes(S.phase.n))) close(); shown = ''; return; }
    const items = p.items || [], n = p.shots ?? 1, k = JSON.stringify([items, n, p.role, p.stars]);
    if (k !== shown) { shown = k; bar.replaceChildren(...Array.from({ length: HAND }, (_, x) => { const i = items[x]; if (!i) return el('div', { class: 'of-slot vuoto' }, 'vuoto'); const nm = name(resolvePower(i.c, i.k)); return el('button', { type: 'button', class: 'of-slot', css: '--c:' + COL[i.k][0], 'aria-label': 'Usa ' + nm, on: () => open(i.id) }, pic(i), el('span', {}, nm)); }),
      el('button', { type: 'button', class: n < 1 ? 'of-shot fine' : 'of-shot', on: shoot }, el('b', {}, '📷'), n < 1 ? 'Finite' : n > 1 ? 'Foto ×' + n : 'Foto', el('small', {}, 'Hai ' + p.stars + ' ⭐'))); }
    // Un foglio aperto si aggiorna solo se cambia qualcosa che conta, per non spostare i pulsanti sotto le dita
    if (redraw) { const z = JSON.stringify([S.phase.n, S.round, items, S.moves?.[p.id]?.item, Object.values(S.players).map(q => [q.id, q.gone, q.items?.length, q.fx, q.stars])]); if (z !== render.z) { render.z = z; redraw(); } }
  }
  return { render, close };
}
