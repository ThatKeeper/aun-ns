"""Registro de assets y exportador: hojas PNG, capa emisiva, atlas y catálogo."""
import json, os
from core import Canvas, ROOT

ASSETS = []
EMISSIVE = ("flame", "ok", "warn", "danger", "energy")


class Asset:
    def __init__(self, id, nombre, categoria, frame, rows, uso, prioridad="P0", origen="encargo", anclaje=(0, 0), emisivo=False, **meta):
        """rows: [(nombre, [Canvas...], ms, bucle)]"""
        self.id, self.nombre, self.categoria, self.frame, self.rows = id, nombre, categoria, tuple(frame), rows
        self.uso, self.prioridad, self.origen, self.anclaje, self.emisivo, self.meta = uso, prioridad, origen, list(anclaje), emisivo, meta
        for n, fr, *_ in rows:
            for c in fr: assert (c.w, c.h) == self.frame, (id, n, c.w, c.h)

    @property
    def path(self): return f"assets/{self.categoria}/{self.id}.png"

    def anim(self, name): return next(r[1] for r in self.rows if r[0] == name)

    def sheet(self, emissive=False):
        w, h = self.frame; s = Canvas(w * max(len(r[1]) for r in self.rows), h * len(self.rows))
        for j, r in enumerate(self.rows):
            for i, c in enumerate(r[1]):
                for y in range(h):
                    for x in range(w):
                        q = c.px[y][x]
                        if q and (not emissive or q.rstrip("0123456789") in EMISSIVE or q in ("crystal2", "crystal3")): s.px[j * h + y][i * w + x] = q
        return s

    def entry(self, review):
        r = review.get(self.id, {})
        e = {"id": self.id, "nombre": self.nombre, "categoria": self.categoria, "origen": self.origen, "prioridad": self.prioridad,
             "estado_produccion": r.get("estado", "borrador"), "ruta": self.path, "formato": "PNG RGBA", "frame": list(self.frame), "anclaje": self.anclaje,
             "animaciones": {n: {"fila": j, "frames": len(fr), "ms": ms, "bucle": lp} for j, (n, fr, ms, lp) in enumerate(self.rows)},
             "uso_previsto": self.uso, "generador": self.meta.pop("generador"), "alfa_parcial": False}
        if self.emisivo: e["emisivo"] = self.path.replace(".png", "_emissive.png")
        e.update(self.meta); self.meta["generador"] = e["generador"]
        return e


def add(*a, **k):
    x = Asset(*a, **k); assert x.id not in {q.id for q in ASSETS}, x.id; ASSETS.append(x); return x


def get(id): return next(a for a in ASSETS if a.id == id)


def save(canvas, root, rel):
    p = os.path.join(root, rel); os.makedirs(os.path.dirname(p), exist_ok=True); canvas.image().save(p)


def atlas(asset, cols):
    """2 px de separación y 1 px de borde extruido alrededor de cada tile."""
    w, h = asset.frame; items = [(r[0], i, c) for r in asset.rows for i, c in enumerate(r[1])]
    P = w + 4; Q = h + 4; s = Canvas(cols * P, -(-len(items) // cols) * Q); rects = []
    for n, (row, i, c) in enumerate(items):
        ox, oy = (n % cols) * P + 2, (n // cols) * Q + 2
        for y in range(-1, h + 1):
            for x in range(-1, w + 1): s.px[oy + y][ox + x] = c.px[min(max(y, 0), h - 1)][min(max(x, 0), w - 1)]
        rects.append({"fila": row, "frame": i, "rect": [ox, oy, w, h]})
    return s, rects


def export(root=ROOT):
    rv = os.path.join(ROOT, "docs", "arte", "revision.json")
    review = json.load(open(rv, encoding="utf-8")) if os.path.exists(rv) else {}
    for a in ASSETS:
        save(a.sheet(), root, a.path)
        if a.emisivo: save(a.sheet(True), root, a.path.replace(".png", "_emissive.png"))
    packs = []
    t = get("tile_slate_blob47"); s, rects = atlas(t, 24)
    save(s, root, "assets/tilesets/tileset_slate.png")
    from generators.slate import MASKS, INDEX
    J = lambda o, rel: open(os.path.join(root, rel), "w", encoding="utf-8", newline="\n").write(json.dumps(o, ensure_ascii=False, indent=1) + "\n")
    J({"origen": t.id, "tile": [16, 16], "separacion": 2, "extrusion": 1, "bits": {"n": 1, "ne": 2, "e": 4, "se": 8, "s": 16, "so": 32, "o": 64, "no": 128},
       "regla": "indice = pieza_por_mascara[mascara] * 9 + (y % 3) * 3 + (x % 3)", "mascaras": MASKS, "pieza_por_mascara": INDEX,
       "rects": [r["rect"] for i in range(47) for p in range(9) for r in [rects[p * 47 + i]]]}, "assets/tilesets/tileset_slate.json")
    packs.append({"ruta": "assets/tilesets/tileset_slate.png", "datos": "assets/tilesets/tileset_slate.json", "origen": t.id})
    J({"version": 1, "assets": [a.entry(review) for a in ASSETS], "paquetes_derivados": packs}, "assets/catalog.json")
