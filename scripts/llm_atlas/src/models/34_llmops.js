/* MLOps & LLMOps — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 11 (CI/CD/CT e monitoramento do LLM Twin).
   Fórmulas: defeitos que escapam de uma cadeia de verificações independentes, Π(1−c_i); gate de promoção por limite inferior do
   intervalo normal de uma proporção; custo por chamada (n_in·p_in + n_out·p_out); Population Stability Index (Siddiqi, 2006)
   = KL(p‖q) + KL(q‖p) (divergência J de Kullback–Leibler, 1951); ruído sem drift E[PSI] ≈ (B−1)(1/n + 1/m).
   Todos os números do exemplo são ILUSTRATIVOS e saem das constantes abaixo; o drift é simulado com rng semeado
   (feature = ln do tamanho do prompt, referência N(6; 0,5²), média deslocada a partir da semana 14). */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
/* ---------- CI: defeitos que escapam ---------- */
const CI = [['estática', .35], ['unitários', .45], ['integração', .30], ['staging', .20]], D0 = 100;
const REM = [D0]; CI.forEach(([, c]) => REM.push(REM[REM.length - 1] * (1 - c)));
const ESC = REM[REM.length - 1] / D0;
/* ---------- gate de promoção ---------- */
const PB = .71, PN = .74, NJ = 200, DELTA = .05, Z = 1.96;
const SE = Math.sqrt(PN * (1 - PN) / NJ), LOW = PN - Z * SE, THR = PB - DELTA;
/* ---------- traces e custo ---------- */
const PIN = 3, POUT = 15, LAT_SLO = 4;
const TR = [['t-0412', 1840, 312, 2.1], ['t-0413', 2260, 468, 3.4], ['t-0414', 1105, 201, 1.2], ['t-0415', 6120, 1544, 9.8]];
const cost = (i, o) => (i * PIN + o * POUT) / 1e6;
/* ---------- drift simulado ---------- */
const R = U.rng(34), G = () => U.gauss(R), MU = 6, SD = .5, NREF = 5000, NW = 600, WEEKS = 30, W0 = 13, STEP = .06;
const refS = Array.from({length: NREF}, () => MU + SD * G()).sort((a, b) => a - b);
const EDGE = Array.from({length: 9}, (_, i) => refS[Math.floor((i + 1) * NREF / 10)]);
const binOf = v => { let k = 0; while (k < 9 && v >= EDGE[k]) k++; return k; };
const props = xs => { const c = new Array(10).fill(0); xs.forEach(v => c[binOf(v)]++); return c.map(v => Math.max(v / xs.length, 1e-4)); };
const Q = props(refS);
const klf = (p, q) => p.reduce((a, v, i) => a + v * Math.log(v / q[i]), 0);
const psi = (p, q) => p.reduce((a, v, i) => a + (v - q[i]) * Math.log(v / q[i]), 0);
const WK = [];
for (let w = 1; w <= WEEKS; w++){ const d = w <= W0 ? 0 : STEP * (w - W0), xs = Array.from({length: NW}, () => MU + SD * (G() + d)), p = props(xs);
  WK.push({w, d, p, psi: psi(p, Q), kl: klf(p, Q)}); }
const WARN = .1, CRIT = .2;
let AL = WK.find((r, i) => i > 0 && r.psi >= CRIT && WK[i - 1].psi >= CRIT); AL = AL || WK[WEEKS - 1];
const STABLE = WK.slice(0, W0), stMax = Math.max(...STABLE.map(r => r.psi)), stMean = STABLE.reduce((a, r) => a + r.psi, 0) / W0;
const noise = 9 * (1 / NW + 1 / NREF);
const wkWarn = (WK.find(r => r.psi >= WARN && r.w > W0) || AL).w;
const NNEW = 3200, N0 = 5000, AGE = 12, TAU = 30;
/* ---------- PSI analítico (decis da N(0,1)) ---------- */
const PHI = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x / 2); return .5 * (1 + Math.sign(x) * y); };
const DEC = [-1.2816, -.8416, -.5244, -.2533, 0, .2533, .5244, .8416, 1.2816];
const psiTh = (m, s) => { const cdf = DEC.map(e => PHI((e - m) / s)), p = [cdf[0]]; for (let i = 1; i < 9; i++) p.push(cdf[i] - cdf[i - 1]); p.push(1 - cdf[8]);
  return p.reduce((a, v) => a + (v - .1) * Math.log(Math.max(v, 1e-6) / .1), 0); };
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'llmops', name:'MLOps & LLMOps', full:'CI/CD, treino contínuo (CT), registry e monitoramento de prompts com detecção de drift e alertas',
  year:2024, authors:'Paul Iusztin & Maxime Labonne (cap. 11); PSI de Siddiqi (2006)', venue:"LLM Engineer's Handbook, Packt",
  tipo:'livro', apps:['serving','gov'],
  summary:`LLMOps é a esteira que leva uma mudança do Git à produção e a mantém saudável: CI barra defeitos baratos cedo (de ${nf(D0,0)} defeitos, só ${nf(REM[4],0)} escapam), um gate de registry promove só o que melhora a avaliação, e o monitoramento compara a produção com a referência. No exemplo, o drift cruza PSI ${nf(CRIT,1)} na semana ${AL.w} (PSI = ${nf(AL.psi,3)}) e dispara o treino contínuo.`,
  diaTitle:'branch → PR → CI (estática, testes) → CD (staging, canário) → registry com gate → traces → drift (PSI) → alerta → CT → registry',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const pl = (n,x,y,w,h,label)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]})+Bd(x,y,n);
    const sb = D.sb;
    let g = '';
    /* 1 · Git e PR */
    g += pl(0,18,22,296,168,'GIT E PULL REQUEST');
    g += D.box({x:32,y:46,w:122,h:38,t:'feature/rerank',sub:'3 commits',s:0,n:0,badge:false,fs:11,fs2:9.5});
    g += D.box({x:178,y:46,w:122,h:38,t:'Pull Request',sub:'alvo: staging',s:0,n:0,badge:false,fs:11.5,fs2:9.5,c:'ghost'});
    g += D.edge([[154,65],[178,65]],{s:0,n:0,flow:false});
    g += T(32,108,'on: pull_request  (branches: [staging])',0,{size:10});
    g += T(32,124,'jobs: ci → cd  (cd needs: ci)',0,{size:10});
    g += T(32,148,'pipeline como código, revisado como o código',0,{c:'t2',size:10});
    g += T(32,164,'merge só com todos os checks verdes',0,{c:'t2',size:10});
    /* 2 · CI */
    g += pl(1,332,22,296,168,'CI: ESTÁTICA E TESTES');
    g += T(346,46,`defeitos restantes (c = taxa de captura)`,1,{c:'tmb',size:10.5});
    ['entrada',...CI.map(c=>c[0])].forEach((nm,i)=>{ const y = 56 + i*19, v = REM[i], k = 1.05;
      g += T(346,y+10,nm,1,{size:10}) + rc(432,y,v*k,12,1,i?'var(--bc)':'#8a96a3',i?.85:.7) + T(432+v*k+6,y+10,nf(v,0),1,{size:10,c:'tmb'});
      if (i) g += T(620,y+10,'c = '+nf(CI[i-1][1],2),1,{a:'end',size:9.5,c:'t2'}); });
    g += T(346,174,'escape = Π(1 − c'+sb('','i')+') = '+nf(ESC,3)+'  →  '+nf(REM[4],0)+' de '+nf(D0,0),1,{c:'tmb',size:10.5});
    /* 3 · CD */
    g += pl(2,646,22,296,168,'CD: BUILD, DEPLOY, CANÁRIO');
    ['build','imagem','staging','prod'].forEach((nm,i)=>{ g += D.box({x:660+i*70,y:42,w:62,h:30,t:nm,s:2,n:2,badge:false,fs:10.5,c:i===3?'dark':(i===2?'ghost':'')}); if (i) g += D.edge([[660+i*70-8,57],[660+i*70,57]],{s:2,n:2,flow:false,r:0}); });
    g += T(660,92,'artefato: twin-api:1.8.0+a1b2c3d',2,{size:10});
    g += T(660,110,'canário: fatia do tráfego real',2,{c:'tmb',size:10});
    [[5,'10 min'],[25,'30 min'],[100,'estável']].forEach(([p,t],i)=>{ const y = 118 + i*14; g += T(660,y+9,p+'% · '+t,2,{size:9.5}) + rc(750,y,p*1.5,9,2,'var(--bc)',.85); });
    g += T(660,172,'rollback se erro do canário &gt; 2 × linha de base',2,{c:'t2',size:9.5});
    g += D.edge([[314,106],[332,106]],{s:1,n:1,flow:false}) + D.edge([[628,106],[646,106]],{s:2,n:2,flow:false});
    /* 4 · registry e gate */
    g += pl(3,18,210,296,168,'REGISTRY E GATE');
    g += D.box({x:32,y:230,w:268,h:32,t:'v6 · prompt p6 + índice i4 + modelo m3',sub:`win rate ${nf(PB,2)} · em produção`,s:3,n:3,badge:false,fs:10.5,fs2:9.5,c:'ghost'});
    g += D.box({x:32,y:268,w:268,h:32,t:'v7 · prompt p7 + índice i4 + modelo m3',sub:`win rate ${nf(PN,2)} (n = ${nf(NJ,0)}) · candidata`,s:3,n:3,badge:false,fs:10.5,fs2:9.5,c:'gold'});
    g += T(32,322,`L = ${nf(PN,2)} − 1,96·√(${nf(PN,2)}·${nf(1-PN,2)}/${nf(NJ,0)}) = ${nf(LOW,3)}`,3,{size:10,c:'tmb'});
    g += T(32,338,`limiar = ${nf(PB,2)} − δ (${nf(DELTA,2)}) = ${nf(THR,3)}`,3,{size:10});
    g += T(32,356,LOW>=THR?`${nf(LOW,3)} ≥ ${nf(THR,3)}  →  promove a v7`:`${nf(LOW,3)} &lt; ${nf(THR,3)}  →  bloqueia`,3,{size:10.5,c:'tmb'});
    g += T(32,371,'registry guarda hash, métricas e linhagem',3,{size:9.5,c:'t2'});
    g += D.edge([[314,294],[332,294]],{s:4,n:4,flow:false});
    /* 5 · prompt monitoring */
    g += pl(4,332,210,296,168,'PROMPT MONITORING');
    g += T(346,238,'trace',4,{size:9.5,c:'tmb'}) + T(436,238,'tok in',4,{a:'end',size:9.5,c:'tmb'}) + T(486,238,'out',4,{a:'end',size:9.5,c:'tmb'}) + T(548,238,'ms',4,{a:'end',size:9.5,c:'tmb'}) + T(616,238,'US$',4,{a:'end',size:9.5,c:'tmb'});
    g += ln(344,244,616,244,4);
    TR.forEach(([id,i,o,s],k)=>{ const y = 262 + k*18, slow = s > LAT_SLO, f = slow ? '#c2416b' : undefined;
      g += T(346,y,id,4,{size:10}) + T(436,y,nf(i,0),4,{a:'end',size:10}) + T(486,y,nf(o,0),4,{a:'end',size:10}) + T(548,y,nf(s*1000,0),4,{a:'end',size:10,fill:f}) + T(616,y,nf(cost(i,o),4),4,{a:'end',size:10}); });
    g += T(346,346,`custo = (n_in·${nf(PIN,0)} + n_out·${nf(POUT,0)}) / 10^6  US$`,4,{c:'tmb',size:10});
    g += T(346,362,`vermelho: acima do SLO de ${nf(LAT_SLO,0)} s (p95)`,4,{c:'t2',size:9.5});
    g += D.edge([[628,294],[646,294]],{s:5,n:5,flow:false});
    /* 6 · drift */
    g += pl(5,646,210,296,168,'DRIFT: PSI');
    const hx = 662, hy = 340, hw = 26, hk = 270, hb = hw - 2;
    g += T(660,236,`ln do tamanho do prompt, semana ${AL.w}`,5,{c:'t2',size:9.5});
    for (let i = 0; i < 10; i++){ const x = hx + i*hw;
      g += rc(x,hy-Q[i]*hk,hb/2-1,Q[i]*hk,5,'#c7ced6',.9) + rc(x+hb/2,hy-AL.p[i]*hk,hb/2-1,AL.p[i]*hk,5,'var(--bc)',.85);
      g += T(x+hb/2,hy+12,'D'+(i+1),5,{a:'middle',size:9,c:'t2'}); }
    g += ln(hx-2,hy,hx+10*hw,hy,5);
    g += rc(662,246,9,9,5,'#c7ced6',.9) + T(676,254,'referência (decis)',5,{size:9.5,c:'t2'}) + rc(790,246,9,9,5,'var(--bc)',.85) + T(804,254,'janela atual',5,{size:9.5,c:'t2'});
    g += T(660,366,`PSI = ${nf(AL.psi,3)}  ·  KL(atual‖ref) = ${nf(AL.kl,3)}`,5,{c:'tmb',size:10.5});
    /* 7 · alertas */
    g += pl(6,18,398,456,168,'ALERTAS');
    g += T(34,430,'regra',6,{c:'tmb',size:9.5}) + T(244,430,'ação',6,{c:'tmb',size:9.5});
    g += ln(32,436,460,436,6);
    [[`PSI ≥ ${nf(WARN,2)} · 2 janelas`,'aviso no canal de plantão','#e0891f'],[`PSI ≥ ${nf(CRIT,2)} · 2 janelas`,'incidente + dispara o CT','#c2416b'],['win rate do juiz &lt; 0,65','rollback do prompt (registry)','#c2416b'],[`p95 de latência &gt; ${nf(LAT_SLO,0)} s`,'fallback de modelo / escala','#e0891f']].forEach(([a,b,c],i)=>{ const y = 456 + i*21;
      g += rc(34,y-9,8,8,6,c,.9) + T(48,y,a,6,{size:10}) + T(244,y,b,6,{size:10}); });
    g += T(34,548,`semanas 1–${W0}: PSI máx. ${nf(stMax,3)} · 1º alarme crítico: semana ${AL.w}`,6,{c:'t2',size:10});
    g += D.edge([[474,482],[492,482]],{s:7,n:7,flow:false});
    /* 8 · CT */
    g += pl(7,492,398,450,168,'CT: TREINO CONTÍNUO');
    [[`drift · PSI = ${nf(AL.psi,3)} ≥ ${nf(CRIT,2)}`,AL.psi>=CRIT],[`volume · ${nf(NNEW,0)} novos docs &lt; ${nf(N0,0)}`,NNEW>=N0],[`idade · ${nf(AGE,0)} d &lt; ${nf(TAU,0)} d`,AGE>=TAU]].forEach(([t,on],i)=>{ const y = 428 + i*18;
      g += T(508,y,t,7,{size:10.5}) + T(930,y,on?'dispara':'não',7,{a:'end',size:10.5,c:on?'tmb':'t2'}); });
    ['dados','features','treino','avaliação','registry'].forEach((nm,i)=>{ const x = 508 + i*86; g += D.box({x,y:488,w:76,h:34,t:nm,s:7,n:7,badge:false,fs:10.5,c:i===4?'dark':'ghost'}); if (i) g += D.edge([[x-10,505],[x,505]],{s:7,n:7,flow:false,r:0}); });
    g += T(508,546,'o ciclo fecha no registry, onde o gate decide',7,{c:'t2',size:9.5});
    return g;
  },
  steps:[
    {t:'Git e Pull Request', d:'$\\text{PR}\\to\\text{CI}$', cap:`A mudança nasce numa <b>feature branch</b> e só entra por <b>Pull Request</b> para staging. Abrir o PR é o gatilho operacional: o workflow (<b>GitHub Actions</b> no livro) roda sem ação manual, e o pipeline é versionado no repositório, revisado como código. O merge exige todos os checks verdes.`,
      sym:[['\\text{check}_j','verificação automática j do pipeline'],['\\text{merge}','permitido só com todos os checks aprovados']]},
    {t:'CI: análise estática e testes', d:`$D_k=D_0\\prod(1-c_i)$`, cap:`A <b>integração contínua</b> empilha verificações do mais barato ao mais caro: lint, formatação e <b>gitleaks</b> (segredos expostos), depois testes unitários e de integração. Com taxas de captura c = ${CI.map(c=>nf(c[1],2)).join('; ')} (ilustrativas e independentes), de ${nf(D0,0)} defeitos restam ${REM.slice(1).map(v=>nf(v,0)).join(', ')}: escapam ${nf(ESC*100,0)}%.`,
      sym:[['c_i','fração dos defeitos que a etapa i detecta'],['D_k','defeitos remanescentes após k etapas']], ex:`D_4=100\\cdot0{,}65\\cdot0{,}55\\cdot0{,}70\\cdot0{,}80=${tx(REM[4],1)}`},
    {t:'CD: build, staging e canário', d:'$\\hat e>\\kappa\\,e_0\\Rightarrow\\text{rollback}$', cap:`A <b>entrega contínua</b> empacota um artefato imutável (imagem com tag e hash), publica em staging e promove a produção em etapas, com <b>canário</b>: 5%, 25% e 100% do tráfego. Se a taxa de erro do canário passar de κ = 2 vezes a da linha de base, o rollback é automático.`,
      sym:[['\\hat e','taxa de erro observada no canário'],['\\kappa','tolerância relativa à linha de base']]},
    {t:'Registry e gate de promoção', d:'$L\\ge p_{base}-\\delta$', cap:`O <b>registry</b> versiona o conjunto (prompt, índice, modelo) com métricas e linhagem. A candidata v7 tem win rate de ${nf(PN,2)} contra ${nf(PB,2)} em ${nf(NJ,0)} casos de avaliação, avaliada por um <b>LLM-as-judge</b>. O gate usa o limite inferior L = ${nf(LOW,3)} do intervalo de 95% e o compara a ${nf(THR,3)}: ${LOW>=THR?'promove':'bloqueia'}.`,
      sym:[['L','limite inferior do IC normal de 95%'],['\\delta','queda tolerada em relação à linha de base']], ex:`L=${tx(PN,2)}-1{,}96\\sqrt{\\tfrac{${tx(PN,2)}\\cdot${tx(1-PN,2)}}{${nf(NJ,0)}}}=${tx(LOW,3)}`},
    {t:'Prompt monitoring', d:'$C=\\tfrac{n_{in}p_{in}+n_{out}p_{out}}{10^6}$', cap:`Como a lógica do LLM e do RAG não é determinística, cada chamada vira um <b>trace</b>: prompt, resposta, tokens, latência e custo (no livro, o <b>Opik</b>; o padrão aberto é o OpenTelemetry). Com US$ ${nf(PIN,0)} e ${nf(POUT,0)} por milhão de tokens de entrada e saída, o trace t-0415 custa US$ ${nf(cost(TR[3][1],TR[3][2]),4)} e viola o SLO de ${nf(LAT_SLO,0)} s.`,
      sym:[['n_{in},n_{out}','tokens de entrada e de saída'],['p_{in},p_{out}','preço por milhão de tokens']], ex:`C=\\tfrac{${tx(TR[0][1],0)}\\cdot3+${tx(TR[0][2],0)}\\cdot15}{10^6}=${tx(cost(TR[0][1],TR[0][2]),4)}`},
    {t:'Drift: PSI e KL', d:'$\\mathrm{PSI}=\\sum(p_i-q_i)\\ln\\tfrac{p_i}{q_i}$', cap:`Para detectar <b>drift</b> compara-se a distribuição de uma feature (aqui, o logaritmo do tamanho do prompt) numa janela de ${nf(NW,0)} requisições com a referência, em 10 faixas definidas pelos decis da referência (q<sub>i</sub> ≈ 0,10). O PSI é a soma KL(p‖q) + KL(q‖p). Na semana ${AL.w}: PSI = ${nf(AL.psi,3)}. Sem drift, o ruído amostral esperado é ≈ ${nf(noise,3)} (simulado: média ${nf(stMean,3)} nas semanas 1–${W0}).`,
      sym:[['p_i','proporção da janela atual na faixa i'],['q_i','proporção da referência na faixa i'],['B','número de faixas (aqui 10)']], ex:`\\mathrm{PSI}=${tx(AL.psi,3)}\\ \\ (\\mathrm{KL}(p\\|q)=${tx(AL.kl,3)})`, ms:5600},
    {t:'Alertas', d:'$\\min_{j<k}\\mathrm{PSI}_{t-j}\\ge\\theta$', cap:`Monitorar só vale se termina em ação. O alerta exige o PSI acima do limiar θ por <b>k = 2 janelas seguidas</b>, o que filtra picos isolados: nas semanas 1–${W0} o máximo foi ${nf(stMax,3)}, sem alarme. O aviso (θ = ${nf(WARN,1)}) chega na semana ${wkWarn}; o crítico (θ = ${nf(CRIT,1)}), na ${AL.w}, abrindo incidente e disparando o CT.`,
      sym:[['\\theta','limiar do PSI (0,1 aviso; 0,2 crítico)'],['k','janelas consecutivas exigidas']], ex:`\\mathrm{PSI}_{${AL.w-1}},\\mathrm{PSI}_{${AL.w}}\\ge${tx(CRIT,1)}\\Rightarrow\\text{crítico}`},
    {t:'CT: treino contínuo', d:'$\\text{treinar}\\iff g_1\\lor g_2\\lor g_3$', cap:`O <b>Continuous Training</b> aciona os pipelines de dados, features, treino e avaliação quando um gatilho dispara: drift (PSI ≥ ${nf(CRIT,1)}), volume de documentos novos (≥ ${nf(N0,0)}) ou idade do modelo (≥ ${nf(TAU,0)} dias). Aqui só o drift dispara; o resultado volta ao registry e passa pelo mesmo gate do passo 4.`,
      sym:[['N_0','volume mínimo de dados novos'],['\\tau','idade máxima do modelo, em dias']], ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{merge}\\iff\\bigwedge_{j}\\ \\text{check}_j=\\text{verde}', lbl:'um PR só entra com todos os checks aprovados'},
    {n:1, tex:'D_k=D_0\\prod_{i=1}^{k}(1-c_i),\\qquad P(\\text{escapar})=\\prod_i(1-c_i)', lbl:'defeitos que sobrevivem à cadeia de CI (etapas independentes)'},
    {n:2, tex:'\\text{rollback}\\iff \\hat e_{\\text{canário}}>\\kappa\\,e_{\\text{base}}', lbl:'critério automático do canário'},
    {n:3, tex:'\\text{promover}\\iff \\hat p-z_{0{,}975}\\sqrt{\\hat p(1-\\hat p)/n}\\ \\ge\\ p_{base}-\\delta', lbl:'gate do registry por limite inferior do IC', hot:[3]},
    {n:4, tex:'C=\\dfrac{n_{in}\\,p_{in}+n_{out}\\,p_{out}}{10^{6}}', lbl:'custo de uma chamada, registrado no trace'},
    {n:5, tex:'\\mathrm{PSI}=\\sum_{i=1}^{B}(p_i-q_i)\\ln\\dfrac{p_i}{q_i}=D_{KL}(p\\|q)+D_{KL}(q\\|p)', lbl:'Population Stability Index (divergência J)', hot:[5]},
    {n:5, tex:'\\mathbb{E}[\\mathrm{PSI}\\mid\\text{sem drift}]\\approx(B-1)\\Big(\\dfrac1n+\\dfrac1m\\Big)', lbl:'ruído amostral: n janela, m referência'},
    {n:6, tex:'\\text{alerta}_t\\iff \\min_{0\\le j<k}\\mathrm{PSI}_{t-j}\\ge\\theta', lbl:'persistência por k janelas'},
    {n:7, tex:'\\text{treinar}\\iff \\mathrm{PSI}\\ge0{,}2\\ \\lor\\ N_{novos}\\ge N_0\\ \\lor\\ \\text{idade}\\ge\\tau', lbl:'gatilhos do CT'}
  ],
  charts:[
    {name:'PSI semanal (simulado)', prov:'sim', note:`<b>Simulação</b> com rng semeado: referência de ${nf(NREF,0)} observações (ln do tamanho do prompt) e janelas semanais de ${nf(NW,0)}; a média da feature sobe ${nf(STEP,2)} desvio-padrão por semana a partir da semana ${W0+1}. Nas semanas estáveis o PSI fica em ${nf(stMean,3)} em média (máx. ${nf(stMax,3)}), perto do ruído teórico ${nf(noise,3)}. O aviso (0,1) cruza na semana ${wkWarn} e o alarme crítico, com 2 janelas seguidas, na semana ${AL.w} (PSI = ${nf(AL.psi,3)}).`,
      fn: api => { const xs = WK.map(r => r.w);
        return DL.C.lines({series:[
          {name:'PSI semanal', pts:WK.map(r => [r.w, r.psi]), col:DL.SER[0], w:2.4},
          {name:'aviso (0,10)', pts:[[1,WARN],[WEEKS,WARN]], col:DL.SER[1], w:1.5, dash:[5,4]},
          {name:'crítico (0,20)', pts:[[1,CRIT],[WEEKS,CRIT]], col:DL.SER[4], w:1.5, dash:[5,4]}],
          xmin:1, xmax:WEEKS, ymin:0, ymax:Math.max(.5, Math.ceil(Math.max(...WK.map(r=>r.psi))*10)/10), xt:[1,5,10,15,20,25,30], xl:'semana', yl:'PSI', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,3),
          marks:[{x:W0+.5, label:'drift começa'},{x:AL.w, label:'alarme crítico'}]})(api); }},
    {name:'PSI × tamanho do drift', prov:'calc', note:`<b>Cálculo exato</b> (sem amostragem): referência N(0, 1) dividida nos 9 decis ±1,2816; ±0,8416; ±0,5244; ±0,2533 e 0 (q<sub>i</sub> = 0,10), e janela atual N(δ, 1) (deslocamento de média) ou N(0, s²) (mudança de escala, s = 1 + δ). PSI = 0,1 ocorre com δ ≈ ${nf((()=>{ let d = 0; while (psiTh(d,1) < .1) d += .005; return d; })(),2)} σ e PSI = 0,2 com δ ≈ ${nf((()=>{ let d = 0; while (psiTh(d,1) < .2) d += .005; return d; })(),2)} σ. A regra 0,1/0,2 é convenção de mercado (scorecards), não um teste estatístico.`,
      fn: api => { const ds = Array.from({length:61},(_,i)=>i*.02);
        return DL.C.lines({series:[
          {name:'deslocamento da média (δ em σ)', pts:ds.map(d => [d, psiTh(d,1)]), col:DL.SER[0], w:2.4},
          {name:'mudança de escala (s = 1 + δ)', pts:ds.map(d => [d, psiTh(0,1+d)]), col:DL.SER[2], w:2.4},
          {name:'aviso (0,10)', pts:[[0,WARN],[1.2,WARN]], col:DL.SER[1], w:1.4, dash:[5,4]},
          {name:'crítico (0,20)', pts:[[0,CRIT],[1.2,CRIT]], col:DL.SER[4], w:1.4, dash:[5,4]}],
          xmin:0, xmax:1.2, ymin:0, ymax:.8, xt:[0,.2,.4,.6,.8,1,1.2], xl:'tamanho da mudança δ', yl:'PSI', xf:v=>nf(v,1), yf:v=>nf(v,1), tf:v=>nf(v,3)})(api); }},
    {name:'Defeitos × etapa de CI', prov:'calc', note:`<b>Cálculo exato</b> do produto Π(1 − c<sub>i</sub>) com ${nf(D0,0)} defeitos iniciais e taxas de captura ilustrativas (${CI.map(c=>c[0]+' '+nf(c[1],2)).join(', ')}). Restam ${REM.slice(1).map(v=>nf(v,1)).join(', ')}: ${nf(ESC*100,0)}% escapam para produção. É um modelo de independência; na prática as etapas são correlacionadas e a captura real é menor que o produto sugere.`,
      fn: api => DL.C.bars({cats:['no PR',...CI.map(c=>'após '+c[0])], series:[{name:'defeitos remanescentes', vals:REM, col:DL.SER[0]}], dec:1, max:D0*1.12, xl:'defeitos remanescentes', catHead:'Etapa'})(api)}
  ],
  cards:{
    oque:'A engenharia que leva um sistema de LLM do Git à produção e o mantém saudável: CI/CD para código, pipelines e prompts; treino contínuo (CT) disparado por gatilhos; registry versionado com gate de promoção; e monitoramento de traces, custo e drift com alertas.',
    intuicao:'Cada camada é um filtro com custo crescente: a verificação barata roda primeiro e a cara por último. Em produção, o filtro passa a ser estatístico: se a entrada de hoje não parece a de referência, as métricas de ontem deixam de valer.',
    quando:'Assim que o sistema tem mais de um componente (dados, features, treino, serviço) ou mais de uma pessoa mexendo nele. Para um protótipo, CI simples e logging de traces já pagam o investimento.',
    limite:'PSI e KL enxergam uma feature por vez e dependem da escolha das faixas; não dizem se o drift prejudica a qualidade. Gates por win rate herdam o viés do juiz, e CT sem gate pode treinar sobre dados ruins.',
    custo:'Esforço de infraestrutura (runners, registry, armazenamento de traces) e custo recorrente de avaliação: cada candidata roda o conjunto de avaliação e o juiz. Traces com prompts completos exigem política de retenção e de dados pessoais.'
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 11: MLOps and LLMOps. Packt.", u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'},
    {k:'paper', t:'Rabanser, S.; Günnemann, S.; Lipton, Z. (2019). Failing Loudly: An Empirical Study of Methods for Detecting Dataset Shift. NeurIPS 2019. arXiv:1810.11953.', u:'https://arxiv.org/abs/1810.11953'},
    {k:'paper', t:'Kullback, S.; Leibler, R. A. (1951). On Information and Sufficiency. Annals of Mathematical Statistics, 22(1), 79–86.', u:'https://doi.org/10.1214/aoms/1177729694'},
    {k:'read', t:'Siddiqi, N. (2006). Credit Risk Scorecards: Developing and Implementing Intelligent Credit Scoring. Wiley (origem do PSI e dos limiares 0,1 e 0,2).', u:'https://www.wiley.com/en-us/Credit+Risk+Scorecards-p-9780471754510'},
    {k:'soft', t:'Google Cloud. MLOps: Continuous delivery and automation pipelines in machine learning.', u:'https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning'},
    {k:'soft', t:'OpenTelemetry — documentação de traces.', u:'https://opentelemetry.io/docs/concepts/signals/traces/'}
  ],
  books:[['llmhb','Cap. 11 — MLOps and LLMOps'],['dmls','Distribution shift, monitoramento e deploy'],['imlops','Ciclo de vida e governança de MLOps'],['obs','Traces e alertas para sistemas em produção']],
  flow:'llmops'
});
})();
