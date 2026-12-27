"""Quantil de 99,9% da carteira da cena 1 (100 emprestimos, PD 2%, LGD 45%, correlacao entre CALOTES de 5%) em dois modelos.
Reproduz os numeros da licao FRM-1. So numpy e biblioteca padrao. Uso: python -P calc_copula.py"""
import math, numpy as np
from statistics import NormalDist
Z = NormalDist(); N, PD, U, RD, C = 100, .02, .45, .05, .999
def cond(rho, m): # PD condicional ao fator, em m pontos medios do quantil do fator
    k, x = Z.inv_cdf(PD), np.linspace(-9, 9, m); w = np.exp(-x * x / 2); w /= w.sum()
    y = (k - math.sqrt(rho) * x) / math.sqrt(1 - rho); return w, np.array([Z.cdf(t) for t in y])
def corr_calote(rho, m=2401): w, p = cond(rho, m); return ((w * p * p).sum() - PD ** 2) / (PD * (1 - PD))
a, b = 0., .9
for _ in range(60):
    r = (a + b) / 2
    if corr_calote(r) < RD: a = r
    else: b = r
print('correlacao latente equivalente a %.0f%% entre calotes: %.3f%%' % (RD * 100, r * 100))
for m in (2401, 4801):
    w, p = cond(r, m); P = np.array([math.comb(N, k) * (w * p ** k * (1 - p) ** (N - k)).sum() for k in range(N + 1)]); F = P.cumsum(); q = int(np.argmax(F >= C))
    print('gaussiana, %d pontos: media %.4f; quantil %.2f; acumulada em 12,60/13,05/13,50: %s' % (m, (P * np.arange(N + 1)).sum() * U, q * U, ' '.join('%.4f%%' % (F[k] * 100) for k in (28, 29, 30))))
s = 1 / RD - 1; al, be = PD * s, (1 - PD) * s; lb = lambda x, y: math.lgamma(x) + math.lgamma(y) - math.lgamma(x + y)
B = np.array([math.comb(N, k) * math.exp(lb(k + al, N - k + be) - lb(al, be)) for k in range(N + 1)]); print('beta-binomial: quantil %.2f; P(2 calotes) %.2f%%' % (int(np.argmax(B.cumsum() >= C)) * U, B[2] * 100))
