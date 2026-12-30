# Arquitectura

```
src/data/    tablas: materiales, edificios, recetas, tecnologías, etapas, atlas generado
src/sim/     simulación. No importa nada de render, interfaz ni navegador
src/render/  WebGL2: solo lee la simulación
src/ui/      DOM: lee la simulación y le da órdenes
src/audio/   WebAudio procedural: escucha sucesos y estados
src/storage.js, src/main.js
tests/       se ejecutan en Node, sin navegador
tools/       servidor local, empaquetado y generadores de arte
```

## Simulación

- Paso fijo de 50 ms (20 por segundo). El minero se integra a 60 Hz con su propio acumulador para que el control responda.
- Determinista: misma semilla y mismas órdenes dan el mismo estado. El azar sale de un generador guardado con la partida.
- `Game` coordina subsistemas independientes: `world`, `belts`, `power`, `fluids`, `machines`, `transport`, `logic`, `env`, `events`, `economy`, `player`.
- Las órdenes (`build`, `demolish`, `upgrade`, `paste`...) validan y devuelven el motivo del rechazo. La interfaz muestra ese texto tal cual.
- Cintas en arrays tipados, recorridas de aguas abajo a aguas arriba con un orden que solo se recalcula al cambiar el trazado. Las redes eléctricas y de fluidos se reconstruyen igual, solo cuando están sucias.

## Render

- Un atlas con índice de paleta. La iluminación elige tono dentro de cada rampa, así la luz no inventa colores fuera de la paleta.
- Instancias de 16 bytes, recorte por cámara, framebuffer a resolución nativa y ampliación entera.
- Luz por casilla con atenuación distinta en roca y aire.

## Interfaz

Reconciliador propio de unas decenas de líneas (`dom.js`). Los lienzos de iconos se redibujan solo cuando cambian.

## Guardado

- Semilla más las zonas modificadas del terreno comprimidas, más edificios y estado de cada subsistema.
- IndexedDB; si no existe, localStorage; si tampoco, memoria con aviso.
- Suma de comprobación y copia del guardado anterior: si el último está dañado, se abre el previo y se avisa.
- Versión 2, con migración desde la 1. Un trozo de terreno ilegible se regenera desde la semilla.
- Exportación a archivo o como texto.
