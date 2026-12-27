/* Camada de API e modos de inferência — architecture_ai.html, T('api_serving').
   Livro: API de negócio em FastAPI (CPU: validação, retrieval, prompt, logging) separada do
   microsserviço de LLM no SageMaker (GPU). Modos online, assíncrono e batch; cauda de latência
   (Dean & Barroso, 2013): P(lenta) = 1 − 0,99^N. */
(function(){
const MU = .2;
const pdf = (x,s) => x<=0 ? 0 : Math.exp(-Math.pow(Math.log(x)-MU,2)/(2*s*s))/(x*s*Math.sqrt(2*Math.PI));
const XS = v => 44 + v*376/6, YS = d => 480 - 160*d;           /* eixos do painel de latência */
const SLOW = [[3,6]];

DL.model({
  id:'api_serving', name:'API e modos de serving', full:'FastAPI (CPU) + endpoint de LLM (GPU): online, assíncrono, batch e cauda p99', year:2024,
  authors:'Paul Iusztin & Maxime Labonne', venue:'LLM Engineer’s Handbook (Packt, 2024)',
  fam:'inf', tipo:'gen', apps:['nlp'],
  summary:'Separe a API de negócio, leve e em CPU, do serviço de LLM em GPU: cada um escala com o recurso que consome. E meça a cauda, não a média: com fan-out de 100 chamadas, 63% das requisições tocam o p99.',
  diaTitle:'microsserviços de serving: contrato, API de negócio, LLM em GPU, modos de inferência e cauda',
  vb:'0 0 960 520',
  legend:['box','edge'],
  diagram: D => {
    let c5 = 'M'+XS(.02).toFixed(1)+' '+YS(0).toFixed(1), c9 = c5;
    for (let i=1;i<=120;i++){ const v = i*6/120; c5 += ' L'+XS(v).toFixed(1)+' '+YS(pdf(v,.5)).toFixed(1); c9 += ' L'+XS(v).toFixed(1)+' '+YS(pdf(v,.9)).toFixed(1); }
    const P = [['p50',Math.exp(MU)],['p95',Math.exp(MU+1.645*.5)],['p99',Math.exp(MU+2.326*.5)]];
    const nf = v => v.toFixed(1).replace('.',',');
    const marks = P.map(([t,v])=>`${D.edge([[XS(v),480],[XS(v),364]],{s:4,n:4,noarrow:true,flow:false,dash:true})}${D.txt(XS(v).toFixed(1),356,`${t} ${nf(v)} s`,{c:'tmb',size:11,s:4,n:4,hot:[4]})}`).join('');
    const ticks = [0,1,2,3,4,5,6].map(v=>D.txt(XS(v),497,String(v),{c:'tm',size:10.5,s:4,n:4})).join('');
    const fan = [346,378,412,446,470].map(y=>D.edge([[592,412],[646,y]],{s:5,n:5,curve:true,flow:y===412?2:1})).join('');
    return `
    <!-- CONTRATO -->
    ${D.box({x:20,y:62,w:124,h:44,t:'Cliente',sub:'web · app · sistema',s:0,n:0})}
    ${D.edge([[144,84],[206,84]],{s:0,n:0,label:'POST /rag',lx:82,ly:54})}
    ${D.box({x:20,y:124,w:124,h:92,t:'',c:'soft',s:0,n:0,badge:false})}
    ${D.txt(82,146,'QueryRequest',{c:'t1',size:12.5,s:0,n:0,hot:[0]})}
    ${D.txt(82,168,'{ query: str }',{c:'tm',size:10.5,s:0,n:0,hot:[0]})}
    ${D.txt(82,188,'→ { answer,',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(82,204,'sources }',{c:'tm',size:10.5,s:0,n:0})}
    ${D.box({x:20,y:230,w:124,h:44,t:'Resposta',sub:'answer + fontes',s:0,n:0,badge:false})}
    <!-- API DE NEGÓCIO -->
    ${D.plate({x:186,y:40,w:334,h:250,label:'API DE NEGÓCIO · FASTAPI · CPU',s:1,n:1,hot:[1]})}
    ${D.box({x:206,y:62,w:170,h:44,t:'Validação',sub:'Pydantic · auth',s:1,n:1})}
    ${D.edge([[291,106],[291,118]],{s:1,n:1,flow:false})}
    ${D.box({x:206,y:118,w:170,h:44,t:'Retrieval',sub:'retriever.search(k = 3)',s:1,n:1,badge:false})}
    ${D.edge([[376,140],[398,140]],{s:1,n:1,flow:false})}
    ${D.box({x:398,y:118,w:108,h:44,t:'Vector DB',sub:'Qdrant',c:'soft',s:1,n:1,badge:false})}
    ${D.edge([[291,162],[291,174]],{s:1,n:1,flow:false})}
    ${D.box({x:206,y:174,w:170,h:44,t:'build_prompt',sub:'consulta + 3 trechos',s:1,n:1,badge:false})}
    ${D.box({x:206,y:230,w:170,h:44,t:'Pós-processa + log',sub:'fontes · métricas',s:1,n:1,badge:false})}
    ${D.edge([[206,252],[144,252]],{s:1,n:1})}
    <!-- SERVIÇO DE LLM -->
    ${D.plate({x:548,y:40,w:212,h:250,label:'SERVIÇO DE LLM · GPU',s:2,n:2,hot:[2]})}
    ${[568,628,688].map((x,i)=>D.box({x,y:70,w:52,h:44,t:'A10G',sub:'réplica',fs:12.5,s:2,n:2,badge:false})).join('')}
    ${[594,654,714].map(x=>D.edge([[x,172],[x,114]],{s:2,n:2,flow:false})).join('')}
    ${D.edge([[376,196],[566,196]],{s:2,n:2,label:'HTTP · timeout + retry',lx:471,ly:189,flow:2})}
    ${D.box({x:566,y:172,w:176,h:48,t:'Endpoint SageMaker',sub:'TGI · max_new_tokens 512',s:2,n:2})}
    ${D.edge([[600,220],[600,252],[376,252]],{s:2,n:2,label:'texto gerado',lx:488,ly:246})}
    ${D.txt(654,276,'escala por fila de GPU',{c:'tm',size:10.5,s:2,n:2,hot:[2]})}
    <!-- MODOS -->
    ${D.plate({x:784,y:40,w:160,h:250,label:'MODOS',s:3,n:3,hot:[3]})}
    ${[83,151,245].map(y=>D.edge([[742,196],[770,196],[770,y],[796,y]],{s:3,n:3})).join('')}
    ${D.box({x:796,y:60,w:136,h:46,t:'Online',sub:'resposta síncrona',s:3,n:3})}
    ${D.box({x:796,y:128,w:136,h:46,t:'Assíncrono',sub:'fila + callback',s:3,n:3,badge:false})}
    ${D.tokens({x:802,y:182,words:['q1','q2','q3','q4'],w:28,h:20,gap:4,s:3,n:3})}
    ${D.box({x:796,y:222,w:136,h:46,t:'Batch',sub:'lote offline',s:3,n:3,badge:false})}
    <!-- CAUDA -->
    ${D.plate({x:20,y:318,w:420,h:188,label:'LATÊNCIA DE /rag · LOGNORMAL',s:4,n:4,hot:[4]})}
    ${D.edge([[44,480],[424,480]],{s:4,n:4,hot:[],flow:false,noarrow:true})}
    ${ticks}
    ${D.txt(432,484,'s',{c:'tx',a:'start',s:4,n:4})}
    ${D.curve(c9,{s:4,n:4,c:'dash',op:.75})}
    ${D.curve(c5,{s:4,n:4,w:2.6})}
    ${marks}
    ${D.txt(150,394,'σ = 0,5',{c:'t2',a:'start',s:4,n:4})}
    ${D.txt(424,420,'σ = 0,9: p99 ≈ 9,9 s →',{c:'t2',a:'end',s:4,n:4})}
    <!-- FAN-OUT -->
    ${D.plate({x:470,y:318,w:474,h:188,label:'FAN-OUT',s:5,n:5,hot:[5]})}
    ${D.box({x:488,y:386,w:104,h:52,t:'Requisição',sub:'espera todas',s:5,n:5})}
    ${fan}
    ${D.grid({x:650,y:336,rows:10,cols:10,cell:11,gap:3,vals:(i,j)=>SLOW.some(q=>q[0]===i&&q[1]===j)?1:.22,opf:v=>v,s:5,n:5})}
    ${D.txt(718,494,'N = 100 · 1% lentas',{c:'tm',size:10.5,s:5,n:5,hot:[5]})}
    ${D.edge([[787,412],[810,412]],{s:5,n:5})}
    ${D.box({x:810,y:384,w:120,h:56,t:'63%',sub:'P(lenta)',fs:20,s:5,n:5,badge:false})}
    ${D.txt(870,370,'T = max(t₁ … t_N)',{c:'tm',size:10.5,s:5,n:5})}
    `;
  },
  onStep:(k,svg)=>{ /* partículas ainda sem posição ficariam em (0,0) e puxariam a câmera */
    svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); });
  },
  steps:[
    {t:'Contrato da API', d:'POST /rag', cap:'O cliente fala com uma fronteira REST: POST /rag recebe {query} e devolve {answer, sources}. O contrato tipado (Pydantic) isola o cliente de tudo o que acontece atrás: retrieval, GPU e escala.',
      ex:'T_{\\text{req}}=0{,}01+0{,}08+0{,}01+1{,}1\\approx 1{,}2\\text{ s}'},
    {t:'API de negócio', d:'CPU: validar, buscar, montar', cap:'O microsserviço FastAPI é leve e roda em CPU: valida a entrada, busca os 3 trechos mais próximos no banco vetorial, monta o prompt e registra tudo. Ele escala por requisições por segundo, não por GPU.',
      sym:[['k=3','trechos recuperados'],['e_q','embedding da consulta']]},
    {t:'Serviço de LLM', d:'endpoint em GPU', cap:'A geração fica num endpoint separado do SageMaker, chamado por HTTP com timeout e retries. Assim dá para trocar o modelo sem tocar na lógica e escalar GPUs só quando a inferência é o gargalo.',
      ex:'\\lceil 20\\times 1{,}1/8\\rceil=\\lceil 2{,}75\\rceil=3\\text{ réplicas}'},
    {t:'Modos de inferência', d:'online · assíncrono · batch', cap:'Online responde de forma síncrona, com máquina sempre ligada; assíncrono põe a requisição numa fila e avisa por callback, bom para payloads grandes e picos. Batch processa lotes offline, com o menor custo por item.',
      ex:'\\lambda=20\\text{ req/s},\\;W=3\\text{ s}\\;\\Rightarrow\\;L=60\\text{ na fila}'},
    {t:'Cauda de latência', d:'percentis p95 e p99', cap:'A média engana: a experiência é ditada pela cauda, os percentis p95 e p99. Com a mesma mediana de 1,2 s, aumentar a dispersão σ de 0,5 para 0,9 empurra o p99 de 3,9 s para quase 10 s.',
      ex:'p_{99}=e^{0{,}2+2{,}326\\times 0{,}5}\\approx 3{,}9\\text{ s}'},
    {t:'Fan-out', d:'$1-0{,}99^{N}$', cap:'Quando uma requisição consulta N componentes em paralelo, basta um lento para atrasar a resposta. Com N = 100 e cada um lento só 1% das vezes, 63% das requisições tocam a cauda.',
      ex:'1-0{,}99^{100}\\approx 0{,}634', ms:5200}
  ],
  fm:[
    {n:0, tex:'T_{\\text{req}}=t_{\\text{val}}+t_{\\text{ret}}+t_{\\text{prompt}}+t_{\\text{LLM}}', lbl:'a latência da requisição soma as etapas'},
    {n:1, tex:'\\mathcal{D}_k=\\operatorname{top}_k\\ \\cos(e_q,e_d),\\quad k=3', lbl:'retrieval: os k trechos mais similares'},
    {n:2, tex:'n_{\\text{rép}}=\\Big\\lceil\\frac{\\lambda\\,t_{\\text{LLM}}}{B}\\Big\\rceil', lbl:'réplicas de GPU: concorrência λ·t dividida pelo lote B'},
    {n:3, tex:'L=\\lambda\\,W', lbl:'fila do modo assíncrono (lei de Little)'},
    {n:4, tex:'p_{q}=\\inf\\{\\,x:\\ \\hat F(x)\\ge q\\,\\}', lbl:'percentil empírico'},
    {n:4, tex:'p_{q}=e^{\\mu+z_q\\sigma}\\ \\ (\\text{lognormal})', lbl:'percentil da lognormal: z₀,₉₅ = 1,645, z₀,₉₉ = 2,326'},
    {n:5, tex:'P(\\text{lenta})=1-0{,}99^{N}', lbl:'fan-out N tocando a cauda p99 de algum componente'}
  ],
  charts:[
    {name:'Cauda de latência', prov:'calc', note:'Densidades lognormais calculadas com μ = 0,2 e σ = 0,5 ou 0,9 (parâmetros escolhidos para ilustrar). A mediana fica em 1,2 s nas duas, mas o p95 e o p99 se afastam rapidamente quando σ cresce.',
      fn: api => { const xs = Array.from({length:121},(_,i)=>i*6/120);
        return DL.C.lines({xmin:0, xmax:6, ymin:0, ymax:.8, xl:'latência (s)', yl:'densidade', xt:[0,1,2,3,4,5,6], yt:[0,.2,.4,.6,.8], tf:v=>api.nf(v,3),
          series:[{name:'σ = 0,5', pts:xs.map(x=>[x, pdf(x,.5)]), area:true},{name:'σ = 0,9', pts:xs.map(x=>[x, pdf(x,.9)]), dash:[6,4], col:DL.SER[1]}],
          marks:[{x:Math.exp(MU), label:'p50'},{x:Math.exp(MU+1.645*.5), label:'p95'},{x:Math.exp(MU+2.326*.5), label:'p99'}], dur:2200})(api); }},
    {name:'Fan-out × cauda', prov:'calc', note:'Probabilidade de pelo menos um de N componentes responder acima do seu p99 (ou p99,9), supondo independência: 1 − 0,99^N. Com N = 100, 63% das requisições ficam lentas.',
      fn: api => { const Ns = Array.from({length:200},(_,i)=>i+1);
        return DL.C.lines({xmin:1, xmax:200, ymin:0, ymax:1, xl:'componentes consultados (N)', yl:'P(requisição lenta)', yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%', endLabels:true,
          series:[{name:'p99', pts:Ns.map(n=>[n, 1-Math.pow(.99,n)])},{name:'p99,9', pts:Ns.map(n=>[n, 1-Math.pow(.999,n)]), col:DL.SER[2]}],
          marks:[{x:100, label:'N = 100 → 63%'}]})(api); }}
  ],
  cards:{
    oque:'Arquitetura de serving em dois microsserviços: uma <b>API de negócio</b> (FastAPI, CPU) que valida, faz retrieval e monta o prompt, e um <b>serviço de LLM</b> em GPU, com modos online, assíncrono ou batch.',
    intuicao:'O garçom (API) anota e monta o pedido; a cozinha (GPU) só cozinha. Contratar garçons e fogões são decisões separadas, e o cliente lembra do prato mais atrasado.',
    quando:'Qualquer produto com LLM em produção: chat com RAG, extração em lote, geração assíncrona de documentos longos.',
    limite:'Mais um salto de rede e mais um componente para monitorar; sem timeouts e retries com orçamento, a cauda de um serviço contamina todos.',
    custo:'Online: máquina sempre ligada; assíncrono: paga pelo pico com fila; batch: menor custo por item, sem latência interativa.'
  },
  refs:[
    {k:'paper', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt (cap. 10, inference pipeline deployment).', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'paper', t:'Dean, J.; Barroso, L. A. (2013). The tail at scale. Communications of the ACM, 56(2), 74–80.', u:'https://doi.org/10.1145/2408776.2408794'},
    {k:'soft', t:'FastAPI documentation.', u:'https://fastapi.tiangolo.com/'},
    {k:'soft', t:'AWS SageMaker — Asynchronous inference.', u:'https://docs.aws.amazon.com/sagemaker/latest/dg/async-inference.html'}
  ],
  books:[]
});
})();
