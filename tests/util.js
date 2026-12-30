import { Game } from '../src/sim/game.js';
import { generate } from '../src/sim/gen.js';
import { W } from '../src/data/world.js';
import { OREK } from '../src/data/items.js';
import { serialize, deserialize, drain } from '../src/sim/save.js';
export { drain };
let cache; const snap = () => cache ??= JSON.stringify(serialize(drain(Game.create(7))));
/** Partida con una explanada limpia de 300 casillas en (650..950, 40..91), construcción libre y sin sucesos aleatorios. */
export function arena() {
  const g = drain(deserialize(JSON.parse(snap()))), w = g.world; g.free = true; g.rnd = () => .99; for (const f of w.flora) g.cut.add(f.id);
  for (let x = 640; x < 960; x++) { for (let y = 20; y < 92; y++) { w.mat[y * W + x] = 0; w.flv[y * W + x] = 0; } for (let y = 92; y < 110; y++) { w.mat[y * W + x] = 2; w.ore[y * W + x] = 0; w.flv[y * W + x] = 0; } w.surf[x] = 92; }
  g.player.x = 800; g.player.y = 92; g.reach = () => true; return g;
}
export const run = (g, s) => { for (let i = 0; i < s * 20; i++) g.step(); };
export function put(g, t, x, y, r = 0, f = false, cfg) { const q = g.build(t, x, y, r, f, cfg, { far: 1 }); if (!q.ok) throw new Error(`${t} en ${x},${y}: ${q.why}`); return q.b; }
export const line = (g, x0, x1, y, t = 'cinta') => { const d = x1 > x0 ? 1 : -1, L = []; for (let x = x0; x !== x1 + d; x += d) L.push(put(g, t, x, y, d > 0 ? 0 : 2)); return L; };
export const ore = (g, x, y, w, h, k, n = 500) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (y + j) * W + x + i; g.world.mat[p] = 2; g.world.ore[p] = OREK.indexOf(k); g.world.amt[p] = n; g.world.dep[p] = 0; } };
/** Fuente ideal de prueba: generador en reserva infinita. */
export const plant = (g, x, y, n = 1) => { for (let i = 0; i < n; i++) { const b = put(g, 'generador', x + i * 3, y - 3); b.fuel = { combustible: 1e6 }; put(g, 'poste', x + i * 3 + 1, y - 6); } };
export const inv = (b, k) => (b.inv[k] || 0);
export { Game, generate, serialize, deserialize };

/** Pone suelo de andamio bajo (x, y) con ancho n. */
export const floor = (g, x, y, n) => { for (let i = 0; i < n; i++) g.spawn('andamio', x + i, y); };
