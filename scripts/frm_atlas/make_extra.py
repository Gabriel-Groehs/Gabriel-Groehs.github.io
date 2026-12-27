"""Entrada das questoes extras (-Q3 e -Q4) de um grupo de leituras.
Uso: python -P make_extra.py FRM_4-6 FRM-4 FRM-5 FRM-6   ->  extra/in_FRM_4-6.json
Posicao da certa: sorteio com semente fixa, equilibrado entre as quatro. Dificuldade: 1 (20%), 2 (55%), 3 (25%)."""
import json, sys, re, glob, os, random
H = os.path.dirname(os.path.abspath(__file__)); J = lambda p: json.load(open(os.path.join(H, p), encoding='utf-8'))
out, codes = sys.argv[1], sys.argv[2:]
hb = open(os.path.join(H, '..', '..', 'frm_atlas_v2.html'), encoding='utf-8').read()
R = {r['c']: r for r in json.loads(re.search(r'(?ms)^<script\b[^>]*\bid="frm27-data"[^>]*>(.*?)</script>', hb).group(1))['readings']}
N, B = J('notes.json'), J('qbank.json'); X = {}
for p in glob.glob(os.path.join(H, 'blind', 'out_*.json')):
    for q in json.load(open(p, encoding='utf-8')): X.setdefault(q['id'].rsplit('-Q', 1)[0], []).append(q)
slim = lambda q: {'stem': q['stem_en'], 'options': [o['en'] if isinstance(o, dict) else o for o in q['options']], 'correct': q.get('correct'), 'kind': q.get('kind')}
rows = []
for c in codes:
    assert len(N[c]) == len(R[c]['o']) == len(B[c]), c
    for i, o in enumerate(R[c]['o']):
        lo = 'FRM27-%s-LO%d' % (c, i + 1); b = B[c][i]; b = b if isinstance(b, list) else [b]
        for k in (3, 4): rows.append({'id': '%s-Q%d' % (lo, k), 'lo_id': lo, 'reading': R[c]['t'], 'objective': o['t'], 'study_note': N[c][i], 'existing_questions': [slim(q) for q in b + X.get(lo, [])]})
rnd = random.Random(out); n = len(rows)
pos = [i % 4 for i in range(n)]; rnd.shuffle(pos); dif = ([1] * round(n * .2) + [3] * round(n * .25)); dif += [2] * (n - len(dif)); rnd.shuffle(dif)
for r, p, d in zip(rows, pos, dif): r['correct_position'], r['difficulty'] = p, d
f = os.path.join(H, 'extra', 'in_%s.json' % out); json.dump(rows, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(os.path.basename(f), n, {c: len(R[c]['o']) for c in codes})
