export const W = 1600, H = 420, CS = 32, TILE = 16;
export const REGIONS = [
  { k: 'petrificado', n: 'Bosque petrificado', d: 'Árboles de ópalo y bolsas de crudo fósil. La base de los polímeros.', sky: [.62, .55, .60], c: '#c4ad82' },
  { k: 'cristalino', n: 'Desierto cristalino', d: 'Días abrasadores y cristal conductor a ras de suelo. Buen sol y mucho polvo.', sky: [.85, .66, .55], c: '#d85fe0' },
  { k: 'llanura', n: 'Llanuras minerales', d: 'Terreno amable con hierro, cobre y carbón. Aquí empieza todo.', sky: [.52, .68, .75], c: '#64963f' },
  { k: 'montana', n: 'Montañas ferruginosas', d: 'Grandes masas de hierro, níquel y titanio. Mucho viento en las cumbres.', sky: [.50, .60, .74], c: '#cf7a26' },
  { k: 'volcanica', n: 'Cuenca volcánica', d: 'Azufre, tungsteno y lava. El calor castiga a las máquinas y alimenta la geotermia.', sky: [.56, .34, .38], c: '#e0531f' },
  { k: 'cavernas', n: 'Cavernas profundas', d: 'Karst inundado bajo todo el continente. Litio, cobalto y lagos subterráneos.', c: '#5c9678' },
  { k: 'abisal', n: 'Zona abisal', d: 'Obsidiana, presión extrema y heliolita. Tecnología de frontera.', c: '#5af0c8' },
  { k: 'ruinas', n: 'Ruinas de la Compañía', d: 'Instalaciones abandonadas. Repáralas y son tuyas.', c: '#8e9099' },
];
export const STRATA = ['Superficie', 'Subsuelo', 'Estrato intermedio', 'Zona profunda', 'Núcleo geológico'];
export const DOCS = [
  ['Informe de turno 114', 'El karst está hueco. Ayer la sonda bajó cuarenta metros sin tocar roca y salió mojada. Pedimos bombas y nos mandaron más picos.'],
  ['Circular de seguridad', 'Ninguna galería de más de ocho casillas sin entibar. El derrumbe del pozo sur no fue mala suerte: fue aritmética.'],
  ['Cuaderno de la geóloga', 'La heliolita no conduce: recuerda. Pasa corriente por una veta y toda la veta responde, aunque esté cortada.'],
  ['Parte de avería', 'La fundición número dos se detuvo por calor, no por falta de red. Los refrigeradores llegaron cuando ya no quedaba quien los conectara.'],
  ['Carta sin enviar', 'Desde el fondo se oye algo regular, como una máquina enorme en vacío. Los veteranos dicen que es el núcleo. No se ríen al decirlo.'],
  ['Acta de cierre', 'La Compañía abandona el yacimiento por falta de rentabilidad. El Proyecto Núcleo queda en suspenso con un 61 % de la perforación completada.'],
  ['Notas sobre el monolito', 'No es natural y no es nuestro. Las máquinas cercanas trabajan más deprisa. Nadie sabe por qué y nadie quiere apagarlas.'],
  ['Manual de lavado, página 3', 'Agua limpia entra, agua sucia sale. Si no das salida al agua sucia, la lavadora se para. No es un fallo: es el diseño.'],
];
