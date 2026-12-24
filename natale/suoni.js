// Musichetta e strumenti: solo dati e sintesi, nessun file audio. Melodie: una originale (passo felpato) più Deck the Halls e Jingle Bells, di pubblico dominio.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CH = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4], Dm: [2, 5, 9], D7: [2, 6, 9] };
// "E5:1.5" = nota:durata in quarti (1 se manca), R = pausa
const bars = (mel, ch) => { const C = ch.split('|'); return mel.split('|').map((m, i) => { let b = 0; const n = []; for (const x of m.trim().split(/\s+/)) { const [, l, o, d] = x.match(/^([A-GR])(\d?)(?::([\d.]+))?$/), D = +(d || 1); if (l !== 'R') n.push({ b, m: 12 * (+o + 1) + N[l], d: D }); b += D; } const c = C[i].trim().split(' '); return { n, c: [CH[c[0]], CH[c[1] || c[0]]] }; }); };
const PASSO = bars('C5:.5 R:.5 E5:.5 R:.5 G5:.5 A5:.5 G5:.5 R:.5|E5:.5 R:.5 C5:.5 R:2.5|A5:.5 R:.5 F5:.5 R:.5 A5:.5 C6:.5 A5:.5 R:.5|G5:.5 R:.5 E5:.5 R:2.5|A5:.5 R:.5 E5:.5 R:.5 C5:.5 D5:.5 E5:.5 R:.5|F5:.5 R:.5 D5:.5 R:.5 A5 R|G5:.5 F5:.5 E5:.5 D5:.5 B4:.5 R:.5 D5:.5 R:.5|C5:.5 R:1.5 G5:.5 C6:.5 R', 'C|C|F|C|Am|Dm|G|C');
const FALA = bars('G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5|C5 B4 C5:2|G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5|E5 D5 C5:2', 'C|C|G C|G C|C|C|F C|G C');
const J = 'E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|';
const BELLS = bars(J + 'E5 D5 D5 E5|D5:2 G5:2|' + J + 'G5 G5 F5 D5|C5:4', 'C|C|C|C|F|C|D7|G|C|C|C|C|F|C|G|C');
export const SONGS = { lobby: { bpm: 116, s: [...PASSO, ...BELLS] }, inventa: { bpm: 100, s: [...PASSO, ...FALA] }, mosse: { bpm: 104, s: [...PASSO, ...FALA, ...PASSO, ...BELLS] }, montaggio: { bpm: 104, s: PASSO }, finale: { bpm: 138, s: [...BELLS, ...FALA] } };

export const PARTS = ['mel', 'bas', 'acc', 'rit', 'con', 'arp'];
const near = (pc, lo) => { let m = lo + (((pc - lo) % 12) + 12) % 12; return m; };
// Note di una parte in una battuta: b = quarto d'inizio, m = nota MIDI, d = durata, v = volume
export function part(name, bar) {
  const [x, y] = bar.c, out = [], h = b => (b < 2 ? x : y);
  if (name === 'mel') return bar.n.map(n => ({ ...n, v: 1 }));
  if (name === 'bas') out.push({ b: 0, m: near(x[0], 43), d: .8, v: 1 }, { b: 2, m: near(x === y ? y[2] : y[0], 43), d: .8, v: .9 });
  if (name === 'acc') for (const b of [1, 3]) for (const p of h(b)) out.push({ b, m: near(p, 60), d: .35, v: .42 });
  if (name === 'rit') { for (const b of [.5, 1.5, 2.5, 3, 3.5]) out.push({ b, m: near(h(b)[2], 67), d: .25, v: .7 }); for (let b = 0; b < 4; b++) out.push({ b, d: .1, v: b % 2 ? .9 : .5, drum: 1 }); }
  if (name === 'con') for (const b of [0, 2]) out.push({ b, m: near(h(b)[b ? 2 : 1], 62), d: 1.8, v: .7 });
  if (name === 'arp') for (let i = 0; i < 8; i++) out.push({ b: i / 2, m: near(h(i / 2)[[0, 1, 2, 1][i % 4]], 72), d: .4, v: .55 });
  return out;
}
// Tonalità e umore: 😈 abbassa terza e sesta, tutto il resto non cambia
export const tune = (m, k, dark) => m + k + (dark && [4, 9].includes(((m % 12) + 12) % 12) ? -1 : 0);
// Le 8 colonne del dito: sempre note dell'accordo del momento, quindi mai stonate
export const ladder = (bar, beat, lo = 60) => { const c = bar.c[beat < 2 ? 0 : 1], a = []; for (let m = lo; a.length < 8; m++) if (c.includes(m % 12)) a.push(m); return a; };
export const hz = m => 440 * 2 ** ((m - 69) / 12);

/* ---------- strumenti ---------- */
let nb = new WeakMap();
const noise = c => { let b = nb.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nb.set(c, b); } return b; };
function osc(c, type, f, t, end) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; }
function env(c, out, t, a, d, v, r = .06) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - r)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + d - r) + r); g.connect(out); return g; }
const filt = (c, type, f, q, out) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(out); return x; };
const lfo = (c, t, end, hzv, amt, param) => { const o = osc(c, 'sine', hzv, t, end), g = c.createGain(); g.gain.value = amt; o.connect(g).connect(param); };
// (contesto, uscita, istante, frequenza, durata, volume, follia 0..1, frequenza precedente)
export const INST = {
  gatto: ['🐱', (c, out, t, f, d, v, y) => { d = Math.max(d, .2); const e = t + d + .1, g = env(c, out, t, .025, d, v * 1.25, .08), o = osc(c, 'sawtooth', f * .8, t, e); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.frequency.setValueAtTime(f, t + d * .7); o.frequency.exponentialRampToValueAtTime(f * .88, t + d); lfo(c, t, e, 6.5, f * (.008 + y * .03), o.frequency); for (const [p, q, w] of [[[500, 1050, 520], 3.5, 1], [[2100, 1700, 900], 6, .7]]) { const b = filt(c, 'bandpass', p[0], q, g), a = b.frequency; a.setValueAtTime(p[0], t); a.linearRampToValueAtTime(p[1], t + d * .35); a.linearRampToValueAtTime(p[2], t + d); const k = c.createGain(); k.gain.value = w; o.connect(k).connect(b); } }],
  zio: ['💨', (c, out, t, f, d, v, y) => { while (f > 190) f /= 2; d = Math.max(d, .16); const e = t + d + .1, g = env(c, filt(c, 'lowpass', 1500, 1, out), t, .012, d, v * .8, .05), am = c.createGain(); am.gain.value = .6; am.connect(g); lfo(c, t, e, 23 + y * 14, .4, am.gain); const o = osc(c, 'sawtooth', f * 1.12, t, e); o.frequency.exponentialRampToValueAtTime(f, t + .05); o.frequency.setValueAtTime(f, t + d * .75); o.frequency.exponentialRampToValueAtTime(f * .8, t + d); o.connect(am); const n = c.createBufferSource(), q = c.createGain(); n.buffer = noise(c); n.loop = true; q.gain.value = .16; n.connect(q).connect(am); n.start(t); n.stop(e); }],
  bicchieri: ['🥂', (c, out, t, f, d, v, y) => { while (f < 500) f *= 2; const L = .5 + d * .4; for (const [r, w, k] of [[1, .55, 1], [2.76, .2 + y * .15, .5], [5.4, .1, .25]]) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * w, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + L * k); g.connect(out); osc(c, 'sine', f * r, t, t + L * k + .02).connect(g); } }],
  papera: ['🦆', (c, out, t, f, d, v, y) => { d = Math.min(Math.max(d, .13), .5); const e = t + d + .1, g = env(c, out, t, .008, d, v * 1.7 * Math.min(1, 550 / f), .05), a = filt(c, 'bandpass', 1150, 3.5, g), b = filt(c, 'bandpass', 2600, 5, g), o = osc(c, 'sawtooth', f * 1.1, t, e); a.frequency.setValueAtTime(1500, t); a.frequency.linearRampToValueAtTime(900, t + d); o.frequency.exponentialRampToValueAtTime(f, t + .04); lfo(c, t, e, 28, f * (.01 + y * .04), o.frequency); o.connect(a); o.connect(b); }],
  trombone: ['🎺', (c, out, t, f, d, v, y, from) => { const e = t + d + .1, g = env(c, out, t, .03, d, v * .5, .07), l = filt(c, 'lowpass', 600, 4, g), o = osc(c, 'sawtooth', from || f * .84, t, e); o.frequency.exponentialRampToValueAtTime(f, t + .09); l.frequency.setValueAtTime(500, t); l.frequency.linearRampToValueAtTime(1900, t + Math.min(.12, d * .5)); l.frequency.linearRampToValueAtTime(700, t + d); lfo(c, t, e, 5, y * 500, l.frequency); o.connect(l); }],
  fantasma: ['👻', (c, out, t, f, d, v, y, from) => { d += .08; const e = t + d + .15, g = env(c, out, t, .06, d, v * .55, .12), o = osc(c, 'triangle', from || f * .94, t, e); o.frequency.exponentialRampToValueAtTime(f, t + .12); lfo(c, t, e, 6, f * (.012 + y * .04), o.frequency); o.connect(g); }],
};
export const IDS = Object.keys(INST);
export function drum(c, out, t, v) { const g = c.createGain(), n = c.createBufferSource(); g.gain.setValueAtTime(v * .22, t); g.gain.exponentialRampToValueAtTime(.0008, t + .09); n.buffer = noise(c); n.connect(filt(c, 'highpass', 6500, 1, g)); g.connect(out); n.start(t, Math.random() * .5); n.stop(t + .1); }
export function bus(c, vol = .5) { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = vol; k.threshold.value = -14; k.ratio.value = 8; k.attack.value = .004; g.connect(k).connect(c.destination); return g; }
export function playNote(c, out, t, e, dSec, f, inst, y = 0, from = 0) { if (e.drum) drum(c, out, t, e.v); else INST[inst][1](c, out, t, f, dSec, e.v, y, from); }
