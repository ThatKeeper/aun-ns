// Guardado: semilla + chunks modificados comprimidos por RLE + edificios completos. Versionado con migraciones y copia de respaldo.
import { W, H, CS } from '../data/world.js';
import { BUILDINGS } from '../data/buildings.js';
import { ITEMS } from '../data/items.js';
import { TECHS } from '../data/tech.js';
import { Game } from './game.js';
import { generate } from './gen.js';
import { Belts } from './belts.js';
import { SEEN } from './world.js';
export const VERSION = 2;
const KEEP = ['id', 'st', 't', 'x', 'y', 'r', 'f', 'c', 'T', 'inv', 'out', 'fi', 'fo', 'fuel', 'fb', 'rec', 'cur', 'pr', 'prio', 'on', 'ch', 'chInv', 'name', 'e', 'fl', 'pa', 'pf', 'lock', 'closed', 'line', 'backup', 'buf', 'from', 'wg', 'cn', 'item', 'lim', 'only', 'pick', 'hold', 'src', 'op', 'val', 'cho', 'lop', 'ca', 'cb', 'sec', 'mem', 'tm', 'dest', 'rcv', 'veh', 'adv', 'rod', 'ruin', 'drain', 'umbral', 'exit', 'rr2', 'done', 'fix', 'made', 'cd', 'sent', 'passed', 'ac', 'sat', 'util', 'wt', 'cdv', 'nn', 'rr', 'alt', 'stuck', 'ti', 'xf', 'load', 'av', 'v'];
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, un64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function rleS(a) { const o = []; for (let i = 0; i < a.length;) { const v = a[i]; let n = 1; while (n < 32000 && i + n < a.length && a[i + n] === v) n++; if (n < 128) o.push(n, v); else o.push(128 | (n >> 8), n & 255, v); i += n; } return Uint8Array.from(o); }
function unrle(u, len) { const a = new Uint8Array(len); let p = 0; for (let i = 0; i < u.length;) { let n = u[i++]; if (n & 128) n = (n & 127) << 8 | u[i++]; const v = u[i++]; a.fill(v, p, p + n); p += n; } if (p !== len) throw new Error('Datos de terreno incompletos'); return a; }
export function serialize(g, meta = {}) {
  const w = g.world, ch = {}; g.fluids.writeback();
  for (let c = 0; c < w.mod.length; c++) if (w.mod[c]) { const X = c % w.cw * CS, Y = (c / w.cw | 0) * CS, P = new Uint8Array(CS * CS * 6); let k = 0; for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++, k++) { if (Y + y >= H) continue; const i = (Y + y) * W + X + x, n = CS * CS; P[k] = w.mat[i]; P[n + k] = w.ore[i]; P[2 * n + k] = w.amt[i] & 255; P[3 * n + k] = w.amt[i] >> 8; P[4 * n + k] = w.flv[i] | w.fty[i] << 4; P[5 * n + k] = w.flag[i] & 3; } ch[c] = b64(rleS(P)); }
  const seen = new Uint8Array(W * H); for (let i = 0; i < seen.length; i++) seen[i] = w.flag[i] & SEEN ? 1 : 0; const E = g.eco, P = g.player;
  const list = g.list.map(b => { const o = {}; for (const k of KEEP) { const v = b[k]; if (v === undefined || v === null || v === false && k !== 'on' && k !== 'closed' && k !== 'exit') continue; if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue; o[k] = typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v; } if (b.it) o.q = [b.n, [...b.it], [...b.ps]]; if (b.net?.trip > 0 && b.d.kind === 'pole') o.tr = b.net.trip; return o; });
  return { v: VERSION, meta: { name: 'Partida', ...meta, seed: g.seed, time: Math.round(g.time), stage: g.stageN, n: g.list.length, at: Date.now() }, seed: g.seed, rs: g.rs, tick: g.tick, sec: g.sec, nid: g.nid, free: g.free, ch, seen: b64(rleS(seen)), expl: b64(rleS(g.expl)), dep: w.deposits.map(d => d ? d.vol * 2 + (d.seen ? 1 : 0) : 0), act: [...w.active].slice(0, 4000), list,
    tech: { done: [...g.tech.done], prog: g.tech.prog, queue: g.tech.queue }, eco: { credits: E.credits, rep: E.rep, price: E.price, offers: E.offers, active: E.active, done: E.done, staff: E.staff, orders: E.orders, nid: E.nid, earned: E.earned }, pl: { x: P.x, y: P.y, face: P.face, bag: P.bag, hp: P.hp, jet: P.jet, queue: P.queue, rover: P.rover },
    heat: sparse(g.env.heat), pol: sparse(g.env.pol), misc: { stress: g.stress, storm: g.storm, res: g.res, tot: g.tot, flow: g.flow, hist: g.hist, zones: g.zones, zid: g.zid, bps: g.bps, markers: g.markers, ghosts: g.ghosts, regions: [...g.regions], strata: [...g.strata], stageN: g.stageN, gdone: g.gdone || [], poiSeen: [...g.poiSeen], poiUsed: [...g.poiUsed], cut: [...g.cut], alerts: g.alerts.slice(-120), aid: g.aid, sig: g.sig, sigName: g.sigName, pend: g.stab.pend.map(({ a, b, y, t, len, max }) => ({ a, b, y, t, len, max })), ents: g.ents } };
}
const sparse = f => { const o = []; for (let i = 0; i < f.length; i++) if (f[i] > .05) o.push(i, Math.round(f[i] * 100) / 100); return o; };
/** Migraciones encadenadas: cada una lleva la versión n a la n + 1. */
export const MIGRATE = { 1: s => { s.misc ??= {}; s.misc.sigName ??= {}; s.misc.markers ??= []; for (const b of s.list) if (b.recipe !== undefined) { b.rec = b.recipe; delete b.recipe; } return { ...s, v: 2 }; } };
export function* deserialize(s) {
  if (!s || typeof s !== 'object' || !s.v || !s.list) throw new Error('El archivo no es una partida de Estrato.'); if (s.v > VERSION) throw new Error('La partida es de una versión más nueva del juego.'); while (s.v < VERSION) s = MIGRATE[s.v](s);
  const it = generate(s.seed); let r; while (!(r = it.next()).done) yield r.value * .9; const w = r.value, warn = [];
  for (const c in s.ch) { let P; try { P = unrle(un64(s.ch[c]), CS * CS * 6); } catch { warn.push('chunk ' + c); continue; } const X = c % w.cw * CS, Y = (c / w.cw | 0) * CS, n = CS * CS; let k = 0; for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++, k++) { if (Y + y >= H) continue; const i = (Y + y) * W + X + x; w.mat[i] = P[k]; w.ore[i] = P[n + k]; w.amt[i] = P[2 * n + k] | P[3 * n + k] << 8; w.flv[i] = P[4 * n + k] & 15; w.fty[i] = P[4 * n + k] >> 4; w.flag[i] = P[5 * n + k]; } w.mod[c] = 1; }
  try { const seen = unrle(un64(s.seen), W * H); for (let i = 0; i < seen.length; i++) if (seen[i]) w.flag[i] |= SEEN; } catch { warn.push('exploración'); } s.dep?.forEach((v, i) => { const d = w.deposits[i]; if (d) { d.vol = v >> 1; d.seen = !!(v & 1); } }); for (const i of s.act || []) w.active.add(i);
  const g = new Game(w); Object.assign(g, { rs: s.rs, tick: s.tick, time: s.tick / 20, sec: s.sec, free: !!s.free }); try { g.expl = unrle(un64(s.expl), g.expl.length); } catch { /* se vuelve a explorar */ }
  for (const o of s.list) { const d = BUILDINGS[o.t]; if (!d) { warn.push(o.t); continue; } g.nid = o.id; const b = g.spawn(o.t, o.x, o.y, o.r, o.f); const { q, tr, ...rest } = o; Object.assign(b, rest); for (const k of ['inv', 'fuel', 'rcv']) if (b[k]) for (const i in b[k]) if (!ITEMS[i]) delete b[k][i]; b.out ??= [{}, {}]; if (q && b.it) { Belts.init(b); b.n = q[0]; b.it.set(q[1]); b.ps.set(q[2]); } if (tr) b.onet = { trip: tr }; if (o.t === 'central') g.hq = b; }
  if (!g.hq) throw new Error('La partida no contiene la Central.'); g.nid = s.nid; g.derive();
  g.tech = { done: new Set(s.tech.done.filter(k => TECHS[k])), prog: s.tech.prog, queue: s.tech.queue.filter(k => TECHS[k]) }; g.techRev++; g.calcFx(); Object.assign(g.eco, s.eco); Object.assign(g.player, s.pl); for (const [f, a] of [[g.env.heat, s.heat], [g.env.pol, s.pol]]) for (let i = 0; i < a.length; i += 2) f[a[i]] = a[i + 1];
  const m = s.misc; for (const k of ['regions', 'strata', 'poiSeen', 'poiUsed', 'cut']) g[k] = new Set(m[k]); for (const k of ['stress', 'storm', 'res', 'tot', 'flow', 'hist', 'zones', 'zid', 'bps', 'markers', 'ghosts', 'stageN', 'gdone', 'alerts', 'aid', 'sig', 'sigName', 'ents']) if (m[k] !== undefined) g[k] = m[k]; g.stab.pend = m.pend || []; g.loadWarn = warn; return g;
}
export const drain = it => { let r; while (!(r = it.next()).done); return r.value; };
