"""Extrai os textos em português de um atlas DL.model (para traduzir para atlas/i18n/<slug>.en.json).

  python extract_pt.py --atlas fpa [--port 9460]
Saída: atlas/i18n/<slug>.pt.src.json  (lista na ordem do vídeo: id, name, full, fam, diaTitle, summary,
steps[t,d,cap], chart{name,note}, intuicao)
Requer o mesmo ambiente do qa_model.py (PYLIB, VTHEME=light).
"""
import argparse, json, pathlib, sys, tempfile
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import vidcap, qa_model  # noqa: E402

JS = r"""JSON.stringify((window.__vlist||[]).map(v => { const m = DL.byId[v.id] || {}; const c = (m.charts||[])[0] || {};
  const fam = (DL.FAMS||[]).find(f => f.k === m.fam) || {};
  return {id:m.id, name:m.name, full:m.full||'', fam:fam.t||'', diaTitle:m.diaTitle||'', summary:m.summary||'',
    steps:(m.steps||[]).map(s => ({t:s.t||'', d:s.d||'', cap:s.cap||''})),
    chart:{name:c.name||'', note:c.note||''}, intuicao:(m.cards||{}).intuicao||''}; }))"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--atlas', required=True)
    ap.add_argument('--port', type=int, default=9460)
    a = ap.parse_args()
    html = pathlib.Path(tempfile.gettempdir()) / f'extract_{a.atlas}.html'
    print(qa_model.build(a.atlas, html))
    b = vidcap.Browser(a.port)
    try:
        b.load(html.resolve().as_uri())
        data = json.loads(b.c.ev(JS))
    finally:
        b.close()
    out = HERE / 'atlas' / 'i18n' / f'{a.atlas}.pt.src.json'
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print(out, len(data), 'modelos')


if __name__ == '__main__':
    main()
