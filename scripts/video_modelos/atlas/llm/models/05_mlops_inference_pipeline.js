/* Inference pipeline (LLM Engineer's Handbook; Hopsworks FTI). Exemplo ilustrativo: requisição online com features
   prontas (u7), modelo v12 warm em 3 réplicas, latência por estágio somando T = 134 ms, boot de 9,4 s (uma vez). */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const ST = [['parse',3,'cpu'],['features',9,'rede'],['modelo',118,'gpu'],['pós',4,'cpu']];   /* caminho crítico, em ms */
const T = ST.reduce((a,s)=>a+s[1],0);                       /* 134 ms */
const T_LOG = 2, T_LOAD = 9400, REPL = 3;
const YH = [.61,.24,.10,.05];
const avg = n => T + T_LOAD/n;
/* Gantt didático: rows [{label, segs:[[ini, fim, corIdx, rótulo]]}] */
const gantt = o => api => {
  const {ctx} = api, TOK = DL.TOK, R = o.rows, cols = o.cols;
  api.font(11, 600);
  const lw = Math.max(...R.map(r => ctx.measureText(r.label).width)) + 16;
  const F = api.frame({l:lw, r:14, t:o.marks ? 24 : 10, b:36, xmin:0, xmax:o.xmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xt:o.xt, xf:o.xf});
  const band = (F.y1 - F.y0) / R.length, th = Math.min(30, band * .62);
  api.legend(o.legend.map((n, i) => ({name:n, col:cols[i]})));
  api.table(['Estágio', 'início (ms)', 'fim (ms)', 'tipo'], R.flatMap(r => r.segs.map(s => [r.label, api.nf(s[0], 0), api.nf(s[1], 0), o.legend[s[2]]])));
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
        const x = F.X(s[0]), w = Math.max(3, (F.X(s[1]) - x) * p), y = cy - th / 2, col = cols[s[2]];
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
    if (g) api.tip(`<b>${DL.esc(g.r.label)}</b><br>${DL.esc(o.legend[g.s[2]])}: ${api.nf(g.s[1] - g.s[0], 0)} ms (${api.nf(g.s[0], 0)} → ${api.nf(g.s[1], 0)})`, x, y); else api.untip();
  });
  return {};
};

DL.model({
  id:'inference_pipeline', name:'Inference pipeline', full:'Previsões em produção: features prontas + modelo versionado',
  authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook (Packt, 2024)",
  fam:'mlops', tipo:'arq', apps:['nlp'],
  summary:'A inference pipeline junta o modelo aprovado do registry com features prontas do store online. Ela não treina nem toca dado bruto, e loga cada previsão com as versões usadas para fechar o ciclo FTI.',
  diaTitle:'requisição, features online, modelo warm, previsão e log',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* barras de latência: eixo 0..140 ms em x 150..528 */
    const X = ms => 150 + ms*2.7;
    let ac = 0, wf = '';
    ST.forEach((s,i) => {
      const y = 346 + i*36, x0 = X(ac), w = s[1]*2.7;
      wf += D.txt(138, y+15, s[0], {c:i===2?'tmb':'tm', a:'end', s:4, n:4, hot:[4]});
      wf += `<rect class="grx" x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="20" rx="3" fill="var(--bc)" fill-opacity="${i===2?.4:.55}" ${D.dat({s:4,n:4,hot:[4]})}/>`;
      wf += i===2 ? D.txt(x0+w/2, y+15, s[1]+' ms', {c:'tmb', s:4, n:4, hot:[4]}) : D.txt(x0+w+7, y+15, s[1]+' ms', {c:'tm', a:'start', s:4, n:4, hot:[4]});
      ac += s[1];
    });
    wf += D.txt(138, 346+4*36+15, 'log (async)', {c:'tm', a:'end', s:4, n:4, hot:[4]});
    wf += `<rect class="grx" x="${X(T).toFixed(1)}" y="${346+4*36}" width="${(T_LOG*2.7).toFixed(1)}" height="20" rx="3" fill="var(--bc)" fill-opacity=".25" stroke="var(--bc)" stroke-dasharray="3 2" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    wf += D.txt(X(T)+T_LOG*2.7+7, 346+4*36+15, T_LOG+' ms', {c:'tm', a:'start', s:4, n:4, hot:[4]});
    const tx = ms => D.txt(X(ms), 528, String(ms), {c:'t2', s:4, n:4, hot:[4]});
    const rep = i => D.tensor({x:480+i*76, y:132, w:50, h:32, d:12, label:'réplica '+(i+1), ly:15, s:2, n:2, badge:false});
    return `
    <!-- 0 · requisição -->
    ${D.plate({x:14,y:34,w:170,h:250,label:'REQUISIÇÃO',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:62,w:142,h:34,t:'cliente',s:0,n:0,fs:13})}
    ${D.edge([[99,96],[99,112]],{s:0,n:0})}
    ${D.box({x:28,y:112,w:142,h:44,t:'request(x)',sub:'id = u17 · ts',s:0,n:0,badge:false,fs:13})}
    ${D.tokens({x:28,y:168,words:['id','x','ts'],w:40,h:24,gap:6,s:0,n:0})}
    ${D.box({x:28,y:206,w:142,h:34,t:'online',sub:'tempo real · REST',s:0,n:0,badge:false,fs:12.5})}
    ${D.box({x:28,y:246,w:142,h:34,t:'batch',sub:'lote · fila',c:'ghost',s:0,n:0,badge:false,fs:12.5})}

    <!-- 1 · features online -->
    ${D.edge([[184,134],[204,134]],{s:1,n:1})}
    ${D.plate({x:204,y:34,w:230,h:250,label:'FEATURE STORE · ONLINE',s:1,n:1,hot:[1]})}
    ${D.box({x:218,y:62,w:202,h:42,t:'get_online(u17)',sub:'chave-valor · 9 ms',s:1,n:1,fs:13})}
    ${D.edge([[319,104],[319,124]],{s:1,n:1})}
    ${D.vec({x:236,y:128,len:8,cell:18,gap:3,dir:'h',label:'φ(x) · v12 · features u7',ly:20,s:1,n:1,badge:false,vals:[.72,.18,.9,.41,.63,.12,.84,.33]})}
    ${D.box({x:218,y:186,w:202,h:44,t:'z = (x − μ) / σ',sub:'μ, σ gravados no treino',s:1,n:1,badge:false,fs:13})}
    ${D.txt(319,254,'sem dado bruto: só features',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(319,272,'prontas e versionadas',{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 2 · modelo warm -->
    ${D.plate({x:454,y:34,w:250,h:250,label:'MODELO WARM · REGISTRY',s:2,n:2,hot:[2]})}
    ${D.box({x:468,y:62,w:222,h:40,t:'registry.load',sub:'stage = production',s:2,n:2,fs:13})}
    ${D.edge([[579,102],[579,124]],{s:2,n:2})}
    ${rep(0)}${rep(1)}${rep(2)}
    ${D.txt(579,206,'θ v12 em memória (warm)',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(579,228,'boot: '+nf(T_LOAD/1000,1)+' s, uma vez por réplica',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(579,248,'depois: 0 ms de carga por request',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(579,268,REPL+' réplicas atrás do balanceador',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · previsão -->
    ${D.edge([[434,134],[454,134]],{s:3,n:3,flow:false})}
    ${D.edge([[704,134],[724,134]],{s:3,n:3})}
    ${D.plate({x:724,y:34,w:222,h:250,label:'PREVISÃO',s:3,n:3,hot:[3]})}
    ${D.box({x:738,y:62,w:194,h:44,t:D.sb('f','θ')+'(φ(x))',sub:'forward · '+ST[2][1]+' ms',s:3,n:3,fs:14})}
    ${D.edge([[835,106],[835,130]],{s:3,n:3})}
    ${D.bars({x:766,y:136,w:138,h:72,vals:YH,max:.7,gap:8,s:3,n:3})}
    ${D.txt(835,228,'ŷ: 4 intenções',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(835,250,'ŷ = ('+YH.map(v=>nf(v)).join('; ')+')',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · latência -->
    ${D.plate({x:14,y:310,w:560,h:230,label:'LATÊNCIA POR ESTÁGIO · p50',s:4,n:4,hot:[4]})}
    <line x1="150" y1="512" x2="528" y2="512" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${tx(0)}${tx(35)}${tx(70)}${tx(105)}${tx(140)}
    ${wf}
    <line x1="${X(T).toFixed(1)}" y1="338" x2="${X(T).toFixed(1)}" y2="512" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="5 4" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(X(T)+6,336,'T = '+T+' ms',{c:'tmb',a:'end',s:4,n:4,hot:[4]})}

    <!-- 5 · log -->
    ${D.edge([[574,425],[594,425]],{s:5,n:5,flow:false})}
    ${D.plate({x:594,y:310,w:352,h:230,label:'LOG · MONITOR',s:5,n:5,hot:[5]})}
    ${D.box({x:608,y:342,w:324,h:124,c:'soft',t:'',s:5,n:5,badge:false})}
    ${D.txt(624,366,'x       hash 9c4e…',{c:'tm',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(624,388,'ŷ       ('+YH.map(v=>nf(v)).join('; ')+')',{c:'tm',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(624,410,'modelo  v12',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(624,432,'features u7',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(624,454,'latência '+T+' ms',{c:'tm',a:'start',s:5,n:5,hot:[5]})}
    ${D.edge([[658,466],[658,490]],{s:5,n:5})}${D.edge([[770,466],[770,490]],{s:5,n:5})}${D.edge([[882,466],[882,490]],{s:5,n:5})}
    ${D.box({x:608,y:490,w:100,h:40,t:'drift',sub:'entrada/saída',s:5,n:5,badge:false,fs:12.5})}
    ${D.box({x:720,y:490,w:100,h:40,t:'debug',sub:'casos reais',s:5,n:5,badge:false,fs:12.5})}
    ${D.box({x:832,y:490,w:100,h:40,t:'treino',sub:'próximo ciclo',s:5,n:5,badge:false,fs:12.5})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Requisição', d:'online ou em lote', cap:'A inference pipeline recebe request(x) com a chave da entidade, aqui u17. Ela atende em tempo real (REST, meta abaixo de 150 ms) ou em lote, lendo de uma fila e gravando previsões.',
      sym:[['x_t','entrada da requisição'],['\\text{id}','chave no feature store']]},
    {t:'Features online', d:'$\\phi^{(u)}(x_t)$', cap:'Ela não transforma dado bruto: busca no store online as features prontas da versão u7 e reaplica μ e σ do treino. Essa leitura chave-valor leva 9 ms e elimina o training-serving skew.',
      ex:'\\phi^{(u7)}(x_t)=\\text{get\\_online}(\\text{u17}),\\ 9\\ \\text{ms}'},
    {t:'Modelo warm', d:'$\\theta^{(v)}$ no registry', cap:'O modelo v12 é carregado do registry (stage = production) uma vez no boot, 9,4 s, e fica em memória nas réplicas. Cada requisição paga 0 ms de carga; o custo se dilui com o volume.',
      ex:`\\bar L(1000)=${T}+9400/1000=${nf(avg(1000),1)}\\ \\text{ms}`},
    {t:'Previsão', d:'$\\hat y=f_\\theta(\\phi(x))$', cap:'O forward do modelo sobre as features gera ŷ, aqui uma distribuição sobre 4 intenções. É o estágio mais caro do caminho crítico: 118 ms dos 134.',
      ex:'\\hat y=(0{,}61;\\,0{,}24;\\,0{,}10;\\,0{,}05)'},
    {t:'Latência', d:'$T=\\sum_k t_k$', cap:'O tempo de resposta é a soma dos estágios no caminho crítico: parse, features, modelo e pós-processamento somam 134 ms. O log roda em assíncrono (2 ms) e fica fora desse caminho.',
      ex:`${ST.map(s=>s[1]).join('+')}=${T}\\ \\text{ms}`},
    {t:'Log versionado', d:'$(x,\\hat y,v,u,T)$', cap:'Cada previsão é logada com entrada, saída, versão do modelo, versão das features e latência. Isso alimenta a medição de drift, a depuração de casos e os dados do próximo treino, fechando o ciclo FTI.',
      sym:[['v,u','versões do modelo e das features'],['T','latência da requisição']], ms:5200}
  ],
  fm:[
    {n:0, tex:'r_t=\\big(\\text{id},\\ x_t,\\ \\text{ts}\\big)', lbl:'requisição: chave da entidade, entrada e instante'},
    {n:1, tex:'\\phi^{(u)}(x_t)=\\text{get\\_online}(\\text{id}_t)', lbl:'features prontas do store, versão u'},
    {n:2, tex:'\\bar L(n)=T+\\dfrac{T_{\\text{load}}}{n}', lbl:'latência média: o boot se dilui em n requisições'},
    {n:3, tex:'\\hat y_t=f_{\\theta^{(v)}}\\big(\\phi^{(u)}(x_t)\\big)', lbl:'previsão com artefatos versionados'},
    {n:4, tex:'T=\\sum_{k\\in\\text{crítico}}t_k', lbl:'latência = soma dos estágios no caminho crítico'},
    {n:5, tex:'\\text{log}_t=\\big(x_t,\\ \\hat y_t,\\ v,\\ u,\\ T_t\\big)', lbl:'registro que alimenta drift, debug e treino'}
  ],
  charts:[
    {name:'Latência por estágio', prov:'sim', note:'Requisição ilustrativa de 134 ms no caminho crítico: parse 3, features 9, modelo 118 e pós-processamento 4. O log (2 ms) é assíncrono e não conta na resposta ao cliente.',
      fn: gantt({xmax:140, xl:'milissegundos', xt:[0,35,70,105,140], cols:[DL.SER[2], DL.SER[3], DL.SER[0], DL.SER[1]],
        legend:['CPU','store (rede)','GPU','assíncrono'], marks:[{x:T, label:'T = '+T+' ms'}],
        rows:[{label:'parse', segs:[[0,3,0,'']]},
              {label:'features', segs:[[3,12,1,'9']]},
              {label:'modelo', segs:[[12,130,2,'forward · 118 ms']]},
              {label:'pós-proc.', segs:[[130,134,0,'']]},
              {label:'log', segs:[[134,136,3,'']]}]})},
    {name:'Boot × requisições', prov:'calc', note:'Latência média por requisição, L(n) = T + T_load/n, com T = 134 ms e boot de 9,4 s. Recarregar o modelo a cada request custa 9.534 ms; warm, a média cai a 143 ms em 1.000 requisições.',
      fn: api => { const ns = []; for (let n=1; n<=1e4; n*=Math.pow(10,.1)) ns.push(Math.round(n*100)/100);
        const sup = v => { const e = Math.round(Math.log10(v)); return '10'+String(e).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:1, xmax:1e4, ymin:100, ymax:1e4, xlog:true, ylog:true, xl:'requisições n', yl:'ms por requisição', xt:[1,10,100,1000,1e4], xf:v=>v>=10?sup(v):String(v), yt:[100,1000,1e4], yf:v=>v>=1000?sup(v):String(v), tf:v=>api.nf(v,1)+' ms',
          series:[{name:'recarrega a cada request', pts:ns.map(n=>[n, T+T_LOAD]), col:DL.SER[1]},{name:'warm: T + boot/n', pts:ns.map(n=>[n, avg(n)]), col:DL.SER[0]}],
          marks:[{x:1000, label:'n = 1000'}], endLabels:false, legend:true})(api); }}
  ],
  cards:{
    oque:'Camada de serviço que combina o <b>modelo aprovado no registry</b> com <b>features prontas</b> do store online e entrega previsões em tempo real ou em lote, logando cada uma.',
    intuicao:'O garçom do restaurante: não cozinha nem compra ingredientes, só pega o prato pronto da cozinha certa, serve e anota o pedido para a gerência.',
    quando:'Sempre que um modelo precisa responder a usuários ou sistemas: APIs de chat, RAG, ranqueamento, pontuação de crédito em batch noturno.',
    limite:'Depende da frescura do store e da versão do modelo; sem log versionado não há como medir drift nem depurar. Cold start pode quebrar o SLO.',
    custo:'Dominado pelo forward do modelo (118 de 134 ms aqui) e pelas réplicas warm em memória; features online e log são baratos em comparação.'
  },
  refs:[
    {k:'paper', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'read', t:'Hopsworks. From MLOps to ML Systems with Feature/Training/Inference Pipelines.', u:'https://www.hopsworks.ai/post/mlops-to-ml-systems-with-fti-pipelines'},
    {k:'paper', t:'Sculley, D. et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS 28.', u:'https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html'},
    {k:'read', t:'Zinkevich, M. Rules of Machine Learning: Best Practices for ML Engineering (Google).', u:'https://developers.google.com/machine-learning/guides/rules-of-ml'}
  ],
  books:[]
});
})();
