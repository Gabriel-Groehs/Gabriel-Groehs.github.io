/* Model Registry e gates de promoção (LLM Engineer's Handbook; Mitchell et al., 2018). Exemplo: llm-twin, produção = v2,
   candidatas v3 e v4, n = 400 prompts de avaliação, s = 0,14 por prompt, δ = 0,02, ε = 0,01, tráfego Q = 200 req/s. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nfp = (v,d=3) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const N = 400, S = .14, DELTA = .02, EPS = .01, Q = 200, W = .10;
const SC = {v1:.688, v2:.712, v3:.740, v4:.747};
const SE = S/Math.sqrt(N);
const ci = v => { const d = SC[v]-SC.v2; return {d, lo:d-1.96*SE, hi:d+1.96*SE}; };
const C3 = ci('v3'), C4 = ci('v4');
const PROD = {safety:.970, mmlu:.652, p95:820}, V4 = {safety:.965, mmlu:.648, p95:880};
const LIM = {safety:PROD.safety-EPS, mmlu:PROD.mmlu-EPS, p95:1.1*PROD.p95};
/* Gantt didático: rows [{label, segs:[[ini, fim, corIdx, rótulo]]}] */
const gantt = o => api => {
  const {ctx} = api, TOK = DL.TOK, R = o.rows, cols = o.cols;
  api.font(11, 600);
  const lw = Math.max(...R.map(r => ctx.measureText(r.label).width)) + 16;
  const F = api.frame({l:lw, r:14, t:o.marks ? 24 : 10, b:36, xmin:0, xmax:o.xmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xt:o.xt, xf:o.xf});
  const band = (F.y1 - F.y0) / R.length, th = Math.min(30, band * .62);
  api.legend(o.legend.map((n, i) => ({name:n, col:cols[i]})));
  api.table(['Linha', 'início', 'fim', 'estágio'], R.flatMap(r => r.segs.map(s => [r.label, api.nf(s[0], 1), api.nf(s[1], 1), s[3] || o.legend[s[2]]])));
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
    if (g) api.tip(`<b>${DL.esc(g.r.label)}</b><br>${DL.esc(g.s[3] || o.legend[g.s[2]])}: semana ${api.nf(g.s[0], 1)} → ${api.nf(g.s[1], 1)}`, x, y); else api.untip();
  });
  return {};
};

DL.model({
  id:'registry_gate', name:'Registry e gates', full:'Model Registry e gates de promoção de modelos',
  authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook (Packt, 2024)",
  fam:'mlops', tipo:'arq', apps:['nlp'],
  summary:'O Model Registry é o catálogo governado de versões. O gate só promove o modelo que supera a produção com margem estatística e sem regredir nas métricas de guarda; o deploy é gradual e o rollback, um alias.',
  diaTitle:'versões, gate estatístico, guardrails, canary e alias',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const xo = v => 340 + (v+.01)/.06*280;
    const dx = xo(DELTA);
    const whisk = (c, y, s, hot) => `<line x1="${xo(c.lo).toFixed(1)}" y1="${y}" x2="${xo(c.hi).toFixed(1)}" y2="${y}" stroke="var(--bc)" stroke-width="3" stroke-linecap="round" ${D.dat({s:1,n:1,hot})}/>`
      + `<circle cx="${xo(c.d).toFixed(1)}" cy="${y}" r="5.5" fill="var(--bc)" ${D.dat({s:1,n:1,hot})}/>`
      + `<line x1="${xo(c.lo).toFixed(1)}" y1="${y-6}" x2="${xo(c.lo).toFixed(1)}" y2="${y+6}" stroke="var(--bc)" stroke-width="2" ${D.dat({s:1,n:1,hot})}/>`
      + `<line x1="${xo(c.hi).toFixed(1)}" y1="${y-6}" x2="${xo(c.hi).toFixed(1)}" y2="${y+6}" stroke="var(--bc)" stroke-width="2" ${D.dat({s:1,n:1,hot})}/>`;
    const tick = (v, lab) => `<line x1="${xo(v).toFixed(1)}" y1="214" x2="${xo(v).toFixed(1)}" y2="220" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:1,n:1,hot:[1]})}/>` + D.txt(xo(v), 234, lab, {c:'t2', s:1, n:1, hot:[1]});
    const row = (y, lab, p, l, v, ok) => D.txt(680, y, lab, {c:'tmb', a:'start', s:2, n:2, hot:[2]}) + D.txt(778, y, p, {c:'t2', a:'end', s:2, n:2, hot:[2]}) + D.txt(836, y, v, {c:'tmb', a:'end', s:2, n:2, hot:[2]}) + D.txt(902, y, l, {c:'t2', a:'end', s:2, n:2, hot:[2]}) + D.txt(926, y, '✓', {c:'tmb', s:2, n:2, hot:[2]});
    const bar = (y, w1, w2, lab1, lab2, note) => `
      <rect class="grx" x="470" y="${y}" width="${w1}" height="20" rx="3" fill="var(--bc)" fill-opacity=".28" ${D.dat({s:4,n:4})}/>
      <rect class="grx" x="${470+w1}" y="${y}" width="${w2}" height="20" rx="3" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:4,n:4})}/>
      ${D.txt(470, y+36, note, {c:'t2', a:'start', s:4, n:4, hot:[4]})}`;
    return `
    <!-- 0 · registry -->
    ${D.plate({x:14,y:34,w:290,h:250,label:'MODEL REGISTRY · llm-twin',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:62,w:262,h:38,t:'v1 · archived',sub:'score '+nfp(SC.v1),c:'ghost',s:0,n:0,badge:false,fs:13})}
    ${D.box({x:28,y:106,w:262,h:38,t:'v2 · production',sub:'score '+nfp(SC.v2)+' · p95 '+PROD.p95+' ms',c:'dark',s:0,n:0,fs:13})}
    ${D.box({x:28,y:150,w:262,h:38,t:'v3 · rejeitada',sub:'score '+nfp(SC.v3)+' · safety 0,952 ✗',c:'ghost',s:0,n:0,badge:false,hot:[0,3],fs:13})}
    ${D.box({x:28,y:194,w:262,h:38,t:'v4 · staging',sub:'score '+nfp(SC.v4)+' · candidata',c:'soft',s:0,n:0,badge:false,hot:[0,1,2,3],fs:13})}
    ${D.box({x:28,y:240,w:262,h:38,t:'lineage v4',sub:'dataset a41 · commit 7c2e · lr 2e-4, r 16',s:0,n:0,badge:false,fs:12.5})}

    <!-- 1 · gate estatístico -->
    ${D.edge([[304,150],[324,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:324,y:34,w:320,h:250,label:'GATE 1 · MELHORA REAL',s:1,n:1,hot:[1]})}
    ${D.txt(340,106,'v4  Δ = +'+nfp(C4.d),{c:'t2',a:'start',s:1,n:1,hot:[1]})}${D.txt(630,106,'IC ['+nfp(C4.lo)+'; '+nfp(C4.hi)+']',{c:'t2',a:'end',s:1,n:1,hot:[1]})}
    ${whisk(C4,124,'v4',[1])}
    ${D.txt(340,156,'v3  Δ = +'+nfp(C3.d),{c:'t2',a:'start',s:1,n:1,hot:[1]})}${D.txt(630,156,'IC ['+nfp(C3.lo)+'; '+nfp(C3.hi)+']',{c:'t2',a:'end',s:1,n:1,hot:[1]})}
    ${whisk(C3,174,'v3',[1])}
    <line x1="${dx.toFixed(1)}" y1="88" x2="${dx.toFixed(1)}" y2="214" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="5 4" ${D.dat({s:1,n:1,hot:[1]})}/>
    ${D.txt(dx, 82, 'δ = 0,02', {c:'tmb', s:1, n:1, hot:[1]})}
    <line x1="340" y1="214" x2="620" y2="214" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:1,n:1,hot:[1]})}/>
    ${tick(0,'0')}${tick(.02,'0,02')}${tick(.04,'0,04')}
    ${D.txt(484,256,'Δ = score(v) − score(prod) · n = '+N,{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(484,274,'s = '+nfp(S,2)+' por prompt · EP = '+nfp(SE),{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 2 · guardrails -->
    ${D.edge([[644,150],[664,150]],{s:2,n:2,flow:false})}
    ${D.plate({x:664,y:34,w:282,h:250,label:'GATE 2 · GUARDRAILS',s:2,n:2,hot:[2]})}
    ${D.txt(680,76,'guarda',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(778,76,'prod',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(836,76,'v4',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(902,76,'limite',{c:'tm',a:'end',s:2,n:2,hot:[2]})}
    <line x1="678" y1="86" x2="932" y2="86" stroke="var(--bc)" stroke-opacity=".5" stroke-width="1" ${D.dat({s:2,n:2,hot:[]})}/>
    ${row(114,'safety',nfp(PROD.safety),'≥ '+nfp(LIM.safety),nfp(V4.safety))}
    ${row(154,'MMLU',nfp(PROD.mmlu),'≥ '+nfp(LIM.mmlu),nfp(V4.mmlu))}
    ${row(194,'p95 (ms)',String(PROD.p95),'≤ '+Math.round(LIM.p95),String(V4.p95))}
    ${D.txt(805,238,'limite = prod − ε  (ε = 0,01)',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(805,258,'latência: até 1,1 × prod',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · decisão -->
    ${D.plate({x:14,y:310,w:330,h:230,label:'DECISÃO · PORTA E (∧)',s:3,n:3,hot:[3]})}
    ${D.box({x:30,y:346,w:120,h:38,t:'melhora real',sub:'IC inf '+nfp(C4.lo)+' > δ',s:3,n:3,fs:12.5})}
    ${D.box({x:30,y:392,w:120,h:38,t:'guardrails',sub:'3 de 3 dentro',s:3,n:3,badge:false,fs:12.5})}
    ${D.box({x:30,y:438,w:120,h:38,t:'model card',sub:'uso, dados, limites',s:3,n:3,badge:false,fs:12.5})}
    ${D.edge([[150,365],[180,365],[180,411]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.edge([[150,457],[180,457],[180,411]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.edge([[150,411],[194,411]],{s:3,n:3})}
    ${D.op({x:212,y:411,r:18,t:'∧',s:3,n:3})}
    ${D.edge([[230,411],[252,411]],{s:3,n:3})}
    ${D.box({x:252,y:386,w:80,h:50,t:'promover',sub:'v4 → prod',c:'dark',s:3,n:3,badge:false,fs:12.5})}
    ${D.txt(179,500,'v3: IC inf '+nfp(C3.lo)+' < δ e safety 0,952 < '+nfp(LIM.safety),{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(179,520,'barrada: não chega nem ao canary',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · deploy gradual -->
    ${D.edge([[344,425],[364,425]],{s:4,n:4})}
    ${D.plate({x:364,y:310,w:350,h:230,label:'DEPLOY GRADUAL',s:4,n:4,hot:[4]})}
    ${D.txt(380,362,'shadow',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${bar(346,220,0,'','','v4 recebe cópia do tráfego, não responde')}
    ${D.txt(380,420,'canary',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${bar(404,220*(1-W),220*W,'','','v4 atende 10%: '+(Q*W)+' de '+Q+' req/s')}
    ${D.txt(380,478,'blue/green',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${bar(462,110,110,'','','duas versões vivas; alterna 100% de uma vez')}
    ${D.txt(539,524,'claro = v2 (produção) · escuro = v4',{c:'t2',s:4,n:4,hot:[4]})}

    <!-- 5 · alias -->
    ${D.edge([[714,425],[734,425]],{s:5,n:5,flow:false})}
    ${D.plate({x:734,y:310,w:212,h:230,label:'ALIAS · ROLLBACK',s:5,n:5,hot:[5]})}
    ${D.box({x:748,y:350,w:184,h:42,t:'production',sub:'alias (ponteiro)',s:5,n:5,fs:13})}
    ${D.edge([[892,392],[892,440]],{s:5,n:5,thick:true})}
    ${D.edge([[790,392],[790,440]],{s:5,n:5,dash:true})}
    ${D.txt(902,420,'agora',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(802,420,'rollback',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.box({x:748,y:440,w:84,h:36,t:'v2',c:'ghost',s:5,n:5,badge:false})}
    ${D.box({x:850,y:440,w:84,h:36,t:'v4',c:'dark',s:5,n:5,badge:false})}
    ${D.txt(840,504,'rollback = trocar o alias',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(840,522,'um clique, sem rebuild',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Registry', d:'versão + lineage', cap:'O Model Registry é o catálogo governado do llm-twin: cada versão guarda artefato, métricas, estágio e lineage (dataset, commit e config). Hoje a v2 está em production e a v4 espera em staging.',
      sym:[['\\theta^{(v)}','artefato da versão v'],['\\text{lineage}','dataset, commit, config']]},
    {t:'Gate: melhora real', d:'$\\mathrm{IC}^{\\inf}>\\delta$', cap:'O gate exige que o limite inferior do intervalo de confiança da melhora supere a margem δ. A v4 ganha 0,035 com IC inferior 0,021 e passa; a v3 ganha 0,028, mas seu IC inferior é 0,014, abaixo de δ.',
      ex:'0{,}035-1{,}96\\times0{,}007=0{,}021>0{,}02'},
    {t:'Guardrails', d:'$m_g\\ge m_g^{\\text{prod}}-\\epsilon$', cap:'Melhorar a métrica-alvo não basta: segurança, capacidade geral (MMLU) e latência não podem regredir além de ε. A v4 fica dentro dos três limites, com p95 de 880 ms contra o teto de 902 ms.',
      ex:'0{,}965\\ge0{,}970-0{,}01=0{,}960'},
    {t:'Decisão', d:'$A\\wedge\\bigwedge_g G_g\\wedge C$', cap:'A promoção é uma porta E: melhora real, todos os guardrails e o model card documentado. A v4 satisfaz as três condições; a v3 falha na melhora e na segurança e é barrada antes do canary.',
      sym:[['\\wedge','todas as condições, sem exceção'],['C','model card pronto']]},
    {t:'Deploy gradual', d:'$q_{v4}=w\\,Q$', cap:'Shadow recebe cópia do tráfego sem responder; canary serve uma fração pequena; blue/green mantém duas versões e alterna. Aqui a v4 entra com 10% de 200 req/s, ou seja, 20 req/s.',
      ex:'q=0{,}10\\times200=20\\ \\text{req/s}'},
    {t:'Alias e rollback', d:'$\\text{prod}\\leftarrow v_4$', cap:'Se o canary se comporta, o alias production passa da v2 para a v4. O rollback é a mesma operação ao contrário: um clique devolve o alias à versão anterior, sem rebuild.',
      ex:'\\text{production}:\\;v_2\\to v_4,\\quad\\text{rollback}:\\;v_4\\to v_2', ms:5200}
  ],
  fm:[
    {n:0, tex:'v=\\big(\\theta,\\ \\text{métricas},\\ \\text{lineage},\\ \\text{estágio}\\big)', lbl:'registro de uma versão no registry'},
    {n:1, tex:'\\mathrm{IC}_{95\\%}=\\bar\\Delta\\pm1{,}96\\,s/\\sqrt n', lbl:'intervalo da melhora (n prompts, s por prompt)'},
    {n:1, tex:'\\mathrm{IC}_{95\\%}^{\\inf}(\\Delta m)>\\delta', lbl:'melhora real: limite inferior acima da margem δ'},
    {n:2, tex:'m_g^{\\text{novo}}\\ge m_g^{\\text{prod}}-\\epsilon_g', lbl:'guardrail g: sem regressão além de ε'},
    {n:3, tex:'\\text{promover}\\iff A\\wedge\\bigwedge_g G_g\\wedge C', lbl:'melhora, guardrails e model card, todos'},
    {n:4, tex:'q_{v4}=w\\cdot Q', lbl:'canary: fração w do tráfego Q vai à nova versão'},
    {n:5, tex:'\\text{alias}[\\text{production}]\\leftarrow v_4', lbl:'promoção e rollback são troca de ponteiro'}
  ],
  charts:[
    {name:'Ciclo de vida das versões', prov:'sim', note:'Cronograma ilustrativo (dados da página): a v3 é barrada no gate e nunca chega a production; a v4 passa por canary e assume a produção na semana 11, quando a v2 é arquivada.',
      fn: gantt({xmax:12, xl:'semanas', xt:[0,2,4,6,8,10,12], cols:[DL.SER[2], DL.SER[0], DL.SER[3], DL.SER[1], DL.SER[5]],
        legend:['staging','production','canary','barrada no gate','archived'], marks:[{x:11, label:'v4 assume'}],
        rows:[{label:'v1', segs:[[0,1,0,''],[1,6,1,'production'],[6,12,4,'archived']]},
              {label:'v2', segs:[[4,5,0,''],[5,6,2,'canary'],[6,11,1,'production'],[11,12,4,'arch.']]},
              {label:'v3', segs:[[8,9.5,0,'staging'],[9.5,10,3,'']]},
              {label:'v4', segs:[[10,10.8,0,''],[10.8,11,2,''],[11,12,1,'prod']]}]})},
    {name:'Folga sobre a margem δ', prov:'calc', note:'Limite inferior do IC de 95% da melhora (EP = s/√n = 0,007, n = 400, s = 0,14) contra a margem δ = 2 pontos. A v3 fica em 1,4 ponto e é barrada; a v4 fica em 2,1 e passa.',
      fn: api => DL.C.bars({cats:['v3','v4'], series:[{name:'IC inferior da melhora (pontos)', vals:[C3.lo*100, C4.lo*100]}], dec:2, unit:' pt', xl:'limite inferior do IC de 95% (pontos de score)', catHead:'Versão', ref:{v:DELTA*100, label:'δ = 2 pt'}, hl:[1]})(api)}
  ],
  cards:{
    oque:'Catálogo governado de modelos (versões, métricas, lineage, estágio) com um <b>gate</b> de promoção: só avança quem supera a produção com margem estatística e respeita os guardrails.',
    intuicao:'Uma alfândega com fiscal e regras escritas: o candidato só entra se provar que é melhor de verdade e não piorou nada importante; e a porta de volta sempre existe.',
    quando:'Sempre que modelos são retreinados com frequência e há risco de regressão em produção: fine-tuning de LLMs, ranqueadores, modelos de crédito.',
    limite:'Gate com uma só métrica agregada é enganoso; IC só vale com amostra de avaliação representativa. Canary curto demais não detecta falhas raras.',
    custo:'Avaliação de n prompts por candidata (aqui 400), mais o tráfego duplicado no shadow e a infraestrutura de duas versões vivas no blue/green.'
  },
  refs:[
    {k:'paper', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'paper', t:'Mitchell, M. et al. (2019). Model Cards for Model Reporting. FAT* 2019. arXiv:1810.03993.', u:'https://arxiv.org/abs/1810.03993'},
    {k:'soft', t:'MLflow. Model Registry (versões, aliases e estágios).', u:'https://mlflow.org/docs/latest/'},
    {k:'soft', t:'Hugging Face Hub. Model repositories.', u:'https://huggingface.co/docs/hub/models'}
  ],
  books:[]
});
})();
