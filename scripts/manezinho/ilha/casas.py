"""Casas em que se pode entrar: uma por quadra, com planta, recuo e portão que permitem a visita.

Uso: python scripts/manezinho/ilha/casas.py     (depois de gerar_ladrilhos.py e postos.py)
Escreve assets/manezinho/ilha/casas.js: [x, z, nx, nz, largura, altura, cor] por casa (metros no mapa da ilha; cor = índice da pintura do motor).
"""
import base64
from concurrent.futures import ProcessPoolExecutor
import gzip
import json
import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from gerar_ladrilhos import LADO, OUT

CELULA, RUAS = 105, None


def ruas():
    global RUAS
    if RUAS is None:
        D = (OUT / 'grafo.js').read_text(encoding='utf-8')
        D = json.loads(D[D.index('=') + 1:].rstrip().rstrip(';'))
        l, w = [], []
        for t in D['trechos']:
            if t[6] or t[3] > 2:
                continue
            meio = np.reshape(t[8], (-1, 2)).tolist() if len(t) > 8 else []
            l.append(LineString([D['nos'][t[0]][:2], *meio, D['nos'][t[1]][:2]]))
            w.append(t[2] / 2)
        RUAS = shapely.STRtree(l), np.array(w)
    return RUAS


def um(p):
    b = gzip.decompress(base64.b64decode(p.read_text(encoding='ascii').split('"')[3]))
    n = int(np.frombuffer(b[:4], '<u4')[0])
    s = json.loads(b[4:4 + n])['s']
    if 'bi' not in s:
        return []
    ler = lambda k: np.frombuffer(b[4 + n + s[k][1]:4 + n + s[k][1] + s[k][2]], '<' + s[k][0]).astype(int)
    i, j = map(int, p.stem.split('_'))
    o, (arv, meia) = np.array([i * LADO, j * LADO]), ruas()
    bi, bp, bc = ler('bi'), ler('bp').reshape(-1, 2) * .05 + o, ler('bc').reshape(-1, 7) if 'bc' in s else np.zeros((0, 7), int)
    muro = ler('m').reshape(-1, 5)[:, :4].reshape(-1, 2, 2) * .05 + o if 'm' in s else np.zeros((0, 2, 2))
    muros = shapely.STRtree(shapely.linestrings(muro)) if len(muro) else None
    casas, todas, r, v, c = [], [], 0, 0, 0
    while r < len(bi):
        aneis, com, nc, sem = bi[r] & 255, bi[r] >> 8, bi[r + 2], bi[r + 3]
        y0, y1 = (((int(bi[r + q]) + 32768) % 65536 - 32768) for q in (4, 5))
        r += 6
        for a in range(aneis):
            k = bi[r]
            if a == 0:
                pol = Polygon(bp[v:v + k])
                todas.append(pol)
                if aneis == 1 and not com and nc == 1 and bc[c][6] == 1:
                    casas.append((len(todas) - 1, pol, y1 - y0, sem))
            v += k
            r += 6
        c += nc
    from gerar_ladrilhos import UNID
    arvore, saida = shapely.STRtree(todas), []
    for k, pol, alt, sem in casas:
        alt *= UNID
        if not (62 < pol.area < 280 and 3 <= alt < 7.9 and pol.is_valid):
            continue
        x = np.array(shapely.geometry.polygon.orient(pol).exterior.coords)
        melhor = None
        for a, e in zip(x, x[1:]):
            L = np.hypot(*(e - a))
            if L < 6:
                continue
            u = (e - a) / L
            nrm, m = np.array([u[1], -u[0]]), (a + e) / 2
            # fundo livre atrás da porta e nada na frente
            if not pol.buffer(.35).contains(Polygon([m - u * 2.8, m + u * 2.8, m + u * 2.8 - nrm * 6.2, m - u * 2.8 - nrm * 6.2])):
                continue
            if len(arvore.query(LineString([m + nrm * 1.3, m + nrm * 3.4]).buffer(1.1), predicate='intersects')):
                continue
            q, d = arv.query_nearest(Point(m), return_distance=True, all_matches=False)
            if not len(q):
                continue
            eixo = arv.geometries[q[0]]
            f = shapely.get_coordinates(eixo.interpolate(eixo.project(Point(m))))[0] - m
            rec = d[0] - meia[q[0]]
            if not 1.8 < rec < 17 or np.dot(f, nrm) < .8 * d[0]:
                continue
            nota = abs(rec - 5) * .5 - min(L, 11) * .6 - min(pol.area, 170) * .02
            if muros is not None:
                cruza = muros.query(LineString([m, m + nrm * min(rec, 14)]), predicate='intersects')
                if any(np.hypot(*(muro[w][1] - muro[w][0])) < 7.6 for w in cruza):
                    continue                     # muro sem portão
                nota += 1.5 * len(cruza)
            if melhor is None or nota < melhor[0]:
                melhor = (nota, m, nrm, L)
        if melhor:
            _, m, nrm, L = melhor
            saida.append([melhor[0], *np.round(m, 1).tolist(), *np.round(nrm, 3).tolist(), round(min(9.6, L), 1), round(alt, 1), int(sem % 97 % 17)])
    return saida


def main():
    todas = []
    with ProcessPoolExecutor(4) as ex:
        for l in ex.map(um, sorted((OUT / 't').glob('*.js')), chunksize=16):
            todas += l
    ler = lambda n: (lambda t: json.loads(t[t.index('=', t.index('window.')) + 1:].rstrip().rstrip(';')))((OUT / n).read_text(encoding='utf-8'))
    outros = shapely.STRtree([Point(q[2], q[3]) for q in ler('marcos.js')['lugares']])
    por = {}
    for q in sorted(todas):
        ch = math.floor(q[1] / CELULA), math.floor(q[2] / CELULA)
        if ch not in por and not len(outros.query(Point(q[1], q[2]).buffer(13), predicate='intersects')):
            por[ch] = q[1:]
    s = sorted(por.values())
    (OUT / 'casas.js').write_text('/* Gerado por scripts/manezinho/ilha/casas.py. © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis. */\nwindow.MTAIlhaCasasDados='
                                  + json.dumps(s, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(len(todas), 'casas possíveis;', len(s), 'escolhidas;', (OUT / 'casas.js').stat().st_size // 1000, 'KB')


if __name__ == '__main__':
    main()
