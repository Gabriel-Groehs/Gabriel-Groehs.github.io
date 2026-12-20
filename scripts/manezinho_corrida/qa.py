"""QA da Corrida da Ilha em Chrome headless (CDP).

Uso:  python scripts/manezinho_corrida/qa.py <pasta_saida> <cenario> [cenario ...]

Sobe um servidor local em 127.0.0.1, abre manezinho_corrida.html num Chrome isolado
(porta de depuração livre, perfil próprio), liga o modo manual (__corrida.manual = true)
e avança o jogo quadro a quadro, salvando capturas PNG e as exceções de JS.
Requer websocket-client. Som: o jogo começa mudo e o Chrome roda com --mute-audio.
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

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class CDP:
    def __init__(self, url):
        self.ws = websocket.create_connection(url, timeout=600, suppress_origin=True)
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
            if msg.get('method') == 'Runtime.consoleAPICalled' and msg['params']['type'] in ('error', 'warning'):
                self.errors.append(msg['params']['type'] + ': ' + ' '.join(str(a.get('value', a.get('description'))) for a in msg['params']['args'])[:400])
            if msg.get('id') == rid:
                if 'error' in msg:
                    raise RuntimeError(msg['error'])
                return msg.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description') or r['exceptionDetails'])
        return r.get('result', {}).get('value')

    def shot(self, path):
        r = self.call('Page.captureScreenshot', format='png')
        Path(path).write_bytes(base64.b64decode(r['data']))


ESPERA_TITULO = "new Promise(r=>{(function w(){window.__corrida?r(1):setTimeout(w,50)})()})"


def corrida(pista, carro, adv=5, voltas=3, extra=''):
    return f"__corrida.manual=true; __corrida.correr({{pista:'{pista}',carro:'{carro}',adv:{adv},voltas:{voltas},qualidade:'media'}}).then(()=>{{{extra}; return __corrida.estado}})"


def tour(pista, carro):
    # Larga, dirige no piloto automático e fotografa alguns pontos da volta.
    return [
        ('js', corrida(pista, carro)),
        ('js', '__corrida.passo(4); 1'), ('shot', f'{pista}_grid'),
        ('js', "__corrida.passo(300); __corrida.estado"),
        ('js', "__corrida.passo(240); JSON.stringify({e:__corrida.estado, v:Math.round(__corrida.jogador.vf*3.6), s:__corrida.jogador.s, N:__corrida.pista.N})"), ('shot', f'{pista}_a'),
        ('js', "__corrida.passo(900); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), s:__corrida.jogador.s, lat:__corrida.jogador.lat.toFixed(1), pos:__corrida.pilotos.map(p=>p.s)})"), ('shot', f'{pista}_b'),
        ('js', "__corrida.camModo=1; __corrida.passo(700); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), s:__corrida.jogador.s})"), ('shot', f'{pista}_c'),
        ('js', "__corrida.camModo=2; __corrida.passo(500); 1"), ('shot', f'{pista}_d'),
    ]


def bot_volta(pista, carro, semFreio=False):
    """Piloto de teclado: só teclas (esquerda/direita, acelera/freia), mira à frente e freia pela curva que vem."""
    return corrida(pista, carro, adv=0, voltas=2) + r""".then(()=>{
  const C=__corrida, P=C.pista, J=C.jogador, N=P.N, U=CorridaUtil;
  C.passo(330);
  const log=[]; let fora=0, maxLat=0, trocas=0, ultimoDir=0, vmin=1e9, quadros=0, contramao=0;
  const lapIni = J.cruzou;
  while(J.cruzou < 3 && quadros < 60*400){
    const look=6+Math.abs(J.vf)*.4, i=(J.s+Math.round(look/P.ds))%N;
    const alfa=U.angDiff(Math.atan2(P.px[i]-J.x, P.pz[i]-J.z), J.h);
    const dir = alfa < -.04 ? 1 : alfa > .04 ? -1 : 0;
    if (dir && dir!==ultimoDir) trocas++; if (dir) ultimoDir=dir;
    // Freia como gente: olha a curva mais apertada nos próximos ~ (distância de frenagem) metros.
    const g = J.perf.grip*9.81*.8, fr = J.perf.freio*.7;
    let vt=1e9; const K=Math.round((J.vf*J.vf/(2*fr)+15)/P.ds);
    for(let k=0;k<K;k++){ const j=(J.s+k)%N, v=Math.sqrt(g/Math.max(1e-4,Math.abs(P.curv[j]))); vt=Math.min(vt, Math.sqrt(v*v+2*fr*k*P.ds)); }
    C.entrada=""" + ("{acel:1, freio:0, dir}" if semFreio else "{acel: J.vf<vt-1?1:0, freio: J.vf>vt+2?1:0, dir}") + r""";
    const b0=J.batidas||0; C.passo(1,1/60); quadros++;
    if ((J.batidas||0)>b0 && log.length<30) log.push([J.s, Math.round(J.vf*3.6), Math.round(1/Math.max(1e-4,Math.abs(P.curv[J.s]))), J.ar?'ar':'', Math.round(P.py[J.s])]);
    if (Math.abs(J.lat) > P.W/2+.3) fora++;
    maxLat=Math.max(maxLat, Math.abs(J.lat)); if (J.cruzou>=2) vmin=Math.min(vmin, J.vf*3.6);
  }
  C.entrada=null;
  return JSON.stringify({pista:'""" + pista + r"""', carro:'""" + carro + r"""', volta:J.melhor.toFixed(1), batidas:J.batidas||0, foraPct:(100*fora/quadros).toFixed(1), maxLat:maxLat.toFixed(1), trocasPorSeg:(trocas/(quadros/60)).toFixed(2), vminKmh:Math.round(vmin), log});
})"""


SCEN = {
    'menu': [
        ('wait', 2.5), ('js', '__corrida.manual=true; __corrida.passo(30); 1'), ('shot', 'inicio'),
        ('js', '__corrida.abrirPistas(); __corrida.passo(2); 1'), ('shot', 'pistas'),
        ('js', "__corrida.abrirGaragem(); new Promise(r=>setTimeout(r,6000)).then(()=>{__corrida.passo(10);return 1})"), ('shot', 'garagem_f1'),
    ],
    'garagem': [
        ('wait', 1.0), ('js', '__corrida.manual=true; __corrida.abrirGaragem(); 1'),
    ] + [x for c in ['f1', 'ferrari', 'supercar', 'gt', 'jdm', 'muscle', 'camaro', 'mint', 'sedan', 'cruze'] for x in [
        ('js', f"__corrida.escolherCarro('{c}').then(()=>{{__corrida.passo(3); return 1}})"), ('shot', f'garagem_{c}')]],
    'centro': tour('centro', 'ferrari'),
    'autodromo': tour('autodromo', 'f1'),
    'serra': tour('serra', 'supercar'),
    'praia': tour('praia', 'jdm'),
    'manual': [
        ('js', corrida('serra', 'ferrari', adv=3)),
        ('js', "__corrida.passo(330); __corrida.estado"),
        ('key', ('down', 'ArrowUp')), ('js', "__corrida.passo(240); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), s:__corrida.jogador.s, lat:__corrida.jogador.lat.toFixed(2)})"),
        ('shot', 'reta'),
        ('key', ('down', 'ArrowLeft')), ('js', "__corrida.passo(60); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), h:__corrida.jogador.h.toFixed(2), lat:__corrida.jogador.lat.toFixed(2), der:(__corrida.jogador.deriva||0).toFixed(2)})"),
        ('shot', 'esquerda'),
        ('key', ('up', 'ArrowLeft')), ('key', ('down', 'ArrowRight')), ('key', ('down', 'Space')),
        ('js', "__corrida.passo(40); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), h:__corrida.jogador.h.toFixed(2), lat:__corrida.jogador.lat.toFixed(2), der:(__corrida.jogador.deriva||0).toFixed(2)})"),
        ('shot', 'derrapagem'),
        ('key', ('up', 'Space')), ('key', ('up', 'ArrowRight')), ('key', ('up', 'ArrowUp')), ('key', ('down', 'ArrowDown')),
        ('js', "__corrida.passo(200); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), lat:__corrida.jogador.lat.toFixed(2)})"),
        ('js', "__corrida.passo(120); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), s:__corrida.jogador.s})"),
        ('key', ('up', 'ArrowDown')), ('key', ('down', 'KeyR')), ('key', ('up', 'KeyR')),
        ('js', "__corrida.passo(5); JSON.stringify({v:Math.round(__corrida.jogador.vf*3.6), lat:__corrida.jogador.lat.toFixed(2), x:__corrida.jogador.x.toFixed(1)})"),
        ('js', "__corrida.camModo=2; __corrida.passo(3); 1"), ('shot', 'capo'),
    ],
    'manualgiro': [
        ('js', corrida('autodromo', 'ferrari', adv=0)),
        ('js', "__corrida.passo(330); __corrida.estado"),
        ('key', ('down', 'ArrowUp')), ('js', "__corrida.passo(200); 1"),
        ('key', ('down', 'ArrowLeft')), ('wait', .3),
        ('js', "(()=>{const j=__corrida.jogador, o=[]; for(let k=0;k<8;k++){__corrida.passo(9); o.push([Math.round(j.vf*3.6), j.steerIn, j.steer.toFixed(2), j.h.toFixed(2), (j.deriva||0).toFixed(1), j.lat.toFixed(1), j.batidas||0]);} return JSON.stringify(o)})()"),
        ('key', ('up', 'ArrowLeft')),
    ],
    'faixas': [
        ('js', corrida('praia', 'jdm', adv=0)),
        ('js', "__corrida.passo(3); 1"), ('shot', 'com_sombra'),
        ('js', "__corrida.renderer.shadowMap.enabled=false; __corrida.pista.grupo.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)}}); __corrida.passo(2); 1"), ('shot', 'sem_sombra'),
        ('js', "__corrida.pista.grupo.children.filter(o=>o.isMesh&&o.geometry.attributes.position.count>80000).forEach(o=>o.visible=false); __corrida.passo(2); 1"), ('shot', 'sem_relevo'),
    ],
    'pintura': [
        ('js', '__corrida.manual=true; __corrida.abrirGaragem(); 1'),
        ('js', "__corrida.escolherCarro('f1').then(()=>{ document.querySelectorAll('.libre')[10].click(); __corrida.passo(3); return 1})"), ('shot', 'f1_manezinho'),
        ('js', "(()=>{ const i=document.querySelector('input[data-c=primaria]'); i.value='#19c37d'; i.dispatchEvent(new Event('input')); const j=document.querySelector('input[data-c=secundaria]'); j.value='#ffffff'; j.dispatchEvent(new Event('input')); document.querySelector('#pc-acab [data-v=cromado]').click(); __corrida.passo(3); return 1})()"), ('shot', 'f1_livre_cromado'),
        ('js', "JSON.stringify(Object.fromEntries(Object.entries(__corrida.vitrine.carro.f1).map(([k,ms])=>[k,ms.map(m=>[m.name,m.color.getHexString(),m.metalness,m.roughness,!!m.map,m.envMapIntensity])])))"),
        ('js', "__corrida.escolherCarro('ferrari').then(()=>{ document.querySelectorAll('.amostra')[5].click(); document.querySelector('#pc-acab [data-v=fosco]').click(); __corrida.passo(3); return 1})"), ('shot', 'ferrari_azul_fosco'),
        ('js', "__corrida.escolherCarro('jdm').then(()=>{ document.querySelectorAll('.amostra')[7].click(); __corrida.passo(3); return 1})"), ('shot', 'jdm_verde'),
        ('js', "__corrida.escolherCarro('mint').then(()=>{ document.querySelectorAll('.amostra')[3].click(); __corrida.passo(3); return 1})"), ('shot', 'mint_rosa'),
        ('js', "__corrida.escolherCarro('cruze').then(()=>{ document.querySelectorAll('.amostra')[14].click(); __corrida.passo(3); return 1})"), ('shot', 'cruze_dourado'),
        ('js', "localStorage.removeItem('manezinho-corrida-v1'); 1"),
    ],
    'curva': [('js', bot_volta(p, c)) for p, c in [('centro','ferrari'),('autodromo','f1'),('serra','supercar'),('praia','muscle'),('centro','cruze'),('autodromo','ferrari')]],
    'afundado': [('js', bot_volta(p, c, True)) for p, c in [('centro','ferrari'),('autodromo','f1'),('serra','supercar'),('praia','muscle')]],
    'som': [
        ('js', corrida('autodromo', 'ferrari', adv=2)),
        ('js', "__corrida.testeAudio()"),
        ('js', "__corrida.passo(60); new Promise(r=>setTimeout(r,500)).then(()=>JSON.stringify(['largada parado', __corrida.medirAudio()]))"),
        ('js', "__corrida.entrada={acel:1}; __corrida.passo(300); __corrida.passo(240); new Promise(r=>setTimeout(r,400)).then(()=>JSON.stringify(['acelerando '+Math.round(__corrida.jogador.vf*3.6)+' km/h', __corrida.medirAudio()]))"),
        ('js', "__corrida.passo(120); new Promise(r=>setTimeout(r,400)).then(()=>JSON.stringify(['mais rápido '+Math.round(__corrida.jogador.vf*3.6)+' km/h', __corrida.medirAudio()]))"),
        ('js', "__corrida.entrada={acel:1,dir:1,mao:true}; __corrida.passo(40); new Promise(r=>setTimeout(r,300)).then(()=>JSON.stringify(['derrapando', __corrida.medirAudio()]))"),
        ('js', "__corrida.entrada={freio:1}; __corrida.passo(20); new Promise(r=>setTimeout(r,300)).then(()=>JSON.stringify(['freando', __corrida.medirAudio()]))"),
        ('js', "__corrida.entrada=null; document.getElementById('b-sair').click(); __corrida.passo(5); new Promise(r=>setTimeout(r,900)).then(()=>{__corrida.passo(2); return JSON.stringify(['menu', __corrida.medirAudio()])})"),
    ],
    'curva2': [('js', bot_volta(p, c)) for p, c in [('serra','supercar'),('praia','muscle')]],
    'volta': [
        ('js', corrida('autodromo', 'f1', adv=5, voltas=1)),
        ('js', "for(let k=0;k<200 && __corrida.estado!=='resultado';k++) __corrida.passo(60); JSON.stringify({e:__corrida.estado, t:__corrida.pilotos.map(p=>[p.nome,p.tempo.toFixed(1),p.melhor.toFixed(1)])})"),
        ('shot', 'resultado'),
    ],
}


def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    names = sys.argv[2:] or ['menu']
    url_extra = os.environ.get('CORRIDA_QS', 'auto=1')
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port
    profile = tempfile.mkdtemp(prefix='corrida-chrome-')
    proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
                             '--disable-extensions', '--window-size=1366,800', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader',
                             '--ignore-gpu-blocklist', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        pf = Path(profile) / 'DevToolsActivePort'
        for _ in range(300):
            if pf.exists():
                break
            time.sleep(.1)
        dport = int(pf.read_text().splitlines()[0])
        tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
        cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
        cdp.call('Page.enable'); cdp.call('Runtime.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', width=1366, height=800, deviceScaleFactor=1, mobile=False)
        for name in names:
            qs = 'teste=1' if name.startswith('manual') or name.startswith('curva') or name == 'som' else url_extra
            cdp.call('Page.navigate', url=f'http://127.0.0.1:{port}/manezinho_corrida.html?{qs}')
            time.sleep(1.5)
            cdp.js(ESPERA_TITULO)
            t0 = time.time()
            for op, arg in SCEN[name]:
                if op == 'wait':
                    time.sleep(arg)
                elif op == 'js':
                    v = cdp.js(arg)
                    if v is not None:
                        print(name, f'[{time.time() - t0:5.1f}s] ->', str(v)[:700])
                elif op == 'key':
                    kind, code = arg
                    vk = {'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39, 'Space': 32, 'KeyR': 82}[code]
                    key = ' ' if code == 'Space' else code[3:].lower() if code.startswith('Key') else code
                    cdp.call('Input.dispatchKeyEvent', type='keyDown' if kind == 'down' else 'keyUp', code=code, key=key, windowsVirtualKeyCode=vk)
                elif op == 'shot':
                    cdp.shot(out / f'{name}_{arg}.png')
            print(name, 'erros JS:', cdp.errors or 'nenhum')
            cdp.errors = []
    finally:
        proc.terminate()
        server.shutdown()


if __name__ == '__main__':
    main()
