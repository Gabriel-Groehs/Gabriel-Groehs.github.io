"""Gera os boxeadores novos a partir dos sprites pintados de Tyson e Holyfield.

Uso:  python -P scripts/ring_rivals/gerar_variantes.py

É o esquema de paletas dos jogos de luta (Mugen): os 12 frames de combate e os 8 de
rotação de uma base são repintados por material — pele, calção, detalhes do calção,
luvas, botas e cabelo. Cada material é reconhecido pela cor e pela faixa de altura do
sprite, e o repintado preserva a luz e a sombra originais (mapeamento por luminância),
então o resultado mantém o acabamento pintado.

Escreve assets/ring-rivals/img/<id>-NN.webp e <id>turn-NN.webp e acrescenta as entradas
em assets/ring-rivals/sprites.js (idempotente).
"""
import json, os, re
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'ring-rivals')
IMG = os.path.join(OUT, 'img')

VARIANTS = {
    # id: base, cores (hex)
    'bastos': dict(base='holyfield', skin='#c98d61', trunks='#1e8f4e', accent='#f2c230', gloves='#f2c230', boots='#1e8f4e', bootAccent='#f2c230'),
    'tanaka': dict(base='tyson', skin='#ecc7a2', trunks='#f2f2f2', gloves='#d61f2c', boots='#f2f2f2', socks='#d61f2c', hair='#141414'),
    'nowak': dict(base='holyfield', skin='#e6bf9c', trunks='#1d3c78', accent='#e2b13c', gloves='#1f4fa8', boots='#1d3c78', bootAccent='#e2b13c'),
    'reyes': dict(base='tyson', skin='#bd7d52', trunks='#b3202b', gloves='#e0a526', boots='#b3202b', socks='#e0a526', hair='#2a1a10'),
    'mensah': dict(base='holyfield', skin='#5a3520', trunks='#e2b13c', accent='#c0262d', gloves='#2e8b57', boots='#e2b13c', bootAccent='#2e8b57'),
    'cole': dict(base='tyson', skin='#80502f', trunks='#7fd3f7', gloves='#f4f6f8', boots='#f4f6f8', socks='#7fd3f7', hair='#0d0d0d'),
}


def rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255


def ramp(L, lo, hi, color, dark=.16, light=.42):
    """mapeia luminância [lo,hi] para uma rampa escuro→cor→claro da cor alvo."""
    t = np.clip((L - lo) / (hi - lo), 0, 1)[..., None]
    c = rgb(color)
    d = c * dark
    l = c + (1 - c) * light
    out = np.where(t < .6, d + (c - d) * (t / .6), c + (l - c) * ((t - .6) / .4))
    return out


def skin_map(px, L, base_mean, color):
    c = rgb(color)
    ratio = (L / base_mean)[..., None]
    lo = c * ratio
    hi = c + (1 - c) * (1 - 1 / np.maximum(ratio, 1e-3)) * .85
    out = np.where(ratio <= 1, lo, hi)
    # guarda um pouco da variação de matiz da pintura original
    orig_ch = px - L[..., None]
    return np.clip(out + orig_ch * .18, 0, 1)


def classify(a, base):
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    H = a.shape[0]
    y = np.arange(H)[:, None] / H * np.ones_like(r)
    mx = a[..., :3].max(-1); mn = a[..., :3].min(-1); s = (mx - mn) / (mx + 1e-6)
    L = .299 * r + .587 * g + .114 * b
    op = al > .02
    m = {}
    if base == 'tyson':
        glove = op & (r > .18) & (g < r * .46) & (b < r * .55) & (y < .5)
        dark = op & (s < .42) & (mx < .55)
        m['gloves'] = glove
        m['trunks'] = dark & (y > .33) & (y < .66) & ~glove
        m['boots'] = dark & (y > .78)
        m['socks'] = op & (s < .2) & (mx > .55) & (y > .76) & (y < .9)
        m['hair'] = dark & (y < .085)
    else:
        purple = op & (b > r * .8) & (b > g * 1.35) & (mx > .1)
        white = op & (s < .24) & (mx > .42)
        m['gloves'] = purple & (y < .37)
        m['accent'] = purple & (y >= .37) & (y < .72)
        m['trunks'] = white & (y >= .37) & (y < .7)
        m['bootAccent'] = purple & (y >= .76)
        m['boots'] = white & (y >= .76)
    used = np.zeros_like(op)
    for k in m: used |= m[k]
    m['skin'] = op & ~used & (r >= g * .98) & (g >= b * .85) & (s > .12) & (mx > .1)
    return m, L


def recolor(path, base, spec, skin_mean):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).astype(float) / 255
    m, L = classify(a, base)
    px = a[..., :3].copy()
    out = px.copy()
    if 'skin' in spec:
        sm = m['skin']; out[sm] = skin_map(px[sm], L[sm], skin_mean, spec['skin'])
    if base == 'tyson':
        if 'trunks' in spec: k = m['trunks']; out[k] = ramp(L[k], .02, .42, spec['trunks'], dark=.12, light=.55 if spec['trunks'] in ('#f2f2f2',) else .4)
        if 'boots' in spec: k = m['boots']; out[k] = ramp(L[k], .02, .42, spec['boots'], dark=.12, light=.5)
        if 'gloves' in spec: k = m['gloves']; out[k] = ramp(L[k], .05, .62, spec['gloves'], dark=.22, light=.5)
        if 'socks' in spec: k = m['socks']; out[k] = ramp(L[k], .4, 1.0, spec['socks'], dark=.45, light=.35)
        if 'hair' in spec: k = m['hair']; out[k] = ramp(L[k], .02, .35, spec['hair'], dark=.4, light=.5)
    else:
        if 'trunks' in spec: k = m['trunks']; out[k] = ramp(L[k], .35, 1.0, spec['trunks'], dark=.25, light=.4)
        if 'accent' in spec: k = m['accent']; out[k] = ramp(L[k], .05, .6, spec['accent'], dark=.2, light=.45)
        if 'gloves' in spec: k = m['gloves']; out[k] = ramp(L[k], .05, .6, spec['gloves'], dark=.2, light=.5)
        if 'boots' in spec: k = m['boots']; out[k] = ramp(L[k], .35, 1.0, spec['boots'], dark=.25, light=.4)
        if 'bootAccent' in spec: k = m['bootAccent']; out[k] = ramp(L[k], .05, .6, spec['bootAccent'], dark=.2, light=.45)
    res = np.concatenate([np.clip(out, 0, 1), a[..., 3:]], -1)
    return Image.fromarray((res * 255).round().astype(np.uint8), 'RGBA')


def main():
    js_path = os.path.join(OUT, 'sprites.js')
    txt = open(js_path, encoding='utf-8').read()
    meta = json.loads(re.search(r'window\.RR_SPRITES=(\{.*\});', txt, re.S).group(1))
    for base in ('tyson', 'holyfield'):
        a = np.asarray(Image.open(os.path.join(OUT, meta[base][0]['src'])).convert('RGBA')).astype(float) / 255
        mk, L = classify(a, base)
        means = L[mk['skin']].mean()
        for vid, spec in VARIANTS.items():
            if spec['base'] != base: continue
            for kind in ('', 'turn'):
                frames = []
                for i, f in enumerate(meta[base + kind]):
                    im = recolor(os.path.join(OUT, f['src']), base, spec, means)
                    fn = f'img/{vid}{kind}-{i:02d}.webp'
                    im.save(os.path.join(OUT, fn), 'WEBP', quality=88, method=6)
                    d = dict(f); d['src'] = fn; frames.append(d)
                meta[vid + kind] = frames
            print('ok', vid)
    js = ('/* Gerado por scripts/ring_rivals/extrair_assets.py e gerar_variantes.py — não editar à mão. */\n'
          'window.RR_SPRITES=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(js_path, 'w', encoding='utf-8', newline='\n').write(js)


if __name__ == '__main__':
    main()
