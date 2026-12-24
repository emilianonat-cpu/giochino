// Italiano quanto basta: articoli, preposizioni articolate e accordi per nomi inventati dai giocatori.
const KIN = /^(zi[oa]|nonn[oa]|mamma|papà|babbo|cugin[oa]|don|suor|signora?|mi[oa]|prof|dottor|capitan|re|regina|san|santa)\b/i;
const MASC_A = /^(luca|andrea|nicola|mattia|elia|pigiama|panorama|problema|clima|gorilla|koala|papà|babà|sofà)$/i;
const FEM = /(ione|ice|tà|tù|udine|ite|neve|luce|torre|volpe|tigre|nave|notte|pelle|carne|chiave|madre|mucca)$/i;
const clean = s => String(s ?? '').replace(/[<>{}\u0000-\u001f]/g, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const guess = w => MASC_A.test(w) ? 'm' : (/a$/i.test(w) || FEM.test(w)) ? 'f' : 'm';
const artFor = (g, w) => /^[aeiouàèéìòùh]/i.test(w) ? "l'" : g === 'f' ? 'la ' : /^(z|s[^aeiou]|gn|ps|pn|x|y)/i.test(w) ? 'lo ' : 'il ';

export function parseName(raw, kind, max = 44) {
  let s = clean(raw).slice(0, max).replace(/[.!?,;:]+$/, '').trim();
  if (!s) return null;
  let m = s.match(/^(il|lo|la|i|gli|le|uno|una|un)\s+(.+)$/i) || s.match(/^(l'|un')\s*(.+)$/i);
  if (m && kind === 'stanza' && /^(i|gli|le)$/i.test(m[1])) return { art: '', rest: m[1].toLowerCase() + ' ' + m[2], g: m[1].toLowerCase() === 'le' ? 'f' : 'm', pl: 1 };
  const heap = r => ['creatura', 'ospite'].includes(kind) ? { art: 'la ', rest: 'banda di ' + r, g: 'f' } : { art: 'il ', rest: 'mucchio di ' + r, g: 'm' };
  if (m) {
    const a = m[1].toLowerCase(), r = m[2], w = r.split(' ')[0];
    if (a === 'i' || a === 'gli' || a === 'le') return heap(r);
    const g = a === 'la' || a === 'una' || a === "un'" ? 'f' : a === "l'" ? guess(w) : 'm';
    return { art: a === 'il' || a === 'lo' || a === 'la' ? a + ' ' : artFor(g, w), rest: r, g };
  }
  const w = s.split(' ')[0];
  if (KIN.test(w) || /^[A-ZÀ-Ù]/.test(w)) {
    const kin = KIN.test(w);
    if (kin) s = s[0].toLowerCase() + s.slice(1);
    return { art: '', rest: s, g: guess(w) };
  }
  if (/i$/i.test(w) && w.length > 3) return heap(s);
  const g = guess(w);
  return { art: artFor(g, w), rest: s, g };
}
const PREP = {
  di: { 'il ': 'del ', 'lo ': 'dello ', 'la ': 'della ', "l'": "dell'", '': 'di ' },
  a: { 'il ': 'al ', 'lo ': 'allo ', 'la ': 'alla ', "l'": "all'", '': 'a ' },
  da: { 'il ': 'dal ', 'lo ': 'dallo ', 'la ': 'dalla ', "l'": "dall'", '': 'da ' },
  su: { 'il ': 'sul ', 'lo ': 'sullo ', 'la ': 'sulla ', "l'": "sull'", '': 'su ' },
};
export const nm = (e, l) => l === 'en' ? e.en : e.art + e.rest;
export const cap = s => s.replace(/^([«"(]*)([a-zà-ù])/, (_, a, b) => a + b.toUpperCase());
export const low = s => s[0].toLowerCase() + s.slice(1);
const capAll = s => cap(s).replace(/([.!?]["»]?\s+[«"]?)([a-zà-ù])/g, (_, a, b) => a + b.toUpperCase());
// {x} nome · {x.di} preposizione · {x:o/a} accordo · {r} luogo "in cucina" · {r.nome} "la cucina"
const fill = (str, c, l) => capAll(str.replace(/\{(\w+)(?:([.:])([^}]*))?\}/g, (_, k, op, arg) => {
  const v = c[k];
  if (v == null) return '…';
  if (typeof v !== 'object') return String(v);
  if (l === 'en') return v.enIn ? (op === '.' ? v.en : v.enIn) : v.en;
  if (op === ':') { const [m, f] = arg.split('/'); return v.g === 'f' ? f : m; }
  if (v.in) return op === '.' ? v.n : v.in;
  if (arg === 'nudo') return v.rest;
  if (op === '.') return PREP[arg][v.art] + v.rest;
  return nm(v);
}));
// Ogni testo di gioco nasce in due lingue: ciascun telefono mostra la sua
export const T = (pair, c = {}) => ({ it: fill(pair[0], c, 'it'), en: fill(pair[1], c, 'en') });
export const lowT = o => ({ it: low(o.it), en: low(o.en) });
// Nome scritto da un giocatore, oppure coppia già pronta [italiano, inglese]
export function makeName(raw, kind, lang, pairs = [], max = 44) {
  const pair = Array.isArray(raw) ? raw : pairs.find(q => q.some(s => s.toLowerCase() === clean(raw).toLowerCase()));
  if (pair) return { ...parseName(pair[0], kind, 60), en: pair[1] };
  if (lang !== 'en') { const n = parseName(raw, kind, max); return n && { ...n, en: nm(n) }; }
  let s = clean(raw).slice(0, max).trim(); if (!s) return null;
  if (/^(a|an)\s/i.test(s)) s = s.replace(/^an?\s+/i, 'the ');
  else if (!/^(the|my|our|your|uncle|aunt|auntie|grandma|grandpa|mr|mrs|ms|dr|some)\b/i.test(s) && !/^[A-Z]/.test(s)) s = 'the ' + s;
  s = s.replace(/^The /, 'the '); return { art: '', rest: s, g: 'm', en: s };
}
export { clean };
