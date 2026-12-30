// Economía: mercado con precios que ceden al vender, contratos con plazo, compras y plantilla.
import { ITEMS } from '../data/items.js';
import { add, total } from './machines.js';
const TIERS = [['l_hierro', 'l_cobre', 'ladrillo', 'carbon', 'cable', 'p_hierro', 'engranaje', 'vidrio'], ['componente', 'acero', 'hormigon', 'circuito', 'tubo', 'p_acero', 'repuesto'], ['l_titanio', 'polimero', 'l_niquel', 'combustible', 'l_cobalto', 'azufre'], ['procesador', 'bateria', 'aleacion', 'l_tungsteno', 'p_titanio'], ['modulo', 'compuesto', 'bobina', 'lente']];
const WHO = ['Astilleros Brea', 'Cooperativa Ferroviaria', 'Observatorio Alto Cierzo', 'Fundición Arrabal', 'Puerto Lumbre', 'Instituto Geotécnico', 'Colonia Salmuera', 'Talleres Orquídea'];
export const STAFF = { tecnico: { n: 'Técnico de mantenimiento', w: 30, d: 'Repara solo la máquina más gastada, gastando repuestos de tus almacenes.' }, geologo: { n: 'Geóloga de campo', w: 25, d: 'Identifica cada minuto una veta cercana a tus instalaciones.' }, ingeniero: { n: 'Ingeniera de laboratorio', w: 40, d: 'Laboratorios un 20 % más rápidos.' } };
export class Economy {
  constructor(g) { this.g = g; this.credits = 150; this.rep = 0; this.price = {}; this.offers = []; this.active = []; this.done = 0; this.staff = { tecnico: 0, geologo: 0, ingeniero: 0 }; this.orders = []; this.nid = 1; this.earned = 0; }
  factor(k) { return this.price[k] ??= 1; }
  value(k, own = true) { const tax = own ? Math.max(.7, 1 - this.g.env.max / 700) : 1; return Math.max(ITEMS[k].val < 0 ? ITEMS[k].val : .1, ITEMS[k].val * this.factor(k) * tax * (1 + Math.min(.3, this.rep / 300))); }
  sellItem(k, n, mul = 1) { let c = 0; for (const o of this.active) if (o.k === k && o.got < o.n) { const m = Math.min(n - c, o.n - o.got); o.got += m; c += m; if (o.got >= o.n) this.finish(o); if (c >= n) return n; } const m = n - c; if (m > 0) { const v = this.value(k) * m * mul; this.credits += v; this.earned += Math.max(0, v); this.price[k] = Math.max(.25, this.factor(k) - m * ITEMS[k].val / 9000); } return n; }
  sell(b) { for (const k of Object.keys(b.inv)) { const n = Math.floor(b.inv[k]); this.sellItem(k, n); add(b.inv, k, -n); this.g.stat(k, 0); } }
  finish(o) { this.credits += o.pay; this.earned += o.pay; this.rep += o.rep; this.done++; if (o.notes) this.g.res.notes += o.notes; this.active = this.active.filter(x => x !== o); this.g.alert('contrato', 0, `Contrato cumplido con ${o.who}: +${o.pay} créditos`, null, { key: 'c' + o.id }); this.g.emit('good'); }
  stage() { return Math.min(4, Math.max(0, this.g.stage())); }
  offer() { const g0 = this.g, r = () => g0.rnd(), s = this.stage(), tier = Math.min(s, Math.floor(r() * (s + 1.4))), L = TIERS[tier], k = L[r() * L.length | 0], v = ITEMS[k].val, n = Math.max(5, Math.round((260 + 420 * s) * (.6 + r()) / v / 5) * 5); this.offers.push({ id: this.nid++, k, n, got: 0, t: 900 + 300 * tier + (r() * 600 | 0), pay: Math.round(n * v * (1.7 + r() * .9)), rep: 3 + tier * 2, notes: r() < .4 ? 1 : 0, who: WHO[r() * WHO.length | 0] }); }
  accept(id) { const o = this.offers.find(q => q.id === id); if (!o || this.active.length >= 3) return false; this.offers = this.offers.filter(q => q !== o); o.end = this.g.time + o.t; this.active.push(o); return true; }
  buy(k, n) { const c = Math.ceil(ITEMS[k].val * 2.2 * n); if (this.credits < c || ITEMS[k].val <= 0) return false; this.credits -= c; this.orders.push({ k, n, t: this.g.time + 12 }); return true; }
  hire(k, d) { this.staff[k] = Math.max(0, Math.min(5, this.staff[k] + d)); }
  step(dt) {                                                                          // cada segundo
    const g = this.g; if (this.offers.length < 4 && g.rnd() < .03) this.offer(); for (const k in this.price) this.price[k] += (1 - this.price[k]) * .0016 + (g.rnd() - .5) * .006;
    for (const o of this.active) if (g.time > o.end) { this.rep = Math.max(0, this.rep - o.rep); this.active = this.active.filter(x => x !== o); g.alert('contrato', 2, `Contrato vencido con ${o.who}`, null, { key: 'c' + o.id, fix: 'Pierdes reputación. Acepta plazos acordes a tu producción.' }); }
    for (const o of this.orders) if (g.time >= o.t) { add(g.hq.inv, o.k, o.n); o.ok = 1; g.alert('pedido', 0, `Pedido entregado en la Central: ${o.n} × ${ITEMS[o.k].n}`, g.hq, { key: 'p' + o.t }); } this.orders = this.orders.filter(o => !o.ok);
    let w = 0; for (const k in this.staff) w += this.staff[k] * STAFF[k].w; this.paid = w === 0 || this.credits > 0; if (this.paid) this.credits -= w / 60;
    if (this.paid && this.staff.tecnico && g.sec % Math.ceil(12 / this.staff.tecnico) === 0) { let q = null; for (const o of g.list) if (o.d.wear && o.c < 65 && !o.ruin && !(o.fix > 0) && (!q || o.c < q.c)) q = o; if (q && g.spendAnywhere('repuesto', 1)) { q.fix = 3; q.c = Math.max(1, q.c); g.emit('repair', q); } }
    if (this.paid && this.staff.geologo && g.sec % Math.ceil(60 / this.staff.geologo) === 0) { let q = null, bd = 1e9; for (const d of g.world.deposits) if (d && !d.seen) for (const o of g.anchors()) { const x = Math.hypot(d.x - o.x, d.y - o.y); if (x < bd) { bd = x; q = d; } } if (q && bd < 160) { g.world.reveal(q.x, q.y, 9); q.seen = true; g.alert('geologia', 0, `La geóloga identifica ${ITEMS[q.o].n.toLowerCase()} (${q.form.toLowerCase()})`, q, { key: 'geo' + q.id }); } }
  }
}
