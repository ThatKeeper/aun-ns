# Decisiones

| # | Decisión | Motivo | Quién |
|---|---|---|---|
| 1 | Vista lateral | Respuesta directa | Usuario |
| 2 | Motor sin decidir: salida neutra PNG + JSON | Respuesta directa | Usuario |
| 3 | Tile 16×16, nativa 640×360 | Valores por defecto del encargo | Encargo |
| 4 | Pillow sin NumPy | Basta para estos tamaños y evita una dependencia | Claude |
| 5 | Cuatro estratos: manto de tierra, pizarra, karst inundado, basalto termal | No hay estratos definidos | Aprobado el 2026-12-30 (sí general a la propuesta) |
| 6 | Azufre (industrial), wolframio (avanzado), platino (raro), geoda térmica (especial) | El encargo solo nombra categorías genéricas | Aprobado el 2026-12-30 (sí general a la propuesta) |
| 7 | Minero con máscara y casco, sin piel visible | Une al personaje con la industria y se lee mejor a 24 px | Aprobado el 2026-12-30 (sí general a la propuesta) |
| 8 | Los niveles avanzados de máquina se limitan a taladro y fundición (P2) | Mostrar la progresión sin inventar un sistema de niveles | Claude |
| 9 | Agua opaca | Con alfa, los colores en pantalla saldrían de la paleta | Claude |
| 10 | Roca en módulo de 3×3 tiles por posición, en lugar de variantes sueltas | El alto detalle pide bloques mayores que un tile | Claude |
| 11 | Salto y escalada, en el inventario pero sin producir | Dependen del movimiento del juego | Pendiente del usuario |
| 12 | Iconos de tecnologías «por definir» | No existe lista de tecnologías y no se debe inventar | Pendiente del usuario |
| 13 | Cuatro registros de estilo: limpio moderno, alto detalle, industrial funcional y orgánico. Sustituye a «un solo estilo» (regla 2 del encargo); la densidad de píxel sigue siendo única | Petición directa del 2026-12-30 | Usuario |
| 14 | «Materiales» = yacimientos, minerales y madera. La roca se trata como escenario | Interpretación | Claude, por confirmar |
| 15 | Contorno de color en lugar de negro | Propio del estilo limpio moderno | Claude |
| 16 | En vista lateral, «cinta curva» = giro entre horizontal y vertical, con 8 combinaciones | Es el único giro posible de perfil | Claude |
| 17 | Se añaden `item_iron_crushed` (salida de la trituradora), `belt_support` y `deco_slate_*` | Sin ellos el corte vertical no se puede mostrar completo | Claude |
| 18 | Iconos de estado de 10×10: dibujo de 8×8 más 1 px de contorno | Sin contorno se perdían sobre roca iluminada | Claude |
| 19 | «Sin energía» e «inactiva» tienen 1 frame | Están apagadas; el aviso parpadea en el icono flotante | Claude |

## Sugerencias fuera de alcance

Ninguna por ahora.
