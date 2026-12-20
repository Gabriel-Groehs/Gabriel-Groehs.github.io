"""Prepara os recortes georreferenciados da maquete Floripa 3D.

Uso: python scripts/floripa-3d/gerar_malhas.py [sul centro norte ...]
Requer numpy, shapely >= 2.1, pyproj, rasterio e Pillow.
As fontes brutas são guardadas em cache, fora do repositório.
"""

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import importlib.util
import json
import math
from pathlib import Path
import shutil
import tempfile
import time
import unicodedata
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageChops
from pyproj import Transformer
import rasterio
from rasterio.features import rasterize
from rasterio.enums import Resampling
from rasterio.transform import Affine, from_origin
from rasterio.warp import reproject
import shapely
from shapely.geometry import LineString, Polygon, box


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/floripa-3d'
PILOT_CACHE = Path(tempfile.gettempdir()) / 'manezinho-piloto-fontes'
CACHE = Path(tempfile.gettempdir()) / 'floripa-3d-fontes'
PREVIOUS = ROOT / 'scripts/manezinho/gerar_piloto_geografico.py'
spec = importlib.util.spec_from_file_location('geografia_manezinho', PREVIOUS)
geo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(geo)
geo.ROAD_CLASSES.update({'track': 3, 'bridleway': 4})

REGIONS = {
    'sul': {'title': 'Açores e Pântano do Sul', 'bbox': (-27.802, -48.542, -27.758, -48.492),
            'origin': (-48.517, -27.780),
            'views': [('Praia dos Açores', -48.5275, -27.7870), ('Pântano do Sul', -48.5059, -27.7791),
                      ('Costa de Dentro', -48.5370, -27.7790)]},
    'centro': {'title': 'Centro e Beira-Mar', 'bbox': (-27.604, -48.578, -27.575, -48.523),
               'origin': (-48.5505, -27.5895),
               'views': [('Ponte Hercílio Luz', -48.56967, -27.59455), ('Mercado Público', -48.55225, -27.59802),
                         ('Praça XV de Novembro', -48.54941, -27.59740), ('Beira-Mar Norte', -48.5506, -27.5860),
                         ('Avenida Mauro Ramos', -48.54316, -27.5894)]},
    'norte': {'title': 'Jurerê e Canasvieiras', 'bbox': (-27.459, -48.522, -27.414, -48.445),
              'origin': (-48.4835, -27.4365),
              'views': [('Jurerê Internacional', -48.5080, -27.4390), ('Jurerê Tradicional', -48.4880, -27.4390),
                        ('Canasvieiras', -48.4591, -27.4302), ('Forte de São José da Ponta Grossa', -48.5160, -27.4311)]},
}

OVERPASS = ('https://overpass.openstreetmap.fr/api/interpreter',
            'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter')
PROJECTION = Transformer.from_crs(4326, 32722, always_xy=True)
STATE_PROJECTION = Transformer.from_crs(4326, 31982, always_xy=True)

VIA_SELECTORS = ('way[highway]',)
BUILDING_SELECTORS = ('way[building]', 'relation[building]')
LAND_SELECTORS = ('way[natural~"^(beach|sand|wood|scrub|grassland|water|bare_rock)$"]',
                  'relation[natural~"^(beach|sand|wood|scrub|grassland|water|bare_rock)$"]',
                  'way[landuse~"^(grass|forest|meadow|recreation_ground|reservoir|basin)$"]',
                  'relation[landuse~"^(grass|forest|meadow|recreation_ground|reservoir|basin)$"]',
                  'way[leisure~"^(park|garden|pitch|nature_reserve)$"]',
                  'relation[leisure~"^(park|garden|pitch|nature_reserve)$"]', 'way[amenity=parking]')
POI_SELECTORS = ('nwr[place~"^(suburb|neighbourhood|quarter|village)$"][name]',
                 'nwr[tourism~"^(attraction|museum|viewpoint|artwork)$"][name]',
                 'nwr[historic][name]', 'nwr[amenity~"^(place_of_worship|marketplace|theatre|hospital|university)$"][name]',
                 'nwr[natural=beach][name]')
FURNITURE_SELECTORS = ('node[highway~"^(traffic_signals|crossing|street_lamp|bus_stop)$"]',
                        'node[natural=tree]', 'way[barrier~"^(wall|retaining_wall)$"]')
DETAIL_STEP = 12


def log(message):
    print(message, flush=True)


def download(path, url, validate, retries=3):
    if path.exists():
        try:
            validate(path.read_bytes())
            return path
        except Exception:
            path.unlink()
    last = None
    for attempt in range(retries):
        try:
            request = Request(url, headers={'User-Agent': 'Floripa3D-geodata/1.0 (maquete local)'})
            with urlopen(request, timeout=150) as response:
                payload = response.read()
            validate(payload)
            path.write_bytes(payload)
            log(f'  {path.name}: {len(payload):,} bytes')
            return path
        except Exception as error:
            last = error
            log(f'  tentativa {attempt + 1}: {path.name}: {error}')
            if attempt + 1 < retries:
                time.sleep(3 + attempt * 4)
    raise RuntimeError(f'Falha ao obter {path.name}: {last}')


def osm_json(payload):
    data = json.loads(payload)
    if not isinstance(data.get('elements'), list) or data.get('remark'):
        raise ValueError(data.get('remark', 'Resposta Overpass incompleta'))
    return data


def osm(cache, name, selectors, bbox):
    path = cache / f'{name}.json'
    if path.exists():
        return osm_json(path.read_bytes())
    bounds = '(' + ','.join(map(str, bbox)) + ')'
    query = '[out:json][timeout:90];(' + ''.join(f'{item}{bounds};' for item in selectors) + ');out geom;'
    for endpoint in OVERPASS:
        try:
            return osm_json(download(path, endpoint + '?' + urlencode({'data': query}), osm_json, 1).read_bytes())
        except RuntimeError:
            continue
    raise RuntimeError(f'Nenhum servidor Overpass retornou {name}')


def tiff(payload):
    if payload[:2] not in (b'II', b'MM'):
        raise ValueError('Resposta não é GeoTIFF')


def jpeg(payload):
    if not payload.startswith(b'\xff\xd8'):
        raise ValueError('Resposta não é JPEG')


def configure(region):
    lon, lat = region['origin']
    geo.EAST, geo.NORTH = PROJECTION.transform(lon, lat)
    south, west, north, east = region['bbox']
    corners = [geo.project(x, y) for x in (west, east) for y in (south, north)]
    if region['title'].startswith('Centro'):
        bounds, context = (-2530, -1430, 2520, 1450), (-10400, -8500, 11300, 7800)
    else:
        bounds = (math.floor(min(p[0] for p in corners) / 20) * 20,
                  math.floor(min(p[1] for p in corners) / 20) * 20,
                  math.ceil(max(p[0] for p in corners) / 20) * 20,
                  math.ceil(max(p[1] for p in corners) / 20) * 20)
        context = tuple(v + (-4400 if i < 2 else 4400) for i, v in enumerate(bounds))
    geo.BOUNDS, geo.CONTEXT = bounds, context
    return bounds, context


def expanded_bbox(bounds, margin=120):
    inverse = Transformer.from_crs(32722, 4326, always_xy=True)
    x0, z0, x1, z1 = bounds
    points = [inverse.transform(geo.EAST + x, geo.NORTH - z)
              for x in (x0 - margin, x1 + margin) for z in (z0 - margin, z1 + margin)]
    return (round(min(p[1] for p in points), 6), round(min(p[0] for p in points), 6),
            round(max(p[1] for p in points), 6), round(max(p[0] for p in points), 6))


def state_raster(cache, region, bounds, layer):
    easting, northing = STATE_PROJECTION.transform(*region['origin'])
    x0, z0, x1, z1 = bounds
    query = [('service', 'WCS'), ('version', '2.0.1'), ('request', 'GetCoverage'),
             ('coverageId', f'SIGSC__{layer}-2012'), ('format', 'image/tiff'),
             ('subset', f'E({easting + x0 - 80},{easting + x1 + 80})'),
             ('subset', f'N({northing - z1 - 80},{northing - z0 + 80})'), ('scaleFactor', '0.5')]
    return download(cache / f'sc-{layer.lower()}.tif', geo.SIGSC + '?' + urlencode(query), tiff)


def photo(cache, bounds, name, maximum):
    x0, z0, x1, z1 = bounds
    scale = min(maximum / (x1 - x0), maximum / (z1 - z0))
    width, height = max(1, round((x1 - x0) * scale)), max(1, round((z1 - z0) * scale))
    query = dict(service='WMS', version='1.1.1', request='GetMap', layers='SIGSC:OrtoRGB-Landsat-2012',
                 styles='', srs='EPSG:32722', bbox=geo.service_bbox(bounds), width=width, height=height,
                 format='image/jpeg')
    return download(cache / f'sc-{name}.jpg', geo.SIGSC + '?' + urlencode(query), jpeg)


def municipal_photo(cache, bounds, fallback, maximum=6144):
    """Ortomosaico de 2016 do GeoPortal em quatro blocos, com preenchimento SIGSC 2012."""
    target = cache / f'pmf-2016-{maximum}-q86-fade.jpg'
    if target.exists():
        return target
    x0, z0, x1, z1 = bounds
    scale = maximum / max(x1 - x0, z1 - z0)
    width, height = round((x1 - x0) * scale), round((z1 - z0) * scale)
    xs, ys = (0, width // 2, width), (0, height // 2, height)

    def tile(i, j):
        a, b, c, d = xs[i], ys[j], xs[i + 1], ys[j + 1]
        tile_bounds = (x0 + (x1 - x0) * a / width, z0 + (z1 - z0) * b / height,
                       x0 + (x1 - x0) * c / width, z0 + (z1 - z0) * d / height)
        query = dict(service='WMS', version='1.1.1', request='GetMap', layers='Geoportal:201601MUN',
                     styles='', srs='EPSG:32722', bbox=geo.service_bbox(tile_bounds), width=c - a,
                     height=d - b, format='image/jpeg')
        path = download(cache / f'pmf-2016-{maximum}-{i}-{j}.jpg', geo.GEOFLORIPA + '?' + urlencode(query), jpeg)
        return i, j, path

    if fallback:
        with Image.open(fallback) as original:
            base = original.convert('RGB').resize((width, height), Image.Resampling.BICUBIC)
            canvas = base.copy()
    else:
        base = None
        canvas = Image.new('RGB', (width, height), '#65817e')
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(tile, i, j) for i in range(2) for j in range(2)]
        completed = 0
        for job in jobs:
            try:
                i, j, path = job.result()
                with Image.open(path) as original:
                    image = original.convert('RGB')
                    r, g, b = image.split()
                    # O fundo sem dados do serviço WMS é preto; preserva a foto estadual nesses pixels.
                    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda p: 255 if p > 12 else 0)
                    canvas.paste(image, (xs[i], ys[j]), mask)
                    completed += 1
            except Exception as error:
                log(f'  Bloco municipal indisponível: {error}')
        if completed != 4:
            raise RuntimeError('Ortomosaico municipal incompleto')
    if base is not None:
        # A foto estadual é usada também junto ao limite externo do recorte, para
        # suavizar a transição de cor para o relevo regional, que utiliza a mesma fonte.
        fade = max(1, round(240 * scale))
        x_axis, z_axis = np.arange(width, dtype=np.float32), np.arange(height, dtype=np.float32)
        x_distance = np.minimum(x_axis, x_axis[::-1])
        z_distance = np.minimum(z_axis, z_axis[::-1])
        weight = np.clip(np.minimum(z_distance[:, None], x_distance[None, :]) / fade, 0, 1)
        mask = Image.fromarray(np.round(255 * weight * weight * (3 - 2 * weight)).astype('uint8'))
        canvas = Image.composite(canvas, base, mask)
    canvas.save(target, 'JPEG', quality=86, optimize=True, subsampling=2)
    log(f'  Ortofoto municipal: {width} × {height}, {target.stat().st_size:,} bytes')
    return target


def terrain(dem, land, bounds, step, surface_model=False):
    x, z, x1, z1 = bounds
    cols, rows = math.ceil((x1 - x) / step) + 1, math.ceil((z1 - z) / step) + 1
    elevations = np.zeros((rows, cols), dtype=np.float32)
    transform = from_origin(geo.EAST + x - step / 2, geo.NORTH - z + step / 2, step, step)
    with rasterio.open(dem) as raster:
        reproject(rasterio.band(raster, 1), elevations, dst_crs='EPSG:32722',
                  dst_transform=transform, resampling=Resampling.bilinear)
    elevations = np.nan_to_num(elevations, nan=0, posinf=0, neginf=0)
    elevations = np.clip(elevations, 0, 1200)
    if surface_model:
        padded = np.pad(elevations, 1, mode='edge')
        median = np.median([padded[j:j + rows, i:i + cols] for j in range(3) for i in range(3)], axis=0)
        elevations = np.minimum(elevations, median + 1.5) * .35 + .65 * median
    xx, zz = np.meshgrid(x + np.arange(cols) * step, z + np.arange(rows) * step)
    pts = shapely.points(xx.ravel(), zz.ravel())
    mask = shapely.covers(land, pts)
    result = np.zeros(pts.shape[0], np.float32)
    result[mask] = elevations.ravel()[mask] * np.clip(shapely.distance(pts[mask], land.boundary) / (45 if surface_model else 10), 0, 1)
    return [x, z, step, cols, rows, np.rint(result * 10).astype(int).tolist()]


def ground_mesh(land, bounds, step):
    """Grade regular recortada na orla e no limite do nível de detalhe."""
    x0, z0, x1, z1 = bounds
    xs, zs = np.arange(x0, x1, step), np.arange(z0, z1, step)
    xx, zz = np.meshgrid(xs, zs)
    left, top = xx.ravel(), zz.ravel()
    right, bottom = np.minimum(left + step, x1), np.minimum(top + step, z1)
    tiles = shapely.box(left, top, right, bottom)
    shapely.prepare(land)
    full = shapely.covers(land, tiles)
    partial = shapely.intersects(land, tiles) & ~full
    vertices, index, faces = [], {}, []

    def vertex(x, z):
        key = (round(float(x), 1), round(float(z), 1))
        if key not in index:
            index[key] = len(vertices) // 2
            vertices.extend(key)
        return index[key]

    for i in np.flatnonzero(full):
        a, b = vertex(left[i], top[i]), vertex(right[i], top[i])
        c, d = vertex(right[i], bottom[i]), vertex(left[i], bottom[i])
        faces.extend((a, c, b, a, d, c))
    for i in np.flatnonzero(partial):
        a, b, c, d = (left[i], top[i]), (right[i], top[i]), (right[i], bottom[i]), (left[i], bottom[i])
        for corners in ((a, c, b), (a, d, c)):
            for polygon in geo.pieces(land.intersection(Polygon(corners)), 'Polygon'):
                for triangle in shapely.constrained_delaunay_triangles(polygon).geoms:
                    p = list(triangle.exterior.coords)[:3]
                    ids = [vertex(*pair) for pair in p]
                    if len(set(ids)) != 3:
                        continue
                    cross = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])
                    faces.extend(ids if cross < 0 else ids[::-1])
    return [vertices, faces]


def context_mesh(regional_land, bounds, context, coarse_step):
    """A faixa de transição compartilha o passo da malha detalhada na borda interna."""
    margin = DETAIL_STEP * 20
    transition = (bounds[0] - margin, bounds[1] - margin, bounds[2] + margin, bounds[3] + margin)
    inner_land = regional_land.intersection(box(*transition)).difference(box(*bounds))
    outer_land = regional_land.difference(box(*transition))
    fine_vertices, fine_faces = ground_mesh(inner_land, transition, DETAIL_STEP)
    coarse_vertices, coarse_faces = ground_mesh(outer_land, context, coarse_step)
    offset = len(fine_vertices) // 2
    fine_vertices.extend(coarse_vertices)
    fine_faces.extend(i + offset for i in coarse_faces)
    return [fine_vertices, fine_faces]


def road_network(records, bounds):
    names, network = geo.roads(records, bounds)
    tags_by_id = {r['id']: r['tags'] for r in records if r['type'] == 'way'}
    links = {}
    for record in network:
        tags = tags_by_id[record[0]]
        record.append({key: tags[key] for key in ('highway', 'surface', 'maxspeed', 'sidewalk', 'lit', 'ref', 'bridge') if key in tags})
        coordinates = list(zip(record[8][::2], record[8][1::2]))
        for a, b in zip(coordinates, coordinates[1:]):
            links.setdefault(a, set()).add(b)
            links.setdefault(b, set()).add(a)
    junctions = [c for p, neighbors in links.items() if len(neighbors) >= 3 for c in p]
    return names, network, junctions


def osm_buildings(records, land, measured):
    footprints, polygons = [], []
    used = {m['ref'] for r in records if r['type'] == 'relation' for m in r.get('members', [])
            if m['type'] == 'way' and m.get('role') in ('outer', 'inner')}
    seen = set()
    for record in records:
        if record['type'] == 'way' and record['id'] in used:
            continue
        tags = record.get('tags', {})
        height = geo.number(tags.get('height')) or 3.0 * geo.number(tags.get('building:levels'))
        for raw in geo.building_polygons(record):
            footprint = raw if raw.is_valid else raw.buffer(0)
            for polygon in geo.pieces(footprint.intersection(land).simplify(.23, preserve_topology=True), 'Polygon'):
                if polygon.area < 9 or polygon.normalize().wkb in seen:
                    continue
                seen.add(polygon.normalize().wkb)
                polygons.append(polygon)
                building = geo.building_record(polygon, height, record['id'], measured)
                building.append({'osmId': record['id'], 'osmType': record['type'],
                                 **{key: tags[key] for key in ('name', 'building', 'building:levels', 'height',
                                     'roof:shape', 'roof:height', 'roof:colour', 'building:colour', 'building:material') if key in tags}})
                footprints.append(building)
    return footprints, polygons


def mapped_surfaces(records, land):
    result = []
    for record in records:
        tags = record.get('tags', {})
        natural, landuse, leisure = tags.get('natural'), tags.get('landuse'), tags.get('leisure')
        kind = ('pool' if leisure == 'swimming_pool' else 'sand' if natural in ('beach', 'sand') else 'wood' if natural == 'wood' or landuse == 'forest'
                else 'water' if natural == 'water' or landuse in ('reservoir', 'basin') else 'rock' if natural == 'bare_rock'
                else 'parking' if tags.get('amenity') == 'parking' else 'pitch' if leisure == 'pitch' else 'green')
        for raw in geo.building_polygons(record):
            if not raw.is_valid:
                raw = raw.buffer(0)
            for polygon in geo.pieces(raw.intersection(land).simplify(.5, preserve_topology=True), 'Polygon'):
                if polygon.area > 20:
                    result.append([kind, geo.rings(shapely.segmentize(polygon, 20)), tags.get('name', '')])
    return result


def markers(records, region, bounds):
    result = []
    used = set()

    def normalized(text):
        return ''.join(c for c in unicodedata.normalize('NFD', text.casefold()) if unicodedata.category(c) != 'Mn')

    def position(record):
        if 'lon' in record:
            return geo.project(record['lon'], record['lat'])
        points = geo.shape(record)
        if not points:
            points = [p for member in record.get('members', []) for p in geo.shape(member)]
        if points:
            return tuple(sum(p[i] for p in points) / len(points) for i in range(2))

    for title, lon, lat in region['views']:
        x, z = geo.project(lon, lat)
        key = normalized(title).replace('forte de sao jose', 'fortaleza de sao jose')
        matches = [record for record in records if normalized(record.get('tags', {}).get('name', '')).startswith(key)]
        exact = [p for p in (position(record) for record in matches) if p and math.dist(p, (x, z)) < 1500]
        if exact:
            x, z = min(exact, key=lambda p: math.dist(p, (x, z)))
        result.append([title, round(x, 1), round(z, 1), 'view'])
        used.add(normalized(title))
    for record in records:
        tags = record.get('tags', {})
        name = tags.get('name', '')
        if not name or normalized(name) in used:
            continue
        coords = position(record)
        if not coords:
            continue
        x, z = coords
        if not (bounds[0] <= x <= bounds[2] and bounds[1] <= z <= bounds[3]):
            continue
        kind = ('neighborhood' if 'place' in tags else 'beach' if tags.get('natural') == 'beach' else
                'heritage' if 'historic' in tags else 'poi')
        used.add(normalized(name))
        result.append([name, round(x, 1), round(z, 1), kind])
    return result


def polygon_from_rings(rings):
    return Polygon(np.asarray(rings[0]).reshape(-1, 2), [np.asarray(r).reshape(-1, 2) for r in rings[1:]])


def street_objects(records, bounds):
    objects, tree_nodes, walls = [], [], []
    rect = box(*bounds)
    for record in records:
        tags = record.get('tags', {})
        if record['type'] == 'node':
            x, z = geo.project(record['lon'], record['lat'])
            if not (bounds[0] <= x <= bounds[2] and bounds[1] <= z <= bounds[3]):
                continue
            if tags.get('natural') == 'tree':
                tree_nodes.append((x, z, geo.number(tags.get('height'))))
            else:
                objects.append([tags.get('highway'), round(x, 1), round(z, 1), tags.get('crossing', ''), tags.get('name', '')])
        elif tags.get('barrier') in ('wall', 'retaining_wall'):
            points = geo.shape(record)
            if len(points) < 2:
                continue
            for line in geo.pieces(LineString(points).intersection(rect), 'LineString'):
                if line.length > 1.5:
                    walls.append([geo.coordinates(line), min(7, geo.number(tags.get('height')) or (2.0 if tags['barrier'] == 'retaining_wall' else 1.6)), tags['barrier']])
    return objects, tree_nodes, walls


def heritage_landmarks(records, bounds):
    output = []
    for record in records:
        tags = record.get('tags', {})
        if tags.get('historic') != 'fort' or not tags.get('name'):
            continue
        for polygon in geo.building_polygons(record):
            if not polygon.is_valid:
                polygon = polygon.buffer(0)
            for piece in geo.pieces(polygon.intersection(box(*bounds)), 'Polygon'):
                if piece.area > 100:
                    output.append([tags['name'], geo.rings(piece)])
    return output


def survey_trees(dataset, mdt_path, mds_path, photo_path, tree_nodes):
    """Indícios de copas no MDS de 2012, filtrados por edificações, vias e vegetação aérea."""
    with rasterio.open(mdt_path) as terrain_file, rasterio.open(mds_path) as surface_file:
        if terrain_file.shape != surface_file.shape or terrain_file.transform != surface_file.transform:
            return []
        matrix = surface_file.read(1) - terrain_file.read(1)
        source_transform = terrain_file.transform
    pixel = source_transform.a
    x0, z0 = source_transform.c - geo.EAST, geo.NORTH - source_transform.f
    transform = Affine(pixel, 0, x0, 0, -source_transform.e, z0)
    shape = matrix.shape
    shapes = []
    for building in dataset['buildings'] + dataset['municipal']:
        polygon = polygon_from_rings(building[3])
        if not polygon.is_valid:
            polygon = polygon.buffer(0)
        if not polygon.is_empty:
            shapes.append((polygon.buffer(1.5), 1))
    for road in dataset['roads']:
        line = LineString(np.asarray(road[8]).reshape(-1, 2))
        if line.length:
            shapes.append((line.buffer(road[3] / 2 + 1.3), 1))
    occupied = rasterize(shapes, out_shape=shape, transform=transform, all_touched=True, dtype='uint8') if shapes else np.zeros(shape, np.uint8)
    green = [(polygon_from_rings(rings).buffer(0), 2 if kind == 'wood' else 1)
             for kind, rings, _ in dataset['surfaces'] if kind in ('wood', 'green')]
    cover = rasterize(green, out_shape=shape, transform=transform, all_touched=False, dtype='uint8') if green else np.zeros(shape, np.uint8)
    heights = np.where((matrix >= 3.0) & (matrix <= 33) & (occupied == 0), matrix, 0).astype(np.float32)
    block = max(3, round(14 / pixel))
    rows, cols = shape
    pad = np.pad(heights, ((0, (-rows) % block), (0, (-cols) % block)))
    cells = pad.reshape(pad.shape[0] // block, block, pad.shape[1] // block, block).transpose(0, 2, 1, 3).reshape(pad.shape[0] // block, pad.shape[1] // block, block * block)
    indices = np.argmax(cells, axis=2)
    maximum = np.max(cells, axis=2)
    iy, ix = np.where(maximum >= 3.0)
    row = iy * block + indices[iy, ix] // block
    col = ix * block + indices[iy, ix] % block
    points_x = x0 + (col + .5) * pixel
    points_z = z0 + (row + .5) * (-source_transform.e)
    left, top, right, bottom = dataset['bounds']
    mask = (points_x >= left) & (points_x <= right) & (points_z >= top) & (points_z <= bottom)
    row, col, points_x, points_z = row[mask], col[mask], points_x[mask], points_z[mask]
    h = matrix[row, col]
    classified = cover[row, col]
    vegetation = classified > 0
    if photo_path and photo_path.exists():
        with Image.open(photo_path) as image:
            sample = np.asarray(image.convert('RGB').resize((2048, 2048), Image.Resampling.BILINEAR), dtype=np.float32)
        tx = np.clip(((points_x - left) / (right - left) * 2047).astype(int), 0, 2047)
        tz = np.clip(((points_z - top) / (bottom - top) * 2047).astype(int), 0, 2047)
        rgb = sample[tz, tx]
        vegetation |= (rgb[:, 1] >= rgb[:, 0] + 2) & (rgb[:, 1] >= rgb[:, 2] + 4) & (rgb[:, 1] > 20)
    # As árvores em lotes urbanizados são priorizadas. A mata recebe amostragem mais espaçada.
    forest = (classified == 2) & vegetation
    urban = (classified != 2) & vegetation
    urban_idx = np.flatnonzero(urban)
    forest_idx = np.flatnonzero(forest)
    if len(urban_idx) > 7500:
        urban_idx = urban_idx[::math.ceil(len(urban_idx) / 7500)]
    forest_idx = forest_idx[::max(2, math.ceil(len(forest_idx) / 6500))]
    output = []
    used = set()

    def append(x, z, height, source):
        key = (round(x / 6), round(z / 6))
        if key in used:
            return
        used.add(key)
        radius = min(6.5, max(1.6, height * .30))
        output.append([round(float(x), 1), round(float(z), 1), round(float(height), 1), round(float(radius), 1), source])

    for x, z, tagged_height in tree_nodes:
        i, j = int((x - x0) / pixel), int((z - z0) / (-source_transform.e))
        measured = float(matrix[j, i]) if 0 <= i < cols and 0 <= j < rows else 0
        height = tagged_height or (measured if 3 < measured < 30 else 6.5)
        append(x, z, min(30, height), 'osm')
    for index in np.concatenate((urban_idx, forest_idx)):
        append(points_x[index], points_z[index], min(26, h[index]), 'survey')
    return output


def improve_details(code):
    region = REGIONS[code]
    bounds, context = configure(region)
    cache = CACHE / code
    data = read_dataset(code)
    log(f'\nDetalhamento de {region["title"]}')
    coast = osm_json((cache / 'costa-regional.json').read_bytes())
    regional_land = geo.coast(coast['elements'], box(*context))
    land = regional_land.intersection(box(*bounds))
    mdt = cache / 'sc-mdt.tif'
    mds = cache / 'sc-mds.tif'
    if not mdt.exists():
        mdt = CACHE / 'copdem.tif'
    data['terrain'] = terrain(mdt, regional_land, bounds, DETAIL_STEP, mdt.name == 'copdem.tif')
    data['ground'] = ground_mesh(land, bounds, DETAIL_STEP)
    data['contextGround'] = context_mesh(regional_land, bounds, context, data['contextTerrain'][2])
    data['land'] = [geo.rings(p) for p in geo.pieces(land, 'Polygon')]
    log(f'  Terreno: {len(data["ground"][1]) // 3:,} triângulos, passo de {DETAIL_STEP} m')
    via = osm_json((cache / 'vias.json').read_bytes())
    data['names'], data['roads'], data['junctions'] = road_network(via['elements'], box(*bounds))
    poi = osm_json((cache / 'pontos.json').read_bytes())
    data['markers'] = markers(poi['elements'], region, bounds)
    data['heritage'] = heritage_landmarks(poi['elements'], bounds)
    try:
        pools = osm(cache, 'piscinas', ('way[leisure=swimming_pool]', 'relation[leisure=swimming_pool]'), expanded_bbox(bounds))
        data['surfaces'] = [surface for surface in data['surfaces'] if surface[0] != 'pool'] + mapped_surfaces(pools['elements'], land)
    except RuntimeError as error:
        log(f'  Piscinas OSM indisponíveis: {error}')
    try:
        fixtures = osm(cache, 'mobiliario', FURNITURE_SELECTORS, expanded_bbox(bounds))
        data['streetObjects'], tree_nodes, data['walls'] = street_objects(fixtures['elements'], bounds)
        data['treeLandmarks'] = []
        for record in fixtures['elements']:
            tags = record.get('tags', {})
            if record['type'] != 'node' or tags.get('natural') != 'tree' or not tags.get('name'):
                continue
            x, z = geo.project(record['lon'], record['lat'])
            if not (bounds[0] <= x <= bounds[2] and bounds[1] <= z <= bounds[3]):
                continue
            name = tags['name']
            height = geo.number(tags.get('height')) or (13 if 'figueira' in name.casefold() else 8)
            radius = 16 if 'figueira' in name.casefold() else max(2, height * .3)
            data['treeLandmarks'].append([name, round(x, 1), round(z, 1), height, radius])
            if not any(marker[0].casefold() == name.casefold() for marker in data['markers']):
                data['markers'].append([name, round(x, 1), round(z, 1), 'heritage'])
    except RuntimeError as error:
        log(f'  Mobiliário OSM indisponível: {error}')
        data['streetObjects'], tree_nodes, data['walls'], data['treeLandmarks'] = [], [], [], []
    photo_path = cache / 'pmf-2016-6144-q86-fade.jpg'
    if not photo_path.exists():
        photo_path = cache / 'pmf-2016-6144-q86.jpg'
    if not photo_path.exists():
        photo_path = cache / 'pmf-2016-6144.jpg'
    if not photo_path.exists():
        photo_path = cache / 'sc-aerea.jpg'
    if mds.exists() and mdt.name != 'copdem.tif':
        data['trees'] = survey_trees(data, mdt, mds, photo_path, tree_nodes)
        data['sources']['trees'] = 'Indícios de copas no MDS–MDT SIGSC 2012, filtrados por ortofoto, vias e edificações; árvores OSM'
    else:
        data['trees'] = [[round(x, 1), round(z, 1), height or 6.5, 2.0, 'osm'] for x, z, height in tree_nodes]
    log(f'  {len(data["trees"]):,} indícios de copas e árvores OSM, {len(data["streetObjects"])} objetos viários, {len(data["walls"])} muros mapeados')
    write_dataset(code, data)


def photo_script(code, local, context):
    images = {}
    for label, path in (('local', local), ('context', context)):
        if path:
            with Image.open(path) as image:
                image.verify()
            images[label] = 'data:image/jpeg;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
    (OUT / f'{code}-fotos.js').write_text('/* Ortomosaico PMF 2016 (quando disponível), complemento e contexto SIGSC 2012. */\n'
        'window.FloripaFotos ??= {};\nwindow.FloripaFotos.' + code + '=' + json.dumps(images, separators=(',', ':')) + ';\n', encoding='utf-8')


def existing_center():
    source = ROOT / 'assets/manezinho/geo-piloto/florianopolis.js'
    raw = source.read_text(encoding='utf-8')
    return json.loads(raw[raw.index('{'):raw.rindex('}') + 1])


def read_dataset(code):
    raw = (OUT / f'{code}.js').read_text(encoding='utf-8')
    start = raw.index('=', raw.index(f'window.FloripaDados.{code}')) + 1
    return json.loads(raw[start:raw.rindex(';')])


def write_dataset(code, dataset):
    out = OUT / f'{code}.js'
    out.write_text('/* © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis, SIGSC, Copernicus. */\n'
        'window.FloripaDados ??= {};\nwindow.FloripaDados.' + code + '=' + json.dumps(dataset, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    return out


def improve_photos(code):
    region = REGIONS[code]
    bounds, context = configure(region)
    cache = CACHE / code
    cache.mkdir(parents=True, exist_ok=True)
    log(f'\nOrtofotos de {region["title"]}')
    local = photo(cache, bounds, 'aerea', 4096)
    context_photo = photo(cache, context, 'contexto', 3072)
    try:
        local = municipal_photo(cache, bounds, local)
        source = 'GeoPortal PMF ortomosaico 2016, complemento SIGSC 2012'
    except Exception as error:
        log(f'  Usando a ortofoto estadual: {error}')
        source = 'SIGSC OrtoRGB 2012'
    photo_script(code, local, context_photo)
    dataset = read_dataset(code)
    dataset['sources']['imagery'] = source
    dataset['sources']['contextImagery'] = 'SIGSC OrtoRGB 2012'
    write_dataset(code, dataset)


def build(code):
    region = REGIONS[code]
    bounds, context = configure(region)
    cache = CACHE / code
    cache.mkdir(parents=True, exist_ok=True)
    log(f'\n{region["title"]}: {bounds}, centro UTM ({geo.EAST:.2f}, {geo.NORTH:.2f})')
    bbox = expanded_bbox(bounds)
    coast_bbox = expanded_bbox(context, 1200)
    # Aproveita o levantamento e a cartografia já baixados pelo piloto do Centro.
    if code == 'centro' and (PILOT_CACHE / 'sc-mdt.tif').exists():
        for name in ('sc-mdt.tif', 'sc-mds.tif', 'sc-aerea.jpg', 'sc-contexto.jpg', 'vias.json', 'edificios.json',
                     'costa-regional.json', 'pmf-edificacoes-0.json', 'pmf-edificacoes-5000.json', 'pmf-edificacoes-10000.json'):
            if (PILOT_CACHE / name).exists() and not (cache / name).exists():
                shutil.copyfile(PILOT_CACHE / name, cache / name)
    dem_path = CACHE / 'copdem.tif'
    if not dem_path.exists() and (PILOT_CACHE / 'copdem.tif').exists():
        shutil.copyfile(PILOT_CACHE / 'copdem.tif', dem_path)
    dem = download(dem_path, geo.DEM, tiff)
    # Download de fontes independentes. Mantém as chamadas Overpass em sequência.
    with ThreadPoolExecutor(max_workers=4) as pool:
        mdt_job = pool.submit(state_raster, cache, region, bounds, 'MDT')
        mds_job = pool.submit(state_raster, cache, region, bounds, 'MDS')
        local_job = pool.submit(photo, cache, bounds, 'aerea', 4096)
        context_job = pool.submit(photo, cache, context, 'contexto', 3072)
        via = osm(cache, 'vias', VIA_SELECTORS, bbox)
        building = osm(cache, 'edificios', BUILDING_SELECTORS, bbox)
        coast = osm(cache, 'costa-regional', ('way[natural=coastline]',), coast_bbox)
        areas = osm(cache, 'superficies', LAND_SELECTORS, bbox)
        poi = osm(cache, 'pontos', POI_SELECTORS, bbox)
        try:
            mdt = mdt_job.result()
        except Exception as error:
            log(f'  MDT estadual indisponível, usando Copernicus: {error}')
            mdt = dem
        try:
            mds = mds_job.result()
            measured = geo.heights_from_survey(mds, mdt) if mdt != dem else lambda p: 0
        except Exception as error:
            log(f'  MDS estadual indisponível: {error}')
            measured = lambda p: 0
            mds = None
        def optional(job):
            try:
                return job.result()
            except Exception as error:
                log(f'  Fotografia indisponível: {error}')
                return None
        local_photo, context_photo = optional(local_job), optional(context_job)
    try:
        local_photo = municipal_photo(cache, bounds, local_photo)
        imagery_source = 'GeoPortal PMF ortomosaico 2016, complemento SIGSC 2012'
    except Exception as error:
        log(f'  Usando a ortofoto estadual: {error}')
        imagery_source = 'SIGSC OrtoRGB 2012' if local_photo else None
    log('  Construindo polígonos terrestres e malhas de elevação')
    if code == 'centro' and (ROOT / 'assets/manezinho/geo-piloto/florianopolis.js').exists():
        # O Centro já possui costa e grades validadas. Recicla os triângulos para a nova maquete.
        old = existing_center()
        land = shapely.union_all([Polygon(np.array(p[0]).reshape(-1, 2), [np.array(r).reshape(-1, 2) for r in p[1:]]) for p in old['land']])
        ground, local_terrain = old['ground'], old['terrain']
        context_ground, context_terrain = old['contextGround'], old['contextTerrain']
    else:
        regional_land = geo.coast(coast['elements'], box(*context))
        land = regional_land.intersection(box(*bounds))
        if land.is_empty or land.area < 10000:
            raise ValueError(f'Costa inválida para {code}')
        local_terrain = terrain(mdt, regional_land, bounds, 20, mdt == dem)
        context_terrain = terrain(dem, regional_land, context, 100, True)
        ground = ground_mesh(land, bounds, 20)
        context_ground = ground_mesh(regional_land.difference(box(*bounds)), context, 100)
    log('  Convertendo ruas, contornos, alturas e pontos de referência')
    names, network, junctions = road_network(via['elements'], box(*bounds))
    osm_footprints, polygons = osm_buildings(building['elements'], land, measured)
    try:
        municipal = geo.municipal_buildings(cache, land, polygons, measured)
        municipal_available = True
    except Exception as error:
        log(f'  Cadastro municipal indisponível: {error}')
        municipal = existing_center()['municipal'] if code == 'centro' else []
        municipal_available = bool(municipal)
    surfaces = mapped_surfaces(areas['elements'], land)
    points = markers(poi['elements'], region, bounds)
    dataset = {
        'version': 1, 'id': code, 'title': region['title'],
        'coordinateSystem': {'epsg': 32722, 'unit': 'm', 'originWgs84': region['origin'],
                             'originUtm': [geo.EAST, geo.NORTH], 'axes': 'X east, Y up, Z south'},
        'bboxWgs84': bbox, 'bounds': bounds, 'contextBounds': context,
        'osmDate': via.get('osm3s', {}).get('timestamp_osm_base', ''),
        'sources': {'roads': 'OpenStreetMap/ODbL', 'buildings': 'OpenStreetMap/ODbL',
                    'municipal': 'Prefeitura Municipal de Florianópolis / GeoPortal' if municipal_available else None,
                    'terrain': 'SIGSC MDT 2012' if mdt != dem else 'Copernicus DEM GLO-30',
                    'heights': 'OSM height/levels; SIGSC MDS minus MDT 2012; estimativas' if mds else 'OSM height/levels; estimativas',
                    'imagery': imagery_source, 'contextImagery': 'SIGSC OrtoRGB 2012' if context_photo else None,
                    'contextTerrain': 'Copernicus DEM GLO-30'},
        'names': names, 'roads': network, 'junctions': junctions,
        'terrain': local_terrain, 'contextTerrain': context_terrain,
        'ground': ground, 'contextGround': context_ground,
        'land': [geo.rings(p) for p in geo.pieces(land, 'Polygon')],
        'buildings': osm_footprints, 'municipal': municipal, 'surfaces': surfaces,
        'markers': points,
    }
    out = write_dataset(code, dataset)
    photo_script(code, local_photo, context_photo)
    log(f'  CONCLUÍDO: {len(network)} vias, {len(osm_footprints)} edificações OSM, {len(municipal)} municipais, '
        f'{len(ground[1]) // 3:,} triângulos do terreno, {out.stat().st_size:,} bytes')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('regions', nargs='*', metavar='REGIAO', help='Recortes disponíveis: sul, centro, norte. Por padrão, processa os três.')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--photos-only', action='store_true', help='Atualiza somente o ortomosaico das regiões existentes.')
    mode.add_argument('--details-only', action='store_true', help='Refina o terreno e incorpora mobiliário, vegetação e patrimônio mapeados.')
    args = parser.parse_args()
    if any(code not in REGIONS for code in args.regions):
        parser.error('região inválida. Use sul, centro ou norte.')
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    for code in args.regions or REGIONS:
        if args.photos_only:
            improve_photos(code)
        elif args.details_only:
            improve_details(code)
        else:
            build(code)
            improve_details(code)


if __name__ == '__main__':
    main()
