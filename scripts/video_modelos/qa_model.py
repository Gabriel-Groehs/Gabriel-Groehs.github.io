"""QA de modelos no formato DL.model dentro do estúdio vertical.

Monta o estúdio do atlas, carrega cada modelo, roda um lint (campos, tamanhos de texto,
peças fora do viewBox, erros de console) e salva uma prancha com quadros da abertura,
de cada passo, do resultado e do encerramento.

Uso:
  python qa_model.py --atlas bancario [--ids var_cov,garch] [--out <pasta>] [--no-sheet]
  python qa_model.py --atlas dl --ids lstm
Atlas: dl | bancario | llm | guia  (pastas em scripts/video_modelos/atlas/<slug>/)
Saída: <out>/<slug>/<id>.png  (prancha 4 colunas) e relatório no terminal.
"""
import argparse, json, os, pathlib, subprocess, sys, tempfile
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import vidcap  # noqa: E402

SCR = pathlib.Path(os.environ.get('VQA_DIR', pathlib.Path(tempfile.gettempdir()) / 'video_modelos_qa'))

LINT_JS = r"""(() => {
  const m = DL._cur(), W = [];
  const plain = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g,' ').trim(); };
  const n = (m.steps||[]).length;
  if (n < 4 || n > 8) W.push(`passos: ${n} (use 5 a 7)`);
  if (!m.summary) W.push('sem summary'); else if (plain(m.summary).length > 215) W.push(`summary longo (${plain(m.summary).length} > 215, será cortado)`);
  (m.steps||[]).forEach((s,i) => {
    const L = plain(s.cap).length;
    if (!s.cap) W.push(`passo ${i+1}: sem cap`);
    const first = plain(s.cap).split(/(?<=[.!?])\s/)[0] || '';
    if (first.length > 228) W.push(`passo ${i+1}: 1ª frase com ${first.length} caracteres (> 228, será cortada no meio)`);
    if (String(s.t||'').length > 22) W.push(`passo ${i+1}: título longo "${s.t}"`);
    const hasFm = (m.fm||[]).some(f => (f.hot||[f.n]).includes(i));
    if (!hasFm) W.push(`passo ${i+1}: nenhuma linha de fórmula acende`);
    const hot = [...document.querySelectorAll('#dsvg [data-h]')].filter(e => (e.getAttribute('data-h')||'').split(/\s+/).includes(String(i)) && !e.classList.contains('plate'));
    if (!hot.length) W.push(`passo ${i+1}: nada acende no diagrama`);
  });
  if (!(m.charts||[]).length) W.push('sem gráfico (charts)');
  else { const c = m.charts[0]; if (!c.note) W.push('gráfico sem note'); if (!['paper','calc','sim'].includes(c.prov)) W.push('gráfico sem prov paper|calc|sim'); }
  if (!(m.refs||[]).length) W.push('sem refs');
  const ci = (m.cards||{}).intuicao; if (!ci) W.push('sem cards.intuicao'); else if (plain(ci).length > 180) W.push(`cards.intuicao longo (${plain(ci).length} > 180)`);
  // peças fora do viewBox
  const vb = (m.vb || '0 0 960 440').split(/\s+/).map(Number);
  const svg = document.querySelector('#dsvg'); const inv = svg.getScreenCTM().inverse();
  let out = 0, outEx = [];
  svg.querySelectorAll('[data-s]').forEach(e0 => { const e = e0.classList.contains('ed') ? (e0.querySelector('path.ln')||e0) : e0; let b; try { b = e.getBBox(); } catch(x){ return; } if (!b.width && !b.height) return;
    const mm = inv.multiply(e.getScreenCTM()); const x0 = mm.a*b.x+mm.c*b.y+mm.e, y0 = mm.b*b.x+mm.d*b.y+mm.f, x1 = mm.a*(b.x+b.width)+mm.c*(b.y+b.height)+mm.e, y1 = mm.b*(b.x+b.width)+mm.d*(b.y+b.height)+mm.f;
    if (Math.min(x0,x1) < vb[0]-2 || Math.min(y0,y1) < vb[1]-2 || Math.max(x0,x1) > vb[0]+vb[2]+2 || Math.max(y0,y1) > vb[1]+vb[3]+2){ out++; if (outEx.length < 4) outEx.push((e.textContent||e.getAttribute('class')||'').trim().slice(0,30)); } });
  if (out) W.push(`${out} peça(s) fora do viewBox ${vb.join(' ')}: ${outEx.join(' | ')}`);
  const nEl = svg.querySelectorAll('[data-s]').length; if (nEl < 12) W.push(`diagrama pobre: só ${nEl} peças`);
  // fórmula larga demais (fica minúscula no vídeo)
  (m.fm||[]).forEach((f,i) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;font-size:21px;white-space:nowrap'; d.innerHTML = DL.tex(f.tex, true); document.body.appendChild(d); const w = d.scrollWidth; d.remove(); if (w > 1000) W.push(`fórmula ${i+1} muito larga (${w}px a 21px; > 1000 fica ilegível)`); });
  return {id:m.id, name:m.name, steps:n, warn:W, segs:STUDIO.segs};
})()"""


def atlas_paths(slug):
    if slug == 'dl':
        return None, None
    if slug in ('fin', 'fpa', 'ma', 'cont', 'alm'):   # atlas de finanças: fontes em scripts/fin_atlas/src
        d = HERE.parents[0] / 'fin_atlas' / 'src'   # config_<atlas>.js é gerado por fin_atlas/build.py
        return d / 'models', d / ('config.js' if slug == 'fin' else f'config_{slug}.js')
    d = HERE / 'atlas' / slug
    return d / 'models', d / 'config.js'


def files_for(slug, ids):
    import re
    mdir, _ = atlas_paths(slug)
    d = mdir or (HERE.parents[0] / 'deep_learning' / 'src' / 'models')
    out = []
    for f in sorted(d.glob('*.js')):
        t = f.read_text(encoding='utf-8')
        if any(re.search(r"DL\.model\(\{\s*id\s*:\s*'" + re.escape(i) + "'", t) for i in ids):
            out.append(str(f))
    return out


def build(slug, out_html, models_glob='*.js', files=None):
    mdir, conf = atlas_paths(slug)
    cmd = [sys.executable, str(HERE / 'build_dl.py'), '--out', str(out_html), '--models', models_glob]
    if mdir:
        cmd += ['--models-dir', str(mdir), '--config', str(conf)]
    if files:
        cmd += ['--files', *files]
    cmd += ['--theme', os.environ.get('VTHEME', 'dark')]
    en = HERE / 'atlas' / 'i18n' / f'{slug}.en.json'
    parts = sorted((HERE / 'atlas' / 'i18n' / 'parts' / slug).glob('*.en.json'))
    if mdir and parts:   # legendas EN escritas por modelo (agentes) entram por cima do arquivo do atlas
        db = json.loads(en.read_text(encoding='utf-8')) if en.exists() else {}
        for p in parts:
            db[p.name[:-len('.en.json')]] = json.loads(p.read_text(encoding='utf-8'))
        en = pathlib.Path(tempfile.gettempdir()) / f'vm_{slug}_{os.getpid()}.en.json'
        en.write_text(json.dumps(db, ensure_ascii=False), encoding='utf-8')
    if mdir and en.exists():
        cmd += ['--i18n', str(en)]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise SystemExit('build falhou:\n' + r.stderr[-3000:])
    return r.stdout.strip()


def list_ids(slug):
    mdir, _ = atlas_paths(slug)
    import re
    ids = []
    files = sorted((mdir or (HERE.parents[0] / 'deep_learning' / 'src' / 'models')).glob('*.js'))
    for f in files:
        ids += re.findall(r"DL\.model\(\{\s*id\s*:\s*'([^']+)'", f.read_text(encoding='utf-8'))
    return ids


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--atlas', required=True)
    ap.add_argument('--ids', default='')
    ap.add_argument('--out', default=str(SCR))
    ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--port', type=int, default=9390)
    a = ap.parse_args()
    out = pathlib.Path(a.out) / a.atlas
    out.mkdir(parents=True, exist_ok=True)
    html = out / f'studio_{a.atlas}_{a.port}.html'
    ids = [x for x in a.ids.split(',') if x] or list_ids(a.atlas)
    files = files_for(a.atlas, ids) if a.ids else None
    if a.ids and not files:
        raise SystemExit('nenhum arquivo contém esses ids: ' + a.ids)
    print(build(a.atlas, html, files=files))
    b = vidcap.Browser(a.port)
    FMT45 = os.environ.get('VFMT') == '45'
    if FMT45:
        b.c.call('Emulation.setDeviceMetricsOverride', width=540, height=675, deviceScaleFactor=b.dpr, mobile=False)
    total_warn = 0
    try:
        for mid in ids:
            url = html.resolve().as_uri() + f'?m={mid}' + ('&fmt=45' if FMT45 else '')
            try:
                b.load(url)
                rep = b.c.ev(LINT_JS)
            except Exception as e:
                print(f'### {mid}: FALHA AO CARREGAR: {e}')
                total_warn += 1
                continue
            errs = list(b.c.errors)
            segs = rep['segs']
            times = [2600]
            for s in segs:
                if s['k'] == 'step':
                    times.append(int(s['t0'] + (s['t1'] - s['t0']) * .8))
                elif s['k'] == 'result':
                    times.append(int(s['t1'] - 1200))
            times.append(59000)
            shots = []
            if not a.no_sheet:
                t = 0.0
                for i, ms in enumerate(times):
                    while t + 100 < ms:
                        b.c.ev(f'__vt.to({t:.1f})')
                        t += 100
                    p = out / f'_{mid}_{i:02d}.png'
                    p.write_bytes(b.frame(ms, fmt='png'))
                    shots.append(str(p))
                    t = ms
                errs = list(b.c.errors)
                sheet = out / f'{mid}.png'
                subprocess.run([sys.executable, '-P', str(HERE / 'sheet.py'), str(sheet), '300', *shots], capture_output=True)
                for p in shots:
                    try:
                        os.remove(p)
                    except OSError:
                        pass
            w = rep['warn'] + [f'erro JS: {e[:200]}' for e in errs[:5]]
            total_warn += len(w)
            print(f"### {mid} ({rep['name']}, {rep['steps']} passos){' prancha: ' + str(out / (mid + '.png')) if not a.no_sheet else ''}")
            for x in w:
                print('   - ' + x)
            if not w:
                print('   ok')
    finally:
        b.close()
    print(f'TOTAL avisos: {total_warn}')


if __name__ == '__main__':
    main()
