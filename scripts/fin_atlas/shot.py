"""Captura da página do atlas (Chrome headless, relógio virtual do vidcap).

Uso:  python scripts/fin_atlas/shot.py <pagina.html> "?qa&k=2#lbo" <saida.png> [largura altura ms porta]
?qa desliga transições, ?k=N fixa o passo, ?tab=N escolhe a aba do gráfico. Imprime erros de console.
Requer PYLIB (pasta com imageio-ffmpeg, como o vidcap.py) só para importar o vidcap.
"""
import base64, pathlib, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'video_modelos'))
import vidcap  # noqa: E402


def main():
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    page, q, out = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2], sys.argv[3]
    w = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
    h = int(sys.argv[5]) if len(sys.argv) > 5 else 900
    ms = float(sys.argv[6]) if len(sys.argv) > 6 else 9000
    port = int(sys.argv[7]) if len(sys.argv) > 7 else 9470
    b = vidcap.Browser(port, w=w, h=h, dpr=1)
    try:
        b.c.errors = []
        b.c.call('Page.navigate', url=page.as_uri() + q)
        time.sleep(2.5)
        for t in range(0, int(ms) + 1, 100):   # relógio em passos: os gráficos animados avançam quadro a quadro
            b.c.ev(f'__vt.to({t})')
        time.sleep(0.5)
        r = b.c.call('Page.captureScreenshot', format='png')
        pathlib.Path(out).write_bytes(base64.b64decode(r['data']))
        errs = b.c.errors or []
        print(out, '| erros de console:', len(errs))
        for e in errs[:8]:
            print('  ', str(e)[:300])
    finally:
        b.close()


if __name__ == '__main__':
    main()
