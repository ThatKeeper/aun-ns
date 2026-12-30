// Núcleo de la simulación. Paso fijo de 50 ms. No conoce ni el render ni la interfaz: emite sucesos y expone órdenes.
import { W, H, REGIONS, STRATA, DOCS } from '../data/world.js';
import { ITEMS, IK, IX, OREK, MATS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDINGS } from '../data/buildings.js';
import { TECHS, UNLOCKED_BY, RECIPE_BY } from '../data/tech.js';
import { STAGES } from '../data/stages.js';
import { Belts, DX, DY } from './belts.js';
import { Power } from './power.js';
import { Fluids } from './fluids.js';
import { Env, EC, EW, EH } from './env.js';
import { Machines, add, total } from './machines.js';
import { Transport } from './transport.js';
import { Logic, stepRouters } from './logic.js';
import { Economy } from './economy.js';
import { Stability, stepEvents } from './events.js';
import { Player } from './player.js';
import { generate, regionAt, stratumAt, ambient } from './gen.js';

export const TPS = 20, DT = 1 / TPS;
export const UPGRADE = { cinta: 'cinta_r', cinta_r: 'cinta_p', escalera: 'ascensor', perforador: 'taladro', taladro: 'perforadora', perforadora: 'extractor', horno: 'fundicion', fundicion: 'arco', cofre: 'almacen', almacen: 'silo', bateria_r: 'acumulador' };
/** Ajustes que se copian con los planos y se conservan al mejorar. */
export const CFG = ['rec', 'prio', 'on', 'ch', 'chInv', 'name', 'only', 'pick', 'hold', 'wg', 'item', 'lim', 'src', 'op', 'val', 'cho', 'lop', 'ca', 'cb', 'sec', 'drain', 'umbral', 'line', 'lock', 'backup', 'closed', 'exit'];
const AUTO = new Set(['fundir', 'triturar', 'lavar', 'cribar', 'moler']), LINE = new Set(['belt', 'router', 'under']), FREE = new Set(['belt', 'router', 'under', 'wall']);
const PASSIVE = new Set(['belt', 'under', 'router', 'pipe', 'tube', 'rail', 'pole', 'plat', 'ladder', 'prop', 'wall', 'sensor', 'logic', 'none']);

export class Game {
  constructor(world) {
    this.world = world; this.seed = world.seed; this.rs = (world.seed ^ 0x9e3779b9) >>> 0; this.tick = 0; this.time = 0; this.sec = 0;
    this.grid = [0, 1, 2].map(() => new Array(W * H).fill(null)); this.list = []; this.byId = new Map(); this.nid = 1; this.count = {}; this.derived = true;
    this.mach = []; this.routers = []; this.stations = []; this.switches = []; this.chests = []; this.coolers = []; this.beacons = [];
    this.sig = new Array(16).fill(false); this.sigName = {}; this.fx = {}; this.techRev = 1; this.tech = { done: new Set(), prog: {}, queue: [] };
    this.belts = new Belts(this); this.power = new Power(this); this.fluids = new Fluids(this); this.env = new Env(this); this.machines = new Machines(this); this.transport = new Transport(this); this.logic = new Logic(this); this.eco = new Economy(this); this.stab = new Stability(this); this.player = new Player(this);
    this.stress = 0; this.storm = 0; this.quake = 0; this.res = { mined: 0, crafted: {}, won: 0, notes: 0, collapses: 0, deep: 0, sent: 0, docs: [], dug: 0 };
    this.tot = {}; this.flow = {}; this.hist = { p: {}, c: {}, e: [] }; this.acc = {}; this.alerts = []; this.aid = 1; this.lis = {}; this.zones = []; this.zid = 1; this.bps = []; this.markers = []; this.ghosts = []; this.ents = []; this.regions = new Set([2]); this.strata = new Set([0]); this.stageN = 0; this.expl = new Uint8Array(EW * EH); this.eex = 1; this.poiSeen = new Set(); this.poiUsed = new Set(); this.cut = new Set(); this.scanCd = 0; this.hintT = 0; this.free = false;
    this.fcol = new Map(); for (const f of world.flora) this.fcol.set(f.x, f); this.calcFx();
  }
  static *create(seed, opt = {}) { const it = generate(seed); let r; while (!(r = it.next()).done) yield r.value; const g = new Game(r.value); g.setup(opt); return g; }
  setup(opt = {}) {
    const w = this.world, y = w.surf[800]; this.hq = this.spawn('central', 797, y - 4); this.hq.inv = { l_hierro: 40, l_cobre: 24, piedra: 40, madera: 30, carbon: 24 };
    for (const s of w.structs) { if (!this.clear(s.t, s.x, s.y)) continue; const b = this.spawn(s.t, s.x, s.y, 0, s.f); b.c = s.c; b.ruin = 1; if (b.d.kind === 'chest') { b.c = 100; b.ruin = 0; b.inv = s.t === 'almacen' ? { acero: 24, cable: 40, repuesto: 12, circuito: 10 } : { repuesto: 10, componente: 5, cable: 16, ladrillo: 12 }; } }
    this.player.x = 805; this.player.y = y; if (opt.rich) { this.eco.credits = 5000; Object.assign(this.hq.inv, { p_hierro: 300, engranaje: 150, cable: 300, circuito: 60, tubo: 120 }); }
    if (opt.free) { this.free = true; this.calcFx(); } w.reveal(800, y, 14); for (const d of w.deposits) if (d && Math.abs(d.x - 800) < 56 && d.y - w.surf[d.x] < 7) { w.reveal(d.x, d.y, 11); d.seen = true; this.explore(d.x, d.y, 16); } this.explore(800, y, 40); this.stab.pend.length = 0;
  }
  rnd() { this.rs = (this.rs + 0x6D2B79F5) | 0; let t = Math.imul(this.rs ^ (this.rs >>> 15), 1 | this.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  on(ev, fn) { (this.lis[ev] ??= []).push(fn); } emit(ev, d) { const L = this.lis[ev]; if (L) for (const f of L) f(d); }
  hint(m) { if (this.time - this.hintT > 1.5 || this.hintM !== m && this.time - this.hintT > .3) { this.hintT = this.time; this.hintM = m; this.emit('hint', m); } }
  key(i) { return IK[i]; }

  // ——— Rejilla
  lat(l, x, y) { return x >= 0 && y >= 0 && x < W && y < H ? this.grid[l][y * W + x] : null; }
  at(x, y) { return this.lat(0, x, y); }
  any(x, y) { return this.lat(0, x, y) || this.lat(1, x, y) || this.lat(2, x, y); }
  each(b, f) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) f(b.x + i, b.y + j); }
  clear(t, x, y) { const d = BUILDINGS[t]; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (this.world.solid(x + i, y + j) || this.lat(d.layer || 0, x + i, y + j)) return false; return true; }
  spawn(t, x, y, r = 0, f = false, cfg) {
    const d = BUILDINGS[t], b = { id: this.nid++, t, x, y, w: d.w, h: d.h, r, f: !!f && !d.noflip, d, st: 0, c: 100, T: 16, inv: {}, out: [{}, {}], pr: 0, prio: 2, on: true, util: 0, sat: 0, eff: 0, want: 0 };
    if (d.kind === 'craft') b.rec = this.defRec(b); if (d.breaker || d.valve) b.closed = true; if (d.kind === 'belt' || d.kind === 'under') Belts.init(b); if (d.fuelgen) b.backup = false; if (d.kind === 'router' && d.mode === 'filter') b.item = 'hierro'; if (cfg) for (const k of CFG) if (cfg[k] !== undefined) b[k] = structuredClone(cfg[k]); this.link(b); return b;
  }
  link(b) { const l = b.d.layer || 0; this.each(b, (x, y) => this.grid[l][y * W + x] = b); if (b.d.kind === 'wall') this.wallRev(b); this.list.push(b); this.byId.set(b.id, b); this.count[b.t] = (this.count[b.t] || 0) + 1; this.mark(b); }
  unlink(b) { const l = b.d.layer || 0; this.each(b, (x, y) => { if (this.grid[l][y * W + x] === b) this.grid[l][y * W + x] = null; }); const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); this.byId.delete(b.id); this.count[b.t]--; b.dead = 1; if (b.sent) this.res.sent += b.sent; if (b.d.kind === 'wall') this.wallRev(b); this.mark(b); }
  wallRev(b) { this.world.wake(b.x, b.y); this.world.touch(b.x, b.y, false); }
  mark(b) { const k = b.d.kind; this.derived = true; if (!b.d.layer) this.belts.dirty = true; if (k === 'pole' || b.d.kw || k === 'gen' || k === 'bat' || k === 'trans') this.power.dirty = true; if (k === 'pipe' || this.fluids.uses(b)) this.fluids.mark(); if (k === 'rail' || k === 'tube' || k === 'station') this.transport.mark(); this.brev = (this.brev || 0) + 1; }
  derive() { this.derived = false; const L = this.list, of = k => L.filter(b => b.d.kind === k); this.mach = L.filter(b => !PASSIVE.has(b.d.kind)); this.routers = of('router'); this.stations = of('station'); this.switches = L.filter(b => b.d.breaker || b.d.valve); this.chests = L.filter(b => b.d.kind === 'chest' || b.d.kind === 'hq'); this.coolers = of('cooler'); this.beacons = of('beacon'); this.logic.list = L.filter(b => b.d.kind === 'sensor' || b.d.kind === 'logic'); }
  defRec(b) { if (AUTO.has(b.d.m)) return 'auto'; const L = this.machines.recipesFor(b); return L.length === 1 || b.d.m === 'depurar' ? L[0] || null : null; }

  // ——— Entrega física entre vecinos
  offerK(o, k, dir, from) { return this.offer(o, IX[k], dir, from); }
  offer(o, i, dir) {
    const k = o.d.kind; if (k === 'belt') return o.r === ((dir + 2) & 3) ? false : this.belts.accept(o, i, dir); if (k === 'under') return o.exit || o.r === ((dir + 2) & 3) ? false : this.belts.accept(o, i, dir);
    if (k === 'router') { if (o.buf != null || o.r === ((dir + 2) & 3) && o.d.mode !== 'cross' || o.d.mode === 'gate' && dir !== o.r) return false; if (o.d.mode === 'merge' && dir !== o.r) { const q = this.at(o.x - DX[o.r], o.y - DY[o.r]); if (q?.it && q.n && q.r === o.r && q.ps[0] >= 200) return false; } o.buf = i; o.from = dir; return true; }
    if (k === 'none' || PASSIVE.has(k)) return false; return this.machines.give(o, IK[i], 1) > 0;
  }
  sendTo(b, q, i) { const o = this.at(b.x + DX[q], b.y + DY[q]); return o ? this.offer(o, i, q, b) : false; }

  // ——— Construcción
  known(t) { return this.free || !UNLOCKED_BY[t] || this.tech.done.has(UNLOCKED_BY[t]); }
  recipeOk(k) { return this.free || !RECIPE_BY[k] || Object.entries(TECHS).some(([t, T]) => T.r.includes(k) && this.tech.done.has(t)); }
  anchors() { return [this.player, this.hq, ...this.beacons.filter(b => b.eff > .1)]; }
  reach(x, y) { if (Math.hypot(x - this.player.x, y - this.player.y) < 44) return true; if (Math.hypot(x - this.hq.x, y - this.hq.y) < 48) return true; return this.beacons.some(b => b.eff > .1 && Math.hypot(x - b.x, y - b.y) < b.d.range); }
  stores(x, y) { if (this.derived) this.derive(); return this.chests.filter(b => !b.ruin && (Math.hypot(b.x - x, b.y - y) < 48 || Math.hypot(b.x - this.player.x, b.y - this.player.y) < 40)); }
  avail(k, x = this.player.x, y = this.player.y) { let n = this.player.bag[k] || 0; for (const s of this.stores(x, y)) n += s.inv[k] || 0; return Math.floor(n); }
  pay(cost, x, y, mul = 1) { const S = this.stores(x, y); for (const k in cost) { let n = cost[k] * mul; const B = [this.player.bag, ...S.map(s => s.inv)]; for (const i of B) { const m = Math.min(n, Math.floor(i[k] || 0)); if (m > 0) { add(i, k, -m); n -= m; } if (!n) break; } } }
  afford(cost, x, y) { if (this.free) return null; for (const k in cost) if (this.avail(k, x, y) < cost[k]) return k; return null; }
  spendAnywhere(k, n) { for (const s of this.chests) if ((s.inv[k] || 0) >= n) { add(s.inv, k, -n); return true; } return false; }
  store(k, n, x, y) { let left = n - Math.max(0, Math.min(n, Math.floor(this.player.cap - this.player.load))); if (n - left) add(this.player.bag, k, n - left); for (const s of this.stores(x, y)) { if (left <= 0) break; left -= this.machines.give(s, k, left); } return n - left; }
  spaceFor(n, x, y) { let s = Math.max(0, this.player.cap - this.player.load); for (const b of this.stores(x, y)) s += Math.max(0, b.d.cap - total(b.inv)); return s >= n; }
  anchored(x, y) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) { if (this.world.solid(x + i, y + j) || this.lat(0, x + i, y + j) || this.lat(2, x + i, y + j)) return true; } return false; }
  /** Valida una colocación. Devuelve { ok, why, rep } sin tocar nada. */
  check(t, x, y, r = 0, f = false, o = {}) {
    const d = BUILDINGS[t], w = this.world, l = d.layer || 0, no = why => ({ ok: false, why }); if (!this.known(t)) return no('Tecnología sin investigar.'); if (d.unique && this.count[t]) return no('Solo puede haber una.'); if (!o.far && !this.reach(x + d.w / 2, y + d.h / 2)) return no('Fuera de alcance. Acércate o usa una baliza de obra.');
    let rep = null; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = x + i, Y = y + j; if (!w.in(X, Y)) return no('Fuera del mundo.'); if (w.solid(X, Y)) return no('Hay roca. Excava antes el hueco.'); const q = this.grid[l][Y * W + X]; if (q && q !== o.ignore) { if (LINE.has(d.kind) && LINE.has(q.d.kind) && (q.t !== t || q.r !== r) || d.kind === 'ladder' && q.d.kind === 'ladder' && q.t !== t || d.kind === 'pipe' && q.d.kind === 'pipe' && q.t !== t) rep = q; else return no(q.t === t ? 'Ya está construido.' : `Ocupado por ${q.d.n.toLowerCase()}.`); } if (w.flv[Y * W + X] > 3 && w.fty[Y * W + X] === 2) return no('Hay lava.'); if (d.kind === 'wall' && this.lat(2, X, Y)) return no('Ocupado por una estructura.'); if (l !== 1 && this.at(X, Y)?.d.kind === 'wall') return no('Hay hormigón.'); }
    if ((l === 0 || d.kind === 'pole') && !d.air && !FREE.has(d.kind)) { let s = 0; for (let i = 0; i < d.w; i++) { const X = x + i, Y = y + d.h, p = this.lat(2, X, Y), q = this.at(X, Y); if (w.solid(X, Y) || p && (p.d.kind === 'plat' || p.d.kind === 'rail') || q && q !== o.ignore && !LINE.has(q.d.kind) || o.sup?.(X, Y)) s++; } if (s * 2 < d.w) return no('Sin apoyo. Necesita suelo, plataforma u hormigón debajo.'); }
    else if ((l === 2 || d.kind === 'wall') && !o.sup && !this.anchored(x, y)) return no('Debe tocar roca u otra estructura.');
    if (d.sky && this.openSky(x, y, d.w) < 1) return no('Necesita cielo abierto.'); if (!o.nocost) { const m = this.afford(d.cost, x, y); if (m) return { ok: false, why: `Falta ${ITEMS[m].n.toLowerCase()}: ${this.avail(m, x, y)} de ${d.cost[m]}.`, miss: m, rep }; } return { ok: true, rep };
  }
  /** Altura a la que el edificio apoya bien: corrige hasta 3 casillas si el puntero cae en el aire o dentro del suelo. */
  settle(t, x, y, r = 0, f = false, o = {}) {
    const d = BUILDINGS[t], q = { ...o, nocost: 1 }; if (d.layer && d.kind !== 'pole' || d.air || d.drag || FREE.has(d.kind)) return y; const c = this.check(t, x, y, r, f, q); if (c.ok || !/^(Sin apoyo|Hay roca)/.test(c.why)) return y;
    for (let k = 1; k <= 3; k++) for (const s of c.why[0] === 'S' ? [k, -k] : [-k, k]) if (this.check(t, x, y + s, r, f, q).ok) return y + s; return y;
  }
  /** Dirección de la última casilla de un trazado: si choca con roca y tiene una máquina al lado, apunta a ella. */
  beltEnd(t, x, y, r) { if (!this.world.solid(x + DX[r], y + DY[r])) return r; for (const q of [(r + 1) & 3, (r + 3) & 3]) { const b = this.at(x + DX[q], y + DY[q]); if (b && ['hq', 'chest', 'craft', 'lab', 'export', 'station', 'workshop', 'gen'].includes(b.d.kind)) return q; } return r; }
  build(t, x, y, r = 0, f = false, cfg, o) {
    const c = this.check(t, x, y, r, f, o); if (!c.ok) return c; const d = BUILDINGS[t]; if (!this.free) this.pay(d.cost, x, y); let keep = null; if (c.rep) { const q = c.rep; if (q.it && d.kind === 'belt') keep = q; if (!this.free) for (const k in q.d.cost) this.store(k, q.d.cost[k], x, y); this.unlink(q); }
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (!d.layer) { const fl = this.floraAt(x + i, y + j); if (fl) this.cutFlora(fl); }
    if (d.kind === 'under' && cfg?.exit === undefined) { cfg = { ...cfg, exit: false }; for (let k = 1; k <= d.range; k++) { const q = this.at(x - DX[r] * k, y - DY[r] * k); if (q && q.d.kind === 'under' && q.r === r) { if (!q.exit && !this.hasExit(q, x, y)) cfg.exit = true; break; } } }
    const b = this.spawn(t, x, y, r, f, cfg); if (keep) { b.n = Math.min(keep.n, 2); b.it.set(keep.it); b.ps.set(keep.ps); } if (d.kind === 'wall') { const i = y * W + x; this.world.flv[i] = 0; } this.emit('build', b); return { ok: true, b };
  }
  hasExit(q) { for (let k = 1; k <= q.d.range; k++) { const o = this.at(q.x + DX[q.r] * k, q.y + DY[q.r] * k); if (o && o.d.kind === 'under' && o.r === q.r) return !!o.exit; } return false; }
  contents(b) { const m = {}, put = o => { for (const k in o || {}) if (o[k] >= 1) m[k] = (m[k] || 0) + Math.floor(o[k]); }; put(b.inv); put(b.out[0]); put(b.out[1]); put(b.fuel); put(b.rcv); if (b.it) for (let i = 0; i < b.n; i++) put({ [IK[b.it[i]]]: 1 }); if (b.buf != null) put({ [IK[b.buf]]: 1 }); for (const v of b.veh || []) put(v.cargo); return m; }
  demolish(b) {
    if (b.d.unique) return { ok: false, why: 'La Central no se puede demoler.' }; if (!this.reach(b.x, b.y)) return { ok: false, why: 'Fuera de alcance.' }; const m = this.contents(b); if (!this.free) { const k0 = b.ruin ? .3 : 1; for (const k in b.d.cost) { const n = Math.floor(b.d.cost[k] * k0); if (n) m[k] = (m[k] || 0) + n; } if (!this.spaceFor(total(m), b.x, b.y)) return { ok: false, why: 'Sin sitio para el material recuperado. Vacía la mochila o acerca un almacén.' }; }
    this.unlink(b); for (const k in m) this.store(k, m[k], b.x, b.y); this.fall(b); this.emit('demolish', b); return { ok: true };
  }
  /** Al retirar un soporte, lo que apoyaba sobre él cae hasta el siguiente suelo. */
  fall(b) { for (let i = 0; i < b.w; i++) for (const l of [0, 2]) { const q = this.lat(l, b.x + i, b.y - 1); if (q && (l === 0 || q.d.kind === 'pole') && !q.d.air && !FREE.has(q.d.kind) && q !== b && !this.held(q)) { let y = q.y; while (y < H - 8 && !this.held(q, y)) { let block = false; for (let k = 0; k < q.w; k++) { const o = this.lat(l, q.x + k, y + q.h); if (o && o !== q) block = true; } if (block) break; y++; } if (y !== q.y) { const h = y - q.y; this.shift(q, q.x, y); if (q.d.wear && h > 1) q.c = Math.max(0, q.c - h * 6); this.alert('caida', 2, `${q.d.n} se ha caído ${h} casillas`, q, { key: 'fall' + q.id, fix: 'Mantén apoyada al menos la mitad de la base.' }); } } } }
  held(q, y = q.y) { let s = 0; for (let i = 0; i < q.w; i++) { const X = q.x + i, Y = y + q.h, p = this.lat(2, X, Y), o = this.at(X, Y); if (this.world.solid(X, Y) || p && (p.d.kind === 'plat' || p.d.kind === 'rail') || o && o !== q && !LINE.has(o.d.kind)) s++; } return s * 2 >= q.w; }
  shift(b, x, y, r = b.r, f = b.f) { const l = b.d.layer || 0; this.each(b, (X, Y) => { if (this.grid[l][Y * W + X] === b) this.grid[l][Y * W + X] = null; }); b.x = x; b.y = y; b.r = r; b.f = f; for (const k of ['oc', 'tg', 'cnt', 'sky', 'hv', 'wt', 'amb', 'rt', 'rtv', 'done']) delete b[k]; b.adv = 0; if (b.rr2) b.rr2 = 12; this.each(b, (X, Y) => this.grid[l][Y * W + X] = b); this.mark(b); }
  relocate(b, x, y, r = b.r, f = b.f) { if (!this.reach(b.x, b.y)) return { ok: false, why: 'El origen está fuera de alcance.' }; const c = this.check(b.t, x, y, r, f, { ignore: b, nocost: 1 }); if (b.d.unique && c.why === 'Solo puede haber una.') return { ok: false, why: 'La Central no se mueve.' }; if (!c.ok) return c; if (c.rep) return { ok: false, why: 'Ocupado.' }; const old = { x: b.x, y: b.y, w: b.w }; this.shift(b, x, y, r, f); this.fall({ ...old, h: b.h }); this.emit('build', b); return { ok: true }; }
  upgradeInfo(b) { const t = UPGRADE[b.t]; if (!t) return null; const d = BUILDINGS[t], cost = { ...d.cost }; for (const k in b.d.cost) if (cost[k]) { cost[k] = Math.max(0, cost[k] - b.d.cost[k]); if (!cost[k]) delete cost[k]; } return { t, d, cost, x: b.x, y: b.y + b.h - d.h }; }
  upgrade(b) {
    const u = this.upgradeInfo(b); if (!u) return { ok: false, why: 'No tiene mejora.' }; const c = this.check(u.t, u.x, u.y, b.r, b.f, { ignore: b, nocost: 1 }); if (!c.ok) return c; const m = this.afford(u.cost, b.x, b.y); if (m) return { ok: false, why: `Falta ${ITEMS[m].n.toLowerCase()}: ${this.avail(m)} de ${u.cost[m]}.` };
    if (!this.free) this.pay(u.cost, b.x, b.y); const cfg = {}; for (const k of CFG) if (b[k] !== undefined) cfg[k] = b[k]; this.unlink(b); const n = this.spawn(u.t, u.x, u.y, b.r, b.f, cfg); n.inv = b.inv; n.out = b.out; if (b.it) { n.n = Math.min(b.n, 2); n.it.set(b.it); n.ps.set(b.ps); } if (b.fuel) for (const k in b.fuel) this.store(k, b.fuel[k], b.x, b.y); if (n.d.kind === 'craft' && n.rec === undefined) n.rec = this.defRec(n); this.emit('build', n); return { ok: true, b: n };
  }
  repair(b) { if (!(b.c < 99.5)) return { ok: false, why: 'Está en buen estado.' }; const n = Math.max(1, Math.ceil((100 - b.c) / 25)); if (!this.free && this.avail('repuesto', b.x, b.y) < n) return { ok: false, why: `Necesitas ${n} ${n === 1 ? 'repuesto' : 'repuestos'} y tienes ${this.avail('repuesto', b.x, b.y)}. Se fabrican en Inventario.` }; if (!this.free) this.pay({ repuesto: n }, b.x, b.y); b.c = 100; b.ruin = 0; b.fix = 1.2; if (b.d.kw || b.d.gen) this.power.dirty = true; this.emit('repair', b); return { ok: true }; }
  setRecipe(b, k) { if (b.rec === k) return; b.rec = k; b.cur = k === 'auto' ? null : k; b.pr = 0; for (const i in b.inv) add(b.out[1], i, b.inv[i]); b.inv = {}; }
  /** Transferencia a mano: n > 0 de la mochila al edificio, n < 0 al revés. */
  xfer(b, k, n) { const P = this.player; if (n > 0) { const m = this.machines.give(b, k, Math.min(n, Math.floor(P.bag[k] || 0)), true); if (m > 0) add(P.bag, k, -m); else this.hint(b.d.kind === 'craft' && b.rec === 'auto' && Object.keys(b.inv).some(i => i !== k) ? `${b.d.n} está procesando ${ITEMS[Object.keys(b.inv).find(i => i !== k)].n.toLowerCase()}. Espera a que acabe o retíralo.` : `${b.d.n} no admite más ${ITEMS[k].n.toLowerCase()}.`); return m; } let left = Math.min(-n, Math.max(0, Math.floor(P.cap - P.load))), got = 0; for (const s of [b.out[0], b.out[1], b.rcv, b.inv, b.fuel]) { if (!s || !left) continue; const m = Math.min(left, Math.floor(s[k] || 0)); if (m > 0) { add(s, k, -m); add(P.bag, k, m); left -= m; got += m; } } if (!got && n < 0) this.hint('Mochila llena.'); return got; }

  craft(k, n) { const R = RECIPES[k], P = this.player; if (!R.hand || !this.recipeOk(k)) return 0; let m = n; for (const i in R.in) m = Math.min(m, this.free ? n : Math.floor(this.avail(i) / R.in[i])); if (m < 1) { const f = Object.keys(R.in).find(i => this.avail(i) < R.in[i]); this.hint(`Falta ${ITEMS[f].n.toLowerCase()}: ${this.avail(f)} de ${R.in[f]}.`); return 0; } if (!this.free) this.pay(R.in, P.x, P.y, m); const q = P.queue.find(o => o.k === k); if (q) q.n += m; else P.queue.push({ k, n: m, p: 0 }); return m; }
  uncraft(i) { const P = this.player, q = P.queue[i]; if (!q) return; P.queue.splice(i, 1); for (const k in RECIPES[q.k].in) this.store(k, RECIPES[q.k].in[k] * q.n, P.x, P.y); }
  /** Descarga la mochila en los almacenes al alcance de la mano (6 casillas), salvo combustible y consumibles si se pide. */
  unload(b) { const P = this.player; let n = 0; const L = b ? [b] : this.chests.filter(c => !c.ruin && Math.hypot(c.x + c.w / 2 - P.x, c.y + c.h / 2 - P.y) < 9).sort((p, q) => q.d.cap - p.d.cap); for (const k of Object.keys(P.bag)) if (ITEMS[k].cat !== 'Servicio') for (const c of L) { const m = this.machines.give(c, k, Math.floor(P.bag[k] || 0)); if (m > 0) { add(P.bag, k, -m); n += m; } } return L.length ? n : -1; }

  // ——— Planos
  copy(x0, y0, x1, y1) { const S = new Set(), [a, b, c, d] = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) for (let l = 0; l < 3; l++) { const q = this.lat(l, x, y); if (q && !q.d.unique) S.add(q); } return this.toBp([...S]); }
  toBp(L) { if (!L.length) return null; const x = Math.min(...L.map(b => b.x)), y = Math.min(...L.map(b => b.y)); return { n: '', w: Math.max(...L.map(b => b.x + b.w)) - x, h: Math.max(...L.map(b => b.y + b.h)) - y, it: L.sort((p, q) => (q.d.layer || 0) - (p.d.layer || 0) || q.y + q.h - p.y - p.h).map(b => { const c = {}; for (const k of CFG) if (b[k] !== undefined && b[k] !== null) c[k] = structuredClone(b[k]); return { t: b.t, x: b.x - x, y: b.y - y, r: b.r, f: b.f, c }; }) }; }
  flipBp(bp) { return { ...bp, it: bp.it.map(i => ({ ...i, x: bp.w - i.x - BUILDINGS[i.t].w, r: i.r === 0 ? 2 : i.r === 2 ? 0 : i.r, f: !i.f && !BUILDINGS[i.t].noflip, c: { ...i.c } })) }; }
  bpCost(bp) { const c = {}; for (const i of bp.it) for (const k in BUILDINGS[i.t].cost) c[k] = (c[k] || 0) + BUILDINGS[i.t].cost[k]; return c; }
  /** Estado de cada pieza del plano: listo, falta material (quedará pendiente) u obstruido. */
  checkBp(bp, x, y) { const sup = new Set(); for (const i of bp.it) { const d = BUILDINGS[i.t], k = d.kind; if (!d.layer && !LINE.has(k) || k === 'plat' || k === 'rail') for (let a = 0; a < d.w; a++) for (let b = 0; b < d.h; b++) sup.add((x + i.x + a) + ',' + (y + i.y + b)); } return bp.it.map(i => this.check(i.t, x + i.x, y + i.y, i.r, i.f, { nocost: 1, sup: (X, Y) => sup.has(X + ',' + Y) })); }
  paste(bp, x, y) { const S = this.checkBp(bp, x, y); let ok = 0, wait = 0, bad = 0; const ids = {}; bp.it.forEach((i, n) => { if (!S[n].ok) { bad++; return; } const g = { t: i.t, x: x + i.x, y: y + i.y, r: i.r, f: i.f, c: i.c }, r = this.build(g.t, g.x, g.y, g.r, g.f, g.c, { sup: () => true }); if (r.ok) ok++; else if (r.miss) { this.ghosts.push(g); wait++; } else bad++; }); void ids; return { ok, wait, bad }; }
  stepGhosts() { let n = 0, tries = 0; this.ghosts = this.ghosts.filter(g => { if (n >= 6 || tries > 60) return true; tries++; const r = this.build(g.t, g.x, g.y, g.r, g.f, g.c, { sup: () => true }); if (r.ok) { n++; return false; } return r.miss || /alcance/.test(r.why); }); }

  // ——— Terreno
  supports(x, y) { const b = this.at(x, y - 1), p = this.lat(2, x, y - 1); return !!(b && !b.d.air && !FREE.has(b.d.kind) && b.y + b.h === y || p && p.d.kind === 'pole' && p.y + p.h === y); }
  floraAt(x, y) { for (let i = -1; i <= 1; i++) { const f = this.fcol.get(x + i); if (!f || this.cut.has(f.id)) continue; const big = f.k === 'tree' || f.k === 'petrified', h = f.k === 'petrified' ? 4 : 3; if (big && y < f.y && y >= f.y - h && (i === 0 || y < f.y - 1)) return f; } return null; }
  cutFlora(f) { if (f.k === 'vent') return; this.cut.add(f.id); this.frev = (this.frev || 0) + 1; if (f.k === 'tree') { this.player.gain('madera', 10); this.stat('madera', 10); } else if (f.k === 'petrified') { this.player.gain('fosil', 6); this.stat('fosil', 6); } this.emit('cut', f); }
  digTile(x, y) { const w = this.world; w.dig(x, y); this.res.dug++; for (let i = -1; i <= 1; i++) { const f = this.fcol.get(x + i); if (f && i === 0 && f.y === y && !this.cut.has(f.id)) this.cutFlora(f); } w.reveal(x, y, 4); this.stab.check(x, y); }
  openSky(x, y, n) { let k = 0; const w = this.world; for (let i = 0; i < n; i++) { let ok = 1; for (let j = y - 1; j > 20; j--) if (w.mat[j * W + x + i] || this.at(x + i, j)?.d.kind === 'wall') { ok = 0; break; } k += ok; } return k / n; }
  sun() { return Math.max(0, Math.min(1, Math.sin(this.dayT * Math.PI * 2) * 1.6 + .55)); }
  get dayT() { return (this.time / 720 + .08) % 1; }
  touching(b, type, m = 1) { const w = this.world; let n = 0; for (let y = b.y - m; y < b.y + b.h + m; y++) for (let x = b.x - m; x < b.x + b.w + m; x++) if (w.in(x, y)) { const i = y * W + x; if (w.flv[i] > 0 && w.fty[i] === type) n++; } return n; }
  sip(b) { const w = this.world; let s = -1; for (let y = b.y - 2; y < b.y + b.h + 2 && s < 0; y++) for (let x = b.x - 2; x < b.x + b.w + 2; x++) { const i = y * W + x; if (w.flv[i] > 0 && w.fty[i] === 1) { s = i; break; } } if (s < 0) return false; const seen = new Set([s]), q = [s]; let best = s; for (let h = 0; h < q.length && h < 500; h++) { const i = q[h]; if (i < best) best = i; for (const j of [i - W, i - 1, i + 1, i + W]) if (!seen.has(j) && w.flv[j] > 0 && w.fty[j] === 1) { seen.add(j); q.push(j); } } w.flv[best] = 0; w.mark(best); w.wake(best % W, (best / W) | 0); return true; }
  monoAt(x, y) { for (const p of this.world.pois) if (p.t === 'monolito' && this.poiUsed.has(p.id) && Math.hypot(p.x - x, p.y - y) < 16) return true; return false; }

  // ——— Exploración
  explore(x, y, r) { const c = r / EC; for (let j = -c | 0; j <= c; j++) for (let i = -c | 0; i <= c; i++) { const X = (x / EC | 0) + i, Y = (y / EC | 0) + j; if (X >= 0 && Y >= 0 && X < EW && Y < EH && i * i + j * j <= c * c + .5 && !this.expl[Y * EW + X]) { this.expl[Y * EW + X] = 1; this.eex++; } } }
  scanAt(x, y, r, quiet) { const w = this.world, S = new Set(), old = new Set(); for (let i = 1; i < w.deposits.length; i++) if (w.deposits[i].seen) old.add(i); w.reveal(x | 0, y | 0, r, i => w.ore[i] > 0); this.explore(x, y, r + 6); for (let i = 1; i < w.deposits.length; i++) if (w.deposits[i].seen && !old.has(i)) S.add(w.deposits[i]); for (const p of w.pois) if (!this.poiSeen.has(p.id) && Math.hypot(p.x - x, p.y - y) < r) this.findPoi(p); if (!quiet || S.size) this.emit('scan', { x, y, r, quiet, found: [...S] }); return [...S]; }
  findPoi(p) { this.poiSeen.add(p.id); this.alert('hallazgo', 0, { archivo: 'Archivo de la Compañía localizado', tecnologia: 'Tecnología perdida localizada', monolito: 'Anomalía: objeto no natural' }[p.t], p, { key: 'poi' + p.id }); }
  scan() { const P = this.player; if (this.scanCd > this.time) return null; this.scanCd = this.time + 3; const F = this.scanAt(P.x, P.y - 1, 14 + this.fx.scan); if (this.fx.anomaly) for (const p of this.world.pois) if (!this.poiSeen.has(p.id) && Math.hypot(p.x - P.x, p.y - P.y) < 170) this.findPoi(p); return F; }
  use(k) {
    const P = this.player; if (!(P.bag[k] > 0) && !this.free) { this.hint(`No llevas ${ITEMS[k].n.toLowerCase()} en la mochila.`); return false; } if (P.bag[k]) add(P.bag, k, -1);
    if (k === 'sonda') { const w = this.world, x = P.x | 0, y0 = P.y | 0; let L = []; const old = w.deposits.filter(d => d && !d.seen); for (let y = y0; y < Math.min(H - 4, y0 + 190); y++) { for (let i = -5; i <= 5; i++) { const j = y * W + x + i; if (x + i > 0 && x + i < W && w.ore[j] && !(w.flag[j] & 4)) { w.flag[j] |= 4; w.deposits[w.dep[j]].seen = true; w.touch(x + i, y, false); } } if (y % 8 === 0) this.explore(x, y, 9); } L = old.filter(d => d.seen); this.ents.push({ k: 'sonda', x: P.x, y: P.y, y0, t: 0 }); this.alert('sonda', 0, L.length ? `Sonda: ${L.length} vetas (${[...new Set(L.map(d => ITEMS[d.o].n.toLowerCase().replace('mineral de ', '')))].join(', ')})` : 'Sonda: columna sin vetas nuevas', { x, y: y0 }, { key: 'sonda' + this.tick }); }
    else if (k === 'dron_r') this.ents.push({ k: 'recon', x: P.x, y: P.y - 6, dir: P.face, n: 0 }); return true;
  }
  blast(x, y) { const P = this.player; if (!P.reach(x, y)) { this.hint('Demasiado lejos para colocar la carga.'); return false; } if (!(P.bag.explosivo > 0) && !this.free) { this.hint('No llevas cargas de voladura.'); return false; } if (P.bag.explosivo) add(P.bag, 'explosivo', -1); this.ents.push({ k: 'carga', x: x + .5, y: y + .5, t: 3 }); return true; }
  stepEnts(dt) {
    for (const e of this.ents) {
      if (e.k === 'recon') { e.x += e.dir * 22 * dt; e.n += 22 * dt; const x = Math.max(4, Math.min(W - 4, e.x | 0)); e.y += (this.world.surf[x] - 8 - e.y) * dt * 3; if ((e.n | 0) % 6 === 0) { this.scanAt(x, this.world.surf[x] + 4, 17, true); } if (e.n > 260 || e.x < 4 || e.x > W - 4) e.end = 1; }
      else if (e.k === 'sonda') { e.t += dt; if (e.t > 2.5) e.end = 1; }
      else if (e.k === 'carga') { e.t -= dt; if (e.t <= 0) { e.end = 1; const w = this.world, R = 3.6; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (e.x | 0) + i, y = (e.y | 0) + j; if (!w.in(x, y) || Math.hypot(i, j) > R) continue; const b = this.at(x, y); if (b && b.d.wear) b.c = Math.max(0, b.c - 8); if (w.solid(x, y) && w.hard(x, y) <= 4 && !this.supports(x, y)) { const o = OREK[w.ore[y * W + x]]; if (o) { const n = Math.min(30, w.amt[y * W + x] * .25 | 0); this.player.gain(o, n); this.stat(o, n); } w.dig(x, y); } } for (let i = -4; i <= 4; i++) this.stab.check((e.x | 0) + i, (e.y | 0) - 3); w.reveal(e.x | 0, e.y | 0, 7); const d = Math.hypot(this.player.x - e.x, this.player.y - 1 - e.y); if (d < 6) this.player.hurt((6 - d) * 18, 'explosión'); this.stress += 1; this.emit('blast', e); } }
    } this.ents = this.ents.filter(e => !e.end);
  }
  /** Interacción con lo que hay junto al jugador. Devuelve qué abrir. */
  poiNear() { const P = this.player; for (const p of this.world.pois) if (Math.abs(p.x + .5 - P.x) < 2.4 && Math.abs(p.y - P.y) < 4 && !this.poiUsed.has(p.id)) return p; return null; }
  usePoi(p) { this.poiUsed.add(p.id); this.poiSeen.add(p.id); if (p.t === 'archivo') { this.res.docs.push(p.doc); this.res.notes += 2; this.emit('doc', { p, doc: DOCS[p.doc] }); } else if (p.t === 'tecnologia') { this.res.notes += 5; const n = 6 + (this.rnd() * 6 | 0); this.player.gain('componente', n); this.player.gain('circuito', n); this.emit('doc', { p, doc: ['Tecnología perdida', `Recuperas 5 notas de investigación, ${n} componentes y ${n} circuitos. Las notas adelantan cualquier tecnología desde el Árbol técnico.`] }); } else { this.emit('doc', { p, doc: ['Monolito sintonizado', 'La maquinaria a menos de 16 casillas trabaja ahora un 50 % más deprisa. Nadie sabe por qué.'] }); } this.emit('good'); }

  // ——— Investigación
  calcFx() { const f = { hand: 0, handSpeed: 0, mine: 0, wear: 0, craft: 0, jet: 0, bag: 0, blueprints: 0, rover: 0, scan: 0, suit: 0, anomaly: 0 }; for (const k of this.tech.done) for (const e in TECHS[k].fx) f[e] += TECHS[k].fx[e]; if (this.free) Object.assign(f, { hand: 4, handSpeed: 4, jet: 2, bag: 9e3, blueprints: 1, rover: 1, scan: 36, suit: 2, anomaly: 1 }); this.fx = f; }
  techState(k) { const T = this.tech; return T.done.has(k) ? 'hecha' : TECHS[k].req.every(r => T.done.has(r)) ? 'lista' : 'bloqueada'; }
  activeTech() { return this.tech.queue.length ? TECHS[this.tech.queue[0]] : null; }
  research(k) { const T = this.tech, need = [], go = q => { if (T.done.has(q) || need.includes(q)) return; TECHS[q].req.forEach(go); need.push(q); }; go(k); T.queue = [...need, ...T.queue.filter(q => !need.includes(q))]; }
  enqueue(k) { const T = this.tech, go = q => { if (T.done.has(q) || T.queue.includes(q)) return; TECHS[q].req.forEach(go); T.queue.push(q); }; go(k); }
  dequeue(k) { const drop = new Set([k]); let ch = true; while (ch) { ch = false; for (const q of this.tech.queue) if (!drop.has(q) && TECHS[q].req.some(r => drop.has(r))) { drop.add(q); ch = true; } } this.tech.queue = this.tech.queue.filter(q => !drop.has(q)); }
  advance(n) { const T = this.tech, k = T.queue[0]; if (!k) return; T.prog[k] = (T.prog[k] || 0) + n; if (T.prog[k] >= TECHS[k].n) { T.done.add(k); T.queue.shift(); delete T.prog[k]; this.techRev++; this.calcFx(); for (const b of this.list) if (b.d.kind === 'craft' && !b.rec) b.rec = this.defRec(b); this.alert('tecnica', 0, `Investigación completada: ${TECHS[k].name}`, null, { key: 't' + k }); this.emit('tech', k); } }
  useNote() { if (this.res.notes < 1 || !this.tech.queue.length) return false; this.res.notes--; this.advance(10); return true; }
  staffOn(k) { return this.eco.paid ? this.eco.staff[k] || 0 : 0; }
  stage() { return this.stageN; }
  stepStage() { const S = STAGES[this.stageN]; if (!S) return; this.goals = S.o.map(([, f, n]) => Math.min(n, f(this))); this.gdone ??= []; this.goals.forEach((v, i) => { if (v >= S.o[i][2] && !this.gdone[i]) { this.gdone[i] = 1; this.emit('goal', S.o[i][0]); } }); if (S.o.every((_, i) => this.gdone[i])) { this.stageN++; this.gdone = []; this.eco.credits += S.pay; const N = STAGES[this.stageN]; this.goals = N ? N.o.map(([, f, n]) => Math.min(n, f(this))) : []; this.emit('stage', this.stageN); this.alert('etapa', 0, `Etapa completada: ${S.n}${S.pay ? `. +${S.pay} créditos` : ''}`, null, { key: 'st' + this.stageN, fix: N && `Ahora, ${N.n.toLowerCase()}. ${N.d} Los nuevos encargos están a la derecha.` }); } }
  /** Avisa una vez cuando la madera baja de 12, y no se rearma hasta volver a 24. A partir de la etapa 4 ya no es cuello de botella. */
  watchWood() { if (this.free || this.stageN > 2) return; if (this.derived) this.derive(); const n = Math.floor(this.chests.reduce((s, b) => s + (b.inv.madera || 0), this.player.bag.madera || 0)); if (n >= 24) this.woodLow = false; else if (n < 12 && !this.woodLow) { this.woodLow = true; this.alert('madera', 1, n ? `Queda poca madera: ${n}` : 'No queda madera', null, { key: 'madera', fix: 'Los hornos la queman, y hace falta para escaleras y postes. Pica árboles y alimenta los hornos con carbón.' }); } }

  // ——— Registro
  stat(k, n) { if (!n) return; const a = this.acc[k] ??= [0, 0]; if (n > 0) { a[0] += n; this.tot[k] = (this.tot[k] || 0) + n; } else a[1] -= n; }
  alert(kind, sev, msg, o, { key = msg, fix } = {}) { const old = this.alerts.find(a => a.key === key && this.time - a.t < 60); if (old) { old.t = this.time; old.n++; old.msg = msg; return old; } const a = { id: this.aid++, kind, sev, msg, fix, key, t: this.time, t0: this.time, n: 1, x: o?.x != null ? o.x + (o.w || 1) / 2 : null, y: o?.y != null ? o.y + (o.h || 1) / 2 : null, bid: o?.d ? o.id : 0 }; this.alerts.push(a); if (this.alerts.length > 250) this.alerts.shift(); this.emit('alert', a); return a; }
  sample() {
    for (const k in this.acc) { const f = this.flow[k] ??= [0, 0], a = this.acc[k]; f[0] += (a[0] - f[0]) * .06; f[1] += (a[1] - f[1]) * .06; a[2] = (a[2] || 0) + a[0]; a[3] = (a[3] || 0) + a[1]; a[0] = a[1] = 0; }
    if (this.sec % 10 === 0) { const t = this.power.tot || {}; this.hist.e.push([Math.round(t.prod || 0), Math.round(t.dem || 0), Math.round(t.avail || 0), Math.round((t.stored || 0) / Math.max(1, t.cap || 1) * 100)]); if (this.hist.e.length > 120) this.hist.e.shift(); for (const k in this.acc) { const a = this.acc[k]; for (const [q, i] of [['p', 2], ['c', 3]]) { const h = this.hist[q][k] ??= []; h.push(a[i] * 6); if (h.length > 120) h.shift(); a[i] = 0; } } }
  }
  zoneOf(z) { return this.list.filter(b => b.x + b.w > z.x && b.x < z.x + z.w && b.y + b.h > z.y && b.y < z.y + z.h && !PASSIVE.has(b.d.kind)); }
  zoneStats(z) { const L = this.zoneOf(z), s = [0, 0, 0, 0, 0, 0, 0], pr = {}, co = {}; let kw = 0, gen = 0, c = 0, cn = 0; for (const b of L) { s[b.st]++; if (b.d.kind === 'gen') gen += (b.av || 0) * (b.load || 0); else kw += (b.want || 0) * (b.sat || 0); if (b.d.wear) { c += b.c; cn++; } if (b.st === 2) { if (b.d.kind === 'craft' && b.cur) { const R = RECIPES[b.cur], v = (b.spd || 0) * 60 / R.t; for (const o of [R.out, R.by || {}]) for (const k in o) pr[k] = (pr[k] || 0) + o[k] * v; for (const k in R.in) co[k] = (co[k] || 0) + R.in[k] * v; } else if (b.rate && b.mix) { const T = total(b.mix) || 1; for (const k in b.mix) pr[k] = (pr[k] || 0) + b.rate * 60 * b.mix[k] / T; } } } const work = s[2], act = L.filter(b => b.d.kw || b.d.kind === 'craft' || b.d.kind === 'drill' || b.d.kind === 'gen').length; return { L, n: L.length, s, pr, co, kw, gen, cond: cn ? c / cn : 100, work, act }; }
  setZone(z, f) { for (const b of this.zoneOf(z)) f(b); }

  // ——— Bucle
  step() {
    const t = ++this.tick; this.time = t / TPS; if (this.derived) this.derive(); const pw = this.world;
    if (t % 4 === 0) this.logic.step(.2); this.belts.step(); if (this.routers.length) stepRouters(this, this.routers);
    if (t % 2 === 0) { for (const b of this.mach) if (!b.dead) this.machines.step(b, .1); if (this.stations.length) this.transport.step(.1); this.fluids.step(.1); pw.stepFluids(); if (this.ents.length) this.stepEnts(.1); }
    if (t % 4 === 2) this.power.step(.2);
    if (t % 5 === 0) { const P = this.player, x = P.x | 0, y = P.y - 1 | 0; pw.reveal(x, y, 7); this.explore(x, y, 26); const d = Math.round(pw.depth(P.x, P.y)); if (d > this.res.deep) this.res.deep = d; const r = this.region = regionAt(pw, P.x, P.y); if (!this.regions.has(r)) { this.regions.add(r); this.alert('region', 0, `Región descubierta: ${REGIONS[r].n}`, null, { key: 'r' + r }); this.emit('region', r); } const q = this.stratum = stratumAt(d); if (!this.strata.has(q)) { this.strata.add(q); this.alert('region', 0, `Nuevo estrato: ${STRATA[q]}`, null, { key: 's' + q }); } for (const p of pw.pois) if (!this.poiSeen.has(p.id) && Math.hypot(p.x - P.x, p.y - P.y) < 9) this.findPoi(p); }
    if (t % 20 === 0) {
      this.sec++; this.env.step(1); this.eco.step(1); stepEvents(this); this.stab.step(1); this.sample(); this.stepStage(); this.watchWood(); if (this.ghosts.length) this.stepGhosts(); if (this.quake > 0) this.quake--;
      if (this.coolers.length || this.hadCool) { for (const b of this.mach) b.chill = 0; for (const c of this.coolers) if (c.act > .02 && c.st === 2) for (const b of this.mach) if (b !== c && Math.abs(b.x + b.w / 2 - c.x - 1) <= c.d.range && Math.abs(b.y + b.h / 2 - c.y - 1) <= c.d.range) b.chill += c.act * c.boost; this.hadCool = this.coolers.length > 0; }
    }
  }
}
export { ambient, regionAt, stratumAt, total, add, MATS };
