"""Recintos do Parque Zoológico de Sapucaia do Sul, do OpenStreetMap → assets/novohamburgo/dados/zoo.js

Uso: python scripts/novohamburgo/zoo_nh.py
"""
import json
from pathlib import Path

import numpy as np
import shapely
import shapely.ops
from shapely.geometry import Point, Polygon

import fontes_nh as f

SAIDA = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados/zoo.js'
REC = {61109526: 'repteis', 61109529: 'aquaticas', 61109537: 'aves', 61109539: 'aves', 62009393: 'elefantes', 62009396: 'avestruzes', 62009409: 'hipos', 62009410: 'capivaras', 62009411: 'felinos', 61109541: 'cervos',
       61975486: 'macacos', 62009392: 'rinos', 62009395: 'zebras', 62009397: 'javalis', 62009406: 'camelos', 62009408: 'macacos', 418208793: 'lhamas'}


def main():
    aneis = {e['id']: f.xz(e['geometry']) for n in ('areas', 'agua') for e in f.ler_osm(n) if e['id'] in REC and 'geometry' in e}
    limite = Polygon(f.xz(json.loads((f.RAIZ / 'osm/pontos-z0.json').read_text(encoding='utf-8'))['elements'][0]['geometry']))
    caminhos = shapely.union_all([shapely.LineString(f.xz(e['geometry'])) for e in f.ler_osm('vias') if len(e.get('geometry', [])) > 1 and limite.intersects(shapely.LineString(f.xz(e['geometry'])))])
    lagos = shapely.union_all([Polygon(f.xz(e['geometry'])).buffer(0) for e in f.ler_osm('areas') if e['tags'].get('natural') == 'water' and len(e.get('geometry', [])) > 3 and limite.contains(Point(f.xz(e['geometry']).mean(0)))])
    saida = []
    for i, p in aneis.items():
        g = Polygon(p).buffer(0)
        if REC[i] != 'aquaticas':       # o caminho dos visitantes passa por fora da cerca
            g = g.buffer(-1).difference(caminhos.buffer(3.6)).difference(lagos.buffer(1.5))
        partes = sorted((q for q in shapely.get_parts(g) if q.geom_type == 'Polygon' and q.area > 60), key=lambda q: -q.area)
        for q in partes[:5 if REC[i] == 'felinos' else 2]:
            q = Polygon(q.exterior).simplify(1.2)
            c = q.representative_point()
            d, m = min((caminhos.distance(Point(v)), k) for k, v in enumerate(shapely.get_coordinates(shapely.segmentize(q.exterior, 4))))
            v = shapely.get_coordinates(shapely.segmentize(q.exterior, 4))[m]
            w = shapely.get_coordinates(shapely.ops.nearest_points(Point(v), caminhos)[1])[0]
            saida.append([REC[i], np.round(np.array(q.exterior.coords)[:-1], 1).ravel().tolist(), [round(c.x, 1), round(c.y, 1)], [*np.round(v, 1).tolist(), *np.round(w, 1).tolist()], round(q.area)])
            print(REC[i], round(q.area), 'm²,', len(q.exterior.coords) - 1, 'cantos, a', round(d, 1), 'm do caminho')
    # pavilhão da entrada: a vaga livre mais perto das Informações, de frente para o caminho
    ocupa = shapely.union_all([Polygon(np.array(r[1]).reshape(-1, 2)) for r in saida] + [caminhos.buffer(2.2), lagos])
    alvo, melhor = np.array([-3602., 12177.]), None
    for i in range(-24, 25):
        for j in range(-24, 25):
            c = alvo + [i * 4, j * 4]
            a = shapely.get_coordinates(shapely.ops.nearest_points(Point(c), caminhos)[1])[0] - c
            if (l := np.hypot(*a)) < 5:
                continue
            n = a / l
            t = np.array([n[1], -n[0]])
            if not Polygon([c + t * u * 11 + n * v * 6.5 for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]).intersects(ocupa) and (melhor is None or np.hypot(i, j) + l / 8 < melhor[0]):
                melhor = (np.hypot(i, j) + l / 8, [*np.round(c, 1).tolist(), *np.round(n, 4).tolist()])
    print('pavilhão', melhor)
    SAIDA.write_text('/* Gerado por scripts/novohamburgo/zoo_nh.py. © OpenStreetMap contributors (ODbL). [bicho, contorno, meio, [ponto da cerca, ponto do caminho], área] */\nwindow.VSZooDados='
                     + json.dumps({'limite': np.round(np.array(limite.simplify(3).exterior.coords)[:-1], 1).ravel().tolist(), 'recintos': saida, 'pavilhao': melhor[1], 'lagos': [np.round(np.array(g.simplify(1).exterior.coords)[:-1], 1).ravel().tolist() for g in shapely.get_parts(lagos)]}, separators=(',', ':')) + ';\n', encoding='utf-8')


if __name__ == '__main__':
    main()
