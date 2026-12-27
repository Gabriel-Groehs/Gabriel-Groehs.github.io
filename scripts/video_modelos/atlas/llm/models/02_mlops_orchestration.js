/* Orquestração de pipelines com ZenML: DAG de steps, artefatos versionados, cache e caminho crítico (LLM Engineer's Handbook). */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
/* Gantt didático: rows [{label, segs:[[ini, fim, corIdx, rótulo]]}] */
const gantt = o => api => {
  const {ctx} = api, TOK = DL.TOK, R = o.rows, cols = o.cols;
  api.font(11, 600);
  const lw = Math.max(...R.map(r => ctx.measureText(r.label).width)) + 16;
  const F = api.frame({l:lw, r:14, t:o.marks ? 24 : 10, b:36, xmin:0, xmax:o.xmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xt:o.xt, xf:o.xf});
  const band = (F.y1 - F.y0) / R.length, th = Math.min(30, band * .62);
  api.legend(o.legend.map((n, i) => ({name:n, col:cols[i]})));
  api.table(['Linha', 'início', 'fim', 'atividade'], R.flatMap(r => r.segs.map(s => [r.label, api.nf(s[0], 1), api.nf(s[1], 1), s[3] || o.legend[s[2]]])));
  const t0 = api.now(), geo = []; let hov = null;
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  function draw(){
    const t = (api.now() - t0) / (o.dur || 2000);
    api.clear(); F.draw(); geo.length = 0;
    R.forEach((r, i) => {
      const cy = F.y0 + band * i + band / 2;
      api.text(r.label, F.x0 - 8, cy + 4, {align:'right', size:11, col:TOK.t1, weight:600});
      r.segs.forEach(s => {
        const p = api.STILL ? 1 : api.ease((t * 1.3 - s[0] / o.xmax * .7 - i * .06) * 2.4);
        if (p <= 0) return;
        const x = F.X(s[0]), w = Math.max(2, (F.X(s[1]) - x) * p), y = cy - th / 2, col = cols[s[2]];
        const dim = hov && hov.s !== s;
        ctx.globalAlpha = dim ? .1 : .3; ctx.fillStyle = col; rr(x, y, w, th, 4); ctx.fill();
        ctx.globalAlpha = dim ? .35 : 1; ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1;
        api.font(10.5, 600);
        if (s[3] && p >= 1 && ctx.measureText(s[3]).width + 10 < w) api.text(s[3], x + w / 2, cy + 4, {align:'center', size:10.5, col:TOK.t1, weight:600});
        geo.push({x, y, w, h:th, r, s});
      });
    });
    (o.marks || []).forEach(m => { const x = Math.round(F.X(m.x)) + .5; ctx.save(); ctx.strokeStyle = TOK.t3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, F.y0 - 6); ctx.lineTo(x, F.y1); ctx.stroke(); ctx.restore(); api.text(m.label, x, F.y0 - 10, {size:10.5, col:TOK.t1, weight:700, align:m.align || 'center'}); });
    return t < 1.8;
  }
  api.loop(draw);
  api.hover((x, y) => {
    if (x == null){ hov = null; api.untip(); draw(); return; }
    const g = geo.find(g => x >= g.x - 2 && x <= g.x + g.w + 2 && y >= g.y - 2 && y <= g.y + g.h + 2);
    hov = g || null; draw();
    if (g) api.tip(`<b>${DL.esc(g.r.label)}</b><br>${DL.esc(g.s[3] || o.legend[g.s[2]])}: ${api.nf(g.s[0], 1)} → ${api.nf(g.s[1], 1)} ${o.unit || ''}`, x, y); else api.untip();
  });
  return {};
};

DL.model({
  id:'orchestration', name:'Orquestração ZenML', full:'DAG de steps, artefatos versionados e cache',
  authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook (Packt, 2024)",
  fam:'mlops', tipo:'arq', apps:['nlp'],
  summary:'O orquestrador transforma funções Python em um DAG de steps rastreados. Cada saída vira artefato versionado, o cache pula steps cujas entradas não mudaram e o caminho crítico define o tempo total.',
  diaTitle:'DAG da feature pipeline com cache, artefatos e stack',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    const n = (x, y, t, s2, o) => D.box(Object.assign({x, y, w:104, h:46, t, sub:s2, fs:13}, o));
    const arts = [['raw_docs · a41','cache hit'],['docs · b07','n_docs'],['cleaned · c3e','n_docs'],['chunks · d91','n_chunks, dim'],['instruct · e5a','n_pares']];
    return `
    <!-- 1 · DAG -->
    ${D.plate({x:14,y:34,w:636,h:266,label:'DAG · feature_engineering',s:1,n:1})}
    ${n(30,64,'query','warehouse · 3 min',{s:1,n:1})}
    ${n(154,64,'clean','6 min',{s:1,n:1,badge:false})}
    ${n(278,64,'chunk + embed','15 min · GPU',{s:1,n:1,badge:false})}
    ${n(278,150,'gen instruct','21 min · LLM',{s:1,n:1,badge:false,hot:[1,4]})}
    ${n(402,64,'load Qdrant','3 min · upsert',{s:1,n:1,badge:false})}
    ${n(402,150,'push artifact','2 min',{s:1,n:1,badge:false,hot:[1,4]})}
    ${n(30,236,'crawl','cache hit · 0 min',{s:1,n:3,c:'ghost',badge:false,hot:[1,3]})}
    ${D.edge([[134,87],[154,87]],{s:1,n:1,flow:false})}
    ${D.edge([[258,87],[278,87]],{s:1,n:1,flow:false})}
    ${D.edge([[206,110],[206,173],[278,173]],{s:1,n:1})}
    ${D.edge([[382,87],[402,87]],{s:1,n:1,flow:false})}
    ${D.edge([[382,173],[402,173]],{s:1,n:1,flow:false})}
    ${D.txt(330,134,'∥ em paralelo',{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 4 · caminho crítico -->
    ${D.edge([[506,87],[580,87],[580,102]],{s:4,n:4,hot:[]})}
    ${D.box({x:530,y:102,w:100,h:54,t:'T = 32 min',sub:'makespan',c:'dark',s:4,n:4})}
    ${D.edge([[134,87],[154,87]],{s:4,n:4,thick:true,flow:false})}
    ${D.edge([[206,110],[206,173],[278,173]],{s:4,n:4,thick:true})}
    ${D.edge([[382,173],[402,173]],{s:4,n:4,thick:true,flow:false})}
    ${D.edge([[506,173],[580,173],[580,156]],{s:4,n:4,thick:true})}
    ${D.brace({x1:30,x2:506,y:206,label:'3 + 6 + 21 + 2 = 32 min no caminho crítico',s:4,n:4})}

    <!-- 0 · código -->
    ${D.plate({x:670,y:34,w:276,h:266,label:'CÓDIGO PYTHON',s:0,n:0})}
    ${D.txt(686,64,'@pipeline(enable_cache=True)',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${D.tokens({x:686,y:76,words:['@step query_data_warehouse','@step clean','@step chunk_and_embed','@step generate_instruct','@step load_to_vector_db'],dir:'v',w:244,h:24,gap:6,s:0,n:0})}
    ${D.box({x:686,y:236,w:244,h:46,t:'DAG de steps',sub:'tipados · rastreados · lineage',s:0,n:0,fs:13})}

    <!-- 2 · artefatos -->
    ${D.edge([[240,300],[240,330]],{s:2,n:2,label:'materializa',lx:252,ly:320,la:'start'})}
    ${D.plate({x:14,y:330,w:306,h:210,label:'ARTIFACT STORE',s:2,n:2})}
    ${arts.map((a,i)=>`${D.tensor({x:30,y:356+i*36,w:20,h:16,d:7,s:2,n:2,badge:i===1?undefined:false,hot:i===0?[2,3]:[2]})}${D.txt(70,370+i*36,a[0],{c:'tmb',a:'start',s:2,n:2,hot:[2]})}${D.txt(304,370+i*36,a[1],{c:'t2',a:'end',s:2,n:2})}`).join('')}

    <!-- 3 · cache -->
    ${D.plate({x:340,y:330,w:310,h:210,label:'CACHE DE STEP',s:3,n:3})}
    ${D.tokens({x:356,y:356,words:['código','params','ids in'],dir:'v',w:92,h:24,gap:8,s:3,n:3})}
    ${D.edge([[448,368],[462,368],[462,400]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.edge([[448,432],[462,432],[462,400]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.edge([[448,400],[476,400]],{s:3,n:3})}
    ${D.op({x:494,y:400,r:18,t:'hash',fs:10.5,s:3,n:3})}
    ${D.edge([[512,400],[530,400]],{s:3,n:3,flow:false})}
    ${D.box({x:530,y:380,w:104,h:40,t:'9f2c…',sub:'key(s)',s:3,n:3,fs:13})}
    ${D.edge([[582,420],[582,452],[422,452],[422,470]],{s:3,n:3})}
    ${D.edge([[582,420],[582,452],[568,452],[568,470]],{s:3,n:3,flow:false})}
    ${D.box({x:356,y:470,w:132,h:44,t:'hit → reusa',sub:'crawl: 0 min',s:3,n:3,badge:false,fs:13})}
    ${D.box({x:502,y:470,w:132,h:44,t:'miss → executa',sub:'clean: 6 min',c:'ghost',s:3,n:3,badge:false,fs:13})}

    <!-- 5 · stack -->
    ${D.plate({x:670,y:330,w:276,h:210,label:'STACK',s:5,n:5})}
    ${D.txt(743,364,'local',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(875,364,'aws',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.box({x:686,y:374,w:114,h:42,t:'orquestrador',sub:'processo local',s:5,n:5,fs:13})}
    ${D.box({x:686,y:426,w:114,h:42,t:'artefatos',sub:'disco local',s:5,n:5,badge:false,fs:13})}
    ${D.box({x:818,y:374,w:114,h:42,t:'orquestrador',sub:'SageMaker',c:'dark',s:5,n:5,badge:false,fs:13})}
    ${D.box({x:818,y:426,w:114,h:42,t:'artefatos',sub:'S3',c:'dark',s:5,n:5,badge:false,fs:13})}
    ${D.txt(808,496,'$ zenml stack set aws',{c:'tm',s:5,n:5,hot:[5]})}
    ${D.txt(808,518,'mesmo código, outro stack',{c:'t2',s:5,n:5})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Steps tipados', d:'@step → nó', cap:'No ZenML, cada função Python decorada com @step vira um nó, e o @pipeline compõe os nós num DAG. Steps pequenos, puros e tipados facilitam o cache, os testes e o rastreio.',
      sym:[['\\texttt{@step}','função tipada vira nó'],['\\texttt{@pipeline}','compõe o DAG']]},
    {t:'DAG', d:'$G=(V,E)$', cap:'As arestas são dependências de dados: clean espera o query, e chunk + embed roda em paralelo com a geração de instruções. Em série seriam 50 min; o grafo deixa os ramos independentes se sobreporem.',
      ex:'T_{\\text{série}}=3+6+15+21+3+2=50\\ \\text{min}'},
    {t:'Artefatos', d:'saídas versionadas', cap:'A saída de cada step é materializada como artefato versionado, com id, metadados (contagens, tamanhos) e lineage. Qualquer etapa pode ser inspecionada, reusada ou reexecutada isoladamente.',
      sym:[['a_v','artefato do step v'],['\\text{lineage}','quem gerou o quê, com quais entradas']]},
    {t:'Cache', d:'chave = hash', cap:'Antes de rodar um step, o orquestrador calcula uma chave com o hash do código, dos parâmetros e dos ids dos artefatos de entrada. Chave já vista é cache hit: o crawl reusa o artefato e custa 0 min.',
      sym:[['\\text{key}(s)','impressão digital do step'],['\\text{hit}','reusa o artefato salvo']]},
    {t:'Caminho crítico', d:'$T=\\max_\\pi\\sum t_v$', cap:'Com paralelismo ilimitado, o tempo total (makespan) é o caminho mais longo do DAG. Query, clean, gen instruct e push somam 32 min; o ramo de chunk + embed e load leva 27 min e tem folga.',
      ex:'T=\\max(3{+}6{+}15{+}3,\\ 3{+}6{+}21{+}2)=32'},
    {t:'Stack', d:'local ⇄ nuvem', cap:'A mesma pipeline roda local ou na nuvem trocando só o stack: orquestrador (local ou AWS SageMaker) e artifact store (disco ou S3). Steps com efeito externo, como o upsert no Qdrant, precisam ser idempotentes.',
      sym:[['\\text{stack}','orquestrador + artifact store'],['\\text{S3}','artefatos na nuvem']]}
  ],
  fm:[
    {n:0, tex:'G=(V,E),\\quad V=\\{\\texttt{@step}\\}', lbl:'cada função decorada vira um nó'},
    {n:1, tex:'(u,v)\\in E\\iff \\text{saída}(u)\\to\\text{entrada}(v)', lbl:'aresta = dependência de dados'},
    {n:2, tex:'a_v=\\big(\\text{id},\\ \\text{metadados},\\ \\text{lineage}\\big)', lbl:'cada saída vira um artefato versionado'},
    {n:3, tex:'\\text{key}(s)=\\mathrm{hash}\\big(\\text{código}_s,\\,\\text{params}_s,\\,\\text{ids}_{\\text{in}}\\big)', lbl:'cache: reexecuta só se a chave mudar'},
    {n:4, tex:'T_{\\text{DAG}}=\\max_{\\pi\\in\\text{caminhos}}\\ \\sum_{v\\in\\pi}t_v', lbl:'makespan = caminho crítico'},
    {n:5, tex:'\\text{run}(G,\\ \\text{stack}_{\\text{local}})\\equiv\\text{run}(G,\\ \\text{stack}_{\\text{aws}})', lbl:'trocar o stack não muda o código'}
  ],
  charts:[
    {name:'Execução do DAG', prov:'sim', note:'Execução ilustrativa (dados da página): depois do clean, chunk + embed e a geração de instruções rodam em paralelo, e o crawl vem do cache. O caminho crítico query, clean, gen instruct e push fixa o makespan em 32 min.',
      fn: gantt({xmax:40, xl:'minutos', xt:[0,8,16,24,32,40], unit:'min', cols:[DL.SER[0], DL.SER[1], DL.SER[2], DL.SER[3], DL.SER[5]],
        legend:['CPU','GPU','chamadas a LLM','upsert / push','cache hit'], marks:[{x:32, label:'makespan = 32 min'}],
        rows:[{label:'query warehouse', segs:[[0,3,0,'']]},
              {label:'clean', segs:[[3,9,0,'clean']]},
              {label:'chunk + embed', segs:[[9,24,1,'GPU embed']]},
              {label:'gen instruct data', segs:[[9,30,2,'LLM calls']]},
              {label:'load Qdrant', segs:[[24,27,3,'upsert']]},
              {label:'push artifact', segs:[[30,32,3,'']]},
              {label:'crawl (cache hit)', segs:[[0,1,4,'']]}]})}
  ],
  cards:{
    oque:'Camada que transforma funções Python em um <b>DAG de steps</b> rastreados: cada execução registra parâmetros, artefatos de entrada e saída, metadados e lineage, e a mesma pipeline roda em stacks diferentes.',
    intuicao:'Uma receita com etapas numeradas e potes etiquetados: o que já está pronto no pote não se cozinha de novo, e duas panelas independentes vão ao fogo ao mesmo tempo.',
    quando:'Sempre que há várias etapas com dependências (ETL, features, geração de datasets, treino) e é preciso reexecutar, auditar ou mover para a nuvem sem reescrever código.',
    limite:'Cache só é correto se os steps forem puros e as entradas, versionadas; efeitos externos (upsert, chamadas de API) exigem idempotência. Mais uma peça de infraestrutura para operar.',
    custo:'Makespan limitado pelo caminho crítico; custo total = soma dos steps executados (cache hits saem quase de graça). Paralelismo real depende do orquestrador e dos recursos do stack.'
  },
  refs:[
    {k:'paper', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'ZenML documentation (pipelines, steps, artefatos e stacks).', u:'https://docs.zenml.io/'},
    {k:'read', t:'Google Cloud. MLOps: continuous delivery and automation pipelines in machine learning.', u:'https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning'},
    {k:'soft', t:"Repositório oficial do LLM Engineer's Handbook (código do LLM Twin).", u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[]
});
})();
