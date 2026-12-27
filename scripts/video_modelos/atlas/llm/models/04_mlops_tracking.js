/* Experiment tracking (Comet ML no LLM Engineer's Handbook). Exemplo: três runs de SFT do llm-twin variando a taxa de
   aprendizado; curvas de val loss da página (illustrative); loss de treino sintética com ruído para mostrar a EMA. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=3) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const RUNS = [
  {lr:'1e-4', f:t=>1.1+1.2*Math.exp(-t/600)},
  {lr:'2e-4', f:t=>1.02+1.25*Math.exp(-t/380)+.00005*Math.max(0,t-1200)},
  {lr:'5e-4', f:t=>1.15+1.1*Math.exp(-t/200)+.00022*Math.max(0,t-500)}
];
const STEPS = Array.from({length:41},(_,i)=>i*50);               /* avaliação a cada 50 passos */
RUNS.forEach(r => {
  r.vals = STEPS.map(r.f);
  let k = 0; r.vals.forEach((v,i)=>{ if (v < r.vals[k]) k = i; });
  r.best = r.vals[k]; r.tbest = STEPS[k];
});
const BEST = RUNS.reduce((a,b)=>b.best<a.best?b:a);
const ALPHA = .25;
/* loss de treino sintética (ruído determinístico) e sua EMA */
const raw = STEPS.map(t => 1.0+1.3*Math.exp(-t/450) + .11*Math.sin(t*.037) + .07*Math.sin(t*.113+1));
const ema = a => { const o = []; raw.forEach((v,i)=>o.push(i? a*v+(1-a)*o[i-1] : v)); return o; };
const EMA = ema(ALPHA);
const KI = 12;                                                      /* passo do exemplo trabalhado: t = 600 */

DL.model({
  id:'tracking', name:'Experiment tracking', full:'Runs, métricas, artefatos e comparação (Comet ML)',
  authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook (Packt, 2024)",
  fam:'mlops', tipo:'arq', apps:['nlp'],
  summary:'Cada treino é um run com parâmetros, dataset, commit, curvas e artefatos. O tracker deixa os runs pesquisáveis e comparáveis, e responde com certeza qual configuração gerou o modelo em produção.',
  diaTitle:'um run, suas métricas, a comparação e o checkpoint escolhido',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* curva de treino (caixa y 70..226, x 318..604) */
    const cx = i => 318 + i/40*286, cy = v => 226 - (v-1.0)/1.5*156;
    let dots = '';
    raw.forEach((v,i) => { dots += `<circle cx="${cx(i).toFixed(1)}" cy="${cy(v).toFixed(1)}" r="2.8" fill="var(--bc)" fill-opacity=".62" ${D.dat({s:1,n:1})}/>`; });
    const pathE = 'M'+EMA.map((v,i)=>cx(i).toFixed(1)+' '+cy(v).toFixed(1)).join(' L');
    /* comparação de runs (caixa x 56..560, y 344..496) */
    const bx = t => 56 + t/2000*504, by = v => 496 - (v-.95)/1.45*152;
    const path = r => 'M'+STEPS.map((t,i)=>bx(t).toFixed(1)+' '+by(r.vals[i]).toFixed(1)).join(' L');
    const lab = [462, 490, 444];                                    /* y dos rótulos finais: 1e-4, 2e-4, 5e-4 */
    let cmp = '';
    RUNS.forEach((r,i) => {
      const best = r === BEST;
      cmp += D.curve(path(r), {s:3, n:3, c: best ? '' : 'thin', op: best ? 1 : .6});
      cmp += `<circle cx="${bx(r.tbest).toFixed(1)}" cy="${by(r.best).toFixed(1)}" r="${best?6:4.4}" fill="${best?'var(--bc)':'none'}" stroke="var(--bc)" stroke-width="2" ${D.dat({s:3,n:3,hot:best?[3,4,5]:[3]})}/>`;
      cmp += D.txt(566, lab[i], 'lr '+r.lr, {c:best?'tmb':'tm', a:'start', s:3, n:3, hot:[3]});
    });
    const tk = (t) => D.txt(bx(t), 514, String(t), {c:'t2', s:3, n:3, hot:[3]});
    const vt = (v) => D.txt(50, by(v)+4, nf(v,1), {c:'t2', a:'end', s:3, n:3, hot:[3]}) + `<line x1="56" y1="${by(v).toFixed(1)}" x2="560" y2="${by(v).toFixed(1)}" stroke="var(--bc)" stroke-opacity=".18" stroke-width="1" ${D.dat({s:3,n:3,hot:[]})}/>`;
    /* barras do sweep */
    const sw = RUNS.map((r,i) => {
      const y = 352 + i*48, w = (r.best-1.0)/.3*130, best = r === BEST;
      return D.txt(670, y+15, 'lr '+r.lr, {c:best?'tmb':'tm', a:'start', s:5, n:5, hot:[5]})
        + `<rect class="grx" x="728" y="${y}" width="${w.toFixed(1)}" height="22" rx="3" fill="var(--bc)" fill-opacity="${best?.92:.3}" ${D.dat({s:5,n:5,hot:[5]})}/>`
        + D.txt(728+w+6, y+15, nf(r.best)+' · t = '+r.tbest, {c:best?'tmb':'tm', a:'start', s:5, n:5, hot:[5]});
    }).join('');
    return `
    <!-- 0 · run -->
    ${D.plate({x:14,y:34,w:250,h:250,label:'RUN · sft-lr2e-4',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:62,w:222,h:38,t:'lr = 2e-4',sub:'taxa de aprendizado',s:0,n:0,fs:13})}
    ${D.box({x:28,y:106,w:222,h:38,t:'r = 16',sub:'posto do LoRA',s:0,n:0,badge:false,fs:13})}
    ${D.box({x:28,y:150,w:222,h:38,t:'dataset',sub:'ds_hash 7a41c9',s:0,n:0,badge:false,fs:13})}
    ${D.box({x:28,y:194,w:222,h:38,t:'commit',sub:'git_sha 3fe9c1d',s:0,n:0,badge:false,fs:13})}
    ${D.tokens({x:26,y:244,words:['sft','sweep-lr','llm-twin'],w:72,h:26,gap:6,s:0,n:0})}

    <!-- 1 · métricas -->
    ${D.edge([[264,150],[284,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:284,y:34,w:340,h:250,label:'MÉTRICAS · train/loss',s:1,n:1,hot:[1]})}
    <line x1="318" y1="226" x2="604" y2="226" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:1,n:1,hot:[1]})}/>
    <line x1="318" y1="70" x2="318" y2="226" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:1,n:1,hot:[1]})}/>
    ${D.txt(312,74,'2,5',{c:'t2',a:'end',s:1,n:1,hot:[1]})}${D.txt(312,152,'1,8',{c:'t2',a:'end',s:1,n:1,hot:[1]})}${D.txt(312,230,'1,0',{c:'t2',a:'end',s:1,n:1,hot:[1]})}
    ${D.txt(318,244,'0',{c:'t2',s:1,n:1,hot:[1]})}${D.txt(461,244,'1000',{c:'t2',s:1,n:1,hot:[1]})}${D.txt(604,244,'2000 passos',{c:'t2',a:'end',s:1,n:1,hot:[1]})}
    ${dots}
    ${D.curve(pathE,{s:2,n:2})}
    ${D.txt(604,92,'pontos: loss bruta',{c:'t2',a:'end',s:1,n:1,hot:[1]})}
    ${D.txt(604,110,'linha: EMA, α = '+nf(ALPHA,2),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${D.txt(454,268,'exp.log_metric("train/loss", loss, step)',{c:'tm',s:1,n:1,hot:[1]})}

    <!-- 4 · artefatos -->
    ${D.edge([[624,150],[644,150]],{s:4,n:4,flow:false})}
    ${D.plate({x:644,y:34,w:302,h:250,label:'ARTEFATOS DO RUN',s:4,n:4,hot:[4]})}
    ${D.tensor({x:672,y:78,w:70,h:44,d:16,label:'checkpoint-best',dims:'θ · passo '+BEST.tbest,ly:16,s:4,n:4})}
    ${D.box({x:786,y:62,w:144,h:40,t:'amostras',sub:'prompt → resposta',s:4,n:4,badge:false,fs:13})}
    ${D.box({x:786,y:110,w:144,h:40,t:'GPU · memória',sub:'curva por passo',s:4,n:4,badge:false,fs:13})}
    ${D.edge([[711,166],[711,196]],{s:4,n:4})}
    ${D.box({x:658,y:196,w:274,h:62,t:'Model Registry',sub:'v4 · lineage: run + dataset + commit',s:4,n:4,badge:false,fs:13.5})}
    ${D.txt(795,274,'exp.log_model("llm-twin-sft", …)',{c:'tm',s:4,n:4,hot:[4]})}

    <!-- 3 · comparação de runs -->
    ${D.plate({x:14,y:310,w:620,h:230,label:'COMPARAÇÃO DE RUNS · val loss',s:3,n:3,hot:[3]})}
    <line x1="56" y1="496" x2="560" y2="496" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:3,n:3,hot:[3]})}/>
    ${vt(1.0)}${vt(1.5)}${vt(2.0)}
    ${tk(0)}${tk(500)}${tk(1000)}${tk(1500)}${tk(2000)}
    ${cmp}
    ${D.txt(600,342,'val loss a cada 50 passos · ○ = mínimo do run',{c:'t2',a:'end',s:3,n:3,hot:[3]})}

    <!-- 5 · sweep -->
    ${D.edge([[634,425],[654,425]],{s:5,n:5,flow:false})}
    ${D.plate({x:654,y:310,w:292,h:230,label:'SWEEP · SELEÇÃO',s:5,n:5,hot:[5]})}
    ${D.txt(800,340,'mínimo da val loss por run',{c:'tm',s:5,n:5,hot:[5]})}
    ${sw}
    ${D.txt(800,500,'melhor: lr '+BEST.lr+' no passo '+BEST.tbest,{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(800,520,'3 runs → 1 modelo promovido',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Run', d:'params + dataset + commit', cap:'Cada treino é um run, registrado no Comet ML com hiperparâmetros (lr 2e-4, r 16), o hash do dataset e o commit do código. Tags como sweep-lr tornam o run encontrável meses depois.',
      sym:[['\\lambda','hiperparâmetros do run'],['\\text{hash}(\\mathcal{D})','impressão digital do dataset']]},
    {t:'Métricas no tempo', d:'$(t,\\ell_t)$ por passo', cap:'A cada passo o laço de treino chama log_metric e o tracker acumula a série da loss. Cada ponto é ruidoso, porque cada lote tem exemplos diferentes.',
      ex:`${raw.length}\\ \\text{pontos},\\ \\ell_{${STEPS[KI]}}=${nf(raw[KI],2)}`},
    {t:'Suavização EMA', d:'$\\tilde\\ell_t=\\alpha\\ell_t+(1-\\alpha)\\tilde\\ell_{t-1}$', cap:'A média móvel exponencial (EMA) filtra o ruído e revela a tendência da curva. Quanto menor o α, mais suave a linha, mas maior o atraso em relação aos pontos.',
      ex:`${nf(ALPHA,2)}\\times${nf(raw[KI],2)}+${nf(1-ALPHA,2)}\\times${nf(EMA[KI-1],2)}=${nf(EMA[KI],2)}`},
    {t:'Comparar runs', d:'$m^\\star=\\min_t\\ell^{\\text{val}}_t$', cap:'Com os runs lado a lado, a pergunta vira objetiva. Com lr 1e-4 a loss ainda cai no fim; com 5e-4 ela passa o mínimo no passo 650 e sobe (overfitting); com 2e-4 o mínimo é 1,059.',
      ex:`m^\\star_{2e\\text{-}4}=${nf(RUNS[1].best)}\\ \\text{em}\\ t=${RUNS[1].tbest}`},
    {t:'Artefatos', d:'checkpoint no passo $t^\\star$', cap:'O tracker guarda o checkpoint do melhor passo, amostras de geração e a curva de uso de GPU. O checkpoint segue para o Model Registry com o lineage completo: run, dataset e commit.',
      sym:[['t^\\star','passo do menor val loss'],['\\theta_{t^\\star}','pesos desse passo']]},
    {t:'Sweep e seleção', d:'$\\lambda^\\star=\\arg\\min m^\\star(\\lambda)$', cap:'Numa busca de hiperparâmetros, o tracker agrega o mínimo de cada run e aponta o melhor: lr 2e-4. Registrar o número de runs por modelo promovido mostra o custo real da busca.',
      ex:`\\min(${RUNS.map(r=>nf(r.best)).join(';\\,')})=${nf(BEST.best)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{run}=\\big(\\lambda,\\ \\mathrm{hash}(\\mathcal{D}),\\ \\text{commit}\\big)', lbl:'o que identifica um treino de forma única'},
    {n:1, tex:'\\big\\{(t,\\ \\ell_t)\\big\\}_{t=1}^{T}', lbl:'série da loss registrada a cada passo'},
    {n:2, tex:'\\tilde{\\ell}_t=\\alpha\\,\\ell_t+(1-\\alpha)\\,\\tilde{\\ell}_{t-1}', lbl:'EMA: suaviza a curva (α pequeno, mais suave)'},
    {n:3, tex:'t^{\\star}=\\arg\\min_t\\ \\ell^{\\text{val}}_t,\\quad m^{\\star}=\\ell^{\\text{val}}_{t^{\\star}}', lbl:'melhor passo e menor val loss do run'},
    {n:4, tex:'\\text{checkpoint}=\\theta_{t^{\\star}}\\ \\to\\ \\text{registry}', lbl:'o melhor passo vira o artefato registrado'},
    {n:5, tex:'\\lambda^{\\star}=\\arg\\min_{\\lambda}\\ m^{\\star}(\\lambda)', lbl:'sweep: a configuração com o menor mínimo'}
  ],
  charts:[
    {name:'Comparação de runs', prov:'sim', note:'Curvas ilustrativas de val loss (dados da página) para três taxas de aprendizado. O mínimo de cada run, marcado no gráfico, é o que o tracker compara: 1,143 (1e-4), 1,059 (2e-4) e 1,226 (5e-4).',
      fn: api => DL.C.lines({xmin:0, xmax:2000, ymin:.9, ymax:2.4, xl:'passo', yl:'val loss', xt:[0,500,1000,1500,2000], yt:[1,1.5,2], yf:v=>nf(v,1), tf:v=>api.nf(v,3)+'',
        series:RUNS.map((r,i)=>({name:'lr '+r.lr, pts:STEPS.map((t,k)=>[t, r.vals[k]]), col:DL.SER[i===1?0:(i===0?2:1)]})), endLabels:true,
        marks:[{x:BEST.tbest, label:'t* = '+BEST.tbest}]})(api)},
    {name:'EMA × α', prov:'sim', note:'Loss de treino sintética com ruído (didática) suavizada pela EMA da fórmula. Com α = 0,1 a linha é bem lisa, mas atrasa a queda; com α = 0,5 acompanha os pontos e quase não filtra.',
      fn: api => DL.C.lines({xmin:0, xmax:2000, ymin:.9, ymax:2.5, xl:'passo', yl:'train loss', xt:[0,500,1000,1500,2000], yt:[1,1.5,2,2.5], yf:v=>nf(v,1), tf:v=>api.nf(v,3),
        series:[{name:'bruta', pts:STEPS.map((t,i)=>[t,raw[i]]), col:'#8a96a3', w:1.4},
                ...[.1,.25,.5].map((a,i)=>({name:'EMA α = '+String(a).replace('.',','), pts:STEPS.map((t,k)=>[t,ema(a)[k]]), col:DL.SER[i]}))], endLabels:false, legend:true})(api)}
  ],
  cards:{
    oque:'Registro estruturado de cada treino (params, código, dados, métricas e artefatos) que torna os <b>runs pesquisáveis e comparáveis</b>, em ferramentas como Comet ML e MLflow.',
    intuicao:'O caderno de laboratório do treino: cada experimento anota o que foi feito e o que saiu, para que ninguém precise lembrar de cabeça qual receita deu certo.',
    quando:'Sempre que mais de um treino acontece: sweeps de hiperparâmetros, ablações, comparação de baselines e qualquer modelo que precise de auditoria.',
    limite:'Só vale se o log for disciplinado: sem hash do dataset e commit, o run não é reprodutível. Suavizar demais com EMA esconde picos e instabilidades.',
    custo:'Baixo por run (métricas e metadados são leves; checkpoints e amostras pesam mais). O custo real é medido em runs por modelo promovido e horas de GPU.'
  },
  refs:[
    {k:'paper', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Comet ML. Documentation (experiment tracking).', u:'https://www.comet.com/docs/v2/'},
    {k:'soft', t:'MLflow. Tracking.', u:'https://mlflow.org/docs/latest/'},
    {k:'paper', t:'Sculley, D. et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS 28.', u:'https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html'}
  ],
  books:[]
});
})();
