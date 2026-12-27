"""Abre os modelos do atlas em Chrome headless (mudo), em paralelo, e acusa problemas.

Uso:  python scripts/bank_atlas/qa.py <pagina.html> <pasta> [--ids a,b] [--shots todos|nenhum] [--k last|N] [--size 1600x900] [--jobs 4] [--passos]
Verifica: erros de console, fórmula que não compila, NaN no desenho, texto fora do diagrama, fórmula cortada, gráfico vazio,
passo sem nada aceso e conteúdo maior que a tela. --passos percorre cada passo (mais lento).
"""
import argparse, base64, json, pathlib, sys, time
from concurrent.futures import ProcessPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/video_modelos'))

LINT = r"""(() => { const o = [], q = (s, r=document) => [...r.querySelectorAll(s)], m = DL.byId[DL.state().id]; if (m.ficha) { if (q('.fichaSec .katex-error').length || !q('.fichaSec .katex').length) o.push('fórmula da ficha'); return o; }
 const svg = document.querySelector('#dsvg'), vb = svg.viewBox.baseVal, k = DL.state().k;
 if (/NaN|undefined|Infinity/.test(svg.innerHTML)) o.push('NaN/undefined no diagrama');
 if (/Erro no/.test(svg.textContent)) o.push('erro no diagrama');
 q('.katex-error').forEach(e => o.push('katex: ' + e.title.slice(0, 90)));
 const box = svg.getBoundingClientRect(), sc = Math.min(box.width/vb.width, box.height/vb.height), ox = box.left+(box.width-vb.width*sc)/2, oy = box.top+(box.height-vb.height*sc)/2;
 q('text', svg).forEach(t => { const r = t.getBoundingClientRect(); if (!r.width || t.closest('[data-s]:not(.in)')) return; const l = (r.left-ox)/sc, rr = (r.right-ox)/sc, tp = (r.top-oy)/sc, b = (r.bottom-oy)/sc; if (l < -1 || rr > vb.width+1 || tp < -2 || b > vb.height+2) o.push('fora do quadro: ' + t.textContent.slice(0, 40)); });
 if (!q('.hot', svg).length) o.push('nada aceso no passo ' + (k+1));
 if (!q('.fmLine.hot').length) o.push('nenhuma fórmula acesa no passo ' + (k+1));
 if (q('.fmLine .eq').some(e => e.scrollWidth > e.clientWidth + 2 && !e.classList.contains('wrap'))) o.push('fórmula cortada');
 const ts = document.querySelector('.tsHost'); if (ts){ if (/NaN|undefined/.test(ts.innerHTML)) o.push('NaN no gráfico'); }
 else { const c = document.querySelector('#resCanvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4*7) if (d[i]) n++; if (n < 150) o.push('gráfico vazio'); }
 return o; })()"""


def shard(job):
    page, out, ids, shots, k, w, h, passos = job
    import vidcap
    b, rep = vidcap.Browser(0, w=w, h=h, dpr=1), []
    try:
        b.c.call('Page.navigate', url=pathlib.Path(page).resolve().as_uri() + '?qa')
        for _ in range(80):
            time.sleep(.25)
            try:
                if b.c.ev("!!(window.DL&&DL.order&&window.katex&&document.fonts.status==='loaded')"):
                    break
            except Exception:
                pass
        boot, vt = list(b.c.errors), 0
        for i, mid in enumerate(ids):
            b.c.errors = []
            b.c.ev(f"location.hash={json.dumps(mid)}")
            time.sleep(.05)
            n = b.c.ev(f"DL.state().id==={json.dumps(mid)} ? DL.byId[{json.dumps(mid)}].steps.length : -1")
            iss = [] if n >= 0 else ['não abriu']
            ks = range(n) if passos and n > 0 else ([n - 1 if k == 'last' else min(int(k), n - 1)] if n > 0 else [None])
            for kk in ks:
                if kk is not None:
                    b.c.ev(f'DL.stop(), DL.apply({kk})')
                for _ in range(12):
                    vt += 400; b.c.ev(f'__vt.to({vt})')
                if n >= 0:
                    iss += b.c.ev(LINT) or []
            if shots != 'nenhum':
                r = b.c.call('Page.captureScreenshot', format='jpeg', quality=82)
                pathlib.Path(out, mid + '.jpg').write_bytes(base64.b64decode(r['data']))
            iss += ['console: ' + str(e)[:200] for e in b.c.errors]
            rep.append((mid, list(dict.fromkeys((boot if i == 0 else []) + iss))))
    finally:
        b.close()
    return rep


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('out'); ap.add_argument('--ids'); ap.add_argument('--shots', default='todos')
    ap.add_argument('--k', default='last'); ap.add_argument('--size', default='1600x900'); ap.add_argument('--jobs', type=int, default=6); ap.add_argument('--passos', action='store_true')
    a = ap.parse_args(); pathlib.Path(a.out).mkdir(parents=True, exist_ok=True); w, h = map(int, a.size.split('x'))
    if a.ids:
        ids = a.ids.split(',')
    else:
        t = pathlib.Path(a.page).read_text(encoding='utf-8'); i = t.index('DL.CAT = ') + 9
        ids = [e['id'] for e in json.JSONDecoder().raw_decode(t[i:])[0]]
    J = min(a.jobs, len(ids)); t0 = time.time()
    with ProcessPoolExecutor(J) as ex:
        R = [r for s in ex.map(shard, [(a.page, a.out, ids[j::J], a.shots, a.k, w, h, a.passos) for j in range(J)]) for r in s]
    bad = [r for r in R if r[1]]
    for mid, iss in sorted(bad, key=lambda r: ids.index(r[0])):
        print(mid, '->', ' | '.join(iss)[:420])
    print(f'{len(R)} modelos, {len(bad)} com avisos, {time.time() - t0:.0f} s')
