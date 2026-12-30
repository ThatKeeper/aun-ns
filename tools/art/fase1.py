"""Lámina de estilo, escena de prueba y paleta. Uso: python tools/art/fase1.py"""
import os
from PIL import Image, ImageDraw, ImageFont
from core import *
from parts import *
from nature import *

OUT = os.path.join(ROOT, "docs", "arte", "galerias")


def FONT(size):
    """Solo para rótulos de las láminas; no forma parte de ningún asset."""
    for n in ("arial.ttf", "DejaVuSans.ttf"):
        try: return ImageFont.truetype(n, size)
        except OSError: pass
    return ImageFont.load_default(size)


ROWS = ["####################", "#######...##########", "####........########", "###............#####", "##..............####", "##...............###",
        "#................###", "#.................##", "#.................##", "######....##########", "######....##########", "####################"]
LIGHTS = ((196, 98, 50), (30, 128, 26), (142, 128, 26))


def light(x, y, i):
    """Luz por bloques: cada piedra se enciende entera, sin círculos ni degradados."""
    j = (i * 7 % 5 - 2) * 2.5; best = 0
    for cx, cy, rad in LIGHTS:
        d = ((x - cx) ** 2 + ((y - cy) * 1.1) ** 2) ** .5 + j
        best = max(best, 2 if d < rad * .5 else 1 if d < rad else 0)
    return best


def scene(ui=True):
    c = Canvas(320, 180)
    paint_far(c, light=light)
    def shape(x, y):
        w = 9 + (abs(y - 84) / 13) ** 2 * .45 + (y // 9) % 3
        w2 = 6 + (abs(y - 96) / 13) ** 2 * .5 + (y // 7) % 3
        return abs(x - 118 - (y // 22)) < w or abs(x - 262 + (y // 18)) < w2 or y < 36 + 9 * abs((x % 74) - 37) / 37
    paint_mid(c, shape, light=light)
    grid = [[ch == "#" for ch in r] for r in ROWS]; mask = solid_mask(grid)
    for a in ((98, 14, 24, 10), (112, 14, 15, 7), (138, 14, 30, 12), (76, 30, 20, 9), (62, 46, 14, 7), (176, 30, 17, 8), (224, 46, 22, 9), (246, 62, 13, 7), (38, 62, 18, 8)):
        spike(c, *a)
    for a in ((256, 145, 17, 9), (268, 145, 9, 6), (82, 145, 11, 6)): spike(c, *a, up=True)
    water(c, 94, 148, 68, 28)
    paint_rock(c, mask, light=light)
    for k, x, y in (("copper", 24, 146), ("iron", 182, 146), ("iron", 210, 149), ("coal", 282, 84), ("coal", 236, 24), ("copper", 280, 20)): c.blit(deposit(k), x, y)
    moss(c, mask, ((18, 50, 138), (66, 94, 138), (240, 262, 138), (272, 286, 138)))
    pebbles(c, ((54, 145, 4), (60, 145, 3), (236, 145, 5), (279, 145, 3)))
    c.blit(deposit("crystal"), 16, 116)
    c.blit(pole(), 66, 97); cable(c, 79, 101, 185, 83, 14)
    c.blit(miner(), 48, 121)
    c.blit(drill_machine(), 172, 81)
    b = Canvas(320, 180); belt(b, 218, 128, 38, 0, ((2, "iron"), (19, "iron"))); c.blit(b, 0, 0)
    if ui: c.blit(hotbar(), 6, 6)
    return c


def cells():
    def on(fn, bg=True, w=64, h=64):
        c = Canvas(w, h)
        if bg: paint_far(c)
        fn(c); return c
    rock = lambda rows: solid_mask([[ch == "#" for ch in r] for r in rows])
    def edge(c): m = rock(["....", "....", "##..", "####"]); paint_rock(c, m); moss(c, m, ((2, 24, 28),)); spike(c, 44, 0, 18, 8)
    def inner(c): paint_rock(c, rock(["####"] * 4))
    def wat(c): spike(c, 14, 0, 26, 10); c.blit(deposit("crystal"), 30, 4); water(c, 0, 34, 64, 30)
    def dep(k): return lambda c: (inner(c), c.blit(deposit(k), 16, 16))
    def cry(c): paint_rock(c, rock(["....", "....", "....", "####"])); c.blit(deposit("crystal"), 16, 20)
    def items(c):
        for n, k in enumerate(("iron", "copper", "coal", "crystal")): c.blit(lump(k), 12 + n % 2 * 24, 12 + n // 2 * 24)
    def ui(c):
        c.rect(0, 0, 64, 64, "carbon0"); ui_box(c, 4, 4, 56, 56)
        for n, k in enumerate(("iron", "copper")): ui_box(c, 9 + n * 23, 10, 20, 20, "carbon2", "select" if n == 0 else "carbon2"); c.blit(lump(k), 11 + n * 23, 12)
        ui_box(c, 9, 35, 43, 7, "carbon0", "carbon3"); c.rect(11, 37, 26, 3, "paint2"); c.hline(11, 37, 26, "paint3")
        ui_box(c, 9, 46, 43, 9, "paint2", "paint3"); c.hline(18, 50, 24, "select")
    def mech(c): c.blit(pole(), 2, 14); cable(c, 15, 18, 63, 26, 6); pipe_h(c, 20, 48, 44); belt(c, 20, 26, 44, 0, ((4, "copper"), (24, "iron")))
    return [("BASE · limpio moderno", [("Personaje", on(lambda c: (paint_rock(c, rock(["....", "....", "....", "####"])), c.blit(miner(), 24, 25)))), ("Interfaz", on(ui, False)), ("Recursos extraídos", on(items)), ("Entibado", on(lambda c: c.blit(beam_frame(), 8, 12)))]),
            ("ESCENARIOS · alto detalle ambiental", [("Borde con musgo", on(edge)), ("Interior de pizarra", on(inner)), ("Agua con reflejo", on(wat)), ("Pared de fondo", on(lambda c: None))]),
            ("MAQUINARIA · industrial funcional", [("Taladro", on(lambda c: c.blit(drill_machine(), 8, 0))), ("Taladro apagado", on(lambda c: c.blit(drill_machine(False), 8, 0))), ("Trituradora", on(lambda c: c.blit(crusher(), 8, 14))), ("Cinta, tubería, poste, cable", on(mech))]),
            ("MATERIALES · orgánico", [("Hierro", on(dep("iron"))), ("Cobre nativo", on(dep("copper"))), ("Carbón", on(dep("coal"))), ("Cristal", on(cry))])]


def sheet(title, items):
    k, pad = 5, 16; cw = 64 * k + pad
    im = Image.new("RGB", (cw * 4 + pad, 64 * k + 84), COLORS["carbon0"]); d = ImageDraw.Draw(im)
    d.text((pad, 12), title, fill=COLORS["paint3"], font=FONT(24))
    for n, (name, c) in enumerate(items):
        x = pad + n * cw; s = upscale(c.image(), k); im.paste(s, (x, 48), s)
        d.text((x, 52 + 64 * k), name, fill=COLORS["select"], font=FONT(18))
    return im


def palette_sheet():
    R = PALETTE["rampas"]; im = Image.new("RGB", (980, len(R) * 40 + 20), COLORS["carbon0"]); d = ImageDraw.Draw(im)
    for n, (name, r) in enumerate(R.items()):
        y = 10 + n * 40; d.text((14, y + 8), name, fill=COLORS["select"], font=FONT(18))
        for i, h in enumerate(r["tonos"]):
            d.rectangle([110 + i * 72, y, 110 + i * 72 + 69, y + 36], fill=h)
            d.text((114 + i * 72, y + 11), h, fill="#000" if sum(COLORS[f"{name}{i}"]) > 330 else "#fff", font=FONT(13))
        d.text((562, y + 9), r["uso"], fill=COLORS["sand3"], font=FONT(16))
    return im


def gpl():
    L = ["GIMP Palette", f"Name: {PALETTE['nombre']}", "Columns: 6", "#"]
    L += ["%3d %3d %3d\t%s%d" % (*COLORS[f"{n}{i}"], n, i) for n, r in PALETTE["rampas"].items() for i in range(len(r["tonos"]))]
    return "\n".join(L) + "\n"


def main():
    os.makedirs(OUT, exist_ok=True)
    P = lambda n: os.path.join(OUT, n)
    s = scene().image().convert("RGB")
    s.save(P("fase1_escena_x1.png")); upscale(s, 4).save(P("fase1_escena_x4.png")); upscale(s, 4).convert("L").save(P("fase1_escena_grises.png"))
    S = [sheet(*c) for c in cells()]
    im = Image.new("RGB", (S[0].width, sum(x.height for x in S))); y = 0
    for x in S: im.paste(x, (0, y)); y += x.height
    im.save(P("fase1_lamina_estilo.png")); palette_sheet().save(P("fase1_paleta.png"))
    with open(os.path.join(HERE, "palette.gpl"), "w", encoding="utf-8", newline="\n") as f: f.write(gpl())


if __name__ == "__main__":
    main()
