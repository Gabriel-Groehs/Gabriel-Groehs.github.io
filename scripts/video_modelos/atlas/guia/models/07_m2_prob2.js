/* Probabilidade II (guia, cap. 9) — de onde vêm as caudas pesadas: mistura de escalas de normais (regimes de volatilidade),
   curtose, probabilidade de cauda e VaR/ES, variação regular (lei de potência) e o princípio do grande salto
   (subexponencialidade, Chistyakov 1964). Mistura: w = 10% de dias turbulentos, σt = 3σc, variância total 1
   (σc = 0,745; σt = 2,236). Carteira de R$ 100 mi com σ = 1% ao dia. Tudo sai das contas abaixo (conferido em Python). */
(function(){
const erfc = x => { const z = Math.abs(x), t = 1/(1+.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277))))))))); return x>=0 ? r : 2-r; };
const Q = x => .5*erfc(x/Math.SQRT2), Phi = x => 1-Q(x), phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const bis = (g, a, b) => { for (let i=0;i<100;i++){ const m = (a+b)/2; if (g(m) < 0) a = m; else b = m; } return (a+b)/2; };
const smp = (g, a, b, n) => { const h = (b-a)/n; let s = g(a)+g(b); for (let i=1;i<n;i++) s += (i%2?4:2)*g(a+i*h); return s*h/3; };
const WT = .1, KV = 3, SC = Math.sqrt(1/((1-WT)+WT*KV*KV)), ST = KV*SC;
const mix = x => (1-WT)*phi(x/SC)/SC + WT*phi(x/ST)/ST;
const cmix = x => (1-WT)*Phi(x/SC) + WT*Phi(x/ST);
const tailN = k => 2*Q(k), tailM = k => 2*((1-WT)*Q(k/SC) + WT*Q(k/ST));
const ES4 = (1-WT)*Math.pow(SC,4) + WT*Math.pow(ST,4), KURT = 3*ES4, ES2 = (1-WT)*SC*SC + WT*ST*ST;
const qN = p => bis(x => Phi(x)-p, -12, 12), qM = p => bis(x => cmix(x)-p, 0, 30);
const esN = a => phi(qN(a))/(1-a), esM = a => { const q = qM(a); return smp(x => x*mix(x), q, 60, 20000)/(1-a); };
const VAR_N = qN(.99), VAR_M = qM(.99), ES_N = esN(.975), ES_M = esM(.975);
const R4 = mix(4)/phi(4);
/* grande salto: Pareto(1; α = 2) e exponencial(1) */
const pareto2 = x => Math.pow(x-1,-2) + smp(u => 2*Math.exp(-2*u)*Math.pow(x-Math.exp(u),-2), 0, Math.log(x-1)-1e-9, 20000);
const RAT = [10,100,1000].map(x => [x, pareto2(x)/(2/(x*x)), (1+x)/2]);
const LAMB = 12, QP = .999, ALF = [1.5,2,3,4], QSJ = ALF.map(a => Math.pow(LAMB/(1-QP), 1/a));
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const ki = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const um = p => '1 em ' + (1/p >= 1e6 ? f(1/p/1e6,1) + ' mi' : ki(1/p));
const lg = v => Math.log10(Math.max(v, 1e-300));

DL.model({
  id:'prob2', name:'Probabilidade II', full:'Misturas de escala, caudas pesadas e o grande salto', year:1964,
  authors:'Vladimir P. Chistyakov · Jozef L. Teugels', venue:'Theory of Probability & Its Applications (1964) · Annals of Probability (1975)',
  fam:'m2', tipo:'rep', apps:['tab'],
  summary:'Mesmo com cada dia normal, alternar dias calmos e turbulentos torna choques de 4 desvios-padrão 116 vezes mais prováveis. Na lei de potência, a perda total vem de um único grande salto.',
  diaTitle:'mistura de regimes, curtose, caudas em escala log, VaR e ES, lei de potência e grande salto',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E2 = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const hrect = (x, y, w, h, n, op) => `<rect class="grx" x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${op||.85}" ${D.dat({s:n,n})}/>`;
    const path = (pts, X, Y) => 'M' + pts.map(p => X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' L');
    /* P0: componentes e mistura (escala linear) */
    const Xc = x => 165 + x*20, Yc = d => 190 - d*260;
    const xs0 = Array.from({length:49}, (_,i) => -6+i*.25);
    const calm = xs0.map(x => [x, (1-WT)*phi(x/SC)/SC]), turb = xs0.map(x => [x, WT*phi(x/ST)/ST]), mixp = xs0.map(x => [x, mix(x)]);
    const DAYS = new Set([7,8,9,41,42,43]);
    /* P2: log da densidade */
    const X2 = x => 806 + x*16.4, Y2 = v => 70 - v*150/9;
    const xs2 = Array.from({length:141}, (_,i) => -7+i*.1);
    const lgN = xs2.map(x => [x, lg(phi(x))]).filter(p => p[1] >= -9), lgM = xs2.map(x => [x, lg(mix(x))]);
    /* P4: log-log */
    const X4 = u => 362 + u*119, Y4 = v => 352 - v*10;
    const us = Array.from({length:101}, (_,i) => i*.02);
    const cN = us.map(u => [u, lg(tailN(Math.pow(10,u)))]).filter(p => p[1] >= -12);
    const cL = us.map(u => [u, lg(Q(u*Math.LN10))]), cP = us.map(u => [u, -2*u]);
    const SERC = [DL.SER[0], DL.SER[5], DL.SER[1]];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'RETORNO = σ·Z · σ ALEATÓRIA',s:0,n:0,hot:[0]})}
    ${hline(44,286,190,0)}
    ${D.curve(path(calm,Xc,Yc),{s:0,n:0,col:'#7d8b9b',w:1.6,c:'dash'})}
    ${D.curve(path(turb,Xc,Yc),{s:0,n:0,col:'#7d8b9b',w:1.6,c:'dash'})}
    ${D.curve(path(mixp,Xc,Yc),{s:0,n:0,w:2.6})}
    ${D.call({x:Xc(.7),y:Yc((1-WT)*phi(.7/SC)/SC),tx:Xc(1.9),ty:76,t:'calma 90%',c:'tmb',s:0,n:0,hot:[0]})}
    ${D.call({x:Xc(-3.4),y:Yc(WT*phi(3.4/ST)/ST),tx:44,ty:138,t:'turbulenta 10%',c:'tmb',s:0,n:0,hot:[0]})}
    ${[-4,0,4].map(x => D.txt(Xc(x),203,String(x).replace('-','−'),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.grid({x:45,y:212,rows:2,cols:30,cell:7,gap:1,s:0,n:0,badge:false,vals:(i,j) => DAYS.has(i*30+j) ? 1 : .08})}
    ${D.txt(166,244,'σ calma '+f(SC)+' · turbulenta '+f(ST)+' · 6 de 60 dias em blocos',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(166,262,'E[σ²] = 0,9·'+f(SC*SC,3)+' + 0,1·'+f(ST*ST,1)+' = '+f(ES2),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}

    ${E2([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'CURTOSE DA MISTURA',s:1,n:1,hot:[1]})}
    ${D.bars({x:372,y:66,w:150,h:120,vals:[3,KURT],max:9,gap:20,s:1,n:1,labels:['normal','mistura'],lsize:11})}
    ${D.txt(372+32,66+120-120*3/9-5,'3,00',{c:'tmb',s:1,n:1,size:11.5})}${D.txt(372+85+32,66+120-120*KURT/9-5,f(KURT),{c:'tmb',s:1,n:1,hot:[1],size:12.5})}
    ${D.curve(`M372 ${66+120-40} L${372+150} ${66+120-40}`,{s:1,n:1,c:'dash',w:1.3})}
    ${D.brace({y1:66+120-120*KURT/9,y2:66+120-40,x:536,label:'excesso '+f(KURT-3),s:1,n:1,hot:[1]})}
    ${D.txt(480,220,'E[σ⁴] = 0,9·'+f(Math.pow(SC,4),3)+' + 0,1·'+f(Math.pow(ST,4),0)+' = '+f(ES4),{c:'t2',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,240,'κ = 3 · E[σ⁴] / E[σ²]² = 3 × '+f(ES4)+' / 1,00',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,258,'fator ≥ 1 por Jensen: só vale 1 se σ é constante',{c:'t2',s:1,n:1})}

    ${E2([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'DENSIDADE EM ESCALA LOG',s:2,n:2,hot:[2]})}
    ${[0,-3,-6,-9].map(v => D.txt(686,Y2(v)+4,v === 0 ? '0' : String(v).replace('-','−'),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${hline(691,921,Y2(-9),2)}${D.curve(`M${X2(0)} 62 L${X2(0)} ${Y2(-9)}`,{s:2,n:2,col:'#b9c3ce',w:1})}
    ${[-6,-4,-2,0,2,4,6].map(x => D.txt(X2(x),Y2(-9)+15,String(x).replace('-','−'),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.curve(path(lgN,X2,Y2),{s:2,n:2,col:'#7d8b9b',w:1.8,c:'dash'})}
    ${D.curve(path(lgM,X2,Y2),{s:2,n:2,w:2.6})}
    ${[4].map(x => D.curve(`M${X2(x)} ${Y2(-9)} L${X2(x)} ${Y2(lg(mix(x)))}`,{s:2,n:2,c:'dash',w:1.3})).join('')}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${X2(4)}" cy="${Y2(lg(mix(4))).toFixed(1)}" r="4.5"/><circle cx="${X2(4)}" cy="${Y2(lg(phi(4))).toFixed(1)}" r="4.5"/></g>
    ${D.txt(X2(4)+8,Y2(lg(mix(4)))-5,'mistura',{c:'tmb',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(X2(4)+8,Y2(lg(phi(4)))+14,'normal',{c:'tm',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(X2(-3.4),Y2(-9)-54,'em 4σ: '+f(R4,1)+'×',{c:'tmb',s:2,n:2,hot:[2],size:12})}
    ${D.txt(795,254,'log₁₀ da densidade · variância total = 1',{c:'t2',s:2,n:2})}
    ${D.txt(795,270,'a normal cai com x², a mistura segue a turbulenta',{c:'t2',s:2,n:2,hot:[2]})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'CAUDA P(|X|>k), VaR E ES',s:3,n:3,hot:[3]})}
    ${[['k',50],['normal',128],['mistura',207],['razão',275]].map(([t,x]) => D.txt(x,334,t,{c:'tmb',s:3,n:3,size:11})).join('')}
    ${[3,4,5].map((k,i) => { const y = 356+i*21; return D.txt(50,y,k+'σ',{c:'tmb',s:3,n:3,size:11}) + D.txt(128,y,um(tailN(k)),{c:'t2',s:3,n:3,size:11}) + D.txt(207,y,um(tailM(k)),{c:'t2',s:3,n:3,size:11,hot:k===4?[3]:[]}) + D.txt(275,y,ki(tailM(k)/tailN(k))+'×',{c:'tmb',s:3,n:3,size:11,hot:k===4?[3]:[]}); }).join('')}
    ${hline(34,298,418,3)}
    ${D.bars({x:50,y:442,w:240,h:56,vals:[VAR_N,VAR_M,ES_N,ES_M],max:3.2,gap:16,s:3,n:3,labels:['VaR N','VaR M','ES N','ES M'],lsize:9.5})}
    ${[VAR_N,VAR_M,ES_N,ES_M].map((v,i) => D.txt(50+i*64+24,442+56-56*v/3.2-4,f(v),{c:'tmb',s:3,n:3,size:11,hot:i%2?[3]:[]})).join('')}
    ${D.txt(165,526,'R$ mi · N normal, M mistura · VaR 99%, ES 97,5%',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,542,'carteira de R$ 100 mi, σ = 1% ao dia',{c:'t2',s:3,n:3,size:11})}

    ${E2([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'LEI DE POTÊNCIA · LOG-LOG',s:4,n:4,hot:[4]})}
    ${['normal |X|','lognormal σ=1','Pareto α=2'].map((t,i) => D.curve(`M${[348,430,528][i]} 332 L${[364,446,544][i]} 332`,{s:4,n:4,col:SERC[i],w:3}) + D.txt([368,450,548][i],336,t,{c:'tm',a:'start',s:4,n:4,size:10})).join('')}
    ${hline(362,600,Y4(-12),4)}${D.curve(`M362 ${Y4(0)} L362 ${Y4(-12)}`,{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[0,-4,-8,-12].map(v => D.txt(356,Y4(v)+4,v===0?'1':'10'+(v===-4?'⁻⁴':v===-8?'⁻⁸':'⁻¹²'),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[[0,'1'],[1,'10'],[2,'100']].map(([u,t]) => D.txt(X4(u),Y4(-12)+14,t,{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(path(cN,X4,Y4),{s:4,n:4,col:SERC[0],w:2.4})}
    ${D.curve(path(cL,X4,Y4),{s:4,n:4,col:SERC[1],w:2.4})}
    ${D.curve(path(cP,X4,Y4),{s:4,n:4,col:SERC[2],w:2.8})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${X4(1)}" cy="${Y4(-2)}" r="4.5"/><circle cx="${X4(2)}" cy="${Y4(-4)}" r="4.5"/></g>
    ${D.txt(X4(1)+9,Y4(-2)-5,'1%',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}${D.txt(X4(2)-8,Y4(-4)-9,'0,01%',{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,510,'dobrar o limiar: P ÷ 2^α = 4',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,527,'reta de inclinação −α · P(X>10) = 1%, P(X>100) = 0,01%',{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,543,'E|X|ᵏ finito só para k < α (α ≤ 2: variância infinita)',{c:'t2',s:4,n:4,size:11})}

    ${E2([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'UM GRANDE SALTO E O CAPITAL',s:5,n:5,hot:[5]})}
    ${[['x',676],['Pareto α=2',770],['exponencial',868]].map(([t,x]) => D.txt(x,332,t,{c:'tmb',s:5,n:5,size:11})).join('')}
    ${RAT.map(([x,a,b],i) => { const y = 352+i*18; return D.txt(676,y,ki(x),{c:'tmb',s:5,n:5,size:11}) + D.txt(770,y,f(a,x===1000?3:2),{c:'tmb',s:5,n:5,size:11,hot:[5]}) + D.txt(868,y,f(b,1),{c:'t2',s:5,n:5,size:11}); }).join('')}
    ${D.txt(795,412,'razão P(X₁+X₂ > x) / (2·F̄(x)): vai a 1 só com cauda pesada',{c:'t2',s:5,n:5,size:10.5})}
    ${hline(664,926,420,5)}
    ${ALF.map((a,i) => { const y = 430+i*20; return D.txt(668,y+11,'α = '+f(a,1),{c:'tmb',a:'start',s:5,n:5,size:11}) + hrect(724,y,150*QSJ[i]/QSJ[0],14,5,i===1?.95:.8) + D.txt(724+150*QSJ[i]/QSJ[0]+5,y+11,f(QSJ[i],1),{c:'tmb',a:'start',s:5,n:5,size:11,hot:i===1||i===2?[5]:[]}); }).join('')}
    ${D.txt(795,528,'q99,9% ≈ (λ/0,001)^(1/α) · λ = 12',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,544,'de α = 3 a α = 2, o capital sobe '+f(QSJ[1]/QSJ[2],1)+' vezes',{c:'t2',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Mistura de escalas', d:'$X=\\sigma Z$, $\\sigma$ aleatória', cap:'O retorno diário é σ·Z com σ aleatória: 90% dos dias são calmos (σ = 0,75) e 10% turbulentos (σ = 2,24, três vezes maior). A variância total segue 1,0, mas a forma deixa de ser normal.',
      ex:'0{,}9\\cdot0{,}556+0{,}1\\cdot5{,}0='+tx(ES2)},
    {t:'Curtose', d:'$\\kappa=3\\,E[\\sigma^4]/E[\\sigma^2]^2$', cap:'Cada componente é normal, mas a mistura tem curtose 8,33 contra 3 da normal. O fator E[σ⁴]/E[σ²]² = 2,78 é maior que 1 pela desigualdade de Jensen.',
      ex:'\\kappa=3\\cdot\\tfrac{'+tx(ES4)+'}{1{,}00^{2}}='+tx(KURT)},
    {t:'Caudas em escala log', d:'densidade da mistura', cap:'Em escala logarítmica a diferença aparece: a normal despenca com x² e a mistura segue a componente turbulenta. Em 4 desvios-padrão, a densidade da mistura é 27 vezes a da normal.',
      ex:'\\tfrac{f(4)}{\\phi(4)}=\\tfrac{0{,}00360}{0{,}000134}='+tx(R4,1)},
    {t:'Cauda, VaR e ES', d:'$\\mathbb{P}(|X|>k)$', cap:'Um choque de 4σ é de 1 em 15.787 dias na normal e de 1 em 136 na mistura, 116 vezes mais. Numa carteira de R$ 100 mi, o VaR 99% sobe de 2,33 para 2,87 e o ES 97,5%, de 2,34 para 2,93.',
      ex:'\\mathbb{P}(|X|>4)='+tx(tailM(4),4)+'\\ \\text{contra}\\ 6{,}3\\times10^{-5}'},
    {t:'Lei de potência', d:'$\\bar F(x)\\sim x^{-\\alpha}$', cap:'Numa cauda de variação regular, dobrar o limiar divide a probabilidade por 2^α. Na Pareto com α = 2, P(X>10) = 1% e P(X>100) = 0,01%; a lognormal curva para baixo e a normal despenca.',
      ex:'\\tfrac{\\bar F(100)}{\\bar F(10)}=10^{-\\alpha}=10^{-2}'},
    {t:'Um grande salto', d:'$\\mathbb{P}(S>x)\\sim n\\bar F(x)$', cap:'Com cauda pesada, a soma das perdas passa de x quase só quando uma perda passa: a razão cai a 1,004 em x = 1.000. Com 12 eventos por ano, o quantil de 99,9% vai de 22,9 (α = 3) a 109,5 (α = 2).',
      ex:'q\\approx(\\lambda/0{,}001)^{1/\\alpha}=12000^{1/2}='+tx(QSJ[1],1), ms:5400}
  ],
  fm:[
    {n:0, tex:'X=\\sigma Z,\\qquad \\sigma\\perp Z\\sim\\mathcal N(0,1)', lbl:'mistura de escalas de normais (regimes de volatilidade)'},
    {n:1, tex:'\\kappa=3\\,\\frac{\\mathbb E[\\sigma^{4}]}{\\mathbb E[\\sigma^{2}]^{2}}\\;\\ge\\;3', lbl:'curtose da mistura: Jensen'},
    {n:2, tex:'f(x)=(1-w)\\,\\phi_{\\sigma_c}(x)+w\\,\\phi_{\\sigma_t}(x)', lbl:'densidade da mistura de dois regimes'},
    {n:3, tex:'\\mathbb P(|X|>k)=2\\big[(1-w)\\bar\\Phi(\\tfrac{k}{\\sigma_c})+w\\bar\\Phi(\\tfrac{k}{\\sigma_t})\\big]', lbl:'probabilidade de cauda da mistura'},
    {n:4, tex:'\\frac{\\bar F(tx)}{\\bar F(t)}\\to x^{-\\alpha},\\qquad \\mathbb E|X|^{k}<\\infty\\iff k<\\alpha', lbl:'variação regular: índice de cauda e momentos'},
    {n:5, tex:'\\mathbb P(S_n>x)\\sim n\\,\\bar F(x),\\qquad q_p\\approx\\Big(\\frac{\\lambda}{1-p}\\Big)^{1/\\alpha}', lbl:'subexponencial: um grande salto e o quantil de Pareto'}
  ],
  charts:[
    {name:'Mistura × normal (log)', prov:'calc', note:'log₁₀ da densidade de uma mistura de dois regimes (10% turbulentos, vol. 3 vezes maior, variância total 1) contra a normal. Em 4σ a mistura tem densidade 27 vezes maior.',
      fn: api => DL.C.lines({xmin:-7, xmax:7, ymin:-9, ymax:0, xl:'x (desvios-padrão)', yl:'log₁₀ da densidade', xt:[-6,-4,-2,0,2,4,6], yt:[-9,-6,-3,0], xf:v => String(v), tf:v => api.nf(v,2), dur:2400,
        series:[{name:'normal', pts:xs2log(phi), col:DL.SER[1], dash:[5,4]},{name:'mistura', pts:xs2log(mix), col:DL.SER[0], w:2.8}],
        marks:[{x:-4, label:'4σ'},{x:4, label:'4σ'}]})(api)},
    {name:'Capital × índice de cauda', prov:'calc', note:'Quantil de 99,9% pela aproximação de um grande salto, (λ/0,001)^(1/α) com λ = 12 e severidade Pareto (x_m = 1). Quanto menor o α, mais o capital explode.',
      fn: api => DL.C.lines({xmin:1.5, xmax:4, ymin:0, ymax:550, xl:'índice de cauda α', yl:'q99,9% (milhões)', xt:[1.5,2,2.5,3,3.5,4], yt:[0,100,200,300,400,500], xf:v => f(v,1), tf:v => api.nf(v,1), dur:2200,
        series:[{name:'q99,9%', pts:Array.from({length:26}, (_,i) => { const a = 1.5+i*.1; return [+a.toFixed(1), Math.pow(LAMB/(1-QP), 1/a)]; }), col:DL.SER[0], w:2.6}],
        marks:[{x:2, label:'α = 2'},{x:3, label:'α = 3'}]})(api)}
  ],
  cards:{
    oque:'Misturar regimes de volatilidade, mesmo com cada regime normal, gera curtose e caudas pesadas; a lei de potência descreve a cauda extrema, em que uma perda domina a soma.',
    intuicao:'Dias calmos escondem os raros dias de turbulência: quase toda a cauda de uma mistura vem do regime ruim, e na lei de potência vem de uma só perda.',
    quando:'VaR e ES de retornos, calibração de perdas operacionais (LDA), escolha entre normal, t, lognormal e Pareto, e estimativa do índice de cauda.',
    limite:'Poucas perdas extremas deixam o índice de cauda com erro-padrão grande, e o quantil de 99,9% herda essa incerteza multiplicada.',
    custo:'Fórmulas fechadas, O(1) por limiar. O custo está nos dados: estimar a cauda pede centenas de grandes perdas, que raramente existem.'
  },
  refs:[
    {k:'paper', t:'Chistyakov, V. P. (1964). A theorem on sums of independent positive random variables and its applications to branching random processes. Theory of Probability & Its Applications, 9(4), 640–648.', u:'https://doi.org/10.1137/1109088'},
    {k:'paper', t:'Teugels, J. L. (1975). The class of subexponential distributions. The Annals of Probability, 3(6), 1000–1011.', u:'https://doi.org/10.1214/aop/1176996225'},
    {k:'paper', t:'Hill, B. M. (1975). A simple general approach to inference about the tail of a distribution. The Annals of Statistics, 3(5), 1163–1174.', u:'https://doi.org/10.1214/aos/1176343247'},
    {k:'read', t:'Embrechts, P.; Klüppelberg, C.; Mikosch, T. (1997). Modelling Extremal Events for Insurance and Finance. Springer.'}
  ],
  books:[]
});
function xs2log(g){ return Array.from({length:141}, (_,i) => -7+i*.1).map(x => [+x.toFixed(1), Math.log10(Math.max(g(x),1e-300))]).filter(p => p[1] >= -9); }
})();
