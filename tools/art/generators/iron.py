"""Ciclo completo del hierro."""
from core import Canvas
from nature import organic, halo, IRON_B, lump
from registry import add

G = "tools/art/generators/iron.py"
T = ["steel0", "paint0", "steel1", "steel2", "steel3", "steel4"]
B2 = [(8, 22, 5.5, 5, 5), (15, 25, 4.5, 4, 4), (13, 17, 5, 4.6, 5), (20, 19, 5, 4.4, 5), (18, 11, 4.4, 4, 4), (25, 13, 4.6, 4.4, 5), (24, 6, 3.4, 3.2, 3),
      (26, 22, 3, 2.8, 3), (10, 9, 2.8, 2.6, 2), (4, 28, 2.4, 2.2, 2)]
B3 = [(6, 8, 4.6, 4.2, 4), (13, 11, 5.4, 5, 5), (21, 9, 4.6, 4, 4), (19, 17, 5.6, 5, 5), (27, 13, 3.4, 3.2, 3), (11, 19, 3.6, 3.4, 3), (25, 23, 4.4, 4, 4),
      (17, 26, 3.4, 3, 3), (7, 26, 2.6, 2.4, 2), (28, 29, 2.2, 2, 2)]
RUST = [((12, 11, 3), (18, 15, 3), (24, 21, 3), (8, 16, 2), (15, 21, 3)), ((11, 20, 3), (17, 22, 3), (21, 15, 3), (15, 14, 2), (22, 9, 2)), ((9, 10, 2), (16, 14, 3), (17, 10, 2), (22, 20, 3), (14, 18, 2))]


def cavity(c, x, y, rx, ry):
    """Hueco de extracción: negro arriba-izquierda, labio iluminado abajo-derecha, resto de óxido."""
    for j in range(c.h):
        for i in range(c.w):
            u, v = (i + .5 - x) / rx, (j + .5 - y) / ry; d = u * u + v * v
            if d > 1: continue
            c.set(i, j, "steel2" if d > .68 and u + v > .75 else "paint1" if d > .62 and u + v > .1 else "carbon0" if u + v < .3 else "carbon1")


def vein(k, state):
    bl = (IRON_B, B2, B3)[k]; c = Canvas(32, 32)
    if state != "lleno":
        for n, (x, y, rx, ry, _) in enumerate(bl):
            if state == "agotado" and rx > 2.7 or n % 2 == 0 and rx > 2.7: cavity(c, x, y, rx * .92, ry * .92)
    keep = bl if state == "lleno" else [b for n, b in enumerate(bl) if n % 2] if state == "parcial" else []
    o = Canvas(32, 32)
    if keep:
        organic(o, keep, T, low="paint1", bias=-.12)
        for x, y, w in RUST[k]:
            for i in range(w):
                if o.get(x + i, y): o.set(x + i, y, "paint2")
                if o.get(x + i + 1, y + 1) and i < w - 1: o.set(x + i + 1, y + 1, "paint1")
        c.blit(o, 0, 0)
    else:                       # migajas para que se lea que hubo hierro
        for x, y in ((bl[1][0], bl[1][1]), (bl[4][0], bl[4][1] + 1), (bl[2][0] - 1, bl[2][1] + 1)):
            x, y = int(x), int(y); c.hline(x, y, 2, "steel3"); c.hline(x, y + 1, 3, "paint1")
    halo(c); return c


INGOT = ["................", "................", "................", "................", "......555555....", ".....54444443...", "....544444433...", "...5444444322...",
         "..55555555522...", "..43333333211...", "..433pp3332110..", "..43333333210...", "..3222222211....", "................", "................", "................"]
CRUSHED = ["................"] * 5 + [".......54.......", "......5432......", "....54.32154....", "...5432.p5432...", "...43215443210..", "..54.pp54321p...",
          ".5432154.32154..", ".432p543254321..", ".32115432p3210..", "................", "................"]
ICON_BAR = ["................", "................", "................", ".......5555555..", "......544444443.", ".....5444444433.", "....54444444322.", "...555555555222.",
            "...433333333221.", "...4333pp333211.", "...4333pp33321..", "...433333333 1..".replace(" ", "2"), "...32222222221..", "................", "................", "................"]
K = {**{str(i): f"steel{i}" for i in range(6)}, "p": "paint2", "q": "paint1"}


def px(rows, outline=True):
    c = Canvas(16, 16)
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), [(i, len(r)) for i, r in enumerate(rows)]
    c.stamp(0, 0, rows, K)
    if outline: c.outline()
    return c


def icon_raw():
    """Más grande y con tres masas claras: a 16 px se lee «roca con óxido»."""
    c = Canvas(16, 16)
    organic(c, [(5.4, 6, 4.2, 3.8, 4), (11, 7.4, 3.8, 3.8, 4), (7.6, 11, 5.4, 3.2, 4)], ["steel1", "steel2", "steel2", "steel3", "steel4", "steel5"], bias=.0)
    for x, y, w in ((8, 5, 2), (8, 7, 2), (6, 9, 4), (11, 11, 2)): c.hline(x, y, w, "paint2"); c.hline(x, y + 1, w - 1, "paint1")
    c.outline(); return c


def register():
    add("ore_iron", "Yacimiento de hierro", "environment/minerals", (32, 32), [(s, [vein(k, s) for k in range(3)], 0, False) for s in ("lleno", "parcial", "agotado")],
        "Se superpone a 2x2 tiles de roca. Columna = variación", huella_tiles=[2, 2], estados=["lleno", "parcial", "agotado"], mosaico="tile", generador=G)
    add("item_iron_raw", "Hierro en bruto", "environment/minerals", (16, 16), [("base", [lump("iron")], 0, False)], "Objeto en el mundo y sobre la cinta", anclaje=(8, 8), generador=G)
    add("item_iron_crushed", "Hierro triturado", "environment/minerals", (16, 16), [("base", [px(CRUSHED)], 0, False)], "Salida de la trituradora", "P1", anclaje=(8, 8), generador=G)
    add("item_iron_processed", "Lingote de hierro", "environment/minerals", (16, 16), [("base", [px(INGOT)], 0, False)], "Hierro procesado", anclaje=(8, 8), generador=G)
    add("icon_iron", "Iconos de hierro", "ui/icons", (16, 16), [("tipos", [icon_raw(), px(ICON_BAR)], 0, False)], "Inventario y recetas: extraído y procesado", piezas=["extraido", "procesado"], anclaje=(8, 8), generador=G)
