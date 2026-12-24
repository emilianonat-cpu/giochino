// Sincronizzazione senza server: ogni telefono parla con più broker MQTT pubblici insieme, i messaggi
// sono cifrati con una chiave ricavata dal codice stanza. Un telefono fa da arbitro; se sparisce, un altro continua.
import { act, tick, actives, newState } from './engine.js?v=9';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const HOST_LOST = 9000, OFF_AFTER = 22000;
const enc = new TextEncoder(), dec = new TextDecoder();
export const uid = (n = 10) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24]).join('');

export class Net {
  constructor({ code, pid, onChange, override, create }) {
    Object.assign(this, { code, pid, onChange, S: null, off: 0, links: [], seen: new Set(), acks: [], pend: new Map(), last: {}, lastHost: Date.now(), born: Date.now(), hosting: false, sentAt: 0 });
    this.override = override; this.start(create);
  }
  now() { return Date.now() + this.off; }
  online() { return this.links.filter(l => l.up()).length; }
  // Un servizio funziona davvero solo se ci restituisce i nostri stessi messaggi: si verifica anche con un telefono solo
  proven() { return this.links.filter(l => l.up() && Date.now() - (l.echo || 0) < 12000).length; }
  async start(create) {
    const base = await crypto.subtle.importKey('raw', enc.encode('non-toccare-' + this.code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('natale-2026-6'), iterations: 60000, hash: 'SHA-256' }, base, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.topic = 'ntn26/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (create) this.adopt(create, true);
    if (this.override === 'local') this.addLocal(); else for (const u of this.override ? [this.override] : BROKERS) this.addMqtt(u);
    this.timers = [setInterval(() => this.beat(), 250), setInterval(() => this.ping(), 3000)];
    this.vis = () => { if (document.hidden) { if (this.hosting) { this.save(); this.send({ k: 'H', p: this.pid, e: this.S.epoch }); } } else { this.lastHost = Date.now(); this.links.forEach(l => l.wake()); this.hello(); } };
    document.addEventListener('visibilitychange', this.vis); this.hello();
  }
  stop() { this.timers?.forEach(clearInterval); document.removeEventListener('visibilitychange', this.vis); this.links.forEach(l => l.close()); this.dead = true; }
  addLocal() { const c = new BroadcastChannel(this.topic); c.onmessage = e => this.recv(new Uint8Array(e.data)); this.links.push({ up: () => true, pub: b => c.postMessage(b), wake() {}, close: () => c.close() }); }
  addMqtt(url) {
    const c = mqtt.connect(url, { clientId: 'ntn_' + uid(12), keepalive: 20, reconnectPeriod: 2500, connectTimeout: 9000, clean: true, queueQoSZero: false });
    c.on('connect', () => { c.subscribe(this.topic, () => this.hello()); this.onChange(); }); c.on('close', () => this.onChange()); c.on('error', () => {});
    const l = { up: () => c.connected, pub: b => c.connected && c.publish(this.topic, b), wake: () => { if (!c.connected) c.reconnect(); }, close: () => c.end(true) };
    c.on('message', (_, b) => this.recv(new Uint8Array(b), l)); this.links.push(l);
  }
  async send(m) {
    if (!this.key || this.dead) return; m.i = uid(8); this.remember(m.i);
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(m))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); this.links.forEach(l => { try { l.pub(out); } catch {} });
  }
  remember(i) { this.seen.add(i); if (this.seen.size > 600) this.seen.delete(this.seen.values().next().value); }
  async recv(b, l) {
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.key, b.slice(12)))); } catch { return; }
    if (l && m.p === this.pid) l.echo = Date.now();
    if (this.dead || this.seen.has(m.i)) return; this.remember(m.i);
    if (m.p) this.last[m.p] = Date.now();
    if (m.k === 'T') { this.onTime?.(m); return; }
    if (m.k === 'S') this.onState(m);
    else if (m.k === 'A' && this.hosting) this.apply(m);
    else if (m.k === 'Q' && this.hosting) this.dirty = true;
    else if (m.k === 'H' && this.S && m.e === this.S.epoch && m.p === this.S.host) this.lastHost = Date.now() - HOST_LOST + 700;
    else if (m.k === 'P') {
      if (m.host && this.S && m.e === this.S.epoch && m.p === this.S.host) { this.lastHost = Date.now(); if (m.r > this.S.rev) this.hello(); }
      if (this.hosting && (m.e < this.S.epoch || (m.e === this.S.epoch && m.r < this.S.rev && Date.now() - this.sentAt > 1500))) this.dirty = true;
      if (this.hosting && m.e > this.S.epoch) this.hello();
    }
  }
  onState(m) {
    const n = m.S, c = this.S;
    const newer = !c || n.epoch > c.epoch || (n.epoch === c.epoch && (n.host === c.host ? n.rev > c.rev : n.host < c.host));
    if (n.epoch === (c?.epoch ?? -1) && n.host === c?.host) this.lastHost = Date.now();
    m.acks.forEach(i => this.pend.delete(i));
    if (!newer) return;
    this.S = n; this.off = m.now - Date.now(); this.lastHost = Date.now(); this.acks = m.acks; this.hosting = false; this.save(); this.onChange();
  }
  adopt(S, first) {
    this.S = S; const now = this.now(); S.host = this.pid; S.owner ||= this.pid; if (!first) S.epoch++; S.rev++;
    if (S.phase.end && S.phase.end < now + 4000 && !S.pause) S.phase.end = now + 8000;
    this.hosting = true; this.dirty = true; Object.keys(S.players).forEach(p => { this.last[p] = Math.max(this.last[p] || 0, Date.now() - 8000); }); this.onChange();
  }
  // Chi subentra: il primo presente in ordine di ingresso
  elect() {
    if (this.hosting || !this.S || document.hidden || !this.online()) return;
    const me = this.S.players[this.pid]; if (!me || me.gone) return;
    const rank = actives(this.S).filter(p => p.id !== this.S.host).sort((a, b) => a.ord - b.ord).findIndex(p => p.id === this.pid);
    if (Date.now() - this.lastHost > HOST_LOST + Math.max(0, rank < 0 ? 5 : rank) * 2200) this.adopt(this.S);
  }
  apply(m) {
    if (!this.acks.includes(m.id)) { this.acks.push(m.id); this.acks = this.acks.slice(-80); act(this.S, m.a, this.now()); }
    this.dirty = true;
  }
  do(a) { const id = uid(8); a.p = this.pid; if (this.hosting) { this.apply({ id, a }); this.beat(); } else { this.pend.set(id, { a, t: Date.now(), n: 0 }); this.flush(); } }
  flush() { for (const [id, p] of this.pend) { if (Date.now() - p.t > 45000) { this.pend.delete(id); continue; } if (!p.at || Date.now() - p.at > 1300) { p.at = Date.now(); this.send({ k: 'A', id, a: p.a, p: this.pid }); } } }
  beat() {
    if (this.dead) return; this.elect();
    if (this.pend.size) { if (this.hosting) { for (const [id, p] of this.pend) this.apply({ id, a: p.a }); this.pend.clear(); } else this.flush(); }
    if (!this.hosting) return;
    const S = this.S, now = this.now(); let ch = this.dirty;
    for (const p of Object.values(S.players)) { const off = p.id !== this.pid && Date.now() - (this.last[p.id] || 0) > OFF_AFTER; if (!!p.off !== off) { p.off = off; ch = true; } }
    S.dirty = false; tick(S, now); if (S.dirty) ch = true; delete S.dirty;
    if (ch && Date.now() - this.sentAt > 200) { this.dirty = false; this.sentAt = Date.now(); S.rev++; this.send({ k: 'S', S, now, acks: this.acks, p: this.pid }); this.save(); this.onChange(); } else if (ch) this.dirty = true;
  }
  ping() { this.send({ k: 'P', p: this.pid, e: this.S?.epoch || 0, r: this.S?.rev || 0, host: this.hosting }); }
  hello() { if (!this.hosting) this.send({ k: 'Q', p: this.pid }); }
  save() { try { localStorage.setItem('ntn6:' + this.code, JSON.stringify({ S: this.S, t: Date.now(), off: this.off, acks: this.acks })); } catch {} }
  // Nessuno risponde, ma questo telefono ricorda la partita: la riprende lui
  restore() { try { const o = JSON.parse(localStorage.getItem('ntn6:' + this.code)); if (o && Date.now() - o.t < 6 * 3600e3 && o.S.players[this.pid]) { this.off = o.off; this.acks = o.acks || []; this.adopt(o.S); return true; } } catch {} return false; }
}
export { newState };
