"""Atlas del juego. Canal R = índice de paleta (1..n), A = opacidad. La luz del motor sube o baja tonos dentro de cada rampa.
Uso: python3 tools/art/build_game.py   ->  src/data/atlas.gen.js + public/atlas.png"""
import base64, io, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import core
from core import Canvas, COLORS, ROOT
from game import terrain as T, items as I, buildings as B
from generators import slate as S
from generators.machines import STATES

INDEX, PAL = {}, []
for r, d in core.PALETTE["rampas"].items():
    for i, h in enumerate(d["tonos"]):
        INDEX[f"{r}{i}"] = len(PAL) + 1; PAL.append([r, i, h])
RGB = {COLORS[k]: v for k, v in INDEX.items()}


def idx(c):
    im = Image.new("RGBA", (c.w, c.h))
    im.putdata([(INDEX[core_name(q)], 0, 0, 255) if q else (0, 0, 0, 0) for r in c.px for q in r]); return im


def core_name(q): return q if q in INDEX else q + "0"


def png(rel, fw, fh):
    """Recorta una hoja del pack original en frames indexados."""
    im = Image.open(os.path.join(ROOT, "assets", rel)).convert("RGBA"); rows = []
    for y in range(0, im.height, fh):
        row = []
        for x in range(0, im.width, fw):
            f = im.crop((x, y, x + fw, y + fh)); o = Image.new("RGBA", (fw, fh)); o.putdata([(RGB[p[:3]], 0, 0, 255) if p[3] else (0, 0, 0, 0) for p in f.getdata()]); row.append(o)
        rows.append(row)
    return rows


def swap(im, a, b):
    """Lleva una rampa a otra en una imagen ya indexada."""
    n = lambda r: len(core.PALETTE["rampas"][r]["tonos"]); m = {INDEX[f"{a}{i}"]: INDEX[f"{b}{round(i * (n(b) - 1) / (n(a) - 1))}"] for i in range(n(a))}
    o = Image.new("RGBA", im.size); o.putdata([(m.get(p[0], p[0]), 0, 0, p[3]) for p in im.getdata()]); return o


SPR = {}          # nombre -> {fila: [imagenes]}
def add(n, rows): SPR[n] = rows if isinstance(rows, dict) else {"_": rows}


def mini(im):
    """Versión de 8x8 para cintas: mayoría de cada bloque de 2x2, con preferencia por el tono del píxel iluminado."""
    o = Image.new("RGBA", (8, 8)); q = im.load(); r = o.load()
    for y in range(8):
        for x in range(8):
            v = [q[x * 2 + i, y * 2 + j] for j in (0, 1) for i in (0, 1)]; v = [p[0] for p in v if p[3]]
            if len(v) >= 2: r[x, y] = (max(v, key=lambda c: (v.count(c), c)), 0, 0, 255)
    return o


def collect():
    for m in T.MATS:
        add(f"t_{m}", [idx(c) for c in T.blob(m)]); 
        w = idx(T.far(m)); add(f"w_{m}", [w.crop((x, y, x + 16, y + 16)) for y in range(0, 96, 16) for x in range(0, 96, 16)])
        for k in (0, 1):
            c = idx(T.mid(m, k)); add(f"mid_{m}_{k}", [c.crop((x, y, x + 16, y + 16)) for y in range(0, 96, 16) for x in range(0, 64, 16)])
        r = T.MATS[m][0]
        for n, f, h, w_ in (("stalactite", "caves/deco_slate_stalactite.png", 32, 16), ("stalagmite", "caves/deco_slate_stalagmite.png", 32, 16), ("rocks", "decorations/deco_slate_rocks.png", 16, 16), ("formation", "caves/deco_slate_formation.png", 32, 32)):
            add(f"{n}_{m}", [swap(i, "slate", r) for i in png("environment/" + f, w_, h)[0]])
    moss = png("environment/decorations/deco_moss_overlay.png", 16, 16)
    for n, r in (("moss", "moss"), ("moss_seco", "sand"), ("moss_ceniza", "basalt")): add(n, [swap(i, "moss", r) for row in moss for i in row])
    add("crack", png("environment/terrain/tile_crack_overlay.png", 16, 16)[0])
    add("crystal_glow", png("environment/caves/deco_crystal_glow.png", 32, 32)[0])
    for k in list(I.ORES) + ["cristal"]:
        add(f"o_{k}", [idx(I.ore32(k, v, p)) for p in (0, 1) for v in (0, 1)]); add(f"p_{k}", [idx(I.ore16(k, v, p)) for p in (0, 1) for v in (0, 1)])
    for k, f in I.ITEMS.items(): im = idx(f()); add(f"i_{k}", [im]); add(f"j_{k}", [mini(im)])
    names = [s[0] for s in STATES]
    for k, (w, h, d) in {**B.PACK, **B.REG}.items():
        add(f"b_{k}", {n: [idx(d(n, f)) for f in range(q)] for n, q, _ in STATES}); print("·", k, end=" ", flush=True)
    for k, fr in {**B.belts(), **B.small()}.items(): add(k, [idx(c) for c in fr])
    p = png("machines/energy/power_pole.png", 16, 48); add("b_poste", {"sin_energia": p[0][:1], "activa": p[1]})
    st = png("ui/icons/ui_status_lights.png", 10, 10); add("estado", {n: st[i][:2 if n != "inactiva" else 1] for i, n in enumerate(names)})
    add("player_idle", png("characters/player/player_idle.png", 32, 32)[0]); add("player_run", png("characters/player/player_run.png", 32, 32)[0])
    add("fx_dust", png("effects/particles/fx_dust_small.png", 16, 16)[0]); add("fx_sparks", png("effects/particles/fx_sparks.png", 16, 16)[0])
    add("tree", [idx(I.tree(v)) for v in range(3)]); add("petrified", [idx(I.petrified(v)) for v in range(3)]); add("vent", [idx(I.vent())]); add("monolith", [idx(I.monolith(f)) for f in range(4)])
    for k in ("hierba", "seca", "ceniza"): add(k, [idx(I.bush(k, v)) for v in range(3)])
    for k in ("archivo", "tecnologia"): add(k, [idx(I.crate(k, o)) for o in (0, 1)])
    add("solid", [Image.new("RGBA", (4, 4), (i + 1, 0, 0, 255)) for i in range(len(PAL))])


def pack(W=2048):
    seen, items = {}, []
    for n, rows in SPR.items():
        for r, fr in rows.items():
            for i, im in enumerate(fr):
                k = (im.size, im.tobytes())
                if k not in seen: seen[k] = len(items); items.append(im)
    order = sorted(range(len(items)), key=lambda i: (-items[i].height, -items[i].width)); pos = [None] * len(items); x = y = h = 0
    for i in order:
        im = items[i]
        if x + im.width > W: x = 0; y += h; h = 0
        if not h: h = im.height
        pos[i] = (x, y); x += im.width
    H = y + h; A = Image.new("RGBA", (W, H))
    for i, p in enumerate(pos): A.paste(items[i], p)
    J = {}
    for n, rows in SPR.items():
        f0 = next(iter(rows.values()))[0]; J[n] = {"w": f0.width, "h": f0.height, "r": {r: [c for im in fr for c in pos[seen[(im.size, im.tobytes())]]] for r, fr in rows.items()}}
    return A, J


def b64(im): b = io.BytesIO(); im.save(b, "PNG", optimize=True); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


if __name__ == "__main__":
    collect(); A, J = pack(); print("\natlas", A.size, len(SPR), "sprites")
    os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
    data = {"w": A.width, "h": A.height, "pal": PAL, "mats": list(T.MATS), "blob": S.INDEX, "spr": J}
    with open(os.path.join(ROOT, "src/data/atlas.gen.js"), "w") as f:
        f.write("// Generado por tools/art/build_game.py. No editar.\nexport const ATLAS=" + json.dumps(data, separators=(",", ":")) + ";\nexport const ATLAS_PNG=" + json.dumps(b64(A)) + ";\nexport const OFFSET_PNG=" + json.dumps(b64(T.light_offsets())) + ";\n")
    lut = {i + 1: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5)) for i, (_, _, h) in enumerate(PAL)}
    V = Image.new("RGBA", A.size); V.putdata([(*lut[p[0]], 255) if p[3] else (0, 0, 0, 0) for p in A.getdata()]); V.save(os.path.join(ROOT, "public/atlas_vista.png"), optimize=True)
