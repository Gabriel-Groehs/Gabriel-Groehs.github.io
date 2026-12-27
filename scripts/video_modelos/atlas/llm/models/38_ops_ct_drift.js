/* Continuous Training e drift — LLM Engineer's Handbook (Iusztin & Labonne, 2024); Gama et al. (2014); Google Cloud, MLOps níveis 0 a 2.
   Exemplo ilustrativo: uma feature (tamanho do prompt) em 5 bins, referência p × atual q; PSI = Σ (q − p) ln(q/p) = KL(P‖Q) + KL(Q‖P).
   Gatilhos: PSI > 0,25 · m̄7d < m_ref − δ (m_ref = 0,90; δ = 0,03) · |D_novo| > N0 (5 000). Pipeline: 9,2k + 3,2k = 12,4k exemplos.
   Ciclo simulado de 60 dias: q(t) = 0,70 + 0,20·e^(−t/30) após cada deploy; o gatilho avalia todo dia (q < 0,83) e o CT leva 2 dias. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fmtInt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const P = [.10,.25,.30,.25,.10], Qc = [.04,.14,.24,.30,.28];
const BINS = ['&lt;50','50–100','100–200','200–400','&gt;400'];
const CON = P.map((p,i) => (Qc[i]-p)*Math.log(Qc[i]/p));
const PSI = CON.reduce((a,b)=>a+b,0);
const KLPQ = P.reduce((a,p,i)=>a+p*Math.log(p/Qc[i]),0), KLQP = P.reduce((a,p,i)=>a+Qc[i]*Math.log(Qc[i]/p),0);
const MREF = .90, DELTA = .03, M7 = .84, LIM = MREF-DELTA, N0 = 5000, NNEW = 3200, NOLD = 9200, NTOT = NOLD+NNEW;
const QPROD = .84, QCAND = .91, QTH = .83, Q0 = .70, QA = .20, TAU = 30, LAG = 2, ND = 60;
const Qf = t => Q0 + QA*Math.exp(-t/TAU);
const SIM = (()=>{ let since = 0, pend = -1; const dep = [], qc = [], qn = [];
  for (let d=0; d<=ND; d++){ const q = Qf(since); qc.push([d,q]); qn.push([d,Qf(d)]);
    if (pend<0 && q<QTH) pend = d+LAG;
    if (d===pend){ dep.push(d); since = 0; pend = -1; } else since++; }
  return {dep, qc, qn, mc:qc.reduce((a,p)=>a+p[1],0)/qc.length, mn:qn.reduce((a,p)=>a+p[1],0)/qn.length}; })();

DL.model({
  id:'ct_drift', name:'Continuous Training', full:'Drift (PSI, KL), regra de disparo e o ciclo de melhoria até o gate', year:2014,
  authors:'Gama, Žliobaitė, Bifet, Pechenizkiy & Bouchachia (drift); Iusztin & Labonne (CT em LLMOps)', venue:'ACM Computing Surveys 2014; LLM Engineer\'s Handbook (2024)',
  fam:'ops', tipo:'arq', apps:['nlp','gen'],
  summary:'Dado novo, drift ou queda de qualidade disparam o treino sozinhos. O pipeline de CT retreina, avalia e só promove a versão nova se ela passar no gate: nunca direto para produção.',
  diaTitle:'drift por bins, PSI e KL, regra de disparo, pipeline de CT, gate e ciclo de 60 dias',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · histogramas ref × atual */
    let hist = '';
    const base = 168, H = 300;
    P.forEach((p,i) => {
      const x0 = 50 + i*76, hp = p*H, hq = Qc[i]*H;
      hist += `<rect class="gr" x="${x0+8}" y="${(base-hp).toFixed(1)}" width="26" height="${hp.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".28" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      hist += `<rect class="gr" x="${x0+38}" y="${(base-hq).toFixed(1)}" width="26" height="${hq.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      hist += D.txt(x0+21, base-hp-5, String(Math.round(p*100)), {c:'tm', s:0, n:0, hot:[0], size:10.5});
      hist += D.txt(x0+51, base-hq-5, String(Math.round(Qc[i]*100)), {c:'tmb', s:0, n:0, hot:[0], size:10.5});
      hist += D.txt(x0+36, 184, BINS[i], {c:'tm', s:0, n:0, hot:[0], size:10.5});
      hist += D.txt(x0+36, 234, (CON[i]>=0?'+':'')+nf(CON[i],3), {c:'tmb', s:1, n:1, hot:[1], size:11});
    });
    /* B · regra de disparo */
    const cond = (y,t,sub,ok,s) => D.box({x:486,y,w:250,h:50,c:ok?'dark':'ghost',t,sub,fs:13.5,s:2,n:2,badge:s}) + D.txt(728,y+30,ok?'1':'0',{c:ok?'tmb':'tm',a:'end',s:2,n:2,hot:[2],size:13});
    /* D · curva do ciclo */
    const x0 = 656, x1 = 924, y0 = 340, y1 = 430, xd = d => x0+d/ND*(x1-x0), yq = q => y1-(q-.78)/.14*(y1-y0);
    const path = pts => pts.map((p,i)=>(i?'L':'M')+xd(p[0]).toFixed(1)+' '+yq(p[1]).toFixed(1)).join(' ');
    /* serrilhado: quebra a linha no deploy (queda vertical para 0,90) */
    let dc = ''; SIM.qc.forEach((p,i)=>{ const prev = SIM.qc[i-1]; dc += (i===0?'M':(SIM.dep.includes(p[0]) ? 'L':'L'))+xd(p[0]).toFixed(1)+' '+yq(p[1]).toFixed(1)+' '; });
    return `
    <!-- A · drift -->
    ${D.plate({x:16,y:30,w:440,h:250,label:'DRIFT · REFERÊNCIA × ATUAL',s:0,n:0,hot:[0,1]})}
    <rect class="grx" x="244" y="46" width="12" height="10" rx="2" fill="var(--bc)" fill-opacity=".28" ${D.dat({s:0,n:0,hot:[0]})}/>${D.txt(260,55,'referência',{c:'tm',a:'start',s:0,n:0,hot:[0],size:11})}
    <rect class="grx" x="336" y="46" width="12" height="10" rx="2" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:0,n:0,hot:[0]})}/>${D.txt(352,55,'atual (7 dias)',{c:'tm',a:'start',s:0,n:0,hot:[0],size:11})}
    ${hist}
    ${D.edge([[44,168],[440,168]],{s:0,n:0,noarrow:true,flow:false})}
    ${D.txt(236,196,'tamanho do prompt (tokens) · % de cada bin',{c:'tm',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(34,218,'contribuição ao PSI: (q − p) · ln(q/p)',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(34,254,'KL(P‖Q) = '+nf(KLPQ,3)+'  +  KL(Q‖P) = '+nf(KLQP,3),{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(34,272,'PSI = '+nf(PSI,3)+'  →  drift alto (limiar 0,25)',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:13})}

    <!-- B · gatilhos -->
    ${D.plate({x:470,y:30,w:474,h:250,label:'REGRA DE DISPARO · OU',s:2,n:2,hot:[2]})}
    ${cond(56,'PSI &gt; 0,25','PSI = '+nf(PSI,2)+' (feature de entrada)',PSI>.25)}
    ${cond(116,'m̄₇d &lt; m_ref − δ',nf(M7,2)+' &lt; '+nf(MREF,2)+' − '+nf(DELTA,2)+' = '+nf(LIM,2),M7<LIM,false)}
    ${cond(176,'|D_novo| &gt; N₀',fmtInt(NNEW)+' &lt; '+fmtInt(N0)+' docs novos',NNEW>N0,false)}
    ${E([[736,81],[772,81],[772,138],[790,138]],{s:2,n:2})}
    ${E([[736,141],[790,141]],{s:2,n:2,flow:false,noarrow:true})}
    ${E([[736,201],[772,201],[772,144],[790,144]],{s:2,n:2,dash:true,flow:false,noarrow:true})}
    ${D.op({x:808,y:141,r:18,t:'∨',fs:20,s:2,n:2,badge:false})}
    ${E([[826,141],[848,141]],{s:2,n:2})}
    ${D.box({x:850,y:112,w:84,h:58,t:'CT',sub:'dispara',c:'dark',fs:15,s:2,n:2,badge:false})}
    ${D.txt(702,262,'qualquer condição verdadeira dispara o retreino',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- C · pipeline de CT -->
    ${D.plate({x:16,y:300,w:600,h:244,label:'PIPELINE DE CT · ZENML',s:3,n:3,hot:[3,4]})}
    ${D.box({x:30,y:326,w:98,h:54,t:'features',sub:'ETL + chunks',fs:13.5,s:3,n:3})}
    ${E([[128,353],[148,353]],{s:3,n:3})}
    ${D.box({x:148,y:326,w:98,h:54,t:'dataset',sub:fmtInt(NTOT)+' pares',fs:13.5,s:3,n:3,badge:false})}
    ${E([[246,353],[266,353]],{s:3,n:3})}
    ${D.box({x:266,y:326,w:98,h:54,t:'treino',sub:'LoRA r = 16',fs:13.5,s:3,n:3,badge:false})}
    ${E([[364,353],[384,353]],{s:3,n:3})}
    ${D.box({x:384,y:326,w:98,h:54,t:'avaliação',sub:'juiz · 400 casos',fs:13.5,s:4,n:4})}
    ${E([[482,353],[502,353]],{s:4,n:4})}
    ${D.box({x:502,y:326,w:98,h:54,t:'gate',sub:'m ≥ '+nf(MREF,2),c:'dark',fs:13.5,s:4,n:4,badge:false})}
    ${D.txt(122,400,fmtInt(NOLD)+' antigos + '+fmtInt(NNEW)+' novos',{c:'t2',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(122,414,'= '+fmtInt(NTOT)+' exemplos',{c:'t2',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(30,442,'faithfulness em 400 casos',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(100,466,'produção',{c:'t2',a:'end',s:4,n:4,hot:[4]})}
    ${D.txt(100,494,'candidato',{c:'t2',a:'end',s:4,n:4,hot:[4]})}
    <rect class="grx" x="106" y="452" width="${(QPROD*180).toFixed(1)}" height="20" rx="3" fill="var(--bc)" fill-opacity=".4" ${D.dat({s:4,n:4,hot:[4]})}/>
    <rect class="grx" x="106" y="480" width="${(QCAND*180).toFixed(1)}" height="20" rx="3" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(284,467,nf(QPROD,2),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:12})}
    ${D.txt(284,495,nf(QCAND,2),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:12})}
    ${E([[106+MREF*180,446],[106+MREF*180,506]],{s:4,n:4,dash:true,flow:false,noarrow:true})}
    ${D.txt(106+MREF*180-4,520,'m_ref = '+nf(MREF,2),{c:'t2',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(330,442,'model registry',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.box({x:330,y:454,w:82,h:44,t:'v6',sub:'arquivada',c:'ghost',fs:13.5,s:4,n:4,badge:false})}
    ${D.box({x:420,y:454,w:82,h:44,t:'v7',sub:'produção',c:'soft',fs:13.5,s:4,n:4,badge:false})}
    ${D.box({x:510,y:454,w:82,h:44,t:'v8',sub:'candidata',c:'dark',fs:13.5,s:4,n:4,badge:false})}
    ${E([[551,380],[551,454]],{s:4,n:4,label:'passou',lx:578,ly:424})}
    ${D.txt(461,520,'v8 → canário → produção, nunca direto',{c:'t2',s:4,n:4,hot:[4],size:11})}

    <!-- D · ciclo -->
    ${D.plate({x:628,y:300,w:316,h:244,label:'CICLO DE MELHORIA · 60 DIAS',s:5,n:5,hot:[5]})}
    ${D.txt(640,322,'qualidade online',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.curve(path(SIM.qn),{c:'dash',s:5,n:5,op:.45})}
    ${D.curve(dc.trim(),{s:5,n:5})}
    ${D.edge([[x0,yq(QTH)],[x1,yq(QTH)]],{s:5,n:5,dash:true,flow:false,noarrow:true})}
    ${D.txt(x1-4,yq(QTH)+14,'limiar '+nf(QTH,2),{c:'tm',a:'end',s:5,n:5,hot:[5],size:10.5})}
    ${SIM.dep.map((d,i)=>D.txt(xd(d),446,'CT#'+(i+1),{c:'tm',s:5,n:5,hot:[5],size:10.5})).join('')}
    ${D.txt(x0,446,'dia 0',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10.5})}${D.txt(x1,446,'60',{c:'tm',a:'end',s:5,n:5,hot:[5],size:10.5})}
    ${D.tokens({x:640,y:462,words:['observar','diagnosticar','mudar'],w:92,h:24,gap:8,s:5,n:5})}
    ${D.tokens({x:640,y:494,words:['avaliar','promover'],w:92,h:24,gap:8,s:5,n:5})}
    ${D.txt(848,510,'e repete',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(786,536,'média '+nf(SIM.mc,2)+' com CT · '+nf(SIM.mn,2)+' sem (tracejado)',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Referência × atual', d:'p (treino) × q (hoje)', cap:'Para cada feature de entrada, compara-se a distribuição de referência (treino) com a dos últimos 7 dias, em bins. O tamanho do prompt migrou: os bins altos ganharam peso.',
      ex:'p_5=10\\%\\;\\to\\;q_5=28\\%'},
    {t:'KL e PSI', d:'$\\mathrm{PSI}$ = KL simétrica', cap:'O PSI soma a contribuição de cada bin e vale a soma das duas divergências KL. Aqui dá 0,327, acima do limiar 0,25 que a prática trata como drift alto.',
      ex:`\\mathrm{PSI}=${nf(KLPQ,3).replace(',','{,}')}+${nf(KLQP,3).replace(',','{,}')}=${nf(PSI,3).replace(',','{,}')}`},
    {t:'Regra de disparo', d:'três condições, OU', cap:'O CT dispara se o PSI passar de 0,25, se a qualidade média de 7 dias cair abaixo de m_ref − δ ou se houver dados novos demais. Aqui duas condições valem e uma falha: basta uma.',
      ex:'0{,}84<0{,}87\\;\\Rightarrow\\;\\text{dispara}'},
    {t:'Pipeline de CT', d:'dados → dataset → treino', cap:'A pipeline de features reroda, monta o dataset (9,2 mil antigos + 3,2 mil novos) e treina uma nova versão. O ZenML orquestra e registra cada etapa.',
      ex:'9{,}2\\text{k}+3{,}2\\text{k}=12{,}4\\text{k pares}'},
    {t:'Gate de promoção', d:'$m_{cand}\\ge m_{ref}$', cap:'A versão nova é avaliada num conjunto fixo: faithfulness 0,91 contra 0,84 da produção. Passou do gate (0,90), entra no registry como v8 e segue para canário, nunca direto para produção.',
      ex:'0{,}91\\ge0{,}90\\;\\Rightarrow\\;\\text{promove v8}'},
    {t:'Ciclo de melhoria', d:'observar → promover', cap:'Em 60 dias a qualidade cai até o limiar, o CT roda e ela volta ao patamar: três retreinos mantêm a média perto de 0,86. Sem CT ela deriva para 0,73.',
      ex:`\\bar q_{\\text{CT}}=${nf(SIM.mc,2).replace(',','{,}')}\\;\\text{vs}\\;${nf(SIM.mn,2).replace(',','{,}')}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathrm{PSI}=\\sum_{i}(q_i-p_i)\\ln\\frac{q_i}{p_i}', lbl:'PSI: soma sobre os bins da feature'},
    {n:1, tex:'D_{\\mathrm{KL}}(P\\,\\|\\,Q)=\\sum_x P(x)\\ln\\frac{P(x)}{Q(x)}', lbl:'divergência KL entre referência e atual'},
    {n:1, tex:'\\mathrm{PSI}=D_{\\mathrm{KL}}(P\\|Q)+D_{\\mathrm{KL}}(Q\\|P)', lbl:'o PSI é a KL simetrizada (divergência de Jeffreys)'},
    {n:2, tex:'[\\mathrm{PSI}>0{,}25]\\ \\vee\\ [\\bar m_{7d}<m_{\\text{ref}}-\\delta]', lbl:'gatilhos de drift e de qualidade'},
    {n:2, tex:'\\vee\\ [\\,|\\mathcal D_{\\text{novo}}|>N_0\\,]', lbl:'gatilho de volume (N₀ = 5.000)'},
    {n:3, tex:'\\mathcal D\'=\\mathcal D_{\\text{ref}}\\cup\\mathcal D_{\\text{novo}}', lbl:'dataset do retreino: 9,2k + 3,2k = 12,4k'},
    {n:4, tex:'\\text{promover}\\iff m_{\\text{cand}}\\ge m_{\\text{ref}}', lbl:'gate: a nova versão precisa ser pelo menos tão boa'},
    {n:5, tex:'q(t)=q_\\infty+(q_0-q_\\infty)\\,e^{-t/\\tau}', lbl:'queda sem CT (simulação): q∞ = 0,70, τ = 30 dias'}
  ],
  charts:[
    {name:'Qualidade em 60 dias', prov:'sim', note:'Simulação didática: após cada deploy a qualidade decai como q(t) = 0,70 + 0,20·e^(−t/30); o gatilho olha todo dia (q &lt; 0,83) e o CT leva 2 dias para chegar a produção. A média sobe de 0,79 para 0,86.',
      fn: api => DL.C.lines({xmin:0, xmax:ND, ymin:.7, ymax:.92, xl:'dias', yl:'qualidade online', l:48,
        xt:[0,15,30,45,60], yt:[.7,.75,.8,.85,.9], yf:v=>nf(v,2), endLabels:true, tf:v=>api.nf(v,3),
        series:[{name:'sem CT', pts:SIM.qn, col:DL.SER[1], dash:[5,4]},{name:'com CT', pts:SIM.qc, col:DL.SER[0], w:2.4},
                {name:'limiar 0,83', pts:[[0,QTH],[ND,QTH]], col:'#8a96a3', w:1.5, dash:[5,4], ldy:14}],
        marks:SIM.dep.map((d,i)=>({x:d, label:'CT#'+(i+1)}))})(api)},
    {name:'PSI × deslocamento', prov:'calc', note:'Para duas normais de mesma variância, PSI = KL(P‖Q) + KL(Q‖P) = (Δμ/σ)² exatamente. O limiar 0,25 equivale a deslocar a média em meio desvio-padrão; 0,10 a cerca de um terço.',
      fn: api => { const xs = []; for (let i=0; i<=40; i++) xs.push(i*.0175);
        return DL.C.lines({xmin:0, xmax:.7, ymin:0, ymax:.5, xl:'deslocamento da média (em σ)', yl:'PSI', l:44,
          xt:[0,.1,.2,.3,.4,.5,.6,.7], xf:v=>nf(v,1), yt:[0,.1,.25,.4,.5], yf:v=>nf(v,2), endLabels:true, tf:v=>api.nf(v,3),
          series:[{name:'PSI = (Δμ/σ)²', pts:xs.map(x=>[x,x*x]), col:DL.SER[0], w:2.4},
                  {name:'drift alto', pts:[[0,.25],[.7,.25]], col:DL.SER[1], w:1.5, dash:[5,4], ldy:-8},
                  {name:'moderado', pts:[[0,.1],[.7,.1]], col:'#8a96a3', w:1.5, dash:[5,4], ldy:-8}],
          points:[{x:.5, y:.25, col:DL.SER[0], label:'0,5σ → 0,25', dy:-10, dx:-8, align:'right'}]})(api); }}
  ],
  cards:{
    oque:'Terceiro "C" do MLOps: dado novo, drift ou queda de qualidade disparam automaticamente as pipelines de dados e de treino, que terminam no gate de promoção.',
    intuicao:'É a revisão periódica do carro: o painel avisa quando algo desvia, a oficina conserta, e o carro só volta para a estrada depois da vistoria.',
    quando:'Dados e prompts mudam com o tempo (sazonalidade, novos produtos, novos usuários) e a qualidade online precisa ser mantida sem retreino manual.',
    limite:'Retreinar com feedback enviesado amplifica o viés; PSI sozinho não prova queda de qualidade. Em sistemas agentic o retreino costuma ser só de prompts, rotas e exemplos.',
    custo:'Cada ciclo custa um treino mais uma avaliação completa. O gatilho barato (PSI, média móvel) roda todo dia; o caro só quando dispara.'
  },
  refs:[
    {k:'paper', t:'Gama, J.; Žliobaitė, I.; Bifet, A.; Pechenizkiy, M.; Bouchachia, A. (2014). A Survey on Concept Drift Adaptation. ACM Computing Surveys, 46(4).', u:'https://doi.org/10.1145/2523813'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Google Cloud. MLOps: continuous delivery and automation pipelines in machine learning (níveis 0, 1 e 2).', u:'https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning'}
  ],
  books:[]
});
})();
