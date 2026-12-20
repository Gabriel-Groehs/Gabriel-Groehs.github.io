/* Arquitetura FTI — Feature/Training/Inference pipelines (LLM Engineer's Handbook; Sculley et al., 2015). */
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
  id:'fti', name:'Arquitetura FTI', full:'Feature / Training / Inference pipelines',
  authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook (Packt, 2024)",
  fam:'mlops', tipo:'arq', apps:['nlp'],
  summary:'Três pipelines independentes (features, treino e inferência) que só conversam por dois armazenamentos versionados: Feature Store e Model Registry. A transformação φ é escrita uma vez, e o skew some.',
  diaTitle:'três pipelines e dois armazenamentos versionados',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    return `
    <!-- 0 · WAREHOUSE (dado bruto) -->
    ${D.plate({x:14,y:34,w:120,h:208,label:'WAREHOUSE',s:0,n:0})}
    ${D.txt(74,64,'MongoDB',{c:'tm',s:0,n:0,hot:[0]})}
    ${D.tokens({x:26,y:76,words:['articles','posts','code'],dir:'v',w:96,h:26,gap:8,s:0,n:0})}
    ${D.box({x:26,y:184,w:96,h:42,t:'x',sub:'doc bruto',m:true,s:0,n:0})}

    <!-- 1 · FEATURE PIPELINE -->
    ${D.plate({x:156,y:34,w:280,h:208,label:'FEATURE PIPELINE',s:1,n:1})}
    ${D.edge([[134,76],[168,76]],{s:1,n:1})}
    ${D.box({x:168,y:58,w:70,h:36,t:'clean',s:1,n:1,fs:13})}
    ${D.edge([[238,76],[258,76]],{s:1,n:1,flow:false})}
    ${D.box({x:258,y:58,w:70,h:36,t:'chunk',s:1,n:1,badge:false,fs:13})}
    ${D.edge([[328,76],[348,76]],{s:1,n:1,flow:false})}
    ${D.box({x:348,y:58,w:70,h:36,t:'embed',s:1,n:1,badge:false,fs:13})}
    ${D.txt(203,122,'sem HTML,',{c:'t2',s:1,n:1})}
    ${D.txt(203,136,'URLs, emojis',{c:'t2',s:1,n:1})}
    ${D.tokens({x:259,y:110,words:['c₁','c₂','c₃'],w:20,h:24,gap:4,s:1,n:1})}
    ${D.grid({x:348,y:110,rows:2,cols:6,cell:10,gap:2,s:1,n:1,vals:[.8,.2,.6,.4,.9,.1,.3,.7,.5,.85,.15,.6]})}
    ${D.brace({x1:168,x2:418,y:150,label:'φ(x) = embed(chunk(clean(x)))',c:'tmb',s:1,n:1})}
    ${D.txt(293,214,'valida → versiona → publica',{c:'tm',s:1,n:1,hot:[1]})}

    <!-- 2 · FEATURE STORE -->
    ${D.plate({x:474,y:34,w:216,h:208,label:'FEATURE STORE',s:2,n:2})}
    ${D.edge([[418,76],[488,76]],{s:2,n:2,label:'v12',lx:453,ly:70})}
    ${D.maps({x:490,y:58,w:62,h:44,k:3,off:8,label:'offline',dims:'v10 · v11 · v12',s:2,n:2})}
    ${D.edge([[570,86],[603,86]],{s:2,n:2,flow:false})}
    ${D.grid({x:606,y:60,rows:4,cols:4,cell:12,gap:2,label:'online',dims:'baixa latência',s:2,n:2,hot:[2,5],vals:(i,j)=>.25+.7*Math.abs(Math.sin(i*1.7+j*.9))})}
    ${D.box({x:490,y:170,w:184,h:48,t:sb('μ','train')+' · '+sb('σ','train'),sub:'gravadas com a versão v12',s:2,n:2,badge:false,fs:13})}

    <!-- 3 · TRAINING PIPELINE -->
    ${D.edge([[540,218],[540,270],[226,270],[226,318]],{s:3,n:3,label:'read(version="v12")',lx:383,ly:264})}
    ${D.plate({x:156,y:296,w:280,h:232,label:'TRAINING PIPELINE',s:3,n:3})}
    ${D.box({x:172,y:318,w:108,h:42,t:'read(v12)',sub:'X, y · μ, σ',s:3,n:3,fs:13})}
    ${D.edge([[226,360],[226,384]],{s:3,n:3})}
    ${D.box({x:172,y:384,w:108,h:44,t:'fine-tune',sub:'GPU · semanal',s:3,n:3,badge:false,fs:13})}
    ${D.box({x:22,y:384,w:112,h:44,t:'config',sub:'commit · lr · r',s:3,n:3,badge:false,fs:13})}
    ${D.edge([[134,406],[172,406]],{s:3,n:3})}
    ${D.edge([[226,428],[226,448]],{s:3,n:3})}
    ${D.tensor({x:194,y:458,w:56,h:32,d:14,label:'θ · v12',ly:15,s:3,n:3,badge:false})}
    ${D.curve('M300 330 L300 414 L420 414',{s:3,n:3,c:'thin',op:.55})}
    ${D.curve('M306 338 C328 378 352 396 416 402',{s:3,n:3})}
    ${D.txt(360,432,'loss ↓ por step',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · MODEL REGISTRY -->
    ${D.edge([[266,474],[452,474],[452,409],[488,409]],{s:4,n:4,label:'register',lx:350,ly:468})}
    ${D.plate({x:474,y:296,w:216,h:232,label:'MODEL REGISTRY',s:4,n:4})}
    ${D.box({x:490,y:318,w:184,h:30,t:'v10 · archived',c:'ghost',s:4,n:4,badge:false,fs:12.5})}
    ${D.box({x:490,y:356,w:184,h:30,t:'v11 · archived',c:'ghost',s:4,n:4,badge:false,fs:12.5})}
    ${D.box({x:490,y:394,w:184,h:30,t:'v12 · production',c:'dark',s:4,n:4,hot:[4,6],fs:12.5})}
    ${D.edge([[582,424],[582,446]],{s:4,n:4,dash:true,noarrow:true,flow:false})}
    ${D.box({x:490,y:446,w:184,h:46,t:'lineage',sub:'φ v12 · commit · config',s:4,n:4,badge:false,fs:13})}

    <!-- 5 · INFERENCE (entrada) -->
    ${D.plate({x:726,y:34,w:220,h:494,label:'INFERENCE PIPELINE',s:5,n:5})}
    ${D.box({x:746,y:52,w:180,h:32,t:'request(x)',s:5,n:5,fs:13})}
    ${D.edge([[836,84],[836,104]],{s:5,n:5})}
    ${D.edge([[660,86],[706,86],[706,124],[746,124]],{s:5,n:5})}
    ${D.box({x:746,y:104,w:180,h:40,t:'get_online(x)',sub:'features v12',s:5,n:5,badge:false,fs:13})}
    ${D.edge([[836,144],[836,164]],{s:5,n:5})}
    ${D.box({x:746,y:164,w:180,h:40,t:'z = (x − μ) / σ',sub:'μ, σ do treino (v12)',s:5,n:5,badge:false,fs:13})}
    ${D.edge([[836,204],[836,222]],{s:5,n:5})}
    ${D.vec({x:777,y:224,len:8,cell:13,gap:2,dir:'h',label:'φ(x) · v12',s:5,n:5,vals:[.7,.2,.9,.4,.6,.15,.8,.35]})}

    <!-- 6 · INFERENCE (previsão + log) -->
    ${D.edge([[674,409],[706,409],[706,304],[746,304]],{s:6,n:6})}
    ${D.edge([[836,262],[836,282]],{s:6,n:6})}
    ${D.box({x:746,y:282,w:180,h:44,t:sb('f','θ')+'(φ(x))',sub:'modelo v12 · warm',s:6,n:6,fs:13})}
    ${D.edge([[836,326],[836,348]],{s:6,n:6})}
    ${D.box({x:796,y:348,w:80,h:36,t:'ŷ',m:true,s:6,n:6,badge:false})}
    ${D.edge([[836,384],[836,406]],{s:6,n:6})}
    ${D.box({x:746,y:406,w:180,h:44,t:'monitor.log',sub:'x, ŷ, modelo v12, φ v12',s:6,n:6,badge:false,fs:13})}
    ${D.txt(836,476,'drift, depuração e',{c:'t2',s:6,n:6,hot:[6]})}
    ${D.txt(836,492,'dados do próximo treino',{c:'t2',s:6,n:6,hot:[6]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Dado bruto', d:'$x$ no warehouse', cap:'O sistema começa no data warehouse (MongoDB), com os documentos brutos do autor: artigos, posts e código. Só a feature pipeline lê esse dado bruto; treino e inferência nunca tocam nele.',
      sym:[['x','documento bruto'],['\\mathcal{D}','warehouse (articles, posts, code)']]},
    {t:'Feature pipeline', d:'$\\phi(x)$', cap:'A feature pipeline limpa, divide em chunks e gera embeddings: é a função φ, escrita uma única vez. Ela valida o resultado e publica features versionadas, aqui a versão v12.',
      sym:[['\\phi','feature engineering (única dona)'],['v12','versão publicada no store']]},
    {t:'Feature Store', d:'offline + online', cap:'O Feature Store guarda as mesmas features em duas faces: offline, com snapshots versionados para treino, e online, de baixa latência, para servir. A média μ e o desvio σ do treino são gravados junto com a versão.',
      ex:'z=\\frac{0{,}62-0{,}50}{0{,}08}=1{,}5'},
    {t:'Training pipeline', d:'lê só a v12', cap:'A training pipeline só lê artefatos: read(version="v12") devolve X, y e as estatísticas do treino. O fine-tune roda em GPU, na própria cadência (semanal), sem nunca chamar a feature pipeline.',
      sym:[['X^{(12)},y','features e labels da v12'],['\\theta','pesos do fine-tune']]},
    {t:'Model Registry', d:'versão + lineage', cap:'O modelo entra no Model Registry com lineage: aponta para as features v12, o commit e a config de treino. O alias production passa da v11 para a v12, e o rollback é só devolver o alias.',
      ex:'v11\\to\\text{archived},\\quad v12\\to\\text{production}'},
    {t:'Inferência online', d:'$\\phi_{\\text{treino}}\\equiv\\phi_{\\text{serviço}}$', cap:'A inference pipeline não toca dado bruto: lê do store online as features prontas e reaplica μ e σ do treino. Com a mesma φ nos dois lados, some o training-serving skew (bom offline, ruim em produção).',
      sym:[['\\phi','a mesma função nos dois lados'],['\\text{skew}','diferença treino × serviço']]},
    {t:'Previsão + log', d:'$\\hat y=f_\\theta(\\phi(x))$', cap:'O modelo v12, carregado uma vez do registry (alias production), aplica f<sub>θ</sub> às features e devolve ŷ. Cada previsão é logada com as versões de modelo e features: é o que alimenta drift, depuração e o próximo treino.',
      sym:[['\\hat y','previsão servida'],['(v,u)','versões de modelo e features no log']]}
  ],
  fm:[
    {n:0, tex:'x\\in\\mathcal{D}=\\{\\text{articles},\\ \\text{posts},\\ \\text{code}\\}', lbl:'dado bruto: só a feature pipeline o lê'},
    {n:1, tex:'\\phi(x)=\\mathrm{embed}\\big(\\mathrm{chunk}(\\mathrm{clean}(x))\\big)', lbl:'φ: a transformação, escrita uma única vez'},
    {n:2, tex:'z=\\dfrac{x-\\mu_{\\text{train}}}{\\sigma_{\\text{train}}}', lbl:'padronização calculada no treino e gravada com a v12'},
    {n:3, tex:'\\theta^{(12)}=\\arg\\min_{\\theta}\\ \\mathcal{L}\\big(f_\\theta(X^{(12)}),\\,y\\big)', lbl:'o treino lê só a versão v12 das features'},
    {n:4, tex:'\\mathrm{lineage}\\big(\\theta^{(12)}\\big)=\\big(\\phi^{(12)},\\ \\text{commit},\\ \\text{config}\\big)', lbl:'todo modelo aponta para as features exatas'},
    {n:5, tex:'\\phi_{\\text{treino}}\\equiv\\phi_{\\text{serviço}}', lbl:'mesma φ no treino e no serviço: sem skew'},
    {n:6, tex:'\\hat y=f_{\\theta^{(12)}}\\big(\\phi^{(12)}(x)\\big)', lbl:'previsão com artefatos versionados e logados'}
  ],
  charts:[
    {name:'Cadências independentes', prov:'sim', note:'Cronograma ilustrativo (dados da página): lotes de features a cada 6 h, um fine-tune semanal de 7 h e inferência online 24/7. Nenhuma pipeline espera a outra; o acoplamento é só por artefatos versionados.',
      fn: gantt({xmax:24, xl:'horas do dia', xt:[0,4,8,12,16,20,24], unit:'h', cols:[DL.SER[0], DL.SER[1], DL.SER[2]],
        legend:['lote de features','fine-tune','serviço online'],
        rows:[{label:'Feature pipeline', segs:[[0,1.5,0,'lote'],[6,7.5,0,'lote'],[12,13.5,0,'lote'],[18,19.5,0,'lote']]},
              {label:'Training pipeline', segs:[[2,9,1,'fine-tune semanal']]},
              {label:'Inference pipeline', segs:[[0,24,2,'online 24/7: lê Feature Store + Registry']]}]})}
  ],
  cards:{
    oque:'Padrão de arquitetura que divide um sistema de ML em <b>três pipelines</b> (features, treino e inferência) acopladas apenas por dois armazenamentos versionados: o <b>Feature Store</b> e o <b>Model Registry</b>.',
    intuicao:'Cozinha profissional: um time prepara ingredientes, outro cria a receita, outro serve. Ninguém invade a estação alheia; tudo passa por despensas etiquetadas.',
    quando:'Sempre que há dados que mudam, retreino periódico e serviço contínuo: do LLM Twin (crawlers, RAG e fine-tuning) a modelos tabulares clássicos.',
    limite:'Mais infraestrutura para operar (store, registry, orquestrador) e disciplina de versionamento. Para um protótipo de notebook único é excesso de engenharia.',
    custo:'Cada pipeline escala sozinha: CPU em lote para features, GPU sob demanda para treino, réplicas online para inferência. Reprocessar uma etapa não exige rodar as outras.'
  },
  refs:[
    {k:'paper', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'paper', t:'Sculley, D. et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS 28.', u:'https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html'},
    {k:'read', t:'Hopsworks. From MLOps to ML Systems with Feature/Training/Inference Pipelines.', u:'https://www.hopsworks.ai/post/mlops-to-ml-systems-with-fti-pipelines'},
    {k:'read', t:'Zinkevich, M. Rules of Machine Learning: Best Practices for ML Engineering (Google).', u:'https://developers.google.com/machine-learning/guides/rules-of-ml'},
    {k:'soft', t:"Repositório oficial do LLM Engineer's Handbook (código do LLM Twin).", u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[]
});
})();
