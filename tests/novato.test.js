// Atascos encontrados jugando como novato: cada uno tiene aquí su prueba.
import test from 'node:test'; import assert from 'node:assert/strict';
import { arena, run, put, inv, ore } from './util.js';
const lleno = (g, x, f) => { const h = put(g, 'horno', x, 89, 0, f); h.inv = { hierro: 60 }; h.fuel = { carbon: 40 }; return h; };
test('el horno entrega por el lado libre si el otro solo le trae material', () => {
  for (const f of [false, true]) { const g = arena(), h = lleno(g, 710, f), der = !f ? 1 : -1, ent = der > 0 ? 712 : 709, sal = der > 0 ? 709 : 712; const c = put(g, 'cofre', der > 0 ? 706 : 714, 90); put(g, 'cinta', ent, 91, der > 0 ? 2 : 0); put(g, 'cinta', sal, 91, der > 0 ? 2 : 0); if (der > 0) put(g, 'cinta', 708, 91, 2); else put(g, 'cinta', 713, 91, 0); run(g, 120); assert.ok(inv(c, 'l_hierro') >= 15, `volteado ${f}: ${inv(c, 'l_hierro')}, ${h.why}`); }
});
test('una máquina vecina que no quiere el producto no tapona la salida', () => { const g = arena(), h = lleno(g, 710); put(g, 'laboratorio', 712, 89); const c = put(g, 'cofre', 708, 90); run(g, 120); assert.ok(inv(c, 'l_hierro') >= 15, h.why); });
test('con las dos salidas útiles, el producto principal sigue saliendo solo por la suya', () => { const g = arena(); lleno(g, 710); const p = put(g, 'cofre', 712, 90), s = put(g, 'cofre', 708, 90); run(g, 120); assert.ok(inv(p, 'l_hierro') >= 15); assert.equal(inv(s, 'l_hierro'), 0); });
test('junto a la Central o a un cofre entrega sin cintas', () => { const g = arena(), h = lleno(g, 710); const c = put(g, 'cofre', 708, 90); put(g, 'cinta', 712, 91, 2); run(g, 120); assert.ok(inv(c, 'l_hierro') >= 15, h.why); });
test('el aviso de salida llena dice qué hacer', () => { const g = arena(), h = lleno(g, 710); h.out[0] = { l_hierro: 50 }; run(g, 1); assert.match(h.why, /cinta o un almacén a la derecha o a la izquierda/); const c = put(g, 'cofre', 712, 90); c.only = 'cobre'; h.out[0] = { l_hierro: 50 }; run(g, 1); assert.match(h.why, /a la derecha no admite más/); });
test('los edificios se ajustan al suelo', () => { const g = arena(); for (const dy of [-3, -1, 0, 1, 3]) assert.equal(g.settle('horno', 710, 89 + dy), 89, `desfase ${dy}`); assert.equal(g.settle('horno', 710, 80), 80); put(g, 'horno', 710, 89); assert.equal(g.settle('horno', 710, 89), 89, 'no trepa sobre lo ya construido'); });
test('la última cinta se gira hacia la máquina cuando choca con el suelo', () => {
  const g = arena(); put(g, 'cofre', 708, 90); assert.equal(g.beltEnd('cinta', 710, 91, 1), 2); assert.equal(g.beltEnd('cinta', 730, 91, 1), 1, 'sin máquina al lado no cambia'); assert.equal(g.beltEnd('cinta', 710, 90, 0), 0, 'con paso libre no cambia');
});
test('avisa de la escalera al saltar sin salida, y solo entonces', () => {
  const g = arena(), P = g.player, w = g.world; let n = 0; g.on('trapped', () => n++); const vive = s => { for (let i = 0; i < s * 20; i++) { g.step(); for (let k = 0; k < 3; k++) P.step(1 / 60); } }, salta = () => { for (let k = 0; k < 4; k++) { P.in.j = 1; vive(.2); P.in.j = 0; vive(1); } };
  P.x = 820.5; P.y = 92; vive(1); salta(); assert.equal(n, 0, 'en llano no avisa'); for (let y = 92; y < 96; y++) for (let x = 819; x < 822; x++) w.dig(x, y); vive(2); assert.ok(P.y > 95); salta(); assert.equal(n, 1);
});
test('la roca da dos piedras a mano', () => { const g = arena(), P = g.player; P.bag = {}; P.x = 820.5; P.y = 92; for (let i = 0; i < 100 && g.world.solid(821, 92); i++) P.dig(821, 92, .05); assert.equal(P.bag.piedra, 2); });
const pozo = (g, hondo) => { const P = g.player, w = g.world; for (let y = 92; y < 92 + hondo; y++) for (let x = 819; x < 822; x++) w.dig(x, y); P.x = 820.5; P.y = 92 + hondo; }, vive = (g, s) => { for (let i = 0; i < s * 20; i++) { g.step(); for (let k = 0; k < 3; k++) g.player.step(1 / 60); } };
test('el aviso de la escalera cuenta la madera que falta', () => {
  for (const have of [0, 30]) { const g = arena(), P = g.player; let e; g.free = false; g.hq.inv = {}; P.bag = have ? { madera: have } : {}; g.on('trapped', o => { e = o; }); pozo(g, 8); vive(g, 1); for (let k = 0; k < 4; k++) { P.in.j = 1; vive(g, .2); P.in.j = 0; vive(g, 1); } assert.deepEqual(e, { need: 8, have }); }
});
test('sin madera se sale picando los escalones que explica el aviso', () => {
  const g = arena(), P = g.player, w = g.world; g.free = false; P.bag = {}; pozo(g, 8); P.x = 821.5; vive(g, 1); let t = 0;
  for (let n = 0; n < 12 && P.y > 92.1; n++) { const X = Math.floor(P.x) + 1, Y = Math.round(P.y); for (const y of [Y - 2, Y - 3, Y - 4]) while (w.solid(X, y)) { const r = P.dig(X, y, .05); assert.equal(typeof r, 'number', `${r} en ${X},${y}`); t += .05; } P.in.r = 1; for (let i = 0; i < 60 && Math.floor(P.x) < X; i++) P.step(1 / 60); P.in.r = 0; for (let i = 0; i < 20; i++) P.step(1 / 60); }
  assert.ok(P.y < 92.1, `se queda en ${P.y}`); assert.ok(t < 45, `tarda ${t} s`);
});
test('avisa una vez de que queda poca madera y se rearma al reponerla', () => {
  const g = arena(), n = () => g.alerts.filter(a => a.kind === 'madera').length; g.free = false; g.player.bag = { madera: 20 }; g.hq.inv = { madera: 10 }; run(g, 2); assert.equal(n(), 0); g.player.bag = { madera: 5 }; g.hq.inv = {}; run(g, 100); assert.equal(n(), 1); assert.match(g.alerts.find(a => a.kind === 'madera').msg, /: 5$/); g.hq.inv = { madera: 40 }; run(g, 2); g.hq.inv = {}; run(g, 2); assert.equal(n(), 2);
});
test('una máquina con poste pero sin generador no se anuncia como falta de energía', () => {
  const g = arena(); put(g, 'poste', 712, 89); const l = put(g, 'taladro', 708, 88); ore(g, 706, 92, 7, 5, 'cobre'); run(g, 15); const K = g.alerts.map(a => a.kind); assert.ok(K.includes('suelta'), K.join()); assert.ok(!K.includes('deficit')); assert.match(l.why, /Sin conectar a un generador/); const A = g.alerts.find(a => a.kind === 'suelta'); assert.equal(A.n, 1, 'no se repite cada instante'); assert.match(A.fix, /^Construye un generador/);
  const h = arena(); put(h, 'generador', 700, 89); put(h, 'poste', 704, 89); put(h, 'poste', 712, 89); put(h, 'taladro', 708, 88); ore(h, 706, 92, 7, 5, 'cobre'); run(h, 15); const J = h.alerts.map(a => a.kind); assert.ok(J.includes('deficit'), 'un generador sin combustible sí es déficit'); assert.ok(!J.includes('suelta'));
});
test('al cambiar de etapa los encargos muestran ya sus propias cifras', () => { const g = arena(); g.goals = [20, 1, 10, 1, 1]; g.gdone = [1, 1, 1, 1, 1]; g.stepStage(); assert.equal(g.stageN, 1); assert.equal(g.goals.length, 7); assert.equal(g.goals[0], 0); });
