"""Lámina de contacto para revisar arte."""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def sheet(cs, path, k=3, W=1500, bg=(20, 29, 51)):
    x = y = h = 0; pos = []
    for c in cs:
        if (x + c.w + 4) * k > W: x = 0; y += h + 4; h = 0
        pos.append((x, y)); x += c.w + 4; h = max(h, c.h)
    im = Image.new("RGB", (W // k, y + h + 4), bg)
    for c, p in zip(cs, pos): i = c.image(); im.paste(i, p, i)
    im.resize((im.width * k, im.height * k), 0).save(path)
