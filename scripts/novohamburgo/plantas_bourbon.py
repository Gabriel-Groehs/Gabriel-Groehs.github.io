"""Transforma as plantas dos três andares do Bourbon Shopping Novo Hamburgo em geometria para assets/novohamburgo/vs-bourbon.js.

Uso: python scripts/novohamburgo/plantas_bourbon.py
Entrada (fora do repositório): ~/mgta-fontes/nh/ref/bourbon/{as1_8,andar2,andar3}.jpg, plantas publicadas pela administradora (Airaz),
consultadas em dezembro de 2026. As imagens não vão no jogo; sai só o traçado simplificado das lojas.

Coordenadas locais: X em metros da esquina da Rua 5 de Abril para a Joaquim Nabuco, ao longo da Nações Unidas; Y da avenida para dentro.
"""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from rasterio import features
import shapely
from shapely.geometry import Polygon, shape

FONTE = Path.home() / 'mgta-fontes/nh/ref/bourbon'
SAIDA = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados/bourbon.js'
ESC, OX, OY = .148, 370, 1103                       # metros por ponto da imagem e a esquina da 5 de Abril com a avenida
ANDARES = [('as1_8.jpg', (845, 1040)), ('andar2.jpg', (850, 960)), ('andar3.jpg', (850, 800))]      # imagem e um ponto do corredor
# lojas que a planta nomeia: andar, ponto dentro dela, nome
NOMES = [(0, 480, 850, 'Lojas Americanas'), (0, 697, 580, 'C&A'), (0, 990, 895, 'Paquetá'), (0, 1408, 880, 'Renner'), (0, 757, 1036, 'Panvel'),
         (1, 597, 635, 'Centauro'), (1, 406, 685, "McDonald's"), (1, 566, 1030, 'Burger King'), (1, 1135, 834, 'Youcom'), (1, 1400, 886, 'Renner'),
         (2, 727, 559, 'Cinemark'), (2, 762, 943, 'Camicado'), (2, 940, 903, 'Magic Games')]


def metros(x, y):
    return (np.asarray(x) - OX) * ESC, (OY - np.asarray(y)) * ESC


def classes(img):
    """1 corredor e área técnica, 2 loja, 3 loja nomeada; 0 linhas e fundo. A tinta das letras é tapada depois."""
    a = np.asarray(img.convert('RGB'), int)
    m = a.mean(2)
    c = np.zeros(m.shape, np.uint8)
    c[(m > 222) & (m < 238)] = 1
    c[(m > 188) & (m < 212)] = 2
    c[m < 100] = 3
    return c


def limpar(g, folga=2.2):
    """Tapa letras, cresce até o eixo da linha branca e endireita os cantos."""
    g = Polygon(max(shapely.get_parts(g), key=lambda q: q.area).exterior).buffer(folga, join_style='mitre')
    return g.simplify(2.4)


def main():
    andares = []
    for n, (arq, dentro) in enumerate(ANDARES):
        c = classes(Image.open(FONTE / arq))
        c[:380, :720] = 0                                   # logotipo
        c[:, :200] = 0
        pecas = {1: [], 2: [], 3: []}
        for g, v in features.shapes(c, mask=c > 0, connectivity=4):
            g = shape(g)
            if g.area > 120 and v:
                pecas[int(v)].append(g)
        corredor = max((g for g in pecas[1] if g.buffer(1).contains(shapely.Point(dentro))), key=lambda g: g.area)
        lojas = []
        for v in (2, 3):
            for g in pecas[v]:
                x0, y0, x1, y1 = g.bounds
                if g.area < 250 or max(x1 - x0, y1 - y0) > 900 or x1 - x0 < 13 or y1 - y0 < 13:
                    continue
                lojas.append((v, limpar(g)))
        saida, vazios = [], []
        borda = corredor.buffer(3.4)
        for v, g in lojas:
            nome = next((q[3] for q in NOMES if q[0] == n and g.contains(shapely.Point(q[1], q[2]))), '')
            # ilhas de escada: cinza um pouco mais escuro, cantos chanfrados e soltas no corredor
            p = np.array(g.exterior.coords)[:-1]
            if shapely.is_ccw(g.exterior):
                p = p[::-1]
            frentes = []
            for i, (a, b) in enumerate(zip(p, np.roll(p, -1, 0))):
                L = np.hypot(*(b - a))
                if L < 5:
                    continue
                k = max(3, int(L / 3))
                q = a + (b - a) * np.linspace(.08, .92, k)[:, None]
                d = np.array([(b - a)[1], -(b - a)[0]]) / L
                fora = np.mean(shapely.contains_xy(borda, *(q + d * 4).T))
                fora2 = np.mean(shapely.contains_xy(borda, *(q - d * 4).T))
                if max(fora, fora2) > .6:
                    frentes.append(i)
            x, y = metros(*p.T)
            saida.append({'p': np.round(np.c_[x, y], 2).ravel().tolist(), 'f': frentes, 'n': nome, 'a': round(g.area * ESC * ESC, 1)})
        x, y = metros(*np.array(corredor.simplify(2).exterior.coords)[:-1].T)
        andares.append({'lojas': sorted(saida, key=lambda s: -s['a']), 'corredor': np.round(np.c_[x, y], 2).ravel().tolist()})
        print(arq, len(saida), 'lojas;', sum(not s['f'] for s in saida), 'sem frente;', [s['n'] for s in saida if s['n']])
    SAIDA.write_text('/* GERADO por scripts/novohamburgo/plantas_bourbon.py */\nwindow.VSBourbonDados=' + json.dumps({'andares': andares}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(SAIDA.stat().st_size, 'bytes')
    if len(sys.argv) > 1:                                    # conferência visual
        from PIL import ImageDraw
        F = Image.new('RGB', (1500, 1700), 'white')
        d = ImageDraw.Draw(F)
        for n, a in enumerate(andares):
            P = lambda q: [(100 + q[i] * 7.5, 540 + n * 560 - q[i + 1] * 5) for i in range(0, len(q), 2)]
            d.polygon(P(a['corredor']), fill='#e4eefc')
            for k, s in enumerate(a['lojas']):
                p = P(s['p'])
                d.polygon(p, outline='#888', fill='#eee' if not s['n'] else '#ccd')
                for i in s['f']:
                    d.line([p[i], p[(i + 1) % len(p)]], fill='red', width=3)
                d.text(np.mean(p, 0) - 6, str(k) + s['n'][:6], fill='black')
        F.save(sys.argv[1])


if __name__ == '__main__':
    main()
