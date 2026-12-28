"""Lotes dos postos de gasolina da Floripa completa, a partir das coberturas do OSM.

Uso: python scripts/manezinho/ilha/postos.py     (depois de gerar_ladrilhos.py)

Escreve assets/manezinho/ilha/postos.js:
  [nome, marca, x, z, meio-comprimento, meia-largura, ângulo, folga do lote, y ou null, borda]
Os postos sem bandeira conhecida em PRIMOS passam a ser da rede Posto Primos, a pedido do autor do jogo.
"""
import base64
import gzip
import json
import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from baixar_fontes import ler_osm, xz
from gerar_ladrilhos import LADO, N, OUT, PASSO, UNID

PRIMOS = {'WDCom', 'Nico', 'Nine', 'Novo Tempo', 'Posto Mega', 'Rede Petrol', 'Posto Carioni', 'Posto Santanna', 'Posto Rio Vermelho', 'Posto Canas Jurê', 'Posto Avenida', 'Posto Cavalheiro', 'Posto Marquinho',
          'Posto Nine', 'Big Posto', 'Delta', 'VP', 'Posto Shark', 'Posto Areias', 'Posto Continente', 'Posto Praianos'}
MARCAS = (('galo', 'galo'), ('primo', 'primos'), ('shell', 'shell'), ('ipiranga', 'ipiranga'), ('petro', 'br'), ('angeloni', 'angeloni'))
_h = {}


def altura(x, z):
    """Relevo do ladrilho no ponto (sem os 7 cm do piso)."""
    i, j = math.floor(x / LADO), math.floor(z / LADO)
    if (i, j) not in _h:
        p = OUT / 't' / f'{i}_{j}.js'
        if not p.exists():
            return None
        b = gzip.decompress(base64.b64decode(p.read_text(encoding='ascii').split('"')[3]))
        n = int(np.frombuffer(b[:4], '<u4')[0])
        s = json.loads(b[4:4 + n])['s']['h']
        _h[i, j] = np.frombuffer(b[4 + n + s[1]:4 + n + s[1] + s[2]], '<' + s[0]).reshape(N, N) * UNID
    h, u, v = _h[i, j], (x - i * LADO) / PASSO, (z - j * LADO) / PASSO
    a, b = min(int(u), N - 2), min(int(v), N - 2)
    f, g = u - a, v - b
    return float(h[b, a] * (1 - f) * (1 - g) + h[b, a + 1] * f * (1 - g) + h[b + 1, a] * (1 - f) * g + h[b + 1, a + 1] * f * g)


def ret(x, z, hl, hw, ang):
    c, s = math.cos(ang), math.sin(ang)
    return Polygon([(x + a * c - b * s, z + a * s + b * c) for a, b in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))])


def main():
    D = (OUT / 'grafo.js').read_text(encoding='utf-8')
    D = json.loads(D[D.index('=') + 1:].rstrip().rstrip(';'))
    linhas, meia = [], []
    for t in D['trechos']:
        if t[3] <= 2:                               # as vias de serviço (3) são os acessos do próprio posto
            meio = np.reshape(t[8], (-1, 2)).tolist() if len(t) > 8 else []
            linhas.append(LineString([D['nos'][t[0]][:2], *meio, D['nos'][t[1]][:2]]))
            meia.append(t[2] / 2)
    ruas = shapely.STRtree(linhas)
    tetos = [Polygon(xz(e['geometry'])) for e in ler_osm('edificios') if e.get('geometry') and len(e['geometry']) > 3 and (e['tags'].get('building') in ('roof', 'canopy') or e['tags'].get('amenity') == 'fuel')]
    arv = shapely.STRtree(tetos)
    saida, usados = [], []
    fontes = [e for e in ler_osm('comercio') + ler_osm('pontos') if e['tags'].get('amenity') == 'fuel']
    fontes.sort(key=lambda e: e['tags'].get('name', 'Posto de combustível') == 'Posto de combustível')
    for e in fontes:
        nome = e['tags'].get('name', '').strip() or 'Posto'
        if 'Eletroposto' in nome or 'Motorhome' in nome:
            continue
        p = xz([e] if 'lon' in e else e['geometry'])
        area = Polygon(p) if len(p) > 3 else Point(*p[0]).buffer(9)
        k = [i for i in arv.query(area.buffer(6), predicate='intersects') if tetos[i].area > 60]
        k = max(k, key=lambda i: tetos[i].intersection(area).area * 9 + min(tetos[i].area, 500)) if k else None
        if k is not None and tetos[k].area < 1000:
            r = np.array(tetos[k].minimum_rotated_rectangle.exterior.coords)
            a, b = np.hypot(*(r[1] - r[0])) / 2, np.hypot(*(r[2] - r[1])) / 2
            ang = math.atan2(*((r[1] - r[0]) if a >= b else (r[2] - r[1]))[::-1])
            hl, hw, (x, z) = max(a, b), min(a, b), r[:4].mean(0)
        else:
            x, z = area.centroid.coords[0]
            q = linhas[ruas.nearest(Point(x, z))].coords
            ang, hl, hw = math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]), 9.5, 5.5
        hl, hw = min(16, max(5, hl)), min(9.5, max(3.6, hw))
        if any(math.hypot(x - u, z - v) < 18 for u, v in usados):
            continue
        # quanto sobra até a pista mais próxima (o grafo é em reta: 1,2 m de margem)
        for _ in range(24):
            R = ret(x, z, hl, hw, ang)
            livre, i = min(((linhas[i].distance(R) - meia[i] - .4, i) for i in ruas.query(R.buffer(30), predicate='intersects')), default=(20, 0))
            if livre >= .4:
                break
            # em cima da pista: encolhe até o mínimo e se afasta da rua
            hl, hw = max(5, hl - .2), max(3.4, hw - .2)
            q = shapely.shortest_line(Point(x, z), linhas[i]).coords
            d = math.dist(*q) or 1
            x, z = x + (q[0][0] - q[1][0]) / d * .3, z + (q[0][1] - q[1][1]) / d * .3
        folga = max(.2, min(3.2, livre - 1))
        borda = max(1, min(6, livre - folga))
        c, s = math.cos(ang), math.sin(ang)
        hs = [altura(x + a * c - b * s, z + a * s + b * c) for a in np.linspace(-hl - folga, hl + folga, 9) for b in np.linspace(-hw - folga, hw + folga, 7)]
        if any(h is None for h in hs):
            continue
        usados.append((x, z))
        marca = 'primos' if nome in PRIMOS else next((m for texto in (nome, e['tags'].get('brand', '')) for t, m in MARCAS if t in texto.lower() or m == 'br' and texto == 'BR'), 'livre')
        titulo = {'primos': 'Posto Primos', 'galo': 'Posto Galo'}.get(marca, nome)
        saida.append([titulo, marca, *(round(float(v), 2) for v in (x, z, hl, hw)), round(ang, 4), round(folga, 1), None if max(hs) - min(hs) < .12 else round(float(np.median(hs)) + .07, 2), round(borda, 1), round(max(hs) - min(hs), 1), round(livre, 1)])
    from collections import Counter
    print(len(saida), 'postos', Counter(q[1] for q in saida))
    print('desnível > 1,2 m:', [(q[0], q[10], q[11]) for q in saida if q[10] > 1.2])
    print('em cima da pista:', [(q[0], q[2], q[3], q[11]) for q in saida if q[11] < 0])
    txt = json.dumps([q[:10] for q in saida], ensure_ascii=False, separators=(',', ':'))
    (OUT / 'postos.js').write_text(f'/* Gerado por scripts/manezinho/ilha/postos.py. Coberturas: OpenStreetMap (ODbL). */\nwindow.MTAIlhaPostosDados={txt};\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
