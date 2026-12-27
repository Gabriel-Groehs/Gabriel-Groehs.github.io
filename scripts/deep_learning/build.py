"""Monta deep_learning.html (arquivo único) a partir de scripts/deep_learning/src.

Uso:  python scripts/deep_learning/build.py
Ordem: estilo -> casca HTML -> KaTeX -> books.js -> engine.js -> models/*.js (ordem alfabética) -> init -> fit.js.
fit.css/fit.js (enquadramento numa tela) também são usados pelos atlas de finanças (scripts/fin_atlas).
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(__file__).resolve().parent / 'src'
OUT = ROOT / 'deep_learning.html'

def read(p):
    return (SRC / p).read_text(encoding='utf-8')

def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(OUT), help='arquivo de saída (padrão: deep_learning.html na raiz)')
    ap.add_argument('--models', default='*.js', help='glob dos modelos a incluir (ex.: "20_cnn_*.js")')
    args = ap.parse_args()
    out = pathlib.Path(args.out)
    css = read('style.css') + '\n' + read('fit.css')   # fit: diagrama, fórmulas e gráfico numa tela só
    shell = read('shell.html')
    js = [read('books.js'), read('engine.js')]
    models = sorted((SRC / 'models').glob(args.models))
    for m in models:
        js.append(f'/* ---- models/{m.name} ---- */\n' + m.read_text(encoding='utf-8'))
    desc = ('Atlas interativo dos principais modelos de deep learning — perceptron, CNNs, RNNs, LSTM, '
            'Transformers, modelos generativos, GNNs, séries temporais e RL — com diagrama técnico animado, '
            'fórmula termo a termo, gráfico de resultado e livros de referência.')
    head = f'''<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Deep Learning Models Atlas — Gabriel Groehs">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="description" content="{desc}">
<meta name="author" content="Gabriel Groehs">
<title>Deep Learning Models Atlas — Gabriel Groehs</title>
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
    body = shell + '\n<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>\n'
    body += '<script>\n' + '\n'.join(js) + '\n'
    body += "if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>DL.init()); else DL.init();\n"
    body += read('fit.js') + '\n</script>\n</body></html>\n'
    html = head + body
    out.write_text(html, encoding='utf-8', newline='\n')
    n = len(re.findall(r'DL\.model\(\{', html))
    print(f'{out.name}: {len(html)/1024:.0f} KB, {n-1} modelos, {len(models)} arquivos de modelos')

if __name__ == '__main__':
    main()
