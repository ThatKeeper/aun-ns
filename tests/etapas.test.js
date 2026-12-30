// Las tres primeras etapas se completan pagando costes reales, con cinco terrenos distintos. Un hilo por semilla para no tardar.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const LIMITE = [15, 45, 300];                                                        // minutos de juego: techo para quien acarrea a mano sin automatizar nada
if (!isMainThread) { const { Robot } = await import('./robot.js'), R = new Robot(workerData); try { parentPort.postMessage({ t: [0, 1, 2].map(i => R.stage(i)), rep: R.report() }); } catch (e) { parentPort.postMessage({ err: e.message }); } }
else for (const seed of [7, 42, 2024, 99, 31337]) test(`etapas 1 a 3 con la semilla ${seed}`, { concurrency: true }, async () => {
  const r = await RUN[seed]; assert.ok(!r.err, r.err); console.log(`semilla ${seed}: ${r.t.map(v => v.toFixed(0)).join(' + ')} min (${r.rep})`); r.t.forEach((v, i) => assert.ok(v < LIMITE[i], `Etapa ${i + 1}: ${v.toFixed(0)} min`));
});
const RUN = {}; if (isMainThread) for (const seed of [7, 42, 2024, 99, 31337]) RUN[seed] = new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: seed }); w.on('message', ok); w.on('error', no); });
