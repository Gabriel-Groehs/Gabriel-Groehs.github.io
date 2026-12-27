/* Álgebra Linear Numérica (guia, cap. 2) — PCA da curva de juros pelo teorema espectral:
   Σ = QΛQᵀ, Eckart–Young (posto k), cargas (nível, inclinação, curvatura), exposição da carteira e hedge.
   Covariância ESTILIZADA como na página: σ(τ) = 5·(0,6 + 0,6·e^(−τ/3)) pb/dia e correlação e^(−κ|τi−τj|), κ = 0,05.
   Carteira: perda por +1 pb em cada vértice (R$ mil). Tudo sai das contas abaixo (Jacobi para autovalores). */
(function(){
const TAU = [.25,.5,1,2,3,5,7,10,15,20,30], N = TAU.length, KAP = .05;
const SIG = TAU.map(t => 5*(.6 + .6*Math.exp(-t/3)));
const COV = (k=KAP) => TAU.map((ti,i) => TAU.map((tj,j) => SIG[i]*SIG[j]*Math.exp(-k*Math.abs(ti-tj))));
function eigSym(A){
  const n = A.length, a = A.map(r => r.slice()), V = a.map((r,i) => r.map((_,j) => i===j?1:0));
  let diag = 0; for (let i=0;i<n;i++) diag += a[i][i]*a[i][i];
  for (let sw=0; sw<60; sw++){
    let off = 0; for (let p=0;p<n;p++) for (let q=p+1;q<n;q++) off += a[p][q]*a[p][q];
    if (off < 1e-24*(diag+1e-300)) break;
    for (let p=0;p<n;p++) for (let q=p+1;q<n;q++){
      const apq = a[p][q]; if (Math.abs(apq) < 1e-300) continue;
      const th = (a[q][q]-a[p][p])/(2*apq), t = (th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)), c = 1/Math.sqrt(t*t+1), s = t*c;
      for (let k=0;k<n;k++){ const x=a[k][p], y=a[k][q]; a[k][p]=c*x-s*y; a[k][q]=s*x+c*y; }
      for (let k=0;k<n;k++){ const x=a[p][k], y=a[q][k]; a[p][k]=c*x-s*y; a[q][k]=s*x+c*y; }
      for (let k=0;k<n;k++){ const x=V[k][p], y=V[k][q]; V[k][p]=c*x-s*y; V[k][q]=s*x+c*y; }
    }
  }
  const idx = [...Array(n).keys()].sort((i,j) => a[j][j]-a[i][i]);
  return {vals: idx.map(i => a[i][i]), vecs: idx.map(i => V.map(r => r[i]))};
}
function pca(k=KAP){
  const S = COV(k), e = eigSym(S), tot = e.vals.reduce((x,y) => x+y, 0), v = e.vecs.slice(0,3).map(x => x.slice());
  if (v[0].reduce((x,y) => x+y, 0) < 0) v[0] = v[0].map(z => -z);
  if (v[1][N-1]-v[1][0] < 0) v[1] = v[1].map(z => -z);
  if (v[2][5] < 0) v[2] = v[2].map(z => -z);
  return {S, lam:e.vals, tot, v, share:e.vals.map(l => l/tot)};
}
const P = pca(), S = P.S, LAM = P.lam, V = P.v, SH = P.share;
const CUM = SH.map((_,i) => SH.slice(0,i+1).reduce((x,y) => x+y, 0));
const TR = LAM.reduce((x,y) => x+y, 0), REST = LAM.slice(3).reduce((x,y) => x+y, 0);
const LV = [1,2,4,6,8,12,10,9,5,3,1];                       // perda por +1 pb em cada vértice (R$ mil)
const LJ = V.map(v => v.reduce((s,x,i) => s + LV[i]*x, 0));  // perda por +1 pb de cada fator
const SD = LAM.slice(0,3).map(Math.sqrt), LOSS = LJ.map((l,j) => l*2*SD[j]);
const I2 = 3, I10 = 7;                                       // hedge com 2 e 10 anos
const a11 = V[0][I2], a12 = V[0][I10], a21 = V[1][I2], a22 = V[1][I10], det = a11*a22 - a12*a21;
const H = [(a22*LJ[0] - a12*LJ[1])/det, (-a21*LJ[0] + a11*LJ[1])/det];
const LV2 = LV.map((l,i) => l - (i===I2 ? H[0] : 0) - (i===I10 ? H[1] : 0));
const sdOf = L => Math.sqrt(L.reduce((s,li,i) => s + L.reduce((t,lj,j) => t + li*lj*S[i][j], 0), 0));
const SD0 = sdOf(LV), SD1 = sdOf(LV2), NET1 = LV2.reduce((x,y) => x+y, 0);
const SUMLV = LV.reduce((x,y) => x+y, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pct = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'linalg', name:'Álgebra Linear', full:'PCA da curva de juros: autovalores, cargas e hedge',
  authors:'Carl Eckart & Gale Young · Robert Litterman & José Scheinkman', venue:'Psychometrika (1936) · Journal of Fixed Income (1991)',
  fam:'m1', tipo:'rep', apps:['tab','ts'],
  summary:'Três autovetores da matriz de covariância explicam 93% do movimento de uma curva de juros: nível, inclinação e curvatura. Com eles, um hedge de dois contratos corta o risco da carteira em 79%.',
  diaTitle:'covariância Σ = QΛQᵀ, cargas dos fatores, exposição da carteira e hedge',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    /* A: covariância */
    const gx = 70, gy = 80, pit = 15;
    const lab = [[0,'0,25'],[3,'2'],[7,'10'],[10,'30']];
    /* B: autovalores */
    const bx = 384, by = 70, bw = 236, bh = 120, bpit = (bw - 3*10)/11 + 3;
    const cxB = i => bx + i*bpit + (bpit-3)/2, yB = p => by + bh - bh*p;
    /* C: cargas */
    const X = t => 690 + t*232/30, Y = v => 158 - 135*v;
    const line = k => 'M' + TAU.map((t,i) => X(t).toFixed(1) + ' ' + Y(V[k][i]).toFixed(1)).join(' L');
    const SC = [DL.SER[0], DL.SER[1], DL.SER[5]];
    /* D: exposição */
    const dx = 70, dyb = 334, dh = 56, dp = 17, gy2 = 418;
    const vlab = ['0,25','','1','2','3','5','7','10','15','20','30'];
    return `
    ${D.plate({x:20,y:26,w:300,h:262,label:'COVARIÂNCIA Σ · 11 VÉRTICES',s:0,n:0,hot:[0]})}
    ${D.txt(44,62,'τ (anos)',{c:'t2',a:'start',s:0,n:0})}
    ${lab.map(([j,t]) => D.txt(gx+pit*j+7,gy-4,t,{c:'tm',s:0,n:0,size:10})).join('')}
    ${lab.map(([i,t]) => D.txt(gx-6,gy+pit*i+11,t,{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${D.grid({x:gx,y:gy,rows:N,cols:N,cell:14,gap:1,s:0,n:0,vals:(i,j) => S[i][j]/S[0][0],badge:false})}
    ${D.txt(259,gy-4,'σ',{c:'tmb',s:0,n:0,hot:[0],size:12})}
    ${D.grid({x:252,y:gy,rows:N,cols:1,cell:14,gap:1,s:0,n:0,vals:(i) => (SIG[i]-3)/3,badge:false})}
    ${D.txt(272,gy+11,f(SIG[0],1),{c:'tm',a:'start',s:0,n:0,size:10})}
    ${D.txt(272,gy+pit*10+11,f(SIG[10],1),{c:'tm',a:'start',s:0,n:0,size:10})}
    ${D.txt(170,262,'Σᵢⱼ = σᵢσⱼ·e'+sb('',null,'−κ|τᵢ−τⱼ|')+', κ = 0,05',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(170,278,'σ em pb/dia · tr Σ = '+f(TR),{c:'t2',s:0,n:0,hot:[0]})}

    ${E([[320,150],[352,150]],{s:1,n:1})}
    ${D.plate({x:352,y:26,w:290,h:262,label:'AUTOVALORES · Σ = QΛQᵀ',s:1,n:1,hot:[1,2]})}
    ${[1,.5,0].map(p => D.txt(bx-6,yB(p)+4,p===0?'0':Math.round(100*p)+'%',{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${D.curve(`M${bx-2} ${by+bh} L${bx+bw} ${by+bh}`,{s:1,n:1,col:'#7d8b9b',w:1.3})}
    ${D.bars({x:bx,y:by,w:bw,h:bh,vals:SH,max:1,gap:3,s:1,n:1,labels:SH.map((_,i) => String(i+1)),lsize:10})}
    ${D.txt(cxB(0)+14,112,pct(SH[0]),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(cxB(1),yB(SH[1])-10,pct(SH[1]),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(cxB(2),yB(SH[2])-4,pct(SH[2]),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(566,222,'componente principal j',{c:'t2',s:1,n:1})}
    ${D.curve('M'+CUM.map((c,i) => cxB(i).toFixed(1)+' '+yB(c).toFixed(1)).join(' L'),{s:2,n:2,w:2.2})}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${cxB(2).toFixed(1)}" cy="${yB(CUM[2]).toFixed(1)}" r="5"/></g>
    ${D.txt(cxB(2)+8,yB(CUM[2])-9,pct(CUM[2]),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.brace({x1:bx,x2:bx+3*bpit-3,y:209,label:'k = 3',s:2,n:2,hot:[2]})}
    ${D.txt(497,256,'λ₁ = '+f(LAM[0])+' · λ₂ = '+f(LAM[1])+' · λ₃ = '+f(LAM[2]),{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(497,274,'resto (i > 3): '+f(REST)+' = '+pct(REST/TR)+' de '+f(TR),{c:'t2',s:2,n:2,hot:[2]})}

    ${E([[642,150],[662,150]],{s:3,n:3})}
    ${D.plate({x:662,y:26,w:278,h:262,label:'CARGAS · COLUNAS DE Q',s:3,n:3,hot:[3]})}
    ${['nível','inclinação','curvatura'].map((t,k) => D.curve(`M${[676,740,832][k]} 58 L${[690,754,846][k]} 58`,{s:3,n:3,col:SC[k],w:3}) + D.txt([694,758,850][k],62,t,{c:'tm',a:'start',s:3,n:3,size:10.5})).join('')}
    ${D.curve('M690 158 L926 158',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${D.curve('M690 84 L690 240',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${[.5,0,-.5].map(v => D.txt(684,Y(v)+4,(v>0?'+':v<0?'−':'')+f(Math.abs(v),1),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[0,10,20,30].map(t => D.txt(X(t),256,String(t),{c:'tm',s:3,n:3,size:10})).join('')}
    ${[0,1,2].map(k => D.curve(line(k),{s:3,n:3,col:SC[k],w:2.6})).join('')}
    ${D.txt(800,276,'vértice τ (anos)',{c:'t2',s:3,n:3})}

    ${E([[800,288],[800,293],[260,293],[260,414]],{s:4,n:4})}
    ${D.plate({x:20,y:304,w:450,h:250,label:'EXPOSIÇÃO AOS FATORES',s:4,n:4,hot:[4]})}
    ${D.bars({x:dx,y:dyb,w:11*dp-3,h:dh,vals:LV,max:12,gap:3,s:4,n:4,labels:vlab,lsize:10})}
    ${LV.map((l,i) => D.txt(dx+i*dp+7, dyb+dh-dh*l/12-3, String(l), {c:'tm',s:4,n:4,size:10})).join('')}
    ${D.grid({x:dx,y:gy2,rows:3,cols:N,cell:14,gap:3,s:4,n:4,badge:false,vals:(k,i) => Math.min(1,Math.abs(V[k][i])/.5),colf:(v,k,i) => V[k][i] >= 0 ? 'var(--bc)' : '#7d8b9b'})}
    ${['v₁','v₂','v₃'].map((t,k) => D.txt(dx-6,gy2+k*17+11,t,{c:'tmb',a:'end',s:4,n:4,hot:[4]})).join('')}
    ${[0,1,2].map(k => D.txt(284,gy2+k*17+12,'L'+['₁','₂','₃'][k]+' = '+f(LJ[k],1),{c:'tmb',a:'start',s:4,n:4,hot:[4]})).join('')}
    ${D.txt(274,352,'Lᵢ: perda por +1 pb',{c:'t2',a:'start',s:4,n:4})}
    ${D.txt(274,368,'em cada vértice (R$ mil)',{c:'t2',a:'start',s:4,n:4})}
    ${D.txt(274,384,'Σ Lᵢ = '+SUMLV,{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(245,494,'Lⱼ: perda por +1 pb de cada fator',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(245,512,'vⱼ colorido: carga > 0 · cinza: carga < 0',{c:'t2',s:4,n:4})}
    ${D.txt(245,530,'3 números no lugar de 11 DV01 por vértice',{c:'t2',s:4,n:4})}

    ${E([[470,430],[490,430]],{s:5,n:5})}
    ${D.plate({x:490,y:304,w:450,h:250,label:'ESTRESSE +2σ E HEDGE POR 2 CONTRATOS',s:5,n:5,hot:[5]})}
    ${D.txt(520,336,'perda com +2σ (R$ mil)',{c:'t2',a:'start',s:5,n:5})}
    ${D.bars({x:520,y:358,w:132,h:96,vals:LOSS,max:LOSS[0],gap:12,s:5,n:5,labels:['CP1','CP2','CP3'],lsize:10})}
    ${LOSS.map((l,k) => D.txt(520+k*48+18,358+96-96*l/LOSS[0]-4,f(l,1),{c:'tmb',s:5,n:5,hot:[5],size:10.5})).join('')}
    ${D.txt(520,484,'perda = Lⱼ · 2√λⱼ',{c:'t2',a:'start',s:5,n:5})}
    ${D.txt(520,500,'16,0 × 2 × '+f(SD[0])+' = '+f(LOSS[0],1),{c:'t2',a:'start',s:5,n:5})}
    ${D.txt(684,336,'hedge: A·h = L (CP1, CP2)',{c:'t2',a:'start',s:5,n:5})}
    ${[[0,'2'],[1,'10']].map(([j,t]) => D.txt(707+j*36,352,t,{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.grid({x:690,y:358,rows:2,cols:2,cell:34,gap:2,s:5,n:5,nums:true,fmt:(v,i,j) => f(i===0?(j===0?a11:a12):(j===0?a21:a22)),badge:false,vals:(i,j) => Math.abs(i===0?(j===0?a11:a12):(j===0?a21:a22))/.5,label:'A',ly:16})}
    ${D.op({x:778,y:393,r:9,t:'×',s:5,n:5})}
    ${D.grid({x:792,y:358,rows:2,cols:1,cell:34,gap:2,s:5,n:5,nums:true,fmt:(v,i) => f(H[i],1),badge:false,vals:() => .75,label:'h',ly:16})}
    ${D.op({x:850,y:393,r:9,t:'=',s:5,n:5})}
    ${D.grid({x:862,y:358,rows:2,cols:1,cell:34,gap:2,s:5,n:5,nums:true,fmt:(v,i) => f(LJ[i],1),badge:false,vals:() => .75,label:'L',ly:16})}
    ${D.txt(684,468,'DV01 +'+f(H[0],1)+' em 2a e +'+f(H[1],1)+' em 10a',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(684,486,'DV01 líquido: −'+f(SUMLV,1)+' → '+f(-NET1,1),{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(715,520,'σ do P&L diário: '+f(SD0,1)+' → '+f(SD1,1)+' (R$ mil)',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(715,538,'resto: componentes 4 a 11, que os contratos não cobrem',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Matriz de covariância', d:'$\\Sigma_{ij}$ dos 11 vértices', cap:'A covariância das variações diárias da curva tem volatilidade maior no curto prazo (5,8 pb/dia em 3 meses, 3,0 em 30 anos) e correlação que decai com a distância entre vértices. O traço soma 188,19.',
      ex:'\\Sigma_{0{,}25;\\,2}=5{,}76\\cdot4{,}54\\,e^{-0{,}0875}='+tx(S[0][3])},
    {t:'Teorema espectral', d:'$\\Sigma=Q\\Lambda Q^\\top$', cap:'Por ser simétrica, Σ se escreve como QΛQᵀ, com autovalores reais λ₁ ≥ … ≥ λ₁₁ ≥ 0. O primeiro explica 79% da variância total (148,68 de 188,19); o segundo, 10%; o terceiro, 4,2%.',
      ex:'\\lambda_1+\\dots+\\lambda_{11}='+tx(TR)+'=\\operatorname{tr}\\Sigma'},
    {t:'Posto baixo', d:'Eckart–Young, $k=3$', cap:'A melhor aproximação de posto 3, em norma de Frobenius, usa os 3 primeiros componentes e explica 93,2% da variância. Os outros 8 somam só 12,84, ou 6,8% do traço.',
      ex:'\\tfrac{12{,}84}{188{,}19}='+tx(100*REST/TR,1)+'\\%\\ \\text{não explicado}'},
    {t:'Nível, inclinação…', d:'colunas de $Q$: cargas', cap:'As cargas v₁, v₂ e v₃ têm formas reconhecíveis: v₁ tem o mesmo sinal em todos os vértices (nível), v₂ muda de sinal perto de 3 anos (inclinação) e v₃ sobe no meio e cai nas pontas (curvatura).',
      ex:'v_2(3\\text{ anos})='+tx(V[1][4],3)+',\\ \\ v_3(30\\text{ anos})='+tx(V[2][10])},
    {t:'Exposição da carteira', d:'$L_j=\\sum_i L_i v_{ij}$', cap:'A carteira perde R$ 61 mil por +1 pb paralelo, distribuídos pelos vértices. Projetada nas cargas, vira 3 números: 16,0 de perda por +1 pb de nível, 9,4 de inclinação e 10,9 de curvatura.',
      ex:'L_1=0{,}45\\cdot1+0{,}44\\cdot2+\\dots+0{,}08\\cdot1='+tx(LJ[0],1)},
    {t:'Estresse e hedge', d:'+2σ e 2 contratos', cap:'Um choque de +2σ no nível custa R$ 390 mil, contra 82 e 61 mil nos outros fatores. Dois contratos, de DV01 +26,5 em 2 anos e +33,9 em 10 anos, zeram L₁ e L₂ e cortam o risco diário de 201,8 para 42,8.',
      ex:tx(LJ[0],1)+'\\cdot2\\cdot'+tx(SD[0])+'='+tx(LOSS[0],1)+';\\ \\ \\sigma:\\,'+tx(SD0,1)+'\\to'+tx(SD1,1)}
  ],
  fm:[
    {n:0, tex:'\\Sigma_{ij}=\\sigma_i\\sigma_j\\,e^{-\\kappa|\\tau_i-\\tau_j|}', lbl:'covariância estilizada da curva de juros'},
    {n:1, tex:'\\Sigma=Q\\Lambda Q^{\\top},\\quad \\Sigma q_j=\\lambda_j q_j', lbl:'teorema espectral para matriz simétrica'},
    {n:2, tex:'\\frac{\\|X-X_k\\|_F^{2}}{\\|X\\|_F^{2}}=\\frac{\\sum_{i>k}\\lambda_i}{\\sum_i\\lambda_i}', lbl:'Eckart–Young: fração não explicada pelo posto k'},
    {n:3, tex:'v_j=q_j,\\quad \\|v_j\\|=1,\\quad v_i^{\\top}v_j=0', lbl:'cargas: direções principais ortonormais'},
    {n:4, tex:'L_j=\\sum_{i=1}^{11}L_i\\,v_{ij}', lbl:'exposição da carteira ao fator j'},
    {n:5, tex:'\\text{perda}_j=L_j\\cdot2\\sqrt{\\lambda_j}', lbl:'choque de +2 desvios-padrão no fator j'},
    {n:5, tex:'\\begin{pmatrix}v_{1,2}&v_{1,10}\\\\v_{2,2}&v_{2,10}\\end{pmatrix}h=\\begin{pmatrix}L_1\\\\L_2\\end{pmatrix}', lbl:'hedge: zera a exposição aos dois primeiros fatores'}
  ],
  charts:[
    {name:'Cargas dos 3 componentes', prov:'sim', note:'Covariância estilizada da página (volatilidade decrescente e correlação e^(−0,05|Δτ|)), autovetores por Jacobi. Os formatos de nível, inclinação e curvatura nascem só da estrutura de correlação.',
      fn: api => DL.C.lines({xmin:0, xmax:30, ymin:-.7, ymax:.7, xl:'vértice (anos)', yl:'carga', xt:[0,10,20,30], yt:[-.6,-.3,0,.3,.6], xf:v => String(v), yf:v => (v<0?'−':'')+Math.abs(v).toFixed(1).replace('.',','), tf:v => api.nf(v,2),
        series:[{name:'CP1 nível', pts:TAU.map((t,i) => [t,V[0][i]]), col:DL.SER[0], w:2.6},{name:'CP2 inclinação', pts:TAU.map((t,i) => [t,V[1][i]]), col:DL.SER[1]},{name:'CP3 curvatura', pts:TAU.map((t,i) => [t,V[2][i]]), col:DL.SER[5]}], dur:2400})(api)},
    {name:'Variância explicada × κ', prov:'sim', note:'Mesma covariância estilizada, variando o decaimento κ da correlação. Quanto mais lento, mais o nível domina: 3 fatores explicam de 99% (κ = 0,01) a 74% (κ = 0,3).',
      fn: api => {
        const ks = []; for (let k=.01; k<=.3001; k+=.01) ks.push(+k.toFixed(3));
        const sh = ks.map(k => pca(k).share);
        const cum = n => ks.map((k,i) => [k, 100*sh[i].slice(0,n).reduce((x,y) => x+y, 0)]);
        return DL.C.lines({xmin:.01, xmax:.3, ymin:50, ymax:100, xl:'decaimento κ', yl:'variância explicada (%)', xt:[.05,.1,.15,.2,.25,.3], yt:[50,60,70,80,90,100], xf:v => String(v).replace('.',','), tf:v => api.nf(v,1)+'%', endLabels:true,
          series:[{name:'CP1', pts:cum(1), col:DL.SER[0]},{name:'CP1 a 2', pts:cum(2), col:DL.SER[1]},{name:'CP1 a 3', pts:cum(3), col:DL.SER[5]}]})(api);
      }}
  ],
  cards:{
    oque:'Decomposição espectral da covariância dos vértices de uma curva de juros: poucos autovetores concentram quase toda a variância e viram fatores de risco.',
    intuicao:'Onze taxas se movem juntas: em vez de vigiar 11 números, vigiam-se 3 formas (subir, girar, curvar) e quanto a carteira perde em cada uma.',
    quando:'Hedge de curva, cenários de estresse coerentes com a correlação histórica, IRRBB, redução de dimensão de matrizes de covariância grandes.',
    limite:'Estimar Σ exige PSD e dados suficientes (T maior que N); cargas mudam entre regimes, e hedge por 2 contratos deixa risco nos componentes menores.',
    custo:'Jacobi ou QR simétrico: O(n³) por decomposição completa; só os k primeiros autovetores custam O(n²k) por métodos iterativos (Lanczos).'
  },
  refs:[
    {k:'paper', t:'Eckart, C.; Young, G. (1936). The approximation of one matrix by another of lower rank. Psychometrika, 1(3), 211–218.', u:'https://doi.org/10.1007/BF02288367'},
    {k:'paper', t:'Litterman, R.; Scheinkman, J. (1991). Common factors affecting bond returns. The Journal of Fixed Income, 1(1), 54–61.', u:'https://doi.org/10.3905/jfi.1991.692347'},
    {k:'read', t:'Golub, G. H.; Van Loan, C. F. (2013). Matrix Computations. 4. ed. Johns Hopkins University Press.'}
  ],
  books:[]
});
})();
