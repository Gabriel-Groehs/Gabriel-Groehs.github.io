/* Risco de Crédito (guia, cap. 34) — método central: perda esperada EL = PD × LGD × EAD, do contrato ao capital IRB e ao ECL do IFRS 9.
   Exemplo ILUSTRATIVO: limite de R$ 1.000 mil com R$ 600 mil sacados (CCF 50% → EAD R$ 800 mil), grau 4 (PD 12m 2,0%), recuperações de R$ 232, 158 e 100 mil
   nos meses 6, 12 e 24 descontadas a 12% a.a. (LGD 45,0%). IRB fundacional (LGD 45%, M = 2,5, q = 99,9%); ECL com hazard constante de 2% a.a. e desconto de 12% a.a.
   Tudo sai das contas abaixo (conferido em Python). */
(function(){
const PD = .02, LIM = 1000, DRAWN = 600, CCF = .5, EIR = .12, M = 2.5, EL_CAP = 800;
const EAD = DRAWN + CCF*(LIM-DRAWN);
const REC = [[.5,232],[1,158],[2,100]];
const PVS = REC.map(([t,c]) => c/Math.pow(1+EIR,t)), PV = PVS.reduce((s,v) => s+v, 0), LGD = 1 - PV/EAD;
const LGDC = Math.round(LGD*1000)/1000;   /* 45,0% */
const EL = PD*LGDC*EAD*1000;
const GR = [.1,.4,1,2,5,12,30], GRADE = 3;
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const IRB = (pd, lgd=.45, mat=M) => {
  const w = (1-Math.exp(-50*pd))/(1-Math.exp(-50)), R = .12*w + .24*(1-w), b = Math.pow(.11852-.05478*Math.log(pd), 2);
  const k0 = lgd*(Phi((ninv(pd)+Math.sqrt(R)*ninv(.999))/Math.sqrt(1-R)) - pd);
  return {R, b, k0, K:k0*(1+(mat-2.5)*b)/(1-1.5*b)};
};
const IR = IRB(PD), CAPK = IR.K*EAD, RWA = 12.5*CAPK;
const surv = (h, t) => Math.pow(1-h, t);
const marg = (h, t) => surv(h,t-1) - surv(h,t);
const ecl = (h, t) => marg(h,t)*LGDC*EAD*1000/Math.pow(1+EIR,t);
const ECLT = [1,2,3,4,5].map(t => ecl(PD,t)), ECL12 = ECLT[0], ECLL = ECLT.reduce((s,v) => s+v, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const LOGIT = Math.log(PD/(1-PD));

DL.model({
  id:'cred', name:'Risco de Crédito', full:'PD, LGD, EAD, IRB e perda esperada no IFRS 9 numa linha de R$ 1 milhão',
  year:2003, authors:'Michael Gordy · Oldřich Vasicek · Robert Merton', venue:'Journal of Financial Intermediation (2003) · Risk (2002) · The Journal of Finance (1974)',
  fam:'m8', tipo:'rep', apps:['tab'],
  summary:'Uma linha de R$ 1 milhão com R$ 600 mil sacados vira EAD de R$ 800 mil; com PD de 2,0% e LGD de 45,0%, a perda esperada é R$ 7.200. O IRB pede R$ 73,5 mil de capital e o IFRS 9, R$ 6.429 de ECL.',
  diaTitle:'perda esperada PD×LGD×EAD, escala de ratings, LGD de recuperação, CCF, capital IRB e ECL do IFRS 9',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P1: PD por grau, escala log */
    const X1 = g => 365 + g*(230/6), Y1 = v => 190 - (Math.log10(v)+1.2)/(Math.log10(40)+1.2)*115;
    /* P4: K(PD) */
    const lo4 = Math.log10(.0003), hi4 = Math.log10(.3);
    const X4 = pd => 355 + (Math.log10(pd)-lo4)/(hi4-lo4)*245, Y4 = k => 470 - k/.2*120;
    const kpath = 'M' + Array.from({length:61}, (_,i) => { const pd = Math.pow(10, lo4+(hi4-lo4)*i/60); return X4(pd).toFixed(1) + ' ' + Y4(IRB(pd).K).toFixed(1); }).join(' L');
    const recB = []; REC.forEach(([t,c],i) => { recB.push(c, PVS[i]); });
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'PERDA ESPERADA · PD × LGD × EAD',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:56,w:68,h:46,t:pc(PD),sub:'PD 12 meses',s:0,n:0,badge:false,fs:15,fs2:10.5})}
    ${D.op({x:112,y:79,r:11,t:'×',s:0,n:0})}
    ${D.box({x:126,y:56,w:68,h:46,t:pc(LGD),sub:'LGD',s:0,n:0,badge:false,fs:15,fs2:10.5})}
    ${D.op({x:208,y:79,r:11,t:'×',s:0,n:0})}
    ${D.box({x:222,y:56,w:72,h:46,t:'R$ '+EL_CAP+' mil',sub:'EAD',s:0,n:0,badge:false,fs:13,fs2:10.5})}
    ${E_([[165,102],[165,132]],{s:0,n:0})}
    ${D.box({x:70,y:134,w:190,h:48,t:'EL = R$ '+fi(EL),sub:'perda esperada em 12 meses',s:0,n:0,badge:false,fs:16,fs2:10.5,c:'gold'})}
    ${D.txt(165,208,'EL = PD · LGD · EAD (o esperado)',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,226,'o inesperado pede capital (passo 5)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,246,'0,02 · 0,45 · 800.000 = R$ '+fi(EL),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,264,'limite 1.000 − sacado 600 = não usado 400',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'PD · ESCALA MESTRA DE RATINGS',s:1,n:1,hot:[1]})}
    ${hline(355,605,190,1)}
    ${D.curve('M' + GR.map((p,g) => X1(g).toFixed(1)+' '+Y1(p).toFixed(1)).join(' L'),{s:1,n:1,w:2.4})}
    ${GR.map((p,g) => dot(X1(g), Y1(p), 1, g===GRADE?6:3.5, g===GRADE?'#e0891f':undefined, g===GRADE?[1]:[]) + D.txt(X1(g), 204, String(g+1), {c:'tm',s:1,n:1,size:10.5}) + (g===GRADE?'':D.txt(X1(g), Y1(p)-9, f(p,1)+'%', {c:'tm',s:1,n:1,size:10}))).join('')}
    ${D.txt(X1(GRADE)-10,Y1(GR[GRADE])-10,'grau 4 · '+pc(PD),{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11,fill:'#c2640a'})}
    ${D.txt(480,222,'PD 12m por grau de rating (escala log)',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,240,'logit(PD) = ln[PD/(1−PD)] = β₀ + Σ βⱼxⱼ',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,257,'ln(0,02/0,98) = '+f(LOGIT,2)+' · odds 1 para 49',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,271,'escala mestra: agrupa PDs em graus',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'LGD · RECUPERAÇÃO DESCONTADA',s:2,n:2,hot:[2]})}
    ${hline(672,918,148,2)}
    ${D.bars({x:676,y:62,w:240,h:86,vals:recB,max:250,gap:5,s:2,n:2,vlabels:recB.map(v => f(v,0)),labels:['nom.','VP','nom.','VP','nom.','VP'],lsize:10,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(711,176,'mês 6',{c:'tmb',s:2,n:2,size:10.5})}${D.txt(796,176,'mês 12',{c:'tmb',s:2,n:2,size:10.5})}${D.txt(881,176,'mês 24',{c:'tmb',s:2,n:2,size:10.5})}
    ${D.txt(795,198,'R$ mil · VP = valor presente a 12%',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,218,'VP = '+PVS.map(v => f(v,1)).join(' + ')+' = '+f(PV,1)+' mil',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,238,'LGD = 1 − '+f(PV,1)+' / '+EL_CAP+' = '+pc(LGD),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,256,'workout: cobrança e venda de garantia',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,271,'custos entram como fluxo negativo',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'EAD · FATOR DE CONVERSÃO (CCF)',s:3,n:3,hot:[3]})}
    ${hline(40,290,462,3)}
    ${D.bars({x:50,y:342,w:230,h:120,vals:[DRAWN,LIM-DRAWN,EAD],max:1000,gap:22,s:3,n:3,vlabels:[String(DRAWN),String(LIM-DRAWN),String(EAD)],labels:['sacado','não sacado','EAD'],lsize:10.5,cols:i => i===2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(`M50 ${(462-120*LIM/1000).toFixed(1)} L280 ${(462-120*LIM/1000).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.2})}
    ${D.txt(52,462-120*LIM/1000-5,'limite 1.000',{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.txt(165,490,'R$ mil · CCF: parte do não usado que é sacada',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,508,'EAD = 600 + 50% · (1.000 − 600)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,526,'= R$ '+EAD+' mil',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(165,543,'perto do default o cliente saca o limite',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'IRB · CAPITAL K(PD)',s:4,n:4,hot:[4]})}
    ${hline(355,602,470,4)}
    ${D.curve(kpath,{s:4,n:4,w:2.6})}
    ${[.001,.01,.1].map(p => D.txt(X4(p),484,pc(p,p<.01?1:0),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(`M${X4(PD).toFixed(1)} 470 L${X4(PD).toFixed(1)} ${Y4(IR.K).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.2})}
    ${dot(X4(PD), Y4(IR.K), 4, 5, undefined, [4])}
    ${D.txt(X4(PD)-8,Y4(IR.K)-10,'K = '+pc(IR.K,2),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(358,326,'K por unidade de EAD · LGD 45% · M = 2,5 · q = 99,9%',{c:'t2',a:'start',s:4,n:4,size:10})}
    ${D.txt(480,505,'R = '+pc(IR.R)+' · b = '+f(IR.b,3)+' · PD em escala log',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,522,'capital = K · EAD = R$ '+f(CAPK,1)+' mil',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,539,'RWA = 12,5 · K · EAD = R$ '+f(RWA,1)+' mil',{c:'t2',s:4,n:4,hot:[4],size:10.5})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'IFRS 9 · ECL POR ESTÁGIO',s:5,n:5,hot:[5]})}
    ${hline(672,918,450,5)}
    ${D.bars({x:676,y:340,w:240,h:110,vals:ECLT,max:7000,gap:10,s:5,n:5,vlabels:ECLT.map(v => fi(v)),labels:[1,2,3,4,5].map(t => pc(marg(PD,t),2)),lsize:10,cols:i => i===0 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(795,325,'ECL por ano (R$) · rótulo: PD marginal do ano',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,478,'estágio 1: 12 meses = R$ '+fi(ECL12),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,496,'estágio 2: vida (5 anos) = R$ '+fi(ECLL)+' ('+f(ECLL/ECL12,1)+'×)',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,514,'ECL = Σ PDₜ · LGD · EAD · DFₜ',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,532,'hazard 2% a.a. · desconto 12% · EAD constante',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Perda esperada', d:'$EL=PD\\cdot LGD\\cdot EAD$', cap:'A perda esperada de um crédito é PD × LGD × EAD. Numa linha de R$ 1 milhão com EAD de R$ 800 mil, PD de 2,0% e LGD de 45,0%, a EL de 12 meses é R$ 7.200. Esse é o esperado: o inesperado pede capital.',
      ex:'0{,}02\\cdot'+tx(LGDC,2)+'\\cdot800.000='+fi(EL)},
    {t:'PD por rating', d:'$\\mathrm{logit}(PD)=\\beta_0+\\sum\\beta_jx_j$', cap:'A PD vem de um modelo logístico e é agrupada numa escala mestra de ratings. O cliente está no grau 4, com PD de 2,0% em 12 meses, ou chance de 1 para 49: o logit é −3,89.',
      ex:'\\ln\\tfrac{0{,}02}{0{,}98}='+tx(LOGIT,2)},
    {t:'LGD de recuperação', d:'$LGD=1-\\mathrm{VP}/EAD$', cap:'A LGD de workout desconta as recuperações à taxa efetiva de 12%: R$ 232, 158 e 100 mil nos meses 6, 12 e 24 valem R$ 440,0 mil hoje. Sobre uma EAD de R$ 800 mil, a LGD é 45,0%.',
      ex:'1-\\tfrac{'+tx(PV,1)+'}{800}='+tx(LGDC,3)},
    {t:'EAD e CCF', d:'$EAD=D+CCF\\,(L-D)$', cap:'A EAD soma o sacado (R$ 600 mil) à parcela do limite não usado que será sacada até o default. Com CCF de 50% sobre R$ 400 mil, entram R$ 200 mil e a EAD fica em R$ 800 mil.',
      ex:'600+0{,}5\\,(1000-600)=800'},
    {t:'Capital IRB', d:'$K=LGD\\,[\\Phi(\\cdot)-PD]\\cdot\\text{prazo}$', cap:'O IRB mede o capital pelo quantil de 99,9% da perda de Vasicek, com correlação R = 16,4% e ajuste de prazo. Resulta K = 9,19% da EAD: R$ 73,5 mil de capital, ou RWA de R$ 918,8 mil.',
      ex:'12{,}5\\cdot'+tx(IR.K,4)+'\\cdot800='+tx(RWA,1)},
    {t:'ECL do IFRS 9', d:'$ECL=\\sum PD_t\\,LGD\\,EAD\\,DF_t$', cap:'No IFRS 9 a perda é descontada e depende do estágio: no estágio 1, ECL de 12 meses = R$ 6.429. Se o risco sobe (estágio 2), vale a perda de vida inteira: R$ 25.050 em 5 anos, 3,9 vezes mais.',
      ex:'ECL_{12m}='+fi(ECL12)+',\\ ECL_{vida}='+fi(ECLL), ms:5400}
  ],
  fm:[
    {n:0, tex:'EL=PD\\cdot LGD\\cdot EAD', lbl:'perda esperada de um contrato'},
    {n:1, tex:'\\mathrm{logit}(PD)=\\ln\\dfrac{PD}{1-PD}=\\beta_0+\\sum_j\\beta_jx_j', lbl:'modelo logístico de PD'},
    {n:2, tex:'LGD=1-\\dfrac{1}{EAD}\\sum_t\\dfrac{R_t}{(1+r)^{t}}', lbl:'LGD de workout: recuperações descontadas à EIR'},
    {n:3, tex:'EAD=D+CCF\\cdot(L-D)', lbl:'exposição no default: sacado + CCF do não usado'},
    {n:4, tex:'K=LGD\\Big[\\Phi\\Big(\\tfrac{\\Phi^{-1}(PD)+\\sqrt R\\,\\Phi^{-1}(0{,}999)}{\\sqrt{1-R}}\\Big)-PD\\Big]', lbl:'capital IRB (× ajuste de prazo); RWA = 12,5·K·EAD'},
    {n:5, tex:'ECL=\\sum_{t}PD_t^{marg}\\cdot LGD\\cdot EAD_t\\cdot\\dfrac{1}{(1+r)^{t}}', lbl:'ECL: 12 meses (estágio 1) ou vida inteira (estágio 2)'}
  ],
  charts:[
    {name:'Capital IRB × PD', prov:'calc', note:'Exigência de capital K por unidade de EAD na fórmula IRB (LGD 45%, M = 2,5 anos, quantil 99,9%) em função da PD. Cresce com a PD, mas bem menos que proporcionalmente: a correlação cai quando a PD sobe.',
      fn: api => {
        const pts = []; for (let i=0;i<=70;i++){ const lg = Math.log10(.0003) + (Math.log10(.3)-Math.log10(.0003))*i/70, pd = Math.pow(10, lg); pts.push([Math.round(1000*100*pd)/1000, 100*IRB(pd).K]); }
        return DL.C.lines({xmin:.03, xmax:30, ymin:0, ymax:22, xlog:true, xl:'PD (%) · escala log', yl:'K (% da EAD)', xt:[.03,.1,.3,1,3,10,30], yt:[0,5,10,15,20], xf:v => String(v).replace('.',','), tf:v => api.nf(v,2)+'%',
          series:[{name:'K(PD), LGD 45%', pts, col:DL.SER[0], w:2.6}], marks:[{x:2, label:'PD 2%'}], dur:2400})(api);
      }},
    {name:'ECL acumulada × horizonte', prov:'calc', note:'ECL descontada acumulada, em R$, para o contrato do exemplo com PD de 1%, 2% e 4% ao ano. Em 1 ano é o estágio 1; ao fim de 5 anos, com PD de 2%, chega a R$ 25.050.',
      fn: api => {
        const ser = [[.01,DL.SER[5],'PD 1%'],[.02,DL.SER[0],'PD 2%'],[.04,DL.SER[4],'PD 4%']].map(([h,col,name]) => { let a = 0; const pts = [[0,0]]; for (let t=1;t<=5;t++){ a += ecl(h,t); pts.push([t, a]); } return {name, pts, col, w:2.6}; });
        return DL.C.lines({xmin:0, xmax:5, ymin:0, ymax:50000, xl:'horizonte (anos)', yl:'ECL acumulada (R$)', xt:[0,1,2,3,4,5], yt:[0,10000,20000,30000,40000,50000], xf:v => String(v), tf:v => api.nf(v,0), l:56,
          series:ser, marks:[{x:1, label:'estágio 1'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Decompõe a perda de crédito em PD, LGD e EAD, e transforma essa perda esperada em provisão (IFRS 9) e em capital regulatório (IRB, quantil de 99,9%).',
    intuicao:'A provisão cobre o que se espera perder; o capital cobre o que pode dar muito errado. A mesma PD, LGD e EAD alimentam os dois.',
    quando:'Concessão e precificação, provisão por estágio no IFRS 9, cálculo de RWA e testes de estresse da carteira de crédito.',
    limite:'PD, LGD e EAD são estimativas com erro e ciclo; a fórmula IRB supõe um fator sistemático e carteira granular, e o estágio 2 depende da definição de aumento significativo de risco.',
    custo:'A fórmula do capital é fechada e barata; o custo está em calibrar PD, LGD e CCF com histórico longo e em projetar PD por prazo.'
  },
  refs:[
    {k:'paper', t:'Gordy, M. B. (2003). A risk-factor model foundation for ratings-based bank capital rules. Journal of Financial Intermediation, 12(3), 199–232.', u:'https://doi.org/10.1016/s1042-9573(03)00040-8'},
    {k:'paper', t:'Merton, R. C. (1974). On the pricing of corporate debt: the risk structure of interest rates. The Journal of Finance, 29(2), 449–470.', u:'https://doi.org/10.1111/j.1540-6261.1974.tb03058.x'},
    {k:'read', t:'IASB (2014). IFRS 9 Financial Instruments. International Accounting Standards Board.'}
  ],
  books:[]
});
})();
