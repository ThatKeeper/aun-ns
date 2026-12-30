"""Validador de la biblioteca. Uso: python tools/art/validate.py [--autotest]. Código 1 si hay errores."""
import filecmp, hashlib, json, os, shutil, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from core import COLORS, ROOT

EDGE = {c + (255,) for n, c in COLORS.items() if n.endswith("0")}
PAL = {c + (255,) for c in COLORS.values()}


def check(root, regen=True):
    err, warn = [], []
    cat = json.load(open(os.path.join(root, "assets", "catalog.json"), encoding="utf-8")); known, hashes = set(), {}
    fr_of = {}
    for a in cat["assets"]:
        for rel in [a["ruta"]] + ([a["emisivo"]] if "emisivo" in a else []):
            known.add(rel); p = os.path.join(root, rel); emi = rel != a["ruta"]
            try: im = Image.open(p); im.load()
            except Exception as e: err.append(f"{rel}: no se abre ({e})"); continue
            if im.mode != "RGBA": err.append(f"{rel}: modo {im.mode}"); continue
            w, h = a["frame"]; an = a["animaciones"]
            if im.width != w * max(x["frames"] for x in an.values()) or im.height != h * len(an): err.append(f"{rel}: mide {im.size}, no encaja con frame {w}x{h} y sus metadatos"); continue
            for n, q in im.getcolors(1 << 20):
                if q[3] == 0 and q != (0, 0, 0, 0): err.append(f"{rel}: transparente con color {q}")
                elif q[3] not in (0, 255) and not a["alfa_parcial"]: err.append(f"{rel}: alfa {q[3]}")
                elif q[3] == 255 and q not in PAL: err.append(f"{rel}: color fuera de paleta {q} ({n} px)")
            dg = hashlib.sha256(im.tobytes() + str(im.size).encode()).hexdigest()
            if dg in hashes: err.append(f"{rel}: mismo contenido que {hashes[dg]}")
            hashes[dg] = rel
            if emi:
                if not im.getbbox(): err.append(f"{rel}: capa emisiva vacía")
                continue
            for name, x in an.items():
                seen, boxes = {}, []
                for i in range(x["frames"]):
                    f = im.crop((i * w, x["fila"] * h, (i + 1) * w, (x["fila"] + 1) * h)); fr_of[a["id"], name, i] = f
                    if not f.getbbox(): err.append(f"{rel}: frame vacío {name}[{i}]"); continue
                    b = f.tobytes()
                    if b in seen: err.append(f"{rel}: {name}[{i}] idéntico a [{seen[b]}] sin declarar")
                    seen[b] = i; boxes.append(f.getbbox())
                    if "mosaico" not in a and "conexion" not in a:       # nada cortado: el contorno (tono 0) puede tocar el marco; el relleno no
                        for side, box in (("izq.", (0, 0, 1, h)), ("der.", (w - 1, 0, w, h)), ("arriba", (0, 0, w, 1))):
                            touch = sum(q[3] > 0 and q not in EDGE for q in f.crop(box).getdata())
                            if touch > 2: err.append(f"{rel}: {name}[{i}] cortado por el borde ({side}, {touch} px)")
                if x["bucle"] and boxes:
                    v = max(max(q[k] for q in boxes) - min(q[k] for q in boxes) for k in range(4)); lim = a.get("var_contorno", 3)
                    if v > lim: err.append(f"{rel}: el contorno de {name} varía {v} px (declarado {lim})")
                    if "characters" in a["categoria"] and any(q[3] != h for q in boxes): err.append(f"{rel}: {name} no pisa siempre el suelo")
                lone = 0
                for i in range(x["frames"]):
                    f = fr_of.get((a["id"], name, i)); px = f.load() if f else None
                    for y in range(1, h - 1):
                        for X in range(1, w - 1):
                            if px[X, y][3] and not any(px[X + dx, y + dy][3] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy): lone += 1
                if lone: warn.append(f"{a['id']} {name}: {lone} píxeles aislados")
    # conexiones
    ids = {a["id"]: a for a in cat["assets"]}
    F = lambda i, n, k: fr_of[i, n, k].load()
    if "tile_slate_blob47" in ids:
        if any(x["frames"] != 47 for x in ids["tile_slate_blob47"]["animaciones"].values()) or len(ids["tile_slate_blob47"]["animaciones"]) != 9: err.append("tile_slate_blob47: faltan piezas")
        ts = json.load(open(os.path.join(root, "assets/tilesets/tileset_slate.json"), encoding="utf-8"))
        if len(ts["pieza_por_mascara"]) != 256 or set(ts["pieza_por_mascara"]) != set(range(47)) or len(ts["rects"]) != 423: err.append("tileset_slate.json: máscaras o rectángulos incompletos")
        else:
            at = Image.open(os.path.join(root, "assets/tilesets/tileset_slate.png"))
            for n, (x, y, w, h) in enumerate(ts["rects"]):
                if at.crop((x, y, x + w, y + h)).tobytes() != fr_of["tile_slate_blob47", f"modulo_x{n % 9 % 3}_y{n % 9 // 3}", n // 9].tobytes(): err.append(f"tileset_slate: rect {n} no coincide"); break
    if "power_cable" in ids:
        rows = list(ids["power_cable"]["animaciones"])
        if any(x["frames"] != 17 for x in ids["power_cable"]["animaciones"].values()): err.append("power_cable: faltan combinaciones")
        for r in rows:
            ref = None
            for m in range(17):
                p = F("power_cable", r, m); k = 15 if m == 16 else m
                sides = {"n": [p[i, 0] for i in range(16)], "e": [p[15, i] for i in range(16)], "s": [p[i, 15] for i in range(16)], "o": [p[0, i] for i in range(16)]}
                for b, d in enumerate("neso"):
                    if k >> b & 1:
                        ref = ref or sides[d]
                        if sides[d] != ref: err.append(f"power_cable {r}[{m}]: borde {d} no casa")
                    elif any(q[3] for q in sides[d]): err.append(f"power_cable {r}[{m}]: borde {d} debería estar libre")
    if "belt_basic_curve" in ids:                                         # recta y curva deben terminar igual, frame a frame
        side = lambda p, d: [p[i, 0] if d == "n" else p[i, 15] if d == "s" else p[15, i] if d == "e" else p[0, i] for i in range(16)]
        OPP = {"n": "s", "s": "n", "e": "w", "w": "e"}
        INFO = {"e_n": "e|n_carga_o", "s_w": "s_carga_o|w", "w_n": "w|n_carga_e", "s_e": "s_carga_e|e", "e_s": "e|s_carga_e", "n_w": "n_carga_e|w", "w_s": "w|s_carga_o", "n_e": "n_carga_o|e"}
        for cv, pair in INFO.items():
            din, dout = cv.split("_"); a, b = pair.split("|")
            for f in range(8):
                # la curva ocupa el lugar de una recta: su borde de entrada = el de entrada de la recta de entrada, y lo mismo a la salida
                if side(F("belt_basic_curve", cv, f), OPP[din]) != side(F("belt_basic_straight", a, f), OPP[din]): err.append(f"belt_basic_curve {cv}[{f}]: entrada no casa con {a}")
                if side(F("belt_basic_curve", cv, f), dout) != side(F("belt_basic_straight", b, f), dout): err.append(f"belt_basic_curve {cv}[{f}]: salida no casa con {b}")
    for p in cat["paquetes_derivados"]: known |= {p["ruta"], p["datos"]}
    known.add("assets/catalog.json")
    for d, _, fs in os.walk(os.path.join(root, "assets")):
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), root).replace("\\", "/")
            if rel not in known: err.append(f"{rel}: sin catalogar")
    if regen:
        import registry, build
        build.load(); tmp = tempfile.mkdtemp(); registry.export(tmp)
        for rel in sorted(known):
            q = os.path.join(tmp, rel)
            if not os.path.exists(q) or not os.path.exists(os.path.join(root, rel)) or not filecmp.cmp(os.path.join(root, rel), q, False): err.append(f"{rel}: regenerar da un archivo distinto")
        shutil.rmtree(tmp)
    return err, warn, len(cat["assets"])


def _px(v):
    return lambda i: i.putpixel((20, 20), v)


D, C, GEN = "assets/machines/extraction/machine_drill.png", "assets/logistics/conveyors/belt_basic_curve.png", "assets/machines/energy/power_generator.png"
CASES = [("color fuera de paleta", "fuera de paleta", D, _px((1, 2, 3, 255))), ("alfa intermedia", "alfa", D, _px((13, 15, 26, 90))),
         ("tamaño erróneo", "no encaja", D, lambda i: i.crop((0, 0, i.width - 1, i.height))), ("frame vacío", "vacío", D, lambda i: i.paste((0, 0, 0, 0), (0, 0, 48, 64))),
         ("frame repetido", "idéntico", D, lambda i: i.paste(i.crop((0, 128, 48, 192)), (48, 128))), ("cinta que no casa", "no casa", C, lambda i: i.paste((0, 0, 0, 0), (0, 0, 1, 16))),
         ("archivo ausente", "no se abre", D, "borrar"), ("archivo sin catalogar", "sin catalogar", "assets/sobra.png", "nuevo"), ("contenido duplicado", "mismo contenido", GEN, "copiar")]


def _case(k):
    name, expect, rel, fn = CASES[k]; t = tempfile.mkdtemp(); shutil.copytree(os.path.join(ROOT, "assets"), os.path.join(t, "assets")); p = os.path.join(t, rel)
    if fn == "borrar": os.remove(p)
    elif fn == "nuevo": Image.new("RGBA", (4, 4)).save(p)
    elif fn == "copiar": shutil.copy(os.path.join(ROOT, "assets/machines/processing/machine_crusher.png"), p)
    else: im = Image.open(p).convert("RGBA"); im = fn(im) or im; im.save(p)
    e = [x for x in check(t, False)[0] if expect in x]; shutil.rmtree(t); return name, e


def autotest():
    """Estropea copias a propósito: cada defecto debe detectarse por SU motivo, no por otro."""
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: res = list(ex.map(_case, range(len(CASES))))
    for n, e in res: print(("DETECTA " if e else "NO DETECTA ") + n + (": " + e[0].split(": ", 1)[1][:90] if e else ""))
    return all(e for _, e in res)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if "--autotest" in sys.argv: sys.exit(not autotest())
    e, w, n = check(ROOT)
    for x in w: print("AVISO", x)
    for x in e[:40]: print("ERROR", x)
    if len(e) > 40: print(f"... y {len(e) - 40} errores más")
    print(f"{n} assets, {len(e)} errores, {len(w)} avisos"); sys.exit(bool(e))
