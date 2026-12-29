"""Gera os ladrilhos do Vale dos Sinos em tamanho real (vale_dos_sinos_gta.html): Novo Hamburgo, São Leopoldo, Campo Bom, Estância Velha e Ivoti.

Uso: python scripts/novohamburgo/fontes_nh.py       (uma vez: ~/mgta-fontes/nh)
     python scripts/novohamburgo/gerar_cidade.py    (regrava a região: Vale ou, com REGIAO=mar no ambiente, Tramandaí e Imbé)
     A ordem é Vale e depois o mar, que continua a BR-116 de onde o Vale a deixa. Cada execução refaz grafo.js com as regiões prontas.
     python scripts/novohamburgo/gerar_cidade.py 0_-1 0_0   (só estes blocos, sobre o último preparo)

Escreve em assets/novohamburgo/dados/: grafo.js (ruas, destinos, lugares, altura geral) e t/<i>_<j>.js (ladrilhos de 500 m).
Nasceu de scripts/manezinho/ilha/gerar_ladrilhos.py (Floripa): mesmo formato, outras fontes. O que é daqui:
relevo Copernicus sem o volume dos prédios, viadutos com vão livre e aterro, arroios escavados, contornos da Microsoft
onde falta o OpenStreetMap, altura do Open Buildings 2.5D e cor do chão do Sentinel-2.
Referencial: x = E - E0, z = N0 - N (UTM 22S), origem no Centro de Novo Hamburgo, junto ao Bourbon Shopping.
"""

import base64
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from functools import reduce
import gzip
import importlib.util
import io
import json
import math
import os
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
from shapely.geometry import LineString, Point, Polygon, box, shape as forma

import fontes_nh as fontes
from fontes_nh import BLOCO, DIVISA, E0, MAR, N0, ler_osm, xz

ROOT = Path(__file__).resolve().parents[2]
FONTE = fontes.RAIZ
PROC = FONTE / 'proc'
OUT = ROOT / 'assets/novohamburgo/dados'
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
DESTINOS = [('Centro · Praça do Imigrante', 417, -53), ('Bourbon Shopping', 25, -15), ('Av. Maurício Cardoso', 1221, 22), ('Catedral São Luiz', 153, -167), ('Hamburgo Velho', 2300, -1340), ('Parcão de Novo Hamburgo', 2352, -300),
            ('Feevale Campus II', 1500, -2300), ('Feevale Campus I', 2012, -816), ('Fenac', -300, 1700), ('Canudos', 'Canudos'), ('Rondônia', 'Rondônia'), ('Santo Afonso', 'Santo Afonso'),
            ('Boa Saúde', 'Boa Saúde'), ('Roselândia', 'Roselândia'), ('Santuário das Mães', -300, -3440), ('Estância Velha', -3806, -3867), ('Campo Bom · Largo Irmãos Vetter', 7323, -859), ('Campo Bom · Parcão', 7884, -1239), ('Campo Bom · Parque do CEI', 8140, -500), ('Ivoti · Centro', -2589, -10317), ('Ivoti · Ponte do Imperador', -2289, -11388), ('Ivoti · Núcleo Enxaimel', -2202, -11454), ('Scharlau', 'Scharlau'),
            ('São Leopoldo · Centro', -1288, 8217), ('São Leopoldo · Rua Grande', -1130, 8700), ('Unisinos', -1900, 11950), ('Santuário Padre Reus', -993, 10813), ('Feitoria', 'Feitoria'),
            ('Sapucaia do Sul · Centro', -1430, 15440), ('Sapucaia do Sul · Zoológico', -3853, 12399), ('Esteio · Centro', -3880, 18190), ('Esteio · Parque Assis Brasil', -4640, 18560)]
CENTROS = [(250, -150, 950), (-1150, 8700, 800), (-3700, -3900, 500), (2200, -1250, 350), (7380, -850, 550), (-2600, -10350, 550), (4550, -10950, 450), (-1350, 15450, 450), (-3850, 18150, 500)]      # comércio no térreo
if MAR:
    DESTINOS = [('Tramandaí · Centro', 4210, 24350), ('Tramandaí · Beira-mar', 5000, 25130), ('Plataforma de Pesca', 4790, 26650), ('Imbé · Centro', 5020, 23330), ('Barra do Rio Tramandaí', 5420, 23520), ('Saída do túnel', -4431.7, 19945)]
    CENTROS = [(4200, 24400, 900), (4950, 23300, 500)]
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


# ---------------------------------------------------------------- só no litoral: mar, praia, serra e a estrada com o túnel
SERRA = (19060, 20150)             # faixa de morro entre as duas regiões (z), por onde passa o túnel
MEIA_VALA = 27                     # meia largura do corte da estrada no morro (m); o túnel é tampado por cima no jogo (vs-tunel.js)
TROCA_RS030 = (-3891, 23501)       # onde a estrada nova encontra a RS-030 de verdade


def oceano(areas):
    """Polígono do mar a partir da linha de costa do OSM, sem passar da serra."""
    quadro = box(fontes.LIMITES_MAR[0] - 200, DIVISA - 200, fontes.LIMITES_MAR[2] + 200, fontes.LIMITES_MAR[3] + 200)
    costa = [LineString(xz(e['geometry'])) for e in ler_osm('agua') if e['tags'].get('natural') == 'coastline' and len(e.get('geometry', [])) > 1]
    c = shapely.line_merge(shapely.union_all(costa))
    c = max(shapely.get_parts(c), key=lambda g: g.length)
    p = shapely.get_coordinates(c)
    p = p if p[0][1] < p[-1][1] else p[::-1]
    # segue reto além dos dados, para o norte e para o sul
    a, b = p[0] - (p[min(8, len(p) - 1)] - p[0]) * 400, p[-1] + (p[-1] - p[-9]) * 400
    partes = shapely.get_parts(shapely.ops.split(quadro, LineString(np.vstack([a, p, b]))))
    mar = max(partes, key=lambda g: g.centroid.x)
    mar = mar.difference(box(-1e5, 0, 1e5, SERRA[1] - 180))
    log(f'mar: {mar.area / 1e6:.1f} km², costa de {c.length / 1000:.1f} km')
    return mar


def ligacao():
    """Da ponta da BR-116, no fim do Vale, até a RS-030: [pontas das pistas do Vale], eixo da estrada nova."""
    with open(Path.home() / 'mgta-fontes/nh/proc/ctx.pkl', 'rb') as f:
        vale = Leitor(f).load()['vias']
    pontas = []
    for v in vale:
        if v['hw'] in ('motorway', 'trunk'):
            for k in (0, -1):
                if abs(v['p'][k][1] - DIVISA) < 1 and abs(v['p'][k][0] + 4450) < 250:
                    pontas.append((tuple(v['p'][k]), k, v['mao'], v['w']))
    m = np.mean([q[0] for q in pontas], 0)
    k = np.array([[m[0], DIVISA + 95], [m[0] + 5, DIVISA + 350], [m[0] + 10, DIVISA + 900], [m[0] + 60, DIVISA + 1500], [m[0] + 180, DIVISA + 2300], [m[0] + 340, DIVISA + 3200], [TROCA_RS030[0] - 60, DIVISA + 4050], TROCA_RS030], float)
    # curva suave: corta os cantos quatro vezes (Chaikin) e reparte a cada 20 m
    for _ in range(4):
        k = np.vstack([k[:1], np.stack([k[:-1] * .75 + k[1:] * .25, k[:-1] * .25 + k[1:] * .75], 1).reshape(-1, 2), k[-1:]])
    l = LineString(k)
    return pontas, np.round(shapely.get_coordinates(shapely.line_interpolate_point(l, np.linspace(0, l.length, int(l.length / 20)))), 1)


class Leitor(pickle.Unpickler):
    def find_class(self, modulo, nome):
        return globals()[nome] if modulo == '__main__' and nome in globals() else super().find_class(modulo, nome)


def estrada_nova(vias, nomes):
    """Tira a RS-030 a oeste do encontro e põe no lugar a estrada que vem do túnel."""
    pontas, eixo = ligacao()
    serra = box(-1e5, 0, 1e5, SERRA[1] + 40)
    corredor = LineString(eixo[:-3]).buffer(60)
    novas, soltas = [], []
    for v in vias:
        l = LineString(v['p'])
        if v['rotulo'] == 'Rodovia Manuel Luís Osório' or v['hw'].startswith('trunk'):
            l = l.difference(box(-1e5, 0, TROCA_RS030[0] + 12, 1e5))
            for q in shapely.get_parts(l):
                if q.geom_type == 'LineString' and q.length > 5:
                    p = np.round(shapely.get_coordinates(q), 1)
                    novas.append({**v, 'p': p})
                    for k in (0, -1):
                        if p[k][0] < TROCA_RS030[0] + 14:
                            soltas.append((tuple(p[k]), k, v['mao']))
            continue
        for q in shapely.get_parts(l.difference(serra).difference(corredor)):
            if q.geom_type == 'LineString' and q.length > 5:
                novas.append({**v, 'p': np.round(shapely.get_coordinates(q), 1)})
    nome = len(nomes)
    nomes.append('BR-290 · Freeway')
    molde = {'nome': nome, 'tipo': 0, 'publica': True, 'hw': 'trunk', 'rotulo': 'BR-290 · Freeway', 'servico': '', 'medida': True, 'piso': 0, 'ponte': False}
    novas.append({**molde, 'w': 14.6, 'faixas': 4, 'mao': 0, 'p': eixo})
    for lado, lista in ((0, pontas), (-1, soltas)):
        alvo = eixo[lado]
        for p, k, mao, *_ in lista:
            # mantém a mão da pista: no fim dela (k = -1 com mão +1) o carro sai para a ligação
            sai = (k == -1) == (mao >= 0)
            c = np.array([p, alvo]) if sai else np.array([alvo, p])
            novas.append({**molde, 'w': 7.4, 'faixas': 2, 'mao': 1 if mao else 0, 'p': np.round(c, 1)})
    log(f'estrada nova: {LineString(eixo).length / 1000:.1f} km; {len(pontas)} pistas no Vale e {len(soltas)} na RS-030; {len(vias)} -> {len(novas)} vias')
    return novas, eixo


def praia_e_serra(R, mar, eixo):
    """Praia rasa, fundo do mar suave, o morro na divisa e o corte da estrada. Devolve os dados do túnel para o jogo."""
    gx, gz = R.malha()
    aff = rasterio.Affine(PASSO, 0, R.x0 - PASSO / 2, 0, PASSO, R.z0 - PASSO / 2)
    agua = rasterize([(mar, 1)], out_shape=R.h.shape, transform=aff).astype(bool)
    # distância até a costa: exata a menos de 440 m, o resto é fundo plano ou terra firme
    longe = np.full(R.h.shape, 999., np.float32)
    jz, ix = np.nonzero(rasterize([(g, 1) for g in shapely.get_parts(mar.boundary.simplify(1).buffer(440))], out_shape=R.h.shape, transform=aff))
    trechos = shapely.STRtree([LineString(q) for g in shapely.get_parts(mar.boundary) for c in [shapely.get_coordinates(g)] for q in zip(c[:-1], c[1:]) if tuple(q[0]) != tuple(q[1])])
    quem, d = trechos.query_nearest(shapely.points(R.x0 + ix * PASSO, R.z0 + jz * PASSO), all_matches=False, return_distance=True)
    longe[jz[quem[0]], ix[quem[0]]] = d
    dentro = fora = longe
    R.h[agua] = -.25 - np.minimum(dentro[agua], 420) * .02
    f = ~agua & R.solo & (fora < 130)
    d = fora[f]
    t = smooth(45, 130, d)
    R.h[f] = np.minimum(.15 + d * .034, np.maximum(R.h[f], 1.7)) * (1 - t) + np.maximum(R.h[f], 2.2) * t
    R.solo &= ~agua
    R.minimo = np.where(~R.solo, -99, np.where(fora < 60, .05 + np.minimum(fora, 60) * .02, R.minimo)).astype(np.float32)
    # o morro (inspirado no Morro da Borússia, em Osório): emenda na altura do Vale e desce para a planície
    vale = np.load(Path.home() / 'mgta-fontes/nh/proc/h.npy', mmap_mode='r')[-1]
    borda = np.interp(gx[0], fontes.LIMITES_VALE_X0 + np.arange(len(vale)) * PASSO, vale)
    z = gz - DIVISA
    ruido = 15 * np.sin(gx * .0061 + 1.1) * np.cos((gz - 5000) * .0083) + 9 * np.sin(gx * .017 - (gz - 5000) * .011) + 5 * np.sin(gx * .041 + (gz - 5000) * .037)
    morro = (74 + 26 * np.sin(gx * .0021 + .6) + ruido) * smooth(20, 330, z) * (1 - smooth(560, 1080, z))
    base = borda[None, :] * (1 - smooth(0, 700, z)) + np.where(R.solo, R.h, .4) * smooth(0, 700, z)
    faixa = z < 1090
    R.h = np.where(faixa, np.maximum(base + np.maximum(morro, 0), .8), R.h).astype(np.float32)
    R.solo |= z < 910
    R.minimo[(z < 1090) & R.solo] = .35
    # corte da estrada: perfil reto de uma ponta à outra do morro
    linha = LineString(eixo)
    s = np.arange(0, linha.length, 10.)
    p = shapely.get_coordinates(shapely.line_interpolate_point(linha, s))
    natural = R.em(p[:, 0], p[:, 1])
    y0, fim = float(np.median(borda[np.abs(gx[0] - p[0, 0]) < 40])), 1180.
    y = np.where(s < fim, y0 + (3.2 - y0) * smooth(0, fim, s), np.maximum(natural, 2.4))
    g = np.exp(-np.arange(-12, 13) ** 2 / 32.)
    y = np.convolve(np.pad(y, 12, mode='edge'), g / g.sum(), 'valid')
    tg = np.gradient(p, axis=0)
    tg /= np.hypot(*tg.T)[:, None]
    lados = np.array([-46., -36., -27., -14., 0., 14., 27., 36., 46.])
    tampa = np.stack([R.em(p[:, 0] - tg[:, 1] * a, p[:, 1] + tg[:, 0] * a) for a in lados], 1)
    fundo = (tampa[:, 2:7].min(1) - y) > 12.5
    dentro_t = np.flatnonzero(fundo & (s < 1200))
    a, b = int(dentro_t[0]), int(dentro_t[-1])
    jz, ix = np.nonzero(rasterize([(LineString(p[:140]).buffer(MEIA_VALA + 30), 1)], out_shape=R.h.shape, transform=aff))
    pts = shapely.points(R.x0 + ix * PASSO, R.z0 + jz * PASSO)
    onde, dist = shapely.line_locate_point(linha, pts), shapely.distance(linha, pts)
    piso = np.interp(onde, s, y)
    # na boca o corte abre em rampa; dentro do túnel a parede é a prumo, escondida pela tampa
    fora_t = np.maximum(np.maximum(s[a] - onde, onde - s[b]), 0)
    rampa = np.where(fora_t > 6, .9, 6.)
    alvo = piso + np.maximum(dist - np.where(fora_t > 6, 15, MEIA_VALA - 5), 0) * rampa
    R.h[jz, ix] = np.minimum(R.h[jz, ix], np.maximum(alvo, piso))
    R.solo[jz[dist < 25], ix[dist < 25]] = True
    log(f'túnel de {s[b] - s[a]:.0f} m (z {p[a, 1]:.0f} a {p[b, 1]:.0f}), estrada de {y[a]:.0f} a {y[b]:.0f} m, morro até {tampa[a:b, 4].max():.0f} m')
    k = slice(a, b + 1)
    return {'eixo': np.round(np.c_[p[k], y[k]], 2).tolist(), 'lados': lados.tolist(), 'tampa': np.round(tampa[k], 1).tolist()}


def relevo(areas):
    """Copernicus a 30 m, sem o volume de prédios e copas (abertura de ~90 m), suavizado e levado à grade de 5 m."""
    R = Relevo(*fontes.limites())
    margem, malha = 600, 30
    w, h = ((R.nx - 1) * PASSO + 2 * margem) // malha + 1, ((R.nz - 1) * PASSO + 2 * margem) // malha + 1
    q = np.zeros((h, w), np.float32)
    ox, oz = R.x0 - margem, R.z0 - margem
    with rasterio.open(FONTE / 'relevo.tif') as src:
        reproject(rasterio.band(src, 1), q, dst_crs='EPSG:32722', dst_transform=from_origin(E0 + ox - malha / 2, N0 - oz + malha / 2, malha, malha), resampling=Resampling.bilinear)

    def janela(a, f):
        p = np.pad(a, 1, mode='edge')
        return f(np.stack([p[1 + b:h + 1 + b, 1 + c:w + 1 + c] for b in (-1, 0, 1) for c in (-1, 0, 1)]), axis=0)

    baixo = janela(janela(janela(janela(q, np.min), np.min), np.max), np.max)
    # morro de verdade não é ruído: onde o terreno é inclinado, fica mais perto do original
    q = baixo + np.clip((q - baixo) - 9, 0, None) * .8
    for _ in range(5):
        q = janela(q, np.mean)
    gx = (R.x0 + np.arange(R.nx) * PASSO - ox) / malha
    gz = (R.z0 + np.arange(R.nz) * PASSO - oz) / malha
    i, j = gx.astype(int), gz.astype(int)
    u, v = (gx - i).astype(np.float32), (gz - j).astype(np.float32)[:, None]
    linha = lambda k: q[k][:, i] * (1 - u) + q[k][:, i + 1] * u
    R.h = np.maximum(linha(j) * (1 - v) + linha(j + 1) * v, 1.6).astype(np.float32)
    log(f'relevo de {R.h.min():.1f} a {R.h.max():.1f} m')
    # o Rio dos Sinos e os braços dele ficam no nível zero, onde o jogo desenha água
    aff = rasterio.Affine(PASSO, 0, R.x0 - PASSO / 2, 0, PASSO, R.z0 - PASSO / 2)
    aguas = [g for nome, g in areas['agua'] if g.area > 1500 and (nome == 'Rio dos Sinos' or float(np.median(R.em(*np.array(g.exterior.coords).T))) < 5)]
    molhado = rasterize([(g, 1) for g in aguas], out_shape=R.h.shape, transform=aff).astype(bool) if aguas else np.zeros(R.h.shape, bool)
    R.solo = ~molhado
    jz, ix = np.nonzero(rasterize([(g.buffer(45), 1) for g in aguas], out_shape=R.h.shape, transform=aff).astype(bool))
    beira = shapely.STRtree([q for g in aguas for q in shapely.get_parts(shapely.segmentize(g.boundary, 200))])
    pts = shapely.points(R.x0 + ix * PASSO, R.z0 + jz * PASSO)
    quem, d = beira.query_nearest(pts, all_matches=False, return_distance=True)
    d = d[np.argsort(quem[0])]
    seco, alt = R.solo[jz, ix], R.h[jz, ix]
    t = smooth(3, 42, d)
    R.h[jz, ix] = np.where(seco, np.minimum(d * .3, alt) * (1 - t) + alt * t, -.3 - np.minimum(d, 30) * .13)
    R.minimo = np.where(R.solo, .35, -99).astype(np.float32)
    R.minimo[jz, ix] = np.where(seco, np.minimum(.35, d * .3), -99)
    log(f'{len(aguas)} corpos de água, {molhado.sum() * PASSO ** 2 / 1e6:.2f} km²')
    return R


VAO, RAMPA = 6.1, .058        # do asfalto de baixo ao de cima (m); inclinação do aterro


def aterros(R, vias):
    """Quanto cada vértice de rua sobe para a ponte passar por cima do que cruza. Devolve {vértice: metros}."""
    import heapq
    baixo = [v for v in vias if not v['ponte'] and v['tipo'] <= 3]
    arv = shapely.STRtree([LineString(v['p']) for v in baixo])
    pontes = [v for v in vias if v['ponte'] and v['tipo'] <= 3]
    pai = {}

    def raiz(a):
        while pai.setdefault(a, a) != a:
            pai[a] = pai[pai[a]]
            a = pai[a]
        return a

    for v in pontes:
        pts = [tuple(q) for q in v['p']]
        for a, b in zip(pts, pts[1:]):
            pai[raiz(a)] = raiz(b)
    nivel, passa = {}, 0
    for v in pontes:
        linha, pontas = LineString(v['p']), {tuple(v['p'][0]), tuple(v['p'][-1])}
        for k in arv.query(linha, predicate='intersects'):
            x = linha.intersection(arv.geometries[k])
            for c in shapely.get_coordinates(x):
                if any(math.dist(c, q) < 3 for q in pontas):
                    continue
                passa += 1
                r = raiz(tuple(v['p'][0]))
                nivel[r] = max(nivel.get(r, -1e9), float(R.em(*c)) + VAO)
    apoio = {tuple(q) for v in baixo for q in v['p']}
    sobe = {}
    for p in list(pai):
        n = nivel.get(raiz(p))
        if n is not None:
            falta = n - float(R.em(*p))
            if falta > .3:
                sobe[p] = min(9., falta)
    viz = {}
    for v in baixo:
        pts = [tuple(q) for q in v['p']]
        for a, b in zip(pts, pts[1:]):
            c = math.dist(a, b)
            viz.setdefault(a, []).append((b, c))
            viz.setdefault(b, []).append((a, c))
    fila = [(-h, p) for p, h in sobe.items() if p in apoio]
    heapq.heapify(fila)
    while fila:
        h, p = heapq.heappop(fila)
        if -h < sobe.get(p, 0) - 1e-9:
            continue
        for q, c in viz.get(p, []):
            n = -h - c * RAMPA
            if n > .05 and n > sobe.get(q, 0):
                sobe[q] = n
                heapq.heappush(fila, (-n, q))
    log(f'viadutos: {len(pontes)} trechos de ponte, {passa} cruzamentos por cima, {len(sobe)} vértices aterrados')
    return sobe


def subida(via, s, comp, sobe):
    """Aterro em cada posição s da via, com a rampa contada também dentro dos trechos longos."""
    y = np.zeros(len(s))
    for k, q in enumerate(map(tuple, via['p'])):
        if h := sobe.get(q):
            y = np.maximum(y, h - np.abs(s - comp[k]) * RAMPA)
    return y


# Ponte do Imperador (Ivoti): centro do vão, quanto a ponte cresce para cada lado e quanto o arroio desce a mais sob os arcos
IMPERADOR = (-2331.3, -11383.0, 14., 3.8)


def esticar_ponte(vias):
    """No OSM a Ponte do Imperador só cobre o arco central; os arcos de fora ficariam enterrados no aterro da rua."""
    cx, cz, falta, _ = IMPERADOR
    perto = lambda v: LineString(v['p']).distance(shapely.Point(cx, cz)) < 12
    ponte = next((v for v in vias if v['ponte'] and v['tipo'] <= 3 and perto(v)), None)
    if ponte is None:
        return log('Ponte do Imperador: trecho não encontrado')
    for ponta in (0, -1):
        fim = tuple(ponte['p'][ponta])
        for v in vias:
            if v['ponte'] or v['tipo'] > 3 or fim not in (tuple(v['p'][0]), tuple(v['p'][-1])):
                continue
            p = v['p'] if tuple(v['p'][0]) == fim else v['p'][::-1]
            comp = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
            if comp[-1] < falta + 5:
                continue
            corte = np.round([np.interp(falta, comp, p[:, 0]), np.interp(falta, comp, p[:, 1])], 1)
            tira, resto = np.vstack([p[(comp > 0) & (comp < falta - .3)], corte]), np.vstack([corte, p[comp > falta + .3]])
            v['p'] = resto if tuple(v['p'][0]) == fim else resto[::-1]
            ponte['p'] = np.vstack([tira[::-1], ponte['p']]) if ponta == 0 else np.vstack([ponte['p'], tira])
            break
    log(f"Ponte do Imperador com {LineString(ponte['p']).length:.0f} m")


def escavar_arroios(R, vias):
    """Abre a calha dos arroios (Luiz Rau, Pampa, Kruze…) no relevo; por baixo das ruas sem ponte ele segue em galeria.
    Devolve as linhas de água [nome, meia-largura, [x, z, y, ...]]."""
    ruas = shapely.STRtree([LineString(v['p']).buffer(v['w'] / 2 + (CALCADA if v['tipo'] < 3 else .3) + 1.2, cap_style='flat') for v in vias if v['tipo'] <= 3 and not v['ponte']])
    quadro, aguas = box(R.x0 + 20, R.z0 + 20, R.x0 + (R.nx - 1) * PASSO - 20, R.z0 + (R.nz - 1) * PASSO - 20), []
    for e in ler_osm('agua'):
        t = e['tags']
        if t.get('waterway') not in ('stream', 'river', 'canal') or t.get('name') == 'Rio dos Sinos' or t.get('tunnel', 'no') != 'no' or len(e.get('geometry', [])) < 2:
            continue
        nome = t.get('name', '')
        for linha in shapely.get_parts(LineString(xz(e['geometry'])).intersection(quadro)):
            if linha.geom_type != 'LineString' or linha.length < 12:
                continue
            meia, fundo = (5.0, 3.1) if 'Luiz Rau' in nome else (3.4, 2.3) if nome else (2.2, 1.3)
            pts = shapely.line_interpolate_point(linha, np.linspace(0, linha.length, max(2, int(linha.length / 4) + 1)))
            livre = np.ones(len(pts), bool)
            livre[ruas.query(pts, predicate='intersects')[0]] = False
            c = shapely.get_coordinates(pts)
            y = R.em(c[:, 0], c[:, 1])
            for _ in range(8):
                y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
            fundo = np.full(len(c), fundo)
            d = np.hypot(c[:, 0] - IMPERADOR[0], c[:, 1] - IMPERADOR[1])
            if nome == 'Arroio Feitoria' and d.min() < 30:
                # o leito desce sob a ponte e segue nesse nível até o vale alcançá-lo, 250 m de corredeira antes dela
                m, s = int(d.argmin()), np.arange(len(c)) * linha.length / (len(c) - 1)
                leito = np.where(s < s[m], y - IMPERADOR[3] * (1 - smooth(0, 250, s[m] - s)), np.minimum(y, y[m] - IMPERADOR[3]))
                fundo += np.clip(y - leito, 0, IMPERADOR[3] + 1)
            aguas.append((nome, meia, fundo, c, y, livre, fundo - fundo.min()))
    ruim = shapely.STRtree([LineString(v['p']) for v in vias if v['tipo'] <= 3 and not v['ponte']])
    meias = np.array([v['w'] / 2 + (CALCADA if v['tipo'] < 3 else .3) for v in vias if v['tipo'] <= 3 and not v['ponte']])
    antes, saida = R.h.copy(), []
    for nome, meia, fundo, c, y, livre, extra in aguas:
        for (x, z), h, l, fu, ex in zip(c, y, livre, fundo, extra):
            k = int((meia + 9 + ex * 2) / PASSO) + 1
            if not l:
                continue
            i, j = round((x - R.x0) / PASSO), round((z - R.z0) / PASSO)
            i0, i1, j0, j1 = max(0, i - k), min(R.nx, i + k + 1), max(0, j - k), min(R.nz, j + k + 1)
            gx, gz = np.meshgrid(R.x0 + np.arange(i0, i1) * PASSO - x, R.z0 + np.arange(j0, j1) * PASSO - z)
            r = np.sqrt(gx * gx + gz * gz)
            alvo = h - fu * (1 - smooth(meia * .8 + ex * .6, meia + 4.5 + ex * 2, r))
            q = R.h[j0:j1, i0:i1]
            np.minimum(q, np.where(r < meia + 4.5 + ex * 2, alvo, 1e9), out=q)
    # o aterro das ruas não é comido pela calha
    jz, ix = np.nonzero((antes - R.h) > .02)
    pts = shapely.points(R.x0 + ix * PASSO, R.z0 + jz * PASSO)
    a, b = ruim.query(pts, predicate='dwithin', distance=14)
    d = shapely.distance(pts[a], np.array(ruim.geometries)[b]) - meias[b]
    folga = np.full(len(pts), 99.)
    np.minimum.at(folga, a, d)
    f = smooth(.6, 3.4, folga)
    R.h[jz, ix] = antes[jz, ix] * (1 - f) + R.h[jz, ix] * f
    R.h = np.where(R.solo, np.maximum(R.h, .3), R.h)
    for nome, meia, fundo, c, y, livre, _ in aguas:
        ini = None
        for k in range(len(c) + 1):
            if k < len(c) and livre[k]:
                ini = k if ini is None else ini
            elif ini is not None:
                if k - ini >= 3:
                    a = max(0, ini - 1)
                    b = min(len(c), k + 1)
                    saida.append([nome, round(meia * .9, 1), [round(float(v), 1) for p, h, fu in zip(c[a:b:2], y[a:b:2], fundo[a:b:2]) for v in (*p, h - fu + .55)]])
                ini = None
    log(f'arroios: {len(saida)} trechos a céu aberto, {sum(len(q[2]) / 3 * 8 for q in saida) / 1000:.0f} km')
    return saida


def nivelar_ruas(R, vias, sobe):
    """Aplaina o terreno sob as ruas de carro: perfil suave ao longo, plano na largura."""
    soma = np.zeros_like(R.h)
    peso = np.zeros_like(R.h)
    forca = np.zeros_like(R.h)
    for via in vias:
        orla = via.get('nova') or via['piso'] == 5
        if via['ponte'] or via['tipo'] > 3 and not orla:
            continue
        linha = LineString(via['p'])
        n = max(2, int(linha.length / 4) + 1)
        pts = shapely.get_coordinates(shapely.line_interpolate_point(linha, np.linspace(0, linha.length, n)))
        y = R.em(pts[:, 0], pts[:, 1])
        for _ in range(14):
            y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
        comp = np.r_[0, np.cumsum(np.hypot(*np.diff(via['p'], axis=0).T))]
        y = y + subida(via, np.linspace(0, linha.length, n), comp, sobe)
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


# lotes planos conferidos em foto, onde o relevo de satélite deixa degraus falsos: cantos, cota (ou um ponto da calçada que dá a cota),
# quantos metros o plano avança além do lote (negativo: fica para dentro) e em quantos metros emenda com o vizinho
LOTES = [] if MAR else [([(-126.8, 155.6), (-102.0, 145.2), (-123.4, 94.2), (-148.2, 104.6)], (-113.2, 153.2), 3, 9),
                         ([(47.7, -114.3), (104.6, 46.9), (20.8, 92.9), (2.6, 47.6), (-15.4, -.9), (18.7, -14.2), (-8.6, -94.0)], 21.9, -6, 6)]     # Bourbon Shopping


def nivelar_lotes(R):
    """Põe o terreno do lote numa cota só e emenda com o vizinho em poucos metros."""
    for cantos, cota, avanco, emenda in LOTES:
        lote = Polygon(cantos).buffer(avanco)
        x0, z0, x1, z1 = lote.buffer(emenda + 3).bounds
        i0, i1, j0, j1 = int((x0 - R.x0) / PASSO), int((x1 - R.x0) / PASSO) + 2, int((z0 - R.z0) / PASSO), int((z1 - R.z0) / PASSO) + 2
        gx, gz = np.meshgrid(R.x0 + np.arange(i0, i1) * PASSO, R.z0 + np.arange(j0, j1) * PASSO)
        f = 1 - smooth(0, emenda, shapely.distance(shapely.points(gx, gz), lote))
        if isinstance(cota, tuple):
            # a rua em frente já está nivelada: só o lado de dentro da calçada muda
            px, pz = cota
            f = np.where((gx - px) * .3858 + (gz - pz) * .9226 > 1, 0, f)
            cota = float(R.em(np.array([px]), np.array([pz]))[0])
        R.h[j0:j1, i0:i1] += (cota - R.h[j0:j1, i0:i1]) * f
        log(f'lote aplainado em {cota:.2f} m')


# piso: 0 asfalto, 1 lajota ou paralelepípedo, 2 terra ou areia, 3 ciclovia, 4 calçadão de orla (lado + da normal vira para o mar), 5 calçadão do Centro
PISO = {**dict.fromkeys(('paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'concrete:plates', 'bricks'), 1),
        **dict.fromkeys(('unpaved', 'dirt', 'ground', 'sand', 'gravel', 'fine_gravel', 'earth', 'compacted', 'grass', 'pebblestone', 'mud'), 2)}


def ler_vias(dominio):
    """Vias do OSM dentro do domínio. Túneis ficam para o lote das vias expressas."""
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
        if tags.get('tunnel') in ('yes', 'building_passage'):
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
            vias.append({'nome': nome, 'tipo': tipo, 'w': round(piloto.road_width(tags, tipo, faixas), 2), 'faixas': faixas, 'mao': mao, 'ponte': tags.get('bridge', 'no') != 'no',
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
            v['w'] = 10. if v['rotulo'].startswith('Calçadão') else round(max(4., min(11., vao + 1.8)), 2)      # os contornos do satélite cobrem o calçadão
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
        # a cabeceira nasce na altura da rua que chega; só o meio do vão tem altura mínima
        y[p] = max(.7, float(alt[p])) if p in fixos else max(2.2, float(alt[p]))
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
        y[p] += 3 * float(smooth(0, 380, dist.get(p, 0.)))
    return y


def abrir_vaos(R, vias, ypontes):
    """Baixa o terreno que passa por cima do tabuleiro (barranco de córrego medido grosso demais), longe das cabeceiras."""
    ruas = shapely.STRtree([LineString(v['p']) for v in vias if not v['ponte'] and v['tipo'] <= 3])
    n = 0
    for via in vias:
        if not via['ponte'] or via['tipo'] > 3:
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
    """Contornos da Microsoft (imagem de satélite) cujo centro cai no bloco."""
    with open(PROC.parent / f'ms/{b[0]}_{b[1]}.pkl', 'rb') as f:
        yield from shapely.from_wkb(pickle.load(f)).tolist()


def separar_contornos(blocos):
    """Divide ms.pkl por bloco, já em metros do jogo e com os cantos acertados."""
    pasta = PROC.parent / 'ms'
    if pasta.exists() and all((pasta / f'{b[0]}_{b[1]}.pkl').exists() for b in blocos):
        return
    g = shapely.from_wkb(np.array([q[0] for q in pickle.loads((FONTE / 'ms.pkl').read_bytes())], dtype=object))
    g = shapely.transform(g, lambda c: (lambda e, n: np.c_[e - E0, N0 - n])(*fontes.UTM.transform(c[:, 0], c[:, 1])))
    g = g[shapely.is_valid(g) & (shapely.area(g) >= 20)]
    # casa é retângulo: contorno quase cheio vira o retângulo girado, com paredes retas
    ret = shapely.oriented_envelope(g)
    g = np.where(shapely.area(g) / np.maximum(shapely.area(ret), 1) > .8, ret, g)
    c = shapely.centroid(g)
    ch = np.c_[np.floor(shapely.get_x(c) / BLOCO), np.floor(shapely.get_y(c) / BLOCO)].astype(int)
    pasta.mkdir(exist_ok=True)
    for b in blocos:
        (pasta / f'{b[0]}_{b[1]}.pkl').write_bytes(pickle.dumps(shapely.to_wkb(g[(ch == b).all(1)])))
    log(f'{len(g)} contornos separados por bloco')


def copas_e_telhados(b):
    """Altura acima do chão na grade de 2 m: prédios medidos e, onde a imagem é verde, copas sorteadas (não há levantamento a laser aqui)."""
    n = BLOCO // 2
    q = np.zeros((n, n), np.float32)
    destino = from_origin(E0 + b[0] * BLOCO, N0 - b[1] * BLOCO, 2, 2)
    with rasterio.open(FONTE / 'altura.tif') as src:
        reproject(rasterio.band(src, 1), q, dst_crs='EPSG:32722', dst_transform=destino, resampling=Resampling.nearest)
    return q


def copas(b, foto):
    """Alturas de copa para arvores(): mata fechada, árvores soltas no campo e nos quintais."""
    n = BLOCO // 2
    rgb = np.asarray(foto.resize((n, n), Image.Resampling.BILINEAR), np.float32)
    r, g, a = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    luz, verde = rgb.mean(2), (g - r) + .5 * (g - a)
    sorte = np.random.default_rng(abs(b[0] * 7919 + b[1] * 104729) + 5)
    m = n // 7 + 1
    dado, alto = np.kron(sorte.random((m, m)), np.ones((7, 7)))[:n, :n], np.kron(sorte.random((m, m)), np.ones((7, 7)))[:n, :n]
    mata = (verde > 9) & (luz < 78)
    chance = np.where(mata, .8, np.where(verde > 9, .10, np.where(verde > 0, .16, .07)))
    fino = sorte.random((n, n))
    return np.where((dado < chance) & (fino > .72), 5 + 9 * alto + mata * 3 + fino * .5, 0).astype(np.float32)


def lotear(pol, alto, x0, z0):
    """Corta um contorno grande em lotes quando a altura medida varia muito dentro dele; galpão de altura única fica inteiro."""
    i0, j0, i1, j1 = (int(v) for v in ((pol.bounds[0] - x0) // 2, (pol.bounds[1] - z0) // 2, (pol.bounds[2] - x0) // 2 + 1, (pol.bounds[3] - z0) // 2 + 1))
    q = alto[max(0, j0):j1, max(0, i0):i1]
    q = q[q > 2]
    c = pol.representative_point()
    centro = any(math.hypot(c.x - x, c.y - z) < r for x, z, r in CENTROS)
    if q.size < 40 or q.std() < (2.2 if centro else 3.4):
        return [pol]
    ret = np.array(pol.minimum_rotated_rectangle.exterior.coords)
    u, v = ret[1] - ret[0], ret[2] - ret[1]
    if np.hypot(*u) < np.hypot(*v):
        u, v = v, u
    Lu, Lv = np.hypot(*u), np.hypot(*v)
    canto = ret[:4].mean(0) - u / 2 - v / 2
    sorte = np.random.default_rng(int(abs(c.x * 31 + c.y * 17)) + 3)
    cortes = [0.]
    while cortes[-1] < Lu:
        cortes.append(cortes[-1] + sorte.uniform(14, 25))
    cortes[-1] = Lu
    if len(cortes) > 2 and cortes[-1] - cortes[-2] < 8:
        cortes.pop(-2)
    fundo = max(1, round(Lv / 30))
    partes = []
    for a, b in zip(cortes, cortes[1:]):
        for k in range(fundo):
            e, f = (canto + u * (t / Lu) + v * (w / fundo) for t, w in ((a, k), (b, k + 1)))
            g, h = canto + u * (b / Lu) + v * (k / fundo), canto + u * (a / Lu) + v * ((k + 1) / fundo)
            for r in shapely.get_parts(pol.intersection(Polygon([e, g, f, h]))):
                if r.geom_type == 'Polygon' and r.area >= 25:
                    partes.append(r)
    return partes if sum(r.area for r in partes) > pol.area * .9 else [pol]


def predios(b, osm, terra, vias, R, alto):
    x0, z0 = b[0] * BLOCO, b[1] * BLOCO
    casa = lambda g: (c := g.representative_point()).x // BLOCO == b[0] and c.y // BLOCO == b[1]
    pols, dados, vistos = [], [], set()
    for g, h in osm:
        for r in shapely.get_parts((g if g.is_valid else g.buffer(0)).simplify(.23)):
            if r.geom_type == 'Polygon' and r.area >= 9 and casa(r) and terra.intersects(r) and (w := r.normalize().wkb) not in vistos:
                vistos.add(w)
                pols.append(r)
                dados.append(h)
    base = shapely.STRtree(pols)
    fixos = list(pols)
    for r in cadastro(b):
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
    # quadra inteira num contorno só: o satélite junta prédios colados; a altura medida diz onde um acaba e o outro começa
    novos, alturas = [], []
    for r, h in zip(pols, dados):
        partes = lotear(r, alto, x0, z0) if not h and r.area > 900 else [r]
        novos += partes
        alturas += [h] * len(partes)
    pols, dados = novos, alturas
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
    quadro = box(x0 - 60, z0 - 60, x0 + BLOCO + 60, z0 + BLOCO + 60)
    perto = [v for v in vias if v['linha'].intersects(quadro)]
    # a parede para na beira da calçada (2 m): quem anda a pé, ou chega de viagem, nunca fica dentro de um prédio
    ruas = [v['linha'].buffer(v['w'] / 2 + (2.05 if v['tipo'] <= 2 else .3), cap_style='flat') for v in perto if (v['tipo'] <= 2 or v['rotulo'].startswith('Calçadão')) and not v['ponte']]
    arv = shapely.STRtree(ruas)
    movimento = shapely.STRtree([v['linha'].buffer(v['w'] / 2 + 9) for v in perto if v['tipo'] <= 1 and not v['ponte']])
    saida = {}
    for k, pol in enumerate(pols):
        h = dados[k] or medido[k + 1]
        alt = min(140, h or (2.8 if pol.area < 25 else 5.8 if pol.area < 105 else 8.9 if pol.area < 240 else 13.0))
        toca = arv.query(pol, predicate='intersects')
        if len(toca):
            pol = pol.difference(shapely.union_all([ruas[q] for q in toca]))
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
                 bool(any(math.hypot(c.x - x, c.y - z) < r for x, z, r in CENTROS) or len(movimento.query(parte, predicate='intersects')))))
    return saida, pols, perto


def arvores(b, alto, pols, perto, mata, foto, osm):
    """Um topo de copa por célula de 14 m onde o levantamento e a foto indicam vegetação; na mata, um a cada três."""
    x0, z0, n = b[0] * BLOCO, b[1] * BLOCO, BLOCO // 2
    aff = rasterio.Affine(2, 0, x0, 0, 2, z0)
    ocupa = [(q, 1) for q in shapely.buffer(pols, 2.6)] if pols else []
    ocupa += [(v['linha'].buffer(MEIA_VALA + 20 if v['rotulo'].startswith('BR-290') and v['p'][0][1] < 19200 and v['w'] > 10 else v['w'] / 2 + 1.3), 1) for v in perto]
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
    verde = np.ones(len(rgb), bool)              # as copas já foram sorteadas pela cor (copas)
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


_mar = None


def faixa_de_praia(b):
    global _mar
    if _mar is None:
        _mar = oceano({})
        shapely.prepare(_mar)
    quadro = box(b[0] * BLOCO, b[1] * BLOCO, (b[0] + 1) * BLOCO, (b[1] + 1) * BLOCO)
    p = _mar.intersection(quadro.buffer(80))
    return [] if p.is_empty else [g for g in shapely.get_parts(p.buffer(62)) if g.area > 0]


def tipo_de_chao(b, pols, perto, d, alto, foto):
    """Grade de 2 m: 0 terra, 1 areia, 2 gramado, 3 piso de lote, praça ou calçadão, 4 pedra, 5 mato, 6 sob a rua, 7 estacionamento."""
    n, x0, z0 = BLOCO // CLASSE, b[0] * BLOCO, b[1] * BLOCO
    aff = rasterio.Affine(CLASSE, 0, x0, 0, CLASSE, z0)
    pinta = lambda gs, **k: rasterize([(g, 1) for g in gs], out_shape=(n, n), transform=aff, dtype='uint8', **k).astype(bool) if gs else np.zeros((n, n), bool)
    filtra = lambda m, *fs: np.asarray(reduce(lambda i, f: i.filter(f), fs, Image.fromarray(m.astype(np.uint8) * 255))) > 127
    rgb = np.asarray(foto.resize((n, n), Image.Resampling.BILINEAR).filter(ImageFilter.BoxBlur(1)), np.float32)
    r, g, a = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    verde = (g > r + 1) & (g > a + 4)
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
    if MAR:        # beira da praia: a foto mistura água rasa e areia molhada, que parecem verdes
        c[pinta(faixa_de_praia(b))] = 1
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
                        if reto:
                            saida.setdefault((math.floor(m[0] / LADO), math.floor(m[1] / LADO)), []).append((*a, *e, int(abs(c.x * 7.3 + c.y * 13.7)) % 30000))
                    ini = k
    return saida


def ler_foto(b):
    """Cor do chão do bloco (Sentinel-2 a 10 m, clareada): só aparece de longe; de perto valem as texturas."""
    n = 1250
    q = np.zeros((3, n, n), np.uint8)
    with rasterio.open(FONTE / 'foto.tif') as src:
        reproject(rasterio.band(src, (1, 2, 3)), q, dst_crs='EPSG:32722', dst_transform=from_origin(E0 + b[0] * BLOCO, N0 - b[1] * BLOCO, 2, 2), resampling=Resampling.cubic)
    if MAR:
        vazio, ruido = q.max(0) == 0, np.kron(np.random.default_rng(b[0] * 31 + b[1] + 900).random((n // 10, n // 10)), np.ones((10, 10)))
        for c, (base, vai) in enumerate(((22, 16), (36, 20), (17, 10))):
            q[c] = np.where(vazio, base + vai * ruido, q[c])
    v = 255 * (np.clip(q.transpose(1, 2, 0) / 255., 0, 1) * 1.55) ** .92
    return Image.fromarray(np.clip(v, 0, 255).astype(np.uint8))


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
    alto, foto = copas_e_telhados(b), ler_foto(b)
    casas, pols, perto = predios(b, d['osm'], d['terra'], CTX['vias'], R, alto)
    arv = arvores(b, copas(b, foto), pols, perto, d['mata'], foto, d['arvores'])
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
            lado = 256 if casas.get(ch) or any(v['tipo'] <= 3 for v, *_ in ruas) else 128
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
    linhas = ['# Qualidade dos dados do Vale dos Sinos', '', 'Gerado por `gerar_cidade.py`. Ruas contam só as de carro (principal, coletora e de bairro).', '',
              '| Ladrilhos | Ruas | Sem nome | Prédios | Altura estimada | A mais de 60 m de uma rua |', '|---|---|---|---|---|---|']
    pct = lambda a, b: f'{100 * a / b:.0f}%' if b else '–'
    km, sem, casas, est, longe = np.array(relato)[:, 2:].sum(0)
    linhas.append(f'| {len(relato)} | {km / 1000:.0f} km | {sem / 1000:.1f} km ({pct(sem, km)}) | {casas} | {est} ({pct(est, casas)}) | {longe} ({pct(longe, casas)}) |')
    linhas += ['', *extras]
    for titulo, coluna, base, minimo in (('Ladrilhos com mais rua sem nome (m)', 3, 2, 150), ('Ladrilhos com mais prédios longe de rua (falta rua no OSM ou acesso particular)', 6, 4, 5)):
        pior = sorted((r for r in relato if r[coluna] >= minimo), key=lambda r: -r[coluna])[:15]
        linhas += ['', f'## {titulo}', '', '| Ladrilho | Valor | De um total de |', '|---|---|---|', *(f'| {r[0]}_{r[1]} | {r[coluna]} | {r[base]} |' for r in pior)]
    (Path(__file__).parent / ('RELATORIO_DADOS_MAR.md' if MAR else 'RELATORIO_DADOS.md')).write_text('\n'.join(linhas) + '\n', encoding='utf-8')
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


def juntar():
    """Uma só malha de ruas com as regiões prontas; o que coincide na divisa vira o mesmo nó. Apaga ladrilhos que nenhuma região usa."""
    total = None
    for pasta in ('nh', 'mar'):
        arq = Path.home() / 'mgta-fontes' / pasta / 'proc/geral.json'
        if not arq.exists():
            log('região ainda não gerada:', pasta)
            continue
        g = json.loads(arq.read_text(encoding='utf-8'))
        if total is None:
            total = g
            continue
        nome = {k: (total['nomes'].index(n) if n in total['nomes'] else total['nomes'].append(n) or len(total['nomes']) - 1) for k, n in enumerate(g['nomes'])}
        divisa = [(k, q) for k, q in enumerate(total['nos']) if abs(q[1] - DIVISA) < 40]
        no, emendas = {}, 0
        for k, q in enumerate(g['nos']):
            perto = min(((math.dist(q[:2], w[:2]), j) for j, w in divisa), default=(99, 0)) if abs(q[1] - DIVISA) < 40 else (99, 0)
            if perto[0] < 25:
                no[k], emendas = perto[1], emendas + 1
            else:
                no[k] = len(total['nos'])
                total['nos'].append(q)
        total['trechos'] += [[no[t[0]], no[t[1]], *t[2:5], nome[t[5]], *t[6:]] for t in g['trechos'] if no[t[0]] != no[t[1]]]
        for c in ('ladrilhos', 'marcos', 'regioes'):
            total[c] += g[c]
        total['tunel'] = g.get('tunel')
        log(f'{pasta}: {len(g["nos"])} nós, {emendas} emendados na divisa')
    usados = {f'{i}_{j}.js' for i, j in total['ladrilhos']}
    for velho in (OUT / 't').glob('*.js'):
        if velho.name not in usados:
            velho.unlink()
    txt = json.dumps(total, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'grafo.js').write_text('/* © OpenStreetMap contributors (ODbL), Microsoft, Google Open Buildings, Copernicus. */\n'
                                  f'window.MTAIlhaDados={txt};\n', encoding='utf-8')
    return txt


def bloco_guardado(b):
    """bloco() com o resultado em disco: se faltar memória, RETOMAR=1 continua dos blocos que já ficaram prontos."""
    arq = PROC / f'feito_{b[0]}_{b[1]}.pkl'
    if arq.exists():
        return pickle.loads(arq.read_bytes())
    r = bloco(b)
    arq.write_bytes(pickle.dumps(r))
    return r


def main():
    if os.environ.get('RETOMAR') and (PROC / 'meio.pkl').exists():
        return fechar(*pickle.loads((PROC / 'meio.pkl').read_bytes()))
    terra, blocos = fontes.blocos()
    dominio = terra
    areas = {'agua': [], 'mata': [], 'areia': [], 'gramado': [], 'pedra': [], 'praia': []}
    solto = lambda g: g if g.is_valid else g.buffer(0)
    areas['vaga'] = [('', solto(g)) for e in ler_osm('comercio') if e['tags'].get('amenity') == 'parking' and e['tags'].get('parking', 'surface') in ('surface', 'street_side', 'lane') for g in poligonos(e)]
    for e in ler_osm('areas'):
        q = e['tags']
        tipo = 'agua' if q.get('natural') == 'water' or q.get('landuse') in ('reservoir', 'basin') else 'mata' if q.get('natural') in ('wood', 'scrub') or q.get('landuse') == 'forest' \
            else 'areia' if q.get('natural') in ('sand', 'beach', 'dune') else 'pedra' if q.get('natural') == 'bare_rock' \
            else 'gramado' if q.get('leisure') in ('pitch', 'park', 'garden') or q.get('place') == 'square' or q.get('landuse') in ('grass', 'meadow', 'recreation_ground', 'village_green', 'cemetery') or q.get('natural') == 'grassland' else None
        if tipo:
            areas[tipo] += [(q.get('name', ''), solto(g)) for g in poligonos(e)]
    vias, nomes = ler_vias(dominio)
    eixo = None
    if MAR:
        vias, eixo = estrada_nova(vias, nomes)
        mar = oceano(areas)
        areas['areia'].append(('Praia', mar.buffer(72).difference(mar)))
    else:
        esticar_ponte(vias)
    separar_contornos(blocos)
    pols = [g for e in ler_osm('edificios') for g in poligonos(e)] + [g for b in blocos for g in cadastro(b)]
    pols = [g for g in pols if g.area > 20]
    log(f'{len(pols)} contornos para medir as ruas')
    alargar(vias, pols)
    del pols
    R = relevo(areas)
    tunel = praia_e_serra(R, mar, eixo) if MAR else None
    sobe = aterros(R, vias)
    nivelar_ruas(R, vias, sobe)
    nivelar_lotes(R)
    log('terreno nivelado sob as ruas')
    arroios = escavar_arroios(R, vias)
    ypontes = perfil_pontes(R, vias)
    abrir_vaos(R, vias, ypontes)
    nos, trechos = grafo(R, vias, nomes, ypontes)
    comp = [math.dist(nos[a][:2], nos[b][:2]) for a, b, *_ in trechos]
    log(f'grafo: {len(nos)} nós, {len(trechos)} trechos, {sum(comp) / 1000:.0f} km, menor {min(comp):.0f} m; pontes y até {max(ypontes.values()):.1f}')
    ruas = secoes_de_rua(R, vias, ypontes)
    log('seções e cruzamentos')

    shutil.rmtree(PROC, ignore_errors=True)
    PROC.mkdir()
    np.save(PROC / 'h.npy', R.h)
    np.save(PROC / 'solo.npy', R.solo)
    h = R.h
    R.h = R.solo = None
    for v in vias:
        v['linha'] = LineString(v['p'])
    (PROC / 'ctx.pkl').write_bytes(pickle.dumps({'R': R, 'vias': vias, 'nomes': nomes}))
    (PROC / 'arroios.json').write_text(json.dumps(arroios), encoding='utf-8')
    R.h = h
    por = {b: {'osm': [], 'arvores': [], 'ruas': {}, 'mata': [], 'terra': None} for b in blocos}
    bloco_de = lambda x, z: (math.floor(x / BLOCO), math.floor(z / BLOCO))
    usados = {m['ref'] for e in ler_osm('edificios') if e['type'] == 'relation' for m in e.get('members', []) if m['type'] == 'way'}
    for e in ler_osm('edificios'):
        if e['type'] == 'way' and e['id'] in usados or 'building' not in e['tags']:
            continue
        altura = piloto.number(e['tags'].get('height')) or 3.05 * piloto.number(e['tags'].get('building:levels'))
        for g in poligonos(e):
            c = g.representative_point() if g.area else None
            if c and (b := bloco_de(c.x, c.y)) in por:
                por[b]['osm'].append((g, altura))
    for e in ler_osm('mobiliario'):
        if e['tags'].get('natural') == 'tree':
            x, z = xz([e])[0]
            if (b := bloco_de(x, z)) in por:
                por[b]['arvores'].append((x, z, piloto.number(e['tags'].get('height'))))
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

    pesados = sorted(blocos, key=lambda b: -len(por[b]['osm']) - 20 * len(por[b]['ruas']))
    meio = R, nos, trechos, nomes, comp, pesados, tunel
    (PROC / 'meio.pkl').write_bytes(pickle.dumps(meio))
    NOVOS.mkdir(parents=True, exist_ok=True)
    del por, indice, ruas
    fechar(*meio)


def fechar(R, nos, trechos, nomes, comp, pesados, tunel):
    """Gera os ladrilhos bloco a bloco. Grava ao lado e só troca no fim: o jogo aberto nunca fica sem chão."""
    lista, relato, gz, n_arv = [], [], 0, 0
    with ProcessPoolExecutor(int(os.environ.get('PROCESSOS', '3')), initializer=preparar_processo) as grupo:
        for a, r, g, n in grupo.map(bloco_guardado, pesados):
            lista, relato, gz, n_arv = lista + a, relato + r, gz + g, n_arv + n
    (OUT / 't').mkdir(parents=True, exist_ok=True)
    for novo in NOVOS.glob('*.js'):
        shutil.copyfile(novo, OUT / 't' / novo.name)
    pontos = lugares()
    destinos = achar_destinos(pontos)
    k = GERAL // PASSO
    grosso = R.h[::k, ::k]
    geral = {'versao': 3, 'lado': LADO, 'passo': PASSO, 'unid': UNID, 'ladrilhos': sorted(lista), 'nomes': nomes, 'nos': nos, 'trechos': trechos, 'marcos': pontos,
             'regioes': [{'nome': 'Litoral Norte' if MAR else 'Vale dos Sinos', 'x0': R.x0, 'z0': R.z0, 'x1': R.x0 + (grosso.shape[1] - 1) * GERAL, 'z1': R.z0 + (grosso.shape[0] - 1) * GERAL, 'destinos': destinos,
                          'grosso': [grosso.shape[1], grosso.shape[0], GERAL, np.rint(grosso * 5).astype(int).ravel().tolist()]}]}
    if tunel:
        geral['tunel'] = tunel
    (PROC / 'geral.json').write_text(json.dumps(geral, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    txt = juntar()
    resumo = f'{len(lista)} ladrilhos, {gz / 1e6:.0f} MB gzip, {sum(comp) / 1000:.0f} km no grafo, {n_arv} árvores, grafo {len(gzip.compress(txt.encode())) / 1e3:.0f} KB com gzip'
    log(resumo)
    relatorio(sorted(relato), [resumo + '.'])


if __name__ == '__main__':
    if len(sys.argv) > 1:
        preparar_processo()
        for nome in sys.argv[1:]:
            log(nome, len(bloco(tuple(map(int, nome.split('_'))), OUT / 't')[0]), 'ladrilhos')
    else:
        main()
