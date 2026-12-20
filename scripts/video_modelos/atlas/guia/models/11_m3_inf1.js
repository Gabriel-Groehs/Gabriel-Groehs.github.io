/* Inferência I (guia, cap. 11) — máxima verossimilhança da PD de uma carteira: d = 32 defaults em n = 1.000 contratos,
   parâmetro θ = logit(p), escore U(θ) = d − n·σ(θ), informação de Fisher I(θ) = n·σ(1−σ), Newton–Raphson a partir de PD = 10%,
   erro-padrão 1/√I e intervalo de Wald (direto e via logit). Tudo sai das contas abaixo (conferido em Python). */
(function(){
const N = 1000, DD = 32, PH = DD/N, TH = Math.log(PH/(1-PH));
const sig = t => 1/(1+Math.exp(-t));
const LL = t => DD*t - N*Math.log(1+Math.exp(t));
const UU = t => DD - N*sig(t);
const II = t => N*sig(t)*(1-sig(t));
const LMAX = LL(TH), IH = II(TH), SETH = 1/Math.sqrt(IH), SEP = Math.sqrt(PH*(1-PH)/N);
const NW = []; { let t = Math.log(.1/.9); for (let k=0;k<5;k++){ const U = UU(t), I = II(t); NW.push({k, t, p:sig(t), U, I, e:Math.abs(t-TH)}); t += U/I; } }
const WLO = PH-1.96*SEP, WHI = PH+1.96*SEP, LLO = sig(TH-1.96*SETH), LHI = sig(TH+1.96*SETH);
const lg = Array.from({length:N+2}, (_,i) => 0); for (let i=1;i<=N+1;i++) lg[i] = lg[i-1] + Math.log(i);   // lg[i] = ln(i!)
const pmf = k => Math.exp(lg[N] - lg[k] - lg[N-k] + k*Math.log(PH) + (N-k)*Math.log(1-PH));
const SD = Math.sqrt(N*PH*(1-PH)), nrm = k => Math.exp(-Math.pow(k-N*PH,2)/(2*SD*SD))/(SD*Math.sqrt(2*Math.PI));
let P20 = 0; for (let k=0;k<=20;k++) P20 += pmf(k);
const Phi = z => .5*(1+erf(z/Math.SQRT2));
function erf(x){ const t = 1/(1+.3275911*Math.abs(x)), y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - .284496736)*t + .254829592)*t*Math.exp(-x*x); return x >= 0 ? y : -y; }
const N20 = Phi((20.5-N*PH)/SD);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const path = (fn, a, b, m, X, Y) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X(t).toFixed(1) + ' ' + Y(fn(t)).toFixed(1); }).join(' L');
/* 32 posições de default (LCG fixo) na grade 50×20 */
const DEF = new Set(); { let s = 7; while (DEF.size < DD){ s = (s*1664525 + 1013904223) >>> 0; DEF.add(s % N); } }

DL.model({
  id:'inf1', name:'Inferência I', full:'Máxima verossimilhança: escore, informação de Fisher e Newton–Raphson',
  authors:'Ronald A. Fisher', venue:'Philosophical Transactions of the Royal Society A', year:1922,
  fam:'m3', tipo:'rep', apps:['tab'],
  summary:'Com 32 defaults em 1.000 contratos, a máxima verossimilhança estima a PD em 3,20%. Newton–Raphson acha o máximo em 4 passos e a informação de Fisher dá o erro-padrão: 0,56 ponto percentual.',
  diaTitle:'verossimilhança, escore, Newton–Raphson, informação de Fisher e normalidade assintótica',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col) => `<g ${D.dat({s,n:s,hot:[s]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||4}" fill="${col||'var(--bc)'}"/></g>`;
    /* P1: ℓ(θ) − ℓ̂ */
    const X1 = t => 40 + (t+5.2)/3.6*250, Y1 = v => 80 - 2*v;            // v = ℓ − ℓ̂ ∈ [−60, 0]
    /* P2: escore */
    const X2 = t => 40 + (t+4.5)/2.7*250, Y2 = u => 80 + (30-u)/140*120;
    /* P4: informação */
    const X4 = t => 40 + (t+6)/6*250, Y4 = v => 200 - v/260*120;
    /* P5: binomial */
    const K0 = 12, NB = 45, BX = k => 40 + (k-K0+.5)*250/NB, BY = v => 190 - 108*v/.075;
    const bars = Array.from({length:NB}, (_,i) => pmf(K0+i));
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'DADOS · 1.000 CONTRATOS',s:0,n:0,hot:[0]})}
    ${D.grid({x:32,y:60,rows:20,cols:50,cell:4.4,gap:1,s:0,n:0,vals:(i,j) => DEF.has(i*50+j) ? 1 : .08,badge:false,frame:false})}
    ${D.txt(165,186,'cada quadrado é um contrato · escuros = default',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,206,'n = 1.000 · d = 32 · p̂ = d/n = '+pc(PH),{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(165,226,'L(p) = p'+sb('','','d')+'(1−p)'+sb('','','n−d')+' · yᵢ ~ Bernoulli(p)',{c:'t2',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,246,'ℓ(p) = d·ln p + (n−d)·ln(1−p)',{c:'t2',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,264,'reparametrização: θ = logit(p) = ln[p/(1−p)]',{c:'t2',s:0,n:0,size:10.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LOG-VEROSSIMILHANÇA ℓ(θ)',s:1,n:1,hot:[1]})}
    ${hline(350,610,200,1)}
    ${D.curve(path(t => -.5*IH*Math.pow(t-TH,2), -5.2, -1.6, 90, t => X1(t)+315, v => Y1(Math.max(v,-60))),{c:'dash',s:1,n:1,w:1.5,col:'#7d8b9b'})}
    ${D.curve(path(t => LL(t)-LMAX, -5.0, -1.9, 120, t => X1(t)+315, Y1),{s:1,n:1,w:2.6})}
    ${D.curve(`M${(X1(TH)+315).toFixed(1)} 74 L${(X1(TH)+315).toFixed(1)} 200`,{c:'dash',s:1,n:1,w:1.4})}
    ${dot(X1(TH)+315, 80, 1, 4.5)}
    ${[-5,-4,-3,-2].map(t => D.txt(X1(t)+315,214,String(t).replace('-','−'),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(X1(TH)+315-6,70,'θ̂ = '+f(TH),{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,232,'ℓ(θ) = d·θ − n·ln(1 + e'+sb('','','θ')+')',{c:'tmb',s:1,n:1,hot:[1],size:12})}
    ${D.txt(480,249,'máximo ℓ(θ̂) = '+f(LMAX)+' · tracejado: parábola',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,265,'curvatura no pico = I(θ̂) = '+f(IH),{c:'t2',s:1,n:1,size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'ESCORE U(θ) E NEWTON',s:2,n:2,hot:[2,3]})}
    ${D.curve(`M672 ${Y2(0).toFixed(1)} L918 ${Y2(0).toFixed(1)}`,{s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${D.curve(path(UU, -4.5, -1.8, 100, t => X2(t)+630, Y2),{s:2,n:2,w:2.6})}
    ${D.curve('M'+NW.slice(0,4).map((r,i) => {
        const p = [(X2(r.t)+630).toFixed(1)+' '+Y2(r.U).toFixed(1), (X2(NW[i+1].t)+630).toFixed(1)+' '+Y2(0).toFixed(1), (X2(NW[i+1].t)+630).toFixed(1)+' '+Y2(NW[i+1].U).toFixed(1)];
        return p.join(' L'); }).join(' L'),{s:3,n:3,w:1.6,col:'#e0891f'})}
    ${NW.slice(0,3).map(r => dot(X2(r.t)+630, Y2(r.U), 3, 3.6)).join('')}
    ${NW.slice(1,4).map(r => dot(X2(r.t)+630, Y2(0), 3, 3.4)).join('')}
    ${[[0,'θ₀',8,4],[1,'θ₁',-2,-8],[2,'θ₂',-2,-8]].map(([k,t,dx,dy]) => D.txt(X2(NW[k].t)+630+(k===0?8:0),(k===0?Y2(NW[k].U)+4:Y2(0)-8),t,{c:'tmb',a:k===0?'start':'middle',s:3,n:3,hot:[3],size:11})).join('')}
    ${D.txt(X2(TH)+630,Y2(0)+26,'θ̂',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(910,Y2(0)-6,'U = 0',{c:'tm',a:'end',s:2,n:2,size:10})}
    ${D.txt(X2(-4.5)+630+4,Y2(UU(-4.5))-8,'U = '+f(UU(-4.5),1),{c:'tm',a:'start',s:2,n:2,size:10})}
    ${D.txt(795,222,'U(θ) = ℓ′(θ) = d − n·σ(θ)',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,240,'U(θ₀) = 32 − 1.000·0,10 = '+f(UU(NW[0].t),1),{c:'t2',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,258,'laranja: tangente até U = 0, depois repete',{c:'t2',s:3,n:3,hot:[3],size:11})}
    ${D.txt(795,272,'cada passo corta o erro ao quadrado',{c:'t2',s:3,n:3,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'ITERAÇÕES DE NEWTON',s:3,n:3,hot:[3]})}
    ${[[34,'k'],[78,'θₖ'],[128,'pₖ'],[176,'U(θₖ)'],[224,'I(θₖ)'],[272,'erro']].map(([x,t]) => D.txt(x,342,t,{c:'tmb',s:3,n:3,hot:[3],size:11})).join('')}
    ${hline(30,298,349,3)}
    ${NW.map((r,i) => [[34,String(r.k)],[78,f(r.t,4)],[128,pc(r.p,2)],[176,f(r.U,r.k>2?2:1)],[224,f(r.I,r.k>2?2:1)],[272,r.e>.01?f(r.e,3):r.e>1e-5?f(1000*r.e,1)+'×10⁻³':f(1e6*r.e,1)+'×10⁻⁶']].map(([x,t]) => D.txt(x,368+i*19,t,{c:'t2',s:3,n:3,hot:i===4?[3]:[],size:11})).join('')).join('')}
    ${D.bars({x:34,y:462,w:240,h:38,vals:NW.map(r => Math.max(0,-Math.log10(r.e))),max:5.4,gap:12,s:3,n:3,labels:NW.map(r => 'k = '+r.k),lsize:10})}
    ${D.txt(165,530,'barras: dígitos corretos de θ por iteração',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,544,'θ₍ₖ₊₁₎ = θₖ + U(θₖ)/I(θₖ) · 4 passos',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'INFORMAÇÃO DE FISHER I(θ)',s:4,n:4,hot:[4]})}
    ${hline(350,610,500,4)}
    ${D.curve(path(II, -6, 0, 80, t => X4(t)+315, t => 500 - (200-Y4(t)))  ,{s:4,n:4,w:2.6})}
    ${D.curve(`M${(X4(TH)+315).toFixed(1)} 380 L${(X4(TH)+315).toFixed(1)} 500`,{c:'dash',s:4,n:4,w:1.4})}
    ${dot(X4(TH)+315, 500-(200-Y4(IH)), 4, 4.5)}
    ${dot(X4(NW[0].t)+315, 500-(200-Y4(NW[0].I)), 4, 3.6, '#e0891f')}
    ${D.txt(X4(TH)+315+8,500-(200-Y4(IH))-10,'I(θ̂) = '+f(IH),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(X4(NW[0].t)+315+8,500-(200-Y4(NW[0].I))-8,'I(θ₀) = 90,0',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    ${[-6,-4,-2,0].map(t => D.txt(X4(t)+315,514,String(t).replace('-','−'),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,530,'I(θ) = n·σ(1−σ) · máximo n/4 = 250 em θ = 0',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,545,'EP(θ̂) = 1/√I = '+f(SETH,3)+' · Var ≥ 1/I (Cramér–Rao)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'NORMALIDADE ASSINTÓTICA',s:5,n:5,hot:[5]})}
    ${hline(672,918,490,5)}
    ${D.bars({x:672,y:380,w:246,h:110,vals:bars,max:.075,gap:.8,s:5,n:5})}
    ${D.curve(path(t => nrm(t), K0, K0+NB-1, 90, t => 672 + (t-K0+.5)*246/NB, v => 490 - 110*v/.075),{s:5,n:5,w:2,col:'#e0891f'})}
    ${[WLO*N, WHI*N].map(v => D.curve(`M${(672+(v-K0+.5)*246/NB).toFixed(1)} 372 L${(672+(v-K0+.5)*246/NB).toFixed(1)} 490`,{c:'dash',s:5,n:5,w:1.4})).join('')}
    ${[20,32,44].map(k => D.txt(672+(k-K0+.5)*246/NB,504,String(k),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(795,366,'defaults d ~ Bin(1.000; 0,032) · normal em laranja',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,520,'IC 95%: p̂ ± 1,96·EP = ['+pc(WLO)+'; '+pc(WHI)+']',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,535,'via logit: ['+pc(LLO)+'; '+pc(LHI)+']',{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,548,'P(d ≤ 20): exata '+pc(P20)+' · normal '+pc(N20),{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Verossimilhança', d:'$L(p)=p^{d}(1-p)^{n-d}$', cap:'De 1.000 contratos, 32 entraram em default (Bernoulli). A verossimilhança L(p) mede quão plausível é cada PD, e o palpite natural é d/n = 3,20%.',
      ex:'\\hat p=\\tfrac{32}{1000}=0{,}032'},
    {t:'Log-verossimilhança', d:'$\\ell(\\theta)$, $\\theta=\\text{logit}(p)$', cap:'Em θ = logit(p) a log-verossimilhança é côncava, com máximo em θ̂ = −3,41 (ℓ = −141,63). Perto do pico é uma parábola de curvatura I = 30,98, a informação.',
      ex:'\\hat\\theta=\\ln\\tfrac{0{,}032}{0{,}968}='+tx(TH)},
    {t:'Escore', d:'$U(\\theta)=d-n\\sigma(\\theta)$', cap:'O escore U(θ) = d − n·σ(θ) é a inclinação de ℓ. Em θ₀ = −2,20 (PD 10%) vale −68,0: a verossimilhança cai e o máximo está à esquerda. O estimador é a raiz de U = 0.',
      ex:'U(\\theta_0)=32-1000\\cdot0{,}10='+tx(UU(NW[0].t),1)},
    {t:'Newton–Raphson', d:'$\\theta_{k+1}=\\theta_k+U/I$', cap:'Cada passo traça a tangente do escore até zero. Partindo de PD = 10%, o erro vai de 1,21 a 0,457, 0,083, 0,0032 e 4,6×10⁻⁶: convergência quadrática em 4 passos.',
      ex:'\\theta_1=-2{,}197+\\tfrac{-68{,}0}{90{,}0}='+tx(NW[1].t,3)},
    {t:'Informação de Fisher', d:'$I(\\theta)=n\\sigma(1-\\sigma)$', cap:'I(θ) = n·σ(1−σ) é a curvatura esperada de −ℓ. Em θ̂ vale 30,98, então EP(θ̂) = 1/√I = 0,180. Pela cota de Cramér–Rao, nenhum estimador não viesado tem variância menor.',
      ex:'I(\\hat\\theta)=1000\\cdot0{,}032\\cdot0{,}968='+tx(IH)},
    {t:'Assintótica e IC', d:'$\\hat\\theta\\approx N(\\theta,I^{-1})$', cap:'Para n grande, θ̂ é aproximadamente normal. O EP da PD é 0,56 p.p. e o IC de 95% é [2,11%; 4,29%]. A binomial é levemente assimétrica: P(d ≤ 20) exata é 1,47%, e não 1,94%.',
      ex:'\\hat p\\pm1{,}96\\cdot0{,}00557=[2{,}11\\%;\\,4{,}29\\%]', ms:5400}
  ],
  fm:[
    {n:0, tex:'L(p)=\\prod_i p^{y_i}(1-p)^{1-y_i}=p^{d}(1-p)^{n-d}', lbl:'verossimilhança de n contratos Bernoulli'},
    {n:1, tex:'\\ell(\\theta)=d\\,\\theta-n\\ln\\big(1+e^{\\theta}\\big)', lbl:'log-verossimilhança em θ = logit(p)'},
    {n:2, tex:'U(\\theta)=\\ell\'(\\theta)=d-n\\,\\sigma(\\theta)', lbl:'escore: inclinação da log-verossimilhança'},
    {n:3, tex:'\\theta_{k+1}=\\theta_k+\\frac{U(\\theta_k)}{I(\\theta_k)}', lbl:'Newton–Raphson (scoring de Fisher)'},
    {n:4, tex:'I(\\theta)=-\\mathbb{E}[\\ell\'\'(\\theta)]=n\\,\\sigma(\\theta)\\,[1-\\sigma(\\theta)]', lbl:'informação de Fisher'},
    {n:5, tex:'\\hat\\theta\\ \\dot\\sim\\ N\\big(\\theta,\\ I(\\theta)^{-1}\\big)', lbl:'normalidade assintótica da MV'}
  ],
  charts:[
    {name:'Log-verossimilhança e parábola', prov:'calc', note:'Log-verossimilhança ℓ(θ) − ℓ(θ̂) de 32 defaults em 1.000 contratos e sua aproximação quadrática de curvatura I = 30,98. As duas coincidem perto do máximo e divergem nas caudas.',
      fn: api => {
        const A = [], B = [];
        for (let i=0;i<=110;i++){ const t = -5.0 + 3.1*i/110, a = LL(t)-LMAX, b = -.5*IH*Math.pow(t-TH,2); A.push([t, a]); if (b > -40) B.push([t, b]); }
        return DL.C.lines({xmin:-5, xmax:-1.9, ymin:-40, ymax:0, xl:'θ = logit(PD)', yl:'ℓ(θ) − ℓ(θ̂)', xt:[-5,-4,-3,-2], yt:[-40,-30,-20,-10,0], xf:v => (Math.round(v*100)/100).toString().replace('-','−').replace('.',','), yf:v => String(v).replace('-','−'), tf:v => api.nf(v,2),
          series:[{name:'ℓ(θ) exata', pts:A.filter(p => p[1] > -40), col:DL.SER[0], w:2.6},{name:'parábola', pts:B, col:DL.SER[1], w:2, dash:[5,4]}],
          marks:[{x:TH, label:'θ̂'}], dur:2400})(api);
      }},
    {name:'Binomial exata × normal', prov:'calc', note:'Probabilidade de cada número de defaults d em 1.000 contratos com PD 3,20% (barras exatas, linha) contra a normal N(32; 5,57²). O ajuste é bom no centro e a cauda esquerda fica mais fina.',
      fn: api => {
        const A = [], B = [];
        for (let k=12;k<=56;k++){ A.push([k, 100*pmf(k)]); B.push([k, 100*nrm(k)]); }
        return DL.C.lines({xmin:12, xmax:56, ymin:0, ymax:8, xl:'defaults d no ano', yl:'probabilidade (%)', xt:[15,25,35,45,55], yt:[0,2,4,6,8], xf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'binomial exata', pts:A, col:DL.SER[0], w:2.6},{name:'normal', pts:B, col:DL.SER[1], w:2, dash:[5,4]}],
          marks:[{x:32, label:'d = 32'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Escolhe o parâmetro que torna os dados observados mais prováveis; o escore zera no máximo e a informação de Fisher mede a curvatura.',
    intuicao:'Se a verossimilhança é um morro, o escore é a inclinação, a informação é a curvatura do topo e o erro-padrão é o inverso da raiz da curvatura.',
    quando:'Estimar PD, LGD, frequência de perdas e coeficientes de logit com amostras grandes; base de testes e intervalos de confiança.',
    limite:'Assintótica: com poucos defaults (baixa PD, n pequeno) a normal falha e o intervalo de Wald pode sair do intervalo (0, 1). Exige modelo bem especificado.',
    custo:'Cada iteração de Newton custa O(n·p²) em um modelo com p parâmetros; em geral bastam de 4 a 8 iterações.'
  },
  refs:[
    {k:'paper', t:'Fisher, R. A. (1922). On the mathematical foundations of theoretical statistics. Philosophical Transactions of the Royal Society A, 222, 309–368.', u:'https://doi.org/10.1098/rsta.1922.0009'},
    {k:'read', t:'Casella, G.; Berger, R. L. (2002). Statistical Inference. 2. ed. Duxbury.'}
  ],
  books:[]
});
})();
