# Estrato

Juego web de automatización minera en pixel art, visto en corte transversal. Picas a mano, montas cadenas de producción con cintas, tuberías y red eléctrica, y bajas por cinco estratos hasta el núcleo del planeta.

Sin dependencias en ejecución: módulos ES, WebGL2, DOM y WebAudio.

## Jugar

La forma más simple es generar el archivo único y abrirlo con doble clic:

```bash
npm install
```

```bash
npm run build
```

El resultado es `dist/estrato.html` (0,9 MB, funciona sin servidor ni conexión).

Para desarrollar, sirve el código sin empaquetar:

```bash
npm run dev
```

Pruebas:

```bash
npm test
```

`npm run art` regenera el atlas desde el pack y los generadores; solo hace falta si cambias arte. Necesita Python con Pillow.

## Controles

| Acción | Tecla |
|---|---|
| Moverse, saltar | A, D, Espacio (W y S en escaleras) |
| Picar, colocar, seleccionar | Clic izquierdo |
| Cancelar | Clic derecho o Esc |
| Zoom, arrastrar cámara | Rueda, botón central |
| Usar lo cercano, escanear | E, F |
| Construcción, inventario, técnica, mapa, consola | B, I, T, M, Tab |
| Girar o reparar, voltear, copiar tipo | R, H, Q |
| Seleccionar zona, demoler, pegar plano | C, X, N |
| Capas de información | L |
| Pausa, guardar | P, Ctrl+S |

Las teclas se cambian en Ajustes. En pantallas táctiles aparecen botones de movimiento.

## Documentación

- [Diseño y equilibrio](docs/DISENO.md)
- [Arquitectura](docs/ARQUITECTURA.md)
- [Inventario de assets](docs/ASSETS.md)
- [Plan de la fase 2](docs/FASE2.md)
- [Estado, validación y limitaciones](docs/ESTADO.md)
