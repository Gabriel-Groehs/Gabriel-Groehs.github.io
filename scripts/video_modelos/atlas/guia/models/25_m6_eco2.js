/* Econometria II (guia, cap. 25) — variáveis instrumentais e 2SLS: o spread cobrado é endógeno ao risco latente (dados SIMULADOS, ilustrativos).
   Matriz de covariância amostral de n = 800 contratos de (x = spread, y = default, Z1 = custo de captação, Z2 = choque de liquidez), gerados com
   x = 2 + 0,35·Z1 + 0,15·Z2 + 0,35·U + 0,5·e, y = 1 + 0,30·x + 0,5·U + 0,5·w (U latente, β verdadeiro = 0,30), semente fixa.
   Tudo sai dos momentos abaixo (conferido em Python/numpy): MQO 0,6474; VI(Z1) 0,3141; VI(Z2) 0,2418; 2SLS 0,3033 (EP 0,0634); R² = 28,66%, F = 160,1;
   Hausman H = 41,25; Sargan J = 0,1475 (p = 0,70). */
(function(){
const SM = [[0.5539,0.3586,0.3645,0.1394],[0.3586,0.6775,0.1145,0.0337],[0.3645,0.1145,1.0012,-0.0385],[0.1394,0.0337,-0.0385,0.9051]];
const N = 800, L = 2, BETA0 = .30, CV = 3.84;
const Sxx = SM[0][0], Sxy = SM[0][1], Syy = SM[1][1];
const Szx = [SM[2][0], SM[3][0]], Szy = [SM[2][1], SM[3][1]], Szz = [[SM[2][2],SM[2][3]],[SM[3][2],SM[3][3]]];
const dz = Szz[0][0]*Szz[1][1] - Szz[0][1]*Szz[1][0];
const ZI = [[Szz[1][1]/dz, -Szz[0][1]/dz],[-Szz[1][0]/dz, Szz[0][0]/dz]];
const mv = (M, v) => M.map(r => r[0]*v[0] + r[1]*v[1]), dot = (a, b) => a[0]*b[0] + a[1]*b[1];
const PI = mv(ZI, Szx), AA = dot(PI, Szx), BB = dot(PI, Szy), B2 = BB/AA;
const OLS = Sxy/Sxx, IV = [Szy[0]/Szx[0], Szy[1]/Szx[1]];
const R2 = AA/Sxx, FST = (R2/L)/((1-R2)/(N-L-1));
const SEPI = [0,1].map(j => Math.sqrt(Sxx*(1-R2)*ZI[j][j]/(N-L-1))), TPI = PI.map((p,j) => p/SEPI[j]);
const sUU = b => Syy - 2*b*Sxy + b*b*Sxx;
const SUU = sUU(B2), SE2 = Math.sqrt(SUU/(N*AA)), SEO = Math.sqrt(sUU(OLS)/(N*Sxx));
const SEI = IV.map((b,j) => Math.sqrt(sUU(b)*Szz[j][j]/(N*Szx[j]*Szx[j])));
const ROWS = [['MQO',OLS,SEO],['VI · Z₁',IV[0],SEI[0]],['VI · Z₂',IV[1],SEI[1]],['2SLS',B2,SE2]];
const CI = ROWS.map(r => [r[1]-1.96*r[2], r[1]+1.96*r[2]]);
const SZU = [Szy[0]-B2*Szx[0], Szy[1]-B2*Szx[1]], JJ = N*dot(SZU, mv(ZI, SZU))/SUU, PJ = Math.exp(-JJ/2);   // χ²₁: p = erfc(√(J/2)); aqui usado só p > 0,05
const erfc = x => { const t = 1/(1+.3275911*x), y = (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - .284496736)*t + .254829592)*t*Math.exp(-x*x); return y; };
const PJ1 = erfc(Math.sqrt(JJ/2));
const V2 = SUU/(N*AA), V0 = SUU/(N*Sxx), HH = Math.pow(B2-OLS, 2)/(V2-V0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');

DL.model({
  id:'eco2', name:'Econometria II', full:'Variáveis instrumentais e 2SLS: o spread endógeno', year:1958,
  authors:'J. D. Sargan', venue:'Econometrica',
  fam:'m6', tipo:'sup', apps:['tab'],
  summary:'O spread responde ao risco que o banco vê e o analista não: o MQO acusa '+f(OLS,3)+' de efeito no default; o 2SLS com dois instrumentos de captação dá '+f(B2,3)+', perto do 0,300 simulado.',
  diaTitle:'endogeneidade, momentos amostrais, primeiro estágio, VI por instrumento, 2SLS e testes de Hausman e Sargan',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n, col, dash) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:col||'#7d8b9b', w:1.2, c:dash?'dash':''});
    const cell = (x, y, w, h, c, o) => `<g class="bx ${c}" ${D.dat(o)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></g>`;
    const mat = (x, y, cw, ch, M, fm, o) => { let r = ''; M.forEach((row,i) => (Array.isArray(row) ? row : [row]).forEach((v,j) => {
        r += cell(x + j*(cw+2), y + i*(ch+2), cw, ch, (o.cf ? o.cf(i,j) : o.c) || 'soft', {s:o.s, n:o.n, hot:o.hot});
        r += D.txt(x + j*(cw+2) + cw/2, y + i*(ch+2) + ch/2 + 4, fm(v,i,j), {c:'tmb', s:o.s, n:o.n, size:o.size || 10.5, hot:o.hot}); })); return r; };
    const dot = (x, y, s, r, hot) => `<g class="bx dark" ${D.dat({s, n:s, hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/></g>`;
    /* P3 */
    const b3w = 92, b3X = i => 672 + i*(b3w/2+6) + (b3w/2-6)/2 - 0;
    /* P4 */
    const WX = v => 100 + (v+.2)*190, WY = i => 356 + i*32;
    /* P6 */
    const b6w = (250 - 3*10)/4, b6X = i => 668 + i*(b6w+10) + b6w/2, V6 = [HH, CV, JJ, CV], m6 = 45;
    const NM = ['x','y','Z₁','Z₂'];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'SPREAD ENDÓGENO · INSTRUMENTOS',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:50,w:84,h:36,t:'Z₁',sub:'π̂₁ '+f(PI[0],3),n:0,badge:false,c:'soft',s:0,hot:[0]})}
    ${D.box({x:32,y:108,w:84,h:36,t:'Z₂',sub:'π̂₂ '+f(PI[1],3),n:0,badge:false,c:'soft',s:0,hot:[0]})}
    ${D.box({x:158,y:78,w:60,h:36,t:'D',sub:'spread',n:0,badge:false,c:'gold',s:0,hot:[0]})}
    ${D.box({x:244,y:78,w:52,h:36,t:'Y',sub:'default',n:0,badge:false,c:'soft',s:0})}
    ${D.box({x:150,y:164,w:84,h:36,t:'U',sub:'risco latente',n:0,badge:false,c:'ghost',s:0})}
    ${E([[116,68],[134,68],[134,92],[158,92]],{s:0,n:0})}
    ${E([[116,126],[146,126],[146,102],[158,102]],{s:0,n:0})}
    ${E([[218,96],[244,96]],{s:0,n:0})}${D.txt(231,88,'β',{c:'tmb',s:0,n:0,size:12})}
    ${E([[180,164],[180,114]],{s:0,n:0,dash:true})}
    ${E([[234,182],[270,182],[270,114]],{s:0,n:0,dash:true})}
    ${D.txt(165,226,'Z₁ captação · Z₂ liquidez movem D, não U',{c:'tm',s:0,n:0,size:11})}
    ${D.txt(165,244,'MQO: β̂ = '+f(OLS,3)+' · verdadeiro β = '+f(BETA0,3),{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,262,'viés = Cov(x,u)/Var(x) ≠ 0: U omitido',{c:'t2',s:0,n:0,hot:[0]})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'MOMENTOS AMOSTRAIS · n = 800',s:1,n:1,hot:[1]})}
    ${NM.map((t,j) => D.txt(378+j*58+28,58,t,{c:'tmb',s:1,n:1,size:10.5})).join('')}
    ${NM.map((t,i) => D.txt(372,64+i*26+16,t,{c:'tmb',a:'end',s:1,n:1,size:10.5})).join('')}
    ${mat(378,64,56,24,SM,v => f(v,4),{s:1,n:1,cf:(i,j) => (i >= 2 && j < 2) || (j >= 2 && i < 2) ? 'gold' : 'soft',hot:[1]})}
    ${D.txt(480,198,'S: covariância amostral, n = 800',{c:'tm',s:1,n:1,size:11})}
    ${D.txt(480,216,'dourado: Cov(Z, x) e Cov(Z, y), a base do VI',{c:'t2',s:1,n:1})}
    ${D.txt(480,234,'MQO: S_xy/S_xx = '+f(Sxy,4)+'/'+f(Sxx,4)+' = '+f(OLS,3),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,252,'dados simulados: β verdadeiro = 0,300',{c:'t2',s:1,n:1})}
    ${D.txt(480,268,'corr(Z₁, Z₂) = '+f(Szz[0][1]/Math.sqrt(Szz[0][0]*Szz[1][1]),2),{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PRIMEIRO ESTÁGIO · x = Zπ + v',s:2,n:2,hot:[2]})}
    ${D.txt(718,56,'coeficiente π̂',{c:'t2',s:2,n:2,size:10.5})}${D.txt(852,56,'F do 1º estágio',{c:'t2',s:2,n:2,size:10.5})}
    ${hline(666,770,144,2)}${hline(796,908,144,2)}
    ${D.bars({x:674,y:80,w:92,h:64,vals:PI,max:.45,gap:12,s:2,n:2,labels:['Z₁','Z₂'],lsize:10.5})}
    ${PI.map((v,i) => D.txt(674+i*(40+12)+20,80+64-64*v/.45-4,f(v,3),{c:'tmb',s:2,n:2,size:10.5})).join('')}
    ${PI.map((v,i) => D.txt(674+i*(40+12)+20,172,'t = '+f(TPI[i],1),{c:'tm',s:2,n:2,size:10.5})).join('')}
    ${D.bars({x:802,y:80,w:104,h:64,vals:[FST,10],max:170,gap:12,s:2,n:2,labels:['F','regra 10'],lsize:10.5,cols:i => i === 0 ? 'var(--bc)' : '#b7c0cb'})}
    ${[FST,10].map((v,i) => D.txt(802+i*(46+12)+23,80+64-64*v/170-4,f(v,1),{c:'tmb',s:2,n:2,size:10.5})).join('')}
    ${D.txt(795,200,'R² = S_xz S_zz⁻¹ S_zx / S_xx = '+f(100*R2,1)+'%',{c:'tm',s:2,n:2,size:11})}
    ${D.txt(795,218,'F = (R²/2)/((1−R²)/'+(N-L-1)+') = '+f(FST,1),{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,238,'F muito acima de 10: instrumentos fortes',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,258,'relevância: Cov(Z, x) ≠ 0',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'VI POR INSTRUMENTO · IC 95%',s:3,n:3,hot:[3]})}
    ${hline(96,300,482,3)}
    ${[0,.2,.4,.6,.8].map(v => D.txt(WX(v),496,f(v,1),{c:'tm',s:3,n:3,size:10})).join('')}
    ${vline(WX(BETA0),330,482,3,'#c9a24a',true)}${D.txt(WX(BETA0)+4,332,'β = 0,30',{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${ROWS.map(([nm,b,se],i) => D.txt(28,WY(i)+4,nm,{c:i === 0 || i === 3 ? 'tmb' : 'tm',a:'start',s:3,n:3,size:11,hot:i === 1 ? [3] : []})
      + D.curve(`M${WX(CI[i][0]).toFixed(1)} ${WY(i)} L${WX(CI[i][1]).toFixed(1)} ${WY(i)}`,{s:3,n:3,col:i === 0 ? '#9aa7b5' : undefined,w:2.2})
      + dot(WX(b), WY(i), 3, 4.4, i === 3 ? [3] : []) + D.txt(WX(b),WY(i)-9,f(b,3),{c:'tmb',s:3,n:3,size:10.5})).join('')}
    ${D.txt(165,518,'IC 95% do 2SLS: ['+f(CI[3][0],2)+'; '+f(CI[3][1],2)+'] cobre 0,30',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,536,'VI = S_zy/S_zx · MQO fica fora de todos os IC',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'MÍNIMOS QUADRADOS EM 2 ESTÁGIOS',s:4,n:4,hot:[4]})}
    ${mat(350,324,46,22,Szz,v => f(v,4),{s:4,n:4,size:10})}
    ${mat(462,324,52,22,[[Szx[0]],[Szx[1]]],v => f(v,4),{s:4,n:4,size:10})}
    ${mat(536,324,52,22,[[Szy[0]],[Szy[1]]],v => f(v,4),{s:4,n:4,size:10})}
    ${D.txt(397,382,'S_zz',{c:'tm',s:4,n:4,size:11})}${D.txt(488,382,'S_zx',{c:'tm',s:4,n:4,size:11})}${D.txt(562,382,'S_zy',{c:'tm',s:4,n:4,size:11})}
    ${mat(350,402,56,22,[[PI[0]],[PI[1]]],v => f(v,4),{s:4,n:4,c:'gold',hot:[4]})}
    ${D.txt(378,462,'π̂',{c:'tmb',s:4,n:4,size:11})}${D.txt(426,472,'π̂ = S_zz⁻¹ S_zx (1º estágio)',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(426,418,'B = π̂′S_zy = '+f(BB,4),{c:'tm',a:'start',s:4,n:4,size:11})}
    ${D.txt(426,436,'A = π̂′S_zx = '+f(AA,4),{c:'tm',a:'start',s:4,n:4,size:11})}
    ${D.txt(426,454,'β̂ = B/A = '+f(B2,4),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,494,'x̂ = Zπ̂: só o movimento de x vindo de Z',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,512,'S_uu = S_yy − 2βS_xy + β²S_xx = '+f(SUU,4),{c:'tm',s:4,n:4,size:10.5})}
    ${D.txt(480,530,'EP = √(S_uu/(n·A)) = '+f(SE2,4),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,546,'IC 95%: ['+f(CI[3][0],3)+'; '+f(CI[3][1],3)+']',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'HAUSMAN E SARGAN',s:5,n:5,hot:[5]})}
    ${hline(660,926,445,5)}
    ${D.bars({x:668,y:345,w:250,h:100,vals:V6,max:m6,gap:10,s:5,n:5,labels:['H','χ²₁ 5%','J','χ²₁ 5%'],lsize:10.5,cols:i => i === 0 || i === 2 ? 'var(--bc)' : '#b7c0cb'})}
    ${V6.map((v,i) => D.txt(b6X(i),445-100*Math.min(v,m6)/m6-4,f(v,v > 10 ? 1 : (v < 1 ? 2 : 2)),{c:'tmb',s:5,n:5,size:10.5})).join('')}
    ${D.txt(795,334,'estatística × valor crítico (gl = 1)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,478,'H = (β̂_IV−β̂_MQO)²/(V_IV−V_MQO) = '+f(HH,1),{c:'tm',s:5,n:5,size:10.5})}
    ${D.txt(795,496,'p < 0,001: rejeita x exógeno, usar VI',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,514,'J = '+f(JJ,3)+' (gl = 1, p = '+f(PJ1,2)+')',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,532,'sobreidentificação: Z₁ e Z₂ não se contradizem',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Endogeneidade', d:'$\\mathrm{Cov}(x,u)\\neq0$', cap:`O banco cobra mais de quem percebe como mais arriscado (U, não observado): o spread D e o default Y dependem de U. O MQO lê ${f(OLS,3)} onde o efeito simulado é ${f(BETA0,2)}. Dois instrumentos, o custo de captação e um choque de liquidez, movem D sem passar por U.`,
      ex:'\\mathrm{plim}\\,\\hat\\beta=\\beta+\\tfrac{\\mathrm{Cov}(x,u)}{\\mathrm{Var}(x)}\\ \\Rightarrow\\ '+tx(OLS,3)+'>'+tx(BETA0,2)},
    {t:'Momentos', d:'$S=\\widehat{\\mathrm{Cov}}$', cap:`Tudo sai da covariância amostral de 800 contratos entre x, y, Z₁ e Z₂. O MQO é S_xy/S_xx = ${f(Sxy,4)}/${f(Sxx,4)} = ${f(OLS,3)}; o VI usará as covariâncias com Z (em dourado), que são limpas de U.`,
      ex:'\\hat\\beta_{MQO}=\\tfrac{'+tx(Sxy,4)+'}{'+tx(Sxx,4)+'}='+tx(OLS,3)},
    {t:'Primeiro estágio', d:'$x=Z\\pi+v$', cap:`Regredir o spread nos instrumentos dá π̂ = (${f(PI[0],3)}; ${f(PI[1],3)}), com t de ${f(TPI[0],1)} e ${f(TPI[1],1)}. O R² é ${f(100*R2,1)}% e o F, ${f(FST,1)}, muito acima da regra de 10: os instrumentos são relevantes.`,
      ex:'F=\\tfrac{'+tx(R2,3)+'/2}{(1-'+tx(R2,3)+')/'+(N-L-1)+'}='+tx(FST,1)},
    {t:'VI por instrumento', d:'$S_{zy}/S_{zx}$', cap:`Com um instrumento por vez, β̂ = S_zy/S_zx: ${f(IV[0],3)} com Z₁ e ${f(IV[1],3)} com Z₂. Ambos estão perto de 0,30 e longe do MQO (${f(OLS,3)}); Z₂, mais fraco, tem intervalo bem mais largo.`,
      ex:'\\hat\\beta_{VI}(Z_1)=\\tfrac{'+tx(Szy[0],4)+'}{'+tx(Szx[0],4)+'}='+tx(IV[0],3)},
    {t:'2SLS', d:'$\\hat\\beta=\\tfrac{B}{A}$', cap:`O 2SLS combina os dois instrumentos: x̂ = Zπ̂ e β̂ = B/A, com B = π̂′S_zy = ${f(BB,4)} e A = π̂′S_zx = ${f(AA,4)}. Resultado ${f(B2,3)}, com erro-padrão ${f(SE2,3)}, menor que o de cada VI isolado; o IC 95% cobre 0,30.`,
      ex:'\\hat\\beta_{2SLS}=\\tfrac{'+tx(BB,4)+'}{'+tx(AA,4)+'}='+tx(B2,3)},
    {t:'Hausman e J', d:'$H\\sim\\chi^2_1,\\ J\\sim\\chi^2_1$', cap:`Hausman: H = ${f(HH,1)} contra 3,84 crítico, então x é endógeno e o MQO deve ser descartado. Sargan: J = ${f(JJ,2)} (p = ${f(PJ1,2)}), sem sinal de que Z₁ e Z₂ se contradigam; o teste só vale com instrumentos já aceitos.`,
      ex:'H='+tx(HH,1)+'>3{,}84;\\ \\ J='+tx(JJ,2)+'<3{,}84', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\mathrm{plim}\\,\\hat\\beta_{MQO}=\\beta+\\frac{\\mathrm{Cov}(x,u)}{\\mathrm{Var}(x)}', lbl:'inconsistência do MQO com regressor endógeno'},
    {n:1, tex:'\\hat\\beta_{MQO}=\\frac{S_{xy}}{S_{xx}},\\qquad S=\\widehat{\\mathrm{Cov}}', lbl:'MQO a partir da covariância amostral'},
    {n:2, tex:'x=Z\\pi+v,\\quad F=\\frac{R^2/L}{(1-R^2)/(n-L-1)}', lbl:'primeiro estágio e F de relevância'},
    {n:3, tex:'\\hat\\beta_{VI}=\\frac{S_{zy}}{S_{zx}}\\ \\xrightarrow{p}\\ \\beta', lbl:'VI com um instrumento (razão de Wald)'},
    {n:4, tex:'\\hat\\beta_{2SLS}=\\frac{S_{xz}S_{zz}^{-1}S_{zy}}{S_{xz}S_{zz}^{-1}S_{zx}}', lbl:'2SLS: x projetado nos instrumentos'},
    {n:5, tex:'H=\\frac{(\\hat\\beta_{2SLS}-\\hat\\beta_{MQO})^2}{V_{IV}-V_{MQO}}\\sim\\chi^2_1', lbl:'teste de Hausman: x é exógeno?'},
    {n:5, tex:'J=n\\,\\frac{S_{uz}S_{zz}^{-1}S_{zu}}{S_{uu}}\\sim\\chi^2_{L-K}', lbl:'Sargan–Hansen: instrumentos coerentes?'}
  ],
  charts:[
    {name:'Estimativas e IC 95%', prov:'calc', note:'Cálculo exato a partir dos momentos do diagrama (n = 800): MQO, VI com cada instrumento e 2SLS. O MQO (0,647) fica longe do efeito verdadeiro simulado, 0,30; o 2SLS tem erro-padrão menor que cada VI isolado.',
      fn: api => DL.C.bars({cats:ROWS.map(r => r[0]), series:[{name:'β̂', vals:ROWS.map(r => r[1]), colf:i => i === 0 ? '#9aa7b5' : DL.SER[0]}], dec:3, unit:'', xl:'efeito do spread sobre o default (verdadeiro = 0,30)', catHead:'Estimador', max:.8, ref:{v:BETA0, label:'verdadeiro 0,30'},
        tipx:i => 'EP '+api.nf(ROWS[i][2],3)+' · IC 95% ['+api.nf(CI[i][0],2)+'; '+api.nf(CI[i][1],2)+']'})(api)},
    {name:'F e valor crítico', prov:'calc', note:'Estatísticas dos testes do diagrama contra o valor crítico de 5% (3,84, qui-quadrado com 1 grau de liberdade): Hausman rejeita a exogeneidade de x; Sargan não rejeita.',
      fn: api => DL.C.bars({cats:['Hausman H','Sargan J'], series:[{name:'estatística', vals:[HH,JJ], colf:i => i === 0 ? DL.SER[1] : DL.SER[0]}], dec:2, unit:'', xl:'estatística (gl = 1)', catHead:'Teste', max:48, ref:{v:CV, label:'crítico 3,84'}})(api)}
  ],
  cards:{
    oque:'O instrumento Z move o regressor endógeno sem tocar o erro. O VI usa só essa variação exógena: β̂ = Cov(z,y)/Cov(z,x), e o 2SLS generaliza para vários instrumentos.',
    intuicao:'O MQO mistura o efeito do spread com o risco que o banco já via. O instrumento isola a parte do spread explicada pelo custo de captação, que não depende do risco do tomador.',
    quando:'Efeito de juros sobre inadimplência, limite sobre comportamento, simultaneidade preço-risco; GMM quando há mais momentos que parâmetros.',
    limite:'Exogeneidade do instrumento não se testa por inteiro (Sargan só compara instrumentos entre si); instrumento fraco enviesa o 2SLS para o MQO, e o efeito vale para os compliers (LATE).',
    custo:'Só somas de produtos: S_zz, S_zx e S_zy bastam, em uma passada distribuída; o 2SLS final é álgebra 2×2 no driver.'
  },
  refs:[
    {k:'paper', t:'Sargan, J. D. (1958). The Estimation of Economic Relationships using Instrumental Variables. Econometrica, 26(3), 393–415.', u:'https://doi.org/10.2307/1907619'},
    {k:'paper', t:'Hansen, L. P. (1982). Large Sample Properties of Generalized Method of Moments Estimators. Econometrica, 50(4), 1029–1054.', u:'https://doi.org/10.2307/1912775'},
    {k:'paper', t:'Hausman, J. A. (1978). Specification Tests in Econometrics. Econometrica, 46(6), 1251–1271.', u:'https://doi.org/10.2307/1913827'},
    {k:'paper', t:'Staiger, D.; Stock, J. H. (1997). Instrumental Variables Regression with Weak Instruments. Econometrica, 65(3), 557–586.', u:'https://doi.org/10.2307/2171753'},
    {k:'paper', t:'Imbens, G. W.; Angrist, J. D. (1994). Identification and Estimation of Local Average Treatment Effects. Econometrica, 62(2), 467–475.', u:'https://doi.org/10.2307/2951620'}
  ],
  books:[]
});
})();
