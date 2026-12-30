import test from 'node:test'; import assert from 'node:assert/strict';
import { arena, run, put, line, ore, plant, inv } from './util.js';
test('cadena completa: veta, taladro, cinta, horno, prensa, cofre', () => {
  const g = arena(); ore(g, 699, 92, 8, 9, 'hierro'); const d = put(g, 'taladro', 700, 88); line(g, 703, 706, 91); const f = put(g, 'fundicion', 707, 89); line(g, 710, 712, 91); const p = put(g, 'prensa', 713, 89); p.rec = 'placa'; line(g, 716, 718, 91); const c = put(g, 'cofre', 719, 90); plant(g, 690, 92, 3); put(g, 'poste', 706, 89); put(g, 'poste', 699, 89); put(g, 'poste', 712, 89);
  run(g, 120); assert.equal(d.st, 2, d.why); assert.ok(inv(c, 'p_hierro') > 15, `placas: ${inv(c, 'p_hierro')} ${f.why} ${p.why}`); assert.equal(g.res.mined, g.tot.hierro);
});
test('conservación de materia: lo extraído está en algún sitio', () => {
  const g = arena(); ore(g, 699, 92, 8, 9, 'hierro'); put(g, 'taladro', 700, 88); line(g, 703, 710, 91); const c = put(g, 'cofre', 711, 90); plant(g, 690, 92); put(g, 'poste', 699, 89); run(g, 60);
  let n = inv(c, 'hierro'); for (const b of g.list) { n += b.out[0].hierro || 0; if (b.it) n += b.n; } assert.equal(n, g.res.mined);
});
test('taladro bloqueado cuando la salida no tiene hueco y se recupera', () => {
  const g = arena(); ore(g, 699, 92, 8, 9, 'cobre'); const d = put(g, 'taladro', 700, 88); plant(g, 690, 92); put(g, 'poste', 699, 89); run(g, 120); assert.equal(d.st, 3); const m = g.res.mined; run(g, 10); assert.equal(g.res.mined, m); line(g, 703, 705, 91); put(g, 'cofre', 706, 90); run(g, 25); assert.equal(d.st, 2); assert.ok(g.res.mined > m);
});
test('lavado con agua, desagüe obligatorio y reciclaje', () => {
  const g = arena(); for (let x = 660; x < 671; x++) for (let y = 92; y < 96; y++) { const i = y * 1600 + x; g.world.mat[i] = 0; g.world.flv[i] = 8; g.world.fty[i] = 1; }
  const b = put(g, 'bomba', 671, 90); for (let x = 673; x < 681; x++) put(g, 'tuberia', x, 91); const l = put(g, 'lavadora', 681, 89); l.inv.hierro_t = 6; plant(g, 690, 92); put(g, 'poste', 678, 89); put(g, 'poste', 687, 89);
  run(g, 20); assert.equal(b.st === 2 || b.st === 1, true, b.why); assert.ok(l.made >= 1, l.why); l.out = [{}, {}]; l.inv.hierro_t = 6; l.fo.agua_sucia = 40; run(g, 5); assert.equal(l.st, 3); assert.match(l.why, /desagüe/); put(g, 'tuberia', 684, 90); put(g, 'tanque', 687 - 2, 88); run(g, 6); assert.notEqual(l.st, 3, l.why);
});
test('vapor: caldera y turbina entregan potencia', () => {
  const g = arena(); for (let x = 660; x < 671; x++) for (let y = 92; y < 96; y++) { const i = y * 1600 + x; g.world.mat[i] = 0; g.world.flv[i] = 8; g.world.fty[i] = 1; }
  put(g, 'bomba', 671, 90); for (let x = 673; x < 677; x++) put(g, 'tuberia', x, 91); const c = put(g, 'caldera', 677, 89); c.fuel = { carbon: 1000 }; for (let x = 680; x < 683; x++) put(g, 'tuberia', x, 90); const t = put(g, 'turbina', 683, 89); plant(g, 690, 92); put(g, 'poste', 675, 89); put(g, 'subestacion', 687, 89); put(g, 'subestacion', 700, 89); for (let i = 0; i < 5; i++) { const a = put(g, 'fundicion', 710 + i * 3, 89); a.rec = 'acero'; a.inv = { l_hierro: 1000, coque: 1000 }; } 
  run(g, 25); assert.ok(t.av > 500 && t.load > .3, `av ${t.av} load ${t.load} ${t.why} caldera ${c.why}`);
});
test('receta automática no mezcla y la manual vacía el contenido', () => {
  const g = arena(), f = put(g, 'horno', 700, 89); f.fuel = { carbon: 100 }; assert.ok(g.machines.give(f, 'hierro', 4) === 4); assert.equal(g.machines.give(f, 'cobre', 1), 0); run(g, 30); assert.equal(f.out[0].l_hierro, 2); g.setRecipe(f, 'cu'); assert.equal(g.machines.give(f, 'hierro', 1), 0); assert.ok(g.machines.give(f, 'cobre', 2));
});
test('laboratorio consume kits y completa una tecnología que desbloquea edificios', () => {
  const g = arena(); g.free = false; g.calcFx(); g.research('cintas'); g.free = true; const l = put(g, 'laboratorio', 700, 89); l.inv.k1 = 6; plant(g, 690, 92); put(g, 'poste', 699, 89); run(g, 45); g.free = false; assert.ok(g.tech.done.has('cintas')); assert.ok(g.known('cinta')); assert.ok(!g.known('cinta_r'));
});
test('planta de aguas: devolver el agua limpia a la red de la bomba no bloquea ni ensucia la tubería de entrada', () => {
  const g = arena(); for (let x = 660; x < 671; x++) for (let y = 92; y < 96; y++) { const i = y * 1600 + x; g.world.mat[i] = 0; g.world.flv[i] = 8; g.world.fty[i] = 1; }
  put(g, 'bomba', 671, 90); for (let x = 673; x < 686; x++) put(g, 'tuberia', x, 91); const l = put(g, 'lavadora', 676, 89), t = put(g, 'tratamiento', 681, 89); t.rec = 'reciclar'; for (let x = 677; x < 683; x++) put(g, 'tuberia', x, 89); plant(g, 690, 92); put(g, 'poste', 675, 89); put(g, 'poste', 685, 89);
  for (let i = 0; i < 12; i++) { l.inv.hierro_t = 10; l.out = [{}, {}]; t.out = [{}, {}]; run(g, 20); } assert.ok(l.made >= 50, `lavadora ${l.made}: ${l.why}`); assert.ok(t.made >= 15, `depuradora ${t.made}: ${t.why}`);
});
