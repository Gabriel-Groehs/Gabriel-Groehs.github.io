"""Monta o Atlas Quantitativo Bancário (atlas_quantitativo_bancario.html, arquivo único) com o motor do Deep Learning Atlas.

Uso:  python scripts/bank_atlas/build.py [--out <arquivo>]
O que entra em cada parte, de onde vem cada laboratório e as referências corrigidas ficam em catalogo.py.
Nenhum laboratório é copiado: o build lê as fontes de scripts/deep_learning, scripts/fin_atlas, scripts/llm_atlas,
scripts/video_modelos/atlas e assets/ts-atlas-lab. Melhorou lá, basta rodar o build aqui.
"""
import argparse, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DLSRC, SRC = ROOT / 'scripts/deep_learning/src', HERE / 'src'
VID, TSL = ROOT / 'scripts/video_modelos/atlas', ROOT / 'assets/ts-atlas-lab'
sys.path.insert(0, str(HERE))
import catalogo as cat  # noqa: E402

OUT, NAME = 'atlas_quantitativo_bancario.html', 'Atlas Quantitativo Bancário'
ROMAN = 'I II III IV V VI VII VIII IX X XI XII'.split()
TIPOS = [('est', 'Estatística e econometria'), ('st', 'Séries e volatilidade'), ('bay', 'Bayesiano'), ('sim', 'Estrutural e simulação'),
         ('fin', 'Finanças, balanço e capital'), ('ml', 'Machine learning'), ('dl', 'Deep learning'), ('fm', 'Transformers e modelos fundacionais')]
SOURCES = {'bank': [VID / 'bancario/models'], 'guia': [VID / 'guia/models'], 'fin': [ROOT / 'scripts/fin_atlas/src/models'], 'dl': [DLSRC / 'models'],
           'llm': [ROOT / 'scripts/llm_atlas/src/models'], 'lora': [VID / 'llm/models'], 'novo': [SRC / 'models']}
rd = lambda p: pathlib.Path(p).read_text(encoding='utf-8')
js = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')


def sub1(text, old, new, what):
    if text.count(old) != 1:
        raise SystemExit(f'{what} mudou; esperava 1 ocorrência de: {old[:90]}  (achei {text.count(old)})')
    return text.replace(old, new)


def ts_lab(f):
    """Laboratório do atlas de Séries Temporais, com ajustes de texto que só valem aqui (a letra deste atlas é maior)."""
    t = rd(f)
    if f.name == 'labs-dl-mlp.js':
        t = sub1(t, "`canal ${i + 1} · μ = ${nf(R.out[i].r.m, 0)}`", "`μ${'₁₂₃'[i]} = ${nf(R.out[i].r.m, 0)}`", 'labs-dl-mlp.js (PatchTST)')
    return t


def ficha_data():
    """Uma entrada por modelo: nome, parte, tipo, aplicações, textos bancários, referência e origem do laboratório."""
    base = {m['id']: m for m in json.loads(rd(VID / 'bancario/source_models.json'))}
    tags = json.loads(rd(SRC / 'tags.json'))
    out, n = [], 0
    for fam, _, _, _, ids in cat.PARTS:
        for mid in ids.split():
            n += 1
            lab = cat.LAB.get(mid)
            if mid.startswith('x_'):
                name, tg, use = cat.EXTRAS[mid]
                e = dict(id=mid[2:], name=name, fam=fam, tipo=cat.tipo(mid, fam, ''), apps=cat.apps(tg.split()), tags=tg.split(), banco=use, lab=lab, ord=n, extra=1)
            else:
                m = base.pop(mid)
                ref, url = cat.REFS.get(mid, (m['source'], m['sourceUrl']))
                src = m['source']
                y = re.search(r'\((\d{4})\)', ref) or re.search(r'\b(1[6-9]\d\d|20\d\d)\b', ref)
                au = re.split(r'\s*\(\d{4}\)', src)[0].strip(' ,;')
                e = dict(id=mid, name=m['name'], fam=fam, tipo=cat.tipo(mid, fam, m['family']), apps=cat.apps(tags[mid]), tags=tags[mid], metodo=m['family'],
                         concept=m['concept'], banco=m['application'], ref=ref, url=url, year=int(y.group(1)) if y else None, authors=au, lab=lab, ord=n)
                if mid in cat.AUTORES:
                    e['authors'] = cat.AUTORES[mid]
                    if 'canonical' in ref:
                        e['ref'] = cat.AUTORES[mid]
                if not lab:
                    e['tex'] = cat.TEX[mid]
            out.append(e)
    if base:
        raise SystemExit('modelos fora das partes: ' + ', '.join(base))
    return out


def engine_js():
    e = rd(DLSRC / 'engine.js')
    e = sub1(e, 'Deep Learning Models Atlas · Gabriel Groehs', NAME + ' · Gabriel Groehs', 'engine.js')
    i = e.find('function coverArt(){'); j = e.find('  svg.innerHTML = s;\n}', i)
    if i < 0 or j < 0:
        raise SystemExit('engine.js mudou; não achei coverArt()')
    e = e[:i] + rd(SRC / 'capa.js') + e[j + len('  svg.innerHTML = s;\n}'):]
    e = sub1(e, "calc:'Cálculo exato'}", "calc:'Cálculo exato', exec:'Executado no navegador'}", 'engine.js (procedência)')
    e = sub1(e, "const cardDefs = [['O que é', C.oque, '#1c4a77'],", "const cardDefs = [['No banco', C.banco, '#b8902f'], ['O que é', C.oque, '#1c4a77'],", 'engine.js (fichas)')
    e = sub1(e, "svg.setAttribute('viewBox', m.vb||'0 0 960 440');", "svg.setAttribute('class', m.svgClass||'dsvg'); svg.setAttribute('viewBox', m.vb||'0 0 960 440');", 'engine.js (diagrama)')
    e = sub1(e, "window.addEventListener('hashchange', ()=>load(location.hash.slice(1)));", "window.addEventListener('hashchange', ()=>DL.route(location.hash.slice(1)));", 'engine.js (rota)')
    e = sub1(e, "load(location.hash.slice(1) || (ORDER[0]&&ORDER[0].id));", "DL.go = go; DL.stop = stop; DL.order = ORDER; DL.openOv = openOv; DL.closeOv = closeOv; DL.route(location.hash.slice(1));", 'engine.js (início)')
    # dois pontos iguais em uma seta davam divisão por zero (NaN) e a seta sumia, como no Transformer
    e = sub1(e, "const ax=cx-(cx-px)/l1*rr", "if (!l1||!l2) continue; const ax=cx-(cx-px)/l1*rr", 'engine.js (setas)')
    # teclas de passo só valem com um modelo aberto; número de três dígitos no sumário; ponto cheio = laboratório
    e = sub1(e, "if ($('.overlay.on')) return;", "if ($('.overlay.on') || document.body.classList.contains('home')) return;", 'engine.js (teclado)')
    i = e.find('function renderMenu(){'); j = e.find('\n', e.find('function markActive(){', i))
    if i < 0 or j < i:
        raise SystemExit('engine.js mudou; não achei renderMenu()/markActive()')
    e = e[:i] + rd(SRC / 'menu.js') + e[j:]
    i = e.find('function openTimeline(){'); j = e.find('/* ---------- capa animada', i)
    if i < 0 or j < 0:
        raise SystemExit('engine.js mudou; não achei openTimeline()')
    e = e[:i] + rd(SRC / 'linha.js') + '\n' + e[j:]
    return e


def ts_core():
    """Só o núcleo de lab.js (peças do diagrama, números e gráfico); a página e a barra lateral de lá ficam de fora."""
    t = rd(TSL / 'lab.js')
    i, j = t.find('/* ---------- montagem de um laboratório ---------- */'), t.find('function fmHTML(rows){')
    if i < 0 or j < i:
        raise SystemExit('lab.js mudou; não achei o fim do núcleo')
    return (t[:j] + "\nLAB._getR = getR; LAB._chart = buildChart; LAB._pts = lpts; LAB.rich = rich;\n})();\n")


def ts_css():
    t = re.sub(r'/\*.*?\*/', '', rd(TSL / 'lab.css'), flags=re.S)
    keep = [r for r in re.findall(r'[^{}]+\{[^{}]*\}', re.sub(r'@(?:media|keyframes)[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}', '', t))
            if re.search(r'\.lab-(svg|chart)\b', r.split('{')[0]) and '.settled' not in r and 'lab-qa' not in r or r.strip().startswith(':root')]
    glow = re.search(r'@keyframes labGlow\{.*\}\}', t)
    return '\n'.join(r.strip() for r in keep) + '\n' + (glow.group(0) if glow else '')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=None); a = ap.parse_args()
    F = ficha_data()
    need = {}
    for e in F:
        if e['lab']:
            ns, i = e['lab'].split(':'); need.setdefault(ns, set()).add(i)
    code, missing = [], []
    for ns, dirs in SOURCES.items():
        want = set(need.get(ns, ()))
        for f in sorted(x for d in dirs if d.exists() for x in d.glob('*.js')):
            if not want:
                break
            t = rd(f); ids = set(re.findall(r"(?:DL\.model|KIT\.lab)\(\{\s*id\s*:\s*'([^']+)'", t))
            if ids & want:
                want -= ids
                code.append(f'/* ---- {f.relative_to(ROOT).as_posix()} ---- */\nDL._ns = "{ns}";\ntry {{\n{t}\n}} catch (e) {{ console.error("{f.name} não carregou:", e && e.stack || e); }}')
        missing += [f'{ns}:{i}' for i in want]
    ts_files = [f for f in sorted(TSL.glob('labs-*.js')) if any(re.search(rf"^\s*id:'{re.escape(i)}'", rd(f), re.M) for i in need.get('ts', ()))]
    if missing:   # laboratório ainda não escrito: o modelo cai para ficha e o build avisa
        print('  aviso: laboratórios não encontrados ->', ', '.join(sorted(missing)))
        for e in F:
            if e['lab'] in missing:
                e['lab'] = None
                e['tex'] = cat.TEX.get(e['id'], r'\text{%s}' % e['name'])

    css = rd(DLSRC / 'style.css').replace('svg.dsvg', 'svg:is(.dsvg,.dsvgx)') + '\n' + rd(DLSRC / 'fit.css').replace('svg.dsvg', 'svg:is(.dsvg,.dsvgx)') + '\n' + ts_css() + '\n' + rd(SRC / 'bank.css')
    shell = rd(DLSRC / 'shell.html')
    for old, new in [
        ('<span>Deep Learning · Atlas técnico</span>', '<span>Atlas técnico</span>'),
        ('<h1>Deep Learning <em>Models</em> Atlas</h1>', '<h1>Atlas <em>Quantitativo</em> Bancário</h1>'),
        ('<p class="subtitle">Diagramas técnicos, fórmulas termo a termo e resultados animados dos principais modelos</p>', '<p class="subtitle">Da regressão aos LLMs: diagramas técnicos, fórmulas termo a termo e resultados animados</p>'),
        ('<h2>Linha do tempo do Deep Learning</h2>', '<h2>Linha do tempo da modelagem bancária</h2>'),
        ('<button type="button" class="sideBtn" id="tlBtn">', '<button type="button" class="sideBtn mapaBtn" id="mapaBtn">Mapa do atlas</button>\n    <button type="button" class="sideBtn" id="tlBtn">'),
        ('placeholder="Buscar modelo, autor ou ano…"', 'placeholder="Buscar: PD, LGD, GARCH, IFRS 9…"'),
        ('<main class="stage" id="stage">', '<main class="stage" id="stage">\n<section class="home" id="home" hidden></section>'),
        ('  <div class="sectionH"><span>Ficha do modelo</span>', '  <div class="fichaSec" id="fichaSec" hidden></div>\n  <div class="sectionH"><span>Ficha do modelo</span>'),
    ]:
        shell = sub1(shell, old, new, 'shell.html')
    shell += '\n<div class="overlay" id="cmpOv" role="dialog" aria-modal="true" aria-label="Comparador"><div class="ovPanel"><button class="close" data-close aria-label="Fechar">×</button><span class="kick">Lado a lado</span><h2>Comparador de modelos</h2><div id="cmpBody"></div></div></div>\n'

    parts = [dict(k=k, n=ROMAN[i], t=t, c=c, d=d) for i, (k, t, c, d, _) in enumerate(cat.PARTS)]
    conf = ('DL.FAMS = ' + js(parts) + ';\nDL.TIPOS = ' + js([dict(k=k, t=t) for k, t in TIPOS]) + ';\nDL.APPS = ' + js([dict(k=k, t=t, c=c) for k, t, c, _ in cat.APPS])
            + ';\nDL.CAT = ' + js(F) + ';\n')
    scripts = ['window.DD = {rich:s => String(s ?? "").split(/(\\$[^$]+\\$)/).map(p => p.length > 2 && p[0] === "$" && p[p.length-1] === "$" ? katex.renderToString(p.slice(1,-1), {throwOnError:false, strict:"ignore"}) : p.replace(/\\*\\*([^*]+)\\*\\*/g, "<b>$1</b>")).join("")};',
               rd(DLSRC / 'books.js'), rd(ROOT / 'scripts/fin_atlas/src/books.js'), engine_js(), conf, rd(SRC / 'atlas.js'), rd(SRC / 'kit.js'),
               *code, rd(TSL / 'dados-macro.js'), ts_core(), *[f'/* ---- assets/ts-atlas-lab/{f.name} ---- */\n{ts_lab(f)}' for f in ts_files], rd(SRC / 'ts_adapter.js'), rd(SRC / 'home.js'),
               'DL.fechaCatalogo();']
    n_lab, n_src = sum(1 for e in F if e['lab']), len({e['lab'] for e in F if e['lab']})
    desc = f'Atlas interativo de modelagem bancária e financeira: {len(F)} modelos de PD, LGD, EAD, mercado, liquidez, ALM, econometria, séries temporais, deep learning e LLMs, com diagramas técnicos, fórmulas termo a termo e resultados animados.'
    head = f'''<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<!-- GERADO por scripts/bank_atlas/build.py: edite as fontes, não este arquivo -->
<meta property="og:title" content="{NAME} — Gabriel Groehs">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="description" content="{desc}">
<meta name="author" content="Gabriel Groehs">
<title>{NAME} — Gabriel Groehs</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;0,700;1,500;1,600;1,700&family=Source+Code+Pro:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous">
<style>
{css}
</style>
<script id="page-inspection-shortcuts">
{(ROOT / 'assets/page-inspection-shortcuts.js').read_text(encoding='utf-8').rstrip()}
</script>
</head>
<body>
'''
    body = shell + '\n<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>\n<script>\n' + '\n'.join(scripts)
    body += "\nif (document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>DL.init()); else DL.init();\n" + rd(DLSRC / 'fit.js') + '\n</script>\n</body></html>\n'
    o = pathlib.Path(a.out) if a.out else ROOT / OUT
    o.write_text(head + body, encoding='utf-8', newline='\n')
    print(f'{o.name}: {len((head + body).encode()) / 1e6:.2f} MB · {len(F)} modelos · {n_lab} com laboratório ({n_src} laboratórios distintos) · {len(F) - n_lab} fichas')


if __name__ == '__main__':
    main()
