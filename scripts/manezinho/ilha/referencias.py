"""Plantas dos lugares de referência com modelo próprio (assets/manezinho/ilha-referencias.js).

Uso: python scripts/manezinho/ilha/referencias.py     (depois de gerar_ladrilhos.py; ~40 s)

Cada item: [id, x, z, meio-comprimento, meia-largura, ângulo, chão, desnível, [contorno (s, f) ...], altura medida (só nos "vi-" novos)]
s corre no comprimento (ângulo a partir de +x) e f na largura; f positivo olha para `frente` (a rua ou o pátio de entrada).
"""
import json
import math

import numpy as np
import rasterio
import shapely
from rasterio.warp import transform

from baixar_fontes import ler_osm
from gerar_ladrilhos import BLOCO, E0, FONTE, N0, OUT, poligonos
from postos import altura

# id: (ids do OSM, frente: direção aproximada para onde o lado f+ olha)
ITENS = {
    'scarpelli': ([4116125], (-.85, -.53)), 'ressacada': ([4175753], (-1, 0)), 'aeroporto': ([628144667], (-.54, .84)), 'rodoviaria': ([35165963], (.23, -.97)),
    'centrosul': ([129944788], (.7, -.7)), 'alesc': ([984542888], (.715, -.7)), 'caridade': ([43719814], (-.7, -.7)), 'caridade2': ([983443008], (-.9, .4)),
    'ticen-a': ([686682864], (.9, -.4)), 'ticen-b': ([626775215], (.9, -.4)), 'ticen-c': ([686682862], (.9, -.4)), 'ticen-d': ([626775218], (.9, -.4)),
    'forte-capela': ([231768860], (0, 1)), 'forte-casa': ([231768861], (-.9, .4)), 'forte-quartel': ([231768863], (1, 0)), 'forte': ([211031631], (0, 1)),
    'havan-1': ([139192233], None), 'havan-2': ([153586944], (.287, .958)), 'havan-3': ([198072482], (.213, .977)), 'havan-4': ([303950681], None), 'havan-5': ([126404939], (0, -1)),
    # São José (o Hospital Regional não tem planta no OSM: o bloco das enfermarias foi medido na foto aérea)
    'sj-itaguacu': ([120435564], (-1, .13)), 'sj-continente': ([230696281], (.73, .68)), 'sj-mundocar': ([218129591], (-.77, -.64)), 'sj-leroy': ([403862022], (.73, .68)), 'sj-prefeitura': ([310703976], (1, -.2)),
    'sj-unimed': ([325349338], None), 'sj-regional': ([(-8212.6, 1134), (-8196, 1125), (-8124, 1213), (-8140.3, 1222.5)], (.77, -.63)),
    # shoppings da Ilha com galeria aberta
    'sh-villa': ([72944851], (.899, -.439)), 'sh-floripa': ([78063512], (.754, .656)), 'sh-trindade': ([129453067], (-.961, .276)),
    # os mais visitados com feitio próprio (ilha-visitados.js)
    'vi-cic': ([2998122], None), 'vi-reitoria': ([43231321], (-1, -.1)),
    'vi-ceisa': ([233660328], (0, -1)), 'vi-camara': ([223216077], (-.36, .93)), 'vi-biblioteca': ([173199450], (.56, -.83)), 'vi-prefeitura': ([239697712], (-.51, .86)),
    'vi-tcontas': ([130560296], (-.67, .74)), 'vi-tcontas-torre': ([312105187], (-.67, .74)), 'vi-tj1': ([135576053], (-.74, -.67)), 'vi-tj2': ([135576050], (-.73, -.68)),
    'vi-eventos': ([311192205], (-1, 0)), 'vi-ufsc-eventos': ([43231293], (.14, -.99)), 'vi-bu': ([2323969], (-.99, -.11)), 'vi-marque': ([43231233], (.68, -.73)),
    # terminais de bairro, com a mesma cobertura do TICEN
    'tt-titri': ([177318246], None), 'tt-tican': ([(9417, -15864.4), (9444.2, -15975.9), (9455, -15973.3), (9427.4, -15861.9)], None), 'tt-tilag': ([141901556], None),
    # Ilha do Campeche: os dois restaurantes e a casa de apoio, de frente para a praia
    'ic-restaurante-1': ([555573866], (-1, -.2)), 'ic-restaurante-2': ([555573867], (-1, 0)), 'ic-apoio': ([555573865], (-1, 0)),
}

# nível da entrada; o levantamento é anterior ao Continente Shopping, cujo morro foi cortado num platô
COTA = {'sj-continente': 24., 'sj-leroy': 24., 'sj-itaguacu': 14.1, 'sj-unimed': 6.7}


def medida(p):
    """Altura do levantamento (MDS - MDT) dentro da planta: quantil 65%, como nos prédios comuns."""
    g, x0, z0, x1, z1 = p.buffer(-1), *p.bounds
    X, Z = (v.ravel() for v in np.meshgrid(np.arange(x0, x1, 2.), np.arange(z0, z1, 2.)))
    k = shapely.contains_xy(g, X, Z)
    X, Z, q = X[k], Z[k], []
    for i, j in {(int(a), int(b)) for a, b in zip(X // BLOCO, Z // BLOCO)}:
        m = (X // BLOCO == i) & (Z // BLOCO == j)
        v = []
        for camada in ('mds', 'mdt'):
            with rasterio.open(FONTE / f'{camada}/{i}_{j}.tif') as src:
                a, b = transform('EPSG:32722', src.crs, list(E0 + X[m]), list(N0 - Z[m]))
                v.append(np.array([w[0] for w in src.sample(zip(a, b))]))
        q.append((v[0] - v[1])[v[1] > .01])
    q = np.concatenate(q)
    return round(float(np.quantile(q, .65)), 1) if len(q) else 0


def main():
    porid, vias = {}, []
    for c in ('edificios', 'comercio'):
        for e in ler_osm(c):
            if poligonos(e):
                porid.setdefault(e['id'], shapely.union_all(poligonos(e)))
    from baixar_fontes import xz
    for e in ler_osm('vias'):
        if e.get('tags', {}).get('highway') in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary') and e.get('geometry'):
            vias.append(shapely.LineString(np.array(xz(e['geometry'])).reshape(-1, 2)))
    arv = shapely.STRtree(vias)
    saida = []
    for nome, (ids, frente) in ITENS.items():
        p = shapely.Polygon(ids) if isinstance(ids[0], tuple) else shapely.union_all([porid[i] for i in ids])
        if p.geom_type != 'Polygon':
            p = max(p.geoms, key=lambda g: g.area)
        c = np.array(p.minimum_rotated_rectangle.exterior.coords)[:4]
        lados = [c[1] - c[0], c[2] - c[1]]
        L = max(lados, key=lambda v: np.hypot(*v))
        W = min(lados, key=lambda v: np.hypot(*v))
        o = c.mean(0)
        if frente is None:
            v = vias[arv.nearest(shapely.Point(o))]
            q = np.array(v.interpolate(v.project(shapely.Point(o))).coords[0])
            frente = q - o
        # a Havan tem a fachada no lado que mais olha para a rua, mesmo que seja o curto
        if nome.startswith('havan') and abs(np.dot(L / np.hypot(*L), frente)) > abs(np.dot(W / np.hypot(*W), frente)):
            L, W = W, L
        t = L / np.hypot(*L)
        n = np.array([-t[1], t[0]])
        if np.dot(n, frente) < 0:
            t, n = -t, -n
        hl, hw = np.hypot(*L) / 2, np.hypot(*W) / 2
        proprio = nome.startswith('vi-') and nome not in ('vi-cic', 'vi-reitoria')
        if proprio:       # eixos pela aresta que olha para `frente`; caixa medida nesses eixos
            v = np.array(shapely.geometry.polygon.orient(p.simplify(.6)).exterior.coords)
            d = np.diff(v, axis=0)
            c = np.hypot(*d.T)
            m = np.c_[d[:, 1], -d[:, 0]] / c[:, None]
            n = m[np.argmax((m @ np.array(frente)) * 40 + np.minimum(c, 30))]
            t = np.array([n[1], -n[0]])
            a, b = (v - o) @ t, (v - o) @ n
            o = o + t * (a.max() + a.min()) / 2 + n * (b.max() + b.min()) / 2
            hl, hw = (a.max() - a.min()) / 2, (b.max() - b.min()) / 2
        hs = [altura(*(o + t * a + n * b)) for a in np.linspace(-hl, hl, 11) for b in np.linspace(-hw, hw, 9)]
        if None in hs:
            print(nome, 'fora do mapa')
            continue
        if proprio:       # o piso é o da calçada, em frente ao maior trecho de fachada
            k = [i for i in range(len(c)) if m[i] @ n > .95 and ((v[i] + v[i + 1]) / 2 - o) @ n > hw - 12]
            k = max(k, key=lambda i: c[i])
            w = (v[k] + v[k + 1]) / 2 + n * 2.5
            COTA[nome] = altura(*w)
        r = lambda g: [[round(float(np.dot(q - o, t)), 1), round(float(np.dot(q - o, n)), 1)] for q in np.array(g.coords)[:-1]]
        s = shapely.orient_polygons(p.simplify(.6)) if hasattr(shapely, 'orient_polygons') else shapely.geometry.polygon.orient(p.simplify(.6))
        saida.append([nome, round(float(o[0]), 1), round(float(o[1]), 1), round(float(hl), 1), round(float(hw), 1), round(math.atan2(t[1], t[0]), 4), round(COTA.get(nome, float(np.median(hs))), 2), round(float(max(hs) - min(hs)), 1), [r(s.exterior), *(r(i) for i in s.interiors)], *([medida(p)] if proprio else [])])
        print(nome, saida[-1][1:8], [len(k) for k in saida[-1][8]])
    alvo = OUT / 'referencias.js'
    alvo.write_text('/* Gerado por scripts/manezinho/ilha/referencias.py. © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis. */\nwindow.MTAIlhaReferenciasDados=' + json.dumps(saida, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(alvo, alvo.stat().st_size)


if __name__ == '__main__':
    main()
