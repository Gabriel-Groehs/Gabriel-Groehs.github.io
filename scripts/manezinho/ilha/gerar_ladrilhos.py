"""Gera os ladrilhos da ilha real do Manezinho GTA (?ilha).

Uso: python scripts/manezinho/ilha/gerar_ladrilhos.py [centro norte sul]

Sempre regrava tudo: as regiões pedidas (padrão: todas) viram um conjunto só.
Lê os recortes já processados do Floripa 3D (assets/floripa-3d/<regiao>.js e -fotos.js) e o
MDT de 2 m que o gerador dele baixou (cópia em ~/mgta-fontes), e escreve em assets/manezinho/ilha/:
  grafo.js            ruas (nós e trechos), pontes, destinos e altura geral de cada região
  t/<i>_<j>.js        um ladrilho de 500 m: relevo de 5 m, ruas, prédios, árvores e foto
e o relatório de qualidade dos dados em scripts/manezinho/ilha/RELATORIO_DADOS.md.

Referencial: x = E - E0, z = N0 - N (UTM 22S), origem junto à Praça XV.
Cada ladrilho é binário com gzip em base64 dentro de um .js: funciona pelo site e também
abrindo o jogo direto do disco (file://), onde fetch() é bloqueado.
"""

import base64
from concurrent.futures import ProcessPoolExecutor
import gzip
import io
import json
import math
from pathlib import Path
import re
import sys
import tempfile
import time

import numpy as np
from PIL import Image
import rasterio
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import reproject
import shapely
from shapely.geometry import LineString, Polygon

ROOT = Path(__file__).resolve().parents[3]
FONTE = ROOT / 'assets/floripa-3d'
CACHE = next(p for p in (Path.home() / 'mgta-fontes', Path(tempfile.gettempdir()) / 'floripa-3d-fontes') if p.exists())
OUT = ROOT / 'assets/manezinho/ilha'

E0, N0 = 742000.0, 6945000.0
LADO = 500          # lado do ladrilho (m)
PASSO = 5           # grade do relevo (m)
N = LADO // PASSO + 1
UNID = 0.02         # unidade vertical dos inteiros (m): alcança ±655 m
FOTO = 512
CALCADA = 2.0
T0 = time.time()
# nome da região e pontos de chegada (nome, x, z no referencial da ilha; o jogo usa a rua mais próxima)
REGIOES = {
    'centro': ('Centro', [['Praça XV', -119, 3], ['Beira-Mar Norte', -212, -1230]]),
    'norte': ('Norte da Ilha', [['Jurerê Internacional', 4838, -17320], ['Jurerê Tradicional', 6840, -17184], ['Canasvieiras', 9066, -18420]]),
    'sul': ('Sul da Ilha', [['Açores', 1622, 21000], ['Pântano do Sul', 3636, 20310], ['Costa de Dentro', 855, 20511]]),
}


def log(*args):
    print(f'[{time.time() - T0:5.1f}s]', *args, flush=True)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def carregar(regiao):
    raw = (FONTE / f'{regiao}.js').read_text(encoding='utf-8')
    d = json.loads(raw[raw.index('{', raw.index(f'FloripaDados.{regiao}')):raw.rindex(';')])
    east, north = d['coordinateSystem']['originUtm']
    return d, east - E0, N0 - north


class Relevo:
    """Grade global de 5 m da região, alinhada aos ladrilhos."""

    def __init__(self, x0, z0, x1, z1):
        self.x0, self.z0 = math.floor(x0 / LADO) * LADO, math.floor(z0 / LADO) * LADO
        self.nx = (math.ceil(x1 / LADO) * LADO - self.x0) // PASSO + 1
        self.nz = (math.ceil(z1 / LADO) * LADO - self.z0) // PASSO + 1
        self.h = np.zeros((self.nz, self.nx), np.float32)

    def malha(self):
        return np.meshgrid(self.x0 + np.arange(self.nx) * PASSO, self.z0 + np.arange(self.nz) * PASSO)

    def em(self, x, z):
        """Altura nos mesmos triângulos que o jogo desenha (diagonal u+v=1)."""
        u = np.clip((np.asarray(x) - self.x0) / PASSO, 0, self.nx - 1.001)
        v = np.clip((np.asarray(z) - self.z0) / PASSO, 0, self.nz - 1.001)
        i, j = u.astype(int), v.astype(int)
        u, v = u - i, v - j
        a, b = self.h[j, i], self.h[j, i + 1]
        c, d = self.h[j + 1, i], self.h[j + 1, i + 1]
        return np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, d + (c - d) * (1 - u) + (b - d) * (1 - v))


def relevo(d, dx, dz, regiao):
    x0, z0, x1, z1 = d['bounds']
    R = Relevo(x0 + dx, z0 + dz, x1 + dx, z1 + dz)
    xx, zz = R.malha()
    # contexto: Copernicus de 100 m, só para o que passa da borda do recorte
    cx, cz, cs, cc, cr, vals = d['contextTerrain']
    ctx = np.array(vals, np.float32).reshape(cr, cc) / 10
    u = np.clip((xx - dx - cx) / cs, 0, cc - 1.001)
    v = np.clip((zz - dz - cz) / cs, 0, cr - 1.001)
    i, j = u.astype(int), v.astype(int)
    fu, fv = u - i, v - j
    base = (ctx[j, i] * (1 - fu) + ctx[j, i + 1] * fu) * (1 - fv) + (ctx[j + 1, i] * (1 - fu) + ctx[j + 1, i + 1] * fu) * fv
    mdt = np.full(R.h.shape, np.nan, np.float32)
    with rasterio.open(CACHE / regiao / 'sc-mdt.tif') as src:
        reproject(rasterio.band(src, 1), mdt, dst_crs='EPSG:32722', dst_nodata=np.nan, resampling=Resampling.average,
                  dst_transform=from_origin(E0 + R.x0 - PASSO / 2, N0 - R.z0 + PASSO / 2, PASSO, PASSO))
    dentro = (xx >= x0 + dx) & (xx <= x1 + dx) & (zz >= z0 + dz) & (zz <= z1 + dz)
    terra = shapely.union_all([Polygon(np.array(p[0]).reshape(-1, 2) + [dx, dz],
                                       [np.array(r).reshape(-1, 2) + [dx, dz] for r in p[1:]]) for p in d['land']])
    mascara = rasterize([(terra, 1)], out_shape=R.h.shape,
                        transform=rasterio.Affine(PASSO, 0, R.x0 - PASSO / 2, 0, PASSO, R.z0 - PASSO / 2)).astype(bool)
    solo = np.where(dentro, mascara, base > .4)
    alt = np.where(dentro & np.isfinite(mdt) & (mdt > -5) & (mdt < 900), mdt, base)
    # distância até a costa (m), por dilatações: basta até 100 m
    dist = np.zeros(R.h.shape, np.float32)
    for lado in (solo, ~solo):
        m = lado.copy()
        for _ in range(20):
            dist[m] += PASSO
            p = np.pad(m, 1, mode='edge')
            m = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    R.h = np.where(solo, np.maximum(alt, .5 + np.minimum(dist, 15) * .05), -.2 - np.minimum(dist, 100) * .1).astype(np.float32)
    R.solo = solo
    return R, terra


def nivelar_ruas(R, vias):
    """Aplaina o terreno sob as ruas de carro: perfil suave ao longo, plano na largura."""
    soma = np.zeros_like(R.h)
    peso = np.zeros_like(R.h)
    forca = np.zeros_like(R.h)
    for via in vias:
        if via['ponte'] or via['tipo'] > 3:
            continue
        linha = LineString(via['p'])
        n = max(2, int(linha.length / 4) + 1)
        pts = shapely.get_coordinates(shapely.line_interpolate_point(linha, np.linspace(0, linha.length, n)))
        y = R.em(pts[:, 0], pts[:, 1])
        for _ in range(6):
            y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
        meia = via['w'] / 2 + (CALCADA if via['tipo'] < 3 else 0) + 3.6
        alcance = meia + 8
        k = int(alcance / PASSO) + 1
        for (x, z), h in zip(pts, y):
            i, j = round((x - R.x0) / PASSO), round((z - R.z0) / PASSO)
            i0, i1, j0, j1 = max(0, i - k), min(R.nx, i + k + 1), max(0, j - k), min(R.nz, j + k + 1)
            if i0 >= i1 or j0 >= j1:
                continue
            gx = R.x0 + np.arange(i0, i1) * PASSO - x
            gz = (R.z0 + np.arange(j0, j1) * PASSO - z)[:, None]
            r = np.sqrt(gx * gx + gz * gz)
            m = 1 - smooth(meia, alcance, r)
            w = m * (.04 + (1 - smooth(0, meia + 2, r)) ** 2)
            soma[j0:j1, i0:i1] += w * h
            peso[j0:j1, i0:i1] += w
            np.maximum(forca[j0:j1, i0:i1], m, out=forca[j0:j1, i0:i1])
    ok = (peso > 1e-6) & R.solo
    R.h[ok] += (soma[ok] / peso[ok] - R.h[ok]) * forca[ok]
    R.h[R.solo] = np.maximum(R.h[R.solo], .5)


def ler_vias(d, dx, dz):
    vias = []
    for r in d['roads']:
        p = np.array(r[8], float).reshape(-1, 2) + [dx, dz]
        keep = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > .05]
        p = np.round(p[keep], 1)
        if len(p) < 2:
            continue
        vias.append({'nome': r[1], 'tipo': r[2], 'w': r[3], 'faixas': r[4], 'mao': r[5], 'ponte': r[6] > 0,
                     'publica': bool(r[7]), 'p': p, 'hw': r[9].get('highway', '')})
    return vias


def perfil_pontes(R, vias):
    """Altura dos tabuleiros: interpola entre as cabeceiras e arqueia os vãos longos."""
    viz, apoio = {}, set()
    for via in vias:
        pts = [tuple(q) for q in via['p']]
        if via['ponte']:
            for a, b in zip(pts, pts[1:]):
                comp = math.dist(a, b)
                viz.setdefault(a, []).append((b, comp))
                viz.setdefault(b, []).append((a, comp))
        else:
            apoio.update(pts)
    y = {}
    fixos = {p for p in viz if p in apoio or len(viz[p]) == 1}
    import heapq
    dist = {p: 0. for p in fixos}
    fila = [(0., p) for p in fixos]
    heapq.heapify(fila)
    while fila:
        c, p = heapq.heappop(fila)
        if c > dist[p]:
            continue
        for q, comp in viz[p]:
            if c + comp < dist.get(q, 1e18):
                dist[q] = c + comp
                heapq.heappush(fila, (c + comp, q))
    nos = list(viz)
    alt = dict(zip(nos, R.em([p[0] for p in nos], [p[1] for p in nos])))
    for p in nos:
        y[p] = max(2.2, float(alt[p]))
    for _ in range(3000):
        muda = 0
        for p in nos:
            if p in fixos:
                continue
            s = sum(y[q] / c for q, c in viz[p]) / sum(1 / c for q, c in viz[p])
            muda = max(muda, abs(s - y[p]))
            y[p] = s
        if muda < .002:
            break
    for p in nos:
        y[p] += 9 * float(smooth(0, 380, dist.get(p, 0.)))
    return y


def grafo(R, vias, nomes, ypontes):
    """Nós e trechos para trânsito e pedestres. Trechos curtos são fundidos (mínimo ~18 m)."""
    uso = {}
    uteis = [v for v in vias if v['tipo'] <= 3 and v['publica'] and (v['hw'] != 'service' or LineString(v['p']).length > 45)]
    for v in uteis:
        for k, q in enumerate(map(tuple, v['p'])):
            uso[q] = uso.get(q, 0) + (1 if k in (0, len(v['p']) - 1) else 2)
    nos, idx, trechos = [], {}, []

    def no(q, y):
        if q not in idx:
            idx[q] = len(nos)
            nos.append([q[0], q[1], y])
        return idx[q]

    for v in uteis:
        pts = [tuple(q) for q in v['p']]
        corte = [0] + [k for k in range(1, len(pts) - 1) if uso[pts[k]] > 2] + [len(pts) - 1]
        for a, b in zip(corte, corte[1:]):
            linha = LineString(pts[a:b + 1])
            comp = linha.length
            q = [tuple(c) for c in shapely.get_coordinates(linha.simplify(1.3))]
            manter = [q[0]]
            for c in q[1:-1]:
                if math.dist(c, manter[-1]) > 22 and math.dist(c, q[-1]) > 22:
                    manter.append(c)
            manter.append(q[-1])
            if comp < .5:
                continue
            for c, e in zip(manter, manter[1:]):
                ids = [no(k, ypontes[k] if v['ponte'] and k in ypontes else float(R.em(*k)) + .1) for k in (c, e)]
                if ids[0] != ids[1]:
                    trechos.append([*ids, round(v['w'], 1), v['tipo'], v['mao'], v['nome'], int(v['ponte']), v['faixas']])
    # funde nós a menos de 16 m (cruzamentos com canteiro, pequenas quinas)
    pai = list(range(len(nos)))

    def raiz(a):
        while pai[a] != a:
            pai[a] = pai[pai[a]]
            a = pai[a]
        return a

    for a, b, *resto in sorted(trechos, key=lambda t: math.dist(nos[t[0]][:2], nos[t[1]][:2])):
        a, b = raiz(a), raiz(b)
        if a != b and math.dist(nos[a][:2], nos[b][:2]) < 16:
            pai[b] = a
    vistos, limpos = set(), []
    for t in trechos:
        a, b = raiz(t[0]), raiz(t[1])
        chave = (min(a, b), max(a, b))
        if a == b or chave in vistos:
            continue
        vistos.add(chave)
        limpos.append([a, b, *t[2:]])
    # fica só com o maior componente ligado
    comp = list(range(len(nos)))

    def r2(a):
        while comp[a] != a:
            comp[a] = comp[comp[a]]
            a = comp[a]
        return a

    for t in limpos:
        comp[r2(t[0])] = r2(t[1])
    from collections import Counter
    maior = Counter(r2(t[0]) for t in limpos).most_common(1)[0][0]
    limpos = [t for t in limpos if r2(t[0]) == maior]
    novos = {}
    for t in limpos:
        for k in (0, 1):
            t[k] = novos.setdefault(t[k], len(novos))
    saida = [None] * len(novos)
    for velho, novo in novos.items():
        saida[novo] = [round(nos[velho][0], 1), round(nos[velho][1], 1), round(nos[velho][2], 2)]
    return saida, limpos


def secoes_de_rua(R, vias, ypontes):
    """Seções transversais a cada ~5 m: centro, normal e altura nos dois lados."""
    saida = {}
    for via in vias:
        p = via['p']
        comp = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        s = np.unique(np.concatenate([np.linspace(a, b, max(1, math.ceil((b - a) / 5)) + 1) for a, b in zip(comp, comp[1:])]))
        x, z = np.interp(s, comp, p[:, 0]), np.interp(s, comp, p[:, 1])
        tx, tz = np.gradient(x), np.gradient(z)
        n = np.hypot(tx, tz)
        n[n < 1e-6] = 1
        nx, nz = -tz / n, tx / n
        w = via['w'] / 2
        if via['ponte']:
            yy = np.interp(s, comp, [ypontes[tuple(q)] for q in p])
            ye = yd = yc = yy
        else:
            yc, ye, yd = R.em(x, z), R.em(x + nx * w, z + nz * w), R.em(x - nx * w, z - nz * w)
        # divide a via entre os ladrilhos, repetindo a seção da emenda
        lad = [(math.floor((x[k] + x[k + 1]) / 2 / LADO), math.floor((z[k] + z[k + 1]) / 2 / LADO)) for k in range(len(s) - 1)]
        ini = 0
        for k in range(1, len(lad) + 1):
            if k == len(lad) or lad[k] != lad[ini]:
                f = slice(ini, k + 1)
                saida.setdefault(lad[ini], []).append((via, np.c_[x[f], z[f], nx[f], nz[f]], np.c_[ye[f], yc[f], yd[f]], s[f]))
                ini = k
    return saida


def predios(d, dx, dz, vias, R):
    ruas = [LineString(v['p']).buffer(v['w'] / 2 + .3, cap_style='flat') for v in vias if v['tipo'] <= 2 and not v['ponte']]
    arv = shapely.STRtree(ruas)
    saida, cortados = {}, 0
    for origem in ('buildings', 'municipal'):
        for reg in d[origem]:
            alt, aneis = float(reg[0]), reg[3]
            pol = Polygon(np.array(aneis[0]).reshape(-1, 2) + [dx, dz], [np.array(a).reshape(-1, 2) + [dx, dz] for a in aneis[1:]])
            if not pol.is_valid:
                pol = pol.buffer(0)
            toca = arv.query(pol, predicate='intersects')
            if len(toca):
                pol = pol.difference(shapely.union_all([ruas[k] for k in toca]))
                cortados += 1
            for parte in (pol.geoms if hasattr(pol, 'geoms') else [pol]):
                if parte.geom_type != 'Polygon' or parte.area < 9:
                    continue
                parte = shapely.orient_polygons(parte.simplify(.35)) if hasattr(shapely, 'orient_polygons') else shapely.geometry.polygon.orient(parte.simplify(.35))
                if parte.is_empty or parte.area < 9:
                    continue
                c = parte.representative_point()
                solo = R.em(*np.array(parte.exterior.coords).T)
                saida.setdefault((math.floor(c.x / LADO), math.floor(c.y / LADO)), []).append(
                    (parte, float(solo.min()) - .4, float(np.median(solo)) + max(2.6, alt), bool(reg[1])))
    log(f'prédios: {sum(map(len, saida.values()))}, {cortados} recortados por ruas')
    return saida


def empacotar(partes, extra):
    """Cabeçalho JSON + seções binárias alinhadas, tudo com gzip."""
    corpo, indice = io.BytesIO(), {}
    for nome, arr in partes.items():
        while corpo.tell() % 4:
            corpo.write(b'\0')
        dado = arr if isinstance(arr, bytes) else np.ascontiguousarray(arr).tobytes()
        tipo = 'u1' if isinstance(arr, bytes) else arr.dtype.str[1:]
        indice[nome] = [tipo, corpo.tell(), len(dado)]
        corpo.write(dado)
    cab = json.dumps({**extra, 's': indice}, separators=(',', ':')).encode()
    cab += b' ' * (-(len(cab) + 4) % 4)
    return np.uint32(len(cab)).tobytes() + cab + corpo.getvalue()


def ladrilho(chave, R, ruas, casas, arvores, foto):
    i, j = chave
    ox, oz = i * LADO, j * LADO
    a, b = round((ox - R.x0) / PASSO), round((oz - R.z0) / PASSO)
    h = R.h[b:b + N, a:a + N]
    q = lambda v, u: np.rint(np.asarray(v) / u).astype(np.int32)
    partes = {'h': q(h, UNID).astype(np.int16)}
    # ruas: [n, tipo, faixas, mão, ponte, largura dm] por trecho + seções
    vi, vs, vy = [], [], []
    for via, sec, y, s in ruas:
        vi.append([len(sec), via['tipo'], via['faixas'], via['mao'] & 3, int(via['ponte']), round(via['w'] * 10), round(s[0]) % 60000])
        vs.append(np.c_[q(sec[:, 0] - ox, .05), q(sec[:, 1] - oz, .05), q(sec[:, 2:], 1 / 30000)].astype(np.int16))
        vy.append(q(y, UNID).astype(np.int16))
    if vi:
        partes |= {'vi': np.array(vi, np.uint16), 'vs': np.vstack(vs), 'vy': np.vstack(vy)}
    # prédios: anéis em 5 cm, telhado triangulado, caixas de colisão
    bi, bp, bt, bc = [], [], [], []
    for pol, base, topo, _ in casas:
        aneis = [pol.exterior, *pol.interiors]
        pts = [np.array(r.coords)[:-1] for r in aneis]
        todos = np.vstack(pts)
        ids = {tuple(np.round(p, 4)): k for k, p in enumerate(todos)}
        tris = []
        for t in shapely.constrained_delaunay_triangles(pol).geoms:
            c = [ids.get(tuple(np.round(p, 4))) for p in np.array(shapely.geometry.polygon.orient(t).exterior.coords)[:3]]
            if None not in c:
                tris += c
        obb = pol.minimum_rotated_rectangle
        caixa = np.array(obb.exterior.coords)[:4]
        cheio = pol.area / max(obb.area, 1e-6)
        n_caixas = 0
        if cheio > .72:
            e1, e2 = caixa[1] - caixa[0], caixa[2] - caixa[1]
            m = caixa.mean(0)
            bc.append([*q([m[0] - ox, m[1] - oz], .05), *q([np.hypot(*e1) / 2, np.hypot(*e2) / 2], .05), *q(e1 / np.hypot(*e1), 1 / 30000), 1])
            n_caixas = 1
        else:
            r = pts[0]
            for p0, p1 in zip(r, np.roll(r, -1, 0)):
                comp = np.hypot(*(p1 - p0))
                if comp < .8:
                    continue
                m = (p0 + p1) / 2
                bc.append([*q([m[0] - ox, m[1] - oz], .05), *q([comp / 2, .3], .05), *q((p1 - p0) / comp, 1 / 30000), 0])
                n_caixas += 1
        semente = int(abs(todos[0][0] * 7.3 + todos[0][1] * 13.7)) % 65536
        bi.append([len(aneis), len(tris), n_caixas, semente, *(q([base, topo], UNID) & 0xffff)])
        bi += [[len(p), 0, 0, 0, 0, 0] for p in pts]
        bp.append(q(todos - [ox, oz], .05).astype(np.int16))
        bt += tris
    if bi:
        partes |= {'bi': np.array(bi, np.uint16), 'bp': np.vstack(bp), 'bt': np.array(bt, np.uint16), 'bc': np.array(bc, np.int16)}
    if arvores:
        t = np.array(arvores)
        partes['a'] = np.c_[q(t[:, 0] - ox, .05), q(t[:, 1] - oz, .05), q(R.em(t[:, 0], t[:, 1]), UNID), q(t[:, 2], .1), q(t[:, 3], .1)].astype(np.int16)
    if foto:
        partes['f'] = foto
    return empacotar(partes, {'i': i, 'j': j, 'b': len(casas)})


def ler_foto(regiao):
    txt = (FONTE / f'{regiao}-fotos.js').read_text(encoding='utf-8')
    return Image.open(io.BytesIO(base64.b64decode(re.search(r'"local":"data:image/jpeg;base64,([^"]+)"', txt)[1]))).convert('RGB')


def qualidade(chave, vias, arv_ruas, ruas, casas, nomes):
    """Números do relatório: extensão sem nome, prédios sem altura medida e prédios longe de rua."""
    km = sem = 0.
    for via, sec, _, s in ruas:
        if via['tipo'] <= 2:
            km += s[-1] - s[0]
            sem += 0 if nomes[via['nome']] else s[-1] - s[0]
    longe = 0
    if casas:
        longe = len(casas) - len(np.unique(arv_ruas.query([c[0] for c in casas], predicate='dwithin', distance=60)[0]))
    return [*chave, round(km), round(sem), len(casas), sum(not c[3] for c in casas), longe]


def gerar(regiao):
    d, dx, dz = carregar(regiao)
    fala = lambda *a: log(f'{regiao}:', *a)
    vias = ler_vias(d, dx, dz)
    R, terra = relevo(d, dx, dz, regiao)
    fala(f'relevo {R.nx}×{R.nz}, {len(vias)} vias')
    nivelar_ruas(R, vias)
    ypontes = perfil_pontes(R, vias)
    nos, trechos = grafo(R, vias, d['names'], ypontes)
    comp = [math.dist(nos[a][:2], nos[b][:2]) for a, b, *_ in trechos]
    fala(f'grafo: {len(nos)} nós, {len(trechos)} trechos, {sum(comp) / 1000:.0f} km, menor {min(comp):.0f} m')
    ruas = secoes_de_rua(R, vias, ypontes)
    casas = predios(d, dx, dz, vias, R)
    arv = {}
    for x, z, h, r, *_ in d['trees']:
        x, z = x + dx, z + dz
        arv.setdefault((math.floor(x / LADO), math.floor(z / LADO)), []).append((x, z, h, r))
    img = ler_foto(regiao)
    bx0, bz0, bx1, bz1 = d['bounds']
    ex, ez = img.width / (bx1 - bx0), img.height / (bz1 - bz0)
    arv_ruas = shapely.STRtree([LineString(v['p']) for v in vias if v['tipo'] <= 3])

    lista, relato, bruto, gz, b64 = [], [], 0, 0, 0
    for j in range(R.z0 // LADO, (R.z0 + (R.nz - 1) * PASSO) // LADO):
        for i in range(R.x0 // LADO, (R.x0 + (R.nx - 1) * PASSO) // LADO):
            ch = (i, j)
            a, b = (i * LADO - R.x0) // PASSO, (j * LADO - R.z0) // PASSO
            if not (ruas.get(ch) or casas.get(ch) or R.solo[b:b + N, a:a + N].any()):
                continue  # só mar: não precisa de ladrilho
            px, pz = (i * LADO - dx - bx0) * ex, (j * LADO - dz - bz0) * ez
            corte = img.transform((FOTO, FOTO), Image.Transform.EXTENT, (px, pz, px + LADO * ex, pz + LADO * ez), Image.Resampling.BICUBIC, fillcolor=(118, 124, 104))
            buf = io.BytesIO()
            corte.save(buf, 'JPEG', quality=72, optimize=True)
            dado = ladrilho(ch, R, ruas.get(ch, []), casas.get(ch, []), arv.get(ch, []), buf.getvalue())
            z = gzip.compress(dado, 9, mtime=0)
            txt = base64.b64encode(z).decode()
            (OUT / 't' / f'{i}_{j}.js').write_text(f'MTAIlha.chegou("{i}_{j}","{txt}");\n', encoding='ascii')
            lista.append([i, j])
            relato.append(qualidade(ch, vias, arv_ruas, ruas.get(ch, []), casas.get(ch, []), d['names']))
            bruto, gz, b64 = bruto + len(dado), gz + len(z), b64 + len(gzip.compress(txt.encode(), 6))
    fala(f'{len(lista)} ladrilhos: bruto {bruto / 1e6:.1f} MB, gzip {gz / 1e6:.2f} MB, base64+gzip do servidor {b64 / 1e6:.2f} MB; '
         f'pontes y {min(ypontes.values()):.1f} a {max(ypontes.values()):.1f}')
    # altura geral a cada 20 m: vale antes de o ladrilho chegar
    grosso = R.h[::4, ::4]
    nome, destinos = REGIOES[regiao]
    return {'nomes': d['names'], 'nos': nos, 'trechos': trechos, 'ladrilhos': lista, 'relato': relato, 'gz': gz, 'km': sum(comp) / 1000,
            'marcos': [[m[0], round(m[1] + dx, 1), round(m[2] + dz, 1), int(m[3] == 'neighborhood')] for m in d['markers']],
            'regiao': {'nome': nome, 'x0': R.x0, 'z0': R.z0, 'x1': R.x0 + (R.nx - 1) * PASSO, 'z1': R.z0 + (R.nz - 1) * PASSO, 'destinos': destinos,
                       'grosso': [grosso.shape[1], grosso.shape[0], 20, np.rint(grosso * 5).astype(int).ravel().tolist()]}}


def relatorio(partes):
    linhas = ['# Qualidade dos dados da ilha real', '', 'Gerado por `gerar_ladrilhos.py`. Ruas contam só as de carro (principal, coletora e de bairro).', '',
              '| Região | Ladrilhos | Ruas | Sem nome | Prédios | Altura estimada | A mais de 60 m de uma rua |', '|---|---|---|---|---|---|---|']
    pct = lambda a, b: f'{100 * a / b:.0f}%' if b else '–'
    for p in partes:
        km, sem, casas, est, longe = np.array(p['relato'])[:, 2:].sum(0)
        linhas.append(f"| {p['regiao']['nome']} | {len(p['relato'])} | {km / 1000:.0f} km | {sem / 1000:.1f} km ({pct(sem, km)}) | {casas} | {est} ({pct(est, casas)}) | {longe} ({pct(longe, casas)}) |")
    for titulo, coluna, base, minimo in (('Ladrilhos com mais rua sem nome (m)', 3, 2, 150), ('Ladrilhos com mais prédios longe de rua (falta rua no OSM ou acesso particular)', 6, 4, 5)):
        pior = sorted((r for p in partes for r in p['relato'] if r[coluna] >= minimo), key=lambda r: -r[coluna])[:15]
        linhas += ['', f'## {titulo}', '', '| Ladrilho | Valor | De um total de |', '|---|---|---|', *(f'| {r[0]}_{r[1]} | {r[coluna]} | {r[base]} |' for r in pior)]
    (Path(__file__).parent / 'RELATORIO_DADOS.md').write_text('\n'.join(linhas) + '\n', encoding='utf-8')
    print('\n'.join(linhas[4:9]))


def main():
    regioes = sys.argv[1:] or list(REGIOES)
    (OUT / 't').mkdir(parents=True, exist_ok=True)
    for velho in (OUT / 't').glob('*.js'):
        velho.unlink()
    with ProcessPoolExecutor(len(regioes)) as grupo:
        partes = list(grupo.map(gerar, regioes))
    nomes, nos, trechos = {}, [], []
    for p in partes:
        n0 = len(nos)
        troca = [nomes.setdefault(n, len(nomes)) for n in p['nomes']]
        nos += p['nos']
        trechos += [[a + n0, b + n0, w, tipo, mao, troca[nome], *resto] for a, b, w, tipo, mao, nome, *resto in p['trechos']]
    geral = {'versao': 2, 'lado': LADO, 'passo': PASSO, 'unid': UNID, 'regioes': [p['regiao'] for p in partes],
             'ladrilhos': [q for p in partes for q in p['ladrilhos']], 'nomes': list(nomes), 'nos': nos, 'trechos': trechos,
             'marcos': [m for p in partes for m in p['marcos']]}
    assert len({tuple(q) for q in geral['ladrilhos']}) == len(geral['ladrilhos']), 'regiões com ladrilhos em comum'
    txt = json.dumps(geral, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'grafo.js').write_text('/* © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis, SIGSC, Copernicus. */\n'
                                  f'window.MTAIlhaDados={txt};\n', encoding='utf-8')
    log(f"total: {len(geral['ladrilhos'])} ladrilhos, {sum(p['gz'] for p in partes) / 1e6:.1f} MB gzip, {sum(p['km'] for p in partes):.0f} km de ruas; "
        f'grafo {len(gzip.compress(txt.encode())) / 1e3:.0f} KB com gzip')
    relatorio(partes)


if __name__ == '__main__':
    main()
