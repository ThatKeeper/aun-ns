// Mundo: capas planas por casilla. No conoce edificios ni render.
import { W, H, CS } from '../data/world.js';
import { MATS } from '../data/items.js';
export const WALL = 1, DUG = 2, SEEN = 4;
export class World {
  constructor(seed) {
    const n = W * H; this.seed = seed;
    this.mat = new Uint8Array(n); this.ore = new Uint8Array(n); this.amt = new Uint16Array(n); this.dep = new Uint16Array(n); this.flag = new Uint8Array(n);
    this.flv = new Uint8Array(n); this.fty = new Uint8Array(n);                       // fluido: nivel 0..8 y tipo 1 agua, 2 lava
    this.surf = new Int16Array(W); this.reg = new Uint8Array(W); this.deposits = [null]; this.flora = []; this.pois = []; this.structs = []; this.vents = [];
    this.cw = Math.ceil(W / CS); this.ch = Math.ceil(H / CS);
    this.rev = new Uint32Array(this.cw * this.ch).fill(1); this.mod = new Uint8Array(this.cw * this.ch);   // rev: invalidación de render; mod: chunk que hay que guardar
    this.active = new Set();
  }
  i(x, y) { return y * W + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  solid(x, y) { return !this.in(x, y) || this.mat[y * W + x] > 0; }
  seen(x, y) { return this.in(x, y) && (this.flag[y * W + x] & SEEN) > 0; }
  depth(x, y) { return y - this.surf[Math.max(0, Math.min(W - 1, x | 0))]; }
  touch(x, y, save = true) {                                                          // un cambio afecta también a los vecinos por el autotile
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (this.in(a, b)) this.rev[((b / CS) | 0) * this.cw + ((a / CS) | 0)]++; }
    if (save) this.mod[((y / CS) | 0) * this.cw + ((x / CS) | 0)] = 1;
  }
  wake(x, y) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1]]) if (this.in(x + a, y + b) && this.flv[(y + b) * W + x + a]) this.active.add((y + b) * W + x + a); }
  dig(x, y) { const i = y * W + x; this.mat[i] = 0; this.ore[i] = 0; this.amt[i] = 0; this.flag[i] |= DUG | SEEN | (y > this.surf[x] ? WALL : 0); this.touch(x, y); this.wake(x, y); }
  fill(x, y, m) { const i = y * W + x; this.mat[i] = m; this.ore[i] = 0; this.flv[i] = 0; this.flag[i] = (this.flag[i] & ~DUG) | SEEN; this.touch(x, y); this.wake(x, y); }
  bedrock(x, y) { return x < 2 || x >= W - 2 || y >= H - 3; }
  hard(x, y) { return this.bedrock(x, y) ? 99 : MATS[this.mat[y * W + x]].h || 0; }
  reveal(cx, cy, r, f) { let n = 0; const r2 = r * r; for (let y = Math.max(0, cy - r | 0); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x <= Math.min(W - 1, cx + r); x++) { const i = y * W + x; if (!(this.flag[i] & SEEN) && (x - cx) ** 2 + (y - cy) ** 2 <= r2 && (!f || f(i))) { this.flag[i] |= SEEN; n++; if (this.ore[i]) { this.rev[((y / CS) | 0) * this.cw + ((x / CS) | 0)]++; const d = this.deposits[this.dep[i]]; if (d) d.seen = true; } } } return n; }
  /** Autómata de fluidos: cae, se reparte a los lados y duerme al estabilizarse. */
  stepFluids(budget = 1600) {
    if (!this.active.size) return; const cur = this.active; this.active = new Set(); const { mat, flv, fty } = this; let n = 0;
    for (const i of cur) {
      if (n++ > budget) { this.active.add(i); continue; }
      let l = flv[i]; if (!l) continue; const x = i % W, y = (i / W) | 0, t = fty[i]; if (y >= H - 1 || x < 1 || x >= W - 1) continue;
      const lento = t === 2 && (n + x) % 4; if (lento) { this.active.add(i); continue; }
      const react = j => { if (flv[j] && fty[j] !== t) { mat[j] = 4; flv[j] = 0; flv[i] = Math.max(0, flv[i] - 2); this.touch(x, y); this.touch(j % W, (j / W) | 0); return true; } return false; };
      const b = i + W; let ch = false;
      if (!mat[b] && !react(b)) { const mv = Math.min(l, 8 - flv[b]); if (mv > 0) { flv[b] += mv; fty[b] = t; l -= mv; flv[i] = l; ch = true; this.active.add(b); this.mark(b); } }
      if (l > 0 && (mat[b] || flv[b] >= 8)) for (const j of (x + n) & 1 ? [i - 1, i + 1] : [i + 1, i - 1]) { if (mat[j] || react(j)) continue; const df = flv[i] - flv[j]; if (df > 1) { const mv = df >> 1; flv[j] += mv; fty[j] = t; flv[i] -= mv; ch = true; this.active.add(j); this.mark(j); } }
      if (ch) { this.active.add(i); this.mark(i); if (y > 0 && flv[i - W]) this.active.add(i - W); if (flv[i - 1]) this.active.add(i - 1); if (flv[i + 1]) this.active.add(i + 1); }
    }
  }
  mark(i) { this.mod[((((i / W) | 0) / CS) | 0) * this.cw + (((i % W) / CS) | 0)] = 1; }
}
