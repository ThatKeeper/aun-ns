// Señales: 16 canales. Los sensores escriben, los controladores combinan, las máquinas obedecen. El estado se publica al final de cada paso.
import { ITEMS } from '../data/items.js';
import { total } from './machines.js';
export const SRC = { items: 'Existencias', lleno: 'Llenado %', red: 'Suministro de red %', bateria: 'Baterías %', temp: 'Temperatura °C', estado: 'Máquina parada', cinta: 'Cinta saturada', dep: 'Contaminación' };
export const OPS = { y: 'Y', o: 'O', no: 'NO', xo: 'O exclusivo', bi: 'Biestable', te: 'Temporizador' };
export class Logic {
  constructor(g) { this.g = g; this.list = []; }
  read(b) {
    const g = this.g; if (b.src === 'red' || b.src === 'bateria') { let n = null, bd = 1e9; for (const p of g.power.nets) for (const q of p.poles) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < 18 && d < bd) { bd = d; n = p; } } if (!n) return null; return b.src === 'red' ? n.sat * 100 : n.bcap ? n.stored / n.bcap * 100 : 0; }
    if (b.src === 'dep') return g.env.polAt(b.x, b.y); let t = null; for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { t = g.at(b.x + i, b.y + j); if (t && t.d.kind !== 'sensor' && t.d.kind !== 'logic') break; t = null; } b.tgt = t; if (!t) return null;
    switch (b.src) { case 'items': return b.item ? (t.inv?.[b.item] || 0) + (t.out?.[0]?.[b.item] || 0) : total(t.inv || {}); case 'lleno': return t.d.kind === 'tank' ? (t.fl?.a || 0) / t.d.cap * 100 : t.d.cap ? total(t.inv || {}) / t.d.cap * 100 : 0; case 'temp': return t.T || 0; case 'estado': return t.st === 2 ? 0 : 1; case 'cinta': return (t.stuck || 0) > 20 ? 1 : 0; } return 0;
  }
  step(dt) {
    const g = this.g, next = new Array(16).fill(false);
    for (const b of this.list) {
      let v = false; if (b.d.kind === 'sensor') { b.src ??= 'lleno'; b.op ??= '>'; b.val ??= 90; b.cho ??= 0; const x = b.cur = this.read(b); v = x != null && (b.op === '>' ? x > b.val : x < b.val); }
      else { b.lop ??= 'y'; b.ca ??= 0; b.cb ??= 1; b.cho ??= 2; b.sec ??= 5; const A = g.sig[b.ca], B = g.sig[b.cb]; if (b.lop === 'y') v = A && B; else if (b.lop === 'o') v = A || B; else if (b.lop === 'no') v = !A; else if (b.lop === 'xo') v = A !== B; else if (b.lop === 'bi') { if (A) b.mem = true; if (B) b.mem = false; v = !!b.mem; } else { b.tm = A ? (b.tm || 0) + dt : 0; v = b.tm >= b.sec; } }
      b.v = v; b.st = v ? 1 : 0; if (v) next[b.cho] = true;
    }
    g.sig = next;
    for (const b of g.switches) if (b.ch != null && b.ch >= 0) { const c = g.sig[b.ch] !== !!b.chInv; if (c !== b.closed) { b.closed = c; b.d.valve ? g.fluids.mark() : g.power.dirty = true; } }
  }
}
/** Divisores, clasificadores, desvíos, fusionadores, cruces y compuertas: un hueco por casilla. */
export function stepRouters(g, list) {
  for (const b of list) {
    if (b.buf == null) { b.stuck = 0; continue; } const m = b.d.mode, r = b.r, k = b.buf; let out = [];
    if (m === 'cross') out = [b.from]; else if (m === 'gate') { const open = b.ch == null || b.ch < 0 || g.sig[b.ch] !== !!b.chInv; b.open = open; if (!open || b.lim && b.cd > g.tick) continue; out = [r]; }
    else if (m === 'merge') out = [r]; else if (m === 'filter') out = g.key(k) === b.item ? [r] : [(r + 3) & 3, (r + 1) & 3]; else if (m === 'overflow') out = [r, (r + 3) & 3, (r + 1) & 3];
    else { const W = b.wg ??= [1, 1, 1], D = [r, (r + 3) & 3, (r + 1) & 3], C = b.cn ??= [0, 0, 0]; out = [0, 1, 2].filter(i => W[i] > 0).sort((x, y) => C[x] / W[x] - C[y] / W[y]).map(i => D[i]); }
    if (m === 'filter' && out.length > 1 && (b.alt ^= 1)) out.reverse(); let ok = false;
    for (const q of out) { if (q === ((b.from + 2) & 3) && m !== 'cross') continue; if (g.sendTo(b, q, k)) { ok = true; if (m === 'split') { const i = [r, (r + 3) & 3, (r + 1) & 3].indexOf(q); b.cn[i]++; if (b.cn[i] > 1e4) b.cn = [0, 0, 0]; } if (b.lim) b.cd = g.tick + 1200 / b.lim; break; } }
    if (ok) { b.buf = null; b.passed = (b.passed || 0) + 1; b.stuck = 0; } else b.stuck = (b.stuck || 0) + 1;
  }
}
