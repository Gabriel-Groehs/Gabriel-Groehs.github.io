"""Vida no mar da Ilha real: cais e rotas dos navios, circuitos de barcos e jet skis, guarda-sóis.

Uso: python scripts/manezinho/ilha/mar.py   (~1 min, depois de gerar_ladrilhos.py)
Sai em assets/manezinho/ilha/mar.js (window.MTAIlhaMar), já em coordenadas do jogo (x + 32000).
"""
import json
import math

import numpy as np
from rasterio import Affine
from rasterio.features import shapes
import shapely
from shapely.geometry import LineString, Point, shape

import gerar_ladrilhos as g
from mar_base import carregar

OX = 32000
# id: (perto de, lado da terra, folga do casco em x, comprimento)
CAIS = {'floripa-atlantico': ((-950, -1950), 10.7 + 1.55, 58), 'costa-esmeralda': ((2900, -10000), 10.7 * 1.13 + 1.55, 64),
        'catamara-beiramar': ((-1000, -1450), 7.45 + 1.25, 20), 'cargueiro-sao-jose': ((-700, 1700), 9.1 * 1.1 + 1.25, 42),
        'catamara-baia-sul': ((-2600, 12000), 7.45 + 1.25, 20)}
FUNDEIO = {'cargueiro-ilha-sul': (3500, -20200), 'cargueiro-beiramar': (17150, -17750), 'catamara-lagoa': (9700, 0), 'catamara-ingleses': (16450, -17950), 'catamara-estreito': (4500, -19500), 'guarda-da-baia': (-1500, -1900),
           'patrulha-beiramar': (-1800, -3000), 'corveta-baia-sul': (13500, -500)}
ROTAS = {
    'floripa-atlantico': [(-1000, -2500), (-1000, -3300), (-300, -4000), (800, -4800), (700, -6000), (0, -7200), (-1200, -7500), (-2000, -6000), (-2200, -4500), (-2000, -3400), (-1700, -2600), (-1250, -2050)],
    'cargueiro-sao-jose': [(-900, 2300), (-1500, 3000), (-2200, 3900), (-2600, 3200), (-2900, 2500), (-2400, 2000), (-1600, 1500), (-1000, 1450)],
    'catamara-baia-sul': [(-2900, 11400), (-3100, 10400), (-3300, 9300), (-3700, 9900), (-3700, 11500), (-3500, 12700), (-3000, 12500)],
    'cargueiro-ilha-sul': [(5000, -21800), (7000, -22000), (8600, -21200), (8500, -20500), (7900, -20300), (7300, -21000), (6000, -21600), (4200, -21300), (3000, -20600)],
    'catamara-estreito': [(5200, -19900), (6300, -20700), (7600, -21100), (9000, -20700), (9600, -20100), (8800, -20550), (7400, -20900), (6000, -20400), (4900, -19900)],
    'catamara-lagoa': [(9700, -900), (9600, -1500), (9480, -2200), (9560, -3000), (9300, -3800), (9000, -4200), (9100, -3500), (9400, -2900), (9400, -2250), (9450, -1500), (9400, -700), (9450, 200)],
    'catamara-ingleses': [(16000, -18700), (16200, -19400), (17000, -19800), (17500, -19400), (17200, -18600)],
    'patrulha-beiramar': [(-1400, -4200), (-200, -6600), (800, -6800), (400, -7800), (-1200, -8600), (-2000, -7000), (-2400, -5200), (-2400, -4000)],
    'corveta-baia-sul': [(13800, 1200), (13300, 2800), (14000, 3200), (14500, 1200), (14200, -800)]}


NOMES = {'cargueiro-beiramar': 'Cargueiro dos Ingleses', 'cargueiro-sao-jose': 'Cargueiro Baía Sul', 'catamara-estreito': 'Catamarã Norte da Ilha', 'catamara-lagoa': 'Catamarã da Lagoa',
         'catamara-ingleses': 'Catamarã dos Ingleses', 'patrulha-beiramar': 'Patrulha Baía Norte', 'corveta-baia-sul': 'Corveta Costa Leste'}


def curva(p):
    """A mesma curva suave que o jogo usa para navegar (Catmull-Rom fechada)."""
    p = np.array(p, float)
    n, t = len(p), np.arange(16)[:, None] / 16
    q = []
    for i in range(n):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.vstack(q)


def main():
    ctx, R, terra, dist = carregar()
    longe = lambda x, z: float(dist[int((z - R.z0) // 25), int((x - R.x0) // 25)])
    alt = lambda x, z: float(R.h[round((z - R.z0) / g.PASSO), round((x - R.x0) / g.PASSO)])
    navios, falhas = {}, 0
    for nome, ((ax, az), folga, meio) in CAIS.items():
        melhor = None
        for z in range(az - 900, az + 901, 20):
            for x in range(ax - 500, ax + 501, 10):
                casco = [alt(x + a, z + b) for a in (-13, 0, 13) for b in range(-meio, meio + 1, 8)]
                if max(casco) > -2 or any(abs(x + OX - n['x']) < 150 and abs(z - n['z']) < meio + n['meio'] + 25 for n in navios.values()):
                    continue
                ini = x + folga
                fim = next((ini + s for s in range(2, 220) if alt(ini + s, z) > .66), None)
                if fim is None or alt(fim + 11, z) > 4.6 or alt(fim + 11, z) < .7:
                    continue
                nota = (fim - ini) + math.hypot(x - ax, z - az) * .12
                if fim - ini > 30 and (melhor is None or nota < melhor[0]):
                    melhor = (nota, x, z, fim + 1)
        if not melhor:
            raise SystemExit('sem cais para ' + nome)
        _, x, z, fim = melhor
        h = round(min(5.1, max(2.45, alt(fim, z) + .35)), 2)
        navios[nome] = {'x': x + OX, 'z': z, 'cais': [round(fim + OX, 1), h, round(alt(fim + 9, z) + .1, 2)], 'meio': meio}
        print(f'{nome:20} cais em ({x}, {z}), {fim - x:.0f} m até a terra')
    for n in navios.values():
        del n['meio']
    for nome, (x, z) in FUNDEIO.items():
        navios[nome] = {'x': x + OX, 'z': z}
        fundo = max(alt(x + a, z + b) for a in (-14, 0, 14) for b in range(-56, 57, 8))
        falhas += fundo > -.6
        print(f'{nome:20} ao largo, {longe(x, z):.0f} m da terra, {-fundo:.1f} m de água', '  RASO' if fundo > -.6 else '')
    for nome, r in ROTAS.items():
        n = navios[nome]
        r = [(n['x'] - OX, n['z']), *r]
        c = curva(r)
        perto = [(round(x), round(z), longe(x, z)) for x, z in c if longe(x, z) < 110 and math.hypot(x - r[0][0], z - r[0][1]) > 260]
        if perto:
            falhas += 1
            print('  ROTA PERTO DEMAIS', nome, perto[:4])
        raso = [(round(x), round(z)) for x, z in c if alt(x, z) > -.6]
        if raso:
            falhas += 1
            print('  ROTA RASA', nome, raso[:4])
        n['rota'] = [[x + OX, z] for x, z in r]
        print(f'{nome:20} rota de {np.hypot(*np.diff(c, axis=0).T).sum() / 1000:.1f} km, a pelo menos {min(longe(x, z) for x, z in c):.0f} m da terra')
    for nome, n in navios.items():
        if nome in NOMES:
            n['nome'] = NOMES[nome]
    # barcos: vai e volta a ~110 e ~190 m da margem, em trechos de ~600 m, onde há ruas ou praia por perto
    vias = shapely.STRtree([LineString(v['p']) for v in ctx['vias'] if v['tipo'] <= 2])
    aff = Affine(25, 0, R.x0, 0, 25, R.z0)
    solo = shapely.union_all([shape(s) for s, v in shapes(terra.astype('uint8'), mask=terra, transform=aff) if v and shape(s).area > 2e4]).simplify(20)
    X1, Z1 = R.x0 + (R.nx - 1) * g.PASSO - 100, R.z0 + (R.nz - 1) * g.PASSO - 100      # beira do relevo
    circuitos = []
    margem = solo.buffer(120)
    for pol in shapely.get_parts(margem):
        for k, anel in enumerate([pol.exterior, *pol.interiors]):
            if anel.length < 900:
                continue
            anel = LineString(anel.coords).simplify(12)
            n = max(1, round(anel.length / 640))
            for i in range(n):
                a, b = anel.length * i / n, anel.length * (i + 1) / n
                s = np.arange(a + 20, b - 20, 85.)
                p = shapely.get_coordinates(shapely.line_interpolate_point(anel, s))
                q = shapely.get_coordinates(shapely.line_interpolate_point(anel, s + 1))
                campeche = len(p) and math.hypot(p[0][0] - 8000, p[0][1] - 11050) < 1200          # ilha sem ruas, mas cheia de barcos
                if len(p) < 4 or not campeche and not len(vias.query(Point(p[len(p) // 2]), predicate='dwithin', distance=420)):
                    continue
                d = q - p
                nrm = np.c_[d[:, 1], -d[:, 0]]
                fora = max((1, -1), key=lambda sg: sum(longe(*np.clip(c, [R.x0, R.z0], [X1, Z1])) for c in p + nrm * sg * 70))
                volta = (p + nrm * fora * 70)[::-1]
                laco = [c for c in np.vstack([p, volta]) if R.x0 + 200 < c[0] < X1 - 100 and R.z0 + 200 < c[1] < Z1 - 100 and longe(*c) >= 75]
                if len(laco) < 7:
                    continue
                cx, cz = np.mean(laco, 0)
                tipo = 0 if k and Point(cx, cz).distance(Point(8000, 500)) < 9000 and 6500 < cx < 11500 else 1 if cz < -17500 else 2 if cx < 2800 else 3
                circuitos.append([tipo, [round(float(v)) + (0 if j % 2 else OX) for c in laco for j, v in enumerate(c)]])
    print(len(circuitos), 'circuitos de barco:', np.bincount([c[0] for c in circuitos]).tolist(), '(lagoa, norte, baías, mar aberto)')
    # guarda-sóis: duas filas na areia das praias urbanas, fora do calçadão
    casas = shapely.STRtree([LineString(v['p']) for v in ctx['vias'] if v['tipo'] <= 3])
    passeio = shapely.STRtree([LineString(v['p']) for v in ctx['vias'] if v.get('piso') == 4])
    ale = np.random.default_rng(7)
    sois = []
    for nome, pol in praias():
        for ring in shapely.get_parts(pol.buffer(-9).boundary):
            for faixa in (0, 7.5):
                linha = ring if not faixa else pol.buffer(-9 - faixa).boundary
                for parte in shapely.get_parts(linha) if faixa else [ring]:
                    if parte.is_empty or parte.length < 30:
                        continue
                    s = np.arange(4, parte.length, 6.8) + ale.uniform(-1.7, 1.7, len(np.arange(4, parte.length, 6.8)))
                    p = shapely.line_interpolate_point(parte, s)
                    ok = np.zeros(len(p), bool)
                    ok[casas.query(p, predicate='dwithin', distance=170)[0]] = True
                    ok |= math.hypot(pol.centroid.x - 7850, pol.centroid.y - 11000) < 400               # praia da Ilha do Campeche
                    ok[passeio.query(p, predicate='dwithin', distance=6.5)[0]] = False
                    for c in shapely.get_coordinates(p[ok]):
                        x, z = c
                        if .45 < alt(x, z) < 2.6 and longe_da_agua(R, x, z) and ale.random() < .74:
                            sois.append((round(float(x), 1), round(float(z), 1)))
                if not faixa and ring is not shapely.get_parts(pol.buffer(-9).boundary)[-1]:
                    break
    vistos, limpos = set(), []
    for x, z in sois:
        if (k := (round(x / 4), round(z / 4))) not in vistos:
            vistos.add(k)
            limpos.append((x, z))
    ladr = {}
    for x, z in limpos:
        ladr.setdefault(f'{math.floor(x / g.LADO)}_{math.floor(z / g.LADO)}', []).extend([round(x % g.LADO, 1), round(z % g.LADO, 1)])
    print(len(limpos), 'guarda-sóis em', len(ladr), 'ladrilhos')
    arq = g.OUT / 'mar.js'
    arq.write_text('/* Gerado por scripts/manezinho/ilha/mar.py. Praias: © OpenStreetMap contributors (ODbL). */\nwindow.MTAIlhaMar=' + json.dumps({'navios': navios, 'circuitos': circuitos, 'sois': ladr}, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(arq.stat().st_size // 1000, 'KB;', falhas, 'rotas com problema')


def longe_da_agua(R, x, z):
    """Areia seca, com o mar a no máximo ~45 m."""
    j, i = round((z - R.z0) / g.PASSO), round((x - R.x0) / g.PASSO)
    return float(R.h[j - 9:j + 10, i - 9:i + 10].min()) < 0 < float(R.h[j - 1:j + 2, i - 1:i + 2].min())


def praias():
    from gerar_ladrilhos import ler_osm, poligonos
    for camada in CAMADAS:
        for e in ler_osm(camada):
            if e['tags'].get('natural') == 'beach':
                for p in poligonos(e):
                    p = p if p.is_valid else p.buffer(0)
                    for q in shapely.get_parts(p):
                        if q.geom_type == 'Polygon' and q.area > 2500:
                            yield e['tags'].get('name', ''), q


CAMADAS = ['areas']

if __name__ == '__main__':
    main()
