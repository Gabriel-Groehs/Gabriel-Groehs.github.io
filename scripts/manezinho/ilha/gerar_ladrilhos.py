"""Gera os ladrilhos da ilha real do Manezinho GTA (?ilha).

Uso: python scripts/manezinho/ilha/baixar_fontes.py     (uma vez: ~/mgta-fontes/ilha)
     python scripts/manezinho/ilha/gerar_ladrilhos.py   (regrava tudo)
     python scripts/manezinho/ilha/gerar_ladrilhos.py 0_-1 1_-7   (só estes blocos, sobre o último preparo; para testar)

Escreve em assets/manezinho/ilha/:
  grafo.js            ruas da ilha (nós e trechos), destinos, lugares e altura geral de 100 m
  t/<i>_<j>.js        um ladrilho de 500 m: relevo de 5 m, ruas, prédios, muros, árvores, tipo de chão e foto
e o relatório de qualidade dos dados em scripts/manezinho/ilha/RELATORIO_DADOS.md.
Primeiro o que é da ilha toda (relevo, ruas, grafo); depois os blocos de 2,5 km em paralelo.

Referencial: x = E - E0, z = N0 - N (UTM 22S), origem junto à Praça XV.
Cada ladrilho é binário com gzip em base64 dentro de um .js: funciona pelo site e também
abrindo o jogo direto do disco (file://), onde fetch() é bloqueado.
"""

import gc
import os
import base64
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from functools import reduce
import gzip
import importlib.util
import io
import json
import math
import pickle
from pathlib import Path
import shutil
import sys
import time

import numpy as np
from PIL import Image, ImageFilter
import rasterio
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import reproject
import shapely
import shapely.affinity
from shapely.geometry import LineString, Point, Polygon, box, shape as forma

import baixar_fontes as fontes
import alturas23
import quadras
from baixar_fontes import BLOCO, CENTRO, E0, N0, ler_osm, xz

ROOT = Path(__file__).resolve().parents[3]
FONTE = fontes.RAIZ
PROC = FONTE / 'proc'
OUT = ROOT / 'assets/manezinho/ilha'
NOVOS = PROC / 't'

LADO = 500          # lado do ladrilho (m)
PASSO = 5           # grade do relevo (m)
N = LADO // PASSO + 1
UNID = 0.02         # unidade vertical dos inteiros (m): alcança ±655 m
CALCADA = 2.0
CLASSE = 2          # grade do tipo de chão (m)
GERAL = 100         # grade da altura geral, usada antes de o ladrilho chegar (m)
T0 = time.time()
# pontos de chegada do menu de pausa: (nome, lugar do OSM ou x, z)
DESTINOS = [('Beira-Mar Norte', -212, -1230), ('Praça XV', -119, 3), ('UFSC / Trindade', 'Trindade'), ('Lagoa da Conceição', 'Lagoa da Conceição'), ('Barra da Lagoa', 'Barra da Lagoa'),
            ('Joaquina', 'Joaquina'), ('Campeche', 'Campeche'), ('Ribeirão da Ilha', 'Freguesia do Ribeirão'), ('Armação', 'Armação'), ('Açores', 1622, 21000), ('Pântano do Sul', 3636, 20310),
            ('Santo Antônio de Lisboa', 'Santo Antônio de Lisboa'), ('Jurerê Internacional', 4838, -17320), ('Canasvieiras', 9066, -18420), ('Ingleses', 'Ingleses Centro'), ('Santinho', 'Santinho'), ('Rio Vermelho', 'Rio Vermelho'),
            ('Jurerê Tradicional', 6840, -17184), ('Daniela', 'Daniela'), ('Praia Brava', 13531.8, -21871.4), ('Ponta das Canas', 'Ponta das Canas'), ('Sambaqui', 1952, -11947), ('Cacupé', 'Cacupé'),
            ('Itacorubi', 'Itacorubi'), ('Agronômica', 'Agronômica'), ('Praia Mole', 10964.9, 896.6), ('Rio Tavares', 'Rio Tavares'), ('Morro das Pedras', 4196.5, 12676.8), ('Tapera', 'Tapera da Base'),
            ('Vargem Grande', 'Vargem Grande'), ('Estreito', 'Estreito'), ('Coqueiros', 'Coqueiros'), ('Capoeiras', 'Capoeiras'), ('Abraão', 'Abraão'), ('Jardim Atlântico', 'Jardim Atlântico'), ('Ilha do Campeche', 7880, 10930),
            ('São José · Kobrasol', 'Kobrasol'), ('São José · Campinas', 'Campinas'), ('São José · Centro Histórico', -7872, 1895), ('São José · Barreiros', -5769, -2754), ('São José · Forquilhinha', 'Forquilhinha'),
            ('São José · Shopping Itaguaçu', -6440, -1400), ('São José · Continente Shopping', -9640, 1600), ('São José · Ponta de Baixo', 'Ponta de Baixo'), ('São José · Serraria', 'Serraria'),
            ('São José · Potecas', 'Potecas'), ('São José · Colônia Santana', 'Colônia Santana')]
espec = importlib.util.spec_from_file_location('piloto', ROOT / 'scripts/manezinho/gerar_piloto_geografico.py')
piloto = importlib.util.module_from_spec(espec)
espec.loader.exec_module(piloto)
CLASSES = {**piloto.ROAD_CLASSES, 'track': 3, 'bridleway': 4}


def log(*args):
    print(f'[{time.time() - T0:5.1f}s]', *args, flush=True)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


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


def poligonos(e):
    """Polígonos de um elemento do OSM (via fechada ou relação multipolígono)."""
    if e['type'] == 'way':
        p = xz(e['geometry']) if len(e.get('geometry', [])) > 3 else []
        return [Polygon(p)] if len(p) > 3 and np.allclose(p[0], p[-1]) else []
    partes = {'outer': [], 'inner': []}
    for m in e.get('members', []):
        if m.get('role') in partes and len(m.get('geometry') or []) > 1:
            partes[m['role']].append(LineString(xz(m['geometry'])))
    fora, dentro = (shapely.union_all(list(shapely.get_parts(shapely.polygonize([shapely.union_all(q)])))) if q else Polygon() for q in partes.values())
    return [q for q in shapely.get_parts(fora.difference(dentro)) if q.geom_type == 'Polygon']


def tapar_vazios(mdt, solo):
    """O levantamento tem faixas sem dado (gravadas como zero) que cortam os morros: viravam crateras. Refaz pela vizinhança."""
    from rasterio.fill import fillnodata
    vazio = solo & ~np.isfinite(mdt)
    base = np.where(solo, np.nan_to_num(mdt), .3).astype(np.float32)      # o mar entra na conta: a encosta desce até ele
    cheio = fillnodata(base, mask=(~vazio).astype(np.uint8), max_search_distance=120, smoothing_iterations=3)
    mdt[vazio] = cheio[vazio]
    log(f'faixas sem levantamento refeitas pela vizinhança: {vazio.sum() * PASSO ** 2 / 1e6:.2f} km², até {np.nanmax(cheio[vazio]):.0f} m de altura')


def relevo(terra, blocos, areas):
    # as divisas são um corte do mapa, não uma praia: o terreno segue mais 260 m (as ruas passam 150)
    terra = fontes.terra(260)
    x0, z0, x1, z1 = terra.bounds
    R = Relevo(x0 - 100, z0 - 100, x1 + 100, z1 + 100)
    mdt = np.full(R.h.shape, np.nan, np.float32)
    n = BLOCO // PASSO

    def ler(b):
        a, c = (b[0] * BLOCO - R.x0) // PASSO, (b[1] * BLOCO - R.z0) // PASSO
        q = np.full((n + 1, n + 1), np.nan, np.float32)
        with rasterio.open(FONTE / f'mdt/{b[0]}_{b[1]}.tif') as src:
            cru = src.read(1).astype(np.float32)
            v = np.pad(cru <= .01, 1, mode='edge')            # zero é falta de dado; o pixel vizinho já vem contaminado
            cru[v[1:-1, 1:-1] | v[:-2, 1:-1] | v[2:, 1:-1] | v[1:-1, :-2] | v[1:-1, 2:]] = np.nan
            reproject(cru, q, src_transform=src.transform, src_crs=src.crs, src_nodata=np.nan, dst_crs='EPSG:32722', dst_nodata=np.nan, resampling=Resampling.average,
                      dst_transform=from_origin(E0 + b[0] * BLOCO - PASSO / 2, N0 - b[1] * BLOCO + PASSO / 2, PASSO, PASSO))
        return a, c, q

    with ThreadPoolExecutor(6) as grupo:
        for a, c, q in grupo.map(ler, blocos):
            i0, j0, i1, j1 = max(a, 0), max(c, 0), min(a + n + 1, R.nx), min(c + n + 1, R.nz)
            alvo, novo = mdt[j0:j1, i0:i1], q[j0 - c:j1 - c, i0 - a:i1 - a]
            ok = np.isfinite(novo) & (novo > -5) & (novo < 700)
            alvo[ok] = novo[ok]
    log('MDT lido')
    aff = rasterio.Affine(PASSO, 0, R.x0 - PASSO / 2, 0, PASSO, R.z0 - PASSO / 2)
    solo = rasterize([(terra, 1)], out_shape=R.h.shape, transform=aff).astype(bool)
    tapar_vazios(mdt, solo)
    # lagoas, canais e rios perto do nível do mar viram água; açudes de morro continuam no relevo
    aguas = []
    for nome, pol in areas['agua']:
        if pol.area < 1500:
            continue
        a, c, e, f = (int((v - o) / PASSO) for v, o in zip(pol.bounds, (R.x0, R.z0, R.x0, R.z0)))
        amostra = np.nan_to_num(mdt[max(0, c):f + 1, max(0, a):e + 1])
        if amostra.size and np.isfinite(amostra).any() and np.nanpercentile(amostra, 10) < 5.5:
            aguas.append(pol)
            if pol.area > 4e5:
                log(f'  lagoa: {nome or "sem nome"} {pol.area / 1e6:.2f} km², nível {np.nanpercentile(amostra, 10):.1f} m')
    if aguas:
        solo &= ~rasterize([(q, 1) for q in aguas], out_shape=R.h.shape, transform=aff).astype(bool)
    falta = solo & ~np.isfinite(mdt)
    log(f'solo {solo.sum() * PASSO ** 2 / 1e6:.0f} km², sem MDT {falta.sum() * PASSO ** 2 / 1e6:.2f} km², {len(aguas)} corpos de água')
    alt = np.where(np.isfinite(mdt), mdt, .5)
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
    # beira da água: distância exata até a linha da costa; praia em rampa suave, resto em barranco curto
    linhas = shapely.get_parts(shapely.union_all([q.boundary for q in [*shapely.get_parts(terra), *aguas]]))
    segs = np.concatenate([np.stack([c[:-1], c[1:]], 1) for q in linhas if len(c := shapely.get_coordinates(q)) > 1])
    beira = shapely.STRtree(shapely.linestrings(segs))
    jz, ix = np.nonzero(dist <= 45)
    pts = shapely.points(R.x0 + ix * PASSO, R.z0 + jz * PASSO)
    quem, d = beira.query_nearest(pts, all_matches=False, return_distance=True)
    d = np.minimum(d, 45)[np.argsort(quem[0])]
    praia = rasterize([(q.buffer(25), 1) for _, q in areas['areia']], out_shape=R.h.shape, transform=aff).astype(bool)[jz, ix]
    terra_firme, h = solo[jz, ix], R.h[jz, ix]
    rampa = np.where(praia, d * .075, d * .22)
    t = smooth(6, 40, d) * praia + smooth(1, 9, d) * ~praia
    R.h[jz, ix] = np.where(terra_firme, np.minimum(rampa, h) * (1 - t) + h * t, -np.where(praia, .05 + d * .05, .1 + d * .16))
    R.minimo = np.where(solo, .5, -99).astype(np.float32)
    R.minimo[jz, ix] = np.where(terra_firme, np.minimum(.5, rampa), -99)
    return R


def cotas_da_rede(R, vias, passo=4.):
    """Altura de cada ponto das ruas de carro, com o cruzamento na mesma cota para todas e rampa limitada.

    Devolve, por via, (pontos, alturas) a cada `passo` metros. A rampa máxima é a das ruas de morro da cidade."""
    ident, P, I, J, C, S, saida = {}, [], [], [], [], [], []

    def ponto(x, z):
        k = (round(float(x), 1), round(float(z), 1))
        if k not in ident:
            ident[k] = len(P)
            P.append(k)
        return ident[k]
    for via in vias:
        ids = [ponto(*via['p'][0])]
        for a, b in zip(via['p'], via['p'][1:]):
            L = math.dist(a, b)
            n = max(1, math.ceil(L / passo))
            for k in range(1, n + 1):
                if k == n:
                    q = ponto(*b)
                else:
                    q = len(P)
                    P.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
                if q != ids[-1]:
                    I.append(ids[-1]); J.append(q); C.append(max(.5, L / n)); S.append((.16, .22, .30, .34)[min(3, via['tipo'])])
                ids.append(q)
        saida.append(ids)
    P, I, J, C, S = np.array(P), np.array(I), np.array(J), np.array(C), np.array(S)
    y = np.asarray(R.em(P[:, 0], P[:, 1]), float)
    # fora do levantamento (borda do continente) a altura não vale nada: esses trechos não puxam os vizinhos
    gi, gj = np.clip(((P[:, 0] - R.x0) / PASSO).round().astype(int), 0, R.nx - 1), np.clip(((P[:, 1] - R.z0) / PASSO).round().astype(int), 0, R.nz - 1)
    vale = R.solo[gj, gi] & (y > -5)
    bom = vale[I] & vale[J]
    I, J, C, S = I[bom], J[bom], C[bom], S[bom]
    y0, grau, lim = y.copy(), np.maximum(1, np.bincount(I, minlength=len(P)) + np.bincount(J, minlength=len(P))), S * C
    antes = int((np.abs(y[J] - y[I]) > 1.2 * lim).sum())
    for volta in range(1500):
        d = y[J] - y[I]
        if volta < 8:
            t = d * .25
        else:
            t = np.sign(d) * np.maximum(np.abs(d) - lim, 0) * .5
            if volta % 50 == 0 and np.abs(t).max() < .02:
                break
        y += (np.bincount(I, t, len(P)) - np.bincount(J, t, len(P))) / np.maximum(1, grau / 2)
    log(f'rede nivelada: {antes} trechos íngremes demais viraram {int((np.abs(y[J] - y[I]) > 1.2 * lim).sum())} em {volta} voltas; maior corte {np.abs(y - y0).max():.1f} m')
    for k in np.argsort(-np.abs(y - y0))[:400:40]:
        log(f'  corte {y[k] - y0[k]:+.1f} m em {P[k].round().tolist()} (terreno {y0[k]:.1f})')
    return [(P[k], y[k]) for k in saida]


def nivelar_ruas(R, vias):
    """Aplaina o terreno sob as ruas de carro: perfil suave ao longo, plano na largura."""
    soma = np.zeros_like(R.h)
    peso = np.zeros_like(R.h)
    forca = np.zeros_like(R.h)
    carro = [v for v in vias if v['tipo'] <= 3 and not v['ponte'] and not (v.get('nova') or v['piso'] == 5)]
    cotas = {id(v): c for v, c in zip(carro, cotas_da_rede(R, carro))}
    for via in vias:
        orla = via.get('nova') or via['piso'] == 5
        if via['ponte'] or via['tipo'] > 3 and not orla:
            continue
        linha = LineString(via['p'])
        n = max(2, int(linha.length / 4) + 1)
        pts = shapely.get_coordinates(shapely.line_interpolate_point(linha, np.linspace(0, linha.length, n)))
        y = R.em(pts[:, 0], pts[:, 1])
        for _ in range(6):
            y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
        if id(via) in cotas:
            pts, y = cotas[id(via)]
        meia = via['w'] / 2 + (CALCADA if via['tipo'] < 3 else 0) + (1.2 if orla else 3.6)
        alcance = meia + (5 if orla else 8)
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
    R.h = np.maximum(R.h, R.minimo)
    del R.minimo


# piso: 0 asfalto, 1 lajota ou paralelepípedo, 2 terra ou areia, 3 ciclovia, 4 calçadão de orla (lado + da normal vira para o mar), 5 calçadão do Centro
PISO = {**dict.fromkeys(('paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'concrete:plates', 'bricks'), 1),
        **dict.fromkeys(('unpaved', 'dirt', 'ground', 'sand', 'gravel', 'fine_gravel', 'earth', 'compacted', 'grass', 'pebblestone', 'mud'), 2)}


# túnel Deputada Antonieta de Barros: entra na rede como via elevada, com o tabuleiro dentro do morro (tuneis.py faz as bocas)
TUNEL = {10492722, 35164653}
FALSO_TUNEL = {983654798, 983654797}      # emenda entre a boca do OSM e o viaduto da Gustavo Richard


def ler_vias(dominio):
    """Vias do OSM dentro do domínio. Dos túneis, só entram os de TUNEL."""
    vias, nomes, tunel = [], {'': 0}, 0.
    shapely.prepare(dominio)
    for e in ler_osm('vias'):
        tags, g = e['tags'], e.get('geometry', [])
        hw = tags.get('highway', '').removesuffix('_link')
        if hw not in CLASSES or len(g) < 2 or tags.get('area') == 'yes':
            continue
        linha = LineString(xz(g))
        if not dominio.intersects(linha):
            continue
        if tags.get('tunnel') in ('yes', 'building_passage') and e['id'] not in TUNEL:
            tunel += linha.length
            continue
        tipo = CLASSES[hw]
        mao = {'yes': 1, '-1': -1}.get(tags.get('oneway'), 0)
        if 'oneway' not in tags and (hw == 'motorway' or tags.get('junction') == 'roundabout'):
            mao = 1
        faixas = min(8, int(piloto.number(tags.get('lanes'))) or (1 if tipo >= 3 or mao else 2))
        nome = nomes.setdefault(tags.get('name', ''), len(nomes))
        for parte in shapely.get_parts(linha if dominio.contains(linha) else linha.intersection(dominio)):
            if parte.geom_type != 'LineString':
                continue
            p = shapely.get_coordinates(parte)
            keep = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > .05]
            p = np.round(p[keep], 1)
            p = p[np.r_[True, (np.diff(p, axis=0) != 0).any(1)]]
            if len(p) < 2:
                continue
            vias.append({'nome': nome, 'tipo': tipo, 'w': round(piloto.road_width(tags, tipo, faixas), 2), 'faixas': faixas, 'mao': mao, 'ponte': tags.get('bridge', 'no') != 'no' or e['id'] in TUNEL | FALSO_TUNEL, 'tunel': e['id'] in TUNEL | FALSO_TUNEL,
                         'publica': tags.get('motor_vehicle', tags.get('access', 'yes')) not in ('no', 'private'), 'p': p, 'hw': tags.get('highway', ''),
                         'rotulo': tags.get('name', ''), 'servico': tags.get('service', ''), 'medida': bool(tags.get('lanes') or tags.get('width')),
                         'piso': 3 if hw == 'cycleway' else PISO.get(tags.get('surface', ''), 2 if hw == 'track' else 0)})
    log(f'{len(vias)} vias, {tunel / 1000:.1f} km em túnel fora')
    return vias, list(nomes)


def alargar(vias, pols):
    """Largura de verdade: o OSM quase nunca traz faixas nas ruas de bairro e do Centro, e a via saía com 3,3 m.
    Mira duas filas de carro e respeita o vão medido entre as fachadas (com 1,2 m de calçada livre de cada lado)."""
    casas, antes, depois = shapely.STRtree(pols), [], []
    alvo = [v for v in vias if v['hw'] == 'pedestrian' and not v['ponte'] or v['tipo'] <= 3 and v['hw'] != 'track' and v['servico'] not in ('driveway', 'parking_aisle', 'drive-through', 'emergency_access')]
    pts, dono = [], []
    for k, v in enumerate(alvo):
        linha = LineString(v['p'])
        n = max(2, int(linha.length / 6))
        pts.append(shapely.line_interpolate_point(linha, (np.arange(n) + .5) / n * linha.length))
        dono.append(np.full(n, k))
    dono = np.concatenate(dono)
    livre = np.full(len(dono), 30.)
    q, d = casas.query_nearest(np.concatenate(pts), max_distance=30, all_matches=False, return_distance=True)
    livre[q[0]] = d
    ini = np.r_[0, np.flatnonzero(np.diff(dono)) + 1, len(dono)]
    for k, v in enumerate(alvo):
        vao = 2 * (float(np.quantile(livre[ini[k]:ini[k + 1]], .15)) - 1.2)
        t, mao, alca = v['tipo'], v['mao'], v['hw'].endswith('_link')
        beco = v['rotulo'].split(' ')[0] in ('Servidão', 'Beco', 'Travessa', 'Vila', 'Passagem', 'Rodo')
        if t == 4:                      # rua de pedestre (Felipe Schmidt, Trajano...): de fachada a fachada
            v['w'] = round(max(4., min(11., vao + 1.8)), 2)
            if v['piso'] != 2:
                v['piso'] = 5
            continue
        if t == 3:
            quer, piso = (5.6, 4.6) if v['rotulo'] and not mao else (4.6, 3.4)
        elif alca:
            quer, piso = (5.2, 4.5) if mao else (7.2, 6.0)
        elif mao:
            quer, piso = (7.2 if t < 2 else 6.6), 5.8
        else:
            quer, piso = (8.0 if t < 2 else 7.2), (4.8 if beco else 6.0)
        w = max(v['w'], piso, min(quer, vao))
        if t < 3 and not v['ponte']:
            antes.append((v['w'], len(pts[k]))), depois.append((w, len(pts[k])))
        v['w'] = round(w, 2)
        if mao and not v['medida'] and not alca and t < 3 and w >= 5.8:
            v['faixas'] = 2
    media = lambda q: (lambda a: float((a[:, 0] * a[:, 1]).sum() / a[:, 1].sum()))(np.array(q))
    fina = lambda q: 100 * sum(n for w, n in q if w < 5.6) / sum(n for _, n in q)
    log(f'largura média das ruas {media(antes):.1f} -> {media(depois):.1f} m; com menos de 5,6 m: {fina(antes):.0f}% -> {fina(depois):.0f}%')


def orlas(terra, praias, vias, pols):
    """Calçadão no alto da areia, nos trechos urbanos de cada praia. Devolve vias novas e coqueiros."""
    casas, W = shapely.STRtree(pols), 4.6
    carro = [v for v in vias if v['tipo'] <= 3 and not v['ponte']]
    pistas = shapely.STRtree([LineString(v['p']) for v in carro])
    meia = np.array([v['w'] / 2 + (CALCADA if v['tipo'] < 3 else 0) for v in carro])
    mar = terra.boundary
    segs = shapely.STRtree(shapely.get_parts(shapely.segmentize(mar, 200)))
    novas, palmas, por_praia = [], [], {}
    for nome, pol in praias:
        if pol.area < 3000 or 'Naufragados' in nome or 'Matadeiro' in nome:      # acesso só por trilha
            continue
        liso = pol.buffer(12).buffer(-24).buffer(8)          # tira reentrâncias e recua ~4 m para dentro da areia
        borda = shapely.line_merge(shapely.union_all([q.boundary for q in shapely.get_parts(liso) if not q.is_empty])) if not liso.is_empty else None
        if borda is None or borda.is_empty:
            continue
        faixa_mar = shapely.intersection(mar, pol.buffer(120).envelope).buffer(16)
        dentro = shapely.line_merge(borda.difference(faixa_mar)) if borda.geom_type != 'LineString' or not borda.is_empty else borda
        for linha in shapely.get_parts(dentro):
            if linha.geom_type != 'LineString' or linha.length < 70:
                continue
            linha = linha.simplify(1.2)
            s = np.arange(0, linha.length, 5.)
            pts = shapely.line_interpolate_point(linha, s)
            perto_casa = np.bincount(casas.query(pts, predicate='dwithin', distance=75)[0], minlength=len(s)) >= 3
            batida = np.zeros(len(s), bool)
            batida[casas.query(pts, predicate='dwithin', distance=W / 2 + .8)[0]] = True
            q = pistas.query(pts, predicate='dwithin', distance=9)
            if q.size:
                d = shapely.distance(pts[q[0]], np.array(pistas.geometries)[q[1]])
                batida[q[0][d < meia[q[1]] + W / 2 + .3]] = True
            molhado = ~shapely.contains(terra.buffer(-6), pts) if terra.geom_type else batida
            # fecha falhas curtas, sem passar por cima de casa ou rua
            urbano = np.convolve(perto_casa, np.ones(13), 'same') >= 5
            ok = urbano & ~batida & ~molhado
            i = 0
            while i < len(s):
                if not ok[i]:
                    i += 1
                    continue
                j = i
                while j + 1 < len(s) and ok[j + 1]:
                    j += 1
                if (j - i) * 5 >= 60:
                    c = shapely.get_coordinates(pts[i:j + 1])
                    for _ in range(4):
                        c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
                    p = np.round(shapely.get_coordinates(LineString(c).simplify(.25)), 1)
                    v = virar_para_o_mar({'nome': 0, 'tipo': 4, 'w': W, 'faixas': 1, 'mao': 0, 'ponte': False, 'publica': True, 'p': p, 'hw': 'footway', 'piso': 4, 'rotulo': '', 'servico': '', 'medida': True, 'nova': True}, segs)
                    novas.append(v)
                    por_praia[nome or 'sem nome'] = por_praia.get(nome or 'sem nome', 0) + LineString(p).length
                    # coqueiros do lado da terra
                    fila = LineString(v['p']).offset_curve(-(W / 2 + 1.7))
                    if not fila.is_empty:
                        palmas += [(*q, 8.5) for q in shapely.get_coordinates(shapely.line_interpolate_point(fila, np.arange(6, fila.length, 17.)))]
                i = j + 1
    # caminhos do OSM por baixo do calçadão novo saem
    cobre = shapely.STRtree([LineString(v['p']).buffer(W / 2 + 1.5) for v in novas])
    fica = []
    for v in vias:
        if v['tipo'] == 4 and not v['ponte']:
            g = LineString(v['p'])
            k = cobre.query(g, predicate='intersects')
            if len(k) and g.intersection(shapely.union_all(cobre.geometries[k])).length > .55 * g.length:
                continue
        fica.append(v)
    log(f'calçadões novos: {sum(por_praia.values()) / 1000:.1f} km; ' + ', '.join(f'{k} {v:.0f} m' for k, v in sorted(por_praia.items(), key=lambda q: -q[1])[:24]))
    return fica + novas, palmas


def virar_para_o_mar(v, segs):
    """Orienta a linha para a normal (-tz, tx) apontar para a água."""
    p = v['p']
    k = len(p) // 2 - (len(p) == 2)
    a, b = p[k], p[min(k + 1, len(p) - 1)]
    m = (a + b) / 2
    alvo = shapely.get_coordinates(shapely.shortest_line(Point(m), segs.geometries[segs.nearest(Point(m))]))[1]
    n = np.array([-(b - a)[1], (b - a)[0]])
    if np.dot(alvo - m, n) < 0:
        v['p'] = p[::-1].copy()
    return v


# Ponte Hercílio Luz: tabuleiro reto, dentro da treliça de ilha-marcos.js; arqueado, o asfalto subia 8 m acima da pista
PLANA = LineString([(-1300, -509), (-2090, -340)]).buffer(14)


def perfil_pontes(R, vias, cotas={}):
    """Altura dos tabuleiros: interpola entre as cabeceiras e arqueia os vãos longos. `cotas`: cabeceiras com altura já decidida."""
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
    cotas = {**cotas, **{tuple(v['p'][k]): v['cota'][k] for v in vias if v.get('cota') for k in (0, -1) if tuple(v['p'][k]) not in apoio}}
    fixos = {p for p in viz if p in apoio or p in cotas or len(viz[p]) == 1}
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
        # a cabeceira nasce na altura da rua que chega; só o meio do vão tem altura mínima
        y[p] = max(.7, cotas.get(p, float(alt[p]))) if p in fixos else max(2.2, float(alt[p]))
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
    # dentro do morro a pista é reta entre as duas bocas; só vão sobre água ou vale arqueia
    tunel = {tuple(q) for v in vias if v.get('tunel') for q in v['p']}
    for p in nos:
        if p not in tunel and not PLANA.covers(Point(p)):
            y[p] += 9 * float(smooth(0, 380, dist.get(p, 0.)))
        # pista, ciclovia e passarela da Hercílio Luz no mesmo nível, o das cabeceiras do modelo
        s = (p[0] + 1330.8) * -.97794 + (p[1] + 502.5) * .20887
        if 0 <= s <= 742 and PLANA.covers(Point(p)):
            y[p] = 23.74 + .61 * s / 742
    return y


def viadutos(R, vias, livre=5.4, rampa=.07, teto=.105, maior=900):
    """Dá altura livre aos viadutos que o levantamento deixou rentes à rua de baixo. Muda `vias`: prolonga as rampas e parte o elevado
    em trechos retos com altura própria nas pontas (`cota`). Devolve as vias que nasceram e os cruzamentos que ficaram baixos."""
    ypontes = perfil_pontes(R, vias)
    carro = lambda v: v['tipo'] <= 3
    linhas = [LineString(v['p']) for v in vias]
    chao = [k for k, v in enumerate(vias) if carro(v) and not v['ponte']]
    arv = shapely.STRtree([linhas[k] for k in chao])
    comp_de = lambda p: np.r_[0, np.hypot(*np.diff(p, axis=0).T).cumsum()]

    def cruzamentos(k):
        """(ponto, meia largura, chão) de cada rua que passa embaixo da via k."""
        pontas = {tuple(vias[k]['p'][0]), tuple(vias[k]['p'][-1])}
        for i in arv.query(linhas[k], predicate='intersects'):
            u = vias[chao[i]]
            if pontas & {tuple(q) for q in u['p']}:
                continue
            for g in shapely.get_parts(linhas[k].intersection(linhas[chao[i]])):
                g = g.representative_point()
                yield g, u['w'] / 2 + 2, float(R.em(g.x, g.y))

    # elevados: pontes de carro ligadas pelas pontas
    pontes = [k for k, v in enumerate(vias) if carro(v) and v['ponte'] and not v.get('tunel')]
    pai = {k: k for k in pontes}

    def raiz(a):
        while pai[a] != a:
            a = pai[a]
        return a
    dono = {}
    for k in pontes:
        for q in map(tuple, vias[k]['p']):
            pai[raiz(k)] = raiz(dono.setdefault(q, k))
    grupos = {}
    for k in pontes:
        grupos.setdefault(raiz(k), []).append(k)
    uso = {}
    for k, v in enumerate(vias):
        if carro(v):
            for q in map(tuple, v['p']):
                uso.setdefault(q, set()).add(k)
    tirar, novas, baixos, feitos = set(), [], [], 0
    for grupo in grupos.values():
        cruz = [(k, *c) for k in grupo for c in cruzamentos(k)]
        if not cruz or any('cota' in vias[k] for k in grupo) or sum(linhas[k].length for k in grupo) > maior:
            continue
        altura = lambda k, g: float(np.interp(linhas[k].project(g), comp_de(vias[k]['p']), [ypontes[tuple(q)] for q in vias[k]['p']]))
        if min(altura(k, g) - h for k, g, _, h in cruz) > livre - .9:
            continue
        # pedaços: [via modelo, pontos, altura de hoje em cada ponto]
        partes = [[vias[k], [tuple(q) for q in vias[k]['p']], [ypontes[tuple(q)] for q in vias[k]['p']]] for k in grupo]
        no_grupo = {q for k in grupo for q in map(tuple, vias[k]['p'])}
        topo = max(h + livre for *_, h in cruz)
        for a in [q for q in no_grupo if any(k not in grupo and k not in tirar for k in uso[q])]:
            perto = min(math.dist(a, (g.x, g.y)) for _, g, _, _ in cruz)
            falta = (topo - ypontes[a]) / rampa - perto + 12
            minha = next((q for q in partes if a in (q[1][0], q[1][-1])), None)
            if falta < 8 or minha is None:
                continue
            atras = minha[1][1] if minha[1][0] == a else minha[1][-2]
            d = (np.array(a) - atras) / (math.dist(a, atras) or 1)
            while falta > 0:
                saidas = [k for k in uso[a] if k not in grupo and k not in tirar]
                # só segue por rua que não se ramifica: no encontro com outra rua a rampa já tem de estar no chão
                if len(saidas) != 1 or a not in (tuple(vias[saidas[0]]['p'][0]), tuple(vias[saidas[0]]['p'][-1])):
                    break
                v = vias[saidas[0]]
                pts = [tuple(q) for q in v['p']]
                inverte = pts[0] != a
                if inverte:
                    pts = pts[::-1]
                if float(d @ (np.array(pts[1]) - a)) / (math.dist(a, pts[1]) or 1) < .8 or pts[0] == pts[-1]:
                    break
                anda, corte = 0, None
                for i in range(1, len(pts)):
                    L = math.dist(pts[i - 1], pts[i])
                    if i < len(pts) - 1 and len(uso[pts[i]]) > 1:
                        corte = i, None           # esquina no meio da via
                        break
                    if anda + L >= falta and linhas[saidas[0]].length - falta > 20:
                        f = (falta - anda) / L
                        corte = i, tuple(float(x + (z - x) * f) for x, z in zip(pts[i - 1], pts[i]))
                        break
                    anda += L
                tirar.add(saidas[0])
                fim = corte is not None
                if fim:
                    i, novo = corte
                    if novo and math.dist(novo, pts[i - 1]) < 1.5:
                        novo = pts[i - 1] if i > 1 else None
                    meu = pts[:i] + [novo] if novo and novo != pts[i - 1] else pts[:i + 1]
                    resto = [meu[-1], *[q for q in pts[i:] if q != meu[-1]]]
                    novas.append({**v, 'p': np.array(resto[::-1] if inverte else resto)})
                else:
                    meu = pts
                partes.append([{**v, 'ponte': True}, meu[::-1] if inverte else meu, [float(R.em(*q)) for q in (meu[::-1] if inverte else meu)]])
                falta -= comp_de(np.array(meu))[-1]
                d = (np.array(meu[-1]) - meu[-2]) / (math.dist(meu[-1], meu[-2]) or 1)
                a = meu[-1]
                if fim:
                    break
        tirar.update(grupo)
        # emenda os pedaços que são a mesma pista, para partir de novo em trechos nem curtos demais nem tortos
        grau = {}
        for _, pts, _ in partes:
            for q in (pts[0], pts[-1]):
                grau[q] = grau.get(q, 0) + 1
        junta = True
        while junta:
            junta = False
            for i, A in enumerate(partes):
                for j, B in enumerate(partes):
                    if i != j and A[1][-1] == B[1][0] and grau[A[1][-1]] == 2 and A[1][0] != B[1][-1] and (A[0]['mao'], A[0]['tipo']) == (B[0]['mao'], B[0]['tipo']):
                        maior_ = A if comp_de(np.array(A[1]))[-1] >= comp_de(np.array(B[1]))[-1] else B
                        partes = [q for k, q in enumerate(partes) if k not in (i, j)] + [[maior_[0], A[1] + B[1][1:], A[2] + B[2][1:]]]
                        junta = True
                        break
                if junta:
                    break
        # rede fina do elevado para medir distâncias por dentro dele
        no, viz, hoje, malha = {}, {}, [], []
        for modelo, pts, yy in partes:
            p, c = np.array(pts), comp_de(np.array(pts))
            n = max(1, int(c[-1] // 22))
            s = np.unique(np.r_[c, np.linspace(0, c[-1], n + 1), np.arange(0, c[-1], 3.)])
            s = s[np.r_[True, np.diff(s) > 1e-6]]
            x, z, y = np.interp(s, c, p[:, 0]), np.interp(s, c, p[:, 1]), np.interp(s, c, yy)
            ids = []
            for t, (a, b, h) in enumerate(zip(x, z, y)):
                q = pts[0] if t == 0 else pts[-1] if t == len(s) - 1 else (round(float(a), 3), round(float(b), 3))
                if q not in no:
                    no[q] = len(hoje); hoje.append(float(h))
                ids.append(no[q])
            for a, b, L in zip(ids, ids[1:], np.diff(s)):
                viz.setdefault(a, []).append((b, L)); viz.setdefault(b, []).append((a, L))
            malha.append((modelo, p, c, s, ids, n))
        xy = np.array(list(no))

        def distancias(k0):
            import heapq
            D = np.full(len(hoje), 1e9); D[k0] = 0; fila = [(0., k0)]
            while fila:
                c, a = heapq.heappop(fila)
                if c <= D[a]:
                    for b, L in viz[a]:
                        if c + L < D[b]:
                            D[b] = c + L
                            heapq.heappush(fila, (c + L, b))
            return D
        y = np.array(hoje)
        pontas = [no[q] for q in {q for _, pts, _ in partes for q in (pts[0], pts[-1])} if any(k not in tirar for k in uso.get(q, ())) or any(q in (tuple(v['p'][0]), tuple(v['p'][-1])) for v in novas) or sum(q in (P[0], P[-1]) for _, P, _ in partes) == 1]
        alvos = [(int(np.hypot(xy[:, 0] - g.x, xy[:, 1] - g.y).argmin()), meia, h) for _, g, meia, h in cruz]
        for k0, meia, h in alvos:
            y = np.maximum(y, h + livre - rampa * np.maximum(0, distancias(k0) - meia))
        for k0 in pontas:
            y = np.minimum(y, np.maximum(hoje, hoje[k0] + teto * distancias(k0)))
        for (k0, _, h), (k, g, _, _) in zip(alvos, cruz):
            if y[k0] - h < livre - .9:
                baixos.append((round(float(y[k0] - h), 1), vias[k]['nome'], round(g.x), round(g.y)))
        for modelo, p, c, s, ids, n in malha:
            onde = np.linspace(0, c[-1], n + 1)
            for a, b in zip(onde, onde[1:]):
                dentro = [tuple(q) for q, t in zip(p.tolist(), c) if a + 1e-6 < t < b - 1e-6]
                ia, ib = (ids[int(np.abs(s - t).argmin())] for t in (a, b))
                pp = np.array([tuple(xy[ia]), *dentro, tuple(xy[ib])])
                novas.append({**{q: w for q, w in modelo.items() if q != 'yy'}, 'p': pp, 'cota': (float(y[ia]), float(y[ib])), 'linha': LineString(pp)})
        feitos += 1
    for v in novas:
        v['linha'] = LineString(v['p'])
    if 'linha' not in vias[0]:
        for v in novas:
            del v['linha']
    vias[:] = [v for k, v in enumerate(vias) if k not in tirar] + novas
    log(f'viadutos: {feitos} elevados refeitos, {len(novas)} trechos, {len(baixos)} cruzamentos ainda baixos')
    return novas, sorted(baixos)


def abrir_vaos(R, vias, ypontes):
    """Baixa o terreno que passa por cima do tabuleiro (barranco de córrego medido grosso demais), longe das cabeceiras."""
    ruas = shapely.STRtree([LineString(v['p']) for v in vias if not v['ponte'] and v['tipo'] <= 3])
    n = 0
    for via in vias:
        if not via['ponte'] or via['tipo'] > 3 or via.get('tunel'):
            continue
        p = via['p']
        linha = LineString(p)
        comp = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        yy = [ypontes[tuple(q)] for q in p]
        x0, z0, x1, z1 = linha.buffer(via['w'] / 2 + 4).bounds
        i0, j0 = max(0, int((x0 - R.x0) / PASSO)), max(0, int((z0 - R.z0) / PASSO))
        gx, gz = np.meshgrid(R.x0 + np.arange(i0, min(R.nx, int((x1 - R.x0) / PASSO) + 2)) * PASSO, R.z0 + np.arange(j0, min(R.nz, int((z1 - R.z0) / PASSO) + 2)) * PASSO)
        pts = shapely.points(gx, gz)
        perto = (shapely.distance(pts, linha) < via['w'] / 2 + 4)
        if not perto.any():
            continue
        s = shapely.line_locate_point(linha, pts)
        teto = np.interp(s, comp, yy) - .5
        rua = ruas.query_nearest(pts.ravel(), return_distance=True, all_matches=False)
        d = np.empty(pts.size); d[rua[0][0]] = rua[1]
        h = R.h[j0:j0 + gx.shape[0], i0:i0 + gx.shape[1]]
        m = perto & (d.reshape(pts.shape) > 7.5) & (h > teto) & (h < teto + 6)
        h[m] = teto[m]
        n += int(m.sum())
    log(f'vãos abertos sob pontes: {n} pontos do relevo')


def costurar_cabeceiras(R, vias, alcance=22.):
    """Emenda rua e tabuleiro sem degrau. Devolve a altura dos tabuleiros e os pontos do relevo que mudaram."""
    sai = {}
    for v in vias:
        if v['tipo'] <= 3 and not v['ponte']:
            p = [tuple(q) for q in v['p']]
            for k, a in enumerate(p):
                for s in (p[k:], p[k::-1]):
                    if len(s) > 1:
                        sai.setdefault(a, []).append((v, s))
    rumo = lambda a, b: (np.array(b) - a) / (math.dist(a, b) or 1)

    def seguir(a, d):
        """A rua que continua a ponte, atravessando os nós até o alcance."""
        linha, larg, falta = [a], 0, alcance
        while falta > 0:
            m = max(((float(d @ rumo(*s[:2])), k) for k, (_, s) in enumerate(sai.get(linha[-1], ()))), default=(0, 0))
            if m[0] < .7:
                break
            v, s = sai[linha[-1]][m[1]]
            larg = max(larg, v['w'])
            for q in s[1:]:
                falta -= math.dist(linha[-1], q)
                d = rumo(linha[-1], q)
                linha.append(q)
                if falta <= 0:
                    break
        return linha, larg

    cabecas = {}
    for v in vias:
        if v['ponte'] and v['tipo'] <= 3 and not v.get('tunel'):
            p = [tuple(q) for q in v['p']]
            for a, b in ((p[0], p[1]), (p[-1], p[-2])):
                linha, larg = seguir(a, rumo(b, a))
                if len(linha) > 1:
                    cabecas[a, b] = np.array([a + (np.array(a) - linha[1]) / (math.dist(a, linha[1]) or 1) * 6, *linha]), max(larg, v['w'])
    def rua(linha):
        """Eixo da rua a partir da cabeceira, com a rampa prolongada até ela: nos últimos metros o relevo já desce para o córrego."""
        comp = np.r_[0, np.hypot(*np.diff(linha, axis=0).T).cumsum()] - 6
        T = min(alcance, comp[-1])
        em = lambda t: R.em(np.interp(t, comp, linha[:, 0]), np.interp(t, comp, linha[:, 1]))
        if T < 9:
            return T, em, None
        h6, rampa = float(em(6.)), float(np.clip((em(T) - em(6.)) / (T - 6), -.15, .15))
        return T, em, lambda t: np.where(t < 6, h6 + rampa * (np.maximum(t, 0) - 6), em(np.clip(t, 0, T)))

    ruas = [(LineString(v['p']), {tuple(q) for q in v['p']}) for v in vias if v['tipo'] <= 3 and not v['ponte']]
    arv = shapely.STRtree([q[0] for q in ruas])
    velho, n, cotas = R.h.copy(), 0, {}
    for (a, _), (linha, _w) in cabecas.items():
        T, em, perfil = rua(linha)
        if perfil and .2 < abs(float(perfil(0.)) - float(em(0.))) < 3:
            cotas.setdefault(a, []).append(float(perfil(0.)))
    ypontes = perfil_pontes(R, vias, {a: float(np.mean(q)) for a, q in cotas.items()})
    for _ in range(3):
        for (a, b), (linha, larg) in cabecas.items():
            T, em, perfil = rua(linha)
            ya = ypontes[a]
            if perfil is None or abs(falta := ya - float(perfil(0.))) > 1.5 or np.abs(em(q := np.array([.2, 1., 2., 3., 4.])) - perfil(q)).max() < .15 and abs(falta) < .15:
                continue
            n += 1
            eixo = LineString(linha)
            x0, z0, x1, z1 = eixo.buffer(larg / 2 + 8).bounds
            i0, j0 = int((x0 - R.x0) / PASSO), int((z0 - R.z0) / PASSO)
            gx, gz = np.meshgrid(R.x0 + np.arange(i0, int((x1 - R.x0) / PASSO) + 2) * PASSO, R.z0 + np.arange(j0, int((z1 - R.z0) / PASSO) + 2) * PASSO)
            pts = shapely.points(gx, gz)
            t = shapely.line_locate_point(eixo, pts) - 6
            # do lado do tabuleiro o aterro segue a altura dele, sem passar de 5 m nem chegar à outra cabeceira
            vao, fora = math.dist(a, b), rumo(b, a)
            atras = -((gx - a[0]) * fora[0] + (gz - a[1]) * fora[1])
            alvo = np.where(t <= 0, ya + (ypontes[b] - ya) * np.clip(atras / (vao or 1), 0, 1), perfil(t) + falta * (1 - smooth(0, T, np.maximum(t, 0))))
            peso = (1 - smooth(larg / 2 + 3.6, larg / 2 + 8, shapely.distance(pts, eixo))) * (1 - smooth(T * .6, T, t)) * (atras <= min(5.5, vao / 2))
            h = R.h[j0:j0 + gx.shape[0], i0:i0 + gx.shape[1]]
            # o barranco ao lado e a rua que passa embaixo ficam; na largura da pista o aterro da cabeceira é inteiro
            nos_dela = set(map(tuple, linha))
            baixo = [ruas[k][0] for k in arv.query(eixo.buffer(larg / 2 + 14)) if not nos_dela & ruas[k][1]]
            livre = np.ones(t.shape) if not baixo else smooth(4, 8, shapely.distance(pts, shapely.union_all(baixo)))
            dentro = (1 - smooth(larg / 2 + 1, larg / 2 + 4, shapely.distance(pts, eixo))) * livre
            h += (alvo - h) * peso * np.maximum(dentro, 1 - smooth(2.2, 3.4, np.abs(alvo - h)))
    log(f'cabeceiras costuradas: {len(cotas)} levadas ao nível da rua, {n} ajustes, maior mudança {np.abs(R.h - velho).max():.2f} m')
    return ypontes, np.argwhere(np.abs(R.h - velho) > .01)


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
            if v['ponte']:        # a pista em que se anda é reta entre nós: onde o tabuleiro curva, entra mais um nó
                eixo = {q: linha.project(Point(q)) for q in pts[a:b + 1]}
                while True:
                    s, h = [eixo[q] for q in manter], [ypontes.get(q, 0) for q in manter]
                    pior = max(((abs(ypontes[q] - np.interp(eixo[q], s, h)), q) for q in pts[a + 1:b] if q in ypontes and min(abs(eixo[q] - e) for e in s) > 18), default=(0, None))
                    if pior[0] < .12:
                        break
                    manter = sorted([*manter, pior[1]], key=eixo.get)
            if comp < .5:
                continue
            onde = [0]
            for c in manter[1:-1]:
                onde.append(pts.index(c, a + onde[-1] + 1, b) - a)
            onde.append(b - a)
            for c, e, i0, i1 in zip(manter, manter[1:], onde, onde[1:]):
                ids = [no(k, ypontes[k] if v['ponte'] and k in ypontes else float(R.em(*k)) + .1) for k in (c, e)]
                if ids[0] != ids[1]:
                    trechos.append([*ids, round(v['w'], 1), v['tipo'], v['mao'], v['nome'], int(v['ponte']), v['faixas'], pts[a + i0:a + i1 + 1]])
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
    for t in limpos:
        meio = eixo_do_trecho(saida[t[0]][:2], saida[t[1]][:2], LineString(t.pop()))
        if meio:
            t.append(meio)
    return saida, limpos


def eixo_do_trecho(a, b, linha):
    """Pontos do eixo real entre os nós a e b (que podem ter sido fundidos), ou nada se a reta já serve."""
    pa, pb, L = Point(a), Point(b), linha.length
    s0, s1 = linha.project(pa), linha.project(pb)
    # nó fundido ao lado da rua: entra nela em diagonal, sem voltar atrás
    s0 += linha.distance(pa) if s0 > .5 else 0
    s1 -= linha.distance(pb) if s1 < L - .5 else 0
    if s1 - s0 < 6:
        return None
    meio = [tuple(c) for c in shapely.get_coordinates(shapely.ops.substring(linha, s0, s1).simplify(.35))]
    pontos = [tuple(a)] + [c for c in meio if math.dist(c, a) > 1.5 and math.dist(c, b) > 1.5] + [tuple(b)]
    reta = LineString([a, b])
    if len(pontos) < 3 or max(reta.distance(Point(c)) for c in pontos) < .5:
        return None
    return [round(float(v), 1) for c in pontos[1:-1] for v in c]


def achar_destinos(pontos):
    destinos = []
    for nome, *onde in DESTINOS:
        if isinstance(onde[0], str):
            achado = next((q for q in pontos if q[0] == onde[0]), None)
            if not achado:
                log('destino sem lugar no OSM:', nome)
                continue
            onde = achado[1:3]
        destinos.append([nome, *onde])
    return destinos


def refazer_grafo():
    """Refaz só nós, trechos e destinos em grafo.js, com as ruas da última geração (~20 s)."""
    preparar_processo()
    R, vias, nomes = CTX['R'], CTX['vias'], CTX['nomes']
    arq = OUT / 'grafo.js'
    antes, dados = arq.read_text(encoding='utf-8').split('window.MTAIlhaDados=')
    dados = json.loads(dados.strip().rstrip(';'))
    velhos = len(dados['nos']), len(dados['trechos'])
    dados['nos'], dados['trechos'] = grafo(R, vias, nomes, perfil_pontes(R, vias, {tuple(q): h for v in vias if v['ponte'] and 'yy' in v for q, h in zip(v['p'], v['yy'])}))
    dados['nomes'] = nomes
    dados['regioes'][0]['destinos'] = achar_destinos(dados['marcos'])
    arq.write_text(antes + 'window.MTAIlhaDados=' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    log(f"grafo: {velhos} -> {(len(dados['nos']), len(dados['trechos']))}, {sum(len(t) > 8 for t in dados['trechos'])} trechos em curva, {arq.stat().st_size // 1000} KB")


def estacionamentos():
    """Pátios de estacionamento a céu aberto."""
    return [g if g.is_valid else g.buffer(0) for e in ler_osm('comercio') + ler_osm('areas') if e['tags'].get('amenity') == 'parking' and e['tags'].get('parking', 'surface') in ('surface', 'street_side', 'lane') for g in poligonos(e)]


def refazer_blocos(so_costura=False, mais=()):
    """Refaz os blocos com ponte de carro, a partir dos dados da última geração (~7 min); ou só os das cabeceiras corrigidas."""
    preparar_processo()
    R, vias = CTX['R'], CTX['vias']
    R.h = np.array(R.h)
    antes = perfil_pontes(R, vias)
    novas, _ = viadutos(R, vias)
    y, pontos = costurar_cabeceiras(R, vias)
    # um ponto na beirada pertence aos dois blocos
    mudou = {(math.floor((R.x0 + i * PASSO + e) / BLOCO), math.floor((R.z0 + j * PASSO + f) / BLOCO)) for j, i in pontos for e in (-1, 1) for f in (-1, 1)}
    mudou |= {(math.floor(a / BLOCO), math.floor(c / BLOCO)) for v in vias if v['ponte'] and any(tuple(q) not in antes or abs(y[tuple(q)] - antes[tuple(q)]) > .01 for q in v['p']) for a, c in v['p']}
    mudou |= {(math.floor(a / BLOCO), math.floor(c / BLOCO)) for v in novas for a, c in v['p']} | set(mais)
    blocos = set()
    for v in vias:
        if v['ponte'] and not v.get('tunel'):
            v['yy'] = [y[tuple(q)] for q in v['p']]
            if v['tipo'] <= 3:
                blocos |= {(math.floor(a / BLOCO), math.floor(c / BLOCO)) for a, c in v['p']}
    blocos = sorted(b for b in (mudou if so_costura else blocos | mudou) if (PROC / f'{b[0]}_{b[1]}.pkl').exists())
    ruas = secoes_de_rua(R, vias, y)
    vaga = estacionamentos()
    arv = shapely.STRtree(vaga)
    for b in blocos:
        arq = PROC / f'{b[0]}_{b[1]}.pkl'
        d = pickle.loads(arq.read_bytes())
        d['ruas'] = {ch: q for ch, q in ruas.items() if (ch[0] * LADO // BLOCO, ch[1] * LADO // BLOCO) == b}
        quadro = box(b[0] * BLOCO, b[1] * BLOCO, (b[0] + 1) * BLOCO, (b[1] + 1) * BLOCO)
        d['vaga'] = [g for k in arv.query(quadro) if (g := vaga[k].intersection(quadro)).area > 0]
        arq.write_bytes(pickle.dumps(d))
    log('ruas e estacionamentos refeitos')
    np.save(PROC / 'h.npy', R.h)
    h, solo, R.h, R.solo = R.h, R.solo, None, None
    (PROC / 'ctx.pkl').write_bytes(pickle.dumps({'R': R, 'vias': vias, 'nomes': CTX['nomes']}))
    # o processo principal só coordena: solta tudo antes de abrir os outros, que carregam a própria cópia
    del R, vias, ruas, y, antes, novas, pontos, h, solo, vaga, arv, d
    CTX.clear()
    gc.collect()
    shutil.rmtree(NOVOS, ignore_errors=True)
    NOVOS.mkdir(parents=True)
    with ProcessPoolExecutor(int(os.environ.get('PROCESSOS', 4)), initializer=preparar_processo) as grupo:
        for k, _ in enumerate(grupo.map(bloco, blocos), 1):
            if k % 20 == 0:
                log(f'{k}/{len(blocos)} blocos')
    n = 0
    for novo in NOVOS.glob('*.js'):
        shutil.copyfile(novo, OUT / 't' / novo.name)
        n += 1
    log(f'{n} ladrilhos refeitos em {len(blocos)} blocos')


def marcar_cruzamentos(secoes):
    """Bits por seção: 1 centro dentro de outra rua, 2 e 4 calçada interrompida (lado + e -), 8 faixa de pedestre."""
    vias = [q[0] for q in secoes]
    pistas = [k for k, v in enumerate(vias) if v['tipo'] <= 3]
    arv = shapely.STRtree([LineString(vias[k]['p']).buffer(vias[k]['w'] / 2 - .5, cap_style='flat') for k in pistas])
    tam = np.array([len(q[1]) for q in secoes])
    ini = np.r_[0, np.cumsum(tam)]
    dono = np.repeat(np.arange(len(vias)), tam)
    sec = np.vstack([q[1] for q in secoes])
    w = np.array([v['w'] / 2 for v in vias])[dono]
    ponte = np.array([v['ponte'] for v in vias])
    tipo = np.array([v['tipo'] for v in vias])
    bits, corta = np.zeros(len(sec), np.uint8), np.full(len(sec), 9)
    for bit, afast in ((1, (0.,)), (2, (.4, 1.6)), (4, (-.4, -1.6))):
        for a in afast:
            d = 0 if bit == 1 else (w + abs(a)) * np.sign(a)
            pt, pol = arv.query(shapely.points(sec[:, 0] + sec[:, 2] * d, sec[:, 1] + sec[:, 3] * d), predicate='within')
            outro = np.array(pistas)[pol]
            ok = (outro != dono[pt]) & (ponte[outro] == ponte[dono[pt]])
            bits[pt[ok]] |= bit
            if bit == 1:
                np.minimum.at(corta, pt[ok], tipo[outro[ok]])
    # faixa de pedestre: última seção livre antes de um cruzamento, quando uma das ruas é principal ou coletora
    dentro = (bits & 1) > 0
    for k in np.flatnonzero(dentro):
        for viz in (k - 1, k + 1):
            if 0 <= viz < len(sec) and dono[viz] == dono[k] and not dentro[viz]:
                a, b = tipo[dono[k]], corta[k]
                if a <= 2 and b <= 2 and min(a, b) <= 1 and w[k] > 2.4 and not ponte[dono[k]]:
                    bits[min(viz, k)] |= 8 if viz < k else 16
    return [bits[a:b] for a, b in zip(ini, ini[1:])]


def secoes_de_rua(R, vias, ypontes):
    """Seções transversais a cada ~5 m: centro, normal e altura nos dois lados."""
    saida, brutas = {}, []
    for via in vias:
        p = via['p']
        comp = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        s = np.unique(np.concatenate([np.linspace(a, b, max(1, math.ceil((b - a) / 5)) + 1) for a, b in zip(comp, comp[1:])]))
        x, z = np.interp(s, comp, p[:, 0]), np.interp(s, comp, p[:, 1])
        tx, tz = np.gradient(x), np.gradient(z)
        n = np.hypot(tx, tz)
        n[n < 1e-6] = 1
        brutas.append((via, np.c_[x, z, -tz / n, tx / n], s))
    marcas = marcar_cruzamentos(brutas)
    for (via, sec, s), bits in zip(brutas, marcas):
        p = via['p']
        comp = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        x, z, nx, nz = sec.T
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
                saida.setdefault(lad[ini], []).append((via, np.c_[x[f], z[f], nx[f], nz[f]], np.c_[ye[f], yc[f], yd[f]], s[f], bits[f]))
                ini = k
    return saida


def cadastro(b):
    """Contornos do cadastro municipal cujo centro cai no bloco."""
    paginas = sorted((FONTE / 'pmf').glob(f'{b[0]}_{b[1]}_*.json'))      # cadastro da Prefeitura; em São José, contornos da Microsoft
    for p in paginas:
        for q in json.loads(p.read_bytes())['features']:
            if q['geometry']:
                g = shapely.transform(forma(q['geometry']), lambda c: np.c_[c[:, 0] - E0, N0 - c[:, 1]])
                yield from (r for r in shapely.get_parts(g if g.is_valid else g.buffer(0)) if r.geom_type == 'Polygon')


def cadastro_lista(b):
    return shapely.to_wkb(np.array(list(cadastro(b)), dtype=object))


def copas_e_telhados(b, em):
    """MDS - MDT (altura acima do chão) na grade de 2 m do bloco."""
    n = BLOCO // 2
    q = [np.zeros((n, n), np.float32) for _ in range(2)]
    for alvo, camada in zip(q, ('mds', 'mdt')):
        with rasterio.open(FONTE / f'{camada}/{b[0]}_{b[1]}.tif') as src:
            reproject(rasterio.band(src, 1), alvo, dst_crs='EPSG:32722', dst_transform=from_origin(E0 + b[0] * BLOCO, N0 - b[1] * BLOCO, 2, 2), resampling=Resampling.nearest)
    # faixa sem MDT: a altura sai do relevo refeito
    vazio = (q[1] <= .01) & (q[0] > .01)
    if vazio.any():
        j, i = np.nonzero(vazio)
        q[1][vazio] = em(b[0] * BLOCO + i * 2 + 1, b[1] * BLOCO + j * 2 + 1)
    return q[0] - q[1]


def nomeados():
    """Prédios com nome no mapa (marcos, igrejas, shoppings): a planta deles não se corta."""
    return [limpa for e in ler_osm('edificios') if e['tags'].get('name') or e['tags'].get('historic') or e['tags'].get('heritage') for g in poligonos(e) if (limpa := g if g.is_valid else g.buffer(0)).area > 20]


def predios(b, osm, terra, vias, R, alto):
    x0, z0 = b[0] * BLOCO, b[1] * BLOCO
    casa = lambda g: (c := g.representative_point()).x // BLOCO == b[0] and c.y // BLOCO == b[1]
    osm, refeita = quadras.trocar(osm, b, BLOCO)       # quarteirões retraçados à mão
    pols, dados, vistos = [], [], set()
    for g, h in osm:
        for r in shapely.get_parts((g if g.is_valid else g.buffer(0)).simplify(.23)):
            if r.geom_type == 'Polygon' and r.area >= 9 and casa(r) and terra.intersects(r) and (w := r.normalize().wkb) not in vistos:
                vistos.add(w)
                pols.append(r)
                dados.append(h)
    base = shapely.STRtree(pols)
    fixos = list(pols)
    for r in cadastro(b) if refeita is None else (p for r in cadastro(b) for p in shapely.get_parts(r.difference(refeita)) if p.geom_type == 'Polygon'):
        if r.area < 20 or not casa(r) or not terra.intersects(r):
            continue
        perto = base.query(r, predicate='intersects')
        if len(perto) and r.intersection(shapely.union_all([fixos[k] for k in perto])).area > r.area * .22:
            continue
        r = r.simplify(.36)
        if r.geom_type == 'Polygon' and not r.is_empty and (w := r.normalize().wkb) not in vistos:
            vistos.add(w)
            pols.append(r)
            dados.append(0)
    # altura do levantamento: quantil 65% de MDS - MDT dentro do contorno recuado
    aff = rasterio.Affine(2, 0, x0, 0, 2, z0)
    dentro = [(q, k + 1) for k, q in enumerate(shapely.buffer(pols, -.85)) if not q.is_empty] if pols else []
    medido = np.zeros(len(pols) + 1)
    if dentro:
        ids = rasterize(dentro, out_shape=alto.shape, transform=aff, dtype='int32').ravel()
        ok = np.flatnonzero(ids)
        ordem = ok[np.lexsort((alto.ravel()[ok], ids[ok]))]
        quem, ini, conta = np.unique(ids[ordem], return_index=True, return_counts=True)
        val = alto.ravel()[ordem]
        for k, a, n in zip(quem, ini, conta):
            if n >= 4 and val[a + n // 2] >= 2.25:
                medido[k] = val[a + int((n - 1) * .65)]
    if b in alturas23.AREAS:                            # contornos e alturas de 2023
        novo = alturas23.Bloco(b, nomeados())
        pols, dados = novo.refinar(pols, dados, medido[1:], refeita)
        medido = np.zeros(len(pols) + 1)
        log(b, novo.conta, len(pols), 'prédios')
    quadro = box(x0 - 60, z0 - 60, x0 + BLOCO + 60, z0 + BLOCO + 60)
    perto = [v for v in vias if v['linha'].intersects(quadro)]
    ruas = [v['linha'].buffer(v['w'] / 2 + .3, cap_style='flat') for v in perto if v['tipo'] <= 2 and not v['ponte']]
    arv = shapely.STRtree(ruas)
    movimento = shapely.STRtree([v['linha'].buffer(v['w'] / 2 + 9) for v in perto if v['tipo'] <= 1 and not v['ponte']])
    # a base de satélite toma viaduto por prédio: o que passa do tabuleiro sai da pista, o que está embaixo fica
    vaos = [v for v in perto if v['ponte'] and v['tipo'] <= 3 and 'yy' in v]
    faixas = [v['linha'].buffer(v['w'] / 2 + 1, cap_style='flat') for v in vaos]
    arv_vaos = shapely.STRtree(faixas)
    saida = {}
    for k, pol in enumerate(pols):
        h = dados[k] or medido[k + 1]
        alt = min(140, h or (2.8 if pol.area < 25 else 5.8 if pol.area < 105 else 8.9 if pol.area < 240 else 13.0))
        toca = arv.query(pol, predicate='intersects')
        if len(toca):
            pol = pol.difference(shapely.union_all([ruas[q] for q in toca]))
        inteiro, corta = pol.area, []
        for q in arv_vaos.query(pol, predicate='intersects') if inteiro else ():
            p = np.array(vaos[q]['p'])
            s = vaos[q]['linha'].project(pol.intersection(faixas[q]).representative_point())
            piso = np.interp(s, np.r_[0, np.hypot(*np.diff(p, axis=0).T).cumsum()], vaos[q]['yy'])
            if float(np.median(R.em(*shapely.get_coordinates(pol).T))) + max(2.6, alt) > piso - .3:
                corta.append(faixas[q])
        if corta:
            pol = pol.difference(shapely.union_all(corta))
            if pol.area < .5 * inteiro:
                continue
        for parte in shapely.get_parts(pol):
            if parte.geom_type != 'Polygon' or parte.area < 9:
                continue
            parte = parte.simplify(.35)
            if parte.geom_type != 'Polygon' or parte.is_empty or parte.area < 9 or not parte.is_valid:
                continue
            parte = shapely.orient_polygons(parte)
            c = parte.representative_point()
            solo = R.em(*np.array(parte.exterior.coords).T)
            saida.setdefault((math.floor(c.x / LADO), math.floor(c.y / LADO)), []).append(
                (parte, float(solo.min()) - .4, float(np.median(solo)) + max(2.6, alt), bool(h),
                 bool(math.hypot(c.x + 119, c.y - 3) < 1000 or len(movimento.query(parte, predicate='intersects')))))
    return saida, pols, perto


def arvores(b, alto, pols, perto, mata, foto, osm):
    """Um topo de copa por célula de 14 m onde o levantamento e a foto indicam vegetação; na mata, um a cada três."""
    x0, z0, n = b[0] * BLOCO, b[1] * BLOCO, BLOCO // 2
    aff = rasterio.Affine(2, 0, x0, 0, 2, z0)
    ocupa = [(q, 1) for q in shapely.buffer(pols, 2.6)] if pols else []
    ocupa += [(v['linha'].buffer(v['w'] / 2 + 1.3), 1) for v in perto]
    livre = rasterize(ocupa, out_shape=(n, n), transform=aff, all_touched=True, dtype='uint8') == 0 if ocupa else np.ones((n, n), bool)
    floresta = rasterize([(q, 1) for q in mata], out_shape=(n, n), transform=aff, dtype='uint8') if mata else np.zeros((n, n), np.uint8)
    h = np.where(livre & (alto >= 3) & (alto <= 33), alto, 0)
    c = 7
    m = n // c * c
    cel = h[:m, :m].reshape(m // c, c, m // c, c).transpose(0, 2, 1, 3).reshape(m // c, m // c, c * c)
    qual = cel.argmax(2)
    jy, jx = np.nonzero(cel.max(2) >= 3)
    lin, col = jy * c + qual[jy, jx] // c, jx * c + qual[jy, jx] % c
    rgb = np.asarray(foto.resize((n, n), Image.Resampling.BILINEAR), np.float32)[lin, col]
    verde = (rgb[:, 1] >= rgb[:, 0] + 2) & (rgb[:, 1] >= rgb[:, 2] + 4) & (rgb[:, 1] > 20)
    fl = floresta[lin, col] > 0
    fica = (verde | fl) & (~fl | ((jx + 2 * jy) % 3 == 0))
    lista = [(x0 + (i + .5) * 2, z0 + (j + .5) * 2, float(h[j, i])) for j, i in zip(lin[fica], col[fica])]
    lista += [(x, z, a or 6.5) for x, z, a in osm]
    # perto de prédio a copa é de rua: mais baixa e sem entrar na parede
    casas = shapely.STRtree(pols)
    longe = np.full(len(lista), 99.)
    if pols and lista:
        q, d = casas.query_nearest(shapely.points([v[:2] for v in lista]), max_distance=30, all_matches=False, return_distance=True)
        longe[q[0]] = d
    saida, usado = {}, set()
    for (x, z, a), d in zip(lista, longe):
        if (k := (round(x / 6), round(z / 6))) in usado or d < 1:
            continue
        usado.add(k)
        a = min(26 if d > 30 else 13, a)
        saida.setdefault((math.floor(x / LADO), math.floor(z / LADO)), []).append((x, z, a, min(6.5, d + .6, max(1.6, a * .34))))
    return saida


def tipo_de_chao(b, pols, perto, d, alto, foto):
    """Grade de 2 m: 0 terra, 1 areia, 2 gramado, 3 piso de lote, praça ou calçadão, 4 pedra, 5 mato, 6 sob a rua, 7 estacionamento."""
    n, x0, z0 = BLOCO // CLASSE, b[0] * BLOCO, b[1] * BLOCO
    aff = rasterio.Affine(CLASSE, 0, x0, 0, CLASSE, z0)
    pinta = lambda gs, **k: rasterize([(g, 1) for g in gs], out_shape=(n, n), transform=aff, dtype='uint8', **k).astype(bool) if gs else np.zeros((n, n), bool)
    filtra = lambda m, *fs: np.asarray(reduce(lambda i, f: i.filter(f), fs, Image.fromarray(m.astype(np.uint8) * 255))) > 127
    rgb = np.asarray(foto.resize((n, n), Image.Resampling.BILINEAR).filter(ImageFilter.BoxBlur(1)), np.float32)
    r, g, a = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # na foto, mata em sombra sai escura e sem verde: ali valem o levantamento (copa alta fora de lote) e a mata do mapa
    copa = filtra(alto[:n, :n] > 2.4, ImageFilter.MaxFilter(5), ImageFilter.MinFilter(3)) & (rgb.max(2) < 105) & ~pinta(list(shapely.buffer(pols, 9)))
    verde = (g > r + 1) & (g > a + 4) | copa | pinta(d['mata']) & ~pinta(d['pedra']) & (rgb.max(2) < 120)
    ruas = pinta([v['linha'].buffer(v['w'] / 2 + (CALCADA if v['tipo'] < 3 else 0)) for v in perto if (v['tipo'] <= 3 or v['piso'] >= 4) and not v['ponte']], all_touched=True)
    feito = pinta(pols, all_touched=True) | ruas
    cheio = np.pad(feito, 8, mode='edge')
    vao = filtra(cheio, ImageFilter.MaxFilter(9), ImageFilter.MinFilter(9))[8:-8, 8:-8]
    lote = pinta(list(shapely.buffer(pols, 3.5)))
    c = np.zeros((n, n), np.uint8)
    c[verde] = 5
    c[verde & (vao | filtra(lote, ImageFilter.MaxFilter(9)))] = 2
    c[pinta(d['gramado'])] = 2
    c[pinta(d['pedra']) & ~verde] = 4
    c[(vao | lote) & ~verde] = 3
    c[pinta(d['areia']) & ~(verde & (g > r + 6))] = 1
    c[pinta([q.buffer(1) for q in d['vaga']]) & ~pinta(pols)] = 7
    c[ruas & (c != 3) & (c != 7)] = 6      # sob a rua: verde na borda, sem capim em pé
    return c


def vagas(d):
    """Linhas das vagas dos estacionamentos: fileiras de 5 m com corredor de 6 m, riscos a cada 2,5 m. Por ladrilho [x0, z0, x1, z1]."""
    saida = {}
    for pol in d['vaga']:
        if not 120 < pol.area < 40000:
            continue
        c = np.array(pol.minimum_rotated_rectangle.exterior.coords)[:4]
        a, b = c[1] - c[0], c[2] - c[1]
        if np.hypot(*a) < np.hypot(*b):
            c, a, b = np.roll(c, -1, 0), b, -a
        la, lb = np.hypot(*a), np.hypot(*b)
        u, v = a / la, b / lb
        riscos, y = [], .3
        while y + 4 < lb:
            for x in np.arange(.4, la, 2.5):
                p = c[0] + u * x + v * y
                riscos.append([p, p + v * min(4.8, lb - y - .2)])
            y += 10.8 if len(riscos) and (round((y - .3) / 5.4) % 3 == 0) else 5.4
        if not riscos:
            continue
        dentro = pol.buffer(-.25)
        for q in shapely.linestrings(np.array(riscos))[shapely.contains(dentro, shapely.linestrings(np.array(riscos)))]:
            p = shapely.get_coordinates(q)
            saida.setdefault((math.floor(p[0][0] / LADO), math.floor(p[0][1] / LADO)), []).append(p.ravel())
    return saida


def muros(casas, perto):
    """Muro de frente das casas: linha atrás da calçada, um trecho por casa. Devolve por ladrilho [x0, z0, x1, z1, semente]."""
    baixas = [(p, b, t) for q in casas.values() for p, b, t, _, comercial in q if not comercial and 35 < p.area < 450 and t - b < 9.6]
    if not baixas:
        return {}
    alvo = shapely.STRtree([p for p, *_ in baixas])
    todas = shapely.STRtree([p for q in casas.values() for p, *_ in q])
    vias = [v for v in perto if v['tipo'] <= 3 and not v['ponte']]
    pistas = shapely.STRtree([v['linha'].buffer(v['w'] / 2 + (CALCADA if v['tipo'] < 3 else .2)) for v in [*vias, *(v for v in perto if v['piso'] >= 4)]])
    saida = {}
    for via in vias:
        if via['tipo'] not in (1, 2) or via['linha'].length < 12:
            continue
        for lado in (1, -1):
            linha = via['linha'].offset_curve(lado * (via['w'] / 2 + CALCADA + .2))
            if linha.is_empty or linha.length < 8:
                continue
            for parte in shapely.get_parts(linha):
                s = np.arange(.5, parte.length, 1.)
                if len(s) < 5:
                    continue
                pts = shapely.line_interpolate_point(parte, s)
                dono = np.full(len(s), -1)
                q = alvo.query_nearest(pts, max_distance=13, all_matches=False)
                dono[q[0]] = q[1]
                dono[pistas.query(pts, predicate='dwithin', distance=.12)[0]] = -1     # esquinas e entradas
                dono[todas.query(pts, predicate='dwithin', distance=.7)[0]] = -1       # casa em cima do alinhamento
                xy = shapely.get_coordinates(pts)
                ini = 0
                for k in range(1, len(s) + 1):
                    if k < len(s) and dono[k] == dono[ini] and k - ini < 26:
                        continue
                    a, e, d = xy[ini], xy[k - 1], dono[ini]
                    if d >= 0 and k - ini >= 5:
                        u = (e - a) / max(np.hypot(*(e - a)), .1) * .5
                        a, e, m = a - u, e + u, (a + e) / 2
                        reto = np.abs(np.cross(xy[ini:k] - a, u * 2)).max() < .35
                        c = baixas[d][0].centroid
                        # Jurerê Internacional não tem muro de frente: é gramado aberto
                        if reto and math.hypot(m[0] - 4900, m[1] + 17300) > 1250:
                            saida.setdefault((math.floor(m[0] / LADO), math.floor(m[1] / LADO)), []).append((*a, *e, int(abs(c.x * 7.3 + c.y * 13.7)) % 30000))
                    ini = k
    return saida


def ler_foto(b):
    """Foto da Prefeitura; onde ela não cobre (preto), a estadual."""
    sc = Image.open(FONTE / f'foto/{b[0]}_{b[1]}_sc.jpg').convert('RGB') if (FONTE / f'foto/{b[0]}_{b[1]}_sc.jpg').exists() else None
    p = FONTE / f'foto/{b[0]}_{b[1]}.jpg'
    if not p.exists():
        return sc.resize((1280, 1280)) if sc else Image.new('RGB', (1280, 1280), (118, 124, 104))
    img = Image.open(p).convert('RGB')
    if sc:
        cor = np.asarray(img)
        vazio = (cor.max(2) <= 12) | (cor.min(2) >= 253)           # fora da cobertura vem preto ou branco
        if vazio.mean() > .002:
            img.paste(sc.resize(img.size, Image.Resampling.BICUBIC), (0, 0), Image.fromarray((vazio * 255).astype('uint8')))
    return img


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


def ladrilho(chave, R, ruas, casas, arvores, foto, chao, muro, risco, pista):
    i, j = chave
    ox, oz = i * LADO, j * LADO
    a, b = round((ox - R.x0) / PASSO), round((oz - R.z0) / PASSO)
    h = R.h[b:b + N, a:a + N]
    q = lambda v, u: np.rint(np.asarray(v) / u).astype(np.int32)
    partes = {'h': q(h, UNID).astype(np.int16)}
    # ruas: [n, tipo, faixas, mão, ponte, largura dm] por trecho + seções
    vi, vs, vy, vf = [], [], [], []
    for via, sec, y, s, bits in ruas:
        vi.append([len(sec), via['tipo'], via['faixas'], via['mao'] & 3 | via['piso'] << 4, int(via['ponte']), round(via['w'] * 10), round(s[0]) % 60000])
        vs.append(np.c_[q(sec[:, 0] - ox, .05), q(sec[:, 1] - oz, .05), q(sec[:, 2:], 1 / 30000)].astype(np.int16))
        vy.append(q(y, UNID).astype(np.int16))
        vf.append(bits)
    if vi:
        partes |= {'vi': np.array(vi, np.uint16), 'vs': np.vstack(vs), 'vy': np.vstack(vy), 'vf': np.concatenate(vf).tobytes()}
    # prédios: anéis em 5 cm, telhado triangulado, caixas de colisão
    bi, bp, bt, bc = [], [], [], []
    for pol, base, topo, _, comercial in casas:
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
        # o retângulo único só serve se não avançar sobre rua nem calçada (prédio que acompanha curva vira barreira invisível)
        if cheio > .72 and not len(pista[0].query(obb, predicate='intersects')):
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
                if len(pista[1].query(LineString([p0, p1]).buffer(.3), predicate='intersects')):
                    continue        # garagem ou passagem: a rua atravessa o prédio
                bc.append([*q([m[0] - ox, m[1] - oz], .05), *q([comp / 2, .3], .05), *q((p1 - p0) / comp, 1 / 30000), 0])
                n_caixas += 1
        semente = int(abs(todos[0][0] * 7.3 + todos[0][1] * 13.7)) % 65536
        bi.append([len(aneis) | comercial << 8, len(tris), n_caixas, semente, *(q([base, topo], UNID) & 0xffff)])
        bi += [[len(p), 0, 0, 0, 0, 0] for p in pts]
        bp.append(q(todos - [ox, oz], .05).astype(np.int16))
        bt += tris
    if bi:
        partes |= {'bi': np.array(bi, np.uint16), 'bp': np.vstack(bp), 'bt': np.array(bt, np.uint16), 'bc': np.array(bc, np.int16)}
    if arvores:
        t = np.array(arvores)
        partes['a'] = np.c_[q(t[:, 0] - ox, .05), q(t[:, 1] - oz, .05), q(R.em(t[:, 0], t[:, 1]), UNID), q(t[:, 2], .1), q(t[:, 3], .1)].astype(np.int16)
    if muro:
        t = np.array(muro)
        partes['m'] = np.c_[q(t[:, :4] - [ox, oz, ox, oz], .05), t[:, 4]].astype(np.int16)
    if risco:
        partes['e'] = q(np.array(risco) - [ox, oz, ox, oz], .05).astype(np.int16)
    if chao.any():
        partes['k'] = chao.tobytes()
    if foto:
        partes['f'] = foto
    return empacotar(partes, {'i': i, 'j': j, 'b': len(casas)})


def qualidade(chave, arv_ruas, ruas, casas, nomes):
    """Números do relatório: extensão sem nome, prédios sem altura medida e prédios longe de rua."""
    km = sem = 0.
    for via, sec, _, s, _ in ruas:
        if via['tipo'] <= 2:
            km += s[-1] - s[0]
            sem += 0 if nomes[via['nome']] else s[-1] - s[0]
    longe = 0
    if casas:
        longe = len(casas) - len(np.unique(arv_ruas.query([c[0] for c in casas], predicate='dwithin', distance=60)[0]))
    return [*chave, round(km), round(sem), len(casas), sum(not c[3] for c in casas), longe]


CTX = {}


def preparar_processo():
    CTX.update(pickle.loads((PROC / 'ctx.pkl').read_bytes()))
    CTX['R'].h, CTX['R'].solo = np.load(PROC / 'h.npy', mmap_mode='r'), np.load(PROC / 'solo.npy', mmap_mode='r')


def bloco(b, destino=NOVOS):
    """Prédios, árvores, foto e empacotamento dos 25 ladrilhos de um bloco."""
    R, k5 = CTX['R'], BLOCO // LADO
    d = pickle.loads((PROC / f'{b[0]}_{b[1]}.pkl').read_bytes())
    alto, foto = copas_e_telhados(b, R.em), ler_foto(b)
    casas, pols, perto = predios(b, d['osm'], d['terra'], CTX['vias'], R, alto)
    arv = arvores(b, alto, pols, perto, d['mata'], foto, d['arvores'])
    chao, muro, m = tipo_de_chao(b, pols, perto, d, alto, foto), muros(casas, perto), LADO // CLASSE
    risco = vagas(d)
    arv_ruas = shapely.STRtree([v['linha'] for v in perto if v['tipo'] <= 3])
    chaos = [v for v in perto if v['tipo'] <= 3 and not v['ponte']]
    pista = [shapely.STRtree([v['linha'].buffer(v['w'] / 2 + e, cap_style='flat') for v in chaos]) for e in (1.0, -.7)]
    lista, relato, gz = [], [], 0
    for j in range(b[1] * k5, (b[1] + 1) * k5):
        for i in range(b[0] * k5, (b[0] + 1) * k5):
            ch = (i, j)
            a, c = (i * LADO - R.x0) // PASSO, (j * LADO - R.z0) // PASSO
            if a < 0 or c < 0 or a + N > R.nx or c + N > R.nz:
                continue
            ruas = d['ruas'].get(ch, [])
            if not (ruas or casas.get(ch) or R.solo[c:c + N, a:a + N].any()):
                continue  # só mar: não precisa de ladrilho
            lado = 512 if casas.get(ch) or any(v['tipo'] <= 3 for v, *_ in ruas) else 256
            e = foto.width / BLOCO
            px, pz = (i * LADO - b[0] * BLOCO) * e, (j * LADO - b[1] * BLOCO) * e
            buf = io.BytesIO()
            foto.resize((lado, lado), Image.Resampling.LANCZOS, box=(px, pz, px + LADO * e, pz + LADO * e)).save(buf, 'JPEG', quality=70, optimize=True)
            z = gzip.compress(ladrilho(ch, R, ruas, casas.get(ch, []), arv.get(ch, []), buf.getvalue(),
                                       chao[(j - b[1] * k5) * m:, (i - b[0] * k5) * m:][:m, :m], muro.get(ch), risco.get(ch), pista), 9, mtime=0)
            (destino / f'{i}_{j}.js').write_text(f'MTAIlha.chegou("{i}_{j}","{base64.b64encode(z).decode()}");\n', encoding='ascii')
            lista.append([i, j])
            relato.append(qualidade(ch, arv_ruas, ruas, casas.get(ch, []), CTX['nomes']))
            gz += len(z)
    return lista, relato, gz, sum(map(len, arv.values()))


def relatorio(relato, extras):
    linhas = ['# Qualidade dos dados da ilha real', '', 'Gerado por `gerar_ladrilhos.py`. Ruas contam só as de carro (principal, coletora e de bairro).', '',
              '| Ladrilhos | Ruas | Sem nome | Prédios | Altura estimada | A mais de 60 m de uma rua |', '|---|---|---|---|---|---|']
    pct = lambda a, b: f'{100 * a / b:.0f}%' if b else '–'
    km, sem, casas, est, longe = np.array(relato)[:, 2:].sum(0)
    linhas.append(f'| {len(relato)} | {km / 1000:.0f} km | {sem / 1000:.1f} km ({pct(sem, km)}) | {casas} | {est} ({pct(est, casas)}) | {longe} ({pct(longe, casas)}) |')
    linhas += ['', *extras]
    for titulo, coluna, base, minimo in (('Ladrilhos com mais rua sem nome (m)', 3, 2, 150), ('Ladrilhos com mais prédios longe de rua (falta rua no OSM ou acesso particular)', 6, 4, 5)):
        pior = sorted((r for r in relato if r[coluna] >= minimo), key=lambda r: -r[coluna])[:15]
        linhas += ['', f'## {titulo}', '', '| Ladrilho | Valor | De um total de |', '|---|---|---|', *(f'| {r[0]}_{r[1]} | {r[coluna]} | {r[base]} |' for r in pior)]
    (Path(__file__).parent / 'RELATORIO_DADOS.md').write_text('\n'.join(linhas) + '\n', encoding='utf-8')
    print('\n'.join(linhas[4:7]))


def lugares():
    """Nomes para a tela: bairros (nós antes de áreas) e pontos conhecidos."""
    saida, vistos = [], {}
    for e in sorted(ler_osm('pontos'), key=lambda e: e['type'] != 'node'):
        g = [e] if 'lon' in e else e.get('geometry') or [q for m in e.get('members', []) for q in m.get('geometry') or []]
        if not any(g):
            continue
        x, z = xz(g).mean(0)
        nome, bairro = e['tags']['name'], {'suburb': 2, 'village': 2}.get(e['tags'].get('place'), int('place' in e['tags']))
        if any(math.hypot(x - a, z - c) < 2500 for a, c in vistos.get(nome, [])):
            continue
        vistos.setdefault(nome, []).append((x, z))
        saida.append([nome, round(float(x), 1), round(float(z), 1), bairro])
    return saida


def main():
    terra, blocos = fontes.blocos()
    dominio = shapely.union_all([terra.buffer(150), box(*CENTRO)])
    areas = {'agua': [], 'mata': [], 'areia': [], 'gramado': [], 'pedra': [], 'praia': []}
    areas['vaga'] = [('', g) for g in estacionamentos()]
    for e in ler_osm('areas'):
        q = e['tags']
        tipo = 'agua' if q.get('natural') == 'water' or q.get('landuse') in ('reservoir', 'basin') else 'mata' if q.get('natural') in ('wood', 'scrub') or q.get('landuse') == 'forest' \
            else 'areia' if q.get('natural') in ('beach', 'sand', 'dune') else 'pedra' if q.get('natural') == 'bare_rock' \
            else 'gramado' if q.get('leisure') in ('pitch', 'park', 'garden') or q.get('landuse') in ('grass', 'meadow', 'recreation_ground') or q.get('natural') == 'grassland' else None
        if q.get('natural') == 'beach':
            areas['praia'] += [(q.get('name', ''), g if g.is_valid else g.buffer(0)) for g in poligonos(e)]
        if tipo:
            areas[tipo] += [(q.get('name', ''), g if g.is_valid else g.buffer(0)) for g in poligonos(e)]
    vias, nomes = ler_vias(dominio)
    areia = shapely.union_all([g for _, g in areas['areia']])
    shapely.prepare(areia)
    for v in vias:
        if v['tipo'] >= 3 and v['piso'] == 0 and not v['ponte'] and areia.intersects(q := LineString(v['p'])) and q.intersection(areia).length > .5 * q.length:
            v['piso'] = 2
    # Beira-Mar Norte: calçadão largo e ciclovia junto da baía
    orla, baia = box(-1250, -2900, 1700, -600), terra.boundary
    segs = shapely.STRtree(shapely.get_parts(shapely.segmentize(baia, 200)))
    for v in vias:
        if v['tipo'] == 4 and v['piso'] != 5 and orla.intersects(q := LineString(v['p'])) and baia.distance(q) < 55:
            v['w'] = 3.0 if v['piso'] == 3 else 5.0
            if v['piso'] != 3:
                v['piso'] = 4
                virar_para_o_mar(v, segs)
    pols = [g for e in ler_osm('edificios') for g in poligonos(e)]
    with ProcessPoolExecutor(4) as grupo:
        for q in grupo.map(cadastro_lista, blocos, chunksize=8):
            pols += shapely.from_wkb(q).tolist()
    pols = [g for g in pols if g.area > 20]
    log(f'{len(pols)} contornos para medir as ruas')
    alargar(vias, pols)
    vias, palmas = orlas(terra, areas['praia'], vias, pols)
    del pols
    R = relevo(terra, blocos, areas)
    nivelar_ruas(R, vias)
    log('terreno nivelado sob as ruas')
    _, baixos = viadutos(R, vias)
    log('  ainda baixos: ' + '; '.join(f'{h} m {nomes[n]} {x, z}' for h, n, x, z in baixos))
    abrir_vaos(R, vias, perfil_pontes(R, vias))
    ypontes, _ = costurar_cabeceiras(R, vias)
    nos, trechos = grafo(R, vias, nomes, ypontes)
    comp = [math.dist(nos[a][:2], nos[b][:2]) for a, b, *_ in trechos]
    log(f'grafo: {len(nos)} nós, {len(trechos)} trechos, {sum(comp) / 1000:.0f} km, menor {min(comp):.0f} m; pontes y até {max(ypontes.values()):.1f}')
    ruas = secoes_de_rua(R, vias, ypontes)
    log('seções e cruzamentos')

    # cada bloco recebe só o que é dele
    shutil.rmtree(PROC, ignore_errors=True)
    PROC.mkdir()
    np.save(PROC / 'h.npy', R.h)
    np.save(PROC / 'solo.npy', R.solo)
    h = R.h
    R.h = R.solo = None
    for v in vias:
        v['linha'] = LineString(v['p'])
        if v['ponte'] and not v.get('tunel'):
            v['yy'] = [ypontes[tuple(q)] for q in v['p']]
    (PROC / 'ctx.pkl').write_bytes(pickle.dumps({'R': R, 'vias': vias, 'nomes': nomes}))
    R.h = h
    por = {b: {'osm': [], 'arvores': [], 'ruas': {}, 'mata': [], 'terra': None} for b in blocos}
    usados = {m['ref'] for e in ler_osm('edificios') if e['type'] == 'relation' for m in e.get('members', []) if m['type'] == 'way'}
    for e in ler_osm('edificios'):
        if e['type'] == 'way' and e['id'] in usados:
            continue
        altura = piloto.number(e['tags'].get('height')) or 3.05 * piloto.number(e['tags'].get('building:levels'))
        for g in poligonos(e):
            c = g.representative_point() if g.area else None
            if c and (b := (math.floor(c.x / BLOCO), math.floor(c.y / BLOCO))) in por:
                por[b]['osm'].append((g, altura))
    for e in ler_osm('mobiliario'):
        if e['tags'].get('natural') == 'tree':
            x, z = xz([e])[0]
            if (b := (math.floor(x / BLOCO), math.floor(z / BLOCO))) in por:
                por[b]['arvores'].append((x, z, piloto.number(e['tags'].get('height'))))
    for x, z, a in palmas:
        if (b := (math.floor(x / BLOCO), math.floor(z / BLOCO))) in por:
            por[b]['arvores'].append((x, z, a))
    for ch, q in ruas.items():
        if (b := (ch[0] * LADO // BLOCO, ch[1] * LADO // BLOCO)) in por:
            por[b]['ruas'][ch] = q
    indice = {k: shapely.STRtree([g for _, g in areas[k]]) for k in ('mata', 'areia', 'gramado', 'pedra', 'vaga')}
    for b, q in por.items():
        quadro = box(b[0] * BLOCO, b[1] * BLOCO, (b[0] + 1) * BLOCO, (b[1] + 1) * BLOCO)
        q['terra'] = terra.intersection(quadro.buffer(50))
        for tipo, arvore in indice.items():
            q[tipo] = [g for k in arvore.query(quadro) if (g := areas[tipo][k][1].intersection(quadro)).area > 0]
        (PROC / f'{b[0]}_{b[1]}.pkl').write_bytes(pickle.dumps(q))
    log('blocos preparados')

    # grava ao lado e só troca no fim: o jogo aberto nunca fica sem chão
    shutil.rmtree(NOVOS, ignore_errors=True)
    NOVOS.mkdir(parents=True)
    lista, relato, gz, n_arv = [], [], 0, 0
    pesados = sorted(blocos, key=lambda b: -len(por[b]['osm']) - 20 * len(por[b]['ruas']))
    with ProcessPoolExecutor(4, initializer=preparar_processo) as grupo:
        for k, (a, r, g, n) in enumerate(grupo.map(bloco, pesados)):
            lista, relato, gz, n_arv = lista + a, relato + r, gz + g, n_arv + n
            if (k + 1) % 30 == 0:
                log(f'{k + 1}/{len(blocos)} blocos')

    (OUT / 't').mkdir(parents=True, exist_ok=True)
    for novo in NOVOS.glob('*.js'):
        shutil.copyfile(novo, OUT / 't' / novo.name)
    for velho in (OUT / 't').glob('*.js'):
        if not (NOVOS / velho.name).exists():
            velho.unlink()
    log('ladrilhos trocados')
    pontos = lugares()
    destinos = achar_destinos(pontos)
    k = GERAL // PASSO
    grosso = R.h[::k, ::k]
    sj = np.rint(shapely.get_coordinates(fontes.sao_jose().simplify(40))).astype(int).ravel().tolist()
    geral = {'versao': 3, 'saoJose': sj, 'lado': LADO, 'passo': PASSO, 'unid': UNID, 'ladrilhos': sorted(lista), 'nomes': nomes, 'nos': nos, 'trechos': trechos, 'marcos': pontos,
             'regioes': [{'nome': 'Florianópolis', 'x0': R.x0, 'z0': R.z0, 'x1': R.x0 + (grosso.shape[1] - 1) * GERAL, 'z1': R.z0 + (grosso.shape[0] - 1) * GERAL, 'destinos': destinos,
                          'grosso': [grosso.shape[1], grosso.shape[0], GERAL, np.rint(grosso * 5).astype(int).ravel().tolist()]}]}
    txt = json.dumps(geral, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'grafo.js').write_text('/* © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis, SIGSC. */\n'
                                  f'window.MTAIlhaDados={txt};\n', encoding='utf-8')
    resumo = f'{len(lista)} ladrilhos, {gz / 1e6:.0f} MB gzip, {sum(comp) / 1000:.0f} km no grafo, {n_arv} árvores, grafo {len(gzip.compress(txt.encode())) / 1e3:.0f} KB com gzip'
    log(resumo)
    relatorio(sorted(relato), [resumo + '.'])


if __name__ == '__main__':
    if sys.argv[1:] == ['grafo']:
        refazer_grafo()
    elif sys.argv[1:] == ['blocos']:
        refazer_blocos()
    elif sys.argv[1:2] == ['costura']:              # mais os blocos pedidos: costura -4_0
        refazer_blocos(True, [tuple(map(int, q.split('_'))) for q in sys.argv[2:]])
    elif len(sys.argv) > 1:
        preparar_processo()
        for nome in sys.argv[1:]:
            log(nome, len(bloco(tuple(map(int, nome.split('_'))), OUT / 't')[0]), 'ladrilhos')
    else:
        main()
