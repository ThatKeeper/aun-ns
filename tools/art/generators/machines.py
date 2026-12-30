"""Taladro, trituradora y generador, con sus siete estados por capas."""
import math
from core import Canvas
from parts import *
from registry import add

G = "tools/art/generators/machines.py"
STATES = [("inactiva", 1, 0), ("activa", 2, 500), ("procesando", 6, 90), ("bloqueada", 2, 400), ("sin_energia", 1, 0), ("danada", 4, 120), ("mantenimiento", 2, 500)]
WAVE = (0, 1, 2, 2, 1, 0)


def screen(c, x, y, st, f):
    """Visor 9x6. Cada estado cambia de FORMA además de color."""
    c.rect(x, y, 9, 6, "carbon0"); c.hline(x, y, 9, "carbon2")
    P = lambda pts, col: [c.set(x + a, y + b, col) for a, b in pts]
    if st == "activa": P([(1, 2), (2, 2), (1, 3), (2, 3)], "ok"); P([(4, 3), (6, 3)] if f else [(4, 3)], "carbon3")
    elif st == "procesando": P([(1, 2), (2, 3), (1, 4)], "ok"); c.hline(x + 4, y + 3, 1 + f * 4 // 6, "ok")
    elif st == "bloqueada": P([(4, 1), (4, 2), (4, 4)] + ([(3, 1), (3, 2), (3, 4)]), "warn" if not f else "carbon3")
    elif st == "danada": P([(3, 1), (5, 1), (4, 2), (3, 3), (5, 3), (4, 2)], "danger" if f % 2 == 0 else "carbon3")
    elif st == "mantenimiento": P([(2, 3), (3, 3), (4, 3), (5, 3), (6, 3), (2, 2), (6, 2), (2, 4), (6, 4)], "select" if not f else "carbon3")
    elif st == "inactiva": P([(4, 3)], "carbon3")


def dim(c):
    """Sin energía: metal y pintura bajan un tono."""
    for r in c.px:
        for i, q in enumerate(r):
            if q and q[:-1] in ("steel", "paint", "sand", "copper") and int(q[-1]) > 0: r[i] = f"{q[:-1]}{int(q[-1]) - 1}"


def scorch(c, x, y, crack):
    """Daño: quemadura irregular, grieta clara-oscura y chapa abierta. Solo sobre píxeles existentes."""
    for a, b, w in ((1, 0, 4), (0, 1, 7), (0, 2, 6), (1, 3, 6), (3, 4, 3)):
        for i in range(w):
            if c.get(x + a + i, y + b): c.set(x + a + i, y + b, "carbon1" if (b in (0, 4) or i in (0, w - 1)) else "carbon0")
    for i, (dx, dy) in enumerate(crack):
        if c.get(x + dx, y + dy): c.set(x + dx, y + dy, "carbon0")
        if c.get(x + dx + 1, y + dy) and i % 2 == 0: c.set(x + dx + 1, y + dy, "steel4")


def spark(c, x, y, f):
    P = ([(0, 0, 3), (1, 0, 3), (0, 1, 2), (1, 1, 2)], [(-2, -1, 2), (-1, 0, 3), (2, -2, 2), (1, -1, 3), (3, 1, 1), (2, 1, 2)], [(-3, 1, 1), (-3, 2, 1), (4, -2, 1), (4, -1, 0), (3, 3, 0), (3, 2, 1)], [])[f]
    for dx, dy, t in P: c.set(x + dx, y + dy, f"flame{t}")


def open_panel(c, x, y, w, h):
    """Mantenimiento: panel retirado con cableado y tapa apoyada."""
    c.rect(x, y, w, h, "carbon0"); c.hline(x, y, w, "carbon1"); c.vline(x, y, h, "carbon1")
    for i, col in enumerate(("copper2", "paint3", "steel4", "copper1")):
        yy = y + 2 + i * 2
        if yy < y + h - 1:
            c.hline(x + 1, yy, w - 3 - i % 2, col); c.set(x + w - 2 - i % 2, yy + 1, col) if yy + 1 < y + h else None


def sign(c, x, y):
    """Señal propia de mantenimiento: caballete con llave."""
    c.stamp(x, y, ["..kkkkk..", ".k33333k.", ".k3k3k3k.", ".k3kkk3k.", ".k33k33k.", ".k33k33k.", ".k22222k.", "..k...k..", ".kk...kk."], {"k": "carbon1", "3": "paint3", "2": "paint2"})


def wheel(c, cx, cy, r, ph, rim="steel", spokes=4):
    """Volante con radios: la rotación se lee por los huecos."""
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = math.hypot(x, y)
            if d > r + .4: continue
            s = -(x * .6 + y * .8) / r; a = math.atan2(y, x) + ph
            if d > r - 1.7: t = 4 if s > .45 else 3 if s > -.1 else 2 if s > -.6 else 1; col = f"{rim}{min(t, top(rim))}"
            elif d < 1.6: col = "steel5" if s >= 0 else "steel3"
            else: col = "steel3" if abs(math.sin(a * spokes / 2)) < .38 * 3 / max(d, 1.5) else "carbon1"
            c.set(cx + x, cy + y, col)


def cog(c, cx, cy, r, n, ph):
    for y in range(-r - 1, r + 2):
        for x in range(-r - 1, r + 2):
            d = math.hypot(x, y); a = math.atan2(y, x) + ph
            if d > r + (.9 if math.cos(a * n) > .1 else -.7): continue
            s = -(x * .6 + y * .8) / r
            c.set(cx + x, cy + y, "carbon0" if d < 1.2 else f"steel{5 if s > .5 else 4 if s > 0 else 3 if s > -.5 else 2}")


def lights(st): return st in ("activa", "procesando", "bloqueada", "mantenimiento")


def drill(st, f):
    c = Canvas(48, 64); run = st == "procesando"
    dy = WAVE[f] if run else 0; ph = f if run else 0
    for x in (15, 30):                                           # guías con cremallera
        plate(c, x, 6, 3, 50, "steel", 2)
        for y in range(10, 54, 4): c.set(x + 1, y, "steel0")
    plate(c, 12, 4, 24, 5, "steel", 3); bolt(c, 14, 6); bolt(c, 32, 6)
    tube_v(c, 20, 9, 8, 6, "paint", 3); c.hline(19, 14, 10, "steel4"); c.hline(19, 15, 10, "steel1")
    tube_v(c, 22, 16, 4, 5 + dy, "steel", 5)                      # vástago del pistón
    y = 21 + dy
    tube_v(c, 21, y + 14, 6, 3, "steel", 5); auger(c, 24, y + 17, 62 - y - 17, 12, ph)
    plate(c, 13, y, 22, 14, "paint", 2); c.rect(17, y + 1, 14, 12, "carbon1"); c.hline(17, y + 1, 14, "paint0")
    cog(c, 24, y + 7, 5, 8, -ph * math.pi / 12)
    bolt(c, 14, y + 2); bolt(c, 32, y + 2); bolt(c, 14, y + 10); bolt(c, 32, y + 10)
    for x in (1, 31):                                            # patines
        plate(c, x, 56, 16, 5, "steel", 2); hazard(c, x + 1, 57, 14)
        plate(c, x + 1, 61, 4, 2, "steel", 1); plate(c, x + 11, 61, 4, 2, "steel", 1)
    tube_v(c, 4, 25, 3, 14, "steel", 4); c.hline(3, 24, 5, "steel5"); c.hline(3, 25, 5, "steel1")
    if run and f % 3 == 0: c.hline(3, 23, 5, "steel3")            # tapa del escape
    plate(c, 2, 38, 13, 18, "steel", 2)
    for yy in range(41, 50, 2): c.hline(4, yy, 9, "carbon1"); c.hline(4, yy + 1, 9, "steel3")
    c.rect(4, 52, 9, 2, "paint2"); c.hline(4, 52, 9, "paint3")
    plate(c, 33, 36, 13, 20, "paint", 2); gauge(c, 36, 38)
    hose(c, [(39, 35), (39, 14), (36, 14)]); hose(c, [(28, 12), (36, 12)])
    if st == "mantenimiento": open_panel(c, 4, 40, 9, 11)
    screen(c, 35, 47, st, f)
    if st == "danada": scorch(c, 14, 21, ((3, 5), (4, 6), (4, 7), (5, 8), (4, 9), (5, 10))); scorch(c, 4, 42, ((6, 4), (6, 5), (7, 6), (7, 7)))
    if st == "sin_energia": dim(c)
    c.outline(); lamp(c, 6, 14, lights(st) or st == "danada" and f == 1); c.hline(12, 14, 3, "steel4"); c.hline(12, 15, 3, "steel1")
    c.stamp(13, 1, [".55.", "4332", ".22."], {str(i): f"steel{i}" for i in range(6)})
    if st == "danada": spark(c, 18, 24, f)
    if st == "mantenimiento": sign(c, 19, 53)
    return c


def crush(st, f):
    c = Canvas(48, 48); run = st == "procesando"; o = (0, 1, 2, 3, 2, 1)[f] if run else 0
    for j in range(11):
        a, b = 5 + j // 2, 35 - j // 2
        c.hline(a, 3 + j, b - a, "steel2"); c.set(a, 3 + j, "steel4"); c.set(a + 1, 3 + j, "steel3"); c.set(b - 1, 3 + j, "steel1")
    c.hline(4, 2, 32, "steel5"); c.hline(4, 3, 32, "steel1"); hazard(c, 12, 6, 16)
    plate(c, 6, 14, 28, 27, "paint", 2); c.rect(9, 17, 22, 19, "carbon0"); c.hline(9, 17, 22, "carbon1")
    full = run or st in ("bloqueada", "danada")
    if full:
        for k in range(4):                                       # el mineral baja 6 px por ciclo y mengua
            y = 12 + k * 6 + (f if run else 3); w = max(2, 7 - k); x = 20 - w // 2 + (-2, 2, -1, 1)[k] * (k < 2)
            for j in range(max(2, w - 2)):
                if 17 < y + j < 36:
                    for i in range(w): c.set(x + i, y + j, "steel4" if j == 0 and i < w - 1 else "steel2" if j == w - 3 or i == w - 1 else "paint1" if (i, j) == (1, 1) else "steel3")
    for j in range(17):                                          # mandíbula fija (izq.) y móvil (der.)
        z = 1 if j % 4 < 2 else 0; l = 11 + j // 3; r = 29 - j // 3 - o * (17 - j) // 17 - (o > 0)
        c.hline(10, 18 + j, l - 9 + z, "steel3"); c.set(10, 18 + j, "steel2"); c.set(l + z, 18 + j, "steel5")
        c.hline(r - z, 18 + j, 30 - r + z, "steel2"); c.set(r - z, 18 + j, "steel4"); c.set(29, 18 + j, "steel1")
    for x, y in ((7, 15), (31, 15), (7, 38), (31, 38)): bolt(c, x, y)
    plate(c, 34, 30, 11, 11, "steel", 2)
    for y in (33, 35, 37): c.hline(36, y, 7, "carbon1")
    for y in range(18, 31): c.set(35, y, "carbon3" if run and (y - f) % 6 < 2 else "carbon1"); c.set(44, y, "carbon3" if run and (y + f) % 6 < 2 else "carbon1")
    wheel(c, 40, 17, 6, (f * math.pi / 12) if run else 0); c.rect(39, 29, 3, 3, "steel4"); c.hline(39, 31, 3, "steel1")
    plate(c, 3, 41, 43, 4, "steel", 2)
    for x in (4, 39): plate(c, x, 45, 6, 2, "steel", 1)
    if st == "mantenimiento": open_panel(c, 35, 32, 9, 8)
    screen(c, 15, 36, st, f)
    if st == "danada": scorch(c, 24, 15, ((3, 5), (4, 6), (3, 7), (4, 8))); scorch(c, 9, 7, ((5, 4), (6, 5), (5, 6)))
    if st == "sin_energia": dim(c)
    c.outline(); lamp(c, 38, 4, lights(st) or st == "danada" and f == 1); c.vline(36, 4, 3, "steel3"); c.hline(36, 4, 3, "steel4")
    if st == "danada": spark(c, 28, 17, f)
    if st == "mantenimiento": sign(c, 18, 38)
    return c


FIRE = (("...3....", "..33.2..", ".2332.2.", ".23321221"[:8], "12222211"), ("....3...", "..2.33..", ".22333..", "1223322.", "12222211"), (".....2..", "...3.32.", "..23332.", ".1233221", "11222221"),
        ("..2.....", "..33..2.", ".2333.2.", ".2233321", "12222211"), ("...2....", ".2.33...", ".2333.2.", "1223322.", "11222211"), ("....2...", "...33.2.", "..2333..", ".1223321", "11222221"))


def generator(st, f):
    """Hogar -> pistones -> alternador bobinado -> borne de salida."""
    c = Canvas(48, 48); run = st == "procesando"
    tube_v(c, 5, 5, 4, 17, "steel", 4); c.hline(4, 4, 6, "steel5"); c.hline(4, 5, 6, "steel1"); c.hline(4, 13, 6, "paint2"); c.hline(4, 14, 6, "paint0")
    plate(c, 2, 21, 15, 21, "steel", 2)                          # hogar
    for x, y in ((3, 23), (14, 23), (3, 38), (14, 38)): bolt(c, x, y)
    c.rect(5, 26, 10, 8, "steel0"); c.hline(5, 25, 10, "steel4"); c.rect(6, 27, 8, 6, "carbon0")
    if run: c.stamp(6, 28, FIRE[f], {str(i): f"flame{i}" for i in range(4)})
    elif st in ("activa", "bloqueada"): c.hline(8, 32, 4, "flame0"); c.hline(9, 31, 2, "flame1" if f == 0 else "flame2")
    c.hline(5, 36, 10, "carbon1"); c.hline(5, 38, 10, "carbon1")
    plate(c, 17, 13, 14, 29, "paint", 2); c.rect(19, 16, 10, 18, "carbon0")
    for k, x in enumerate((19, 25)):                              # pistones en contrafase
        d = (0, 1, 3, 4, 3, 1)[(f + 3 * k) % 6] if run else (1, 3)[k]
        c.vline(x, 16, 11, "steel3"); c.vline(x + 3, 16, 11, "steel1")
        c.rect(x + 1, 17 + d, 2, 4, "steel4"); c.hline(x, 17 + d, 4, "steel5"); c.hline(x, 20 + d, 4, "steel2")
        c.vline(x + 1, 21 + d, 10 - d, "steel4"); c.vline(x + 2, 21 + d, 10 - d, "steel2")
    c.rect(19, 31, 10, 2, "steel3"); c.hline(19, 32, 10, "steel1")
    c.rect(31, 31, 4, 3, "steel3"); c.hline(31, 31, 4, "steel5"); c.hline(31, 33, 4, "steel1")   # eje
    plate(c, 33, 38, 13, 4, "steel", 2)
    wheel(c, 38, 31, 8, 0, "copper")                              # bobinado fijo, rotor móvil
    for a in range(12): c.set(38 + round(7.4 * math.cos(a * math.pi / 6)), 31 + round(7.4 * math.sin(a * math.pi / 6)), "copper0")
    wheel(c, 38, 31, 5, (f * math.pi / 12) if run else 0)
    c.rect(37, 18, 3, 5, "steel2"); c.vline(37, 18, 5, "steel4")
    c.stamp(36, 12, [".555.", "43332", ".322.", "43332", ".322.", "43332"], {str(i): f"steel{i}" for i in range(6)})
    if run: c.set(38, 11, "energy1"); c.set(38 + (f % 2) * 2 - 1, 10, "energy0")
    plate(c, 1, 42, 46, 3, "steel", 2); hazard(c, 18, 42, 12)
    for x in (2, 39): plate(c, x, 45, 6, 2, "steel", 1)
    if st == "mantenimiento": open_panel(c, 4, 35, 11, 6)
    screen(c, 20, 35, st, f)
    if st == "danada": scorch(c, 21, 14, ((3, 5), (4, 6), (3, 7), (4, 8))); scorch(c, 5, 30, ((5, 4), (6, 5), (5, 6)))
    if st == "sin_energia": dim(c)
    c.outline(); lamp(c, 20, 6, lights(st) or st == "danada" and f == 1); c.vline(23, 11, 2, "steel3"); c.vline(24, 11, 2, "steel1")
    if st == "danada": spark(c, 26, 16, f)
    if st == "mantenimiento": sign(c, 30, 38)
    return c


def rows(fn): return [(n, [fn(n, f) for f in range(k)], ms, k > 1) for n, k, ms in STATES]


ICONS = {  # 8x8, forma distinta por estado
    "inactiva": (["........", "..cccc..", ".cc..cc.", ".c....c.", ".c....c.", ".cc..cc.", "..cccc..", "........"], "carbon3"),
    "activa": (["........", "..cccc..", ".cccccc.", ".cccccc.", ".cccccc.", ".cccccc.", "..cccc..", "........"], "ok"),
    "procesando": (["........", ".cc.....", ".cccc...", ".cccccc.", ".cccccc.", ".cccc...", ".cc.....", "........"], "ok"),
    "bloqueada": (["...cc...", "...cc...", "..ckkc..", "..ckkc..", ".cckkcc.", ".cccccc.", "ccckkccc", "cccccccc"], "warn"),
    "sin_energia": (["r...ccc.", "rr.ccc..", ".rrkc...", ".crrkcc.", "..krrc..", "..ckrr..", ".cc.krr.", "......rr"], "energy1"),
    "danada": (["cc....cc", "ccc..ccc", ".cccccc.", "..cccc..", "..cccc..", ".cccccc.", "ccc..ccc", "cc....cc"], "danger"),
    "mantenimiento": (["cc..cc..", "cc..cc..", "cccccc..", ".cccc...", "..cccc..", "...cccc.", "....cccc", ".....cc."], "select")}


def status(n, f):
    c = Canvas(10, 10); m, col = ICONS[n]
    c.stamp(1, 1, m, {"c": col, "k": "carbon0", "r": "danger"})
    if f:                                                        # segundo frame: solo queda el perfil
        q = Canvas(10, 10)
        for y in range(10):
            for x in range(10):
                if c.get(x, y) == col: q.set(x, y, col if any(c.get(x + a, y + b) != col for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) else "carbon2")
                elif c.get(x, y): q.set(x, y, c.get(x, y))
        c = q
    add_ = [(x, y) for y in range(10) for x in range(10) if c.get(x, y) is None and any(c.get(x + a, y + b) not in (None, "carbon0") for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in add_: c.set(x, y, "carbon0")
    return c


def register():
    names = [s[0] for s in STATES]
    add("machine_drill", "Taladro", "machines/extraction", (48, 64), rows(drill), "Extrae el mineral del yacimiento que tiene debajo", huella_tiles=[3, 4], anclaje=(0, 64), emisivo=True, estados=names, direcciones=["e"],
        puertos=[{"tipo": "entrada", "medio": "energia", "tile": [0, 0], "lado": "n"}, {"tipo": "salida", "medio": "solido", "tile": [2, 3], "lado": "e"}], dependencias=["ui_status_lights", "fx_dust_small"], generador=G)
    add("machine_crusher", "Trituradora", "machines/processing", (48, 48), rows(crush), "Convierte mineral en bruto en mineral triturado", huella_tiles=[3, 3], anclaje=(0, 48), emisivo=True, estados=names, direcciones=["e"],
        puertos=[{"tipo": "entrada", "medio": "solido", "tile": [1, 0], "lado": "n"}, {"tipo": "salida", "medio": "solido", "tile": [2, 2], "lado": "e"}, {"tipo": "entrada", "medio": "energia", "tile": [2, 0], "lado": "n"}], dependencias=["ui_status_lights", "fx_dust_small", "fx_sparks"], generador=G)
    add("power_generator", "Generador", "machines/energy", (48, 48), rows(generator), "Quema combustible y alimenta la red", huella_tiles=[3, 3], anclaje=(0, 48), emisivo=True, estados=names, direcciones=["e"],
        puertos=[{"tipo": "entrada", "medio": "solido", "tile": [0, 2], "lado": "w"}, {"tipo": "salida", "medio": "energia", "tile": [2, 0], "lado": "n"}], dependencias=["ui_status_lights"], generador=G)
    add("ui_status_lights", "Iconos de estado de máquina", "ui/icons", (10, 10), [(n, [status(n, 0), status(n, 1)] if n != "inactiva" else [status(n, 0)], 500 if n != "inactiva" else 0, n != "inactiva") for n in names], "Flota sobre la máquina. Dibujo de 8x8 con 1 px de contorno", anclaje=(5, 10), mosaico="tile", generador=G)
