"""Prédios que não existem: contornos da Microsoft em cima do canteiro central ou do asfalto (copa de árvore, carro estacionado, sombra).

Uso: python -X utf8 scripts/novohamburgo/falsos_nh.py        (~25 s; rodar depois de marcos_nh.py e antes de montar_jogo.py)

Grava dados/falsos.js: [[x, z], ...], um ponto dentro de cada contorno; nh-marcos.js tira o prédio e a colisão dele.
Critério 1: centro entre duas pistas de mesmo nome e sentidos opostos, a menos de 30 m uma da outra. Critério 2: mais da metade sobre o asfalto.
Critério 3: lasca de até 4,2 m de largura, com mais de 9 m de altura e 30% dela na rua ou na calçada (a altura é da torre vizinha, vista inclinada).
Conferido na vista aérea em 29/12/2026; CONFERIDOS são os que existem mesmo (estações, Paradão, igreja da Praça Tiradentes, praça de pedágio).
"""

import json
import math
import pickle
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString

DADOS = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados'
FONTES = Path.home() / 'mgta-fontes'
CONFERIDOS = [(-546, 8704), (-62, 1656), (-50, 1568), (112, -3), (141, 88), (-550, 4780), (423, 155), (-1306, 8313), (5399, -3272)]


def main():
    s = (DADOS / 'grafo.js').read_text(encoding='utf8')
    G = json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
    nos, eixos, faixas, calcadas = G['nos'], [], [], []
    for a, b, w, tipo, mao, nome, *resto in G['trechos']:
        m = resto[2] if len(resto) > 2 and resto[2] else []
        l = [nos[a][:2], *[m[i:i + 2] for i in range(0, len(m), 2)], nos[b][:2]]
        faixas.append(LineString(l).buffer(w / 2, cap_style=2, quad_segs=2))
        if tipo <= 2:
            calcadas.append(LineString(l).buffer(w / 2 + 1.6, cap_style=2, quad_segs=2))
        n = G['nomes'][nome]
        if mao and n:
            eixos += [(LineString(q), n) for q in zip(l, l[1:]) if math.dist(*q) > .5]
    te, tf, tc, faixas, calcadas = shapely.STRtree([e[0] for e in eixos]), shapely.STRtree(faixas), shapely.STRtree(calcadas), np.array(faixas), np.array(calcadas)
    saida = [[1530.5, -508.9]]      # restinho na Maurício Cardoso, visto na foto
    for regiao in ('nh', 'mar'):
        arq = FONTES / regiao / 'proc/pols.pkl'
        if not arq.exists():
            print('sem', arq)
            continue
        P, alto = pickle.loads(arq.read_bytes())
        P, alto = np.array([p if p.is_valid else p.buffer(0) for p in P]), np.array(alto, dtype=float)
        i, j = tf.query(P, predicate='intersects')
        cobre = np.bincount(i, shapely.area(shapely.intersection(P[i], faixas[j])), len(P)) / shapely.area(P)
        falsos = set(np.nonzero(cobre > .5)[0].tolist())
        i, j = tc.query(P, predicate='intersects')
        cobre = np.bincount(i, shapely.area(shapely.intersection(P[i], calcadas[j])), len(P)) / shapely.area(P)
        lascas = (2 * shapely.area(P) / shapely.length(P) < 4.2) & (cobre > .3) & (alto > 9)
        print(int(lascas.sum()), 'lascas')
        falsos |= set(np.nonzero(lascas)[0].tolist())
        cs, viz = shapely.centroid(P), {}
        for a, b in te.query(cs, predicate='dwithin', distance=20).T.tolist():
            viz.setdefault(a, []).append(b)
        for a, l in viz.items():
            c, lados = cs[a], {}
            for b in l:
                e, n = eixos[b]
                d = e.project(c)
                if 0 < d < e.length:
                    p = e.interpolate(d)
                    lados.setdefault(n, []).append((p.x - c.x, p.y - c.y))
            for v in lados.values():
                if any((h := math.hypot(*p)) and (k := math.hypot(*q)) and h + k < 30 and (p[0] * q[0] + p[1] * q[1]) / h / k < -.9 for p in v for q in v):
                    falsos.add(a)
        fica = [k for k in sorted(falsos) if not any(math.dist((cs[k].x, cs[k].y), c) < 3 for c in CONFERIDOS)]
        print(regiao, len(P), 'contornos;', len(fica), 'falsos')
        saida += [[round(q.x, 1), round(q.y, 1)] for q in (P[k].representative_point() for k in fica)]
    (DADOS / 'falsos.js').write_text('/* Contornos que não são prédio. Gerado por scripts/novohamburgo/falsos_nh.py */\nwindow.VSFalsos=' + json.dumps(saida, separators=(',', ':')) + ';\n', encoding='utf8')


if __name__ == '__main__':
    main()
