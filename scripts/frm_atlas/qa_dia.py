"""Uma sessao de estudo real, sem internet (file://, rede cortada): Hoje -> cena -> questoes -> erro -> revisao. Uso: python -P qa_dia.py <candidato.html> <pasta> [pc|cel]  (sem o terceiro argumento, roda os dois ao mesmo tempo)"""
import sys, json, time, tempfile, subprocess, urllib.request, os, base64
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ts_atlas_lab"))
from qa import CDP, CHROME
if len(sys.argv) < 4:
    ps = [subprocess.Popen([sys.executable, '-P', __file__, *sys.argv[1:3], m]) for m in ('pc', 'cel')]; sys.exit(max(p.wait() for p in ps))
MODE = sys.argv[3]; page = Path(sys.argv[1]).resolve().as_uri(); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); prof = tempfile.mkdtemp(prefix='frm-dia-')
proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--disable-extensions', '--mute-audio', '--window-size=1366,768', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
bad = n = 0
def ck(name, got, want=True):
    global bad, n; n += 1; ok = want(got) if callable(want) else got == want; bad += not ok; print('ok   ' if ok else 'FALHA', name, '' if ok else '=> %r' % (got,))
try:
    pf = Path(prof) / 'DevToolsActivePort'
    for _ in range(300):
        if pf.exists() and pf.read_text().strip(): break
        time.sleep(.1)
    port = int(pf.read_text().splitlines()[0]); t = next(x for x in json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port)) if x['type'] == 'page'); c = CDP(t['webSocketDebuggerUrl'])
    for m in ('Page', 'Runtime', 'Log', 'Network'): c.call(m + '.enable')
    # relogio do navegador adiantado para seg 04/01/2027 19h: datas das respostas e do plano andam juntas
    c.call('Page.addScriptToEvaluateOnNewDocument', source="(()=>{const R=Date,o=new R(2027,0,4,19).getTime()-%d;window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+o)}static now(){return R.now()+o}}})()" % int(time.time() * 1000))
    c.call('Network.emulateNetworkConditions', offline=True, latency=0, downloadThroughput=0, uploadThroughput=0)
    def size(w, h): c.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=w < 500)
    def shot(k): (out / (k + '.png')).write_bytes(base64.b64decode(c.call('Page.captureScreenshot', format='png')['data']))
    w = time.sleep
    if MODE == 'pc':
        size(1366, 768); c.call('Page.navigate', url=page + '#study-plan'); w(4)
        ck('Hoje abre com objetivos do dia', c.js("[...document.querySelectorAll('.td-los code')].map(x=>x.textContent).join('|')"), lambda v: v.startswith('FRM-1 · LO1|FRM-1 · LO2|FRM-1 · LO3')); shot('01_hoje')
        ck('menu marca Hoje', c.js("document.querySelector('#topNav [aria-current]').dataset.go"), 'study-plan')
        c.js("document.querySelector('[data-lo$=\"|scene\"]').click()"); w(1)
        ck('o botao leva a cena: explicacao, diagrama, resultado e controles na mesma tela', c.js("(()=>{const r=document.querySelector('.sc').getBoundingClientRect(),k=document.querySelector('.sc-act').getBoundingClientRect();return r.top>=50&&r.top<90&&k.bottom<=768})()")); shot('02_cena')
        V = "FRM2.live1"
        c.js("document.querySelector('.sc [data-a=play]').click()"); w(1); a = c.js(V + ".state.k"); w(6.6); b = c.js(V + ".state.k"); ck('animar avanca sozinho', [a, b], [0, 1]); c.js("document.querySelector('.sc [data-a=play]').click()"); w(.3); ck('pausar para', c.js("document.querySelector('.sc [data-a=play]').textContent"), lambda v: 'Animate' in v)
        c.js("document.querySelector('.sc [data-k=\"3\"]').click()"); w(1.2); ck('previsao pergunta com correlacao zero', c.js("[" + V + ".state.v.rho,document.querySelectorAll('.sc-pred button').length].join()"), '0,3')
        c.js("document.querySelector('.sc [data-k=\"4\"]').click()"); w(.3); ck('sair sem responder devolve o controle', c.js(V + ".state.v.rho"), .05)
        c.js("document.querySelector('.sc [data-k=\"3\"]').click()"); w(1.2); c.js("document.querySelector('.sc-pred button').click()"); w(2.2); ck('resposta errada explica e anima ate 5%', c.js("[" + V + ".state.v.rho,document.querySelector('.sc-pred .no')?1:0].join()"), '0.05,1'); shot('03_previsao')
        SET = "(()=>{const r=document.querySelector('.sc [data-v=%s] input');r.focus();r.value=%s;r.dispatchEvent(new Event('input',{bubbles:true}));return document.querySelector('.sc-kpi').innerText.replace(/\\s+/g,' ')+'##'+document.querySelector('.sc-eqs .on').innerText+'##'+document.querySelector('.sc [data-p=B] svg').getAttribute('aria-label')})()"
        c.js("document.querySelector('.sc [data-a=ref]').click()"); r = c.js(SET % ('rho', .1)); ck('mexer muda indicador, formula e grafico no mesmo quadro', [r.count('2.08') + r.count('2.07') >= 3, 'A: 1.54' in r, c.js("[...document.querySelectorAll('.sc-dia .tv')].map(x=>x.textContent).join('|')").count('2.0')], [True, True, 1]); shot('04_referencia')
        ck('o termo da formula do passo esta aceso', c.js("[...document.querySelectorAll('.ft.on')].map(x=>x.dataset.k).join()+'|'+document.querySelectorAll('.sc-dia .bx.hot').length"), lambda v: v.startswith('3|') and int(v[2:]) >= 2); c.js("document.querySelector('.sc-tab').open=true"); w(.2); ck('tabela traz A e diferenca', c.js("document.querySelector('.sc-tab table').innerText"), lambda v: '1.54' in v and 'DIFFERENCE' in v.upper()); c.js("document.querySelector('.sc-tab').open=false")
        c.js("document.querySelector('.sc [data-k=\"4\"]').click();document.querySelector('.sc [data-a=sim100]').click()"); w(.8); ck('sorteia 100 anos', c.js("document.querySelector('.sc-sim').textContent"), lambda v: v.startswith('Years drawn: 100')); shot('05_sorteio')
        c.js("(()=>{const o=Math.random;Math.random=()=>1-1e-12;document.querySelector('.sc [data-a=sim1]').click();Math.random=o})()"); w(.9); ck('sorteio extremo aparece igual no controle, no diagrama e na formula', c.js("(()=>{const d=FRM2.live1.state.v.d;return [d>40,document.querySelector('.sc [data-v=d] input').value==d,document.querySelector('.sc [data-v=d] output').textContent==d,document.querySelector('.sc-eqs .on').textContent.includes(d+'·')||document.querySelector('.sc-eqs .on').textContent.startsWith(d)].join()})()"), 'true,true,true,true')
        c.js("(()=>{for(const [k,x] of [['pd',.005],['rho',.2],['c',.9],['d',5]]){const r=document.querySelector('.sc [data-v='+k+'] input');r.value=x;r.dispatchEvent(new Event('input',{bubbles:true}))}document.querySelector('.sc [data-k=\"6\"]').click()})()"); w(1.2); ck('quantil abaixo da media: capital zero, resto descoberto', c.js("document.querySelector('.sc-cap p').textContent+document.querySelector('.sc-dia').textContent"), lambda v: '2.025 is left uncovered' in v and '−0.2' not in v); shot('05b_capital_zero')
        c.js("document.querySelector('.sc [data-a=reset]').click();document.querySelector('.sc [data-k=\"4\"]').click();(()=>{const r=document.querySelector('.sc [data-v=rho] input');r.value=.1;r.dispatchEvent(new Event('input',{bubbles:true}))})()"); w(.4)
        c.js("document.querySelector('.sc [data-p=B]').focus()"); [c.call('Input.dispatchKeyEvent', type='keyDown', key='ArrowRight', code='ArrowRight', windowsVirtualKeyCode=39) for _ in range(3)]; w(.2); ck('grafico lido pelo teclado', c.js("document.querySelector('.sc [data-p=B] .sc-ro').textContent"), lambda v: v.startswith('2 defaults')); c.js("document.activeElement.blur()")
        c.js("[...document.querySelectorAll('button')].find(b=>/PT-BR/.test(b.textContent)).click()"); w(.8); ck('trocar idioma guarda o passo e os valores', c.js("[" + V + ".state.k," + V + ".state.v.rho,document.querySelector('.sc h3').textContent].join('|')"), '4|0.1|Da perda esperada ao capital'); shot('06_pt')
        c.js("document.querySelector('.sc [data-lo]').click()"); w(.8); ck('a cena abre a questao do objetivo', c.js("document.querySelector('.lo-qzb .qz').dataset.qid"), lambda v: v.startswith('FRM27-FRM-1-LO3'))
        c.js("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='EN').click();navigate('study-plan')"); w(.4)
        c.js("document.querySelector('[data-t=today]').click()"); w(.4); ck('sessao de hoje com as questoes do dia', c.js("document.querySelector('.tr-prog').textContent"), lambda v: v.startswith('1 / 9 · FRM-1'))
        ST = "(()=>{const b=document.querySelector('.qz'),p=FRM2.qbank.byId[b.dataset.qid];b.querySelectorAll('.qz-opt')[(p.it.correct+%d)%%4].click();return b.dataset.qid})()"
        ids = []
        for i in range(9):
            ids.append(c.js(ST % (1 if i == 0 else 0))); w(.12)
            if i == 0: shot('07_erro')
            c.js("document.getElementById('trNext').click()"); w(.12)
        ck('nove questoes diferentes', len(set(ids)), 9); ck('fim do bloco', c.js("document.getElementById('trBody').innerText"), lambda v: '8/9' in v)
        c.js("document.querySelector('#trBody [data-go]').click()"); w(.4); ck('Hoje registra o que foi praticado e nao muda a lista', c.js("[document.querySelectorAll('.td-los .done').length===document.querySelectorAll('.td-los li').length,document.querySelector('.td-los code').textContent].join()"), 'true,FRM-1 · LO1'); ck('logo depois nada vencido', c.js("FRM2.today.dueList().length"), 0)
        c.js("(()=>{const o=Date.now;Date.now=()=>o()+66e4;navigate('study-plan');return 1})()"); w(.4); ck('11 min depois o erro volta', c.js("FRM2.today.dueList().join()"), ids[0].split('-Q')[0]); shot('08_volta')
        c.js("document.querySelector('[data-t=due]').click()"); w(.3); c.js(ST % 0); w(.2); ck('acertar corrige', c.js("[FRM2.today.dueList().length,FRM2.qbank.ev.wrong('%s')].join()" % ids[0].split('-Q')[0]), '0,false')
        c.js("navigate('study-plan')"); w(.3); c.js("document.querySelector('[data-en=s]').click()"); c.js("location.reload()"); w(4); ck('recarregar mantem tudo', c.js("[document.querySelector('[data-en=s]').checked,document.querySelectorAll('.td-los .done').length>0].join()"), 'true,true')
        # cena 2: peso e correlacao mudam ponto, fronteira e fatia de risco no mesmo quadro
        c.js("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='EN').click();navigate('g/FRM-5')"); w(.6); c.js("document.querySelector('.sc [data-k=\"3\"]').click()"); w(1)
        G = "(()=>{%sconst R=FRM2.live1.R,p=document.querySelector('.sc-svg').innerHTML,q=[...document.querySelectorAll('.sc-svg path')].map(x=>x.getAttribute('d')).join();return [R.rc[1].toFixed(4),q.length+q.slice(0,4000),document.querySelector('.sc-dia').textContent.includes(Math.round(R.rc[1]*100)+'%%')].join('#')})()"
        ST2 = "const r=document.querySelector('.sc [data-v=%s] input');r.value=%s;r.dispatchEvent(new Event('input',{bubbles:true}));"
        a = c.js(G % ''); b = c.js(G % (ST2 % ('ws', .6))); d = c.js(G % (ST2 % ('rho', .5)))
        ck('peso e correlacao mudam risco, desenho e diagrama no mesmo quadro', [a.split('#')[0] != b.split('#')[0] != d.split('#')[0], a.split('#')[1] != b.split('#')[1] != d.split('#')[1], [z.split('#')[2] for z in (a, b, d)]], [True, True, ['true'] * 3]); ck('pesos somam 100%', c.js("FRM2.live1.R.w.reduce((a,b)=>a+b,0).toFixed(6)"), '1.000000'); c.js("document.querySelector('.sc').scrollIntoView()"); w(.5); shot('13_cena2')
        # cena 27: a mesma persistencia aparece na equacao, no grafico e na tabela, com o mesmo choque
        c.js("navigate('g/VRM-3')"); w(.6); c.js("document.querySelector('.sc [data-k=\"3\"]').click();document.querySelector('.sc-tab').open=true"); w(1)
        G3 = "(()=>{%sconst L=FRM2.live1;return [L.state.v.u,document.querySelector('.sc-eqs .on').innerText,[...document.querySelectorAll('.sc-svg path')].map(x=>x.getAttribute('d')).join(),document.querySelector('.sc-tab table').innerText,document.querySelector('.sc-dia').textContent].join('##')})()"
        a, b = c.js(G3 % '').split('##'), c.js(G3 % (ST2 % ('b', .7))).split('##'); ck('persistencia muda equacao, grafico, tabela e diagrama; o choque fica', [x == y for x, y in zip(a, b)], [True, False, False, False, False]); ck('tabela mostra a persistencia nova', b[3], lambda v: '0.780' in v); ck('o controle nao deixa a persistencia chegar a 1', c.js("(()=>{%s%sreturn (FRM2.live1.state.v.a+FRM2.live1.state.v.b).toFixed(2)})()" % (ST2 % ('a', .2), ST2.replace('const r', 'const r2').replace('r.', 'r2.') % ('b', .97))), '0.99'); c.js("document.querySelector('.sc').scrollIntoView()"); w(.5); shot('14_cena27')
        # cena 3: o mesmo beta move retorno, exigido e hedge; o preco justo zera a arbitragem
        c.js("navigate('g/FRM-6')"); w(.6); c.js("document.querySelector('.sc [data-k=\"4\"]').click()"); w(1)
        G4 = "(()=>{%sconst R=FRM2.live1.R;return [R.R,R.er,R.HM,document.querySelector('.sc-dia').textContent.includes(Math.round(R.HM))].join()})()"
        a, b = c.js(G4 % '').split(','), c.js(G4 % (ST2 % ('bM', .6))).split(','); ck('um beta muda retorno, exigido e hedge, e o diagrama acompanha', [x != y for x, y in zip(a[:3], b[:3])] + [a[3], b[3]], [True] * 3 + ['true'] * 2)
        c.js("[...document.querySelectorAll('.sc button')].find(x=>x.textContent==='Fair price').click();document.querySelector('.sc [data-k=\"3\"]').click()"); w(1); ck('preco justo: ganho zero e texto proprio', c.js("[Math.abs(FRM2.live1.R.gain)<1e-9,/exactly what is required/.test(document.querySelector('.sc').innerText)].join()"), 'true,true'); shot('15_cena3')
        # planejador: horas, folga, semana seguinte e agenda, com cliques reais
        c.js("navigate('study-plan')"); w(.5); KP = "[...document.querySelectorAll('.td-kpi b')].map(x=>x.innerText).join('|')"
        c.js("(()=>{document.querySelector('.td-set').open=true;const x=document.getElementById('tdWk');x.value='45';x.dispatchEvent(new Event('change'))})()"); w(.5); ck('45 min por dia: avisa que passa da meta e diz quantos minutos bastam', c.js("(document.querySelector('.td-warn')||{}).innerText||''"), lambda v: 'With 75 minutes per weekday' in v); ck('os blocos do dia somam os 45 min', c.js("[...document.querySelectorAll('.td-card>header b')].map(x=>parseInt(x.textContent)).slice(0,3).reduce((a,b)=>a+b,0)"), 45); shot('16_plano_45')
        c.js("(()=>{const x=document.getElementById('tdWk');x.value='75';x.dispatchEvent(new Event('change'))})()"); w(.4); ck('de volta a 75 min o aviso some', c.js("document.querySelector('.td-warn')===null"))
        OFF = "(()=>{document.getElementById('tdA').value='%s';document.getElementById('tdB').value='%s';document.querySelector('[data-t=off]').click();return document.getElementById('tdMsg').textContent})()"
        ck('folga com datas trocadas e recusada', c.js(OFF % ('2027-01-14', '2027-01-12')), lambda v: v.startswith('Pick dates')); c.js(OFF % ('2027-01-12', '2027-01-14')); w(.4); c.js("document.querySelector('[data-w=\"1\"]').click()"); w(.4)
        ck('semana seguinte mostra a folga sem materia', c.js("[...document.querySelectorAll('.td-week>div>div')].slice(1,4).map(x=>/day off/.test(x.innerText)&&!x.querySelector('button')).join()"), 'true,true,true'); ck('tres dias viram um so marcador', c.js("[...document.querySelectorAll('[data-on]')].map(x=>x.textContent).join()"), '12 Jan – 14 Jan ×'); c.js("document.querySelector('.td-week').scrollIntoView()"); w(.4); shot('17_folga')
        c.js("window.__b=null;URL.createObjectURL=b=>{window.__b=b;return 'blob:x'};HTMLAnchorElement.prototype.click=function(){window.__n=this.download}"); c.js("document.querySelector('[data-t=ics]').click()"); w(.3); c.js("window.__b.text().then(t=>window.__t=t)"); w(.4); ck('agenda baixada tem hoje e nao tem a folga', c.js("[window.__n,/DTSTART:20270104T190000/.test(window.__t),/DTSTART:2027011[234]/.test(window.__t),(window.__t.match(/BEGIN:VEVENT/g)||[]).length].join()"), 'frm-plano-2027-01-04.ics,true,false,188')
        c.js("document.querySelector('[data-on]').click()"); w(.4); ck('remover a folga devolve os dias', c.js("[document.querySelectorAll('[data-on]').length,(JSON.parse(localStorage['frm-plan']).off||[]).length].join()"), '0,0')
    else:
        size(390, 844); c.call('Page.navigate', url='about:blank'); w(.2); c.call('Page.navigate', url=page + '#study-plan'); w(4); ck('celular: Hoje sem rolagem lateral', c.js("document.documentElement.scrollWidth-innerWidth"), lambda v: v <= 0); shot('09_cel_hoje')
        c.js("navigate('g/FRM-1')"); w(.6); c.js("document.querySelector('.sc [data-k=\"4\"]').click();document.querySelector('.sc-p.main').scrollIntoView();scrollBy(0,-330)"); w(1.4)
        ck('celular: grafico e controle do passo juntos', c.js("(()=>{const g=document.querySelector('.sc-p.main svg').getBoundingClientRect(),i=[...document.querySelectorAll('.sc-ctl .hot input')].pop().getBoundingClientRect();return [g.top>=0,i.bottom<=844,document.documentElement.scrollWidth-innerWidth<=0].join()})()"), 'true,true,true'); shot('10_cel_cena')
        c.js("document.querySelector('.sc [data-k=\"0\"]').click()"); w(.8); shot('11_cel_passo1'); c.js("document.querySelector('.sc [data-k=\"6\"]').click()"); w(1.4); shot('12_cel_passo7')
    ck('sem erro de JS nem pedido de rede', [e for e in c.errors if 'favicon' not in str(e)], [])
finally:
    proc.terminate()
print('TOTAL', MODE, n, 'falhas', bad); sys.exit(bool(bad))
