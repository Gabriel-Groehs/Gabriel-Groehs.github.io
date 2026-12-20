"""Empacota three.js r160 + GLTFLoader + MeshoptDecoder + RoomEnvironment num script clássico.

Saída: assets/corrida/three-r160.js, que expõe window.THREE (com THREE.GLTFLoader,
THREE.MeshoptDecoder e THREE.RoomEnvironment). Script clássico para a página abrir também por file://.
Fontes em vendor/ (baixadas de cdn.jsdelivr.net/npm/three@0.160.0, licença MIT em vendor/LICENSE).
Uso: python scripts/manezinho_corrida/build_three.py
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
VENDOR = HERE / "vendor"
OUT = HERE.parents[1] / "assets" / "corrida" / "three-r160.js"


def names(block):
    out = []
    for part in block.split(","):
        part = part.strip()
        if not part:
            continue
        if " as " in part:
            a, b = [x.strip() for x in part.split(" as ")]
            out.append((a, b))
        else:
            out.append((part, part))
    return out


def core():
    src = (VENDOR / "three.module.min.js").read_text(encoding="utf8")
    m = re.search(r"export\{([^}]*)\};?\s*$", src)
    assert m, "export final não encontrado"
    body = src[: m.start()]
    obj = ",".join(f"{b}:{a}" for a, b in names(m.group(1)))
    return "(function(){\n" + body + "\nwindow.THREE=Object.assign({}, {" + obj + "});\n})();\n"


def addon(file, exports):
    src = (VENDOR / file).read_text(encoding="utf8")

    def imp(m):
        what, where = m.group(1), m.group(2)
        pairs = names(what)
        decl = ",".join(a if a == b else f"{a}:{b}" for a, b in pairs)
        return "const {" + decl + "}=THREE;"

    src = re.sub(r"import\s*\{([^}]*)\}\s*from\s*'([^']+)';", imp, src)
    src = re.sub(r"^export\s*\{[^}]*\};?\s*$", "", src, flags=re.M)
    src = re.sub(r"^export\s+(function|class|const)\s", r"\1 ", src, flags=re.M)
    tail = "".join(f"THREE.{n}={n};" for n in exports)
    return "(function(){\n" + src + "\n" + tail + "\n})();\n"


def main():
    head = ("/* three.js r160 (MIT, Copyright 2010-2023 Three.js Authors) + GLTFLoader, BufferGeometryUtils,\n"
            " * MeshoptDecoder (MIT, Arseny Kapoulkine) e RoomEnvironment. Gerado por\n"
            " * scripts/manezinho_corrida/build_three.py para a Corrida da Ilha do Manezinho TA. */\n")
    parts = [
        core(),
        addon("BufferGeometryUtils.js", ["toTrianglesDrawMode", "mergeGeometries", "mergeVertices"]),
        # GLTFLoader importa toTrianglesDrawMode de BufferGeometryUtils: o import vira leitura de THREE.
        addon("GLTFLoader.js", ["GLTFLoader"]),
        addon("meshopt_decoder.module.js", ["MeshoptDecoder"]),
        addon("RoomEnvironment.js", ["RoomEnvironment"]),
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(head + "".join(parts), encoding="utf8", newline="\n")
    print("ok", OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
