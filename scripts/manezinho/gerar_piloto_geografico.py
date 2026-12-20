"""Gera o recorte 3D do Manezinho TA 2.0. Dependências: shapely>=2.1, pyproj, rasterio.

Uso: python scripts/manezinho/gerar_piloto_geografico.py [--cache PASTA]
As fontes originais ficam no cache local. O site recebe só a geometria processada.
"""

import argparse
import base64
from collections import defaultdict
from heapq import heappop, heappush
import json
import math
from pathlib import Path
import tempfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from pyproj import Transformer
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject
from shapely import STRtree, constrained_delaunay_triangles, contains_xy, segmentize, transform
from shapely.geometry import LineString, Point, Polygon, box, shape as geo_shape
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, polygonize, unary_union


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/manezinho/geo-piloto/florianopolis.js'
PHOTO_OUT = OUT.with_name('fotografia.js')
OVERPASS = 'https://overpass.openstreetmap.fr/api/interpreter'
SIGSC = 'https://sigsc.sc.gov.br/sigserver/SIGSC/ows'
GEOFLORIPA = 'https://geofloripa.pmf.sc.gov.br/geoserver/Geoportal/ows'
DEM = ('https://copernicus-dem-30m.s3.amazonaws.com/'
       'Copernicus_DSM_COG_10_S28_00_W049_00_DEM/Copernicus_DSM_COG_10_S28_00_W049_00_DEM.tif')
BBOX = '(-27.604,-48.578,-27.575,-48.523)'
BOUNDS = (-2530, -1430, 2520, 1450)
CONTEXT = (-10400, -8500, 11300, 7800)
PROJECTION = Transformer.from_crs(4326, 32722, always_xy=True)
EAST, NORTH = PROJECTION.transform(-48.5505, -27.5895)
BRIDGE_ID = 687688904
ROAD_CLASSES = {
    'motorway': 0, 'trunk': 0, 'primary': 0, 'secondary': 1, 'tertiary': 1,
    'residential': 2, 'unclassified': 2, 'living_street': 2, 'service': 3,
    'cycleway': 4, 'footway': 4, 'pedestrian': 4, 'path': 4, 'steps': 4, 'busway': 4,
}
STARTS = [
    ('ponte', 'Ponte Hercílio Luz', (-48.56967, -27.59455), 'Ponte Hercílio Luz', BRIDGE_ID),
    ('orla', 'Beira-Mar Norte', (-48.5506, -27.5860), 'Avenida Jornalista Rubens de Arruda Ramos', 175680571),
    ('mauro', 'Mauro Ramos', (-48.54316, -27.5894), 'Avenida Mauro Ramos', 163517056),
]


def download(path, url):
    if not path.exists():
        request = Request(url, headers={'User-Agent': 'ManezinhoTA-geodata-pilot/1.0'})
        with urlopen(request, timeout=90) as response:
            raw = response.read()
        if path.suffix == '.json':
            document = json.loads(raw)
            if not document.get('elements') or document.get('remark'):
                raise ValueError(document.get('remark', 'Overpass retornou um recorte vazio'))
        if path.suffix == '.tif' and not raw.startswith((b'II', b'MM')):
            raise ValueError('O serviço de elevação não retornou um GeoTIFF.')
        if path.suffix == '.jpg' and not raw.startswith(b'\xff\xd8'):
            raise ValueError('O serviço de fotografia não retornou uma imagem JPEG.')
        path.write_bytes(raw)
    return path


def source(cache, name, selectors, bbox=BBOX):
    query = '[out:json][timeout:45];(' + ''.join(f'{item}{bbox};' for item in selectors) + ');out geom;'
    url = OVERPASS + '?' + urlencode({'data': query})
    return json.loads(download(cache / f'{name}.json', url).read_bytes())


def project(lon, lat):
    east, north = PROJECTION.transform(lon, lat)
    return east - EAST, NORTH - north


def shape(record):
    return [project(point['lon'], point['lat']) for point in record.get('geometry', []) if point]


def pieces(geometry, name):
    if geometry.is_empty:
        return
    if geometry.geom_type == name:
        yield geometry
    elif hasattr(geometry, 'geoms'):
        for part in geometry.geoms:
            yield from pieces(part, name)


def coordinates(line):
    return [round(value, 1) for point in line.coords for value in point]


def rings(polygon):
    polygon = orient(polygon, sign=1)
    return [coordinates(polygon.exterior), *map(coordinates, polygon.interiors)]


def coast(records, bounds):
    directed = [LineString(shape(record)) for record in records if record['tags'].get('natural') == 'coastline']
    clipped = [line.intersection(bounds) for line in directed]
    cells = polygonize(unary_union([bounds.boundary, *clipped]))
    segments = [(a, b) for line in directed for a, b in zip(line.coords, list(line.coords)[1:]) if a != b]
    land = []
    for polygon in cells:
        sample = polygon.representative_point()
        a, b = min(segments, key=lambda edge: LineString(edge).distance(sample))
        if (b[0] - a[0]) * (sample.y - a[1]) - (b[1] - a[1]) * (sample.x - a[0]) < 0:
            land.append(polygon)
    return unary_union(land)


def terrain(dem, land, bounds, step, surface_model=False):
    x, z, x1, z1 = bounds
    cols, rows = math.ceil((x1 - x) / step) + 1, math.ceil((z1 - z) / step) + 1
    elevations = np.zeros((rows, cols), dtype=np.float32)
    transform = from_origin(EAST + x - step / 2, NORTH - z + step / 2, step, step)
    with rasterio.open(dem) as raster:
        reproject(rasterio.band(raster, 1), elevations, dst_crs='EPSG:32722',
                  dst_transform=transform, resampling=Resampling.bilinear)
    if surface_model:
        neighbors = np.pad(elevations, 1, mode='edge')
        median = np.median([neighbors[j:j + rows, i:i + cols] for j in range(3) for i in range(3)], axis=0)
        elevations = np.minimum(elevations, median + 1.5) * .35 + median * .65
    elevations = np.maximum(0, elevations)
    for j in range(rows):
        for i in range(cols):
            p = Point(x + i * step, z + j * step)
            if not land.covers(p):
                elevations[j, i] = 0
            else:
                elevations[j, i] *= min(1, land.boundary.distance(p) / (45 if surface_model else 10))
    return [x, z, step, cols, rows, (elevations * 10).round().astype(int).ravel().tolist()]


def ground_mesh(land, bounds, step):
    x0, z0, x1, z1 = bounds
    vertices, indices, triangles = [], {}, []
    def append(point):
        rounded = (round(point[0], 1), round(point[1], 1))
        if rounded not in indices:
            indices[rounded] = len(vertices) // 2
            vertices.extend(rounded)
        triangles.append(indices[rounded])

    for x in range(x0, x1, step):
        for z in range(z0, z1, step):
            tile = box(x, z, x + step, z + step)
            if not land.intersects(tile):
                continue
            a, b, c, d = (x, z), (x + step, z), (x + step, z + step), (x, z + step)
            for corners in ((a, b, c), (a, c, d)):
                for polygon in pieces(land.intersection(Polygon(corners)), 'Polygon'):
                    for triangle in constrained_delaunay_triangles(polygon).geoms:
                        for p in list(triangle.exterior.coords)[:3]:
                            append(p)
    return [vertices, triangles]


def service_bbox(bounds):
    x0, z0, x1, z1 = bounds
    return ','.join(map(str, [EAST + x0, NORTH - z1, EAST + x1, NORTH - z0]))


def state_raster(cache, kind):
    east, north = Transformer.from_crs(4326, 31982, always_xy=True).transform(-48.5505, -27.5895)
    query = [('service', 'WCS'), ('version', '2.0.1'), ('request', 'GetCoverage'),
             ('coverageId', f'SIGSC__{kind}-2012'), ('format', 'image/tiff'),
             ('subset', f'E({east - 2610},{east + 2600})'), ('subset', f'N({north - 1530},{north + 1510})'),
             ('scaleFactor', '0.5')]
    return download(cache / f'sc-{kind.lower()}.tif', SIGSC + '?' + urlencode(query))


def photography(cache):
    photos = {}
    for name, (bounds, size) in {'aerea': (BOUNDS, (3560, 2030)), 'contexto': (CONTEXT, (2300, 1728))}.items():
        query = dict(service='WMS', version='1.1.1', request='GetMap', layers='SIGSC:OrtoRGB-Landsat-2012',
                     styles='', srs='EPSG:32722', bbox=service_bbox(bounds), width=size[0], height=size[1], format='image/jpeg')
        path = download(cache / f'sc-{name}.jpg', SIGSC + '?' + urlencode(query))
        content = path.read_bytes()
        if not content.startswith(b'\xff\xd8'):
            raise ValueError(f'O SIGSC não retornou uma imagem JPEG para {name}.')
        photos[name] = 'data:image/jpeg;base64,' + base64.b64encode(content).decode('ascii')
    PHOTO_OUT.write_text('/* Ortofotomosaico RGB 2012, Governo de Santa Catarina / SIGSC. */\n'
                         'window.MTAOrtofotos = ' + json.dumps(photos, separators=(',', ':')) + ';\n', encoding='utf-8')


def heights_from_survey(surface, terrain):
    with rasterio.open(surface) as roofs, rasterio.open(terrain) as bare:
        if roofs.transform != bare.transform or roofs.shape != bare.shape:
            raise ValueError('O terreno e a superfície precisam cobrir o mesmo recorte.')
        matrix = roofs.read(1) - bare.read(1)
        dx, _, east, _, dz, north = roofs.transform[:6]
    origin_x, origin_z = east - EAST, NORTH - north
    dz = -dz

    def measure(polygon):
        x0, z0, x1, z1 = polygon.bounds
        i0, j0 = max(0, int((x0 - origin_x) // dx)), max(0, int((z0 - origin_z) // dz))
        i1 = min(matrix.shape[1], 1 + int((x1 - origin_x) // dx))
        j1 = min(matrix.shape[0], 1 + int((z1 - origin_z) // dz))
        x = origin_x + dx * (np.arange(i0, i1) + .5)
        z = origin_z + dz * (np.arange(j0, j1) + .5)
        inner = polygon.buffer(-.85)
        if inner.is_empty:
            return 0
        mask = contains_xy(inner, x[np.newaxis, :], z[:, np.newaxis])
        values = matrix[j0:j1, i0:i1][mask]
        if len(values) < 4 or np.median(values) < 2.25:
            return 0
        return float(np.quantile(values, .65))

    return measure


def number(value):
    try:
        return max(0, float(str(value).removesuffix(' m').replace(',', '.')))
    except ValueError:
        return 0


def road_width(tags, kind, lanes):
    width = number(tags.get('width'))
    if width >= 1:
        return min(width, 30)
    if kind == 4:
        return 2.8 if tags.get('highway') == 'cycleway' else 1.8
    return (3.2, 3.05, 2.85, 2.65)[kind] * lanes + (.5 if kind < 2 else .25)


def roads(records, bounds):
    output, names = [], ['']
    for record in records:
        tags = record['tags']
        highway = tags.get('highway', '').removesuffix('_link')
        if highway not in ROAD_CLASSES or tags.get('tunnel') in ('yes', 'building_passage'):
            continue
        points = shape(record)
        if len(points) < 2:
            continue
        kind = ROAD_CLASSES[highway]
        direction = {'yes': 1, '-1': -1, 'no': 0}.get(tags.get('oneway'), 0)
        if 'oneway' not in tags and (highway == 'motorway' or tags.get('junction') == 'roundabout'):
            direction = 1
        lanes = min(8, int(number(tags.get('lanes'))) or (1 if kind >= 3 or direction else 2))
        width = road_width(tags, kind, lanes)
        level = 2 if record['id'] == BRIDGE_ID else int(tags.get('bridge', 'no') != 'no')
        public = tags.get('motor_vehicle', tags.get('access', 'yes')) not in ('no', 'private')
        for part in pieces(LineString(points).intersection(bounds), 'LineString'):
            if part.length < .7:
                continue
            name = tags.get('name', '')
            if name not in names:
                names.append(name)
            output.append([record['id'], names.index(name), kind, round(width, 2), lanes, direction, level,
                           public, coordinates(part)])
    return names, output


def building_polygons(record):
    if record['type'] == 'way':
        points = shape(record)
        if len(points) >= 4 and points[0] == points[-1]:
            yield Polygon(points)
        return
    parts = defaultdict(list)
    for member in record.get('members', []):
        points = shape(member)
        if len(points) >= 2 and member.get('role') in ('outer', 'inner'):
            parts[member['role']].append(LineString(points))
    if parts['outer']:
        outer = unary_union(list(polygonize(linemerge(parts['outer']))))
        inner = unary_union(list(polygonize(linemerge(parts['inner'])))) if parts['inner'] else Polygon()
        yield outer.difference(inner)


def buildings(records, land, measured):
    footprints = []
    seen = set()
    footprints_geo = []
    used = {m['ref'] for r in records if r['type'] == 'relation' for m in r.get('members', [])
            if m['type'] == 'way' and m.get('role') in ('outer', 'inner')}
    for record in records:
        if record['type'] == 'way' and record['id'] in used:
            continue
        tags = record['tags']
        height = number(tags.get('height'))
        levels = number(tags.get('building:levels'))
        for raw in building_polygons(record):
            footprint = raw if raw.is_valid else raw.buffer(0)
            for polygon in pieces(footprint.intersection(land).simplify(.23, preserve_topology=True), 'Polygon'):
                if polygon.area < 9 or polygon.normalize().wkb in seen:
                    continue
                seen.add(polygon.normalize().wkb)
                footprints_geo.append(polygon)
                footprints.append(building_record(polygon, height or 3.05 * levels, record['id'], measured))
    return footprints, footprints_geo


def building_record(polygon, height, identifier, measured):
    estimate = 2.8 if polygon.area < 25 else 5.8 if polygon.area < 105 else 8.9 if polygon.area < 240 else 13.0
    surveyed = height or measured(polygon)
    top = min(140, surveyed or estimate)
    style = 0 if top < 8 else 1 + identifier % 3
    return [round(top, 1), bool(surveyed), style, rings(polygon)]


def municipal_buildings(cache, land, osm, measured):
    existing = STRtree(osm)
    footprints = []
    page_size = 5000
    start = 0
    seen = set()
    while True:
        # O serviço de cadastro é público. O recorte recebe somente geometria.
        query = dict(service='WFS', version='2.0.0', request='GetFeature', typeNames='Geoportal:cad_edificacao',
                     srsName='EPSG:32722', bbox=service_bbox(BOUNDS) + ',EPSG:32722', outputFormat='application/json',
                     propertyName='geom', count=page_size, startIndex=start)
        key = cache / f'pmf-edificacoes-{start}.json'
        if not key.exists():
            with urlopen(Request(GEOFLORIPA + '?' + urlencode(query), headers={'User-Agent': 'ManezinhoTA-geodata-pilot/1.0'}), timeout=60) as response:
                payload = response.read()
            if not isinstance(json.loads(payload).get('features'), list):
                raise ValueError('Cadastro municipal não retornou um GeoJSON válido.')
            key.write_bytes(payload)
        batch = json.loads(key.read_bytes())['features']
        for feature in batch:
            if not feature['geometry']:
                continue
            geo = transform(geo_shape(feature['geometry']), lambda x, y: (x - EAST, NORTH - y), interleaved=False)
            if not geo.is_valid:
                geo = geo.buffer(0)
            identifier = int(feature['id'].rsplit('.', 1)[-1])
            for polygon in pieces(geo.intersection(land), 'Polygon'):
                if polygon.area < 20:
                    continue
                nearby = [osm[index] for index in existing.query(polygon, predicate='intersects')]
                if nearby and polygon.intersection(unary_union(nearby)).area > polygon.area * .22:
                    continue
                polygon = polygon.simplify(.36, preserve_topology=True)
                signature = polygon.normalize().wkb
                if signature in seen:
                    continue
                seen.add(signature)
                footprints.append(building_record(polygon, 0, identifier, measured))
        if len(batch) < page_size:
            return footprints
        start += page_size


def routing(records, names):
    graph = defaultdict(dict)
    neighbors = defaultdict(set)
    starts = []
    entrances = []
    for key, title, wgs, label, way in STARTS:
        road = next(r for r in records if r[0] == way and names[r[1]] == label)
        line = LineString(list(zip(road[-1][::2], road[-1][1::2])))
        distance = min(line.length - .2, max(.2, line.project(Point(project(*wgs)))))
        start = line.interpolate(distance)
        front = line.interpolate(min(line.length, distance + 1))
        a, b = start.coords[0], front.coords[0]
        anchor = tuple(round(c, 1) for c in a)
        heading = math.atan2(b[0] - a[0], b[1] - a[1])
        vertices = list(line.coords)
        first, last = min(zip(vertices, vertices[1:]), key=lambda pair: LineString(pair).distance(start))
        entrances.append((first, last, anchor, road[5]))
        starts.append([key, title, anchor, round(heading, 5), way])
    for _, _, kind, _, _, direction, _, public, flat in records:
        if kind == 4 or not public:
            continue
        points = list(zip(flat[::2], flat[1::2]))
        for a, b in zip(points, points[1:]):
            if a == b:
                continue
            distance = math.dist(a, b)
            if direction >= 0:
                graph[a][b] = distance
            if direction <= 0:
                graph[b][a] = distance
            neighbors[a].add(b)
            neighbors[b].add(a)
    for first, last, anchor, direction in entrances:
        if direction >= 0:
            graph[first][anchor] = math.dist(first, anchor)
            graph[anchor][last] = math.dist(anchor, last)
        if direction <= 0:
            graph[last][anchor] = math.dist(last, anchor)
            graph[anchor][first] = math.dist(anchor, first)

    def shortest(start, end):
        queue, best, parent = [(0, start)], {start: 0}, {}
        while queue:
            dist, node = heappop(queue)
            if node == end:
                path = [node]
                while node != start:
                    node = parent[node]
                    path.append(node)
                return round(dist), [value for point in reversed(path) for value in point]
            if dist != best[node]:
                continue
            for adjacent, length in graph[node].items():
                if dist + length < best.get(adjacent, math.inf):
                    best[adjacent] = dist + length
                    parent[adjacent] = node
                    heappush(queue, (dist + length, adjacent))
        raise ValueError(f'Sem rota entre as âncoras {start} e {end}')

    legs = [shortest(a[2], b[2]) for a, b in zip(starts, starts[1:])]
    return starts, legs, [c for p, links in neighbors.items() if len(links) >= 3 for c in p]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'manezinho-piloto-fontes')
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    base = source(cache, 'vias', ('way[highway]', 'way[natural=coastline]', 'way[leisure~"^(park|garden|pitch)$"]',
                                 'way[landuse~"^(grass|forest)$"]'))
    footprints = source(cache, 'edificios', ('way[building]', 'relation[building]'))
    coastline = source(cache, 'costa-regional', ('way[natural=coastline]',), '(-27.68,-48.68,-27.50,-48.42)')
    dem = download(cache / 'copdem.tif', DEM)
    mdt, mds = state_raster(cache, 'MDT'), state_raster(cache, 'MDS')
    measured = heights_from_survey(mds, mdt)
    bounds = box(*BOUNDS)
    context = coast(coastline['elements'], box(*CONTEXT))
    land = context.intersection(bounds)
    osm_buildings, osm_polygons = buildings(footprints['elements'], land, measured)
    names, network = roads(base['elements'], bounds)
    starts, legs, junctions = routing(network, names)
    parks = []
    for record in base['elements']:
        tags = record['tags']
        if tags.get('leisure') not in ('park', 'garden', 'pitch') and tags.get('landuse') not in ('grass', 'forest'):
            continue
        for area in building_polygons(record):
            area = area if area.is_valid else area.buffer(0)
            parks.extend(rings(p) for p in pieces(segmentize(area.intersection(land), 22), 'Polygon') if p.area > 25)
    dataset = {
        'bounds': BOUNDS, 'osmDate': base['osm3s']['timestamp_osm_base'], 'names': names, 'roads': network,
        'terrain': terrain(mdt, context, BOUNDS, 18), 'contextTerrain': terrain(dem, context, CONTEXT, 180, True),
        'contextGround': ground_mesh(context.difference(bounds), CONTEXT, 180),
        'contextBounds': CONTEXT, 'land': [rings(p) for p in pieces(land, 'Polygon')],
        'ground': ground_mesh(land, BOUNDS, 18), 'parks': parks,
        'buildings': osm_buildings, 'municipal': municipal_buildings(cache, land, osm_polygons, measured),
        'starts': starts, 'legs': legs, 'junctions': junctions,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text('/* Vias e camada buildings ODbL © OpenStreetMap contributors. Camada municipal © Prefeitura de Florianópolis. */\n'
                   'window.MTAGeografiaPiloto = ' + json.dumps(dataset, ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8')
    photography(cache)
    print(f"{len(network)} vias e caminhos, {len(osm_buildings)} contornos OSM, {len(dataset['municipal'])} contornos municipais, "
          f"rota {sum(leg[0] for leg in legs)} m, {OUT.stat().st_size:,} bytes")


if __name__ == '__main__':
    main()
