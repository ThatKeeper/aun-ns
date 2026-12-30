// Robot que juega con costes, tiempos y alcances reales. Es torpe a propósito: acarrea a mano y hace una cosa detrás de otra,
// así que su tiempo es un techo razonable para alguien que sabe lo que hace.
import assert from 'node:assert/strict';
import { Game } from '../src/sim/game.js'; import { drain } from '../src/sim/save.js'; import { STAGES } from '../src/data/stages.js'; import { W } from '../src/data/world.js'; import { OREK, ORE, ITEMS } from '../src/data/items.js'; import { BUILDINGS } from '../src/data/buildings.js'; import { RECIPES } from '../src/data/recipes.js'; import { TECHS } from '../src/data/tech.js';
const BASE = 803, WALK = 6;
const RECIPE = { l_hierro: 'fe', l_cobre: 'cu', vidrio: 'vidrio', ladrillo: 'ladrillo', coque: 'coque', acero: 'acero', cemento: 'cemento', p_hierro: 'placa', p_acero: 'placa_a', engranaje: 'engranaje', tubo: 'tubo', cable: 'cable', componente: 'componente', repuesto: 'repuesto', circuito: 'circuito', sonda: 'sonda', k1: 'k1', k2: 'k2', k3: 'k3', hierro_t: 'tr_fe', grava: 'tr_pi', hormigon: 'hormigon' };
const MACHINE = { fundir: 'horno', triturar: 'trituradora', prensar: 'prensa', ensamblar: 'ensambladora', mezclar: 'mezcladora', lavar: 'lavadora', depurar: 'tratamiento' };
export class Robot {
  constructor(seed) { this.g = drain(Game.create(seed)); this.P = this.g.player; this.w = this.g.world; this.log = []; this.spent = {}; this.what = ''; this.bad = new Set(); this.drills = {}; this.g.on('hint', m => this.log.push(m)); }
  fail(m) { assert.fail(`${m} [min ${(this.g.time / 60).toFixed(1)}] ${this.log.slice(-3).join(' | ')}`); }
  adv(s, why = this.what) { this.spent[why] = (this.spent[why] || 0) + s; for (let i = 0; i < Math.ceil(s * 20); i++) { this.g.step(); this.P.step(.05); } if (this.g.time > 8 * 3600) this.fail('Más de ocho horas'); }
  until(f, s, m) { for (let i = 0; i < s && !f(); i++) this.adv(1, 'esperar'); if (!f()) this.fail(m); }
  go(x, deep = 0) { const P = this.P; this.adv(Math.abs(x - P.x) / WALK + deep / WALK + Math.max(0, P.y - this.w.surf[P.x | 0]) / WALK, 'caminar'); P.x = x + .5; P.y = this.w.surf[x] + deep; for (let i = 0; i < 12 && P.box(P.x, P.y); i++) P.y--; P.vx = P.vy = 0; P.hp = 100; }
  // ——— Inventario: mochila y Central
  have(k) { return Math.floor((this.P.bag[k] || 0) + (this.g.hq.inv[k] || 0)); }
  home() { if (Math.abs(this.P.x - BASE) > 12) this.go(BASE); for (const k of Object.keys(this.P.bag)) if (this.P.bag[k] >= 1) this.g.xfer(this.g.hq, k, Math.floor(this.P.bag[k])); }
  take(k, n) { const d = n - (this.P.bag[k] || 0); if (d <= 0) return; if (Math.abs(this.P.x - BASE) > 12) this.go(BASE); this.g.xfer(this.g.hq, k, -Math.ceil(d)); }
  all(cost, mul = 1) { for (let i = 0; i < 40; i++) { let ok = true; for (const k in cost) if (this.have(k) < cost[k] * mul) { ok = false; this.need(k, cost[k] * mul); } if (ok) return; } this.fail(`No converge: ${JSON.stringify(cost)}`); }
  need(k, n) {
    for (let i = 0; this.have(k) < n; i++) { if (i > 60) this.fail(`No consigo ${n} de ${k}`); const d = n - this.have(k); if (ORE[k] || ['piedra', 'arena', 'madera'].includes(k)) { this.gather(k, d); continue; } const r = RECIPE[k]; if (!r) this.fail(`Sin plan para ${k}`); this.run(r, Math.min(40, Math.ceil(d / (RECIPES[r].out[k])))); }
  }
  /** Hace n tandas de una receta, a mano si se puede. */
  run(r, n) { const R = RECIPES[r]; this.research(this.techOf(r)); this.all(R.in, n); if (R.hand) return this.hand(r, n); this.process(r, n); }
  techOf(r) { return Object.keys(TECHS).find(t => TECHS[t].r.includes(r)); }
  hand(r, n) { this.home(); for (const i in RECIPES[r].in) this.take(i, RECIPES[r].in[i] * n); if (!this.g.craft(r, n)) this.fail(`No puedo fabricar ${r}`); this.until0(() => !this.P.queue.length, 600, 'fabricar'); }
  until0(f, s, why) { for (let i = 0; i < s * 5 && !f(); i++) this.adv(.2, why); if (!f()) this.fail(`Atasco al ${why}`); }
  // ——— Extracción
  gather(k, n) {
    const D = this.drills[k] || []; for (const b of D) { const s = b.box || b, c = Math.min(b.box ? b.box.inv[k] || 0 : b.out[0][k] || 0, this.P.cap - this.P.load - 40); if (c >= Math.min(20, n)) { this.go(b.x); this.g.xfer(s, k, -Math.max(99, Math.min(c, n + 60))); if (b.d.fuel) this.g.xfer(b, 'carbon', 20 - (b.fuel?.carbon || 0)); n -= c; if (n <= 0) return; } }
    if (this.P.load > this.P.cap - 60) this.home(); n = Math.min(Math.max(n, 80), 240, Math.floor(this.P.cap - this.P.load)); if (k === 'madera') return this.wood(n); if (k === 'piedra' || k === 'arena') return this.quarry(k, n); this.dig(k, n);
  }
  spot(o) { let b = null, bd = 1e9; const w = this.w, lim = o === 'azufre' ? 64 : 24; for (let x = 700; x < 912; x++) for (let y = w.surf[x]; y < w.surf[x] + lim; y++) { const i = y * W + x; if (w.ore[i] && OREK[w.ore[i]] === o && !this.bad.has(i)) { const d = Math.abs(x - this.P.x) + (y - w.surf[x]) * 3; if (d < bd) { bd = d; b = [x, y, i]; } } } return b; }
  dig(o, n) { const P = this.P, w = this.w, s0 = P.bag[o] || 0; for (let c = 0; (P.bag[o] || 0) - s0 < n; c++) { const t = this.spot(o); if (!t || c > 300) { if ((P.bag[o] || 0) > s0) return; this.fail(`No queda ${o} al alcance`); } this.shaft(t[0], t[1], () => (P.bag[o] || 0) - s0 >= n) || this.bad.add(t[2]); } }
  /** Pica en vertical hasta y. Devuelve false si algo lo impide. */
  shaft(x, y1, stop) { const P = this.P, w = this.w; if ((P.x | 0) !== x) this.go(x); const top = w.surf[x]; for (let y = top - 1; y <= y1; y++) { if (w.mat[y * W + x]) P.y = Math.max(top, y); while (w.solid(x, y)) { if (stop?.()) return true; P.x = x + .5; P.y = Math.max(top, y); P.vy = 0; P.hp = 100; const r = P.dig(x, y, .05); if (typeof r === 'string') return false; this.adv(.05, 'picar'); } } return true; }
  /** Piedra: pozos entre la Central y el lago, y al este. Arena: la orilla. Se detiene al topar con una veta. */
  quarry(k, n) {
    const P = this.P, w = this.w, s0 = P.bag[k] || 0, sand = k === 'arena', full = () => (P.bag[k] || 0) - s0 >= n || P.load > P.cap - 6;
    this.cols ??= { arena: Array.from({ length: 45 }, (_, i) => 741 - i), piedra: [...Array.from({ length: 34 }, (_, i) => 795 - i), ...Array.from({ length: 118 }, (_, i) => 832 + i)] }; const L = this.cols[k];
    while (L.length && !full()) { const x = L[0]; let y = w.surf[x], end = y + (sand ? 4 : 22); while (y < end && !full()) { const i = y * W + x; if (w.mat[i] && (sand ? w.mat[i] !== 5 : w.mat[i] === 5 || w.ore[i]) || !this.shaft(x, y, null)) break; y++; } if (!full()) L.shift(); }
    if ((P.bag[k] || 0) === s0 && P.load < P.cap - 6) this.fail(`No sale ${k}`);
  }
  wood(n) { const s0 = this.P.bag.madera || 0; while ((this.P.bag.madera || 0) - s0 < n) { let b = null; for (const f of this.w.flora) if (f.k === 'tree' && !this.g.cut.has(f.id) && (!b || Math.abs(f.x - this.P.x) < Math.abs(b.x - this.P.x))) b = f; if (!b) this.fail('Sin árboles'); this.go(b.x); this.adv(.7, 'picar'); this.g.cutFlora(b); } }
  // ——— Obra
  build(t, x, y, r = 0) { const c = this.g.build(t, x, y, r); if (c.ok) this.g.derived && this.g.derive(); return c.ok ? c.b : (this.why = c.why, null); }
  buy(t, n = 1) { this.research(Object.keys(TECHS).find(q => TECHS[q].u.includes(t))); this.all(BUILDINGS[t].cost, n); for (const k in BUILDINGS[t].cost) this.take(k, BUILDINGS[t].cost[k] * n); }
  /** Coloca cerca de x sobre el terreno, comprado y con luz. good descarta sitios que no sirven. */
  place(t, x0, good) { this.buy(t); this.go(x0); for (let d = 0; d < 36; d++) for (const s of d ? [1, -1] : [1]) { const x = x0 + d * s; if (Math.abs(x - 800) < 5) continue; for (let y = this.w.surf[x] - 8; y < this.w.surf[x] + 2; y++) { if (good && !good(x, y)) continue; const b = this.build(t, x, y); if (b) { this.adv(1, 'construir'); if (b.d.kw || b.d.gen) this.wire(b); return b; } if (/Falta/.test(this.why)) this.fail(`${t}: ${this.why}`); } } this.fail(`Sin sitio para ${t}: ${this.why}`); }
  wire(b) {                                                                          // poste a su alcance y generadores para la carga de esa red
    this.adv(.2, 'construir'); if (!b.net) { this.buy('poste'); this.go(b.x); let ok = null; for (let d = 0; d < 7 && !ok; d++) for (const x of [b.x + b.w + d, b.x - 1 - d]) for (let y = b.y + b.h + 3; y > b.y - 10 && !ok; y--) ok = this.build('poste', x, y); if (!ok) this.fail(`Sin sitio para el poste: ${this.why}`); this.adv(.2, 'construir'); if (!b.net) this.fail(`${b.t} no alcanza el poste`); } if (b.d.gen) return;
    for (let i = 0; i < 9; i++) { const L = this.g.list.filter(q => q.net === b.net && !q.ruin), load = L.reduce((a, q) => a + (q.d.kw || 0) * (q.d.kind === 'pole' ? 0 : 1), 0), gen = L.reduce((a, q) => a + (q.d.gen || 0), 0); if (gen >= load) return; const G = this.place('generador', b.x); this.take('carbon', 1); this.fuel(G, 30); if (G.net !== b.net) { this.join(G, b); } }
  }
  join(a, b) {                                                                       // cadena de postes desde a hasta tocar la red de b
    const st = Math.sign(b.x - a.x) || 1; for (let x = a.x, k = 0; k < 14 && a.net !== b.net; k++, x += st * 6) { this.buy('poste'); this.go(Math.round(a.x)); let ok = null; for (const dx of [0, 1, -1, 2, -2]) for (let y = this.w.surf[x + dx] + 1; y > this.w.surf[x + dx] - 9 && !ok; y--) ok = this.build('poste', x + dx, y); this.adv(.2, 'construir'); if ((b.x - x) * st < -12) break; }
    if (a.net !== b.net) this.fail('No uno las redes');
  }
  fuel(b, n) { if (this.have('carbon') < n) this.need('carbon', n + 40); this.take('carbon', n); this.go(b.x); this.g.xfer(b, 'carbon', n); }
  tend() { for (const b of this.g.list) if (!b.ruin && b.d.gen && b.d.fuelgen && (b.fuel?.carbon || 0) < 12) this.fuel(b, 28); }
  machine(t) { return this.g.list.filter(b => b.t === t && !b.ruin); }
  drill(o, x, t = 'taladro') { const D = this.w.deposits.filter(d => d && d.o === o && Math.abs(d.x - x) < 12 && d.y - this.w.surf[d.x] < 16)[0]; if (!D) this.fail(`Sin veta de ${o} en ${x}`); const d = BUILDINGS[t]; const b = this.place(t, D.x - 1, (X, Y) => { let n = 0; for (let y = Y + d.h; y < Y + d.h + d.ry; y++) for (let i = X - d.rx + 1; i <= X + d.rx; i++) if (OREK[this.w.ore[y * W + i]] === o) n++; return n > 8; }); if (d.fuel) this.fuel(b, 20); this.buy('cofre'); this.go(b.x); b.box = this.build('cofre', b.x + b.w, b.y + b.h - 2) || this.build('cofre', b.x - 2, b.y + b.h - 2); (this.drills[o] ??= []).push(b); return b; }
  process(r, n) {
    const R = RECIPES[r]; let t = MACHINE[R.m]; if (R.T > 1200) t = 'fundicion'; let M = this.machine(t); if (t === 'horno') M = M.concat(this.machine('fundicion')); if (!M.length) { if (R.fin || R.m === 'lavar') this.fail(`Falta la planta húmeda para ${r}`); M = [this.place(t, BASE + 9)]; } this.all(R.in, n); this.tend(); const m0 = this.g.res.crafted[r] || 0; let left = n;
    for (const b of M) { this.go(b.x); this.empty(b); if (b.rec !== r) this.g.setRecipe(b, r); this.empty(b); }
    const load = () => { this.home(); for (const k in R.in) this.take(k, R.in[k] * left); };
    for (let guard = 0; (this.g.res.crafted[r] || 0) - m0 < n; guard++) { if (guard > 8) this.fail(`${t} no hace ${r}: ${M[0].why} ${JSON.stringify([M[0].inv, M[0].out, M[0].fi, M[0].fo, M[0].st])}`);
      if (left > 0) load(); M.forEach((b, i) => { const q = Math.min(20, Math.ceil(left / (M.length - i))); if (left <= 0) return; if (b.d.fuel && (b.fuel?.carbon || 0) < 12) this.fuel(b, 20); this.go(b.x); let ok = true; for (const k in R.in) if (this.g.xfer(b, k, R.in[k] * q) < R.in[k] * q) ok = false; if (ok) left -= q; });
      for (let s = 0; s < 90 && M.some(b => b.st === 2 || b.pr > 0); s++) this.adv(1, 'procesar'); this.tend(); for (const b of M) { this.go(b.x); this.empty(b, true); } if (left <= 0 && (this.g.res.crafted[r] || 0) - m0 < n) left = n - ((this.g.res.crafted[r] || 0) - m0); }
    this.home();
  }
  empty(b, keep) { for (const s of [b.out[0], b.out[1], keep ? null : b.inv]) if (s) for (const k in { ...s }) if (s[k] >= 1) { if (this.P.load > this.P.cap - 60) { this.home(); this.go(b.x); } this.g.xfer(b, k, -Math.floor(s[k])); } }
  // ——— Investigación
  research(t) {
    if (!t || this.g.tech.done.has(t)) return; for (const q of TECHS[t].req) this.research(q); if (this.g.tech.done.has(t)) return; const T = TECHS[t], w0 = this.what; this.what = t; if (!this.machine('laboratorio').length) this.place('laboratorio', BASE + 12);
    this.g.tech.queue = [t]; for (let i = 0; !this.g.tech.done.has(t); i++) { if (i > 80) this.fail(`No termina ${t}`); const L = this.machine('laboratorio'), left = T.n - (this.g.tech.prog[t] || 0); for (const k in T.c) { const inLab = L.reduce((a, b) => a + (b.inv[k] || 0), 0); if (inLab < Math.min(left, 2 * L.length)) { const m = Math.min(left, 10 * L.length); this.need(k, m); this.take(k, m); for (const b of L) { this.go(b.x); this.g.xfer(b, k, Math.ceil(m / L.length)); } } } this.g.tech.queue = [t, ...this.g.tech.queue.filter(x => x !== t)]; this.tend(); for (let s = 0; s < 40 && !this.g.tech.done.has(t) && L.some(b => b.st === 2); s++) this.adv(1, 'investigar'); this.adv(1, 'investigar'); } this.what = w0;
  }
  // ——— Planta húmeda: una plataforma sobre el lago con el agua limpia por abajo y la sucia y el vapor por arriba
  wet() {
    if (this.deck) return this.deck; const w = this.w; let top = 0; for (let x = 698; x <= 726; x++) top = Math.max(top, w.surf[x] - (w.flv[(w.surf[x] - 1) * W + x] ? 99 : 0)); while (w.flv[top * W + 712]) top--; const D = this.deck = { y: top, x: 701 }; this.buy('andamio', 24); this.go(697);
    let x = 712; while (!w.mat[top * W + x]) x--; const x0 = x + 1; for (x++; x < x0 + 24 && !w.mat[top * W + x]; x++) if (!this.build('andamio', x, top)) this.fail(`Plataforma: ${this.why}`); D.x = 712; while (!w.mat[top * W + D.x - 1]) D.x--; D.x1 = x; for (let X = D.x; X < x; X++) for (let y = top - 6; y < top; y++) if (w.mat[y * W + X]) this.shaft(X, top - 1); this.adv(5, 'construir');
    return D;
  }
  deckPut(t, dx) { const D = this.wet(), d = BUILDINGS[t]; this.buy(t); this.go(697); const b = this.build(t, D.x + dx, D.y - d.h); if (!b) this.fail(`${t} en la plataforma: ${this.why}`); this.adv(1, 'construir'); return b; }
  pipe(L) { this.buy('tuberia', L.length); this.go(697); for (const [x, y] of L) if (!this.build('tuberia', x, y)) this.fail(`Tubería ${x},${y}: ${this.why}`); }
  water(x1) { const D = this.wet(); if (!this.pump) { this.buy('bomba'); this.go(697); let y = D.y + 1; const X = D.x + 9; while (!this.w.solid(X, y) && !this.w.solid(X + 1, y)) y++; this.pump = this.build('bomba', X, y - 2); if (!this.pump) this.fail(`Bomba: ${this.why}`); this.col = Array.from({ length: y - 2 - D.y + 1 }, (_, i) => [X, D.y - 1 + i]); this.clean = new Set(); this.pipe(this.col); this.clean.add(X); }
    const L = []; for (let x = D.x; x <= D.x + x1; x++) if (!this.clean.has(x)) { this.clean.add(x); L.push([x, D.y - 1]); } if (L.length) this.pipe(L); }
  deckPower() { const D = this.wet(), L = []; if (this.dp) return; this.dp = 1; for (const dx of [3, 12]) { this.buy('poste'); this.go(697); const b = this.build('poste', D.x + dx, D.y - 3); if (!b) this.fail(`Poste: ${this.why}`); L.push(b); } this.adv(1, 'construir'); }
  deckGen() { const G = this.place('generador', 694); this.fuel(G, 35); if (!G.net) this.wire(G); const p = this.g.list.find(b => b.t === 'poste' && b.y < this.deck.y && b.x === this.deck.x + 3); if (G.net !== p.net) this.join(G, p); return G; }
  // ——— Etapas
  made(r) { const o = Object.values(RECIPES[r].out)[0] || 1; return (this.g.res.crafted[r] || 0) * o; }
  stage(n) { this.what = `etapa ${n + 1}`; const t0 = this.g.time; this[`s${n + 1}`](); for (let i = 0; i < 90 && this.g.stageN <= n; i++) this.adv(1, 'esperar'); if (this.g.stageN <= n) this.fail(`Encargos sin cumplir: ${STAGES[n].o.filter((_, i) => !this.g.gdone[i]).map((o, i) => o[0]).join('; ')} ${JSON.stringify(this.g.goals)}`); return (this.g.time - t0) / 60; }
  s1() { this.need('hierro', 40); this.need('carbon', 40); this.home(); this.place('horno', BASE + 6); this.drill('hierro', 823, 'perforador'); this.run('fe', 10); this.research('cintas'); }
  s2() { for (let i = 0; i < 3; i++) this.place('horno', BASE + 6); this.research('taladro'); this.drill('hierro', 735); this.drill('cobre', 776); if (this.made('placa') < 100) this.need('p_hierro', this.have('p_hierro') + 100 - this.made('placa')); this.research('ensamblaje'); this.research('reparto'); this.row('cinta', 20); this.row('divisor', 2); while (this.made('k1') < 25) this.run('k1', 10); const A = this.place('ensambladora', BASE + 14); this.g.setRecipe(A, 'k1'); this.all(RECIPES.k1.in, 12); for (const k in RECIPES.k1.in) this.take(k, RECIPES.k1.in[k] * 12); this.go(A.x); for (const k in RECIPES.k1.in) this.g.xfer(A, k, RECIPES.k1.in[k] * 12); this.tend(); }
  row(t, n) { this.buy(t, n); let k = 0; for (let x = BASE + 40; k < n && x < BASE + 110; x++) { if (k % 8 === 0) this.go(x); for (let y = this.w.surf[x] - 5; y <= this.w.surf[x]; y++) if (y === this.w.surf[x] - 1 && this.build(t, x, y)) { k++; break; } } if (k < n) this.fail(`Solo caben ${k} de ${t}: ${this.why}`); }
  s3() {
    this.drill('hierro', 735); this.drill('cobre', 776); for (const t of ['pico2', 'triturado', 'bombeo', 'fundicion']) this.research(t); for (let i = 0; i < 3; i++) this.place('fundicion', BASE + 18); this.place('laboratorio', BASE + 12); this.research('acero'); while (this.made('acero') < 40) this.run('acero', 10); while (this.made('k2') < 30) this.run('k2', 10);
    this.research('hormigon'); this.deckPower(); this.water(18); this.deckGen(); const D = this.deck; this.deckPut('mezcladora', 10); this.run('hormigon', 6);
    this.research('lavado'); this.research('agua2'); this.deckPut('lavadora', 0); const T = this.deckPut('tratamiento', 4); this.g.setRecipe(T, 'reciclar'); this.pipe([0, 1, 2, 3, 4, 5, 6, 7].map(i => [D.x + i, D.y - 3])); this.deckGen(); while ((this.g.res.crafted.lv_fe || 0) < 40) this.run('lv_fe', 10); this.until(() => (this.g.res.crafted.reciclar || 0) >= 15, 200, `No recicla: ${T.why} ${JSON.stringify([T.fi, T.fo])}`);
    this.research('vapor'); const C = this.deckPut('caldera', 14); this.deckPut('turbina', 17); this.water(16); this.pipe([14, 15, 16, 17, 18].map(i => [D.x + i, D.y - 3])); this.fuel(C, 40); this.adv(20, 'esperar'); this.research('taller'); this.place('taller', BASE + 24); this.research('sondas'); this.run('sonda', 3); this.research('kit3'); while (this.made('k3') < 20) this.run('k3', 10); this.tend(); this.fuel(C, 40); this.adv(10, 'esperar');
  }
  report() { return Object.entries(this.spent).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, s]) => `${k} ${(s / 60).toFixed(1)}`).join(', '); }
}
export { ITEMS };
