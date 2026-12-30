// Generación procedural determinista: fBM + domain warping, cuevas ridged, autómata celular, depósitos por celda, bolsas de fluido y ruinas.
import { W, H, CS } from '../data/world.js';
import { OREK } from '../data/items.js';
import { Simplex, hash2, rng } from './noise.js';
import { World, WALL } from './world.js';
export const OX = Object.fromEntries(OREK.map((k, i) => [k, i]));
const EDGES = [250, 540, 1010, 1300], NAMES = ['petrificado', 'cristalino', 'llanura', 'montana', 'volcanica'];
// ore: [profundidad mín, máx, peso, tamaño, forma, {región: [mín, máx, peso]}]
const TABLE = {
  carbon: [5, 130, 1.3, 6, 'capa', {}], hierro: [5, 210, 1.5, 6, 'veta', { montana: [2, 260, 4.5] }], cobre: [5, 210, 1.3, 6, 'veta', { volcanica: [4, 200, 1.8] }],
  arcilla: [2, 26, .9, 5, 'bolsa', { montana: [2, 20, .3] }], caliza: [10, 95, .8, 6, 'capa', { petrificado: [4, 120, 1.4] }], azufre: [55, 262, .5, 4, 'bolsa', { volcanica: [4, 260, 3.4], petrificado: [30, 200, .7] }],
  fosil: [999, 999, 0, 6, 'capa', { petrificado: [5, 150, 4] }], cristal: [95, 262, .55, 4, 'geoda', { cristalino: [3, 200, 3] }], niquel: [70, 270, .7, 5, 'veta', { montana: [12, 280, 2] }],
  titanio: [110, 300, .8, 5, 'veta', { montana: [40, 300, 1.8] }], litio: [95, 200, .9, 4, 'bolsa', { cristalino: [40, 220, 1.6] }], cobalto: [110, 290, .8, 5, 'bolsa', {}],
  tungsteno: [185, 330, .9, 5, 'veta', { volcanica: [55, 330, 1.8] }], uranio: [190, 330, .6, 4, 'bolsa', {}], heliolita: [264, 330, 3, 4, 'geoda', {}],
};
const FORM = { veta: 'Veta irregular', capa: 'Manto estratificado', bolsa: 'Bolsa mineral', geoda: 'Geoda' };

export function* generate(seed) {
  const w = new World(seed), s = new Simplex(seed), s2 = new Simplex(seed ^ 0x5bd1e995), { mat, ore, amt, dep, flag, surf, reg } = w;
  // 1. Relieve y regiones
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let x = 0; x < W; x++) {
    const xw = x + s.n(x / 60, 7) * 14; let r = 0; while (r < 4 && xw > EDGES[r]) r++; reg[x] = r;
    const mo = sm(985, 1060, x) * (1 - sm(1275, 1330, x)), vo = sm(1290, 1360, x), de = sm(230, 280, x) * (1 - sm(520, 570, x)), pe = 1 - sm(230, 270, x), ll = Math.max(0, 1 - mo - vo - de - pe);
    const f = s.fbm(x / 90, 1.5, 4), rid = 1 - Math.abs(s.fbm(x / 55, 9.2, 3));
    let h = 92 + ll * f * 5 + pe * (f * 9 - 2) + de * (Math.sin(x / 11 + f * 5) * 2.6 + f * 8) + mo * (-rid * 60 + 18 + f * 8) + vo * (f * 14 - 6);
    if (x > 1420 && x < 1500) { const c = Math.abs(x - 1460); h -= Math.max(0, 40 - c) * .95; if (c < 9) h += (9 - c) * 2.2; }        // cono volcánico
    const c = Math.abs(x - 800); if (c < 34) h = h * sm(14, 34, c) + 92 * (1 - sm(14, 34, c));                                       // explanada inicial
    surf[x] = Math.round(h);
  }
  yield .08;
  // 2. Estratos y cuevas
  for (let x = 0; x < W; x++) {
    const r = NAMES[reg[x]], b1 = 26 + s.n(x / 40, 3) * 7, b2 = 95 + s.fbm(x / 70, 5, 2) * 16, b3 = 180 + s.fbm(x / 80, 6, 2) * 18, b4 = 262 + s.fbm(x / 60, 8, 2) * 14;
    for (let y = surf[x]; y < H; y++) {
      const d = y - surf[x], i = y * W + x, dw = d + s2.n(x / 17, y / 13) * 4;
      let m = dw < (r === 'montana' ? 5 : r === 'cristalino' ? 36 : r === 'volcanica' ? 9 : b1) ? 1 : dw < b2 ? 2 : dw < b3 ? 3 : dw < b4 ? 4 : 6;
      if (m === 1 && r === 'cristalino') m = 5; if (r === 'volcanica' && m === 2) m = 4; if (r === 'petrificado' && m === 1 && s2.n(x / 14, y / 9) > .45) m = 5;
      if (d > 0) flag[i] = WALL;
      if (d > 15 && y < H - 4 && x > 3 && x < W - 4) {
        const wx = x + s.n(x / 30, y / 30) * 9, wy = y + s.n(x / 30 + 50, y / 30) * 7, open = Math.min(1, (d - 15) / 30);
        const tun = Math.abs(s2.fbm(wx / 52, wy / 26, 2)), cav = s.fbm(wx / (m === 3 ? 44 : 34), wy / (m === 3 ? 26 : 18) + 40, 3);
        if (tun < (m === 3 ? .075 : .042) * open || cav > (m === 3 ? .34 : m === 6 ? .42 : m === 4 ? .5 : .53)) m = 0;
      }
      mat[i] = m;
    }
    if (x % 200 === 0) yield .08 + .5 * x / W;
  }
  // 3. Autómata celular: elimina motas y suaviza paredes
  const copy = mat.slice();
  for (let y = 60; y < H - 4; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x; if (y - surf[x] < 12) continue; let n = 0; for (const o of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (copy[i + o]) n++;
    if (copy[i] && n <= 3) mat[i] = 0; else if (!copy[i] && n >= 6) mat[i] = copy[i - 1] || copy[i + 1] || copy[i - W] || copy[i + W] || 2;
  }
  yield .66;
  // 4. Depósitos: una celda de hash espacial, un candidato
  const CWD = 26, CHT = 17, put = (o, cx, cy, size, form, rnd, over = {}) => {
    const d = Math.max(0, cy - surf[Math.max(0, Math.min(W - 1, cx | 0))]), id = w.deposits.length, ang = (rnd() - .5) * 1.6, ca = Math.cos(ang), sa = Math.sin(ang), k = OX[o];
    const D = { id, o, x: Math.round(cx), y: Math.round(cy), form: FORM[form], pur: +(.65 + rnd() * .7 + d / 420).toFixed(2), con: +(rnd() * .5 + (o === 'uranio' || o === 'azufre' ? .4 : 0)).toFixed(2), vol: 0, max: 0, tiles: 0, seen: false, hard: 0, ...over };
    const per = (90 + d * 1.1) * (.7 + rnd() * .7) * (over.rich || 1), R = size * 2.4 | 0; let near = 1e9;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const X = D.x + x, Y = D.y + y; if (X < 3 || X >= W - 3 || Y < 1 || Y >= H - 4) continue; const i = Y * W + X; if (!mat[i] || ore[i]) continue;
      const nz = s2.n(X / 6 + id, Y / 6) * .42; let q;
      if (form === 'veta') { const u = x * ca + y * sa, v = -x * sa + y * ca; q = Math.hypot(u / (size * 2.1), (v + Math.sin(u / 4) * 1.4) / (size * .55)) + nz; }
      else if (form === 'capa') q = Math.hypot(x / (size * 2), (y - s.n(X / 12, id) * 2) / (size * .55)) + nz * .8;
      else if (form === 'geoda') { const g = Math.hypot(x, y * 1.2) / size; q = g < .5 ? (over.solid ? 0 : 9) : g + nz * .6; if (g < .5 && !over.solid && Y - surf[X] > 12) mat[i] = 0; }
      else q = Math.hypot(x, y * 1.15) / size + nz;
      if (q > 1) continue; ore[i] = k; amt[i] = Math.min(65000, Math.max(20, per * (1.35 - q * .7) | 0)); dep[i] = id; D.vol += amt[i]; D.tiles++; near = Math.min(near, Y);
    }
    if (D.tiles < 4) { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = D.x + x, Y = D.y + y; if (w.in(X, Y) && dep[Y * W + X] === id && id) { ore[Y * W + X] = 0; dep[Y * W + X] = 0; } } return null; }
    D.max = D.vol; w.deposits.push(D); return D;
  };
  const r0 = rng(seed + 99);                                             // yacimientos iniciales garantizados
  put('hierro', 823, surf[823] + 5, 5, 'veta', r0, { pur: 1.1 }); put('cobre', 776, surf[776] + 5, 5, 'veta', r0, { pur: 1.05 }); put('carbon', 850, surf[850] + 5, 6, 'capa', r0, { pur: 1.1 });
  put('arcilla', 757, surf[757] + 3, 4, 'bolsa', r0); put('caliza', 881, surf[881] + 9, 5, 'capa', r0); put('hierro', 735, surf[735] + 12, 6, 'veta', r0); put('cobre', 905, surf[905] + 13, 6, 'veta', r0); put('azufre', 838, surf[838] + 48, 5, 'bolsa', r0, { rich: 1.6 });
  for (let cy = 0; cy < H / CHT; cy++) for (let cx = 0; cx < W / CWD; cx++) {
    const rnd = rng((hash2(cx, cy, seed) * 4294967296) >>> 0); if (rnd() > .57) continue;
    const x = (cx + .2 + rnd() * .6) * CWD, y = (cy + .2 + rnd() * .6) * CHT; if (x < 8 || x > W - 8 || Math.abs(x - 800) < 75 && y - surf[x | 0] < 20) continue;
    const d = y - surf[x | 0], r = NAMES[reg[x | 0]]; if (d < 1) continue; let tot = 0; const c = [];
    for (const k in TABLE) { const T = TABLE[k], q = T[5][r] || T; if (d >= q[0] && d <= q[1]) { tot += q[2]; c.push([k, q[2]]); } }
    if (!tot) continue; let p = rnd() * tot, k = c[0][0]; for (const [a, b] of c) if ((p -= b) <= 0) { k = a; break; }
    put(k, x, y, TABLE[k][3] * (.75 + rnd() * .7) * (1 + d / 600), TABLE[k][4], rnd);
  }
  yield .8;
  // 5. Bolsas de agua y lava: inundan por debajo de una cota
  const pool = (sx, sy, t, max) => {
    const st = [sy * W + sx], seen = new Set(st), out = []; while (st.length) { const i = st.pop(); if (mat[i] || w.flv[i]) continue; out.push(i); if (out.length > max) return; const x = i % W, y = (i / W) | 0; if (x < 3 || x > W - 4 || y > H - 4) return; for (const j of [i - 1, i + 1, i + W, ...(y > sy ? [i - W] : [])]) if (!seen.has(j)) { seen.add(j); st.push(j); } }
    for (const i of out) { w.flv[i] = 8; w.fty[i] = t; }
  };
  const rp = rng(seed + 7);
  for (let n = 0; n < 2600; n++) {
    const x = 5 + (rp() * (W - 10)) | 0, y = (surf[x] + 18 + rp() * (H - surf[x] - 24)) | 0; if (y >= H - 5 || mat[y * W + x]) continue; const d = y - surf[x], vol = NAMES[reg[x]] === 'volcanica';
    const t = d > 215 || vol && d > 40 ? 2 : 1; if (t === 1 && d < 80 && rp() < .6) continue; pool(x, y, t, t === 1 ? 420 : 260);
  }
  for (const [cx, hw, dp] of [[712, 13, 7], [968, 15, 8], [420, 10, 6], [130, 15, 8], [1345, 12, 6]]) {                            // lagos de superficie
    const top = Math.max(...Array.from({ length: hw * 2 + 3 }, (_, i) => surf[cx - hw - 1 + i])); const t = cx === 1345 ? 2 : 1;
    for (let x = cx - hw - 1; x <= cx + hw + 1; x++) { for (let y = Math.min(surf[x], top); y < top; y++) mat[y * W + x] = 0; const e = Math.abs(x - cx) / hw, h = e > 1 ? 0 : Math.max(1, Math.round(dp * Math.sqrt(1 - e * e))); for (let y = top; y < top + h; y++) { const i = y * W + x; mat[i] = 0; ore[i] = 0; if (y > top) { w.flv[i] = 8; w.fty[i] = t; } } surf[x] = Math.max(surf[x], top + h); for (let y = surf[x]; y < surf[x] + 4; y++) mat[y * W + x] ||= t === 2 ? 4 : 1; }
    if (t === 1) for (let x = cx - hw - 8; x <= cx + hw + 8; x++) for (let y = surf[x]; y < surf[x] + 4; y++) { const i = y * W + x; if (mat[i]) { mat[i] = 5; ore[i] = 0; } }  // orillas de arena: el primer vidrio sale de aquí
  }
  for (let y = 0; y < 26; y++) for (let x = 1454; x <= 1466; x++) { const Y = surf[1460] - 4 + y, i = Y * W + x; if (Math.abs(x - 1460) < 4 - (y > 20 ? 2 : 0) && Y >= surf[x]) { mat[i] = 0; ore[i] = 0; if (y > 6) { w.flv[i] = 8; w.fty[i] = 2; } } }
  yield .88;
  // 6. Ruinas, archivos, tecnología perdida y anomalías
  const rs = rng(seed + 31), room = (x, y, rw, rh) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) { const k = (y + j) * W + x + i; mat[k] = 0; ore[k] = 0; w.flv[k] = 0; } for (let i = -1; i <= rw; i++) { const k = (y + rh) * W + x + i; if (!mat[k]) mat[k] = 2; w.flv[k] = 0; if (!mat[k + W]) mat[k + W] = 2; } };
  const S = (t, x, y, c = 0, f = false) => w.structs.push({ t, x, y, c, f }), P = (t, x, y, x2 = {}) => w.pois.push({ id: w.pois.length, t, x, y, ...x2 });
  let doc = 0; const cols = [840, 700, 620, 1090, 1180, 930, 470, 330, 180, 90, 1390, 1530];
  cols.forEach((bx, n) => {
    const deep = [30, 44, 62, 38, 85, 118, 52, 90, 40, 96, 58, 100][n], x = bx + (rs() * 12 | 0), y = surf[x] + deep, kind = n % 4; room(x, y, 24, 9);
    const g = y + 9; if (kind === 0) { S('generador', x + 2, g - 3); S('taladro', x + 7, g - 4); S('trituradora', x + 12, g - 3); S('cofre', x + 17, g - 2, 60); } else if (kind === 1) { S('fundicion', x + 2, g - 3); S('fundicion', x + 7, g - 3); S('almacen', x + 13, g - 3, 50); } else if (kind === 2) { S('caldera', x + 1, g - 3); S('turbina', x + 6, g - 3); S('subestacion', x + 13, g - 3); } else { S('laboratorio', x + 2, g - 3); S('radar', x + 7, g - 4); S('perforadora', x + 13, g - 5); }
    S('foco', x + 20, g - 1, 40); P('archivo', x + 21, g - 1, { doc: doc++ % 8 }); if (n % 2) P('tecnologia', x + 22, g - 1); w.ruins = (w.ruins || []).concat([{ x: x + 12, y: y + 4 }]);
  });
  for (const [cx, dp] of [[815, 150], [1240, 175], [395, 160], [120, 190], [1480, 200], [650, 285], [1000, 295], [1350, 290], [300, 290]]) {
    const x = cx + (rs() * 30 | 0), y = Math.min(H - 14, surf[Math.min(W - 1, x)] + dp); for (let j = -5; j <= 4; j++) for (let i = -8; i <= 8; i++) if (Math.hypot(i / 8, j / 5) < 1) { const k = (y + j) * W + x + i; mat[k] = 0; ore[k] = 0; w.flv[k] = 0; }
    for (let i = -8; i <= 8; i++) { const k = (y + 4) * W + x + i; mat[k] ||= 4; w.flv[k] = 0; } P('monolito', x, y + 3); put('anomalo', x + 11, y, 3, 'geoda', rs, { solid: true, rich: .12, pur: 1 });
  }
  // 7. Flora y fumarolas
  let last = -9; for (let x = 6; x < W - 6; x++) {
    const r = NAMES[reg[x]], y = surf[x]; if (!mat[y * W + x] || w.flv[(y - 1) * W + x] || mat[(y - 1) * W + x]) continue; const q = hash2(x, 1, seed), near = Math.abs(x - 800) < 13; if (near) continue;
    const den = { llanura: .15, petrificado: .13, montana: .07, cristalino: .02, volcanica: 0 }[r];
    if (q < den && x - last > 2) { w.flora.push({ x, y, k: r === 'petrificado' || r === 'cristalino' ? 'petrified' : 'tree', v: (q * 1e4 | 0) % 3 }); last = x; }
    else if (r === 'volcanica' && q < .03 && x - last > 5) { w.flora.push({ x, y, k: 'vent', v: 0 }); w.vents.push(x); last = x; }
    else if (q < .5) w.flora.push({ x, y, k: r === 'volcanica' ? 'ceniza' : r === 'cristalino' || r === 'montana' && q < .3 || r === 'petrificado' ? 'seca' : 'hierba', v: (q * 1e4 | 0) % 3 });
  }
  w.flora.forEach((f, i) => f.id = i); yield 1; return w;
}
export function regionAt(w, x, y) {
  x = Math.max(0, Math.min(W - 1, x | 0)); y |= 0; const d = y - w.surf[x], m = w.in(x, y) ? w.mat[y * W + x] : 0;
  if (w.ruins) for (const r of w.ruins) if (Math.abs(r.x - x) < 15 && Math.abs(r.y - y) < 8) return 7;
  if (d > 262) return 6; if (d > 92 && d <= 182) return 5; return w.reg[x];
}
export const stratumAt = d => d < 4 ? 0 : d < 26 ? 1 : d < 95 ? 2 : d < 180 ? 3 : 4;
export function ambient(w, x, y) { x = Math.max(0, Math.min(W - 1, x | 0)); const r = w.reg[x], d = Math.max(0, y - w.surf[x]), base = [15, 33, 17, 4, 36][r]; return base * (d > 20 ? .7 : 1) + d * (r === 4 ? .5 : .31); }
