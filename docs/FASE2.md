# Fase 2: ritmo, escala y alcance

La fase 1 dejó un juego completo que se puede terminar. La fase 2 debe conseguir que merezca la pena terminarlo. Este plan sale de las limitaciones de [ESTADO.md](ESTADO.md) y de la medición de abajo. El bloque 1 está hecho; los demás, no.

No confundir con la «Fase 2» de `docs/arte/`, que es la del pack de assets original.

## Punto de partida medido

Medición inicial, antes del bloque 1.

`npm run ritmo` calcula desde las tablas lo mínimo que exigen los encargos de cada etapa. Con dos laboratorios:

| Etapa | Tecnologías | Investigar (min) | Materia prima | Trabajo de máquina (min) |
|---|---:|---:|---:|---:|
| Tierra firme | 1 | 0,2 | 180 | 5 |
| Automatización básica | 4 | 2,5 | 809 | 32 |
| Red industrial | 7 | 13,9 | 3 247 | 151 |
| Ingeniería profunda | 15 | 50,2 | 11 014 | 592 |
| Frontera abisal | 6 | 46,5 | 8 740 | 557 |
| Proyecto Núcleo | 12 | 161,6 | 24 139 | 1 621 |

Es una cota inferior: no incluye caminar, diseñar, construir la fábrica, trajes, ascensores ni postes. El trabajo de máquina se reparte entre las que tengas en paralelo.

Lo que se ve:

1. **La última etapa es una espera.** Pide más investigación que las otras cinco juntas.
2. **La etapa 5 es un valle.** Exige menos materia que la 4 y estrena pocas tecnologías, cuando debería ser un salto.
3. **La etapa 4 lo concentra todo.** 15 tecnologías de golpe.
4. **39 de 84 tecnologías no intervienen en ningún encargo.** Hay que comprobar que se eligen por útiles y no se ignoran.

## Bloques, por orden

### 1. Ritmo de las etapas 2 a 6 (hecho)

Presupuesto con dos laboratorios, después de corregir la herramienta (antes ignoraba las máquinas, perforadoras, trajes y fluidos que exige cada receta) y las tablas:

| Etapa | Tecnologías | Investigar (min) | Parte | Materia prima |
|---|---:|---:|---:|---:|
| Tierra firme | 1 | 0,2 | 0 % | 199 |
| Automatización básica | 5 | 3,1 | 2 % | 818 |
| Red industrial | 13 | 17,6 | 9 % | 4 249 |
| Ingeniería profunda | 14 | 49,9 | 24 % | 12 290 |
| Frontera abisal | 11 | 65,3 | 32 % | 14 539 |
| Proyecto Núcleo | 7 | 68,0 | 33 % | 15 495 |

Con la herramienta corregida, la situación de partida era 22 tecnologías en la etapa 4 y un 48 % de la investigación en la 6.

- El robot de `tests/robot.js` completa las etapas 1 a 3 con cinco semillas: unos 7, 32 y 200 a 260 minutos de juego, acarreando todo a mano.
- Jugar con costes reales destapó fallos que las pruebas aisladas no veían: picar a mano rendía más que los taladros, cruzar una veta a pie llevaba minutos, la piedra era un cuello de botella oculto, la depuradora ensuciaba su propia tubería de entrada y el encargo de 1 MW medía consumo en vez de potencia disponible.

**Queda pendiente:** que el robot automatice, para medir cuánto ahorra una fábrica, y que juegue las etapas 4 a 6. Y tu opinión: si se hace pesado, dónde.

### 2. Rendimiento con fábricas grandes

- Medir en una GPU real; aquí solo hay render por software.
- Construir una fábrica de referencia de 5 000 piezas con máquinas encendidas, no solo cintas.
- Reducir la frecuencia de simulación de lo que está lejos, sin cambiar los totales producidos.

**Hecho cuando:** la fábrica de referencia va a 60 fotogramas por segundo en un equipo medio y la simulación reducida da la misma producción que la completa.

### 3. Primera hora de juego

- Guiar el primer horno, la primera red y la primera cinta sobre el terreno, no solo en el texto del encargo.
- Avisar de los atascos típicos: horno sin combustible, cinta al revés, laboratorio sin muestras.

**Hecho cuando:** alguien que no conoce el juego termina la etapa 1 sin ayuda externa.

### 4. Navegadores y móvil

- Probar en Firefox, Safari y un teléfono real.
- Construir y arrastrar cintas con el dedo sin depender del ratón.

**Hecho cuando:** la etapa 1 se completa en los tres navegadores y en un teléfono.

### 5. Razones para volver

- Contratos encadenados y yacimientos con condiciones distintas por región.
- Más sucesos con causa medible en regiones que hoy tienen pocos.

**Hecho cuando:** cada región tiene un motivo para construir allí que no existe en otra.

## Lo que necesita de ti

- Jugar una partida hasta la etapa 3 y anotar dónde te aburres o te atascas. Ninguna medición lo sustituye.
- Los fotogramas por segundo en tu equipo con una fábrica grande.
- Escuchar la mezcla de sonido.

## Preparado

- `npm run ritmo`: el presupuesto anterior, para comparar antes y después de cada cambio. `node tools/ritmo.mjs 6` lo repite con seis laboratorios.
- La fase 1 está en `main`, con sus 43 pruebas en verde, como referencia estable.
