// Estabilidad del terreno y sucesos. Todos tienen causa medible: vanos sin entibar, tensión acumulada por perforar en profundidad, clima.
import { W, H } from '../data/world.js';
import { MATS, ITEMS } from '../data/items.js';
import { DUG } from './world.js';
export class Stability {
  constructor(g) { this.g = g; this.pend = []; }
  prop(x, y) { const g = this.g, a = g.lat(2, x, y); return a && a.d.kind === 'prop' || !!g.lat(0, x, y); }
  /** Vano de techo excavado y sin apoyo que contiene (x, y). */
  span(x, y) {
    const w = this.g.world; if (!w.in(x, y - 1) || w.mat[y * W + x] || !w.mat[(y - 1) * W + x] || !(w.flag[y * W + x] & DUG)) return null; const ok = i => !w.mat[y * W + i] && w.mat[(y - 1) * W + i] && (w.flag[y * W + i] & DUG); let a = x, b = x, k = 0;
    const held = i => { for (let j = 0; j < 10; j++) { if (w.mat[(y + j) * W + i]) return false; const p = this.g.lat(2, i, y + j); if (p && p.d.kind === 'prop') return true; if (this.g.lat(0, i, y + j)?.d.kind === 'wall') return true; } return false; };
    if (held(x)) return null; while (k++ < 60 && ok(a - 1) && !held(a - 1)) a--; k = 0; while (k++ < 60 && ok(b + 1) && !held(b + 1)) b++; const m = MATS[w.mat[(y - 1) * W + x]], pr = [a - 1, b + 1].filter(i => held(i)).length; return { a, b, y, len: b - a + 1, max: Math.round(m.span * (1 + pr * .35)), m };
  }
  check(x, y, f = 1) { for (let j = y - 1; j <= y + 3; j++) { const s = this.span(x, j); if (s && s.y - this.g.world.surf[x] > 2 && s.len > s.max * f && !this.pend.some(p => p.y === s.y && p.a <= s.b && p.b >= s.a)) { this.pend.push({ ...s, t: 5 }); this.g.alert('techo', 3, `Techo inestable: vano de ${s.len} casillas (${s.m.n.toLowerCase()} admite ${s.max})`, { x: (s.a + s.b) >> 1, y: s.y }, { key: 'techo' + s.a + s.y, fix: 'Coloca entibado antes de que ceda, o parte el vano con hormigón.' }); this.g.emit('creak', { x: (s.a + s.b) >> 1, y: s.y }); } } }
  step(dt) {
    const g = this.g, w = g.world; for (const p of this.pend) { p.t -= dt; g.emit('grit', { x: p.a + g.rnd() * (p.b - p.a), y: p.y }); if (p.t > 0) continue; p.ok = 1; const s = this.span((p.a + p.b) >> 1, p.y); if (!s || s.len <= s.max) { g.alert('techo', 0, 'Techo asegurado a tiempo', { x: p.a, y: p.y }, { key: 'ok' + p.a }); continue; }
      let hit = 0; const c = (s.a + s.b) / 2, hw = s.len / 2; for (let x = s.a; x <= s.b; x++) { const h = Math.round((1 - Math.abs(x - c) / hw) * 2.6); for (let k = 0; k < h; k++) { const y = s.y - 1 - k; if (y < w.surf[x] + 1 || g.at(x, y)) break; const m = w.mat[y * W + x]; if (!m) break; w.dig(x, y); w.flag[y * W + x] &= ~DUG; let fy = s.y; while (fy < H - 4 && !w.solid(x, fy + 1) && !g.at(x, fy + 1)) fy++; if (k < 2) { const b = g.at(x, fy + 1) || g.at(x, fy); if (b) { if (b.c != null && b.d.wear) { b.c = Math.max(0, b.c - 25); hit++; } } else if (!w.solid(x, fy)) w.fill(x, fy, m); } } for (let k = 0; k < 6; k++) if (!w.mat[(s.y + k) * W + x]) w.flag[(s.y + k) * W + x] &= ~DUG; }
      g.res.collapses++; g.alert('derrumbe', 3, `Derrumbe de ${s.len} casillas${hit ? ': maquinaria dañada' : ''}`, { x: c | 0, y: s.y }, { key: 'der' + s.a + s.y, fix: 'Despeja el escombro y entiba la galería.' }); g.emit('collapse', { x: c, y: s.y, n: s.len }); const P = g.player; if (Math.abs(P.x - c) < hw && Math.abs(P.y - s.y) < 5) P.hurt(30, 'derrumbe'); } this.pend = this.pend.filter(p => !p.ok);
  }
}
export function stepEvents(g) {                                                       // cada segundo
  const w = g.world; g.stress = Math.max(0, g.stress - .02);
  if (g.stress > 60 && g.rnd() < (g.stress - 50) / 2500) {
    const L = g.list.filter(b => b.d.kind === 'drill' || b.d.kind === 'tunnel'), s = L[g.rnd() * L.length | 0] || g.hq, mag = Math.min(7, 3 + g.stress / 60); g.stress *= .25; g.quake = 4; g.alert('sismo', 2, `Sismo de magnitud ${mag.toFixed(1)}`, s, { key: 'sismo' + g.sec, fix: 'Lo provoca la perforación intensa a gran profundidad. Repara, entiba y reparte los pozos.' }); g.emit('quake', { x: s.x, y: s.y, mag });
    for (const b of g.list) if (b.d.wear && !b.ruin && Math.abs(b.x - s.x) < 50) b.c = Math.max(3, b.c - g.rnd() * mag * 2.2); for (let i = 0; i < 40; i++) { const x = s.x + (g.rnd() - .5) * 90 | 0, y = s.y + (g.rnd() - .5) * 60 | 0; if (w.in(x, y)) g.stab.check(x, y, .72); }
    const D = w.deposits.filter(d => d && !d.seen && Math.hypot(d.x - s.x, d.y - s.y) < 90); if (D.length) { const d = D[g.rnd() * D.length | 0]; w.reveal(d.x, d.y, 9); d.seen = true; g.alert('hallazgo', 0, `El sismo deja al descubierto ${ITEMS[d.o].n.toLowerCase()}`, d, { key: 'h' + d.id }); }
  }
  g.storm = Math.max(0, g.storm - 1); if (!g.storm && g.sec > 900 && g.rnd() < 1 / 2400) { g.storm = 90; g.alert('tormenta', 1, 'Tormenta de polvo: los paneles solares rinden al 20 %', null, { key: 'tor' + g.sec, fix: 'Tira de baterías o de generación en reserva.' }); }
}
