/* Inferência Causal (guia, cap. 32) — efeito de um aumento de limite de crédito (D) sobre a inadimplência em 12 meses (Y, em %).
   População ILUSTRATIVA de 10.000 clientes: X = score (alto 6.000 · baixo 4.000); o aumento é oferecido a 70% dos de score alto e a 20% dos de score baixo;
   inadimplência sem aumento 2% (alto) e 10% (baixo); efeito verdadeiro +1,0 p.p. nos dois estratos. A diferença de médias dá −2,84 p.p. (viés de seleção).
   Backdoor, IPW de Hájek, AIPW (2×2 de dupla robustez), DML (resíduo sobre resíduo) e diferenças em diferenças (4,0→5,8 contra 3,5→4,3). Valores populacionais, conferidos em Python. */
(function(){
const NX = {A:6000, B:4000}, E = {A:.7, B:.2}, Y0 = {A:2, B:10}, TAU = 1;
const N = NX.A + NX.B;
const CELLS = [];  /* [estrato, d, contagem, média de Y] */
['A','B'].forEach(x => { CELLS.push([x, 1, NX[x]*E[x], Y0[x]+TAU]); CELLS.push([x, 0, NX[x]*(1-E[x]), Y0[x]]); });
const nD = d => CELLS.filter(c => c[1]===d).reduce((s,c) => s+c[2], 0);
const mD = d => CELLS.filter(c => c[1]===d).reduce((s,c) => s+c[2]*c[3], 0)/nD(d);
const MT = mD(1), MC = mD(0), NAIVE = MT - MC;
const ADJ = ['A','B'].reduce((s,x) => s + NX[x]/N*((Y0[x]+TAU)-Y0[x]), 0);
const W = (x, d, e=E) => d ? 1/e[x] : 1/(1-e[x]);
const ipwArm = d => { let a = 0, b = 0; CELLS.filter(c => c[1]===d).forEach(c => { a += c[2]*c[3]*W(c[0],d); b += c[2]*W(c[0],d); }); return a/b; };
const IPW1 = ipwArm(1), IPW0 = ipwArm(0);
const mu1 = {A:Y0.A+TAU, B:Y0.B+TAU}, mu0 = {A:Y0.A, B:Y0.B};
const mu1w = {A:MT, B:MT}, mu0w = {A:MC, B:MC}, ew = {A:.5, B:.5};
const aipw = (eh, m1, m0) => CELLS.reduce((s,[x,d,c,y]) => s + c*((m1[x]-m0[x]) + (d ? (y-m1[x])/eh[x] : 0) - (d ? 0 : (y-m0[x])/(1-eh[x]))), 0)/N;
const AIPW = [aipw(E,mu1,mu0), aipw(ew,mu1,mu0), aipw(E,mu1w,mu0w), aipw(ew,mu1w,mu0w)];
const ELL = {A:E.A*(Y0.A+TAU)+(1-E.A)*Y0.A, B:E.B*(Y0.B+TAU)+(1-E.B)*Y0.B};
const RES = CELLS.map(([x,d,c,y]) => ({x, d, c, dt:d-E[x], yt:y-ELL[x]}));
const DML = RES.reduce((s,r) => s + r.c*r.dt*r.yt, 0)/RES.reduce((s,r) => s + r.c*r.dt*r.dt, 0);
const DID = {tp:4.0, tq:5.8, cp:3.5, cq:4.3};
const DIDE = (DID.tq-DID.tp) - (DID.cq-DID.cp), CF = DID.tp + (DID.cq-DID.cp);
const naiveE0 = e0 => { const e = {A:E.A, B:e0}; let nt = 0, st = 0, nc = 0, sc = 0; ['A','B'].forEach(x => { nt += NX[x]*e[x]; st += NX[x]*e[x]*(Y0[x]+TAU); nc += NX[x]*(1-e[x]); sc += NX[x]*(1-e[x])*Y0[x]; }); return st/nt - sc/nc; };
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const sg = (v, d=2) => (v>0?'+':'') + f(v, d);
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

DL.model({
  id:'causal', name:'Inferência Causal', full:'Viés de seleção, IPW, AIPW, DML e diferenças em diferenças num aumento de limite',
  year:2018, authors:'V. Chernozhukov et al. · Donald Rubin · P. Rosenbaum · J. Robins, A. Rotnitzky & L. Zhao', venue:'The Econometrics Journal (2018) · J. Educational Psychology (1974) · Biometrika (1983) · JASA (1994)',
  fam:'m8', tipo:'rep', apps:['tab'],
  summary:'O banco aumenta o limite de quem tem score alto e a diferença de médias mostra −2,84 p.p. de inadimplência, quando o efeito real é +1,00. Backdoor, IPW, AIPW, DML e DiD recuperam o sinal certo.',
  diaTitle:'DAG e viés de seleção, ajuste backdoor, IPW, AIPW duplamente robusto, DML e diferenças em diferenças',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P4: resíduos */
    const X4 = v => 365 + (v+1)/2*230, Y4 = v => 430 - v*58;
    /* P5: DiD */
    const X5 = t => t ? 850 : 705, Y5 = v => 482 - (v-3)/3*125;
    const lab = ['T·A','C·A','T·B','C·B'];
    const cnt = CELLS.map(c => c[2]);
    const pse = CELLS.map(c => c[2]*W(c[0],c[1]));
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'GRAFO CAUSAL · VIÉS DE SELEÇÃO',s:0,n:0,hot:[0]})}
    ${D.box({x:130,y:52,w:70,h:38,t:'X',sub:'score',s:0,n:0,badge:false,c:'soft'})}
    ${D.box({x:32,y:140,w:96,h:38,t:'D',sub:'limite maior',s:0,n:0,badge:false,fs2:10.5})}
    ${D.box({x:202,y:140,w:92,h:38,t:'Y',sub:'default 12m',s:0,n:0,badge:false,fs2:10.5})}
    ${E_([[150,90],[150,112],[80,112],[80,140]],{s:0,n:0})}
    ${E_([[180,90],[180,112],[252,112],[252,140]],{s:0,n:0})}
    ${E_([[128,159],[202,159]],{s:0,n:0,label:'τ',lx:165,ly:150})}
    ${D.txt(165,196,'D ← X → Y: caminho aberto (confusão)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,224,'ingênuo: 4,28% − 7,12% = '+f(NAIVE,2)+' p.p.',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,242,'verdade (ATE): '+sg(TAU,2)+' p.p. · viés de seleção '+f(NAIVE-TAU,2),{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,260,'E[Y|D=1] − E[Y|D=0] = ATT + viés de seleção',{c:'t2',s:0,n:0,size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'AJUSTE BACKDOOR POR ESTRATO',s:1,n:1,hot:[1]})}
    ${hline(355,605,170,1)}
    ${D.bars({x:360,y:72,w:240,h:98,vals:[2,3,10,11],max:12,gap:8,s:1,n:1,vlabels:['2,0%','3,0%','10,0%','11,0%'],labels:['ctrl.','trat.','ctrl.','trat.'],lsize:10.5,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(420,200,'X alto (60%)',{c:'tm',s:1,n:1,size:10.5})}
    ${D.txt(540,200,'X baixo (40%)',{c:'tm',s:1,n:1,size:10.5})}
    ${D.txt(480,218,'dentro de cada estrato: +1,0 p.p. (3,0−2,0 e 11,0−10,0)',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,236,'tratados: 16% de X baixo · controles: 64%',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,254,'ATE = 0,6 · 1,0 + 0,4 · 1,0 = '+sg(ADJ,2)+' p.p.',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,270,'Σₓ P(x)[E(Y|D=1,x) − E(Y|D=0,x)]',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'IPW · PSEUDO-POPULAÇÃO',s:2,n:2,hot:[2]})}
    ${D.txt(731,58,'contratos reais',{c:'tm',s:2,n:2,size:10.5})}${D.txt(859,58,'ponderados por 1/ê',{c:'tm',s:2,n:2,size:10.5})}
    ${hline(672,918,148,2)}
    ${D.bars({x:672,y:68,w:118,h:80,vals:cnt,max:6500,gap:4,s:2,n:2,labels:lab,lsize:10,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.bars({x:800,y:68,w:118,h:80,vals:pse,max:6500,gap:4,s:2,n:2,labels:lab,lsize:10,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(795,182,'peso: '+CELLS.map(c => f(W(c[0],c[1]),2)).join(' · '),{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,200,'T = tratado · C = controle · A/B = score',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,222,'médias ponderadas: '+f(IPW1,2)+'% − '+f(IPW0,2)+'%',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,242,'ATE = '+sg(IPW1-IPW0,2)+' p.p.',{c:'tmb',s:2,n:2,hot:[2],size:12})}
    ${D.txt(795,260,'cada braço vira 6.000 + 4.000: X balanceado',{c:'t2',s:2,n:2,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'AIPW · DUPLA ROBUSTEZ',s:3,n:3,hot:[3]})}
    ${D.txt(144,342,'resultado certo',{c:'tm',s:3,n:3,size:10})}${D.txt(248,342,'resultado errado',{c:'tm',s:3,n:3,size:10})}
    ${D.txt(56,386,'ê certo',{c:'tm',s:3,n:3,size:10.5})}${D.txt(56,450,'ê errado',{c:'tm',s:3,n:3,size:10.5})}
    ${AIPW.map((v,i) => D.box({x:i%2?200:96,y:i<2?352:416,w:96,h:52,t:sg(v,2),sub:i===3?'viés '+f(v-TAU,2):'viés 0,00',s:3,n:3,badge:false,c:i===3?'gold':'soft',fs:15,fs2:10.5})).join('')}
    ${D.txt(165,496,'certo se ê OU o resultado estiver certo',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,513,'ê errado: 50% fixo · resultado: média do braço',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,530,'valores em p.p. · verdade = +1,00',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,545,'só o canto "ambos errados" quebra: −2,84',{c:'t2',s:3,n:3,hot:[3],size:10.5})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'DML · RESÍDUO SOBRE RESÍDUO',s:4,n:4,hot:[4]})}
    ${D.box({x:352,y:322,w:118,h:30,t:'I₁: treina ℓ e m',s:4,n:4,badge:false,c:'soft',fs:11.5})}
    ${D.box({x:490,y:322,w:118,h:30,t:'I₂: resíduos',s:4,n:4,badge:false,c:'soft',fs:11.5})}
    ${E_([[470,337],[490,337]],{s:4,n:4})}
    ${D.curve(`M365 ${Y4(0).toFixed(1)} L595 ${Y4(0).toFixed(1)}`,{s:4,n:4,w:1,col:'#b9c3ce'})}
    ${D.curve(`M${X4(0).toFixed(1)} 364 L${X4(0).toFixed(1)} 496`,{s:4,n:4,w:1,col:'#b9c3ce'})}
    ${D.curve(`M${X4(-1).toFixed(1)} ${Y4(-1).toFixed(1)} L${X4(1).toFixed(1)} ${Y4(1).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.6})}
    ${RES.map((r,i) => { const rad = 3 + 11*Math.sqrt(r.c/4200), up = i===2; return dot(X4(r.dt), Y4(r.yt), 4, rad, undefined, [4]) + D.txt(up ? X4(r.dt)-rad-3 : X4(r.dt)+rad+2, up ? Y4(r.yt)-rad+1 : Y4(r.yt)+rad+9, (r.d?'trat. ':'ctrl. ')+(r.x==='A'?'alto':'baixo'), {c:'tm',a:up?'end':'start',s:4,n:4,size:10}); }).join('')}
    ${D.txt(480,510,'D̃ = D − ê(X) · Ỹ = Y − ℓ(X)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,526,'θ = Σ D̃Ỹ / Σ D̃² = '+f(DML,2),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,542,'ℓ = '+f(ELL.A,2)+'% (A), '+f(ELL.B,2)+'% (B) · área ∝ contratos',{c:'t2',s:4,n:4,size:10.5})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'DIFERENÇAS EM DIFERENÇAS',s:5,n:5,hot:[5]})}
    ${hline(672,918,490,5)}
    ${D.curve(`M${X5(0)} ${Y5(DID.tp).toFixed(1)} L${X5(1)} ${Y5(DID.tq).toFixed(1)}`,{s:5,n:5,w:2.8})}
    ${D.curve(`M${X5(0)} ${Y5(DID.cp).toFixed(1)} L${X5(1)} ${Y5(DID.cq).toFixed(1)}`,{s:5,n:5,w:2.4,col:'#7d8b9b'})}
    ${D.curve(`M${X5(0)} ${Y5(DID.tp).toFixed(1)} L${X5(1)} ${Y5(CF).toFixed(1)}`,{c:'dash',s:5,n:5,w:1.8})}
    ${D.curve(`M${X5(1)+12} ${Y5(CF).toFixed(1)} L${X5(1)+12} ${Y5(DID.tq).toFixed(1)}`,{s:5,n:5,w:2.4,col:'#c2416b'})}
    ${[[0,DID.tp],[1,DID.tq],[0,DID.cp],[1,DID.cq]].map(([t,v],i) => dot(X5(t),Y5(v),5,4.5,i>1?'#7d8b9b':undefined,[5])).join('')}
    ${D.txt(X5(0)-9,Y5(DID.tp)-6,f(DID.tp,1)+'%',{c:'tmb',a:'end',s:5,n:5,size:11})}
    ${D.txt(X5(1)-9,Y5(DID.tq)-6,f(DID.tq,1)+'%',{c:'tmb',a:'end',s:5,n:5,size:11})}
    ${D.txt(X5(0)-9,Y5(DID.cp)+14,f(DID.cp,1)+'%',{c:'t2',a:'end',s:5,n:5,size:11})}
    ${D.txt(X5(1)-9,Y5(DID.cq)+14,f(DID.cq,1)+'%',{c:'t2',a:'end',s:5,n:5,size:11})}
    ${D.txt(X5(1)+18,(Y5(CF)+Y5(DID.tq))/2+4,'τ = '+f(DIDE,1),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5,fill:'#c2416b'})}
    ${D.txt(X5(1)-9,Y5(CF)+14,'cf. '+f(CF,1)+'%',{c:'tm',a:'end',s:5,n:5,size:10.5})}
    ${D.txt(X5(0),504,'antes',{c:'tm',s:5,n:5,size:10.5})}${D.txt(X5(1),504,'depois',{c:'tm',s:5,n:5,size:10.5})}
    ${D.txt(795,328,'azul: região com aumento · cinza: sem',{c:'t2',s:5,n:5,size:10.5})}${D.txt(795,342,'tracejado: contrafactual do tratado (cf.)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,524,'DiD = (5,8 − 4,0) − (4,3 − 3,5) = '+sg(DIDE,1)+' p.p.',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,541,'supõe tendências paralelas sem o aumento',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Viés de seleção', d:'$E[Y|D=1]-E[Y|D=0]$', cap:'O limite maior foi oferecido a quem tem score alto, que já inadimple menos. A diferença de médias dá −2,84 p.p. e sugere que o limite protege, mas o efeito real é +1,00 p.p.: o score confunde.',
      ex:'4{,}28-7{,}12='+tx(NAIVE,2)+'\\ \\text{p.p.}'},
    {t:'Ajuste backdoor', d:'$\\sum_x P(x)\\,\\Delta(x)$', cap:'Comparando dentro de cada estrato de score, o aumento de limite eleva a inadimplência em 1,0 p.p. nos dois. Ponderando pelos pesos populacionais 60/40, o ATE é +1,00 p.p., e o viés de seleção desaparece.',
      ex:'0{,}6\\cdot1+0{,}4\\cdot1='+tx(ADJ,2)},
    {t:'IPW', d:'$\\hat\\tau=\\bar Y_1^{w}-\\bar Y_0^{w}$', cap:'O escore de propensão ê(x) é a chance de receber o aumento (70% e 20%). Ponderar por 1/ê reconstrói uma pseudo-população em que score e tratamento são independentes: 6,20% menos 5,20% dá +1,00.',
      ex:'6{,}20-5{,}20='+tx(IPW1-IPW0,2)},
    {t:'AIPW', d:'$\\hat\\mu_1-\\hat\\mu_0+\\text{correção}$', cap:'O AIPW soma a previsão do resultado a um termo de correção ponderado por 1/ê. Acerta se o modelo de propensão ou o de resultado estiver certo; só erra quando os dois falham (−2,84).',
      ex:'\\hat\\tau_{AIPW}='+tx(AIPW[1],2)+'\\ (\\hat e\\ \\text{errado})'},
    {t:'DML', d:'$\\hat\\theta=\\sum\\tilde D\\tilde Y/\\sum\\tilde D^2$', cap:'O double machine learning remove X de D e de Y com aprendizes flexíveis, em amostras cruzadas, e regride resíduo sobre resíduo. Aqui os quatro grupos caem sobre a reta de inclinação 1,00.',
      ex:'\\hat\\theta='+tx(DML,2)},
    {t:'Dif. em diferenças', d:'$(\\bar Y_{1,1}-\\bar Y_{1,0})-(\\bar Y_{0,1}-\\bar Y_{0,0})$', cap:'Com dados antes e depois, a região tratada vai de 4,0% a 5,8% e a de controle de 3,5% a 4,3%. Descontar a tendência comum (+0,8) deixa o efeito de +1,0 p.p., sob a hipótese de tendências paralelas.',
      ex:'(5{,}8-4{,}0)-(4{,}3-3{,}5)='+tx(DIDE,1), ms:5400}
  ],
  fm:[
    {n:0, tex:'E[Y|D=1]-E[Y|D=0]=\\tau_{ATT}+\\big(E[Y(0)|D=1]-E[Y(0)|D=0]\\big)', lbl:'diferença ingênua = efeito + viés de seleção'},
    {n:1, tex:'\\tau_{ATE}=\\sum_x P(x)\\big[E(Y|D{=}1,x)-E(Y|D{=}0,x)\\big]', lbl:'fórmula de ajuste (backdoor)'},
    {n:2, tex:'\\hat\\tau_{IPW}=\\frac{\\sum D_iY_i/\\hat e_i}{\\sum D_i/\\hat e_i}-\\frac{\\sum (1-D_i)Y_i/(1-\\hat e_i)}{\\sum (1-D_i)/(1-\\hat e_i)}', lbl:'IPW de Hájek'},
    {n:3, tex:'\\hat\\tau=\\tfrac1n\\sum\\big[\\hat\\mu_1-\\hat\\mu_0+\\tfrac{D(Y-\\hat\\mu_1)}{\\hat e}-\\tfrac{(1-D)(Y-\\hat\\mu_0)}{1-\\hat e}\\big]', lbl:'AIPW: consistente se ê ou μ̂ estiver certo'},
    {n:4, tex:'\\hat\\theta=\\dfrac{\\sum\\tilde D_i\\tilde Y_i}{\\sum\\tilde D_i^{2}},\\quad \\tilde D=D-\\hat m(X),\\ \\tilde Y=Y-\\hat\\ell(X)', lbl:'DML no modelo parcialmente linear'},
    {n:5, tex:'\\hat\\tau_{DiD}=(\\bar Y_{T,1}-\\bar Y_{T,0})-(\\bar Y_{C,1}-\\bar Y_{C,0})', lbl:'diferenças em diferenças'}
  ],
  charts:[
    {name:'Viés de seleção × propensão', prov:'calc', note:'Diferença ingênua de médias quando a propensão do estrato de score baixo e(B) varia de 5% a 95%, com e(A) = 70%. Só é igual ao efeito (+1,00) quando e(B) = e(A).',
      fn: api => {
        const pts = []; for (let i=0;i<=45;i++){ const e0 = .05 + .9*i/45; pts.push([Math.round(e0*1000)/10, naiveE0(e0)]); }
        return DL.C.lines({xmin:5, xmax:95, ymin:-4, ymax:4, xl:'propensão no score baixo e(B) (%)', yl:'diferença de médias (p.p.)', xt:[5,20,35,50,70,95], yt:[-4,-2,0,1,2,4], xf:v => String(v), tf:v => api.nf(v,2),
          series:[{name:'diferença ingênua', pts, col:DL.SER[4], w:2.6},{name:'efeito verdadeiro +1,00', pts:[[5,TAU],[95,TAU]], col:DL.SER[0], w:2, dash:[5,4]}], marks:[{x:20, label:'e(B) = 20%'},{x:70, label:'e(A)'}], dur:2400})(api);
      }},
    {name:'Pesos do IPW × propensão', prov:'calc', note:'Peso 1/e do tratado e 1/(1−e) do controle em função da propensão. Perto de 0 ou 1 os pesos explodem, o que torna o IPW instável sem positividade (0 < e < 1).',
      fn: api => {
        const A = [], B = []; for (let i=0;i<=40;i++){ const e = .05 + .9*i/40; A.push([Math.round(e*1000)/10, Math.min(20, 1/e)]); B.push([Math.round(e*1000)/10, Math.min(20, 1/(1-e))]); }
        return DL.C.lines({xmin:5, xmax:95, ymin:0, ymax:20, xl:'propensão ê (%)', yl:'peso', xt:[5,20,35,50,65,80,95], yt:[0,5,10,15,20], xf:v => String(v), tf:v => api.nf(v,2), l:44,
          series:[{name:'tratado 1/ê', pts:A, col:DL.SER[0], w:2.6},{name:'controle 1/(1−ê)', pts:B, col:DL.SER[5], w:2.6}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Separa efeito de associação: com resultados potenciais, grafos e estimadores (backdoor, IPW, AIPW, DML, DiD), recupera o efeito de uma decisão a partir de dados observacionais.',
    intuicao:'Quem recebe o limite maior não é quem não recebe. Comparar dentro do mesmo perfil, ou reponderar, tira o viés de seleção.',
    quando:'Avaliar política de crédito, cobrança, renegociação e ofertas quando não há teste aleatório, mas há bons controles e dados antes e depois.',
    limite:'Exige ignorabilidade condicional (sem confundidor oculto), positividade e, no DiD, tendências paralelas. Nenhum estimador corrige o que não foi observado.',
    custo:'Barato com poucos controles; o DML pede aprendizes flexíveis e amostras cruzadas (K ajustes), e o IPW exige cuidado com pesos extremos.'
  },
  refs:[
    {k:'paper', t:'Chernozhukov, V.; Chetverikov, D.; Demirer, M.; Duflo, E.; Hansen, C.; Newey, W.; Robins, J. (2018). Double/debiased machine learning for treatment and structural parameters. The Econometrics Journal, 21(1), C1–C68.', u:'https://doi.org/10.1111/ectj.12097'},
    {k:'paper', t:'Rubin, D. B. (1974). Estimating causal effects of treatments in randomized and nonrandomized studies. Journal of Educational Psychology, 66(5), 688–701.', u:'https://doi.org/10.1037/h0037350'},
    {k:'paper', t:'Rosenbaum, P. R.; Rubin, D. B. (1983). The central role of the propensity score in observational studies for causal effects. Biometrika, 70(1), 41–55.', u:'https://doi.org/10.1093/biomet/70.1.41'},
    {k:'paper', t:'Robins, J. M.; Rotnitzky, A.; Zhao, L. P. (1994). Estimation of regression coefficients when some regressors are not always observed. Journal of the American Statistical Association, 89(427), 846–866.', u:'https://doi.org/10.1080/01621459.1994.10476818'}
  ],
  books:[]
});
})();
