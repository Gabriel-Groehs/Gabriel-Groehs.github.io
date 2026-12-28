"""Pontos de ônibus do OpenStreetMap encostados na calçada da rua certa → assets/novohamburgo/dados/paradas.js

Uso: python scripts/novohamburgo/paradas_nh.py     (lê mobiliario-*.json das duas regiões e o grafo pronto)
Cada ponto: [x, z, trecho, sentido, s do trecho, abrigo]. O sentido é o da mão de quem para à direita.
"""
import json
import math
from pathlib import Path

from pyproj import Transformer

AQUI = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados'
UTM = Transformer.from_crs(4326, 32722, always_xy=True)
REGIOES = [('nh', 487000.0, 6716000.0), ('mar', 579200.0, 6701900.0)]


def main():
    # as constantes têm de ser as de fontes_nh.py
    fontes = (Path(__file__).parent / 'fontes_nh.py').read_text(encoding='utf-8')
    for _, e, n in REGIOES:
        assert f'E0, N0 = {e}, {n}' in fontes, 'origem mudou em fontes_nh.py'
    texto = (AQUI / 'grafo.js').read_text(encoding='utf-8')
    g = json.loads(texto[texto.index('=', texto.index('MTAIlhaDados')) + 1:].strip().rstrip(';'))
    nos, linhas, cel = g['nos'], [], {}
    for k, (a, b, w, tipo, mao, nome, ponte, faixas, meio) in enumerate((t + [None] * 9)[:9] for t in g['trechos']):
        q = [nos[a][:2]] + [meio[i:i + 2] for i in range(0, len(meio or []), 2)] + [nos[b][:2]]
        ac = [0]
        for i in range(1, len(q)):
            ac.append(ac[-1] + math.dist(q[i - 1], q[i]))
        reto = math.dist(q[0], q[-1])                    # o jogo mede o trecho pela reta entre os nós
        linhas.append((q, ac, reto / (ac[-1] or 1), w, tipo, mao or 0, ponte))
        for i in range(1, len(q)):
            (x0, z0), (x1, z1) = q[i - 1], q[i]
            for t in range(int(math.dist(q[i - 1], q[i]) / 60) + 2):
                f = min(1, t / (int(math.dist(q[i - 1], q[i]) / 60) + 1))
                cel.setdefault((int((x0 + (x1 - x0) * f) // 100), int((z0 + (z1 - z0) * f) // 100)), set()).add(k)
    r, longe = [], 0
    for regiao, e0, n0 in REGIOES:
        vistos = set()
        for arq in sorted((Path.home() / 'mgta-fontes' / regiao / 'osm').glob('mobiliario-*.json')):
            for e in json.loads(arq.read_text(encoding='utf-8'))['elements']:
                t = e.get('tags', {})
                if t.get('highway') != 'bus_stop' or e['id'] in vistos:
                    continue
                vistos.add(e['id'])
                x, y = UTM.transform(e['lon'], e['lat'])
                x, z = x - e0, n0 - y
                m = None
                for i in range(-1, 2):
                    for j in range(-1, 2):
                        for k in cel.get((int(x // 100) + i, int(z // 100) + j), ()):
                            q, ac, esc, w, tipo, mao, ponte = linhas[k]
                            if ponte or tipo > 2:
                                continue
                            for c in range(1, len(q)):
                                (x0, z0), (x1, z1) = q[c - 1], q[c]
                                ux, uz = x1 - x0, z1 - z0
                                l2 = ux * ux + uz * uz or 1
                                f = max(0, min(1, ((x - x0) * ux + (z - z0) * uz) / l2))
                                d = math.hypot(x0 + ux * f - x, z0 + uz * f - z)
                                if m is None or d < m[0]:
                                    m = (d, k, (ac[c - 1] + math.sqrt(l2) * f) * esc, x0 + ux * f, z0 + uz * f, ux / math.sqrt(l2), uz / math.sqrt(l2))
                if not m or m[0] > 22:
                    longe += 1
                    continue
                d, k, s, px, pz, dx, dz = m
                w, mao = linhas[k][3], linhas[k][5]
                comp = linhas[k][1][-1] * linhas[k][2]
                lado = 1 if (x - px) * -dz + (z - pz) * dx >= 0 else -1           # +1: à direita de quem vai de a para b
                sentido = mao or lado
                if comp > 30:
                    s = max(13, min(comp - 13, s))                               # fora da esquina
                r.append((round(px - dz * lado * (w / 2 + 1.5), 1), round(pz + dx * lado * (w / 2 + 1.5), 1), k, sentido, round(s, 1), lado, 0 if t.get('shelter') == 'no' else 1))
    limpo = []
    for p in r:                                          # duas marcas do mesmo ponto
        if not any(p[2] == q[2] and p[5] == q[5] and abs(p[4] - q[4]) < 25 for q in limpo):
            limpo.append(p)
    (AQUI / 'paradas.js').write_text('/* Gerado por scripts/novohamburgo/paradas_nh.py. © OpenStreetMap contributors (ODbL). [x, z, trecho, sentido, s, lado, abrigo] */\nwindow.VSParadasDados=' + json.dumps(limpo, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(len(limpo), 'pontos;', len(r) - len(limpo), 'repetidos;', longe, 'longe de rua')


if __name__ == '__main__':
    main()
