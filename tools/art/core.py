"""Núcleo: paleta por nombre, lienzo de píxeles y primitivas. Luz: arriba-izquierda."""
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
with open(os.path.join(HERE, "palette.json"), encoding="utf-8") as f:
    PALETTE = json.load(f)

COLORS = {}
for _name, _r in PALETTE["rampas"].items():
    for _i, _h in enumerate(_r["tonos"]):
        rgb = tuple(int(_h[k:k + 2], 16) for k in (1, 3, 5))
        COLORS[f"{_name}{_i}"] = rgb
        if len(_r["tonos"]) == 1:
            COLORS[_name] = rgb


class Canvas:
    """Matriz de nombres de color ("slate2") o None. Nunca guarda RGB sueltos."""

    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.px = [[fill] * w for _ in range(h)]

    def get(self, x, y):
        return self.px[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            if c is not None and c not in COLORS:
                raise KeyError(f"color fuera de paleta: {c}")
            self.px[y][x] = c

    def rect(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.set(i, j, c)

    def hline(self, x, y, w, c): self.rect(x, y, w, 1, c)
    def vline(self, x, y, h, c): self.rect(x, y, 1, h, c)

    def stamp(self, x, y, rows, key):
        """Mapa de píxeles a mano. key: carácter -> color. '.' y ' ' = transparente."""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch not in ". ":
                    self.set(x + i, y + j, key[ch])

    def blit(self, other, x, y):
        for j in range(other.h):
            for i in range(other.w):
                if other.px[j][i] is not None:
                    self.set(x + i, y + j, other.px[j][i])

    def outline(self):
        """Contorno de color: el tono 0 de la rampa vecina. Nunca negro."""
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x] is None:
                    for a, b in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                        n = self.get(x + a, y + b)
                        if n:
                            add.append((x, y, n.rstrip("0123456789") + "0")); break
        for x, y, c in add:
            self.set(x, y, c if c in COLORS else "carbon0")

    def clean(self, ramps=None):
        """Quita píxeles huérfanos: sin ningún vecino igual en 8 direcciones."""
        old = [r[:] for r in self.px]
        for y in range(1, self.h - 1):
            for x in range(1, self.w - 1):
                c = old[y][x]
                if c is None or (ramps and c.rstrip("0123456789") not in ramps): continue
                nb = [old[y + b][x + a] for a, b in ((0, -1), (-1, 0), (1, 0), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1))]
                if c not in nb and nb[0]: self.px[y][x] = nb[0]

    def image(self):
        im = Image.new("RGBA", (self.w, self.h))
        im.putdata([(*COLORS[c], 255) if c else (0, 0, 0, 0) for r in self.px for c in r])
        return im


def upscale(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)
