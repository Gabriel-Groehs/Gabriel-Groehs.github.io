"""Prédios de frente para as avenidas principais, para vs-avenidas.js refazer com térreo, vitrines e andares.

Uso: python -X utf8 scripts/novohamburgo/avenidas.py        (~20 s; rodar depois de marcos_nh.py e antes de montar_jogo.py)

Cada prédio: [ax, az, bx, bz, fundo, altura, px, pz, rua, [[u, nome, x, z], ...]]
  a→b é a frente, da esquerda para a direita de quem olha da rua; (px, pz) é um ponto dentro do contorno antigo, que sai do mapa.
Contornos do OpenStreetMap e da Microsoft; alturas do Google Open Buildings; nomes do OpenStreetMap.
"""

import json
import math
import pickle

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

from fontes_nh import RAIZ
from pathlib import Path

DADOS = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados'
# nome da rua → caixa [x0, z0, x1, z1] em que vale (o mesmo nome se repete em outras cidades)
NH = [-900, -1700, 2700, 1500]
SL = [-2300, 7200, 300, 9900]
CB = [6600, -1800, 8600, 400]
SA = [-2400, 14700, -500, 16300]      # Sapucaia do Sul
ES = [-4300, 17400, -3000, 18950]     # Esteio
RUAS = {
    'Avenida Pedro Adams Filho': NH, 'Avenida Doutor Maurício Cardoso': NH, 'Avenida Primeiro de Março': NH, 'Avenida Nações Unidas': NH, 'Avenida Nicolau Becker': NH,
    'Rua Bento Gonçalves': NH, 'Rua Joaquim Nabuco': NH, 'Rua Lima e Silva': NH, 'Rua Júlio de Castilhos': NH, 'Rua Cinco de Abril': NH, 'Rua Marcílio Dias': NH,
    'Rua Joaquim Pedro Soares': NH, 'Rua Gomes Portinho': NH, 'Rua David Canabarro': NH, 'Rua General Osório': NH,
    'Rua Independência': [SL, SA], 'Rua Primeiro de Março': SL, 'Avenida João Corrêa': SL, 'Rua São Joaquim': SL, 'Avenida Dom João Becker': SL,
    'Avenida Brasil': CB, 'Avenida Adriano Dias': CB, 'Avenida dos Estados': CB,
    'Avenida Sapucaia': SA, 'Avenida João Pereira de Vargas': SA, 'Avenida Lúcio Bittencourt': SA, 'Rua Nossa Senhora da Conceição': SA, 'Rua 7 de Setembro': SA, 'Rua Manoel Serafim': SA, 'Rua Coronel Serafim Pereira': SA,
    'Avenida Presidente Vargas': ES, 'Avenida Padre Claret': ES, 'Rua 24 de Agosto': ES, 'Rua Maurício Cardoso': ES, 'Rua Padre Felipe': ES, 'Avenida Independência': ES,
}


def ler(arq):
    s = (DADOS / arq).read_text(encoding='utf8')
    return json.JSONDecoder().raw_decode(s[s.index('{'):])[0]


def main():
    G, M = ler('grafo.js'), ler('marcos.js')
    P, A = pickle.loads((RAIZ / 'proc' / 'pols.pkl').read_bytes())
    nos, vias = G['nos'], []
    achadas = {}
    for a, b, w, tipo, mao, nome, *resto in G['trechos']:
        n = G['nomes'][nome] or ''
        meio = resto[2] if len(resto) > 2 and resto[2] else []
        l = [nos[a][:2], *[meio[i:i + 2] for i in range(0, len(meio), 2)], nos[b][:2]]
        x, z = l[0]
        c = RUAS.get(n)
        alvo = bool(c) and any(q[0] < x < q[2] and q[1] < z < q[3] for q in (c if isinstance(c[0], list) else [c]))
        if alvo:
            achadas[n] = achadas.get(n, 0) + LineString(l).length
        vias.append((LineString(l), w, n if alvo else '', tipo))
    print({k: round(v) for k, v in achadas.items()}, 'sem trecho:', set(RUAS) - set(achadas))
    tv = STRtree([v[0] for v in vias])
    tp = STRtree(P)
    alvo = [i for i, v in enumerate(vias) if v[2]]
    perto = set()
    for i in alvo:
        perto.update(tp.query(vias[i][0].buffer(vias[i][1] / 2 + 16)).tolist())
    lug = [(q[0], q[2], q[3]) for q in M['lugares']]
    tl = STRtree([Point(x, z) for _, x, z in lug])
    saida, motivos, usados = [], {}, []

    def nao(m):
        motivos[m] = motivos.get(m, 0) + 1
    for k in sorted(perto):
        p, h = P[k], float(A[k])
        if not 55 < p.area < 3200:
            nao('area')
            continue
        r = p.minimum_rotated_rectangle
        q = np.array(r.exterior.coords)[:4]
        if p.area / r.area < .74:
            nao('recortado')
            continue
        melhor = None
        for i in range(4):
            a, b = q[i], q[(i + 1) % 4]
            L = math.dist(a, b)
            t = (b - a) / L
            n = np.array([-t[1], t[0]])
            c = (a + b) / 2
            if np.dot(n, c - np.array(p.centroid.coords[0])) < 0:      # a→b tem de ser esquerda→direita visto da rua: normal para fora
                a, b, n = b, a, -n
            raio = LineString([c, c + n * 26])
            for j in tv.query(raio).tolist():
                v = vias[j]
                if not v[2] or not raio.intersects(v[0]):
                    continue
                x = raio.intersection(v[0])
                d = Point(c).distance(x)
                g = v[0].interpolate(v[0].project(Point(c)))
                g2 = v[0].interpolate(min(v[0].length, v[0].project(Point(c)) + 1))
                u = np.array([g2.x - g.x, g2.y - g.y])
                u = u / (np.hypot(*u) or 1)
                if abs(np.dot(u, t)) < .86 or d < v[1] / 2 + .8 or d > v[1] / 2 + 15:
                    continue
                if melhor is None or d < melhor[0]:
                    melhor = (d, a, b, n, L, v[2])
        if melhor is None:
            nao('sem frente')
            continue
        d, a, b, n, w, rua = melhor
        # a frente nova encosta na parede real mais avançada; o fundo repõe a área do contorno
        fundo = min(p.area / w * 1.04, r.area / w)
        if w < 5 or fundo < 5:
            nao('estreito')
            continue
        ret = Polygon([a, b, b - n * fundo, a - n * fundo])
        inv = sum(ret.intersection(P[j] if P[j].is_valid else P[j].buffer(0)).area for j in tp.query(ret).tolist() if j != k)
        if inv > .1 * ret.area:
            nao('invade vizinho')
            continue
        rua_ruim = any(ret.buffer(.3).distance(vias[j][0]) < vias[j][1] / 2 for j in tv.query(ret.buffer(7)).tolist())
        if rua_ruim:
            nao('sobre a rua')
            continue
        frente = LineString([a, b])
        t = (b - a) / w
        nomes = []
        for j in tl.query(frente.buffer(7)).tolist():
            nome, x, z = lug[j]
            u = float(np.dot(np.array([x, z]) - a, t) - w / 2)
            v = float(np.dot(np.array([x, z]) - a, n))
            if abs(u) < w / 2 and abs(v) < 6:
                nomes.append([round(u, 1), nome, x, z])
        c = p.representative_point()
        saida.append([*[round(float(v), 2) for v in (*a, *b, fundo, h)], round(c.x, 1), round(c.y, 1), rua, sorted(nomes)])
    nomes = sorted({s[8] for s in saida})
    for s in saida:
        s[8] = nomes.index(s[8])
    (DADOS / 'avenidas.js').write_text('/* © OpenStreetMap contributors (ODbL), Microsoft, Google Open Buildings. Gerado por scripts/novohamburgo/avenidas.py */\nwindow.VSAvenidasDados=' + json.dumps({'ruas': nomes, 'predios': saida}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')
    from collections import Counter
    print(len(perto), 'candidatos;', len(saida), 'prédios;', motivos)
    print(Counter(nomes[s[8]] for s in saida))
    print('com nome real:', sum(len(s[9]) for s in saida), 'alturas', np.percentile([s[5] for s in saida], [10, 50, 90, 99]).round(1), 'largura', np.percentile([math.dist(s[:2], s[2:4]) for s in saida], [10, 50, 90]).round(1))


if __name__ == '__main__':
    main()
