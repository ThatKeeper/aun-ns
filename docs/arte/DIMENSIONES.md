# Dimensiones y resolución

- **Tile:** 16×16. A 640×360 caben 40×22,5 tiles: se ve una caverna entera y el personaje ocupa 1,5 tiles.
- **Escala:** solo múltiplos enteros. ×2 = 720p, ×3 = 1080p, ×4 = 1440p.
- **Pantallas no múltiplo:** se usa el mayor entero que quepa y se amplía el área visible hasta llenar la pantalla. Si el juego no lo permite, bandas de color `ink`. Ejemplo: 1366×768 → ×2 con 683×384 visibles.

| Categoría | Frame | Anclaje | Por qué |
|---|---|---|---|
| Terreno | 16×16 | Superior izquierda | Unidad base |
| Objetos en el mundo | 16×16 (dibujo de 8 a 12 px) | Centro | Caben sobre una cinta de 1 tile |
| Máquina pequeña | 32×32 (2×2) | Inferior izquierda de la huella | Una sola función y una pieza móvil |
| Máquina mediana | 48×48 (3×3) | Inferior izquierda de la huella | Admite cuerpo, pieza móvil y visor de estado |
| Máquina alta | 48×64, huella 3×4 | Inferior izquierda de la huella | Caben torre, pieza móvil y cuadro de control |
| Depósito de mineral | 32×32 (2×2) | Superior izquierda | La forma orgánica necesita sitio |
| Módulo de roca | 48×48 (3×3 tiles) | Se elige por posición: `x % 3`, `y % 3` | Bloques mayores que un tile sin costuras |
| Personaje | Cuerpo 16×24 en 32×32 | (16, 32), centro de los pies | Deja 8 px por lado para la herramienta |
| Robots | 32×32 | (16, 32) | Igual que el personaje |
| Dron | 16×16 | (8, 8) | Vuela |
| Poste / torre | 16×48 / 32×64 | Inferior izquierda | El cable pasa sobre el personaje |
| Decoración | 16×16 a 32×48 | Contacto con la superficie | Las estalactitas, arriba |
| Efectos | 8×8 a 32×32 | Punto de emisión | |
| Iconos | 16×16, 1 px libre por lado; estado 8×8 | Centro | |
| Interfaz | 9 cortes, esquinas de 6 px | Superior izquierda | |

**Proporciones:** personaje = 24 px; puerta = 32 px de alto; túnel mínimo = 2 tiles; máquina mediana = 2 veces el personaje.

## Terreno: qué tile se dibuja

`índice = pieza_blob (0 a 46) × 9 + (y % 3) × 3 + (x % 3)`. Son 423 tiles por material y caben en un atlas de 512×512. Si el motor elegido no permite elegir por posición con su autotile, hará falta un script corto; queda anotado para `INTEGRACION.md`.

## Reglas de archivo

- **Alfa:** 0 o 255. Los transparentes llevan RGB 0. Única excepción prevista: `fx_light_masks`.
- **Spritesheet:** cuadrícula uniforme, una animación o estado por fila, izquierda a derecha, sin recortar frames.
- **Atlas:** 2 px de separación y 1 px de borde extruido, porque el motor es desconocido y así sirve en todos. El JSON da el rectángulo exacto.
- **Anclaje:** no se mueve entre frames ni entre estados.
- **Contorno:** está incluido en el frame. Ningún dibujo se corta con el borde.
