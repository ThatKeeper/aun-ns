// DOM declarativo mínimo: h() describe, patch() aplica solo lo que cambia y respeta el foco y el desplazamiento.
import { ATLAS } from '../data/atlas.gen.js';
export const h = (t, a, ...c) => ({ t, a: a || {}, c: c.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => typeof x === 'object' ? x : { x: String(x) }) });
function make(v) { if (v.x !== undefined) return document.createTextNode(v.x); const e = document.createElement(v.t); attrs(e, {}, v.a); for (const c of v.c) e.appendChild(make(c)); if (v.a.ref) v.a.ref(e); return e; }
function attrs(e, o, n) {
  for (const k in o) if (!(k in n)) { if (k[0] === 'o' && k[1] === 'n') e[k] = null; else if (k !== 'key' && k !== 'ref') e.removeAttribute(k); }
  for (const k in n) { const v = n[k]; if (k === 'key' || k === 'ref') continue; if (k[0] === 'o' && k[1] === 'n') { e[k] = v; continue; } if (k === 'value') { if (document.activeElement !== e && e.value !== String(v)) e.value = v; continue; } if (k === 'checked') { e.checked = !!v; continue; } if (o[k] === v) continue; if (v === false || v === null || v === undefined) e.removeAttribute(k); else e.setAttribute(k, v === true ? '' : v); }
}
export function patch(p, o, n, i = 0) {
  const e = p.childNodes[i]; if (!o || !e) { p.appendChild(make(n)); return; } if (o.x !== undefined && n.x !== undefined) { if (o.x !== n.x) e.nodeValue = n.x; return; }
  if (o.t !== n.t || o.a?.key !== n.a?.key || (o.x === undefined) !== (n.x === undefined)) { p.replaceChild(make(n), e); return; }
  attrs(e, o.a, n.a); const a = o.c, b = n.c; for (let k = 0; k < b.length; k++) patch(e, a[k], b[k], k); while (e.childNodes.length > b.length) e.removeChild(e.lastChild); if (n.a.value !== undefined && e.tagName === 'SELECT' && document.activeElement !== e) e.value = n.a.value; if (n.a.ref && n.a.live) n.a.ref(e);
}
export class Root { constructor(el) { this.el = el; this.v = null; } render(v) { if (!v) { if (this.v) { this.el.textContent = ''; this.v = null; } return; } patch(this.el, this.v, v); this.v = v; } }
let atlas = null; export const setAtlas = u => { atlas = u; document.documentElement.style.setProperty('--atlas', `url(${u})`); };
/** Icono recortado del atlas, escalado por enteros. */
export function sprite(name, s = 2, frame = 0, row = '_', x = {}) { const q = ATLAS.spr[name]; if (!q) return h('span', { class: 'sp' }); const r = q.r[row] || q.r._ || Object.values(q.r)[0], [u, v] = [r[frame * 2 % r.length], r[frame * 2 % r.length + 1]]; return h('span', { class: 'sp', ...x, style: `width:${q.w * s}px;height:${q.h * s}px;background-size:${ATLAS.w * s}px ${ATLAS.h * s}px;background-position:${-u * s}px ${-v * s}px;${x.style || ''}` }); }
export const item = (k, s = 2, x) => sprite('i_' + k, s, 0, '_', x);
const LAYERED = { cinta: 'cinta_basica_e', cinta_r: 'cinta_rapida_e', cinta_p: 'cinta_pesada_e', subterranea: 'subterranea_in', tuberia: 'tuberia', neumotubo: 'neumotubo' };
export function bIcon(t, box = 40) { const n = ATLAS.spr['b_' + t] ? 'b_' + t : LAYERED[t] || t, q = ATLAS.spr[n]; if (!q) return h('span', { class: 'sp' }); const m = Math.max(q.w, q.h), s = m * 2 <= box ? Math.floor(box / m) : box / m; const f = n === 'tuberia' || n === 'neumotubo' ? 10 : 0; return h('span', { class: 'bi', style: `width:${box}px;height:${box}px` }, sprite(n, s, f, 'activa')); }
export const num = n => { const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',') + ' M' : a >= 1e4 ? (n / 1e3).toFixed(0) + ' k' : a >= 1e3 ? (n / 1e3).toFixed(1).replace('.', ',') + ' k' : a < 10 && a % 1 ? n.toFixed(1).replace('.', ',') : String(Math.round(n)); };
export const kw = n => Math.abs(n) >= 1000 ? (n / 1000).toFixed(Math.abs(n) >= 1e4 ? 0 : 1).replace('.', ',') + ' MW' : Math.round(n) + ' kW';
export const clock = s => { s = Math.max(0, Math.round(s)); const a = s / 3600 | 0, m = (s % 3600) / 60 | 0; return a ? `${a} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
export const btn = (label, onclick, x = {}) => h('button', { type: 'button', class: 'btn ' + (x.cls || ''), onclick, disabled: x.off || false, title: x.title || null, 'aria-pressed': x.on === undefined ? null : String(!!x.on) }, label);
export const bar = (v, c = '', label) => h('div', { class: 'bar ' + c, role: 'meter', 'aria-valuenow': Math.round(v * 100), 'aria-label': label || null }, h('i', { style: `width:${Math.max(0, Math.min(1, v)) * 100}%` }));
