# Fase 0. Inspección (2026-12-30)

**Resultado: la carpeta del proyecto estaba vacía.** No había código, motor, escenas, assets, documentos de diseño, carpeta `referencias/` ni repositorio Git. No hay, por tanto, nada con origen `proyecto`.

| Punto | Hallazgo |
|---|---|
| Motor y versión | Ninguno. Respuesta del usuario: «Aún no lo sé» |
| Perspectiva | No deducible. Respuesta del usuario: **lateral** |
| Tilemaps, cámara, zoom, luz | No existen |
| Tile y resolución | No existen; se aplican los valores por defecto: 16×16 y 640×360 |
| Assets y convenciones previas | Ninguno; se usan las de la sección 7 del encargo |
| Recursos, máquinas, tecnologías, estratos en datos | Ninguno; se usan las listas del encargo |
| Git | No es un repositorio. No se ha creado ninguno |

## Herramientas comprobadas (ejecutándolas)

| Herramienta | Estado |
|---|---|
| Python 3.13.9 (`python`) con Pillow 11.0.0 | Funciona. Es la que se usa |
| NumPy | No instalado en ese Python. No hace falta |
| Node 24.21.0, Git 2.56.1 | Funcionan |
| ImageMagick, Aseprite, LibreSprite, Pixelorama, Godot, ffmpeg | No están en el PATH |

## Formatos

Sin motor, la salida es neutra: PNG RGBA + `catalog.json`. Los autotiles siguen el blob de 47 piezas con su máscara de vecinos en JSON, que se puede adaptar a Godot, Unity o la web. La prueba de importación (Fase 4) queda bloqueada hasta que se elija motor.
