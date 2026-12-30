// Guardado persistente: IndexedDB, y si no existe localStorage o memoria. Cada ranura conserva la versión anterior como respaldo.
const DB = 'estrato', ST = 'partidas'; let db = null, mode = 'mem'; const mem = new Map();
const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function open() {
  try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); db = await Promise.race([rq(r), new Promise((_, no) => setTimeout(no, 2500))]); mode = 'idb'; } catch { try { localStorage.setItem('estrato.t', '1'); localStorage.removeItem('estrato.t'); mode = 'ls'; } catch { mode = 'mem'; } } return mode;
}
const get = async k => mode === 'idb' ? rq(db.transaction(ST).objectStore(ST).get(k)) : mode === 'ls' ? localStorage.getItem('estrato.' + k) : mem.get(k);
/** Rota la copia anterior y escribe la nueva en una sola transacción. */
async function put(id, text) {
  if (mode === 'idb') return new Promise((ok, no) => { const t = db.transaction(ST, 'readwrite'), s = t.objectStore(ST), g = s.get('p:' + id); g.onsuccess = () => { if (g.result) s.put(g.result, 'r:' + id); s.put(text, 'p:' + id); }; t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('Escritura cancelada')); });
  if (mode === 'ls') { const o = localStorage.getItem('estrato.p:' + id); if (o) try { localStorage.setItem('estrato.r:' + id, o); } catch { localStorage.removeItem('estrato.r:' + id); } localStorage.setItem('estrato.p:' + id, text); return; } if (mem.has('p:' + id)) mem.set('r:' + id, mem.get('p:' + id)); mem.set('p:' + id, text);
}
const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export const pack = o => { const s = JSON.stringify(o); return `ESTRATO1:${sum(s)}:${s}`; };
export function unpack(t) { if (typeof t !== 'string') throw new Error('No hay datos.'); const m = /^ESTRATO1:([0-9a-z]+):/.exec(t); if (!m) throw new Error('El archivo no es una partida de Estrato.'); const s = t.slice(m[0].length); if (sum(s) !== m[1]) throw new Error('La partida está dañada.'); return JSON.parse(s); }
export async function save(id, o) { await put(id, pack(o)); }
/** Devuelve { data, back }: back indica que se ha recuperado la copia de respaldo. */
export async function load(id) { try { return { data: unpack(await get('p:' + id)), back: false }; } catch (e) { const r = await get('r:' + id); if (!r) throw e; return { data: unpack(r), back: true }; } }
export async function loadBack(id) { return { data: unpack(await get('r:' + id)), back: true }; }
export async function remove(id) { for (const k of ['p:' + id, 'r:' + id]) if (mode === 'idb') { const t = db.transaction(ST, 'readwrite'); await rq(t.objectStore(ST).delete(k)); } else if (mode === 'ls') localStorage.removeItem('estrato.' + k); else mem.delete(k); }
export async function list() {
  const K = mode === 'idb' ? await rq(db.transaction(ST).objectStore(ST).getAllKeys()) : mode === 'ls' ? Object.keys(localStorage).filter(k => k.startsWith('estrato.')).map(k => k.slice(8)) : [...mem.keys()], L = []; for (const k of K) if (k.startsWith('p:')) { const id = k.slice(2); try { const { data, back } = await load(id); L.push({ id, ...data.meta, back }); } catch (e) { L.push({ id, name: 'Partida dañada', bad: e.message, at: 0 }); } } return L.sort((a, b) => b.at - a.at);
}
export const kind = () => mode;
