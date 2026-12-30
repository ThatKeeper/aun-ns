# Progreso

**Fase actual:** Parada 2, esperando la aprobación del usuario. Tras ella, las reglas quedan congeladas.
**Actualizado:** 2026-12-30

## Hecho
- Fase 0 y Fase 1 (estilo versión 2 aprobado).
- Fase 2: 33 assets del corte vertical en `assets/`, con catálogo, atlas, validador, revisión visual, galería y escena simulada.

## Pendiente
- Fases 3 y 4.
- Prueba de importación: bloqueada hasta elegir motor. Los assets están `terminado` como dibujo, pero sin probar en un motor.

## Preguntas abiertas para el usuario
1. ¿Aprueba el corte vertical?
2. ¿El personaje salta o escala?
3. Motor y lista de tecnologías, cuando existan.

## Mejoras propuestas antes de congelar las reglas
- Cinta: engrosarla de 6 a 8 px, a x1 se ve fina.
- Roca: módulo de 4x4 tiles para que se note menos la repetición en masas grandes.
- Minero: separar más el brazo lejano al correr.

## Siguiente paso
Tras la aprobación: Fase 3, lote 1, terreno. Empezar por `tile_soil_blob47`.

## Comandos
```
python tools/art/build.py                # genera assets/ y el catálogo
python tools/art/validate.py             # valida todo y comprueba que regenerar da lo mismo
python tools/art/validate.py --autotest  # comprueba que el validador detecta defectos
python tools/art/gallery.py              # galería y láminas
python tools/art/scene_fase2.py          # escena y GIF
```
