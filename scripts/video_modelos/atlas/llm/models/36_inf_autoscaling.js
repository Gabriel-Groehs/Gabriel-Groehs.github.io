/* Autoscaling de endpoints — architecture_ai.html, T('autoscaling').
   Target tracking (mesma lógica do HPA): n_des = ⌈n_atual · m_atual / m_alvo⌉, n ∈ [n_min, n_max], cooldowns de scale-out e scale-in.
   Curva de carga do dia da página: λ(h) = 20 + 55·e^(−(h−11)²/10) + 35·e^(−(h−19)²/6) req/s; capacidade de 10 req/s por réplica,
   alvo de 8, mínimo 2, máximo 10. Cold start e oscilação de carga são ilustrativos (simulação por minuto). */
(function(){
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=1) => v.toFixed(d).replace('.',',');
const CAP = 10, TGT = 8, NMIN = 2, NMAX = 10, DELAY = 4, COUT = 2, CIN = 10;     /* req/s por réplica, alvo, min, max, minutos */
const COLD = [['instância GPU',60],['pesos 16 GB',100],['carga na GPU',30],['warm-up',50]], TCOLD = COLD.reduce((a,c)=>a+c[1],0);   /* s, ilustrativo */
const LOAD = h => 20+55*Math.exp(-Math.pow(h-11,2)/10)+35*Math.exp(-Math.pow(h-19,2)/6);
const clip = (v,lo=NMIN,hi=NMAX) => Math.min(hi, Math.max(lo, v));
/* simulação por minuto: P = provisionadas (inclui as subindo), S = em serviço */
const sim = (loadf, T, tgt, init, cout, cin) => {
  let P = init, S = init, lastO = -99, lastI = -99, ev = 0, rh = 0, over = 0, pend = []; const ser = [];
  for (let t=0; t<T; t++){
    const np = []; pend.forEach(p => { if (p[0] <= t) S += p[1]; else np.push(p); }); pend = np;
    const ld = loadf(t), nd = clip(Math.ceil(ld/tgt-1e-9));
    if (nd > P && t-lastO >= cout){ pend.push([t+DELAY, nd-P]); P = nd; lastO = t; ev++; }
    else if (nd < P && t-lastI >= cin){ P = nd; lastI = t; ev++;
      if (!pend.length) S = Math.min(S,P);
      let tot = S + pend.reduce((a,p)=>a+p[1],0);
      while (tot > P){ if (pend.length){ const p = pend.pop(), k = Math.min(p[1], tot-P); tot -= k; if (p[1]-k > 0) pend.push([p[0], p[1]-k]); } else { S--; tot--; } } }
    rh += P/60; if (ld > S*CAP) over++;
    ser.push({t, ld, S, P});
  }
  return {ev, rh, over, ser};
};
const DAY = sim(t=>LOAD(t/60), 1440, TGT, Math.max(NMIN, Math.ceil(20/TGT)), COUT, CIN);
const FIX = NMAX*24, SAVE = 1-DAY.rh/FIX;
const WAVE = t => 60+8*Math.sin(2*Math.PI*t/14);
const F0 = sim(WAVE, 60, TGT, 8, 0, 0), F1 = sim(WAVE, 60, TGT, 8, COUT, CIN);
const BYT = {}; for (let g=4; g<=10; g++) BYT[g] = sim(t=>LOAD(t/60), 1440, g, Math.max(NMIN, Math.ceil(20/g)), COUT, CIN);
/* snapshot do exemplo */
const N0 = 6, M0 = 10, NDES = Math.ceil(N0*M0/TGT);

DL.model({
  id:'autoscaling', name:'Autoscaling', full:'Target tracking: réplicas de GPU seguindo a carga', year:2024,
  authors:'Paul Iusztin & Maxime Labonne', venue:'LLM Engineer’s Handbook (Packt, 2024) · AWS Application Auto Scaling',
  fam:'inf', tipo:'gen', apps:['nlp'],
  summary:'Um endpoint fixo no pico desperdiça GPU. O autoscaling escolhe a métrica certa, calcula as réplicas pelo alvo e usa cooldowns: neste dia simulado, 46% menos réplicas-hora e nenhum minuto saturado.',
  diaTitle:'métrica por réplica, target tracking, piso e teto, cold start, cooldowns e um dia inteiro',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    /* A · slots de réplicas */
    const SX = i => 160+(i%5)*94, SY = i => i<5?60:138;
    let slots = '', bus = '';
    const util = (x,y,f,s) => `<rect x="${x+8}" y="${y+52}" width="70" height="6" rx="2" fill="none" stroke="#7d8b9b" stroke-width="1" ${D.dat({s,n:s,hot:[]})}/>${f>0?`<rect class="grx" x="${x+8}" y="${y+52}" width="${(70*f).toFixed(1)}" height="6" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s,n:s,hot:[s]})}/>`:''}`;
    for (let i=0; i<10; i++){ const x = SX(i), y = SY(i), s = i<N0?0:(i<NDES?1:2);
      slots += D.box({x,y,w:86,h:66,t:'GPU '+(i+1),sub:s===0?M0+' req/s':(s===1?'subindo':'até o teto'),c:s===0?'':(s===1?'soft':'ghost'),fs:12,s,n:s,badge:false,hot:[s]});
      slots += util(x,y,s===0?M0/CAP:0,s); }
    bus += D.edge([[130,131],[146,131],[146,93],[158,93]],{s:0,n:0,flow:2});
    bus += D.edge([[146,131],[146,171],[158,171]],{s:0,n:0,flow:1});
    /* C · escada clip(⌈λ/alvo⌉, 2, 10) */
    const cx = l => 44+l/90*210, cy = n => 516-n/11.5*150;
    let st = 'M'+cx(0).toFixed(1)+' '+cy(NMIN).toFixed(1), prev = NMIN;
    for (let l=0.5; l<=90; l+=.5){ const n = clip(Math.ceil(l/TGT)); if (n !== prev){ st += ' L'+cx(l).toFixed(1)+' '+cy(prev).toFixed(1)+' L'+cx(l).toFixed(1)+' '+cy(n).toFixed(1); prev = n; } }
    st += ' L'+cx(90).toFixed(1)+' '+cy(prev).toFixed(1);
    const raw = 'M'+cx(0).toFixed(1)+' '+cy(0).toFixed(1)+' L'+cx(90).toFixed(1)+' '+cy(90/TGT).toFixed(1);
    let ticksC = [0,20,40,60,80].map(l=>D.txt(cx(l).toFixed(1),532,String(l),{c:'tm',size:10,s:2,n:2,hot:[2]})).join('');
    /* B · cold start */
    let cold = '', xs = 672;
    COLD.forEach(([t,sec],i) => { const w = sec/TCOLD*256, y = 144+i*26;
      cold += `<rect class="grx" x="${xs.toFixed(1)}" y="64" width="${(w-2).toFixed(1)}" height="26" rx="3" fill="var(--bc)" fill-opacity="${[.35,.85,.6,.45][i]}" ${D.dat({s:3,n:3,hot:[3]})}/>`;
      cold += `<rect x="672" y="${y-10}" width="12" height="12" rx="2" fill="var(--bc)" fill-opacity="${[.35,.85,.6,.45][i]}" ${D.dat({s:3,n:3,hot:[]})}/>`;
      cold += D.txt(692, y, t, {c:'t2', a:'start', s:3, n:3, hot:[3]}) + D.txt(928, y, sec+' s', {c:'tmb', a:'end', s:3, n:3, hot:[3]});
      xs += w; });
    /* D · flapping */
    const px = t => 300+t/60*290, py = (v,yb) => yb-(v-5.5)/5*56;
    const stepP = (ser,yb) => { let d = 'M'+px(0).toFixed(1)+' '+py(ser[0].P,yb).toFixed(1); ser.forEach((r,i)=>{ if (i) d += ' L'+px(r.t).toFixed(1)+' '+py(ser[i-1].P,yb).toFixed(1)+' L'+px(r.t).toFixed(1)+' '+py(r.P,yb).toFixed(1); }); return d+' L'+px(60).toFixed(1)+' '+py(ser[ser.length-1].P,yb).toFixed(1); };
    const needD = yb => { let d = ''; for (let t=0; t<=60; t++) d += (t?' L':'M')+px(t).toFixed(1)+' '+py(WAVE(t)/TGT,yb).toFixed(1); return d; };
    /* E · dia inteiro */
    const ex = h => 640+h/24*290, ey = v => 446-v/100*92;
    let ld = '', cp = '';
    for (let t=0; t<1440; t+=6){ ld += (t?' L':'M')+ex(t/60).toFixed(1)+' '+ey(LOAD(t/60)).toFixed(1); }
    DAY.ser.forEach((r,i)=>{ if (!i) cp = 'M'+ex(0).toFixed(1)+' '+ey(r.S*CAP).toFixed(1); else if (r.S !== DAY.ser[i-1].S) cp += ' L'+ex(r.t/60).toFixed(1)+' '+ey(DAY.ser[i-1].S*CAP).toFixed(1)+' L'+ex(r.t/60).toFixed(1)+' '+ey(r.S*CAP).toFixed(1); });
    cp += ' L'+ex(24).toFixed(1)+' '+ey(DAY.ser[1439].S*CAP).toFixed(1);
    const tE = [0,6,12,18,24].map(h=>D.txt(ex(h).toFixed(1),462,h===24?'24 h':String(h),{c:'tm',a:h===24?'end':'middle',size:10,s:5,n:5,hot:[5]})).join('');
    return `
    <!-- A · réplicas -->
    ${D.plate({x:16,y:30,w:620,h:250,label:'ENDPOINT · RÉPLICAS DE GPU',s:0,n:0,hot:[0,1,2]})}
    ${D.box({x:30,y:109,w:100,h:44,t:'Endpoint',sub:(N0*M0)+' req/s',s:0,n:0,badge:false})}
    ${bus}
    ${slots}
    ${D.txt(30,230,'m = '+(N0*M0)+' req/s ÷ '+N0+' = '+M0+' por réplica',{c:'t2',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(30,248,'alvo = '+TGT+' req/s por réplica (80%)',{c:'tmb',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(30,266,'CPU não enxerga a fila da GPU',{c:'t2',a:'start',size:10.5,s:0,n:0,hot:[0]})}
    ${D.edge([[297,222],[297,207]],{s:1,n:1,flow:false})}${D.edge([[391,222],[391,207]],{s:1,n:1,flow:false})}
    ${D.box({x:280,y:222,w:344,h:46,t:'n_des = ⌈ '+N0+' · '+M0+' / '+TGT+' ⌉ = '+NDES,sub:'target tracking · +'+(NDES-N0)+' réplicas',fs:14,s:1,n:1})}

    <!-- B · cold start -->
    ${D.plate({x:656,y:30,w:288,h:250,label:'COLD START DE 1 RÉPLICA',s:3,n:3,hot:[3]})}
    ${cold}
    ${D.txt(672,110,'0',{c:'tm',a:'start',size:10,s:3,n:3,hot:[3]})}${D.txt(928,110,TCOLD+' s',{c:'tm',a:'end',size:10,s:3,n:3,hot:[3]})}
    ${D.txt(800,254,'total '+TCOLD+' s = '+(TCOLD/60)+' min (ilustrativo)',{c:'tmb',size:11.5,s:3,n:3,hot:[3]})}
    ${D.txt(800,272,'a folga de 20% cobre esses minutos',{c:'t2',size:10.5,s:3,n:3,hot:[3]})}

    <!-- C · piso e teto -->
    ${D.plate({x:16,y:316,w:250,h:250,label:'CLIP(⌈λ/8⌉, 2, 10)',s:2,n:2,hot:[2]})}
    ${D.edge([[44,516],[254,516]],{s:2,n:2,flow:false,noarrow:true,hot:[]})}
    ${D.edge([[44,516],[44,360]],{s:2,n:2,flow:false,noarrow:true,hot:[]})}
    ${D.edge([[44,cy(NMAX)],[254,cy(NMAX)]],{s:2,n:2,flow:false,noarrow:true,dash:true,hot:[2]})}
    ${D.edge([[44,cy(NMIN)],[254,cy(NMIN)]],{s:2,n:2,flow:false,noarrow:true,dash:true,hot:[2]})}
    ${D.curve(raw,{s:2,n:2,c:'dash',op:.6})}
    ${D.curve(st,{s:2,n:2,w:2.6})}
    ${D.txt(50,cy(NMAX)-5,'máx 10',{c:'tmb',a:'start',size:10.5,s:2,n:2,hot:[2]})}
    ${D.txt(250,cy(NMIN)-5,'mín 2',{c:'tmb',a:'end',size:10.5,s:2,n:2,hot:[2]})}
    ${D.op({x:cx(75).toFixed(1),y:cy(NMAX).toFixed(1),r:5,t:'',s:2,n:2})}
    ${D.txt(cx(75).toFixed(1),cy(NMAX)+19,'75 req/s',{c:'t2',size:10.5,s:2,n:2,hot:[2]})}
    ${D.txt(36,cy(NMAX)+4,'10',{c:'tm',a:'end',size:10,s:2,n:2,hot:[2]})}${D.txt(36,cy(NMIN)+4,'2',{c:'tm',a:'end',size:10,s:2,n:2,hot:[2]})}
    ${ticksC}${D.txt(150,548,'req/s · tracejado: ⌈λ/8⌉ sem limites',{c:'t2',size:10.5,s:2,n:2,hot:[2]})}

    <!-- D · cooldowns -->
    ${D.plate({x:280,y:316,w:330,h:250,label:'COOLDOWN · 60 MIN DE CARGA',s:4,n:4,hot:[4]})}
    ${D.txt(300,350,'sem cooldown',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}${D.txt(590,350,F0.ev+' ações',{c:'tmb',a:'end',s:4,n:4,hot:[4]})}
    ${D.curve(needD(420),{s:4,n:4,c:'dash',op:.6})}
    ${D.curve(stepP(F0.ser,420),{s:4,n:4,w:2.4})}
    ${D.txt(300,444,'com out '+(COUT)+' min · in '+CIN+' min',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}${D.txt(590,444,F1.ev+' ações',{c:'tmb',a:'end',s:4,n:4,hot:[4]})}
    ${D.curve(needD(512),{s:4,n:4,c:'dash',op:.6})}
    ${D.curve(stepP(F1.ser,512),{s:4,n:4,w:2.4})}
    ${D.txt(445,536,'tracejado: λ/8 · linha: réplicas provisionadas',{c:'t2',size:10.5,s:4,n:4,hot:[4]})}
    ${D.txt(445,553,'scale-in lento, scale-out rápido',{c:'t2',size:10.5,s:4,n:4,hot:[4]})}

    <!-- E · dia inteiro -->
    ${D.plate({x:624,y:316,w:320,h:250,label:'UM DIA · SIMULAÇÃO POR MINUTO',s:5,n:5,hot:[5]})}
    ${D.edge([[640,446],[930,446]],{s:5,n:5,flow:false,noarrow:true,hot:[]})}
    ${D.curve(ld,{s:5,n:5,c:'dash',op:.8})}
    ${D.curve(cp,{s:5,n:5,w:2.6})}
    ${tE}
    ${D.txt(784,338,'tracejado: λ · linha: capacidade (réplicas · 10)',{c:'t2',size:10,s:5,n:5,hot:[5]})}
    ${D.txt(784,480,DAY.over+' min saturados · '+DAY.ev+' ações de escala',{c:'tmb',size:11,s:5,n:5,hot:[5]})}
    ${D.txt(640,502,'fixo no pico: '+FIX+' réplicas·h',{c:'t2',a:'start',size:10.5,s:5,n:5,hot:[5]})}
    <rect class="grx" x="640" y="507" width="290" height="9" rx="2" fill="var(--bc)" fill-opacity=".3" ${D.dat({s:5,n:5,hot:[5]})}/>
    ${D.txt(640,534,'autoscaling: '+nf(DAY.rh,0)+' réplicas·h  (−'+Math.round(SAVE*100)+'%)',{c:'tmb',a:'start',size:10.5,s:5,n:5,hot:[5]})}
    <rect class="grx" x="640" y="539" width="${(DAY.rh/FIX*290).toFixed(1)}" height="9" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:5,n:5,hot:[5]})}/>
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Métrica e alvo', d:'$m$ por réplica, alvo 8', cap:'Para LLMs, convém escalar por invocações por instância ou tamanho da fila, não por CPU. Com 60 req/s em 6 réplicas, cada uma recebe m = 10 req/s, acima do alvo de 8 (80% da capacidade de 10).',
      ex:`m=\\tfrac{${N0*M0}}{${N0}}=${M0}>${TGT}\\ \\text{(alvo)}`},
    {t:'Target tracking', d:'$\\lceil n\\,m/m_{\\text{alvo}}\\rceil$', cap:'O sistema calcula as réplicas necessárias, com a mesma lógica do HPA do Kubernetes: n_desejado = ⌈n · m_atual / m_alvo⌉. Aqui ⌈6 · 10 / 8⌉ = ⌈7,5⌉ = 8, ou seja, mais 2 réplicas.',
      ex:`\\lceil ${N0}\\cdot${M0}/${TGT}\\rceil=\\lceil7{,}5\\rceil=${NDES}`},
    {t:'Mínimo e máximo', d:'$n\\in[2,10]$', cap:'O resultado fica entre um mínimo (disponibilidade) e um máximo (orçamento). Às 11 h a carga chega a 75 req/s: ⌈9,4⌉ = 10, o próprio teto; abaixo de 16 req/s, o piso de 2 réplicas segura o serviço.',
      ex:'n=\\min\\big(10,\\max(2,\\lceil75/8\\rceil)\\big)=10'},
    {t:'Cold start', d:'GPU leva minutos', cap:'Uma réplica nova precisa subir a instância, baixar 16 GB de pesos, carregá-los e aquecer: neste exemplo, 240 s. O scale-out tem de começar antes da saturação, por isso o alvo deixa 20% de folga.',
      ex:`${COLD.map(c=>c[1]).join('+')}=${TCOLD}\\ \\text{s}=${TCOLD/60}\\ \\text{min}`},
    {t:'Cooldowns', d:'out 2 min · in 10 min', cap:`Sem cooldown, a carga que oscila em torno do alvo faz as réplicas flutuarem (flapping): ${F0.ev} mudanças em 60 min. Com scale-out de 2 min e scale-in de 10 min, são ${F1.ev}, e a subida continua rápida.`,
      ex:`\\text{ações em }60\\text{ min: }${F0.ev}\\to${F1.ev}`},
    {t:'Um dia inteiro', d:'réplicas × carga', cap:`Simulando o dia, a capacidade acompanha a carga em degraus: ${DAY.over} minuto saturado e ${Math.round(DAY.rh)} réplicas-hora, contra ${FIX} de um endpoint fixo no pico, ${Math.round(SAVE*100)}% menos GPU.`,
      ex:`${nf(DAY.rh,0)}/${FIX}\\approx${nf(DAY.rh/FIX,2).replace(',','{,}')}\\;\\Rightarrow\\;-${Math.round(SAVE*100)}\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'m=\\frac{\\text{requisições/s}}{n_{\\text{atual}}},\\qquad m_{\\text{alvo}}=0{,}8\\,C', lbl:'métrica por réplica e alvo (80% da capacidade C)'},
    {n:1, tex:'n_{\\text{desejado}}=\\Big\\lceil n_{\\text{atual}}\\cdot\\frac{m_{\\text{atual}}}{m_{\\text{alvo}}}\\Big\\rceil', lbl:'target tracking (mesma lógica do HPA do Kubernetes)'},
    {n:2, tex:'n=\\min\\big(n_{\\max},\\ \\max(n_{\\min},\\,n_{\\text{desejado}})\\big)', lbl:'piso de disponibilidade e teto de orçamento'},
    {n:3, tex:'T_{\\text{cold}}=t_{\\text{inst}}+t_{\\text{pesos}}+t_{\\text{GPU}}+t_{\\text{warm}}', lbl:'tempo até a réplica entrar em serviço'},
    {n:3, tex:'n\\,C\\ \\ge\\ \\lambda(t+T_{\\text{cold}})', lbl:'a capacidade precisa cobrir a carga futura'},
    {n:4, tex:'n_{t}\\leftarrow n_{\\text{des}}\\ \\ \\text{se}\\ \\ t-t_{\\text{última}}\\ge \\text{cooldown}', lbl:'cooldown: ignora mudanças logo após uma ação'},
    {n:5, tex:'R=\\sum_{t}\\frac{n_t}{60}\\ \\ [\\text{réplicas-hora}]', lbl:'custo proporcional às réplicas-hora provisionadas'}
  ],
  charts:[
    {name:'Carga × capacidade', prov:'calc', note:`Simulação por minuto da curva de carga da página, com alvo 8, mínimo 2, máximo 10, cold start de ${DELAY} min e cooldowns de ${COUT} e ${CIN} min (parâmetros escolhidos para ilustrar). A capacidade em degraus acompanha a carga sem saturar.`,
      fn: api => { const hs = DAY.ser.filter((_,i)=>i%3===0);
        return DL.C.lines({xmin:0, xmax:24, ymin:0, ymax:100, xl:'hora do dia', yl:'req/s', xt:[0,4,8,12,16,20,24], yt:[0,25,50,75,100], tf:v=>api.nf(v,1)+' req/s', legend:true, endLabels:false,
          series:[{name:'carga λ', pts:hs.map(r=>[r.t/60, r.ld]), col:DL.SER[1]},{name:'capacidade (réplicas × 10)', pts:DAY.ser.flatMap((r,i)=>i?[[r.t/60, DAY.ser[i-1].S*CAP],[r.t/60, r.S*CAP]]:[[0, r.S*CAP]]), col:DL.SER[0]}]})(api); }},
    {name:'Alvo × custo', prov:'calc', note:'Mesma simulação com alvos de 4 a 10 req/s por réplica: alvo menor dá folga e custa mais. Com alvo 10 (100% da capacidade) o dia custa 110 réplicas·h, mas há 32 minutos saturados durante os cold starts.',
      fn: api => DL.C.bars({cats:[4,5,6,7,8,9,10].map(String), series:[{name:'réplicas·hora por dia', vals:[4,5,6,7,8,9,10].map(g=>BYT[g].rh)}], dec:0, unit:' réplicas·h', xl:'réplicas·hora por dia', catHead:'Alvo (req/s)', ref:{v:FIX, label:'fixo: 240'}, hl:[4]})(api)}
  ],
  cards:{
    oque:'Política que ajusta o número de réplicas do endpoint à carga, entre um mínimo e um máximo, calculando n_desejado a partir de uma métrica e de um alvo.',
    intuicao:'É o gerente de um restaurante que chama garçons extras quando a fila passa de 8 mesas por garçom, mas só dispensa quem sobra depois de dez minutos de calmaria.',
    quando:'Tráfego com picos e vales: chat com RAG em horário comercial, APIs de geração com sazonalidade. Mínimo ≥ 1 em produção, ou aceite o cold start.',
    limite:'GPUs demoram minutos para subir; picos muito bruscos saturam antes da réplica chegar. Escalar por CPU em carga de GPU não reage à carga real.',
    custo:'Paga-se por réplica-hora provisionada, inclusive durante o cold start; neste dia, 129 contra 240 de um endpoint fixo no pico.'
  },
  refs:[
    {k:'paper', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt (cap. 10, deployment com SageMaker e Application Auto Scaling).', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'AWS. SageMaker endpoint auto scaling.', u:'https://docs.aws.amazon.com/sagemaker/latest/dg/endpoint-auto-scaling.html'},
    {k:'soft', t:'Kubernetes. Horizontal Pod Autoscaling.', u:'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/'}
  ],
  books:[]
});
})();
