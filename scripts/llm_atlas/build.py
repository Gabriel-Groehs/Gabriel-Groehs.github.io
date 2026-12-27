"""Monta o LLM Engineer Atlas (atlas_llm_engineer.html, arquivo único) com o motor do Deep Learning Atlas.

Uso:  python scripts/llm_atlas/build.py [--models "<glob>"] [--out <arquivo>]
Cada arquitetura tem duas visões: o laboratório (diagrama técnico + fórmulas termo a termo + resultado animado,
motor de scripts/deep_learning/src) e, logo abaixo, o fluxograma de sistema de architecture_ai.html (src/flow.js).
Os ids dos modelos são os mesmos de architecture_ai.html. Ordem e partes: PARTS abaixo.
"""
import argparse, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DLSRC = ROOT / 'scripts' / 'deep_learning' / 'src'
SRC = HERE / 'src'
OUT = 'atlas_llm_engineer.html'
NAME = 'LLM Engineer Atlas'
DESC = ('Atlas interativo das arquiteturas de engenharia de LLMs: FTI, RAG, SFT, DPO, avaliação, inferência, LLMOps e '
        'runtimes agênticos (harness, loop, ferramentas, MCP, memória, guardrails), com diagramas técnicos, fórmulas e '
        'resultados animados, e o fluxograma de sistema de cada arquitetura.')

# parte -> ids, na ordem do sumário (os mesmos ids de architecture_ai.html)
PARTS = [
    ('base', ['fti', 'llm_twin', 'data_collection', 'rag_feature']),
    ('treino', ['sft', 'dpo', 'evaluation']),
    ('serve', ['inference_opt', 'rag_inference', 'deployment', 'llmops']),
    ('runtime', ['agentic', 'agent_loop', 'agent_runtime', 'router_arch', 'subagent_arch']),
    ('cap', ['tool_arch', 'mcp_arch', 'skill_arch', 'hook_arch', 'memory_arch', 'guard_arch', 'trace_arch']),
]

# capa: fichas de tokens -> arcos de atenção -> laço do agente (observar, decidir, agir)
COVER_ART = r"""function coverArt(){
  const svg = $('#coverArt'); let s = '';
  const xs = [22,48,74,100,126];
  [[0,2],[1,3],[0,4],[2,4],[1,4]].forEach(([a,b],i)=>{ const x1 = xs[a]+10, x2 = xs[b]+10, h = 12+(b-a)*7;
    s += `<path class="ca-l${i%2?'':' on'}" fill="none" d="M${x1} 58 Q${(x1+x2)/2} ${58-h*2} ${x2} 58" style="animation-delay:${i*140}ms"/>`; });
  xs.forEach((x,i)=>{ s += `<rect class="ca-n${i===4?' g':(i===0?' b':'')}" x="${x}" y="58" width="20" height="14" rx="2"/>`; });
  s += `<line class="ca-l on" x1="148" y1="65" x2="170" y2="65"/>`;
  s += `<circle class="ca-n" cx="206" cy="46" r="28" style="fill:none"/>`;
  [[206,18],[234,46],[206,74],[178,46]].forEach(([x,y],i)=>{ s += `<circle class="ca-n${i===1?' g':(i===3?' b':'')}" cx="${x}" cy="${y}" r="6"/>`; });
  svg.innerHTML = s;
}"""

BOOK_FILTER = """(function(){ const used = new Set(); (DL.models||[]).forEach(m => (m.books||[]).forEach(b => used.add(b[0])));
  Object.keys(DL.books||{}).forEach(k => { if (!used.has(k)) delete DL.books[k]; }); })();"""


def build(out=None, models_glob=None):
    css = (DLSRC / 'style.css').read_text(encoding='utf-8') + '\n' + (DLSRC / 'fit.css').read_text(encoding='utf-8')
    shell = (DLSRC / 'shell.html').read_text(encoding='utf-8')
    swaps = [('<span>Deep Learning · Atlas técnico</span>', '<span>LLM Engineer · Atlas técnico</span>'),
             ('<h1>Deep Learning <em>Models</em> Atlas</h1>', '<h1>LLM Engineer <em>Architectures</em></h1>'),
             ('<p class="subtitle">Diagramas técnicos, fórmulas termo a termo e resultados animados dos principais modelos</p>',
              '<p class="subtitle">Diagramas técnicos, fórmulas e resultados de cada arquitetura, com o fluxograma de sistema logo abaixo</p>'),
             ('<h2>Linha do tempo do Deep Learning</h2>', '<h2>Linha do tempo das arquiteturas</h2>'),
             ('placeholder="Buscar modelo, autor ou ano…"', 'placeholder="Buscar arquitetura, autor ou ano…"'),
             ('Escolha um modelo no sumário.', 'Escolha uma arquitetura no sumário.')]
    for old, new in swaps:
        if old not in shell:
            raise SystemExit('shell.html mudou; não achei: ' + old)
        shell = shell.replace(old, new)
    engine = (DLSRC / 'engine.js').read_text(encoding='utf-8').replace('Deep Learning Models Atlas · Gabriel Groehs', NAME + ' · Gabriel Groehs')
    i = engine.find('function coverArt(){'); j = engine.find('  svg.innerHTML = s;\n}', i)
    if i < 0 or j < 0:
        raise SystemExit('engine.js mudou; não achei coverArt()')
    engine = engine[:i] + COVER_ART + engine[j + len('  svg.innerHTML = s;\n}'):]
    order = [mid for _, ids in PARTS for mid in ids]
    sub = {mid: k for k, ids in PARTS for mid in ids}
    remap = ('(function(){ const SUB = ' + repr(sub).replace("'", '"') + ', ORD = ' + repr(order).replace("'", '"') + ', add = DL.model;\n'
             '  DL.model = def => { if (!SUB[def.id]) { console.warn("arquitetura fora das partes:", def.id); return; } def.fam = SUB[def.id]; def.ord = ORD.indexOf(def.id); add(def); }; })();')
    files = sorted((SRC / 'models').glob(models_glob or '*.js'))
    js = [(SRC / 'books.js').read_text(encoding='utf-8'), engine, (SRC / 'config.js').read_text(encoding='utf-8'), remap,
          (SRC / 'flow.js').read_text(encoding='utf-8')]
    found = set()
    for f in files:
        t = f.read_text(encoding='utf-8')
        found |= set(re.findall(r"DL\.model\(\{\s*id\s*:\s*'([^']+)'", t))
        js.append(f'/* ---- models/{f.name} ---- */\ntry {{\n{t}\n}} catch (e) {{ console.error("modelo {f.name} não carregou:", e && e.stack || e); }}')
    js.append('DL.models.sort((a,b)=>a.ord-b.ord);')
    js.append(BOOK_FILTER)
    head = f'''<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="{NAME} — Gabriel Groehs">
<meta property="og:description" content="{DESC}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="description" content="{DESC}">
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
    body = shell + '\n<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>\n'
    body += '<script>\n' + '\n'.join(js) + '\n'
    body += "if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>DL.init()); else DL.init();\n"
    body += (DLSRC / 'fit.js').read_text(encoding='utf-8') + "\n</script>\n</body></html>\n"
    o = pathlib.Path(out) if out else ROOT / OUT
    o.write_text(head + body, encoding='utf-8', newline='\n')
    print(f'{o.name}: {len(head + body) / 1024:.0f} KB, {len(found & set(order))} de {len(order)} arquiteturas, {len(files)} arquivos')
    miss = [m for m in order if m not in found]
    if miss:
        print('  ainda sem laboratório:', ', '.join(miss))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', default=None, help='glob dentro de src/models (ex.: "40_*.js")')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    build(a.out, a.models)


if __name__ == '__main__':
    main()
