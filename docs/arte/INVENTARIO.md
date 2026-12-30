# Inventario

> Generado por `tools/art/inventory.py`; edita ese archivo, no este.

El proyecto está vacío, así que ningún asset tiene origen `proyecto`. Cada fila es un asset (una hoja PNG o un juego de piezas). El estado sale de `assets/catalog.json`; lo que no está allí es `pendiente`.

## Resumen

| Categoría | P0 | P1 | P2 | Total |
|---|---:|---:|---:|---:|
| 1. Terreno y escenarios | 17 | 8 | 0 | 25 |
| 2. Recursos y depósitos | 18 | 19 | 0 | 37 |
| 3. Maquinaria | 10 | 9 | 2 | 21 |
| 4. Transporte y logística | 8 | 16 | 1 | 25 |
| 5. Energía | 6 | 6 | 0 | 12 |
| 6. Personajes y robots | 8 | 6 | 0 | 14 |
| 7. Elementos ambientales | 12 | 16 | 1 | 29 |
| 8. Efectos visuales | 9 | 5 | 0 | 14 |
| 9. Interfaz y HUD | 15 | 10 | 0 | 25 |
| 10. Iconografía | 12 | 7 | 0 | 19 |
| **Total** | **115** | **102** | **4** | **221** |

Origen: 209 de `encargo` y 12 de `presentación`. Terminados: 33.

## 1. Terreno y escenarios

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `tile_soil_blob47` | Terreno excavable de manto de tierra | encargo | 16x16 | 47 piezas x 9 posiciones del módulo 3x3 | pendiente |  |
| P0 | `tile_slate_blob47` | Terreno excavable de pizarra | encargo | 16x16 | 47 piezas x 9 posiciones del módulo 3x3 | terminado |  |
| P0 | `tile_karst_blob47` | Terreno excavable de karst inundado | encargo | 16x16 | 47 piezas x 9 posiciones del módulo 3x3 | pendiente |  |
| P0 | `tile_basalt_blob47` | Terreno excavable de basalto termal | encargo | 16x16 | 47 piezas x 9 posiciones del módulo 3x3 | pendiente |  |
| P0 | `bg_soil_wall` | Pared de fondo de manto de tierra | encargo | 96x96 | módulo sin costura | pendiente |  |
| P0 | `bg_slate_wall` | Pared de fondo de pizarra | encargo | 96x96 | módulo sin costura | terminado |  |
| P0 | `bg_karst_wall` | Pared de fondo de karst inundado | encargo | 96x96 | módulo sin costura | pendiente |  |
| P0 | `bg_basalt_wall` | Pared de fondo de basalto termal | encargo | 96x96 | módulo sin costura | pendiente |  |
| P1 | `bg_soil_mid` | Columnas y arcos de manto de tierra | encargo | 64x96 | 3 piezas | pendiente |  |
| P1 | `bg_slate_mid` | Columnas y arcos de pizarra | encargo | 64x96 | 3 piezas | terminado |  |
| P1 | `bg_karst_mid` | Columnas y arcos de karst inundado | encargo | 64x96 | 3 piezas | pendiente |  |
| P1 | `bg_basalt_mid` | Columnas y arcos de basalto termal | encargo | 64x96 | 3 piezas | pendiente |  |
| P0 | `tile_gravel_blob47` | Grava | encargo | 16x16 | 47 piezas x 9 posiciones | pendiente |  |
| P0 | `tile_sand_blob47` | Arena | encargo | 16x16 | 47 piezas x 9 posiciones | pendiente |  |
| P0 | `tile_stone_blob47` | Piedra dura | encargo | 16x16 | 47 piezas x 9 posiciones | pendiente |  |
| P0 | `tile_edge_overlay` | Transición entre materiales | encargo | 16x16 | 16 bordes por estrato | pendiente | Superpuesta; evita dibujar cada pareja |
| P0 | `tile_crack_overlay` | Grietas de excavación | encargo | 16x16 | 4 pasos | terminado | Sirve para cualquier roca |
| P0 | `tile_dug_wall` | Pared excavada | encargo | 16x16 | 16 piezas | pendiente | Marca de herramienta sobre el fondo |
| P1 | `deco_cave_mouth` | Boca de caverna natural | encargo | 48x48 | 2 variantes | pendiente |  |
| P0 | `tile_industrial_floor` | Suelo industrial | encargo | 16x16 | 3 piezas + deteriorado | pendiente |  |
| P1 | `tile_reinforced_floor` | Suelo reforzado | encargo | 16x16 | 3 piezas + deteriorado | pendiente |  |
| P0 | `tile_platform` | Plataforma | encargo | 16x16 | izquierda, centro, derecha, sola | pendiente |  |
| P0 | `tile_support_beam` | Entibado de túnel | encargo | 16x16 | poste, dintel, esquinas, base | pendiente | Madera con chapa |
| P1 | `tile_support_steel` | Soporte de acero | encargo | 16x16 | poste, dintel, esquinas, base | pendiente |  |
| P1 | `tile_metal_wall` | Muro y panel metálico | encargo | 16x16 | 16 piezas + deteriorado | pendiente |  |

## 2. Recursos y depósitos

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `ore_iron` | Depósito de hierro | encargo | 32x32 | 3 variaciones, parcial, agotado | terminado |  |
| P0 | `ore_copper` | Depósito de cobre | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente |  |
| P0 | `ore_coal` | Depósito de carbón | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente |  |
| P0 | `ore_stone` | Depósito de piedra | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente |  |
| P0 | `ore_sand` | Depósito de arena | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente |  |
| P0 | `ore_crystal` | Depósito de cristal | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente |  |
| P1 | `ore_sulfur` | Depósito de azufre | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `ore_tungsten` | Depósito de wolframio | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `ore_platinum` | Depósito de platino | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `ore_geode` | Depósito de geoda térmica | encargo | 32x32 | 3 variaciones, parcial, agotado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_iron_crushed` | Hierro, triturado | encargo | 16x16 | 1 | terminado |  |
| P1 | `item_copper_crushed` | Cobre, triturado | encargo | 16x16 | 1 | pendiente |  |
| P1 | `item_coal_crushed` | Carbón, triturado | encargo | 16x16 | 1 | pendiente |  |
| P1 | `item_sulfur_crushed` | Azufre, triturado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_tungsten_crushed` | Wolframio, triturado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_platinum_crushed` | Platino, triturado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_geode_crushed` | Geoda térmica, triturado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P0 | `item_iron_raw` | Hierro, extraído | encargo | 16x16 | 1 | terminado |  |
| P0 | `item_copper_raw` | Cobre, extraído | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_coal_raw` | Carbón, extraído | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_stone_raw` | Piedra, extraído | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_sand_raw` | Arena, extraído | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_crystal_raw` | Cristal, extraído | encargo | 16x16 | 1 | pendiente |  |
| P1 | `item_sulfur_raw` | Azufre, extraído | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_tungsten_raw` | Wolframio, extraído | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_platinum_raw` | Platino, extraído | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_geode_raw` | Geoda térmica, extraído | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P0 | `item_iron_processed` | Hierro, procesado | encargo | 16x16 | 1 | terminado |  |
| P0 | `item_copper_processed` | Cobre, procesado | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_coal_processed` | Carbón, procesado | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_stone_processed` | Piedra, procesado | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_sand_processed` | Arena, procesado | encargo | 16x16 | 1 | pendiente |  |
| P0 | `item_crystal_processed` | Cristal, procesado | encargo | 16x16 | 1 | pendiente |  |
| P1 | `item_sulfur_processed` | Azufre, procesado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_tungsten_processed` | Wolframio, procesado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_platinum_processed` | Platino, procesado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `item_geode_processed` | Geoda térmica, procesado | encargo | 16x16 | 1 | pendiente | Nombre aprobado el 2026-12-30 |

## 3. Maquinaria

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `machine_drill` | Taladro | encargo | 48x64 | 7 estados | terminado | Barrena, engranaje y pistón |
| P1 | `machine_excavator` | Excavadora | encargo | 64x48 | 7 estados | pendiente | Rueda de cangilones |
| P1 | `machine_extractor` | Extractor | encargo | 48x64 | 7 estados | pendiente | Émbolo |
| P0 | `machine_crusher` | Trituradora | encargo | 48x48 | 7 estados | terminado | Mandíbulas |
| P0 | `machine_smelter` | Fundición | encargo | 48x64 | 7 estados | pendiente | Crisol que vuelca |
| P1 | `machine_processor` | Procesadora | encargo | 48x48 | 7 estados | pendiente | Tambor giratorio |
| P1 | `machine_sorter` | Clasificadora | encargo | 48x32 | 7 estados | pendiente | Aleta que desvía |
| P1 | `machine_separator` | Separador | encargo | 48x48 | 7 estados | pendiente | Criba vibratoria |
| P1 | `machine_assembler` | Ensambladora | encargo | 48x48 | 7 estados | pendiente | Brazo articulado |
| P1 | `machine_compressor` | Compresor | encargo | 32x32 | 7 estados | pendiente | Volante y pistón |
| P0 | `machine_pump` | Bomba | encargo | 32x32 | 7 estados | pendiente | Balancín |
| P1 | `machine_cooler` | Refrigerador | encargo | 32x48 | 7 estados | pendiente | Serpentín y aspa |
| P0 | `machine_fan` | Ventilador | encargo | 32x32 | 7 estados | pendiente | Aspas |
| P1 | `machine_maintenance` | Estación de mantenimiento | encargo | 48x48 | 6 estados | pendiente | Pórtico con pinza |
| P0 | `machine_storage` | Almacén | encargo | 48x48 | 4 niveles de llenado | pendiente | Compuerta; se referencia desde logística |
| P2 | `machine_drill_advanced` | Taladro sellado | encargo | 48x64 | 7 estados | pendiente | Progresión visual |
| P2 | `machine_smelter_advanced` | Fundición sellada | encargo | 48x64 | 7 estados | pendiente | Progresión visual |
| P0 | `overlay_damage` | Capa de daños | encargo | 32x32 y 48x48 | 2 tamaños | pendiente | Compartida |
| P0 | `overlay_maintenance` | Panel abierto y señal | encargo | 32x32 y 48x48 | 2 tamaños | pendiente | Compartida |
| P0 | `machine_ports` | Bocas de entrada y salida | encargo | 16x16 | 4 medios x 2 sentidos x 4 lados | pendiente | Compartida |
| P0 | `ui_status_lights` | Luces de estado | encargo | 8x8 | 7 estados x 2 frames | terminado | Compartida |

## 4. Transporte y logística

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `belt_basic_straight` | Cinta recta | encargo | 16x16 | 4 orientaciones x 8 frames | terminado | Horizontal y vertical con tacos |
| P0 | `belt_basic_curve` | Cinta curva | encargo | 16x16 | 8 giros x 8 frames | terminado |  |
| P0 | `belt_support` | Soporte de cinta | presentación | 16x16 | 3 piezas | terminado |  |
| P0 | `belt_ramp` | Rampa de cinta | encargo | 16x32 | 4 x 8 frames | pendiente | Vista lateral |
| P0 | `belt_basic_end` | Inicio y final de cinta | encargo | 16x16 | 4 x 2 x 8 frames | terminado |  |
| P1 | `belt_side_join` | Unión lateral | encargo | 16x16 | 4 x 8 frames | pendiente |  |
| P1 | `belt_splitter` | Divisor | encargo | 32x16 | 2 x 8 frames | pendiente |  |
| P1 | `belt_merger` | Fusionador | encargo | 32x16 | 2 x 8 frames | pendiente |  |
| P1 | `belt_crossing` | Cruce de cintas | encargo | 16x16 | 8 frames | pendiente |  |
| P1 | `belt_distributor` | Distribuidor | encargo | 32x32 | 8 frames | pendiente |  |
| P0 | `pipe_basic` | Tubería | encargo | 16x16 | 16 conexiones + cruce | pendiente |  |
| P1 | `pipe_valve` | Válvula | encargo | 16x16 | abierta y cerrada x 2 ejes | pendiente |  |
| P1 | `pipe_wall_pass` | Paso de tubería por pared | encargo | 16x16 | 2 ejes | pendiente |  |
| P1 | `duct_basic` | Conducto de aire | encargo | 16x16 | 16 conexiones + cruce | pendiente |  |
| P1 | `duct_wall_pass` | Paso de conducto por pared | encargo | 16x16 | 2 ejes | pendiente |  |
| P0 | `elevator_cabin` | Cabina de elevador | encargo | 32x32 | parada, puertas x 4 frames | pendiente |  |
| P0 | `elevator_shaft` | Guía, polea y tope de elevador | encargo | 32x16 | 3 piezas | pendiente |  |
| P1 | `elevator_freight` | Elevador de carga | encargo | 48x32 | vacío y cargado | pendiente |  |
| P1 | `rail_basic` | Riel | encargo | 16x16 | recta, 2 pendientes, 2 transiciones, tope | pendiente |  |
| P1 | `rail_switch` | Desvío de riel | encargo | 32x16 | 2 posiciones x 2 sentidos | pendiente |  |
| P1 | `rail_crossing` | Cruce de rieles | encargo | 16x16 | 1 | pendiente |  |
| P1 | `wagon_basic` | Vagón | encargo | 32x24 | 3 ángulos x 4 frames de rueda | pendiente |  |
| P1 | `wagon_load` | Carga de vagón | encargo | 32x24 | 2 niveles por recurso | pendiente | Superpuesta |
| P1 | `station_loading` | Estación de carga | encargo | 48x48 | inactiva, cargando x 6 frames | pendiente |  |
| P2 | `transfer_arm` | Brazo de transferencia | encargo | 32x32 | 8 frames | pendiente |  |

## 5. Energía

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `power_generator` | Generador | encargo | 48x48 | 7 estados | terminado | Pistones y volante |
| P0 | `power_cable` | Cable fijo | encargo | 16x16 | 16 conexiones + cruce x sin y con corriente | terminado |  |
| P1 | `power_cable_overload` | Cable sobrecargado | encargo | 16x16 | 17 piezas x 2 frames | pendiente | Depende de si hay sobrecarga |
| P0 | `power_cable_hanging` | Cable tendido | encargo | paramétrico | catenaria: algoritmo + 1 textura | terminado |  |
| P0 | `power_connector` | Conector | encargo | 16x16 | con y sin corriente | pendiente |  |
| P0 | `power_pole` | Poste | encargo | 16x48 | con y sin corriente | terminado |  |
| P1 | `power_tower` | Torre eléctrica | encargo | 32x64 | con y sin corriente | pendiente |  |
| P0 | `power_battery` | Batería | encargo | 32x32 | 5 niveles de carga | pendiente |  |
| P1 | `power_transformer` | Transformador | encargo | 32x32 | 7 estados | pendiente |  |
| P1 | `power_distributor` | Distribuidor eléctrico | encargo | 32x32 | 7 estados | pendiente |  |
| P1 | `power_indicator` | Indicador energético | encargo | 16x16 | sin, baja, normal, alta | pendiente |  |
| P1 | `power_emergency` | Sistema de emergencia | encargo | 32x32 | reposo y activo x 4 frames | pendiente |  |

## 6. Personajes y robots

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `player_idle` | Minero, reposo | encargo | 32x32 | 4 frames | terminado |  |
| P0 | `player_run` | Minero, movimiento | encargo | 32x32 | 8 frames | terminado |  |
| P0 | `player_dig` | Minero, excavación | encargo | 32x32 | 6 frames x 3 direcciones | pendiente |  |
| P0 | `player_interact` | Minero, interacción | encargo | 32x32 | 4 frames | pendiente |  |
| P1 | `player_carry` | Minero, transporte | encargo | 32x32 | 8 frames | pendiente |  |
| P0 | `player_hurt` | Minero, daño | encargo | 32x32 | 2 frames | pendiente |  |
| P1 | `player_repair` | Minero, reparación | encargo | 32x32 | 6 frames | pendiente |  |
| P0 | `player_tool_layer` | Herramientas en capa | encargo | 32x32 | pico, taladro de mano, soldador | pendiente |  |
| P0 | `player_jump` | Minero, salto y caída | encargo | 32x32 | 2 + 2 frames | pendiente | Pendiente: solo si hay salto |
| P1 | `player_climb` | Minero, escalada | encargo | 32x32 | 4 frames | pendiente | Pendiente: solo si hay escalada |
| P0 | `robot_miner` | Robot minero | encargo | 32x32 | reposo, movimiento, excavación, daño | pendiente | Bajo, con orugas |
| P1 | `robot_carrier` | Robot transportador | encargo | 32x32 | reposo, movimiento, carga, daño | pendiente | Ancho, con caja |
| P1 | `robot_maintenance` | Robot de mantenimiento | encargo | 32x32 | reposo, movimiento, reparación, daño | pendiente | Alto, con pinza |
| P1 | `drone_basic` | Dron | encargo | 16x16 | vuelo, trabajo, daño | pendiente | Dos rotores |

## 7. Elementos ambientales

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `water_surface` | Superficie de agua | encargo | 16x16 | 8 frames | pendiente | El reflejo real necesita shader; sin él, reflejo dibujado |
| P0 | `deco_moss_overlay` | Musgo colgante | encargo | 16x16 | 6 piezas | terminado | Superpuesto al labio |
| P0 | `water_body` | Cuerpo de agua | encargo | 16x16 | 3 profundidades | pendiente |  |
| P1 | `water_fall` | Caída de agua | encargo | 16x16 | inicio, tramo, impacto x 6 frames | pendiente |  |
| P1 | `water_puddle` | Charco | encargo | 32x8 | 2 variantes x 4 frames | pendiente |  |
| P1 | `deco_lake_shore` | Orilla de lago | encargo | 16x16 | 4 piezas | pendiente |  |
| P0 | `deco_soil_stalactite` | Estalactitas de manto de tierra | encargo | 16x32 | 4 variantes | pendiente |  |
| P0 | `deco_slate_stalactite` | Estalactitas de pizarra | encargo | 16x32 | 4 variantes | terminado |  |
| P0 | `deco_karst_stalactite` | Estalactitas de karst inundado | encargo | 16x32 | 4 variantes | pendiente |  |
| P0 | `deco_basalt_stalactite` | Estalactitas de basalto termal | encargo | 16x32 | 4 variantes | pendiente |  |
| P0 | `deco_soil_stalagmite` | Estalagmitas de manto de tierra | encargo | 16x32 | 4 variantes | pendiente |  |
| P0 | `deco_slate_stalagmite` | Estalagmitas de pizarra | encargo | 16x32 | 4 variantes | terminado |  |
| P0 | `deco_karst_stalagmite` | Estalagmitas de karst inundado | encargo | 16x32 | 4 variantes | pendiente |  |
| P0 | `deco_basalt_stalagmite` | Estalagmitas de basalto termal | encargo | 16x32 | 4 variantes | pendiente |  |
| P1 | `deco_soil_formation` | Formación rocosa de manto de tierra | encargo | 32x32 | 2 variantes | pendiente |  |
| P1 | `deco_slate_formation` | Formación rocosa de pizarra | encargo | 32x32 | 2 variantes | terminado |  |
| P1 | `deco_karst_formation` | Formación rocosa de karst inundado | encargo | 32x32 | 2 variantes | pendiente |  |
| P1 | `deco_basalt_formation` | Formación rocosa de basalto termal | encargo | 32x32 | 2 variantes | pendiente |  |
| P1 | `deco_soil_rocks` | Rocas desprendidas de manto de tierra | encargo | 16x16 | 3 variantes | pendiente |  |
| P1 | `deco_slate_rocks` | Rocas desprendidas de pizarra | encargo | 16x16 | 3 variantes | terminado |  |
| P1 | `deco_karst_rocks` | Rocas desprendidas de karst inundado | encargo | 16x16 | 3 variantes | pendiente |  |
| P1 | `deco_basalt_rocks` | Rocas desprendidas de basalto termal | encargo | 16x16 | 3 variantes | pendiente |  |
| P1 | `deco_plants` | Vegetación subterránea | encargo | 16x16 | 4 variantes | pendiente |  |
| P1 | `deco_mushrooms` | Hongos | encargo | 16x16 | 4 variantes | pendiente |  |
| P0 | `deco_crystal_glow` | Cristales luminosos | encargo | 32x32 | 3 variantes + emisivo | terminado |  |
| P1 | `deco_geothermal_vent` | Fuente geotérmica | encargo | 32x32 | reposo, erupción x 8 frames | pendiente |  |
| P1 | `deco_damp_overlay` | Zona de humedad | encargo | 16x16 | 4 piezas | pendiente | Superpuesta |
| P1 | `deco_mineral_crust` | Costra mineral | encargo | 16x16 | 3 variantes | pendiente |  |
| P2 | `deco_roots` | Raíces colgantes | encargo | 16x32 | 3 variantes | pendiente |  |

## 8. Efectos visuales

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `fx_sparks` | Chispas | encargo | 16x16 | 6 frames | terminado |  |
| P0 | `fx_dust_small` | Polvo pequeño | encargo | 16x16 | 6 frames | terminado |  |
| P1 | `fx_dust_large` | Polvo grande | encargo | 32x32 | 8 frames | pendiente |  |
| P0 | `fx_dig_burst` | Partículas de excavación | encargo | 32x32 | 6 frames por estrato | pendiente |  |
| P0 | `fx_rock_fragments` | Fragmentos de roca | encargo | 8x8 | 3 por material | pendiente |  |
| P0 | `fx_smoke` | Humo | encargo | 16x32 | 8 frames | pendiente | Se usa también en ambiente |
| P0 | `fx_steam` | Vapor inofensivo | encargo | 16x32 | 8 frames | pendiente | Claro, sube recto |
| P0 | `fx_gas_toxic` | Gas peligroso | encargo | 32x32 | 8 frames | pendiente | Bajo, con burbujas y borde marcado |
| P1 | `fx_flash` | Destello | encargo | 16x16 | 5 frames | pendiente |  |
| P1 | `fx_processing` | Procesamiento | encargo | 16x16 | 6 frames | pendiente |  |
| P0 | `fx_electric` | Electricidad | encargo | 16x32 | 6 frames | pendiente |  |
| P0 | `fx_light_masks` | Máscaras de luz | encargo | 64x64 a 192x192 | cono, círculo, horno | pendiente | Alfa parcial declarado |
| P1 | `fx_water_drip` | Goteo | encargo | 8x16 | 6 frames | pendiente |  |
| P1 | `fx_heat_glow` | Brillo de máquina activa | encargo | 32x32 | 4 frames | pendiente |  |

## 9. Interfaz y HUD

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `ui_window` | Ventana de 9 cortes | encargo | 24x24 | normal y con título | terminado |  |
| P0 | `ui_panel` | Panel de 9 cortes | encargo | 24x24 | normal, hundido, resaltado | pendiente |  |
| P0 | `ui_button` | Botón de 9 cortes | encargo | 24x16 | 5 estados | terminado |  |
| P0 | `ui_slot` | Ranura de inventario | encargo | 20x20 | 4 estados | terminado |  |
| P0 | `ui_hotbar` | Barra de herramientas | encargo | 20x20 | marco y selección | pendiente |  |
| P0 | `ui_build_panel` | Panel de construcción | encargo | a medida | montaje | pendiente |  |
| P0 | `ui_machine_panel` | Panel de máquina | encargo | a medida | montaje | pendiente |  |
| P1 | `ui_production_panel` | Panel de producción | encargo | a medida | montaje | pendiente |  |
| P1 | `ui_energy_panel` | Panel de energía | encargo | a medida | montaje | pendiente |  |
| P1 | `ui_map_frame` | Marco de mapa y marcadores | encargo | a medida | marco + 8 marcadores | pendiente |  |
| P1 | `ui_minimap` | Minimapa | encargo | 64x64 | marco + puntos | pendiente |  |
| P0 | `ui_env_gauges` | Indicadores ambientales | encargo | 32x8 | temperatura, gas, humedad, profundidad | pendiente |  |
| P0 | `ui_alert` | Alertas | encargo | 24x24 | información, advertencia, peligro | pendiente |  |
| P0 | `ui_progress` | Barra de progreso | presentación | 24x8 | marco y 4 rellenos | pendiente |  |
| P0 | `ui_cursor` | Cursores | presentación | 16x16 | normal, construir, excavar, prohibido | pendiente |  |
| P0 | `ui_selection` | Marco de selección | presentación | 16x16 | 9 cortes x 2 frames | pendiente |  |
| P0 | `ui_ghost` | Fantasma de construcción | presentación | 16x16 | válido e inválido, con trama distinta | pendiente |  |
| P0 | `ui_tooltip` | Ventana de ayuda | presentación | 16x16 | 9 cortes | pendiente |  |
| P0 | `ui_font` | Fuente de píxel propia | presentación | 6x9 | Latín básico y español | pendiente | Sin licencias ajenas |
| P1 | `ui_checkbox` | Casilla | presentación | 12x12 | 4 estados | pendiente |  |
| P1 | `ui_slider` | Deslizador | presentación | 24x8 | carril y tirador x 3 estados | pendiente |  |
| P1 | `ui_tabs` | Pestañas | presentación | 24x16 | activa, inactiva, señalada | pendiente |  |
| P1 | `ui_scrollbar` | Barra de desplazamiento | presentación | 8x24 | carril y tirador x 3 estados | pendiente |  |
| P1 | `ui_separator` | Separadores | presentación | 16x4 | 2 ejes | pendiente |  |
| P1 | `ui_nav` | Elementos de navegación | encargo | 16x16 | flechas, cerrar, volver | pendiente |  |

## 10. Iconografía

| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |
|---|---|---|---|---|---|---|---|
| P0 | `icon_iron` | Icono de hierro | encargo | 16x16 | extraído y procesado | terminado |  |
| P0 | `icon_copper` | Icono de cobre | encargo | 16x16 | extraído y procesado | pendiente |  |
| P0 | `icon_coal` | Icono de carbón | encargo | 16x16 | extraído y procesado | pendiente |  |
| P0 | `icon_stone` | Icono de piedra | encargo | 16x16 | extraído y procesado | pendiente |  |
| P0 | `icon_sand` | Icono de arena | encargo | 16x16 | extraído y procesado | pendiente |  |
| P0 | `icon_crystal` | Icono de cristal | encargo | 16x16 | extraído y procesado | pendiente |  |
| P1 | `icon_sulfur` | Icono de azufre | encargo | 16x16 | extraído y procesado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `icon_tungsten` | Icono de wolframio | encargo | 16x16 | extraído y procesado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `icon_platinum` | Icono de platino | encargo | 16x16 | extraído y procesado | pendiente | Nombre aprobado el 2026-12-30 |
| P1 | `icon_geode` | Icono de geoda térmica | encargo | 16x16 | extraído y procesado | pendiente | Nombre aprobado el 2026-12-30 |
| P0 | `icon_machines` | Iconos de máquinas y energía | encargo | 16x16 | 22 iconos | pendiente |  |
| P0 | `icon_tools` | Iconos de herramientas | encargo | 16x16 | 3 iconos | pendiente |  |
| P0 | `icon_builds` | Iconos de construcciones | encargo | 16x16 | 14 iconos | pendiente |  |
| P0 | `icon_status` | Iconos de estado | encargo | 8x8 | 7 iconos | pendiente | Uno por estado de máquina |
| P0 | `icon_warnings` | Iconos de advertencia | encargo | 16x16 | 8 iconos | pendiente | Forma exterior común |
| P0 | `icon_actions` | Iconos de acción | encargo | 16x16 | 12 iconos | pendiente |  |
| P1 | `icon_categories` | Iconos de categoría | encargo | 16x16 | 10 iconos | pendiente |  |
| P1 | `icon_environment` | Iconos de sistemas ambientales | encargo | 16x16 | 6 iconos | pendiente |  |
| P1 | `icon_technologies` | Iconos de tecnologías | encargo | 16x16 | por definir | pendiente | Falta la lista de tecnologías del juego |
