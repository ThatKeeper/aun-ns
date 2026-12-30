// Red eléctrica: componentes conexas de postes, reparto por prioridad, pérdidas, sobrecarga y disparo.
import { W } from '../data/world.js';
export class Power {
  constructor(g) { this.g = g; this.dirty = true; this.nets = []; this.edges = []; this.hist = []; }
  rebuild() {
    const g = this.g; this.dirty = false; const old = this.nets, poles = g.list.filter(b => b.d.kind === 'pole'); this.edges = []; this.nets = [];
    const par = new Map(poles.map(p => [p, p])), find = p => { while (par.get(p) !== p) { par.set(p, par.get(par.get(p))); p = par.get(p); } return p; };
    const cell = new Map(), key = (x, y) => (x / 44 | 0) * 1000 + (y / 44 | 0); for (const p of poles) { p.px = p.x + p.w / 2; p.py = p.y + .4; const k = key(p.px, p.py); (cell.get(k) || cell.set(k, []).get(k)).push(p); }
    const E = []; for (const p of poles) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get(key(p.px + i * 44, p.py + j * 44)) || []) if (q.id > p.id && (q.line || 0) === (p.line || 0)) { const d = Math.hypot(p.px - q.px, p.py - q.py); if (d <= Math.max(Math.min(p.d.link, q.d.link), 0) || d <= Math.max(p.d.link, q.d.link) && d <= 14.5) E.push([d, p, q]); }
    E.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    const seen = new Map(poles.map(p => [p, p])), f2 = p => { while (seen.get(p) !== p) p = seen.get(p); return p; };
    for (const [, p, q] of E) { if (f2(p) !== f2(q)) { seen.set(f2(p), f2(q)); const open = p.d.breaker && !p.closed || q.d.breaker && !q.closed; this.edges.push([p, q, open]); if (!open) par.set(find(p), find(q)); } }
    const map = new Map(); for (const p of poles) { const r = find(p); let n = map.get(r); if (!n) { n = { id: this.nets.length, poles: [], cons: [], gens: [], bats: [], trans: [], cap: Infinity, loss: 0, trip: 0, over: 0, sat: 1, prod: 0, dem: 0, avail: 0, stored: 0, bcap: 0 }; map.set(r, n); this.nets.push(n); } n.poles.push(p); if (!p.d.breaker || p.closed) { n.cap = Math.min(n.cap, p.d.cap); } n.loss += p.d.loss; p.net = n; const o = p.onet; if (o && o.trip > 0) n.trip = Math.max(n.trip, o.trip); }
    for (const p of poles) p.onet = p.net;
    const serv = poles.filter(p => p.d.area); const scell = new Map(); for (const p of serv) { const k = key(p.px, p.py); (scell.get(k) || scell.set(k, []).get(k)).push(p); }
    const best = (cx, cy, hw, hh, side) => { let b = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of scell.get(key(cx + i * 44, cy + j * 44)) || []) { if (side && Math.sign(p.px - cx) !== side) continue; const dx = Math.max(0, Math.abs(p.px - cx) - hw), dy = Math.max(0, Math.abs(p.y + p.h / 2 - cy) - hh - p.h / 2), d = Math.max(dx, dy); if (d <= p.d.area && d < bd) { bd = d; b = p; } } return b; };
    for (const b of g.list) {
      const k = b.d.kind; if (k === 'pole') continue; b.net = null; b.pole = null; if (b.ruin || !(b.d.kw || k === 'gen' || k === 'bat' || k === 'trans')) continue; const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (k === 'trans') { const l = best(cx, cy, b.w / 2, b.h / 2, b.f ? 1 : -1), r = best(cx, cy, b.w / 2, b.h / 2, b.f ? -1 : 1); b.na = l?.net || null; b.nb = r?.net || null; b.pole = l; b.pole2 = r; if (b.na && b.nb && b.na !== b.nb) b.na.trans.push(b); continue; }
      const p = best(cx, cy, b.w / 2, b.h / 2); if (!p) continue; b.pole = p; b.net = p.net; (k === 'gen' ? b.net.gens : k === 'bat' ? b.net.bats : b.net.cons).push(b);
    }
  }
  /** dt en segundos. Reparte en tres niveles de prioridad y guarda sat (0..1) en cada consumidor. */
  step(dt) {
    if (this.dirty) this.rebuild(); const g = this.g; let P = 0, D = 0, A = 0, S = 0, C = 0;
    for (const n of this.nets) for (const t of n.trans) { t.nb.inc = (t.nb.inc || 0) + (t.xf || 0); }
    for (const n of this.nets) {
      const dem = [0, 0, 0, 0]; for (const c of n.cons) dem[c.prio || 2] += c.want || 0; const lossF = Math.min(.35, n.loss); let need = (dem[1] + dem[2] + dem[3]) / (1 - lossF);
      let av = n.inc || 0, back = 0; n.inc = 0; const imp = av; for (const q of n.gens) if (q.backup) back += q.av || 0; else av += q.av || 0;
      let bout = 0, bin = 0, st = 0, bc = 0; for (const q of n.bats) { q.e ??= 0; if (q.c > 0 && q.on !== false) { bout += Math.min(q.d.io, q.e / dt); bin += Math.min(q.d.io, (q.d.cap - q.e) / dt); } st += q.e; bc += q.d.cap; }
      let exp = 0; for (const t of n.trans) { t.xf = 0; if (t.on === false || t.c <= 0) continue; const x = Math.max(0, Math.min(t.d.xfer, av - need - exp)); t.xf = x; exp += x; } need += exp;
      let useBack = 0; if (n.trip > 0) { n.trip -= dt; av = 0; bout = 0; if (n.trip <= 0) { n.trip = 0; n.over = 0; g.alert('rearme', 1, 'Red rearmada', n.poles[0], { key: 'rearme' + n.poles[0].id }); } }
      else if (av < need) useBack = Math.min(back, Math.max(0, need - av));
      const fromGen = Math.min(av + useBack, need), def = Math.max(0, need - fromGen), fromBat = Math.min(bout, def), given = fromGen + fromBat, spare = Math.max(0, av - need), toBat = Math.min(spare, bin);
      if (bout > 0 && fromBat) for (const q of n.bats) if (q.e > 0) q.e = Math.max(0, q.e - fromBat * dt * Math.min(q.d.io, q.e / dt) / bout); if (toBat) for (const q of n.bats) q.e = Math.min(q.d.cap, q.e + toBat * dt * Math.min(q.d.io, (q.d.cap - q.e) / dt) / bin);
      const local = av - imp, load = Math.max(0, fromGen + toBat - imp - useBack), f = local > 0 ? Math.min(1, load / local) : 0, fb = back > 0 ? useBack / back : 0; for (const q of n.gens) q.load = n.trip > 0 ? 0 : q.backup ? fb : f;
      for (const q of n.bats) q.load = toBat ? 1 : fromBat ? -1 : 0;
      let rem = Math.max(0, given * (1 - lossF) - exp * (1 - lossF)); for (const pr of [3, 2, 1]) { const s = dem[pr] > 0 ? Math.min(1, rem / dem[pr]) : 1; n['s' + pr] = s; rem -= dem[pr] * s; } for (const c of n.cons) c.sat = n.trip > 0 ? 0 : n['s' + (c.prio || 2)];
      const flow = given + toBat; if (flow > n.cap) { n.over += dt * (flow / n.cap); if (n.over > 4) { n.trip = 12; g.alert('disparo', 3, `Red disparada por sobrecarga: ${Math.round(flow)} kW sobre una línea de ${n.cap} kW`, n.poles[0], { key: 'trip' + n.poles[0].id, fix: 'Sustituye postes por torres y subestaciones, o divide la red con transformadores.' }); } } else n.over = Math.max(0, n.over - dt);
      n.prod = given + toBat; n.dem = need; n.avail = av + back; n.stored = st; n.bcap = bc; n.lossF = lossF; n.sat = need > 0 ? Math.min(1, given / need) : 1; n.flow = flow;
      n.dead = !(n.gens.length || n.bats.length || n.trans.length || imp > 0);
      if (n.dead && need > 5) { n.low = (n.low || 0) + dt; const c = n.cons.find(q => q.want > 0); if (n.low > 2 && c) { n.low = -60; g.alert('suelta', 2, `${c.name || c.d.n}: sin conectar a un generador`, c, { key: 'suelta' + n.poles[0].id, fix: g.list.some(q => q.d.kind === 'gen' && !q.ruin) ? `Une sus postes con los del generador: un poste enlaza con otro a ${n.poles[0].d.link} casillas como máximo.` : 'Construye un generador y únelo con postes.' }); } }
      else if (n.trip <= 0 && need > 5 && n.sat < .75) { n.low = (n.low || 0) + dt; if (n.low > 5) { n.low = -60; g.alert('deficit', 2, `Déficit eléctrico: ${Math.round(given)} de ${Math.round(need)} kW`, n.poles[0], { key: 'def' + n.poles[0].id, fix: 'Añade generación, revisa el combustible o baja la prioridad de máquinas secundarias.' }); } } else n.low = 0;
      P += n.prod; D += need; A += n.avail; S += st; C += bc;
    }
    this.tot = { prod: P, dem: D, avail: A, stored: S, cap: C };
  }
}
