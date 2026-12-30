// Seis etapas. Cada una estrena una mecánica; los encargos miden hechos de la partida, no clics.
// need: lo mínimo que exige la etapa, para el presupuesto de ritmo (tools/ritmo.mjs). Si cambias un encargo, cambia también su need.
import { RECIPES } from './recipes.js';
/** Piezas fabricadas con la receta k: tandas por unidades de cada tanda. */
const made = k => { const n = Object.values(RECIPES[k].out)[0] || 1; return g => (g.res.crafted[k] || 0) * n; }, runs = (...L) => g => L.reduce((s, k) => s + (g.res.crafted[k] || 0), 0), has = (...t) => g => t.reduce((s, k) => s + (g.count[k] || 0), 0), tech = k => g => g.tech.done.has(k) ? 1 : 0;
const working = (...t) => g => g.list.filter(b => t.includes(b.t) && b.st === 2 && !b.ruin).length;
export const STAGES = [
  { n: 'Tierra firme', d: 'Pica a mano, funde tus primeros lingotes y pon en marcha la primera extracción.', pay: 60, need: { b: { perforador: 1, horno: 1, generador: 1, poste: 1, laboratorio: 1 }, r: { fe: 10 }, t: ['cintas'] }, o: [
    ['Reúne 20 de mineral de hierro', g => g.tot.hierro || 0, 20, 'Las vetas grises al este de la Central son hierro. Mantén pulsado el ratón para picar. A mano sacas 16 por casilla; un taladro la aprovecha entera.'],
    ['Construye un perforador a carbón', has('perforador'), 1, 'Está en Extracción. Colócalo sobre la veta de hierro y dale carbón.'],
    ['Funde 10 lingotes en un horno', g => made('fe')(g) + made('cu')(g), 10, 'El horno pide piedra y arcilla: las dos salen al picar la tierra de cualquier sitio. Cárgalo con mineral y carbón: haz clic en él o acércate y pulsa E.'],
    ['Alimenta un laboratorio con un generador', working('laboratorio'), 1, 'Generador, poste y laboratorio a menos de 6 casillas. El vidrio sale de fundir arena: hay de sobra en la orilla del lago, a 75 casillas al oeste. Las muestras se fabrican en Inventario.'],
    ['Investiga las cintas transportadoras', tech('cintas'), 1, 'Elige la investigación en Árbol técnico.']] },
  { n: 'Automatización básica', d: 'Que el mineral llegue solo al horno y las piezas salgan sin tocarlas.', pay: 200, need: { b: { cinta: 20, taladro: 2, ensambladora: 1, divisor: 2 }, r: { placa: 100, k1: 25 }, t: ['ensamblaje'] }, o: [
    ['Tiende 20 casillas de cinta', has('cinta', 'cinta_r', 'cinta_p'), 20, 'Arrastra con la cinta seleccionada. R cambia la dirección inicial.'],
    ['Pon en marcha 2 taladros eléctricos', working('taladro', 'perforadora', 'extractor'), 2, 'Investiga antes Perforación eléctrica en el Árbol técnico. Después, ponlos sobre una veta y junto a un poste.'],
    ['Prensa 100 placas', made('placa'), 100, 'Horno, cinta, prensa. La prensa necesita que elijas la receta.'],
    ['Fabrica 25 muestras geológicas', made('k1'), 25, 'Piedra, hierro y cobre. A mano al principio; luego, en una ensambladora.'],
    ['Investiga Ensamblaje', tech('ensamblaje'), 1, 'Pasa por Conformado, Circuitos y las cintas.'],
    ['Pon en marcha una ensambladora', working('ensambladora'), 1, 'Que fabrique muestras o circuitos y te libere las manos.'],
    ['Reparte el flujo en 2 puntos', has('divisor', 'fusionador', 'desvio', 'cruce'), 2, 'Un divisor alimenta dos máquinas con una sola cinta.']] },
  { n: 'Red industrial', d: 'Agua, acero y una red eléctrica que aguante.', pay: 600, need: { b: { caldera: 1, turbina: 1, generador: 2, taller: 1 }, r: { acero: 40, lv_fe: 40, k2: 30, reciclar: 15, sonda: 3, k3: 20 }, t: ['pico2'] }, o: [
    ['Produce 40 de acero', g => made('acero')(g) + made('acero_a')(g), 40, 'Coque a partir de carbón y una fundición de 1700 °C.'],
    ['Ten 1 MW disponible', g => g.power.tot?.avail || 0, 1000, 'Caldera y turbina, o varias fuentes. Vigila la carga de los postes.'],
    ['Lava 40 cargas de mineral', runs('lv_fe', 'lv_cu'), 40, 'Da salida al agua contaminada o la lavadora se parará.'],
    ['Ten un taller trabajando', has('taller'), 1, 'Consume repuestos y evita averías.'],
    ['Fabrica 30 kits metalúrgicos', made('k2'), 30, 'Engranaje, ladrillo y cable.'],
    ['Recicla 15 cargas de agua sucia', made('reciclar'), 15, 'Una planta de aguas a la salida de la lavadora cierra el circuito. Necesita hormigón.'],
    ['Fabrica 3 sondas', made('sonda'), 3, 'Lánzalas para ver una columna entera de subsuelo antes de excavar.'],
    ['Fabrica 20 kits industriales', made('k3'), 20, 'Instrumentación los desbloquea. El azufre está a unos 45 metros, al este de la Central, bajo karst: necesitas la broca de carburo o un taladro cerca.']] },
  { n: 'Ingeniería profunda', d: 'Química, larga distancia y terreno que cede.', pay: 2000, need: { b: { estacion: 2, ascensor: 60 }, r: { procesador: 30, k4: 25 }, t: ['traje'] }, o: [
    ['Baja de los 110 metros', g => g.res.deep, 110, 'Traje térmico, entibado y ascensores.'],
    ['Mueve 10 envíos entre estaciones', g => g.stations.reduce((s, b) => s + (b.sent || 0), g.res.sent), 10, 'Dos estaciones, una vía continua y un destino.'],
    ['Fabrica 30 procesadores', made('procesador'), 30, 'Cristal conductor, polímero y circuitos.'],
    ['Cumple 3 contratos', g => g.eco.done, 3, 'Panel Mercado y contratos.'],
    ['Fabrica 50 kits avanzados', made('k4'), 50, 'Procesador, titanio y batería.']] },
  { n: 'Frontera abisal', d: 'Heliolita, superconductores y energía a gran escala.', pay: 8000, need: { b: { geotermica: 9 }, r: { aleacion: 40, bobina: 30, k5: 30 }, t: ['traje2'] }, o: [
    ['Alcanza la zona abisal', g => g.regions.has(6) ? 1 : 0, 1, 'Más de 262 metros. Traje abisal imprescindible.'],
    ['Ten 8 MW disponibles', g => g.power.tot?.avail || 0, 8000, 'Geotermia, fisión o ambas.'],
    ['Produce 80 superaleaciones', made('aleacion'), 80, 'Horno de arco.'],
    ['Produce 30 bobinas superconductoras', made('bobina'), 30, 'Heliolita, cable y refrigerante.'],
    ['Fabrica 60 kits de frontera', made('k5'), 60, 'Lente, aleación y bobina.']] },
  { n: 'Proyecto Núcleo', d: 'Termina lo que la Compañía dejó a medias.', pay: 0, need: { b: { nucleo_taladro: 1, resonador: 1 }, i: { nucleo: 1 } }, o: [
    ['Sintetiza 9 núcleos geotrónicos', made('nucleo'), 9, 'Ocho son para el taladro y uno enciende el anillo resonador. Los fragmentos anómalos rodean los monolitos.'],
    ['Construye el Taladro del Núcleo', has('nucleo_taladro'), 1, 'A más de 180 metros, con espacio para 6 por 7 casillas.'],
    ['Suministra 20 MW al taladro', g => Math.round(20 * (g.list.find(b => b.t === 'nucleo_taladro')?.sat || 0)), 20, 'Subestaciones y prioridad alta.'],
    ['Llega al corazón del planeta', g => g.res.won ? 1 : 0, 1, 'Siete minutos a plena potencia. El terreno temblará.']] },
];
