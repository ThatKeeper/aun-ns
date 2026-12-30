"""Inventario previsto. Genera docs/arte/INVENTARIO.md. Uso: python tools/art/inventory.py
Línea: prioridad | id | nombre | tamaño de frame | estados, frames o piezas | nota
Origen: 'encargo' salvo que la nota empiece por '@' (= presentación)."""
import json, os
from collections import Counter
from core import ROOT

E7 = "7 estados"
DATA = {
"1. Terreno y escenarios": """
P0|tile_{e}_blob47|Terreno excavable de {E}|16x16|47 piezas x 9 posiciones del módulo 3x3|*estratos
P0|bg_{e}_wall|Pared de fondo de {E}|96x96|módulo sin costura|*estratos
P1|bg_{e}_mid|Columnas y arcos de {E}|64x96|3 piezas|*estratos
P0|tile_gravel_blob47|Grava|16x16|47 piezas x 9 posiciones|
P0|tile_sand_blob47|Arena|16x16|47 piezas x 9 posiciones|
P0|tile_stone_blob47|Piedra dura|16x16|47 piezas x 9 posiciones|
P0|tile_edge_overlay|Transición entre materiales|16x16|16 bordes por estrato|Superpuesta; evita dibujar cada pareja
P0|tile_crack_overlay|Grietas de excavación|16x16|4 pasos|Sirve para cualquier roca
P0|tile_dug_wall|Pared excavada|16x16|16 piezas|Marca de herramienta sobre el fondo
P1|deco_cave_mouth|Boca de caverna natural|48x48|2 variantes|
P0|tile_industrial_floor|Suelo industrial|16x16|3 piezas + deteriorado|
P1|tile_reinforced_floor|Suelo reforzado|16x16|3 piezas + deteriorado|
P0|tile_platform|Plataforma|16x16|izquierda, centro, derecha, sola|
P0|tile_support_beam|Entibado de túnel|16x16|poste, dintel, esquinas, base|Madera con chapa
P1|tile_support_steel|Soporte de acero|16x16|poste, dintel, esquinas, base|
P1|tile_metal_wall|Muro y panel metálico|16x16|16 piezas + deteriorado|
""",
"2. Recursos y depósitos": """
P0|ore_{r}|Depósito de {R}|32x32|3 variaciones, parcial, agotado|*recursos
P1|item_{r}_crushed|{R}, triturado|16x16|1|*minerales
P0|item_{r}_raw|{R}, extraído|16x16|1|*recursos
P0|item_{r}_processed|{R}, procesado|16x16|1|*recursos
""",
"3. Maquinaria": """
P0|machine_drill|Taladro|48x64|7 estados|Barrena, engranaje y pistón
P1|machine_excavator|Excavadora|64x48|7 estados|Rueda de cangilones
P1|machine_extractor|Extractor|48x64|7 estados|Émbolo
P0|machine_crusher|Trituradora|48x48|7 estados|Mandíbulas
P0|machine_smelter|Fundición|48x64|7 estados|Crisol que vuelca
P1|machine_processor|Procesadora|48x48|7 estados|Tambor giratorio
P1|machine_sorter|Clasificadora|48x32|7 estados|Aleta que desvía
P1|machine_separator|Separador|48x48|7 estados|Criba vibratoria
P1|machine_assembler|Ensambladora|48x48|7 estados|Brazo articulado
P1|machine_compressor|Compresor|32x32|7 estados|Volante y pistón
P0|machine_pump|Bomba|32x32|7 estados|Balancín
P1|machine_cooler|Refrigerador|32x48|7 estados|Serpentín y aspa
P0|machine_fan|Ventilador|32x32|7 estados|Aspas
P1|machine_maintenance|Estación de mantenimiento|48x48|6 estados|Pórtico con pinza
P0|machine_storage|Almacén|48x48|4 niveles de llenado|Compuerta; se referencia desde logística
P2|machine_drill_advanced|Taladro sellado|48x64|7 estados|Progresión visual
P2|machine_smelter_advanced|Fundición sellada|48x64|7 estados|Progresión visual
P0|overlay_damage|Capa de daños|32x32 y 48x48|2 tamaños|Compartida
P0|overlay_maintenance|Panel abierto y señal|32x32 y 48x48|2 tamaños|Compartida
P0|machine_ports|Bocas de entrada y salida|16x16|4 medios x 2 sentidos x 4 lados|Compartida
P0|ui_status_lights|Luces de estado|8x8|7 estados x 2 frames|Compartida
""",
"4. Transporte y logística": """
P0|belt_basic_straight|Cinta recta|16x16|4 orientaciones x 8 frames|Horizontal y vertical con tacos
P0|belt_basic_curve|Cinta curva|16x16|8 giros x 8 frames|
P0|belt_support|Soporte de cinta|16x16|3 piezas|@
P0|belt_ramp|Rampa de cinta|16x32|4 x 8 frames|Vista lateral
P0|belt_basic_end|Inicio y final de cinta|16x16|4 x 2 x 8 frames|
P1|belt_side_join|Unión lateral|16x16|4 x 8 frames|
P1|belt_splitter|Divisor|32x16|2 x 8 frames|
P1|belt_merger|Fusionador|32x16|2 x 8 frames|
P1|belt_crossing|Cruce de cintas|16x16|8 frames|
P1|belt_distributor|Distribuidor|32x32|8 frames|
P0|pipe_basic|Tubería|16x16|16 conexiones + cruce|
P1|pipe_valve|Válvula|16x16|abierta y cerrada x 2 ejes|
P1|pipe_wall_pass|Paso de tubería por pared|16x16|2 ejes|
P1|duct_basic|Conducto de aire|16x16|16 conexiones + cruce|
P1|duct_wall_pass|Paso de conducto por pared|16x16|2 ejes|
P0|elevator_cabin|Cabina de elevador|32x32|parada, puertas x 4 frames|
P0|elevator_shaft|Guía, polea y tope de elevador|32x16|3 piezas|
P1|elevator_freight|Elevador de carga|48x32|vacío y cargado|
P1|rail_basic|Riel|16x16|recta, 2 pendientes, 2 transiciones, tope|
P1|rail_switch|Desvío de riel|32x16|2 posiciones x 2 sentidos|
P1|rail_crossing|Cruce de rieles|16x16|1|
P1|wagon_basic|Vagón|32x24|3 ángulos x 4 frames de rueda|
P1|wagon_load|Carga de vagón|32x24|2 niveles por recurso|Superpuesta
P1|station_loading|Estación de carga|48x48|inactiva, cargando x 6 frames|
P2|transfer_arm|Brazo de transferencia|32x32|8 frames|
""",
"5. Energía": """
P0|power_generator|Generador|48x48|7 estados|Pistones y volante
P0|power_cable|Cable fijo|16x16|16 conexiones + cruce x sin y con corriente|
P1|power_cable_overload|Cable sobrecargado|16x16|17 piezas x 2 frames|Depende de si hay sobrecarga
P0|power_cable_hanging|Cable tendido|paramétrico|catenaria: algoritmo + 1 textura|
P0|power_connector|Conector|16x16|con y sin corriente|
P0|power_pole|Poste|16x48|con y sin corriente|
P1|power_tower|Torre eléctrica|32x64|con y sin corriente|
P0|power_battery|Batería|32x32|5 niveles de carga|
P1|power_transformer|Transformador|32x32|7 estados|
P1|power_distributor|Distribuidor eléctrico|32x32|7 estados|
P1|power_indicator|Indicador energético|16x16|sin, baja, normal, alta|
P1|power_emergency|Sistema de emergencia|32x32|reposo y activo x 4 frames|
""",
"6. Personajes y robots": """
P0|player_idle|Minero, reposo|32x32|4 frames|
P0|player_run|Minero, movimiento|32x32|8 frames|
P0|player_dig|Minero, excavación|32x32|6 frames x 3 direcciones|
P0|player_interact|Minero, interacción|32x32|4 frames|
P1|player_carry|Minero, transporte|32x32|8 frames|
P0|player_hurt|Minero, daño|32x32|2 frames|
P1|player_repair|Minero, reparación|32x32|6 frames|
P0|player_tool_layer|Herramientas en capa|32x32|pico, taladro de mano, soldador|
P0|player_jump|Minero, salto y caída|32x32|2 + 2 frames|Pendiente: solo si hay salto
P1|player_climb|Minero, escalada|32x32|4 frames|Pendiente: solo si hay escalada
P0|robot_miner|Robot minero|32x32|reposo, movimiento, excavación, daño|Bajo, con orugas
P1|robot_carrier|Robot transportador|32x32|reposo, movimiento, carga, daño|Ancho, con caja
P1|robot_maintenance|Robot de mantenimiento|32x32|reposo, movimiento, reparación, daño|Alto, con pinza
P1|drone_basic|Dron|16x16|vuelo, trabajo, daño|Dos rotores
""",
"7. Elementos ambientales": """
P0|water_surface|Superficie de agua|16x16|8 frames|El reflejo real necesita shader; sin él, reflejo dibujado
P0|deco_moss_overlay|Musgo colgante|16x16|6 piezas|Superpuesto al labio
P0|water_body|Cuerpo de agua|16x16|3 profundidades|
P1|water_fall|Caída de agua|16x16|inicio, tramo, impacto x 6 frames|
P1|water_puddle|Charco|32x8|2 variantes x 4 frames|
P1|deco_lake_shore|Orilla de lago|16x16|4 piezas|
P0|deco_{e}_stalactite|Estalactitas de {E}|16x32|4 variantes|*estratos
P0|deco_{e}_stalagmite|Estalagmitas de {E}|16x32|4 variantes|*estratos
P1|deco_{e}_formation|Formación rocosa de {E}|32x32|2 variantes|*estratos
P1|deco_{e}_rocks|Rocas desprendidas de {E}|16x16|3 variantes|*estratos
P1|deco_plants|Vegetación subterránea|16x16|4 variantes|
P1|deco_mushrooms|Hongos|16x16|4 variantes|
P0|deco_crystal_glow|Cristales luminosos|32x32|3 variantes + emisivo|
P1|deco_geothermal_vent|Fuente geotérmica|32x32|reposo, erupción x 8 frames|
P1|deco_damp_overlay|Zona de humedad|16x16|4 piezas|Superpuesta
P1|deco_mineral_crust|Costra mineral|16x16|3 variantes|
P2|deco_roots|Raíces colgantes|16x32|3 variantes|
""",
"8. Efectos visuales": """
P0|fx_sparks|Chispas|16x16|6 frames|
P0|fx_dust_small|Polvo pequeño|16x16|6 frames|
P1|fx_dust_large|Polvo grande|32x32|8 frames|
P0|fx_dig_burst|Partículas de excavación|32x32|6 frames por estrato|
P0|fx_rock_fragments|Fragmentos de roca|8x8|3 por material|
P0|fx_smoke|Humo|16x32|8 frames|Se usa también en ambiente
P0|fx_steam|Vapor inofensivo|16x32|8 frames|Claro, sube recto
P0|fx_gas_toxic|Gas peligroso|32x32|8 frames|Bajo, con burbujas y borde marcado
P1|fx_flash|Destello|16x16|5 frames|
P1|fx_processing|Procesamiento|16x16|6 frames|
P0|fx_electric|Electricidad|16x32|6 frames|
P0|fx_light_masks|Máscaras de luz|64x64 a 192x192|cono, círculo, horno|Alfa parcial declarado
P1|fx_water_drip|Goteo|8x16|6 frames|
P1|fx_heat_glow|Brillo de máquina activa|32x32|4 frames|
""",
"9. Interfaz y HUD": """
P0|ui_window|Ventana de 9 cortes|24x24|normal y con título|
P0|ui_panel|Panel de 9 cortes|24x24|normal, hundido, resaltado|
P0|ui_button|Botón de 9 cortes|24x16|5 estados|
P0|ui_slot|Ranura de inventario|20x20|4 estados|
P0|ui_hotbar|Barra de herramientas|20x20|marco y selección|
P0|ui_build_panel|Panel de construcción|a medida|montaje|
P0|ui_machine_panel|Panel de máquina|a medida|montaje|
P1|ui_production_panel|Panel de producción|a medida|montaje|
P1|ui_energy_panel|Panel de energía|a medida|montaje|
P1|ui_map_frame|Marco de mapa y marcadores|a medida|marco + 8 marcadores|
P1|ui_minimap|Minimapa|64x64|marco + puntos|
P0|ui_env_gauges|Indicadores ambientales|32x8|temperatura, gas, humedad, profundidad|
P0|ui_alert|Alertas|24x24|información, advertencia, peligro|
P0|ui_progress|Barra de progreso|24x8|marco y 4 rellenos|@
P0|ui_cursor|Cursores|16x16|normal, construir, excavar, prohibido|@
P0|ui_selection|Marco de selección|16x16|9 cortes x 2 frames|@
P0|ui_ghost|Fantasma de construcción|16x16|válido e inválido, con trama distinta|@
P0|ui_tooltip|Ventana de ayuda|16x16|9 cortes|@
P0|ui_font|Fuente de píxel propia|6x9|Latín básico y español|@Sin licencias ajenas
P1|ui_checkbox|Casilla|12x12|4 estados|@
P1|ui_slider|Deslizador|24x8|carril y tirador x 3 estados|@
P1|ui_tabs|Pestañas|24x16|activa, inactiva, señalada|@
P1|ui_scrollbar|Barra de desplazamiento|8x24|carril y tirador x 3 estados|@
P1|ui_separator|Separadores|16x4|2 ejes|@
P1|ui_nav|Elementos de navegación|16x16|flechas, cerrar, volver|
""",
"10. Iconografía": """
P0|icon_{r}|Icono de {R}|16x16|extraído y procesado|*recursos
P0|icon_machines|Iconos de máquinas y energía|16x16|22 iconos|
P0|icon_tools|Iconos de herramientas|16x16|3 iconos|
P0|icon_builds|Iconos de construcciones|16x16|14 iconos|
P0|icon_status|Iconos de estado|8x8|7 iconos|Uno por estado de máquina
P0|icon_warnings|Iconos de advertencia|16x16|8 iconos|Forma exterior común
P0|icon_actions|Iconos de acción|16x16|12 iconos|
P1|icon_categories|Iconos de categoría|16x16|10 iconos|
P1|icon_environment|Iconos de sistemas ambientales|16x16|6 iconos|
P1|icon_technologies|Iconos de tecnologías|16x16|por definir|Falta la lista de tecnologías del juego
""",
}
STRATA = [("soil", "manto de tierra"), ("slate", "pizarra"), ("karst", "karst inundado"), ("basalt", "basalto termal")]
RES = [("iron", "hierro", 1), ("copper", "cobre", 1), ("coal", "carbón", 1), ("stone", "piedra", 1), ("sand", "arena", 1), ("crystal", "cristal", 1),
       ("sulfur", "azufre", 0), ("tungsten", "wolframio", 0), ("platinum", "platino", 0), ("geode", "geoda térmica", 0)]


def rows():
    for cat, txt in DATA.items():
        for line in txt.strip().splitlines():
            p, i, n, size, st, note = line.split("|")
            org = "presentación" if note.startswith("@") else "encargo"
            if note == "*estratos":
                for e, E in STRATA: yield cat, p, i.format(e=e), n.format(E=E), org, size, st, ""
            elif note in ("*recursos", "*minerales"):
                for r, R, ok in RES:
                    if note == "*minerales" and r in ("stone", "sand", "crystal"): continue
                    nm = n.format(R=R); yield cat, p if ok else "P1", i.format(r=r), nm[0].upper() + nm[1:], org, size, st, "" if ok else "Nombre aprobado el 2026-12-30"
            else: yield cat, p, i, n, org, size, st, note.lstrip("@")


def main():
    cp = os.path.join(ROOT, "assets", "catalog.json")
    done = {a["id"]: a["estado_produccion"] for a in json.load(open(cp, encoding="utf-8"))["assets"]} if os.path.exists(cp) else {}
    R = list(rows()); assert len({r[2] for r in R}) == len(R), "ids repetidos"
    lost = set(done) - {r[2] for r in R}; assert not lost, f"en catálogo y no en inventario: {lost}"
    o = ["# Inventario", "", "> Generado por `tools/art/inventory.py`; edita ese archivo, no este.", "",
         "El proyecto está vacío, así que ningún asset tiene origen `proyecto`. Cada fila es un asset (una hoja PNG o un juego de piezas). El estado sale de `assets/catalog.json`; lo que no está allí es `pendiente`.", "",
         "## Resumen", "", "| Categoría | P0 | P1 | P2 | Total |", "|---|---:|---:|---:|---:|"]
    c = Counter((r[0], r[1]) for r in R)
    for cat in DATA: o.append(f"| {cat} | " + " | ".join(str(c[cat, p]) for p in ("P0", "P1", "P2")) + f" | {sum(c[cat, p] for p in ('P0', 'P1', 'P2'))} |")
    t = Counter(r[1] for r in R); o.append(f"| **Total** | **{t['P0']}** | **{t['P1']}** | **{t['P2']}** | **{len(R)}** |")
    g = Counter(r[4] for r in R); o += ["", f"Origen: {g['encargo']} de `encargo` y {g['presentación']} de `presentación`. Terminados: {sum(v == 'terminado' for v in done.values())}."]
    for cat in DATA:
        o += ["", f"## {cat}", "", "| Prio. | id | Nombre | Origen | Frame | Estados, frames o piezas | Estado | Nota |", "|---|---|---|---|---|---|---|---|"]
        o += [f"| {p} | `{i}` | {n} | {g} | {s} | {st} | {done.get(i, 'pendiente')} | {nt} |" for k, p, i, n, g, s, st, nt in R if k == cat]
    with open(os.path.join(ROOT, "docs", "arte", "INVENTARIO.md"), "w", encoding="utf-8", newline="\n") as f: f.write("\n".join(o) + "\n")
    print("\n".join(o[8:24]))


if __name__ == "__main__":
    main()
