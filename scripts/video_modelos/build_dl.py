"""Monta a página-estúdio vertical para modelos no formato DL.model (Deep Learning Atlas
e atlas recriados no mesmo formato). Não altera os fontes do atlas: lê engine/style e
aplica remendos só na cópia do estúdio.

Uso:
  python build_dl.py --out <dir>/dl_studio.html                         (Deep Learning Atlas)
  python build_dl.py --models-dir <pasta> --config <conf.js> --out <arquivo>  (atlas recriado)
Abrir com ?m=<id>&k=0
"""
import argparse, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DLSRC = ROOT / 'scripts' / 'deep_learning' / 'src'
ST = HERE / 'studio'


def css_blocks(css):
    """divide CSS em blocos de topo (seletor, corpo) respeitando chaves aninhadas"""
    out, i, n = [], 0, len(css)
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    n = len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        sel = css[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == '{':
                depth += 1
            elif css[k] == '}':
                depth -= 1
            k += 1
        out.append((sel, css[i:k].strip()))
        i = k
    return out


def diagram_css():
    css = (DLSRC / 'style.css').read_text(encoding='utf-8')
    keep = []
    for sel, block in css_blocks(css):
        if sel.startswith(':root') or '.dsvg' in sel or sel.startswith('@keyframes nuPulse') or sel.startswith('@keyframes dnFlow'):
            keep.append(block)
    return '\n'.join(keep)


def patched_engine(theme='dark'):
    e = (DLSRC / 'engine.js').read_text(encoding='utf-8')
    if theme == 'dark':
        e = e.replace('<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#edf2f7"/>',
                      '<stop offset="0" stop-color="#18283c"/><stop offset="1" stop-color="#0f1a2a"/>')
        e = e.replace('stroke="#9fb1c4" stroke-width="1"/></pattern>', 'stroke="#3d5068" stroke-width="1"/></pattern>')
    else:   # claro e chapado: caixas quase brancas
        e = e.replace('<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#edf2f7"/>',
                      '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f5f7fa"/>')
        # mapa de calor no painel baixo do vídeo: células até 2,4× mais largas que altas (antes, quadradinhos minúsculos)
        hc = 'const cw = Math.min((W-lw-12)/Cc.length, (H-top-10)/R.length), ch = cw;'
        assert hc in e, 'C.heat não encontrado'
        e = e.replace(hc, 'const ch = Math.min((W-lw-12)/Cc.length, (H-top-10)/R.length), cw = Math.min((W-lw-12)/Cc.length, ch*2.4);')
        e = e.replace('o.nums && cw>26', 'o.nums && cw>26 && ch>13')
    fz = "ctx.font = `${wt} ${sz}px ${fam}`;"
    assert fz in e, 'api.font não encontrado'
    e = e.replace(fz, "ctx.font = `${wt} ${sz*(window.VFONTK||1)}px ${fam}`;")
    hook = "DL.state = ()=>({id:cur&&cur.id, k:STEP.k, playing});"
    assert hook in e, 'gancho DL.state não encontrado'
    e = e.replace(hook, hook + "\nDL._mount = i=>{ const cs = (cur&&cur.charts)||[]; if (cs[i]){ chartIdx = i; mountChart(cs[i]); } };\nDL._cur = ()=>cur;")
    return e


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--models-dir', action='append', help='pasta(s) com models/*.js (padrão: Deep Learning Atlas)')
    ap.add_argument('--models', default='*.js')
    ap.add_argument('--files', nargs='*', help='arquivos de modelo exatos (QA)')
    ap.add_argument('--config', help='JS executado depois do motor (VCONF, DL.FAMS...)')
    ap.add_argument('--books', default=str(DLSRC / 'books.js'))
    ap.add_argument('--theme', choices=['dark', 'light'], default='dark', help='light = V03 (claro, diagrama/fórmula/gráfico empilhados)')
    ap.add_argument('--i18n', default=str(pathlib.Path(__file__).parent / 'atlas' / 'i18n' / 'dl.en.json'),
                    help='textos em inglês (legenda bilíngue); vazio desliga')
    a = ap.parse_args()
    dirs = [pathlib.Path(d) for d in (a.models_dir or [str(DLSRC / 'models')])]
    models = []
    if a.files:
        models = [pathlib.Path(f) for f in a.files]
    else:
        for d in dirs:
            models += sorted(d.glob(a.models))
    js = [(ST / 'darkmap.js').read_text(encoding='utf-8'),
          pathlib.Path(a.books).read_text(encoding='utf-8') if a.books else '',
          patched_engine(a.theme)]
    if a.config:
        js.append(pathlib.Path(a.config).read_text(encoding='utf-8'))
    for m in models:
        js.append(f'/* ---- {m.name} ---- */\n' + m.read_text(encoding='utf-8'))
    if a.i18n and pathlib.Path(a.i18n).exists():
        js.append('window.VEN = ' + pathlib.Path(a.i18n).read_text(encoding='utf-8').strip() + ';')
    if a.theme == 'light':
        js.append("window.VTHEME = 'light';")
        outj = pathlib.Path(__file__).parent / 'atlas' / 'outputs' / 'dl.json'
        if outj.exists():   # previsões reais extraídas dos labs do Time Series Atlas
            js.append('window.VOUT = ' + outj.read_text(encoding='utf-8').strip() + ';')
    js.append((ST / 'core.js').read_text(encoding='utf-8'))
    js.append((ST / 'dl.js').read_text(encoding='utf-8'))
    css = diagram_css() + '\n' + (ST / 'studio.css').read_text(encoding='utf-8') + '\n' + ('\n'.join(f.read_text(encoding='utf-8') for f in sorted(ST.glob('light*.css'))) if a.theme == 'light' else (ST / 'dark_dl.css').read_text(encoding='utf-8'))
    skeleton = ''.join(f'<div id="{i}"></div>' for i in
                       ['paper', 'metaRow', 'title', 'full', 'byline', 'summary', 'track', 'diaKick', 'legendRow', 'stepPill',
                        'capT', 'capB', 'symRow', 'exRow', 'fmBody', 'resTabs', 'resNote', 'tblWrap', 'cards', 'tags',
                        'refList', 'bookRow', 'figCaption', 'menu', 'modelCount', 'shelfCount', 'shelfStack', 'shelfGrid',
                        'tlSvg', 'stage', 'diaPanel', 'tocMode'])
    skeleton += ''.join(f'<button id="{i}"></button>' for i in ['play', 'replay', 'prev', 'next', 'shelfBtn', 'tlBtn', 'randBtn', 'fullBtn', 'sbToggle', 'tblBtn'])
    skeleton += '<input id="search"><svg id="coverArt"></svg><div class="groupBy"></div>'
    html = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=540">
<title>Estúdio de vídeo — modelos</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;0,700;1,500;1,600;1,700&family=Source+Code+Pro:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=block" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous">
<style>
{css}
</style></head><body>
<div class="hidden-engine" aria-hidden="true">{skeleton}</div>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
<script>
{chr(10).join(js)}
</script></body></html>
'''
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding='utf-8', newline='\n')
    n = len(re.findall(r'DL\.model\(\{', html)) - 1
    print(f'{out}: {len(html)/1024:.0f} KB, {n} modelos')


if __name__ == '__main__':
    main()
