// Presupuesto de ritmo: qué hay que investigar, construir y extraer para cumplir los encargos de cada etapa, calculado desde las tablas.
// Cota inferior: una máquina de cada tipo, sin contar caminar, diseñar ni tender cintas. Uso: npm run ritmo [-- laboratorios]
import { RECIPES } from '../src/data/recipes.js'; import { TECHS, UNLOCKED_BY, RECIPE_BY } from '../src/data/tech.js'; import { BUILDINGS } from '../src/data/buildings.js'; import { ORE, ITEMS } from '../src/data/items.js'; import { STAGES } from '../src/data/stages.js';
const RAW = new Set([...Object.keys(ORE), 'piedra', 'arena', 'madera']);
const BY = {}, FBY = {}; for (const r in RECIPES) { for (const k in RECIPES[r].out || {}) (BY[k] ??= []).push(r); for (const k in RECIPES[r].fout || {}) (FBY[k] ??= []).push(r); }
const depth = t => t ? 1 + Math.max(0, ...TECHS[t].req.map(depth)) : 0;                                  // lo antes desbloqueable es lo que usa un jugador normal
const best = L => L.filter(r => !Object.keys(RECIPES[r].in || {}).some(i => RECIPES[r].out?.[i])).sort((a, b) => depth(RECIPE_BY[a]) - depth(RECIPE_BY[b]) || Object.keys(RECIPES[a].in || {}).length - Object.keys(RECIPES[b].in || {}).length)[0];
const crafts = Object.keys(BUILDINGS).filter(b => BUILDINGS[b].kind === 'craft'), drills = Object.keys(BUILDINGS).filter(b => BUILDINGS[b].kind === 'drill');
const early = L => L.sort((a, b) => depth(UNLOCKED_BY[a]) - depth(UNLOCKED_BY[b]))[0];
export function budget() {
  const done = new Set(), owned = new Set();
  const rows = STAGES.map(S => {
    const ore = {}, news = [], sci = []; let mach = 0; const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
    const tech = t => { if (!t || done.has(t)) return; done.add(t); TECHS[t].req.forEach(tech); news.push(t); for (const k in TECHS[t].c) sci.push([k, TECHS[t].c[k] * TECHS[t].n]); };
    const build = (b, n = 1) => { if (!BUILDINGS[b]) throw new Error(`Edificio desconocido: ${b}`); owned.add(b); tech(UNLOCKED_BY[b]); for (const k in BUILDINGS[b].cost) make(k, BUILDINGS[b].cost[k] * n); };
    const once = b => { if (b && !owned.has(b)) build(b); };
    const fluid = (f, seen) => { if (f === 'agua') return once('bomba'); if (f === 'crudo') return once('plataforma'); const r = FBY[f] && best(FBY[f]); if (!r) throw new Error(`Fluido sin origen: ${f}`); if (!seen.includes(f)) run(r, 0, [...seen, f]); };
    const make = (k, n, seen = []) => { if (RAW.has(k)) { if (ORE[k]?.h > 1) { const h = ORE[k].h; if (!drills.some(d => owned.has(d) && BUILDINGS[d].tier >= h)) build(early(drills.filter(d => BUILDINGS[d].tier >= h))); } return add(ore, k, n); } const r = BY[k] && best(BY[k]); if (!r) throw new Error(`Material sin origen: ${k}`); run(r, n / RECIPES[r].out[k], seen); };
    const run = (r, c, seen = []) => { const R = RECIPES[r]; if (!R) throw new Error(`Receta desconocida: ${r}`); tech(RECIPE_BY[r]); if (!R.hand) { const ok = crafts.filter(b => BUILDINGS[b].m === R.m && (!R.T || BUILDINGS[b].Tmax >= R.T)); if (!ok.some(b => owned.has(b))) build(early(ok)); } mach += c * R.t; for (const f in R.fin || {}) fluid(f, seen); for (const i in R.in || {}) make(i, R.in[i] * c, seen); };
    const N = S.need || {}; for (const b in N.b) build(b, N.b[b]); (N.t || []).forEach(tech); for (const r in N.r) run(r, N.r[r]); for (const i in N.i) make(i, N.i[i]);
    for (let i = 0; i < sci.length; i++) make(...sci[i]);
    return { n: S.n, techs: news, lab: news.reduce((a, t) => a + TECHS[t].n * TECHS[t].t, 0) / 60, raw: Object.values(ore).reduce((a, b) => a + b, 0), mach: mach / 60, ore };
  });
  return { rows, unused: Object.keys(TECHS).filter(t => !done.has(t)) };
}
if (process.argv[1] === import.meta.filename) {
  const labs = +(process.argv[2] || 2), { rows, unused } = budget(), tot = rows.reduce((a, r) => a + r.lab, 0);
  console.table(rows.map(r => ({ Etapa: r.n, Tecnologías: r.techs.length, [`Investigar, ${labs} lab. (min)`]: +(r.lab / labs).toFixed(1), 'Parte del total': `${(r.lab / tot * 100).toFixed(0)} %`, 'Materia prima': Math.round(r.raw), 'Máquina (min)': Math.round(r.mach), 'Más pedido': Object.entries(r.ore).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${ITEMS[k].n.replace('Mineral de ', '')} ${Math.round(n)}`).join(', ') })));
  if (process.argv.includes('-v')) for (const r of rows) console.log(`${r.n}: ${r.techs.join(' ')}`);
  console.log(`Fuera de los encargos: ${unused.length} de ${Object.keys(TECHS).length}${process.argv.includes('-v') ? ': ' + unused.join(' ') : ''}`);
}
