"""Renderiza em lote os vídeos de um atlas (um MP4 vertical de 60 s por modelo).

  python render.py --atlas dl --workers 6
  python render.py --atlas bancario --ids var_cov,garch
  python render.py --atlas dl --list            (só mostra a ordem e os nomes de arquivo)

O estúdio do atlas é montado (build_dl.py / build_ts.py / build_deck.py), a página expõe
window.__vlist = [{id, name}] na ordem do atlas e cada item vira 'NN_Nome.mp4' na pasta
de destino (VIDEOS_DIR, padrão C:\\Users\\bwgab\\Videos\\VIDEOS MODELOS).
Requer PYLIB (imageio-ffmpeg) ou FFMPEG, como o vidcap.py.
"""
import argparse, json, os, pathlib, re, subprocess, sys, tempfile
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import vidcap  # noqa: E402

VIDEOS = pathlib.Path(os.environ.get('VIDEOS_DIR', r'C:\Users\bwgab\Videos\VIDEOS MODELOS'))
WORK = pathlib.Path(os.environ.get('VRENDER_DIR', pathlib.Path(tempfile.gettempdir()) / 'video_modelos_render'))

ATLAS = {
    'dl':       {'dir': '01 Deep Learning Atlas', 'kind': 'dl'},
    'ts':       {'dir': '02 Time Series Atlas', 'kind': 'ts'},
    'harness':  {'dir': '03 Harness Engineering (artigo IEEE)', 'kind': 'deck'},
    'mt':       {'dir': '04 Arquiteturas Multithread (seminário)', 'kind': 'dl'},
    'llm':      {'dir': '05 LLM Engineer Architectures', 'kind': 'dl'},
    'bancario': {'dir': '06 Atlas Quantitativo Bancário', 'kind': 'dl'},
    'guia':     {'dir': '07 Guia de Estatística e Econometria', 'kind': 'dl'},
    'fpa':      {'dir': '08 Atlas de FP&A', 'kind': 'dl'},
    'ma':       {'dir': '09 Atlas de M&A e Valuation', 'kind': 'dl'},
    'cont':     {'dir': '10 Atlas de Contabilmetria', 'kind': 'dl'},
    'alm':      {'dir': '11 Atlas de ALM, Liquidez e Capital', 'kind': 'dl'},
}


def safe(s, n=70):
    s = re.sub(r'<[^>]+>', '', str(s))
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]', ' ', s).replace('—', '-').replace('–', '-')
    s = re.sub(r'\s+', ' ', s).strip(' .')
    return s[:n].rstrip(' .')


def build(slug, html):
    kind = ATLAS[slug]['kind']
    if kind == 'dl':
        import qa_model
        return qa_model.build(slug, html)
    script = {'ts': 'build_ts.py', 'deck': 'build_deck.py'}[kind]
    cmd = [sys.executable, str(HERE / script), '--out', str(html)]
    if kind == 'deck':
        cmd += ['--deck', slug]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise SystemExit('build falhou:\n' + r.stderr[-3000:])
    return r.stdout.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--atlas', required=True, choices=list(ATLAS))
    ap.add_argument('--ids', default='')
    ap.add_argument('--workers', type=int, default=6)
    ap.add_argument('--port', type=int, default=9380)
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--force', action='store_true', help='refaz vídeos que já existem')
    ap.add_argument('--no-build', action='store_true')
    ap.add_argument('--ver', default='V02', help='subpasta da versão (V01, V02...); nunca apaga versões anteriores')
    ap.add_argument('--html', help='página de estúdio já montada (ex.: a congelada de uma versão anterior)')
    ap.add_argument('--fmt', default='916', choices=['916', '45'], help='9:16 (Reels/Shorts) ou 4:5 (feed LinkedIn)')
    a = ap.parse_args()

    WORK.mkdir(parents=True, exist_ok=True)
    if a.html:
        html = pathlib.Path(a.html)
    else:
        html = WORK / f'studio_{a.atlas}.html'
        if not a.no_build or not html.exists():
            print(build(a.atlas, html))
    b = vidcap.Browser(a.port)
    try:
        b.load(html.resolve().as_uri())
        vlist = b.c.ev('JSON.stringify(window.__vlist||[])')
    finally:
        b.close()
    vlist = json.loads(vlist)
    if not vlist:
        raise SystemExit('a página não expôs window.__vlist')
    dest = VIDEOS / ATLAS[a.atlas]['dir'] / (a.ver + (' LinkedIn 4x5' if a.fmt == '45' else ''))
    dest.mkdir(parents=True, exist_ok=True)
    w = max(2, len(str(max([len(vlist)] + [it.get('n') or 0 for it in vlist]))))
    items = []
    for i, it in enumerate(vlist):
        n = it.get('n') or (i + 1)   # atlas em construção: número fixo na série completa (VCONF.order)
        fn = f"{str(n).zfill(w)}_{safe(it['name'])}.mp4"
        items.append({**it, 'n': n, 'file': fn})
    (dest / '_lista.json').write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding='utf-8')
    want = set(x for x in a.ids.split(',') if x)
    jobs = []
    for it in items:
        if want and it['id'] not in want:
            continue
        out = dest / it['file']
        if out.exists() and not a.force:
            continue
        jobs.append({'url': html.resolve().as_uri() + '?m=' + it['id'] + ('&fmt=45' if a.fmt == '45' else ''), 'out': str(out), 'dur': 60, 'fps': 30,
                     'w': 540, 'h': 675 if a.fmt == '45' else 960,
                     'title': f"{it['name']} · Gabriel Groehs"})
    for it in items:
        print(f"{it['n']:>3}  {it['id']:<22} {it['file']}")
    print(f'{len(jobs)} vídeo(s) a renderizar em {dest}')
    if a.list or not jobs:
        return
    jf = WORK / f'jobs_{a.atlas}_{a.ver}_{a.fmt}.json'
    jf.write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding='utf-8')
    log = WORK / f'log_{a.atlas}_{a.ver}_{a.fmt}.jsonl'
    r = subprocess.run([sys.executable, str(HERE / 'vidcap.py'), str(jf), '--workers', str(a.workers), '--log', str(log), '--port-base', str(a.port + 1)])
    sys.exit(r.returncode)


if __name__ == '__main__':
    main()
