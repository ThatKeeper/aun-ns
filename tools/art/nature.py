"""ESCENARIOS (alto detalle) y MATERIALES (orgánico). Luz: arriba-izquierda."""
import math, random
from core import Canvas

MOD = 48   # módulo de roca: 3x3 tiles, elegido por posición (x % 3, y % 3)


def _stones():
    """Bloques de tamaño desigual en un módulo sin costura. Semilla fija."""
    rnd, out = random.Random(11), []
    while len(out) < 34:
        x, y, r = rnd.uniform(0, MOD), rnd.uniform(0, MOD), rnd.choice((4.2, 5.2, 6.5, 8.5))
        if all(math.hypot((x - a + 24) % 48 - 24, ((y - b + 24) % 48 - 24) * 1.35) > (r + q) * .66 for a, b, q, *_ in out):
            out.append((x, y, r, rnd.uniform(-.5, .5), rnd.choice((-1, 0, 0, 0, 1))))
        elif rnd.random() < .002: break
    return out


STONES = _stones()


def _cell(x, y):
    """(índice, dx, dy, separación al vecino) del bloque que contiene el píxel."""
    best = []
    for i, (sx, sy, r, a, _) in enumerate(STONES):
        dx, dy = (x - sx + 24) % 48 - 24, (y - sy + 24) % 48 - 24
        ca, sa = math.cos(a), math.sin(a)
        u, v = abs(dx * ca + dy * sa), abs(-dx * sa + dy * ca) * 1.35
        best.append((max(u, v, (u + v) * .74) / r, i, dx, dy))
    best.sort()
    f, s = best[0], best[1]
    return f[1], f[2], f[3], (s[0] - f[0]) * STONES[f[1]][2]


CELLS = [[_cell(x, y) for x in range(MOD)] for y in range(MOD)]


def stone_tone(x, y):
    """Relieve -2..+1 de un píxel: cara clara arriba-izquierda, oscura abajo-derecha, junta."""
    i, dx, dy, gap = CELLS[y % MOD][x % MOD]
    r = STONES[i][2]
    if gap < 1.1: return -2, i
    s = -(dx * .55 + dy * .95) / r
    t = 1 if s > .42 else -1 if s < -.38 else 0
    return t, i


# Mordida del borde por tile del módulo; extremos iguales a 1 para que casen.
BITE = [(1, 1, 0, 0, 0, 0, 1, 2, 2, 3, 2, 1, 0, 0, 1, 1), (1, 0, 0, 1, 2, 2, 2, 1, 0, 0, 0, 0, 1, 1, 2, 1),
        (1, 2, 3, 3, 2, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1)]


def solid_mask(grid):
    H, W = len(grid), len(grid[0])
    S = lambda x, y: True if not (0 <= x < W and 0 <= y < H) else grid[y][x]
    m = [[False] * (W * 16) for _ in range(H * 16)]
    for ty in range(H):
        for tx in range(W):
            if not grid[ty][tx]: continue
            u, d, l, r = S(tx, ty - 1), S(tx, ty + 1), S(tx - 1, ty), S(tx + 1, ty)
            bt, bb, bl, br = BITE[tx % 3], BITE[(tx + 1) % 3], BITE[ty % 3], BITE[(ty + 2) % 3]
            for j in range(16):
                for i in range(16):
                    ok = (u or j >= bt[i]) and (d or 15 - j >= bb[i]) and (l or i >= bl[j]) and (r or 15 - i >= br[j])
                    if not u and not l and i + j < 6: ok = False
                    if not u and not r and 15 - i + j < 5: ok = False
                    if not d and not l and i + 15 - j < 6: ok = False
                    if not d and not r and 30 - i - j < 7: ok = False
                    m[ty * 16 + j][tx * 16 + i] = ok
    return m


def paint_rock(c, mask, r="slate", light=None, region=None):
    """Bloques tallados. El relieve se aclara junto al aire y se hunde hacia dentro.
    El alcance es de 9 px: así un tile solo depende de sus 8 vecinos. region = (x, y, w, h) a pintar."""
    H, W = len(mask), len(mask[0])
    M = lambda x, y: mask[y][x] if 0 <= x < W and 0 <= y < H else True

    def dist(x, y, dx, dy):
        for k in range(1, 10):
            a, b = x + dx * k, y + dy * k
            if not M(a, b):     # la mordida lateral de un vecino macizo no cuenta: el tile no puede saberla
                other = (a // 16, b // 16) != (x // 16, y // 16)
                return 99 if other and M(a // 16 * 16 + 8, b // 16 * 16 + 8) else k
        return 99
    def corner(x, y, dx, dy=-1):
        """Distancia a una esquina interior: aire en diagonal con sus dos lados macizos."""
        for k in range(1, 10):
            side = M(x + dx * k, y) and M(x, y + dy * k)
            if not side: return 99
            if not M(x + dx * k, y + dy * k):       # solo cuenta el aire del tile diagonal
                return k if (x + dx * k) // 16 != x // 16 and (y + dy * k) // 16 != y // 16 else 99
        return 99
    X, Y, RW, RH = region or (0, 0, min(W, c.w), min(H, c.h))
    for y in range(Y, Y + RH):
        for x in range(X, X + RW):
            if not mask[y][x]: continue
            nw, ne = corner(x, y, -1), corner(x, y, 1)
            low = min(corner(x, y, -1, 1), corner(x, y, 1, 1))
            up, dn, lf, rt = dist(x, y, 0, -1), dist(x, y, 0, 1), dist(x, y, -1, 0), dist(x, y, 1, 0)
            rel, i = stone_tone(x, y)
            near = min(up, lf * 1.3, rt * 1.6, dn * 1.6, nw * 1.4, ne * 1.6)
            jit = STONES[i][4]
            base = 2 if near < 7 + jit * 2 else 1
            t = base + rel + (1 if jit > 0 and near < 12 and rel >= 0 and base == 1 else 0)
            if base == 1 and rel == 1: t = 2 if near < 14 else 1
            if light and rel > -2: t += light(x, y, i) if near < 12 else 0
            if up == 1: t = 4
            elif up == 2: t = 4 if rel == 1 else 3
            elif up == 3 and rel >= 0: t = 3
            elif dn == 1: t = 0
            elif lf == 1: t = 3
            elif rt == 1: t = 1
            elif nw == 1 or ne == 1: t = 3        # esquina interior de arriba: recibe luz
            elif low <= 2: t = 0                  # esquina interior de abajo: sombra con un canto claro
            elif low == 3: t = 2
            c.set(x, y, f"{r}{max(0, min(4, t))}")


def paint_far(c, r="slate", light=None):
    """Pared lejana: mismos bloques al doble, tonos 0 y 1, juntas carbon1."""
    for y in range(c.h):
        for x in range(c.w):
            rel, i = stone_tone(x // 2 + 13, y // 2 + 5)
            big = STONES[i][2] > 5 and STONES[i][4] >= 0
            t = {-2: -1, -1: 0, 0: 0, 1: 1 if big else 0}[rel]      # solo asoma la cara alta de los bloques grandes
            if light: t += min(2, light(x, y, i))
            if t == 1 and rel == -1: t = 0
            c.set(x, y, "carbon0" if t < 0 else f"{r}{t}")


def paint_mid(c, shape, r="slate", light=None):
    """Capa media: columnas y arcos. shape(x, y) -> bool. Un tono por debajo del terreno."""
    for y in range(c.h):
        for x in range(c.w):
            if not shape(x, y): continue
            rel, i = stone_tone(x + 20, y + 31)
            t = {-2: 0, -1: 0, 0: 1, 1: 1}[rel]
            if (not shape(x - 1, y) or not shape(x, y - 1)) and shape(x + 3, y): t = 2
            elif not shape(x + 2, y): t = 0
            if light and rel >= 0: t += light(x, y, i)
            c.set(x, y, f"{r}{min(3, t)}")


def moss(c, mask, spans):
    """Musgo que cuelga del labio: cojín claro arriba, flecos de 1 a 5 px."""
    H = len(mask)
    drop = (2, 3, 5, 4, 2, 2, 3, 6, 5, 3, 2, 4, 3, 2, 5, 3)
    for x0, x1, y0 in spans:
        for x in range(x0, x1):
            y = next((k for k in range(y0, min(H, y0 + 24)) if mask[k][x]), None)
            if y is None: continue
            e = min(x - x0, x1 - 1 - x)
            n = min(drop[x % 16], 1 + e)
            for j in range(-1 if e > 2 and x % 5 != 0 else 0, n):
                c.set(x, y + j, "moss3" if j <= 0 and x % 7 < 4 else "moss2" if j <= 1 else "moss1" if j < n - 1 else "moss0")


def spike(c, x, y, h, w, up=False, r="slate"):
    """Estalactita o estalagmita con anillos de crecimiento y vena clara."""
    for j in range(h):
        t = j / h
        ww = max(1, round(w * (.5 * (1 - t) ** 2.2 + .5 * (1 - t)) + (.8 if j % 6 < 2 and t < .8 else 0)))
        x0 = x + round((w - ww) * .4)
        yy = y - j if up else y + j
        for i in range(ww):
            u = (i + .5) / ww
            tone = 3 if u < .22 else 2 if u < .5 else 1 if u < .8 else 0
            if j % 6 == 0 and u > .3: tone = max(0, tone - 1)
            if j < 2 and not up: tone = min(tone, 2)
            c.set(x0 + i, yy, f"{r}{tone}")


def pebbles(c, pts, r="slate"):
    for x, y, w in pts:
        c.hline(x, y, w, f"{r}1"); c.hline(x, y - 1, w, f"{r}2")
        c.hline(x + (w > 3), y - 2, max(1, w - 2), f"{r}4")


def water(c, x, y, w, h, phase=0):
    """Reflejo real de lo que hay encima, llevado a la rampa de agua y roto en bandas."""
    from core import COLORS
    src = [r[:] for r in c.px]
    for j in range(h):
        sh = (0, 0, 1, 1, 0, -1, -1, 0)[(j + phase) % 8]
        for i in range(w):
            sy, sx = y - 2 - int(j * 1.3), min(max(x + i + sh, x), x + w - 1)
            col = src[sy][sx] if 0 <= sy else None
            lum = sum(COLORS[col]) / 3 if col else 0
            t = 1 if j < 5 else 0
            if j < 24 and lum > 75: t += 1
            if j < 24 and lum > 150: t += 1
            if j % 5 == 4 and t > 1: t -= 1
            c.set(x + i, y + j, f"water{min(t, 3)}")
    for i in range(w):
        c.set(x + i, y, "water3" if (i + phase) % 13 < 8 else "water2")
        if (i + phase) % 26 < 9: c.set(x + i, y + 2, "water2")
        if (i - phase) % 34 < 7: c.set(x + i, y + 6, "water1")


# ---------------------------------------------------------------- MATERIALES

def organic(c, blobs, tones, low=None, bias=0.0):
    """Volumen de bultos fundidos. blobs: (cx, cy, rx, ry, alto). tones: oscuro -> claro.
    low: color de los valles (óxido, cardenillo)."""
    def height(x, y):
        best = 0
        for cx, cy, rx, ry, hh in blobs:
            q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2
            if q > 0: best = max(best, hh * math.sqrt(q))
        return best
    n = len(tones)
    for y in range(c.h):
        for x in range(c.w):
            h = height(x + .5, y + .5)
            if h <= 0: continue
            gx = height(x + 1.2, y + .5) - height(x - .2, y + .5)
            gy = height(x + .5, y + 1.2) - height(x + .5, y - .2)
            k = 1 / math.sqrt(gx * gx + gy * gy + 1.6)
            s = (gx * .55 + gy * .75 + .75) * k + bias
            t = max(0, min(n - 1, int(s * n * .92)))
            col = tones[t]
            if low and t == 1 and gx * .3 + gy > -1: col = low
            c.set(x, y, col)
    c.clean()


def _branch(x, y, ang, length, r0, bend):
    out = []
    for k in range(length):
        r = r0 * (1 - k / length * .65)
        out.append((x, y, r, r, r * 1.3)); x += math.cos(ang) * 1.2; y += math.sin(ang) * 1.2; ang += bend
    return out


def halo(c, r="slate"):
    """La roca se hunde 1 px alrededor del material: nace de ella, no está pegado."""
    add = [(x, y) for y in range(c.h) for x in range(c.w) if c.get(x, y) is None and
           (c.get(x - 1, y) or c.get(x, y - 1) or c.get(x - 1, y - 1))]
    for x, y in add: c.set(x, y, "carbon1")


IRON_B = [(9, 9, 5.5, 5, 5), (17, 7, 4.5, 4, 4), (14, 14, 5, 4.5, 5), (22, 12, 4.5, 4.5, 4), (20, 19, 5.5, 4.5, 5), (11, 20, 3.8, 3.6, 3),
          (27, 18, 3, 3, 3), (26, 25, 3.6, 3.2, 3), (17, 25, 3, 2.6, 2), (4, 14, 2.4, 2.4, 2)]


def deposit(kind, r="slate"):
    """Yacimiento 32x32 (2x2 tiles), superpuesto a la roca."""
    c = Canvas(32, 32)
    if kind == "iron":       # riñones metálicos con óxido en los valles
        organic(c, IRON_B, ["steel0", "paint0", "steel1", "steel2", "steel3", "steel4"], low="paint1", bias=-.12)
        for x, y, w in ((12, 11, 3), (18, 15, 3), (24, 21, 3), (8, 16, 2), (15, 21, 3)):
            c.hline(x, y, w, "paint2"); c.hline(x + 1, y + 1, w, "paint1")
    elif kind == "copper":   # cobre nativo: ramas curvas con cardenillo en las puntas
        b = [(6, 25, 4.5, 4, 4), (10, 21, 5.5, 5, 5), (16, 16, 6.5, 5.5, 6), (22, 11, 5, 4.6, 5), (26, 6, 3.6, 3.3, 4), (17, 24, 3.6, 3.1, 3),
             (23, 19, 4.2, 3.7, 4), (10, 12, 3.6, 3.3, 3), (28, 13, 2.5, 2.4, 2), (4, 17, 2.4, 2.3, 2), (28, 25, 2.2, 2, 2)]
        organic(c, b, ["copper0", "copper1", "copper1", "copper2", "copper2", "copper3"], bias=-.04)
        for cx, cy in ((11, 13), (23, 20), (7, 26), (24, 8)):       # cardenillo: mancha que respeta el volumen
            for y in range(cy - 2, cy + 4):
                for x in range(cx - 2, cx + 4):
                    q = c.get(x, y)
                    if q and (x - cx - .5) ** 2 + (y - cy - .5) ** 2 < 6.5: c.set(x, y, f"karst{int(q[-1]) + 1}")
    elif kind == "coal":     # lentes aplastadas y fundidas, con brillo vítreo
        b = [(9, 9, 8, 3.8, 4), (20, 7, 8, 3.4, 4), (14, 14, 11, 4, 5), (25, 14, 6, 3.4, 4), (7, 19, 6, 3.4, 4), (18, 20, 9, 3.8, 5),
             (27, 22, 4, 2.6, 3), (11, 25, 7, 3, 3), (22, 26, 5, 2.4, 3)]
        organic(c, b, ["carbon0", "carbon0", "carbon1", "carbon2", "carbon3"], bias=-.02)
        for x, y, w in ((6, 7, 4), (18, 5, 4), (11, 12, 5), (23, 12, 3), (4, 17, 3), (15, 18, 4), (9, 23, 3), (26, 21, 2)):
            c.hline(x, y, w, "steel3"); c.set(x, y, "steel4")          # brillo vítreo en la cresta
    elif kind == "crystal":
        crystals(c, ((9, 27, 13, 5, -2.1), (21, 27, 15, 5, 2.0), (12, 28, 20, 6, -.8), (17, 28, 24, 6, .9), (5, 28, 7, 4, -3), (25, 28, 8, 4, 2.6)))
        return c
    halo(c, r)
    return c


def crystals(c, items):
    """Prismas que crecen en abanico desde una misma raíz. Tres caras y un reflejo interior."""
    for bx, by, h, w, lean in items:
        one = Canvas(c.w, c.h)
        for j in range(h):
            off, tip = round(j * lean / 5), max(0, j - (h - w + 1))
            a, b = (tip + 1) // 2, w - tip // 2 - tip % 2 * (tip > 0) * 0
            for i in range(a, max(b, a + 1)):
                u = (i + .5) / w
                t = 2 if u < .34 else 3 if u < .5 else 1 if u < .84 else 0
                if tip and u < .5: t = 3
                if j < 3: t = max(0, t - 1)
                if .5 < u < .84 and 4 < j < h - w and (j + bx) % 7 < 2: t = 2
                one.set(bx + off + i, by - j, f"crystal{t}")
        one.outline(); c.blit(one, 0, 0)


def lump(kind):
    """Mineral extraído: 12 px en marco de 16."""
    c = Canvas(16, 16)
    if kind == "iron":
        organic(c, [(6, 7, 4.5, 4, 5), (10, 9, 4, 4, 5), (7, 11, 4, 3, 4)], ["steel0", "paint0", "steel1", "steel2", "steel3", "steel4"], low="paint1", bias=-.1)
        c.hline(7, 9, 2, "paint2"); c.set(8, 10, "paint1")
    elif kind == "copper":
        organic(c, _branch(3.5, 12, -.8, 9, 2.5, .03) + _branch(7, 9, .3, 5, 2.2, .1) + _branch(6, 8, -1.8, 4, 1.8, 0), ["copper0", "copper1", "copper2", "copper2", "copper3"], bias=.06)
        c.set(12, 10, "karst4"); c.set(12, 11, "karst3"); c.set(11, 11, "karst3")
    elif kind == "coal":
        organic(c, [(6, 6, 4.5, 3, 4), (9, 9, 5, 3.4, 5), (6, 11, 4, 2.6, 4)], ["carbon0", "carbon1", "carbon2", "carbon3"], bias=.08)
        c.hline(4, 5, 2, "steel4"); c.hline(7, 7, 3, "steel3")
    elif kind == "crystal":
        crystals(c, ((4, 13, 7, 3, -1.5), (9, 13, 8, 3, 1.6), (6, 13, 11, 4, .4)))
        return c
    c.outline()
    return c
