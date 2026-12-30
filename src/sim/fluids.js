// Redes de fluidos: una red por componente de tuberías, un solo fluido, volumen compartido y carga hidrostática (cota máxima alcanzable).
import { W } from '../data/world.js';
export const PIPE_CAP = 50;
export class Fluids {
  constructor(g) { this.g = g; this.dirty = true; this.nets = []; }
  rebuild() {
    const g = this.g; this.dirty = false; this.nets = []; const P = g.list.filter(b => b.d.kind === 'pipe'); for (const p of P) p.fn = null;
    for (const s of P) {
      if (s.fn || s.d.valve && !s.closed) continue; const n = { id: this.nets.length, pipes: [], f: null, amt: 0, cap: 0, head: 1e9, con: new Set(), q: 0, flow: 0 }; this.nets.push(n); const st = [s]; s.fn = n; const tot = {};
      while (st.length) {
        const p = st.pop(); n.pipes.push(p); if (p.pa > 0 && p.pf) tot[p.pf] = (tot[p.pf] || 0) + p.pa;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = g.lat(1, p.x + a, p.y + b); if (q && q.d.kind === 'pipe' && !q.fn && !(q.d.valve && !q.closed)) { q.fn = n; st.push(q); } const m = g.at(p.x + a, p.y + b); if (m && this.uses(m)) n.con.add(m); }
        const m = g.at(p.x, p.y); if (m && this.uses(m)) n.con.add(m); if (p.lock) n.f = p.lock;
      }
      n.cap = n.pipes.length * PIPE_CAP; let b = null; for (const k in tot) if (!b || tot[k] > tot[b]) b = k; if (b) { n.f = b; n.amt = Math.min(n.cap, tot[b]); }
    }
    for (const b of g.list) if (this.uses(b)) b.fnets = []; for (const n of this.nets) { n.con = [...n.con]; for (const m of n.con) m.fnets.push(n); }
  }
  uses(b) { const d = b.d, k = d.kind; return k === 'craft' || k === 'pump' || k === 'tank' || k === 'booster' || k === 'oil' || d.fgen || d.coolant || k === 'cooler' || k === 'scrubber'; }
  writeback() { for (const n of this.nets) for (const p of n.pipes) { p.pa = n.amt / n.pipes.length; p.pf = n.amt > .01 ? n.f : null; } }
  mark() { if (!this.dirty) { this.writeback(); this.dirty = true; } }
  /** Toma hasta q de fluido f para b. La cota importa: por encima de la carga no llega nada. */
  take(b, f, q) { let got = 0; for (const n of b.fnets || []) { if (n.f !== f || n.amt <= 0) continue; if (b.y + b.h - 1 < n.head) { if (n.head < 1e8) n.dry = 1; continue; } const x = Math.min(q - got, n.amt); n.amt -= x; got += x; n.q += x; if (got >= q) break; } return got; }
  /** Vierte en las redes que toca b. Solo ocupa una vacía si ninguna lleva ya ese fluido: así no ensucia su propia entrada cuando se vacía un instante. */
  put(b, f, q) { let left = q; const N = b.fnets || [], own = N.some(n => n.f === f); for (const pass of own ? [0] : [0, 1]) for (const n of N) { if (left <= 0) return q; if (pass === 0 ? n.f !== f : n.f && n.amt > .01 || n.lk && n.lk !== f) continue; if (pass === 1) { if (n.f === f) continue; n.f = f; n.amt = 0; } const x = Math.min(left, n.cap - n.amt); n.amt += x; left -= x; } return q - left; }
  step(dt) {
    if (this.dirty) this.rebuild();
    for (const n of this.nets) {
      let h = 1e9, bo = 0; for (const m of n.con) { const k = m.d.kind; if (k === 'pump' && m.run) h = Math.min(h, m.y - m.d.lift); else if (k === 'tank') { if (m.fl && m.fl.f === n.f && m.fl.a > 1) h = Math.min(h, m.y - 4); } else if (k === 'booster') { if ((m.sat || 0) > .3 && m.c > 0) bo += m.d.lift; } else if (m.fo && m.fo[n.f] !== undefined) h = Math.min(h, m.y - 30); }
      if (n.f === 'vapor') h = -1e9; if (h < 1e8) n.head = h - bo; else if (n.amt < 1) n.head = 1e9; n.dry = 0; n.flow = n.flow * .8 + n.q / dt * .2; n.q = 0;
      if (n.amt < .01) { n.amt = 0; if (!n.pipes[0].lock) n.f = null; }
    }
    for (const b of this.g.list) if (b.d.kind === 'tank') {                                   // el tanque iguala su nivel con las redes que toca
      b.fl ??= { f: null, a: 0 }; for (const n of b.fnets || []) { if (!n.f || b.fl.a > .5 && b.fl.f !== n.f) { if (!n.f && b.fl.a > .5) n.f = b.fl.f; else continue; } b.fl.f = n.f; const r = (n.amt + b.fl.a) / (n.cap + b.d.cap), want = r * n.cap, mv = Math.max(-600 * dt, Math.min(600 * dt, n.amt - want)); n.amt -= mv; b.fl.a = Math.max(0, b.fl.a + mv); }
    }
  }
}
