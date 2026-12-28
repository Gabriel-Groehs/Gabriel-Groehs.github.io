"""Traçado do túnel Deputada Antonieta de Barros entre as duas bocas (assets/manezinho/ilha/tuneis.js).

Uso: python scripts/manezinho/ilha/tuneis.py     (depois de gerar_ladrilhos.py)
Cada tubo: [nome, largura da pista, [x, z, y, ...] a cada 6 m]. A boca fica onde o morro passa por cima da pista.
"""
import base64
import gzip
import json
import math
import shutil

import numpy as np
import shapely
from shapely.geometry import LineString, Point

from baixar_fontes import ler_osm, xz
from gerar_ladrilhos import LADO, NOVOS, OUT, PASSO, UNID
from postos import N as NOS, altura

TUBOS = {'Sentido Sul': (43722618, 983654798, 10492722), 'Sentido Centro': (35164653, 983654797, 35163128)}


ALT, MURO = 6.5, 1.9      # altura do arco e largura além da pista (os mesmos de ilha-tunel.js)


def moldar(saida):
    """Relevo das bocas: aberto na chegada e fechado por cima do tubo, para o morro não furar a pista nem a laje."""
    mudou = {}
    # primeiro fecha por cima dos tubos, depois abre as chegadas: a boca de um não cobre a pista do outro
    for fase, (nome, w, c) in ((f, q) for f in (0, 1) for q in saida):
        p = np.array(c).reshape(-1, 3)
        for q in (p, p[::-1]):                                   # cada boca, olhando para dentro
            u = (q[2, :2] - q[0, :2]) / np.hypot(*(q[2, :2] - q[0, :2]))
            x0, z0 = q[:12, :2].min(0) - 60
            x1, z1 = q[:12, :2].max(0) + 60
            for i in range(math.floor(x0 / LADO), math.floor(x1 / LADO) + 1):
                for j in range(math.floor(z0 / LADO), math.floor(z1 / LADO) + 1):
                    arq = OUT / 't' / f'{i}_{j}.js'
                    if not arq.exists():
                        continue
                    if arq not in mudou:
                        txt = arq.read_text(encoding='ascii').split('"')
                        b = bytearray(gzip.decompress(base64.b64decode(txt[3])))
                        n = int(np.frombuffer(b[:4], '<u4')[0])
                        t = json.loads(b[4:4 + n])['s']['h']
                        mudou[arq] = [txt, b, slice(4 + n + t[1], 4 + n + t[1] + t[2]), t[0], np.frombuffer(bytes(b[4 + n + t[1]:4 + n + t[1] + t[2]]), '<' + t[0]).reshape(NOS, NOS) * UNID]
                    h = mudou[arq][4]
                    gx, gz = np.meshgrid(i * LADO + np.arange(NOS) * PASSO, j * LADO + np.arange(NOS) * PASSO)
                    s = (gx - q[0, 0]) * u[0] + (gz - q[0, 1]) * u[1]
                    d = np.abs((gx - q[0, 0]) * u[1] - (gz - q[0, 1]) * u[0])
                    y = np.interp(s, np.arange(12) * 6, q[:12, 2])
                    cima = (s >= 0) & (s < 48) & (d < w / 2 + MURO + 6)
                    if fase == 0:
                        h[cima] = np.maximum(h[cima], y[cima] + ALT + 2.2)
                        continue
                    frente = (s < 0) & (s > -45) & (d < w / 2 + 3.5)
                    h[frente] = np.minimum(h[frente], y[frente] - .7)
    for arq, (txt, b, onde, tipo, h) in mudou.items():
        b[onde] = np.round(h / UNID).astype('<' + tipo).tobytes()
        txt[3] = base64.b64encode(gzip.compress(bytes(b), 9, mtime=0)).decode('ascii')
        arq.write_text('"'.join(txt), encoding='ascii', newline='')
    print(len(mudou), 'ladrilhos moldados nas bocas')


def main():
    for i in range(-1, 3):                                       # parte sempre do relevo original
        for j in range(1, 4):
            if (q := NOVOS / f'{i}_{j}.js').exists():
                shutil.copyfile(q, OUT / 't' / q.name)
    vias = {e['id']: np.array(xz(e['geometry'])).reshape(-1, 2) for e in ler_osm('vias') if e['id'] in sum(TUBOS.values(), ())}
    D = json.loads((OUT / 'grafo.js').read_text(encoding='utf-8').split('window.MTAIlhaDados=')[1].strip().rstrip(';'))
    N, lances = D['nos'], []
    for a, b, w, _, _, _, ponte, _, *m in D['trechos']:
        if ponte and -200 < N[a][0] < 1100 and 900 < N[a][1] < 1700:
            meio = m[0] if m and m[0] else []
            l = LineString([N[a][:2], *zip(meio[::2], meio[1::2]), N[b][:2]])
            lances.append((l, N[a][2], N[b][2], w))
    saida = []
    for nome, ids in TUBOS.items():
        p = [tuple(q) for q in vias[ids[0]]]
        for i in ids[1:]:
            q = [tuple(k) for k in vias[i]]
            if math.dist(p[-1], q[0]) > .6 and math.dist(p[-1], q[-1]) > .6:
                p = p[::-1]
            p += (q if math.dist(p[-1], q[0]) < .6 else q[::-1])[1:]
        eixo = LineString(p)
        pts = []
        for s in np.arange(0, eixo.length, 2):
            c = eixo.interpolate(s)
            l, ya, yb, w = min(lances, key=lambda k: k[0].distance(c))
            y = ya + (yb - ya) * l.project(c) / l.length
            pts.append((s, c.x, c.y, y, altura(c.x, c.y), w))
        dentro = [k for k, q in enumerate(pts) if q[4] > q[3] + 1.2]
        # maior sequência contínua dentro do morro
        blocos, ini = [], dentro[0]
        for a, b in zip(dentro, dentro[1:] + [10 ** 9]):
            if b - a > 8:
                blocos.append((ini, a)); ini = b
        a, b = max(blocos, key=lambda k: k[1] - k[0])
        a, b = max(0, a - 1), min(len(pts) - 1, b + 1)
        n = round((pts[b][0] - pts[a][0]) / 6)
        s = np.linspace(pts[a][0], pts[b][0], n + 1)
        col = lambda k: np.interp(s, [q[0] for q in pts], [q[k] for q in pts])
        x, z, y = col(1), col(2), col(3)
        w = float(np.median([q[5] for q in pts[a:b]]))
        saida.append([nome, round(w, 1), [round(float(v), 2) for t in zip(x, z, y) for v in t]])
        print(nome, 'largura', w, 'comprimento', round(s[-1] - s[0]), 'bocas', [round(float(v), 1) for v in (x[0], z[0], y[0], x[-1], z[-1], y[-1])], 'relevo na boca', round(pts[a][4], 1), round(pts[b][4], 1), 'morro máx', round(max(q[4] for q in pts[a:b])))
    moldar(saida)
    alvo = OUT / 'tuneis.js'
    alvo.write_text('/* Gerado por scripts/manezinho/ilha/tuneis.py. © OpenStreetMap contributors (ODbL). */\nwindow.MTAIlhaTuneisDados=' + json.dumps(saida, separators=(',', ':')) + ';\n', encoding='utf-8')


if __name__ == '__main__':
    main()
