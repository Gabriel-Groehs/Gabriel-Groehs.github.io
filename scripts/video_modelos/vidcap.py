"""Captura quadro a quadro de páginas HTML (Chrome headless + CDP) e codifica MP4 H.264.

Cada job: {"url": "...", "out": "x.mp4", "dur": 60, "fps": 30}
       ou {"url": "...", "shots": [[ms, "a.png"], ...]}   (QA: quadros soltos)
A página deve definir window.__studioReady = true quando estiver pronta; o tempo é
virtual (vt.js): nada anda entre um quadro e outro, então o resultado é determinístico.

Uso:
  python vidcap.py jobs.json --workers 8
  python vidcap.py --url file:///.../studio.html?m=lstm --out lstm.mp4
Requer: websocket-client; ffmpeg (env FFMPEG ou imageio_ffmpeg em PYLIB).
"""
import argparse, base64, json, os, pathlib, shutil, subprocess, sys, tempfile, time, urllib.request
import multiprocessing as mp
try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # nomes com β/σ no log não derrubam o lote
except Exception:
    pass

HERE = pathlib.Path(__file__).resolve().parent
CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
VT_JS = (HERE / 'vt.js').read_text(encoding='utf-8')


def find_ffmpeg():
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    pylib = os.environ.get('PYLIB')
    if pylib and pylib not in sys.path:
        sys.path.insert(0, pylib)
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which('ffmpeg') or 'ffmpeg'


class CDP:
    def __init__(self, url):
        import websocket
        self.ws = websocket.create_connection(url, max_size=None, timeout=120)
        self.mid = 0
        self.errors = []

    def call(self, method, **params):
        self.mid += 1
        mid = self.mid
        self.ws.send(json.dumps({'id': mid, 'method': method, 'params': params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get('id') == mid:
                if 'error' in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get('result', {})
            m = msg.get('method')
            if m == 'Runtime.exceptionThrown':
                d = msg['params']['exceptionDetails']
                self.errors.append((d.get('exception') or {}).get('description') or d.get('text'))
            elif m == 'Runtime.consoleAPICalled' and msg['params'].get('type') == 'error':
                self.errors.append(' '.join(str(a.get('value', a.get('description', ''))) for a in msg['params'].get('args', [])))

    def ev(self, expr, await_promise=False):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=await_promise)
        if 'exceptionDetails' in r:
            raise RuntimeError('JS: ' + json.dumps(r['exceptionDetails'])[:600])
        return r.get('result', {}).get('value')


class Browser:
    def __init__(self, port, w=540, h=960, dpr=2):
        self.port, self.w, self.h, self.dpr = port, w, h, dpr
        self.udd = tempfile.mkdtemp(prefix=f'vidcap{port}_')
        args = [CHROME, '--headless=new', f'--remote-debugging-port={port}', f'--user-data-dir={self.udd}',
                '--remote-allow-origins=*', '--hide-scrollbars', '--mute-audio', '--no-first-run',
                '--no-default-browser-check', '--disable-background-timer-throttling',
                '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
                '--force-color-profile=srgb', '--allow-file-access-from-files', '--disable-extensions',
                f'--window-size={w},{h}', 'about:blank']
        self.proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        ws = None
        for _ in range(100):
            if port == 0:   # porta livre escolhida pelo Chrome: não colide com outras sessões
                f = pathlib.Path(self.udd) / 'DevToolsActivePort'
                try:
                    port = int(f.read_text().split()[0])
                    self.port = port
                except Exception:
                    time.sleep(0.2)
                    continue
            try:
                tabs = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list', timeout=2).read())
                pages = [t for t in tabs if t.get('type') == 'page']
                if pages:
                    ws = pages[0]['webSocketDebuggerUrl']
                    break
            except Exception:
                pass
            time.sleep(0.2)
        if not ws:
            raise RuntimeError('Chrome não respondeu')
        self.c = CDP(ws)
        self.c.call('Page.enable')
        self.c.call('Runtime.enable')
        self.c.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=dpr, mobile=False)
        self.c.call('Page.addScriptToEvaluateOnNewDocument', source=VT_JS)

    def load(self, url, timeout=60):
        self.c.errors = []
        self.c.call('Page.navigate', url=url)
        t0 = time.time()
        while time.time() - t0 < timeout:
            time.sleep(0.25)
            try:
                st = self.c.ev("window.__studioReady===true ? 'ok' : (window.__studioError||'')")
            except Exception:
                st = ''
            if st == 'ok':
                return True
            if st:
                raise RuntimeError('página: ' + st)
        raise RuntimeError('timeout esperando __studioReady: ' + url)

    def frame(self, ms, fmt='jpeg', q=94):
        self.c.ev(f'__vt.to({ms:.3f})')
        r = self.c.call('Page.captureScreenshot', format=fmt, quality=q, optimizeForSpeed=True) if fmt == 'jpeg' \
            else self.c.call('Page.captureScreenshot', format='png')
        return base64.b64decode(r['data'])

    def close(self):
        try:
            self.c.call('Browser.close')
        except Exception:
            pass
        try:
            self.proc.wait(timeout=5)
        except Exception:
            self.proc.kill()
        shutil.rmtree(self.udd, ignore_errors=True)


def run_job(b, job, ff):
    url = job['url']
    w, h = job.get('w', 540), job.get('h', 960)
    if (w, h) != (b.w, b.h):
        b.w, b.h = w, h
        b.c.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=b.dpr, mobile=False)
    b.load(url)
    fps = job.get('fps', 30)
    if 'shots' in job:
        shots = sorted(job['shots'], key=lambda s: s[0])
        step = 1000.0 / fps
        t = 0.0
        for ms, path in shots:
            while t + step < ms:
                b.c.ev(f'__vt.to({t:.3f})')
                t += step
            data = b.frame(ms, fmt='png')
            pathlib.Path(path).parent.mkdir(parents=True, exist_ok=True)
            pathlib.Path(path).write_bytes(data)
            t = ms
        return {'url': url, 'shots': len(shots), 'errors': b.c.errors[:8]}
    out = pathlib.Path(job['out'])
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix('.part.mp4')
    n = int(round(job.get('dur', 60) * fps))
    cmd = [ff, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(fps), '-c:v', 'mjpeg', '-i', '-',
           '-c:v', 'libx264', '-preset', job.get('preset', 'medium'), '-crf', str(job.get('crf', 18)),
           '-threads', str(job.get('threads', 3)), '-x264-params', 'rc-lookahead=20:colorprim=bt709:transfer=bt709:colormatrix=bt709',
           '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
           '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
           '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2', '-r', str(fps),
           '-movflags', '+faststart', '-metadata', f"title={job.get('title', out.stem)}",
           '-metadata', 'artist=Gabriel Groehs', str(tmp)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    t0 = time.time()
    try:
        for i in range(n):
            p.stdin.write(b.frame(i * 1000.0 / fps, q=job.get('q', 94)))
    finally:
        p.stdin.close()
        p.wait()
    if p.returncode != 0:
        raise RuntimeError('ffmpeg falhou: ' + str(out))
    os.replace(tmp, out)
    return {'url': url, 'out': str(out), 'frames': n, 'sec': round(time.time() - t0, 1), 'errors': b.c.errors[:8]}


def worker(idx, q, res, ff, base=9400):
    b = None
    try:
        b = Browser(base + idx)
        while True:
            job = q.get()
            if job is None:
                break
            try:
                r = run_job(b, job, ff)
            except Exception as e:
                r = {'url': job.get('url'), 'out': job.get('out'), 'fail': str(e)[:500]}
                try:
                    b.close()
                except Exception:
                    pass
                b = Browser(base + idx)
            res.put(r)
    finally:
        if b:
            b.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('jobs', nargs='?')
    ap.add_argument('--url')
    ap.add_argument('--out')
    ap.add_argument('--dur', type=float, default=60)
    ap.add_argument('--workers', type=int, default=6)
    ap.add_argument('--log')
    ap.add_argument('--skip-existing', action='store_true')
    ap.add_argument('--port-base', type=int, default=9400)
    a = ap.parse_args()
    ff = find_ffmpeg()
    if a.jobs:
        jobs = json.loads(pathlib.Path(a.jobs).read_text(encoding='utf-8'))
    else:
        jobs = [{'url': a.url, 'out': a.out, 'dur': a.dur}]
    if a.skip_existing:
        jobs = [j for j in jobs if 'out' not in j or not pathlib.Path(j['out']).exists()]
    nw = max(1, min(a.workers, len(jobs)))
    q, res = mp.Queue(), mp.Queue()
    for j in jobs:
        q.put(j)
    for _ in range(nw):
        q.put(None)
    ps = [mp.Process(target=worker, args=(i, q, res, ff, a.port_base)) for i in range(nw)]
    for p in ps:
        p.start()
    done, fails = 0, 0
    logf = open(a.log, 'a', encoding='utf-8') if a.log else None
    t0 = time.time()
    while done < len(jobs):
        r = res.get()
        done += 1
        if 'fail' in r:
            fails += 1
        line = json.dumps(r, ensure_ascii=False)
        print(f'[{done}/{len(jobs)} {time.time()-t0:.0f}s] {line}', flush=True)
        if logf:
            logf.write(line + '\n')
            logf.flush()
    for p in ps:
        p.join()
    print(f'FIM: {done} jobs, {fails} falhas, {time.time()-t0:.0f}s')


if __name__ == '__main__':
    main()
