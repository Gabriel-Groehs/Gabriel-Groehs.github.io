/* Modelos Lineares (guia, cap. 15) — LGD de 12 empréstimos garantidos (dados ILUSTRATIVOS) contra LTV e DTI (correlação 0,979):
   y = Xβ + ε por mínimos quadrados = projeção ortogonal, matriz-chapéu e alavancagem, Gauss–Markov (estimador linear não viesado alternativo
   com pesos arbitrários), distância de Cook e ridge (colinearidade, VIF 23,9). Tudo sai das contas abaixo (conferido em Python/numpy). */
(function(){
const LTV = [40,50,55,60,65,70,75,80,85,90,95,110], DTI = [18,22,28,26,33,31,38,36,44,42,48,52], Y = [11,17,22,23,25,31,33,37,45,43,50,47];
const N = 12, PP = 3;
const X = LTV.map((v,i) => [1, v, DTI[i]]);
const T = A => A[0].map((_,j) => A.map(r => r[j]));
const mm = (A, B) => A.map(r => B[0].map((_,j) => r.reduce((s,v,k) => s + v*B[k][j], 0)));
const mv = (A, v) => A.map(r => r.reduce((s,x,k) => s + x*v[k], 0));
function inv(A){ const n = A.length, M = A.map((r,i) => r.concat(r.map((_,j) => i===j?1:0)));
  for (let c=0;c<n;c++){ let p = c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c],M[p]] = [M[p],M[c]];
    const d = M[c][c]; for (let j=0;j<2*n;j++) M[c][j] /= d;
    for (let r=0;r<n;r++) if (r !== c){ const f = M[r][c]; for (let j=0;j<2*n;j++) M[r][j] -= f*M[c][j]; } }
  return M.map(r => r.slice(n)); }
const XT = T(X), XtXi = inv(mm(XT, X)), BETA = mv(XtXi, mv(XT, Y));
const YH = mv(X, BETA), E = Y.map((y,i) => y - YH[i]);
const SSE = E.reduce((s,e) => s + e*e, 0), YM = Y.reduce((a,b) => a+b, 0)/N, SST = Y.reduce((s,y) => s + (y-YM)*(y-YM), 0);
const S2 = SSE/(N-PP), R2 = 1 - SSE/SST;
const H = mm(mm(X, XtXi), XT), HD = H.map((r,i) => r[i]);
const NY2 = Y.reduce((s,y) => s + y*y, 0), NYH2 = YH.reduce((s,y) => s + y*y, 0);
const XE = XT.map(r => r.reduce((s,x,i) => s + x*E[i], 0));
const STUD = E.map((e,i) => e/Math.sqrt(S2*(1-HD[i])));
const COOK = E.map((e,i) => e*e/(PP*S2)*HD[i]/Math.pow(1-HD[i],2));
/* Gauss–Markov: estimador linear não viesado com pesos arbitrários w */
const WT = LTV.map(v => 1/(1+Math.pow((v-70)/20,2)));
const XTW = XT.map(r => r.map((x,i) => x*WT[i])), A = mm(inv(mm(XTW, X)), XTW), BT = mv(A, Y);
const VALT = mm(A, T(A)), VR = [0,1,2].map(i => VALT[i][i]/XtXi[i][i]);
/* sem o contrato 12 */
const X11 = X.slice(0,11), B11 = mv(inv(mm(T(X11), X11)), mv(T(X11), Y.slice(0,11)));
/* ridge padronizado */
const mean = a => a.reduce((s,v) => s+v, 0)/a.length, sd = a => Math.sqrt(a.reduce((s,v) => s + Math.pow(v-mean(a),2), 0)/(a.length-1));
const Z = LTV.map((v,i) => [(v-mean(LTV))/sd(LTV), (DTI[i]-mean(DTI))/sd(DTI)]), YC = Y.map(y => y-YM);
const ZT = T(Z), ZZ = mm(ZT, Z), ZY = mv(ZT, YC);
const ridge = lam => mv(inv(ZZ.map((r,i) => r.map((v,j) => v + (i===j?lam:0)))), ZY);
const ridgeSE = lam => { const M = inv(ZZ.map((r,i) => r.map((v,j) => v + (i===j?lam:0)))), V = mm(mm(M, ZZ), M); return Math.sqrt(S2*V[0][0]); };
const CORR = ZZ[0][1]/(N-1), VIF = 1/(1-CORR*CORR);
const SVD2 = (() => { const a = ZZ[0][0], b = ZZ[0][1]; return [a+b, a-b]; })();   // autovalores de Z′Z (d²)
const dfR = lam => SVD2.reduce((s,d2) => s + d2/(d2+lam), 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const ki = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pc = (v, d=1) => f(100*v, d) + '%';
const path = (fn, a, b, m, X_, Y_) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X_(t).toFixed(1) + ' ' + Y_(fn(t)).toFixed(1); }).join(' L');

DL.model({
  id:'lm', name:'Modelos Lineares', full:'Mínimos quadrados como projeção: alavancagem, Gauss–Markov, Cook e ridge',
  authors:'Adrien-Marie Legendre · Carl Friedrich Gauss · Arthur Hoerl & Robert Kennard', venue:'Métodos de mínimos quadrados · Technometrics (1970)',
  fam:'m4', tipo:'rep', apps:['tab'],
  summary:'A LGD de 12 empréstimos regredida em LTV e DTI (R² 94,5%): os mínimos quadrados projetam y no espaço das colunas. Um contrato de alavancagem alta pesa 1,7 vez a média e a colinearidade pede ridge.',
  diaTitle:'y = Xβ + ε, projeção ortogonal, alavancagem, Gauss–Markov, distância de Cook e ridge',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col) => `<g ${D.dat({s,n:s,hot:[s]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0: tabela */
    const COLS = [[52,'LTV'],[96,'DTI'],[142,'LGD y'],[196,'ŷ'],[246,'e = y − ŷ']];
    /* P1: projeção */
    const O = [372,196], Y1 = [556,196], Y0 = [556,104];
    /* P2 */
    const bh = 100, bmax = .5;
    /* P3 */
    const gv = VR, gmax = 1.4;
    /* P4 */
    const cmax = 1.8;
    /* P5 */
    const X5 = l => 690 + l/10*222, Y5 = c => 480 - (c-3)*20;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'y = Xβ + ε · 12 CONTRATOS',s:0,n:0,hot:[0]})}
    ${COLS.map(([x,t]) => D.txt(x,56,t,{c:'tmb',s:0,n:0,hot:[0],size:10.5})).join('')}
    ${hline(34,298,61,0)}
    ${LTV.map((v,i) => [[52,String(v)],[96,String(DTI[i])],[142,String(Y[i])],[196,f(YH[i],1)],[246,f(E[i],1)]].map(([x,t]) => D.txt(x,75+i*13.4,t,{c:i===11?'tmb':'t2',s:0,n:0,hot:i===11?[0]:[],size:10.5})).join('')).join('')}
    ${D.txt(165,246,'β̂ = (X′X)⁻¹X′y = ('+f(BETA[0])+'; '+f(BETA[1],3)+'; '+f(BETA[2],3)+')',{c:'tmb',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,262,'LGD ≈ '+f(BETA[0],1)+' + '+f(BETA[1],3)+'·LTV + '+f(BETA[2],3)+'·DTI · R² = '+pc(R2),{c:'t2',s:0,n:0,hot:[0],size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'PROJEÇÃO ORTOGONAL',s:1,n:1,hot:[1]})}
    <g ${D.dat({s:1,n:1,hot:[1]})}><path d="M352 210 L580 210 L610 168 L382 168 Z" fill="var(--bc)" fill-opacity=".12" stroke="var(--bc)" stroke-opacity=".5" stroke-width="1"/></g>
    ${D.txt(520,226,'col(X): plano gerado por 1, LTV e DTI',{c:'t2',s:1,n:1,size:10})}
    ${E_([O, Y1],{s:1,n:1,thick:true})}
    ${E_([O, Y0],{s:1,n:1,thick:true,col:'#7d8b9b'})}
    ${E_([Y0, [Y0[0], Y1[1]-3]],{s:1,n:1,thick:true,dash:true})}
    <g ${D.dat({s:1,n:1,hot:[1]})}><path d="M${Y1[0]-10} ${Y1[1]} L${Y1[0]-10} ${Y1[1]-10} L${Y1[0]} ${Y1[1]-10}" fill="none" stroke="var(--bc)" stroke-width="1.3"/></g>
    ${D.txt(O[0]+110,Y1[1]+14,'ŷ = Hy',{c:'tmb',s:1,n:1,hot:[1],size:12})}
    ${D.txt(O[0]+110,Y0[1]+40,'y',{c:'tmb',s:1,n:1,hot:[1],size:13})}
    ${D.txt(Y1[0]+10,(Y0[1]+Y1[1])/2+5,'e',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:14})}
    ${D.txt(480,70,'esquema fora de escala: |e| = '+f(Math.sqrt(SSE),1)+' contra |y| = '+f(Math.sqrt(NY2),1),{c:'t2',s:1,n:1,size:10})}
    ${D.txt(480,242,'|y|² = |ŷ|² + |e|²: '+ki(NY2)+' = '+f(NYH2,1).replace(/(\d)(\d{3}),/,'$1.$2,')+' + '+f(SSE,1),{c:'tmb',s:1,n:1,hot:[1],size:10})}
    ${D.txt(480,257,'X′e = (0; 0; 0) · e = (I−H)y ⟂ col(X) · tr H = '+Math.round(HD.reduce((a,b) => a+b, 0)),{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,271,'σ̂² = |e|²/(n − p) = '+f(SSE,1)+'/9 = '+f(S2),{c:'t2',s:1,n:1,size:10.5})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'ALAVANCAGEM hᵢᵢ',s:2,n:2,hot:[2]})}
    ${hline(672,918,190,2)}
    ${D.bars({x:672,y:190-bh,w:246,h:bh,vals:HD,max:bmax,gap:5,s:2,n:2,labels:HD.map((_,i) => String(i+1)),lsize:10,cols:(i) => i===11 ? '#e0891f' : 'var(--bc)'})}
    ${D.curve(`M672 ${(190-bh*PP/N/bmax).toFixed(1)} L918 ${(190-bh*PP/N/bmax).toFixed(1)}`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.txt(910,190-bh*HD[11]/bmax-6,f(HD[11],3),{c:'tmb',a:'end',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,222,'hᵢᵢ = xᵢ′(X′X)⁻¹xᵢ · Σ hᵢᵢ = tr H = p = 3',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,240,'contrato 12 (LTV 110): h = '+f(HD[11],3)+' = '+f(HD[11]/(PP/N),1)+'× a média',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,257,'ŷᵢ = Σⱼ Hᵢⱼ yⱼ: hᵢᵢ é o peso de yᵢ em ŷᵢ',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,271,'tracejado: média p/n = 0,25',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'GAUSS–MARKOV · BLUE',s:3,n:3,hot:[3]})}
    ${hline(40,290,470,3)}
    ${D.bars({x:50,y:470-100,w:230,h:100,vals:gv,max:gmax,gap:26,s:3,n:3,labels:['β₀','β LTV','β DTI'],lsize:11,vlabels:gv.map(v => f(v,2)+'×')})}
    ${D.curve(`M40 ${(470-100/gmax).toFixed(1)} L290 ${(470-100/gmax).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.6})}
    ${D.txt(165,342,'Var(β̃)/Var(β̂) · tracejado: OLS = 1,00',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,496,'β̃ = (X′WX)⁻¹X′Wy, wᵢ = 1/(1+((LTV−70)/20)²)',{c:'t2',s:3,n:3,hot:[3],size:10})}
    ${D.txt(165,513,'Var(β̃) − Var(β̂) é semidefinida positiva',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,530,'OLS: menor variância, σ²(X′X)⁻¹',{c:'tmb',s:3,n:3,hot:[3],size:11})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'DIAGNÓSTICO · COOK',s:4,n:4,hot:[4]})}
    ${hline(355,605,480,4)}
    ${D.bars({x:355,y:480-110,w:250,h:110,vals:COOK,max:cmax,gap:5,s:4,n:4,labels:COOK.map((_,i) => String(i+1)),lsize:10,cols:(i) => i===11 ? '#e0891f' : 'var(--bc)'})}
    ${D.curve(`M355 ${(480-110*4/N/cmax).toFixed(1)} L605 ${(480-110*4/N/cmax).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.curve(`M355 ${(480-110/cmax).toFixed(1)} L605 ${(480-110/cmax).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.txt(358,480-110*4/N/cmax-4,'4/n = 0,33',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${D.txt(358,480-110/cmax-4,'1,0',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${D.txt(526,480-110*COOK[11]/cmax+10,'D₁₂ = '+f(COOK[11],2),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,329,'distância de Cook Dᵢ por contrato',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,512,'Dᵢ = eᵢ²/(pσ̂²)·hᵢᵢ/(1−hᵢᵢ)² · estud. '+f(STUD[11],2),{c:'t2',s:4,n:4,hot:[4],size:10})}
    ${D.txt(480,528,'sem o contrato 12: β LTV '+f(BETA[1],3)+' → '+f(B11[1],3),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,544,'um ponto de alavancagem alta mudou o coeficiente ×'+f(B11[1]/BETA[1],1),{c:'t2',s:4,n:4,size:10.5})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'RIDGE · COLINEARIDADE',s:5,n:5,hot:[5]})}
    ${hline(672,918,480,5)}
    ${D.curve(path(l => ridge(l)[0], 0, 10, 40, X5, Y5),{s:5,n:5,w:2.6})}
    ${D.curve(path(l => ridge(l)[1], 0, 10, 40, X5, Y5),{s:5,n:5,w:2.6,col:'#e0891f'})}
    ${D.curve(`M${X5(1).toFixed(1)} 480 L${X5(1).toFixed(1)} ${Y5(ridge(1)[1]).toFixed(1)}`,{c:'dash',s:5,n:5,w:1.2})}
    ${[0,2,4,6,8,10].map(l => D.txt(X5(l),494,String(l),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(X5(0)+6,Y5(ridge(0)[0])+14,'LTV',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.txt(X5(0)+6,Y5(ridge(0)[1])-8,'DTI',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11,fill:'#e0891f'})}
    ${D.txt(X5(10)-2,494+12,'λ',{c:'tm',a:'end',s:5,n:5,size:10.5})}
    ${D.txt(795,366,'coeficientes padronizados × λ · corr(LTV, DTI) = '+f(CORR,3),{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,520,'β̂ᵣ = (Z′Z + λI)⁻¹Z′y · VIF = '+f(VIF,1),{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,535,'λ = 1: EP de cada β cai de '+f(ridgeSE(0),2)+' para '+f(ridgeSE(1),2),{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,549,'gl: 2 → '+f(dfR(1),2)+' · troca viés por variância',{c:'t2',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Mínimos quadrados', d:'$\\hat\\beta=(X^\\top X)^{-1}X^\\top y$', cap:'A LGD de 12 empréstimos (ilustrativos) regride em LTV e DTI: LGD ≈ −10,5 + 0,254·LTV + 0,690·DTI, com R² de 94,5%. O β̂ minimiza a soma dos quadrados dos resíduos, |y − Xβ|².',
      ex:'\\hat\\beta=('+tx(BETA[0],2)+';\\ '+tx(BETA[1],3)+';\\ '+tx(BETA[2],3)+')'},
    {t:'Projeção', d:'$\\hat y=Hy$, $e\\perp\\text{col}(X)$', cap:'Geometricamente, ŷ é a projeção ortogonal de y no plano gerado pelas colunas de X, e o resíduo e é perpendicular a ele: X′e = 0. Vale Pitágoras: 14.050 = 13.953,8 + 96,2.',
      ex:'\\hat\\sigma^{2}=\\tfrac{96{,}19}{12-3}='+tx(S2,2)},
    {t:'Alavancagem', d:'$h_{ii}$ na diagonal de $H$', cap:'A matriz-chapéu H = X(X′X)⁻¹X′ tem traço p = 3, então a alavancagem média é 0,25. O contrato 12 (LTV 110, fora da massa dos dados) tem h = 0,437, 1,7 vez a média.',
      ex:'h_{12}='+tx(HD[11],3)+'\\ \\ \\text{contra}\\ \\ p/n=0{,}25'},
    {t:'Gauss–Markov', d:'$\\hat\\beta$ é o BLUE', cap:'Entre os estimadores lineares e não viesados, o OLS tem a menor variância. Um estimador ponderado com pesos arbitrários, também não viesado, tem variância 1,21, 1,12 e 1,09 vez a do OLS.',
      ex:'\\tfrac{\\mathrm{Var}(\\tilde\\beta_{LTV})}{\\mathrm{Var}(\\hat\\beta_{LTV})}='+tx(VR[1],2)},
    {t:'Diagnóstico', d:'distância de Cook $D_i$', cap:'A distância de Cook combina resíduo e alavancagem. O contrato 12 tem D = 1,68, acima de 1, e sem ele o coeficiente de LTV sobe de 0,254 para 0,520: um único ponto dobra a inclinação.',
      ex:'D_{12}=\\tfrac{(-6{,}26)^{2}}{3\\cdot10{,}69}\\cdot\\tfrac{0{,}437}{0{,}563^{2}}='+tx(COOK[11],2)},
    {t:'Ridge', d:'$(Z^\\top Z+\\lambda I)^{-1}Z^\\top y$', cap:'LTV e DTI têm correlação 0,979 (VIF 23,9), então seus coeficientes oscilam. O ridge com λ = 1 encolhe os dois e reduz o erro-padrão de cada um de 4,82 para 1,02, ao custo de algum viés.',
      ex:'\\mathrm{EP}:\\ '+tx(ridgeSE(0),2)+'\\ \\to\\ '+tx(ridgeSE(1),2)+'\\ \\ (\\lambda=1)', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\hat\\beta=(X^{\\top}X)^{-1}X^{\\top}y=\\arg\\min_\\beta\\|y-X\\beta\\|^{2}', lbl:'mínimos quadrados ordinários'},
    {n:1, tex:'\\hat y=Hy,\\quad H=X(X^{\\top}X)^{-1}X^{\\top},\\quad X^{\\top}e=0', lbl:'projeção ortogonal e matriz-chapéu'},
    {n:2, tex:'h_{ii}=x_i^{\\top}(X^{\\top}X)^{-1}x_i,\\quad \\sum_i h_{ii}=p', lbl:'alavancagem de cada observação'},
    {n:3, tex:'\\mathrm{Var}(\\tilde\\beta)-\\mathrm{Var}(\\hat\\beta)\\succeq0,\\quad \\mathrm{Var}(\\hat\\beta)=\\sigma^{2}(X^{\\top}X)^{-1}', lbl:'teorema de Gauss–Markov (BLUE)'},
    {n:4, tex:'D_i=\\frac{e_i^{2}}{p\\,\\hat\\sigma^{2}}\\cdot\\frac{h_{ii}}{(1-h_{ii})^{2}}', lbl:'distância de Cook'},
    {n:5, tex:'\\hat\\beta_{R}=(Z^{\\top}Z+\\lambda I)^{-1}Z^{\\top}y', lbl:'regressão ridge'}
  ],
  charts:[
    {name:'Coeficientes ridge × λ', prov:'calc', note:'Coeficientes padronizados de LTV e DTI (correlação 0,979) em função de λ. Em λ = 0 são 5,14 e 7,23; o ridge os aproxima e os encolhe, estabilizando a estimativa.',
      fn: api => {
        const A = [], B = [], C0 = []; for (let i=0;i<=50;i++){ const l = 10*i/50, b = ridge(l); A.push([l, b[0]]); B.push([l, b[1]]); }
        return DL.C.lines({xmin:0, xmax:10, ymin:3, ymax:8, xl:'λ (penalidade ridge)', yl:'coeficiente padronizado', xt:[0,2,4,6,8,10], yt:[3,4,5,6,7,8], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2),
          series:[{name:'LTV', pts:A, col:DL.SER[0], w:2.6},{name:'DTI', pts:B, col:DL.SER[1], w:2.6}], marks:[{x:1, label:'λ = 1'}], dur:2400})(api);
      }},
    {name:'Distância de Cook', prov:'calc', note:'Distância de Cook de cada um dos 12 contratos. O contrato 12 (LTV 110) chega a 1,68, enquanto os demais ficam abaixo de 0,26.',
      fn: api => DL.C.bars({cats:COOK.map((_,i) => 'Contrato '+(i+1)), series:[{name:'Dᵢ', vals:COOK, colf:i => i===11 ? DL.SER[1] : DL.SER[0]}], dec:2, horiz:true, ref:{v:1, label:'1,0'}, hl:[11], catHead:'Contrato'})(api)}
  ],
  cards:{
    oque:'Ajusta y = Xβ + ε por mínimos quadrados, que é uma projeção ortogonal; mede a influência de cada ponto e regulariza quando as colunas são quase colineares.',
    intuicao:'Os mínimos quadrados deixam sobrar só o que é perpendicular às variáveis explicativas; pontos isolados no espaço de X puxam a reta.',
    quando:'LGD, PD por scorecard linear, precificação, ΔNII e qualquer relação em que o coeficiente precise ser interpretado.',
    limite:'Gauss–Markov exige erros não correlacionados e de variância constante; sob heterocedasticidade use erros robustos. O ridge introduz viés.',
    custo:'Resolver as equações normais custa O(n·p² + p³); a matriz-chapéu completa custa O(n²p) e raramente é montada.'
  },
  refs:[
    {k:'paper', t:'Hoerl, A. E.; Kennard, R. W. (1970). Ridge regression: biased estimation for nonorthogonal problems. Technometrics, 12(1), 55–67.', u:'https://doi.org/10.1080/00401706.1970.10488634'},
    {k:'paper', t:'Cook, R. D. (1977). Detection of influential observation in linear regression. Technometrics, 19(1), 15–18.', u:'https://doi.org/10.1080/00401706.1977.10489493'},
    {k:'read', t:'Greene, W. H. (2018). Econometric Analysis. 8. ed. Pearson.'}
  ],
  books:[]
});
})();
