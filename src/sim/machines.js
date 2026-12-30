// Máquinas: una función por tipo. Estados: 0 inactiva, 1 activa, 2 procesando, 3 bloqueada, 4 sin energía, 5 dañada, 6 mantenimiento.
import { W, H } from '../data/world.js';
import { ITEMS, IK, MATS, ORE } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { DX, DY } from './belts.js';
import { OREK } from '../data/items.js';
import { ambient } from './gen.js';
import { hash2 } from './noise.js';
export const ST = ['inactiva', 'activa', 'procesando', 'bloqueada', 'sin_energia', 'danada', 'mantenimiento'];
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; if (o[k] <= 1e-6) delete o[k]; };
export const total = o => { let s = 0; for (const k in o) s += o[k]; return s; };

export class Machines {
  constructor(g) { this.g = g; }
  recipesFor(b) { const g = this.g; return Object.keys(RECIPES).filter(k => RECIPES[k].m === b.d.m && g.recipeOk(k) && (RECIPES[k].T || 0) <= (b.d.Tmax || 1e9)); }
  autoList(b) { if (b.rl && b.rv === this.g.techRev) return b.rl; b.rv = this.g.techRev; return b.rl = this.recipesFor(b).filter(k => !(b.d.fuel && RECIPES[k].in.carbon)); }
  isFuel(b, k) { return !!((b.d.fuel || b.d.fuelgen) && ITEMS[k].mj && (b.d.kind !== 'craft' || !this.needs(b, k) || (b.fuel ? total(b.fuel) : 0) < 3)); }
  recipeOf(b) {                                                                      // 'auto': primera receta con ingredientes completos
    if (b.rec !== 'auto') return b.rec; if (b.cur && b.pr > 0) return b.cur;
    const L = this.autoList(b); let part = null; for (const k of L) { const R = RECIPES[k]; let ok = true, any = false; for (const i in R.in) { if ((b.inv[i] || 0) < R.in[i]) ok = false; if (b.inv[i]) any = true; } if (ok && any) return b.cur = k; if (any) part ??= k; } return b.cur = part;
  }
  /** ¿Cuánto más admite b del material k? */
  room(b, k, hand) {                                                                 // a mano se admite una pila entera; por cinta, solo lo justo para no acaparar
    const d = b.d, kind = d.kind; if (b.c <= 0 && kind !== 'chest' && kind !== 'hq') return 0;
    if (kind === 'chest' || kind === 'hq') return b.only && b.only !== k ? 0 : d.cap - total(b.inv);
    if (kind === 'export') return b.only && b.only !== k ? 0 : d.cap - total(b.inv);
    if (kind === 'station') return b.dest || kind === 'x' ? d.cap - total(b.inv) : 0;
    if (kind === 'lab') return k[0] === 'k' && k.length === 2 ? Math.max(0, 12 - (b.inv[k] || 0)) : 0;
    if (kind === 'workshop') return k === 'repuesto' ? 40 - (b.inv[k] || 0) : 0;
    let r = 0; if (this.isFuel(b, k)) r = Math.max(0, (hand ? 40 : 10) - (b.fuel?.[k] || 0)); if (d.itemgen && k === d.itemgen[0]) r = 4 - (b.inv[k] || 0);
    if (kind === 'core') return 0;
    if (kind === 'craft') { const n = this.needs(b, k); if (n) r = Math.max(r, (hand ? Math.max(n * 20, 50) : Math.max(n * 3, 6)) - (b.inv[k] || 0)); }
    return Math.max(0, r);
  }
  needs(b, k) { if (b.rec === 'auto') { const L = this.autoList(b); const mix = Object.keys(b.inv); let m = 0; for (const r of L) { const R = RECIPES[r]; if (R.in[k] && (!mix.length || mix.includes(k) || mix.some(q => R.in[q]))) m = Math.max(m, R.in[k]); } return m; } return b.rec ? RECIPES[b.rec].in[k] || 0 : 0; }
  give(b, k, n, hand) {
    const r = Math.min(n, this.room(b, k, hand)); if (r <= 0) return 0; const d = b.d; if (this.isFuel(b, k)) { b.fuel ??= {}; add(b.fuel, k, r); } else { add(b.inv, k, r); } return r;
  }
  /** Búfer de salida: corto si alguien recoge por un puerto, una pila de 50 si se retira a mano. */
  buf(b, n, k) { return this.outs(b).some(o => k ? this.takes(b, o, k) : this.g.at(o.tx, o.ty)) ? n : 50; }
  /** ¿Lo que hay ante el puerto o puede recibir k alguna vez? Una cinta que viene hacia aquí o una máquina que no usa k no cuentan como salida. */
  takes(b, o, k) {
    const t = this.g.at(o.tx, o.ty); if (!t || t === b) return false; const K = t.d.kind;
    if (K === 'belt' || K === 'under' || K === 'router') return t.r !== ((o.r + 2) & 3) || K === 'router' && t.d.mode === 'cross';
    if (K === 'chest' || K === 'hq' || K === 'export' || K === 'station') return true;
    if (K === 'lab') return k[0] === 'k' && k.length === 2; if (K === 'workshop') return k === 'repuesto';
    return !!(ITEMS[k].mj && (t.d.fuel || t.d.fuelgen) || t.d.itemgen && t.d.itemgen[0] === k || K === 'craft' && this.needs(t, k));
  }
  /** Explica una salida llena: qué lado está atascado o dónde poner la cinta. */
  blocked(b, k, p, what) {
    const O = this.outs(b), side = o => ['a la derecha', 'abajo', 'a la izquierda', 'arriba'][o.r], own = O[p] && this.takes(b, O[p], k) ? O[p] : O.find(o => this.takes(b, o, k)); if (own) return `${what}: lo que hay ${side(own)} no admite más.`;
    return `${what}: pon una cinta o un almacén ${[...new Set(O.map(side))].join(' o ')}.`;
  }
  outs(b) { const d = b.d, L = d.out; if (!L) return []; if (b.oc) return b.oc; return b.oc = L.map(([dx, dy, r]) => { if (b.f) { dx = b.w - 1 - dx; r = r === 0 ? 2 : r === 2 ? 0 : r; } const x = b.x + dx, y = b.y + dy; return { x, y, r, tx: x + DX[r], ty: y + DY[r] }; }); }
  /** Entrega físicamente lo que haya en el búfer del puerto a la cinta o máquina de enfrente. */
  push(b) {
    const O = this.outs(b), g = this.g; if (!O.length) return; const n = b.out.length;
    for (let p = 0; p < O.length; p++) {
      const o = O[p], t = g.at(o.tx, o.ty); if (!t || t === b) continue;
      if (b.d.kind === 'chest' || b.d.kind === 'hq' || b.d.kind === 'station') { const src = b.d.kind === 'station' ? b.rcv : b.inv; if (b.hold) continue; if (b.pf && b.pf[p] === false) continue; const sel = b.pick; const keys = sel ? src[sel] ? [sel] : [] : Object.keys(src); if (!keys.length) continue; const s = b.rr = ((b.rr || 0) + 1) % keys.length; for (let i = 0; i < keys.length; i++) { const k = keys[(s + i) % keys.length]; if (g.offerK(t, k, o.r, b)) { add(src, k, -1); break; } } continue; }
      const buf = p < n ? b.out[p] : null; const one = q => { for (const k in q) if (q[k] >= 1 && g.offerK(t, k, o.r, b)) { add(q, k, -1); return true; } return false; };
      if (buf) for (let i = 0; i < 2; i++) if (!one(buf)) break;
      const other = O[1 - p], q = b.out[1 - p]; if (p < 2 && n > 1 && other) for (const k in q) if (q[k] >= 1 && !this.takes(b, other, k) && this.takes(b, o, k) && g.offerK(t, k, o.r, b)) { add(q, k, -1); break; }      // si el otro lado no sirve para k, sale todo por este
    }
  }
  burn(b, kj) { b.fb ??= 0; while (b.fb < kj) { const k = b.fuel && Object.keys(b.fuel).sort((x, y) => (x === 'madera' ? 0 : 1) - (y === 'madera' ? 0 : 1))[0]; if (!k) return b.fb > 0 ? (b.fb = 0, false) : false; add(b.fuel, k, -1); this.g.stat(k, -1); b.fb += ITEMS[k].mj * 1000; } b.fb -= kj; return true; }
  hasFuel(b) { return (b.fb || 0) > 0 || b.fuel && total(b.fuel) > 0; }

  step(b, dt) {
    const g = this.g, d = b.d, k = d.kind; b.why = null; let st = 1, util = 0; b.want = 0;
    if (b.fix > 0) { b.fix -= dt; b.st = 6; if (b.fix <= 0) b.c = 100; return; }
    if (d.kw || d.gen || k === 'craft' || k === 'drill') {
      if (b.c <= 0) { b.st = 5; b.why = 'Averiada. Repárala con repuestos (R) o cubre la zona con un taller.'; this.cool(b, 0, dt); b.av = 0; return; }
      if (!b.on || b.ch != null && b.ch >= 0 && g.sig[b.ch] === !!b.chInv) { b.st = 0; b.why = b.on ? `Detenida por la señal del canal ${b.ch + 1}.` : 'Apagada a mano.'; b.av = 0; this.cool(b, 0, dt); return; }
      if ((g.tick >> 1) % 20 === b.id % 20) { let w = 0; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (g.world.flv[(b.y + y) * W + b.x + x] > 3) w++; b.wet = k === 'pump' || d.needs === 'agua' ? 0 : w / (b.w * b.h); b.mono = g.monoAt(b.x, b.y); }
      if (b.wet > .5) { b.st = 3; b.why = 'Inundada. Achica el agua con una bomba en modo achique.'; b.c -= .05 * dt; b.av = 0; return; }
    }
    b.sat ??= 0; const T = b.T || 16, hot = T <= 120 ? 1 : Math.max(0, 1 - (T - 120) / 80), wearE = b.c >= 50 ? 1 : .5 + b.c / 100, pw = d.kw ? b.pole ? b.sat : 0 : 1; b.eff = hot * wearE * pw * (b.mono ? 1.5 : 1);
    const run = this[k]; if (run) { const r = run.call(this, b, dt); st = r[0]; util = r[1]; }
    if (d.kw && b.want > 0 && pw < .1 && st !== 3) { st = 4; b.why = b.pole ? (b.net?.trip > 0 ? 'Red disparada por sobrecarga.' : b.net?.dead ? 'Sin conectar a un generador: faltan postes entre los dos.' : 'La red no da abasto.') : 'Sin poste a su alcance.'; util = 0; }
    if (hot <= .02 && st === 2) { st = 3; b.why = 'Sobrecalentada. Acerca un refrigerador o llévala a una zona más fría.'; }
    b.st = st; b.util = (b.util || 0) * .9 + util * .1; this.cool(b, util, dt);
    if (util > 0) { const pol = g.env.polAt(b.x, b.y); b.c -= (d.wear || 0) * util * dt * .03 * (1 + pol / 90) * (T > 120 ? 1 + (T - 120) / 40 : 1) * (1 + g.fx.wear); if (b.c <= 0) { b.c = 0; g.alert('averia', 2, `${b.name || d.n}: avería por desgaste`, b, { key: 'av' + b.id, fix: 'Repárala con repuestos o construye un taller de mantenimiento cerca.' }); g.emit('break', b); }
      const p = (d.pol || 0) + (k === 'craft' && b.cur ? RECIPES[b.cur]?.pol || 0 : 0); if (p) g.env.add(g.env.pol, b.x + b.w / 2, b.y, p * util * dt / 14); }
    this.push(b);
  }
  cool(b, util, dt) {
    const g = this.g, d = b.d; if (!d.heat && !(b.T > 1)) { b.T ??= 16; return; } if (!(b.amb && (g.tick >> 1) % 20 !== b.id % 20)) b.amb = ambient(g.world, b.x, b.y);
    const a = b.amb + g.env.heatAt(b.x, b.y) * (b.chill ? .4 : 1) - Math.min(b.chill || 0, 3) * 12; b.T ??= a; const kk = .02 * Math.max(.7, b.w * b.h / 9) * (1 + 1.6 * (b.chill || 0)); b.T += ((d.heat || 0) * util - (b.T - a) * kk) * dt; if (d.heat && util) g.env.add(g.env.heat, b.x + b.w / 2, b.y, d.heat * util * dt * .07);
    if (b.T > 135 && util > 0) g.alert('calor', 2, `${b.name || d.n} a ${Math.round(b.T)} °C`, b, { key: 'hot' + b.id, fix: 'Pierde rendimiento y se desgasta antes. Coloca un refrigerador a menos de 10 casillas.' });
  }

  // ——— Extracción
  targets(b) {
    const g = this.g, d = b.d, w = g.world, L = [], cx = b.x + (b.w >> 1), y0 = b.y + b.h; let hard = 0;
    for (let y = y0; y < Math.min(H - 3, y0 + d.ry); y++) for (let x = cx - d.rx; x <= cx + d.rx - (b.w % 2 ? 0 : 1); x++) { const i = y * W + x; if (x > 1 && x < W - 2 && w.ore[i]) { if (ORE[OREK[w.ore[i]]].h <= d.tier) L.push(i); else hard++; } }
    b.tg = L; b.tt = g.tick; b.hardT = hard; b.ti = 0; let v = 0; const m = {}; for (const i of L) { v += w.amt[i]; m[OREK[w.ore[i]]] = (m[OREK[w.ore[i]]] || 0) + w.amt[i]; } b.left = v; b.mix = m;
  }
  drill(b, dt) {
    const g = this.g, d = b.d, w = g.world; if (!b.tg || g.tick - b.tt > 400) this.targets(b); if (!b.tg.length) { b.why = b.hardT ? 'La veta exige una máquina de más nivel.' : 'Sin mineral al alcance. Mira la zona de extracción al colocarla.'; return [0, 0]; }
    const ok = Object.keys(b.out[0])[0]; if (total(b.out[0]) >= this.buf(b, 12, ok)) { b.why = this.blocked(b, ok, 0, `Salida llena de ${ITEMS[ok].n.toLowerCase()}`); return [3, 0]; }
    const dep = Math.max(0, w.depth(b.x, b.y)); b.want = (d.kw || 0) * (1 + dep / 250); if (d.fuel && !this.burn(b, d.fuel * dt)) { b.why = 'Sin combustible: dale carbón o madera.'; return [4, 0]; }
    const i = b.tg[b.ti % b.tg.length], D = w.deposits[w.dep[i]], k = OREK[w.ore[i]]; if (!k || !w.amt[i]) { b.tg.splice(b.ti % b.tg.length, 1); return [2, b.eff]; }
    const sp = d.rate * b.eff * (1 + g.fx.mine) * (D?.pur || 1) / (1 + dep / 500); b.rate = sp; b.pr += sp * dt; if (b.eff < .02) return [1, 0];
    while (b.pr >= 1) { b.pr -= 1; add(b.out[0], k, 1); g.stat(k, 1); g.res.mined++; w.amt[i]--; w.mark(i); b.left--; if (D) { D.vol--; if (D.con > .5) g.env.add(g.env.pol, b.x, b.y, D.con * .1); } b.ti++; if (!w.amt[i]) { w.ore[i] = 0; w.touch(i % W, (i / W) | 0); b.tg = null; g.stress += .2; break; } else if (w.amt[i] === 120) w.touch(i % W, (i / W) | 0); }
    if (b.left < 150 && b.left > 0) g.alert('agota', 1, `${b.name || d.n}: quedan ${b.left} unidades de mineral`, b, { key: 'ago' + b.id, fix: 'Prospecta otra veta y prepara el traslado.' }); g.stress += dep * dt * 2e-5 * d.tier;
    return [2, b.eff];
  }
  digger(b, dt) {
    const g = this.g, w = g.world, y = b.y + b.h, m = w.mat[y * W + b.x + 1] || 1; if (total(b.out[0]) >= this.buf(b, 12)) { b.why = 'Salida bloqueada.'; return [3, 0]; } b.want = b.d.kw; b.rate = b.d.rate * b.eff * (1 + g.fx.mine); if (b.eff < .02) return [1, 0]; b.pr += b.rate * dt;
    while (b.pr >= 1) { b.pr--; b.nn = (b.nn || 0) + 1; const M = MATS[m], k = m === 2 && b.nn % 5 === 0 ? 'caliza' : b.nn % 2 === 0 ? M.alt : M.drop; add(b.out[0], k, 1); g.stat(k, 1); } b.mix = { [MATS[m].drop]: 1 }; return [2, b.eff];
  }
  tunnel(b, dt) {
    const g = this.g, w = g.world, dir = b.f ? 1 : -1, x = b.f ? b.x + b.w + (b.adv || 0) : b.x - 1 - (b.adv || 0); if (total(b.out[0]) >= 30) { b.why = 'Salida bloqueada: retira el escombro.'; return [3, 0]; } if ((b.adv || 0) >= b.d.len) { b.why = 'Galería terminada. Reubícala para seguir.'; return [0, 0]; }
    let hd = 0, any = false; for (let j = 0; j < 3; j++) { const y = b.y + j; hd = Math.max(hd, w.hard(x, y)); if (g.at(x, y)) { b.why = 'Hay una estructura en la trayectoria.'; return [0, 0]; } if (w.solid(x, y)) any = true; } if (hd > b.d.tier) { b.why = 'Roca demasiado dura para este nivel.'; return [0, 0]; }
    b.want = b.d.kw; if (b.eff < .02) return [1, 0]; b.pr += b.eff * dt / (any ? 1.2 + hd * .9 : .15); if (b.pr >= 1) { b.pr = 0; for (let j = 0; j < 3; j++) { const y = b.y + j, i = y * W + x; if (!w.mat[i]) continue; const k = w.ore[i] ? OREK[w.ore[i]] : MATS[w.mat[i]].drop, n = w.ore[i] ? Math.min(12, w.amt[i]) : 1; add(b.out[0], k, n); g.stat(k, n); w.dig(x, y); g.emit('dig', { x, y }); } b.adv = (b.adv || 0) + 1; w.reveal(x + dir * 2, b.y + 1, 5); g.stress += .15; g.stab.check(x, b.y); } return [2, b.eff];
  }
  oil(b, dt) {
    const g = this.g, w = g.world, d = b.d; if (b.cnt == null || g.tick - b.tt > 600) { b.tt = g.tick; let n = 0; const cx = b.x + 2; for (let y = b.y + b.h; y < Math.min(H, b.y + b.h + d.ry); y++) for (let x = cx - d.rx; x <= cx + d.rx; x++) if (OREK[w.ore[y * W + x]] === 'fosil') n++; b.cnt = n; } if (b.cnt < 4) { b.why = 'No hay madera fósil debajo: sin bolsa de crudo.'; return [0, 0]; }
    b.fo ??= { crudo: 0 }; b.fo.crudo -= g.fluids.put(b, 'crudo', b.fo.crudo); if (b.fo.crudo > 60) { b.why = 'Sin salida para el crudo: conecta una tubería.'; return [3, 0]; } b.want = d.kw; b.rate = Math.min(1, b.cnt / 40) * 24 * b.eff; b.fo.crudo += b.rate * dt; return [b.eff > .02 ? 2 : 1, b.eff];
  }
  // ——— Proceso
  craft(b, dt) {
    const g = this.g, d = b.d; b.fi ??= {}; b.fo ??= {}; for (const f in b.fo) if (b.fo[f] > 0) b.fo[f] -= g.fluids.put(b, f, b.fo[f]);
    const rk = this.recipeOf(b); if (!rk) { b.why = b.rec === 'auto' ? 'Sin material de entrada.' : 'Elige una receta.'; b.cur = null; return [b.rec === 'auto' ? 1 : 0, 0]; } b.cur = rk; const R = RECIPES[rk];
    for (const f in R.fin || {}) { const c = R.fin[f] * 3; if ((b.fi[f] || 0) < c) b.fi[f] = (b.fi[f] || 0) + g.fluids.take(b, f, c - (b.fi[f] || 0)); }
    if (!(b.pr > 0)) {
      for (const i in R.out) if ((b.out[0][i] || 0) >= this.buf(b, Math.max(6, R.out[i] * 3), i)) { b.why = this.blocked(b, i, 0, `Salida llena de ${ITEMS[i].n.toLowerCase()}`); return [3, 0]; } for (const i in R.by || {}) if ((b.out[1][i] || 0) >= this.buf(b, 8, i)) { b.why = this.blocked(b, i, 1, `Subproducto atascado, ${ITEMS[i].n.toLowerCase()}`); return [3, 0]; }
      for (const f in R.fout || {}) if ((b.fo[f] || 0) >= R.fout[f] * 2) { if (f === 'agua') { b.fo.agua = 0; continue; }   // el agua limpia sobrante se vierte: devolverla a una red llena no debe parar la depuradora
        b.why = `Sin desagüe: ${f.replace('_', ' ')}. Conecta una tubería vacía o un tanque.`; return [3, 0]; }
      for (const i in R.in) if ((b.inv[i] || 0) < R.in[i]) { b.why = `Falta ${ITEMS[i].n.toLowerCase()}.`; return [1, 0]; } for (const f in R.fin || {}) if ((b.fi[f] || 0) < R.fin[f]) { b.why = `Falta ${f.replace('_', ' ')}${(b.fnets || []).some(n => n.dry) ? ': la presión no alcanza esta altura, añade una bomba de refuerzo' : ' por tubería'}.`; return [1, 0]; }
      if (d.fuel && !this.hasFuel(b)) { b.why = 'Sin combustible: dale carbón o madera.'; return [4, 0]; }
      if (d.kw && b.eff < .02) { b.want = d.kw; return [1, 0]; }
      for (const i in R.in) { add(b.inv, i, -R.in[i]); g.stat(i, -R.in[i]); } for (const f in R.fin || {}) b.fi[f] -= R.fin[f]; b.pr = 1e-6;
    }
    b.want = d.kw; if (d.fuel && !this.burn(b, d.fuel * dt)) { b.why = 'Sin combustible.'; return [4, 0]; }
    let e = b.eff; if (d.tsens && b.T > d.tsens) e *= Math.max(.1, 1 - (b.T - d.tsens) / 80); b.spd = (d.speed || 1) * e * (1 + g.fx.craft); b.pr += b.spd * dt / R.t;
    if (b.pr >= 1) { b.pr = 0; for (const i in R.out) { add(b.out[0], i, R.out[i]); g.stat(i, R.out[i]); } for (const i in R.by || {}) { add(b.out[1], i, R.by[i]); g.stat(i, R.by[i]); } for (const f in R.fout || {}) b.fo[f] = (b.fo[f] || 0) + R.fout[f]; b.made = (b.made || 0) + 1; g.res.crafted[rk] = (g.res.crafted[rk] || 0) + 1; }
    return [e > .02 ? 2 : 1, e];
  }
  // ——— Energía
  gen(b, dt) {
    const g = this.g, d = b.d, w = g.world, load = b.load || 0; let cap = 0;
    if (d.fuelgen) { if (!this.hasFuel(b)) { b.av = 0; b.why = 'Sin combustible: carbón, madera o combustible refinado.'; return [4, 0]; } cap = 1; if (load > 0 && !this.burn(b, d.gen * load / d.eff * dt)) cap = 0; }
    else if (d.fgen) { const [f, r] = d.fgen; b.fi ??= {}; const c = r * 2; b.fi[f] = (b.fi[f] || 0) + g.fluids.take(b, f, c - (b.fi[f] || 0)); cap = Math.min(1, b.fi[f] / (r * .5)); b.fi[f] = Math.max(0, b.fi[f] - r * load * dt); if (cap < .05) b.why = 'Falta vapor.'; }
    else if (d.itemgen) { const [i, dur, waste] = d.itemgen, [cf, cr] = d.coolant; b.fi ??= {}; b.fi[cf] = (b.fi[cf] || 0) + g.fluids.take(b, cf, cr * 4 - (b.fi[cf] || 0)); if (waste && (b.out[0][waste] || 0) >= 6) { b.av = 0; b.why = 'Residuos sin retirar.'; return [3, 0]; }
      if (!(b.rod > 0)) { if (b.inv[i] >= 1) { add(b.inv, i, -1); g.stat(i, -1); b.rod = dur; if (waste) add(b.out[0], waste, 1); } else { b.av = 0; b.why = `Falta ${ITEMS[i].n.toLowerCase()}.`; return [1, 0]; } } if (b.fi[cf] < cr * .5) { b.av = 0; b.why = `Parada de emergencia: sin ${cf.replace('_', ' ')}.`; g.alert('scram', 3, `${d.n}: parada de emergencia`, b, { key: 'scram' + b.id, fix: 'Restablece el caudal de refrigeración.' }); return [3, 0]; } cap = 1; b.rod -= load * dt; b.fi[cf] -= cr * load * dt; }
    else if (d.needs === 'agua') { if ((g.tick >> 1) % 30 === b.id % 30 || b.wt == null) b.wt = g.touching(b, 1, 2); cap = b.wt > 2 ? 1 : 0; if (!cap) b.why = 'Debe tocar una masa de agua.'; }
    else if (d.needs === 'sol') { if (b.sky == null || (g.tick >> 1) % 100 === b.id % 100) b.sky = g.openSky(b.x, b.y, b.w); cap = b.sky * g.sun() * Math.max(.2, 1 - g.env.polAt(b.x, b.y) / 160) * (g.storm > 0 ? .2 : 1) * (w.reg[b.x] === 1 ? 1.25 : 1); if (!b.sky) b.why = 'Necesita cielo abierto.'; else if (cap < .05) b.why = 'Es de noche.'; }
    else if (d.needs === 'viento') { if (b.sky == null || (g.tick >> 1) % 100 === b.id % 100) b.sky = g.openSky(b.x, b.y, b.w); cap = b.sky * Math.min(1.3, (.35 + g.env.wind * .65) * (.55 + Math.max(0, 105 - b.y) / 70)); if (!b.sky) b.why = 'Necesita cielo abierto.'; }
    else if (d.needs === 'calor') { if (b.hv == null || (g.tick >> 1) % 100 === b.id % 100) { const a = ambient(w, b.x, b.y), lv = g.touching(b, 2, 6), v = w.vents.some(x => Math.abs(x - b.x - 2) < 5) && w.depth(b.x, b.y) < 3 ? 1 : 0; b.hv = Math.min(1.3, Math.max(0, (a - 60) / 50) + Math.min(1, lv / 10) + v); } cap = b.hv; if (cap < .1) { cap = 0; b.why = 'Roca demasiado fría: busca más de 80 °C, lava o una fumarola.'; } }
    b.av = d.gen * cap * (b.c >= 50 ? 1 : .5 + b.c / 100) * (b.T > 150 ? .5 : 1); if (!b.net) { b.why = 'Sin poste a su alcance.'; return [1, 0]; } return [cap <= 0 ? 4 : load > .01 ? 2 : 1, cap > 0 ? load : 0];
  }
  bat(b) { return [b.e > 0 ? b.load ? 2 : 1 : 0, 0]; }
  trans(b) { if (!b.na || !b.nb) b.why = 'Necesita un poste a cada lado.'; else if (b.na === b.nb) b.why = 'Ambos lados son la misma red.'; return [b.xf > 1 ? 2 : b.why ? 0 : 1, 0]; }
  // ——— Fluidos y servicios
  pump(b, dt) {
    const g = this.g, w = g.world, n = g.touching(b, 1, 2); b.run = false; if (n < 2) { b.why = 'No toca agua.'; return [0, 0]; } b.want = b.d.kw; if (b.eff < .02) return [1, 0];
    if (b.drain) { b.ac = (b.ac || 0) + b.eff * dt * 12; while (b.ac >= 8) { b.ac -= 8; if (!g.sip(b)) break; } b.run = true; g.fluids.put(b, 'agua_sucia', 8 * dt); return [2, b.eff]; }
    b.run = true; const got = g.fluids.put(b, 'agua', b.d.rate * b.eff * dt); if (got <= 0) { b.why = 'Red llena o con otro fluido.'; return [(b.fnets || []).length ? 1 : 0, 0]; } return [2, b.eff];
  }
  booster(b) { b.want = b.d.kw; return [b.eff > .3 ? 2 : 1, b.eff * .5]; }
  tank() { return [1, 0]; }
  lab(b, dt) {
    const g = this.g, t = g.activeTech(); if (!t) { b.why = 'Sin investigación activa.'; return [0, 0]; } if (!(b.pr > 0)) { for (const k in t.c) if ((b.inv[k] || 0) < t.c[k]) { b.why = `Falta ${ITEMS[k].n.toLowerCase()}.`; return [1, 0]; } if (b.eff < .02) { b.want = b.d.kw; return [1, 0]; } for (const k in t.c) { add(b.inv, k, -t.c[k]); g.stat(k, -t.c[k]); } b.pr = 1e-6; }
    b.want = b.d.kw; b.pr += b.eff * dt / t.t * (1 + .2 * g.staffOn('ingeniero')); if (b.pr >= 1) { b.pr = 0; g.advance(1); } return [b.eff > .02 ? 2 : 1, b.eff];
  }
  workshop(b, dt) {
    const g = this.g; b.want = 4; if (!(b.inv.repuesto > 0)) { b.why = 'Sin repuestos.'; return [1, 0]; } b.want = b.d.kw; if (b.eff < .02) return [1, 0]; b.cd = (b.cd || 0) - dt * b.eff; if (b.cd > 0) return [b.job ? 2 : 1, 0]; b.job = 0;
    let q = null; const th = b.umbral ?? 60; for (const o of g.list) if (o !== b && o.d.wear && o.c < th && !(o.fix > 0) && !o.ruin && Math.abs(o.x - b.x) <= b.d.range && Math.abs(o.y - b.y) <= b.d.range && (!q || o.c < q.c)) q = o; if (!q) { b.cd = 1; return [1, 0]; }
    add(b.inv, 'repuesto', -1); g.stat('repuesto', -1); q.fix = 2.5; q.c = Math.max(1, q.c); b.cd = 3; b.job = 1; g.emit('repair', q); return [2, 1];
  }
  cooler(b, dt) { const g = this.g; b.want = b.d.kw; if (b.eff < .02) return [1, 0]; b.fi ??= {}; const r = g.fluids.take(b, 'refrigerante', .5 * dt * 4); b.boost = r > 0 ? 3 : 1; b.act = b.eff; g.env.add(g.env.heat, b.x, b.y, -2 * dt * b.boost); return [2, b.eff]; }
  scrubber(b, dt) { const g = this.g; b.want = b.d.kw; if (b.eff < .02) return [1, 0]; b.fi ??= {}; b.fi.agua = (b.fi.agua || 0) + g.fluids.take(b, 'agua', 10 - (b.fi.agua || 0)); if (b.fi.agua < 1) { b.why = 'Falta agua.'; return [1, 0]; } let u = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = b.x + i * 8, y = b.y + j * 8, p = g.env.polAt(x, y), r = Math.min(p, (3 + p * .06) * dt * b.eff * .4); if (r > 0) { g.env.add(g.env.pol, x, y, -r); u += r; } } if (u > .001) b.fi.agua -= 3 * dt; return [u > .001 ? 2 : 1, u > .001 ? b.eff : 0]; }
  radar(b, dt) { const g = this.g; b.want = b.d.kw; if (b.eff < .02) return [1, 0]; b.rr2 ??= 12; b.pr += b.eff * dt / (2 + b.rr2 / 14); if (b.pr >= 1) { b.pr = 0; b.rr2 = Math.min(b.d.range, b.rr2 + 2); g.scanAt(b.x, b.y, b.rr2, true); if (b.rr2 >= b.d.range) b.done = 1; } if (b.done) b.why = 'Zona cartografiada por completo.'; return [2, b.eff]; }
  lamp(b) { b.want = 2; return [b.eff > .1 ? 1 : 4, 0]; }
  beacon(b) { b.want = b.d.kw; return [b.eff > .1 ? 2 : 1, 0]; }
  station() { return [1, 0]; }
  export(b) { const g = this.g; b.want = b.d.kw; if (b.sky == null || (g.tick >> 1) % 100 === b.id % 100) b.sky = g.openSky(b.x, b.y, b.w); if (!b.sky) { b.why = 'Necesita cielo abierto.'; return [3, 0]; } if (b.eff < .02) return [1, 0]; const n = total(b.inv); b.cd = (b.cd ?? 15) - .1; if (b.cd <= 0 && n > 0) { g.eco.sell(b); b.cd = 15; b.launch = 1; g.emit('launch', b); } b.launch = Math.max(0, (b.launch || 0) - .02); return [b.launch > 0 ? 2 : 1, 0]; }
  core(b, dt) { const g = this.g, dp = g.world.depth(b.x, b.y); if (dp < 180) { b.why = 'Debe estar en el Núcleo geológico, a más de 180 m.'; return [0, 0]; } b.want = b.d.kw; if (b.sat < .5 || b.eff < .02) { b.why = `Necesita al menos 10 MW estables.`; return [1, 0]; } b.pr = Math.min(1, b.pr + b.sat * dt / 420); g.stress += dt * .05; if (b.pr >= 1 && !g.res.won) { g.res.won = g.time; g.emit('win', b); } return [2, 1]; }
  hq(b) { return [1, 0]; }
  chest(b) { return [1, 0]; }
}
export { add };
