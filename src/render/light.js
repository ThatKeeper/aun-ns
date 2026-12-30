// Luz por casilla en CPU: fuentes, propagación por barridos con atenuación según roca o aire, y canal cálido aparte.
import { W, H } from '../data/world.js';
import { OREK } from '../data/items.js';
const GLOW = { cristal: .42, heliolita: .55, uranio: .4, anomalo: .5 };
export class Light {
  constructor() { this.w = 0; this.t = -1; }
  size(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; const n = w * h; this.l = new Float32Array(n); this.c = new Float32Array(n); this.a = new Float32Array(n); this.d = new Uint8Array(n * 2); }
  /** Recalcula la ventana (x0, y0, w, h). P: jugador; lamps: [{x, y, v, warm}] en casillas. */
  run(world, x0, y0, w, h, sun, lamps, expl, base = .165) {
    this.size(w, h); this.x = x0; this.y = y0; const { l, c, a } = this, { mat, flag, flv, fty, ore } = world, sk = .16 + .74 * sun;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, X = x0 + x, Y = y0 + y; if (X < 0 || X >= W || Y >= H) { l[i] = c[i] = 0; a[i] = .7; continue; } if (Y < 0) { l[i] = sk; c[i] = 0; a[i] = .95; continue; }
      const j = Y * W + X, s = mat[j] > 0; a[i] = s ? .765 : flv[j] > 2 ? .84 : .935; let v = 0, k = 0; if (!s && !(flag[j] & 1) && Y <= world.surf[X]) v = sk; if (flv[j] > 1 && fty[j] === 2) { v = Math.max(v, .85); k = .9; } if (ore[j] && flag[j] & 4) { const g = GLOW[OREK[ore[j]]]; if (g) v = Math.max(v, g); } l[i] = v; c[i] = k;
    }
    for (const q of lamps) { const x = Math.floor(q.x) - x0, y = Math.floor(q.y) - y0; if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x; l[i] = Math.max(l[i], q.v); if (q.warm) c[i] = Math.max(c[i], q.warm); } }
    for (let p = 0; p < 2; p++) { for (const f of [l, c]) { for (let y = 0; y < h; y++) { let v = 0, i = y * w; for (let x = 0; x < w; x++, i++) { v *= a[i]; if (f[i] > v) v = f[i]; else f[i] = v; } v = 0; i--; for (let x = 0; x < w; x++, i--) { v *= a[i]; if (f[i] > v) v = f[i]; else f[i] = v; } } for (let x = 0; x < w; x++) { let v = 0, i = x; for (let y = 0; y < h; y++, i += w) { v *= a[i]; if (f[i] > v) v = f[i]; else f[i] = v; } v = 0; i -= w; for (let y = 0; y < h; y++, i -= w) { v *= a[i]; if (f[i] > v) v = f[i]; else f[i] = v; } } } }
    for (let y = 0; y < h; y++) { const Y = y0 + y; if (Y < 0 || Y >= H) continue; for (let x = 0; x < w; x++) { const X = x0 + x; if (X >= 0 && X < W && expl[(Y >> 3) * (W >> 3) + (X >> 3)]) { const i = y * w + x; if (l[i] < base) l[i] = base; } } }
    const d = this.d; for (let i = 0; i < l.length; i++) { d[i * 2] = Math.min(255, l[i] * 255); d[i * 2 + 1] = Math.min(255, c[i] * 255); }
  }
  at(x, y) { const i = Math.max(0, Math.min(this.h - 1, Math.floor(y) - this.y)) * this.w + Math.max(0, Math.min(this.w - 1, Math.floor(x) - this.x)); return this.l[i] || 0; }
  /** Nivel constante para un sprite: 3 + 0..4. */
  mode(x, y) { return 3 + Math.min(4, Math.max(0, Math.round(this.at(x, y) * 5.4 - .1))); }
}
