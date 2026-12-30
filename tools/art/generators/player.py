"""Minero: piezas del cuerpo dibujadas a mano y montadas por frame con desplazamientos enteros."""
from core import Canvas
from registry import add

G = "tools/art/generators/player.py"
HEAD = ["....4443....",
        "..44433332..",
        ".4443333322.",
        ".433333332LL",
        ".333333322LM",
        "2222222222221"[:12],
        ".hhkwwwwv...",
        ".hhkwvvvv...",
        ".ihhkvvvk...",
        "..ihmmmmF...",
        "...immmFF..."]
TORSO = [".rrrrrr..",
         "rabbbbrr.",
         "abbbbbdd.",
         "aRRRRRSd.",
         "abbbbbdd.",
         "eeeeEEee.",
         ".ppppqq.."]
PACK = [".55.", "4332", "4332", "pppq", "4332", "4332", ".21."]
K = {"4": "paint3", "3": "paint2", "2": "paint1", "1": "paint0", "L": "flame3", "M": "flame2", "h": "steel2", "i": "steel1", "k": "steel0",
     "w": "water3", "v": "water2", "m": "steel4", "F": "steel2", "r": "copper2", "a": "sand3", "b": "sand2", "d": "sand1", "R": "steel5", "S": "steel4",
     "e": "soil1", "E": "paint3", "p": "steel3", "q": "steel2"}
KP = {"5": "steel5", "4": "steel4", "3": "steel3", "2": "steel2", "1": "steel1", "p": "paint2", "q": "paint1"}
NEAR = ("steel4", "steel3", "steel2")
FAR = ("steel2", "steel2", "steel1")
SLEEVE = ("sand3", "sand2", "sand1")
SLEEVE_F = ("sand1", "sand1", "sand0")


def limb(c, pts, tones):
    """Tramo de 3 px: claro a la izquierda, medio y sombra a la derecha."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(n + 1):
            x, y = x0 + round((x1 - x0) * k / n), y0 + round((y1 - y0) * k / n)
            for i, t in ((-1, 0), (0, 1), (1, 2)):
                c.set(x + i, y, tones[t])
            if abs(x1 - x0) > abs(y1 - y0): c.set(x, y + 1, tones[2]); c.set(x, y - 1, tones[0])


def boot(c, x, y, tilt, near):
    """Bota de 5x2; tilt: 0 plana, 1 punta arriba (talón), -1 talón arriba (punta)."""
    a, b, s = ("soil3", "soil2", "soil1") if near else ("soil2", "soil1", "soil1")
    if tilt == 0: c.hline(x - 1, y, 4, a); c.hline(x - 1, y + 1, 5, b); c.set(x + 2, y, b); c.set(x + 3, y + 1, s)
    elif tilt == 1: c.hline(x - 1, y, 5, a); c.set(x + 3, y - 1, a); c.hline(x - 1, y + 1, 3, b)
    else: c.hline(x - 2, y - 1, 3, a); c.hline(x - 1, y, 4, b); c.hline(x + 1, y + 1, 2, s)


def tail(c, x, y, k):
    """Bufanda: rasgo del personaje. Dos puntas que ondean con retraso."""
    pts = (((0, 0), (-1, 0), (-2, 1), (-3, 1), (-4, 2), (-5, 2)), ((0, 0), (-1, 0), (-2, 0), (-3, 1), (-4, 1), (-5, 0)), ((0, 0), (-1, 0), (-2, -1), (-3, -1), (-4, 0), (-5, 0)),
           ((0, 0), (-1, 1), (-2, 2), (-2, 3), (-3, 4)), ((0, 0), (-1, 1), (-2, 2), (-3, 3), (-3, 4)))[k]
    for i, (dx, dy) in enumerate(pts): c.set(x + dx, y + dy, "copper2" if i < len(pts) - 1 else "copper1"); c.set(x + dx, y + dy + 1, "copper1")


def body(c, by, hy, lean, tk):
    """by: desplazamiento del torso; hy: de la cabeza; lean: inclinación en px."""
    c.stamp(5 + lean // 2, 18 + by, PACK, KP)
    c.stamp(9 + lean // 2, 17 + by, TORSO, K)
    tail(c, 8 + lean // 2, 18 + by, tk)
    c.stamp(8 + lean, 7 + hy, HEAD, K)


# Una pierna en 8 fases: rodilla y tobillo respecto a la cadera (x) y al suelo (y absoluta), giro de la bota
LEG = [((3, 26), (6, 29), 1), ((3, 27), (4, 30), 0), ((2, 27), (0, 30), 0), ((0, 27), (-3, 30), 0),
       ((-1, 26), (-6, 28), -1), ((0, 26), (-5, 25), -1), ((3, 25), (-1, 27), -1), ((4, 25), (4, 27), 1)]
BOB = [0, 1, 0, -1] * 2
SWING = [3, 2, 0, -2, -3, -2, 0, 2]


def arm(c, sx, sy, s, near):
    """s > 0: mano delante. Codo doblado al correr."""
    t = SLEEVE if near else SLEEVE_F
    e = (sx + round(s * .7) - 1, sy + 3); h = (e[0] + 3, e[1] - (1 if s > 1 else 0)) if s > -2 else (e[0] - 1, e[1] + 2)
    limb(c, [(sx, sy), e], t); limb(c, [e, h], t)
    g = ("paint2", "paint1") if near else ("paint1", "paint0")
    c.rect(h[0], h[1] - 1, 3, 3, g[0]); c.hline(h[0], h[1] + 1, 3, g[1]); c.vline(h[0] + 2, h[1] - 1, 3, g[1])


def run(f):
    c = Canvas(32, 32); b = BOB[f]; hip = 23 + b
    far = Canvas(32, 32)
    (kx, ky), (ax, ay), t = LEG[(f + 4) % 8]
    arm(far, 15, 20 + b, SWING[f], False)
    limb(far, [(14, hip), (14 + kx, ky), (14 + ax, ay)], FAR); boot(far, 14 + ax, ay, t, False)
    far.outline(); c.blit(far, 0, 0)
    mid = Canvas(32, 32); body(mid, b, b, 2, f // 2 % 3); mid.outline()
    (kx, ky), (ax, ay), t = LEG[f]
    leg = Canvas(32, 32); limb(leg, [(12, hip), (12 + kx, ky), (12 + ax, ay)], NEAR); boot(leg, 12 + ax, ay, t, True); leg.outline()
    c.blit(leg, 0, 0); c.blit(mid, 0, 0)
    limb(c, [(12, hip), (12 + kx, ky)], NEAR)
    a = Canvas(32, 32); arm(a, 12, 20 + b, -SWING[f], True); a.outline(); c.blit(a, 0, 0)
    return c


def idle(f):
    b = (0, 0, 1, 1)[f]; c = Canvas(32, 32)
    far = Canvas(32, 32); limb(far, [(16, 23 + b), (17, 26), (17, 29)], FAR); boot(far, 17, 30, 0, False); far.outline(); c.blit(far, 0, 0)
    leg = Canvas(32, 32); limb(leg, [(12, 23 + b), (13, 26), (12, 29)], NEAR); boot(leg, 12, 30, 0, True); leg.outline(); c.blit(leg, 0, 0)
    mid = Canvas(32, 32); body(mid, b, (0, 0, 1, 0)[f] if f != 3 else 1, 0, 3 + f % 2); mid.outline(); c.blit(mid, 0, 0)
    a = Canvas(32, 32); limb(a, [(11, 20 + b), (11, 21 + b), (12, 22 + b)], SLEEVE)
    a.rect(11, 23 + b, 3, 2, "paint2"); a.hline(11, 24 + b, 3, "paint1"); a.outline(); c.blit(a, 0, 0)
    return c


def register():
    add("player_idle", "Minero, reposo", "characters/player", (32, 32), [("reposo", [idle(f) for f in range(4)], 250, True)],
        "Personaje principal quieto. Mira a la derecha", anclaje=(16, 32), direcciones=["e"], emisivo=True, generador=G)
    add("player_run", "Minero, movimiento", "characters/player", (32, 32), [("correr", [run(f) for f in range(8)], 90, True)],
        "Personaje principal en marcha: contacto, apoyo, paso e impulso por cada pierna", anclaje=(16, 32), direcciones=["e"], emisivo=True, var_contorno=10, generador=G)
