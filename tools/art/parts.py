"""MAQUINARIA (industrial funcional) y BASE (limpio moderno)."""
import math
from core import Canvas, PALETTE


def top(r): return len(PALETTE["rampas"][r]["tonos"]) - 1


def bolt(c, x, y): c.set(x, y, "steel5"); c.set(x + 1, y + 1, "steel0")


def plate(c, x, y, w, h, r="steel", base=2):
    """Chapa limpia: arista clara de 1 px arriba, luz a la izquierda, sombra abajo y derecha."""
    c.rect(x, y, w, h, f"{r}{base}")
    c.vline(x, y, h, f"{r}{min(top(r), base + 1)}")
    c.vline(x + w - 1, y, h, f"{r}{base - 1}"); c.hline(x, y + h - 1, w, f"{r}{base - 1}")
    c.hline(x, y, w, f"{r}{min(top(r), base + (2 if r == 'steel' else 1))}")


def tube_v(c, x, y, w, h, r="steel", hi=5):
    for i in range(w):
        u = (i + .5) / w
        c.vline(x + i, y, h, f"{r}{max(0, hi - (1 if u < .2 else 0 if u < .4 else 2 if u < .65 else 3 if u < .85 else 4))}")


def tube_h(c, x, y, w, h, r="steel", hi=4):
    for j in range(h):
        u = (j + .5) / h
        c.hline(x, y + j, w, f"{r}{max(0, hi - (1 if u < .2 else 0 if u < .45 else 2 if u < .75 else 3))}")


def flange(c, x, y, w): c.hline(x, y, w, "steel5"); c.hline(x, y + 1, w, "steel1")


def hazard(c, x, y, w, h=3):
    """Franja de riesgo a 45 grados: marca toda zona con piezas móviles."""
    for j in range(h):
        for i in range(w): c.set(x + i, y + j, "paint3" if (i + j) % 6 < 3 else "carbon1")


def gear(c, cx, cy, r, teeth, phase=0.0, ra="steel"):
    for y in range(-r - 1, r + 2):
        for x in range(-r - 1, r + 2):
            d = math.hypot(x, y); a = math.atan2(y, x) + phase
            edge = r + (.6 if math.cos(a * teeth) > 0 else -.9)
            if d > edge: continue
            s = -(x * .6 + y * .8) / r
            t = 0 if d < 1.2 else 4 if s > .55 else 3 if s > 0 else 2 if s > -.5 else 1
            if ra == "steel" and 1.2 <= d < r * .55: t = max(1, t - 1)
            c.set(cx + x, cy + y, f"{ra}{t}")


def gauge(c, x, y, a=1):
    """Manómetro 7x7; la aguja da la lectura."""
    c.stamp(x, y, ["..sss..", ".swwwd.", "swwwwwd", "swwkwwd", "swwwwwd", ".dwwwd.", "..ddd.."],
            {"s": "steel4", "d": "steel1", "w": "sand3", "k": "carbon0"})
    for k in (1, 2): c.set(x + 3 + k * (a == 1), y + 3 - k, "paint1")


def lamp(c, x, y, on=True):
    """Foco estanco 8x5: rasgo distintivo. Visera, lente larga y cuerpo oscuro."""
    c.stamp(x, y, ["ssssssdd", "oooooooo", ".oaaabo.", ".oabbco.", ".oooooo."],
            {"s": "steel4", "d": "steel2", "o": "steel0", "a": "flame3" if on else "steel2", "b": "flame2" if on else "steel1", "c": "flame1" if on else "steel1"})


def display(c, x, y, state="ok"):
    c.rect(x, y, 8, 5, "carbon0"); c.hline(x, y, 8, "carbon2")
    c.rect(x + 1, y + 2, 2, 2, state); c.hline(x + 4, y + 2, 3, "carbon3"); c.hline(x + 4, y + 3, 2, "carbon3")


def hose(c, pts):
    """Manguera de goma de 2 px por tramos rectos."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for k in range(n + 1):
            x, y = x0 + round((x1 - x0) * k / max(1, n)), y0 + round((y1 - y0) * k / max(1, n))
            c.set(x, y, "carbon3"); c.set(x + 1, y, "carbon1") if y0 != y1 else c.set(x, y + 1, "carbon1")


def auger(c, cx, y, h, w, phase=0):
    """Barrena: eje claro y alabes en diagonal; la punta se estrecha."""
    for j in range(h):
        k = h - j; half = min(w // 2, max(1, round(k * .75)))
        for i in range(-half, half):
            band = (j * 2 - i - phase * 2) % 12
            col = ("steel5" if i < 0 else "steel4") if band < 2 else ("steel3" if i < 0 else "steel2") if band < 6 else ("steel1" if -2 <= i < 2 else None)
            if col is None: col = "steel1" if i < 0 else "steel0"
            if col: c.set(cx + i, y + j, col)
        for i, t in ((-1, 3), (0, 2)):
            if (j * 2 - i - phase * 2) % 12 >= 6: c.set(cx + i, y + j, f"steel{t}")


def drill_machine(on=True):
    """Taladro 48x64. Se lee el recorrido: motor -> engranaje -> cabezal -> barrena; el pistón empuja."""
    c = Canvas(48, 64)
    # torre: guías y riostras
    for x in (15, 30):
        plate(c, x, 6, 3, 50, "steel", 2)
        for y in range(10, 54, 8): c.set(x + 1, y, "steel0")
    plate(c, 12, 3, 24, 5, "steel", 3); bolt(c, 14, 5); bolt(c, 32, 5)
    # pistón hidráulico
    tube_v(c, 21, 8, 6, 9, "paint", 3); c.hline(20, 16, 8, "steel4"); c.hline(20, 17, 8, "steel1")
    tube_v(c, 22, 18, 4, 5, "steel", 5)
    # cabezal móvil con engranaje
    plate(c, 13, 23, 22, 11, "paint", 2); c.rect(17, 25, 14, 8, "carbon1")
    gear(c, 24, 28, 4, 8); c.rect(23, 27, 2, 2, "carbon0")
    for x in (17, 29): c.vline(x, 26, 6, "steel2"); c.vline(x + 1, 26, 6, "steel4")
    bolt(c, 14, 25); bolt(c, 32, 25)
    # barrena
    tube_v(c, 21, 34, 6, 3, "steel", 5); auger(c, 24, 37, 25, 12)
    # patín
    for x, w in ((1, 16), (31, 16)):
        plate(c, x, 56, w, 5, "steel", 2); hazard(c, x + 1, 57, w - 2)
        plate(c, x + 1, 61, 4, 2, "steel", 1); plate(c, x + w - 5, 61, 4, 2, "steel", 1)
    # motor con aletas y escape
    tube_v(c, 4, 25, 3, 14, "steel", 4); c.hline(3, 24, 5, "steel5"); c.hline(3, 25, 5, "steel1")
    plate(c, 2, 38, 13, 18, "steel", 2)
    for y in range(41, 50, 2): c.hline(4, y, 9, "carbon1"); c.hline(4, y + 1, 9, "steel3")
    c.rect(4, 52, 9, 2, "paint2"); c.hline(4, 52, 9, "paint3")
    # cuadro de control con manómetro
    plate(c, 33, 36, 13, 20, "paint", 2); gauge(c, 36, 38); display(c, 35, 47, "ok" if on else "carbon2")
    hose(c, [(39, 35), (39, 14), (36, 14)]); hose(c, [(28, 12), (36, 12)])
    c.outline(); lamp(c, 6, 13, on); c.hline(12, 13, 3, "steel4"); c.hline(12, 14, 3, "steel1")
    c.stamp(13, 1, [".55.", "4332", ".22."], {str(i): f"steel{i}" for i in range(6)})
    return c


def crusher(on=True):
    """Trituradora 48x48: tolva, mandíbulas vistas en corte, volante con correa y salida."""
    from nature import lump
    c = Canvas(48, 48)
    for j in range(11):                                         # tolva
        a, b = 5 + j // 2, 35 - j // 2
        c.hline(a, 3 + j, b - a, "steel2"); c.set(a, 3 + j, "steel4"); c.set(a + 1, 3 + j, "steel3"); c.set(b - 1, 3 + j, "steel1")
    c.hline(4, 2, 32, "steel5"); c.hline(4, 3, 32, "steel1")
    hazard(c, 12, 6, 16)
    plate(c, 6, 14, 28, 27, "paint", 2); c.rect(9, 17, 22, 19, "carbon0"); c.hline(9, 17, 22, "carbon1")
    for j in range(17):                                         # mandíbulas dentadas en V
        l, r = 11 + j // 3, 28 - j // 3
        z = 1 if j % 4 < 2 else 0
        c.hline(10, 18 + j, l - 9 + z, "steel3"); c.set(10, 18 + j, "steel2"); c.set(l + z, 18 + j, "steel5")
        c.hline(r - z, 18 + j, 30 - r + z, "steel2"); c.set(r - z, 18 + j, "steel4"); c.set(29, 18 + j, "steel1")
    for x, y in ((14, 17), (20, 19), (17, 24)):
        c.rect(x, y, 5, 4, "slate3"); c.hline(x, y, 4, "slate4"); c.hline(x + 1, y + 3, 4, "slate2"); c.vline(x + 4, y + 1, 3, "slate2")
    bolt(c, 7, 15); bolt(c, 31, 15); bolt(c, 7, 38); bolt(c, 31, 38)
    plate(c, 34, 30, 11, 11, "steel", 2)                        # motor
    for y in (33, 35, 37): c.hline(36, y, 7, "carbon1")
    c.vline(35, 18, 14, "carbon1"); c.vline(44, 18, 14, "carbon1")   # correa
    gear(c, 40, 17, 6, 0)
    for y in range(-4, 5):                                       # llanta hueca con 4 radios
        for x in range(-4, 5):
            if x * x + y * y < 17 and x and y: c.set(40 + x, 17 + y, "carbon1")
    c.rect(39, 16, 3, 3, "steel5"); c.set(40, 17, "steel0"); gear(c, 40, 31, 2, 0)
    plate(c, 3, 41, 43, 4, "steel", 2); display(c, 16, 38 - 1, "ok" if on else "carbon2")
    for x in (4, 39): plate(c, x, 45, 6, 2, "steel", 1)
    c.outline()
    return c


def belt(c, x, y, w, phase=0, items=()):
    """Cinta de 16 px de alto: banda con tacos, rodillos y larguero. Periodo 8."""
    from nature import lump
    for i in range(w):
        c.set(x + i, y + 4, "carbon3" if (i - phase) % 8 < 6 else "steel4"); c.set(x + i, y + 5, "carbon1")
        c.set(x + i, y + 11, "carbon2" if (i + phase) % 8 < 6 else "carbon0")
        c.set(x + i, y + 6, "steel4"); c.set(x + i, y + 7, "steel2"); c.set(x + i, y + 8, "steel2"); c.set(x + i, y + 9, "steel1"); c.set(x + i, y + 10, "steel0")
    for k in range(4, w, 8):
        c.rect(x + k - 1, y + 7, 3, 3, "steel4"); c.hline(x + k - 1, y + 9, 3, "steel1"); c.set(x + k, y + 8, "steel0")
    for k in range(3, w, 15):
        plate(c, x + k, y + 12, 4, 4, "steel", 2)
    for ix, kind in items: c.blit(lump(kind), x + ix, y - 10)


def pipe_h(c, x, y, w):
    tube_h(c, x, y, w, 6, "steel", 4)
    for k in range(0, w, 24):
        plate(c, x + k, y - 1, 3, 8, "steel", 3); c.vline(x + k + 3, y, 6, "steel1")


def cable(c, x0, y0, x1, y1, sag, on=True, phase=0):
    prev = None
    for i in range(x1 - x0 + 1):
        t = i / (x1 - x0); y = round(y0 + (y1 - y0) * t + 4 * sag * t * (1 - t))
        for yy in range(min(y, prev if prev is not None else y), max(y, prev if prev is not None else y) + 1): c.set(x0 + i, yy, "carbon3")
        c.set(x0 + i, y + 1, "carbon0")
        p = (i - phase) % 14
        if on and p < 4: c.set(x0 + i, y, "energy1" if p in (1, 2) else "energy0")
        prev = y


def beam_frame(w=48, h=48):
    """Entibado: madera con fibra curva (material orgánico) y herraje industrial."""
    c = Canvas(w, h)
    def grain(x, y, ww, hh, vertical):
        for j in range(hh):
            for i in range(ww):
                a, b, n = (i, j, ww) if vertical else (j, i, hh)
                k = a + round(1.2 * math.sin(b * .22 + 1)) 
                t = 3 if a == 0 else 1 if a == n - 1 else 2 if k % 3 else (1 if b % 13 < 9 else 2)
                if a == 1 and b % 17 < 6: t = 4
                c.set(x + i, y + j, f"soil{t}")
    grain(5, 9, 6, h - 10, True); grain(w - 11, 9, 6, h - 10, True); grain(1, 3, w - 2, 7, False)
    for x in (4, w - 12):
        plate(c, x, 9, 8, 5, "steel", 2); bolt(c, x + 1, 11); bolt(c, x + 5, 11)
        plate(c, x, h - 4, 8, 3, "steel", 2)
    c.outline(); return c


def pole():
    c = Canvas(16, 48)
    plate(c, 6, 4, 4, 42, "steel", 2); plate(c, 1, 8, 14, 3, "steel", 3); plate(c, 4, 44, 8, 3, "steel", 1)
    hazard(c, 6, 34, 4, 6); c.outline()
    for x in (1, 11): c.stamp(x, 3, [".55.", "4332", ".22.", "4332", ".11."], {str(i): f"steel{i}" for i in range(6)})
    return c


# ------------------------------------------------------------------ BASE

MINER = ["................", ".....oooooo.....", "....o344332o....", "...o34433322o...", "...o3333322LLo..", "...o2222221LLo..",
         "..o1111111111o..", "...oSwwwwvo.....", "...oSwvvvvo.....", "...oSSmmmMo.....", "....oSmmMo......", "..ooakkkkkoo....",
         ".oBBoabbbbbdo...", ".oBBoabbbbbdo...", ".oBCoabbccbddo..", ".oBCoabbbbbdgo..", ".oBCoeeEEeeogo..", "..oooppppppoo...",
         "....oppppqqo....", "....oppqoqqo....", "....oppo.oqqo...", "....oppo.oqqo...", "...oTTTo.oUUUo..", "...oTTTUooUUUUo."]


def miner():
    """Minero 16x24. Formas grandes, 3 tonos por zona y ningún negro."""
    c = Canvas(16, 24)
    c.stamp(0, 0, MINER, {"o": "steel0", "1": "paint1", "2": "paint2", "3": "paint2", "4": "paint3", "L": "flame3", "S": "steel2", "w": "water3", "v": "water2",
                          "m": "steel4", "M": "steel2", "a": "sand3", "b": "sand2", "c": "sand3", "d": "sand1", "k": "sand1", "g": "paint1", "B": "steel3", "C": "steel2",
                          "e": "paint1", "E": "paint3", "p": "steel3", "q": "steel2", "T": "soil3", "U": "soil2"})
    return c


def ui_box(c, x, y, w, h, fill="carbon1", edge="carbon3"):
    """Panel limpio: plano, borde de 1 px y esquinas recortadas."""
    c.rect(x + 1, y, w - 2, h, fill); c.rect(x, y + 1, w, h - 2, fill)
    c.hline(x + 2, y, w - 4, edge); c.hline(x + 2, y + h - 1, w - 4, edge); c.vline(x, y + 2, h - 4, edge); c.vline(x + w - 1, y + 2, h - 4, edge)
    for a, b in ((x + 1, y + 1), (x + w - 2, y + 1), (x + 1, y + h - 2), (x + w - 2, y + h - 2)): c.set(a, b, edge)


def hotbar(sel=0):
    from nature import lump
    c = Canvas(88, 24); ui_box(c, 0, 0, 88, 24)
    for n, k in enumerate(("iron", "copper", "coal", "crystal")):
        ui_box(c, 2 + n * 21, 2, 20, 20, "carbon2" if n != sel else "steel1", "carbon2" if n != sel else "select")
        c.blit(lump(k), 4 + n * 21, 4)
    return c
