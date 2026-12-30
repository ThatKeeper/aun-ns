# Dirección artística (versión 2)

> **La roca es fría y la industria es cálida.** Toda luz tiene una causa visible.

Referencias: `galerias/fase1_escena_x4.png`, `galerias/fase1_lamina_estilo.png` y `galerias/fase1_paleta.png`. La versión 1 está en `galerias/descartado_v1/` y ya no vale.

## 1. Cuatro registros, un solo mundo

El usuario pidió mezclar cuatro estilos. Cada asset pertenece a **uno**:

| Registro | Se aplica a | Reglas propias | Código |
|---|---|---|---|
| **Base: limpio moderno** | Personajes, robots, interfaz, iconos, objetos sueltos | Formas grandes, 3 tonos por zona, sin textura | `parts.py` |
| **Escenario: alto detalle ambiental** | Terreno, fondos, agua, vegetación, formaciones | 5 tonos, bloques tallados, 3 capas de profundidad, musgo, reflejos | `nature.py` |
| **Maquinaria: industrial funcional** | Máquinas, energía, logística, estructuras de metal | El mecanismo se ve y explica la función; cada tubo une dos cosas | `parts.py` |
| **Material: orgánico** | Yacimientos, minerales, madera | Bultos fundidos con volumen, sin rectas ni simetría | `nature.py` |

**Lo que los une y no cambia nunca:** misma paleta, mismo tamaño de píxel, luz de arriba a la izquierda, contorno de color y nada de ruido, tramado o degradado.

**Cuando se juntan dos:** manda el objeto principal. Un mineral extraído combina volumen orgánico con contorno limpio. Un entibado combina fibra orgánica con herrajes industriales.

## 2. Rasgos distintivos

1. **Franja de riesgo a 45°** (`hazard`, 3 px, periodo 6): marca toda zona con piezas móviles o cargas.
2. **Marco ocre sobre acero** (`plate` con `paint`): en toda máquina, la pieza que trabaja va enmarcada en ocre.
3. **Foco estanco** (`lamp`, 8×5): visera clara y lente cálida.

## 3. Paleta

64 colores en `tools/art/palette.json` (también `palette.gpl`). El tono 0 es el más oscuro.

- Los colores se piden por nombre (`slate2`); uno inexistente da error.
- Las sombras van hacia azul o violeta y las luces hacia crema.
- Máximo orientativo por sprite: 16 colores; 24 en máquinas de 48 px o más.
- **Reservados:** `energy`, `ok`, `warn`, `danger` y `select` nunca decoran.
- `flame` solo aparece en lámparas, hornos y calor.
- Ningún estado se comunica solo con color: `ok` y `danger` se acercan con deuteranopia, y `warn` se parece a `flame2`.

## 4. Luz y sombra

- Luz de **arriba a la izquierda**. En chapas: arista superior de 1 px con 2 tonos más en acero o 1 más en pintura; izquierda, 1 más; derecha y abajo, 1 menos.
- Los sprites se dibujan con luz neutra. Lámparas, visores, hornos y cristales van además en la capa `_emissive`.
- El halo ilumina **bloques de roca enteros**, no un círculo. Es la referencia para la luz del motor.
- Sin sombra proyectada dentro del sprite.

## 5. Contorno

| Elemento | Regla |
|---|---|
| Máquinas, personajes, objetos, cristales | 1 px con el **tono 0 de la rampa vecina** (`Canvas.outline`). Nunca negro uniforme |
| Terreno | Sin contorno. Labio superior `4`, luego `3`; borde inferior `0` |
| Yacimientos | La roca se hunde a tono 0 abajo y a la derecha (`halo`) |
| Agua, fondos, musgo, efectos | Sin contorno |

## 6. Profundidad y jerarquía

1. **Pared lejana:** bloques al doble de tamaño, tonos 0 y 1, juntas `carbon0`.
2. **Capa media:** columnas y arcos, tonos 0 a 2.
3. **Terreno:** a menos de 7 px del aire, base tono 2; más adentro, base tono 1. El interior queda en reposo.
4. **Máquinas, personajes y objetos:** rango completo y colores cálidos.
5. **Interfaz:** fondos planos `carbon1` y `carbon2`, borde de 1 px y esquinas recortadas.

En escala de grises, una máquina siempre debe destacar sobre el terreno.

## 7. Materiales

| Material | Rampa | Forma y textura |
|---|---|---|
| Roca | la del estrato | Bloques desiguales con cara clara, frente y cara oscura; junta de 1 px |
| Tierra | `soil` | Bloques redondeados y pequeños, con piedrecitas |
| Grava y arena | `soil`, `sand` | Cantos de 3 a 4 px; ondas horizontales |
| Metal | `steel` | Liso, tornillo en diagonal (`bolt`), brillo al 30 % en cilindros |
| Pintura ocre | `paint` | Lisa, enmarcada en metal |
| Óxido | `paint` 0 y 1 | En valles y juntas, nunca en el centro de una chapa |
| Madera | `soil` 1 a 4 | Fibra curva a lo largo de la pieza |
| Hormigón | `sand` 0 a 2 | Liso, junta cada 16 px |
| Cristal | `crystal` | Prismas en abanico desde una raíz; tres caras y reflejo |
| Agua | `water` | Línea de 1 px, reflejo de lo que hay encima, roto en bandas |
| Vidrio | `water` o luz interior | Un grupo claro arriba a la izquierda |
| Goma y cable | `carbon` | Mate; con corriente, pulso de 4 px cada 14 |
| Musgo | `moss` | Cojín claro arriba y flecos de 1 a 6 px |

**Minerales, por forma y color:** hierro = riñones metálicos con óxido en los valles; cobre = masa nudosa en diagonal con cardenillo; carbón = lentes aplastadas con brillo vítreo; cristal = prismas en abanico. Por diseñar: piedra y arena. Propuestos: azufre, wolframio, platino y geoda térmica.

## 8. Estratos (propuesta)

| Estrato | Rampa | Textura | Formación propia | Luz natural |
|---|---|---|---|---|
| 1. Manto de tierra | `soil`, pardo malva | Grumos y piedrecitas | Raíces colgantes | Ninguna; grietas pálidas cerca de la superficie |
| 2. Pizarra | `slate`, azul | Bloques angulosos inclinados | Lajas en repisa | Cristales violetas |
| 3. Karst inundado | `karst`, verde azulado | Oquedades y goteos verticales | Columnas y estalactitas gruesas | Hongos luminosos |
| 4. Basalto termal | `basalt`, violeta | Columnas verticales con cortes horizontales | Columnas hexagonales | Fisuras geotérmicas |

## 9. Diseño de máquinas

- Se debe poder seguir el recorrido con la vista. Taladro: motor → engranaje → barrena, con el pistón empujando.
- La pieza móvil está a la vista o en una ventana de corte (trituradora).
- Tubos, mangueras y correas salen de un sitio y llegan a otro. Prohibido el tubo decorativo.
- Todas llevan un visor de estado (`display`); las de presión, además, un manómetro (`gauge`).
- Vista lateral pura: solo se ve la cara frontal.
- Progresión: inicial = madera, chapa atornillada y mecanismo abierto. Avanzada = carcasa continua, ventana de vidrio y menos tornillos.

## 10. Donde se encuentran roca e industria

- Toda estructura apoya en una zapata de acero más ancha que la pata.
- En karst, óxido en los 6 px inferiores. En manto de tierra, polvo `soil2` acumulado a la izquierda de la zapata.
- Los cables terminan siempre en un aislador.
- El musgo crece sobre la roca, nunca sobre una máquina en marcha.
