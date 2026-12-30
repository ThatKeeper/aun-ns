// Cintas: cada casilla guarda sus objetos en arrays tipados. Se recorren de aguas abajo a aguas arriba (orden topológico cacheado),
// así la saturación se propaga sin colisiones físicas. Las cintas vacías no cuestan.
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
export const TIERS = [{ sp: 26, gap: 128, cap: 2, n: 'basica' }, { sp: 48, gap: 128, cap: 2, n: 'rapida' }, { sp: 64, gap: 64, cap: 4, n: 'pesada' }];
export class Belts {
  constructor(g) { this.g = g; this.dirty = true; this.list = []; this.order = []; this.moved = 0; }
  static init(b) { b.n = 0; b.it = new Uint8Array(4); b.ps = new Uint16Array(4); }                        // ps[0] es el objeto más avanzado (0..256)
  rebuild() {
    const g = this.g; this.dirty = false; const L = this.list = g.list.filter(b => b.d.kind === 'belt' || b.d.kind === 'under');
    for (const b of L) { b.nx = null; b.feed = []; b.mk = 0; b.tier = b.d.tier || 0; }
    const under = L.filter(b => b.d.kind === 'under');
    for (const b of under) b.pair = null;
    for (const b of under) if (!b.exit) for (let k = 1; k <= b.d.range; k++) { const o = g.at(b.x + DX[b.r] * k, b.y + DY[b.r] * k); if (o && o.d.kind === 'under' && o.r === b.r) { if (o.exit && !o.pair) { b.pair = o; o.pair = b; } break; } }
    for (const b of L) {
      const o = b.d.kind === 'under' && !b.exit ? b.pair : g.at(b.x + DX[b.r], b.y + DY[b.r]); b.nx = o || null;
      if (o && (o.d.kind === 'belt' || o.d.kind === 'under')) { if (o.r === ((b.r + 2) & 3) && !(b.pair === o) || o.d.kind === 'under' && o.exit && b.pair !== o) b.nx = null; else o.feed.push(b); }
    }
    for (const b of L) { const back = b.feed.find(f => f.r === b.r); const side = b.feed.filter(f => f.r !== b.r); b.inr = !back && side.length === 1 && !b.exit && !this.pushed(b) ? side[0].r : b.r; }
    this.order.length = 0; const visit = r => { const st = [r]; while (st.length) { const b = st[st.length - 1]; if (b.mk === 0) { b.mk = 1; const n = b.nx; if (n && n.mk === 0 && n.it) { st.push(n); continue; } } st.pop(); if (b.mk !== 2) { b.mk = 2; this.order.push(b); } } };
    for (const b of L) if (!b.mk) visit(b);
  }
  pushed(b) { const o = this.g.at(b.x - DX[b.r], b.y - DY[b.r]); return o && !o.it && o.d.out; }
  /** Inserta en posición p si hay hueco. */
  insert(b, item, p) {
    const T = TIERS[b.tier], n = b.n; if (n >= T.cap) return false; let k = 0; while (k < n && b.ps[k] >= p) k++;
    if (k > 0 && b.ps[k - 1] - p < T.gap || k < n && p - b.ps[k] < T.gap) return false;
    for (let j = n; j > k; j--) { b.ps[j] = b.ps[j - 1]; b.it[j] = b.it[j - 1]; } b.ps[k] = p; b.it[k] = item; b.n++; return true;
  }
  accept(b, item, fromR, p = 0) { if (fromR !== b.r && fromR !== b.inr) return this.insert(b, item, 128); return this.insert(b, item, Math.min(60, p)) || p > 0 && this.insert(b, item, 0); }
  step() {
    if (this.dirty) this.rebuild(); const g = this.g;
    for (const b of this.order) {
      const n = b.n; if (!n) continue; const T = TIERS[b.tier], ps = b.ps; let lim = 256;
      for (let k = 0; k < b.n; k++) {
        const p = Math.min(ps[k] + T.sp, lim); 
        if (k === 0 && p >= 256) {
          const o = b.nx; let ok = false; if (o) ok = o.it ? this.accept(o, b.it[0], b.r, ps[0] + T.sp - 256) : g.offer(o, b.it[0], b.r, b);
          if (ok) { this.moved++; for (let j = 1; j < b.n; j++) { ps[j - 1] = ps[j]; b.it[j - 1] = b.it[j]; } b.n--; k--; lim = 256; b.stuck = 0; continue; }
          ps[0] = 256; b.stuck = Math.min(200, (b.stuck || 0) + 1);
        } else ps[k] = Math.max(ps[k], p);
        lim = ps[k] - T.gap;
      }
    }
  }
}
