# Estado, validación y limitaciones

## Validado con pruebas automáticas

`npm test` ejecuta 43 pruebas:

- **Producción:** cadena completa de la veta al cofre, conservación de materia, máquinas bloqueadas, lavado con desagüe, vapor, laboratorio.
- **Energía:** cortes, prioridades, sobrecarga y rearme, baterías, transformador, reserva.
- **Logística:** caudal de cada cinta, curvas y cruces, subterráneas, clasificador y divisor, saturación sin pérdidas, ferrocarril, drones, neumática, lógica.
- **Partida:** guardar y cargar, determinismo, partidas dañadas, migración, planos, mejorar y reubicar, averías, derrumbes, inundación, economía.
- **Escala:** más de 4000 piezas durante 5 minutos simulados.
- **Progresión:** un robot completa la etapa 1 pagando los costes reales con cinco semillas, en unos 6 minutos de tiempo simulado. Otra prueba recorre el árbol y demuestra que cada tecnología, edificio, receta, material y fluido se puede alcanzar en algún orden. Otra termina el Proyecto Núcleo.

## Validado en navegador

En Chromium, con ratón y teclado reales: caminar, picar, escanear, construir arrastrando, seleccionar, copiar planos, demoler, inspector, los 15 paneles, las capas, guardar y continuar tras recargar, exportar e importar, reasignar teclas y volver al menú. También el archivo único abierto desde el disco y una pantalla de 390 px de ancho.

## Limitaciones conocidas

- **Equilibrio de las etapas 2 a 6 sin jugar a tiempo real.** Está demostrado que se pueden completar, no cuánto se tarda ni si el ritmo es bueno. Es lo primero que conviene ajustar con partidas de verdad.
- **Rendimiento gráfico sin medir en una GPU.** Aquí solo había render por software (unos 22 fotogramas por segundo a 1280×720). La simulación sí está medida.
- **Solo probado en Chromium.** Firefox y Safari deberían funcionar (WebGL2 y módulos ES), pero no se han comprobado.
- **Táctil básico.** Se puede ver, moverse y abrir paneles en un móvil, pero el juego está pensado para ratón y teclado. No se ha probado en un teléfono real.
- **El audio se ha verificado midiendo la señal,** no escuchándolo. La mezcla puede necesitar ajustes en Ajustes, Sonido.
- **Una mina muy extensa simula completa siempre:** no hay simulación reducida para zonas lejanas.
- **Solo en español y para un jugador.**
