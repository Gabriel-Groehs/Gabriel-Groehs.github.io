"""Base do mar para mar.py: distância até a terra numa grade de 25 m, a partir do relevo da última geração."""
import pickle

import numpy as np

import gerar_ladrilhos as g


class Leitor(pickle.Unpickler):
    def find_class(self, modulo, nome):
        return getattr(g, nome) if modulo == '__main__' else super().find_class(modulo, nome)


def carregar():
    with open(g.PROC / 'ctx.pkl', 'rb') as f:
        ctx = Leitor(f).load()
    R = ctx['R']
    R.h = np.load(g.PROC / 'h.npy', mmap_mode='r')
    k = 25 // g.PASSO
    nz, nx = (n // k for n in R.h.shape)
    terra = (np.asarray(R.h[:nz * k, :nx * k]) > -.02).reshape(nz, k, nx, k).any((1, 3))
    dist = np.zeros(terra.shape, np.float32)
    m = ~terra
    for _ in range(80):
        dist[m] += 25
        p = np.pad(m, 1, constant_values=True)
        m = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return ctx, R, terra, dist
