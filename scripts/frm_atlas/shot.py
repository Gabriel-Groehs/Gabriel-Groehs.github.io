"""Screenshot helper. Usage:
python -P shot.py <page relative to repo> <url-suffix> <out.png> [W H wait_s] [--full] [--js "expr"] [--clip "#selector"]
Multiple captures: --multi file.json with [{"suffix":..,"out":..,"js":..,"wait":..,"clip":..,"full":..}]
"""
import sys, json, time, base64, tempfile, subprocess, threading, urllib.request
from pathlib import Path
from http.server import ThreadingHTTPServer
from functools import partial
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ts_atlas_lab"))
from qa import CDP, Quiet, ROOT, CHROME


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    a = sys.argv[1:]
    opts = {}
    pos = []
    i = 0
    while i < len(a):
        if a[i] in ('--js', '--clip', '--multi', '--jsout'):
            opts[a[i][2:]] = a[i + 1]; i += 2
        elif a[i] == '--full':
            opts['full'] = True; i += 1
        else:
            pos.append(a[i]); i += 1
    page = pos[0]
    W = int(pos[3]) if len(pos) > 3 else 1600
    H = int(pos[4]) if len(pos) > 4 else 900
    jobs = json.loads(Path(opts['multi']).read_text(encoding='utf-8')) if 'multi' in opts else [
        {'suffix': pos[1], 'out': pos[2], 'wait': float(pos[5]) if len(pos) > 5 else 2.5, 'js': opts.get('js'), 'clip': opts.get('clip'), 'full': opts.get('full'), 'jsout': opts.get('jsout')}]
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port
    profile = tempfile.mkdtemp(prefix='frm-shot-')
    proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
                             '--disable-extensions', f'--window-size={W},{H}', '--hide-scrollbars', '--mute-audio', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        pf = Path(profile) / 'DevToolsActivePort'
        for _ in range(300):
            try:
                if pf.read_text().strip():
                    break
            except OSError:  # ainda nao existe, ou o Chrome esta gravando
                pass
            time.sleep(.1)
        dport = int(pf.read_text().splitlines()[0])
        tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
        cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
        cdp.call('Page.enable'); cdp.call('Runtime.enable'); cdp.call('Log.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=False)
        base = f'http://127.0.0.1:{port}/{page}'
        last = None
        for j in jobs:
            url = base + j['suffix']
            if url != last:
                cdp.call('Page.navigate', url=url)
                last = url
            time.sleep(float(j.get('wait', 2.5)))
            if j.get('js'):
                r = cdp.js(j['js'])
                if r is not None and j.get('jsout'):
                    Path(j['jsout']).write_text(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False, indent=1), encoding='utf-8')
                    print('js ->', j['jsout'])
                elif r is not None:
                    print('js:', json.dumps(r, ensure_ascii=False)[:3000])
                time.sleep(float(j.get('after', .6)))
            if not j.get('out'):
                continue
            if j.get('clip'):
                rect = cdp.js("(()=>{const e=document.querySelector(%s);const r=e.getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}})()" % json.dumps(j['clip']))
                cdp.shot(j['out'], rect)
            elif j.get('full'):
                hgt = cdp.js('document.documentElement.scrollHeight')
                cdp.shot(j['out'], {'x': 0, 'y': 0, 'w': W, 'h': hgt})
            else:
                Path(j['out']).write_bytes(base64.b64decode(cdp.call('Page.captureScreenshot', format='png')['data']))
            print('saved', j['out'])
        errs = [e for e in cdp.errors if 'favicon' not in str(e)]
        print('JS errors:', errs or 'none')
    finally:
        proc.terminate()
        server.shutdown()


if __name__ == '__main__':
    main()
