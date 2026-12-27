"""Simula o calendario de estudo da Part I: capacidade x carga por objetivo, no plano do handoff e na proposta.
Uso: python -P plan_sim.py [html]   Peso: LO = 1; LO que manda calcular = 1,5. Sessoes: seg-sex 75 min, sab 120, dom 0. So le arquivos."""
import json, os, re, sys, collections, datetime as D
H = os.path.dirname(os.path.abspath(__file__)); page = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', '..', 'frm_atlas.html')
h = open(page, encoding='utf-8', newline='').read()
R = json.loads(re.search(r'(?ms)^<script\b[^>]*\bid="frm27-data"[^>]*>(.*?)</script>', h).group(1))['readings']
deep = set(json.loads(re.search(r'(?ms)^<script\b[^>]*\bid="frm27-deep"[^>]*>(.*?)</script>', h).group(1)))
B = ['FRM', 'QA', 'FMP', 'VRM']; R = [r for r in R if r['c'].split('-')[0] in B]; W = {}
for r in R: W[r['c']] = sum(1.5 if re.search(r'\b(calculate|compute)\b', o['t'], re.I) else 1 for o in r['o'])
d = lambda s: D.date.fromisoformat(s); cap = lambda x: [75] * 5 + [120, 0]
def minutes(a, b): return sum(([75] * 5 + [120, 0])[(a + D.timedelta(i)).weekday()] for i in range((b - a).days + 1))
PLANS = {'handoff': [('FRM', '2027-01-04', '2027-02-07'), ('QA', '2027-02-08', '2027-03-14'), ('FMP', '2027-03-15', '2027-05-09'), ('VRM', '2027-05-10', '2027-06-27')],
         'proposta': [('FRM', '2027-01-04', '2027-01-24'), ('QA', '2027-01-25', '2027-03-07'), ('FMP', '2027-03-08', '2027-05-09'), ('VRM', '2027-05-10', '2027-06-27')]}
for n, P in PLANS.items():
    print('\n==', n); prev = None
    for b, a, z in P:
        a, z = d(a), d(z); m = minutes(a, z); w = sum(W[r['c']] for r in R if r['c'].startswith(b + '-')); lo = sum(len(r['o']) for r in R if r['c'].startswith(b + '-'))
        assert a.weekday() == 0 and z.weekday() == 6 and (prev is None or a == prev + D.timedelta(1)); prev = z
        print('%-4s %s a %s | %d semanas | %5.1f h | %3d LOs | %.0f min por LO | %.0f min por LO ponderado' % (b, a, z, ((z - a).days + 1) // 7, m / 60, lo, m / lo, m / w))
print('\nmes a mes (proposta): prazo do conteudo = 7 dias antes da semana de estudo (a 1a semana vence em 03/01)')
wk = collections.OrderedDict()
for b, a, z in PLANS['proposta']:
    a, z = d(a), d(z); n = ((z - a).days + 1) // 7; rs = [r for r in R if r['c'].startswith(b + '-')]; tot = sum(W[r['c']] for r in rs); acc = 0
    for r in rs:
        k = min(n - 1, int((acc + W[r['c']] / 2) / tot * n)); acc += W[r['c']]; wk.setdefault(a + D.timedelta(7 * k), []).append(r)
assert sum(len(r['o']) for v in wk.values() for r in v) == 471 and len(wk) == 25
for s, v in wk.items():
    due = max(s - D.timedelta(7), D.date(2027, 1, 3)); miss = [r['c'] for r in v if r['c'] not in deep]
    print(s.strftime('%d/%m'), '| pronto ate', due.strftime('%d/%m'), '|', sum(len(r['o']) for r in v), 'LOs |', ' '.join(r['c'] for r in v), '| falta licao longa:', len(miss))

# ---- versao 2: semanas equilibradas dentro de cada livro, reserva e semanas perdidas ----
def split(rs, n):
    """divide leituras em n semanas seguidas, minimizando a semana mais pesada (programacao dinamica)"""
    w = [W[r['c']] for r in rs]; pre = [0]
    for x in w: pre.append(pre[-1] + x)
    best = {(0, 0): (0, [])}
    for k in range(1, n + 1):
        for j in range(k, len(w) + 1):
            c = [(max(best[k - 1, i][0], pre[j] - pre[i]), best[k - 1, i][1] + [(i, j)]) for i in range(k - 1, j) if (k - 1, i) in best]
            if c: best[k, j] = min(c, key=lambda x: (x[0], sum((pre[b] - pre[a]) ** 2 for a, b in x[1])))
    return best[n, len(w)]
print('\n== v2: semanas equilibradas'); weeks = []
for b, a, z in PLANS['proposta']:
    n = ((d(z) - d(a)).days + 1) // 7; rs = [r for r in R if r['c'].startswith(b + '-')]; mx, cuts = split(rs, n)
    for k, (i, j) in enumerate(cuts): weeks.append((d(a) + D.timedelta(7 * k), rs[i:j]))
assert len(weeks) == 25 and sum(len(r['o']) for _, v in weeks for r in v) == 471
for s, v in weeks: u = sum(W[r['c']] for r in v); print(s.strftime('%d/%m'), '| %2d LOs | %4.1f un | %4.1f min/un |' % (sum(len(r['o']) for r in v), u, 495 / u), v[0]['c'], 'a', v[-1]['c'])
print('\nsemanas perdidas (11/01 e 15/03), sem semana de folga')
for lost in ([], ['2027-01-11'], ['2027-03-15'], ['2027-01-11', '2027-03-15']):
    L = {d(x) for x in lost}; s = d('2027-01-04'); k = 0
    while k < 25:
        if s not in L: k += 1
        s += D.timedelta(7)
    end = s - D.timedelta(1); rest = minutes(end + D.timedelta(1), d('2027-08-12')) / 60
    print(len(lost), 'perdida(s): primeira passada ate', end.strftime('%d/%m'), '| revisao final', rest, 'h | reserva por semana para absorver sem atraso: %.0f min' % (495 * len(lost) / 25))
