# Estado, validación y limitaciones

## Validado con pruebas automáticas

`npm test` ejecuta 59 pruebas:

- **Producción:** cadena completa de la veta al cofre, conservación de materia, máquinas bloqueadas, lavado con desagüe, vapor, laboratorio.
- **Energía:** cortes, prioridades, sobrecarga y rearme, baterías, transformador, reserva.
- **Logística:** caudal de cada cinta, curvas y cruces, subterráneas, clasificador y divisor, saturación sin pérdidas, ferrocarril, drones, neumática, lógica.
- **Partida:** guardar y cargar, determinismo, partidas dañadas, migración, planos, mejorar y reubicar, averías, derrumbes, inundación, economía.
- **Atascos de novato:** salida del horno, ajuste al suelo, última cinta, avisos de escalera, de madera y de máquina sin conectar, salida a pico y piedra a mano (`tests/novato.test.js`).
- **Escala:** más de 4000 piezas durante 5 minutos simulados.
- **Progresión:** un robot completa las etapas 1, 2 y 3 pagando los costes reales con cinco semillas. Otra vigila el reparto de investigación y materia prima entre etapas. Otra prueba recorre el árbol y demuestra que cada tecnología, edificio, receta, material y fluido se puede alcanzar en algún orden. Otra termina el Proyecto Núcleo.

## Validado en navegador

En Chromium, con ratón y teclado reales: caminar, picar, escanear, construir arrastrando, seleccionar, copiar planos, demoler, inspector, los 15 paneles, las capas, guardar y continuar tras recargar, exportar e importar, reasignar teclas y volver al menú. También el archivo único abierto desde el disco y una pantalla de 390 px de ancho.

## Limitaciones conocidas

- **Ritmo sin confirmar con personas.** Las etapas 1 a 3 están jugadas por un robot que acarrea a mano (unos 7, 32 y 200 a 260 minutos); es un techo, no una previsión. Las etapas 4 a 6 solo están equilibradas sobre el papel con `npm run ritmo`.
- **Rendimiento gráfico sin medir en una GPU.** Aquí solo había render por software (unos 22 fotogramas por segundo a 1280×720). La simulación sí está medida.
- **Solo probado en Chromium.** Firefox y Safari deberían funcionar (WebGL2 y módulos ES), pero no se han comprobado.
- **Táctil básico.** Se puede ver, moverse y abrir paneles en un móvil, pero el juego está pensado para ratón y teclado. No se ha probado en un teléfono real.
- **El audio se ha verificado midiendo la señal,** no escuchándolo. La mezcla puede necesitar ajustes en Ajustes, Sonido.
- **Una mina muy extensa simula completa siempre:** no hay simulación reducida para zonas lejanas.
- **Solo en español y para un jugador.**
