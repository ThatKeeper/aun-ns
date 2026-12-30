// Ruido determinista: hash entero, Simplex 2D, fBM, ridged. Sin estado global.
export function hash2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const F = .5 * (Math.sqrt(3) - 1), G = (3 - Math.sqrt(3)) / 6, GX = [1, -1, 1, -1, 1, -1, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1, -1];
export class Simplex {
  constructor(seed) { const r = rng(seed), p = new Uint8Array(256).map((_, i) => i); for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } this.p = new Uint8Array(512).map((_, i) => p[i & 255]); }
  n(x, y) {
    const p = this.p, s = (x + y) * F, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G, x0 = x - i + t, y0 = y - j + t, a = x0 > y0 ? 1 : 0, b = 1 - a, x1 = x0 - a + G, y1 = y0 - b + G, x2 = x0 - 1 + 2 * G, y2 = y0 - 1 + 2 * G, ii = i & 255, jj = j & 255;
    let n = 0, q = .5 - x0 * x0 - y0 * y0, g;
    if (q > 0) { g = p[ii + p[jj]] & 7; q *= q; n += q * q * (GX[g] * x0 + GY[g] * y0); }
    q = .5 - x1 * x1 - y1 * y1; if (q > 0) { g = p[ii + a + p[jj + b]] & 7; q *= q; n += q * q * (GX[g] * x1 + GY[g] * y1); }
    q = .5 - x2 * x2 - y2 * y2; if (q > 0) { g = p[ii + 1 + p[jj + 1]] & 7; q *= q; n += q * q * (GX[g] * x2 + GY[g] * y2); }
    return 70 * n;
  }
  fbm(x, y, o = 3) { let a = 1, f = 1, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * this.n(x * f, y * f); t += a; a *= .5; f *= 2.03; } return s / t; }
}
