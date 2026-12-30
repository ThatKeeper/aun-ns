"""Genera toda la biblioteca. Uso: python tools/art/build.py [carpeta_destino]"""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import registry

MODULES = ("slate", "iron", "machines", "logistics", "player", "fx", "ui")


def load():
    if not registry.ASSETS:
        for m in MODULES: importlib.import_module("generators." + m).register()
    return registry.ASSETS


if __name__ == "__main__":
    load(); registry.export(sys.argv[1] if len(sys.argv) > 1 else registry.ROOT)
    print(len(registry.ASSETS), "assets exportados")
