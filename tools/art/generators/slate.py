"""Estrato 2, pizarra: autotile, fondos, formaciones, musgo y grietas."""
from core import Canvas
from nature import *
from registry import add

G = "tools/art/generators/slate.py"
N, NE, E, SE, S, SW, W, NW = (1 << i for i in range(8))


def canon(m):
    """Una esquina solo cuenta si sus dos lados son sólidos."""
    for c, a, b in ((NE, N, E), (SE, S, E), (SW, S, W), (NW, N, W)):
        if m & c and not (m & a and m & b): m &= ~c
    return m


MASKS = sorted({canon(m) for m in range(256)})
INDEX = [MASKS.index(canon(m)) for m in range(256)]
DELTA = {N: (0, -1), NE: (1, -1), E: (1, 0), SE: (1, 1), S: (0, 1), SW: (-1, 1), W: (-1, 0), NW: (-1, -1)}


def crop(c, x, y, w, h):
    o = Canvas(w, h); o.px = [r[x:x + w] for r in c.px[y:y + h]]; return o


def blob_tile(m, px, py):
    """Se pinta dentro de un 5x5 para que la posición del módulo (px, py) coincida con la del mundo."""
    cx, cy = 3 + px, 3 + py
    g = [[True] * 7 for _ in range(7)]
    for b, (dx, dy) in DELTA.items(): g[cy + dy][cx + dx] = bool(m & b)
    c = Canvas(112, 112); paint_rock(c, solid_mask(g), region=(cx * 16, cy * 16, 16, 16))
    return crop(c, cx * 16, cy * 16, 16, 16)


def tile_index(grid, x, y):
    f = lambda a, b: grid[b][a] if 0 <= b < len(grid) and 0 <= a < len(grid[0]) else True
    return INDEX[sum(b for b, (dx, dy) in DELTA.items() if f(x + dx, y + dy))]


def mid(kind):
    c = Canvas(64, 96)
    def shape(x, y):
        j = (0, 1, 1, 2, 1, 0, -1, 0)[(y // 6) % 8]
        if kind == 0: return 20 + j < x < 44 + j - (y // 12 % 2)
        if kind == 1: k = max(0, y - 40) / 56; return 20 + j - 18 * k * k < x < 44 + j + 18 * k * k
        return 4 < x < 50 and y < 56 - abs(x - 27) * (1.9 if x > 27 else 2.1) + 6 * ((x // 6) % 3 == 1) + 3 * ((x // 4) % 2)
    paint_mid(c, shape); return c


def moss_piece(px, end):
    """Copia el perfil del labio de ese tile (BITE) y cuelga de él. 2 px de aire arriba."""
    c = Canvas(16, 16); b = BITE[px]; drop = (2, 3, 5, 4, 2, 2, 3, 6, 5, 3, 2, 4, 3, 2, 5, 3)
    for x in range(16):
        e = 99 if end == "m" else x - 4 if end == "l" else 11 - x
        if e < 0: continue
        y = 2 + b[x]; n = min(drop[(x + px * 5) % 16], 1 + e)
        for j in range(-1 if e > 1 and x % 5 else 0, n):
            c.set(x, y + j, "moss3" if j <= 0 and (x + px) % 7 < 4 else "moss2" if j <= 1 else "moss1" if j < n - 1 else "moss0")
    return c


def one(w, h, f):
    c = Canvas(w, h); f(c); return c


CRACK = [((8, 8), (5, 6)), ((8, 8), (10, 11)), ((8, 8), (11, 6)), ((5, 6), (3, 7)), ((10, 11), (10, 13)), ((11, 6), (12, 3)), ((8, 8), (6, 12)),
         ((3, 7), (0, 5)), ((12, 3), (15, 1)), ((10, 13), (13, 15)), ((6, 12), (3, 14)), ((11, 6), (15, 8)), ((5, 6), (6, 2)), ((6, 2), (4, 0)), ((3, 14), (1, 12))]


def crack(n):
    c = Canvas(16, 16)
    for (x0, y0), (x1, y1) in CRACK[:n]:
        k = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(k + 1):
            x, y = x0 + round((x1 - x0) * i / k), y0 + round((y1 - y0) * i / k)
            if c.get(x + 1, y + 1) is None and n > 3: c.set(x + 1, y + 1, "carbon3" if i % 3 else "carbon2")
            c.set(x, y, "carbon0")
    if n > 10:
        for x, y in ((8, 9), (9, 8), (7, 8), (10, 12), (5, 7)): c.set(x, y, "carbon0")
    return c


def slabs(tops):
    """Peñasco de lajas: cada placa sube despacio hacia la derecha y rompe a pico. tops: fila superior por columna desde x = 2."""
    m = [[False] * 32 for _ in range(33)]
    for i, y in enumerate(tops):
        for j in range(y, 33): m[j][2 + i] = True
    c = Canvas(32, 32); paint_rock(c, m)
    for i, y in enumerate(tops[:-1]):                # sombra bajo cada corte
        if tops[i + 1] - y > 3:
            for j in range(y + 2, min(32, tops[i + 1] + 3)): c.set(2 + i, j, "slate1")
    c.outline(); return c


def rocks(b):
    c = Canvas(16, 16); organic(c, b, ["slate0", "slate1", "slate2", "slate3", "slate3"], bias=-.14); c.outline(); return c


def register():
    add("tile_slate_blob47", "Terreno excavable de pizarra", "environment/terrain", (16, 16),
        [(f"modulo_x{p % 3}_y{p // 3}", [blob_tile(m, p % 3, p // 3) for m in MASKS], 0, False) for p in range(9)],
        "Roca excavable. Columna = pieza según vecinos; fila = posición en el módulo 3x3", conexion="blob47", huella_tiles=[1, 1], generador=G)
    add("bg_slate_wall", "Pared de fondo de pizarra", "environment/terrain", (96, 96), [("base", [one(96, 96, paint_far)], 0, False)],
        "Fondo lejano que se repite en ambos ejes", mosaico="xy", generador=G)
    add("bg_slate_mid", "Columnas y arcos de pizarra", "environment/terrain", (64, 96), [("piezas", [mid(k) for k in range(3)], 0, False)],
        "Capa media con paralaje: tramo de columna, base y saliente de techo", "P1", piezas=["columna", "base", "techo"], mosaico="parcial", generador=G)
    add("tile_crack_overlay", "Grietas de excavación", "environment/terrain", (16, 16), [("pasos", [crack(n) for n in (3, 7, 11, 15)], 0, False)],
        "Se superpone a cualquier roca según el avance de la excavación", mosaico="tile", generador=G)
    V = ((22, 9), (15, 6), (29, 12), (10, 8))
    add("deco_slate_stalactite", "Estalactitas de pizarra", "environment/caves", (16, 32), [("variantes", [one(16, 32, lambda c, h=h, w=w: spike(c, 2, 0, h, w)) for h, w in V], 0, False)],
        "Cuelga del techo; solapar 3 px con la roca", anclaje=(8, 0), mosaico="tile", generador=G)
    V = ((20, 10), (12, 7), (26, 12), (8, 9))
    add("deco_slate_stalagmite", "Estalagmitas de pizarra", "environment/caves", (16, 32), [("variantes", [one(16, 32, lambda c, h=h, w=w: spike(c, 2, 31, h, w, True)) for h, w in V], 0, False)],
        "Crece del suelo; solapar 2 px con la roca", anclaje=(8, 32), mosaico="tile", generador=G)
    add("deco_moss_overlay", "Musgo colgante", "environment/decorations", (16, 16), [(n, [moss_piece(p, k) for p in range(3)], 0, False) for n, k in (("izquierda", "l"), ("centro", "m"), ("derecha", "r"))],
        "Se superpone al tile con aire encima, 2 px más arriba. Columna = x % 3", anclaje=(0, 2), mosaico="tile", generador=G)
    add("deco_slate_rocks", "Rocas desprendidas de pizarra", "environment/decorations", (16, 16), [("variantes", [rocks(b) for b in (
        [(6, 11, 5, 4, 4), (11, 12, 3.4, 2.8, 3)], [(7, 10.5, 4.6, 4.4, 5), (11, 12, 3.4, 2.8, 4), (9, 7, 2.6, 2.2, 3)], [(4, 13, 2.6, 2, 2), (9, 12, 4, 3, 3), (13, 13, 1.8, 1.6, 2)])], 0, False)],
        "Restos en el suelo", "P1", anclaje=(8, 15), generador=G)
    add("deco_slate_formation", "Lajas de pizarra", "environment/caves", (32, 32), [("variantes", [slabs((29, 28, 26, 26, 25, 25, 24, 18, 17, 17, 16, 16, 15, 15, 14, 21, 21, 20, 20, 19, 25, 25, 24, 24, 28, 29, 30)),
                              slabs((30, 29, 27, 27, 26, 26, 25, 25, 24, 24, 28, 20, 20, 19, 19, 18, 18, 17, 17, 23, 23, 22, 22, 27, 27, 26, 29, 30))], 0, False)],
        "Formación propia del estrato", "P1", anclaje=(16, 32), generador=G)
    add("deco_crystal_glow", "Cristales luminosos", "environment/caves", (32, 32), [("base", [deposit("crystal")], 0, False)],
        "Fuente de luz natural de la pizarra", anclaje=(16, 29), emisivo=True, generador=G)
