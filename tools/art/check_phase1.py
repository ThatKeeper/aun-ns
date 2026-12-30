"""Comprobaciones de la Fase 1: paleta, contraste, daltonismo y repetibilidad. Sale con código 1 si falla."""
import hashlib, os, sys, itertools
from core import COLORS, PALETTE
import fase1

fails = []
def lin(v): v /= 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
def oklab(rgb, m=None):
    r, g, b = map(lin, rgb)
    if m: r, g, b = (max(0, a[0] * r + a[1] * g + a[2] * b) for a in m)
    l, mm, s = (max(0, x) ** (1 / 3) for x in (.4122 * r + .5363 * g + .0515 * b, .2119 * r + .6807 * g + .1074 * b, .0883 * r + .2817 * g + .6300 * b))
    return (.2105 * l + .7936 * mm - .0041 * s, 1.978 * l - 2.4286 * mm + .4506 * s, .0259 * l + .7828 * mm - .8087 * s)
def dist(a, b, m=None): return 100 * sum((p - q) ** 2 for p, q in zip(oklab(a, m), oklab(b, m))) ** .5
def lum(c): return sum(w * lin(v) for w, v in zip((.2126, .7152, .0722), c))
def contrast(a, b): a, b = sorted((lum(a), lum(b)), reverse=True); return (a + .05) / (b + .05)

names = [f"{n}{i}" for n, r in PALETTE["rampas"].items() for i in range(len(r["tonos"]))]
print("colores:", len(names), "| distintos:", len({COLORS[n] for n in names}))
if not 48 <= len(names) <= 64: fails.append("tamaño de paleta")
for n, r in PALETTE["rampas"].items():
    L = [oklab(COLORS[f"{n}{i}"])[0] for i in range(len(r["tonos"]))]
    if L != sorted(L): fails.append(f"rampa {n} no crece en luz")
    if len(L) > 1 and min(b - a for a, b in zip(L, L[1:])) < .05: fails.append(f"rampa {n}: tonos demasiado juntos")
close = sorted((dist(COLORS[a], COLORS[b]), a, b) for a, b in itertools.combinations(names, 2))[:6]
print("parejas más próximas:", [(round(d, 1), a, b) for d, a, b in close])
for bg in ("carbon0", "carbon1", "carbon2"):
    k = contrast(COLORS["select"], COLORS[bg]); print(f"texto select sobre {bg}: {k:.1f}:1")
    if k < 4.5: fails.append(f"contraste {bg}")
SIM = {"normal": None,
       "deuteranopia": ((.367, .861, -.228), (.280, .673, .047), (-.012, .043, .969)),
       "protanopia": ((.152, 1.053, -.205), (.115, .786, .099), (-.004, -.048, 1.052))}
for s, m in SIM.items():
    d, a, b = min((dist(COLORS[a], COLORS[b], m), a, b) for a, b in itertools.combinations(("energy1", "ok", "warn", "danger", "select"), 2))
    print(f"reservados, {s}: mínimo {d:.1f} ({a}/{b})")
    if d < 8: fails.append(f"reservados se confunden: {s}")
reserved = [n for n, r in PALETTE["rampas"].items() if r["uso"].startswith("RESERVADO")]
for x in reserved:
    d, a, b = min((dist(COLORS[a], COLORS[b]), a, b) for a in names if a.rstrip("0123456789") == x for b in names if b.rstrip("0123456789") not in reserved)
    print(f"  {a}: decorativo más parecido {b} ({d:.1f})")

def digest():
    fase1.main(); h = {}
    for f in sorted(os.listdir(fase1.OUT)):
        if f.startswith("fase1_"): h[f] = hashlib.sha256(open(os.path.join(fase1.OUT, f), "rb").read()).hexdigest()
    return h
a, b = digest(), digest(); same = a == b; print("regeneración idéntica:", same)
if not same: fails.append("no es determinista")
used = {c for r in fase1.scene().px for c in r}
m = fase1.drill_machine(); print("colores del taladro:", len({c for r in m.px for c in r if c}), "| de la escena:", len(used))
print("FALLOS:" if fails else "SIN FALLOS", *fails, sep="\n  " if fails else "")
sys.exit(bool(fails))
