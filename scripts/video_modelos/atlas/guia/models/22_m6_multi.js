/* Análise Multivariada (guia, cap. 22) — componentes principais (Hotelling, 1933) da curva de juros e o VaR de uma carteira de DV01 (dados ILUSTRATIVOS).
   Correlação entre 8 vértices (3m a 10a): ρij = exp(−0,06·|τi−τj|); autovalores/autovetores pelo método de Jacobi; cenário de choque em bp padronizado pela
   volatilidade diária de cada vértice; carteira com DV01 por vértice (R$ mil/bp); σ² = Σ λj ej², ej = wj′(σ∘DV01), VaR 99% = 2,326·σ.
   Conferido em Python (numpy.linalg.eigh): λ = 6,5903; 0,8432; 0,2559 (82,4%; 92,9%; 96,1%); escores 9,518; −0,424; 0,682; σP = 677,83; VaR = 1.576,6 mil. */
(function(){
const TAU = [.25,.5,1,2,3,5,7,10], TN = ['3m','6m','1a','2a','3a','5a','7a','10a'], KAP = .06, P = 8;
const R = TAU.map(a => TAU.map(b => Math.exp(-KAP*Math.abs(a-b))));
function jacobi(A){ const n = A.length, a = A.map(r => r.slice()), V = a.map((r,i) => r.map((_,j) => i===j?1:0));
  for (let sw=0; sw<80; sw++){ let off = 0; for (let i=0;i<n;i++) for (let j=i+1;j<n;j++) off += a[i][j]*a[i][j]; if (off < 1e-20) break;
    for (let p=0;p<n;p++) for (let q=p+1;q<n;q++){ if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q]-a[p][p])/(2*a[p][q]), t = (th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)), c = 1/Math.sqrt(t*t+1), s = t*c;
      for (let k=0;k<n;k++){ const x = a[k][p], y = a[k][q]; a[k][p] = c*x - s*y; a[k][q] = s*x + c*y; }
      for (let k=0;k<n;k++){ const x = a[p][k], y = a[q][k]; a[p][k] = c*x - s*y; a[q][k] = s*x + c*y; }
      for (let k=0;k<n;k++){ const x = V[k][p], y = V[k][q]; V[k][p] = c*x - s*y; V[k][q] = s*x + c*y; } } }
  const vals = a.map((r,i) => r[i]), idx = vals.map((_,i) => i).sort((x,y) => vals[y]-vals[x]);
  return {vals:idx.map(i => vals[i]), vecs:idx.map(i => V.map(r => r[i]))}; }
const EG = jacobi(R), LAM = EG.vals, W = EG.vecs.map(v => v.slice());
if (W[0].reduce((s,v) => s+v, 0) < 0) W[0] = W[0].map(v => -v);
if (W[1][7] < W[1][0]) W[1] = W[1].map(v => -v);
if (W[2][0] < 0) W[2] = W[2].map(v => -v);
const TOT = LAM.reduce((s,v) => s+v, 0), FR = LAM.map(v => v/TOT), CUM = FR.map((_,i) => FR.slice(0,i+1).reduce((s,v) => s+v, 0));
/* cenário: Δy em bp padronizado por σ (bp/dia) */
const SIG = [3.0,3.6,4.8,5.8,6.1,6.3,6.0,5.6], DY = [12,14,17,19,20,19,18,16];
const Z = DY.map((v,i) => v/SIG[i]);
const SCO = W.map(w => w.reduce((s,v,i) => s + v*Z[i], 0));
const REC = m => DY.map((_,i) => SIG[i]*W.slice(0,m).reduce((s,w,j) => s + SCO[j]*w[i], 0));
const RM = m => Math.sqrt(REC(m).reduce((s,v,i) => s + Math.pow(v-DY[i],2), 0)/P);
/* carteira: DV01 (R$ mil por bp) */
const DV = [2,6,14,22,26,30,18,10];
const SD = SIG.map((s,i) => s*DV[i]);
const EXP = W.map(w => w.reduce((s,v,i) => s + v*SD[i], 0));
const CON = LAM.map((l,j) => l*EXP[j]*EXP[j]), VAR = CON.reduce((s,v) => s+v, 0), SP = Math.sqrt(VAR);
const VARR = SD.reduce((s,a,i) => s + SD.reduce((t,b,j) => t + a*b*R[i][j], 0), 0);   // direto: DV01′ Σ DV01
const Q99 = 2.326, VAR99 = m => Q99*Math.sqrt(CON.slice(0,m).reduce((s,v) => s+v, 0));
const MS = [1,2,3,4,8], UND = MS.map(m => 100*(1 - VAR99(m)/VAR99(8)));
const RESID3 = 100*CON.slice(3).reduce((s,v) => s+v, 0)/VAR;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const ki = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const km = (v, d=1) => { const s = Math.abs(v).toFixed(d), [a,b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + b; };
const kt = (v, d=1) => { const s = Math.abs(v).toFixed(d), [a,b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '{.}') + '{,}' + b; };

DL.model({
  id:'multi', name:'Análise Multivariada', full:'Componentes principais da curva de juros e VaR por fatores', year:1933,
  authors:'Harold Hotelling', venue:'Journal of Educational Psychology',
  fam:'m6', tipo:'rep', apps:['tab'],
  summary:'Oito vértices da curva de juros se movem quase juntos: três componentes principais retêm '+pc(CUM[2])+' da variância e reproduzem o VaR da carteira de DV01 em R$ '+km(VAR99(3))+' mil, contra '+km(VAR99(8))+' mil com os oito.',
  diaTitle:'correlação, autovalores, cargas, escores de um cenário, exposição da carteira e VaR por número de componentes',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n, col) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:col||'#7d8b9b', w:1.2});
    const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const SC = [DL.SER[0], DL.SER[2], DL.SER[4]];
    const dot = (x, y, s, r, col) => `<g class="bx" ${D.dat({s, n:s, hot:[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${col||'var(--bc)'}"/></g>`;
    /* P1 heat 8×8 */
    const hc = 20, hg = 1, hx0 = 78, hy0 = 64;
    /* P2 */
    const bw2 = (240 - 7*4)/8, b2X = i => 360 + i*(bw2+4) + bw2/2;
    /* P3 */
    const LX = i => 680 + i*33, LY = v => 150 - 130*v;
    /* P4 */
    const bw4 = (246 - 7*4)/8, b4X = i => 44 + i*(bw4+4) + bw4/2, B4Y = v => 445 - 100*v/24;
    /* P5 */
    const bw5 = (150 - 3*8)/4, b5X = i => 360 + i*(bw5+8) + bw5/2;
    /* P6 */
    const bw6 = (240 - 4*8)/5, b6X = i => 668 + i*(bw6+8) + bw6/2, e6 = 1.2;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'CORRELAÇÃO ENTRE VÉRTICES (ρ·100)',s:0,n:0,hot:[0]})}
    ${TN.map((t,j) => D.txt(hx0+j*(hc+hg)+hc/2,58,t,{c:'tm',s:0,n:0,size:10})).join('')}
    ${TN.map((t,i) => D.txt(hx0-6,hy0+i*(hc+hg)+hc/2+4,t,{c:'tmb',a:'end',s:0,n:0,size:10})).join('')}
    ${D.grid({x:hx0,y:hy0,rows:8,cols:8,cell:hc,gap:hg,badge:false,nums:false,s:0,n:0,vals:(i,j) => (R[i][j]-.5)/.5})}
    ${R.map((r,i) => r.map((v,j) => D.txt(hx0+j*(hc+hg)+hc/2,hy0+i*(hc+hg)+hc/2+3.5,String(Math.round(100*v)),{c:'tmb',s:0,n:0,size:10})).join('')).join('')}
    ${D.txt(165,252,'ρᵢⱼ = e^(−0,06·|τᵢ−τⱼ|) · matriz 8×8',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,269,'3 meses × 10 anos: ρ = '+f(R[0][7],2)+' · diagonal = 1',{c:'t2',s:0,n:0,hot:[0]})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'AUTOVALORES · Σw = λw',s:1,n:1,hot:[1]})}
    ${hline(354,606,174,1)}
    ${D.bars({x:360,y:64,w:240,h:110,vals:LAM,max:7,gap:4,s:1,n:1,labels:LAM.map((_,i) => 'CP'+(i+1)),lsize:10,cols:i => i < 3 ? 'var(--bc)' : '#b7c0cb'})}
    ${LAM.map((v,i) => D.txt(b2X(i),174-110*v/7-4,f(v,2),{c:'tmb',s:1,n:1,size:10})).join('')}
    ${D.txt(480,208,'variância explicada: '+f(100*FR[0],1)+' · '+f(100*FR[1],1)+' · '+f(100*FR[2],1)+'%',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,226,'acumulada: '+f(100*CUM[0],1)+' → '+f(100*CUM[1],1)+' → '+f(100*CUM[2],1)+'%',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,246,'Σλ = '+f(TOT,0)+' = nº de variáveis (traço de R)',{c:'t2',s:1,n:1})}
    ${D.txt(480,264,'3 componentes bastam para o risco de juros',{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CARGAS wⱼ DOS 3 PRIMEIROS CP',s:2,n:2,hot:[2]})}
    ${hline(668,926,LY(0),2)}${vline(668,56,218,2)}
    ${[.5,0,-.5].map(v => D.txt(664,LY(v)+4,v === 0 ? '0' : f(v,1),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${TN.map((t,i) => D.txt(LX(i),232,t,{c:'tm',s:2,n:2,size:10})).join('')}
    ${[0,1,2].map(k => D.curve(path(TN.map((_,i) => [LX(i), LY(W[k][i])])),{s:2,n:2,col:SC[k],w:2.6})).join('')}
    ${[0,1,2].map(k => TN.map((_,i) => dot(LX(i), LY(W[k][i]), 2, 3.4, SC[k])).join('')).join('')}
    ${['CP1 nível','CP2 inclinação','CP3 curvatura'].map((t,k) => D.curve(`M664 ${244+k*13-4} L680 ${244+k*13-4}`,{s:2,n:2,col:SC[k],w:3}) + D.txt(686,244+k*13,t,{c:k===0?'tmb':'tm',a:'start',s:2,n:2,size:10.5,hot:k===0?[2]:[]})).join('')}
    ${D.txt(800,244,'CP1 ≈ 0,36 em todos',{c:'t2',a:'start',s:2,n:2})}${D.txt(800,257,'os vértices: choque',{c:'t2',a:'start',s:2,n:2})}${D.txt(800,270,'paralelo da curva',{c:'t2',a:'start',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'CENÁRIO DE CHOQUE · ESCORES s = Wᵀz',s:3,n:3,hot:[3]})}
    ${hline(44,290,445,3)}
    ${D.bars({x:44,y:345,w:246,h:100,vals:DY,max:24,gap:4,s:3,n:3,labels:TN,lsize:10,cols:() => '#b7c0cb'})}
    ${DY.map((v,i) => D.txt(b4X(i),B4Y(v)+14,String(v),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.curve(path(REC(1).map((v,i) => [b4X(i), B4Y(v)])),{s:3,n:3,col:'#7d8b9b',w:2,c:'dash'})}
    ${D.curve(path(REC(3).map((v,i) => [b4X(i), B4Y(v)])),{s:3,n:3,w:2.6})}
    ${REC(3).map((v,i) => dot(b4X(i), B4Y(v), 3, 3.2)).join('')}
    ${D.txt(165,484,'s = Wᵀz: '+f(SCO[0],2)+' · '+f(SCO[1],2)+' · '+f(SCO[2],2),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,503,'barras: Δy em bp · tracejado 1 CP · cheio 3 CP',{c:'t2',s:3,n:3})}
    ${D.txt(165,521,'RMSE bp (1·2·3 CP): '+f(RM(1),2)+' · '+f(RM(2),2)+' · '+f(RM(3),2),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,539,'CP1 sozinho carrega '+f(SCO[0]/Math.sqrt(LAM[0]),2)+' desvios-padrão do fator',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CARTEIRA · EXPOSIÇÃO eⱼ E VARIÂNCIA',s:4,n:4,hot:[4]})}
    ${hline(354,520,445,4)}
    ${D.bars({x:360,y:345,w:150,h:100,vals:CON.slice(0,4).map(v => v/VAR),max:1,gap:8,s:4,n:4,labels:['CP1','CP2','CP3','CP4'],lsize:10,cols:i => i === 0 ? 'var(--bc)' : '#b7c0cb'})}
    ${CON.slice(0,4).map((v,i) => D.txt(b5X(i),445-100*v/VAR-4,f(100*v/VAR,1),{c:'tmb',s:4,n:4,size:10.5})).join('')}
    ${D.txt(560,334,'eⱼ = wⱼ′(σ∘DV01)',{c:'t2',s:4,n:4,size:10.5})}
    ${EXP.slice(0,4).map((v,i) => D.txt(536,356+i*22,'e'+['₁','₂','₃','₄'][i]+' = '+f(v,1),{c:'tmb',a:'start',s:4,n:4,size:11,hot:i === 0 ? [4] : []})).join('')}
    ${D.txt(480,476,'σₚ² = Σⱼ λⱼ eⱼ² = '+ki(VAR)+' (R$ mil)²',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,495,'σₚ = R$ '+km(SP)+' mil por dia',{c:'tm',s:4,n:4,size:11.5})}
    ${D.txt(480,514,'direto DV01′ΣDV01: '+ki(VARR)+' (igual)',{c:'t2',s:4,n:4})}
    ${D.txt(480,534,'CP1 responde por '+f(100*CON[0]/VAR,1)+'% da variância',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'VaR 99% POR Nº DE COMPONENTES',s:5,n:5,hot:[5]})}
    ${hline(660,926,445,5)}
    ${D.bars({x:668,y:345,w:240,h:100,vals:UND,max:e6,gap:8,s:5,n:5,labels:MS.map(m => m+' CP'),lsize:10,cols:i => i < 3 ? 'var(--bc)' : '#b7c0cb'})}
    ${UND.map((v,i) => D.txt(b6X(i),445-100*v/e6-4,f(v,2)+'%',{c:'tmb',s:5,n:5,size:10})).join('')}
    ${D.txt(795,334,'subestimativa do VaR (%)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,476,'VaR 99%: 1 CP '+km(VAR99(1))+' · 2 CP '+km(VAR99(2)),{c:'tm',s:5,n:5,size:11.5})}
    ${D.txt(795,495,'3 CP '+km(VAR99(3))+' · 8 CP '+km(VAR99(8))+' (R$ mil)',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,514,'zerar e₁, e₂, e₃ deixa '+f(RESID3,2)+'% da variância',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(795,534,'cada CP omitido só retira variância',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Correlação', d:'$\\rho_{ij}=e^{-\\kappa|\\tau_i-\\tau_j|}$', cap:`Os oito vértices da curva de juros, de 3 meses a 10 anos, são muito correlacionados: de ${f(R[0][7],2)} entre as pontas a ${f(R[0][1],2)} entre os dois vértices mais curtos. A matriz 8×8 de correlações ρᵢⱼ = e^(−0,06·|τᵢ−τⱼ|) é o ponto de partida.`,
      ex:'\\rho_{3m,10a}=e^{-0{,}06\\times9{,}75}='+tx(R[0][7],2)},
    {t:'Autovalores', d:'$\\Sigma w=\\lambda w$', cap:`Maximizar a variância de wᵀz com ‖w‖ = 1 leva ao problema de autovalores: λ = ${f(LAM[0],2)}, ${f(LAM[1],2)} e ${f(LAM[2],2)}. Os três primeiros componentes explicam ${pc(CUM[2])} da variância total (Σλ = 8).`,
      ex:'\\textstyle\\sum_{j\\le3}\\lambda_j/8=\\tfrac{'+tx(LAM[0]+LAM[1]+LAM[2],2)+'}{8}='+tx(CUM[2],3)},
    {t:'Cargas', d:'$w_1,w_2,w_3$', cap:`As cargas têm forma própria: CP1 é quase constante (${f(W[0][0],2)} a ${f(W[0][7],2)}), um deslocamento paralelo da curva (nível); CP2 vai de ${f(W[1][0],2)} a ${f(W[1][7],2)} (inclinação); CP3 dobra o meio contra as pontas (curvatura).`,
      ex:'w_1\\approx0{,}36\\ \\text{em todos os vértices}'},
    {t:'Escores', d:'$s=W^\\top z$', cap:`Um choque de ${DY.join(', ')} bp nos oito vértices, padronizado pela volatilidade, tem escores ${f(SCO[0],2)}, ${f(SCO[1],2)} e ${f(SCO[2],2)}: quase todo nível. Com 1 componente o erro é ${f(RM(1),2)} bp (RMSE); com 3, ${f(RM(3),2)} bp.`,
      ex:'s_1=w_1^\\top z='+tx(SCO[0],2)+';\\ \\ \\mathrm{RMSE}_3='+tx(RM(3),2)+'\\text{ bp}'},
    {t:'Carteira em fatores', d:'$\\sigma_P^2=\\sum\\lambda_je_j^2$', cap:`A carteira tem DV01 de R$ ${DV.join(', ')} mil/bp por vértice. Sua exposição ao CP1 é e₁ = ${f(EXP[0],1)} e a variância se decompõe em fatores: o nível responde por ${pc(CON[0]/VAR)} de σₚ² = ${ki(VAR)}, ou R$ ${km(SP)} mil por dia.`,
      ex:'\\lambda_1e_1^2='+tx(LAM[0],2)+'\\times'+tx(EXP[0],1)+'^2='+kt(CON[0],0)},
    {t:'Quantos fatores', d:'$\\mathrm{VaR}=2{,}326\\,\\sigma_P$', cap:`O VaR 99% de um dia é 2,326·σₚ = R$ ${km(VAR99(8))} mil. Com 1 componente a subestimativa é ${pc(UND[0]/100,2)}, com 3 componentes ${pc(UND[2]/100,2)}. Basta hedgear e₁, e₂ e e₃ para neutralizar quase todo o risco de curva.`,
      ex:'\\mathrm{VaR}_{3\\,CP}='+tx(Q99,3)+'\\times'+tx(Math.sqrt(CON.slice(0,3).reduce((s,v) => s+v, 0)),1)+'='+kt(VAR99(3),1), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\rho_{ij}=e^{-\\kappa\\,|\\tau_i-\\tau_j|},\\qquad \\kappa=0{,}06', lbl:'correlação entre vértices (ilustrativa)'},
    {n:1, tex:'\\Sigma\\,w_j=\\lambda_j\\,w_j,\\quad \\lambda_1\\ge\\dots\\ge\\lambda_p', lbl:'componentes principais = autovetores'},
    {n:1, tex:'\\text{explicada}_m=\\sum_{j\\le m}\\lambda_j\\Big/\\sum_{j=1}^{p}\\lambda_j', lbl:'fração da variância explicada'},
    {n:2, tex:'w_j^\\top w_k=\\delta_{jk},\\qquad \\mathrm{Var}(w_j^\\top z)=\\lambda_j', lbl:'cargas ortonormais; variância = autovalor'},
    {n:3, tex:'s=W^\\top z,\\qquad \\hat z_m=\\sum_{j\\le m}s_j\\,w_j', lbl:'escores e reconstrução com m componentes'},
    {n:4, tex:'e_j=w_j^\\top(\\sigma\\circ\\mathrm{DV01}),\\quad \\sigma_P^2=\\sum_j\\lambda_je_j^2', lbl:'exposição e variância da carteira por fator'},
    {n:5, tex:'\\mathrm{VaR}_m=2{,}326\\sqrt{\\textstyle\\sum_{j\\le m}\\lambda_je_j^2}', lbl:'VaR 99% com m componentes'}
  ],
  charts:[
    {name:'Cargas por prazo', prov:'calc', note:'Autovetores da matriz de correlação do diagrama (Jacobi), por vértice de 3 meses a 10 anos. CP1 é plano (nível), CP2 cruza o zero (inclinação) e CP3 dobra o meio (curvatura).',
      fn: api => DL.C.lines({xmin:0, xmax:10.5, ymin:-.6, ymax:.7, xl:'prazo do vértice (anos)', yl:'carga', xt:[0,2,4,6,8,10], yt:[-.5,0,.5], xf:v => String(v), yf:v => api.nf(v,1), tf:v => api.nf(v,3), endLabels:false,
        series:[['CP1 nível',0],['CP2 inclinação',2],['CP3 curvatura',4]].map(([n,c],k) => ({name:n, pts:TAU.map((t,i) => [t, W[k][i]]), col:DL.SER[c], w:2.6})), dur:2400})(api)},
    {name:'Variância explicada', prov:'calc', note:'Fração de Σλ = 8 por componente, para a mesma correlação. Os três primeiros somam 96,1%; os cinco últimos, menos de 4%.',
      fn: api => DL.C.bars({cats:LAM.map((_,i) => 'CP'+(i+1)), series:[{name:'variância explicada', vals:FR.map(v => 100*v), colf:i => i < 3 ? DL.SER[0] : '#9aa7b5'}], dec:1, unit:'%', xl:'variância explicada (%)', catHead:'Componente', max:100, horiz:true,
        tipx:i => 'acumulada '+api.nf(100*CUM[i],1)+'%'})(api)}
  ],
  cards:{
    oque:'A PCA acha direções ortogonais de variância máxima: autovetores da matriz de covariância (ou correlação). Resume muitas variáveis correlacionadas em poucos fatores não correlacionados.',
    intuicao:'A curva de juros quase só desloca, inclina e dobra: três componentes carregam 96% da variância, e a carteira pode ser medida e hedgeada em três fatores em vez de oito vértices.',
    quando:'VaR e hedge de curva de juros, cenários de estresse coerentes, redução de dimensão antes de regressões e de segmentação de clientes.',
    limite:'Os componentes são combinações sem rótulo econômico garantido, dependem da escala (correlação × covariância) e da janela, e podem mudar de sinal ou de ordem.',
    custo:'Autodecomposição O(p³) sobre p×p, ou SVD dos dados centrados; em Spark, a covariância sai por agregação distribuída e a decomposição roda no driver.'
  },
  refs:[
    {k:'paper', t:'Hotelling, H. (1933). Analysis of a complex of statistical variables into principal components. Journal of Educational Psychology, 24(6), 417–441.', u:'https://doi.org/10.1037/h0071325'},
    {k:'paper', t:'Litterman, R.; Scheinkman, J. (1991). Common Factors Affecting Bond Returns. The Journal of Fixed Income, 1(1), 54–61.', u:'https://doi.org/10.3905/jfi.1991.692347'},
    {k:'read', t:'Johnson, R. A.; Wichern, D. W. (2007). Applied Multivariate Statistical Analysis, 6th ed. Pearson.'}
  ],
  books:[]
});
})();
