"""Fontes públicas do mapa do Vale dos Sinos: Novo Hamburgo, São Leopoldo, Campo Bom, Estância Velha e Ivoti (~/mgta-fontes/nh).

Uso: python scripts/novohamburgo/fontes_nh.py [osm|relevo|predios|alturas|foto]     (cada etapa é independente e pode rodar em paralelo)

  osm/          ruas, prédios, áreas, trem, arroios e endereços do OpenStreetMap (Overpass)
  relevo.tif    Copernicus DEM GLO-30 (30 m)
  ms.pkl        contornos de prédios da Microsoft (GlobalMLBuildingFootprints), para onde o OSM não tem
  altura.tif    altura dos prédios, Google Open Buildings 2.5D Temporal
  foto.tif      cor do chão, Sentinel-2 (10 m)
O que já foi baixado é reaproveitado.
"""

from concurrent.futures import ThreadPoolExecutor
import csv
import gzip
import io
from itertools import product
import json
import math
import os
from pathlib import Path
import pickle
import sys
import threading
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from pyproj import Transformer
import shapely
from shapely.geometry import box, shape as forma

# REGIAO=mar no ambiente troca o Vale do Sinos pelo litoral (Tramandaí e Imbé), que fica ao sul do Vale, do outro lado do túnel
REGIAO = os.environ.get('REGIAO', 'vale')
MAR = REGIAO == 'mar'
RAIZ = Path.home() / ('mgta-fontes/mar' if MAR else 'mgta-fontes/nh')
BBOX = (-30.036, -50.228, -29.943, -50.078) if MAR else (-29.8586, -51.205, -29.565, -51.010)            # sul, oeste, norte, leste
# Pedaços baixados do OSM: o miolo (Novo Hamburgo, São Leopoldo, Estância Velha), o norte (Ivoti) o leste (Campo Bom) e o sul (Unisinos e Sapucaia do Sul).
PARTES = {'': BBOX} if MAR else {'': (-29.795, -51.205, -29.620, -51.055), 'n': (-29.620, -51.205, -29.565, -51.010), 'l': (-29.795, -51.055, -29.620, -51.010), 's': (-29.8135, -51.205, -29.795, -51.010), 'p': (-29.8586, -51.205, -29.8135, -51.010)}
UTM = Transformer.from_crs(4326, 32722, always_xy=True)
DIVISA = 19000                                         # z onde o Vale acaba e o litoral começa
E0, N0 = 487000.0, 6716000.0                            # origem do jogo, no Centro de Novo Hamburgo
BLOCO = 2500
OVERPASS = ('https://overpass-api.de/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass.private.coffee/api/interpreter')
AGENTE = {'User-Agent': 'mapa-3d-geodata/1.0'}
T0 = time.time()
trava = threading.Lock()
if MAR:       # o litoral é levado para baixo do Vale: a RS-030 entra no mapa a sul da ponta da BR-116
    E0, N0 = 579200.0, 6706900.0
LIMITES_VALE_X0 = -6500
LIMITES_MAR = (-5000, DIVISA, 8500, 30000)

AREAS = ('natural~"^(sand|beach|dune|wood|scrub|grassland|water|wetland|bare_rock)$"',
         'landuse~"^(grass|forest|meadow|recreation_ground|reservoir|basin|industrial|commercial|retail|cemetery|village_green|farmland)$"',
         'leisure~"^(park|garden|pitch|nature_reserve|stadium|sports_centre)$"', 'place=square')
CAMADAS = {  # nome: (faixas de latitude, seletores)
    'vias': (3, ['way[highway]']),
    'edificios': (3, ['way[building]', 'relation[building]', 'way["building:part"]']),
    'areas': (2, [f'{t}[{a}]' for a in AREAS for t in ('way', 'relation')]),
    'trilhos': (1, ['way[railway]', 'nwr[railway=station]', 'nwr[public_transport=station]']),
    'agua': (1, ['way[waterway]', 'relation[waterway]', *(['way[natural=coastline]'] if MAR else [])]),
    'pontos': (1, ['nwr[place~"^(suburb|neighbourhood|quarter|village|hamlet|locality|square|town|city)$"][name]', 'nwr[tourism~"^(attraction|museum|viewpoint|artwork)$"][name]',
                   'nwr[historic][name]', 'nwr[amenity~"^(place_of_worship|marketplace|theatre|hospital|university)$"][name]', 'nwr[leisure~"^(park|stadium)$"][name]']),
    'comercio': (2, ['nwr[amenity~"^(bank|restaurant|bar|pub|cafe|fast_food|ice_cream|nightclub|fuel|pharmacy|police|fire_station|hospital|clinic|doctors|dentist|school|college|university|cinema|theatre|library|post_office|townhall|courthouse|marketplace|bus_station|veterinary)$"]',
                     'nwr[shop]', 'nwr[tourism~"^(hotel|hostel|museum|information)$"][name]', 'nwr[office][name]', 'nwr[leisure~"^(fitness_centre|stadium|sports_centre)$"]',
                     'way[amenity=parking]', 'nwr[building~"^(commercial|office|hotel|retail|public|government|church|cathedral)$"][name]', 'nwr[aeroway~"^(helipad|aerodrome)$"]']),
    'mobiliario': (1, ['node[natural=tree]', 'node[highway~"^(traffic_signals|crossing|street_lamp|bus_stop)$"]']),
}


def log(*a):
    with trava:
        print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def ler_url(url, prazo=180, cabecalho=None):
    with urlopen(Request(url, headers={**AGENTE, **(cabecalho or {})}), timeout=prazo) as r:
        return r.read()


def osm():
    """Uma consulta por servidor de cada vez, os servidores em paralelo."""
    (RAIZ / 'osm').mkdir(parents=True, exist_ok=True)
    fila, todos = [], []
    for (parte, (s, o, n, l)), (nome, (faixas, seletores)) in product(PARTES.items(), CAMADAS.items()):
        if parte:
            faixas = 1
        for f in range(faixas):
            a, b = s + (n - s) * f / faixas, s + (n - s) * (f + 1) / faixas
            destino = RAIZ / f'osm/{nome}-{parte}{f}.json'
            todos.append(destino)
            if not destino.exists():
                fila.append((destino, '[out:json][timeout:120];(' + ''.join(f'{x}({a:.5f},{o},{b:.5f},{l});' for x in seletores) + ');out geom;', [0]))
    livre = threading.Lock()

    def servidor(url):
        seguidas = 0
        while seguidas < 5:
            with livre:
                if not fila:
                    return
                item = fila.pop(0)
            destino, q, n_tent = item
            try:
                dado = ler_url(url + '?' + urlencode({'data': q}))
                d = json.loads(dado)
                if not isinstance(d.get('elements'), list) or d.get('remark'):
                    raise ValueError(d.get('remark', 'resposta incompleta'))
                destino.write_bytes(dado)
                log(f'{destino.name}: {len(d["elements"])} elementos, {len(dado) / 1e6:.1f} MB ({url.split("/")[2]})')
                seguidas = 0
                time.sleep(3)
            except Exception as erro:
                log(f'{destino.name} em {url.split("/")[2]}: {str(erro)[:110]}')
                n_tent[0] += 1
                seguidas += 1
                with livre:
                    fila.append(item) if n_tent[0] < 9 else log('DESISTI', destino.name)
                time.sleep(6 * seguidas)

    with ThreadPoolExecutor(len(OVERPASS)) as g:
        list(g.map(servidor, OVERPASS))
    faltam = [p.stem for p in todos if not p.exists()]
    log('OSM pronto; faltam', faltam)
    return len(faltam)


def ler_osm(nome):
    """Elementos da camada, sem repetir os que cruzam faixas."""
    vistos = {}
    for p in sorted((RAIZ / 'osm').glob(f'{nome}-*.json')):
        for e in json.loads(p.read_bytes())['elements']:
            vistos.setdefault((e['type'], e['id']), e)
    return list(vistos.values())


def xz(geometria):
    p = np.array([(q['lon'], q['lat']) for q in geometria if q])
    e, n = UTM.transform(p[:, 0], p[:, 1])
    return np.c_[e - E0, N0 - n]


def limites():
    """Retângulo do mapa em metros do jogo (x0, z0, x1, z1), múltiplo de 500."""
    if MAR:
        return LIMITES_MAR
    s, o, n, l = BBOX
    c = np.array([UTM.transform(x, y) for x in (o, l) for y in (s, n)])
    q = [c[:, 0].min() - E0 + 250, N0 - c[:, 1].max() + 250, c[:, 0].max() - E0 - 250, N0 - c[:, 1].min() - 250]
    return tuple(int(round(v / 500)) * 500 for v in q)


def blocos():
    x0, z0, x1, z1 = limites()
    t = box(x0, z0, x1, z1)
    return t, [(i, j) for j in range(math.floor(z0 / BLOCO), math.ceil(z1 / BLOCO)) for i in range(math.floor(x0 / BLOCO), math.ceil(x1 / BLOCO))]


def relevo():
    import rasterio
    from rasterio.windows import from_bounds
    s, o, n, l = BBOX
    from rasterio.merge import merge
    quadros = [f'Copernicus_DSM_COG_10_S{-a:02d}_00_W{-b:03d}_00_DEM' for a in range(math.floor(s - .01), math.floor(n + .01) + 1) for b in range(math.floor(o - .01), math.floor(l + .01) + 1)]
    abertos = [rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{q}/{q}.tif') for q in quadros]
    q, aff = merge(abertos, bounds=(o - .01, s - .01, l + .01, n + .01))
    q = q[0]
    perfil = dict(driver='GTiff', height=q.shape[0], width=q.shape[1], count=1, dtype='float32', crs=abertos[0].crs, transform=aff, compress='deflate')
    with rasterio.open(RAIZ / 'relevo.tif', 'w', **perfil) as d:
        d.write(q.astype('float32'), 1)
    log(f'relevo {q.shape}, de {q.min():.0f} a {q.max():.0f} m')
    return 0


def quadras(z=9):
    s, o, n, l = BBOX

    def tile(lon, lat):
        k = 2 ** z
        r = math.radians(lat)
        return int((lon + 180) / 360 * k), int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * k)

    (x0, y1), (x1, y0) = tile(o, s), tile(l, n)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            yield ''.join(str((x >> k & 1) + 2 * (y >> k & 1)) for k in range(z - 1, -1, -1))


def predios():
    s, o, n, l = BBOX
    quadro, chaves, saida = box(o, s, l, n), set(quadras()), []
    linhas = csv.DictReader(io.StringIO(ler_url('https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv').decode()))
    alvos = [q for q in linhas if q['QuadKey'].lstrip('0') in {c.lstrip('0') for c in chaves} and q['Location'] == 'Brazil']
    log('predios: quadras', chaves, '->', [(q['QuadKey'], q['Size']) for q in alvos])
    for q in alvos:
        with gzip.open(io.BytesIO(ler_url(q['Url'], 600)), 'rt') as f:
            for linha in f:
                d = json.loads(linha)
                g = forma(d['geometry'])
                if quadro.contains(g.centroid):
                    saida.append((shapely.to_wkb(g), (d.get('properties') or {}).get('height', -1)))
    (RAIZ / 'ms.pkl').write_bytes(pickle.dumps(saida))
    log(f'predios: {len(saida)} contornos, com altura {sum(h > 0 for _, h in saida)}')
    return 0


def foto():
    """Melhor cena Sentinel-2 L2A com menos nuvem; recorte da imagem em cor natural."""
    import rasterio
    from rasterio.warp import transform_bounds
    from rasterio.windows import from_bounds
    s, o, n, l = BBOX
    corpo = json.dumps({'collections': ['sentinel-2-l2a'], 'bbox': [o, s, l, n], 'datetime': '2023-09-01T00:00:00Z/2026-04-30T00:00:00Z', 'limit': 60,
                        'query': {'eo:cloud_cover': {'lt': 2}}, 'sortby': [{'field': 'properties.eo:cloud_cover', 'direction': 'asc'}]}).encode()
    r = json.loads(urlopen(Request('https://earth-search.aws.element84.com/v1/search', data=corpo, headers={**AGENTE, 'Content-Type': 'application/json'}), timeout=60).read())
    quadro, melhor = box(o, s, l, n), None
    for f in r['features']:
        if forma(f['geometry']).buffer(0).contains(quadro):
            melhor = f
            break
    if not melhor:
        log('foto: nenhuma cena cobre tudo;', [(f['id'], f['properties']['eo:cloud_cover']) for f in r['features'][:8]])
        return 1
    log('foto:', melhor['id'], melhor['properties']['eo:cloud_cover'])
    with rasterio.open('/vsicurl/' + melhor['assets']['visual']['href']) as src:
        w = from_bounds(*transform_bounds(4326, src.crs, o - .01, s - .01, l + .01, n + .01), src.transform)
        q = src.read(window=w)
        perfil = dict(driver='GTiff', height=q.shape[1], width=q.shape[2], count=3, dtype='uint8', crs=src.crs, transform=src.window_transform(w), compress='deflate')
    with rasterio.open(RAIZ / 'foto.tif', 'w', **perfil) as d:
        d.write(q)
    log('foto', q.shape, q.mean((1, 2)))
    return 0


def celula_s2(lat, lon, nivel=7):
    """Código da célula S2 (os arquivos do Open Buildings 2.5D são divididos assim)."""
    a, b = math.radians(lat), math.radians(lon)
    p = [math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)]
    f = max(range(3), key=lambda k: abs(p[k]))
    f += 3 * (p[f] < 0)
    x, y, z = p
    u, v = {0: (y / x, z / x), 1: (-x / y, z / y), 2: (-x / z, -y / z), 3: (z / x, y / x), 4: (z / y, -x / y), 5: (-y / z, -x / z)}[f] if f else (y / x, z / x)
    st = lambda q: .5 * math.sqrt(1 + 3 * q) if q >= 0 else 1 - .5 * math.sqrt(1 - 3 * q)
    i, j = (min(2 ** 30 - 1, max(0, int(st(q) * 2 ** 30))) for q in (u, v))
    ordem = ((0, 1, 3, 2), (0, 3, 1, 2), (2, 3, 1, 0), (2, 1, 3, 0))       # posição de cada quadrante (i<<1|j) por orientação
    gira = (1, 0, 0, 3)
    orient, pos = f & 1, f
    for k in range(29, 29 - nivel, -1):
        q = (i >> k & 1) << 1 | (j >> k & 1)
        d = ordem[orient][q]
        pos = pos << 2 | d
        orient ^= gira[d]
    return f'{(pos << 1 | 1) << 60 - 2 * nivel:016x}'.rstrip('0')


def alturas():
    """Altura dos prédios (Open Buildings 2.5D, junho de 2023), a 4 m, em metros."""
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.warp import reproject
    s, o, n, l = BBOX
    codigos = sorted({celula_s2(s + (n - s) * a / 12, o + (l - o) * b / 12) for a in range(13) for b in range(13)})
    base = 'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o'
    nomes = []
    for c in codigos:
        nomes += [(i['name'], int(i['size'])) for i in json.loads(ler_url(base + '?' + urlencode({'prefix': f'v1/geotiffs/{c}_2023', 'maxResults': 1000}))).get('items', []) if i['name'].endswith('.tif')]
    log('alturas: células', codigos, len(nomes), 'arquivos', nomes[:3])
    x0, z0, x1, z1 = limites()
    passo, w, h = 4, (x1 - x0) // 4, (z1 - z0) // 4
    destino = from_origin(E0 + x0, N0 - z0, passo, passo)

    def cobre(q):
        with rasterio.open('/vsicurl/https://storage.googleapis.com/open-buildings-temporal-data/' + q[0]) as src:
            e = rasterio.warp.transform_bounds(src.crs, 32722, *src.bounds)
            if e[0] > E0 + x1 or e[2] < E0 + x0 or e[1] > N0 - z0 or e[3] < N0 - z1:
                return None
            banda = next((k + 1 for k, d in enumerate(src.descriptions) if d and 'height' in d), 2)
            saida = np.zeros((h, w), np.float32)
            reproject(rasterio.band(src, banda), saida, dst_transform=destino, dst_crs='EPSG:32722', resampling=Resampling.average)
            return q[0], src.descriptions, src.overviews(banda), src.crs.to_epsg(), saida

    total = np.zeros((h, w), np.float32)
    with ThreadPoolExecutor(3) as g:
        for r in g.map(cobre, nomes):
            if r:
                log(r[0], r[1], r[2], r[3], f'máx {np.nanmax(r[4]):.0f}')
                total = np.fmax(total, np.nan_to_num(r[4]))
    with rasterio.open(RAIZ / 'altura.tif', 'w', driver='GTiff', height=h, width=w, count=1, dtype='float32', crs='EPSG:32722', transform=destino, compress='deflate') as d:
        d.write(total, 1)
    log(f'alturas: {total.shape}, com prédio {(total > 2).mean() * 100:.1f}%, máximo {total.max():.0f} m')
    return 0


if __name__ == '__main__':
    RAIZ.mkdir(parents=True, exist_ok=True)
    etapas = {'osm': osm, 'relevo': relevo, 'predios': predios, 'alturas': alturas, 'foto': foto}
    sys.exit(sum(etapas[a]() for a in sys.argv[1:] or etapas))
