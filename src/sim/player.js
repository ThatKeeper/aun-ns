// Minero: física por casillas, perforación, mochila, fabricación manual y traje. No sabe nada de teclado: recibe intenciones.
import { W, H } from '../data/world.js';
import { MATS, OREK, ORE, ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { ambient } from './gen.js';
import { add, total } from './machines.js';
/** Mena por golpe: unas 2 por segundo, como tres taladros. Con más, automatizar no compensaría. */
const HAND_ORE = 2;
/** Lo que da a mano una casilla de mena antes de romperse. El resto se pierde: vaciar la veta es cosa de máquinas, y así se puede cruzar a pie. */
const HAND_TILE = 16;
export class Player {
  constructor(g) { this.g = g; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.face = 1; this.ground = false; this.bag = {}; this.hp = 100; this.jet = 1; this.queue = []; this.mine = null; this.rover = false; this.in = { l: 0, r: 0, u: 0, d: 0, j: 0 }; this.climb = false; this.st = 'idle'; this.anim = 0; this.dead = 0; }
  get cap() { return 600 + this.g.fx.bag; } get load() { return total(this.bag); } get tier() { return 1 + this.g.fx.hand; } get hw() { return this.rover ? 1.1 : .32; } get ht() { return this.rover ? 1.8 : 1.45; }
  gain(k, n) { const m = Math.max(0, Math.min(n, Math.floor(this.cap - this.load))); if (m > 0) add(this.bag, k, m); if (m < n) this.g.hint('Mochila llena. Vacíala en la Central o en un cofre.'); return m; }
  solidAt(x, y, plat, py) { const g = this.g, ix = Math.floor(x), iy = Math.floor(y); if (g.world.solid(ix, iy)) return true; const b = g.lat(0, ix, iy); if (b && b.d.kind === 'wall') return true; if (plat && !this.in.d) { const s = g.lat(2, ix, iy); if (s && s.d.kind === 'plat' && py <= iy + .02) return true; } return false; }
  box(x, y) { const h = this.ht, w = this.hw; for (let yy = y - .01; ; yy -= .7) { const Y = Math.max(yy, y - h); for (let xx = x - w; ; xx += .6) { const X = Math.min(xx, x + w); if (this.solidAt(X, Y)) return true; if (X >= x + w) break; } if (Y <= y - h) break; } return false; }
  floor(x, y, py) { for (let xx = x - this.hw + .02; ; xx += .5) { const X = Math.min(xx, x + this.hw - .02); if (this.solidAt(X, y, true, py)) return true; if (X >= x + this.hw - .02) return false; } }
  step(dt) {
    const g = this.g, I = this.in; if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) this.respawn(); return; }
    const lad = g.lat(2, Math.floor(this.x), Math.floor(this.y - .3)) || g.lat(2, Math.floor(this.x), Math.floor(this.y + .05)), onL = lad && lad.d.kind === 'ladder', wi = Math.floor(this.y - .5) * W + Math.floor(this.x), wet = g.world.flv[wi] > 3, sp = (this.rover ? 15 : 7.2) * (wet ? .55 : 1) * (this.load > this.cap ? .5 : 1);
    const tx = (I.r - I.l) * sp; this.vx += (tx - this.vx) * Math.min(1, dt * (this.ground ? 14 : 7)); if (Math.abs(this.vx) < .02) this.vx = 0; if (I.r - I.l) this.face = I.r - I.l;
    if (onL && !this.rover && (I.u || I.d || this.climb)) { this.climb = !this.ground || I.u; const s = lad.d.climb; this.vy = I.u ? -s : I.d ? s : 0; if (I.j && !I.u) { this.climb = false; this.vy = -9; } } else {
      this.climb = false; this.vy = Math.min(wet ? 5 : 26, this.vy + (wet ? 14 : 34) * dt); if (I.j && (this.ground || wet)) { if (!wet) this.jumped(); this.vy = wet ? -6 : -13.4; this.ground = false; this.jh = .16; g.emit('jump'); }
      else if (I.j && g.fx.jet && this.jet > 0 && this.vy > -9 && (this.jh = (this.jh || 0) - dt) < 0) { this.vy = Math.max(-9.5, this.vy - 62 * dt); this.jet -= dt / (.9 * g.fx.jet + .5); this.jetting = 1; } }
    if (this.ground || onL) this.jet = Math.min(1, this.jet + dt * 1.6);
    const nx = this.x + this.vx * dt; if (!this.box(nx, this.y)) this.x = nx; else { let ok = false; if (this.ground || onL || wet) for (const s of this.rover ? [.5, 1.02, 2.02] : [.5, 1.02]) if (!this.box(nx, this.y - s) && !this.box(this.x, this.y - s)) { this.y -= s; this.x = nx; ok = true; break; } if (!ok) this.vx = 0; }
    let ny = this.y + this.vy * dt; this.ground = false; if (this.vy >= 0) { const st = Math.floor(this.y + 1e-4), e = Math.floor(ny + 1e-4); for (let yy = Math.max(st, Math.floor(this.y)); yy <= e; yy++) if (yy >= this.y - .02 && this.floor(this.x, yy + .001, this.y)) { if (this.vy > 21) this.hurt((this.vy - 20) * 3.5, 'caída'); if (this.vy > 9) g.emit('land'); ny = yy; this.vy = 0; this.ground = true; break; } } else if (this.box(this.x, ny)) { this.vy = 0; ny = this.y; } this.y = ny;
    if (this.box(this.x, this.y - .02) && !this.climb) this.y -= .12;
    this.x = Math.max(3, Math.min(W - 3, this.x)); this.y = Math.min(H - 3, this.y); this.anim += dt * (Math.abs(this.vx) > .4 ? Math.abs(this.vx) / 7 : .6); this.st = !this.ground && !this.climb ? 'air' : Math.abs(this.vx) > .4 ? 'run' : 'idle'; this.wet = wet;
    // Entorno: calor, presión, lava, aire viciado
    const dep = g.world.depth(this.x, this.y), t = this.temp = ambient(g.world, this.x, this.y) + g.env.heatAt(this.x, this.y) * .5, tm = [46, 75, 170][g.fx.suit], pm = [115, 180, 999][g.fx.suit], pol = g.env.polAt(this.x, this.y); let dmg = 0; this.warn = null;
    if (wet && g.world.fty[wi] === 2) { dmg += 38; this.warn = 'Lava'; } if (t > tm) { dmg += Math.min(8, (t - tm) * .16); this.warn ??= `Calor: ${Math.round(t)} °C, tu traje soporta ${tm} °C`; } if (dep > pm) { dmg += Math.min(6, (dep - pm) * .12); this.warn ??= `Presión: tu traje soporta ${pm} m`; } if (pol > 110) { dmg += (pol - 110) * .02; this.warn ??= 'Aire contaminado'; }
    if (dmg) this.hurt(dmg * dt, this.warn); else this.hp = Math.min(100, this.hp + dt * 4);
    if (this.queue.length) { const q = this.queue[0], R = RECIPES[q.k]; q.p += dt / (R.t * .7); if (q.p >= 1) { for (const o in R.out) { this.gain(o, R.out[o]); g.stat(o, R.out[o]); } g.res.crafted[q.k] = (g.res.crafted[q.k] || 0) + 1; q.p = 0; if (--q.n <= 0) this.queue.shift(); g.emit('craft'); } }
  }
  /** Tres saltos seguidos en un hoyo del que no se sale a pie: es que falta una escalera. */
  jumped() {
    const g = this.g, t = g.time, J = this.jl = (this.jl || []).filter(j => t - j[0] < 8 && Math.abs(j[1] - this.y) < 2 && Math.abs(j[2] - this.x) < 5); J.push([t, this.y, this.x]); if (J.length < 3 || g.fx.jet || t - (this.jt ?? -99) < 45) return;
    const X = Math.floor(this.x), Y = Math.round(this.y), wall = s => { for (let k = 1; k <= 6; k++) if ([1, 2, 3].every(j => this.solidAt(X + s * k, Y - j))) { let n = 3; while (n < 200 && this.solidAt(X + s * k, Y - n - 1)) n++; return n; } return 0; }, need = Math.min(wall(-1), wall(1)); if (need) { this.jt = t; g.emit('trapped', { need, have: g.free ? need : g.avail('madera') }); }
  }
  hurt(d, why) { if (this.dead > 0) return; this.hp -= d; this.hit = .3; if (this.hp <= 0) { this.dead = 2.5; this.g.emit('death'); const k = Object.keys(this.bag); let n = 0; for (const i of k) { const m = Math.floor(this.bag[i] * .3); add(this.bag, i, -m); n += m; } this.g.alert('rescate', 3, `Rescate de emergencia (${String(why).toLowerCase()}). Pierdes ${n} unidades de carga`, null, { key: 'dead' + this.g.sec, fix: 'Investiga trajes en la rama de Geología antes de bajar más.' }); } }
  respawn() { const h = this.g.hq; this.hp = 100; this.x = h.x + 2; this.y = h.y + h.h; this.vx = this.vy = 0; this.rover = false; }
  reach(x, y) { return Math.hypot(x + .5 - this.x, y + .5 - (this.y - .8)) < 5.6; }
  /** Pica una casilla. Devuelve el avance 0..1 o un motivo. */
  dig(x, y, dt) {
    const g = this.g, w = g.world; if (!w.in(x, y) || !this.reach(x, y)) { this.mine = null; return 'lejos'; } const f = g.floraAt(x, y); const i = y * W + x;
    if (!w.mat[i]) { if (f && f.k !== 'vent') { if (this.mine?.i !== -f.id - 1) this.mine = { i: -f.id - 1, p: 0, x, y }; this.mine.p += dt * 1.6; if (this.mine.p >= 1) { g.cutFlora(f); this.mine = null; } return this.mine?.p || 1; } this.mine = null; return 'aire'; }
    const o = OREK[w.ore[i]], hd = Math.max(w.hard(x, y), o ? ORE[o].h : 0); if (hd > this.tier) { g.hint(`Roca de dureza ${hd > 9 ? 'extrema' : hd}. Tu broca llega a ${this.tier}.`); this.mine = null; return 'duro'; } if (g.supports(x, y)) { g.hint('Ahí se apoya una estructura.'); this.mine = null; return 'apoyo'; }
    if (this.mine?.i !== i) this.mine = { i, p: 0, x, y }; this.mine.p += dt * (1 + g.fx.handSpeed) / (MATS[w.mat[i]].t * (o ? 1.5 : 1)); g.emit('chip', { x, y, m: w.mat[i] });
    if (this.mine.p >= 1) { if (o) { const n = Math.min(w.amt[i], HAND_ORE); this.gain(o, n); g.stat(o, n); g.res.mined += n; } else { const M = MATS[w.mat[i]], k = x + y & 1 ? M.drop : M.alt, n = k === 'piedra' ? 2 : 1; this.gain(k, n); g.stat(k, n); } if (o) this.mine.n = (this.mine.n || 0) + HAND_ORE; if (o && w.amt[i] > HAND_ORE && this.mine.n < HAND_TILE) { w.amt[i] -= HAND_ORE; w.mark(i); this.mine.p = 0; const D = w.deposits[w.dep[i]]; if (D) D.vol -= HAND_ORE; } else { if (o) { const D = w.deposits[w.dep[i]]; if (D) D.vol = Math.max(0, D.vol - w.amt[i]); } g.digTile(x, y); this.mine = null; } g.emit('dig', { x, y }); }
    return this.mine?.p || 1;
  }
}
export { ITEMS };
