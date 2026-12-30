"""Interfaz: 9 cortes, botón y ranura. Limpio moderno, fondos planos."""
from core import Canvas
from registry import add

G = "tools/art/generators/ui.py"


def box(w, h, fill, edge, hi=None, lo=None):
    c = Canvas(w, h)
    c.rect(1, 0, w - 2, h, fill); c.rect(0, 1, w, h - 2, fill)
    c.hline(2, 0, w - 4, edge); c.hline(2, h - 1, w - 4, edge); c.vline(0, 2, h - 4, edge); c.vline(w - 1, 2, h - 4, edge)
    for a, b in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)): c.set(a, b, edge)
    c.px[0][1] = c.px[1][0] = c.px[0][w - 2] = c.px[1][w - 1] = c.px[h - 1][1] = c.px[h - 2][0] = c.px[h - 1][w - 2] = c.px[h - 2][w - 1] = None
    if hi: c.hline(2, 1, w - 4, hi)
    if lo: c.hline(2, h - 2, w - 4, lo)
    return c


def window(title):
    c = box(24, 24, "carbon1", "carbon3", None, "carbon0")
    if title:
        c.rect(1, 2, 22, 7, "carbon2"); c.hline(2, 1, 20, "carbon2"); c.hline(1, 9, 22, "carbon0")
        c.rect(3, 3, 2, 4, "paint2"); c.hline(3, 3, 2, "paint3")      # muesca ocre: única decoración
    else:
        c.set(3, 3, "steel3"); c.set(20, 3, "steel3"); c.set(3, 20, "steel1"); c.set(20, 20, "steel1")
    return c


def button(st):
    if st == "normal": c = box(24, 16, "paint1", "paint2", "paint3", "paint0"); return c
    if st == "senalado": return box(24, 16, "paint2", "paint3", "sand3", "paint1")
    if st == "pulsado":
        q = box(24, 15, "paint0", "paint1", "carbon1"); c = Canvas(24, 16); c.blit(q, 0, 1); return c
    if st == "desactivado": return box(24, 16, "carbon2", "carbon3")
    c = box(24, 16, "paint1", "select", "paint3", "paint0")           # foco: doble borde
    c.hline(3, 2, 18, "carbon0"); c.hline(3, 13, 18, "carbon0"); c.vline(2, 3, 10, "carbon0"); c.vline(21, 3, 10, "carbon0"); return c


def slot(st):
    if st == "normal": return box(20, 20, "carbon2", "carbon3", "carbon1")
    if st == "senalada": return box(20, 20, "steel1", "steel4", "carbon2")
    if st == "seleccionada":
        c = box(20, 20, "steel1", "select"); c.rect(1, 2, 1, 16, "select"); c.rect(18, 2, 1, 16, "select"); c.hline(2, 1, 16, "select"); c.hline(2, 18, 16, "select"); return c
    c = box(20, 20, "carbon1", "carbon2")
    for i in range(5, 15): c.set(i, 19 - i, "carbon3"); c.set(i + 1, 19 - i, "carbon0")
    return c


def nine(src, w, h, m=6):
    """Estira un panel repitiendo el centro: solo se usa para láminas y escenas."""
    c = Canvas(w, h); f = lambda v, n, s: v if v < m else s - (n - v) if v >= n - m else m + (v - m) % (s - 2 * m)
    for y in range(h):
        for x in range(w): c.px[y][x] = src.px[f(y, h, src.h)][f(x, w, src.w)]
    return c


def register():
    B = dict(origen="encargo", generador=G)
    add("ui_window", "Ventana", "ui/panels", (24, 24), [("normal", [window(False)], 0, False), ("con_titulo", [window(True)], 0, False)], "Panel de 9 cortes. Con título: margen superior de 10 px", cortes={"normal": [6, 6, 6, 6], "con_titulo": [6, 10, 6, 6]}, mosaico="tile", **B)
    add("ui_button", "Botón", "ui/buttons", (24, 16), [(s, [button(s)], 0, False) for s in ("normal", "senalado", "pulsado", "desactivado", "foco")], "Botón de 9 cortes. Al pulsar, el contenido baja 1 px", cortes=[6, 6, 6, 6], mosaico="tile", **B)
    add("ui_slot", "Ranura de inventario", "ui/panels", (20, 20), [(s, [slot(s)], 0, False) for s in ("normal", "senalada", "seleccionada", "bloqueada")], "Contiene un icono de 16x16 en (2, 2)", mosaico="tile", **B)
