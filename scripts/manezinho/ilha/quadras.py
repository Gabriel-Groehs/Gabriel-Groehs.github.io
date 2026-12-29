"""Quadras retraçadas à mão pela foto de satélite, onde os contornos automáticos juntam o quarteirão num bloco só.

Usado por gerar_ladrilhos.predios(). Cada quadra tem um eixo próprio: origem O na rua, s ao longo dela, v para dentro do lote.
Os retângulos são os telhados lidos na foto; `pe` leva o telhado ao pé da parede (a foto é inclinada) e acerta a rua com o mapa.
"""
import math

import numpy as np
import shapely

# Barreiros, São José: Rua Santo Antônio entre os números 640 e 900 (em volta do Atlantis Residence)
SANTO_ANTONIO = {
    'O': (-5809.84, -2204.61), 's': (-.4743, .8804), 'v': (.8804, .4743), 'inclina': (-.175, .49), 'rua': 2.0,
    'area': [(-120, -76), (35, -78), (118, -36), (118, 4), (76, 88), (66, 104), (-120, 104)],
    'predios': [  # s0, s1, v0, v1, altura
        (-44, -33.5, 2, 22, 5), (-33, -25, 3, 19, 5.5), (-43, -33, 41, 57, 6), (-43, -33, 29, 40, 5), (-33, -24, 42, 58, 6), (-33, -24, 31, 39, 4), (-22.5, -14.5, 38, 54, 5.5), (-13.5, -4, 40, 59, 6),
        (-23, -13.5, 11, 29, 5.5), (0, 12, 36, 42, 4), (6, 22.5, 45, 60, 6), (19, 25, 35, 41, 3.5), (17.5, 26.5, 10, 24, 5.5), (27, 36, 1.5, 22.5, 6.5), (36, 45, 37.5, 52.5, 5.5), (45.5, 55.5, 40, 53, 5.5),
        (46, 55.5, 32, 39, 4), (56, 65.5, 32, 42.5, 5), (66, 75.5, 40, 57, 6), (66, 86, 26, 31, 3.5), (66.5, 76.5, 11, 25, 5.5), (77.5, 85.5, 42.5, 57, 6), (86, 95.5, 42, 55.5, 6), (86, 96, 6, 25.5, 6),
        (96.5, 103, 1, 13, 4), (86, 95, 30, 36, 4), (96, 105.5, 24, 36, 4), (96, 104, 41, 55, 6), (115, 131, -16, 2, 40),
        (-72, -63, -27.5, -14, 6), (-72.5, -63, -40, -28, 4.5), (-72.5, -63, -59, -45, 5), (-61, -52, -28, -14, 5.5), (-50.5, -37.5, -22, -13, 5.5), (-51, -37.5, -30, -22.5, 3.5), (-35.5, -25.5, -29, -9.5, 6),
        (-23.5, -14, -29.5, -15, 6), (-13.5, -2.5, -27, -13, 6), (-62.5, -51, -51, -40, 5), (-50, -32, -46, -32, 5), (-25, -14.5, -40, -31, 4), (10, 32.5, -25, -14, 6), (0, 9, -25, -14, 4.5), (-104, -86, -60, -40, 45),
        (-73.5, -64, 90.5, 105, 6), (-73.5, -64, 74, 86, 6), (-63, -53, 74.5, 94, 6), (-53, -44, 75, 94.5, 6), (-43.5, -34, 71.5, 94.5, 5), (-33.5, -24.5, 74, 97.5, 6), (-23.5, -14.5, 72.5, 90, 5), (-14, -4, 91, 104, 6),
        (-14, -4, 73, 90.5, 5.5), (-97.5, -88, 75.5, 89.5, 6), (-107.5, -98, 77, 98, 6), (-117, -108, 76, 91, 6), (-97, -89.5, 90.5, 102, 6), (-108, -98, 40.5, 57.5, 6), (-97.5, -88, 40.5, 58, 6),
        (-107.5, -98, 30.5, 38, 5), (-98, -88, 30, 38, 5), (-117.5, -106, 6, 25, 6), (-102, -89, 4.5, 17, 6.5), (-98, -89, 18, 29, 5), (-117, -108, 32.5, 57.5, 5),
        (6, 15, 78, 89, 6), (18, 24.5, 80, 102, 5), (25.5, 35.5, 87.5, 100, 6), (29.5, 35.5, 75.5, 86, 5), (36, 45, 74.5, 96, 5), (55.5, 65, 74.5, 92.5, 6), (66, 75, 74.5, 90, 6),
        (0, 26, -76, -46, 12), (40, 61, -52, -39, 7), (40, 60, -75, -52.5, 7), (27.5, 38, -55, -40.5, 6), (77, 96, -48, -28, 6), (97, 106, -46, -30, 6), (106.5, 115, -36, -22.5, 6),
        (-49, -31, -77, -58, 6), (-30, -21, -67, -54, 5), (-20, -7, -71, -54, 7),
    ],
}
QUADRAS = [SANTO_ANTONIO]


def _no(q, pts):
    return np.array(q['O']) + np.outer([p[0] for p in pts], q['s']) + np.outer([p[1] for p in pts], q['v'])


def area(q):
    return shapely.Polygon(_no(q, q['area']))


def predios(q):
    for s0, s1, v0, v1, h in q['predios']:
        a, b = q['inclina'][0] * h, q['inclina'][1] * h + q['rua']
        yield shapely.Polygon(_no(q, [(s0 + a + .15, v0 + b), (s1 + a - .15, v0 + b), (s1 + a - .15, v1 + b), (s0 + a + .15, v1 + b)])), h


def trocar(osm, b, bloco):
    """Tira o que o mapa tinha na quadra e põe o retraçado; osm: [(polígono, altura)]. Devolve a lista e a área já resolvida."""
    x0, z0 = b[0] * bloco, b[1] * bloco
    quadro, usadas = shapely.box(x0, z0, x0 + bloco, z0 + bloco), []
    for q in QUADRAS:
        g = area(q)
        if g.intersects(quadro):
            usadas.append(g)
            osm = [(p, h) for p, h in osm if not g.contains(p.representative_point())] + list(predios(q))
    return osm, shapely.union_all(usadas) if usadas else None
