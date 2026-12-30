"""Objetos, menas y flora. Reutiliza lump/deposit/INGOT/CRUSHED del pack y los lleva a otras rampas."""
import random
from core import Canvas
from nature import organic, halo, crystals, lump, deposit, spike
from generators.iron import px, INGOT, CRUSHED, vein, cavity, IRON_B, B2
from parts import plate, bolt, hazard, gear, tube_v, tube_h


def remap(c, m):
    """Cambia rampas enteras. m: {origen: destino}. Conserva el tono relativo."""
    from core import PALETTE
    n = lambda r: len(PALETTE["rampas"][r]["tonos"])
    o = Canvas(c.w, c.h)
    for y in range(c.h):
        for x in range(c.w):
            q = c.px[y][x]
            if q:
                r = q.rstrip("0123456789"); t = q[len(r):]
                if r in m and t != "":
                    d = m[r]; k = round(int(t) * (n(d) - 1) / (n(r) - 1)); q = f"{d}{k}"
            o.px[y][x] = q
    return o


# mineral -> (tonos oscuro→claro, tono de los valles, brillo)
ORES = {
    "hierro": (["steel0", "paint0", "steel1", "steel2", "steel3", "steel4"], "paint1", None),
    "cobre": (["copper0", "copper1", "copper1", "copper2", "copper2", "copper3"], "karst2", None),
    "carbon": (["carbon0", "carbon0", "carbon1", "carbon2", "carbon3"], None, "steel3"),
    "arcilla": (["soil0", "copper0", "soil2", "soil3", "copper3"], None, None),
    "caliza": (["sand0", "sand1", "sand2", "sand3", "steel5"], "sand1", None),
    "azufre": (["sulfur0", "sulfur1", "sulfur1", "sulfur2", "sulfur3"], "sulfur0", "sulfur3"),
    "titanio": (["steel0", "slate1", "slate2", "slate3", "slate4"], "steel1", "steel5"),
    "tungsteno": (["carbon0", "carbon1", "steel1", "carbon3", "steel3"], "basalt1", "steel5"),
    "niquel": (["sand0", "sand0", "sand1", "sand2", "sand3"], "karst2", "sand3"),
    "litio": (["basalt0", "basalt2", "basalt3", "basalt4", "crystal3"], "basalt1", "crystal3"),
    "cobalto": (["cobalt0", "cobalt0", "cobalt1", "cobalt2", "cobalt3"], None, "cobalt3"),
    "uranio": (["uran0", "uran0", "uran1", "uran2", "uran3"], "carbon1", "uran3"),
    "heliolita": (["helio0", "helio0", "helio1", "helio2", "helio3"], None, "helio3"),
    "fosil": (["soil0", "soil1", "sand0", "sand1", "sand3"], "soil1", "sand3"),
    "anomalo": (["crystal0", "cobalt0", "crystal1", "helio2", "helio3"], "crystal2", "select"),
}
FLAT = {"carbon", "fosil", "caliza"}          # lentes horizontales
SMALL = [(5.5, 6, 3.6, 3.4, 4), (10.5, 8.5, 3.6, 3.2, 4), (6, 11.5, 2.8, 2.4, 3), (12, 13, 1.8, 1.6, 2)]
SMALL2 = [(10, 5.5, 3.4, 3, 4), (5, 8.5, 3, 3, 4), (10.5, 11.5, 3.4, 2.8, 4)]
LENS = [(9, 9, 8, 3.8, 4), (20, 7, 8, 3.4, 4), (14, 14, 11, 4, 5), (25, 14, 6, 3.4, 4), (7, 19, 6, 3.4, 4), (18, 20, 9, 3.8, 5), (27, 22, 4, 2.6, 3), (11, 25, 7, 3, 3), (22, 26, 5, 2.4, 3)]


def ore32(k, var, part):
    """Bloque 2x2. part: 0 lleno, 1 parcial."""
    if k == "hierro": return vein(var, "lleno" if not part else "parcial")
    if k == "cobre" and not part and var == 0: return deposit("copper")
    if k == "carbon" and not part and var == 0: return deposit("coal")
    if k == "cristal":
        c = Canvas(32, 32)
        for (cx, cy) in (((10, 15), (24, 28)) if not part else ((22, 27),)) if var == 0 else (((22, 14), (9, 29)) if not part else ((10, 28),)):
            crystals(c, ((cx - 4, cy, 8, 3, -1.6), (cx + 3, cy, 9, 4, 1.5), (cx - 1, cy, 12, 4, .4)))
        return c
    tones, low, hi = ORES[k]
    b = LENS if k in FLAT else (IRON_B if var == 0 else B2)
    if var and k in FLAT: b = [(32 - x, 32 - y, rx, ry, h) for x, y, rx, ry, h in b]
    c = Canvas(32, 32)
    if part:
        for n, (x, y, rx, ry, _) in enumerate(b):
            if n % 2 == 0 and rx > 2.7: cavity(c, x, y, rx * .9, ry * .9)
        for r in c.px:
            for i, q in enumerate(r):
                if q == "paint1": r[i] = tones[1]
        b = [q for n, q in enumerate(b) if n % 2]
    o = Canvas(32, 32); organic(o, b, tones, low=low, bias=-.06)
    if hi:
        for x, y, *_ in b:
            x, y = int(x) - 1, int(y) - 2
            if o.get(x, y): o.set(x, y, hi); o.set(x + 1, y, hi) if o.get(x + 1, y) else None
    c.blit(o, 0, 0); halo(c); return c


def ore16(k, var, part):
    c = Canvas(16, 16)
    if k == "cristal":
        crystals(c, ((3, 13, 6, 3, -1.5), (9, 13, 8, 3, 1.6)) if var else ((4, 13, 7, 3, -1.5), (9, 13, 6, 3, 1.6), (6, 13, 10, 4, .4))); return c
    if k == "hierro": tones, low, hi = ORES[k]
    tones, low, hi = ORES[k]; b = SMALL if var == 0 else SMALL2
    if k in FLAT: b = [(8, 5, 6, 2.6, 4), (7, 10, 6, 2.8, 4), (11, 13, 3.4, 1.6, 3)] if var == 0 else [(7, 4, 5, 2.2, 3), (9, 8.5, 6, 2.8, 4), (6, 12.5, 4, 1.8, 3)]
    if part: b = b[:1] + b[3:]
    organic(c, b, tones, low=low, bias=-.04)
    if hi:
        for x, y, *_ in b:
            if c.get(int(x) - 1, int(y) - 1): c.set(int(x) - 1, int(y) - 1, hi)
    halo(c); return c


def chunk_item(k):
    """Mineral extraído de 12 px."""
    if k in ("hierro", "cobre", "carbon", "cristal"): return lump({"hierro": "iron", "cobre": "copper", "carbon": "coal", "cristal": "crystal"}[k])
    c = Canvas(16, 16)
    if k == "piedra": tones, low, hi = ["steel0", "steel1", "steel2", "steel3", "steel4"], None, None
    else: tones, low, hi = ORES[k]
    b = {"caliza": [(6, 7, 4.6, 3.6, 5), (10, 10, 4.4, 3.2, 4)], "arcilla": [(8, 9, 5.6, 4.2, 5), (5, 11, 3, 2.4, 3)], "azufre": [(5, 9, 3.4, 4, 4), (10, 7, 3.6, 4, 5), (9, 11, 4.4, 2.6, 4)],
         "fosil": [(5, 7, 3.4, 3, 4), (9, 8, 4, 3.6, 4), (11, 11, 3, 2.6, 3)]}.get(k, [(6, 7, 4.4, 4, 5), (10, 9, 4.2, 4, 5), (7, 11, 4, 3, 4)])
    organic(c, b, tones, low=low, bias=.04)
    if hi:
        for x, y in ((5, 5), (9, 7)): 
            if c.get(x, y): c.set(x, y, hi)
    if k == "fosil":
        for x, y in ((6, 6), (8, 6), (10, 8), (6, 9), (8, 10)): c.set(x, y, "soil1")
    c.outline(); return c


def heap(m): return remap(px(CRUSHED), m)
def ingot(m, mark=None):
    c = remap(px(INGOT), m)
    if mark:
        for x, y in ((5, 10), (6, 10)): c.set(x, y, mark)
    return c


def plates(r, hi=0):
    c = Canvas(16, 16); n = {"steel": 5, "slate": 4, "copper": 3, "cobalt": 3}[r]
    for k in range(3):
        y = 11 - k * 3
        for j in range(3):
            x = 4 - j + k % 2; c.hline(x, y - 2 + j, 9, f"{r}{max(0, n - (0 if j == 0 else 1) - (0 if r != 'steel' or hi else 1))}")
        c.hline(2 + k % 2, y + 1, 9, f"{r}1")
    c.outline(); return c


def block(r, t, mark=False):
    c = Canvas(16, 16)
    for (x, y) in ((2, 9), (8, 9), (5, 4)):
        plate(c, x, y, 6, 4, r, t)
        if mark: c.set(x + 2, y + 2, f"{r}{t - 1}"); c.set(x + 3, y + 1, f"{r}{t + 1}")
    c.outline(); return c


def make(fn):
    c = Canvas(16, 16); fn(c); c.outline(); return c


def _wood(c):
    for k, (x, y) in enumerate(((3, 10), (6, 6), (2, 4))):
        c.rect(x, y, 9, 3, "soil3"); c.hline(x, y, 9, "soil4"); c.hline(x, y + 2, 9, "soil2"); c.rect(x + 9, y, 2, 3, "sand2"); c.set(x + 9, y + 1, "soil2")
def _cable(c):
    for r, col in ((5, "copper1"), (4, "copper2"), (3, "copper3")):
        for a in range(-r, r + 1):
            b = round((r * r - a * a) ** .5 * .75)
            for s in (-b, b): c.set(8 + a, 8 + s, col if s < 0 else "copper1")
    c.hline(11, 12, 3, "copper2")
def _gear(c): gear(c, 8, 8, 5, 8); c.rect(7, 7, 2, 2, "carbon0")
def _comp(c):
    gear(c, 6, 7, 4, 7); plate(c, 8, 8, 6, 5, "paint", 2); c.set(10, 10, "steel5"); c.rect(5, 6, 2, 2, "carbon0"); tube_h(c, 2, 12, 8, 2)
def _tube(c):
    for y in (4, 8, 11): tube_h(c, 2, y, 11, 3, "steel", 5); c.vline(13, y, 3, "steel1"); c.set(12, y + 1, "carbon0")
def _bottle(r, a, b):
    def f(c):
        plate(c, 4, 5, 8, 9, "steel", 2); c.rect(5, 7, 6, 5, f"{r}{a}"); c.hline(5, 7, 6, f"{r}{b}"); c.rect(6, 2, 4, 3, "steel3"); c.hline(6, 2, 4, "steel5")
    return f
def _circ(r, chip, legs="paint3"):
    def f(c):
        c.rect(2, 4, 12, 9, f"{r}1"); c.hline(2, 4, 12, f"{r}2"); c.hline(2, 12, 12, f"{r}0")
        c.rect(5, 6, 5, 4, chip); c.hline(5, 6, 5, "steel4")
        for x in (3, 5, 7, 9, 11): c.set(x, 11, legs)
        c.hline(11, 6, 2, legs); c.set(12, 8, "copper3"); c.set(3, 6, legs); c.set(3, 8, legs)
    return f
def _bat(c):
    for x in (3, 8): plate(c, x, 4, 5, 10, "basalt", 3); c.rect(x + 1, 2, 3, 2, "steel4"); c.hline(x, 8, 5, "steel5"); c.set(x + 2, 10, "energy1")
def _coil(c):
    plate(c, 6, 1, 4, 14, "steel", 3)
    for y in range(3, 13, 2): c.hline(3, y, 10, "helio2"); c.hline(3, y + 1, 10, "helio1"); c.set(4, y, "helio3")
def _lens(c):
    for y in range(-5, 6):
        for x in range(-5, 6):
            d = x * x + y * y
            if d < 30: c.set(8 + x, 8 + y, "steel3" if d > 20 else "water3" if x + y < -3 else "crystal2" if x + y > 4 else "water2")
def _mod(c):
    plate(c, 2, 3, 12, 11, "steel", 2); c.rect(4, 5, 8, 5, "carbon0"); c.hline(5, 6, 4, "ok"); c.hline(5, 8, 6, "energy1"); hazard(c, 4, 11, 8, 2)
def _core(c):
    for y in range(-6, 7):
        for x in range(-6, 7):
            d = abs(x) + abs(y)
            if d < 8: c.set(8 + x, 8 + y, "steel4" if d > 5 and x + y < 0 else "steel1" if d > 5 else "helio3" if d < 2 else "helio2" if d < 4 else "crystal1")
def _rod(c):
    for x in (3, 7, 11): tube_v(c, x, 3, 3, 11, "steel", 5); c.rect(x, 5, 3, 7, "uran2"); c.vline(x, 5, 7, "uran3")
def _waste(c): plate(c, 3, 4, 10, 10, "sulfur", 1); hazard(c, 3, 7, 10, 3); c.rect(5, 2, 6, 2, "steel2"); c.set(7, 12, "uran3"); c.set(8, 12, "uran3")
def _spare(c): plate(c, 2, 6, 12, 8, "paint", 2); c.rect(6, 3, 4, 3, "steel3"); c.rect(7, 4, 2, 2, "carbon0"); c.rect(6, 9, 4, 2, "steel5"); c.rect(7, 8, 2, 4, "steel5")
def _probe(c): tube_v(c, 6, 2, 4, 9, "paint", 3); c.rect(5, 5, 6, 2, "steel4"); c.hline(6, 11, 4, "steel3"); c.hline(7, 12, 2, "steel4"); c.set(7, 13, "steel5"); c.set(7, 3, "energy1"); c.set(8, 3, "energy1")
def _drone(c): plate(c, 5, 7, 6, 4, "paint", 2); c.hline(1, 5, 5, "steel4"); c.hline(10, 5, 5, "steel4"); c.set(3, 6, "steel2"); c.set(12, 6, "steel2"); c.hline(3, 7, 10, "steel2"); c.rect(7, 9, 2, 2, "energy1"); c.set(5, 11, "steel1"); c.set(10, 11, "steel1")
def _tnt(c):
    for x in (3, 7, 11): c.rect(x, 5, 3, 9, "copper1"); c.vline(x, 5, 9, "copper2")
    c.hline(3, 8, 11, "carbon1"); c.vline(8, 2, 3, "steel4"); c.set(9, 1, "flame2")
def _comb(c): _bottle("paint", 2, 3)(c); hazard(c, 5, 10, 6, 2)
def _poly(c):
    for x, y in ((3, 9), (8, 9), (5, 5)): c.rect(x, y, 5, 4, "water2"); c.hline(x, y, 5, "water3"); c.hline(x, y + 3, 5, "water1")
def _synth(c):
    for i in range(4): c.hline(3 + i % 2, 4 + i * 3, 10, "crystal2"); c.hline(3 + i % 2, 5 + i * 3, 10, "helio1"); c.set(4, 4 + i * 3, "helio3")
def _glass(c):
    c.rect(3, 3, 10, 11, "water2"); c.vline(3, 3, 11, "water3"); c.hline(3, 3, 10, "water3"); c.vline(12, 4, 10, "water1"); c.hline(4, 13, 9, "water1")
    for i in range(4): c.set(5 + i, 9 - i, "select"); c.set(6 + i, 10 - i, "water3")
def _kit(r, t):
    def f(c):
        plate(c, 2, 5, 12, 9, r, t); c.rect(5, 2, 6, 3, "steel1"); c.rect(6, 3, 4, 2, "carbon0"); c.hline(5, 2, 6, "steel4")
        c.rect(6, 8, 4, 4, "sand3"); c.set(7, 9, "carbon1"); c.set(8, 10, "carbon1"); c.hline(2, 7, 12, f"{r}{t-1}")
    return f


S = {"steel": "steel"}
ITEMS = {
    **{k: (lambda k=k: chunk_item(k)) for k in ("piedra", "carbon", "hierro", "cobre", "arcilla", "caliza", "azufre", "titanio", "tungsteno", "niquel", "litio", "cobalto", "uranio", "cristal", "heliolita", "fosil", "anomalo")},
    "arena": lambda: heap({"steel": "sand", "paint": "sand"}), "madera": lambda: make(_wood),
    "hierro_t": lambda: px(CRUSHED), "cobre_t": lambda: heap({"steel": "copper", "paint": "karst"}), "titanio_t": lambda: heap({"steel": "slate", "paint": "slate"}),
    "tungsteno_t": lambda: heap({"steel": "carbon", "paint": "basalt"}), "niquel_t": lambda: heap({"steel": "sand", "paint": "karst"}), "cobalto_t": lambda: heap({"steel": "cobalt", "paint": "cobalt"}),
    "hierro_c": lambda: heap({"paint": "steel"}), "cobre_c": lambda: heap({"steel": "copper", "paint": "copper"}), "litio_c": lambda: heap({"steel": "basalt", "paint": "crystal"}),
    "grava": lambda: heap({"steel": "steel", "paint": "steel"}) and heap({"steel": "karst", "paint": "steel"}), "escoria": lambda: heap({"steel": "abyss", "paint": "flame"}), "coque": lambda: heap({"steel": "carbon", "paint": "carbon"}),
    "cemento": lambda: heap({"steel": "steel", "paint": "sand"}),
    "l_hierro": lambda: px(INGOT), "l_cobre": lambda: ingot({"steel": "copper"}), "acero": lambda: ingot({"steel": "steel"}, "energy0") , "l_titanio": lambda: ingot({"steel": "slate"}, "slate0"),
    "l_tungsteno": lambda: ingot({"steel": "carbon"}, "steel5"), "l_niquel": lambda: ingot({"steel": "sand"}), "l_cobalto": lambda: ingot({"steel": "cobalt"}), "aleacion": lambda: ingot({"steel": "basalt"}, "helio3"),
    "ladrillo": lambda: block("copper", 1, True), "hormigon": lambda: block("sand", 1), "vidrio": lambda: make(_glass), "polimero": lambda: make(_poly), "combustible": lambda: make(_comb), "compuesto": lambda: make(_synth),
    "p_hierro": lambda: plates("steel"), "p_acero": lambda: plates("steel", 1), "p_titanio": lambda: plates("slate"), "tubo": lambda: make(_tube), "cable": lambda: make(_cable), "engranaje": lambda: make(_gear), "componente": lambda: make(_comp),
    "circuito": lambda: make(_circ("karst", "carbon1")), "procesador": lambda: make(_circ("cobalt", "carbon0", "steel5")), "bateria": lambda: make(_bat), "bobina": lambda: make(_coil), "lente": lambda: make(_lens), "modulo": lambda: make(_mod), "nucleo": lambda: make(_core),
    "barra_u": lambda: make(_rod), "residuo": lambda: make(_waste), "repuesto": lambda: make(_spare), "sonda": lambda: make(_probe), "dron_r": lambda: make(_drone), "explosivo": lambda: make(_tnt),
    "k1": lambda: make(_kit("soil", 3)), "k2": lambda: make(_kit("paint", 2)), "k3": lambda: make(_kit("water", 2)), "k4": lambda: make(_kit("crystal", 2)), "k5": lambda: make(_kit("helio", 2)),
}


# ---------------------------------------------------------------- FLORA Y HITOS

def tree(v):
    """Pino achaparrado de altura. 32x48."""
    c = Canvas(32, 48); h = (40, 32, 45)[v]
    c.rect(14, 48 - 14, 4, 14, "soil2"); c.vline(14, 34, 14, "soil3"); c.vline(17, 34, 14, "soil1")
    for k in range(4):
        y0 = 48 - h + k * (h - 10) // 4; w = 5 + k * 3
        for j in range((h - 10) // 4 + 4):
            ww = max(1, round(w * (j + 1) / ((h - 10) // 4 + 4)))
            for x in range(-ww, ww):
                t = 3 if x < -ww * .3 and j % 4 < 2 else 2 if x < ww * .2 else 1
                if j > (h - 10) // 4 + 1 and (x + v) % 3 == 0: continue
                c.set(16 + x, y0 + j, f"moss{t}")
    c.outline(); return c


def petrified(v):
    """Tronco fosilizado con vetas de ópalo. 32x64."""
    c = Canvas(32, 64); h = (52, 38, 60)[v]
    for j in range(h):
        y = 63 - j; w = 4 + max(0, 6 - j) // 2 - (j > h * .6); x0 = 14 + round(2 * __import__("math").sin(j * .09 + v))
        for i in range(w):
            u = i / w; c.set(x0 + i, y, "sand2" if u < .25 else "sand1" if u < .6 else "sand0")
            if (j + i * 3) % 11 == 0: c.set(x0 + i, y, "soil1")
            if (j * 3 + i) % 23 == 0: c.set(x0 + i, y, "copper2")
    for (a, d, l) in ((.5, 1, 9), (.68, -1, 11), (.85, 1, 7)):
        y = 63 - int(h * a); x = 15 + round(2 * __import__("math").sin(h * a * .09 + v))
        for i in range(l):
            yy = y - i // 2 - (i > l // 2) * (i - l // 2); c.rect(x + d * i, yy, 2, 3 - (i > l // 2), "sand1"); c.set(x + d * i, yy, "sand2")
    c.outline(); return c


def bush(kind, v):
    c = Canvas(16, 16)
    if kind == "hierba":
        for i, h in enumerate(((3, 6, 5, 7, 4, 3), (2, 4, 6, 3, 5, 2), (5, 3, 4, 6, 7, 4))[v]):
            for j in range(h): c.set(3 + i * 2 + (j > h // 2) * (1 if i % 2 else -1), 15 - j, "moss3" if j == h - 1 else "moss2" if j > 1 else "moss1")
    elif kind == "seca":
        for i, h in enumerate(((5, 8, 6), (7, 4, 8), (4, 7, 5))[v]):
            for j in range(h): c.set(4 + i * 3 + round((i - 1) * j * .35), 15 - j, "soil3" if j > h - 3 else "soil2")
    elif kind == "ceniza":
        organic(c, [(6, 13, 4, 3, 3), (11, 14, 3, 2, 2)] if v else [(8, 13, 5, 3.4, 4)], ["basalt0", "basalt1", "basalt2", "basalt3"], bias=0); c.set(8, 12, "flame1") if v == 0 else None
    return c


def vent():
    """Fumarola volcánica 32x32."""
    c = Canvas(32, 32)
    organic(c, [(16, 28, 14, 8, 8), (13, 20, 7, 8, 8), (18, 22, 7, 7, 7), (15, 14, 5, 6, 6)], ["basalt0", "basalt1", "basalt2", "basalt3", "basalt4"], bias=-.05)
    c.rect(12, 9, 6, 2, "flame0"); c.hline(13, 9, 4, "flame2")
    for x, y in ((14, 12), (14, 13), (15, 14), (15, 15), (16, 17), (16, 18), (15, 20)): c.set(x, y, "flame1")
    c.outline(); return c


def crate(kind, opened):
    """Hallazgos: archivo, tecnología perdida, anomalía. 16x16 / 32x32."""
    c = Canvas(16, 16)
    if kind == "archivo":
        plate(c, 2, 5, 12, 10, "karst", 2); c.rect(4, 7, 8, 3, "carbon0"); c.hline(5, 8, 5, "ok" if not opened else "carbon2"); c.hline(4, 12, 8, "karst1"); c.rect(6, 3, 4, 2, "steel3")
    else:
        plate(c, 1, 6, 14, 9, "steel", 2); hazard(c, 2, 11, 12, 2); c.rect(6, 7, 4, 3, "carbon0"); c.rect(7, 8, 2, 1, "energy1" if not opened else "carbon2")
        if opened: c.rect(2, 3, 12, 3, "steel1")
    c.outline(); return c


def monolith(f):
    c = Canvas(32, 48)
    for y in range(4, 47):
        w = 7 + (y > 40) * (y - 40) // 2 - max(0, 9 - y)
        for x in range(-w, w): c.set(16 + x, y, "abyss3" if x < -w * .5 else "abyss2" if x < w * .3 else "abyss1")
    for k, y in enumerate(range(10, 40, 5)):
        t = "helio3" if (k + f) % 4 == 0 else "helio2" if (k + f) % 4 == 1 else "helio1"
        w = (5, 3, 6, 4, 6, 3)[k]; c.hline(16 - w // 2 - 1, y, w, t); c.set(16 + (k % 3) - 1, y + 2, t)
    c.outline(); return c
