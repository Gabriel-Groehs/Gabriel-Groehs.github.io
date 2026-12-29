"""Eixo do canteiro central da Av. Dr. Maurício Cardoso, para vs-mauricio.js plantar grama, cerca-viva e árvores.

Uso: python -X utf8 scripts/novohamburgo/canteiro_nh.py        (~5 s; depois de marcos_nh.py e antes de montar_jogo.py)
Grava dados/canteiro.js: trechos, cada um [[x, z, meia-largura], ...] de 2 em 2 metros, sem os cruzamentos.
"""

import json
import math
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point

DADOS = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados'


def main():
    s = (DADOS / 'grafo.js').read_text(encoding='utf8')
    G = json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
    nos, meus, outras = G['nos'], [], []
    for a, b, w, tipo, mao, nome, *resto in G['trechos']:
        x, z = nos[a][:2]
        if not (900 < x < 2300 and -1400 < z < 500):
            continue
        m = resto[2] if len(resto) > 2 and resto[2] else []
        l = LineString([nos[a][:2], *[m[i:i + 2] for i in range(0, len(m), 2)], nos[b][:2]])
        (meus if 'Maurício Cardoso' in (G['nomes'][nome] or '') and mao else outras).append((l, w))
    pista = shapely.union_all([l.buffer(w / 2) for l, w in meus])
    resto = shapely.union_all([l.buffer(w / 2 + 2.5) for l, w in outras])
    vao = pista.buffer(8).buffer(-8.05).difference(pista.buffer(.35)).difference(resto)
    # linha do meio: em cada ponto da pista, o meio do vão até a outra pista
    pts = {}
    for p in shapely.get_parts(vao):
        if p.geom_type != 'Polygon' or p.area < 14:
            continue
        r = np.array(p.minimum_rotated_rectangle.exterior.coords)[:3]
        e = max((r[1] - r[0], r[2] - r[1]), key=lambda v: np.hypot(*v))
        L = np.hypot(*e)
        if L < 9:
            continue
        t = e / L
        n = np.array([-t[1], t[0]])
        c = r[0]
        proj = [float(np.dot(np.array(q) - c, t)) for q in p.exterior.coords]
        linha, ant = [], None
        for d in np.arange(min(proj) + 1, max(proj) - .9, 2):
            o = c + t * d
            corte = p.intersection(LineString([o - n * 90, o + n * 90]))
            partes = [q for q in shapely.get_parts(corte) if q.geom_type == 'LineString' and q.length > .5]
            if not partes:
                continue
            q = max(partes, key=lambda q: q.length) if ant is None else min(partes, key=lambda q: q.distance(ant))
            ant = q.interpolate(.5, normalized=True)
            linha.append([round(ant.x, 1), round(ant.y, 1), round(min(3, q.length / 2), 2)])
        if len(linha) > 4:
            pts[len(pts)] = linha
    saida = list(pts.values())
    print(len(saida), 'trechos;', sum(len(l) for l in saida) * 2, 'm; meia-largura', [round(float(np.median([q[2] for q in l])), 1) for l in saida], [(l[0][:2], l[-1][:2]) for l in saida])
    (DADOS / 'canteiro.js').write_text('/* © OpenStreetMap contributors (ODbL). Gerado por scripts/novohamburgo/canteiro_nh.py */\nwindow.VSCanteiro=' + json.dumps(saida, separators=(',', ':')) + ';\n', encoding='utf8')


if __name__ == '__main__':
    main()
