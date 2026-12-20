"""Monta o estúdio de vídeo vertical do laboratório "Modelos em execução" do Time Series Atlas.

  python build_ts.py --out <dir>/studio_ts.html

Usa sem modificar: assets/ts-atlas-lab/lab.js + labs-*.js + lab.css, o ts-lib (TS.rng, TS.normInv...)
embutido em time_series_atlas.html (para os números serem idênticos aos do atlas) e as referências dos
tópicos (T('chave',{... refs, books})) para a referência do encerramento.
"""
import argparse, json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ST = HERE / 'studio'
LABDIR = ROOT / 'assets' / 'ts-atlas-lab'
ATLAS = ROOT / 'time_series_atlas.html'
ORDER = ['labs-estat.js', 'labs-estat-es.js', 'labs-econ.js', 'labs-estados.js', 'labs-regdin.js', 'labs-ml.js',
         'labs-dl-seq.js', 'labs-dl-mlp.js', 'labs-dl-trf.js']
CIT = re.compile(r'\((1[89]\d\d|20\d\d)[a-z]?\)')


def jsstr(src, i):
    """lê um literal JS entre aspas simples a partir de src[i] == "'"; devolve (texto, fim)."""
    assert src[i] == "'"
    out, j = [], i + 1
    while j < len(src):
        c = src[j]
        if c == '\\':
            out.append(src[j + 1]); j += 2; continue
        if c == "'":
            return ''.join(out), j + 1
        out.append(c); j += 1
    return ''.join(out), j


def ts_lib(html):
    m = re.search(r'<script>\s*(/\* ---- ts-lib.*?)</script>', html, re.S)
    if not m:
        raise SystemExit('ts-lib não encontrado em time_series_atlas.html')
    return m.group(1)


def books(html):
    m = re.search(r'DD\.books=\{(.*?)\n\};', html, re.S)
    out = {}
    if not m:
        return out
    for bm in re.finditer(r"^\s*([a-zA-Z0-9_]+):\{t:'", m.group(1), re.M):
        k = bm.group(1)
        seg = m.group(1)[bm.end() - 1:bm.end() + 1200]
        t, e = jsstr(seg, 0)
        am = re.search(r"a:'", seg[e:])
        a = jsstr(seg, e + am.end() - 1)[0] if am else ''
        ym = re.search(r'y:(\d{4})', seg)
        pm = re.search(r"p:'", seg[e:])
        p = jsstr(seg, e + pm.end() - 1)[0] if pm else ''
        out[k] = {'t': t, 'a': a, 'y': ym.group(1) if ym else '', 'p': p}
    return out


def topic_refs(html):
    """{chave: {'refs': [t...], 'books': [k...]}} a partir de T('chave',{...})."""
    out = {}
    starts = [(m.group(1), m.start()) for m in re.finditer(r"\bT\('([A-Za-z0-9_\-]+)',\{", html)]
    for n, (k, s) in enumerate(starts):
        e = starts[n + 1][1] if n + 1 < len(starts) else len(html)
        body = html[s:e]
        refs = []
        rm = re.search(r'refs:\[', body)
        if rm:
            for tm in re.finditer(r"\{t:'", body[rm.end():rm.end() + 6000]):
                refs.append(jsstr(body, rm.end() + tm.end() - 1)[0])
        bks = re.findall(r"\['([a-z0-9_]+)'\s*,", (re.search(r'books:\[(.*?)\]\]', body, re.S) or [None, ''])[1] if re.search(r'books:\[', body) else '')
        out[k] = {'refs': refs, 'books': bks}
    return out


def lab_topics():
    out = {}
    for f in ORDER:
        src = (LABDIR / f).read_text(encoding='utf-8')
        for m in re.finditer(r"LAB\.add\(\{\s*id:'([^']+)'(.{0,400}?)topics:\[([^\]]*)\]", src, re.S):
            out[m.group(1)] = re.findall(r"'([^']+)'", m.group(3))
    return out


def ref_for(lab_id, topics, T, B):
    cands = []
    for k in topics:
        t = T.get(k)
        if not t:
            continue
        cands += [r for r in t['refs'] if CIT.search(r)]
    if cands:
        return cands[0]
    for k in topics:
        t = T.get(k)
        if t and t['books'] and t['books'][0] in B:
            b = B[t['books'][0]]
            return f"{b['a']} ({b['y']}). {b['t']}. {b['p']}."
    for k in topics:
        t = T.get(k)
        if t and t['refs']:
            return t['refs'][0]
    return ''


def css_blocks(css):
    """blocos de topo (seletor, bloco) respeitando chaves aninhadas"""
    out, i = [], 0
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    n = len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        sel, depth, k = css[i:j].strip(), 1, j + 1
        while k < n and depth:
            depth += {'{': 1, '}': -1}.get(css[k], 0)
            k += 1
        out.append((sel, css[i:k].strip()))
        i = k
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--theme', choices=['dark', 'light'], default='dark', help='light = V04 (claro, diagrama/fórmula/gráfico empilhados)')
    ap.add_argument('--i18n', default=str(pathlib.Path(__file__).parent / 'atlas' / 'i18n' / 'ts.en.json'))
    a = ap.parse_args()
    html = ATLAS.read_text(encoding='utf-8')
    T, B, LT = topic_refs(html), books(html), lab_topics()
    refs = {lid: ref_for(lid, tops, T, B) for lid, tops in LT.items()}
    miss = [k for k, v in refs.items() if not v]
    rich = r"""window.DD = window.DD || {};
(function(){
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function tex(src, display){ if (window.katex){ try { return katex.renderToString(src, {displayMode:!!display, throwOnError:false, strict:'ignore'}); } catch(e){} } return `<code>${esc(src)}</code>`; }
function rich(s){ const math = []; let t = String(s||'').replace(/\$([^$]+)\$/g, (m,x) => { math.push(x); return '' + (math.length-1) + ''; });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(>"“])\*([^*\s][^*]*?)\*(?=[\s.,;:)!?<"”]|$)/g, '$1<i>$2</i>');
  return t.replace(/(\d+)/g, (m,i) => tex(math[+i], false)); }
DD.tex = tex; DD.rich = rich;
})();"""
    palette = "LAB.COLS.splice(0, LAB.COLS.length, '#3f86d6','#e0703f','#1fae7c','#d9a441','#d65088','#8a78d6','#2fa3b8');"
    js = [(ST / 'darkmap.js').read_text(encoding='utf-8'), ts_lib(html), rich,
          (LABDIR / 'lab.js').read_text(encoding='utf-8'), palette if a.theme == 'dark' else '']
    for f in ORDER:
        js.append(f'/* ---- {f} ---- */\n' + (LABDIR / f).read_text(encoding='utf-8'))
    js.append('window.TSREF = ' + json.dumps(refs, ensure_ascii=False) + ';')
    if a.theme == 'light':
        js.append("window.VTHEME = 'light';")
        if a.i18n and pathlib.Path(a.i18n).exists():
            js.append('window.VEN = ' + pathlib.Path(a.i18n).read_text(encoding='utf-8').strip() + ';')
    js.append((ST / 'core.js').read_text(encoding='utf-8'))
    js.append((ST / 'ts.js').read_text(encoding='utf-8'))
    dark = (ST / 'dark_ts.css').read_text(encoding='utf-8')
    if a.theme == 'light':
        # do tema escuro só a diagramação (fórmula, linha ao vivo, leituras); as cores ficam as nativas do atlas
        lay = [blk for sel, blk in css_blocks(dark) if sel.startswith(('.ts-host', '.res ', '.fm ', '.v.ts .fm'))]
        css = ((LABDIR / 'lab.css').read_text(encoding='utf-8') + '\n' + (ST / 'studio.css').read_text(encoding='utf-8') + '\n' + '\n'.join(lay) + '\n'
               + '\n'.join(f.read_text(encoding='utf-8') for f in sorted(ST.glob('light*.css'))))
    else:
        css = (LABDIR / 'lab.css').read_text(encoding='utf-8') + '\n' + (ST / 'studio.css').read_text(encoding='utf-8') + '\n' + dark
    page = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=540">
<title>Estúdio de vídeo — Time Series Atlas (laboratório)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;0,700;1,500;1,600;1,700&family=Source+Code+Pro:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=block" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous">
<style>
{css}
</style></head><body>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
<script>
{chr(10).join(js)}
</script></body></html>
'''
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding='utf-8', newline='\n')
    print(f'{out}: {out.stat().st_size // 1024} KB, {len(LT)} labs, refs ausentes: {miss}')


if __name__ == '__main__':
    main()
