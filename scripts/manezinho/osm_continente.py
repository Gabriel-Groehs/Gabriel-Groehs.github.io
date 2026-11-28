"""Gera assets/manezinho/continente-bairros.js a partir do OpenStreetMap (ODbL).

Uso: python scripts/manezinho/osm_continente.py [--cache pasta]

Para cada bairro do Continente e de São José, baixa as vias nomeadas da Overpass API,
simplifica cada rua, encaixa o bairro num retângulo livre do mapa do jogo (escala
uniforme, norte para -z), descarta trechos sobre marcos existentes e liga as ruas
entre si e aos nós da rede atual. © OpenStreetMap contributors.
"""
import json, math, os, sys, time, urllib.request, urllib.parse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets", "manezinho", "continente-bairros.js")
CACHE = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else os.path.join(os.path.dirname(__file__), ".osm-cache")

# bairro: caixa real (lon0, lat0, lon1, lat1), retângulo no jogo (x0, z0, x1, z1), nós de conexão
BAIRROS = [
    ("barreiros", "Barreiros", "São José", (-48.6230, -27.5850, -48.6000, -27.5650), (-985, -318, -778, -224), ["koesa0", "ledio0", "adhemar0"]),
    ("jdatlantico", "Jardim Atlântico", "Florianópolis", (-48.5985, -27.5905, -48.5830, -27.5780), (-650, -335, -562, -205), ["c5"]),
    ("balneario", "Balneário", "Florianópolis", (-48.5880, -27.5960, -48.5700, -27.5820), (-555, -330, -478, -212), ["c1"]),
    ("coqueiros", "Coqueiros", "Florianópolis", (-48.5850, -27.6120, -48.5640, -27.5970), (-632, 338, -522, 468), ["c8", "c4", "ce1"]),
    ("itaguacu", "Itaguaçu · Abraão · Bom Abrigo", "Florianópolis", (-48.6000, -27.6260, -48.5760, -27.6050), (-650, 788, -530, 858), ["ce3"]),
    ("praiacomprida", "Praia Comprida", "São José", (-48.6290, -27.6100, -48.6120, -27.5980), (-872, 268, -756, 470), ["adhemar6", "ledio5", "ivo4"]),
    ("pontadebaixo", "Ponta de Baixo", "São José", (-48.6350, -27.6250, -48.6200, -27.6100), (-925, 492, -768, 700), ["ledio6", "hist1", "hist3"]),
]
# marcos do jogo que as ruas novas não podem atravessar (x, z, raio)
LANDMARKS = [(-520, 990, 95), (-560, 705, 92), (-560, 502, 55), (-541, 570, 30), (-579, 303, 30), (-481, 620, 30), (-503, 706, 45), (-442, 700, 40),
             (-525, 880, 40), (-499, 880, 30), (-490, 990, 40), (-916, 566, 25), (-966, 662, 25), (-933, 712, 25),
             (-938, 323, 28), (-840, 205, 25), (-880, 180, 25), (-877, 703, 25), (-848, 774, 25), (-814, 773, 25),
             (-806, 725, 25), (-545, -153, 28), (-706, 76, 28), (-812, 20, 25), (-540, 127, 28), (-625, 127, 25),
             (-622, -33, 25), (-579, 303, 25), (-460, 58, 25), (-503, -67, 25)]
# nós existentes (para evitar sobreposição com as ruas atuais)
EXISTING = {"c_hl": (-440, 0), "c2": (-520, 0), "c_cs": (-450, 170), "c3": (-520, 170), "c1": (-520, -160), "c4": (-520, 320),
            "c5": (-640, -160), "c6": (-640, 0), "c7": (-640, 170), "c8": (-640, 320), "c_pi": (-480, 201), "ce1": (-500, 400),
            "ce2": (-492, 560), "ce3": (-482, 760), "ce4": (-464, 930), "ledio0": (-813, -192), "ledio1": (-828, -122),
            "ledio2": (-858, 17), "ledio3": (-877, 109), "ledio4": (-899, 236), "ledio5": (-927, 383), "ledio6": (-945, 454),
            "adhemar0": (-771, -208), "adhemar1": (-786, -140), "adhemar2": (-803, -60), "adhemar3": (-841, 117),
            "adhemar4": (-856, 189), "adhemar5": (-866, 242), "adhemar6": (-884, 338), "koesa0": (-832, -283),
            "koesa1": (-839, -251), "koesa2": (-850, -200), "koesa3": (-876, -80), "koesa4": (-900, 28), "ivo0": (-671, 209),
            "ivo1": (-708, 216), "ivo2": (-748, 200), "ivo3": (-773, 189), "ivo4": (-785, 183), "santos0": (-666, 7),
            "santos1": (-691, 37), "santos2": (-738, 106), "santos3": (-782, 132), "hist0": (-946, 511), "hist1": (-956, 596),
            "hist2": (-942, 674), "hist3": (-904, 738), "hist4": (-858, 749), "hist5": (-784, 749), "hist6": (-767, 790)}
EXISTING_EDGES = [("ledio0", "ledio1"), ("ledio1", "ledio2"), ("ledio2", "ledio3"), ("ledio3", "ledio4"), ("ledio4", "ledio5"), ("ledio5", "ledio6"),
                  ("adhemar0", "adhemar1"), ("adhemar1", "adhemar2"), ("adhemar2", "adhemar3"), ("adhemar3", "adhemar4"), ("adhemar4", "adhemar5"), ("adhemar5", "adhemar6"),
                  ("koesa0", "koesa1"), ("koesa1", "koesa2"), ("koesa2", "koesa3"), ("koesa3", "koesa4"), ("ivo0", "ivo1"), ("ivo1", "ivo2"), ("ivo2", "ivo3"), ("ivo3", "ivo4"),
                  ("santos0", "santos1"), ("santos1", "santos2"), ("santos2", "santos3"), ("hist0", "hist1"), ("hist1", "hist2"), ("hist2", "hist3"), ("hist3", "hist4"),
                  ("hist4", "hist5"), ("hist5", "hist6"), ("c1", "c5"), ("c5", "c6"), ("c6", "c7"), ("c7", "c8"), ("c1", "c2"), ("c2", "c3"), ("c3", "c4"), ("c4", "c8"),
                  ("ce1", "ce2"), ("ce2", "ce3"), ("ce3", "ce4"), ("c4", "ce1")]
MAIN = {"primary", "secondary", "trunk"}
SCALE = .30
KEEP = "primary|secondary|tertiary|residential|unclassified|living_street|trunk"


def overpass(bbox):
    lon0, lat0, lon1, lat1 = bbox
    os.makedirs(CACHE, exist_ok=True)
    key = os.path.join(CACHE, "%.4f_%.4f_%.4f_%.4f.json" % bbox)
    if os.path.exists(key):
        return json.load(open(key, encoding="utf-8"))
    q = '[out:json][timeout:60];way["highway"~"^(%s)$"]["name"](%f,%f,%f,%f);out geom;' % (KEEP, lat0, lon0, lat1, lon1)
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", data=urllib.parse.urlencode({"data": q}).encode(),
                                 headers={"User-Agent": "manezinho-ta-map-builder/1.0"})
    for attempt in range(4):
        try:
            data = json.load(urllib.request.urlopen(req, timeout=90))
            json.dump(data, open(key, "w", encoding="utf-8"))
            time.sleep(1.5)
            return data
        except Exception as e:
            print("overpass retry", attempt, e)
            time.sleep(6 * (attempt + 1))
    raise SystemExit("Overpass indisponível")


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    (ax, az), (bx, bz) = pts[0], pts[-1]
    dx, dz = bx - ax, bz - az
    L = math.hypot(dx, dz) or 1e-9
    best, bi = -1, 0
    for i in range(1, len(pts) - 1):
        px, pz = pts[i]
        d = abs((px - ax) * dz - (pz - az) * dx) / L
        if d > best:
            best, bi = d, i
    if best > eps:
        return rdp(pts[:bi + 1], eps)[:-1] + rdp(pts[bi:], eps)
    return [pts[0], pts[-1]]


def seg_dist(px, pz, ax, az, bx, bz):
    vx, vz = bx - ax, bz - az
    l2 = vx * vx + vz * vz or 1e-9
    u = max(0, min(1, ((px - ax) * vx + (pz - az) * vz) / l2))
    return math.hypot(ax + vx * u - px, az + vz * u - pz)


def near_existing(x, z, r):
    for a, b in EXISTING_EDGES:
        (ax, az), (bx, bz) = EXISTING[a], EXISTING[b]
        if seg_dist(x, z, ax, az, bx, bz) < r:
            return True
    return False


def blocked(x, z):
    return any(math.hypot(x - lx, z - lz) < r for lx, lz, r in LANDMARKS)


def build():
    streets, connections, labels, zones = [], [], [], []
    for key, name, city, bbox, rect, links in BAIRROS:
        data = overpass(bbox)
        lat_c = (bbox[1] + bbox[3]) / 2
        mx = 111320 * math.cos(math.radians(lat_c))
        ways = []
        for el in data.get("elements", []):
            g = el.get("geometry") or []
            if len(g) < 2:
                continue
            raw = [((p["lon"] - bbox[0]) * mx, (bbox[3] - p["lat"]) * 110540) for p in g]  # metros, z para o sul
            pts = [raw[0]]
            for (ax, az), (bx, bz) in zip(raw, raw[1:]):
                n = max(1, int(math.hypot(bx - ax, bz - az) / 12))
                pts += [(ax + (bx - ax) * k / n, az + (bz - az) * k / n) for k in range(1, n + 1)]
            length = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))
            hw = el["tags"].get("highway", "")
            ways.append({"name": el["tags"]["name"], "pts": pts, "len": length, "main": hw in MAIN or hw == "tertiary" and length > 600})
        # todos os trechos que cruzam o recorte (definido abaixo), maiores primeiro
        chosen = ways
        if not chosen:
            print("sem vias:", name)
            continue
        # escala fixa (quadras de ~30 m no jogo): recorta o miolo do bairro que cabe no setor
        W = (bbox[2] - bbox[0]) * mx
        H = (bbox[3] - bbox[1]) * 110540
        x0, z0, x1, z1 = rect
        scale = SCALE
        cw, ch = (x1 - x0) / scale, (z1 - z0) / scale
        crop = (W / 2 - cw / 2, H / 2 - ch / 2, W / 2 + cw / 2, H / 2 + ch / 2)
        ox = x0 - crop[0] * scale
        oz = z0 - crop[1] * scale
        inside = lambda x, z: crop[0] <= x <= crop[2] and crop[1] <= z <= crop[3]
        for w in chosen:
            w["in"] = sum(math.hypot(w["pts"][i + 1][0] - w["pts"][i][0], w["pts"][i + 1][1] - w["pts"][i][1])
                          for i in range(len(w["pts"]) - 1) if inside(*w["pts"][i]) and inside(*w["pts"][i + 1]))
        chosen = sorted([w for w in chosen if w["in"] > 60], key=lambda w: (-w["main"], -w["in"]))[:26]
        made = []
        for si, w in enumerate(chosen):
            pts = [p for p in w["pts"] if inside(*p)]
            if len(pts) < 2:
                continue
            pts = rdp(pts, 6)
            # reamostra para segmentos de até ~70 m reais
            dense = []
            for i in range(len(pts) - 1):
                (ax, az), (bx, bz) = pts[i], pts[i + 1]
                n = max(1, int(math.hypot(bx - ax, bz - az) / 70))
                for k in range(n):
                    dense.append((ax + (bx - ax) * k / n, az + (bz - az) * k / n))
            dense.append(pts[-1])
            game = [(round(ox + x * scale, 1), round(oz + z * scale, 1)) if inside(x, z) else (1e6, 1e6) for x, z in dense]
            # corta trechos sobre marcos ou sobre ruas existentes
            run, runs = [], []
            for p in game:
                if p[0] > 1e5 or blocked(*p) or near_existing(p[0], p[1], 11):
                    if len(run) >= 2:
                        runs.append(run)
                    run = []
                else:
                    if not run or math.hypot(p[0] - run[-1][0], p[1] - run[-1][1]) > 5.5:
                        run.append(p)
            if len(run) >= 2:
                runs.append(run)
            for ri, r in enumerate(runs):
                length = sum(math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) for i in range(len(r) - 1))
                if length < 22:
                    continue
                sid = "%s%d%s" % (key, si, chr(97 + ri) if ri else "")
                made.append({"id": sid, "name": w["name"], "style": "sj-main" if w["main"] else "sj-local", "samples": r})
        # cruzamentos: liga pontas a pontos próximos de outras ruas do bairro
        for s in made:
            for end in (0, len(s["samples"]) - 1):
                ex, ez = s["samples"][end]
                best = None
                for t in made:
                    if t is s:
                        continue
                    for j, (x, z) in enumerate(t["samples"]):
                        d = math.hypot(x - ex, z - ez)
                        if d < 26 and (best is None or d < best[0]):
                            best = (d, t["id"] + ":" + str(j))
                if best and best[0] > .5:
                    connections.append([s["id"] + ":" + str(end), best[1]])
        # ligação com a rede existente
        for node in links:
            nx, nz = EXISTING[node]
            best = None
            for s in made:
                for j, (x, z) in enumerate(s["samples"]):
                    d = math.hypot(x - nx, z - nz)
                    if best is None or d < best[0]:
                        best = (d, s["id"] + ":" + str(j))
            if best and best[0] < 170:
                connections.append([node, best[1]])
        streets.extend(made)
        cx = sum(p[0] for s in made for p in s["samples"]) / max(1, sum(len(s["samples"]) for s in made))
        cz = sum(p[1] for s in made for p in s["samples"]) / max(1, sum(len(s["samples"]) for s in made))
        labels.append([name, round(cx), round(cz)])
        zones.append({"name": name + (" · São José" if city == "São José" else ""), "rect": list(rect)})
        print("%-34s %2d ruas  escala %.3f" % (name, len(made), scale))
    head = ("/* Bairros do Continente e de São José gerados por scripts/manezinho/osm_continente.py.\n"
            "   Vias: © OpenStreetMap contributors (ODbL) — https://www.openstreetmap.org/copyright\n"
            "   Cada bairro é encaixado num setor livre do mapa com escala uniforme própria. */\n")
    body = "window.MTAMainlandExtra = " + json.dumps({"streets": streets, "connections": connections, "labels": labels, "zones": zones},
                                                     ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(OUT, "w", encoding="utf-8", newline="\n").write(head + body)
    print("ok:", OUT, len(streets), "ruas,", len(connections), "ligações")


if __name__ == "__main__":
    build()
