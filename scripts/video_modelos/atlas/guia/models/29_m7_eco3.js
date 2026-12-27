/* Econometria III (guia, cap. 29) — escolha binária: variável latente, logit × probit, verossimilhança, Newton/IRLS e efeitos parciais (APE × PEA).
   Carteira SIMULADA (gerador congruencial fixo, semente 31): 500 clientes, u = utilização do limite em [0,1], d = garantia real (30%).
   y* = −3,2 + 3,6·u − 1,2·d + ε, ε logístico; default = 1{y* > 0}. Tudo abaixo sai das contas do arquivo.
   Conferido em Python (numpy, implementação independente): 107 defaults (21,4%); Newton em 5 passos, ℓ̂ = −204,148;
   β̂ logit = (−3,217; 4,011; −1,718), ep(β̂_u) = 0,509; probit β̂_u = 2,294 (razão 1,75); APE_u = 0,524, PEA_u = 0,490, MPL = 0,541;
   APE de d (diferença finita) = −0,193; cliente u = 0,6 sem garantia: x′β̂ = −0,811, PD = 31%. */
(function(){
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
const L = z => 1/(1+Math.exp(-z)), lf = z => L(z)*(1-L(z));
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x >= 0 ? r : 2-r; };
const Phi = x => .5*erfc(-x/Math.SQRT2), phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const N = 500, B0 = [-3.2, 3.6, -1.2], rnd = lcg(31), X = [], Y = [];
for (let i=0;i<N;i++){ const u = rnd(), d = rnd() < .3 ? 1 : 0, U = rnd(), e = Math.log(U/(1-U)); X.push([1,u,d]); Y.push(B0[0]+B0[1]*u+B0[2]*d+e > 0 ? 1 : 0); }
const NDEF = Y.reduce((a,b) => a+b, 0);
const dot = (a,b) => a.reduce((s,v,i) => s + v*b[i], 0);
const solve3 = (H, g) => { const M = H.map((r,i) => r.concat(g[i])); for (let c=0;c<3;c++){ let p = c; for (let r=c+1;r<3;r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c],M[p]] = [M[p],M[c]];
    for (let r=0;r<3;r++) if (r!==c){ const f = M[r][c]/M[c][c]; for (let k=c;k<4;k++) M[r][k] -= f*M[c][k]; } } return M.map((r,i) => r[3]/r[i]); };
const inv3 = H => [0,1,2].map(j => solve3(H, [0,1,2].map(i => i===j ? 1 : 0)));
const LL = b => X.reduce((s,x,i) => { const p = L(dot(x,b)); return s + Y[i]*Math.log(p) + (1-Y[i])*Math.log(1-p); }, 0);
const info = b => { const H = [[0,0,0],[0,0,0],[0,0,0]]; X.forEach(x => { const w = lf(dot(x,b)); for (let a=0;a<3;a++) for (let c=0;c<3;c++) H[a][c] += w*x[a]*x[c]; }); return H; };
const HIST = []; let BH = [0,0,0];
for (let k=0;k<6;k++){ HIST.push({b:BH.slice(), ll:LL(BH)});
  const g = [0,0,0]; X.forEach((x,i) => { const r = Y[i]-L(dot(x,BH)); for (let a=0;a<3;a++) g[a] += x[a]*r; });
  const db = solve3(info(BH), g); BH = BH.map((v,a) => v + db[a]); }
const LLH = LL(BH), SE = inv3(info(BH)).map((r,i) => Math.sqrt(r[i]));
let BP = [0,0,0];
for (let k=0;k<30;k++){ const g = [0,0,0], H = [[0,0,0],[0,0,0],[0,0,0]];
  X.forEach((x,i) => { const z = dot(x,BP), P = Math.min(Math.max(Phi(z),1e-12),1-1e-12), fz = phi(z), sc = fz*(Y[i]-P)/(P*(1-P)), w = fz*fz/(P*(1-P));
    for (let a=0;a<3;a++){ g[a] += x[a]*sc; for (let c=0;c<3;c++) H[a][c] += w*x[a]*x[c]; } });
  const db = solve3(H, g); BP = BP.map((v,a) => v + db[a]); if (Math.max(...db.map(Math.abs)) < 1e-10) break; }
const RAT = BH[1]/BP[1];
const XB = [0,1,2].map(a => X.reduce((s,x) => s + x[a], 0)/N);
const APE = X.reduce((s,x) => s + lf(dot(x,BH)), 0)/N*BH[1], PEA = lf(dot(XB,BH))*BH[1];
const APEP = X.reduce((s,x) => s + phi(dot(x,BP)), 0)/N*BP[1];
const APED = X.reduce((s,x) => s + L(BH[0]+BH[1]*x[1]+BH[2]) - L(BH[0]+BH[1]*x[1]), 0)/N;
const LPM = (() => { const A = [[0,0,0],[0,0,0],[0,0,0]], g = [0,0,0]; X.forEach((x,i) => { for (let a=0;a<3;a++){ g[a] += x[a]*Y[i]; for (let c=0;c<3;c++) A[a][c] += x[a]*x[c]; } }); return solve3(A,g); })();
const CU = .6, CIDX = BH[0]+BH[1]*CU, CPD = L(CIDX);
const BINS = [0,1,2,3,4].map(q => { const m = X.map((x,i) => i).filter(i => X[i][1] >= q*.2 && X[i][1] < (q+1)*.2); return {n:m.length, obs:m.reduce((s,i) => s+Y[i],0)/m.length, fit:m.reduce((s,i) => s+L(dot(X[i],BH)),0)/m.length}; });
const SC = RAT, DIFF = Math.max(...Array.from({length:401}, (_,i) => Math.abs(L(SC*(-4+i*.02)) - Phi(-4+i*.02))));
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=0) => f(100*v, d) + '%';
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'eco3', name:'Econometria III', full:'Escolha binária: logit, probit, Newton e efeito parcial médio', year:1944,
  authors:'Joseph Berkson', venue:'Journal of the American Statistical Association',
  fam:'m7', tipo:'sup', apps:['tab'],
  summary:'Por trás do default há uma pontuação latente que cruzou um limiar. O logit dá a forma, Newton estima os pesos em 5 passos e o efeito parcial médio (0,52) lê o coeficiente em pontos de PD.',
  diaTitle:'variável latente, logit × probit, verossimilhança, Newton e APE × PEA',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    /* P1: densidade logística do erro em torno de x'β */
    const AX = y => 44 + (y+8)*17, AY = v => 214 - 300*v;
    const dens = y => lf(y - CIDX);
    const dpts = []; for (let i=0;i<=84;i++){ const y = -8 + i*(14/84); dpts.push([AX(y), AY(dens(y))]); }
    const apts = [[AX(0), 214]].concat(Array.from({length:43}, (_,i) => { const y = i*(6/42); return [AX(y), AY(dens(y))]; })).concat([[AX(6), 214]]);
    /* P2: curvas */
    const GX = x => 360 + (x+4)*30, GY = v => 210 - 130*v;
    const cpts = fn => path(Array.from({length:81}, (_,i) => { const x = -4 + i*.1; return [GX(x), GY(fn(x))]; }));
    /* P3: perfil de ℓ */
    const VX = b => 690 + (b-1)*35, VY = l => 210 - 140*(l+270)/70;
    const prof = path(Array.from({length:61}, (_,i) => { const b = 1 + i*.1, bb = BH.slice(); bb[1] = b; return [b, LL(bb)]; }).filter(q => q[1] > -270).map(q => [VX(q[0]), VY(q[1])]));
    /* P5: barras de efeito parcial */
    const EF = [['MPL (OLS)', LPM[1], 1], ['APE logit', APE, 0], ['APE probit', APEP, 0], ['PEA logit', PEA, 2]];
    const bar = EF.map(([t,v,k],i) => { const y = 346 + i*34;
      return `<rect class="grx" x="426" y="${y}" width="${(v*240).toFixed(1)}" height="20" rx="2" fill="${k===2 ? '#b7c0cb' : 'var(--bc)'}" fill-opacity="${k===0 ? .85 : .55}" ${D.dat({s:4,n:4,hot:k===0 ? [4] : []})}/>`
        + D.txt(420, y+15, t, {c:'tm', a:'end', s:4, n:4, size:11}) + D.txt(426+v*240+6, y+15, f(v,3), {c:'tmb', a:'start', s:4, n:4, size:11.5, hot:[4]}); }).join('');
    /* P6 */
    const QX = u => 700 + 190*u, QY = p => 470 - 120*p/.8;
    const qc = d => path(Array.from({length:41}, (_,i) => { const u = i/40; return [QX(u), QY(L(BH[0]+BH[1]*u+BH[2]*d))]; }));
    const tcol = [44, 112, 176, 238, 292];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'VARIÁVEL LATENTE · y* = x′β + ε',s:0,n:0,hot:[0]})}
    ${hline(44,282,214,0)}
    <path d="${path(apts)} Z" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:0,n:0})}/>
    ${D.curve(path(dpts),{s:0,n:0,w:2.6})}
    ${D.curve(`M${AX(0)} 214 L${AX(0)} 70`,{c:'dash',s:0,n:0,w:1.5})}
    ${D.curve(`M${AX(CIDX).toFixed(1)} 214 L${AX(CIDX).toFixed(1)} ${AY(lf(0)).toFixed(1)}`,{s:0,n:0,col:'#7d8b9b',w:1.3})}
    ${D.txt(AX(0)+5,80,'limiar y* = 0',{c:'tm',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(AX(CIDX),228,'x′β̂ = '+f(CIDX,2),{c:'tmb',s:0,n:0,size:11})}
    ${D.txt(AX(3.2),170,'área = PD',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,244,'cliente: u = '+f(CU,2)+', sem garantia',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,262,'x′β̂ = '+f(BH[0],3)+' + '+f(BH[1],3)+'·'+f(CU,2)+' = '+f(CIDX,2),{c:'t2',s:0,n:0,size:11})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LIGAÇÃO · LOGIT × PROBIT',s:1,n:1,hot:[1]})}
    ${hline(360,600,210,1)}${D.curve(`M${GX(0)} 74 L${GX(0)} 210`,{s:1,n:1,col:'#7d8b9b',w:1.3})}
    ${D.curve(cpts(x => Phi(x)),{s:1,n:1,col:DL.SER[4],w:2.6})}${D.curve(cpts(x => L(SC*x)),{c:'dash',s:1,n:1,col:DL.SER[0],w:2.2})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(354,GY(v)+4,t,{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${[-4,-2,0,2,4].map(x => D.txt(GX(x),224,String(x),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(GX(1.6),GY(Phi(1.6))+22,'probit Φ(x)',{c:'tmb',a:'start',s:1,n:1,size:11})}${D.txt(GX(-.2),GY(L(SC*-.2))-34,'logit Λ('+f(SC,2)+'·x)',{c:'tmb',a:'end',s:1,n:1,size:11})}
    ${D.txt(480,244,'β̂ logit / β̂ probit = '+f(BH[1],2)+' / '+f(BP[1],2)+' = '+f(RAT,2),{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,262,'diferença máxima entre as curvas: '+f(DIFF,3),{c:'t2',s:1,n:1,size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'VEROSSIMILHANÇA · ℓ(β_u)',s:2,n:2,hot:[2]})}
    ${hline(690,900,210,2)}${D.curve(`M690 60 L690 210`,{s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${D.curve(prof,{s:2,n:2,w:2.6})}
    ${[[-210,'−210'],[-240,'−240'],[-270,'−270']].map(([v,t]) => D.txt(684,VY(v)+4,t,{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${[2,4,6].map(b => D.txt(VX(b),224,String(b),{c:'tm',s:2,n:2,size:10})).join('')}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${VX(BH[1]).toFixed(1)}" cy="${VY(LLH).toFixed(1)}" r="4.6"/></g>
    ${D.curve(`M${VX(BH[1]).toFixed(1)} ${VY(LLH).toFixed(1)} L${VX(BH[1]).toFixed(1)} 210`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.txt(VX(BH[1])+9,VY(LLH)-2,'máximo',{c:'tmb',a:'start',s:2,n:2,size:11})}
    ${D.txt(795,244,'ℓ̂ = '+f(LLH,2)+' em β̂_u = '+f(BH[1],3),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,262,'erro-padrão '+f(SE[1],3)+' · outros em β̂',{c:'t2',s:2,n:2,size:11})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'NEWTON / IRLS · β⁽ᵏ⁾',s:3,n:3,hot:[3]})}
    ${['k','β₀','β_u','β_d','ℓ'].map((t,j) => D.txt(tcol[j],340,t,{c:'tm',a:'end',s:3,n:3,size:10.5})).join('')}
    ${hline(34,298,346,3)}
    ${HIST.map((h,i) => [String(i), f(h.b[0],2), f(h.b[1],2), f(h.b[2],2), f(h.ll,1)].map((t,j) => D.txt(tcol[j],364+i*24,t,{c:i === 5 ? 'tmb' : 't2',a:'end',s:3,n:3,size:11,hot:i === 5 ? [3] : []})).join('')).join('')}
    ${D.txt(165,520,'β⁽ᵏ⁺¹⁾ = β⁽ᵏ⁾ + (X′WX)⁻¹ X′(y − p̂)',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,538,'W = diag(p̂(1 − p̂)) · converge em 5 passos',{c:'t2',s:3,n:3,size:11})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'EFEITO PARCIAL · ∂PD/∂u',s:4,n:4,hot:[4]})}
    ${bar}
    ${D.txt(480,492,'β̂_u = '+f(BH[1],2)+' é log-chances, não pontos de PD',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,509,'APE = média de f(x′β̂)·β̂_u = '+f(APE,3),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,526,'PEA avalia um cliente médio: '+f(PEA,3)+' (d = '+f(XB[2],2)+')',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,543,'garantia d: APE = '+f(100*APED,1)+' p.p. de PD',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'AJUSTE · PD × UTILIZAÇÃO',s:5,n:5,hot:[5]})}
    ${hline(700,890,470,5)}${D.curve(`M700 350 L700 470`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${[[0,'0'],[.4,'40%'],[.8,'80%']].map(([v,t]) => D.txt(694,QY(v)+4,t,{c:'tm',a:'end',s:5,n:5,size:10})).join('')}
    ${[0,.5,1].map(u => D.txt(QX(u),484,f(u,1).replace(',0',''),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.curve(qc(0),{s:5,n:5,col:DL.SER[0],w:2.4})}${D.curve(qc(1),{s:5,n:5,col:DL.SER[1],w:2.4})}
    ${D.curve(`M708 366 L724 366`,{s:5,n:5,col:DL.SER[0],w:2.6})}${D.txt(730,370,'sem garantia',{c:'tm',a:'start',s:5,n:5,size:10.5})}${D.curve(`M708 384 L724 384`,{s:5,n:5,col:DL.SER[1],w:2.6})}${D.txt(730,388,'com garantia',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    <g class="bx gold" ${D.dat({s:5,n:5,hot:[5]})}>${BINS.map((b,q) => `<circle cx="${QX(.1+.2*q).toFixed(1)}" cy="${QY(b.obs).toFixed(1)}" r="4.4"/>`).join('')}</g>
    ${D.txt(795,342,'pontos: default observado por faixa de u',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,504,'u 0,8–1,0: obs. '+pc(BINS[4].obs,1)+' × ajust. '+pc(BINS[4].fit,1),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,522,'u 0,0–0,2: obs. '+pc(BINS[0].obs,1)+' × ajust. '+pc(BINS[0].fit,1),{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,540,N+' clientes · '+NDEF+' defaults ('+pc(NDEF/N,1)+')',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Índice latente', d:'$y^*=x^\\top\\beta+\\varepsilon$', cap:`O default acontece quando uma pontuação latente cruza zero: <b>y* = x′β + ε</b>. Um cliente com utilização 0,60 e sem garantia tem x′β̂ = ${f(CIDX,2)}, e a PD é a área do erro logístico acima do limiar: ${pc(CPD)}.`,
      ex:'x^\\top\\hat\\beta='+tx(BH[0],3)+'+'+tx(BH[1],3)+'\\cdot0{,}60='+tx(CIDX,2)},
    {t:'Função de ligação', d:'$F=\\Lambda$ ou $\\Phi$', cap:`Erro logístico gera o logit; erro normal, o probit. As curvas têm escalas diferentes, mas a mesma forma: β̂ logit / β̂ probit = ${f(RAT,2)}, e Λ(${f(SC,2)}·x) difere de Φ(x) em no máximo <b>${f(DIFF,3)}</b>.`,
      ex:'\\hat\\beta_{logit}/\\hat\\beta_{probit}='+tx(BH[1],2)+'/'+tx(BP[1],2)+'='+tx(RAT,2)},
    {t:'Verossimilhança', d:'$\\ell(\\beta)$', cap:`Cada cliente contribui com o log da probabilidade do que de fato ocorreu. No logit, ℓ é côncava: tem um só máximo, <b>ℓ̂ = ${f(LLH,2)}</b> em β̂_u = ${f(BH[1],3)}, com erro-padrão ${f(SE[1],3)}.`,
      ex:'\\ell=\\sum[y\\ln p+(1-y)\\ln(1-p)]='+tx(LLH,1)},
    {t:'Newton / IRLS', d:'$\\beta^{(k+1)}=\\beta^{(k)}+I^{-1}U$', cap:`Newton soma o escore X′(y − p̂) corrigido pela informação X′WX. Partindo de β = 0, a log-verossimilhança vai de ${f(HIST[0].ll,1)} a <b>${f(HIST[5].ll,1)}</b> em 5 passos: convergência quadrática.`,
      ex:'\\ell:\\ '+tx(HIST[0].ll,1)+'\\to'+tx(HIST[1].ll,1)+'\\to'+tx(HIST[2].ll,1)+'\\to'+tx(HIST[4].ll,1)},
    {t:'Efeito parcial', d:'$\\mathrm{APE}_k=\\overline{f(x^\\top\\hat\\beta)}\\,\\hat\\beta_k$', cap:`O coeficiente não é o efeito: ∂PD/∂u = f(x′β)·β_u depende do cliente. O <b>APE é ${f(APE,3)}</b>, igual ao do probit (${f(APEP,3)}) e perto do MPL (${f(LPM[1],3)}); o PEA no cliente médio dá ${f(PEA,3)}.`,
      ex:'\\mathrm{APE}_u='+tx(APE,3)+';\\ \\ \\mathrm{PEA}_u='+tx(PEA,3)},
    {t:'PD ajustada', d:'$\\hat p=\\Lambda(x^\\top\\hat\\beta)$', cap:`Com β̂ em mãos, a PD de cada cliente é Λ(x′β̂). Na faixa de maior utilização (0,8–1,0), o default observado é ${pc(BINS[4].obs,1)} e o ajustado ${pc(BINS[4].fit,1)}; a garantia real corta ${f(-100*APED,1)} p.p. de PD em média.`,
      ex:'\\hat p(u{=}0{,}9)='+tx(L(BH[0]+BH[1]*.9),3)+'\\ (d=0)', ms:5400}
  ],
  fm:[
    {n:0, tex:'y^*_i=x_i^\\top\\beta+\\varepsilon_i,\\qquad y_i=\\mathbb 1\\{y_i^*>0\\}', lbl:'variável latente e limiar de default'},
    {n:1, tex:'\\Pr(y_i=1\\mid x_i)=F(x_i^\\top\\beta),\\quad F=\\Lambda\\ \\text{ou}\\ \\Phi', lbl:'ligação: logística (logit) ou normal (probit)'},
    {n:2, tex:'\\ell(\\beta)=\\sum_i\\big[y_i\\ln F_i+(1-y_i)\\ln(1-F_i)\\big]', lbl:'log-verossimilhança binária'},
    {n:3, tex:'\\beta^{(k+1)}=\\beta^{(k)}+(X^\\top WX)^{-1}X^\\top(y-\\hat p)', lbl:'Newton / IRLS (logit): W = diag(p̂(1−p̂))'},
    {n:4, tex:'\\mathrm{APE}_k=\\tfrac1n\\sum_i f(x_i^\\top\\hat\\beta)\\,\\hat\\beta_k', lbl:'efeito parcial médio (APE)'},
    {n:4, tex:'\\mathrm{PEA}_k=f(\\bar x^\\top\\hat\\beta)\\,\\hat\\beta_k', lbl:'efeito no ponto médio (PEA)'},
    {n:5, tex:'\\hat p_i=\\Lambda(x_i^\\top\\hat\\beta)', lbl:'PD ajustada por cliente'}
  ],
  charts:[
    {name:'Logit × probit', prov:'calc', note:'Φ(x) e Λ(s·x) com s = razão dos coeficientes estimados (1,75): as duas ligações quase coincidem; a diferença máxima é de 0,015. A escolha raramente muda conclusões, exceto nas caudas.',
      fn: api => { const xs = Array.from({length:81}, (_,i) => -4 + i*.1);
        return DL.C.lines({xmin:-4, xmax:4, ymin:0, ymax:1, xl:'índice x′β (escala do probit)', yl:'probabilidade', xt:[-4,-2,0,2,4], yt:[0,.25,.5,.75,1], xf:v => f(v,0), yf:v => f(v,2), tf:v => api.nf(v,3), endLabels:false,
          series:[{name:'probit Φ(x)', pts:xs.map(x => [x, Phi(x)]), col:DL.SER[4], w:2.6},{name:'logit Λ('+f(SC,2)+'·x)', pts:xs.map(x => [x, L(SC*x)]), col:DL.SER[0], dash:[5,4]}], dur:2400})(api); }},
    {name:'PD ajustada × utilização', prov:'sim', note:'Logit ajustado à carteira simulada de 500 clientes (semente fixa): PD por utilização com e sem garantia real. Simulação didática; o efeito da garantia é −19 p.p. em média.',
      fn: api => { const us = Array.from({length:41}, (_,i) => i/40);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:.8, xl:'utilização do limite u', yl:'PD ajustada', xt:[0,.25,.5,.75,1], yt:[0,.2,.4,.6,.8], xf:v => f(v,2), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,1)+'%', endLabels:false,
          series:[{name:'sem garantia', pts:us.map(u => [u, L(BH[0]+BH[1]*u)]), col:DL.SER[0], w:2.6},{name:'com garantia real', pts:us.map(u => [u, L(BH[0]+BH[1]*u+BH[2])]), col:DL.SER[1], w:2.4}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Modelos para variáveis dependentes limitadas: logit e probit (binária), ordenados, contagens, Tobit, resposta fracionária, seleção de Heckman e quantílica.',
    intuicao:'Há uma pontuação latente contínua por trás do default: o logit só escolhe a forma do erro, e o coeficiente é lido como efeito parcial médio, não como inclinação.',
    quando:'PD de varejo e scorecards, propensão e fraude, ratings ordenados, LGD fracionária e inferência de rejeitados com Heckman.',
    limite:'β depende da escala do erro; o efeito é não linear e varia por cliente; com separação perfeita a máxima verossimilhança não converge; seleção amostral enviesa os aprovados.',
    custo:'Newton custa O(n·k²) por passo e converge em poucos passos, porque a log-verossimilhança do logit é côncava.'
  },
  refs:[
    {k:'paper', t:'Berkson, J. (1944). Application of the Logistic Function to Bio-Assay. Journal of the American Statistical Association, 39(227), 357–365.', u:'https://doi.org/10.1080/01621459.1944.10500699'},
    {k:'paper', t:'Heckman, J. J. (1979). Sample Selection Bias as a Specification Error. Econometrica, 47(1), 153–161.', u:'https://doi.org/10.2307/1912352'},
    {k:'paper', t:'Papke, L. E.; Wooldridge, J. M. (1996). Econometric Methods for Fractional Response Variables with an Application to 401(k) Plan Participation Rates. Journal of Applied Econometrics, 11(6), 619–632.', u:'https://doi.org/10.1002/(SICI)1099-1255(199611)11:6<619::AID-JAE418>3.0.CO;2-1'},
    {k:'read', t:'McFadden, D. (1974). Conditional Logit Analysis of Qualitative Choice Behavior. In: Zarembka, P. (ed.), Frontiers in Econometrics. Academic Press, 105–142.'}
  ],
  books:[]
});
})();
