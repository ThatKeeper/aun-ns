import test from 'node:test'; import assert from 'node:assert/strict'; import { arena, put, run, serialize, deserialize, drain } from './util.js'; import * as DB from '../src/storage.js';
test('el Proyecto Núcleo termina la partida solo con 20 MW reales y a profundidad', () => {
  const g = arena(), w = g.world; let win = 0; g.on('win', () => win++); const alto = put(g, 'nucleo_taladro', 700, 85); run(g, 3); assert.match(alto.why, /180 m/); g.demolish = g.demolish.bind(g); g.unlink(alto);
  const y = 92 + 230; for (let x = 690; x < 800; x++) for (let j = y - 24; j <= y; j++) { const i = j * 1600 + x; w.mat[i] = j === y ? 6 : 0; w.flv[i] = 0; } const b = put(g, 'nucleo_taladro', 700, y - 7); g.stab.step = () => {}; run(g, 5); assert.equal(b.pr, 0); assert.match(b.why, /poste|10 MW/);
  put(g, 'subestacion', 708, y - g_h('subestacion')); for (let i = 0; i < 1; i++) { const n = put(g, 'bateria_r', 716, y - g_h('bateria_r')); Object.assign(n, { d: { ...n.d, cap: 1e9, io: 40000 }, e: 1e9 }); } for (const n of g.list) if (n.d.kind === 'pole') n.d = { ...n.d, cap: 1e6 }; g.power.dirty = true;
  run(g, 60); assert.ok(b.pr > .1, b.why); b.T = 20; g.env.heat.fill(0); for (let i = 0; i < 12 && !win; i++) { b.T = 20; run(g, 40); } assert.equal(win, 1); assert.ok(g.res.won > 400);
});
import { BUILDINGS } from '../src/data/buildings.js'; const g_h = t => BUILDINGS[t].h;
test('almacenamiento: rotación, daño detectado y recuperación del respaldo', async () => {
  await DB.open(); const g = arena(); run(g, 2); await DB.save('a', serialize(g, { name: 'Uno' })); run(g, 5); await DB.save('a', serialize(g, { name: 'Uno' })); const L = await DB.list(); assert.equal(L.length, 1); assert.equal(L[0].name, 'Uno'); const { data, back } = await DB.load('a'); assert.equal(back, false); const q = await DB.loadBack('a'); assert.ok(q.data.tick < data.tick); assert.equal(drain(deserialize(data)).tick, g.tick);
  const t = DB.pack({ v: 2 }); assert.throws(() => DB.unpack(t.slice(0, -2) + '9}'), /dañada/); assert.throws(() => DB.unpack('hola'), /no es una partida/); await DB.remove('a'); assert.equal((await DB.list()).length, 0);
});
