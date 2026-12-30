"""Escena simulada de la Fase 2 a 640x360, montada solo con assets del registro. PNG x1, x3, grises y GIF."""
import os
from core import *
from registry import get, ROOT
from build import load
from generators.slate import tile_index
from generators.ui import nine
from nature import STONES, CELLS

OUT = os.path.join(ROOT, "docs", "arte", "galerias")
MAP = """
########################################
###########......#######################
########...........######################
######...............#######....#########
#####..................###........######
#####..............................#####
####...............................#####
####................................####
####................................####
###.................................####
###..................................###
###..................................###
##########...........................###
###########..........................###
###########.........................####
###########.........................####
###########.........................####
########################################
########################################
########################################
########################################
########################################
########################################""".split()
GRID = [[ch == "#" for ch in r] for r in MAP]
LIGHTS = [(72, 178, 62), (134, 178, 40), (262, 226, 66), (430, 216, 66), (556, 262, 46), (52, 150, 34)]
FRAMES, MS = 24, 80


def level(x, y, k=1.0):
    """Luz por bloques, igual que en la lámina: 0, 1 o 2 tonos."""
    i = CELLS[(y // 2 + 5) % 48][(x // 2 + 13) % 48][0]; j = (i * 7 % 5 - 2) * 3; best = 0
    for cx, cy, r in LIGHTS:
        r *= k; d = ((x - cx) ** 2 + ((y - cy) * 1.1) ** 2) ** .5 + j
        best = max(best, 2 if d < r * .5 else 1 if d < r else 0)
    return best


def relight(c, cap, reach=1.0):
    """Imita la luz del motor subiendo tonos de la rampa slate."""
    for y in range(c.h):
        for x in range(c.w):
            q = c.px[y][x]
            if q and q[:5] == "slate" and int(q[5]) < cap:
                k = level(x, y, reach)
                if k: c.px[y][x] = f"slate{min(cap, int(q[5]) + k)}"


def static():
    c = Canvas(640, 360); wall = get("bg_slate_wall").rows[0][1][0]
    for y in range(0, 360, 96):
        for x in range(0, 640, 96): c.blit(wall, x, y)
    m = get("bg_slate_mid").rows[0][1]
    for k, x, y in ((2, 136, 20), (2, 330, 52), (0, 296, 84), (1, 296, 180), (0, 500, 90), (1, 500, 180), (2, 420, 56)): c.blit(m[k], x, y)
    relight(c, 3)
    t = Canvas(640, 368); T = get("tile_slate_blob47").rows
    st, sg = get("deco_slate_stalactite").rows[0][1], get("deco_slate_stalagmite").rows[0][1]
    for k, x, y in ((2, 12, 1), (0, 10, 2), (3, 15, 1), (1, 8, 2), (0, 18, 2), (1, 6, 3), (2, 20, 3), (3, 22, 4), (1, 25, 5), (0, 28, 3), (2, 29, 3), (3, 31, 3), (1, 33, 4), (0, 34, 5), (3, 4, 6)):
        t.blit(st[k], x * 16 + 3, y * 16 - 1)
    for k, x, y in ((1, 36, 14), (3, 35, 17), (0, 33, 17), (3, 9, 12)): t.blit(sg[k], x * 16 + 2, y * 16 - 29)
    f = get("deco_slate_formation").rows[0][1]; t.blit(f[1], 98, 12 * 16 - 29)
    for y in range(23):
        for x in range(40):
            if GRID[y][x]: t.blit(T[(y % 3) * 3 + x % 3][1][tile_index(GRID, x, y)], x * 16, y * 16)
    relight(t, 4, .7); c.blit(t, 0, 0)
    O = get("ore_iron")
    for s, k, x, y in (("lleno", 0, 17, 18), ("lleno", 2, 14, 19), ("parcial", 1, 15, 17), ("agotado", 0, 12, 18), ("lleno", 1, 37, 6), ("lleno", 2, 1, 5), ("parcial", 2, 24, 19)): c.blit(O.anim(s)[k], x * 16, y * 16)
    for n, x in enumerate((19, 20, 21, 22)): c.blit(get("tile_crack_overlay").rows[0][1][n], x * 16, 17 * 16)
    M = get("deco_moss_overlay")
    for y, a, b in ((12, 3, 4), (12, 7, 9), (17, 11, 12), (17, 27, 30), (17, 33, 35), (14, 36, 36), (9, 3, 3)):
        for x in range(a, b + 1):
            if GRID[y][x] and not GRID[y - 1][x]: c.blit(M.anim("izquierda" if x == a else "derecha" if x == b else "centro")[x % 3], x * 16, y * 16 - 2)
    R = get("deco_slate_rocks").rows[0][1]; c.blit(R[0], 180, 258); c.blit(R[2], 340, 258); c.blit(R[1], 500, 258)
    c.blit(get("deco_crystal_glow").rows[0][1][0], 542, 243)
    return c


def hang(c, x0, y0, x1, y1, f):
    """Cable tendido con la textura del catálogo."""
    tx = get("power_cable_hanging").anim("corriente")[f % 7]; sag = (x1 - x0) * .12; prev = None
    for i in range(x1 - x0 + 1):
        t = i / (x1 - x0); y = round(y0 + (y1 - y0) * t + 4 * sag * t * (1 - t))
        for yy in range(min(y, prev or y), max(y, prev or y) + 1): c.set(x0 + i, yy, tx.px[0][i % 14])
        c.set(x0 + i, y + 1, tx.px[1][i % 14]); prev = y


def belts(f):
    """Recorrido: taladro -> sube -> cae en la tolva; trituradora -> salida."""
    S, C, E = get("belt_basic_straight"), get("belt_basic_curve"), get("belt_basic_end"); k = f % 8; L = []
    y0 = 16
    L.append((E.anim("lado_w_avanza_e")[k], 18, y0)); L += [(S.anim("e")[k], x, y0) for x in (19, 20)]
    L.append((C.anim("e_n")[k], 21, y0)); L += [(S.anim("n_carga_o")[k], 21, y) for y in (15, 14, 13)]
    L.append((C.anim("n_e")[k], 21, 12)); L += [(S.anim("e")[k], 22, 12)]; L.append((E.anim("lado_e_avanza_e")[k], 23, 12))
    L.append((E.anim("lado_w_avanza_e")[k], 27, y0)); L += [(S.anim("e")[k], x, y0) for x in (28, 29, 30, 31)]; L.append((E.anim("lado_e_avanza_e")[k], 32, y0))
    return L


def icon(c, st, cx, y, f):
    a = get("ui_status_lights").anim(st); c.blit(a[(f // 6) % len(a)], cx - 5, y)


def frame(base, f):
    c = Canvas(640, 360); c.px = [r[:] for r in base.px]
    P = lambda id, st, per=1: (lambda a: a[(f // per) % len(a)])(get(id).anim(st))
    run = f % 6
    # red eléctrica
    pole = get("power_pole").anim("corriente")[(f // 5) % 2]
    c.blit(pole, 128, 144); c.blit(pole, 360, 224)
    hang(c, 86, 154, 130, 149, f); hang(c, 141, 149, 206, 210, f); hang(c, 206, 210, 254, 210, f); hang(c, 254, 210, 362, 229, f); hang(c, 373, 229, 390, 226, f)
    c.blit(get("power_generator").anim("procesando")[run], 48, 144)
    s = get("belt_support").rows[0][1]
    for x in (18, 20, 28, 31): c.blit(s[0], x * 16, 256)
    for y in (12, 13, 14, 15): c.blit(s[2], 368 - 16, y * 16)
    c.blit(s[0], 352, 256)
    for spr, x, y in belts(f): c.blit(spr, x * 16, y * 16)
    c.blit(get("machine_drill").anim("procesando")[run], 240, 208)
    c.blit(get("machine_crusher").anim("procesando")[run], 384, 224)
    c.blit(get("machine_drill").anim("danada")[(f // 2) % 4], 192, 208)
    # objetos sobre la cinta: avanzan 1 px por frame
    raw, cr = get("item_iron_raw").rows[0][1][0], get("item_iron_crushed").rows[0][1][0]
    for x in (292, 316): c.blit(raw, x + f - 4, 256 + 5 - 14)
    for y in (0, 24): c.blit(raw, 21 * 16 - 9, 246 - y - f) if 246 - y - f > 200 else None
    for x in (344, 368):
        if x + f < 384: c.blit(raw, x + f - 4, 192 + 5 - 14)
    d = max(0, f - 12)
    c.blit(raw, 384 + f // 2, 184 + f + d) if f < 20 else None
    for x in (432, 456, 480, 504): c.blit(cr, x + f - 4, 256 + 5 - 15) if x + f < 520 else None
    # la trituradora tapa la caída y la salida
    c.blit(get("machine_crusher").anim("procesando")[run], 384, 224)
    c.blit(get("player_run").rows[0][1][f % 8], 436 + f * 3, 241)
    dust = get("fx_dust_small").rows[0][1]; sp = get("fx_sparks").rows[0][1]
    c.blit(dust[f % 6], 246, 257); c.blit(dust[(f + 3) % 6], 264, 257); c.blit(dust[(f + 2) % 8 % 6], 430 + (f // 8) * 24, 257)
    if f % 12 < 6: c.blit(sp[f % 12], 200, 226)
    icon(c, "procesando", 264, 194, f); icon(c, "danada", 216, 194, f); icon(c, "procesando", 404, 211, f); icon(c, "procesando", 80, 130, f)
    hud(c, f)
    return c


def hud(c, f):
    slot, ic = get("ui_slot"), get("icon_iron").rows[0][1]; raw, cr, bar = (get(f"item_iron_{k}").rows[0][1][0] for k in ("raw", "crushed", "processed"))
    c.blit(nine(get("ui_window").anim("normal")[0], 184, 32), 228, 322)
    for n in range(8):
        st = "seleccionada" if n == 0 else "senalada" if n == 3 else "bloqueada" if n > 5 else "normal"
        c.blit(slot.anim(st)[0], 234 + n * 22, 328)
        if n < 3: c.blit((ic[0], cr, ic[1])[n], 236 + n * 22, 330)
    w = get("ui_window").anim("con_titulo")[0]; q = nine_title(w, 116, 84); c.blit(q, 508, 12)
    c.blit(slot.anim("normal")[0], 520, 32); c.blit(raw, 522, 34); c.blit(slot.anim("normal")[0], 592, 32); c.blit(cr, 594, 34)
    c.blit(get("ui_status_lights").anim("procesando")[(f // 6) % 2], 561, 37)
    B = get("ui_button")
    for n, st in enumerate(("normal", "senalado", "desactivado")):
        c.blit(nine(B.anim(st)[0], 30, 18), 518 + n * 33, 64)
    S = get("ui_status_lights"); c.blit(S.anim("procesando")[0], 528, 68); c.blit(S.anim("mantenimiento")[0], 561, 68); c.blit(S.anim("inactiva")[0], 594, 68)
    c.blit(S.anim("procesando")[(f // 6) % 2], 610, 12)


def nine_title(src, w, h):
    """9 cortes con margen superior de 10 px."""
    c = Canvas(w, h)
    fx = lambda v: v if v < 6 else 24 - (w - v) if v >= w - 6 else 6 + (v - 6) % 12
    fy = lambda v: v if v < 10 else 24 - (h - v) if v >= h - 6 else 10 + (v - 10) % 8
    for y in range(h):
        for x in range(w): c.px[y][x] = src.px[fy(y)][fx(x)]
    return c


def main():
    load(); base = static(); s = frame(base, 4).image().convert("RGB")
    s.save(os.path.join(OUT, "fase2_escena_x1.png")); upscale(s, 3).save(os.path.join(OUT, "fase2_escena_x3.png"))
    upscale(s, 2).convert("L").save(os.path.join(OUT, "fase2_escena_grises.png"))
    pal = Image.new("P", (1, 1)); flat = [v for n, r in PALETTE["rampas"].items() for i in range(len(r["tonos"])) for v in COLORS[f"{n}{i}"]]
    pal.putpalette(flat + flat[:3] * (256 - len(flat) // 3))
    fr = [upscale(frame(base, f).image().convert("RGB"), 2).quantize(palette=pal, dither=0) for f in range(FRAMES)]
    fr[0].save(os.path.join(OUT, "fase2_escena.gif"), save_all=True, append_images=fr[1:], duration=MS, loop=0)


if __name__ == "__main__":
    main()
