"""Maquinaria e infraestructura que el pack no trae. Mismo lenguaje: marco ocre, franja de riesgo, foco estanco, visor de estado.
Cada cuerpo recibe (c, run, f, st) y dibuja el mecanismo a la vista; mk() añade visor, daño, apagado, contorno y foco."""
import math
from core import Canvas
from parts import *
from nature import organic, crystals
from generators.machines import STATES, WAVE, FIRE, screen, dim, scorch, spark, open_panel, sign, wheel, cog, lights
from generators import machines as GM, logistics as GL
from game.items import remap

F4 = {str(i): f"flame{i}" for i in range(4)}
ST = {str(i): f"steel{i}" for i in range(6)}


def skid(c, w, h, r="steel"):
    plate(c, 1, h - 6, w - 2, 3, r, 2)
    for x in (2, w - 8): plate(c, x, h - 3, 6, 2, "steel", 1)


def frame(c, x, y, w, h, win=None, r="paint"):
    """Marco ocre con hueco: la pieza que trabaja se ve dentro."""
    plate(c, x, y, w, h, r, 2)
    for a, b in ((x + 1, y + 1), (x + w - 3, y + 1), (x + 1, y + h - 3), (x + w - 3, y + h - 3)): bolt(c, a, b)
    if win: c.rect(*win, "carbon0"); c.hline(win[0], win[1], win[2], "carbon1")


def stack(c, x, y, h, w=4):
    tube_v(c, x, y, w, h, "steel", 4); c.hline(x - 1, y - 1, w + 2, "steel5"); c.hline(x - 1, y, w + 2, "steel1")


def vents(c, x, y, w, n):
    for k in range(n): c.hline(x, y + k * 2, w, "carbon1"); c.hline(x, y + k * 2 + 1, w, "steel3")


def fire(c, x, y, run, f, idle=False):
    if run: c.stamp(x, y, FIRE[f % 6], F4)
    elif idle: c.hline(x + 2, y + 4, 4, "flame0")


def tank(c, x, y, w, h, ramp, lvl=.6, f=0, body="steel"):
    """Cilindro con mirilla de nivel."""
    tube_v(c, x, y, w, h, body, 5 if body == "steel" else 4 if body == "slate" else 3)
    c.hline(x, y, w, "steel5"); c.hline(x, y + h - 1, w, "steel1")
    if ramp:
        gx, gw = x + w // 2 - 1, 3; c.rect(gx, y + 3, gw, h - 6, "carbon0"); n = int((h - 6) * lvl)
        c.rect(gx, y + h - 3 - n, gw, n, f"{ramp}1"); c.hline(gx, y + h - 3 - n, gw, f"{ramp}3"); c.set(gx + f % 3, y + h - 4 - (f * 2) % max(1, n), f"{ramp}3")


def pipe_up(c, x, y0, y1): tube_v(c, x, y0, 3, y1 - y0, "steel", 4)


REG = {}
def mk(name, w, h, scr=None, lmp=None, burn=(6, 10), sgn=None):
    def deco(fn):
        def draw(st, f):
            c = Canvas(w * 16, h * 16); run = st == "procesando"
            fn(c, run, f if run else 0, st)
            if scr: screen(c, *scr, st, f)
            if st == "danada": scorch(c, burn[0], burn[1], ((3, 5), (4, 6), (4, 7), (5, 8))); scorch(c, burn[0] + 12, burn[1] + 10, ((5, 4), (6, 5), (5, 6)))
            if st == "sin_energia": dim(c)
            c.outline()
            if lmp: lamp(c, *lmp, lights(st) or st == "danada" and f == 1)
            if st == "danada": spark(c, burn[0] + 5, burn[1] + 4, f)
            if st == "mantenimiento": sign(c, *(sgn or (w * 8 - 4, h * 16 - 11)))
            return c
        REG[name] = (w, h, draw); return fn
    return deco


# ------------------------------------------------------------ EXTRACCIÓN

@mk("perforador", 2, 3, (17, 33), None, (4, 22))
def _(c, run, f, st):
    dy = WAVE[f] if run else 0
    stack(c, 3, 6, 14, 3); plate(c, 1, 20, 12, 20, "steel", 2); c.rect(2, 26, 9, 7, "carbon0"); fire(c, 2, 28, run, f, st in ("activa", "bloqueada")); c.hline(2, 25, 9, "steel4"); c.hline(3, 36, 7, "carbon1")
    for x in (15, 27): plate(c, x, 8, 2, 34, "soil", 3)
    plate(c, 13, 5, 18, 4, "soil", 3); tube_v(c, 20, 9, 5, 7 + dy, "steel", 5)
    plate(c, 16, 14 + dy, 12, 7, "paint", 2); auger(c, 22, 21 + dy, 24 - dy, 8, f)
    plate(c, 14, 39, 4, 4, "steel", 2); plate(c, 27, 39, 4, 4, "steel", 2); plate(c, 1, 42, 13, 4, "steel", 1); hazard(c, 2, 42, 11, 2); c.rect(18, 43, 2, 3, "steel1"); c.rect(26, 43, 2, 3, "steel1")


@mk("perforadora", 3, 5, (34, 60), (4, 22), (14, 26), (19, 68))
def _(c, run, f, st):
    dy = WAVE[f] * 2 if run else 0
    for x in (13, 31): plate(c, x, 5, 4, 66, "steel", 2); [c.set(x + 1, y, "steel0") for y in range(9, 70, 4)]
    plate(c, 9, 2, 30, 6, "steel", 3); hazard(c, 13, 4, 22, 2)
    for x in (19, 26): tube_v(c, x, 8, 4, 12 + dy, "paint", 3); c.hline(x - 1, 14, 6, "steel4")
    frame(c, 10, 22 + dy, 28, 16, (15, 24 + dy, 18, 12)); cog(c, 20, 30 + dy, 4, 8, -f * math.pi / 12); cog(c, 28, 30 + dy, 4, 8, f * math.pi / 12)
    tube_v(c, 20, 38 + dy, 8, 4, "steel", 5); auger(c, 24, 42 + dy, 34 - dy, 16, f)
    plate(c, 1, 46, 11, 26, "steel", 2); vents(c, 3, 49, 7, 6); c.rect(3, 65, 7, 2, "paint3"); stack(c, 4, 30, 16, 4)
    plate(c, 37, 44, 10, 28, "paint", 2); gauge(c, 38, 48)
    for x in (1, 31): plate(c, x, 71, 16, 5, "steel", 2); hazard(c, x + 1, 72, 14); plate(c, x + 1, 76, 5, 2, "steel", 1); plate(c, x + 10, 76, 5, 2, "steel", 1)


@mk("excavadora", 4, 3, (40, 27), (38, 6), (34, 18), (40, 34))
def _(c, run, f, st):
    a = (0, 1, 2, 3, 2, 1)[f]
    plate(c, 34, 14, 27, 20, "paint", 2); c.rect(37, 17, 9, 8, "water1"); c.hline(37, 17, 9, "water3"); c.vline(37, 17, 8, "water2"); vents(c, 50, 17, 8, 4); stack(c, 54, 4, 10, 3)
    plate(c, 26, 38, 37, 7, "steel", 1)
    for k in range(5): wheel(c, 31 + k * 7, 41, 3, f * .5)
    for x in range(26, 63): c.set(x, 37, "carbon3" if (x + f) % 4 < 2 else "carbon1"); c.set(x, 46, "carbon3" if (x - f) % 4 < 2 else "carbon0")
    for i in range(22):                                   # pluma y balancín
        x, y = 36 - i, 20 - int(i * .7) + a // 2; c.rect(x, y, 3, 4, "paint2"); c.set(x, y, "paint3")
    for i in range(16):
        x, y = 14 - i // 4 + a // 2, 6 + i + a // 2; c.rect(x, y, 4, 2, "paint2"); c.set(x, y, "paint3")
    tube_h(c, 18, 14, 10, 2, "steel", 5)
    y = 23 + a
    c.rect(4 + a, y, 13, 9, "steel2"); c.hline(4 + a, y, 13, "steel4"); c.vline(4 + a, y, 9, "steel4"); [c.rect(5 + a + k * 4, y + 9, 2, 3, "steel5") for k in range(3)]
    if run and f > 1: c.rect(6 + a, y - 2, 9, 2, "soil3"); c.hline(7 + a, y - 3, 6, "soil4")


@mk("tuneladora", 4, 3, (44, 24), (52, 5), (26, 14), (44, 36))
def _(c, run, f, st):
    for y in range(-21, 22):                              # escudo de corte visto de perfil
        hw = round(6 * math.sqrt(max(0, 1 - (y / 22) ** 2))) + 3
        for x in range(hw):
            k = (y + f * 2) % 10; c.set(12 - hw + x, 23 + y, "steel5" if x == 0 and k < 5 else "steel3" if k < 5 else "steel1")
        if (y + f * 2) % 10 == 2: c.rect(11 - hw - 1, 23 + y, 3, 2, "steel5")
    tube_h(c, 12, 3, 22, 40, "steel", 4)
    for x in (16, 24, 32): c.vline(x, 3, 40, "steel1"); c.vline(x + 1, 3, 40, "steel4")
    frame(c, 34, 9, 27, 30, (37, 12, 21, 10)); cog(c, 43, 17, 4, 8, f * math.pi / 12); cog(c, 52, 17, 4, 8, -f * math.pi / 12)
    hazard(c, 36, 33, 23); tube_h(c, 58, 28, 5, 5, "steel", 5); skid(c, 64, 48)


@mk("extractor", 4, 6, (44, 72), (6, 38), (22, 30), (28, 84))
def _(c, run, f, st):
    for i in range(70):                                   # torre en A
        x = 26 - i // 5; c.rect(x, 6 + i, 3, 1, "steel3"); c.set(x, 6 + i, "steel4"); c.rect(63 - x - 2, 6 + i, 3, 1, "steel2"); 
        if i % 14 == 0 and i: c.hline(x, 6 + i, 64 - 2 * x, "steel3"); c.hline(x, 7 + i, 64 - 2 * x, "steel1")
    plate(c, 22, 2, 20, 6, "paint", 2); wheel(c, 32, 9, 6, f * math.pi / 12)
    dy = WAVE[f] * 2 if run else 0
    tube_v(c, 30, 14, 4, 28 + dy, "steel", 5); frame(c, 22, 40 + dy, 20, 12, (26, 42 + dy, 12, 8)); cog(c, 32, 46 + dy, 3, 6, f * math.pi / 9)
    auger(c, 32, 52 + dy, 40 - dy, 14, f)
    plate(c, 1, 60, 17, 28, "steel", 2); vents(c, 4, 64, 11, 5); fire(c, 5, 80, False, f); tank(c, 5, 44, 8, 16, "water", .4 + f * .05, f)
    plate(c, 42, 56, 21, 32, "paint", 2); gauge(c, 44, 60); gauge(c, 53, 60); hazard(c, 44, 82, 17)
    for x in (1, 42): plate(c, x, 88, 21, 4, "steel", 2); plate(c, x + 1, 92, 6, 2, "steel", 1); plate(c, x + 14, 92, 6, 2, "steel", 1)


@mk("plataforma", 5, 6, (58, 74), (8, 50), (34, 46), (36, 84))
def _(c, run, f, st):
    for i in range(72):                                   # derrick con celosía
        a = 36 - i // 4; b = 44 + i // 4
        c.rect(a, 8 + i, 2, 1, "steel4"); c.rect(b, 8 + i, 2, 1, "steel2")
        t = i % 16; 
        if b - a > 6: c.set(a + 2 + (b - a - 2) * t // 16, 8 + i, "steel2"); c.set(b - (b - a - 2) * t // 16, 8 + i, "steel1")
        if t == 0: c.hline(a, 8 + i, b - a, "steel3")
    plate(c, 33, 3, 15, 5, "paint", 2); c.rect(39, 1, 3, 2, "danger" if f < 3 or not run else "carbon2")
    dy = WAVE[f] * 3 if run else 2
    frame(c, 34, 28 + dy, 13, 9, (37, 30 + dy, 7, 5)); c.vline(40, 8, 20 + dy, "carbon3"); tube_v(c, 39, 37 + dy, 3, 48 - dy, "steel", 5)
    for k in range(3): tank(c, 3 + k * 9, 62, 8, 22, "abyss", .5 + .1 * k, f, "slate")
    plate(c, 52, 66, 26, 19, "paint", 2); vents(c, 69, 69, 7, 5); gauge(c, 54, 67); tube_h(c, 28, 78, 24, 4, "copper", 3)
    plate(c, 1, 85, 78, 4, "steel", 2); hazard(c, 32, 85, 16); [plate(c, x, 89, 7, 5, "steel", 1) for x in (3, 25, 48, 70)]


@mk("rotopala", 6, 5, (72, 44), (60, 14), (56, 40), (70, 60))
def _(c, run, f, st):
    for i in range(44): c.rect(24 + i, 36 - i // 4, 1, 5, "paint2"); c.set(24 + i, 36 - i // 4, "paint3"); c.set(24 + i, 40 - i // 4, "paint1")
    for i in range(40): c.set(30 + i, 34 - i * 24 // 40, "steel4"); c.set(68 + i // 2, 10 + i * 24 // 40, "steel3")
    wheel(c, 20, 42, 18, f * math.pi / 24, "steel", 8); wheel(c, 20, 42, 6, 0, "paint")
    for k in range(8):                                    # cangilones
        a = k * math.pi / 4 + f * math.pi / 24; x, y = 20 + round(18 * math.cos(a)), 42 + round(18 * math.sin(a)); c.rect(x - 2, y - 2, 5, 4, "paint2"); c.hline(x - 2, y - 2, 5, "paint3"); c.hline(x - 1, y - 3, 3, "steel5")
    plate(c, 66, 8, 4, 30, "steel", 3); frame(c, 54, 32, 40, 24, (57, 35, 12, 10)); c.rect(58, 36, 10, 5, "water2"); c.hline(58, 36, 10, "water3"); vents(c, 83, 36, 8, 7)
    hazard(c, 56, 51, 14); plate(c, 48, 57, 47, 3, "steel", 3)
    plate(c, 44, 62, 51, 14, "steel", 1)
    for k in range(6): wheel(c, 49 + k * 8, 69, 4, f * .5)
    for x in range(44, 95): c.set(x, 60, "carbon3" if (x + f) % 4 < 2 else "carbon1"); c.set(x, 61, "carbon1"); c.set(x, 77, "carbon3" if (x - f) % 4 < 2 else "carbon0")


# ------------------------------------------------------------ PROCESO

@mk("horno", 2, 3, None, None, (6, 14))
def _(c, run, f, st):
    for y in range(12, 44):                               # mampostería refractaria
        i = max(0, 18 - y) // 1
        for x in range(2 + i, 30 - i):
            b = (y // 4 % 2) * 4; j = y % 4 == 3 or (x + b) % 8 == 7
            c.set(x, y, "copper0" if j else "soil3" if x < 9 + i and y % 4 == 0 else "copper1" if (x + b) // 8 % 3 and x < 22 else "soil2" if x < 24 else "soil1")
    tube_v(c, 12, 3, 8, 10, "soil", 4); c.hline(11, 3, 10, "soil4"); c.hline(11, 4, 10, "soil1")
    c.rect(8, 26, 16, 13, "steel1"); c.hline(8, 25, 16, "steel4"); c.rect(10, 28, 12, 9, "carbon0"); fire(c, 12, 32, run, f, st in ("activa", "bloqueada"))
    if run: c.hline(10, 36, 12, "flame1")
    plate(c, 4, 18, 24, 3, "steel", 2); bolt(c, 5, 18); bolt(c, 25, 18); plate(c, 1, 43, 30, 3, "steel", 2)
    col = {"procesando": "ok", "activa": "ok", "bloqueada": "warn", "danada": "danger", "mantenimiento": "select"}.get(st, "carbon3"); c.rect(14, 22, 4, 2, col)


@mk("fundicion", 3, 3, (34, 34), (38, 4), (8, 14))
def _(c, run, f, st):
    t = (0, 0, 1, 1, 0, 0)[f] if run else 0
    frame(c, 2, 12, 30, 29, (5, 15, 24, 22)); stack(c, 5, 3, 10, 5)
    for j in range(11):                                   # crisol
        a = 9 + j // 3; c.hline(a, 17 + j + t, 32 - 2 * a + 2, "steel2" if j else "steel5"); c.set(a, 17 + j + t, "steel4")
    c.rect(11, 18 + t, 12, 3, "flame1" if run else "steel0"); 
    if run: c.hline(11, 18 + t, 12, "flame2"); c.set(13 + f, 18 + t, "flame3"); c.rect(16, 28, 3, 6, "flame2"); c.vline(18, 28, 6, "flame1")
    c.rect(8, 33, 18, 3, "steel1"); c.hline(8, 33, 18, "flame1" if run else "steel3")
    for x in (11, 21): c.vline(x, 9, 9, "carbon3"); c.vline(x + 1, 9, 9, "carbon1")
    c.hline(11, 8, 12, "carbon3"); plate(c, 33, 12, 13, 29, "steel", 2); vents(c, 35, 15, 9, 4); gauge(c, 36, 25); skid(c, 48, 48)


@mk("lavadora", 3, 3, (5, 34), (4, 4), (12, 14))
def _(c, run, f, st):
    tube_h(c, 3, 10, 34, 20, "steel", 4)
    for x in (8, 18, 28): c.vline(x, 10, 20, "steel1"); c.vline(x + 1, 10, 20, "paint2")
    c.rect(11, 14, 6, 11, "carbon0"); c.rect(21, 14, 6, 11, "carbon0")
    for wx in (11, 21):
        for x in range(6):
            h = 5 + round(1.5 * math.sin((x + f * 2 + wx) * .9)) if run else 4
            c.vline(wx + x, 25 - h, h, "water1"); c.set(wx + x, 25 - h, "water3")
        if run: c.set(wx + (f * 2) % 6, 16 + f % 4, "water3"); c.rect(wx + (f + 2) % 5, 19 + f % 3, 2, 2, "steel4")
    tube_v(c, 38, 4, 5, 26, "water", 3); c.hline(37, 4, 7, "steel4"); c.hline(24, 5, 14, "steel4"); c.hline(24, 6, 14, "steel2"); tube_v(c, 24, 5, 3, 5, "steel", 4)
    plate(c, 3, 31, 42, 10, "paint", 2); hazard(c, 18, 36, 18); skid(c, 48, 48)


@mk("criba", 3, 3, (5, 33), (37, 3), (14, 12))
def _(c, run, f, st):
    s = (0, 1, 0, -1, 0, 1)[f] if run else 0
    for x in (5, 38): plate(c, x, 10, 4, 32, "steel", 2)
    for k in range(3):                                    # tres mallas inclinadas que vibran
        y0 = 9 + k * 9
        for x in range(4, 43):
            y = y0 + (x - 4) // 7 + s; c.set(x, y, "steel5" if (x + k) % 3 else "carbon1"); c.set(x, y + 1, "steel2" if (x + k) % 3 else None); c.set(x, y + 2, "paint2"); c.set(x, y + 3, "paint1")
        for q in range(3 - k):
            x = 10 + (f * 3 + q * 11 + k * 5) % 28 if run else 12 + q * 10
            if run or st == "bloqueada": c.rect(x, y0 + (x - 4) // 7 + s - 3 + k // 2, 3 - k // 2, 3 - k // 2, "steel3"); c.set(x, y0 + (x - 4) // 7 + s - 3 + k // 2, "steel4")
    for y in (14, 30):
        for j in range(5): c.hline(3, y + j, 4, "steel4" if j % 2 else "steel1"); c.hline(40, y + j, 4, "steel4" if j % 2 else "steel1")
    plate(c, 3, 32, 16, 9, "paint", 2); skid(c, 48, 48)


@mk("molino", 3, 3, (34, 34), (35, 5), (10, 14))
def _(c, run, f, st):
    for y in range(-13, 14):                              # tambor de bolas en corte
        for x in range(-13, 14):
            d = math.hypot(x, y)
            if d < 13.5: c.set(17 + x, 24 + y, "paint3" if d > 11 and x + y < -8 else "paint2" if d > 11 and x + y < 9 else "paint1" if d > 11 else "steel2" if d > 9.4 else "carbon0")
    for k in range(9):
        a = (k * .32 + .2) + (f % 3) * .1 * run; r = 6.6 - (k % 3) * 2; x, y = 17 + round(r * math.cos(a)), 24 + round(r * math.sin(a)); c.rect(x - 1, y - 1, 3, 3, "steel3"); c.set(x - 1, y - 1, "steel5"); c.set(x + 1, y + 1, "steel1")
    for k in range(8):
        a = k * math.pi / 4 + f * math.pi / 24; c.set(17 + round(12 * math.cos(a)), 24 + round(12 * math.sin(a)), "steel5")
    for j in range(7): c.hline(10 + j // 2, 3 + j, 14 - j // 2 * 2, "steel3" if j else "steel5")
    plate(c, 33, 13, 13, 28, "steel", 2); vents(c, 35, 16, 9, 3); cog(c, 39, 27, 4, 8, f * math.pi / 12); skid(c, 48, 48); hazard(c, 6, 39, 22)


@mk("prensa", 3, 3, (34, 34), (37, 4), (8, 14))
def _(c, run, f, st):
    d = (0, 3, 8, 11, 6, 2)[f] if run else 1
    for x in (4, 26): plate(c, x, 7, 5, 34, "steel", 2); hazard(c, x, 36, 5, 3)
    plate(c, 2, 3, 31, 9, "paint", 2); bolt(c, 4, 5); bolt(c, 29, 5); hazard(c, 9, 8, 17, 2)
    c.rect(9, 12, 17, 25, "carbon0"); tube_v(c, 14, 12, 7, 4 + d, "steel", 5); plate(c, 10, 15 + d, 15, 7, "steel", 3)
    plate(c, 9, 35, 17, 6, "steel", 2); c.hline(11, 33 + (d > 9), 13, "flame1" if run and d > 5 else "steel4"); c.hline(11, 34, 13, "steel2")
    plate(c, 33, 13, 13, 28, "steel", 2); tank(c, 36, 15, 7, 13, "paint", .5 + .05 * d, f); hose(c, [(33, 6), (39, 6), (39, 14)]); skid(c, 48, 48)


@mk("laminadora", 3, 3, (5, 33), (4, 4), (18, 14))
def _(c, run, f, st):
    frame(c, 2, 11, 44, 30, (5, 14, 38, 17))
    for k, x in enumerate((11, 23, 35)):
        for y, s in ((18, 1), (27, -1)): wheel(c, x, y, 4, s * f * math.pi / 12, "steel", 4)
    c.hline(5, 22, 38, "copper3" if run else "steel4"); c.hline(5, 23, 38, "copper1" if run else "steel2")
    if run: [c.set(5 + (x * 7 + f * 2) % 38, 22, "sand3") for x in range(5)]
    for x in (10, 22, 34): tube_v(c, x, 6, 3, 5, "steel", 5); c.hline(x - 1, 5, 5, "steel4")
    hazard(c, 18, 35, 25); skid(c, 48, 48)


@mk("mezcladora", 3, 3, (34, 34), (37, 5), (10, 16))
def _(c, run, f, st):
    for y in range(30):                                   # cuba inclinada giratoria
        w = 9 + min(y, 10) - max(0, y - 20); x0 = 17 - w
        for x in range(2 * w):
            u = x / (2 * w); s = (x + y - f * 3) % 18 < 4; c.set(x0 + x, 8 + y, "steel5" if s and u < .6 else "steel3" if s else "paint3" if u < .2 else "paint2" if u < .65 else "paint1")
    c.hline(9, 7, 16, "steel5"); c.hline(9, 8, 16, "carbon0"); c.hline(10, 9, 14, "sand2" if run else "carbon0")
    plate(c, 33, 12, 13, 29, "steel", 2); cog(c, 39, 20, 4, 8, f * math.pi / 12); vents(c, 35, 27, 9, 3); plate(c, 4, 37, 26, 5, "steel", 2); hazard(c, 5, 38, 24); skid(c, 48, 48)


@mk("ensambladora", 3, 3, (6, 34), (4, 4), (12, 16))
def _(c, run, f, st):
    frame(c, 2, 11, 44, 30, (5, 14, 38, 17)); k = (0, 2, 5, 7, 5, 2)[f] if run else 2
    c.rect(5, 28, 38, 3, "steel2"); c.hline(5, 28, 38, "steel4")
    gear(c, 24, 24, 3, 6, f * .5 if run else 0)
    for x, s in ((10 + k, 1), (37 - k, -1)):              # brazos con pinza
        c.rect(x, 14, 3, 5 + k // 2, "paint2"); c.vline(x, 14, 5 + k // 2, "paint3"); c.rect(x - 1, 19 + k // 2, 5, 2, "steel4"); c.set(x - 1, 21 + k // 2, "steel5"); c.set(x + 3, 21 + k // 2, "steel5")
    if run and f == 3: c.rect(20, 22, 2, 2, "flame3"); c.set(19, 21, "flame2"); c.set(27, 22, "flame2")
    plate(c, 8, 5, 30, 6, "steel", 3); [bolt(c, x, 7) for x in (10, 18, 26, 34)]; hazard(c, 18, 35, 25); skid(c, 48, 48)


@mk("electronica", 4, 3, (6, 34), (5, 3), (14, 16))
def _(c, run, f, st):
    frame(c, 2, 9, 60, 32, (5, 12, 54, 19), "slate"); c.rect(5, 27, 54, 4, "steel2"); c.hline(5, 27, 54, "steel5")
    for k in range(4):
        x = 8 + (k * 14 + f * 2) % 52; c.rect(x, 25, 7, 2, "karst2"); c.set(x + 2, 24, "carbon1"); c.set(x + 3, 24, "carbon1"); c.set(x + 5, 25, "paint3")
    for x, d in ((15, f), (32, f + 2), (48, f + 4)):
        h = WAVE[d % 6] * 2 if run else 0; plate(c, x - 3, 12, 8, 5, "steel", 3); c.rect(x, 17, 2, 4 + h, "steel5")
        if run and h == 4: c.set(x, 22 + h - 3, "energy1"); c.set(x + 1, 24, "energy1")
    plate(c, 12, 3, 40, 6, "steel", 2); vents(c, 22, 4, 26, 2); c.hline(18, 35, 40, "slate4"); c.hline(18, 37, 40, "slate1"); skid(c, 64, 48)


@mk("arco", 4, 4, (50, 48), (52, 6), (12, 26), (28, 52))
def _(c, run, f, st):
    d = WAVE[f] if run else 0
    plate(c, 4, 5, 44, 5, "steel", 3); hazard(c, 6, 6, 40, 2)
    for x in (14, 24, 34):                                # tres electrodos de grafito
        tube_v(c, x, 10, 4, 16 + d, "carbon", 3); plate(c, x - 2, 12, 8, 4, "copper", 2)
        if run: c.set(x + 1, 27 + d, "energy1"); c.set(x + 2 - f % 2, 28 + d, "select"); c.set(x + f % 3, 29 + d, "flame3")
    for j in range(24):
        a = 5 + max(0, j - 14) // 2; c.hline(a, 27 + j, 52 - 2 * a, "steel2"); c.rect(a, 27 + j, 3, 1, "steel4"); c.rect(49 - a, 27 + j, 3, 1, "steel1")
    c.rect(9, 30, 34, 10, "carbon0"); c.rect(9, 33, 34, 7, "flame0" if run else "carbon1"); 
    if run: [c.set(9 + x, 33 - ((x + f) % 5 == 0), "flame3" if (x + f) % 7 < 2 else "flame2") for x in range(34)]; c.hline(11, 36, 30, "flame1")
    plate(c, 49, 14, 14, 43, "paint", 2); gauge(c, 52, 18); gauge(c, 52, 27); vents(c, 51, 38, 9, 4); hose(c, [(48, 8), (55, 8), (55, 14)])
    for x in (8, 38): plate(c, x, 50, 8, 8, "steel", 2)
    skid(c, 64, 64)


@mk("quimica", 3, 4, (33, 50), (36, 20), (8, 24), (18, 52))
def _(c, run, f, st):
    tank(c, 3, 14, 14, 42, "moss", .55 + .06 * WAVE[f] if run else .4, f); c.rect(5, 10, 10, 4, "steel3"); c.hline(5, 10, 10, "steel5"); pipe_up(c, 9, 4, 10)
    c.hline(9, 4, 18, "steel4"); c.hline(9, 5, 18, "steel3"); c.hline(9, 6, 18, "steel1")
    for y in range(-7, 8):                                # matraz de reacción
        for x in range(-7, 8):
            d = x * x + y * y
            if d < 54: c.set(25 + x, 24 + y, "steel3" if d > 40 else "water3" if y == -1 else "crystal2" if y > 0 and (x + y + f) % 5 == 0 and run else "crystal1" if y > 0 else "carbon1")
    pipe_up(c, 24, 6, 17); pipe_up(c, 24, 31, 40); plate(c, 19, 40, 13, 16, "steel", 2); fire(c, 21, 47, run, f, True); c.hline(20, 44, 10, "carbon1")
    plate(c, 32, 28, 14, 28, "paint", 2); gauge(c, 35, 31); gauge(c, 35, 40); hazard(c, 5, 53, 26, 2); skid(c, 48, 64)


@mk("refineria", 5, 5, (60, 64), (60, 28), (30, 40), (44, 68))
def _(c, run, f, st):
    tube_v(c, 6, 8, 14, 64, "steel", 5); c.hline(8, 5, 10, "steel4"); c.hline(7, 6, 12, "steel3"); c.hline(6, 7, 14, "steel5")
    for y in range(16, 70, 10): plate(c, 4, y, 18, 3, "paint", 2); c.rect(22, y, 4, 2, "steel3")
    tube_v(c, 30, 26, 10, 46, "steel", 4); c.hline(31, 24, 8, "steel5"); [plate(c, 28, y, 14, 2, "steel", 3) for y in (34, 48, 62)]
    for y, x1 in ((16, 34), (36, 30), (56, 30)): c.hline(24, y, x1 - 24, "steel4"); c.hline(24, y + 1, x1 - 24, "steel1")
    tube_v(c, 33, 16, 3, 9, "steel", 4); stack(c, 72, 10, 34, 3)
    if run: c.stamp(71, 4, [".3...", ".32..", "2321.", "12211"] if f % 2 else ["..3..", ".23..", ".232.", "11221"], F4)
    tank(c, 46, 44, 11, 28, "paint", .4 + .08 * WAVE[f], f, "slate"); plate(c, 58, 44, 20, 28, "paint", 2); gauge(c, 60, 47); gauge(c, 69, 47); hazard(c, 60, 58, 16)
    c.hline(40, 40, 24, "copper2"); c.hline(40, 41, 24, "copper0"); c.vline(63, 40, 4, "copper2"); plate(c, 2, 72, 76, 3, "steel", 2); [plate(c, x, 75, 7, 3, "steel", 1) for x in (3, 25, 48, 70)]


@mk("cristalizadora", 3, 4, (33, 50), (36, 6), (10, 20), (18, 52))
def _(c, run, f, st):
    plate(c, 3, 6, 28, 6, "steel", 3); hazard(c, 6, 8, 22, 2); plate(c, 3, 46, 28, 10, "steel", 2)
    c.rect(5, 12, 24, 34, "water0"); c.vline(5, 12, 34, "water3"); c.vline(6, 12, 34, "water1"); c.vline(28, 12, 34, "water1")
    g = 6 + (f * 2 if run else 3)
    crystals(c, ((11, 44, g + 2, 4, -1.6), (20, 44, g + 1, 4, 1.6), (15, 44, g + 9, 5, .3)))
    if run: [c.set(8 + (k * 5 + f) % 19, 15 + (k * 7 + f * 3) % 24, "helio3") for k in range(4)]
    for y in (20, 34): c.hline(4, y, 26, "copper2"); c.hline(4, y + 1, 26, "copper0")
    plate(c, 32, 16, 14, 40, "slate", 2); gauge(c, 35, 20); vents(c, 34, 32, 10, 5); hose(c, [(30, 8), (39, 8), (39, 16)]); skid(c, 48, 64)


@mk("sintesis", 4, 4, (46, 48), (52, 5), (14, 20), (28, 52))
def _(c, run, f, st):
    for y in range(-17, 18):                              # esfera de contención
        for x in range(-17, 18):
            d = math.hypot(x, y)
            if d < 17.5: c.set(22 + x, 28 + y, "steel5" if d > 15 and x + y < -12 else "steel3" if d > 15 and x + y < 8 else "steel1" if d > 15 else "paint2" if d > 13 else "carbon0")
    for k in range(3):
        for a in range(0, 360, 12):
            r = math.radians(a + f * 20 * (1 if k % 2 else -1)); rx, ry = ((11, 4), (4, 11), (9, 9))[k]
            if run or a % 24 == 0: c.set(22 + round(rx * math.cos(r)), 28 + round(ry * math.sin(r)), ("helio2", "crystal2", "helio1")[k] if run else "carbon2")
    c.rect(20, 26, 4, 4, "helio3" if run else "steel1"); tube_v(c, 19, 3, 6, 8, "steel", 5); plate(c, 44, 14, 18, 43, "slate", 2); gauge(c, 46, 18); gauge(c, 54, 18); vents(c, 46, 30, 14, 6)
    plate(c, 6, 46, 34, 11, "steel", 2); hazard(c, 8, 50, 30); hose(c, [(24, 5), (52, 5), (52, 13)]); skid(c, 64, 64)


@mk("laboratorio", 3, 3, (34, 34), (4, 4), (10, 16))
def _(c, run, f, st):
    plate(c, 2, 12, 44, 29, "slate", 2); c.rect(5, 15, 26, 20, "carbon0"); c.hline(5, 15, 26, "water1")
    c.hline(5, 33, 26, "steel4"); c.hline(5, 34, 26, "steel2")
    for k, r in enumerate(("moss", "water", "crystal")):
        x = 8 + k * 8; h = 4 + (WAVE[(f + k * 2) % 6] if run else 1); c.rect(x, 24, 5, 9, "carbon2"); c.rect(x + 1, 32 - h, 3, h, f"{r}2"); c.hline(x + 1, 32 - h, 3, f"{r}3"); c.hline(x, 23, 5, "steel4")
        if run: c.set(x + 1 + f % 3, 20 - f % 3, f"{r}3")
    for y in range(-5, 6):                                # antena parabólica
        c.set(38 - abs(y) // 3, 6 + y, "steel5"); c.set(39 - abs(y) // 3, 6 + y, "steel2")
    c.hline(33, 6, 5, "steel4"); c.set(32, 6, "energy1" if run else "steel3"); c.rect(39, 8, 2, 4, "steel2"); plate(c, 33, 15, 11, 16, "steel", 2); vents(c, 35, 18, 7, 5); skid(c, 48, 48)


# ------------------------------------------------------------ ENERGÍA

@mk("caldera", 3, 3, (34, 34), (37, 14), (8, 12))
def _(c, run, f, st):
    tube_h(c, 3, 10, 30, 16, "copper", 3)
    for x in (6, 17, 29): c.vline(x, 10, 16, "steel2"); c.vline(x + 1, 10, 16, "steel4")
    stack(c, 8, 2, 8, 5); tube_v(c, 22, 5, 4, 5, "steel", 5); c.hline(22, 4, 14, "steel4"); c.hline(22, 5, 14, "steel2")
    plate(c, 3, 26, 30, 15, "steel", 2); c.rect(6, 29, 24, 9, "carbon0"); [fire(c, x, 33, run, f + x, st in ("activa", "bloqueada")) for x in (6, 14, 22)]
    [c.vline(x, 29, 9, "steel1") for x in (13, 21)]; plate(c, 33, 20, 13, 21, "paint", 2); gauge(c, 36, 22); skid(c, 48, 48)


@mk("turbina", 4, 3, (46, 34), (52, 6), (16, 14))
def _(c, run, f, st):
    for x in range(34):                                   # carcasa cónica con álabes a la vista
        h = 8 + x // 5; 
        for y in range(-h, h):
            u = (y + h) / (2 * h); c.set(4 + x, 24 + y, f"steel{5 if u < .12 else 4 if u < .35 else 3 if u < .6 else 2 if u < .85 else 1}")
    c.rect(9, 18, 25, 12, "carbon0")
    for k in range(6):
        x = 11 + k * 4; h = 4 + k // 3; c.vline(x, 24 - h, 2 * h, "steel4" if (k + f) % 3 == 0 else "steel2" if (k + f) % 3 == 1 else "steel5"); c.vline(x + 1, 24 - h, 2 * h, "steel1")
    c.hline(9, 24, 26, "steel5"); wheel(c, 48, 24, 10, 0, "copper"); wheel(c, 48, 24, 6, f * math.pi / 12)
    tube_v(c, 6, 4, 5, 12, "steel", 5); c.hline(5, 4, 7, "steel4"); plate(c, 3, 36, 58, 6, "paint", 2); hazard(c, 6, 38, 34); skid(c, 64, 48)
    if run: c.set(57, 14, "energy1"); c.set(58, 13 - f % 2, "energy0")


@mk("hidraulica", 3, 3, (34, 32), (38, 4), (20, 12))
def _(c, run, f, st):
    plate(c, 30, 12, 16, 29, "paint", 2); cog(c, 38, 21, 5, 8, -f * math.pi / 12); wheel(c, 17, 25, 15, f * math.pi / 24, "soil", 8)
    for k in range(8):
        a = k * math.pi / 4 + f * math.pi / 24; x, y = 17 + round(14 * math.cos(a)), 25 + round(14 * math.sin(a)); c.rect(x - 2, y - 1, 4, 3, "soil3"); c.hline(x - 2, y - 1, 4, "soil4")
    c.rect(16, 24, 16, 3, "steel3"); c.hline(16, 24, 16, "steel5"); skid(c, 48, 48)


@mk("solar", 3, 2, (34, 22), None, (8, 8))
def _(c, run, f, st):
    for j in range(14):
        x0 = 6 - j // 3; c.hline(x0, 5 + j, 38, "slate1" if (j % 7) else "steel4")
        for x in range(38):
            if j % 7: c.set(x0 + x, 5 + j, "steel3" if x % 9 == 0 else "cobalt2" if (x + j) % 9 in (3, 4) else "cobalt1" if (x + j) % 9 < 6 else "cobalt0")
    if run: [c.set(8 + (f * 6 + j) % 34, 17 - j, "water3") for j in range(9)]
    c.hline(2, 19, 38, "steel5"); plate(c, 20, 20, 5, 9, "steel", 2); plate(c, 32, 20, 13, 9, "paint", 2); plate(c, 12, 28, 22, 3, "steel", 2)


@mk("eolica", 2, 6, None, None, (10, 60))
def _(c, run, f, st):
    for j in range(66): w = 3 + j // 22; c.hline(16 - w // 2, 24 + j, w, "steel4"); c.set(16 - w // 2, 24 + j, "steel5"); c.set(16 - w // 2 + w - 1, 24 + j, "steel2")
    hazard(c, 13, 78, 6, 4); plate(c, 12, 18, 11, 6, "paint", 2); a0 = f * math.pi / 9
    for k in range(3):
        a = a0 + k * 2 * math.pi / 3
        for r in range(2, 16):
            x, y = 15 + round(r * math.cos(a)), 20 + round(r * math.sin(a)); c.set(x, y, "steel5"); c.set(x + (abs(math.sin(a)) > .7), y + (abs(math.sin(a)) <= .7), "steel3" if r < 11 else "copper2")
    c.rect(14, 19, 3, 3, "steel2"); plate(c, 8, 90, 16, 4, "steel", 2); c.rect(15, 86, 2, 2, "ok" if run else "carbon3")


@mk("geotermica", 4, 4, (46, 46), (54, 8), (18, 26), (30, 52))
def _(c, run, f, st):
    for x in (6, 17): tube_v(c, x, 14, 7, 44, "copper", 3); [plate(c, x - 1, y, 9, 3, "steel", 3) for y in (18, 34, 50)]
    c.rect(9, 9, 12, 4, "steel3"); c.hline(9, 9, 12, "steel5"); c.vline(9, 9, 5, "steel4"); c.vline(20, 9, 5, "steel2")
    wheel(c, 38, 26, 12, 0, "paint"); wheel(c, 38, 26, 8, f * math.pi / 12); c.hline(24, 25, 4, "steel4"); c.hline(24, 26, 4, "steel2")
    plate(c, 27, 40, 35, 17, "paint", 2); gauge(c, 30, 43); vents(c, 58, 43, 3, 5); stack(c, 54, 18, 22, 4)
    c.rect(4, 56, 22, 2, "flame1" if run else "steel1"); skid(c, 64, 64); hazard(c, 28, 53, 32)


@mk("nuclear", 5, 5, (60, 62), (62, 30), (34, 30), (50, 66))
def _(c, run, f, st):
    for y in range(52):                                   # cúpula de hormigón
        w = round(25 * math.sqrt(max(0, 1 - ((24 - min(y, 24)) / 25) ** 2)))
        for x in range(-w, w): u = (x + w) / (2 * w + .01); c.set(27 + x, 20 + y, f"sand{3 if u < .15 else 2 if u < .6 else 1 if u < .88 else 0}")
        if y % 13 == 12: c.hline(27 - w, 20 + y, 2 * w, "sand0")
    c.rect(12, 38, 30, 26, "steel1"); c.rect(14, 40, 26, 22, "water0")
    for x in range(17, 38, 5): c.rect(x, 44 + (WAVE[f] if run else 4), 3, 16, "uran2" if run else "uran0"); c.vline(x, 44 + (WAVE[f] if run else 4), 16, "uran3" if run else "uran1"); c.vline(x + 1, 38, 8, "steel4")
    if run: [c.set(15 + (k * 7 + f * 2) % 24, 58 - (k * 5 + f * 3) % 16, "water3") for k in range(5)]; c.hline(14, 41, 26, "helio2")
    plate(c, 54, 42, 24, 30, "paint", 2); gauge(c, 57, 46); gauge(c, 67, 46); hazard(c, 56, 55, 20); tube_h(c, 50, 34, 20, 5, "steel", 5); tube_v(c, 66, 34, 5, 8, "steel", 5)
    c.stamp(24, 25, ["33.33", "33.33", "..3..", ".333.", ".333."], {"3": "carbon0"}); plate(c, 1, 72, 78, 4, "steel", 2); [plate(c, x, 76, 8, 2, "steel", 1) for x in (3, 36, 69)]


@mk("resonador", 5, 5, (34, 66), (4, 60), (30, 40), (50, 66))
def _(c, run, f, st):
    for y in range(-30, 31):
        for x in range(-30, 31):
            d = math.hypot(x, y)
            if 21 < d < 30.5:
                s = -(x * .6 + y * .8) / 30; seg = int((math.degrees(math.atan2(y, x)) + 360) // 30)
                c.set(40 + x, 36 + y, ("helio3" if (seg + f) % 6 == 0 else "helio1") if 24.5 < d < 27 and run else "carbon1" if 24.5 < d < 27 else f"slate{4 if s > .5 else 3 if s > 0 else 2 if s > -.5 else 1}" if (math.degrees(math.atan2(y, x)) + 360) % 30 > 3 else "steel1")
    for a in range(0, 360, 8):
        r = 8 + 5 * math.sin(math.radians(a * 3 + f * 60)); 
        if run: c.set(40 + round(r * math.cos(math.radians(a))), 36 + round(r * math.sin(math.radians(a))), "crystal2" if a % 16 else "helio3")
    c.rect(37, 33, 6, 6, "helio2" if run else "steel1"); c.rect(38, 34, 3, 3, "select" if run else "steel2")
    plate(c, 14, 62, 52, 12, "paint", 2); hazard(c, 46, 66, 18); plate(c, 4, 68, 12, 6, "steel", 2); plate(c, 64, 68, 12, 6, "steel", 2); plate(c, 1, 74, 78, 3, "steel", 2)


def charge(c, x, y, h, n):
    for k in range(5): c.rect(x, y + h - 3 - k * (h // 5), 4, 2, "energy1" if k < n else "carbon2")

@mk("bateria_r", 2, 2, None, None, (6, 8))
def _(c, run, f, st):
    plate(c, 2, 8, 28, 21, "steel", 2); [plate(c, x, 4, 5, 4, "copper", 2) for x in (5, 22)]
    for x in (4, 17): c.rect(x, 11, 11, 14, "carbon0"); [c.hline(x + 1, y, 9, "basalt3" if y % 4 < 2 else "basalt2") for y in range(12, 24)]
    c.rect(14, 11, 4, 14, "carbon1"); [c.rect(15, 22 - k * 3, 2, 2, "energy1" if run and k <= f % 4 or st == "activa" and k < 2 else "carbon3") for k in range(4)]; hazard(c, 3, 26, 26, 2)


@mk("acumulador", 3, 3, (20, 34), None, (8, 12))
def _(c, run, f, st):
    for k, x in enumerate((3, 17, 31)):
        tube_v(c, x, 8, 13, 27, "slate", 4); c.hline(x + 3, 5, 7, "steel4"); c.hline(x + 3, 6, 7, "steel2"); c.rect(x + 5, 12, 3, 19, "carbon0")
        for j in range(6): c.rect(x + 5, 28 - j * 3, 3, 2, "energy1" if run and (j + k) % 6 <= f or st == "activa" and j < 2 else "carbon2")
    plate(c, 2, 33, 44, 8, "paint", 2); hazard(c, 31, 36, 13); skid(c, 48, 48)


def mast(c, w, h, x0, x1, arms):
    """Torre de celosía."""
    for y in range(6, h - 4):
        k = (y - 6) / (h - 10); a = round(w / 2 - 2 - (w * .32) * k); b = w - 1 - a
        c.rect(a, y, 2, 1, "steel4"); c.rect(b - 1, y, 2, 1, "steel2"); t = y % 10; c.set(a + 1 + (b - a - 2) * t // 10, y, "steel2"); c.set(b - 1 - (b - a - 2) * t // 10, y, "steel1")
    for y in arms:
        plate(c, x0, y, x1 - x0, 2, "steel", 3)
        for x in (x0, x1 - 2): c.stamp(x, y - 4, [".5", "43", ".2", "43"], ST)
    plate(c, 2, h - 4, w - 4, 3, "steel", 1)


@mk("torre", 2, 5)
def _(c, run, f, st):
    mast(c, 32, 80, 2, 30, (10, 20)); hazard(c, 9, 66, 14, 3)
    if run or st == "activa": [c.set(x, y, "energy1" if (f // 2 + x) % 2 else "energy0") for x, y in ((3, 7), (29, 7), (3, 17), (29, 17))]

@mk("subestacion", 3, 3, (6, 34), (36, 14), (14, 14))
def _(c, run, f, st):
    for x in (4, 40): plate(c, x, 6, 4, 35, "steel", 2)
    plate(c, 2, 6, 44, 3, "steel", 3)
    for x in (12, 23, 34): c.stamp(x - 2, 9, [".33.", "4332", ".22.", "4332", ".22.", "4332"], ST); c.set(x, 15, "energy1" if (run or st == "activa") and (f + x) % 3 else "steel4")
    plate(c, 10, 17, 28, 24, "slate", 2); [c.vline(x, 20, 12, "slate1") or c.vline(x + 1, 20, 12, "slate3") for x in range(13, 36, 3)]; hazard(c, 18, 36, 18); skid(c, 48, 48)

@mk("transformador", 2, 2, (11, 21), None, (8, 8))
def _(c, run, f, st):
    plate(c, 3, 10, 26, 19, "paint", 2)
    for x in (6, 17):
        c.rect(x, 12, 9, 8, "carbon0"); [c.hline(x + 1, y, 7, "copper2" if y % 2 else "copper1") for y in range(13, 19)]
        c.stamp(x + 2, 3, [".55.", "4332", ".22.", "4332", ".22.", ".33.", ".33."], ST); c.set(x + 4, 2, "energy1" if run and f % 2 else "steel4")
    hazard(c, 4, 26, 24, 2)

@mk("interruptor", 1, 2)
def _(c, run, f, st):
    on = st in ("activa", "procesando"); plate(c, 2, 8, 12, 20, "paint", 2); c.rect(5, 11, 6, 11, "carbon0"); c.rect(6, 12 if on else 17, 4, 4, "ok" if on else "danger"); c.hline(6, 12 if on else 17, 4, "steel5")
    c.stamp(6, 2, [".55.", "4332", ".22.", "4332", ".33.", ".33."], ST); hazard(c, 3, 24, 10, 2); plate(c, 1, 28, 14, 3, "steel", 1)


# ------------------------------------------------------------ LOGÍSTICA

@mk("cofre", 2, 2)
def _(c, run, f, st):
    for y in range(9, 29):
        for x in range(2, 30): c.set(x, y, "soil4" if y == 9 else "soil1" if y % 6 == 4 else "soil3" if (x * 3 + y) % 13 < 6 else "soil2")
    for x in (2, 27): plate(c, x, 8, 3, 21, "steel", 2)
    plate(c, 12, 14, 8, 7, "steel", 3); c.rect(15, 17, 2, 2, "carbon0"); plate(c, 1, 28, 30, 3, "steel", 1)

@mk("almacen", 3, 3)
def _(c, run, f, st):
    plate(c, 2, 5, 44, 37, "steel", 2); [c.vline(x, 9, 26, "steel1") or c.vline(x + 1, 9, 26, "steel3") for x in range(5, 44, 5)]
    plate(c, 1, 4, 46, 4, "paint", 2); plate(c, 1, 34, 46, 4, "paint", 2); c.rect(16, 13, 16, 14, "carbon1"); c.hline(16, 13, 16, "steel4"); plate(c, 18, 20, 6, 6, "soil", 2); plate(c, 25, 20, 6, 6, "soil", 3); plate(c, 21, 15, 6, 5, "karst", 2); hazard(c, 3, 39, 42, 2); skid(c, 48, 48)

@mk("silo", 4, 6)
def _(c, run, f, st):
    tube_v(c, 6, 14, 52, 66, "steel", 5); 
    for j in range(10): c.hline(6 + (10 - j) * 2, 4 + j, 52 - (10 - j) * 4, "steel4" if j % 5 else "steel5")
    for y in (26, 44, 62): plate(c, 4, y, 56, 4, "paint", 2)
    c.rect(28, 30, 8, 12, "carbon0"); c.rect(29, 34, 6, 8, "sand2"); c.hline(29, 34, 6, "sand3"); hazard(c, 8, 74, 48); [plate(c, x, 80, 8, 14, "steel", 2) for x in (8, 48)]
    for j in range(10): c.hline(20 + j, 80 + j, 24 - 2 * j, "steel2" if j else "steel4")

@mk("tanque", 3, 4)
def _(c, run, f, st):
    tube_v(c, 3, 9, 42, 48, "steel", 5); c.hline(8, 5, 32, "steel4"); c.hline(6, 6, 36, "steel5"); c.hline(4, 7, 40, "steel3"); c.hline(3, 8, 42, "steel3")
    for y in (18, 44): plate(c, 2, y, 44, 3, "slate", 2)
    c.rect(30, 24, 6, 17, "carbon0"); c.hline(30, 23, 6, "steel5"); [c.set(8, y, "steel1") or c.set(12, y, "steel1") or (c.hline(8, y, 5, "steel1") if y % 4 == 0 else None) for y in range(9, 57)]; skid(c, 48, 64)

@mk("bomba", 2, 2, None, None, (6, 8))
def _(c, run, f, st):
    wheel(c, 12, 17, 9, 0, "water"); wheel(c, 12, 17, 6, f * math.pi / 9, "steel", 6); tube_v(c, 14, 2, 5, 8, "steel", 5); c.hline(13, 2, 7, "steel4")
    plate(c, 20, 11, 10, 14, "paint", 2); vents(c, 22, 13, 6, 3); c.rect(23, 21, 4, 2, "ok" if run else "warn" if st == "bloqueada" else "carbon2"); plate(c, 2, 26, 28, 4, "steel", 2); hazard(c, 4, 27, 12, 2)

@mk("impulsor", 1, 2)
def _(c, run, f, st):
    tube_v(c, 5, 0, 6, 32, "steel", 5); plate(c, 2, 8, 12, 15, "paint", 2); wheel(c, 8, 15, 4, f * math.pi / 9); c.rect(6, 21, 4, 1, "ok" if run else "carbon2")

@mk("dron_base", 3, 2, (6, 21), None, (10, 14))
def _(c, run, f, st):
    plate(c, 2, 16, 44, 12, "steel", 2); hazard(c, 4, 14, 40, 3); plate(c, 1, 13, 46, 2, "steel", 3); [c.rect(x, 12, 3, 1, "energy1" if (run or st == "activa") and (f // 2 + k) % 2 else "carbon3") for k, x in enumerate((5, 22, 40))]
    plate(c, 30, 19, 14, 8, "paint", 2); vents(c, 32, 21, 10, 2); tube_v(c, 42, 3, 2, 10, "steel", 4); c.set(42, 2, "danger"); plate(c, 1, 28, 46, 3, "steel", 1)

@mk("estacion", 4, 3, (46, 22), (4, 6), (20, 16))
def _(c, run, f, st):
    for x in (6, 54): plate(c, x, 8, 4, 34, "steel", 2)
    plate(c, 2, 4, 60, 5, "paint", 2); hazard(c, 5, 5, 54, 3)
    for j in range(8): c.hline(22 + j, 9 + j, 20 - 2 * j, "steel3" if j else "steel5")
    if run: c.rect(30, 17, 4, 6 + f, "sand1")
    plate(c, 44, 18, 14, 16, "steel", 2); plate(c, 2, 40, 60, 3, "steel", 2); plate(c, 2, 43, 60, 3, "steel", 1)

@mk("neumatica", 2, 3, (6, 34), None, (8, 14))
def _(c, run, f, st):
    c.rect(9, 0, 14, 18, "water1"); c.vline(9, 0, 18, "water3"); c.vline(22, 0, 18, "steel3"); [c.hline(8, y, 16, "steel4") for y in (3, 12)]
    y = 16 - f * 3 if run else 8; plate(c, 12, y, 8, 6, "paint", 2); plate(c, 3, 18, 26, 24, "steel", 2); wheel(c, 21, 28, 5, f * math.pi / 9, "paint", 4); vents(c, 6, 22, 8, 4); plate(c, 1, 42, 30, 4, "steel", 1); hazard(c, 17, 38, 11, 2)


# ------------------------------------------------------------ SERVICIOS

@mk("taller", 3, 3, (34, 33), (4, 4), (12, 16))
def _(c, run, f, st):
    plate(c, 2, 11, 44, 30, "paint", 2); c.rect(5, 16, 26, 25, "carbon0"); c.hline(5, 15, 26, "steel4")
    for y in (18, 24): c.hline(6, y, 24, "steel1")
    c.rect(8, 19, 2, 5, "steel5"); c.rect(7, 19, 4, 2, "steel5"); c.rect(14, 19, 6, 2, "steel4"); c.rect(16, 21, 2, 3, "soil3"); cog(c, 25, 21, 2, 6, 0)
    k = (0, 2, 4, 6, 4, 2)[f] if run else 1; c.rect(9, 33, 18, 2, "steel3"); c.rect(11, 35, 2, 6, "steel2"); c.rect(23, 35, 2, 6, "steel2"); c.rect(11 + k, 28, 3, 5, "paint2"); 
    if run and f % 2: c.set(12 + k, 33, "flame3"); c.set(10 + k, 32, "flame2")
    plate(c, 1, 9, 46, 3, "steel", 3); hazard(c, 33, 15, 12); wheel(c, 39, 25, 4, 0); skid(c, 48, 48)

@mk("refrigerador", 2, 2, None, None, (6, 8))
def _(c, run, f, st):
    plate(c, 1, 5, 30, 23, "slate", 2); c.rect(4, 7, 19, 19, "carbon0")
    for k in range(4):
        a = k * math.pi / 2 + f * math.pi / 12
        for r in range(2, 9):
            for w in (-.22, 0, .22): c.set(13 + round(r * math.cos(a + w)), 16 + round(r * math.sin(a + w)), "steel5" if w < 0 else "steel3")
    c.rect(12, 15, 3, 3, "paint2"); [c.hline(25, y, 4, "water2" if run else "slate1") for y in range(8, 20, 2)]; c.rect(25, 22, 3, 2, "ok" if run else "carbon2"); plate(c, 2, 28, 28, 3, "steel", 1)

@mk("depurador", 3, 4, (34, 50), (36, 12), (10, 24), (18, 52))
def _(c, run, f, st):
    tube_v(c, 4, 6, 26, 40, "slate", 4); c.rect(9, 12, 16, 26, "carbon0"); c.hline(3, 5, 28, "steel5"); c.hline(3, 6, 28, "steel1")
    for y in range(14, 36, 5): [c.set(x, y + (x + f) % 2, "karst3") for x in range(10, 24)]
    if run: [c.set(10 + (k * 5 + f) % 14, 13 + (k * 7 + f * 3) % 24, "water3") for k in range(7)]
    plate(c, 3, 46, 28, 11, "steel", 2); hazard(c, 5, 52, 24); plate(c, 32, 20, 14, 37, "paint", 2); gauge(c, 35, 24); wheel(c, 39, 39, 5, f * math.pi / 9); tube_h(c, 30, 12, 8, 4, "steel", 5); tube_v(c, 38, 12, 4, 8, "steel", 5); skid(c, 48, 64)

@mk("tratamiento", 4, 3, (48, 34), (52, 8), (14, 16))
def _(c, run, f, st):
    c.rect(3, 16, 40, 25, "sand1"); c.vline(3, 16, 25, "sand2"); c.hline(3, 16, 40, "sand3")
    for k, r in enumerate(("moss", "karst", "water")):
        x = 6 + k * 12; c.rect(x, 20, 10, 18, f"{r}1"); [c.set(x + i, 20 + (i + f) % 3 // 2, f"{r}3") for i in range(10)]
        if run: c.set(x + 2 + (f + k) % 6, 34 - f * 2, f"{r}3")
        c.vline(x + 4, 8, 24, "steel4"); c.vline(x + 5, 8, 24, "steel2"); s = (2, 3, 4, 3, 2, 1)[f]; c.hline(x + 5 - s, 30, 2 * s, "steel4")
    plate(c, 6, 5, 36, 4, "paint", 2); plate(c, 45, 14, 17, 27, "paint", 2); gauge(c, 47, 18); gauge(c, 54, 18); skid(c, 64, 48)

@mk("radar", 3, 4, (6, 48), None, (14, 36), (18, 52))
def _(c, run, f, st):
    w = (15, 12, 6, 3, 6, 12)[f] if run else 13
    for x in range(-w, w + 1): h = round(9 * (1 - (x / (w + 1)) ** 2) ** .5); c.vline(24 + x, 10, h, "steel4" if x < -w * .2 else "steel3" if x < w * .5 else "steel2"); c.set(24 + x, 9, "steel5")
    c.vline(24, 3, 7, "steel4"); c.set(24, 2, "danger" if f % 2 or not run else "carbon2"); c.set(23, 3, "steel5"); plate(c, 21, 19, 6, 18, "steel", 2); plate(c, 4, 36, 40, 21, "slate", 2); c.rect(22, 40, 18, 14, "carbon0")
    for a in range(0, 360, 20): c.set(31 + round(6 * math.cos(math.radians(a))), 47 + round(6 * math.sin(math.radians(a))), "karst2")
    for r in range(7): c.set(31 + round(r * math.cos(f * 1.05)), 47 + round(r * math.sin(f * 1.05)), "ok" if run else "carbon2")
    skid(c, 48, 64)

@mk("sensor", 1, 1)
def _(c, run, f, st):
    on = run or st == "activa"; plate(c, 3, 4, 10, 10, "slate", 2); c.rect(5, 6, 6, 5, "carbon0"); c.rect(6, 7, 4, 3, "ok" if on else "carbon2"); c.set(7, 8, "carbon0"); c.vline(8, 1, 3, "steel4"); c.set(8, 1, "energy1" if on else "danger")

@mk("controlador", 1, 1)
def _(c, run, f, st):
    on = run or st == "activa"; plate(c, 2, 2, 12, 12, "karst", 2); c.rect(4, 4, 8, 5, "carbon0"); c.hline(5, 5, 4, "ok" if on else "carbon3"); c.hline(5, 7, 6, "energy1" if on else "carbon3"); [c.set(x, 11, "paint3") for x in (4, 6, 8, 10)]; [c.set(x, 14, "steel4") for x in (4, 7, 10)]

@mk("foco", 1, 1)
def _(c, run, f, st): plate(c, 6, 9, 4, 5, "steel", 2); plate(c, 4, 13, 8, 2, "steel", 1); on = st in ("activa", "procesando"); lamp(c, 4, 4, on)

@mk("baliza", 2, 4, (12, 48), None, (8, 30), (12, 52))
def _(c, run, f, st):
    mast(c, 32, 64, 4, 28, (14,)); plate(c, 8, 44, 17, 14, "paint", 2); c.rect(14, 1, 4, 5, "steel2"); c.rect(14, 2, 4, 3, "flame2" if f % 6 < 3 and st != "sin_energia" else "flame0")

@mk("muro", 1, 1)
def _(c, run, f, st):
    c.rect(0, 0, 16, 16, "sand1"); c.hline(0, 0, 16, "sand2"); c.hline(0, 15, 16, "sand0"); c.vline(15, 0, 16, "sand0"); [c.set(x, y, "sand0") for x, y in ((3, 4), (12, 4), (3, 11), (12, 11))]; c.set(7, 8, "sand2")

@mk("invernadero", 4, 3, (50, 34), (56, 20), (20, 16))
def _(c, run, f, st):
    for x in range(4, 48):
        h = round(26 * (1 - ((x - 26) / 24) ** 2) ** .5); c.vline(x, 36 - h, h, "water0"); c.set(x, 36 - h, "steel5"); c.set(x, 37 - h, "water2")
        if (x - 4) % 11 == 0: c.vline(x, 36 - h, h, "steel3")
    for k in range(4):
        x = 10 + k * 10; h = 10 + (k * 3) % 5 + (f // 3 if run else 0); c.vline(x, 36 - h, h, "soil3"); [c.hline(x - w, 36 - h + j, 2 * w + 1, "moss2" if j % 2 else "moss3") for j, w in enumerate((1, 2, 2, 3, 3))]
    c.rect(3, 34, 46, 7, "soil2"); c.hline(3, 34, 46, "soil3"); plate(c, 48, 26, 14, 15, "paint", 2); skid(c, 64, 48)

@mk("exportacion", 5, 5, (60, 56), (4, 44), (20, 40), (44, 68))
def _(c, run, f, st):
    plate(c, 1, 68, 78, 8, "steel", 2); hazard(c, 4, 70, 72, 4); [plate(c, x, 76, 10, 2, "steel", 1) for x in (4, 34, 66)]
    d = f * 2 if run else 0
    if not (run and f > 4):                               # cápsula de carga
        for j in range(40): w = min(9, 3 + j // 3); u0 = 26 - w; [c.set(u0 + x, 26 + j - d, "steel5" if x < 3 else "steel4" if x < w else "steel3" if x < w * 1.6 else "steel1") for x in range(2 * w)]
        plate(c, 17, 46 - d, 18, 5, "paint", 2); c.rect(23, 38 - d, 6, 5, "water1"); c.hline(23, 38 - d, 6, "water3"); [c.rect(x, 62 - d, 3, 5, "steel2") for x in (16, 33)]
        if run: c.stamp(22, 66 - d, ["33233", "23332", "12221", ".121."], F4)
    for y in range(8, 68): c.rect(46, y, 2, 1, "paint3"); c.rect(54, y, 2, 1, "paint1"); (c.set(48 + y % 6, y, "paint2"), c.set(53 - y % 6, y, "paint1"))
    plate(c, 42, 6, 18, 4, "paint", 2); c.rect(36, 30, 10, 3, "steel3"); c.hline(36, 30, 10, "steel5"); plate(c, 57, 40, 21, 28, "slate", 2); gauge(c, 60, 44); vents(c, 69, 44, 7, 4)

@mk("central", 6, 4, (60, 44), (4, 20), (30, 26), (76, 52))
def _(c, run, f, st):
    for y in range(12, 56):                               # cápsula de aterrizaje convertida en base
        i = max(0, 24 - y)
        for x in range(6 + i, 58 - i // 2): u = (x - 6) / 52; c.set(x, y, "steel5" if y == 12 + 0 or x == 6 + i else "steel4" if u < .15 else "steel3" if u < .55 else "steel2" if u < .85 else "steel1")
    plate(c, 6, 34, 52, 4, "paint", 2); [c.vline(x, 14, 40, "steel1") for x in (22, 40)]
    for x in (11, 27, 45): c.rect(x, 24, 8, 7, "carbon0"); c.rect(x + 1, 25, 6, 5, "flame2" if st != "sin_energia" else "carbon1"); c.hline(x + 1, 25, 6, "flame3" if st != "sin_energia" else "carbon2")
    c.rect(24, 41, 14, 15, "carbon1"); c.rect(26, 43, 10, 13, "steel2"); c.vline(31, 43, 13, "carbon0"); hazard(c, 24, 39, 14, 2)
    plate(c, 58, 28, 36, 28, "slate", 2); plate(c, 57, 26, 38, 3, "steel", 3); vents(c, 74, 32, 16, 4); c.rect(74, 43, 16, 9, "carbon0"); [c.hline(76, 45 + k * 2, 4 + (k * 5 + f) % 9, "ok") for k in range(3)]
    tube_v(c, 86, 6, 2, 20, "steel", 4); [c.set(86 + s * k, 8 + k, "steel4") for k in range(5) for s in (-1, 1)]; c.set(86, 4, "danger" if f < 3 else "carbon2"); plate(c, 1, 56, 94, 4, "steel", 2); [plate(c, x, 60, 10, 3, "steel", 1) for x in (4, 28, 58, 82)]; hazard(c, 60, 57, 32, 2)

@mk("nucleo_taladro", 6, 7, (70, 88), (6, 60), (40, 50), (44, 98))
def _(c, run, f, st):
    for i in range(80):
        a = 34 - i // 4; c.rect(a, 10 + i, 4, 1, "slate3"); c.set(a, 10 + i, "slate4"); c.rect(91 - a, 10 + i, 4, 1, "slate2")
        if i % 16 == 0 and i: plate(c, a, 10 + i, 95 - 2 * a, 3, "slate", 2)
    plate(c, 28, 4, 40, 8, "paint", 2); hazard(c, 32, 7, 32); dy = WAVE[f] * 2 if run else 0
    for x in (36, 54): tube_v(c, x, 12, 6, 24 + dy, "paint", 3)
    for y in range(-11, 12):
        for x in range(-11, 12):
            d = math.hypot(x, y)
            if d < 11.5: c.set(48 + x, 46 + dy + y, "slate4" if d > 9 and x + y < 0 else "slate1" if d > 9 else ("helio3" if d < 3 else "helio2" if (int(d) + f) % 3 else "crystal2") if run else "carbon1")
    auger(c, 48, 58 + dy, 48 - dy, 22, f)
    for x in (2, 64): plate(c, x, 70, 30, 34, "slate", 2); hazard(c, x + 2, 98, 26); vents(c, x + 4, 76, 20, 4)
    [plate(c, x, 104, 14, 5, "steel", 1) for x in (3, 18, 64, 80)]


# ------------------------------------------------------------ PIEZAS DE 1 TILE

def belts():
    """Cintas del pack en tres niveles: el larguero cambia de rampa."""
    out = {}
    for t, m in (("basica", {}), ("rapida", {"paint": "copper"}), ("pesada", {"paint": "water"})):
        rows = [(n, [GL.straight(d, k, f) for f in range(8)]) for n, d, k in GL.STR] + [(n, [GL.curve(n, f) for f in range(8)]) for n in GL.CURVES] + \
               [(f"fin_{s}_{d}", [GL.end(s, d, f) for f in range(8)]) for s in "ew" for d in "ew"]
        for n, fr in rows: out[f"cinta_{t}_{n}"] = [remap(c, m) for c in fr]
    return out


def router(kind):
    c = Canvas(16, 16); plate(c, 1, 1, 14, 14, "steel", 2)
    col = {"divisor": "paint", "clasificador": "crystal", "desvio": "copper", "fusionador": "water", "cruce": "slate", "compuerta": "moss"}[kind]
    c.rect(3, 3, 10, 10, "carbon0"); [bolt(c, x, y) for x, y in ((1, 1), (13, 1), (1, 13), (13, 13))]
    G = {"divisor": ["....33....", "....33....", "....22..3.", "2222222233", "2222222233", "....22..3.", "....33....", "....33...."],
         "clasificador": ["3.3.3.3.3.", ".333333333", "..3333333.", "...33333..", "....333...", "....22....", "....22....", "....22...."],
         "desvio": ["......33..", "......333.", "22222.3333", "222222333.", "....22.3..", "....22....", "...3223...", "....33...."],
         "fusionador": ["33........", ".33.......", "..33....3.", "2222222233", "2222222233", "..33....3.", ".33.......", "33........"],
         "cruce": ["....22....", "....22....", "....22....", "33333.3333", "33333.3333", "....22....", "....22....", "....22...."],
         "compuerta": ["2........2", "22......22", "222....222", "2222332222", "2222332222", "222....222", "22......22", "2........2"]}[kind]
    c.stamp(3, 4, G, {"3": f"{col}3", "2": f"{col}2"}); return c


def under(io):
    """Boca de cinta subterránea mirando a la derecha."""
    c = Canvas(16, 16); plate(c, 2, 1, 12, 14, "paint", 2); c.rect(4, 3, 10 if io == "in" else 10, 10, "carbon0"); hazard(c, 3, 1, 11, 2)
    x = 0 if io == "in" else 8
    for i in range(8): c.set(x + i, 9, "carbon3" if i % 4 else "steel4"); c.set(x + i, 10, "paint2"); c.set(x + i, 11, "paint1")
    c.stamp(6, 4, ["3..", "33.", "333", "33.", "3.."] , {"3": "ok" if io == "in" else "energy1"}); return c


def pipe(m, pal="steel"):
    """Tubería: máscara n=1 e=2 s=4 o=8."""
    c = Canvas(16, 16); t = lambda i: f"{pal}{(4, 5, 3, 2, 1)[i]}"
    if m & 1 or m & 4:
        for i in range(5): c.vline(5 + i, 0 if m & 1 else 6, (16 if m & 4 else 10) - (0 if m & 1 else 6), t(i))
    if m & 2 or m & 8:
        for i in range(5): c.hline(0 if m & 8 else 6, 5 + i, (16 if m & 2 else 10) - (0 if m & 8 else 6), t(i))
    if m not in (5, 10): plate(c, 4, 4, 7, 7, pal, 3)
    else:
        if m == 5: c.hline(4, 3, 7, f"{pal}5"); c.hline(4, 4, 7, f"{pal}1")
        else: c.vline(3, 4, 7, f"{pal}5"); c.vline(4, 4, 7, f"{pal}1")
    return c


def tubeglass(m):
    """Conducto neumático de vidrio."""
    c = Canvas(16, 16)
    if m & 5: y0, y1 = (0 if m & 1 else 4), (16 if m & 4 else 12); c.rect(4, y0, 8, y1 - y0, "water1"); c.vline(4, y0, y1 - y0, "water3"); c.vline(11, y0, y1 - y0, "water2")
    if m & 10: x0, x1 = (0 if m & 8 else 4), (16 if m & 2 else 12); c.rect(x0, 4, x1 - x0, 8, "water1"); c.hline(x0, 4, x1 - x0, "water3"); c.hline(x0, 11, x1 - x0, "water2")
    if m not in (5, 10): c.rect(4, 4, 8, 8, "steel2"); c.hline(4, 4, 8, "steel4"); c.rect(6, 6, 4, 4, "water2")
    elif m == 5: c.hline(3, 7, 10, "steel4"); c.hline(3, 8, 10, "steel1")
    else: c.vline(7, 3, 10, "steel4"); c.vline(8, 3, 10, "steel1")
    return c


def small():
    P = {}
    c = Canvas(16, 16); [c.vline(x, 0, 16, "soil3") or c.vline(x + 1, 0, 16, "soil1") for x in (3, 11)]; [c.hline(3, y, 10, "soil4") or c.hline(3, y + 1, 10, "soil2") for y in (2, 7, 12)]; P["escalera"] = [c]
    fr = []
    for f in range(4):
        c = Canvas(16, 16); [plate(c, x, 0, 3, 16, "steel", 2) for x in (1, 12)]; c.vline(7, 0, 16, "carbon3"); c.vline(8, 0, 16, "carbon1"); [c.set(7, (y + f) % 16, "energy1") for y in (0, 4, 8, 12)]; [c.set(x, y, "steel0") for x in (2, 13) for y in (3, 11)]; fr.append(c)
    P["ascensor"] = fr
    c = Canvas(16, 16); plate(c, 0, 0, 16, 4, "steel", 3); [c.set(x, 2, "steel1") for x in range(1, 16, 3)]
    for i in range(6): c.set(2 + i, 9 - i, "steel2"); c.set(13 - i, 9 - i, "steel1")
    P["andamio"] = [c]
    c = Canvas(16, 16); plate(c, 0, 0, 16, 5, "soil", 3); c.rect(2, 5, 4, 11, "soil2"); c.vline(2, 5, 11, "soil3"); c.vline(5, 5, 11, "soil1"); c.rect(10, 5, 4, 11, "soil2"); c.vline(10, 5, 11, "soil3"); c.vline(13, 5, 11, "soil1"); [bolt(c, x, 2) for x in (3, 11)]; P["entibado"] = [c]
    def rail(k):
        c = Canvas(16, 16)
        for x in range(16):
            y = 13 if k == 0 else 13 - x if k == 1 else x - 2
            if x % 5 == 1: c.rect(x, y + 1, 2, 2, "soil2")
            c.set(x, y - 1, "steel5"); c.set(x, y, "steel2")
        return c
    P["via"] = [rail(0), rail(1), rail(2)]
    c = Canvas(24, 16)
    for j in range(8): c.hline(2 + j // 3, 3 + j, 20 - 2 * (j // 3), "paint2" if j else "paint3")
    hazard(c, 5, 7, 14, 2); plate(c, 3, 11, 18, 2, "steel", 2); wheel(c, 7, 13, 2, 0); wheel(c, 16, 13, 2, 0); c.outline(); P["vagoneta"] = [c]
    fr = []
    for f in range(2):
        c = Canvas(16, 16); plate(c, 4, 7, 8, 4, "paint", 2); c.hline(0 if f else 2, 5, 6 if f else 3, "steel4"); c.hline(10, 5, 6 if f else 3, "steel4"); c.set(3, 6, "steel2"); c.set(12, 6, "steel2"); c.hline(3, 7, 10, "steel2"); c.rect(7, 9, 2, 1, "energy1"); c.set(5, 11, "steel1"); c.set(10, 11, "steel1"); c.outline(); fr.append(c)
    P["dron"] = fr
    c = Canvas(8, 8); plate(c, 1, 2, 6, 4, "paint", 2); c.outline(); P["capsula"] = [c]
    for k in ("divisor", "clasificador", "desvio", "fusionador", "cruce", "compuerta"): P[k] = [router(k)]
    P["subterranea_in"] = [under("in")]; P["subterranea_out"] = [under("out")]
    P["tuberia"] = [pipe(m) for m in range(16)]; P["neumotubo"] = [tubeglass(m) for m in range(16)]
    c = pipe(10); plate(c, 4, 1, 8, 13, "moss", 2); c.rect(6, 5, 4, 4, "carbon0"); c.set(7, 6, "ok"); c.set(8, 7, "ok"); P["valvula"] = [c]
    fr = []
    for f in range(4):                                    # vehículo explorador 48x32
        c = Canvas(48, 32); plate(c, 6, 10, 28, 12, "paint", 2); plate(c, 20, 3, 14, 9, "paint", 2); c.rect(23, 5, 10, 6, "water2"); c.hline(23, 5, 10, "water3"); lamp(c, 34, 12, True); tube_v(c, 8, 3, 3, 8, "steel", 4); hazard(c, 8, 18, 22); 
        for k in range(4): wheel(c, 9 + k * 9, 26, 4, f * .4)
        for x in range(4, 42): c.set(x, 21, "carbon3" if (x + f) % 4 < 2 else "carbon1"); c.set(x, 30, "carbon3" if (x - f) % 4 < 2 else "carbon0")
        for j in range(9): c.hline(36, 15 + j, 9 - abs(j - 4) * 2 if abs(j - 4) < 4 else 1, "steel4" if (j + f) % 3 else "steel2")
        c.outline(); fr.append(c)
    P["explorador"] = fr
    for n, sizes in (("humo", (2, 3, 4, 5, 5, 4, 3)), ("vapor", (2, 3, 4, 5, 5, 4, 2))):
        fr = []
        for r in sizes:
            c = Canvas(12, 12); a = ("carbon1", "carbon2", "carbon3") if n == "humo" else ("slate3", "slate4", "steel5")
            for y in range(12):
                for x in range(12):
                    d = math.hypot(x - 5.5, y - 5.5)
                    if d < r and not (r > 4 and (x * 3 + y * 5) % 7 == 0 and d > 2): c.set(x, y, a[2] if x + y < 9 - r // 2 else a[1] if x + y < 13 else a[0])
            fr.append(c)
        P[n] = fr
    return P


PACK = {"taladro": (3, 4, GM.drill), "trituradora": (3, 3, GM.crush), "generador": (3, 3, GM.generator)}
