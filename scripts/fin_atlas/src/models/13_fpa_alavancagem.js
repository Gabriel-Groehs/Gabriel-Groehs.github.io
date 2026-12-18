/* Alavancagem operacional, financeira e total (GAO, GAF, GAT) — Datar & Rajan (2018), "Horngren's Cost Accounting: A Managerial Emphasis", Pearson.
   Exemplo de crédito: tomador (Indústria S.A. fictícia) com custo fixo alto. R$ mi: receita 1.000; custo variável 50 % (500); custo fixo 380 (inclui depreciação 40);
   LAJIR 120; juros 60; LAIR 60; amortização 50. Choque de −10 % na receita. Covenants do banco: ICR ≥ 1,50x e DSCR ≥ 1,20x.
   Contas conferidas em Python: GAO 4,17; GAF 2,00; GAT 8,33; LAJIR 120 → 70 (−41,7 %); LAIR 60 → 10 (−83,3 %); ICR 2,00 → 1,17; DSCR 1,45 → 1,00. */
(function(){
const R0 = 1000, CVp = 50, FC = 380, DEP = 40, JUR = 60, AMO = 50, COV_I = 1.5, COV_D = 1.2, SH = -10;
const cl = x => R0*(1+x/100);                          /* receita com variação x % */
const mcF = x => cl(x)*(1-CVp/100);
const ebit = x => mcF(x)-FC;
const lair = x => ebit(x)-JUR;
const ebitda = x => ebit(x)+DEP;
const icr = x => ebit(x)/JUR, dscr = x => ebitda(x)/(JUR+AMO);
const MC0 = mcF(0), E0 = ebit(0), L0 = lair(0), E1 = ebit(SH), L1 = lair(SH), M1 = mcF(SH);
const gao = MC0/E0, gaf = E0/L0, gat = gao*gaf;
const dE = (E1/E0-1)*100, dL = (L1/L0-1)*100;
const slackPct = cov => (E0-cov*JUR)/MC0*100;          /* queda de receita tolerada até o ICR = cov (% da receita): MC cai MC·r */
const covMax = icr(SH);                                /* covenant que sobrevive ao choque de −10 % */
const rD = (ebitda(0)-(JUR+AMO))/(MC0)*100;            /* queda de receita que leva o DSCR a 1,00x, % da receita */
const COVS = [1.0,1.2,1.5,1.75,2.0];
const f = (v,d=2)=>v.toFixed(d).replace('.',','), sg = (v,d=2)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const T = (v,d=2)=>f(v,d).replace(',','{,}');

DL.model({
  id:'alavancagem', name:'Alavancagem GAO, GAF e GAT', full:'Alavancagem operacional, financeira e total do tomador de crédito', year:2018,
  authors:'Srikant M. Datar & Madhav V. Rajan', venue:"Horngren's Cost Accounting (Pearson)",
  fam:'fpa', tipo:'plan', apps:['credito'],
  summary:`Custo fixo e dívida multiplicam o choque de receita: GAO ${f(gao)} e GAF ${f(gaf)} dão GAT ${f(gat)}, e −10 % de receita vira −${f(Math.abs(dL),1)} % do lucro antes do imposto. O banco usa isso para calibrar o covenant de ICR.`,
  diaTitle:'DRE do tomador · GAO × GAF = GAT · ICR, DSCR e covenant',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let g = '';
    /* ---------- placa A: DRE base × choque ---------- */
    g += D.plate({x:18,y:30,w:520,h:272,label:'DRE DO TOMADOR · BASE × CHOQUE DE −10 % NA RECEITA',tw:392,s:0,n:0});
    const C = {l:34, b:330, c:424, d:522};
    g += D.txt(C.l,62,'R$ mi',{c:'tm',a:'start',s:0,n:0,size:10.5}) + D.txt(C.b,62,'base',{c:'tm',a:'end',s:0,n:0,size:10.5}) + D.txt(C.c,62,'choque −10 %',{c:'tm',a:'end',s:1,n:1,size:10.5}) + D.txt(C.d,62,'variação',{c:'tm',a:'end',s:1,n:1,size:10.5});
    const rows = [
      ['Receita', R0, cl(SH), 0, 0, 0, ''],
      ['(−) Custo variável (50 % da receita)', R0-MC0, cl(SH)-M1, 0, 0, 0, ''],
      ['Margem de contribuição (MC)', MC0, M1, 1, 1, 1, 'b'],
      ['(−) Custo fixo (inclui deprec. 40)', FC, FC, 0, 0, 0, ''],
      ['LAJIR (resultado operacional)', E0, E1, 1, 1, 1, 'b'],
      ['(−) Juros da dívida', JUR, JUR, 2, 2, 2, ''],
      ['LAIR (antes do imposto)', L0, L1, 2, 2, 2, 'b']
    ];
    rows.forEach(([l,v0,v1,sb,nb,sc,bd],i)=>{
      const y = 86+i*26, st = (i===4||i===6)?'tmb':'tm', lc = bd?'t1':'t1';
      if (i===4) g += `<rect x="28" y="${y-16}" width="504" height="22" rx="4" fill="var(--bc)" fill-opacity=".13" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      if (i===6) g += `<rect x="28" y="${y-16}" width="504" height="22" rx="4" fill="var(--bc)" fill-opacity=".13" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      g += D.txt(C.l,y,l,{c:bd?'tmb':'t1',a:'start',s:0,n:0,size:11.5});
      g += D.txt(C.b,y,mil(v0),{c:st,a:'end',s:0,n:0,hot:i===0?[0]:[],size:11.5});
      g += D.txt(C.c,y,mil(v1),{c:st,a:'end',s:Math.max(sb,1)>1?2:1,n:Math.max(sb,1)>1?2:1,size:11.5});
      const dv = v0 ? (v1/v0-1)*100 : 0;
      g += D.txt(C.d,y,(Math.abs(dv)<1e-9?'0,0':sg(dv,1))+' %',{c:st,a:'end',s:Math.max(sb,1)>1?2:1,n:Math.max(sb,1)>1?2:1,hot:(i===4||i===6)?[i===4?1:2]:[],size:11.5});
    });
    g += `<line x1="34" y1="262" x2="522" y2="262" stroke="#9aa7b5" ${D.dat({s:3,n:3,hot:[]})}/>`;
    g += D.txt(34,280,`GAO ${f(gao)} × GAF ${f(gaf)} = GAT ${f(gat)}  ·  LAJIR ${sg(dE,1)} %, LAIR ${sg(dL,1)} %`,{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11});
    g += D.txt(34,294,`ICR = LAJIR ÷ juros: ${f(icr(0))}x → ${f(icr(SH))}x  ·  DSCR: ${f(dscr(0))}x → ${f(dscr(SH))}x`,{c:'t2',a:'start',s:4,n:4,size:10});
    g += B(18,30,0);
    /* ---------- placa B: cascata de alavancagem ---------- */
    g += D.edge([[538,166],[558,166]],{s:1,n:1,flow:false});
    g += D.plate({x:558,y:30,w:384,h:272,label:'ALAVANCAGEM EM CASCATA',tw:210,s:1,n:1});
    g += D.box({x:574,y:50,w:352,h:54,t:`GAO = MC ÷ LAJIR = ${f(gao)}`,sub:`${mil(MC0)} ÷ ${mil(E0)}: 1 % de receita move ${f(gao)} % do LAJIR`,s:1,n:1,fs:13.5,fs2:10.5});
    g += D.op({x:750,y:118,r:13,t:'×',s:2,n:2});
    g += D.box({x:574,y:132,w:352,h:54,t:`GAF = LAJIR ÷ LAIR = ${f(gaf)}`,sub:`${mil(E0)} ÷ ${mil(L0)}: 1 % de LAJIR move ${f(gaf)} % do LAIR`,s:2,n:2,fs:13.5,fs2:10.5});
    g += D.op({x:750,y:200,r:13,t:'=',s:3,n:3});
    g += D.box({x:574,y:214,w:352,h:54,t:`GAT = GAO × GAF = ${f(gat)}`,sub:`receita −10 % ⇒ LAIR ${sg(dL,1)} %  (${mil(L0)} → ${mil(L1)})`,s:3,n:3,fs:13.5,fs2:10.5});
    g += D.txt(574,288,'custo fixo cria o GAO; dívida cria o GAF; os dois se multiplicam',{c:'t2',a:'start',s:3,n:3,size:10});
    g += B(558,30,1);
    /* ---------- placa C: coberturas ---------- */
    g += D.edge([[220,302],[220,322]],{s:4,n:4,dash:true,flow:false});
    g += D.plate({x:18,y:322,w:520,h:218,label:'COBERTURAS DO BANCO · ICR E DSCR',tw:290,s:4,n:4});
    const cov = (y,title,a,b,cv,sc,lab) => {
      let r = D.txt(34,y,title,{c:'t1',a:'start',s:4,n:4,size:11.5});
      const X = v=>34+v*sc;
      r += `<rect class="gr" x="34" y="${y+10}" width="${(a*sc).toFixed(1)}" height="14" rx="2" fill="#9aa7b5" fill-opacity=".8" ${D.dat({s:4,n:4,hot:[4]})}/>`;
      r += `<rect class="gr" x="34" y="${y+28}" width="${(b*sc).toFixed(1)}" height="14" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:4,n:4,hot:[4]})}/>`;
      r += `<line x1="${X(cv)}" y1="${y+6}" x2="${X(cv)}" y2="${y+48}" stroke="var(--bc)" stroke-width="2" stroke-dasharray="4 3" ${D.dat({s:4,n:4,hot:[4]})}/>`;
      r += D.txt(X(cv),y+60,lab,{c:'t2',s:4,n:4,size:10});
      r += D.txt(X(a)+6,y+21,`${f(a)}x  base`,{c:'tm',a:'start',s:4,n:4,size:10.5});
      r += D.txt(Math.max(X(b),X(cv))+6,y+39,`${f(b)}x  choque`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5});
      return r;
    };
    g += cov(362,'ICR = LAJIR ÷ juros',icr(0),icr(SH),COV_I,150,`covenant ${f(COV_I)}x`);
    g += cov(438,'DSCR = (LAJIR + deprec.) ÷ (juros + amort.)',dscr(0),dscr(SH),COV_D,150,`covenant ${f(COV_D)}x`);
    g += D.txt(34,520,`serviço da dívida = ${JUR} + ${AMO} = ${JUR+AMO}  ·  EBITDA ${mil(ebitda(0))} → ${mil(ebitda(SH))}  ·  nos dois, o choque rompe o covenant`,{c:'t2',a:'start',s:4,n:4,size:10});
    g += B(18,322,4);
    /* ---------- placa D: calibragem do covenant ---------- */
    g += D.edge([[900,302],[900,322]],{s:5,n:5,dash:true,flow:false});
    g += D.plate({x:558,y:322,w:384,h:218,label:'CALIBRAGEM DO COVENANT DE ICR',tw:240,s:5,n:5});
    const Q = {c:574, r:724, b:926};
    g += D.txt(Q.c,354,'ICR mín.',{c:'tm',a:'start',s:5,n:5,size:10.5}) + D.txt(Q.r,354,'queda tolerada',{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(Q.b,354,'resiste a −10 %?',{c:'tm',a:'end',s:5,n:5,size:10.5});
    COVS.forEach((cv,i)=>{
      const y = 380+i*24, hl = cv===COV_I, qd = slackPct(cv), ok = qd>=-SH;
      if (hl) g += `<rect x="568" y="${y-16}" width="366" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      g += D.txt(Q.c,y,f(cv)+'x',{c:hl?'tmb':'tm',a:'start',s:5,n:5,hot:[5],size:11});
      g += `<rect class="gr" x="742" y="${y-9}" width="${(qd*4).toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity="${ok?.85:.4}" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      g += D.txt(Q.r,y,f(qd,1)+' %',{c:hl?'tmb':'tm',a:'end',s:5,n:5,size:11});
      g += D.txt(Q.b,y,ok?'sim':'não',{c:hl?'tmb':'tm',a:'end',s:5,n:5,size:11});
    });
    g += `<line x1="574" y1="502" x2="926" y2="502" stroke="#9aa7b5" ${D.dat({s:5,n:5,hot:[]})}/>`;
    g += D.txt(574,518,`para suportar −10 % o covenant não pode passar de ${f(covMax)}x`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10.5});
    g += D.txt(574,534,`DSCR chega a 1,00x com queda de ${f(rD,1)} % da receita`,{c:'t2',a:'start',s:5,n:5,size:10});
    g += B(558,322,5);
    return g;
  },
  steps:[
    {t:'Estrutura de custos', d:'$MC=R-CV$', cap:`O tomador é uma indústria com <b>receita de R$ ${mil(R0)} mi</b>, custo variável de 50 % e <b>custo fixo de R$ ${mil(FC)} mi</b> (com depreciação de ${DEP}). Sobram R$ ${mil(MC0)} de margem de contribuição e <b>LAJIR de R$ ${mil(E0)} mi</b>. Com juros de R$ ${JUR} mi, o LAIR é R$ ${mil(L0)} mi. O banco quer saber quanto isso aguenta de queda de receita.`,
      sym:[['R,\\;CV','receita e custo variável'],['MC=R-CV','margem de contribuição'],['F','custo fixo'],['LAJIR=MC-F','resultado operacional (EBIT)']], ex:`MC=1\\,000-500=${T(MC0,0)}\\;;\\;\\;LAJIR=${T(MC0,0)}-${FC}=${T(E0,0)}\\;;\\;\\;LAIR=${T(E0,0)}-${JUR}=${T(L0,0)}`},
    {t:'GAO operacional', d:'$GAO=MC/LAJIR$', cap:`O grau de alavancagem operacional mede quanto o <b>custo fixo</b> amplifica a variação de receita: <b>GAO = ${mil(MC0)} ÷ ${mil(E0)} = ${f(gao)}</b>. Receita −10 % tira R$ ${f(R0*0.1*0.5,0)} mi de contribuição, e como o fixo não cede, o LAJIR cai de ${mil(E0)} para ${mil(E1)}: <b>${sg(dE,1)} %</b>.`,
      sym:[['GAO','variação % do LAJIR por 1 % de receita'],['\\Delta LAJIR/LAJIR','efeito sobre o resultado operacional'],['\\Delta R/R','choque na receita']], ex:`GAO=${T(MC0,0)}/${T(E0,0)}=${T(gao)}\\;;\\;\\;\\Delta LAJIR=${T(gao)}\\times(-10\\%)=${T(dE,1)}\\%`},
    {t:'GAF financeira', d:'$GAF=LAJIR/LAIR$', cap:`Os juros são um segundo custo fixo, agora financeiro: <b>GAF = ${mil(E0)} ÷ ${mil(L0)} = ${f(gaf)}</b>. Um LAJIR que cai ${f(Math.abs(dE),1)} % deixa os juros de ${JUR} intactos e leva o LAIR de ${mil(L0)} para <b>${mil(L1)} (${sg(dL,1)} %)</b>.`,
      sym:[['GAF','variação % do LAIR por 1 % de LAJIR'],['J','juros da dívida (fixos)'],['LAIR=LAJIR-J','resultado antes do imposto']], ex:`GAF=${T(E0,0)}/${T(L0,0)}=${T(gaf)}\\;;\\;\\;LAIR=${T(E1,0)}-${JUR}=${T(L1,0)}\\;(${T(dL,1)}\\%)`},
    {t:'GAT combinada', d:'$GAT=GAO\\cdot GAF$', cap:`As duas alavancagens se multiplicam: <b>GAT = ${f(gao)} × ${f(gaf)} = ${f(gat)}</b>. Cada 1 % de receita vira ${f(gat)} % do LAIR. Uma queda de 10 % na receita, que parece administrável, <b>quase zera o lucro antes do imposto</b> (${sg(dL,1)} %). É o que o banco enxerga num tomador com custo fixo alto e dívida.`,
      sym:[['GAT','variação % do LAIR por 1 % de receita'],['GAO\\cdot GAF','produto das duas alavancagens'],['\\Delta LAIR/LAIR','efeito total sobre o lucro']], ex:`GAT=${T(gao)}\\times${T(gaf)}=${T(gat)}\\;;\\;\\;\\Delta LAIR=${T(gat)}\\times(-10\\%)=${T(dL,1)}\\%`},
    {t:'ICR e DSCR', d:'$ICR=\\frac{LAJIR}{J}$', cap:`O banco acompanha a cobertura. <b>ICR = LAJIR ÷ juros</b> cai de ${f(icr(0))}x para <b>${f(icr(SH))}x</b>, abaixo do covenant de ${f(COV_I)}x. <b>DSCR = (LAJIR + depreciação) ÷ (juros + amortização)</b> cai de ${f(dscr(0))}x para <b>${f(dscr(SH))}x</b>, abaixo de ${f(COV_D)}x: sobra caixa exatamente igual ao serviço da dívida.`,
      sym:[['ICR','índice de cobertura de juros (interest coverage)'],['DSCR','cobertura do serviço da dívida (debt service coverage)'],['A','amortização do período']], ex:`ICR=${T(E1,0)}/${JUR}=${T(icr(SH))}\\;;\\;\\;DSCR=(${T(E1,0)}+${DEP})/(${JUR}+${AMO})=${T(dscr(SH))}`},
    {t:'Covenant do banco', d:'$\\Delta R^*=(LAJIR-k\\,J)/MC$', cap:`Calibrar o covenant é escolher quanta queda de receita o tomador pode sofrer antes de o banco poder exigir ação. Com ICR mínimo de ${f(COV_I)}x, a receita pode cair só <b>${f(slackPct(COV_I),1)} %</b>. Para tolerar <b>−10 %</b> o piso teria de ser ${f(covMax)}x. O banco escolhe: piso mais frouxo, garantia adicional ou limite menor.`,
      sym:[['k','ICR mínimo do covenant'],['\\Delta R^*','queda de receita tolerada (fração da receita)'],['MC','a contribuição cai na mesma proporção da receita']], ex:`\\Delta R^*=(${T(E0,0)}-${T(COV_I,2)}\\times${JUR})/(${T(MC0,0)})=${T(slackPct(COV_I),1)}\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'LAJIR=MC-F\\;,\\qquad LAIR=LAJIR-J', lbl:'do resultado operacional ao resultado antes do imposto'},
    {n:1, tex:'GAO=\\frac{MC}{LAJIR}=\\frac{\\Delta LAJIR/LAJIR}{\\Delta R/R}', lbl:'alavancagem operacional: o custo fixo amplifica o choque de receita'},
    {n:2, tex:'GAF=\\frac{LAJIR}{LAIR}=\\frac{\\Delta LAIR/LAIR}{\\Delta LAJIR/LAJIR}', lbl:'alavancagem financeira: os juros amplificam o choque no LAJIR'},
    {n:3, tex:'GAT=GAO\\cdot GAF=\\frac{\\Delta LAIR/LAIR}{\\Delta R/R}', lbl:'alavancagem total: efeito composto na linha do lucro', hot:[1,2,3]},
    {n:4, tex:'ICR=\\frac{LAJIR}{J}', lbl:'cobertura de juros'},
    {n:4, tex:'DSCR=\\frac{LAJIR+D}{J+A}', lbl:'cobertura do serviço da dívida (D = depreciação, A = amortização)'},
    {n:5, tex:'\\Delta R^{*}=\\frac{LAJIR-k\\,J}{MC}', lbl:'queda de receita tolerada por um covenant de ICR mínimo k', hot:[1,4,5]}
  ],
  charts:[
    {name:'ICR e DSCR × receita', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo (R$ mi, tomador fictício): ICR = LAJIR ÷ ${JUR} e DSCR = (LAJIR + ${DEP}) ÷ ${JUR+AMO} para variações de receita de −20 % a +10 %. As linhas tracejadas são os covenants (ICR ${f(COV_I)}x, DSCR ${f(COV_D)}x). O ICR cruza o covenant com receita ${sg(-slackPct(COV_I),1)} %; em −10 % o ICR vale ${f(icr(SH))}x e o DSCR, ${f(dscr(SH))}x.`,
      fn: api => {
        const xs = []; for (let x=-20; x<=10; x++) xs.push(x);
        return DL.C.lines({series:[
            {name:'ICR', pts:xs.map(x=>[x,icr(x)]), col:DL.SER[0]},
            {name:'DSCR', pts:xs.map(x=>[x,dscr(x)]), col:DL.SER[2]},
            {name:`covenant ICR ${f(COV_I)}x`, pts:[[-20,COV_I],[10,COV_I]], col:DL.SER[0], dash:[6,4], w:1.6},
            {name:`covenant DSCR ${f(COV_D)}x`, pts:[[-20,COV_D],[10,COV_D]], col:DL.SER[2], dash:[6,4], w:1.6}
          ], xmin:-20, xmax:10, ymin:0, ymax:3, xl:'variação da receita (%)', yl:'cobertura (x)', xf:v=>(v>0?'+':v<0?'−':'')+Math.abs(v), yf:v=>f(v,1), tf:v=>f(v,2)+'x',
          marks:[{x:SH,label:'choque −10 %'}],
          points:[{x:SH,y:icr(SH),label:`ICR ${f(icr(SH))}x`,dx:-8,dy:-10,align:'right'},{x:SH,y:dscr(SH),label:`DSCR ${f(dscr(SH))}x`,dx:8,dy:16,col:DL.SER[2]}]})(api);
      }},
    {name:'Amplificação do choque', prov:'calc', note:`<b>Cálculo exato</b> da queda do resultado para duas quedas de receita (−5 % e −10 %): LAJIR cai GAO vezes (${f(gao)}) e LAIR cai GAT vezes (${f(gat)}). Com −10 %, a receita perde 10 % e o LAIR, ${f(Math.abs(dL),1)} %. Os covenants do banco olham justamente essas linhas.`,
      fn: api => DL.C.bars({cats:['Receita','LAJIR (× GAO)','LAIR (× GAT)'], series:[{name:'receita −5 %', vals:[5,5*gao,5*gat], col:DL.SER[5]},{name:'receita −10 %', vals:[10,10*gao,10*gat], col:DL.SER[0]}], min:0, max:100, dec:1, unit:' %', labelAll:true, xl:'queda do resultado (%)', catHead:'Linha da DRE', axf:v=>api.nf(v,0),
        tipx:i=>['linha de partida do choque','GAO '+f(gao)+': custo fixo amplifica','GAT '+f(gat)+' = GAO × GAF: custo fixo e juros'][i]})(api)}
  ],
  cards:{
    oque:'<b>Alavancagem</b> mede o quanto uma estrutura de custos fixos amplifica a variação do resultado: operacional (GAO, custo fixo), financeira (GAF, juros) e total (GAT = GAO × GAF). É a base dos índices de cobertura (ICR, DSCR) usados em covenants.',
    intuicao:'Uma gangorra: o custo fixo é o apoio. Quanto mais perto o apoio fica da ponta, mais a queda de receita sacode o lucro.',
    quando:'Na análise de crédito de um tomador industrial ou com dívida alta, na definição de covenants e na simulação de cenários de queda de receita (teste de estresse do cliente).',
    limite:'GAO e GAF valem localmente: supõem custo variável proporcional e custo fixo constante, o que só vale numa faixa. O DSCR do exemplo usa EBITDA como proxy do caixa, ignorando imposto, capital de giro e investimentos. Covenants são uma regra de negociação, não uma medida de risco.',
    custo:'Esforço baixo: a DRE do tomador, a separação de custos fixos e variáveis e o cronograma da dívida. A parte difícil é separar fixo de variável com honestidade e escolher o cenário de choque.'
  },
  refs:[
    {k:'read', t:"Datar, S. M.; Rajan, M. V. (2018). Horngren's Cost Accounting: A Managerial Emphasis (16th ed.). Pearson."},
    {k:'read', t:'Damodaran, A. (2012). Investment Valuation: Tools and Techniques for Determining the Value of Any Asset (3rd ed.). Wiley.'}
  ],
  books:[['horngren','Alavancagem operacional e comportamento de custos'],['damodaran','Alavancagem financeira, cobertura de juros e risco de crédito'],['alexander','Cenários e testes de estresse em FP&A']]
});
})();
