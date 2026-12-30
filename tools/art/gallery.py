"""Galería autónoma y láminas de revisión, a partir del catálogo. Uso: python tools/art/gallery.py"""
import base64, json, os
from PIL import Image, ImageDraw
from core import COLORS, ROOT, upscale
from fase1 import FONT

OUT = os.path.join(ROOT, "docs", "arte", "galerias")
HTML = """<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Galería de assets</title>
<style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0d0f1a;color:#ece6d6;font:15px/1.45 system-ui,sans-serif}
header{position:sticky;top:0;z-index:1;background:#1c2030;border-bottom:1px solid #343a4d;padding:12px 20px;display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}
h1{font-size:18px;margin:0}label{display:flex;gap:6px;align-items:center}select{background:#343a4d;color:#fff;border:1px solid #5a6278;padding:5px 8px;font:inherit}
select:focus-visible{outline:2px solid #fff}main{padding:20px;display:flex;flex-direction:column;gap:14px}article{background:#1c2030;border:1px solid #343a4d;padding:14px}
h2{font-size:16px;margin:0}code{color:#f0b04a}.m{color:#bdbcb8;margin:2px 0 10px}.r{display:flex;flex-wrap:wrap;gap:14px}figure{margin:0;max-width:100%;overflow-x:auto}figcaption{font-size:13px;color:#bdbcb8}
canvas{display:block;image-rendering:pixelated}.e{padding:1px 7px;border:1px solid}.terminado{color:#2fd07a}.borrador{color:#ffe62e}.requiere_especialista{color:#ff3352}</style>
<header><h1>Galería de assets</h1><label>Categoría <select id="c"></select></label><label>Ampliación <select id="z"><option>1<option>2<option selected>3<option>4<option>6<option>8</select></label>
<label>Fondo <select id="b"><option value="#141d33">Pizarra<option value="#0d0f1a">Oscuro<option value="#bdbcb8">Claro</select></label><span id="n"></span></header><main id="m"></main>
<script>const D=__DATA__,$=i=>document.getElementById(i);let L=[];const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('c').innerHTML='<option value="">Todas</option>'+[...new Set(D.map(a=>a.categoria))].sort().map(c=>`<option>${c}`).join('');
function draw(){L=[];$('m').textContent='';const z=+$('z').value,A=D.filter(a=>!$('c').value||a.categoria==$('c').value);$('n').textContent=A.length+' assets';
for(const a of A){const el=document.createElement('article');el.innerHTML=`<h2>${a.nombre} <span class="e ${a.estado_produccion}">${a.estado_produccion}</span></h2><div class="m"><code>${a.id}</code> · ${a.categoria} · ${a.frame.join('×')} px · ${a.prioridad} · ${a.uso_previsto}</div><div class="r"></div>`;$('m').append(el);
const im=new Image;im.onload=()=>{const[w,h]=a.frame;for(const[k,x]of Object.entries(a.animaciones)){const f=document.createElement('figure'),c=document.createElement('canvas'),n=x.ms?1:x.frames,per=n>16?12:n;
c.width=w*per;c.height=h*Math.ceil(n/per);c.style.width=c.width*z+'px';c.style.background=$('b').value;f.append(c);const t=document.createElement('figcaption');t.textContent=k.replaceAll('_',' ')+(x.ms?` · ${x.frames} × ${x.ms} ms`:n>1?` · ${n} piezas`:'');f.append(t);el.lastChild.append(f);
const g=c.getContext('2d');if(x.ms)L.push({g,im,w,h,x});else for(let i=0;i<n;i++)g.drawImage(im,i*w,x.fila*h,w,h,i%per*w,Math.floor(i/per)*h,w,h);}};im.src=a.png}}
function tick(t){for(const{g,im,w,h,x}of L){const i=calm?0:x.bucle?Math.floor(t/x.ms)%x.frames:Math.min(x.frames,Math.floor(t%(x.ms*x.frames+500)/x.ms));g.clearRect(0,0,w,h);if(i<x.frames)g.drawImage(im,i*w,x.fila*h,w,h,0,0,w,h)}requestAnimationFrame(tick)}
for(const i of'czb')$(i).onchange=draw;draw();requestAnimationFrame(tick)</script></html>"""


def sprites(a, first):
    im = Image.open(os.path.join(ROOT, a["ruta"])); w, h = a["frame"]
    for n, x in a["animaciones"].items():
        for i in range(1 if first and x["ms"] else min(x["frames"], 12)):
            yield im.crop((i * w, x["fila"] * h, (i + 1) * w, (x["fila"] + 1) * h))


def flow(items, width, bg, fn=lambda s: s):
    pos, x, y, row = [], 2, 2, 0
    for s in items:
        if x + s.width + 2 > width: x, y, row = 2, y + row + 3, 0
        pos.append((s, x, y)); x += s.width + 3; row = max(row, s.height)
    im = Image.new("RGB", (width, y + row + 2), bg)
    for s, x, y in pos: s = fn(s); im.paste(s, (x, y), s)
    return im


def solid(s):
    q = Image.new("RGBA", s.size, (255, 255, 255, 255)); q.putalpha(s.getchannel("A")); return q


def main():
    cat = json.load(open(os.path.join(ROOT, "assets", "catalog.json"), encoding="utf-8"))["assets"]
    for a in cat: a["png"] = "data:image/png;base64," + base64.b64encode(open(os.path.join(ROOT, a["ruta"]), "rb").read()).decode()
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8", newline="\n") as f: f.write(HTML.replace("__DATA__", json.dumps(cat, ensure_ascii=False)))
    groups = {}
    for a in cat: groups.setdefault(a["categoria"].split("/")[0], []).append(a)
    for g, A in groups.items():
        it = [s for a in A for s in sprites(a, True)]; W = 330
        parts = [("Pizarra", upscale(flow(it, W, COLORS["slate0"]), 3)), ("Claro", upscale(flow(it, W, COLORS["steel4"]), 3)), ("Siluetas", upscale(flow(it, W, COLORS["carbon0"], solid), 3)),
                 ("Grises", upscale(flow(it, W, COLORS["slate0"]).convert("L").convert("RGB"), 3)), ("Tamaño real", flow(it, W, COLORS["slate0"]))]
        im = Image.new("RGB", (W * 3 * 2 + 30, max(parts[0][1].height, parts[1][1].height) + max(parts[2][1].height, parts[3][1].height) + parts[4][1].height + 100), COLORS["carbon0"]); d = ImageDraw.Draw(im); y = 0
        for k in (0, 2, 4):
            for j, (n, p) in enumerate(parts[k:k + 2]): d.text((10 + j * (W * 3 + 10), y + 4), n, fill=COLORS["paint3"], font=FONT(18)); im.paste(p, (10 + j * (W * 3 + 10), y + 28))
            y += max(p.height for _, p in parts[k:k + 2]) + 32
        im.save(os.path.join(OUT, f"fase2_{g}.png"))
    L = ["# Catálogo", "", "> Generado por `tools/art/gallery.py` desde `assets/catalog.json`.", "", "| id | Nombre | Categoría | Prio. | Origen | Frame | Animaciones o estados | Estado |", "|---|---|---|---|---|---|---|---|"]
    for a in cat: L.append(f"| `{a['id']}` | {a['nombre']} | {a['categoria']} | {a['prioridad']} | {a['origen']} | {a['frame'][0]}×{a['frame'][1]} | " + (", ".join(f"{n} ({x['frames']})" for n, x in a["animaciones"].items()) if len(a["animaciones"]) < 9 else f"{len(a['animaciones'])} filas de {next(iter(a['animaciones'].values()))['frames']}") + f" | {a['estado_produccion']} |")
    with open(os.path.join(ROOT, "docs", "arte", "CATALOGO.md"), "w", encoding="utf-8", newline="\n") as f: f.write("\n".join(L) + "\n")
    print(", ".join(f"{g}: {len(A)}" for g, A in groups.items()))


if __name__ == "__main__": main()
