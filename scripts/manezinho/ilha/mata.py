"""Copa da mata: altura real (superfície menos terreno, do levantamento) em grade de 10 m, só onde o chão é mato fechado.

Uso: python scripts/manezinho/ilha/mata.py     (depois de gerar_ladrilhos.py)
Escreve assets/manezinho/ilha/mata.js: {ladrilho: base64}, 51 x 51 vértices de 4 bits (0 = sem copa; n = 1,5 n + 1 metros), comprimidos.
"""
import base64
from concurrent.futures import ProcessPoolExecutor
import gzip
import json
import zlib

import numpy as np

from gerar_ladrilhos import BLOCO, LADO, OUT, copas_e_telhados
from postos import altura

K5 = BLOCO // LADO


def um(b):
    """Somas por célula de 5 m: altura, pontos com copa e pontos no total."""
    alto = copas_e_telhados(b, np.vectorize(lambda x, z: altura(x, z) or 0., otypes=[np.float32]))
    n = alto.shape[0]
    e = n // BLOCO if n >= BLOCO else 1
    alto = alto[:n // e * e, :n // e * e].reshape(n // e, e, n // e, e).max((1, 3)) if e > 1 else alto
    verde = np.zeros((BLOCO // 2, BLOCO // 2), bool)
    for j in range(K5):
        for i in range(K5):
            p = OUT / 't' / f'{b[0] * K5 + i}_{b[1] * K5 + j}.js'
            if not p.exists():
                continue
            d = gzip.decompress(base64.b64decode(p.read_text(encoding='ascii').split('"')[3]))
            t = int(np.frombuffer(d[:4], '<u4')[0])
            s = json.loads(d[4:4 + t])['s']
            if 'k' in s:
                m = LADO // 2
                verde[j * m:(j + 1) * m, i * m:(i + 1) * m] = np.frombuffer(d[4 + t + s['k'][1]:4 + t + s['k'][1] + s['k'][2]], 'u1').reshape(m, m) == 5
    v = verde.repeat(2, 0).repeat(2, 1)
    a = np.nan_to_num(np.asarray(alto, np.float32)[:BLOCO, :BLOCO])
    a = a if a.shape[0] == BLOCO else np.kron(a, np.ones((BLOCO // a.shape[0],) * 2))
    copa = v & (a > 2.4) & (a < 34)
    q = lambda m: m.reshape(BLOCO // 5, 5, BLOCO // 5, 5).sum((1, 3))
    return b, q(np.where(copa, a, 0)).astype(np.float32), q(copa.astype(np.float32))


def main():
    tiles = [tuple(map(int, p.stem.split('_'))) for p in (OUT / 't').glob('*.js')]
    blocos = sorted({(i // K5, j // K5) for i, j in tiles})
    x0, z0 = min(b[0] for b in blocos), min(b[1] for b in blocos)
    nx, nz, c = max(b[0] for b in blocos) - x0 + 1, max(b[1] for b in blocos) - z0 + 1, BLOCO // 5
    H, F = np.zeros((nz * c + 2, nx * c + 2), np.float32), np.zeros((nz * c + 2, nx * c + 2), np.float32)
    with ProcessPoolExecutor(5) as ex:
        for b, h, f in ex.map(um, blocos):
            y, x = (b[1] - z0) * c + 1, (b[0] - x0) * c + 1
            H[y:y + c, x:x + c], F[y:y + c, x:x + c] = h, f
    # vértice a cada 10 m: as quatro células de 5 m em volta
    jun = lambda m: m[0:-1:2, 0:-1:2] + m[1::2, 0:-1:2] + m[0:-1:2, 1::2] + m[1::2, 1::2]
    h, f = jun(H), jun(F)
    v = np.where(f > 42, np.clip(np.round((h / np.maximum(f, 1) - 1) / 1.5), 1, 15), 0).astype(np.uint8)
    saida, m = {}, LADO // 10
    for i, j in sorted(tiles):
        a, b = (i - x0 * K5) * m, (j - z0 * K5) * m
        g = v[b:b + m + 1, a:a + m + 1]
        if g.shape != (m + 1, m + 1) or (g > 0).sum() < 12:
            continue
        g = np.append(g.ravel(), 0)
        saida[f'{i}_{j}'] = base64.b64encode(zlib.compress((g[::2] | g[1::2] << 4).astype(np.uint8).tobytes(), 9)).decode()
    (OUT / 'mata.js').write_text('/* Gerado por scripts/manezinho/ilha/mata.py. Levantamento SDS/SC. */\nwindow.MTAIlhaMata=' + json.dumps(saida, separators=(',', ':')) + ';\n', encoding='ascii')
    print(len(saida), 'ladrilhos com mata;', f'{(v > 0).sum() / 1e4:.0f} km²; copa média {(v[v > 0] * 1.5 + 1).mean():.1f} m;', (OUT / 'mata.js').stat().st_size // 1000, 'KB')


if __name__ == '__main__':
    main()
