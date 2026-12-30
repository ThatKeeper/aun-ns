"""Terreno del juego: seis materiales con textura propia, a partir de paint_rock/paint_far del pack."""
import math, random
import core, nature
from core import Canvas, COLORS
from generators import slate as S

# Rampas añadidas al pack: minerales que la paleta original no cubre (ver docs/ASSETS.md)
EXTRA = {
    "abyss": ["#07070f", "#12121f", "#23243a", "#3c3f5c", "#7d7fa0"],
    "sulfur": ["#5c4a12", "#a98a1e", "#e0c63a", "#fbf08a"],
    "uran": ["#17401f", "#2f8f35", "#6fe04a", "#d3ff9a"],
    "cobalt": ["#1a1f5e", "#2f3fa8", "#5674e6", "#b3c8ff"],
    "helio": ["#0c4a4a", "#12a08c", "#5af0c8", "#e0fff2"],
}
for n, t in EXTRA.items():
    core.PALETTE["rampas"][n] = {"uso": "juego", "tonos": t}
    for i, h in enumerate(t): COLORS[f"{n}{i}"] = tuple(int(h[k:k + 2], 16) for k in (1, 3, 5))

# material: (rampa, semilla, radios, aspecto vertical, giro máximo, nº objetivo)
MATS = {
    "soil": ("soil", 5, (3.4, 4.0, 5.0), 1.05, .6, 70),
    "slate": ("slate", None, None, 1.35, None, 0),
    "karst": ("karst", 21, (5.0, 6.5, 8.0), .85, .35, 34),
    "basalt": ("basalt", 33, (4.2, 4.8, 5.4), .42, .04, 26),
    "sand": ("sand", 8, (5.0, 7.0, 9.0), 2.7, .12, 40),
    "abyss": ("abyss", 44, (6.5, 8.5, 10.5), 1.0, .9, 18),
}
SLATE = (nature.STONES, nature.CELLS)


def build_cells(seed, radii, asp, giro, target):
    rnd, out, tries = random.Random(seed), [], 0
    while len(out) < target and tries < 6000:
        tries += 1
        x, y, r = rnd.uniform(0, 48), rnd.uniform(0, 48), rnd.choice(radii)
        if all(math.hypot((x - a + 24) % 48 - 24, ((y - b + 24) % 48 - 24) * asp) > (r + q) * .66 for a, b, q, *_ in out):
            out.append((x, y, r, rnd.uniform(-giro, giro), rnd.choice((-1, 0, 0, 0, 1))))
    def cell(x, y):
        best = []
        for i, (sx, sy, r, a, _) in enumerate(out):
            dx, dy = (x - sx + 24) % 48 - 24, (y - sy + 24) % 48 - 24
            ca, sa = math.cos(a), math.sin(a)
            u, v = abs(dx * ca + dy * sa), abs(-dx * sa + dy * ca) * asp
            best.append((max(u, v, (u + v) * .74) / r, i, dx, dy))
        best.sort(); f, s = best[0], best[1]
        return f[1], f[2], f[3], (s[0] - f[0]) * out[f[1]][2]
    return out, [[cell(x, y) for x in range(48)] for y in range(48)]


CELLS = {}
def use(mat):
    """Cambia la textura activa del módulo nature."""
    if mat not in CELLS:
        CELLS[mat] = SLATE if mat == "slate" else build_cells(*MATS[mat][1:])
    nature.STONES, nature.CELLS = CELLS[mat]


def clamp4(c, ramp):
    """paint_rock pide 5 tonos; las rampas de 4 se comprimen."""
    return c


def blob(mat):
    use(mat); ramp = MATS[mat][0]
    five = len(core.PALETTE["rampas"][ramp]["tonos"]) == 5
    if not five: COLORS[ramp + "4"] = COLORS[ramp + "3"]          # alias temporal
    out = []
    for p in range(9):
        px, py = p % 3, p // 3
        for m in S.MASKS:
            cx, cy = 3 + px, 3 + py
            g = [[True] * 7 for _ in range(7)]
            for b, (dx, dy) in S.DELTA.items(): g[cy + dy][cx + dx] = bool(m & b)
            c = Canvas(112, 112); nature.paint_rock(c, nature.solid_mask(g), ramp, region=(cx * 16, cy * 16, 16, 16))
            t = S.crop(c, cx * 16, cy * 16, 16, 16)
            if not five:
                for r in t.px:
                    for i, q in enumerate(r):
                        if q == ramp + "4": r[i] = ramp + "3"
            out.append(t)
    if not five: del COLORS[ramp + "4"]
    return out


def far(mat):
    use(mat); c = Canvas(96, 96); nature.paint_far(c, MATS[mat][0]); return c


def mid(mat, kind):
    use(mat); c = Canvas(64, 96)
    def shape(x, y):
        j = (0, 1, 1, 2, 1, 0, -1, 0)[(y // 6) % 8]
        if kind == 0: return 20 + j < x < 44 + j - (y // 12 % 2)
        k = max(0, y - 40) / 56; return 20 + j - 18 * k * k < x < 44 + j + 18 * k * k
    nature.paint_mid(c, shape, MATS[mat][0]); return c


def light_offsets():
    """Por material y píxel del módulo: vector al centro de su bloque. La luz se toma ahí: ilumina bloques enteros."""
    from PIL import Image
    im = Image.new("RGBA", (48 * len(MATS), 48))
    for m, mat in enumerate(MATS):
        use(mat)
        for y in range(48):
            for x in range(48):
                i, dx, dy, gap = nature.CELLS[y][x]
                im.putpixel((m * 48 + x, y), (int(dx + 64), int(dy + 64), (i * 37) % 256, 255))
    return im
