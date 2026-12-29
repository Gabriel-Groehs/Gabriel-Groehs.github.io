"""Prédios de 2023: separa quadras fundidas, acrescenta torres que faltam e corrige alturas.

Fonte: Google Open Buildings 2.5D Temporal (30/06/2023, CC BY 4.0), altura e presença de prédio por satélite, 4 m de resolução efetiva.
Usado por gerar_ladrilhos.predios() nos blocos de AREAS. `python alturas23.py -1_-1 ...` só baixa e resume.

O levantamento do Estado (2012) é mais exato no que já existia; a base nova só manda quando as duas discordam de verdade.
"""
import json
import math
import os
import sys
import urllib.request

import numpy as np
import rasterio
from rasterio.features import rasterize, shapes
from rasterio.windows import from_bounds
import shapely
from shapely import affinity

import baixar_fontes as fontes

BLOCO, E0, N0, BORDA = 2500, 742000, 6945000, 60
PASTA = fontes.RAIZ / 'gob'
RAIZ = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/'
MANIFESTO = '95_EPSG_32722_2023_06_30.json'
# Centro e Beira-Mar; Kobrasol, Campinas, Praia Comprida e Centro Histórico de São José; Barreiros; Estreito no meio do caminho
AREAS = {(-1, -1), (0, -1), (-1, 0), (0, 0), (-3, 0), (-4, 0), (-3, -1), (-4, -1), (-3, -2), (-2, -2), (-2, -1), (-2, 0)}
AGENTE = {'User-Agent': 'geodata-downloader/1.0'}
partes = lambda g: [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon' and p.area > 1]
# a base exagera os altos: curva tirada de 720 prédios do OSM com número de andares (mgta-qa/calib.py)
real = lambda h: float(np.interp(h, [0, 6, 8.5, 13.4, 19, 38, 53, 63, 81], [0, 5.8, 7.4, 12.2, 16.8, 25.5, 35.5, 42, 54]))
limpo = lambda g: g if g.is_valid else g.buffer(0)


def base(b):
    """(altura, presença) a cada metro no bloco com BORDA em volta; linha 0 no norte (z menor)."""
    PASTA.mkdir(exist_ok=True)
    alvo = PASTA / f'{b[0]}_{b[1]}.npz'
    if not alvo.exists():
        indice = PASTA / MANIFESTO
        if not indice.exists():
            indice.write_bytes(urllib.request.urlopen(urllib.request.Request(RAIZ + 'manifests/' + MANIFESTO, headers=AGENTE), timeout=90).read())
        os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_USERAGENT=AGENTE['User-Agent'])
        d = json.loads(indice.read_text())
        x0, z0, n = b[0] * BLOCO - BORDA, b[1] * BLOCO - BORDA, BLOCO + 2 * BORDA
        q, tot = (E0 + x0, N0 - z0 - n, E0 + x0 + n, N0 - z0), np.full((2, n, n), -99, np.float32)
        for s in d['tilesets'][0]['sources']:
            a, k = s['affineTransform'], s['dimensions']
            if a['translateX'] < q[2] and a['translateX'] + a['scaleX'] * k['width'] > q[0] and a['translateY'] + a['scaleY'] * k['height'] < q[3] and a['translateY'] > q[1]:
                with rasterio.open(d['uriPrefix'].replace('gs://', '/vsicurl/https://storage.googleapis.com/') + s['uris'][0]) as f:
                    r = f.read([2, 3], window=from_bounds(*q, f.transform), out_shape=(2, n, n), boundless=True, fill_value=-99)
                tot = np.where(r > -90, r, tot)
        np.savez_compressed(alvo, q=np.maximum(tot, 0).astype(np.float16))
    q = np.load(alvo)['q'].astype(np.float32)
    return q[0], q[1]


def eixo(g):
    """Direção (rad, 0 a 90°) do retângulo mínimo."""
    c = np.array(g.minimum_rotated_rectangle.exterior.coords)
    l = np.diff(c, axis=0)[:2]
    v = l[np.argmax(np.hypot(*l.T))]
    return math.atan2(v[1], v[0]) % (math.pi / 2)


class Bloco:
    def __init__(s, b, protegidos):
        s.b, s.x0, s.z0 = b, b[0] * BLOCO - BORDA, b[1] * BLOCO - BORDA
        s.H, s.P = base(b)
        s.H = np.where(s.P > .35, s.H, 0)
        s.aff = rasterio.Affine(1, 0, s.x0, 0, 1, s.z0)
        s.protegidos = shapely.STRtree(protegidos)
        s.conta = dict(iguais=0, altura=0, torres=0, lotes=0, novos=0)

    dentro = lambda s, g: (c := g.representative_point()).x // BLOCO == s.b[0] and c.y // BLOCO == s.b[1]
    protegido = lambda s, g: any(s.protegidos.geometries[k].intersection(g).area > .3 * min(g.area, s.protegidos.geometries[k].area) for k in s.protegidos.query(g, predicate='intersects'))

    def janela(s, g, folga=0):
        x0, z0, x1, z1 = g.bounds
        i0, j0 = max(0, int(x0 - s.x0) - folga), max(0, int(z0 - s.z0) - folga)
        i1, j1 = min(s.H.shape[1], int(x1 - s.x0) + 2 + folga), min(s.H.shape[0], int(z1 - s.z0) + 2 + folga)
        return (i0, j0, i1, j1) if i1 - i0 > 1 and j1 - j0 > 1 else None

    def pontos(s, g):
        """x, z, altura e presença dos metros dentro de g."""
        w = s.janela(g)
        if not w:
            return np.zeros((4, 0))
        i0, j0, i1, j1 = w
        m = rasterize([g], out_shape=(j1 - j0, i1 - i0), transform=rasterio.Affine(1, 0, s.x0 + i0, 0, 1, s.z0 + j0), dtype='uint8').astype(bool)
        j, i = np.nonzero(m)
        return np.array([s.x0 + i0 + i + .5, s.z0 + j0 + j + .5, s.H[j0:j1, i0:i1][m], s.P[j0:j1, i0:i1][m]])

    def manchas(s, mascara):
        return [limpo(shapely.geometry.shape(g)) for g, v in shapes(mascara.astype('uint8'), mask=mascara, transform=s.aff) if v]

    def torres(s):
        """Volumes altos isolados do que está em volta: [(mancha, altura)], da base mais larga para dentro."""
        aceitas = []
        for L in (10.5, 14, 18, 23, 30, 38, 48, 60):
            for g in s.manchas(s.H > L):
                if g.area < 70 or any(a.intersection(g).area > .5 * g.area for a, _ in aceitas):
                    continue
                h = s.pontos(g)[2]
                if not len(h) or L < .44 * (pico := float(np.quantile(h, .85))):
                    continue
                if g.area / g.minimum_rotated_rectangle.area < (.66 if g.area < 900 else .78) or g.area > 2600:
                    continue
                aceitas.append((g, pico))
        return aceitas

    def reto(s, g, ang):
        """Retângulo de mesma área, nos eixos do vizinho."""
        p = s.pontos(g)[:2]
        c, e = math.cos(ang), math.sin(ang)
        a, b = p[0] * c + p[1] * e, -p[0] * e + p[1] * c
        (a0, a1), (b0, b1) = np.quantile(a, [.015, .985]), np.quantile(b, [.015, .985])
        f = math.sqrt(min(1.15, g.area / max(1, (a1 - a0) * (b1 - b0))))
        ma, mb, ha, hb = (a0 + a1) / 2, (b0 + b1) / 2, (a1 - a0) / 2 * f, (b1 - b0) / 2 * f
        return shapely.Polygon([(u * c - v * e, u * e + v * c) for u, v in ((ma - ha, mb - hb), (ma + ha, mb - hb), (ma + ha, mb + hb), (ma - ha, mb + hb))])

    def lotear(s, g, ang=None):
        """Quadra fundida em prédios: células de ~12 x 16 m, juntas quando a altura é a mesma e o telhado é contínuo."""
        ang = eixo(g) if ang is None else ang
        c, e = math.cos(ang), math.sin(ang)
        x, z, h, p = s.pontos(g)
        if len(x) < 80:
            return None
        a, b = x * c + z * e, -x * e + z * c
        a0, a1, b0, b1 = a.min(), a.max() + .01, b.min(), b.max() + .01
        longo = a1 - a0 >= b1 - b0
        n = max(1, round((a1 - a0) / (12 if longo else 16))), max(1, round((b1 - b0) / (16 if longo else 12)))
        i, j = ((a - a0) / (a1 - a0) * n[0]).astype(int), ((b - b0) / (b1 - b0) * n[1]).astype(int)
        cel = {}
        for k in np.unique(i * 1000 + j):
            m = i * 1000 + j == k
            cheio = m & (p > .4) & (h > 2)
            if cheio.sum() > .45 * m.sum() and m.sum() > 12:
                cel[k // 1000, k % 1000] = float(np.median(h[cheio]))
        dono, grupos = {}, []
        for q in sorted(cel, key=lambda q: -cel[q]):
            if q in dono:
                continue
            fila, meu, ref = [q], [], cel[q]
            dono[q] = len(grupos)
            while fila:
                w = fila.pop()
                meu.append(w)
                for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    v = w[0] + d[0], w[1] + d[1]
                    # altura alta e uniforme é galpão ou loja grande: fica inteiro. Casario baixo só junta duas células
                    if v in cel and v not in dono and abs(cel[v] - ref) < (.9 if ref < 14 else .2 * ref) and (ref > 5.6 or len(meu) + len(fila) < 2):
                        dono[v] = len(grupos)
                        fila.append(v)
            grupos.append((meu, float(np.mean([cel[w] for w in meu]))))
        if len(grupos) < 2 and len(cel) > .8 * n[0] * n[1]:
            return None
        da, db, saida = (a1 - a0) / n[0], (b1 - b0) / n[1], []
        for meu, alt in grupos:
            u = shapely.union_all([shapely.box(a0 + w[0] * da, b0 + w[1] * db, a0 + (w[0] + 1) * da, b0 + (w[1] + 1) * db) for w in meu])
            u = shapely.transform(u, lambda q: np.c_[q[:, 0] * c - q[:, 1] * e, q[:, 0] * e + q[:, 1] * c])
            saida += [(r, alt) for r in partes(limpo(u).intersection(g)) if r.area > 22]
        return saida

    def refinar(s, pols, dados, medido, refeita):
        """pols/dados/medido como em predios(): devolve pols e alturas. dados > 0: altura ou andares do OSM."""
        n0 = len(pols)
        pols, H, osm = list(pols), [d or m for d, m in zip(dados, medido)], [bool(d) for d in dados]
        est = lambda p: 2.8 if p.area < 25 else 5.8 if p.area < 105 else 8.9 if p.area < 240 else 13.
        vivo = [True] * n0
        arv = shapely.STRtree(pols)
        fora = lambda g: refeita is not None and refeita.intersects(g) or s.protegido(g)
        # 1. torres
        for mancha, pico in s.torres():
            if not s.dentro(mancha) or fora(mancha):
                continue
            pico = real(pico)
            ks = [int(k) for k in arv.query(mancha, predicate='intersects') if vivo[k]]
            ks += [k for k in range(n0, len(pols)) if vivo[k] and pols[k].intersects(mancha)]
            inter = {k: pols[k].intersection(mancha).area for k in ks}
            coberto = sum(inter.values())
            agora = sum(inter[k] * (H[k] or est(pols[k])) for k in ks) / mancha.area
            if coberto > .6 * mancha.area and agora > pico - max(5.5, .24 * pico):
                s.conta['iguais'] += 1
                continue
            k = max(ks, key=lambda k: inter[k] / (pols[k].area + mancha.area - inter[k]), default=None)
            if k is not None and inter[k] / (pols[k].area + mancha.area - inter[k]) > .45:
                if pico > (H[k] or est(pols[k])) and not (osm[k] and pico < 1.4 * H[k]):
                    H[k], osm[k] = pico, True
                    s.conta['altura'] += 1
                continue
            perto = [q for q in arv.query(mancha.buffer(30)) if pols[q].area > 60]
            t = s.reto(mancha, eixo(pols[max(perto, key=lambda q: pols[q].area / (6 + pols[q].distance(mancha)))]) if perto else eixo(mancha))
            for k in ks:
                resto = pols[k].difference(t)
                if resto.area < 30 or resto.area < .35 * pols[k].area:
                    vivo[k] = False
                elif resto.area < pols[k].area - 4:
                    ps = [p for p in partes(resto.buffer(-1).buffer(1, join_style='mitre').intersection(resto)) if p.area > 22]
                    vivo[k] = False
                    for p in ps:
                        q = s.pontos(p)[2]
                        pols.append(p), H.append(real(np.median(q)) if len(q) > 20 and np.median(q) > 2.4 else H[k]), osm.append(False), vivo.append(True)
            pols.append(t), H.append(pico), osm.append(True), vivo.append(True)
            s.conta['torres'] += 1
        # 2. quadras fundidas e alturas que mudaram
        for k in range(len(pols)):
            g = pols[k]
            if not vivo[k] or osm[k] or g.area < 40 or fora(g) or not s.dentro(g):
                continue
            q = s.pontos(g.buffer(-1.2) if g.area > 90 else g)
            if q.shape[1] < 25:
                continue
            cheio = (q[3] > .4) & (q[2] > 2)
            if g.area > 420 and cheio.any() and (np.subtract(*np.quantile(q[2][cheio], [.92, .08])) > 2.4 or cheio.mean() < .8):
                lotes = s.lotear(g)
                if lotes and len(lotes) > 1:
                    vivo[k] = False
                    for p, h in lotes:
                        pols.append(p), H.append(real(h)), osm.append(True), vivo.append(True)
                    s.conta['lotes'] += 1
                    continue
            if cheio.mean() > .6:
                novo = real(np.quantile(q[2][cheio], .7))
                if not H[k] or novo > H[k] + max(5, .3 * H[k]):
                    H[k] = novo
                    s.conta['altura'] += 1
        # 3. o que a base vê e o mapa não tinha
        cobre = np.zeros(s.H.shape, bool)
        tem = [p.buffer(2.5) for p, v in zip(pols, vivo) if v]
        if tem:
            cobre = rasterize(tem, out_shape=s.H.shape, transform=s.aff, dtype='uint8').astype(bool)
        for m in s.manchas((s.P > .55) & (s.H > 2.6) & ~cobre):
            for g in partes(m.buffer(-2.2).buffer(2.2, join_style='mitre')):
                if g.area < 45 or not s.dentro(g) or fora(g):
                    continue
                perto = [q for q in arv.query(g.buffer(30)) if pols[q].area > 50]
                ang = eixo(pols[min(perto, key=lambda q: pols[q].distance(g))]) if perto else eixo(g)
                l = s.lotear(g, ang) if g.area > 420 else None
                if not l:
                    r = s.reto(g, ang)
                    h = s.pontos(g)[2]
                    l = [(r if g.area < 420 or g.area / g.minimum_rotated_rectangle.area > .75 else g.simplify(1.2), float(np.quantile(h, .7)))]
                for p, h in l:
                    pols.append(p), H.append(real(h)), osm.append(True), vivo.append(True)
                    s.conta['novos'] += 1
        fica = [k for k in range(len(pols)) if vivo[k]]
        return [pols[k] for k in fica], [H[k] for k in fica]


if __name__ == '__main__':
    for nome in sys.argv[1:] or [f'{a}_{b}' for a, b in sorted(AREAS)]:
        h, p = base(tuple(map(int, nome.split('_'))))
        print(nome, 'cobertura de prédio %.0f%%' % (100 * (p > .5).mean()), 'p99 %.0f m' % np.quantile(h[p > .5], .99))
