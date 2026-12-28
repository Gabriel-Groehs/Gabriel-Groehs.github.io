"""Baixa as fontes públicas da ilha inteira para ~/mgta-fontes/ilha (uma vez; o que já existe é reaproveitado).

Uso: python scripts/manezinho/ilha/baixar_fontes.py [osm] [relevo] [predios] [fotos]     (padrão: tudo)

  osm/       ruas, prédios, áreas, costa e lugares do OpenStreetMap (Overpass, em faixas, uma consulta por vez)
  mdt/ mds/  terreno e superfície SIGSC 2012, em blocos de 2,5 km
  pmf/       contornos do cadastro de edificações da Prefeitura, por bloco
  foto/      ortomosaico da Prefeitura de 2016, por bloco; onde falta, SIGSC 2012
Poucas conexões por servidor, com nova tentativa espaçada.
"""

from concurrent.futures import ThreadPoolExecutor
import json
import math
from pathlib import Path
import sys
import threading
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from pyproj import Transformer
import shapely
from shapely.geometry import LineString, Point, box

RAIZ = Path.home() / 'mgta-fontes/ilha'
E0, N0 = 742000.0, 6945000.0
BLOCO = 2500
BBOX = (-27.86, -48.62, -27.37, -48.34)              # sul, oeste, norte, leste
SAO_JOSE, ID_SJ = (-27.67, -48.755, -27.51, -48.615), 296626      # município vizinho, inteiro
CENTRO = (-5600, -4900, 2500, 2900)                  # o Continente de Florianópolis, até a divisa com São José
OVERPASS = ('https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter')
SIGSC = 'https://sigsc.sc.gov.br/sigserver/SIGSC/ows'
PMF = 'https://geofloripa.pmf.sc.gov.br/geoserver/Geoportal/ows'
UTM = Transformer.from_crs(4326, 32722, always_xy=True)
SIRGAS = Transformer.from_crs(32722, 31982, always_xy=True)
T0 = time.time()
trava = threading.Lock()

AREAS = ('natural~"^(beach|sand|wood|scrub|grassland|water|wetland|bare_rock)$"', 'landuse~"^(grass|forest|meadow|recreation_ground|reservoir|basin)$"',
         'leisure~"^(park|garden|pitch|nature_reserve)$"')
CAMADAS = {  # nome: (faixas de latitude, seletores)
    'costa': (1, ['way[natural=coastline]']),
    'vias': (4, ['way[highway]']),
    'edificios': (4, ['way[building]', 'relation[building]']),
    'areas': (3, [f'{t}[{a}]' for a in AREAS for t in ('way', 'relation')]),
    'pontos': (1, ['nwr[place~"^(suburb|neighbourhood|quarter|village|hamlet|locality)$"][name]', 'nwr[tourism~"^(attraction|museum|viewpoint|artwork)$"][name]',
                   'nwr[historic][name]', 'nwr[amenity~"^(place_of_worship|marketplace|theatre|hospital|university)$"][name]', 'nwr[natural=beach][name]']),
    # endereços com placa e porta: bancos, comércio, bares, serviços públicos, estacionamentos e píeres
    'comercio': (2, ['nwr[amenity~"^(bank|restaurant|bar|pub|cafe|fast_food|ice_cream|nightclub|fuel|pharmacy|police|fire_station|hospital|clinic|doctors|dentist|school|college|university|cinema|theatre|library|post_office|townhall|courthouse|ferry_terminal|marketplace|bus_station|casino|veterinary)$"][name]',
                     'nwr[shop][name]', 'nwr[tourism~"^(hotel|hostel|museum|information)$"][name]', 'nwr[office][name]', 'nwr[leisure~"^(marina|fitness_centre|stadium|sports_centre)$"][name]',
                     'way[amenity=parking]', 'nwr[man_made=pier]', 'way[route=ferry]', 'nwr[building~"^(commercial|office|hotel|retail|public|government)$"][name]']),
    'mobiliario': (1, ['node[natural=tree]', 'node[highway~"^(traffic_signals|crossing|street_lamp|bus_stop)$"]']),
}


def log(*a):
    with trava:
        print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def baixar(destino, url, confere, tentativas=4, prazo=180):
    if destino.exists():
        return destino
    for n in range(tentativas):
        try:
            with urlopen(Request(url, headers={'User-Agent': 'geodata-downloader/1.0'}), timeout=prazo) as r:
                dado = r.read()
            confere(dado)
            parcial = destino.with_suffix('.parcial')
            parcial.write_bytes(dado)
            parcial.replace(destino)
            return destino
        except Exception as erro:
            log(f'{destino.name}: tentativa {n + 1}: {str(erro)[:140]}')
            time.sleep((35 if '429' in str(erro) else 4) * (1 + n))
    return None


def ok_osm(b):
    d = json.loads(b)
    if not isinstance(d.get('elements'), list) or d.get('remark'):
        raise ValueError(d.get('remark', 'resposta incompleta'))


def ok_tif(b):
    if b[:2] not in (b'II', b'MM'):
        raise ValueError('não é GeoTIFF: ' + b[:120].decode('utf-8', 'replace'))


def ok_jpg(b):
    if b[:2] != b'\xff\xd8':
        raise ValueError('não é JPEG: ' + b[:120].decode('utf-8', 'replace'))


def ok_wfs(b):
    if not isinstance(json.loads(b).get('features'), list):
        raise ValueError('não é GeoJSON')


def osm():
    (RAIZ / 'osm').mkdir(parents=True, exist_ok=True)
    faltas = 0
    limite = RAIZ / 'osm/limite-sj.json'
    q = f'[out:json][timeout:90];rel({ID_SJ});out geom;'
    any(baixar(limite, servidor + '?' + urlencode({'data': q}), ok_osm, 2) for servidor in OVERPASS)
    pedidos = [(q, u, k, max(1, a // d), c, i) for q, u, d in ((BBOX, '', 1), (SAO_JOSE, 'sj', 2)) for k, (a, c) in CAMADAS.items() for i in range(max(1, a // d))]
    # a costa do continente vai de ponta a ponta do quadro: interrompida, a baía inteira viraria terra
    pedidos.append(((BBOX[0], SAO_JOSE[1], BBOX[2], BBOX[1]), 'oeste', 'costa', 1, CAMADAS['costa'][1], 0))
    for (s, o, n, l), sufixo, nome, faixas, seletores, f in pedidos:
        a, b = s + (n - s) * f / faixas, s + (n - s) * (f + 1) / faixas
        q = f'[out:json][timeout:120];(' + ''.join(f'{x}({a:.5f},{o},{b:.5f},{l});' for x in seletores) + ');out geom;'
        destino, feito = RAIZ / f'osm/{nome}-{sufixo}{f}.json', None
        if not destino.exists():
            time.sleep(12)                                  # o Overpass limita consultas seguidas
        for servidor in OVERPASS:
            feito = baixar(destino, servidor + '?' + urlencode({'data': q}), ok_osm, 2)
            if feito:
                break
        faltas += not feito
        log(f'osm {nome}{sufixo} {f + 1}/{faixas}: {destino.stat().st_size / 1e6:.1f} MB' if feito else f'osm {nome}-{f} FALHOU')
    return faltas


def ler_osm(nome):
    """Elementos da camada, sem repetir os que cruzam faixas."""
    vistos = {}
    for p in sorted((RAIZ / 'osm').glob(f'{nome}-*.json')):
        for e in json.loads(p.read_bytes())['elements']:
            vistos.setdefault((e['type'], e['id']), e)
    if nome == 'areas':                                           # praias que faltam no OSM (traçadas pela linha da costa)
        for e in json.loads((Path(__file__).parent / 'praias_extra.json').read_text(encoding='utf-8')):
            vistos[e['type'], e['id']] = e
    return list(vistos.values())


def xz(geometria):
    p = np.array([(q['lon'], q['lat']) for q in geometria if q])
    e, n = UTM.transform(p[:, 0], p[:, 1])
    return np.c_[e - E0, N0 - n]


def sao_jose():
    from shapely.geometry import Polygon
    linhas = [LineString(xz(m['geometry'])) for e in ler_osm('limite') for m in e['members'] if m['type'] == 'way' and m.get('role') != 'inner' and len(m.get('geometry') or []) > 1]
    return max(shapely.get_parts(shapely.polygonize([shapely.union_all(linhas)])), key=lambda g: g.area)


def terra(folga=0):
    """Polígonos de terra: a ilha, as ilhotas próximas, o Continente e São José. `folga` alarga só os cortes de divisa."""
    s, o, n, l = BBOX
    o = SAO_JOSE[1]
    cantos = np.array([UTM.transform(x, y) for x in (o, l) for y in (s, n)])
    quadro = box(cantos[:, 0].min() - E0 + 300, N0 - cantos[:, 1].max() + 300, cantos[:, 0].max() - E0 - 300, N0 - cantos[:, 1].min() - 300)
    linhas = [LineString(xz(e['geometry'])) for e in ler_osm('costa') if len(e.get('geometry', [])) > 1]
    celulas = shapely.get_parts(shapely.polygonize([shapely.union_all([quadro.boundary, *[c.intersection(quadro) for c in linhas]])]))
    seg = np.vstack([np.c_[c[:-1], c[1:]] for c in (shapely.get_coordinates(q) for q in linhas)])
    arvore = shapely.STRtree(shapely.linestrings(seg.reshape(-1, 2, 2)))
    secos = []
    for c in celulas:
        p = c.representative_point()
        a, b, x, y = seg[arvore.nearest(p)]
        if (x - a) * (p.y - b) - (y - b) * (p.x - a) < 0:       # no OSM a terra fica à esquerda da costa
            secos.append(c)
    ilha = next(c for c in secos if c.contains(Point(-119, 3)))
    perto = [c for c in secos if c is not ilha and c.area < 4e6 and c.distance(ilha) < 3500 and c.representative_point().x > -2700]
    resto = shapely.union_all([c for c in secos if c is not ilha]).intersection(shapely.union_all([box(*CENTRO), sao_jose()]).buffer(300).buffer(folga - 300))
    tudo = shapely.union_all([ilha, *perto, resto])
    molhados = [n for n, p in (('Baía Norte', (-2000, -5000)), ('Baía Sul', (-2500, 6000)), ('Beira-Mar', (-1000, -2500)), ('baía de São José', (-6500, 4500))) if tudo.contains(Point(p))]
    if molhados:
        raise SystemExit(f'costa aberta: {molhados} saíram como terra')
    return tudo


def blocos():
    t = terra()
    x0, z0, x1, z1 = t.bounds
    lista = [(i, j) for j in range(math.floor(z0 / BLOCO), math.ceil(z1 / BLOCO)) for i in range(math.floor(x0 / BLOCO), math.ceil(x1 / BLOCO))
             if t.intersects(box(i * BLOCO, j * BLOCO, (i + 1) * BLOCO, (j + 1) * BLOCO))]
    return t, lista


def em_fila(nome, tarefas, conexoes):
    feitos, faltas = 0, []
    with ThreadPoolExecutor(conexoes) as grupo:
        for k, r in enumerate(grupo.map(lambda t: baixar(*t), tarefas)):
            feitos += bool(r)
            if not r:
                faltas.append(tarefas[k][0].name)
            if (k + 1) % 20 == 0 or k + 1 == len(tarefas):
                log(f'{nome}: {k + 1}/{len(tarefas)}, {sum(t[0].stat().st_size for t in tarefas if t[0].exists()) / 1e6:.0f} MB, faltas {faltas}')
    return len(faltas)


def relevo(lista):
    tarefas = []
    for camada in ('MDT', 'MDS'):
        (RAIZ / camada.lower()).mkdir(exist_ok=True)
        for i, j in lista:
            cantos = np.array(SIRGAS.transform([E0 + i * BLOCO - 40, E0 + (i + 1) * BLOCO + 40], [N0 - (j + 1) * BLOCO - 40, N0 - j * BLOCO + 40]))
            q = [('service', 'WCS'), ('version', '2.0.1'), ('request', 'GetCoverage'), ('coverageId', f'SIGSC__{camada}-2012'), ('format', 'image/tiff'),
                 ('subset', f'E({cantos[0][0]:.0f},{cantos[0][1]:.0f})'), ('subset', f'N({cantos[1][0]:.0f},{cantos[1][1]:.0f})'),
                 ('scaleFactor', '0.5'), ('geotiff:compression', 'DEFLATE')]
            tarefas.append((RAIZ / f'{camada.lower()}/{i}_{j}.tif', SIGSC + '?' + urlencode(q), ok_tif))
    return em_fila('relevo', tarefas, 3)


def quadro(i, j):
    return f'{E0 + i * BLOCO:.0f},{N0 - (j + 1) * BLOCO:.0f},{E0 + (i + 1) * BLOCO:.0f},{N0 - j * BLOCO:.0f}'


def predios(lista):
    (RAIZ / 'pmf').mkdir(exist_ok=True)
    pedido = lambda i, j, k: (RAIZ / f'pmf/{i}_{j}_{k}.json', PMF + '?' + urlencode(dict(
        service='WFS', version='2.0.0', request='GetFeature', typeNames='Geoportal:cad_edificacao', srsName='EPSG:32722',
        bbox=quadro(i, j) + ',EPSG:32722', outputFormat='application/json', propertyName='geom', count=5000, startIndex=k * 5000)), ok_wfs)
    faltas, pagina, atual = 0, 0, list(lista)
    while atual:
        tarefas = [pedido(i, j, pagina) for i, j in atual]
        faltas += em_fila(f'predios página {pagina}', tarefas, 2)
        atual = [b for b, t in zip(atual, tarefas) if t[0].exists() and len(json.loads(t[0].read_bytes())['features']) >= 5000]
        pagina += 1
    return faltas


def predios_sj(lista):
    """São José não publica o cadastro: contornos abertos da Microsoft (ODbL), um arquivo por bloco (pmf/<bloco>_ms.json)."""
    import csv
    import gzip
    (RAIZ / 'ms').mkdir(exist_ok=True)
    guia = RAIZ / 'ms/guia.csv'
    raiz = 'https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv'
    if not any((RAIZ / 'ms').glob('ms_*.gz')):
        baixar(guia, raiz, lambda b: None)
        for r in csv.DictReader(open(guia, encoding='utf-8')):
            if r['Location'] == 'Brazil' and r['QuadKey'] == '210313010':
                baixar(RAIZ / f"ms/ms_{r['QuadKey']}_{r['Url'].split('/')[-1][:10]}.csv.gz", r['Url'], lambda b: None)
    s, o, n, l = SAO_JOSE
    casa = sao_jose()
    shapely.prepare(casa)
    por = {}
    for arq in (RAIZ / 'ms').glob('ms_*.gz'):
        for linha in gzip.open(arq, 'rt', encoding='utf-8'):
            c = json.loads(linha)['geometry']['coordinates'][0]
            if o < c[0][0] < l + .03 and s < c[0][1] < n:           # o município passa um pouco do quadro, a leste
                e, m = UTM.transform([q[0] for q in c], [q[1] for q in c])
                p = Point(e[0] - E0, N0 - m[0])
                if casa.contains(p):
                    por.setdefault((math.floor(p.x / BLOCO), math.floor(p.y / BLOCO)), []).append(
                        {'geometry': {'type': 'Polygon', 'coordinates': [[[round(x, 2), round(y, 2)] for x, y in zip(e, m)]]}})
    for (i, j), v in por.items():
        (RAIZ / f'pmf/{i}_{j}_ms.json').write_text(json.dumps({'features': v}), encoding='utf-8')
    log(f'São José: {sum(map(len, por.values()))} prédios em {len(por)} blocos')
    return 0


def fotos(lista):
    """2048 px por bloco (1,2 m) onde há prédios; metade na mata, que só é vista de longe."""
    (RAIZ / 'foto').mkdir(exist_ok=True)
    tarefas = []
    for i, j in lista:
        p = RAIZ / f'pmf/{i}_{j}_0.json'
        lado = 2560 if any(q.exists() and q.stat().st_size > 60000 for q in (p, RAIZ / f'pmf/{i}_{j}_ms.json')) else 1280
        q = dict(service='WMS', version='1.1.1', request='GetMap', layers='Geoportal:201601MUN', styles='', srs='EPSG:32722',
                 bbox=quadro(i, j), width=lado, height=lado, format='image/jpeg')
        tarefas.append((RAIZ / f'foto/{i}_{j}.jpg', PMF + '?' + urlencode(q), ok_jpg))
        m = RAIZ / f'pmf/{i}_{j}_ms.json'                       # em São José só existe a foto estadual: vai nítida
        lado = 2560 if m.exists() and m.stat().st_size > 60000 else 1280
        q = dict(q, layers='SIGSC:OrtoRGB-Landsat-2012', width=lado, height=lado)
        tarefas.append((RAIZ / f'foto/{i}_{j}_sc.jpg', SIGSC + '?' + urlencode(q), ok_jpg))
    with ThreadPoolExecutor(2) as grupo:
        a = grupo.submit(em_fila, 'foto PMF', tarefas[::2], 3)
        b = grupo.submit(em_fila, 'foto SIGSC', tarefas[1::2], 2)
        return a.result() + b.result()


def main():
    pedido = sys.argv[1:] or ['osm', 'relevo', 'predios', 'fotos']
    RAIZ.mkdir(parents=True, exist_ok=True)
    faltas = osm() if 'osm' in pedido else 0
    t, lista = blocos()
    log(f'terra {t.area / 1e6:.0f} km², limites {[round(v) for v in t.bounds]}, {len(lista)} blocos')
    etapas = [f for n, f in (('relevo', relevo), ('predios', predios), ('predios', predios_sj)) if n in pedido]
    with ThreadPoolExecutor(2) as grupo:
        faltas += sum(j.result() for j in [grupo.submit(f, lista) for f in etapas])
    if 'fotos' in pedido:
        faltas += fotos(lista)
    log('FIM, faltas:', faltas)
    return 1 if faltas else 0


if __name__ == '__main__':
    sys.exit(main())
