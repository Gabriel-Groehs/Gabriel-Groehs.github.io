"""Centro 2.0 do Manezinho TA: ruas e costa reais do Centro de Florianópolis em escala 1:1.

Uso: python scripts/manezinho/osm_centro_v2.py [--cache PASTA]
Gera assets/manezinho/centro-v2.js (window.MTAV2Data). © OpenStreetMap contributors (ODbL).
A região fica a leste da ilha do jogo, em x >= X0, e só é ligada com manezinhogta.html?v2.
"""
import json
import math
import os
import sys
import time
import urllib.parse
import urllib.request

from shapely.geometry import LineString, Point, box
from shapely.ops import linemerge, polygonize, unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets", "manezinho", "centro-v2.js")
CACHE = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else os.path.join(os.path.dirname(__file__), ".osm-cache")

# recorte: Estreito (cabeceiras), Centro, Beira-Mar Norte até a Agronômica
S, W, N, E = -27.6025, -48.5745, -27.5775, -48.5295
LAT0, LON0 = (S + N) / 2, (W + E) / 2
KX = math.cos(math.radians(LAT0)) * 111320.0
KZ = 110574.0
X0 = 1500.0          # borda oeste da região no mundo do jogo
WIDTH = (E - W) * KX
HEIGHT = (N - S) * KZ
ZC = -70.0           # centro da região em z


def proj(lon, lat):
    x = X0 + (lon - W) * KX
    z = ZC + (LAT0 - lat) * KZ
    return round(x, 1), round(z, 1)


def overpass(query, tag):
    os.makedirs(CACHE, exist_ok=True)
    key = os.path.join(CACHE, "centro-v2-%s-%.4f_%.4f_%.4f_%.4f.json" % (tag, S, W, N, E))
    if os.path.exists(key):
        with open(key, encoding="utf-8") as fh:
            return json.load(fh)
    for attempt, url in enumerate(["https://overpass-api.de/api/interpreter",
                                   "https://overpass.kumi.systems/api/interpreter",
                                   "https://overpass-api.de/api/interpreter"]):
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode({"data": query}).encode(),
                                         headers={"User-Agent": "manezinho-ta-map-builder/1.0"})
            data = json.load(urllib.request.urlopen(req, timeout=120))
            with open(key, "w", encoding="utf-8") as fh:
                json.dump(data, fh)
            return data
        except Exception as error:  # noqa: BLE001
            print("overpass retry", attempt, error)
            time.sleep(4)
    raise SystemExit("Overpass indisponível")


ROAD = {
    "motorway": "v2-via", "trunk": "v2-via", "primary": "v2-av", "secondary": "v2-av",
    "tertiary": "v2-rua", "motorway_link": "v2-alca", "trunk_link": "v2-alca",
    "primary_link": "v2-alca", "secondary_link": "v2-alca", "tertiary_link": "v2-alca",
    "residential": "v2-local", "unclassified": "v2-local", "living_street": "v2-local",
}
ORLA = ("Avenida Jornalista Rubens de Arruda Ramos", "Avenida Governador Irineu Bornhausen")


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    ax, az = pts[0]
    bx, bz = pts[-1]
    dx, dz = bx - ax, bz - az
    ln = math.hypot(dx, dz) or 1e-9
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        d = abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / ln
        if d > best:
            best, idx = d, i
    if best <= eps:
        return [pts[0], pts[-1]]
    return rdp(pts[: idx + 1], eps)[:-1] + rdp(pts[idx:], eps)


def build():
    bb = "(%f,%f,%f,%f)" % (S - .004, W - .004, N + .004, E + .004)
    roads = overpass("[out:json][timeout:90];way[highway~\"^(%s)$\"]%s;out tags geom;" % ("|".join(ROAD), bb), "ruas")
    coast = overpass("[out:json][timeout:90];way[natural=coastline]%s;out geom;" % bb, "costa")

    frame = box(proj(W, S)[0], proj(W, N)[1], proj(E, S)[0], proj(E, S)[1])

    # --- costa: linhas da costa + borda do recorte, faces classificadas pelo lado esquerdo (terra)
    lines = [LineString([proj(p["lon"], p["lat"]) for p in w["geometry"]]) for w in coast["elements"] if len(w.get("geometry", [])) > 1]
    merged = linemerge(lines)
    clipped = merged.intersection(frame)
    faces = list(polygonize(unary_union([clipped, frame.exterior])))
    land_probe, sea_probe = [], []
    for ln in (clipped.geoms if hasattr(clipped, "geoms") else [clipped]):
        cs = list(ln.coords)
        for i in range(0, len(cs) - 1, 3):
            (ax, az), (bx, bz) = cs[i], cs[i + 1]
            L = math.hypot(bx - ax, bz - az)
            if L < 2:
                continue
            mx, mz = (ax + bx) / 2, (az + bz) / 2
            # OSM: terra à esquerda do sentido da linha; com z = -norte a esquerda é (dz, -dx)
            nx, nz = (bz - az) / L, -(bx - ax) / L
            land_probe.append(Point(mx + nx * 1.0, mz + nz * 1.0))
            sea_probe.append(Point(mx - nx * 1.0, mz - nz * 1.0))
    land = []
    for f in faces:
        lv = sum(1 for p in land_probe if f.buffer(1e-6).contains(p))
        sv = sum(1 for p in sea_probe if f.buffer(1e-6).contains(p))
        if lv > sv and f.area > 4000:
            land.append(f)
    land_union = unary_union(land)
    polys = []
    for f in (land_union.geoms if hasattr(land_union, "geoms") else [land_union]):
        g = f.simplify(4.0)
        pts = [[round(x, 1), round(z, 1)] for x, z in list(g.exterior.coords)[:-1]]
        polys.append(pts)
    print("terra:", len(polys), "polígonos,", sum(len(p) for p in polys), "pontos, área km²", round(land_union.area / 1e6, 2))

    # --- ruas: grafo com nós compartilhados; cadeias entre cruzamentos simplificadas
    use = {}
    deg = {}
    ways = []
    for w in roads["elements"]:
        tags = w.get("tags", {})
        hw = tags.get("highway")
        if hw not in ROAD or tags.get("area") == "yes" or tags.get("access") in ("private", "no"):
            continue
        geo = w.get("geometry") or []
        ids = w.get("nodes") or []
        if len(geo) < 2:
            continue
        pts = [proj(p["lon"], p["lat"]) for p in geo]
        keys = [(round(p["lon"], 7), round(p["lat"], 7)) for p in geo]
        style = ROAD[hw]
        name = tags.get("name", "")
        if name in ORLA:
            style = "v2-orla"
        bridge = tags.get("bridge") in ("yes", "viaduct") and tags.get("layer", "1") not in ("0",)
        ways.append((w["id"], keys, pts, style, name, bridge, tags.get("oneway") == "yes", tags.get("lanes")))
        for i, k in enumerate(keys):
            deg[k] = deg.get(k, 0) + (1 if i in (0, len(keys) - 1) else 2)
    nodes = {}
    edges = []
    nid = [0]

    def node_of(key, p):
        if key not in nodes:
            nodes[key] = ["v2:%d" % nid[0], p[0], p[1]]
            nid[0] += 1
        return nodes[key][0]

    inside = frame.buffer(-40)
    bridges = []
    for wid, keys, pts, style, name, bridge, oneway, lanes in ways:
        # corta em cruzamentos (grau != 2)
        cut = [0] + [i for i in range(1, len(keys) - 1) if deg.get(keys[i], 0) != 2] + [len(keys) - 1]
        for a, b in zip(cut, cut[1:]):
            seg = pts[a:b + 1]
            seg_keys = keys[a:b + 1]
            if not LineString(seg).intersects(inside):
                continue
            simp = rdp(seg, 1.8)
            # reamostra longas retas para curvas suaves e prédios nas duas pontas
            idx = [seg.index(p) for p in simp]
            chain = [seg_keys[i] for i in idx]
            cpts = [seg[i] for i in idx]
            total = sum(math.hypot(cpts[i + 1][0] - cpts[i][0], cpts[i + 1][1] - cpts[i][1]) for i in range(len(cpts) - 1))
            if total < 4:
                continue
            # ponte de verdade só quando a maior parte do trecho passa sobre a água
            if bridge:
                line = LineString(cpts)
                bridge = total > 150 and line.difference(land_union).length > .3 * total
            ids = [node_of(k, p) for k, p in zip(chain, cpts)]
            for i in range(len(ids) - 1):
                if ids[i] == ids[i + 1]:
                    continue
                edges.append([ids[i], ids[i + 1], style, name, 1 if bridge else 0])
            if bridge:
                bridges.append({"name": name, "path": [list(p) for p in cpts]})
    # remove arestas duplicadas
    seen, uniq = set(), []
    for e in edges:
        k = tuple(sorted(e[:2]))
        if k in seen:
            continue
        seen.add(k)
        uniq.append(e)
    edges = uniq
    # remove componentes pequenos (pedaços soltos na borda)
    adj = {}
    for a, b, *_ in edges:
        adj.setdefault(a, set()).add(b)
        adj.setdefault(b, set()).add(a)
    comp, best = {}, None
    for start in adj:
        if start in comp:
            continue
        stack, members = [start], []
        comp[start] = start
        while stack:
            u = stack.pop()
            members.append(u)
            for v in adj[u]:
                if v not in comp:
                    comp[v] = start
                    stack.append(v)
        if best is None or len(members) > best[1]:
            best = (start, len(members))
    edges = [e for e in edges if comp[e[0]] == best[0]]
    used = {e[0] for e in edges} | {e[1] for e in edges}
    node_list = [v for v in nodes.values() if v[0] in used]
    # lado das construções na orla: só o lado de terra
    land_buf = land_union.buffer(-6)
    pos = {v[0]: (v[1], v[2]) for v in node_list}
    sides = {}
    for i, (a, b, style, name, br) in enumerate(edges):
        (ax, az), (bx, bz) = pos[a], pos[b]
        L = math.hypot(bx - ax, bz - az) or 1
        px, pz = -(bz - az) / L, (bx - ax) / L
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        ok = [s for s in (-1, 1) if land_buf.contains(Point(mx + px * s * 28, mz + pz * s * 28))]
        if style == "v2-orla" or len(ok) < 2:
            sides[i] = ok
    names = sorted({e[3] for e in edges if e[3]})
    name_idx = {n: i + 1 for i, n in enumerate(names)}
    data = {
        "x0": X0, "x1": round(X0 + WIDTH, 1), "z0": round(ZC - HEIGHT / 2, 1), "z1": round(ZC + HEIGHT / 2, 1),
        "frame": {"lon": W, "lat": LAT0, "kx": KX, "kz": KZ, "x0": X0, "zc": ZC},
        "land": polys,
        "names": [""] + names,
        "nodes": node_list,
        "edges": [[a, b, st, name_idx.get(n, 0), br, sides.get(i)] for i, (a, b, st, n, br) in enumerate(edges)],
        "bridges": bridges,
    }
    total_len = sum(math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]) for a, b, *_ in edges)
    print("ruas:", len(node_list), "nós,", len(edges), "arestas,", round(total_len / 1000, 1), "km; pontes", [b["name"] for b in bridges])
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Centro 2.0: ruas e costa reais do Centro de Florianópolis, escala 1:1.\n"
                 "   © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright\n"
                 "   Gerado por scripts/manezinho/osm_centro_v2.py. */\n")
        fh.write("window.MTAV2Data=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("ok", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    build()
