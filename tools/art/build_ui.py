"""Corta ventana, ranura y botón del pack en estados sueltos y los incrusta para la interfaz."""
import base64, io, os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), "..", ".."); out = []
for name, rel, h, st in (("win", "panels/ui_window", 24, ["", "h"]), ("slot", "panels/ui_slot", 20, ["", "h", "s", "x"]), ("btn", "buttons/ui_button", 16, ["", "h", "d", "x", "f"])):
    im = Image.open(os.path.join(R, "assets/ui", rel + ".png")).convert("RGBA"); fh = h or im.height // len(st)
    for i, s in enumerate(st):
        b = io.BytesIO(); im.crop((0, i * fh, im.width, (i + 1) * fh)).save(b, "PNG"); out.append(f"  {name}{s and '_' + s}: 'data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}'")
open(os.path.join(R, "src/data/ui.gen.js"), "w").write("// Generado por tools/art/build_ui.py a partir de assets/ui\nexport const UI_PNG = {\n" + ",\n".join(out) + "\n};\n")
