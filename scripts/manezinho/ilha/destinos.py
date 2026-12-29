"""Menu "Ir para": praias, shoppings e pontos visitados, com a chegada certa em cada um (assets/manezinho/ilha/destinos.js).

Uso: python scripts/manezinho/ilha/destinos.py     (depois de gerar_ladrilhos.py e marcos.py; ~40 s)

Praia: na areia, a uns 14 m da água, de frente para o mar. Lugar: diante da fachada, olhando para a porta.
Cada item: [grupo, nome, x, z, rumo]
"""
import json
import math

import numpy as np
import shapely

import baixar_fontes as fontes
from gerar_ladrilhos import OUT, poligonos
from postos import altura

# praia do OSM: (nome na tela, perto de onde chegar; None = meio da praia)
PRAIAS = {
    'Praia da Joaquina': ('Joaquina', (9790, 3760)), 'Praia Mole': ('Praia Mole', None), 'Praia do Campeche': ('Campeche', (5950, 9700)), 'Praia da Barra da Lagoa': ('Barra da Lagoa', None),
    'Praia do Moçambique': ('Moçambique', None), 'Praia da Galheta': ('Galheta', None), 'Praia do Rio Tavares': ('Novo Campeche', None), 'Praia do Morro das Pedras': ('Morro das Pedras', None),
    'Praia da Armação': ('Armação', None), 'Praia do Matadeiro': ('Matadeiro', None), 'Praia da Lagoinha do Leste': ('Lagoinha do Leste', None), 'Praia do Pântano do Sul': ('Pântano do Sul', (3400, 20500)),
    'Praia do Rio das Pacas': ('Solidão', None), 'Praia dos Naufragados': ('Naufragados', None), 'Praia dos Ingleses': ('Ingleses', None), 'Praia do Santinho': ('Santinho', None),
    'Praia Brava': ('Praia Brava', None), 'Praia da Lagoinha': ('Lagoinha do Norte', None), 'Praia de Ponta das Canas': ('Ponta das Canas', None), 'Praia da Cachoeira do Bom Jesus': ('Cachoeira do Bom Jesus', None),
    'Praia de Canasvieiras': ('Canasvieiras', None), 'Praia de Canajurê': ('Canajurê', None), 'Jurerê': ('Jurerê Internacional', (4700, -17900)), 'Praia do Forte': ('Praia do Forte', None), 'Praia da Daniela': ('Daniela', None),
    'Praia do Sambaqui': ('Sambaqui', None), 'Praia Comprida': ('Santo Antônio de Lisboa', None), 'Praia do Cacupé Grande': ('Cacupé', None), 'Praia da Freguesia do Ribeirão da Ilha': ('Ribeirão da Ilha', None),
    'Praia da Tapera': ('Tapera', None), 'Praia da Enseada': ('Ilha do Campeche', None), 'Praia da Saudade': ('Coqueiros · Praia da Saudade', None), 'Praia do Itaguaçu': ('Itaguaçu · Pedras das Bruxas', None),
    'Praia do Bom Abrigo': ('Bom Abrigo', None), 'Praia do Meio': ('Praia do Meio', None),
}
# a mesma areia serve a duas praias
TAMBEM = [('Praia do Pântano do Sul', 'Açores', (1640, 21090))]
# onde a entrada tem modelo próprio, a chegada é a dele: diante do pórtico
PORTICO = {'Continente Shopping': (-9764, 1834, -2.31), 'Shopping Itaguaçu': (-6569, -1449, 1.7)}
SHOPPINGS = ['Beiramar Shopping', 'Villa Romana Shopping', 'Floripa Shopping', 'Continente Shopping', 'Shopping Itaguaçu', 'Trindade Shopping', 'Multi Open Shopping + Offices', 'Via Lagoa Shopping', 'Mundo Car Mais Shopping',
             'Shopping Casa & Design', 'Shopping Ingleses', 'Barranorte Shopping', 'Shopping Praia de Fora']
# nome: lugar do marcos.js (chega na porta) ou (x, z, alvo x, alvo z)
VISITADOS = {
    'Ponte Hercílio Luz': (-1290, -515, -1700, -430), 'Mercado Público': (-425, -45, -451, -12), 'Catedral Metropolitana': (-128, -40, -101, -103), 'Praça XV e a Figueira': (-135, 5, -160, 21),
    'Palácio Cruz e Sousa': 'Palácio Cruz e Sousa', 'Mirante do Morro da Cruz': (1439, -955, 0, 0), 'Mirante da Lagoa da Conceição': (6596, 527, 8200, 900), 'Centrinho da Lagoa': (8200, 905, 8287, 915),
    'Dunas da Joaquina': (9230, 3330, 9500, 3800), 'Projeto Tamar': (11935, -2575, 11949, -2559), 'Fortaleza de São José da Ponta Grossa': 'Fortaleza de São José da Ponta Grossa', 'Mirante do Morro das Pedras': (3867, 14051, 4300, 13700),
    'Santo Antônio de Lisboa': (3044, -9925, 3027, -9905), 'Ribeirão da Ilha · Freguesia': (-1700, 13500, -1660, 13480), 'Trapiche da Beira-Mar': (-850, -1160, -864, -1206), 'Jardim Botânico': 'Jardim Botânico de Florianópolis',
    'Parque do Córrego Grande': (3726, 27, 3800, 60), 'Lagoa do Peri': (3230, 15560, 2500, 15600), 'Centro Integrado de Cultura': (2170.6, -2196.3, 2184.3, -2199.4), 'UFSC · Reitoria': (2768.4, 507.6, 2782.3, 508.8), 'Teatro Álvaro de Carvalho': 'Teatro Álvaro de Carvalho', 'Casa da Alfândega': 'Casa da Alfândega',
    'Aeroporto': None, 'Rodoviária Rita Maria': None, 'Estádio da Ressacada': None, 'Estádio Orlando Scarpelli': None, 'Centro Histórico de São José': (-7893, 1901, -7938, 1873),
}
# prédios de ilha-visitados.js: diante da porta, no meio do maior trecho da fachada
PORTAS = {'Ceisa Center': 'vi-ceisa', 'Câmara Municipal': 'vi-camara', 'Biblioteca Pública': 'vi-biblioteca', 'Prefeitura': 'vi-prefeitura', 'Tribunal de Justiça': 'vi-tj1', 'Centro de Eventos · Canasvieiras': 'vi-eventos',
          'UFSC · Centro de Eventos': 'vi-ufsc-eventos', 'UFSC · Biblioteca': 'vi-bu', 'UFSC · Museu de Arqueologia': 'vi-marque'}
PLANTA = {'Aeroporto': 'aeroporto', 'Rodoviária Rita Maria': 'rodoviaria', 'Estádio da Ressacada': 'ressacada', 'Estádio Orlando Scarpelli': 'scarpelli'}


def ler(nome):
    return json.loads((OUT / nome).read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';'))


def main():
    rumo = lambda x, z, a, b: round(math.atan2(a - x, b - z), 3)
    saida, terra = [], fontes.terra(0)
    costa = shapely.union_all([g.exterior for g in shapely.get_parts(terra)])
    areia = {}
    for e in fontes.ler_osm('areas'):
        if e['tags'].get('natural') == 'beach' and e['tags'].get('name') in PRAIAS:
            areia.setdefault(e['tags']['name'], []).extend(g if g.is_valid else g.buffer(0) for g in poligonos(e))
    for osm, nome, perto in [*((k, *v) for k, v in PRAIAS.items()), *TAMBEM]:
        if osm not in areia:
            print('sem areia no mapa:', osm)
            continue
        g = shapely.union_all(areia[osm])
        alvo = np.array(perto if perto else shapely.get_coordinates(g.centroid)[0])
        x0, z0, x1, z1 = g.bounds
        gx, gz = np.meshgrid(np.arange(x0, x1, 4.), np.arange(z0, z1, 4.))
        p = np.c_[gx.ravel(), gz.ravel()]
        p = p[shapely.contains_xy(g, p[:, 0], p[:, 1])]
        d = shapely.distance(shapely.points(p), costa)
        achou = None
        for k in np.argsort(np.hypot(*(p - alvo).T) + 6 * np.abs(d - 14)):
            x, z = map(float, p[k])
            c = shapely.get_coordinates(costa.interpolate(costa.project(shapely.Point(x, z))))[0] if costa.geom_type == 'LineString' else shapely.get_coordinates(shapely.shortest_line(shapely.Point(x, z), costa))[1]
            u = (c - (x, z)) / (np.hypot(*(c - (x, z))) or 1)
            h = [altura(x + u[0] * t, z + u[1] * t) for t in (0, 8, 45)]
            if h[0] is not None and .35 < h[0] < 5 and (h[2] is None or h[2] < .2) and not terra.contains(shapely.Point(*(np.array((x, z)) + u * 60))):
                achou = [round(x, 1), round(z, 1), rumo(x, z, *c)]
                break
        if achou:
            saida.append(['Praias', nome, *achou])
        else:
            print('sem chegada na areia:', osm)
    lugares = {}
    for q in ler('marcos.js')['lugares']:
        lugares.setdefault(q[0], q)
    porta = lambda q, d: [round(q[2] + q[4] * d, 1), round(q[3] + q[5] * d, 1), rumo(q[2] + q[4] * d, q[3] + q[5] * d, q[2], q[3])]
    for nome in SHOPPINGS:
        saida.append(['Shoppings', nome.replace(' Shopping + Offices', ' Shopping').replace(' Mais Shopping', ' Shopping'), *(PORTICO.get(nome) or porta(lugares[nome], 11))])
    plantas = {q[0]: q for q in ler('referencias.js')}
    for nome, onde in VISITADOS.items():
        if onde is None:
            q = plantas[PLANTA[nome]]
            n = (-math.sin(q[5]), math.cos(q[5]))
            x, z = q[1] + n[0] * (q[4] + 16), q[2] + n[1] * (q[4] + 16)
            saida.append(['Mais visitados', nome, round(x, 1), round(z, 1), rumo(x, z, q[1], q[2])])
        elif isinstance(onde, str):
            saida.append(['Mais visitados', nome, *porta(lugares[onde], 9)])
        else:
            saida.append(['Mais visitados', nome, *onde[:2], rumo(*onde)])
    for nome, k in PORTAS.items():
        q = plantas[k]
        t, n, c = (math.cos(q[5]), math.sin(q[5])), (-math.sin(q[5]), math.cos(q[5])), q[8][0]
        L = [(math.dist(a, b), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(c, c[1:] + c[:1]) if a[0] - b[0] > .8 * math.dist(a, b)]
        _, s, f = max(L)
        p = lambda d: (q[1] + t[0] * s + n[0] * (f + d), q[2] + t[1] * s + n[1] * (f + d))
        saida.append(['Mais visitados', nome, *(round(v, 1) for v in p(7)), rumo(*p(7), *p(0))])
    for q in saida:
        if altura(q[2], q[3]) is None:
            print('fora do mapa:', q)
    (OUT / 'destinos.js').write_text('/* Gerado por scripts/manezinho/ilha/destinos.py. © OpenStreetMap contributors (ODbL). */\nwindow.MTAIlhaIrPara=' + json.dumps(saida, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print({g: sum(q[0] == g for q in saida) for g in ('Praias', 'Shoppings', 'Mais visitados')})
    for q in saida:
        print(q, 'altura', altura(q[2], q[3]))


if __name__ == '__main__':
    main()
