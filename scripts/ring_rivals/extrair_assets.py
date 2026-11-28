"""Extrai os sprites embutidos no Ring Rivals original para assets/ring-rivals/.

Uso:  python -P scripts/ring_rivals/extrair_assets.py <Ring_Rivals_...html>

Gera:
  assets/ring-rivals/img/*.webp   (frames, ring, galeria)
  assets/ring-rivals/sprites.js   (metadados + posição das luvas por frame)

A posição das luvas é detectada pela cor (vermelho no Tyson, roxo no Holyfield,
só na metade de cima do sprite para não pegar o calção) e serve para colocar o
rastro do golpe e a faísca do impacto exatamente na luva.
"""
import base64, json, os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'ring-rivals')
IMG = os.path.join(OUT, 'img')


def label(m):
    H, W = m.shape
    seen = np.zeros_like(m)
    comps = []
    for y in range(H):
        for x in range(W):
            if m[y, x] and not seen[y, x]:
                st = [(y, x)]; seen[y, x] = True; c = []
                while st:
                    p = st.pop(); c.append(p)
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = p[0] + dy, p[1] + dx
                        if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]:
                            seen[yy, xx] = True; st.append((yy, xx))
                comps.append(c)
    return comps


def gloves(path, who, ax, base, native):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    H = a.shape[0]
    if who == 'tyson':
        m = (r > 140) & (g < 90) & (b < 90) & (r > g * 2) & (al > 200)
    else:
        m = (b > 110) & (r > 70) & (g < 100) & (b > g * 1.6) & (r > g * 1.15) & (al > 200)
    m[int(H * .5):] = False
    comps = sorted(label(m), key=lambda c: -len(c))
    pts = []
    for c in comps[:2]:
        if len(c) < 60:
            continue
        ys = np.array([p[0] for p in c]); xs = np.array([p[1] for p in c])
        # local coords: +x = forward (native facing normalised), y negative = up
        pts.append([round((xs.mean() - ax) * native, 1), round(ys.mean() - base, 1)])
    pts.sort(key=lambda p: -p[0])  # first = most forward glove
    return pts


def main(src):
    os.makedirs(IMG, exist_ok=True)
    text = open(src, encoding='utf-8').read()
    m = re.search(r'<script>const ASSETS=(\{.*?\});</script>', text, re.S)
    A = json.loads(m.group(1))

    def save(name, uri):
        mm = re.match(r'data:image/(\w+);base64,(.*)', uri, re.S)
        ext = 'jpg' if mm.group(1) == 'jpeg' else mm.group(1)
        fn = f'{name}.{ext}'
        open(os.path.join(IMG, fn), 'wb').write(base64.b64decode(mm.group(2)))
        return 'img/' + fn

    meta = {}
    for k, v in A.items():
        if k == 'ring':
            meta['ring'] = save('ring', v)
        elif k == 'gallery':
            meta['gallery'] = [{'title': g['title'], 'src': save(f'galeria-{i}', g['src'])} for i, g in enumerate(v)]
        else:
            native = -1 if k.startswith('holyfield') else 1
            frames = []
            for i, f in enumerate(v):
                d = {kk: vv for kk, vv in f.items() if kk != 'src'}
                d['src'] = save(f'{k}-{i:02d}', f['src'])
                if k in ('tyson', 'holyfield'):
                    d['gl'] = gloves(os.path.join(OUT, d['src']), k, d['ax'], d['base'], native)
                frames.append(d)
            meta[k] = frames
    js = ('/* Gerado por scripts/ring_rivals/extrair_assets.py — não editar à mão. */\n'
          'window.RR_SPRITES=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(OUT, 'sprites.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print('ok:', sum(len(v) for k, v in meta.items() if isinstance(v, list)), 'imagens')


if __name__ == '__main__':
    main(sys.argv[1])
