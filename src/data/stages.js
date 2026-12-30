// Seis etapas. Cada una estrena una mecánica; los encargos miden hechos de la partida, no clics.
const made = k => g => g.res.crafted[k] || 0, has = (...t) => g => t.reduce((s, k) => s + (g.count[k] || 0), 0), tech = k => g => g.tech.done.has(k) ? 1 : 0;
const working = (...t) => g => g.list.filter(b => t.includes(b.t) && b.st === 2 && !b.ruin).length;
export const STAGES = [
  { n: 'Tierra firme', d: 'Pica a mano, funde tus primeros lingotes y pon en marcha la primera extracción.', pay: 60, o: [
    ['Reúne 20 de mineral de hierro', g => g.tot.hierro || 0, 20, 'Los puntos cálidos bajo tierra al este de la Central son hierro. Mantén pulsado el ratón para picar.'],
    ['Construye un perforador a carbón', has('perforador'), 1, 'Está en Extracción. Colócalo sobre la veta de hierro y dale carbón.'],
    ['Funde 10 lingotes en un horno', g => made('fe')(g) + made('cu')(g), 10, 'El horno pide piedra y arcilla, que está a 43 casillas al oeste. Cárgalo con mineral y carbón: haz clic en él o acércate y pulsa E.'],
    ['Alimenta un laboratorio con un generador', working('laboratorio'), 1, 'Generador, poste y laboratorio a menos de 6 casillas. El vidrio sale de fundir arena: hay de sobra en la orilla del lago, a 75 casillas al oeste. Las muestras se fabrican en Inventario.'],
    ['Investiga las cintas transportadoras', tech('cintas'), 1, 'Elige la investigación en Árbol técnico.']] },
  { n: 'Automatización básica', d: 'Que el mineral llegue solo al horno y las piezas salgan sin tocarlas.', pay: 200, o: [
    ['Tiende 20 casillas de cinta', has('cinta', 'cinta_r', 'cinta_p'), 20, 'Arrastra con la cinta seleccionada. R cambia la dirección inicial.'],
    ['Pon en marcha 2 taladros eléctricos', working('taladro', 'perforadora', 'extractor'), 2, 'Requieren Perforación eléctrica y red.'],
    ['Prensa 100 placas', made('placa'), 100, 'Horno, cinta, prensa. La prensa necesita que elijas la receta.'],
    ['Automatiza 25 muestras geológicas', made('k1'), 25, 'Una ensambladora con piedra, hierro y cobre.'],
    ['Investiga Ensamblaje', tech('ensamblaje'), 1, 'Abre la puerta a los kits automáticos.']] },
  { n: 'Red industrial', d: 'Agua, acero y una red eléctrica que aguante.', pay: 600, o: [
    ['Produce 40 de acero', g => made('acero')(g) + made('acero_a')(g), 40, 'Coque a partir de carbón y una fundición de 1700 °C.'],
    ['Genera 1 MW', g => g.power.tot?.prod || 0, 1000, 'Caldera y turbina, o varias fuentes. Vigila la carga de los postes.'],
    ['Lava 40 cargas de mineral', g => made('lv_fe')(g) + made('lv_cu')(g), 40, 'Da salida al agua contaminada o la lavadora se parará.'],
    ['Ten un taller trabajando', has('taller'), 1, 'Consume repuestos y evita averías.'],
    ['Fabrica 30 kits metalúrgicos', made('k2'), 30, 'Engranaje, ladrillo y cable.']] },
  { n: 'Ingeniería profunda', d: 'Química, larga distancia y terreno que cede.', pay: 2000, o: [
    ['Baja de los 110 metros', g => g.res.deep, 110, 'Traje térmico, entibado y ascensores.'],
    ['Mueve 10 envíos entre estaciones', g => g.stations.reduce((s, b) => s + (b.sent || 0), g.res.sent), 10, 'Dos estaciones, una vía continua y un destino.'],
    ['Fabrica 30 procesadores', made('procesador'), 30, 'Cristal conductor, polímero y circuitos.'],
    ['Cumple 3 contratos', g => g.eco.done, 3, 'Panel Mercado y contratos.'],
    ['Fabrica 30 kits avanzados', made('k4'), 30, 'Procesador, titanio y batería.']] },
  { n: 'Frontera abisal', d: 'Heliolita, superconductores y energía a gran escala.', pay: 8000, o: [
    ['Alcanza la zona abisal', g => g.regions.has(6) ? 1 : 0, 1, 'Más de 262 metros. Traje abisal imprescindible.'],
    ['Genera 8 MW', g => g.power.tot?.prod || 0, 8000, 'Geotermia, fisión o ambas.'],
    ['Produce 20 superaleaciones', made('aleacion'), 20, 'Horno de arco.'],
    ['Produce 10 bobinas superconductoras', made('bobina'), 10, 'Heliolita, cable y refrigerante.'],
    ['Fabrica 20 kits de frontera', made('k5'), 20, 'Lente, aleación y bobina.']] },
  { n: 'Proyecto Núcleo', d: 'Termina lo que la Compañía dejó a medias.', pay: 0, o: [
    ['Sintetiza 4 núcleos geotrónicos', made('nucleo'), 4, 'Los fragmentos anómalos rodean los monolitos.'],
    ['Construye el Taladro del Núcleo', has('nucleo_taladro'), 1, 'A más de 180 metros, con espacio para 6 por 7 casillas.'],
    ['Suministra 20 MW al taladro', g => Math.round(20 * (g.list.find(b => b.t === 'nucleo_taladro')?.sat || 0)), 20, 'Subestaciones y prioridad alta.'],
    ['Llega al corazón del planeta', g => g.res.won ? 1 : 0, 1, 'Siete minutos a plena potencia. El terreno temblará.']] },
];
