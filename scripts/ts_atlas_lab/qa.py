"""QA do Laboratório "Modelos em execução" do time_series_atlas.html (Chrome headless + CDP).

Uso:
  python scripts/ts_atlas_lab/qa.py <pasta_saida> [ids ...] [--steps] [--compact] [--lint-only]

Sem ids, testa todos os modelos registrados. Para cada modelo:
  * roda __lab.lint(id): texto que estoura caixas, peças fora do viewBox, textos sobrepostos,
    NaN/undefined, erros KaTeX, passos sem peça/termo aceso, linha "ao vivo" com erro;
  * salva <id>_final.png (estado completo) e, com --steps, <id>_s1.png … <id>_sN.png;
  * com --compact, salva também <id>_drawer.png (versão do painel lateral, 560 px).
Imprime as exceções de JS capturadas. Requer websocket-client.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import base64, json, os, subprocess, sys, tempfile, threading, time, urllib.request
import websocket

ROOT = Path(__file__).resolve().parents[2]
CHROME = Path(os.environ.get('PROGRAMFILES', 'C:/Program Files')) / 'Google/Chrome/Application/chrome.exe'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class CDP:
    def __init__(self, url):
        self.ws = websocket.create_connection(url, timeout=120, suppress_origin=True)
        self.n = 0
        self.errors = []

    def call(self, method, **params):
        self.n += 1
        rid = self.n
        self.ws.send(json.dumps({'id': rid, 'method': method, 'params': params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get('method') == 'Runtime.exceptionThrown':
                d = msg['params']['exceptionDetails']
                self.errors.append(d.get('exception', {}).get('description') or d.get('text'))
            if msg.get('method') == 'Runtime.consoleAPICalled' and msg['params']['type'] == 'error':
                self.errors.append(' '.join(str(a.get('value', a.get('description'))) for a in msg['params']['args']))
            if msg.get('method') == 'Log.entryAdded' and msg['params']['entry'].get('level') == 'error':
                e = msg['params']['entry']
                self.errors.append(f"{e.get('text')} {e.get('url', '')}")
            if msg.get('id') == rid:
                if 'error' in msg:
                    raise RuntimeError(msg['error'])
                return msg.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description') or r['exceptionDetails'])
        return r.get('result', {}).get('value')

    def shot(self, path, rect):
        clip = {'x': rect['x'], 'y': rect['y'], 'width': rect['w'], 'height': rect['h'], 'scale': 1}
        r = self.call('Page.captureScreenshot', format='png', clip=clip, captureBeyondViewport=True)
        Path(path).write_bytes(base64.b64decode(r['data']))


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    flags = {a for a in sys.argv[1:] if a.startswith('--')}
    if not args:
        print(__doc__)
        return
    out = Path(args[0]); out.mkdir(parents=True, exist_ok=True)
    ids = args[1:]
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port
    profile = tempfile.mkdtemp(prefix='tslab-chrome-')
    proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
                             '--disable-extensions', '--window-size=1440,1900', '--mute-audio', '--hide-scrollbars', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    total_issues = 0
    try:
        pf = Path(profile) / 'DevToolsActivePort'
        for _ in range(200):
            if pf.exists():
                break
            time.sleep(.1)
        dport = int(pf.read_text().splitlines()[0])
        tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
        cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
        cdp.call('Page.enable'); cdp.call('Runtime.enable'); cdp.call('Log.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', width=1440, height=1900, deviceScaleFactor=1, mobile=False)
        cdp.call('Page.navigate', url=f'http://127.0.0.1:{port}/time_series_atlas.html')
        time.sleep(2.5)
        cdp.js("new Promise(r=>{(function w(){(window.LAB&&window.katex&&document.fonts&&document.fonts.status==='loaded')?r(1):setTimeout(w,100)})()})")
        cdp.js("try{localStorage.setItem('tsAtlasGuideSeen','1')}catch(e){}; document.getElementById('onboardingGuide')?.classList.remove('show'); const st=document.createElement('style'); st.textContent='#onboardingGuide{display:none!important}'; document.head.appendChild(st); 1")
        all_ids = cdp.js('__lab.ids()')
        ids = ids or all_ids
        print(f'{len(all_ids)} modelos registrados; testando {len(ids)}')
        for mid in ids:
            if mid not in all_ids:
                print(f'[{mid}] id desconhecido'); continue
            issues = cdp.js(f'__lab.lint({json.dumps(mid)})') or []
            errs = [i for i in issues if not i.startswith('aviso')]
            total_issues += len(errs)
            print(f'[{mid}] ' + ('OK' if not issues else f'{len(errs)} problema(s), {len(issues) - len(errs)} aviso(s)'))
            for i in issues:
                print('   -', i)
            if '--lint-only' in flags:
                continue
            n = cdp.js(f'LAB.byId[{json.dumps(mid)}].steps.length')
            rect = cdp.js(f'__lab.solo({json.dumps(mid)},"all")')
            time.sleep(.35)
            cdp.shot(out / f'{mid}_final.png', rect)
            if '--steps' in flags:
                for k in range(n):
                    rect = cdp.js(f'__lab.solo({json.dumps(mid)},{k})')
                    time.sleep(.25)
                    cdp.shot(out / f'{mid}_s{k + 1}.png', rect)
            if '--compact' in flags:
                rect = cdp.js(f'__lab.solo({json.dumps(mid)},"all",true)')
                time.sleep(.3)
                cdp.shot(out / f'{mid}_drawer.png', rect)
        print('erros JS:', cdp.errors or 'nenhum')
        print(f'TOTAL de problemas (sem avisos): {total_issues}')
    finally:
        proc.terminate()
        server.shutdown()


if __name__ == '__main__':
    main()
