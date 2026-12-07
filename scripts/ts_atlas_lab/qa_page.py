"""QA de integração do Laboratório na página (barra lateral, página #lab, painel de aprofundamento).

Uso: python scripts/ts_atlas_lab/qa_page.py <pasta_saida>
Capturas: lab_page.png (topo da página #lab), lab_play.png (autoplay em andamento),
drawer.png (aprofundamento de um nó com laboratório), sidebar.png (sumário com a Parte VII).
"""
from pathlib import Path
import json, os, subprocess, sys, tempfile, threading, time, urllib.request, base64
from http.server import ThreadingHTTPServer
from functools import partial
sys.path.insert(0, str(Path(__file__).resolve().parent))
from qa import CDP, Quiet, ROOT, CHROME


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port
    profile = tempfile.mkdtemp(prefix='tslab-page-')
    proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
                             '--disable-extensions', '--window-size=1440,900', '--hide-scrollbars', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        pf = Path(profile) / 'DevToolsActivePort'
        for _ in range(200):
            if pf.exists():
                break
            time.sleep(.1)
        dport = int(pf.read_text().splitlines()[0])
        tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
        cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
        cdp.call('Page.enable'); cdp.call('Runtime.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', width=1440, height=900, deviceScaleFactor=1, mobile=False)
        shot = lambda name: Path(out / name).write_bytes(base64.b64decode(cdp.call('Page.captureScreenshot', format='png')['data']))
        base = f'http://127.0.0.1:{port}/time_series_atlas.html'
        cdp.call('Page.navigate', url=base + '#lab')
        time.sleep(3.0)
        print('labMode:', cdp.js("document.querySelector('.stage').classList.contains('labMode')"))
        print('labs:', cdp.js('LAB.defs.length'), '| slots:', cdp.js("document.querySelectorAll('.lab-slot').length"))
        shot('lab_page.png')
        cdp.js("(()=>{document.querySelector('.stage').style.scrollBehavior='auto'; document.querySelector('.lab-slot').scrollIntoView(); return 1})()")
        time.sleep(4.2)
        shot('lab_play.png')
        print('playing/settled:', cdp.js("(()=>{const l=document.querySelector('.lab');return l?[l.classList.contains('playing'),l.classList.contains('settled'),l.querySelector('.lab-stepno').textContent]:null})()"))
        cdp.js("document.querySelector('.sidebar').scrollTop=99999; 1")
        time.sleep(.3)
        shot('sidebar.png')
        # aprofundamento: nó cujo tópico tem laboratório
        target = cdp.js("(()=>{for(const a of ARCHS){for(const n of a.nodes){const k=DD.nodeTopic[n.id];if(k&&LAB.byTopic[k])return [a.id,n.id,k];}}return null})()")
        print('nó com laboratório:', target)
        if target:
            cdp.js(f"DD.goto({json.dumps(target[0])},{json.dumps(target[1])}); 1")
            time.sleep(1.2)
            cdp.js("(()=>{const d=document.getElementById('drawer'), s=document.getElementById('dd-lab'); if(s){d.style.scrollBehavior='auto'; d.scrollTop=s.offsetTop-60;} return 1})()")
            time.sleep(4.0)
            shot('drawer.png')
            print('drawer lab:', cdp.js("!!document.querySelector('#dd-lab .lab')"), '| nav:', cdp.js("[...document.querySelectorAll('#ddNav button')].map(b=>b.textContent).join(' · ')"))
            print('labMode após goto:', cdp.js("document.querySelector('.stage').classList.contains('labMode')"))
        print('erros JS:', [e for e in cdp.errors if 'favicon' not in str(e)] or 'nenhum')
    finally:
        proc.terminate()
        server.shutdown()


if __name__ == '__main__':
    main()
