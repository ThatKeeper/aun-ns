# Inventario de assets

El pack recibido contiene 43 archivos: 41 PNG y 2 JSON. Está en `assets/` sin modificar; su documentación original, en `docs/arte/`. Allí consta que de las 221 piezas previstas solo 33 estaban terminadas. El juego usa las terminadas y completa las que faltan con generadores que comparten paleta, luz y contorno.

## Del pack, usados tal cual

| Tipo | Archivos |
|---|---|
| Personaje | `player_idle`, `player_run` |
| Efectos | `fx_dust_small`, `fx_sparks` |
| Terreno | `tile_crack_overlay` |
| Cuevas | `deco_crystal_glow`, musgo |
| Energía | `power_pole` |
| Interfaz | `ui_status_lights`, `ui_window`, `ui_slot`, `ui_button` |

## Del pack, usados a través de su código

El pack trae los programas que dibujan sus piezas. Se reutilizan para obtener más fotogramas, variantes de color y tamaños: taladro, trituradora, generador, cintas, terreno de pizarra, mena e iconos de hierro.

## Del pack, recoloreados

Estalactitas, estalagmitas, rocas y formaciones de pizarra pasan a la rampa de los demás estratos. El musgo tiene versiones seca y ceniza.

## Generados para el juego

No venían en el pack. Están en `tools/art/game/` y siguen sus reglas de estilo:

- Terreno, fondos y planos medios de los demás materiales.
- Las menas y los iconos de material que no son hierro, y su versión de 8×8 para las cintas.
- Los demás edificios, con sus estados de funcionamiento.
- Árboles, arbustos, bosque petrificado, fumarolas, monolitos y cajas de la Compañía.

`npm run art` escribe el atlas en `src/data/atlas.gen.js` y una vista en `public/atlas_vista.png`.

## No usados directamente

Las capas `*_emissive.png` (el juego ilumina por casilla) y los cables dibujados (`power_cable*`): el tendido se traza entre postes.

## Tipografías

Jersey 10 y Barlow Semi Condensed, con licencia OFL, en `public/fonts/` junto a sus licencias. El sonido es sintético: no hay archivos de audio.
