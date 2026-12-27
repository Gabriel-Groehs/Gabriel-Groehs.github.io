"""QA de interface do P0 em navegador real (Chrome headless, cliques reais). Uso: python -P qa_p0.py <candidato.html> <pasta de saida>
Roda os cenarios em paralelo; cada um tem perfil proprio, nenhum toca o progresso do usuario."""
import json, os, subprocess, sys, re, time
H = os.path.dirname(os.path.abspath(__file__)); page, out = sys.argv[1], os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True)
png = lambda n: os.path.join(out, n + '.png')
EV = "JSON.parse(localStorage.getItem('frm-evidence')||'{\"ev\":[]}').ev"
WRONG = "(()=>{const b=document.querySelector('.qz'),p=FRM2.qbank.byId[b.dataset.qid];b.querySelectorAll('.qz-opt')[(p.it.correct+1)%4].click();return b.dataset.qid})()"
RIGHT = "(()=>{const b=document.querySelector('.qz'),p=FRM2.qbank.byId[b.dataset.qid];b.querySelectorAll('.qz-opt')[p.it.correct].click();return b.dataset.qid})()"
AHEAD = "(()=>{const o=Date.now;const d=%s;Date.now=()=>o()+d;return 'ok'})()"
CARD = "(t=>[...document.querySelectorAll('.cv-card')].map(c=>c.innerText.replace(/\\n/g,'=')).filter(x=>x.toLowerCase().includes(t))[0])('%s')"
def J(js, wait=.3, suffix='#treino', **k): return dict(suffix=suffix, js=js, wait=wait, after=.2, **k)
START = "(()=>{const m=document.getElementById('trMode');m.value='%s';document.getElementById('trGo').click();return document.getElementById('trInfo').textContent})()"
S = {}
S['treino'] = [
 ('abre treino', J("document.querySelectorAll('.cv-card').length>0", 5), lambda v: v is True),
 ('erra a primeira', J(START % 'new' + ";" + WRONG), None),
 ('gravou 1 evento errado', J(EV + ".map(e=>e.o).join()"), lambda v: v == 0),
 ('troca idioma mantem respondida', J("document.querySelector('.qz-lang').click();[document.querySelectorAll('.qz-opt:not([disabled])').length," + EV + ".length].join()"), lambda v: v == '0,1'),
 ('troca idioma geral mantem respondida', J("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^PT/.test(x.textContent.trim())&&!x.classList.contains('qz-lang'));b.click();return [document.querySelectorAll('.qz-opt:not([disabled])').length," + EV + ".length].join()})()", out=png('treino_pt')), lambda v: v == '0,1'),
 ('volta EN', J("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^EN/.test(x.textContent.trim())&&!x.classList.contains('qz-lang'));b.click();return state.lang})()"), lambda v: v == 'en'),
 ('nao vence na hora', J("navigate('home');navigate('treino');" + CARD % 'reviews due'), lambda v: v.startswith('0')),
 ('recarrega', J("location.reload()"), None),
 ('11 min depois: vencida', J(AHEAD % '66e4' + ";navigate('home');navigate('treino');" + CARD % 'reviews due', 5), lambda v: v.startswith('1')),
 ('revisao traz a errada', J(START % 'due'), lambda v: v == 'questions: 1'),
 ('painel antes', J(CARD % 'to fix'), lambda v: v.startswith('1')),
 ('acerta', J(RIGHT), None),
 ('credito anotado', J("document.querySelector('.qz-credit').textContent", out=png('treino_credito')), lambda v: 'Counted' in v),
 ('painel atualiza ao acertar', J(CARD % 'to fix'), lambda v: v.startswith('0')),
 ('no mesmo LO vem outra questao', J("navigate('home');navigate('g/FRM-1');document.querySelector('.lo-try').click();document.querySelector('.qz').dataset.qid", .6), lambda v: v.startswith('FRM27-FRM-1-LO1-Q')),
 ('questao diferente vale credito', J(RIGHT + ";document.querySelector('.qz-credit').textContent"), lambda v: 'Counted' in v),
 ('reabrir oferece a que ainda nao foi vista', J("window.__a=document.querySelector('.qz').dataset.qid;document.querySelector('.lo-try').click();document.querySelector('.lo-try').click();[document.querySelectorAll('.qz-opt:not([disabled])').length,document.querySelector('.qz').dataset.qid!==window.__a].join()"), lambda v: v == '4,true'),
 ('fechar e reabrir mantem a questao aberta', J("window.__a=document.querySelector('.qz').dataset.qid;document.querySelector('.lo-try').click();document.querySelector('.lo-try').click();document.querySelector('.qz').dataset.qid===window.__a"), lambda v: v is True),
 ('estado do LO', J("(()=>{const s=FRM2.qbank.state('FRM27-FRM-1-LO1');return [s.ok,s.err,s.early,s.stage,FRM2.qbank.level('FRM27-FRM-1-LO1')].join()})()"), lambda v: v == '2,1,0,1,2'),
 ('mesma questao no mesmo dia nao vale', J("FRM2.qbank.start(['FRM27-QA-1-LO1','FRM27-QA-1-LO1'],'study-plan');" + RIGHT + ";document.getElementById('trNext').click();" + RIGHT + ";document.querySelector('.qz-credit').textContent"), lambda v: 'Not counted' in v),
 ('matriz: LO praticado, capitulo vazio', J("(()=>{const r=FRM2.traceCSV().split('\\n'),h=r[0].split(','),n=h.length,c=r[1].match(/(\"([^\"]|\"\")*\"|[^,]*)(,|$)/g).map(x=>x.replace(/,$/,''));return [c[h.indexOf('lo_level')],c[h.indexOf('chapter_level')]].join('|')})()"), lambda v: v.split('|')[0] == 'Practiced' and v.split('|')[1] != 'Practiced'),
]
S['cego'] = [
 ('abre', J("!!document.getElementById('mkBlind')", 5, '#simulado-1', out=png('simulado_intro')), lambda v: v is True),
 ('inicia', J("document.getElementById('mkBlind').click();(()=>{const e=JSON.parse(localStorage.getItem('frm-mock-1'));const by={};e.ids.forEach(i=>{const k=i.split('-')[1];by[k]=(by[k]||0)+1});return JSON.stringify([e.kind,e.ids.length,e.seen0,by,e.ids.every(i=>/-Q2$/.test(i))])})()", .3, '#simulado-1'), lambda v: json.loads(v) == ['blind', 100, 0, {'FRM': 20, 'QA': 20, 'FMP': 30, 'VRM': 30}, True] or json.loads(v)[:3] == ['blind', 100, 0] and json.loads(v)[3] == {'FRM': 20, 'QA': 20, 'FMP': 30, 'VRM': 30}),
 ('sem dica de termo na prova', J("document.querySelectorAll('.mk-q .gl').length", .8, '#simulado-1', out=png('simulado_questao')), lambda v: v == 0),
 ('responde 60: 45 certas', J("(()=>{for(let i=0;i<60;i++){const e=JSON.parse(localStorage.getItem('frm-mock-1')),p=FRM2.qbank.byId[e.ids[e.k]];document.querySelectorAll('.mk-q .qz-opt')[i<45?p.it.correct:(p.it.correct+1)%4].click();document.getElementById('mkNext').click()}return Object.keys(JSON.parse(localStorage.getItem('frm-mock-1')).ans).length})()", .3, '#simulado-1'), lambda v: v == 60),
 ('questao em prova nao entra no treino', J("(()=>{const e=JSON.parse(localStorage.getItem('frm-mock-1'));return e.ids.filter(i=>FRM2.qbank.trainable(FRM2.ev.loOf(i)).some(p=>p.id===i)).length})()", .2, '#simulado-1'), lambda v: v == 0),
 ('recarrega', J("location.reload()", .2, '#simulado-1'), None),
 ('oferece retomar', J("document.getElementById('content').innerText.includes('60/100')&&!!document.getElementById('mkGo')", 5, '#simulado-1', out=png('simulado_retomar')), lambda v: v is True),
 ('retoma', J("document.getElementById('mkGo').click();document.querySelectorAll('.mk-grid .ans').length", .2, '#simulado-1'), lambda v: v == 60),
 ('entrega', J("window.confirm=()=>true;document.getElementById('mkEnd').click();document.querySelector('.chapter-head h2').textContent", .2, '#simulado-1', out=png('simulado_resultado')), lambda v: v.startswith('45 / 100')),
 ('100 eventos, 40 em branco', J("(()=>{const e=" + EV + ";return [e.length,e.filter(x=>x.b).length,e.filter(x=>x.o).length].join()})()", .2, '#simulado-1'), lambda v: v == '100,40,45'),
 ('historico unico', J("JSON.parse(localStorage.getItem('frm-mock-history')).map(h=>[h.kind,h.ok,h.blank,h.seen].join('/')).join()", .2, '#simulado-1'), lambda v: v == 'blind/45/40/0'),
 ('entregar de novo por outra aba nao duplica', J("(()=>{const e=JSON.parse(localStorage.getItem('frm-mock-1'));e.done=false;delete e.ok;e.start-=5*3600e3;localStorage.setItem('frm-mock-1',JSON.stringify(e));navigate('home');navigate('simulado-1');return [" + EV + ".length,JSON.parse(localStorage.getItem('frm-mock-history')).length].join()})()", .3, '#simulado-1'), lambda v: v == '100,1'),
 ('sem segundo cego', J("(()=>{navigate('home');navigate('simulado-1');return !document.getElementById('mkBlind')&&!!document.getElementById('mkNew')})()", .3, '#simulado-1'), lambda v: v is True),
 ('cegas liberadas no treino', J("(()=>{const e=JSON.parse(localStorage.getItem('frm-mock-1'));return e.ids.filter(i=>FRM2.qbank.trainable(FRM2.ev.loOf(i)).some(p=>p.id===i)).length})()", .2, '#simulado-1'), lambda v: v == 100),
 ('55 a rever 11 min depois', J(AHEAD % '66e4' + ";navigate('treino');" + CARD % 'reviews due', .4, '#simulado-1'), lambda v: v.startswith('55')),
 ('pratica prefere ineditas', J("(()=>{navigate('simulado-1');document.getElementById('mkNew').click();const e=JSON.parse(localStorage.getItem('frm-mock-1'));return [e.kind,e.ids.length,e.seen0].join()})()", .3, '#simulado-1'), lambda v: v == 'practice,100,0'),
]
V1 = json.dumps({'FRM27-FRM-1-LO1': {'ok': 4, 'err': 0, 'streak': 4, 'rev': 0, 'last': int(time.time() * 1000) - 86400000, 'next': 9000000000000000}, 'FRM27-QA-1-LO1': {'ok': 0, 'err': 1, 'streak': 0, 'rev': 0, 'last': 1, 'next': 600001}})
S['migracao'] = [
 ('semeia dados da versao anterior', J("localStorage.setItem('frm-lo-mastery',%s);localStorage.setItem('frm-mock-1',JSON.stringify({part:1,ids:FRM2.qbank.POOL.slice(0,100).map(p=>p.id),ans:{'FRM27-FRM-2-LO1':0},mark:{},start:Date.now()-3600e3,k:0,done:false}));localStorage.setItem('frm-garp-done','[\"VRM-1\"]');location.reload()" % json.dumps(V1), 5), None),
 ('erro antigo aparece vencido', J(CARD % 'reviews due', 5), lambda v: v.startswith('1=') or v.startswith('1')),
 ('repeticao antiga nao domina', J(CARD % 'mastered'), lambda v: v.startswith('0')),
 ('lidos continuam', J("(()=>{const n=FRM2.curriculum.readings.find(r=>r.c==='VRM-1').o.length;return (" + CARD % 'studied' + ").startsWith(n+'=')})()"), lambda v: v is True),
 ('simulado antigo retoma', J("navigate('simulado-1');document.getElementById('content').innerText.includes('1/100')&&!!document.getElementById('mkGo')"), lambda v: v is True),
 ('registro antigo intacto', J("localStorage.getItem('frm-lo-mastery')===" + json.dumps(V1)), lambda v: v is True),
 ('inverso: capitulo dominado, LO vazio', J("(()=>{const rd=FRM2.curriculum.readings.find(r=>r.c==='VRM-12'),m={};rd.l.forEach(l=>m[l]={ok:4,err:0,t:1});localStorage.setItem('frm-mastery',JSON.stringify(m));const r=FRM2.traceCSV().split('\\n'),h=r[0].split(','),x=r.find(l=>l.startsWith('FRM27-VRM-12-LO1,')).match(/(\"([^\"]|\"\")*\"|[^,]*)(,|$)/g).map(z=>z.replace(/,$/,''));return [x[h.indexOf('lo_level')],x[h.indexOf('chapter_level')],FRM2.coverageStats().lv[3]].join('|')})()"), lambda v: v == 'Not started|Mastered|0'),
 ('historico corrompido', J("localStorage.setItem('frm-evidence','{\"v\":2,\"ev\":[tru');history.replaceState(null,'','#treino');location.reload()"), None),
 ('avisa e guarda copia', J("[!!document.getElementById('evWarn'),Object.keys(localStorage).filter(k=>/corrupt/.test(k)).length].join()", 5, out=png('aviso_corrompido')), lambda v: v == 'true,1'),
 ('sem espaco: avisa e segue', J("(()=>{const w0=document.getElementById('evWarn');if(w0)w0.remove();const s=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('quota')};navigate('treino');" + START % 'new' + ";" + WRONG + ";const r=[!!document.getElementById('evWarn'),FRM2.ev.mem['frm-evidence'].ev.length].join();Storage.prototype.setItem=s;return r})()", .4), lambda v: v == 'true,1'),
]
S['titulos'] = [
 ('abre em PT', J("(()=>{[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('PT')&&!x.classList.contains('qz-lang')).click();navigate('g/FRM-1');const s=document.querySelector('#toc .current span');return [document.querySelector('.chapter-head h2').textContent,s.textContent,s.title,document.querySelector('.g-orig').textContent].join('|')})()", 5, out=png('titulos_pt')), lambda v: v == 'Os elementos básicos da gestão de riscos|Os elementos básicos da gestão de riscos|Título oficial: The Building Blocks of Risk Management|Título oficial: The Building Blocks of Risk Management'),
 ('barra lateral sem titulo em ingles', J("(()=>{const D=FRM2.curriculum.readings,b=[...document.querySelectorAll('#toc .nav-lesson')];return [b.length,b.filter(x=>{const r=D.find(r=>'g/'+r.c===x.dataset.go);return x.querySelector('span').textContent!==r.tp}).length].join()})()"), lambda v: v == '172,0' or (v.endswith(',0') and int(v.split(',')[0]) >= 87)),
 ('busca em portugues sem acento', J("(()=>{const s=document.getElementById('search');s.value='titulos lastreados em hipotecas';renderNav();const a=document.querySelectorAll('#toc .nav-lesson').length;s.value='Mortgage-Backed Securities';renderNav();const b=[...document.querySelectorAll('#toc .nav-lesson')].some(x=>x.dataset.go==='g/FMP-18');s.value='';renderNav();return [a>0,b].join()})()"), lambda v: v == 'true,true'),
 ('matriz mostra os dois', J("navigate('coverage');const q=document.querySelector('.cv-read');[q.querySelector('h3').textContent,q.querySelector('.cv-book').textContent].join('|')", .6, out=png('titulos_matriz')), lambda v: v == 'Os elementos básicos da gestão de riscos|Título oficial: Chapter 1. The Building Blocks of Risk Management'),
 ('CSV guarda o titulo oficial', J("FRM2.traceCSV().split('\\n')[1].includes('Chapter 1. The Building Blocks of Risk Management')"), lambda v: v is True),
 ('EN volta ao oficial', J("(()=>{[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('EN')&&!x.classList.contains('qz-lang')).click();navigate('g/FRM-1');return [document.querySelector('.chapter-head h2').textContent,document.querySelectorAll('.g-orig').length].join()})()", .5), lambda v: v == 'The Building Blocks of Risk Management,0'),
]
R = ['home', 'study-plan', 'g/FRM-1', 'g/FRM-2', 'g/FRM-3', 'g/VRM-15', 'g/FRM-11', 'coverage', 'treino', 'simulado-1', 'simulado-2', 'cartoes', 'glossario', 'fundamentos', 'parametric-var', 'bsm', 'practice', 'formulas', 'labs', 'sources']
CHK = "(()=>{const c=document.getElementById('content'),t=c.innerText;return [t.length>150,/\\bNaN\\b|undefined|\\[object/.test(t),document.documentElement.scrollWidth-innerWidth].join()})()"
def routes(lang): return [('idioma', J("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('%s')&&!x.classList.contains('qz-lang'));if(b)b.click();return state.lang})()" % ('PT' if lang == 'pt' else 'EN'), 5), lambda v: v == lang)] + [(r, J("navigate('%s')" % r, .1), None) if i % 2 == 0 else (r, J(CHK, .7, **({'out': png('%s_%s_%%W' % (lang, r.replace('/', '_')))} if r in ('g/FRM-1', 'coverage') else {})), lambda v: v.startswith('true,false,') and int(v.split(',')[2]) <= 0) for r in R for i in (0, 1)]
runs = [('treino', S['treino'], 1440), ('cego', S['cego'], 1440), ('migracao', S['migracao'], 1440), ('titulos', S['titulos'], 1440), ('rotas_en_1440', routes('en'), 1440), ('rotas_pt_1440', routes('pt'), 1440), ('rotas_en_504', routes('en'), 504), ('rotas_pt_390', routes('pt'), 390)]
procs = []
for n, steps, w in runs:
    jobs = json.loads(json.dumps([s[1] for s in steps]).replace('%W', str(w)))
    jf = os.path.join(out, n + '.json')
    for i, j in enumerate(jobs): j['jsout'] = os.path.join(out, '%s_%02d.txt' % (n, i))
    for j in jobs:
        if os.path.exists(j['jsout']): os.remove(j['jsout'])
    json.dump(jobs, open(jf, 'w', encoding='utf-8'))
    procs.append((n, steps, jobs, subprocess.Popen([sys.executable, '-P', os.path.join(H, 'shot.py'), page, '', 'x.png', str(w), '844' if w < 600 else '900', '--multi', jf], cwd=H, env=dict(os.environ, PYTHONIOENCODING='utf-8'), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)))
bad = tot = 0; rep = []
for n, steps, jobs, p in procs:
    log = p.communicate(timeout=300)[0].decode('utf-8', 'replace'); er = [l for l in log.splitlines() if l.startswith('JS errors')] or [log[-600:]]
    ok = 0; fails = []
    for (name, _, chk), j in zip(steps, jobs):
        if chk is None: continue
        v = open(j['jsout'], encoding='utf-8').read() if os.path.exists(j['jsout']) else None
        try: val = json.loads(v) if v and v[0] in 'tf0123456789' and re.fullmatch(r'true|false|\d+', v) else v; good = bool(chk(val))
        except Exception as e: good = False; val = '%s (%s)' % (v, e)
        ok += good; tot += 1
        if not good: fails.append('%s => %r' % (name, val)); bad += 1
    if 'none' not in er[0]: bad += 1
    rep.append({'run': n, 'ok': ok, 'fails': fails, 'js_errors': er[0]}); print(n, ok, 'ok', '| FALHAS: ' + '; '.join(fails) if fails else '', '|', er[0][:400])
json.dump({'page': page, 'checks': tot, 'failed': bad, 'runs': rep}, open(os.path.join(out, 'resultado.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('TOTAL', tot, 'falhas', bad)
