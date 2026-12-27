"""Duas abas REAIS no mesmo navegador (file://, perfil descartavel, sem som). Uso: python -P qa_tabs.py <candidato.html>"""
import sys, json, time, tempfile, subprocess, urllib.request, os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ts_atlas_lab"))
from qa import CDP, CHROME
page = Path(sys.argv[1]).resolve().as_uri(); prof = tempfile.mkdtemp(prefix='frm-tabs-')
proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--disable-extensions', '--mute-audio', '--window-size=1440,900', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
bad = n = 0
def ck(name, got, want):
    global bad, n; n += 1; ok = want(got) if callable(want) else got == want; bad += not ok; print('ok   ' if ok else 'FALHA', name, '' if ok else '=> %r' % (got,))
try:
    pf = Path(prof) / 'DevToolsActivePort'
    for _ in range(300):
        if pf.exists() and pf.read_text().strip(): break
        time.sleep(.1)
    port = int(pf.read_text().splitlines()[0]); T = []
    for _ in range(2):
        t = json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:%d/json/new?about:blank' % port, method='PUT'))); c = CDP(t['webSocketDebuggerUrl']); c.call('Page.enable'); c.call('Runtime.enable'); c.call('Log.enable'); T.append(c)
    A, B = T
    def go(c, h=''): c.call('Page.navigate', url='about:blank'); time.sleep(.2); c.call('Page.navigate', url=page + h); time.sleep(4); c.js("window.confirm=()=>true;1")
    L = lambda c, k: json.loads(c.js("localStorage.getItem('%s')" % k) or 'null')
    MARK = "(()=>{const b=document.getElementById('completeLesson');b.click();return 1})()"
    go(A); go(B)
    A.js("navigate('capm')"); A.js(MARK); time.sleep(.4); B.js("navigate('bayes')"); B.js(MARK); time.sleep(.4)
    ck('capitulos marcados em abas diferentes ficam os dois', sorted(L(A, 'frm-completed')), ['bayes', 'capm'])
    ck('a memoria das duas abas acompanha', [A.js("[...state.completed].sort().join()"), B.js("[...state.completed].sort().join()")], ['bayes,capm'] * 2)
    A.js("navigate('bayes')"); A.js(MARK); time.sleep(.4); ck('desmarcar numa aba vale na outra', [L(B, 'frm-completed'), B.js("[...state.completed].join()")], [['capm'], 'capm'])
    for c, t in ((A, 'nota A'), (B, 'nota B')): c.js("(()=>{navigate('%s');const e=document.getElementById('lessonNotes');e.value='%s';e.dispatchEvent(new Event('input',{bubbles:true}))})()" % ('capm' if c is A else 'cml', t)); time.sleep(.3)
    ck('anotacoes das duas abas ficam', L(A, 'frm-notes'), {'capm': 'nota A', 'cml': 'nota B'})
    # simulado: reproducao do achado 001-01
    A.js("navigate('simulado-1');document.getElementById('mkBlind').click()"); time.sleep(.4)
    B.js("navigate('simulado-1');document.getElementById('mkGo').click()"); time.sleep(.4)
    ANS = "(()=>{const e=JSON.parse(localStorage.getItem('frm-mock-1'));const i=Number(document.querySelector('.mk-grid .cur').dataset.i),p=FRM2.qbank.byId[e.ids[i]];document.querySelectorAll('.mk-q .qz-opt')[(p.it.correct+%d)%%4].click();return i})()"
    A.js(ANS % 0); time.sleep(.3); B.js("document.querySelectorAll('.mk-grid button')[1].click()"); B.js(ANS % 1); time.sleep(.3)
    ck('uma resposta em cada aba: as duas ficam', len(L(A, 'frm-mock-1')['ans']), 2)
    ck('cada aba mantem a propria posicao', [A.js("document.querySelector('.mk-grid .cur').dataset.i"), B.js("document.querySelector('.mk-grid .cur').dataset.i")], ['0', '1'])
    # B fica desatualizada de proposito: entrega em A com o aviso entre abas desligado em B
    B.js("window.addEventListener('storage',e=>e.stopImmediatePropagation(),true);1"); stale = B.js("!!document.getElementById('mkEnd')")
    A.js("document.getElementById('mkEnd').click()"); time.sleep(.4); m1, h1, e1 = L(A, 'frm-mock-1'), L(A, 'frm-mock-history'), L(A, 'frm-evidence')
    ck('A entregou 1 de 100', [m1['done'], m1['ok'], len(h1), len(e1['ev'])], [True, 1, 1, 100])
    if B.js("!!document.getElementById('mkEnd')"): B.js("document.getElementById('mkEnd').click()")
    time.sleep(.4); ck('entrega tardia em B nao muda nada', [L(B, 'frm-mock-1'), L(B, 'frm-mock-history'), L(B, 'frm-evidence')], [m1, h1, e1])
    ck('B mostra o resultado salvo', B.js("document.querySelector('.chapter-head h2').textContent"), lambda v: v.startswith('1 / 100'))
    ck('B explica o que houve', B.js("!!document.querySelector('.mk-note')||%s" % ('false' if stale else 'true')), True)
    go(B, '#simulado-1'); B.js("document.getElementById('mkRes').click()"); ck('apos recarregar: nota, respostas e historico concordam', [B.js("document.querySelector('.chapter-head h2').textContent").split(' (')[0], len(L(B, 'frm-mock-1')['ans']), L(B, 'frm-mock-history')[0]['ok']], ['1 / 100', 2, 1])
    # abandono em A, resposta tardia em B
    A.js("navigate('home');navigate('simulado-1');document.getElementById('mkNew').click()"); time.sleep(.3); B.js("navigate('home');navigate('simulado-1');document.getElementById('mkGo').click()"); time.sleep(.3)
    B.js("window.addEventListener('storage',e=>e.stopImmediatePropagation(),true);1")
    A.js("navigate('home');navigate('simulado-1');document.getElementById('mkDrop').click()"); time.sleep(.3); B.js("(()=>{const b=document.querySelector('.mk-q .qz-opt');if(b)b.click()})()"); time.sleep(.2)
    ck('prova abandonada nao volta por acao tardia', L(A, 'frm-mock-1'), None)
    ids = A.js("(()=>{document.getElementById('mkNew').click();return JSON.parse(localStorage.getItem('frm-mock-1')).id})()"); B.js("navigate('home')")
    B.js("navigate('simulado-1')"); time.sleep(.2); ck('B enxerga a prova de A', B.js("!!document.getElementById('mkGo')"), True)
    # exposicao: ver sem responder
    A.js("navigate('g/FRM-2');document.querySelector('.lo-try').click()"); time.sleep(.2); q = A.js("document.querySelector('.qz').dataset.qid")
    ck('questao vista sem resposta fica registrada, sem evento', [q in L(A, 'frm-q-exposed'), any(x['q'] == q and not x.get('b') for x in L(A, 'frm-evidence')['ev'])], [True, False])
    er = [e for c in T for e in c.errors if 'favicon' not in str(e)]; ck('sem erro de JS', er, [])
finally:
    proc.terminate()
print('TOTAL', n, 'falhas', bad); sys.exit(bool(bad))
