"""Polvo y chispas: trayectorias enteras y paleta limitada."""
from core import Canvas
from registry import add

G = "tools/art/generators/fx.py"
# polvo: por frame, bocanadas (x, y, radio). Crece, se abre y se deshace
DUST = [[(8, 13, 2.2), (6, 14, 1.6)], [(8, 12, 3), (5, 13, 2.3), (11, 13, 2)], [(8, 10.5, 3.3), (4, 12, 2.6), (12, 12, 2.6)],
        [(7.5, 9, 3), (3.5, 11, 2.4), (12.5, 10.5, 2.5)], [(7, 7.5, 2.1), (3, 10, 1.6), (13, 9, 1.8)], [(6.5, 6, 1.1), (13, 8, 1.1)]]
VEL = [(-3, -4), (-2, -6), (1, -7), (3, -5), (4, -2), (-4, -1), (2, -3)]


def dust(f):
    c = Canvas(16, 16)
    for x, y, r in DUST[f]:
        for j in range(16):
            for i in range(16):
                u, v = i + .5 - x, j + .5 - y
                if u * u + v * v > r * r + .2: continue
                s = -(u + v * 1.2) / r
                c.set(i, j, f"sand{max(0, (3 if s > .7 else 2 if s > -.4 else 1) - (f > 3))}")
        if f >= 2:                                   # hueco que entra por abajo a la derecha
            hr = r * (.35 + .16 * (f - 2))
            for j in range(16):
                for i in range(16):
                    if (i + .5 - x - r * .5) ** 2 + (j + .5 - y - r * .6) ** 2 < hr * hr: c.px[j][i] = None
    return c


def sparks(f):
    """Emisión en (8, 13). Salen rápidas, caen por gravedad y se enfrían."""
    c = Canvas(16, 16)
    if f == 0:
        c.rect(7, 12, 2, 2, "flame3"); c.set(6, 12, "flame2"); c.set(9, 13, "flame2"); c.set(8, 11, "flame2"); c.set(7, 14, "flame1"); return c
    for n, (vx, vy) in enumerate(VEL):
        if f > 3 + n % 3: continue
        P = lambda t: (8 + round(vx * t * .55), 13 + round(vy * t * .52 + t * t * .32))
        x, y = P(f); px, py = P(f - .6)
        heat = max(0, 3 - (f + n % 2) // 2)
        c.set(px, py, f"flame{max(0, heat - 1)}"); c.set(x, y, f"flame{heat}")
    return c


def register():
    add("fx_dust_small", "Polvo pequeño", "effects/particles", (16, 16), [("emision", [dust(f) for f in range(6)], 70, False)], "Taladro, pisadas y caída de material", anclaje=(8, 15), var_contorno=16, generador=G)
    add("fx_sparks", "Chispas", "effects/particles", (16, 16), [("emision", [sparks(f) for f in range(6)], 60, False)], "Daño, soldadura y roce de metal", anclaje=(8, 13), var_contorno=16, emisivo_total=True, generador=G)
