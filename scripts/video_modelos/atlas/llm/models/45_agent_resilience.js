/* Resiliência de agentes: retry com backoff exponencial e full jitter, timeout, circuit breaker e idempotência.
   Fonte: architecture_ai.html, T('resilience'). Circuit breaker: Nygard (Release It!, 2007); jitter: Brooker (AWS, 2015). */
DL.model({
  id:'resilience', name:'Resiliência', full:'Retries, timeouts e circuit breakers', year:2007,
  authors:'Michael T. Nygard · Marc Brooker (AWS)', venue:'Release It! (Pragmatic Bookshelf)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Ferramentas falham. Um runtime robusto repete só o que é transitório, com backoff e jitter, corta dependências lentas com timeout e circuit breaker e usa idempotência para que repetir não duplique efeitos.',
  diaTitle:'loop de retry, circuit breaker e idempotência',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const W = [1,2,4,8,16], U = [.62,.65,.72,.65,.73], X0 = 96, PX = 21.5;
    const rows = W.map((w,i)=>{
      const y = 256 + i*26, s = +(U[i]*w).toFixed(2);
      return D.txt(86, y+12, `k = ${i+1}`, {c:'tm', a:'end', s:2, n:2, hot:[2]})
        + D.box({x:X0, y, w:w*PX, h:16, t:'', s:2, n:2, rx:3, badge:false, c:'soft'})
        + D.op({x:X0+s*PX, y:y+8, r:5.5, t:'', s:2, n:2})
        + D.txt(X0+w*PX+7, y+12, `${w} s`, {c:'t2', a:'start', s:2, n:2, hot:[2]});
    }).join('');
    const P = [.7,.91,.973,.992,.998], PL = ['70%','91%','97,3%','99,2%','99,8%'];
    const pv = P.map((v,i)=>D.txt(80.4+i*54.8, 534-74*v-6, PL[i], {c:'tmb', s:3, n:3, hot:[3], size:11})).join('');
    return `
    <!-- AGENTE E LOOP DE RETRY -->
    ${D.box({x:14,y:44,w:116,h:52,t:'Agente LLM',sub:'propõe tool_call',c:'dark',s:0,n:0})}
    ${D.plate({x:140,y:24,w:340,h:200,label:'call_with_retry(attempts=5)',s:0,n:2,hot:[0,1,2]})}
    ${D.edge([[130,70],[164,70]],{s:0,n:0})}
    ${D.box({x:164,y:44,w:120,h:52,t:'timeout',sub:'10 s por chamada',s:0,n:0,badge:false})}
    ${D.edge([[284,60],[480,60]],{s:0,n:0,noarrow:true,label:'create_payment(amount=100)',lx:382,ly:52})}
    ${D.edge([[224,96],[224,148]],{s:1,n:1,label:'exceção',lx:232,ly:126,la:'start'})}
    ${D.box({x:150,y:148,w:180,h:50,t:'classificar erro',sub:'429, 503, timeout → retry',s:1,n:1})}
    ${D.txt(240,214,'400, 404 → sai do loop',{c:'t2',s:1,n:1,hot:[1,6]})}
    ${D.edge([[330,173],[380,173]],{s:2,n:2})}
    ${D.box({x:380,y:148,w:92,h:50,t:'sleep(tₖ)',sub:'U(0, teto)',s:2,n:2})}
    ${D.edge([[426,148],[426,84],[284,84]],{s:2,n:2,label:'tentativa k+1',lx:356,ly:100})}
    <!-- BACKOFF -->
    ${D.plate({x:14,y:240,w:466,h:176,label:'BACKOFF EXPONENCIAL · FULL JITTER',s:2,n:2,hot:[2]})}
    ${D.txt(470,258,'teto t_max = 30 s (k ≥ 6)',{c:'t2',a:'end',s:2,n:2,hot:[2]})}
    ${rows}
    ${D.edge([[96,388],[440,388]],{s:2,n:2,noarrow:true,flow:false})}
    ${D.txt(96,404,'0',{c:'tm',s:2,n:2})}${D.txt(182,404,'4 s',{c:'tm',s:2,n:2})}${D.txt(268,404,'8 s',{c:'tm',s:2,n:2})}${D.txt(440,404,'16 s',{c:'tm',s:2,n:2})}
    ${D.txt(470,280,'● = atraso sorteado',{c:'t2',a:'end',s:2,n:2,hot:[2]})}
    <!-- P(SUCESSO) -->
    ${D.plate({x:14,y:436,w:466,h:130,label:'P(SUCESSO) COM k TENTATIVAS',s:3,n:3,hot:[3]})}
    ${D.bars({x:60,y:460,w:260,h:74,vals:P,max:1,gap:14,s:3,n:3,labels:['k=1','k=2','k=3','k=4','k=5'],lsize:10.5})}
    ${pv}
    ${D.txt(400,486,'P = 1 − (1 − p)ᵏ',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(400,508,'p = 0,7 por tentativa',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(400,528,'falhas independentes',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- CIRCUIT BREAKER -->
    ${D.edge([[480,60],[564,60]],{s:4,n:4})}
    ${D.op({x:580,y:60,r:16,t:'CB',fs:12,s:4,n:4})}
    ${D.edge([[596,60],[780,60]],{s:4,n:4,label:'se FECHADO: repassa',lx:688,ly:52})}
    ${D.box({x:780,y:34,w:150,h:52,t:'API pagamentos',sub:'POST /payments',s:4,n:4,badge:false})}
    ${D.txt(600,106,'ABERTO: erro imediato, sem chamar a API',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.plate({x:504,y:126,w:436,h:206,label:'ESTADOS DO CIRCUIT BREAKER',s:4,n:4,hot:[4]})}
    ${D.box({x:530,y:150,w:124,h:50,t:'FECHADO',sub:'chamadas passam',s:4,n:4})}
    ${D.box({x:790,y:150,w:124,h:50,t:'ABERTO',sub:'falha rápido',s:4,n:4,badge:false})}
    ${D.box({x:640,y:266,w:160,h:50,t:'MEIO-ABERTO',sub:'1 chamada de teste',s:4,n:4,badge:false})}
    ${D.edge([[654,166],[790,166]],{s:4,n:4,label:'falhas ≥ 5',lx:722,ly:159})}
    ${D.grid({x:692,y:174,rows:1,cols:5,cell:9,gap:2,vals:[1,1,1,1,1],s:4,n:4})}
    ${D.edge([[870,200],[870,291],[800,291]],{s:4,n:4,label:'após 30 s',lx:876,ly:250,la:'start'})}
    ${D.edge([[640,291],[592,291],[592,200]],{s:4,n:4,label:'teste ok',lx:586,ly:250,la:'end'})}
    ${D.edge([[760,266],[760,188],[790,188]],{s:4,n:4,dash:true,label:'teste falha',lx:766,ly:232,la:'start'})}
    <!-- IDEMPOTÊNCIA -->
    ${D.plate({x:504,y:358,w:436,h:208,label:'API · TABELA DE IDEMPOTÊNCIA',s:5,n:5,hot:[5]})}
    ${D.box({x:520,y:382,w:184,h:46,t:'POST nº 1',sub:'key = run42:step7',s:5,n:5})}
    ${D.box({x:520,y:478,w:184,h:46,t:'POST nº 2 (retry)',sub:'key = run42:step7',s:5,n:5,badge:false})}
    ${D.box({x:770,y:382,w:156,h:46,t:'run42:step7',sub:'201 · pay_8f2',c:'gold',s:5,n:5,badge:false})}
    ${D.box({x:770,y:478,w:156,h:46,t:'1 pagamento',sub:'sem duplicata',c:'dark',s:5,n:5,badge:false})}
    ${D.edge([[704,405],[770,405]],{s:5,n:5,label:'grava',lx:737,ly:398})}
    ${D.edge([[704,494],[740,494],[740,420],[770,420]],{s:5,n:5,label:'chave já existe',lx:735,ly:452,la:'end'})}
    ${D.edge([[848,428],[848,478]],{s:5,n:5,label:'replay 201',lx:856,ly:458,la:'start'})}
    ${D.txt(612,548,'mesma chave ⇒ mesma resposta',{c:'t2',s:5,n:5,hot:[5]})}
    <!-- ERRO VIRA OBSERVAÇÃO -->
    ${D.edge([[150,173],[70,173],[70,96]],{s:6,n:6,label:'observação',lx:78,ly:140,la:'start'})}
    ${D.box({x:14,y:192,w:116,h:34,t:'máx. 3 erros',fs:12.5,c:'ghost',s:6,n:6})}
    `;
  },
  /* partículas de setas ainda não animadas ficam em (0,0) e alargam o enquadramento da câmera: ancora-as no início da seta */
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Chamada c/ timeout', d:'10 s por tentativa', cap:'O agente propõe <b>create_payment(amount=100)</b> e o runtime executa a chamada com <b>timeout de 10 s</b>. Sem teto de espera, uma dependência lenta prende o agente e esgota as conexões do sistema inteiro.',
      ex:'\\text{resposta em 14 s}\\Rightarrow\\text{TimeoutError aos 10 s}'},
    {t:'Classificar a falha', d:'transitória × permanente', cap:'Antes de repetir, o erro é classificado. <b>Transitórios</b> (429 rate limit, 503, timeout) voltam ao loop; <b>permanentes</b> (400, 404) não melhoram com repetição e saem do loop.',
      ex:'503\\to\\text{retry},\\qquad 404\\to\\text{sai do loop}'},
    {t:'Backoff + jitter', d:'$t_k=\\mathrm{U}(0,\\min(30,0{,}5\\cdot2^k))$', cap:'Entre tentativas a janela de espera dobra: 1, 2, 4, 8 e 16 s, com teto de 30 s. O <b>full jitter</b> sorteia o atraso dentro da janela e espalha os clientes, evitando a manada de retries sincronizados.',
      ex:'t_3=\\mathrm{U}(0,\\,4\\text{ s})\\;\\to\\;2{,}9\\text{ s}'},
    {t:'k tentativas', d:'$1-(1-p)^k$', cap:'Com falhas independentes e chance p = 0,7 de sucesso por tentativa, três tentativas já dão 97,3% e cinco dão 99,8%. Por isso o loop para em attempts = 5: o ganho marginal some e a latência cresce.',
      ex:'1-(1-0{,}7)^3=1-0{,}027=0{,}973'},
    {t:'Circuit breaker', d:'fechado → aberto → meio', cap:'Se a dependência segue falhando, repetir só piora. O <b>circuit breaker</b> abre após 5 falhas, falha rápido por 30 s sem chamar a API e depois libera uma única chamada de teste (meio-aberto).',
      ex:'5\\text{ falhas}\\Rightarrow\\text{aberto por }30\\text{ s}\\Rightarrow\\text{1 teste}'},
    {t:'Idempotência', d:'key = run_id:step_id', cap:'Retry só é seguro se repetir não duplicar efeitos. A <b>chave de idempotência</b> run42:step7 faz a API devolver a resposta salva (201, pay_8f2) em vez de criar um segundo pagamento.',
      ex:'2\\text{ POSTs, mesma chave}\\Rightarrow 1\\text{ pagamento}'},
    {t:'Erro vira observação', d:'o modelo se corrige', cap:'Erros permanentes não são escondidos: voltam ao agente como observação ("a API retornou 404") e o modelo replaneja. Um limite de 3 erros por tarefa impede loops infinitos de tentativa.',
      ex:'o_t=\\text{“404”}\\Rightarrow\\text{buscar o ID correto}'}
  ],
  fm:[
    {n:0, tex:'T_{\\text{tentativa}}=\\min\\big(t_{\\text{resposta}},\\ 10\\text{ s}\\big)', lbl:'timeout limita a espera de cada tentativa'},
    {n:1, tex:'\\text{retry}(e)=\\mathbf{1}\\big[e\\in\\{429,\\,503,\\,\\text{timeout}\\}\\big]', lbl:'só erros transitórios voltam ao loop'},
    {n:2, tex:'t_k=\\mathrm{U}\\big(0,\\ \\min(t_{\\max},\\ t_0\\cdot 2^{k})\\big)', lbl:'backoff exponencial com full jitter'},
    {n:3, tex:'P(\\text{sucesso})=1-(1-p)^{k}', lbl:'sucesso com k tentativas independentes'},
    {n:4, tex:'\\textsf{fechado}\\xrightarrow{\\,f\\ge 5\\,}\\textsf{aberto}\\xrightarrow{\\,30\\text{ s}\\,}\\textsf{meio}\\xrightarrow{\\,\\text{ok}\\,}\\textsf{fechado}', lbl:'máquina de estados do circuit breaker'},
    {n:5, tex:'f(f(x))=f(x),\\quad \\text{key}=\\texttt{run\\_id:step\\_id}', lbl:'idempotência: repetir não muda o resultado'},
    {n:6, tex:'a_{t+1}\\sim\\pi_\\theta\\big(\\cdot\\mid h_t,\\ o_t=\\text{erro}\\big),\\quad n_{\\text{erros}}\\le 3', lbl:'o erro vira observação, com limite de tentativas'}
  ],
  charts:[
    {name:'Espera por tentativa', prov:'calc', note:'Cálculo exato de t<sub>k</sub> = U(0, min(30, 0,5·2<sup>k</sup>)) com t<sub>0</sub> = 0,5 s: a janela dobra até bater no teto de 30 s na 6ª tentativa. Com full jitter, a espera média é metade da janela.',
      fn: api => {
        const K = [1,2,3,4,5,6,7,8], cap = K.map(k=>Math.min(30,.5*Math.pow(2,k)));
        return DL.C.bars({cats:K.map(String), horiz:false, series:[{name:'teto da janela', vals:cap},{name:'espera média (jitter)', vals:cap.map(v=>v/2)}],
          dec:1, min:0, max:34, unit:' s', labelAll:false, legend:true, hl:[5,6,7], yl:'segundos', catHead:'tentativa k', fmt:v=>api.nf(v, v%1?2:0)+' s'})(api);
      }},
    {name:'P(sucesso) × tentativas', prov:'calc', note:'P(sucesso) = 1 − (1 − p)<sup>k</sup> para três taxas de sucesso por tentativa. Supõe falhas independentes; falhas correlacionadas (queda total da API) quebram essa conta, e é aí que entra o circuit breaker.',
      fn: api => {
        const ks = [1,2,3,4,5,6,7,8];
        return DL.C.lines({xmin:1, xmax:8, ymin:0, ymax:1, xl:'tentativas k', yl:'P(sucesso)', xt:ks, yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%', endLabels:true,
          series:[{name:'p = 0,9', pts:ks.map(k=>[k,1-Math.pow(.1,k)])},{name:'p = 0,7', pts:ks.map(k=>[k,1-Math.pow(.3,k)]), ldy:10},{name:'p = 0,3', pts:ks.map(k=>[k,1-Math.pow(.7,k)])}]})(api);
      }}
  ],
  cards:{
    oque:'Conjunto de padrões de confiabilidade para chamadas de ferramentas: <b>timeout</b>, <b>retry com backoff exponencial e jitter</b>, <b>circuit breaker</b> e <b>idempotência</b>, mais o erro devolvido ao agente como observação.',
    intuicao:'Repetir ajuda quando a falha é passageira e atrapalha quando é estrutural. Backoff espaça, jitter desencontra, o breaker para de insistir e a chave impede cobrar duas vezes.',
    quando:'Toda ferramenta que fala com rede ou com sistemas externos: APIs com rate limit (429), serviços instáveis (503), pagamentos e escritas que não podem duplicar.',
    limite:'Retry em operação não idempotente duplica efeitos; falhas correlacionadas tornam a conta 1 − (1 − p)ᵏ otimista; limiares do breaker mal calibrados abrem demais ou de menos.',
    custo:'Latência extra no pior caso: soma das esperas (até 1 + 2 + 4 + 8 + 16 s) mais os timeouts; estado do breaker e tabela de chaves (com TTL) no servidor.'
  },
  refs:[
    {k:'paper', t:'Nygard, M. T. (2018). Release It! Design and Deploy Production-Ready Software. 2. ed. Pragmatic Bookshelf (1. ed. 2007).'},
    {k:'read', t:'Brooker, M. (2015). Exponential Backoff and Jitter. AWS Architecture Blog.', u:'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/'},
    {k:'read', t:'Fowler, M. (2014). CircuitBreaker. martinfowler.com (bliki).', u:'https://martinfowler.com/bliki/CircuitBreaker.html'},
    {k:'soft', t:'Stripe API Reference — Idempotent requests.', u:'https://stripe.com/docs/api/idempotent_requests'}
  ],
  books:[]
});
