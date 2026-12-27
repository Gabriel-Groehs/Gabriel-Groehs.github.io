"""Valida e embute as lições (data/*.json) no frm_atlas_v2.html. Idempotente.
python -P embed_deep.py            valida tudo e embute
python -P embed_deep.py --check X  só valida os códigos citados"""
import json, math, re, sys, glob, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..')); HTML = os.environ.get('FRM_HTML') or os.path.join(ROOT, 'candidato_nao_definido.html')
los = {r['code']: len(r['los']) for f in glob.glob(os.path.join(HERE, '..', 'study', 'in_?.json')) for r in json.load(open(f, encoding='utf-8'))}
cdf = lambda x: .5 * (1 + math.erf(x / math.sqrt(2)))
def inv(p):
    if not 0 < p < 1: return float('nan')
    a, b = -9., 9.
    for _ in range(70):
        m = (a + b) / 2
        if cdf(m) < p: a = m
        else: b = m
    return (a + b) / 2
ENV = dict(N=cdf, n=lambda x: math.exp(-x * x / 2) / math.sqrt(2 * math.pi), Ninv=inv, exp=math.exp, ln=math.log, sqrt=math.sqrt, abs=abs, max=max, min=min, floor=math.floor, pi=math.pi, iff=lambda c, a, b: a if c else b, __builtins__={})
ev = lambda e, v: e if isinstance(e, (int, float)) else eval(e, ENV, dict(v))
BAD = re.compile(r'\b(for|lambda|if|else|and|or|not|in|math)\b|//|-\d[\d.]*\s*\*\*|(?<![\w)])-\w+\s*\*\*')
BAN = ['é importante notar', 'vale ressaltar', 'cabe destacar', 'neste capítulo', 'em resumo', 'it is important to note', 'in this chapter', 'in summary', 'delve']
def check(d):
    P = []; c = d['code']; W = {'en': 0, 'pt': 0}
    def bi(o, where, mn=1):
        for k in ('en', 'pt'):
            t = (o or {}).get(k) if isinstance(o, dict) else o
            if not t or len(str(t).split()) < mn: P.append(f'{where}: falta/curto {k}')
            else:
                W[k] += len(str(t).split())
                if str(t).count('**') % 2 or str(t).count('$') % 2: P.append(f'{where}: ** ou $ ímpar {k}')
                for b in BAN:
                    if b in str(t).lower(): P.append(f'{where}: "{b}"')
    def tex(t, where):
        if t.count('{') != t.count('}'): P.append(f'{where}: chaves')
        for cmd in re.findall(r'\\([a-zA-Z]+)', t):
            if cmd not in ('frac', 'sqrt', 'text', 'sum', 'int', 'prod', 'hat', 'bar'): P.append(f'{where}: comando \\{cmd} não suportado')
    def expr(e, v, where, finite=True):
        if isinstance(e, str) and BAD.search(e): P.append(f'{where}: expressão não portável: {e}')
        try:
            y = ev(e, v)
            if finite and not math.isfinite(y): P.append(f'{where}: não finito')
            return y
        except Exception as x: P.append(f'{where}: {x}'); return float('nan')
    bi(d['intro'], 'intro', 50); cov = set()
    for i, s in enumerate(d['sections']):
        w = f'S{i+1}'; bi(s['h'], w); bi(s['body'], w + ' body', 110); cov |= set(s.get('los', []))
        if not s.get('optional'): bi(s.get('exam'), w + ' exam', 8)
        if s.get('after'): bi(s['after'], w + ' after')
        for f in s.get('formulas', []):
            wf = f'{w} "{f["name"]["en"]}"'; tex(f['tex'], wf); bi(f['name'], wf)
            ids = set(re.findall(r'@([A-Za-z0-9]+)\{', f['tex'])); on = {x for st in f['steps'] for x in st.get('on', [])}
            if ids - on: P.append(f'{wf}: termos sem explicação {ids - on}')
            if on - ids: P.append(f'{wf}: passo cita termo inexistente {on - ids}')
            if len(f['steps']) < 3: P.append(f'{wf}: menos de 3 passos')
            for st in f['steps']: bi(st['h'], wf); bi(st['t'], wf + ' passo', 14); tex(st.get('tex', ''), wf)
            k = f.get('calc')
            if k:
                v = {q['id']: q['val'] for q in k['vars']}; y = expr(k['expr'], v, wf)
                if abs(y - k['ans']) > .002 * max(abs(k['ans']), 1e-9): P.append(f'{wf}: ans {k["ans"]} != {y}')
                for q in k['vars']:
                    bi(q['name'], wf)
                    if not q['min'] <= q['val'] <= q['max']: P.append(f'{wf}: {q["id"]} fora da faixa')
                    for x in (q['min'], (q['min'] + q['max']) / 2, q['max']): expr(k['expr'], {**v, q['id']: x}, f'{wf} {q["id"]}={x}')
                for q in k.get('compare', []): expr(q['expr'], v, wf + ' compare'); bi(q['name'], wf)
                aux = {a['id'] for a in k.get('aux', [])}
                for a in k.get('aux', []): expr(a['expr'], v, wf + ' aux')
                for p in re.findall(r'\{\{(\w+)\}\}', k.get('num', '')):
                    if p != 'out' and p not in v and p not in aux: P.append(f'{wf}: num cita {p}')
                bi(k.get('read'), wf + ' read', 20); bi(k['out']['name'], wf)
        for g in s.get('figs', []):
            wg = f'{w} fig "{g["title"]["en"]}"'; bi(g['title'], wg); bi(g.get('read'), wg + ' read', 15)
            if g['type'] == 'xy':
                v = {q['id']: q['val'] for q in g.get('params', [])}; a, b = ev(g['x']['min'], v), ev(g['x']['max'], v)
                if len(g['curves']) > 3: P.append(f'{wg}: mais de 3 curvas')
                for cu in g['curves']:
                    ys = [expr(cu['expr'], {**v, 'x': a + (b - a) * t / 20}, wg, 0 < t < 20) for t in range(21)]
                    if max(ys) - min(ys) == 0 and not cu.get('flat'): P.append(f'{wg}: curva constante (use "flat":true se for proposital)')
                for q in g.get('vlines', []): expr(q['at'], v, wg)
                for q in g.get('points', []): expr(q['x'], v, wg); expr(q['y'], v, wg)
            elif g['type'] == 'bars':
                for z in g['series']:
                    if len(z['vals']) != len(g['cats']): P.append(f'{wg}: tamanhos')
            elif g['type'] == 'table':
                if any(len(r) != len(g['head']) for r in g['rows']): P.append(f'{wg}: colunas')
            elif g['type'] == 'flow':
                for z in g['nodes']: bi(z['h'], wg); bi(z['t'], wg)
            else: P.append(f'{wg}: tipo {g["type"]}')
    miss = set(range(1, los[c] + 1)) - cov
    if miss: P.append(f'LOs sem seção: {sorted(miss)}')
    if cov - set(range(1, los[c] + 1)): P.append('LO inexistente citado')
    for r in d['refs']:
        bi(r.get('why'), 'ref ' + r['cite'][:30])
        if not re.search(r'\((\d{4})\)', r['cite']): P.append('ref sem ano: ' + r['cite'])
        if re.search(r'\bpp?\.\s*\d', r['cite']): P.append('ref com página')
    ok = f'{c}: EN {W["en"]} palavras, PT {W["pt"]}, {len(d["sections"])} seções, {sum(len(s.get("formulas", [])) for s in d["sections"])} fórmulas, {sum(len(s.get("figs", [])) for s in d["sections"])} figuras'
    if W['en'] < 1400: P.append(f'texto curto: {W["en"]} palavras EN')
    return ok, P
def main():
    only = sys.argv[2:] if '--check' in sys.argv else None; D = {}; bad = 0
    for f in sorted(glob.glob(os.path.join(HERE, 'data', '*.json'))):
        c = os.path.basename(f)[:-5]
        if only and c not in only: continue
        try: d = json.load(open(f, encoding='utf-8'))
        except Exception as x: print(c, 'JSON inválido', x); bad += 1; continue
        ok, P = check(d); print(ok); [print('   !', p) for p in P]; bad += bool(P); D.update({c: d} if not P else {})
    if only is not None: sys.exit(bool(bad))
    if bad and '--ok-only' not in sys.argv: sys.exit(f'{bad} lições com problema; nada foi gravado')
    doi = os.path.join(HERE, 'doi.json'); doi = json.load(open(doi, encoding='utf-8')) if os.path.exists(doi) else {}
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read().strip()
    blob = '\n'.join([rd('deep.css'), f'<script type="application/json" id="frm27-deep">{J(D)}</script>', f'<script type="application/json" id="frm27-doi">{J(doi)}</script>', rd('deep.js')])
    h = open(HTML, encoding='utf-8', newline='').read()
    for p in [r'<style id="frm2-deep-css">.*?</style>\n?', r'<script type="application/json" id="frm27-(?:deep|doi)">.*?</script>\n?', r'<script id="frm2-deep">.*?</script>\n?', r' ?/\*deep-tests\*/.*?/\*/deep-tests\*/\n']: h = re.sub(p, '', h, flags=re.S)
    # inglês por padrão; chave nova para que a escolha antiga não prevaleça
    h = h.replace('safeStore.get("frm-language","pt")==="en"?"en":"pt"', 'safeStore.get("frm-lang","en")==="pt"?"pt":"en"').replace('safeStore.set("frm-language",lang)', 'safeStore.set("frm-lang",lang)')
    for x, y, n in [("if (state.view !== 'lesson' || state.id !== l.id){ stop", "if (!FRM2.live(l.id)){ stop", 2), ("if (state.view !== 'lesson' || !S.D) return;", "if (!S.D || !S.l || !FRM2.live(S.l.id)) return;", 1), ("if (state.view === 'lesson') fitMath($('content'));", "if (state.view === 'lesson' || $('dpStage')) fitMath($('content'));", 1)]:
        assert h.count(x) in (0, n), x; h = h.replace(x, y); assert h.count(y) == n, y
    # fórmulas dos LOs nas duas línguas (fx.json)
    fx = os.path.join(HERE, 'fx.json')
    if os.path.exists(fx):
        F = json.load(open(fx, encoding='utf-8')); m = re.search(r'(<script type="application/json" id="frm27-notes">)(.*?)(</script>)', h, re.S); N = json.loads(m[2])
        for k0, v in F.items():
            c, i = k0.rsplit('.', 1); N[c][int(i) - 1].update(f=v['pt'], fe=v['en'])
        h = h[:m.start(2)] + J(N) + h[m.end(2):]
    h = h.replace("'<code class=\"lo-f\">' + esc(n.f) + '</code>'", "'<code class=\"lo-f\">' + esc(tr(n.f, n.fe || n.f)) + '</code>'"); assert "n.fe || n.f" in h
    k = h.index(' return {R, ms:performance.now() - t0};'); h = h[:k] + rd('tests_snip.js') + '\n' + h[k:]
    i = h.rindex('</body>'); h = h[:i] + blob + '\n' + h[i:]
    tmp = HTML + '.tmp'; open(tmp, 'w', encoding='utf-8', newline='').write(h); os.replace(tmp, HTML)
    print('gravado', len(h.encode()) // 1024, 'KB;', len(D), 'lições')
main()
