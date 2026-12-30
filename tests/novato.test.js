// Atascos encontrados jugando como novato: cada uno tiene aquí su prueba.
import test from 'node:test'; import assert from 'node:assert/strict';
import { arena, run, put, inv } from './util.js';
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
