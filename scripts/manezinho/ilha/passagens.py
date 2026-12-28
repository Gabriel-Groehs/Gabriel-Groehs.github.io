"""Pontos em que a colisão de um prédio ou muro invade a faixa de carro. O jogo ignora só essas caixas.

Uso: python scripts/manezinho/ilha/passagens.py     (depois de gerar_ladrilhos.py)
Escreve assets/manezinho/ilha/passagens.js: {ladrilho: [[x, z, ...], [muros]]}: centro da caixa em passos de 5 cm e índice do muro.
"""
import base64
from concurrent.futures import ProcessPoolExecutor
import gzip
import json
import math

import numpy as np
import shapely
from shapely.geometry import LineString

from gerar_ladrilhos import LADO, OUT

RUAS = None


def ruas():
    global RUAS
    if RUAS is None:
        D = (OUT / 'grafo.js').read_text(encoding='utf-8')
        D = json.loads(D[D.index('=') + 1:].rstrip().rstrip(';'))
        g = []
        for t in D['trechos']:
            if t[6]:
                continue
            meio = np.reshape(t[8], (-1, 2)).tolist() if len(t) > 8 else []
            g.append(LineString([D['nos'][t[0]][:2], *meio, D['nos'][t[1]][:2]]).buffer(min(t[2] / 2, t[2] / 4 + 1.05), cap_style='flat'))
        RUAS = shapely.STRtree(g)
    return RUAS


def um(p):
    b = gzip.decompress(base64.b64decode(p.read_text(encoding='ascii').split('"')[3]))
    n = int(np.frombuffer(b[:4], '<u4')[0])
    s = json.loads(b[4:4 + n])['s']
    i, j = map(int, p.stem.split('_'))
    R, muros = ruas(), []
    if 'm' in s:                                    # muros de frente de lote: [x0, z0, x1, z1, tipo]
        e = s['m']
        m = np.frombuffer(b[4 + n + e[1]:4 + n + e[1] + e[2]], '<' + e[0]).astype(float).reshape(-1, 5)[:, :4] * .05 + [i * LADO, j * LADO] * 2
        muros = sorted({int(k) for k in R.query(shapely.linestrings(m.reshape(-1, 2, 2)), predicate='intersects')[0]})
    if 'bc' not in s:
        return p.stem, [], muros
    e = s['bc']
    bc = np.frombuffer(b[4 + n + e[1]:4 + n + e[1] + e[2]], '<' + e[0]).astype(float).reshape(-1, 7)
    x, z, a, c = (bc[:, :4] * .05).T
    x, z, u = x + i * LADO, z + j * LADO, bc[:, 4:6] / 30000
    a, c = np.maximum(a, .06), np.maximum(c, .06)
    can = np.stack([np.c_[x + p_ * a * u[:, 0] - q * c * u[:, 1], z + p_ * a * u[:, 1] + q * c * u[:, 0]] for p_, q in ((1, 1), (-1, 1), (-1, -1), (1, -1))], 1)
    cx = shapely.polygons(can)
    k, r = R.query(cx, predicate='intersects')
    out = set()
    for a, b in zip(k, r):
        g = cx[a].intersection(R.geometries[b])
        # parede fina sai inteira; bloco de prédio só quando a rua corta mais de um quinto dele
        if g.area > (.004 if min(bc[a, 2], bc[a, 3]) < 10 else .2 * cx[a].area):
            out.add(int(a))
    return p.stem, [int(v) for a in sorted(out) for v in bc[a, :2]], muros


def main():
    ps = sorted((OUT / 't').glob('*.js'))
    with ProcessPoolExecutor(6) as e:
        r = {k: [v, m] for k, v, m in e.map(um, ps, chunksize=40) if v or m}
    print(len(r), 'ladrilhos,', sum(len(v[0]) for v in r.values()) // 2, 'caixas e', sum(len(v[1]) for v in r.values()), 'muros na pista')
    (OUT / 'passagens.js').write_text('/* Gerado por scripts/manezinho/ilha/passagens.py. */\nwindow.MTAIlhaPassagens=' + json.dumps(r, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
