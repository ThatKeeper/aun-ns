// Materiales. cat: agrupa en inventario y Codex. mj: energía como combustible. val: precio base del mercado.
const I = (n, cat, val, x = {}) => ({ n, cat, val, ...x });
export const ITEMS = {
  piedra: I('Piedra', 'Bruto', 1), carbon: I('Carbón', 'Bruto', 2, { mj: 6 }), hierro: I('Mineral de hierro', 'Bruto', 3), cobre: I('Mineral de cobre', 'Bruto', 3),
  arena: I('Arena', 'Bruto', 1), arcilla: I('Arcilla', 'Bruto', 2), caliza: I('Caliza', 'Bruto', 2), madera: I('Madera', 'Bruto', 2, { mj: 2 }), azufre: I('Azufre', 'Bruto', 5),
  titanio: I('Mineral de titanio', 'Bruto', 9), tungsteno: I('Mineral de tungsteno', 'Bruto', 14), niquel: I('Mineral de níquel', 'Bruto', 7), litio: I('Mineral de litio', 'Bruto', 9),
  cobalto: I('Mineral de cobalto', 'Bruto', 10), uranio: I('Mineral de uranio', 'Bruto', 20), cristal: I('Cristal conductor', 'Bruto', 12), heliolita: I('Heliolita superconductora', 'Bruto', 40),
  fosil: I('Madera fósil', 'Bruto', 4, { mj: 4 }), anomalo: I('Fragmento anómalo', 'Bruto', 150),
  hierro_t: I('Hierro triturado', 'Triturado', 3), cobre_t: I('Cobre triturado', 'Triturado', 3), titanio_t: I('Titanio triturado', 'Triturado', 8), tungsteno_t: I('Tungsteno triturado', 'Triturado', 12),
  niquel_t: I('Níquel triturado', 'Triturado', 6), cobalto_t: I('Cobalto triturado', 'Triturado', 9), hierro_c: I('Concentrado de hierro', 'Triturado', 6), cobre_c: I('Concentrado de cobre', 'Triturado', 6),
  litio_c: I('Carbonato de litio', 'Triturado', 18), grava: I('Grava', 'Triturado', 1), escoria: I('Escoria', 'Subproducto', 1), coque: I('Coque', 'Intermedio', 6, { mj: 9 }), cemento: I('Cemento', 'Intermedio', 5),
  l_hierro: I('Lingote de hierro', 'Metal', 7), l_cobre: I('Lingote de cobre', 'Metal', 7), acero: I('Acero', 'Metal', 22), l_titanio: I('Lingote de titanio', 'Metal', 34), l_tungsteno: I('Lingote de tungsteno', 'Metal', 60),
  l_niquel: I('Lingote de níquel', 'Metal', 24), l_cobalto: I('Lingote de cobalto', 'Metal', 30), aleacion: I('Superaleación', 'Metal', 70),
  ladrillo: I('Ladrillo refractario', 'Intermedio', 5), hormigon: I('Hormigón', 'Intermedio', 4), vidrio: I('Vidrio', 'Intermedio', 5), polimero: I('Polímero', 'Intermedio', 16), combustible: I('Combustible refinado', 'Intermedio', 24, { mj: 24 }), compuesto: I('Compuesto sintético', 'Avanzado', 90),
  p_hierro: I('Placa de hierro', 'Intermedio', 9), p_acero: I('Placa de acero', 'Intermedio', 26), p_titanio: I('Placa de titanio', 'Intermedio', 40), tubo: I('Tubo', 'Intermedio', 9), cable: I('Cable', 'Intermedio', 4), engranaje: I('Engranaje', 'Intermedio', 16), componente: I('Componente mecánico', 'Intermedio', 30),
  circuito: I('Circuito', 'Electrónica', 24), procesador: I('Procesador', 'Electrónica', 90), bateria: I('Batería de litio', 'Electrónica', 95), bobina: I('Bobina superconductora', 'Avanzado', 160), lente: I('Lente cristalina', 'Avanzado', 60), modulo: I('Módulo de control', 'Avanzado', 210), nucleo: I('Núcleo geotrónico', 'Avanzado', 1400),
  barra_u: I('Barra de combustible', 'Avanzado', 130), residuo: I('Residuo nuclear', 'Subproducto', -40), repuesto: I('Repuesto', 'Servicio', 24), sonda: I('Sonda geológica', 'Servicio', 40), dron_r: I('Dron de reconocimiento', 'Servicio', 70), explosivo: I('Carga de voladura', 'Servicio', 18),
  k1: I('Muestra geológica', 'Ciencia', 20), k2: I('Kit metalúrgico', 'Ciencia', 40), k3: I('Kit industrial', 'Ciencia', 80), k4: I('Kit avanzado', 'Ciencia', 180), k5: I('Kit de frontera', 'Ciencia', 420),
};
export const IK = Object.keys(ITEMS);
export const IX = Object.fromEntries(IK.map((k, i) => [k, i]));

export const FLUIDS = {
  agua: { n: 'Agua', c: '#2fa7ad' }, agua_pura: { n: 'Agua purificada', c: '#9ce6d3' }, agua_sucia: { n: 'Agua contaminada', c: '#64963f' }, vapor: { n: 'Vapor', c: '#ece6d6' },
  crudo: { n: 'Crudo fósil', c: '#5a6278' }, diesel: { n: 'Gasóleo', c: '#f0b04a' }, acido: { n: 'Ácido sulfúrico', c: '#e0c63a' }, refrigerante: { n: 'Refrigerante', c: '#5674e6' },
};
// Dureza: nivel mínimo de herramienta. rate: ritmo relativo de excavación.
export const ORE = {
  carbon: { h: 1 }, hierro: { h: 1 }, cobre: { h: 1 }, arcilla: { h: 1 }, caliza: { h: 1 }, azufre: { h: 2 }, fosil: { h: 2 }, cristal: { h: 2 }, niquel: { h: 2 }, titanio: { h: 3 }, litio: { h: 2 }, cobalto: { h: 3 }, tungsteno: { h: 4 }, uranio: { h: 4 }, heliolita: { h: 5 }, anomalo: { h: 3 },
};
export const OREK = [null, ...Object.keys(ORE)];
export const MATS = [
  { k: 'air', n: 'Aire' },
  { k: 'soil', n: 'Manto de tierra', h: 1, t: .35, drop: 'arcilla', alt: 'piedra', span: 7 },
  { k: 'slate', n: 'Pizarra', h: 1, t: .7, drop: 'piedra', alt: 'piedra', span: 12 },
  { k: 'karst', n: 'Karst', h: 2, t: .9, drop: 'caliza', alt: 'piedra', span: 9 },
  { k: 'basalt', n: 'Basalto', h: 3, t: 1.3, drop: 'piedra', alt: 'piedra', span: 16 },
  { k: 'sand', n: 'Arena consolidada', h: 1, t: .3, drop: 'arena', alt: 'arena', span: 5 },
  { k: 'abyss', n: 'Obsidiana abisal', h: 4, t: 1.9, drop: 'piedra', alt: 'piedra', span: 14 },
];
