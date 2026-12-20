/* Econometria I (guia, cap. 21) — MQO e covariância sanduíche (White, 1980) numa PD satélite de 10 trimestres (dados ILUSTRATIVOS):
   x1 = desemprego (%), x2 = crescimento real da renda (% a/a), y = taxa de default da carteira (%).
   Tudo sai das contas abaixo: equações normais, resíduos, alavancagem h_ii, HC0–HC3, identidade exata do viés de variável omitida e Frisch–Waugh.
   Conferido em Python (numpy): β̂ = (−1,9534; 0,4931), EP clássico 0,0970, HC0 0,1324, HC1 0,1480, HC2 0,1696, HC3 0,2198;
   longa (1,8115; 0,2659; −0,5321), δ̂ = −0,4270, 0,2659 + 0,2272 = 0,4931. */
(function(){
const X1 = [6.4,7.1,8.0,9.3,6.9,11.8,10.2,8.6,12.9,7.7], X2 = [4.3,4.2,3.6,2.8,3.9,1.8,2.9,4.2,1.6,3.5], Y = [1.2,1.6,2.2,2.6,1.5,5.3,2.7,2.1,3.5,1.6];
const N = 10, K = 2;
const mm = (A,B) => A.map(r => B[0].map((_,j) => r.reduce((s,a,k) => s + a*B[k][j], 0)));
const T = A => A[0].map((_,j) => A.map(r => r[j]));
function solve(A, b){ const n = A.length, M = A.map((r,i) => r.concat([b[i]]));
  for (let c=0;c<n;c++){ let p = c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c],M[p]] = [M[p],M[c]];
    for (let r=0;r<n;r++) if (r!==c){ const f = M[r][c]/M[c][c]; for (let j=c;j<=n;j++) M[r][j] -= f*M[c][j]; } }
  return M.map((r,i) => r[n]/r[i]); }
const inv2 = A => { const d = A[0][0]*A[1][1] - A[0][1]*A[1][0]; return [[A[1][1]/d, -A[0][1]/d],[-A[1][0]/d, A[0][0]/d]]; };
const X = X1.map(v => [1, v]);
const XtX = mm(T(X), X), Xty = [Y.reduce((s,v) => s+v, 0), Y.reduce((s,v,i) => s + v*X1[i], 0)];
const B = inv2(XtX), BH = solve(XtX, Xty);
const U = Y.map((v,i) => v - BH[0] - BH[1]*X1[i]);
const SSR = U.reduce((s,v) => s + v*v, 0), S2 = SSR/(N-K);
const H = X.map(r => r[0]*(B[0][0]*r[0] + B[0][1]*r[1]) + r[1]*(B[1][0]*r[0] + B[1][1]*r[1]));
const W = {HC0:H.map(() => 1), HC1:H.map(() => N/(N-K)), HC2:H.map(h => 1/(1-h)), HC3:H.map(h => 1/((1-h)*(1-h)))};
const meat = w => [[0,1],[0,1]].map((_,i) => [0,1].map(j => X.reduce((s,r,t) => s + w[t]*U[t]*U[t]*r[i]*r[j], 0)));
const sand = M => mm(mm(B, M), B);
const M0 = meat(W.HC0), V0 = sand(M0);
const SE = {cl:Math.sqrt(S2*B[1][1])}; ['HC0','HC1','HC2','HC3'].forEach(k => { SE[k] = Math.sqrt(sand(meat(W[k]))[1][1]); });
const KEYS = ['cl','HC0','HC1','HC2','HC3'], SEV = KEYS.map(k => SE[k]), TV = SEV.map(s => BH[1]/s);
const TC = 2.306;   // t de Student, 8 graus de liberdade, 97,5%
const CI = SEV.map(s => [BH[1]-TC*s, BH[1]+TC*s]);
const R2 = 1 - SSR/Y.reduce((s,v) => s + Math.pow(v - Y.reduce((a,b) => a+b, 0)/N, 2), 0);
const IMX = H.indexOf(Math.max(...H)), IMU = U.map(Math.abs).indexOf(Math.max(...U.map(Math.abs)));
/* longa e variável omitida */
const X3 = X1.map((v,i) => [1, v, X2[i]]), X3t = T(X3);
const B3 = solve(mm(X3t, X3), X3t.map(r => r.reduce((s,v,i) => s + v*Y[i], 0)));
const DL1 = (() => { const m2 = X2.reduce((s,v) => s+v, 0)/N, m1 = X1.reduce((s,v) => s+v, 0)/N;
  const sxy = X1.reduce((s,v,i) => s + (v-m1)*(X2[i]-m2), 0), sxx = X1.reduce((s,v) => s + (v-m1)*(v-m1), 0); const d = sxy/sxx; return {d, a:m2 - d*m1}; })();
const BIAS = B3[2]*DL1.d, SSR3 = Y.reduce((s,v,i) => s + Math.pow(v - B3[0] - B3[1]*X1[i] - B3[2]*X2[i], 2), 0);
/* Frisch–Waugh: resíduos de x1 e y em (1, x2) */
const FWL = (() => { const res = v => { const m2 = X2.reduce((s,a) => s+a, 0)/N, mv = v.reduce((s,a) => s+a, 0)/N;
    const sxx = X2.reduce((s,a) => s + (a-m2)*(a-m2), 0), sxv = X2.reduce((s,a,i) => s + (a-m2)*(v[i]-mv), 0), g = sxv/sxx; return v.map((a,i) => a - mv - g*(X2[i]-m2)); };
  const xt = res(X1), yt = res(Y); return xt.reduce((s,a,i) => s + a*yt[i], 0)/xt.reduce((s,a) => s + a*a, 0); })();

const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');

DL.model({
  id:'eco1', name:'Econometria I', full:'MQO com covariância sanduíche (HC0–HC3)', year:1980,
  authors:'Halbert White', venue:'Econometrica',
  fam:'m5', tipo:'sup', apps:['tab'],
  summary:'O MQO acerta a inclinação mesmo com variância desigual, mas o erro-padrão clássico engana: numa PD satélite de 10 trimestres, o HC3 mais que dobra o erro-padrão, de '+f(SE.cl,3)+' para '+f(SE.HC3,3)+'.',
  diaTitle:'MQO, equações normais, covariância sanduíche, alavancagem HC0–HC3, erros-padrão e variável omitida',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n, col) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:col||'#7d8b9b', w:1.2});
    const cell = (x, y, w, h, c, o) => `<g class="bx ${c}" ${D.dat(o)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></g>`;
    /* matriz de células retangulares com números */
    const mat = (x, y, cw, ch, M, fm, o) => { let r = ''; M.forEach((row,i) => (Array.isArray(row) ? row : [row]).forEach((v,j) => {
        r += cell(x + j*(cw+2), y + i*(ch+2), cw, ch, o.c || 'soft', {s:o.s, n:o.n, hot:o.hot});
        r += D.txt(x + j*(cw+2) + cw/2, y + i*(ch+2) + ch/2 + 4, fm(v,i,j), {c:'tmb', s:o.s, n:o.n, size:o.size || 11, hot:o.hot}); })); return r; };
    /* P1 */
    const AX = v => 52 + (v-5)*27.1, AY = v => 216 - 26*v;
    /* P4 */
    const hbw = (246 - 9*3)/10, hX = i => 44 + i*(hbw+3) + hbw/2;
    /* P5 */
    const sbw = (240 - 4*3)/5, sX = i => 360 + i*(sbw+3) + sbw/2;
    const smax = .25;
    /* P6 */
    const SC = 330, bx0 = 668;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'PD SATÉLITE · 10 TRIMESTRES',s:0,n:0,hot:[0]})}
    ${vline(52,56,216,0)}${hline(48,298,216,0)}
    ${[0,2,4,6].map(v => D.txt(46,AY(v)+4,String(v),{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[6,8,10,12,14].map(v => D.txt(AX(v),230,String(v),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(66,58,'default y (%)',{c:'t2',a:'start',s:0,n:0,size:10.5})}${D.txt(296,243,'desemprego x (%)',{c:'t2',a:'end',s:0,n:0,size:10.5})}
    ${X1.map((x,i) => D.curve(`M${AX(x).toFixed(1)} ${AY(Y[i]).toFixed(1)} L${AX(x).toFixed(1)} ${AY(BH[0]+BH[1]*x).toFixed(1)}`,{s:0,n:0,w:1.5,col:'#9aa7b5'})).join('')}
    ${D.curve(`M${AX(5.5).toFixed(1)} ${AY(BH[0]+BH[1]*5.5).toFixed(1)} L${AX(13.5).toFixed(1)} ${AY(BH[0]+BH[1]*13.5).toFixed(1)}`,{s:0,n:0,w:2.6})}
    ${X1.map((x,i) => `<g class="bx dark" ${D.dat({s:0,n:0,hot:[0]})}><circle cx="${AX(x).toFixed(1)}" cy="${AY(Y[i]).toFixed(1)}" r="3.8"/></g>`).join('')}
    ${D.txt(AX(X1[IMU])-8,AY(Y[IMU])+4,'û = '+f(U[IMU],2),{c:'tmb',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(AX(X1[IMX])-8,AY(Y[IMX])+16,'û = '+f(U[IMX],2),{c:'tmb',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(165,257,'ŷ = '+f(BH[0],2)+' + '+f(BH[1],3)+'·x · R² = '+f(R2,2),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,271,'os resíduos crescem com x: variância desigual',{c:'t2',s:0,n:0,hot:[0]})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'EQUAÇÕES NORMAIS · X′û = 0',s:1,n:1,hot:[1]})}
    ${mat(350,52,44,22,XtX,v => f(v,v>=100?2:(v===N?0:1)),{s:1,n:1})}
    ${mat(470,52,44,22,[[Xty[0]],[Xty[1]]],v => f(v,2),{s:1,n:1})}
    ${D.txt(395,118,'X′X',{c:'tm',s:1,n:1,size:11})}${D.txt(492,118,'X′y',{c:'tm',s:1,n:1,size:11})}
    ${D.txt(570,72,'somas dos',{c:'t2',s:1,n:1})}${D.txt(570,88,'10 trimestres',{c:'t2',s:1,n:1})}
    ${mat(350,142,44,22,B,v => f(v,3),{s:1,n:1,c:'gold',hot:[1]})}
    ${D.op({x:455,y:166,r:9,t:'×',s:1,n:1})}
    ${mat(470,142,44,22,[[Xty[0]],[Xty[1]]],v => f(v,2),{s:1,n:1})}
    ${D.op({x:532,y:166,r:9,t:'=',s:1,n:1})}
    ${mat(548,142,58,22,[[BH[0]],[BH[1]]],v => f(v,4),{s:1,n:1,c:'gold',hot:[1]})}
    ${D.txt(395,198,'(X′X)⁻¹',{c:'tm',s:1,n:1,size:11})}${D.txt(492,198,'X′y',{c:'tm',s:1,n:1,size:11})}${D.txt(577,198,'β̂',{c:'tmb',s:1,n:1,size:11})}
    ${D.txt(480,224,'resíduos ortogonais às colunas de X',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,242,'Σûᵢ = 0 · Σxᵢûᵢ = 0 (a menos do arredondamento)',{c:'t2',s:1,n:1})}
    ${D.txt(480,260,'σ̂² = SQR/(n−k) = '+f(SSR,3)+'/'+(N-K)+' = '+f(S2,3),{c:'t2',s:1,n:1,hot:[1]})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'SANDUÍCHE · V̂ = B M̂ B  (HC0)',s:2,n:2,hot:[2]})}
    ${mat(660,52,40,22,B,v => f(v,3),{s:2,n:2,size:10,c:'gold'})}
    ${D.op({x:749,y:76,r:7,t:'×',s:2,n:2})}
    ${mat(756,52,40,22,M0,v => f(v,2),{s:2,n:2,size:10})}
    ${D.op({x:845,y:76,r:7,t:'×',s:2,n:2})}
    ${mat(852,52,40,22,B,v => f(v,3),{s:2,n:2,size:10,c:'gold'})}
    ${D.txt(701,118,'pão',{c:'tm',s:2,n:2,size:11})}${D.txt(797,118,'recheio Σ û²·xx′',{c:'tm',s:2,n:2,size:11})}${D.txt(893,118,'pão',{c:'tm',s:2,n:2,size:11})}
    ${D.op({x:680,y:160,r:9,t:'=',s:2,n:2})}
    ${mat(698,138,52,22,V0,v => f(v,4),{s:2,n:2,c:'dark',size:10.5})}
    ${D.txt(850,152,'V̂ (HC0), 2×2',{c:'tm',s:2,n:2,size:11})}
    ${D.txt(795,204,'EP clássico = √(σ̂²·B₂₂) = '+f(SE.cl,3),{c:'tm',s:2,n:2,size:11.5})}
    ${D.txt(795,224,'EP HC0 = √V̂₂₂ = '+f(SE.HC0,3),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,244,'razão HC0 ÷ clássico = '+f(SE.HC0/SE.cl,2)+'×',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(795,264,'recheio usa û² de cada observação',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'ALAVANCAGEM h_ii E PESOS HC',s:3,n:3,hot:[3]})}
    ${D.bars({x:44,y:345,w:246,h:100,vals:H,max:.5,gap:3,s:3,n:3,labels:H.map((_,i) => String(i+1)),lsize:10,cols:i => i === IMX || i === 5 ? 'var(--bc)' : '#b7c0cb'})}
    ${H.map((v,i) => v > .2 ? D.txt(hX(i),345+100-100*v/.5-4,f(v,2),{c:'tmb',s:3,n:3,size:10.5}) : '').join('')}
    ${D.curve(`M44 365 L290 365`,{s:3,n:3,col:'#7d8b9b',w:1.2,c:'dash'})}${D.txt(46,360,'limiar 2k/n',{c:'t2',a:'start',s:3,n:3,size:10})}
    ${D.txt(165,484,'hᵢᵢ = xᵢ′(X′X)⁻¹xᵢ · Σhᵢᵢ = '+f(H.reduce((s,v) => s+v, 0),2)+' = k',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,503,'obs. '+(IMX+1)+': h = '+f(H[IMX],3)+', û = '+f(U[IMX],2),{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(165,521,'ω HC0…HC3: 1,00 · '+f(W.HC1[0],2)+' · '+f(W.HC2[IMX],2)+' · '+f(W.HC3[IMX],2),{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,539,'HC3 pesa o ponto de maior alavancagem '+f(W.HC3[IMX],1)+'×',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'ERRO-PADRÃO DA INCLINAÇÃO',s:4,n:4,hot:[4]})}
    ${hline(354,606,445,4)}
    ${D.bars({x:360,y:345,w:240,h:100,vals:SEV,max:smax,gap:3,s:4,n:4,labels:['clássico','HC0','HC1','HC2','HC3'],lsize:10,cols:i => i === 0 ? '#b7c0cb' : 'var(--bc)'})}
    ${SEV.map((v,i) => D.txt(sX(i),345+100-100*v/smax-4,f(v,3),{c:'tmb',s:4,n:4,size:10.5})).join('')}
    ${TV.map((v,i) => D.txt(sX(i),478,f(v,2),{c:'tm',s:4,n:4,size:10.5})).join('')}
    ${D.txt(345,478,'t',{c:'t2',a:'end',s:4,n:4,size:10.5})}${D.txt(480,494,'t = β̂₁/EP, crítico t₈ = 2,306',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,516,'clássico: IC 95% ['+f(CI[0][0],2)+'; '+f(CI[0][1],2)+']',{c:'tm',s:4,n:4,size:11.5})}
    ${D.txt(480,534,'HC3: IC 95% ['+f(CI[4][0],2)+'; '+f(CI[4][1],2)+'] inclui 0',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'VARIÁVEL OMITIDA · FWL',s:5,n:5,hot:[5]})}
        ${cell(bx0,346,Math.round(SC*B3[1]),24,'soft',{s:5,n:5,hot:[5]})}${cell(bx0+Math.round(SC*B3[1]),346,Math.round(SC*BIAS),24,'gold',{s:5,n:5,hot:[5]})}
    ${D.txt(bx0+Math.round(SC*B3[1])/2,362,f(B3[1],3),{c:'tmb',s:5,n:5,size:11})}${D.txt(bx0+Math.round(SC*B3[1])+Math.round(SC*BIAS)/2,362,f(BIAS,3),{c:'tmb',s:5,n:5,size:11})}
    ${D.brace({x1:bx0,x2:bx0+Math.round(SC*(B3[1]+BIAS)),y:378,label:'curta β̃₁ = '+f(BH[1],3),s:5,n:5,hot:[5]})}
    ${D.txt(bx0+Math.round(SC*B3[1])/2,338,'longa β̂₁',{c:'tm',s:5,n:5,size:10.5})}${D.txt(bx0+Math.round(SC*B3[1])+Math.round(SC*BIAS)/2+14,338,'viés β̂₂δ̂',{c:'tm',s:5,n:5,size:10.5})}
    ${D.txt(795,434,'aux.: x₂ = '+f(DL1.a,2)+' − '+f(Math.abs(DL1.d),3)+'·x₁ · δ̂ = '+f(DL1.d,3),{c:'tm',s:5,n:5,size:11.5})}
    ${D.txt(795,452,'longa: ŷ = '+f(B3[0],2)+' + '+f(B3[1],3)+'·x₁ − '+f(Math.abs(B3[2]),3)+'·x₂',{c:'tm',s:5,n:5,size:11.5})}
    ${D.txt(795,472,'viés = ('+f(B3[2],3)+')('+f(DL1.d,3)+') = '+f(BIAS,3),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,492,'FWL: ỹ sobre x̃₁ (sem x₂) = '+f(FWL,3),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,512,'SQR: '+f(SSR,3)+' (curta) → '+f(SSR3,3)+' (longa)',{c:'t2',s:5,n:5})}
    ${D.txt(795,530,'x₂ = renda real (% a/a), omitida da curta',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Projeção linear', d:'$y=X\\beta+u$', cap:`O MQO ajusta a melhor reta linear da PD sobre o desemprego: ŷ = ${f(BH[0],2)} + ${f(BH[1],3)}·x, com R² de ${f(R2,2)}. Os resíduos (traços) crescem com x: a variância do erro não é constante.`,
      ex:'\\hat y='+tx(BH[0],2)+'+'+tx(BH[1],3)+'\\,x;\\ \\ R^2='+tx(R2,2)},
    {t:'Equações normais', d:'$\\hat\\beta=(X^\\top X)^{-1}X^\\top y$', cap:`Impor X′û = 0 dá β̂ = (X′X)⁻¹X′y: com X′X e X′y somando os dez trimestres, sai (${f(BH[0],3)}; ${f(BH[1],4)}). Os resíduos ficam ortogonais às colunas de X e σ̂² = ${f(SSR,3)}/8 = ${f(S2,3)}.`,
      ex:'\\hat\\sigma^2=\\tfrac{'+tx(SSR,3)+'}{10-2}='+tx(S2,3)},
    {t:'Sanduíche', d:'$\\hat V=B\\hat M B$', cap:`Sem homocedasticidade, a covariância correta é o sanduíche: pão B = (X′X)⁻¹ dos dois lados e recheio M̂ = Σ û²·xx′. O erro-padrão da inclinação vai de ${f(SE.cl,3)} (clássico) a ${f(SE.HC0,3)} (HC0).`,
      ex:'\\widehat{\\mathrm{se}}_{HC0}=\\sqrt{\\hat V_{22}}='+tx(SE.HC0,3)},
    {t:'Alavancagem e HC', d:'$\\omega_i$ por observação', cap:`A alavancagem hᵢᵢ mede quanto cada trimestre puxa a reta; soma k = 2. O trimestre ${IMX+1} tem h = ${f(H[IMX],3)} e seu resíduo é subestimado: HC2 e HC3 o pesam por ${f(W.HC2[IMX],2)} e ${f(W.HC3[IMX],2)}.`,
      ex:'\\omega_{'+(IMX+1)+'}^{HC3}=(1-'+tx(H[IMX],3)+')^{-2}='+tx(W.HC3[IMX],2)},
    {t:'Erros-padrão', d:'$t=\\hat\\beta_1/\\mathrm{se}$', cap:`Os erros-padrão sobem de ${f(SE.cl,3)} (clássico) para ${f(SE.HC3,3)} (HC3), e a estatística t cai de ${f(TV[0],2)} para ${f(TV[4],2)}. O IC 95% do HC3, [${f(CI[4][0],2)}; ${f(CI[4][1],2)}], quase inclui zero.`,
      ex:'t_{HC3}=\\tfrac{'+tx(BH[1],3)+'}{'+tx(SE.HC3,3)+'}='+tx(TV[4],2)},
    {t:'Variável omitida', d:'$\\tilde\\beta_1=\\hat\\beta_1+\\hat\\beta_2\\hat\\delta$', cap:`Omitir a renda x₂ infla a inclinação: curta ${f(BH[1],3)} = longa ${f(B3[1],3)} + viés ${f(BIAS,3)}, pois x₂ cai com o desemprego (δ̂ = ${f(DL1.d,3)}). Frisch–Waugh confirma ${f(FWL,3)} ao retirar x₂ de y e de x₁.`,
      ex:tx(B3[1],3)+'+('+tx(B3[2],3)+')('+tx(DL1.d,3)+')='+tx(BH[1],3), ms:5400}
  ],
  fm:[
    {n:0, tex:'y_i=\\beta_0+\\beta_1x_i+u_i,\\quad \\mathbb{E}[x_iu_i]=0', lbl:'projeção linear: o MQO estima a melhor reta'},
    {n:1, tex:'\\hat\\beta=(X^\\top X)^{-1}X^\\top y', lbl:'equações normais'},
    {n:2, tex:'\\hat V=B\\,\\hat M\\,B,\\quad B=(X^\\top X)^{-1}', lbl:'covariância sanduíche: pão B, recheio M'},
    {n:2, tex:'\\hat M=\\sum_i\\omega_i\\,\\hat u_i^2\\,x_ix_i^\\top', lbl:'recheio ponderado pelo resíduo ao quadrado'},
    {n:3, tex:'h_{ii}=x_i^\\top(X^\\top X)^{-1}x_i,\\ \\ \\textstyle\\sum_ih_{ii}=k', lbl:'alavancagem de cada observação'},
    {n:3, tex:'\\omega_i^{HC3}=(1-h_{ii})^{-2}', lbl:'peso HC3 (HC2: expoente −1; HC1: n/(n−k))'},
    {n:4, tex:'t=\\hat\\beta_1/\\widehat{\\mathrm{se}},\\quad \\widehat{\\mathrm{se}}=\\sqrt{\\hat V_{22}}', lbl:'estatística t robusta'},
    {n:5, tex:'\\tilde\\beta_1=\\hat\\beta_1+\\hat\\beta_2\\,\\hat\\delta_1', lbl:'viés de variável omitida (identidade exata)'}
  ],
  charts:[
    {name:'Erro-padrão da inclinação', prov:'calc', note:'Cálculo exato com os 10 trimestres do diagrama: o erro-padrão clássico (σ̂²B₂₂) e os quatro estimadores HC0 a HC3. A estimativa pontual não muda (0,493); muda a incerteza, e o t cai de 5,08 para 2,24.',
      fn: api => DL.C.bars({cats:['EP clássico','HC0','HC1','HC2','HC3'], series:[{name:'EP(β̂₁)', vals:SEV, colf:i => i === 0 ? '#9aa7b5' : DL.SER[0]}], dec:3, unit:'', xl:'erro-padrão de β̂₁', catHead:'Estimador', max:.26,
        tipx:i => 't = '+api.nf(TV[i],2)+' · IC 95% ['+api.nf(CI[i][0],2)+'; '+api.nf(CI[i][1],2)+']'})(api)},
    {name:'Resíduos × desemprego', prov:'calc', note:'Resíduos do MQO dos dez trimestres contra o desemprego. A dispersão abre para a direita: é a heterocedasticidade que o erro-padrão clássico ignora.',
      fn: api => DL.C.scatter({groups:[{name:'Trimestre', pts:X1.map((x,i) => [x, U[i], String(i+1)])}], xmin:5, xmax:14, ymin:-1.2, ymax:1.8, xl:'desemprego x (%)', yl:'resíduo û (p.p.)', labels:false})(api)}
  ],
  cards:{
    oque:'O MQO estima a projeção linear da PD sobre os regressores; a covariância sanduíche de White dá erros-padrão válidos mesmo quando a variância do erro depende de x.',
    intuicao:'Pontos de alta alavancagem e resíduos grandes carregam a incerteza: o recheio do sanduíche pesa cada resíduo ao quadrado, e o erro-padrão clássico finge que todos valem igual.',
    quando:'Modelos satélite de PD e LGD, betas de mercado, qualquer regressão de risco com variância desigual; use HAC em séries e erros agrupados em painéis.',
    limite:'Corrige só a inferência, não o viés: variável omitida e erro de medida continuam. Com poucas observações, HC0 subestima; prefira HC3 e reporte alternativas.',
    custo:'X′X e X′y são somas: em Spark, duas passadas sobre os dados (uma para β̂ e outra para o recheio), sem coletar a base no driver.'
  },
  refs:[
    {k:'paper', t:'White, H. (1980). A Heteroskedasticity-Consistent Covariance Matrix Estimator and a Direct Test for Heteroskedasticity. Econometrica, 48(4), 817–838.', u:'https://doi.org/10.2307/1912934'},
    {k:'paper', t:'MacKinnon, J. G.; White, H. (1985). Some Heteroskedasticity-Consistent Covariance Matrix Estimators with Improved Finite Sample Properties. Journal of Econometrics, 29(3), 305–325.', u:'https://doi.org/10.1016/0304-4076(85)90158-7'},
    {k:'paper', t:'Frisch, R.; Waugh, F. V. (1933). Partial Time Regressions as Compared with Individual Trends. Econometrica, 1(4), 387–401.', u:'https://doi.org/10.2307/1907330'},
    {k:'paper', t:'Long, J. S.; Ervin, L. H. (2000). Using Heteroscedasticity Consistent Standard Errors in the Linear Regression Model. The American Statistician, 54(3), 217–224.', u:'https://doi.org/10.1080/00031305.2000.10474549'}
  ],
  books:[]
});
})();
