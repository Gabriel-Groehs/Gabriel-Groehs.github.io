"""Prepara os marcos e os endereços do Vale dos Sinos (vale_dos_sinos_gta.html).

Uso: python scripts/novohamburgo/marcos_nh.py     (depois de gerar_cidade.py)

Escreve assets/novohamburgo/dados/marcos.js:
  lugares     [nome, categoria, x, z, nx, nz, largura, altura]: a fachada real de cada endereço, virada para a rua
  predios     portarias dos prédios altos sem endereço no mapa
  igrejas, historicos, calcadoes   como em Floripa (scripts/manezinho/ilha/marcos.py, de onde vêm as funções)
  obras       {chave: {m: contorno e triângulos, troca: prédios que o modelo substitui, n: frente}}
  postos      [nome, x, z, ângulo, prédios trocados]
  trem        {eixo: [x, z, y, ...] a cada 10 m, pilares: [x, z, ...], estacoes: [[nome, x, z, y, ângulo]], troca}
  arroios     [nome, [x esquerda, z, x direita, z, y, ...]]
  paineis     [destinos, x, z, sentido, largura da pista]
  pontes      {chave: {eixo: [x, z, ...], vao: [início, fim] em metros ao longo do eixo}}: pontes históricas com modelo próprio
  soltos      {chave: [x, z, nx, nz]}: monumentos sem contorno no mapa
  pracas      [nome, x, z, raio, contorno, clareiras [x, z, folga]]
"""
import json
import math
from pathlib import Path
import pickle
import re
import sys

import numpy as np
import shapely
import shapely.ops
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge

import fontes_nh
import gerar_cidade

sys.modules['baixar_fontes'], sys.modules['gerar_ladrilhos'] = fontes_nh, gerar_cidade
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'manezinho/ilha'))
import marcos as base  # noqa: E402

from fontes_nh import ler_osm, xz  # noqa: E402
from gerar_cidade import IMPERADOR, OUT, PROC, poligonos  # noqa: E402

# igrejas: feitio (0 colonial, 1 neogótica, 2 moderna), torres, cor dos frisos, cor da porta, volutas, histórica
IGREJAS = {92293462: (1, 0, 0xD9CDB8, 0x4A2F22, 0, 1), 92189380: (0, 1, 0xC9A45C, 0x5A3A22, 0, 1),
           88974555: (1, 0, 0xCFC9BC, 0x3A3632, 0, 1)}
# id do OSM ou, onde o mapa só tem o terreno, um ponto dentro do prédio
NOVAS = {'havan': ((-711, -1861), 84, 52)}  # ponto do mapa e tamanho aproximado
ESPECIAIS = {'catedral': 104060062, 'ascensao': 104066882, 'reis': 440103549, 'maes': 485442128, 'reus': (-964, 10851), 'bourbon': 39027467, 'bourbonsl': 82002872, 'teatro': 1031898349, 'fenac': (-388, 1846), 'outlet': 485442114}
HISTORICOS = {553524586: ('Casa da Lira', 0xD9B07A, 0xFBFAF4, 1, 1, 1, 0)}
# marcos que são igreja: nome, feitio (3 = duas torres), torres, friso, porta, volutas, histórica, altura da torre (m)
TEMPLOS = {'reus': ('Santuário Padre Reus', 2, -1, 0xB98A5E, 0x4A3A2A, 0, 1, 34)}
# marcos em que se entra pela fachada: nome, categoria
PORTAS = {'bourbon': ('Bourbon Shopping', 'shopping'), 'bourbonsl': ('Bourbon Shopping São Leopoldo', 'shopping'), 'outlet': ('I Fashion Outlet', 'shopping'), 'teatro': ('Teatro Feevale', 'cultura'), 'fenac': ('Fenac', 'cultura'), 'havan': ('Havan', 'loja')}
# lanchonetes com prédio só delas: modelo próprio, com totem
LANCHES = {'mc1': 95180797, 'mc2': 88143032, 'bk1': 1009225386}
ENXAIMEL = {}
# prédios refeitos a partir de fotografias (modelos em vs-modelos.js): id do OSM ou ponto dentro do prédio
FOTOS = {'schmitt': 313834619, 'scheffel': 313834618, 'piedade': 313827145, 'casaartes': 785264233, 'cultura': (661, -373), 'swan': 107503456,
         'matrizsl': 107385246, 'antigasede': 92427731, 'museutrem': (-626, 9110), 'visconde': 87652998, 'casaimigrante': (2594, 7867), 'est': (-492, 9853),
         'cinema': (7440, -780), 'villaella': (7562, -720), 'colunata': (7351, -811), 'palco': 625691434,
         'ivotisp': 95469321, 'enx1': 480760095, 'enx2': 480760096, 'enx3': 480760097, 'enx4': 480760098, 'enx5': 480760099, 'enx6': 480760100,
         'fv_lilas': 823265211, 'fv_conv': 823265226, 'fv_rosa': 823265227, 'fv_bicolor': 823265228, 'fv_verde': 1040873971, 'fv_amarelo': 1040873972, 'fv_azul': 1040873973, 'fv_cinza': 1040876685,
         'westcoast': 562522006, 'fv_marrom': 1040876686, 'fv_arenito': 1040876687, 'fv_vermelho': 1040876688, 'fv_branco': 1040876689,
         'un_a02': 77501668, 'un_b01': 82470593, 'un_b02': 82470586, 'un_b03': 82470620, 'un_b04': 82470633, 'un_b05': 82470617, 'un_b06': 82470631, 'un_b07': 82470641, 'un_b08': 82470628, 'un_b09': 82470603, 'un_b10': 82470640, 'un_b11': 82470645, 'un_b12': 82470588, 'un_b13': 82470634, 'un_b14': 82470609, 'un_b15': 82470607, 'un_b16': 82644515, 'un_b17': 82470594, 'un_c01': 77501669, 'un_d1': 82470627, 'un_d2': 82470625, 'un_d3': 82470629, 'un_d4': 82470630, 'un_d5': 82470619, 'un_e01': 82470622, 'un_e02': 82470598, 'un_e03': 82470596, 'un_e04': 82470614, 'un_e05': 82470635, 'un_e06': 82470626, 'un_e07': 82470611, 'un_e08': 82470591, 'un_e09': 82470612, 'un_e10': 82470643, 'un_e11': 82470604, 'un_e12': 82470624, 'un_e13': 82470595, 'un_e14': 82470618, 'un_e15': 82470605, 'un_e16': 82470642,
         'prefsapucaia': (-2101, 15602), 'prefesteio': (-4283, 18539),
         'igrejasap': (-1316, 15415), 'bbsap': (-1485, 15511), 'santacatarina': (1793, -1064), 'cbrodo': 496810372}
# prédios que o mapa junta com o vizinho: contorno medido na vista aérea (cantos da frente primeiro)
CONTORNOS = {'slvidro': [(-1300.2, 8844.2), (-1306.4, 8808.4), (-1329.1, 8812.4), (-1322.9, 8848.1)],      # torres da Presidente Roosevelt, em São Leopoldo
             'slamarela': [(-1293.6, 8880.7), (-1299.8, 8845.3), (-1323.4, 8849.4), (-1317.3, 8884.8)],
             'campus1': [(1951.4, -883.8), (1962.5, -894.0), (1966.0, -890.1), (1996.4, -917.6), (2012.5, -932.8), (2026.4, -917.8), (2015.6, -907.6), (2031.2, -890.5), (2020.9, -881.1), (2001.1, -902.5), (1980.1, -883.6), (1983.0, -880.4), (1978.5, -876.0), (2001.5, -851.0), (1990.8, -841.1)],      # Feevale Câmpus I, antigo Colégio São Jacó
             'campus1g': [(2003.2, -859.6), (2033.8, -887.4), (2060.2, -858.6), (2041.0, -841.2), (2040.4, -841.9), (2030.0, -832.5)],      # ginásio e salão de atos
             'saojose': [(-364.4, 8806.8), (-281.4, 8823.2), (-284.0, 8836.4), (-349.2, 8823.4), (-362.0, 8888.2), (-331.2, 8894.4), (-334.4, 8910.0), (-366.0, 8905.8), (-369.8, 8925.4), (-337.8, 8932.6), (-343.2, 8961.2), (-410.6, 8947.8), (-407.8, 8934.0), (-390.8, 8937.2)],      # o mapa corta o colégio em pedaços
             'abril200': [(-126.8, 155.6), (-102.0, 145.2), (-123.4, 94.2), (-148.2, 104.6)],
             'faccentro': [(-34.6, 130.0), (-20.3, 124.5), (-11.7, 146.9), (-26.0, 152.4)],      # Rua Cinco de Abril, 287
             'banrisulsap': [(-1455.5, 15465.0), (-1461.5, 15496.2), (-1498.0, 15489.2), (-1492.0, 15458.6)],
             'regina': [(1856.7, -851.2), (1828.0, -823.2), (1816.8, -834.6), (1845.5, -862.6)]}      # bloco que dá para a Av. Maurício Cardoso, 711
FRENTES = {'slvidro': (.98, -.17), 'slamarela': (.98, -.17), 'cbrodo': (-.31, -.95), 'campus1': (-.67, -.74), 'campus1g': (-.67, -.74), 'saojose': (-.98, -.2), 'igrejasap': (-.96, .27), 'bbsap': (.98, .2), 'banrisulsap': (.98, .19), 'regina': (.7, .714), 'santacatarina': (-.72, -.7), 'abril200': (.4, 1), 'faccentro': (-.36, -.93), 'westcoast': (-1, -.13), 'rubem': (.577, -.816), 'reis': (0, -1), 'catedral': (.2, -1), 'cinema': (0, 1), 'colunata': (0, 1)}      # lado da fachada, conferido nas fotos (x para leste, z para sul)
IGREJA_CURTA = ('catedral', 'ascensao', 'reis', 'reus', 'piedade', 'matrizsl', 'ivotisp')      # abrem no lado curto
# monumentos e construções que o mapa registra só como ponto
SOLTOS = {'mirante': (7403, -902), 'largo': (7323, -859), 'curtidor': (-3675, -3775), 'imigrante1924': (-1288, 8217), 'sapateiro': (28, -283), 'belvedere': (-2504, -10645), 'baleia': (-2185, 12193)}
PONTES = {'julho25': (107499002, 0), 'imperador': (184141207, 56)}      # via do OSM e quantos metros de muro seguem além de cada cabeceira
PRACAS = r'Praça|Parc[ãa]o|Parque Henrique'
if fontes_nh.MAR:          # Tramandaí e Imbé: os marcos da orla têm modelo próprio em vs-litoral.js
    IGREJAS, HISTORICOS, TEMPLOS, PORTAS, NOVAS, LANCHES, ESPECIAIS, CONTORNOS, PONTES = {372592340: (2, 1, 0x4C86B8, 0x5A3A22, 0, 0)}, {}, {}, {}, {}, {}, {}, {}, {}
    CONTORNOS = {'rubem': [(3967.8, 25058.5), (3980.5, 25067.5), (3973.6, 25077.3), (3960.9, 25068.3)]}      # três casas geminadas da Av. Rubem Berta: posição provisória, falta o número
    FOTOS = {'ceclimar': 270761055, 'osorio': 386700882}
    SOLTOS = {'plataforma': (4938, 26615), 'farol': (4145, 26931), 'iemanja': (4328, 26976), 'peixe': (4300, 24239), 'portico': (-907, 25176), 'letreiro': (5026, 25219), 'janela': (4977, 25341), 'amar': (4858, 25673),
              'letreiroimbe': (5794, 23164), 'castelinho': (5638, 22154), 'abrilina': (4368, 24140), 'obelisco': (5075, 24957)}
SEM_NOME = {'fuel': 'Posto de combustíveis', 'bank': 'Banco'}


def enderecos(pols, alt, arvore, ruas, fora_de=()):
    """Cada comércio do mapa vai para a parede do prédio mais próximo que dá para a rua."""
    cand, vistos, fora = [], set(), 0
    for e in ler_osm('comercio'):
        t = e['tags']
        nome, cat = t.get('name', '').strip(), base.categoria(t)
        if cat == 'posto' or t.get('amenity') == 'place_of_worship':
            continue
        nome = nome.replace('McDonalds', "McDonald's")
        geo = [e] if 'lon' in e else e.get('geometry') or [q for m in e.get('members', []) for q in m.get('geometry') or []]
        if not nome or not cat or not any(geo) or len(nome) > 60 or e['id'] in ESPECIAIS.values() or e['id'] in FOTOS.values():
            continue
        x, z = xz(geo).mean(0)
        if (ch := (nome, round(x / 40), round(z / 40))) not in vistos:
            vistos.add(ch)
            cand.append((nome, cat, x, z))
    faces = {}
    for nome, cat, x, z in cand:
        p = Point(x, z)
        k = arvore.query_nearest(p, max_distance=30, all_matches=False)
        if len(k) and int(k[0]) in fora_de:      # marco refeito por foto: a fachada é a do modelo
            continue
        f = fachada(pols[k[0]], p, arvore, ruas) if len(k) else None
        if f is None:
            fora += 1
            continue
        q, a, u, n, L = f
        faces.setdefault((int(k[0]), q), []).append((float(np.dot([x, z] - a, u)), nome, cat, a, u, n, L))
    lugares, ordem = [], {c: i for i, c in enumerate(('banco', 'policia', 'hospital', 'bombeiros', 'shopping', 'restaurante', 'bar', 'mercado', 'cafe', 'academia', 'farmacia', 'loja', 'hotel'))}
    for (k, _), lista in faces.items():
        L = lista[0][6]
        lista = sorted(sorted(lista, key=lambda v: ordem.get(v[2], 50))[:max(1, int(L / 3))], key=lambda v: v[0])
        w = L / len(lista)
        for i, (_, nome, cat, a, u, n, _) in enumerate(lista):
            c = a + u * (w * (i + .5))
            lugares.append([nome, base.CATEGORIAS.index(cat), *(round(float(v), 1) for v in c), *(round(float(v), 3) for v in n), round(min(9, w - .3), 1), round(float(alt[k]), 1)])
    print(len(lugares), 'endereços com fachada;', fora, 'sem prédio por perto')
    return lugares, {k for k, _ in faces}


def fachada(pol, p, arvore, ruas, minimo=2.6, longe=200):
    r, melhor = np.array(shapely.geometry.polygon.orient(pol).exterior.coords), None
    for q, (a, b) in enumerate(zip(r, r[1:])):
        L = np.hypot(*(b - a))
        if L < minimo:
            continue
        u = (b - a) / L
        n, m = np.array([u[1], -u[0]]), (a + b) / 2
        if pol.contains(Point(m + n * .3)):
            n = -n
        if len(arvore.query(Point(m + n * 2), predicate='intersects')):
            continue
        d = ruas.query_nearest(Point(m + n * 4), return_distance=True, all_matches=False)[1]
        nota = (d[0] if len(d) else longe) + (.5 * LineString([a, b]).distance(p) if p else 0) - min(L, 12) * .3
        if melhor is None or nota < melhor[0]:
            melhor = (nota, q, a, u, n, L)
    return melhor and melhor[1:]


def dono(pol, pols, arvore, parte=.4):      # parte: quanto do prédio antigo precisa cair no contorno novo para ele sair
    q = [k for k in arvore.query(pol, predicate='intersects') if pols[k].intersection(pol).area > parte * pols[k].area]
    return [[round(p.x, 1), round(p.y, 1), 0] for p in (pols[k].representative_point() for k in q)]


def elemento(id_):
    for c in ('edificios', 'pontos', 'comercio', 'areas'):
        for e in ler_osm(c):
            if e['id'] == id_ and 'lon' not in e:
                return max(poligonos(e), key=lambda p: p.area, default=None)


def maior_em(p, pols, arvore):
    return pols[arvore.nearest(Point(p))]


def lidos():
    """Prédios dos ladrilhos, guardados entre uma execução e outra."""
    guarda = PROC / 'pols.pkl'
    if guarda.exists() and guarda.stat().st_mtime > (OUT / 'grafo.js').stat().st_mtime:
        return pickle.loads(guarda.read_bytes())
    r = base.predios()
    dentro = [k for k, q in enumerate(r[0]) if (q.exterior.coords[0][1] > fontes_nh.DIVISA) == fontes_nh.MAR]
    r = [r[0][k] for k in dentro], r[1][dentro]
    guarda.write_bytes(pickle.dumps(r))
    return r


def obras(pols, alt, arvore, ruas):
    s = {}
    for k, id_ in {**ESPECIAIS, **{v: q for q, v in ENXAIMEL.items()}, **LANCHES, **FOTOS, **{q: q for q in CONTORNOS}}.items():
        pol = Polygon(CONTORNOS[k]) if k in CONTORNOS else maior_em(id_, pols, arvore) if isinstance(id_, tuple) else elemento(id_)
        if pol is None:
            print('  sem contorno:', k)
            continue
        c = np.array(pol.minimum_rotated_rectangle.exterior.coords)[:4]
        eixos = [(c[1] - c[0]) / np.hypot(*(c[1] - c[0])), (c[2] - c[1]) / np.hypot(*(c[2] - c[1]))]
        tam, m = [np.hypot(*(c[1] - c[0])), np.hypot(*(c[2] - c[1]))], c.mean(0)
        frentes = []
        for i in (0, 1):
            for l in (1, -1):
                f = Point(m + l * eixos[i] * (tam[i] / 2 + 3))
                d = ruas.query_nearest(f, return_distance=True, all_matches=False)[1]
                # igreja abre no lado curto
                frentes.append(((d[0] if len(d) else 200) + 40 * len(arvore.query(f, predicate='intersects')) + (60 if tam[i] < tam[1 - i] and k in IGREJA_CURTA else 0), i, l))
        _, i, l = min(frentes)
        n = eixos[i] * l
        if k in FRENTES:
            i, l = max(((a, b) for a in (0, 1) for b in (1, -1)), key=lambda q: float(np.dot(eixos[q[0]] * q[1], FRENTES[k])))
            n = eixos[i] * l
        s[k] = {'m': base.malha(shapely.geometry.polygon.orient(pol.simplify(.3))), 'c': [round(float(v), 1) for v in m], 'n': [round(float(v), 4) for v in n], 'w': round(float(tam[1 - i]), 1), 'd': round(float(tam[i]), 1), 'troca': dono(pol, pols, arvore, .05 if k in ('faccentro', 'rubem') else .4)}
        print(f"  {k}: centro {s[k]['c']}, frente {s[k]['n']}, {s[k]['w']} x {s[k]['d']} m, {len(s[k]['troca'])} prédios trocados")
    return s


def terreno(c, w, d, arvore, vias):
    """Loja nova que nenhum contorno registra: o maior vão livre perto do ponto do mapa, de frente para a via mais larga."""
    pista = shapely.STRtree([LineString(v['p']).buffer(v['w'] / 2 + 6) for v in vias if v['tipo'] < 3])
    perto = [(LineString(v['p']).distance(Point(c)) - 9 * v['w'], v['w'], LineString(v['p'])) for v in vias if v['tipo'] < 3 and LineString(v['p']).distance(Point(c)) < 220]
    l = min(perto, key=lambda q: q[0])[2]
    k = l.project(Point(c))
    a, b, m = l.interpolate(max(0, k - 15)), l.interpolate(k + 15), l.interpolate(k)
    t = np.array([b.x - a.x, b.y - a.y]) / math.hypot(b.x - a.x, b.y - a.y)
    n = np.array([-t[1], t[0]])
    n = n if n @ (np.array([m.x, m.y]) - c) > 0 else -n
    melhor = None
    for e in (1, .85, .7):
        for i in range(-12, 13):
            for j in range(-12, 13):
                p = np.array(c) + t * i * 5 + n * j * 5
                q = Polygon([p + t * u * w * e / 2 + n * v * d * e / 2 for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                if len(pista.query(q, predicate='intersects')) or len(arvore.query(q, predicate='intersects')):
                    continue
                if melhor is None or math.hypot(i, j) < melhor[0]:
                    melhor = (math.hypot(i, j), q, p, w * e, d * e)
        if melhor:
            break
    if not melhor:
        return None
    _, q, p, w, d = melhor
    return {'m': base.malha(shapely.geometry.polygon.orient(q)), 'c': [round(float(v), 1) for v in p], 'n': [round(float(v), 4) for v in n], 'w': round(w, 1), 'd': round(d, 1), 'troca': []}


def postos(pols, arvore, vias):
    pista = shapely.STRtree([LineString(v['p']).buffer(v['w'] / 2 + 1) for v in vias if v['tipo'] < 3])
    eixo = shapely.STRtree([LineString(v['p']) for v in vias if v['tipo'] < 3])
    s, fora = [], 0
    for e in ler_osm('comercio'):
        if e['tags'].get('amenity') != 'fuel':
            continue
        nome = e['tags'].get('name') or e['tags'].get('brand') or SEM_NOME['fuel']
        c = xz([e] if 'lon' in e else e['geometry']).mean(0)
        if any(math.hypot(c[0] - q[1], c[1] - q[2]) < 45 for q in s):
            continue
        k = eixo.query_nearest(Point(c), all_matches=False)[0]
        l = eixo.geometries[k]
        d = l.project(Point(c))
        a, b = l.interpolate(max(0, d - 4)), l.interpolate(d + 4)
        ang = math.atan2(b.y - a.y, b.x - a.x)
        t, f = np.array([math.cos(ang), math.sin(ang)]), np.array([-math.sin(ang), math.cos(ang)])
        melhor = None
        for i in range(-6, 7):
            for j in range(-6, 7):
                p = c + t * i * 3 + f * j * 3
                q = Polygon([p + t * u * 8 + f * v * 5 for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                if len(pista.query(q, predicate='intersects')):
                    continue
                dentro = arvore.query(q, predicate='intersects')
                if any(pols[r].area > 330 for r in dentro):
                    continue
                nota = 25 * len(dentro) + math.hypot(i, j) * 3
                if melhor is None or nota < melhor[0]:
                    melhor = (nota, p, [[round(o.x, 1), round(o.y, 1), 0] for o in (pols[r].representative_point() for r in dentro)])
        if melhor is None:
            fora += 1
            continue
        s.append([nome, *(round(float(v), 1) for v in melhor[1]), round(ang, 3), melhor[2]])
    print(len(s), 'postos;', fora, 'sem espaço')
    return s


def trem(R, pols, arvore, vias):
    """Eixo entre as duas vias do OSM; a altura segue o que o mapa diz (elevado ou no chão), com rampa de até 2,5%."""
    osm = [e for e in ler_osm('trilhos') if e['tags'].get('railway') == 'subway' and e.get('geometry') and e['tags'].get('service') != 'crossover']
    alto = shapely.STRtree([LineString(xz(e['geometry'])) for e in osm])
    sobe = [e['tags'].get('bridge', 'no') != 'no' for e in osm]
    A, B = sorted(shapely.get_parts(linemerge([LineString(xz(e['geometry'])) for e in osm])), key=lambda g: -g.length)[:2]
    if A.coords[0][1] > A.coords[-1][1]:
        A = shapely.reverse(A)
    p = shapely.get_coordinates(shapely.line_interpolate_point(A, np.arange(0, A.length, 10.)))
    p = np.array([(q + np.array(B.interpolate(B.project(Point(q))).coords[0])) / 2 for q in p])
    p = p[(p[:, 1] > -170) & (p[:, 1] < 18620)]
    for _ in range(3):
        p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    solo = np.maximum(R.em(p[:, 0], p[:, 1]), 1.5)
    ponte = np.array([sobe[alto.query_nearest(Point(q), all_matches=False)[0]] for q in p])
    pista = shapely.STRtree([LineString(v['p']).buffer(v['w'] / 2) for v in vias if v['tipo'] <= 2])
    cruza = np.array([len(pista.query(Point(q).buffer(6), predicate='intersects')) > 0 for q in p])
    alvo = solo + np.where(ponte, np.where(cruza, 8.6, 7.4), .7)
    # viaduto de rua que passa perto do trem: o trem vai por cima só onde o mapa diz que ele é elevado
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    y = np.max(alvo[None, :] - .025 * np.abs(s[:, None] - s[None, :]), axis=1)
    for _ in range(30):
        y[1:-1] = np.maximum((y[:-2] + 2 * y[1:-1] + y[2:]) / 4, solo[1:-1] + np.where(cruza[1:-1] & ponte[1:-1], 7.8, .5))
    ang = np.arctan2(np.gradient(p[:, 1]), np.gradient(p[:, 0]))
    corredor = LineString(p).buffer(5.2)
    pilares, ultimo = [], -99
    livre = lambda q: not len(pista.query(Point(q).buffer(1.3), predicate='intersects'))
    for k in range(1, len(p) - 1):
        if y[k] - solo[k] > 3.4 and s[k] - ultimo >= 24 and (livre(p[k]) or s[k] - ultimo > 60):
            if livre(p[k]):
                pilares.append([round(float(p[k, 0]), 1), round(float(p[k, 1]), 1), k])
                ultimo = s[k]
    est, L = [], LineString(p)
    for nome, x, z in (('Novo Hamburgo', 142, 84), ('Fenac', -57, 1656), ('Industrial / Tintas Killing', -54, 3313), ('Santo Afonso', -574, 4846), ('Rio dos Sinos', -1035, 6986), ('São Leopoldo', -641, 9188), ('Unisinos', -580, 11182), ('Sapucaia', -1403, 15203), ('Luiz Pasteur', -2990, 16270), ('Esteio', -4323, 18401)):
        k = int(np.argmin(np.hypot(p[:, 0] - x, p[:, 1] - z)))
        est.append([nome, k])
    troca = [[round(o.x, 1), round(o.y, 1), 0] for o in (pols[k].representative_point() for k in arvore.query(corredor, predicate='intersects'))]
    vao = np.diff([q[2] for q in pilares]).max() * 10
    print(f'trem: {s[-1] / 1000:.1f} km, {len(pilares)} pilares (maior vão {vao} m), altura sobre o chão {np.min(y - solo):.1f} a {np.max(y - solo):.1f} m, {len(troca)} prédios trocados')
    return {'eixo': np.round(np.c_[p, y], 2).ravel().tolist(), 'pilares': pilares, 'estacoes': est, 'troca': troca}


def pontes():
    """Eixo das pontes históricas, prolongado pelas ruas que chegam nelas."""
    vias = {e['id']: xz(e['geometry']) for e in ler_osm('vias') if 'geometry' in e and e['tags'].get('highway') not in ('footway', 'path', 'cycleway', 'steps')}
    s = {}
    for k, (id_, extra) in PONTES.items():
        p = vias[id_]
        vao = LineString(p).length

        def segue(q, falta, usados):
            for i, r in vias.items():
                if i in usados:
                    continue
                for g in (r, r[::-1]):
                    if math.dist(g[0], q) < .5:
                        l = LineString(g)
                        c = shapely.get_coordinates(shapely.ops.substring(l, 0, min(falta, l.length)))[1:]
                        return np.r_[c, segue(g[-1], falta - l.length, usados | {i})] if falta > l.length + 1 else c
            return np.zeros((0, 2))
        antes, depois = (segue(q, extra, {id_}) if extra else np.zeros((0, 2)) for q in (p[0], p[-1]))
        eixo = np.r_[antes[::-1], p, depois]
        ini = LineString(np.r_[antes[::-1], p[:1]]).length if len(antes) else 0.
        if k == 'imperador':     # o gerador estica o vão até os arcos de fora (esticar_ponte)
            ini, vao = ini - IMPERADOR[2], vao + 2 * IMPERADOR[2]
        s[k] = {'eixo': eixo.round(1).ravel().tolist(), 'vao': [round(ini, 1), round(ini + vao, 1)]}
        print(f"  ponte {k}: eixo de {LineString(eixo).length:.0f} m, vão de {vao:.0f} m")
    return s


def soltos(ruas):
    """Monumentos virados para a rua mais próxima: [x, z, nx, nz]."""
    s = {}
    for k, (x, z) in SOLTOS.items():
        r = ruas.geometries[ruas.query_nearest(Point(x, z), all_matches=False)[0]]
        q = r.interpolate(r.project(Point(x, z)))
        d = max(.1, math.hypot(q.x - x, q.y - z))
        s[k] = [x, z, round((q.x - x) / d, 4), round((q.y - z) / d, 4)]
    return s


def paineis(vias):
    """Painéis verdes de rodovia, com os destinos que o próprio mapa registra em cada pista: [linhas, x, z, sentido, largura da pista]."""
    s = []
    linhas = [(LineString(v['p']), v['w']) for v in vias if v['tipo'] < 3]
    arv = shapely.STRtree([l for l, _ in linhas])
    for e in ler_osm('vias'):
        d = e['tags'].get('destination')
        if not d or 'geometry' not in e:
            continue
        p = xz(e['geometry'])
        if e['tags'].get('oneway') == '-1':
            p = p[::-1]
        l = LineString(p)
        a, b = l.interpolate(min(12, l.length * .3)), l.interpolate(min(18, l.length * .3 + 6))
        if any(math.hypot(a.x - q[1], a.y - q[2]) < 45 and q[0] == d for q in s):
            continue
        k = arv.query_nearest(a, all_matches=False)[0]
        s.append([d.replace('ā', 'â').replace('Estãncia', 'Estância').replace('Taquera', 'Taquara'), round(a.x, 1), round(a.y, 1), round(math.atan2(b.y - a.y, b.x - a.x), 3), round(float(linhas[k][1]), 1)])
    print(len(s), 'painéis de rodovia')
    return [[q[0].split(';')[:4], *q[1:]] for q in s]


def agua_dos_arroios(R):
    """Lâmina d'água de barranco a barranco: a largura sai do relevo já pronto e o trecho some onde a calha foi aterrada.
    [nome, [x esquerda, z, x direita, z, y, ...]]"""
    passos, saida = np.arange(0, 9.1, .5), []
    for nome, meia, c in json.loads((PROC / 'arroios.json').read_text(encoding='utf-8')):
        q = np.array(c).reshape(-1, 3)
        l = LineString(q[:, :2])
        d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))])
        t = np.linspace(0, l.length, max(2, int(l.length / 4) + 1))
        p = shapely.get_coordinates(shapely.line_interpolate_point(l, t))
        y = np.interp(t, d, q[:, 2]) + .25
        v = np.gradient(p, axis=0)
        n = np.stack([-v[:, 1], v[:, 0]], 1) / np.maximum(np.hypot(*v.T), 1e-6)[:, None]
        lados = []
        for lado in (1, -1):
            g = p[:, None] + lado * n[:, None] * passos[None, :, None]
            seco = R.em(g[..., 0].ravel(), g[..., 1].ravel()).reshape(g.shape[:2]) > y[:, None] - .04
            lados.append(np.where(seco.any(1), passos[seco.argmax(1)], passos[-1]))
        molhado = (lados[0] > 0) & (lados[1] > 0) & (lados[0] + lados[1] > 2)
        e, dr = (np.minimum(w + .6, meia + 4) for w in lados)
        trecho = []
        for k in range(len(p) + 1):
            if k < len(p) and molhado[k]:
                trecho += [round(float(a), 1) for a in (*(p[k] + n[k] * e[k]), *(p[k] - n[k] * dr[k]))] + [round(float(y[k]), 2)]
            else:
                if len(trecho) >= 15:
                    saida.append([nome, trecho])
                trecho = []
    print(f'arroios: {len(saida)} trechos com água, {sum(len(q[1]) / 5 * 4 for q in saida) / 1000:.0f} km')
    return saida


def clareiras(g, arvore, pols, ocupado):
    """Até quatro lugares livres dentro da praça, longe da beira, de prédio, de rua e de água: [x, z, folga]."""
    livre = g.buffer(0)
    for a, m in ((arvore, 2), (ocupado, 1)):
        for i in a.query(g, predicate='intersects'):
            livre = livre.difference(a.geometries[i].buffer(m))
    miolo = livre.buffer(-4.5)
    if miolo.is_empty:
        return []
    x0, z0, x1, z1 = miolo.bounds
    p = max(2.5, max(x1 - x0, z1 - z0) / 60)
    grade = shapely.points(*(v.ravel() for v in np.meshgrid(np.arange(x0, x1 + p, p), np.arange(z0, z1 + p, p))))
    grade = grade[shapely.contains(miolo, grade)]
    folga, c = shapely.distance(grade, livre.boundary), g.centroid
    s = []
    for k in np.lexsort((shapely.distance(grade, c), -np.minimum(folga, 14).round(1))):
        q = [round(grade[k].x, 1), round(grade[k].y, 1), round(float(folga[k]), 1)]
        if all(math.hypot(q[0] - o[0], q[1] - o[1]) > 13 for o in s):
            s.append(q)
        if len(s) == 4:
            break
    return s


def pracas(pols, arvore, vias):
    ocupado = shapely.STRtree([LineString(v['p']).buffer(v['w'] / 2) for v in vias if v['tipo'] < 3] + [g for e in ler_osm('areas') if e['tags'].get('natural') == 'water' and 'lon' not in e for g in poligonos(e)])
    s = {}
    for e in ler_osm('areas') + ler_osm('pontos'):
        n = e['tags'].get('name', '')
        if re.search(PRACAS, n) and (e['tags'].get('leisure') in ('park', 'garden', 'playground') or e['tags'].get('place') == 'square' or 'Parc' in n) and 'lon' not in e:
            for g in poligonos(e)[:1]:
                if n not in s or g.area > s[n][4]:
                    c = g.representative_point()
                    s[n] = [n, round(c.x, 1), round(c.y, 1), round(math.sqrt(g.area / math.pi), 1), g.area, base.malha(g.simplify(.8)) if g.area < 1e6 else None, clareiras(g, arvore, pols, ocupado)]
    print(len(s), 'praças')
    return [[*q[:4], *q[5:]] for q in s.values()]


class Leitor(pickle.Unpickler):
    def find_class(self, modulo, nome):
        return getattr(gerar_cidade, nome) if modulo == '__main__' else super().find_class(modulo, nome)


def litoral():
    """Linha da costa a cada 20 m [x, z, nx, nz] (n para o mar), píeres e os aerogeradores dos parques eólicos a oeste."""
    mar = gerar_cidade.oceano({})
    x0, z0, x1, z1 = fontes_nh.LIMITES_MAR
    c = max((shapely.get_parts(shapely.line_merge(mar.boundary.intersection(shapely.box(x0 - 100, gerar_cidade.SERRA[1], x1 + 100, z1 - 40))))), key=lambda g: g.length if g.centroid.x < x1 - 1500 else 0)
    p = shapely.get_coordinates(shapely.line_interpolate_point(c, np.arange(0, c.length, 20.)))
    tg = np.gradient(p, axis=0)
    tg /= np.hypot(*tg.T)[:, None]
    n = np.c_[tg[:, 1], -tg[:, 0]]
    if not mar.contains(Point(p[len(p) // 2] + n[len(p) // 2] * 8)):
        n = -n
    pontos = json.loads((fontes_nh.RAIZ / 'sonda_marcos.json').read_text(encoding='utf-8'))['elements']
    pieres = [xz(e['geometry']).round(1).ravel().tolist() for e in pontos if e.get('tags', {}).get('man_made') == 'pier' and 'geometry' in e]
    eolicas = [xz([e])[0].round().tolist() for e in pontos if e.get('tags', {}).get('generator:source') == 'wind' and 'lon' in e]
    eolicas = [q for q in eolicas if q[0] > -13000 and 20500 < q[1] < 32500]
    print(f'  costa de {c.length / 1000:.1f} km, {len(pieres)} trechos de píer, {len(eolicas)} aerogeradores')
    return {'costa': np.c_[p.round(1), n.round(3)].ravel().tolist(), 'pieres': pieres, 'eolicas': eolicas}


def juntar():
    """Uma lista só com as duas regiões: listas em sequência, dicionários reunidos."""
    total = None
    for pasta in ('nh', 'mar'):
        arq = Path.home() / 'mgta-fontes' / pasta / 'proc/marcos.json'
        if not arq.exists():
            print('  marcos ainda não gerados:', pasta)
            continue
        q = json.loads(arq.read_text(encoding='utf-8'))
        if total is None:
            total = q
            continue
        for k, v in q.items():
            if k == 'categorias' or not v:
                continue
            total[k] = v if k not in total else {**total[k], **v} if isinstance(v, dict) else total[k] + v
    (OUT / 'marcos.js').write_text('/* Gerado por scripts/novohamburgo/marcos_nh.py. © OpenStreetMap contributors (ODbL). */\nwindow.MTAIlhaMarcosDados='
                                   + json.dumps(total, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')


def main():
    pols, alt = lidos()
    arvore = shapely.STRtree(pols)
    print(len(pols), 'prédios')

    with open(PROC / 'ctx.pkl', 'rb') as f:
        ctx = Leitor(f).load()
    R, vias = ctx['R'], ctx['vias']
    R.h, R.solo = np.load(PROC / 'h.npy', mmap_mode='r'), np.load(PROC / 'solo.npy', mmap_mode='r')
    ruas = shapely.STRtree([LineString(v['p']) for v in vias if v['tipo'] < 3])

    saida = {'obras': obras(pols, alt, arvore, ruas)}
    for k, (c, w, d) in NOVAS.items():
        q = terreno(c, w, d, arvore, vias)
        print(f"  {k}: {q and (q['c'], q['n'], q['w'], q['d'])}")
        if q:
            saida['obras'][k] = q
    base.IGREJAS, base.HISTORICOS = IGREJAS, HISTORICOS
    base.FORA_IGREJA = ('Últimos Dias', 'Espírita', 'Batista', 'Mundial', 'Universal', 'Salão', 'Celeiro', 'Adventista')
    base.historia(saida, pols, arvore, ruas)
    donos = set(ESPECIAIS.values())
    marcos = [(q['c'][0], q['c'][1]) for q in saida['obras'].values()]
    saida['igrejas'] = [q for q in saida['igrejas'] if all(math.hypot(q[1] - x, q[2] - z) > 25 for x, z in marcos)]
    for k, (nome, feitio, torres, friso, porta, voluta, hist, alto) in TEMPLOS.items():
        q = saida['obras'].pop(k)
        saida['igrejas'].append([nome, *q['c'], q['w'], q['d'], *q['n'], feitio, torres, friso, porta, voluta, hist, [t[:2] for t in q['troca']], alto])
    # prédio de contorno próprio já tem a porta do modelo: sem portaria genérica na fachada
    refeitos = {int(i) for q in CONTORNOS for t in saida['obras'].get(q, {}).get('troca', []) for i in arvore.query(Point(t[:2]), predicate='intersects')}
    lugares, usados = enderecos(pols, alt, arvore, ruas, {int(arvore.query(Point(t[:2]), predicate='intersects')[0]) for q in [*FOTOS, *CONTORNOS] for t in saida['obras'].get(q, {}).get('troca', [])})
    for k, (nome, cat) in PORTAS.items():
        q = saida['obras'].get(k)
        if not q:
            continue
        lugares = [l for l in lugares if l[0] != nome]
        r = np.array(q['m']['p']).reshape(-1, 2)[:q['m']['n'][0]]
        _, a, u, n, L = fachada(Polygon(r), Point(np.array(q['c']) + np.array(q['n']) * q['d'] / 2), arvore, ruas, 14) or fachada(Polygon(r), None, arvore, ruas, 8)
        c = a + u * L / 2
        q['porta'] = [round(float(v), 2) for v in (*c, *n, L)]
        lugares.append([nome, base.CATEGORIAS.index(cat), round(float(c[0]), 1), round(float(c[1]), 1), round(float(n[0]), 3), round(float(n[1]), 3), 9, 12])
    altos = []
    for k in np.flatnonzero(alt >= 20):
        if k in usados or k in refeitos or pols[k].area < 120:
            continue
        f = fachada(pols[k], None, arvore, ruas, 4)
        if f:
            _, a, u, n, L = f
            altos.append([*(round(float(v), 1) for v in a + u * L / 2), *(round(float(v), 3) for v in n), round(float(alt[k]), 1)])
    print(len(altos), 'portarias de prédios altos;', len(donos), 'marcos com modelo')
    saida.update(predios=altos, calcadoes=base.calcadoes(), categorias=base.CATEGORIAS, lugares=lugares, postos=postos(pols, arvore, vias), trem={} if fontes_nh.MAR else trem(R, pols, arvore, vias),
                 arroios=agua_dos_arroios(R), pracas=pracas(pols, arvore, vias), paineis=paineis(vias), pontes=pontes(), soltos=soltos(ruas))
    if fontes_nh.MAR:
        saida['litoral'] = litoral()
        # nada em cima do morro do túnel: ali não há rua
        fim = gerar_cidade.SERRA[1] + 60
        for k, z in (('lugares', 3), ('postos', 2), ('igrejas', 2), ('predios', 1), ('pracas', 2)):
            saida[k] = [q for q in saida[k] if q[z] > fim]
    else:       # o que passa da divisa cairia no terreno do litoral
        for k, z in (('lugares', 3), ('postos', 2), ('igrejas', 2), ('predios', 1), ('pracas', 2)):
            saida[k] = [q for q in saida[k] if q[z] < fontes_nh.DIVISA]
    (PROC / 'marcos.json').write_text(json.dumps(saida, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    juntar()
    print((OUT / 'marcos.js').stat().st_size // 1000, 'KB')


if __name__ == '__main__':
    sys.exit(main())
