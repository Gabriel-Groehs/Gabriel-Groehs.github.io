"""Prepara os marcos com modelo próprio e os endereços da ilha real (?ilha).

Uso: python scripts/manezinho/ilha/marcos.py     (depois de gerar_ladrilhos.py)

Lê os ladrilhos prontos e a camada 'comercio' do OSM e escreve assets/manezinho/ilha/marcos.js:
  poligonos   contornos e tampas trianguladas do shopping, do mercado, da catedral e do trapiche
  lugares     [nome, categoria, x, z, nx, nz, largura, altura]: a fachada real de cada endereço, virada para a rua
"""
import base64
import gzip
import json
import math
import re
import sys

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from baixar_fontes import ler_osm, xz
from gerar_ladrilhos import LADO, OUT, UNID, poligonos

CATEGORIAS = ['banco', 'policia', 'bombeiros', 'hospital', 'farmacia', 'mercado', 'loja', 'restaurante', 'bar', 'cafe', 'posto', 'hotel', 'escola', 'shopping', 'publico', 'cultura', 'escritorio', 'academia']
AMENITY = {'bank': 'banco', 'police': 'policia', 'fire_station': 'bombeiros', 'hospital': 'hospital', 'clinic': 'hospital', 'doctors': 'hospital', 'dentist': 'hospital', 'pharmacy': 'farmacia',
           'restaurant': 'restaurante', 'fast_food': 'restaurante', 'bar': 'bar', 'pub': 'bar', 'nightclub': 'bar', 'cafe': 'cafe', 'ice_cream': 'cafe', 'fuel': 'posto', 'school': 'escola', 'college': 'escola',
           'university': 'escola', 'cinema': 'cultura', 'theatre': 'cultura', 'library': 'cultura', 'marketplace': 'mercado', 'townhall': 'publico', 'courthouse': 'publico', 'post_office': 'publico',
           'bus_station': 'publico', 'ferry_terminal': 'publico', 'veterinary': 'loja', 'casino': 'bar'}


def categoria(t):
    if t.get('shop') == 'mall':
        return 'shopping'
    if t.get('shop') in ('supermarket', 'convenience', 'wholesale', 'greengrocer', 'butcher', 'seafood'):
        return 'mercado'
    if t.get('shop') in ('bakery', 'pastry', 'confectionery', 'chocolate'):
        return 'cafe'
    if 'shop' in t:
        return 'loja'
    if t.get('amenity') in AMENITY:
        return AMENITY[t['amenity']]
    if t.get('tourism') in ('hotel', 'hostel') or t.get('building') == 'hotel':
        return 'hotel'
    if t.get('tourism') == 'museum':
        return 'cultura'
    if 'leisure' in t:
        return 'academia'
    if t.get('office') == 'government' or t.get('building') in ('public', 'government'):
        return 'publico'
    if 'office' in t or t.get('building') in ('commercial', 'office', 'retail'):
        return 'escritorio'
    return None


def predios():
    """Contorno externo e altura de cada prédio, lidos dos ladrilhos."""
    pols, alt = [], []
    for p in sorted((OUT / 't').glob('*.js')):
        txt = p.read_text(encoding='ascii')
        i, j = map(int, p.stem.split('_'))
        b = gzip.decompress(base64.b64decode(txt.split('"')[3]))
        n = int(np.frombuffer(b[:4], '<u4')[0])
        s = json.loads(b[4:4 + n])['s']
        if 'bi' not in s:
            continue
        bi, bp = (np.frombuffer(b[4 + n + s[k][1]:4 + n + s[k][1] + s[k][2]], '<' + s[k][0]).astype(int) for k in ('bi', 'bp'))
        r = v = 0
        while r < len(bi):
            aneis, y0, y1 = bi[r] & 255, *(((bi[r + q] + 32768) % 65536 - 32768) * UNID for q in (4, 5))
            r += 6
            for a in range(aneis):
                k = bi[r]
                if a == 0:
                    pols.append(Polygon(bp[v * 2:(v + k) * 2].reshape(-1, 2) * .05 + [i * LADO, j * LADO]))
                    alt.append(y1 - y0)
                v += k
                r += 6
    return pols, np.array(alt)


# igrejas: feitio (0 colonial, 1 neogótica, 2 moderna), torres (-1 esquerda de quem olha, 1 direita, 2 duas), cor dos frisos, cor da porta, frontão (0 triangular, 1 com volutas), histórica
IGREJAS = {552374453: (0, -1, 0xD9A23C, 0x7F9AA6, 1, 1), 213868262: (0, -1, 0xC2A878, 0x1E2F6B, 0, 1), 265515790: (0, -1, 0xEE9A2A, 0x5FA8C4, 1, 1), 263197521: (0, 1, 0xE0B04A, 0x2F6B52, 1, 1),
           601402567: (0, 2, 0xD8B25E, 0x5A3A22, 1, 1), 1037000720: (0, 1, 0xC9A45C, 0x4A6B3C, 0, 1), 243318915: (0, -1, 0x4C86B8, 0x2C5C8C, 0, 1), 661616737: (0, 1, 0x4C86B8, 0x2C5C8C, 0, 1),
           265943894: (0, -1, 0xD9A23C, 0x3F6E8C, 0, 1), 244964328: (0, -1, 0x4C86B8, 0x274E78, 0, 1), 292899793: (1, 0, 0xCFC9BC, 0x3A3632, 0, 1), 673414588: (1, 0, 0xC8A07A, 0x4A2F22, 0, 1), 226063140: (0, 1, 0xC9A45C, 0x5A3A22, 1, 1),
           263222374: (2, 1, 0xB8B0A0, 0x4A3A2A, 0, 0), 471184281: (0, -1, 0x4C86B8, 0x2C5C8C, 0, 1), 265345459: (0, 1, 0xD9A23C, 0x2F6B52, 0, 1), 243333809: (0, -1, 0xC9A45C, 0x5A3A22, 0, 0),
           257834073: (0, -1, 0xC98A22, 0x4A3222, 0, 1), 1062190289: (0, 1, 0x4C86B8, 0x2C5C8C, 0, 1)}
# nave e torre sem as capelas laterais: centro, largura, profundidade e frente (a planta em cruz engordava a igreja)
NAVE = {257834073: (-7935, 1875, 18.5, 37, .85, .527)}
FORA_IGREJA = ('Últimos Dias', 'Espírita', 'Gruta', 'Presbiteriana', 'Ortodoxa')
# prédios históricos: parede, friso, andares, telhado de telha, platibanda com balaústres, porta e janelas em arco
HISTORICOS = {161570165: ('Teatro Álvaro de Carvalho', 0xE6C9A8, 0xFBFAF4, 2, 0, 1, 1), 150819853: ('Palácio Cruz e Sousa', 0xD9A09A, 0xF5F0E6, 2, 0, 1, 1), 156314044: ('Casa da Alfândega', 0xE9D7A6, 0xFBFAF4, 1, 1, 1, 1), 367730846: ('Museu da Escola Catarinense', 0xE8C98A, 0xFBFAF4, 2, 0, 1, 0),
              975845465: ('Museu Victor Meirelles', 0xF3F0E8, 0x6E8FA8, 2, 1, 0, 0), 600833130: ('Instituto Histórico e Geográfico', 0xD8B7A0, 0xFBFAF4, 2, 0, 1, 0), 660805558: ('Casarão Aéropostale', 0xF3F0E8, 0x4C86B8, 1, 1, 0, 0),
              663542199: ('Casarão e Engenho dos Andrades', 0xF3F0E8, 0x4C86B8, 1, 1, 0, 0), 480850447: ('Ecomuseu do Ribeirão', 0xF3F0E8, 0xD9A23C, 1, 1, 0, 0), 268051786: ('Quartel da Polícia Militar', 0xE6D3A2, 0xFBFAF4, 2, 1, 0, 1),
              268051793: ('Quartel dos Bombeiros', 0xC9574A, 0xFBFAF4, 2, 1, 0, 1), 518432038: ('Patrimônio da União', 0xE3DCC8, 0xFBFAF4, 2, 0, 1, 0), 518089101: ('Antiga Hospedaria dos Imigrantes', 0xEADBB6, 0xFBFAF4, 1, 1, 0, 1),
              531522374: ('Casario da Rua Vidal Ramos', 0x9FBFB0, 0xFBFAF4, 2, 1, 1, 1), 663272145: ('Casarão do Centro', 0xE7B98A, 0xFBFAF4, 2, 1, 1, 0), 673944663: ('Casarão da Rua Tiradentes', 0xA9BFD2, 0xFBFAF4, 2, 1, 0, 1), 676849142: ('Sobrado da Praça XV', 0xE9CF8E, 0xFBFAF4, 2, 1, 1, 0),
              312105190: ('Sobrado histórico', 0xC9B0C4, 0xFBFAF4, 2, 1, 1, 1), 313433236: ('Sobrado histórico', 0xE6C6A0, 0xFBFAF4, 2, 1, 0, 1), 668280056: ('Casarão histórico', 0xB9CBA6, 0xFBFAF4, 2, 1, 0, 0), 686958845: ('Casarão da Praça', 0xEBD9B0, 0x8A5A3C, 2, 1, 0, 0),
              686958847: ('Casarão da Praça 312', 0xD9A58E, 0xFBFAF4, 2, 1, 0, 1), 1046999628: ('Casarão histórico', 0xE9DFC8, 0x6B8F71, 2, 1, 0, 0), 984542930: ('Museu Naval', 0xF3F0E8, 0x4C6B8C, 1, 1, 0, 1), 663542202: ('Museu de Armas Major Lara Ribas', 0xF3F0E8, 0x8A5A3C, 1, 1, 0, 1),
              1062190292: ('Theatro Adolpho Mello', 0xE2B84F, 0xFBFAF4, 1, 1, 1, 1), 602259204: ('Museu Histórico Gilberto Gerlach', 0xEDE3CB, 0x8A5A3C, 2, 1, 0, 0), 1062190293: ('Casarão da Família Gerlach', 0xD9A58E, 0xFBFAF4, 2, 1, 0, 1),
              1062190312: ('Casa da Cultura Nésia Melo da Silveira', 0x9FBFB0, 0xFBFAF4, 2, 1, 0, 0), 1062190291: ('Sobrado do Centro Histórico', 0xE9CF8E, 0x4C86B8, 2, 1, 0, 0), 605056093: ('Casario do Centro Histórico', 0xF3F0E8, 0x2F6B52, 1, 1, 0, 0),
              605056095: ('Casario da Praça Hercílio Luz', 0xC9B0C4, 0xFBFAF4, 2, 1, 0, 1), 257834074: ('Salão Paroquial', 0xF3F0E8, 0xC98A22, 1, 1, 0, 1)}


def malha(pol):
    """[contorno, triângulos] de um polígono, com furos na mesma lista de pontos."""
    pol = shapely.geometry.polygon.orient(pol)
    aneis = [np.array(r.coords)[:-1] for r in (pol.exterior, *pol.interiors)]
    pts = np.vstack(aneis)
    ids = {tuple(np.round(p, 4)): k for k, p in enumerate(pts)}
    tris = [ids.get(tuple(np.round(c, 4))) for t in shapely.constrained_delaunay_triangles(pol).geoms for c in np.array(shapely.geometry.polygon.orient(t).exterior.coords)[:3]]
    return {'p': np.round(pts, 2).ravel().tolist(), 'n': [len(a) for a in aneis], 't': tris}


def maior(g):
    return max(shapely.get_parts(g), key=lambda q: q.area)


def main():
    pols, alt = predios()
    arvore = shapely.STRtree(pols)
    print(len(pols), 'prédios')
    achar = lambda x, z: pols[arvore.nearest(Point(x, z))]
    saida = {}

    # Beiramar Shopping: contorno do cadastro; degraus, bloco central e claraboia medidos na foto e no levantamento
    base = achar(338, -1366).simplify(.8)
    assert base.area > 12000, base.area
    recuo = lambda g, d: maior(g.buffer(-d, join_style='mitre', mitre_limit=2)).simplify(.2)
    corpo = recuo(base.buffer(-5, join_style='mitre').buffer(5, join_style='mitre'), 0)
    nucleo = Polygon([(364, -1437), (400, -1390), (379, -1358), (336, -1332), (295.5, -1388)])
    saida['shopping'] = {'base': malha(base), **{f'p{k}': malha(recuo(corpo, .4 + 1.4 * k)) for k in range(4)}, **{f'r{k}': malha(recuo(corpo, 2 + 1.4 * k)) for k in range(4)},
                         'laje': malha(recuo(corpo, 4.9).difference(nucleo)), 'nucleo': malha(nucleo), 'topo': malha(recuo(nucleo, 2.6)),
                         'claraboia': [354, -1407, 369, -1388, 350, -1373, 334.4, -1393]}
    for nome, id_ in (('mercado', 2995576), ('catedral', 131337293)):
        e = next(e for e in ler_osm('edificios') if e['id'] == id_)
        saida[nome] = malha(maior(shapely.union_all(poligonos(e))).simplify(.3))
    for e in ler_osm('comercio') + ler_osm('pontos'):
        n = e['tags'].get('name', '')
        if n in ('Trapiche da Beira Mar', 'Catamarã Floripa') and e.get('geometry'):
            saida.setdefault('trapiche' if 'Trap' in n else 'catamara', np.round(xz(e['geometry']), 1).tolist())

    # ruas de carro, para saber qual fachada dá para a rua
    g = (OUT / 'grafo.js').read_text(encoding='utf-8')
    D = json.loads(g[g.index('=') + 1:].rstrip().rstrip(';'))
    ruas = shapely.STRtree([LineString([D['nos'][a][:2], D['nos'][b][:2]]) for a, b, _, tipo, *_ in D['trechos'] if tipo < 3])
    cand, vistos = [], set()
    for e in ler_osm('comercio'):
        t = e['tags']
        nome, cat = t.get('name', '').strip(), categoria(t)
        geo = [e] if 'lon' in e else e.get('geometry') or [q for m in e.get('members', []) for q in m.get('geometry') or []]
        if not nome or not cat or not any(geo) or len(nome) > 60:
            continue
        x, z = xz(geo).mean(0)
        if (ch := (nome, round(x / 40), round(z / 40))) in vistos:
            continue
        vistos.add(ch)
        cand.append((nome, cat, x, z))
    # agências Unicred que o OSM não tem, no ponto do endereço público (Estreito e Campeche: rua certa, número aproximado)
    extras = {(x, z) for x, z in ((-476.6, -289.7), (-6325.9, -1323.1), (-3312.2, -322.4), (3913.7, -6914.9), (3493.5, 10856.4))}
    cand += [('Unicred', 'banco', x, z) for x, z in sorted(extras)]
    faces = {}
    fora = 0
    for nome, cat, x, z in cand:
        p = Point(x, z)
        k = arvore.query_nearest(p, max_distance=150 if (x, z) in extras else 30, all_matches=False)
        if not len(k):
            fora += 1
            continue
        pol = pols[k[0]]
        r = np.array(shapely.geometry.polygon.orient(pol).exterior.coords)
        melhor = None
        for q in range(len(r) - 1):
            a, b = r[q], r[q + 1]
            L = np.hypot(*(b - a))
            if L < 2.6:
                continue
            u = (b - a) / L
            n = np.array([u[1], -u[0]])
            m = (a + b) / 2
            if pol.contains(Point(m + n * .3)):
                n = -n
            frente = Point(m + n * 2)
            if len(arvore.query(frente, predicate='intersects')):
                continue
            d = ruas.query_nearest(Point(m + n * 4), return_distance=True, all_matches=False)[1]
            nota = (d[0] if len(d) else 200) + .5 * LineString([a, b]).distance(p) - min(L, 12) * .3
            if melhor is None or nota < melhor[0]:
                melhor = (nota, q, a, u, n, L)
        if melhor is None:
            fora += 1
            continue
        _, q, a, u, n, L = melhor
        faces.setdefault((int(k[0]), q), []).append((float(np.dot([x, z] - a, u)), nome, cat, a, u, n, L))
    lugares = []
    for (k, _), lista in faces.items():
        lista.sort(key=lambda v: v[0])
        L = lista[0][6]
        cabem = max(1, int(L / 3))
        # mais endereços que fachada: ficam os de maior interesse
        ordem = {c: i for i, c in enumerate(('banco', 'policia', 'hospital', 'bombeiros', 'shopping', 'bar', 'mercado', 'restaurante', 'cafe', 'farmacia', 'loja', 'posto', 'hotel'))}
        lista = sorted(sorted(lista, key=lambda v: ordem.get(v[2], 50))[:cabem], key=lambda v: v[0])
        w = L / len(lista)
        for i, (_, nome, cat, a, u, n, _) in enumerate(lista):
            c = a + u * (w * (i + .5))
            lugares.append([nome, CATEGORIAS.index(cat), round(float(c[0]), 1), round(float(c[1]), 1), round(float(n[0]), 3), round(float(n[1]), 3), round(min(9, w - .3), 1), round(float(alt[k]), 1)])
    # portaria dos prédios altos sem endereço no OSM: entrada, elevador e terraço
    usados, altos = {k for k, _ in faces}, []
    for k in np.flatnonzero(alt >= 20):
        if k in usados or pols[k].area < 120 or math.hypot(pols[k].centroid.x - 338, pols[k].centroid.y + 1366) < 90:
            continue
        r = np.array(shapely.geometry.polygon.orient(pols[k]).exterior.coords)
        melhor = None
        for a, b in zip(r, r[1:]):
            L = np.hypot(*(b - a))
            if L < 4:
                continue
            u = (b - a) / L
            n, m = np.array([u[1], -u[0]]), (a + b) / 2
            if pols[k].contains(Point(m + n * .3)):
                n = -n
            if len(arvore.query(Point(m + n * 2), predicate='intersects')):
                continue
            d = ruas.query_nearest(Point(m + n * 4), return_distance=True, all_matches=False)[1]
            if len(d) and d[0] < 45 and (melhor is None or d[0] - min(L, 12) * .3 < melhor[0]):
                melhor = (d[0] - min(L, 12) * .3, m, n)
        if melhor:
            _, m, n = melhor
            altos.append([*(round(float(v), 1) for v in m), *(round(float(v), 3) for v in n), round(float(alt[k]), 1)])
    saida['predios'] = altos
    print(len(altos), 'portarias de prédios altos')
    historia(saida, pols, arvore, ruas)
    saida['calcadoes'] = calcadoes()
    saida['categorias'] = CATEGORIAS
    saida['lugares'] = lugares
    (OUT / 'marcos.js').write_text('/* Gerado por scripts/manezinho/ilha/marcos.py. © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis. */\nwindow.MTAIlhaMarcosDados='
                                   + json.dumps(saida, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(len(lugares), 'endereços com fachada;', fora, 'sem prédio por perto;', (OUT / 'marcos.js').stat().st_size // 1000, 'KB')
    print('trapiche', saida.get('trapiche'), 'catamarã', saida.get('catamara'))


def calcadoes():
    """Ruas de pedestre do Centro: [nome, largura, [x, z, ...]]. Dão nome à rua na tela e lojas aos térreos."""
    import pickle

    import gerar_ladrilhos as g

    class Leitor(pickle.Unpickler):
        def find_class(self, modulo, nome):
            return getattr(g, nome) if modulo == '__main__' else super().find_class(modulo, nome)

    with open(g.PROC / 'ctx.pkl', 'rb') as f:
        vias = Leitor(f).load()['vias']
    return [[v['rotulo'], round(float(v['w']), 1), [round(float(c), 1) for q in v['p'] for c in q]] for v in vias if v.get('piso') == 5 and v.get('rotulo')]


def historia(saida, pols, arvore, ruas):
    """Igrejas (retângulo, frente e feitio) e prédios históricos (contorno), com o ponto que identifica o prédio que cada um substitui."""
    def dono(pol):
        """Prédio do ladrilho que cobre o contorno: [ponto de dentro] de cada um."""
        q = [k for k in arvore.query(pol, predicate='intersects') if pols[k].intersection(pol).area > .4 * pols[k].area]
        return [[round(p.x, 1), round(p.y, 1)] for p in (pols[k].representative_point() for k in q)]

    igrejas, casas, vistos = [], [], set()
    for camada in ('edificios', 'pontos', 'comercio'):
        for e in ler_osm(camada):
            t, id_ = e['tags'], e['id']
            if id_ in vistos or 'lon' in e:
                continue
            nome = t.get('name', '')
            sacro = t.get('amenity') == 'place_of_worship' or t.get('building') in ('church', 'chapel')
            if not (id_ in HISTORICOS or id_ in IGREJAS or sacro and nome and re.search(r'Senhora|São |Sant|Capela|Matriz|Divino|Luteran|Trindade|Paróquia|Senhor|Cristo', nome) and not any(f in nome for f in FORA_IGREJA)):
                continue
            pol = max(poligonos(e), key=lambda p: p.area, default=None)
            if pol is None or pol.area < 60:
                continue
            troca = dono(pol)
            if not troca or id_ == 131337293:
                continue
            vistos.add(id_)
            if id_ in HISTORICOS:
                h = HISTORICOS[id_]
                casas.append([h[0], *h[1:], troca, malha(shapely.geometry.polygon.orient(pol.simplify(.25)))])
                continue
            c = np.array(pol.minimum_rotated_rectangle.exterior.coords)[:4]
            a, b = c[1] - c[0], c[2] - c[1]
            if np.hypot(*a) > np.hypot(*b):          # "a" é a largura (lado curto)
                c, a, b = np.roll(c, -1, 0), b, -a
            w, d, m = np.hypot(*a), np.hypot(*b), c.mean(0)
            n = b / d
            perto = [ruas.query_nearest(Point(m + s * n * (d / 2 + 3)), return_distance=True, all_matches=False)[1] for s in (1, -1)]
            livre = [len(arvore.query(Point(m + s * n * (d / 2 + 3)), predicate='intersects')) for s in (1, -1)]
            nota = [(q[0] if len(q) else 200) + 60 * l for q, l in zip(perto, livre)]
            n = n if nota[0] <= nota[1] else -n
            if id_ in NAVE:
                m, w, d, n = np.array(NAVE[id_][:2]), *NAVE[id_][2:4], np.array(NAVE[id_][4:])
            semente = int(id_) % 97
            est = IGREJAS.get(id_) or (2 if pol.area > 560 else 0, (-1, 1)[semente % 2], (0xD9A23C, 0x4C86B8, 0xC2A878, 0x6B9E86)[semente % 4], (0x5A3A22, 0x2C5C8C, 0x2F6B52)[semente % 3], semente % 2, 0)
            igrejas.append([nome, *(round(float(v), 1) for v in (*m, w, d)), *(round(float(v), 4) for v in n), *est, troca])
    saida['igrejas'], saida['historicos'] = igrejas, casas
    print(len(igrejas), 'igrejas,', sum(q[12] for q in igrejas), 'históricas;', len(casas), 'prédios históricos')


if __name__ == '__main__':
    sys.exit(main())
