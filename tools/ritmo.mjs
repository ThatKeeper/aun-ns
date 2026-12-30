// Presupuesto de ritmo: qué hay que investigar y extraer para cumplir los encargos de cada etapa, calculado desde las tablas.
// Es una cota inferior: no cuenta caminar, diseñar ni construir la fábrica. Uso: npm run ritmo
import { RECIPES } from '../src/data/recipes.js'; import { TECHS, UNLOCKED_BY, RECIPE_BY } from '../src/data/tech.js'; import { BUILDINGS } from '../src/data/buildings.js'; import { ORE } from '../src/data/items.js'; import { STAGES } from '../src/data/stages.js';
const LABS = +(process.argv[2] || 2), RAW = new Set([...Object.keys(ORE), 'piedra', 'arena', 'madera']);
// Lo mínimo que exige cada etapa: edificios, recetas con cantidad y tecnologías sueltas. Refleja los encargos de stages.js.
const NEED = [
  { b: ['perforador', 'horno', 'generador', 'poste', 'laboratorio'], r: { fe: 10 }, t: ['cintas'] },
  { b: ['cinta', 'taladro', 'taladro', 'prensa', 'ensambladora'], r: { placa: 100, k1: 25 }, t: ['ensamblaje'] },
  { b: ['fundicion', 'caldera', 'turbina', 'lavadora', 'taller'], r: { acero: 40, lv_fe: 40, k2: 30 }, t: [] },
  { b: ['estacion', 'estacion'], r: { procesador: 30, k4: 30 }, t: [] },
  { b: ['arco', 'cristalizadora'], r: { aleacion: 20, bobina: 10, k5: 20 }, t: [] },
  { b: ['sintesis', 'resonador', 'nucleo_taladro'], r: { nucleo: 4 }, t: [] }];
const BY = {}; for (const r in RECIPES) for (const k in RECIPES[r].out || {}) (BY[k] ??= []).push(r);
const pick = k => (BY[k] || []).filter(r => !RECIPES[r].in?.[k]).sort((a, b) => !!RECIPE_BY[a] - !!RECIPE_BY[b] || Object.keys(RECIPES[a].in || {}).length - Object.keys(RECIPES[b].in || {}).length)[0];
const done = new Set(), rows = [];
for (let s = 0; s < 6; s++) {
  const ore = {}, news = []; let mach = 0; const wait = [];
  const tech = t => { if (!t || done.has(t)) return; done.add(t); TECHS[t].req.forEach(tech); news.push(t); for (const k in TECHS[t].c) wait.push([k, TECHS[t].c[k] * TECHS[t].n]); };
  const make = (k, n, seen = []) => { if (RAW.has(k) || seen.includes(k)) { ore[k] = (ore[k] || 0) + n; return; } const r = pick(k); if (!r) { ore[k] = (ore[k] || 0) + n; return; } run(r, n / RECIPES[r].out[k], [...seen, k]); };
  const run = (r, c, seen = []) => { tech(RECIPE_BY[r]); mach += c * (RECIPES[r].t || 0); for (const i in RECIPES[r].in || {}) make(i, RECIPES[r].in[i] * c, seen); };
  const N = NEED[s]; for (const b of N.b) { if (!BUILDINGS[b]) throw new Error(`Edificio desconocido: ${b}`); tech(UNLOCKED_BY[b]); for (const k in BUILDINGS[b].cost) make(k, BUILDINGS[b].cost[k]); }
  N.t.forEach(tech); for (const r in N.r) { if (!RECIPES[r]) throw new Error(`Receta desconocida: ${r}`); run(r, N.r[r]); }
  for (let i = 0; i < wait.length; i++) make(...wait[i]);
  const lab = news.reduce((a, t) => a + TECHS[t].n * TECHS[t].t, 0) / 60, tot = Object.values(ore).reduce((a, b) => a + b, 0);
  rows.push({ Etapa: STAGES[s].n, Tecnologías: news.length, [`Investigar con ${LABS} lab. (min)`]: +(lab / LABS).toFixed(1), 'Materia prima': Math.round(tot), 'Trabajo de máquina (min)': Math.round(mach / 60), 'Más pedido': Object.entries(ore).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${Math.round(n)}`).join(', ') });
}
console.table(rows); console.log(`Tecnologías opcionales, sin uso en los encargos: ${Object.keys(TECHS).length - done.size} de ${Object.keys(TECHS).length}`);
