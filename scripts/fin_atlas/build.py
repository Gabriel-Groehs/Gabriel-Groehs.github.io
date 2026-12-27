"""Monta os quatro atlas de finanças (arquivo único cada) com o motor do Deep Learning Atlas.

Uso:  python scripts/fin_atlas/build.py [--atlas fpa|ma|cont|alm|all] [--models "<glob>"] [--out <arquivo>]
Os modelos ficam todos em src/models (prefixo NN_<atlas>_*.js); cada atlas pega os seus, separa-os
em 3 partes (ATLASES abaixo) e ganha capa, título e estante próprios. Também grava src/config_<atlas>.js,
usado pelo estúdio de vídeo (qa_model.py / render.py com --atlas fpa|ma|cont|alm).
"""
import argparse, json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DLSRC = ROOT / 'scripts' / 'deep_learning' / 'src'
SRC = HERE / 'src'

ATLASES = {
    'fpa': dict(
        out='atlas_fpa.html', name='Atlas de FP&A', top='FP&amp;A · Atlas técnico',
        h1='Atlas de <em>FP&amp;A</em>',
        sub='Planejamento financeiro, orçamento e desempenho com diagramas técnicos, fórmulas termo a termo e exemplos de risco bancário',
        desc='Atlas interativo de FP&A: análise de variações, custo-volume-lucro, DuPont, capital de giro, projeções, rolling forecast e Monte Carlo do orçamento, com exemplos de risco bancário.',
        parts=[('orc', 'Orçamento e variações', '#2f6db5', ['pvm', 'cvp', 'obz', 'rolling']),
               ('rent', 'Rentabilidade e alavancagem', '#d9822b', ['dupont', 'alavancagem', 'unit_econ', 'ebitda_bridge']),
               ('caixa', 'Caixa, projeção e risco do plano', '#13917f', ['ccc', 'tres_dem', 'tornado', 'mc_orcamento'])]),
    'ma': dict(
        out='atlas_ma_valuation.html', name='Atlas de M&A e Valuation', top='M&amp;A · Atlas técnico',
        h1='M&amp;A e <em>Valuation</em>',
        sub='Valuation, LBO, fusões e aquisições pelo olhar do banco credor, com diagramas técnicos e fórmulas termo a termo',
        desc='Atlas interativo de M&A e valuation: DCF, APV, múltiplos, LBO, accretion/dilution, sinergias, PPA e goodwill, earn-outs, estudos de evento e opções reais, com exemplos de risco bancário.',
        parts=[('val', 'Valuation', '#c2416b', ['dcf', 'apv', 'multiplos', 'football']),
               ('trans', 'Estrutura da transação', '#2f6db5', ['lbo', 'accretion', 'sinergias', 'earnout', 'ppa']),
               ('merc', 'Mercado e opções', '#9a7420', ['event', 'merger_arb', 'opcoes_reais'])]),
    'cont': dict(
        out='atlas_contabilmetria.html', name='Atlas de Contabilmetria', top='Contabilmetria · Atlas técnico',
        h1='Atlas de <em>Contabilmetria</em>',
        sub='Contabilidade empírica: qualidade do lucro, manipulação e valor, aplicada à análise de crédito e à supervisão bancária',
        desc='Atlas interativo de contabilmetria: Jones modificado, qualidade dos accruals, provisões discricionárias de bancos, Beneish, Piotroski, Ohlson, Ball & Brown, Basu e Benford, com exemplos de risco bancário.',
        parts=[('acc', 'Qualidade do lucro e accruals', '#13917f', ['jones_mod', 'dechow_dichev', 'sloan', 'llp']),
               ('det', 'Manipulação, fraude e falência', '#c2416b', ['beneish', 'ohlson_o', 'piotroski', 'benford']),
               ('valor', 'Lucro, preço e valor', '#2f6db5', ['ball_brown', 'value_relevance', 'basu', 'ohlson_ri'])]),
    'alm': dict(
        out='atlas_alm.html', name='Atlas de ALM, Liquidez e Capital', top='ALM · Atlas técnico',
        h1='ALM, Liquidez e <em>Capital</em>',
        sub='Gestão do balanço do banco: juros e margem, liquidez de Basileia III e planejamento de capital, com diagramas técnicos e fórmulas termo a termo',
        desc='Atlas interativo de ALM: FTP, IRRBB, hedge da margem, pré-pagamento, risco de indexador, LCR, NSFR, sobrevivência de liquidez, concentração de funding, ICAAP, alavancagem e colchões de capital.',
        parts=[('juros', 'Juros e margem', '#8a5cc7', ['ftp', 'irrbb', 'hedge_nii', 'prepag', 'indexador']),
               ('liq', 'Liquidez e funding', '#2a8bb0', ['lcr', 'nsfr', 'sobrevivencia', 'concentracao']),
               ('cap', 'Capital', '#9a7420', ['capital', 'leverage', 'colchoes'])]),
}
ROMAN = ['I', 'II', 'III', 'IV', 'V']

# capas: FP&A = ponte (waterfall); M&A = duas estruturas que viram uma; Contabilmetria = dispersão com reta e
# um ponto fora; ALM = balanço ativo × passivo por prazo
COVER_ART = r"""function coverArt(){
  const svg = $('#coverArt'), K = '__KIND__'; let s = '';
  const R = (x,y,w,h,c) => `<rect class="ca-n${c?' '+c:''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`;
  const L = (x1,y1,x2,y2,on,d) => `<line class="ca-l${on?' on':''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${d!=null?` style="animation-delay:${d}ms"`:''}/>`;
  if (K === 'fpa'){
    const base = 84, W = 26, x0 = 18, dx = 39, st = [['b',0,50],['',50,64],['',64,72],['g',72,66],['g',66,50],['b',0,50]];
    st.forEach(([c,a,b],i) => { const x = x0 + i*dx; s += R(x, base - Math.max(a,b), W, Math.abs(b-a), c); if (i < st.length-1) s += L(x+W, base-b, x+dx, base-b, 1, i*140); });
    s += L(10, base, 250, base);
  } else if (K === 'ma'){
    s += R(22,30,34,22,'') + R(22,52,34,32,'b') + R(78,44,34,14,'') + R(78,58,34,26,'b');
    s += L(120,57,160,57,1,0) + L(150,51,160,57,0) + L(150,63,160,57,0);
    s += R(176,14,46,28,'g') + R(176,42,46,42,'b');
    s += L(10,84,250,84);
  } else if (K === 'cont'){
    const P = [[24,70],[38,64],[52,66],[66,58],[80,60],[94,52],[108,54],[122,47],[136,49],[150,41],[164,44],[178,36],[192,38],[206,31]];
    s += L(16,74,226,28,1,0);
    P.forEach(([x,y],i) => { s += `<circle class="ca-n b" cx="${x}" cy="${y}" r="4"/>`; });
    s += `<circle class="ca-n g" cx="178" cy="14" r="6"/>` + L(178,20,178,34,0);
    s += L(10,84,250,84);
  } else {
    const A = [[16,'b'],[22,''],[30,'']], P = [[34,'b'],[20,''],[14,'g']];
    let y = 10; A.forEach(([h,c]) => { s += R(40,y,70,h,c); y += h + 3; });
    y = 10; P.forEach(([h,c]) => { s += R(150,y,70,h,c); y += h + 3; });
    s += L(110,18,150,27,1,0) + L(110,48,150,56,1,140) + L(110,78,150,79,1,280) + L(130,6,130,86,0);
  }
  svg.innerHTML = s;
}"""

# estante só com os livros que os modelos do atlas citam
BOOK_FILTER = """(function(){ const used = new Set(); (DL.models||[]).forEach(m => (m.books||[]).forEach(b => used.add(b[0])));
  Object.keys(DL.books||{}).forEach(k => { if (!used.has(k)) delete DL.books[k]; }); })();"""


def atlas_config(key):
    """config_<atlas>.js: tipos/aplicações comuns + VCONF + partes + filtro/remapeamento dos modelos."""
    A = ATLASES[key]
    base = (SRC / 'config.js').read_text(encoding='utf-8')
    fams = [{'k': k, 'n': ROMAN[i], 't': t, 'c': c} for i, (k, t, c, _) in enumerate(A['parts'])]
    sub = {mid: k for k, _, _, ids in A['parts'] for mid in ids}
    page = A['out']
    vconf = {'atlas': A['name'], 'page': page, 'urlShort': 'gabriel-groehs.github.io/<b>' + page[:-5] + '</b>',
             'hash': True, 'unit': 'Modelo', 'unitEN': 'Model', 'partLabel': 'Parte'}
    return (f'/* GERADO por scripts/fin_atlas/build.py — não edite; mude ATLASES no build.py. Atlas: {A["name"]} */\n'
            + base + '\n'
            + 'window.VCONF = ' + json.dumps(vconf, ensure_ascii=False) + ';\n'
            + 'DL.FAMS = ' + json.dumps(fams, ensure_ascii=False) + ';\n'
            + '(function(){ const SUB = ' + json.dumps(sub) + ', add = DL.model;\n'
            + '  DL.model = def => { if (!SUB[def.id]) return; def.fam = SUB[def.id]; add(def); }; })();\n')


def build(key, out=None, models_glob=None):
    A = ATLASES[key]
    css = (DLSRC / 'style.css').read_text(encoding='utf-8') + '\n' + (DLSRC / 'fit.css').read_text(encoding='utf-8')
    shell = (DLSRC / 'shell.html').read_text(encoding='utf-8')
    swaps = [('<span>Deep Learning · Atlas técnico</span>', f'<span>{A["top"]}</span>'),
             ('<h1>Deep Learning <em>Models</em> Atlas</h1>', f'<h1>{A["h1"]}</h1>'),
             ('<p class="subtitle">Diagramas técnicos, fórmulas termo a termo e resultados animados dos principais modelos</p>',
              f'<p class="subtitle">{A["sub"]}</p>'),
             ('<h2>Linha do tempo do Deep Learning</h2>', '<h2>Linha do tempo dos modelos</h2>')]
    for old, new in swaps:
        if old not in shell:
            raise SystemExit('shell.html mudou; não achei: ' + old)
        shell = shell.replace(old, new)
    engine = (DLSRC / 'engine.js').read_text(encoding='utf-8').replace('Deep Learning Models Atlas · Gabriel Groehs', A['name'] + ' · Gabriel Groehs')
    i = engine.find('function coverArt(){'); j = engine.find('  svg.innerHTML = s;\n}', i)
    if i < 0 or j < 0:
        raise SystemExit('engine.js mudou; não achei coverArt()')
    engine = engine[:i] + COVER_ART.replace('__KIND__', key) + engine[j + len('  svg.innerHTML = s;\n}'):]
    conf = atlas_config(key)
    (SRC / f'config_{key}.js').write_text(conf, encoding='utf-8', newline='\n')
    files = sorted(f for f in (SRC / 'models').glob(models_glob or '*.js') if re.match(rf'\d+_{key}_', f.name))
    ids_all = {mid for _, _, _, ids in A['parts'] for mid in ids}
    js = [(SRC / 'books.js').read_text(encoding='utf-8'), engine, conf]
    found = set()
    for f in files:
        t = f.read_text(encoding='utf-8')
        found |= set(re.findall(r"DL\.model\(\{\s*id\s*:\s*'([^']+)'", t))
        # cada modelo isolado: um arquivo com erro some do atlas e acusa no console, sem derrubar a página inteira
        js.append(f'/* ---- models/{f.name} ---- */\ntry {{\n{t}\n}} catch (e) {{ console.error("modelo {f.name} não carregou:", e && e.stack || e); }}')
    js.append(BOOK_FILTER)
    stray = found - ids_all
    if stray:
        print('  aviso: modelos fora das partes de', key, '->', ', '.join(sorted(stray)))
    head = f'''<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="{A['name']} — Gabriel Groehs">
<meta property="og:description" content="{A['desc']}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="description" content="{A['desc']}">
<meta name="author" content="Gabriel Groehs">
<title>{A['name']} — Gabriel Groehs</title>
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
    body += (DLSRC / 'fit.js').read_text(encoding='utf-8') + "\n</script>\n</body></html>\n"
    o = pathlib.Path(out) if out else ROOT / A['out']
    o.write_text(head + body, encoding='utf-8', newline='\n')
    print(f'{o.name}: {len(head + body) / 1024:.0f} KB, {len(found & ids_all)} de {len(ids_all)} modelos, {len(files)} arquivos')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--atlas', default='all', choices=['all'] + list(ATLASES))
    ap.add_argument('--models', default=None, help='glob dentro de src/models (ex.: "12_fpa_*.js")')
    ap.add_argument('--out', default=None, help='só com um --atlas')
    a = ap.parse_args()
    keys = list(ATLASES) if a.atlas == 'all' else [a.atlas]
    if a.out and len(keys) > 1:   # teste de um modelo (--models "12_fpa_cvp.js" --out ...): o atlas vem do nome do arquivo
        m = re.search(r'(?:^|_)(fpa|ma|cont|alm)_', a.models or '')
        if not m:
            raise SystemExit('--out exige --atlas (ou --models com prefixo NN_<atlas>_)')
        keys = [m.group(1)]
    for k in keys:
        build(k, a.out, a.models)


if __name__ == '__main__':
    main()
