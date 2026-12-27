"""Syntax-check JS files with headless Chrome (Runtime.compileScript). Usage: python -P jscheck.py file.js [...]"""
import sys, json, time, tempfile, subprocess, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ts_atlas_lab"))
from qa import CDP, CHROME
profile = tempfile.mkdtemp(prefix='frm-chk-')
proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--mute-audio', 'about:blank'],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
try:
    pf = Path(profile) / 'DevToolsActivePort'
    for _ in range(300):
        if pf.exists() and pf.read_text().strip(): break
        time.sleep(.1)
    dport = int(pf.read_text().splitlines()[0])
    tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
    cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
    cdp.call('Runtime.enable')
    for f in sys.argv[1:]:
        src = Path(f).read_text(encoding='utf-8')
        r = cdp.call('Runtime.compileScript', expression=src, sourceURL=Path(f).name, persistScript=False)
        ex = r.get('exceptionDetails')
        if not ex:
            print(Path(f).name, 'OK'); continue
        ln, col = ex.get('lineNumber', 0), ex.get('columnNumber', 0)
        line = src.split('\n')[ln]
        print(Path(f).name, 'ERROR', ex.get('exception', {}).get('description', ex.get('text')), f'line {ln+1} col {col+1}')
        print('  ', line[max(0, col-160):col+80])
finally:
    proc.terminate()
