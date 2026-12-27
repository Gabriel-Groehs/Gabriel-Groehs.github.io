/* Cálculo III (guia, cap. 11) — otimização com restrições: multiplicadores de Lagrange na carteira de mínima variância e na
   fronteira eficiente (Merton, 1972), preço-sombra pelo teorema do envelope e contribuições de risco de Euler.
   Três ativos como no capítulo: μ = 8, 12, 16%; σ = 12, 20, 30%; correlação comum ρ = 0,3 (Σ em %²).
   Meta de retorno 10% na segunda parte. Tudo sai das contas abaixo (conferido em Python). */
(function(){
const MU = [8,12,16], VOL = [12,20,30], RHO = .3, NA = ['A','B','C'];
const SG = VOL.map((a,i) => VOL.map((b,j) => (i===j ? 1 : RHO)*a*b));
function inv3(M){
  const [[a,b,c],[d,e,f],[g,h,i]] = M, det = a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g);
  return [[(e*i-f*h)/det,(c*h-b*i)/det,(b*f-c*e)/det],[(f*g-d*i)/det,(a*i-c*g)/det,(c*d-a*f)/det],[(d*h-e*g)/det,(b*g-a*h)/det,(a*e-b*d)/det]];
}
const mv = (M, v) => M.map(r => r.reduce((s,x,j) => s + x*v[j], 0)), dot = (u, v) => u.reduce((s,x,i) => s + x*v[i], 0);
const SI = inv3(SG), ONE = [1,1,1];
const A = dot(ONE, mv(SI,ONE)), B = dot(ONE, mv(SI,MU)), C = dot(MU, mv(SI,MU)), DD = A*C-B*B;
const WMIN = mv(SI,ONE).map(x => x/A), VMIN = 1/A, SMIN = Math.sqrt(VMIN), MMIN = dot(WMIN,MU);
const front = m => { const a = (C-B*m)/DD, b = (A*m-B)/DD, w = mv(SI, ONE.map((o,i) => a*o+b*MU[i])); return {w, v:(A*m*m-2*B*m+C)/DD, l1:a, l2:b, slope:2*(A*m-B)/DD}; };
const MT = 10, FT = front(MT), SDT = Math.sqrt(FT.v), SWT = mv(SG, FT.w), MCT = SWT.map(x => x/SDT), RCT = FT.w.map((w,i) => w*MCT[i]);
const TROWS = [8,10,12,14,16].map(m => Object.assign({m}, front(m)));
const ms = Array.from({length:57}, (_,i) => 4 + i*.25).filter(m => Math.sqrt(front(m).v) <= 34);
    const eff = ms.filter(m => m >= MMIN-.001).map(m => [Math.sqrt(front(m).v), m]), ine = ms.filter(m => m <= MMIN+.001).map(m => [Math.sqrt(front(m).v), m]);
eff.unshift([SMIN, MMIN]); ine.push([SMIN, MMIN]);
const EIG = (() => { const [[a,b,c],[,d,e],[,,g]] = SG; const p1 = b*b+c*c+e*e, q = (a+d+g)/3, p2 = (a-q)**2+(d-q)**2+(g-q)**2+2*p1, p = Math.sqrt(p2/6);
  const B2 = SG.map((r,i) => r.map((x,j) => ((i===j?x-q:x))/p)); const dt = B2[0][0]*(B2[1][1]*B2[2][2]-B2[1][2]*B2[2][1]) - B2[0][1]*(B2[1][0]*B2[2][2]-B2[1][2]*B2[2][0]) + B2[0][2]*(B2[1][0]*B2[2][1]-B2[1][1]*B2[2][0]);
  const phi = Math.acos(Math.max(-1,Math.min(1,dt/2)))/3, e1 = q+2*p*Math.cos(phi), e3 = q+2*p*Math.cos(phi+2*Math.PI/3); return [e3, 3*q-e1-e3, e1]; })();
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'calc3', name:'Cálculo III', full:'Lagrange e a fronteira eficiente: mínima variância com restrições', year:1952,
  authors:'Harry Markowitz · Robert C. Merton', venue:'The Journal of Finance (1952) · Journal of Financial and Quantitative Analysis (1972)',
  fam:'m3', tipo:'rep', apps:['tab'],
  summary:'Minimizar a variância de uma carteira sujeita a investir todo o capital vira um sistema linear pelo método de Lagrange. O multiplicador é o preço-sombra, e a solução desenha a fronteira eficiente.',
  diaTitle:'covariância, Lagrangiano, mínima variância, fronteira, preço-sombra do retorno e contribuições de Euler',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E2 = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const path = (pts, X, Y) => 'M' + pts.map(p => X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' L');
    const numGrid = (x, y, vals, cell, n, fmt, o={}) => {
      const rows = vals.length, cols = vals[0].length, mx = Math.max(...vals.flat().map(Math.abs));
      let t = D.grid(Object.assign({x,y,rows,cols,cell,gap:o.gap||3,s:n,n,badge:false,vals:(i,j) => .12+.55*Math.abs(vals[i][j])/mx}, o.g||{}));
      vals.forEach((r,i) => r.forEach((v,j) => { t += D.txt(x+j*(cell+(o.gap||3))+cell/2, y+i*(cell+(o.gap||3))+cell/2+4, fmt(v,i,j), {c:'tmb',s:n,n,size:o.size||12}); }));
      return t;
    };
    /* P0 */
    const gx0 = 74;
    /* P2 */
    const bx2 = 360, bw2 = 120, by2 = 70, bh2 = 120;
    /* P3: fronteira */
    const X3 = s => 52 + (s-8)*9.15, Y3 = m => 470 - (m-4)*10;
    /* P5 */
    const sx5 = i => 690 + i*70;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'RETORNOS E COVARIÂNCIA Σ',s:0,n:0,hot:[0]})}
    ${['A','B','C'].map((t,j) => D.txt(gx0+j*45+21,68,t,{c:'tmb',s:0,n:0,size:12.5})).join('')}
    ${NA.map((t,i) => D.txt(gx0-8,101+i*45,t,{c:'tmb',a:'end',s:0,n:0,size:12.5})).join('')}
    ${numGrid(gx0,76,SG,42,0,v => f(v,0),{size:12.5,gap:3})}
    ${D.txt(238,68,'μ',{c:'tmb',s:0,n:0,size:12})}${D.txt(280,68,'σ',{c:'tmb',s:0,n:0,size:12})}
    ${MU.map((m,i) => D.txt(238,101+i*45,m+'%',{c:'t2',s:0,n:0,size:12}) + D.txt(280,101+i*45,VOL[i]+'%',{c:'t2',s:0,n:0,size:12})).join('')}
    ${D.txt(166,226,'Σᵢⱼ = ρ·σᵢ·σⱼ, ρ = 0,3 · unidades: %²',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(166,244,'Σ definida positiva: λ = '+f(EIG[0],1)+' · '+f(EIG[1],1)+' · '+f(EIG[2],1),{c:'t2',s:0,n:0,hot:[0],size:11})}
    ${D.txt(166,262,'mais retorno, mais risco: C rende 16% a σ = 30%',{c:'t2',s:0,n:0,size:11})}

    ${E2([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LAGRANGIANO · SISTEMA KKT',s:1,n:1,hot:[1]})}
    ${['KKT','w, λ','lado dir.'].map((t,k) => D.txt([410,531,590][k],60,t,{c:'tmb',s:1,n:1,size:11})).join('')}
    ${numGrid(348,70,[[SG[0][0],SG[0][1],SG[0][2],-1],[SG[1][0],SG[1][1],SG[1][2],-1],[SG[2][0],SG[2][1],SG[2][2],-1],[1,1,1,0]],34,1,(v,i,j) => f(v,0),{size:11,gap:2,g:{colf:(v,i,j) => i===3||j===3 ? '#7d8b9b' : 'var(--bc)'}})}
    ${D.op({x:496,y:142,r:9,t:'×',s:1,n:1})}
    ${['w₁','w₂','w₃','λ'].map((t,i) => D.txt(525,91+i*36,t,{c:'tmb',s:1,n:1,size:13})).join('')}
    ${D.op({x:552,y:142,r:9,t:'=',s:1,n:1})}
    ${numGrid(564,70,[[0],[0],[0],[1]],30,1,v => f(v,0),{size:12,gap:6,g:{colf:() => '#7d8b9b'}})}
    ${D.txt(480,232,'ℒ = ½ wᵀΣw − λ(1ᵀw − 1)',{c:'tmb',s:1,n:1,hot:[1],size:12})}
    ${D.txt(480,250,'∇ᵥℒ = Σw − λ1 = 0  e  1ᵀw = 1',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,268,'4 equações lineares, 4 incógnitas (3 pesos e λ)',{c:'t2',s:1,n:1,size:11})}

    ${E2([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'SOLUÇÃO · MÍNIMA VARIÂNCIA',s:2,n:2,hot:[2]})}
    ${D.bars({x:676,y:66,w:110,h:110,vals:WMIN,max:1,gap:14,s:2,n:2,labels:NA,lsize:11})}
    ${WMIN.map((w,i) => D.txt(676+i*(26+14)+13,66+110-110*w-5,pc(w),{c:'tmb',s:2,n:2,size:11,hot:[2]})).join('')}
    ${D.txt(868,92,'λ = σ²mín',{c:'tmb',s:2,n:2,size:12,hot:[2]})}${D.txt(868,112,f(VMIN),{c:'tmb',s:2,n:2,size:15,hot:[2]})}
    ${D.txt(868,132,'σmín = '+f(SMIN)+'%',{c:'t2',s:2,n:2,size:11})}${D.txt(868,150,'μ = '+f(MMIN)+'%',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,206,'w = Σ⁻¹1 / A,  A = 1ᵀΣ⁻¹1 = '+f(A*1e3,3)+'×10⁻³',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,224,'(Σw)ᵢ = '+f(SG[0].reduce((s,x,j) => s + x*WMIN[j],0),2)+' nos três ativos: risco marginal igual',{c:'t2',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,242,'envelope: σ²(c) = c²·σ²mín ⇒ ∂(½σ²)/∂c = λ',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,260,'1 a mais de capital: σ² sobe 2λ = '+f(2*VMIN,1),{c:'t2',s:2,n:2,size:11})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'FRONTEIRA EFICIENTE · MERTON',s:3,n:3,hot:[3]})}
    ${hline(52,290,Y3(4),3)}${D.curve(`M52 ${Y3(18)} L52 ${Y3(4)}`,{s:3,n:3,col:'#7d8b9b',w:1.3})}
    ${[4,8,12,16].map(m => D.txt(46,Y3(m)+4,m+'%',{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[10,20,30].map(s => D.txt(X3(s),Y3(4)+14,s+'%',{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(284,Y3(4)+28,'σ',{c:'tm',a:'end',s:3,n:3,size:10})}${D.txt(40,322,'μ',{c:'tm',s:3,n:3,size:10})}
    ${D.curve(path(ine,X3,Y3),{s:3,n:3,col:'#7d8b9b',w:1.8,c:'dash'})}
    ${D.curve(path(eff,X3,Y3),{s:3,n:3,w:2.8})}
    <g class="bx" ${D.dat({s:3,n:3})}>${MU.map((m,i) => `<circle cx="${X3(VOL[i]).toFixed(1)}" cy="${Y3(m).toFixed(1)}" r="4.2"/>`).join('')}<circle cx="${X3(SMIN).toFixed(1)}" cy="${Y3(MMIN).toFixed(1)}" r="5.2"/></g>
    ${MU.map((m,i) => D.txt(X3(VOL[i])+9,Y3(m)+4,NA[i],{c:'tmb',a:'start',s:3,n:3,size:11.5})).join('')}
    ${D.call({x:X3(SMIN),y:Y3(MMIN),tx:X3(21),ty:Y3(5.5),t:'mín. variância',c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(165,498,'σ²(μ) = (Aμ² − 2Bμ + C) / (AC − B²)',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,514,'hipérbole, vértice na mínima variância',{c:'t2',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,530,'tracejado: ramo ineficiente (menos μ, mesmo σ)',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,546,'D = AC − B² = '+f(DD*1e3,3)+'×10⁻³ > 0',{c:'t2',s:3,n:3,size:11})}

    ${E2([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'META DE RETORNO · PREÇO-SOMBRA',s:4,n:4,hot:[4]})}
    ${[['μ',362],['wA',415],['wB',468],['wC',521],['σ',582]].map(([t,x]) => D.txt(x,332,t,{c:'tmb',s:4,n:4,size:11.5})).join('')}
    ${TROWS.map((r,k) => { const y = 352+k*18, h = r.m === MT ? [4] : []; return D.txt(362,y,r.m+'%',{c:'tmb',s:4,n:4,size:11,hot:h}) + r.w.map((w,i) => D.txt(415+i*53,y,pc(w,0),{c:w<0?'tmb':'t2',s:4,n:4,size:11,hot:h})).join('') + D.txt(582,y,f(Math.sqrt(r.v))+'%',{c:'t2',s:4,n:4,size:11,hot:h}); }).join('')}
    ${hline(346,614,442,4)}
    ${D.txt(480,462,'L = ½wᵀΣw − λ₁(1ᵀw − 1) − λ₂(μᵀw − μp)',{c:'tmb',s:4,n:4,size:10.5,hot:[4]})}
    ${D.txt(480,480,'dσ²/dμ = 2λ₂ = 2(Aμ − B)/D',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,498,'em 10%: 2λ₂ = '+f(FT.slope)+' %² por p.p. de retorno',{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,516,'na mínima variância (8,81%): 2λ₂ = 0',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,534,'pesos negativos = venda a descoberto',{c:'t2',s:4,n:4,size:11})}

    ${E2([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'CONTRIBUIÇÕES DE EULER · μ = 10%',s:5,n:5,hot:[5]})}
    ${D.txt(795,334,'peso wᵢ (cinza) e fatia do risco RCᵢ/σ',{c:'t2',s:5,n:5,size:11})}
    ${hline(672,918,456,5)}
    ${NA.map((t,i) => D.bars({x:sx5(i)-20,y:356,w:58,h:100,vals:[FT.w[i],RCT[i]/SDT],max:.6,gap:6,s:5,n:5,cols:(k) => k ? 'var(--bc)' : '#7d8b9b'}) + D.txt(sx5(i)+9,470,t,{c:'tm',s:5,n:5,size:11}) + D.txt(sx5(i)-8,356+100-100*FT.w[i]/.6-4,pc(FT.w[i],0),{c:'tm',s:5,n:5,size:10}) + D.txt(sx5(i)+26,356+100-100*RCT[i]/SDT/.6-4,pc(RCT[i]/SDT,0),{c:'tmb',s:5,n:5,size:10.5,hot:[5]})).join('')}
    ${D.txt(795,490,'RCᵢ = wᵢ·∂σ/∂wᵢ = wᵢ(Σw)ᵢ / σ',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,508,RCT.map(r => f(r,2)).join(' + ')+' = '+f(RCT.reduce((a,b) => a+b,0),2)+' = σ (Euler, grau 1)',{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,526,'A: '+pc(FT.w[0],0)+' do capital, '+pc(RCT[0]/SDT,0)+' do risco',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,542,'C: '+pc(FT.w[2],0)+' do capital, '+pc(RCT[2]/SDT,0)+' do risco',{c:'t2',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Retorno e covariância', d:'$\\Sigma_{ij}=\\rho\\sigma_i\\sigma_j$', cap:'Três ativos com retornos de 8, 12 e 16% e volatilidades de 12, 20 e 30%, correlação comum de 0,3. A covariância (em %²) é definida positiva, com autovalores 119,8, 347,4 e 976,8: a variância é estritamente convexa.',
      ex:'\\Sigma_{BC}=0{,}3\\cdot20\\cdot30='+tx(SG[1][2],0)},
    {t:'Lagrangiano', d:'min $\\sigma^2$ s.a. $\\mathbf 1^\\top w=1$', cap:'Minimizar a variância investindo todo o capital: o Lagrangiano junta o objetivo e a restrição com um multiplicador λ. Derivar em w e impor a restrição dá um sistema linear de 4 equações (matriz KKT).',
      ex:'\\Sigma w-\\lambda\\mathbf 1=0,\\quad \\mathbf 1^\\top w=1'},
    {t:'Mínima variância', d:'$w=\\Sigma^{-1}\\mathbf 1/A$', cap:'A solução é w = Σ⁻¹1 / (1ᵀΣ⁻¹1): 81,2% em A, 17,5% em B e 1,3% em C, com volatilidade de 11,44% e retorno de 8,81%. O multiplicador vale λ = σ² = 130,91, e o risco marginal é igual nos três ativos.',
      ex:'\\lambda=\\sigma^2_{\\min}=\\tfrac1A='+tx(VMIN)},
    {t:'Fronteira eficiente', d:'$\\sigma^2(\\mu)$, hipérbole', cap:'Fixar um retorno-alvo μ acrescenta uma segunda restrição e traça uma hipérbole no plano (σ, μ), com vértice na mínima variância. O ramo de cima é a fronteira eficiente; o de baixo rende menos pelo mesmo risco.',
      ex:'\\sigma^2(10\\%)=\\tfrac{A\\cdot100-2B\\cdot10+C}{D}='+tx(FT.v)},
    {t:'Preço-sombra', d:'$\\partial\\sigma^2/\\partial\\mu=2\\lambda_2$', cap:'O multiplicador da restrição de retorno é o preço-sombra: pelo teorema do envelope, aumentar a meta em 1 ponto percentual custa 2λ₂ de variância. Em 10% são 25,04 (%²), e em 8,81% é zero.',
      ex:'2\\lambda_2=\\tfrac{2(A\\cdot10-B)}{D}='+tx(FT.slope)},
    {t:'Contribuições de Euler', d:'$\\sigma=\\sum w_i\\,\\partial_{w_i}\\sigma$', cap:'A volatilidade é homogênea de grau 1 nos pesos, então σ = Σ wᵢ·∂σ/∂wᵢ. Na carteira de 10%, A pesa 61,9% do capital e 51,3% do risco; C pesa 11,9% do capital e 18,0% do risco.',
      ex:RCT.map(r => tx(r)).join('+')+'='+tx(SDT), ms:5200}
  ],
  fm:[
    {n:0, tex:'\\Sigma_{ij}=\\rho_{ij}\\,\\sigma_i\\sigma_j,\\qquad \\Sigma\\succ0', lbl:'covariância de três ativos, definida positiva'},
    {n:1, tex:'\\mathcal L(w,\\lambda)=\\tfrac12\\,w^{\\top}\\Sigma w-\\lambda\\,(\\mathbf 1^{\\top}w-1)', lbl:'Lagrangiano da carteira de mínima variância'},
    {n:2, tex:'w_{\\min}=\\frac{\\Sigma^{-1}\\mathbf 1}{\\mathbf 1^{\\top}\\Sigma^{-1}\\mathbf 1},\\qquad \\lambda=\\sigma^{2}_{\\min}=\\frac1A', lbl:'condição de primeira ordem e restrição'},
    {n:3, tex:'\\sigma^{2}(\\mu)=\\frac{A\\mu^{2}-2B\\mu+C}{AC-B^{2}}', lbl:'fronteira eficiente (Merton, 1972): hipérbole'},
    {n:4, tex:'\\frac{\\partial\\sigma^{2}}{\\partial\\mu}=2\\lambda_2=\\frac{2(A\\mu-B)}{AC-B^{2}}', lbl:'teorema do envelope: preço-sombra do retorno'},
    {n:5, tex:'\\sigma=\\sum_{i}w_i\\,\\frac{\\partial\\sigma}{\\partial w_i}=\\sum_i\\frac{w_i(\\Sigma w)_i}{\\sigma}', lbl:'Euler: homogeneidade de grau 1 e contribuição de risco'}
  ],
  charts:[
    {name:'Fronteira de 3 ativos', prov:'calc', note:'Fronteira de Merton para os três ativos do capítulo (ρ = 0,3), com vendas a descoberto. O vértice é a mínima variância; a carteira de 10% fica pouco acima dele.',
      fn: api => DL.C.lines({xmin:8, xmax:34, ymin:4, ymax:18, xl:'volatilidade σ (%)', yl:'retorno esperado μ (%)', xt:[10,15,20,25,30], yt:[4,8,12,16], xf:v => String(v), tf:v => api.nf(v,1), dur:2400,
        series:[{name:'ramo eficiente', pts:eff, col:DL.SER[0], w:2.8},{name:'ramo ineficiente', pts:ine, col:DL.SER[1], dash:[5,4]}],
        points:[{x:VOL[0],y:MU[0],label:'A',col:DL.SER[5]},{x:VOL[1],y:MU[1],label:'B',col:DL.SER[5]},{x:VOL[2],y:MU[2],label:'C',col:DL.SER[5]},{x:SMIN,y:MMIN,label:'mín. var.',dx:-62,dy:-2,col:DL.SER[2]}]})(api)},
    {name:'Variância × meta', prov:'calc', note:'Variância mínima σ²(μ) para cada retorno-alvo. A inclinação da curva é 2λ₂: zero no vértice (8,81%) e 25,04 (%² por ponto percentual) em 10%.',
      fn: api => DL.C.lines({xmin:6, xmax:16, ymin:0, ymax:700, xl:'retorno-alvo μ (%)', yl:'σ² mínima (%²)', xt:[6,8,10,12,14,16], yt:[0,100,200,300,400,500,600,700], xf:v => String(v), tf:v => api.nf(v,1), dur:2200,
        series:[{name:'σ²(μ)', pts:Array.from({length:41}, (_,i) => { const m = 6+i*.25; return [m, front(m).v]; }), col:DL.SER[0], w:2.6}],
        marks:[{x:MMIN, label:'mín.'},{x:MT, label:'10%'}]})(api)}
  ],
  cards:{
    oque:'Otimização com restrição de igualdade por multiplicadores de Lagrange: a carteira de mínima variância e a fronteira eficiente saem de sistemas lineares, e λ é o preço-sombra.',
    intuicao:'Na carteira ótima, o risco marginal de cada ativo é igual; o multiplicador diz quanto o risco muda se a restrição (capital ou retorno-alvo) for relaxada.',
    quando:'Alocação de carteiras, limites de risco, alocação de capital por contribuição de Euler, qualquer problema quadrático com restrições lineares.',
    limite:'Σ estimada é ruidosa e o resultado é instável; sem restrição de sinal, a solução tem posições vendidas (aqui, A em −2,7% a 14%). Com desigualdades, exige KKT.',
    custo:'Resolver um sistema (n+1)×(n+1): O(n³). Com Σ fatorada (Cholesky), cada nova meta custa O(n²).'
  },
  refs:[
    {k:'paper', t:'Markowitz, H. (1952). Portfolio selection. The Journal of Finance, 7(1), 77–91.', u:'https://doi.org/10.1111/j.1540-6261.1952.tb01525.x'},
    {k:'paper', t:'Merton, R. C. (1972). An analytic derivation of the efficient portfolio frontier. Journal of Financial and Quantitative Analysis, 7(4), 1851–1872.', u:'https://doi.org/10.2307/2329621'},
    {k:'read', t:'Nocedal, J.; Wright, S. J. (2006). Numerical Optimization. 2. ed. Springer.'}
  ],
  books:[]
});
})();
