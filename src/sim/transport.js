// Transporte a distancia: vagonetas sobre vía, drones y cápsulas neumáticas. Cada viaje es una entidad con carga real.
import { add, total } from './machines.js';
export class Transport {
  constructor(g) { this.g = g; this.rev = 1; }
  mark() { this.rev++; }
  /** Ruta de casillas entre estaciones; se cachea hasta que cambie la infraestructura. */
  route(a, b) {
    const g = this.g, L = a.d.link; if (a.rtv === this.rev && a.rtd === b.id) return a.rt; a.rtv = this.rev; a.rtd = b.id; a.rt = null;
    if (L === 'dron') { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d <= a.d.range) a.rt = [[a.x + 1, a.y - 1], [b.x + 1, b.y - 1]]; a.len = d; return a.rt; }
    const key = (x, y) => y * 4096 + x, prev = new Map(), q = [], goal = new Set(), lay = L === 'via' ? 2 : 1, kind = L === 'via' ? 'rail' : 'tube', ok = (x, y) => g.lat(lay, x, y)?.d.kind === kind;
    const cells = s => { const C = []; if (L === 'via') { const y = s.y + s.h - 1; for (let x = s.x - 1; x <= s.x + s.w; x++) for (const yy of [y, y + 1, y - 1]) if (ok(x, yy)) C.push([x, yy]); } else for (let y = s.y - 1; y <= s.y + s.h; y++) for (let x = s.x - 1; x <= s.x + s.w; x++) if (ok(x, y)) C.push([x, y]); return C; };
    for (const [x, y] of cells(b)) goal.add(key(x, y)); for (const [x, y] of cells(a)) { q.push([x, y]); prev.set(key(x, y), null); }
    const N = L === 'via' ? [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let h = 0; h < q.length && h < 9000; h++) { const [x, y] = q[h]; if (goal.has(key(x, y))) { const P = []; let c = [x, y]; while (c) { P.push(c); c = prev.get(key(c[0], c[1])); } P.reverse(); a.rt = P; a.len = P.length; return P; } for (const [i, j] of N) { const k = key(x + i, y + j); if (!prev.has(k) && ok(x + i, y + j)) { prev.set(k, [x, y]); q.push([x + i, y + j]); } } }
    return null;
  }
  step(dt) {
    const g = this.g;
    for (const s of g.stations) {
      s.veh ??= []; s.rcv ??= {}; const o = s.dest ? g.byId.get(s.dest) : null; if (s.dest && !o) { s.dest = 0; continue; } if (s.c <= 0) continue;
      if (o) {
        const R = this.route(s, o); if (!R) { s.why = s.d.link === 'via' ? 'Sin vía continua hasta el destino.' : s.d.link === 'tubo' ? 'Sin conducto continuo hasta el destino.' : 'Destino fuera de alcance (220 casillas).'; s.st = 3; continue; }
        const n = total(s.inv), mx = s.d.link === 'tubo' ? 12 : 1 + Math.min(3, a4(s.len / 70)), e = s.eff ?? 0; s.want = n > 0 || s.veh.length ? s.d.kw * (s.d.link === 'dron' ? 1 + s.veh.length : 1) : 0; s.wt = n > 0 ? (s.wt || 0) + dt : 0; s.cdv = Math.max(0, (s.cdv || 0) - dt * e);
        if (e > .1 && s.veh.length < mx && s.cdv <= 0 && (n >= s.d.batch || n > 0 && s.wt > 6)) { const cargo = {}; let q = s.d.batch; for (const k of Object.keys(s.inv)) { const m = Math.min(q, s.inv[k]); if (m > 0) { add(s.inv, k, -m); cargo[k] = m; q -= m; } if (!q) break; } s.veh.push({ p: 0, dir: 1, cargo }); s.wt = 0; s.cdv = s.d.link === 'tubo' ? .5 : 2.5; }
        if (s.want && e < .1) { s.st = 4; s.why = s.pole ? 'La red no da abasto.' : 'Sin poste a su alcance.'; } else s.st = s.veh.length ? 2 : 1; const L = Math.max(1, s.len || R.length);
        for (const v of s.veh) {
          v.p += v.dir * s.d.speed * dt * (s.d.link === 'via' ? 1 : Math.max(.3, e)) / L;
          if (v.dir > 0 && v.p >= 1) { v.p = 1; for (const k in v.cargo) { const f = o.d.cap - total(o.rcv ??= {}), m = Math.min(f, v.cargo[k]); if (m > 0) { add(o.rcv, k, m); add(v.cargo, k, -m); } } if (!total(v.cargo)) { v.dir = s.d.link === 'tubo' ? 0 : -1; s.sent = (s.sent || 0) + 1; } }
          if (v.dir <= 0 && (v.p <= 0 || v.dir === 0)) v.done = 1;
        }
        if (s.veh.some(v => v.done)) s.veh = s.veh.filter(v => !v.done);
      } else s.want = 0;
    }
  }
}
const a4 = v => v | 0;
