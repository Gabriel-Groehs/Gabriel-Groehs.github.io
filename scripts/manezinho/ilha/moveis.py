"""Mobiliário das ruas com posição real no OSM: semáforos por cruzamento, pontos de ônibus e lombofaixas.

Uso: python scripts/manezinho/ilha/moveis.py     (depois de gerar_ladrilhos.py)
Escreve assets/manezinho/ilha/moveis.js:
  sinais   [x, z, dx, dz, esquerda, direita, grupo, fase]: linha de parada, sentido de quem chega e largura da pista dos dois lados do eixo
  onibus   [x, z, nx, nz, abrigo, nome]: calçada, virado para a rua
  lombadas [x, z, dx, dz, meia largura]
"""
import json
import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from baixar_fontes import ler_osm, xz
from gerar_ladrilhos import OUT
from marcos import predios


def main():
    g = (OUT / 'grafo.js').read_text(encoding='utf-8')
    D = json.loads(g[g.index('=') + 1:].rstrip().rstrip(';'))
    nos = np.array([n[:2] for n in D['nos']], float)
    T = [t for t in D['trechos'] if t[3] <= 2]
    linhas = [LineString([nos[t[0]], *(np.reshape(t[8], (-1, 2)).tolist() if len(t) > 8 else []), nos[t[1]]]) for t in T]
    meia = np.array([t[2] / 2 for t in T])
    vias = shapely.STRtree(linhas)
    por = {}
    for k, t in enumerate(T):
        por.setdefault(t[0], []).append(k)
        por.setdefault(t[1], []).append(k)
    # ordem do banco: [lon, lat] vira metros da ilha em xz()
    pts = {'traffic_signals': [], 'bus_stop': [], 'table': []}
    for e in ler_osm('mobiliario'):
        t = e.get('tags', {})
        if 'lon' not in e:
            continue
        p = np.ravel(xz([e]))[:2]
        if t.get('highway') in pts:
            pts[t['highway']].append((p, t))
        if t.get('traffic_calming') in ('table', 'hump'):
            pts['table'].append((p, t))
    S = np.array([p for p, _ in pts['traffic_signals']])
    # cruzamento = sinais a menos de 38 m um do outro
    grupo = -np.ones(len(S), int)
    for i in range(len(S)):
        if grupo[i] >= 0:
            continue
        fila, grupo[i] = [i], i
        while fila:
            a = fila.pop()
            for b in np.flatnonzero((grupo < 0) & (np.hypot(*(S - S[a]).T) < 38)):
                if np.hypot(*(S[b] - S[i])) < 75:
                    grupo[b] = i
                    fila.append(b)
    usados = sorted(por)
    arvN = shapely.STRtree([Point(nos[n]) for n in usados])
    sinais, ng = [], 0
    for gr in np.unique(grupo):
        m = S[grupo == gr]
        dentro = {usados[k] for p in m for k in arvN.query(Point(p).buffer(24), predicate='intersects')}
        cruz = {n for n in dentro if len(por[n]) >= 3}
        cheg = []                                   # (ponto, sentido, esquerda, direita)
        def chegada(k, ate, d):
            """Linha de parada no trecho k, a d metros do fim, para quem vai ao nó `ate` (1 = fim da linha, 0 = início)."""
            t, l = T[k], linhas[k]
            if t[4] and not ate:
                return
            s = l.length - d if ate else d
            p, q = (shapely.get_coordinates(l.interpolate(v))[0] for v in (s - .8, s + .8))
            u = (q - p) / max(1e-6, np.hypot(*(q - p))) * (1 if ate else -1)
            w = meia[k]
            cheg.append((shapely.get_coordinates(l.interpolate(s))[0], u, w if t[4] else 0., w))
        if cruz:
            for n in cruz:
                for k in por[n]:
                    t = T[k]
                    outro = t[1] if t[0] == n else t[0]
                    if outro in cruz or t[6] or linhas[k].length < 14:
                        continue
                    larg = max([meia[q] for q in por[n] if q != k] + [3])
                    chegada(k, t[1] == n, min(larg + 5, linhas[k].length * .6))
        else:
            k, d = vias.query_nearest(Point(m.mean(0)), return_distance=True, all_matches=False)
            if d[0] > 20:
                continue
            s = linhas[k[0]].project(Point(m.mean(0)))
            if 6 < s < linhas[k[0]].length - 6:
                chegada(k[0], 1, linhas[k[0]].length - s + 4)
                chegada(k[0], 0, s + 4)
        if not cheg:
            continue
        ref = max(cheg, key=lambda c: c[3])[1]
        for p, u, e, w in cheg:
            fase = 0 if abs(float(np.dot(u, ref))) > .72 else 1
            sinais.append([*np.round(p, 1).tolist(), *np.round(u, 3).tolist(), round(float(e), 1), round(float(w), 1), ng, fase])
        ng += 1
    pols, _ = predios()
    casas = shapely.STRtree(pols)
    onibus, vistos = [], []
    for p, t in pts['bus_stop']:
        k, d = vias.query_nearest(Point(p), return_distance=True, all_matches=False)
        if d[0] > 16:
            continue
        l, w = linhas[k[0]], meia[k[0]]
        s = min(max(l.project(Point(p)), 1.5), l.length - 1.5)
        a, b, c = (shapely.get_coordinates(l.interpolate(v))[0] for v in (s - 1, s + 1, s))
        u = (b - a) / max(1e-6, np.hypot(*(b - a)))
        lado = np.array([-u[1], u[0]])
        if np.dot(p - c, lado) < 0:
            lado = -lado
        if np.dot(p - c, lado) < .4 and T[k[0]][4]:
            lado = np.array([-u[1], u[0]])
        q = c + lado * (w + 1.35)
        if vistos and np.hypot(*(np.array(vistos) - q).T).min() < 14:
            continue
        area = Polygon([q + u * 2 - lado * .5, q - u * 2 - lado * .5, q - u * 2 + lado * .9, q + u * 2 + lado * .9])
        livre = not len(casas.query(area, predicate='intersects')) and not len([v for v in vias.query(area.buffer(8)) if linhas[v].distance(area) < meia[v] - .1])
        if len(casas.query(Point(q).buffer(.4), predicate='intersects')):
            continue
        vistos.append(q)
        onibus.append([*np.round(q, 1).tolist(), *np.round(-lado, 3).tolist(), int(livre and t.get('shelter') != 'no'), t.get('name', '')[:34]])
    lomb = []
    for p, _ in pts['table']:
        k, d = vias.query_nearest(Point(p), return_distance=True, all_matches=False)
        if d[0] > 6 or T[k[0]][6]:
            continue
        l = linhas[k[0]]
        s = l.project(Point(p))
        if not 4 < s < l.length - 4:
            continue
        a, b = (shapely.get_coordinates(l.interpolate(v))[0] for v in (s - 1, s + 1))
        u = (b - a) / np.hypot(*(b - a))
        lomb.append([*np.round((a + b) / 2, 1).tolist(), *np.round(u, 3).tolist(), round(float(meia[k[0]]), 1)])
    saida = {'sinais': sinais, 'onibus': onibus, 'lombadas': lomb}
    (OUT / 'moveis.js').write_text('/* Gerado por scripts/manezinho/ilha/moveis.py. © OpenStreetMap contributors (ODbL). */\nwindow.MTAIlhaMoveisDados='
                                   + json.dumps(saida, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(ng, 'cruzamentos com semáforo,', len(sinais), 'chegadas;', len(onibus), 'pontos de ônibus,', sum(o[4] for o in onibus), 'com abrigo;', len(lomb), 'lombofaixas;', (OUT / 'moveis.js').stat().st_size // 1000, 'KB')


if __name__ == '__main__':
    main()
