// Ambiente: campos gruesos (8×8 casillas) de calor industrial y contaminación, con difusión, ventilación y viento.
import { W, H } from '../data/world.js';
export const EC = 8, EW = W / EC, EH = Math.ceil(H / EC);
export class Env {
  constructor(g) { this.g = g; this.heat = new Float32Array(EW * EH); this.pol = new Float32Array(EW * EH); this.tmp = new Float32Array(EW * EH); this.wind = .5; this.max = 0; }
  c(x, y) { return Math.max(0, Math.min(EH - 1, y / EC | 0)) * EW + Math.max(0, Math.min(EW - 1, x / EC | 0)); }
  heatAt(x, y) { return this.heat[this.c(x, y)]; } polAt(x, y) { return this.pol[this.c(x, y)]; }
  add(f, x, y, v) { const i = this.c(x, y); f[i] = Math.max(0, f[i] + v); }
  step(dt) {
    const w = this.g.world; this.wind = .5 + .5 * Math.sin(this.g.time / 97) * Math.cos(this.g.time / 41); let mx = 0;
    for (const [f, dif, dec, up] of [[this.heat, .10, .035, .06], [this.pol, .07, .004, .03]]) {
      const t = this.tmp; t.set(f);
      for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
        const i = y * EW + x, v = t[i]; if (v < .01 && !(x && t[i - 1] > .1) && !(x < EW - 1 && t[i + 1] > .1) && !(y && t[i - EW] > .1) && !(y < EH - 1 && t[i + EW] > .1)) { f[i] = 0; continue; }
        const l = x ? t[i - 1] : 0, r = x < EW - 1 ? t[i + 1] : 0, u = y ? t[i - EW] : 0, d = y < EH - 1 ? t[i + EW] : 0, open = y * EC + 4 < w.surf[x * EC + 4]; let n = v + (l + r + u + d - 4 * v) * dif * dt + (d - v) * up * dt; 
        n -= n * dec * (open ? 3 + this.wind * 2 : 1) * dt; if (open) n += (l - v) * .05 * this.wind * dt; f[i] = Math.max(0, n);
      }
    }
    for (let i = 0; i < this.pol.length; i++) mx = Math.max(mx, this.pol[i]); this.max = mx;
  }
}
