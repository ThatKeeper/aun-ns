"""Cintas, soportes, cable, poste."""
import math
from core import Canvas
from parts import plate, bolt, pole
from registry import add

G = "tools/art/generators/logistics.py"


def lane(l, t, f, sun):
    """Color de una cinta. l: -1 taco, 0 superficie .. 5 retorno. t: posición en el sentido de avance. sun: la cara de carga mira a la luz."""
    if l == -1: return "steel4" if (t - f) % 8 == 0 else None
    if l == 0: return "steel5" if (t - f) % 8 == 0 else "carbon3"
    if l == 1: return "carbon1"
    # larguero ocre: distingue la cinta de una tubería; el rodillo asoma cada 8 px
    if l == 2: return "steel5" if t % 8 in (3, 4) else "paint3" if sun else "paint2"
    if l == 3: return "steel2" if t % 8 in (3, 4) else "paint1"
    if l == 4: return "carbon0" if (t + f) % 8 == 0 else "carbon2"
    return "carbon0" if l == 5 else None


def straight(d, carry, f):
    c = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            l = y - 5 if carry == "n" else x - 5 if carry == "w" else 10 - x
            t = {"e": x, "w": 15 - x, "s": y, "n": 15 - y}[d]
            q = lane(l, t, f, carry in "nw")
            if q: c.set(x, y, q)
    return c


# giro: (esquina que hace de centro, carga por dentro, recorre el ángulo al revés)
CURVES = {"e_n": ("nw", True, False), "s_w": ("nw", True, True), "w_n": ("ne", True, False), "s_e": ("ne", True, True),
          "e_s": ("sw", False, False), "n_w": ("sw", False, True), "w_s": ("se", False, False), "n_e": ("se", False, True)}


def curve(name, f):
    """Cuarto de anillo. El ángulo se lleva a 16 px de avance: dos periodos exactos."""
    corner, inner, rev = CURVES[name]; c = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            u = x + .5 if "w" in corner else 15.5 - x
            v = y + .5 if "n" in corner else 15.5 - y
            d = math.hypot(u, v); l = math.floor(d - 5) if inner else math.floor(11 - d)
            if (x in (0, 15) and u < 1) or (y in (0, 15) and v < 1):          # borde de unión: idéntico al tramo recto
                w = v if u < 1 else u; l = math.floor(w - 5) if inner else math.floor(11 - w); t = 0 if u < 1 else 15
            else: t = min(15, int(math.atan2(u, v) / (math.pi / 2) * 16))
            if rev: t = 15 - t
            # normal de la cara de carga, para saber si mira a la luz
            sx, sy = (u if "w" in corner else -u) / d, (v if "n" in corner else -v) / d
            if inner: sx, sy = -sx, -sy
            q = lane(l, t, f, sx + sy < 0)
            if q: c.set(x, y, q)
    return c


def end(side, d, f):
    """Tambor de cabeza: la banda dobla sobre un rodillo visto de lado."""
    c = Canvas(16, 16); s = straight(d, "n", f)
    for y in range(16):
        for x in range(16):
            k = x if side == "e" else 15 - x
            if k <= 10: c.set(x, y, s.px[y][x])
            else:
                r = math.hypot(k - 10, y - 7.5)
                if r < 3.6: c.set(x, y, "carbon3" if r > 2.4 and y < 8 else "carbon1" if r > 2.4 else "steel2" if r > 1.2 else "steel5")
    for y in (6, 7, 8, 9): 
        for k in (8, 9, 10): c.set(k if side == "e" else 15 - k, y, "paint3" if y == 6 else "paint1" if y == 9 else "paint2")
    return c


def support(kind):
    c = Canvas(16, 16)
    if kind == 2: c.rect(6, 0, 4, 16, "steel2"); c.vline(6, 0, 16, "steel3"); c.vline(9, 0, 16, "steel1"); c.hline(6, 7, 4, "steel1"); c.set(7, 3, "steel5"); c.set(7, 11, "steel5")
    elif kind == 0: plate(c, 6, 0, 4, 14, "steel", 2); plate(c, 4, 13, 8, 3, "steel", 1); c.hline(5, 0, 6, "steel1")
    else:
        plate(c, 0, 5, 3, 9, "steel", 2); plate(c, 3, 7, 13, 3, "steel", 2)
        for i in range(4): c.set(3 + i, 13 - i, "steel3"); c.set(4 + i, 13 - i, "steel1")
        bolt(c, 0, 6)
    return c


CONN = [{d for b, d in enumerate("nesw") if m >> b & 1} for m in range(16)] + [None]


def wire(m, f=None):
    """17 piezas: índice = n + 2e + 4s + 8o; la 16 es el cruce sin conexión. El pulso sale del centro y coincide en los bordes."""
    c = Canvas(16, 16); k = CONN[m]
    def seg(d):
        for t in range(8):
            p = f is not None and (t - f * 2) % 8 in (6, 7)
            a, b = ("energy1", "energy0") if p else ("carbon3", "carbon1")
            i = 7 - t if d in "nw" else 8 + t
            if d in "ns": c.set(7, i, a); c.set(8, i, b)
            else: c.set(i, 7, a); c.set(i, 8, b)
    if k is None:
        seg("n"); seg("s"); seg("e"); seg("w")
        for x, y in ((6, 6), (9, 6), (6, 9), (9, 9)): c.set(x, y, "carbon0")
        c.rect(5, 5, 6, 1, "steel4"); c.rect(5, 10, 6, 1, "steel1")       # brida puente
        return c
    for d in "nesw":
        if d in k: seg(d)
    straightish = k in ({"n", "s"}, {"e", "w"})
    if not straightish:
        c.rect(5, 5, 6, 6, "steel2"); c.hline(5, 5, 6, "steel5"); c.vline(5, 6, 5, "steel4"); c.vline(10, 6, 5, "steel1"); c.hline(5, 10, 6, "steel0")
        c.rect(7, 7, 2, 2, "carbon1" if f is None else "energy1" if f % 2 == 0 else "energy0")
    else:                                                                  # grapa a la pared
        if "n" in k: c.rect(6, 7, 4, 2, "steel3"); c.hline(6, 8, 4, "steel1")
        else: c.rect(7, 6, 2, 4, "steel3"); c.vline(8, 6, 4, "steel1")
    return c


def strand(f):
    c = Canvas(14, 2)
    for x in range(14):
        c.set(x, 0, "carbon3"); c.set(x, 1, "carbon0")
        if f is not None and (x - f * 2) % 14 < 4: c.set(x, 0, "energy1" if (x - f * 2) % 14 in (1, 2) else "energy0")
    return c


def post(f):
    c = pole()
    if f is not None:
        for x in (2, 12): c.set(x, 4, "energy1"); c.set(x + 1, 4, "energy0" if f else "energy1"); c.set(x, 6, "energy0" if f else "energy1")
    return c


STR = [("e", "e", "n"), ("w", "w", "n"), ("n_carga_o", "n", "w"), ("n_carga_e", "n", "e"), ("s_carga_o", "s", "w"), ("s_carga_e", "s", "e")]


def register():
    B = dict(huella_tiles=[1, 1], mosaico="tile", generador=G)
    add("belt_basic_straight", "Cinta recta", "logistics/conveyors", (16, 16), [(n, [straight(d, k, f) for f in range(8)], 80, True) for n, d, k in STR],
        "Tramo recto. La superficie de carga está a 5 px del borde; los verticales tienen carga a un lado", direcciones=["n", "e", "s", "w"], velocidad_px_por_frame=1, **B)
    add("belt_basic_curve", "Cinta curva", "logistics/conveyors", (16, 16), [(n, [curve(n, f) for f in range(8)], 80, True) for n in CURVES],
        "Giro entre horizontal y vertical. Nombre = dirección de entrada y de salida", velocidad_px_por_frame=1, **B)
    add("belt_basic_end", "Inicio y final de cinta", "logistics/conveyors", (16, 16), [(f"lado_{s}_avanza_{d}", [end(s, d, f) for f in range(8)], 80, True) for s in "ew" for d in "ew"],
        "Tambor de cabeza a cada lado, para ambos sentidos", velocidad_px_por_frame=1, **B)
    add("belt_support", "Soporte de cinta", "logistics/conveyors", (16, 16), [("piezas", [support(0), support(1), support(2)], 0, False)], "Pata, ménsula y tramo de columna", origen="presentación", piezas=["pata", "mensula", "tramo"], **B)
    add("power_cable", "Cable fijo", "machines/energy", (16, 16), [("sin_corriente", [wire(m) for m in range(17)], 0, False)] + [(f"corriente_{f}", [wire(m, f) for m in range(17)], 0, False) for f in range(4)],
        "Columna = conexión (n + 2e + 4s + 8o; 16 = cruce). Con corriente, alternar las filas 1 a 4 cada 120 ms", conexion="redes16", emisivo=True, **B)
    add("power_cable_hanging", "Cable tendido", "machines/energy", (14, 2), [("sin_corriente", [strand(None)], 0, False), ("corriente", [strand(f) for f in range(7)], 80, True)],
        "Textura que se repite sobre y = y0 + (y1 - y0) t + 4 flecha t (1 - t), redondeada a píxel. Flecha = 12 % de la distancia", mosaico="tile", generador=G)
    add("power_pole", "Poste eléctrico", "machines/energy", (16, 48), [("sin_corriente", [post(None)], 0, False), ("corriente", [post(0), post(1)], 400, True)],
        "Sostiene cables tendidos; aisladores en (2, 4) y (13, 4)", huella_tiles=[1, 3], anclaje=(0, 48), generador=G)
