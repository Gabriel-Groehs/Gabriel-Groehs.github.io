/* Modelos Lineares Generalizados (guia, cap. 18) — IRLS (Fisher scoring) na regressão logística de PD e escalonamento do scorecard.
   Dados agrupados em 6 faixas de comprometimento de renda (x = ponto médio em 10 p.p.): n = 3.000; 3.600; 3.200; 2.400; 1.600; 1.000,
   defaults = 36; 76; 115; 149; 160; 170 (N = 14.800, 706 defaults). Partida: β = (logit 4,77%; 0). Tudo sai das contas abaixo;
   conferido em Python (numpy): β̂ = (−4,5588; 0,50867), deviance 487,75 → 112,00 → 4,45 → 2,73, χ² de Pearson 2,72, escore 611,3 na faixa 1. */
(function(){
const XV = [.5,1.5,2.5,3.5,4.5,6], NN = [3000,3600,3200,2400,1600,1000], DD = [36,76,115,149,160,170];
const LAB = ['< 10%','10–20%','20–30%','30–40%','40–50%','> 50%'], K = 6;
const NT = NN.reduce((a,b) => a+b, 0), DT = DD.reduce((a,b) => a+b, 0), PH = DD.map((d,j) => d/NN[j]);
const expit = t => 1/(1+Math.exp(-t));
const dev = mu => 2*DD.reduce((s,d,j) => s + (d > 0 ? d*Math.log(d/(NN[j]*mu[j])) : 0) + (NN[j]-d)*Math.log((NN[j]-d)/(NN[j]*(1-mu[j]))), 0);
function irls(iters){
  let b = [Math.log(DT/(NT-DT)), 0]; const H = [];
  for (let k=0;k<=iters;k++){
    const eta = XV.map(x => b[0] + b[1]*x), mu = eta.map(expit), W = mu.map((m,j) => NN[j]*m*(1-m)), z = eta.map((e,j) => e + (PH[j]-mu[j])/(mu[j]*(1-mu[j])));
    const a11 = W.reduce((s,w) => s+w, 0), a12 = W.reduce((s,w,j) => s + w*XV[j], 0), a22 = W.reduce((s,w,j) => s + w*XV[j]*XV[j], 0);
    const r1 = W.reduce((s,w,j) => s + w*z[j], 0), r2 = W.reduce((s,w,j) => s + w*XV[j]*z[j], 0), det = a11*a22 - a12*a12;
    const bn = [(a22*r1 - a12*r2)/det, (a11*r2 - a12*r1)/det];
    H.push({b:b.slice(), eta, mu, W, z, A:[[a11,a12],[a12,a22]], r:[r1,r2], bn, D:dev(mu)});
    b = bn;
  }
  return H;
}
const H = irls(12), BH = H[12].b, MUF = H[12].mu, DS = H[12].D, H0 = H[0], H1 = H[0];
const GAP = H.map(h => Math.max(h.D - DS, 1e-9));
const NITER = H.findIndex((h,k) => k > 0 && Math.abs(h.D - H[k-1].D) < 1e-6) - 1;   // iteração em que a deviance estabiliza
const RP = DD.map((d,j) => (d - NN[j]*MUF[j])/Math.sqrt(NN[j]*MUF[j]*(1-MUF[j]))), CHI = RP.reduce((s,r) => s + r*r, 0);
const PDO = 20, S0 = 600, O0 = 50, FAC = PDO/Math.LN2, OFS = S0 - FAC*Math.log(O0);
const SCORE = MUF.map(m => OFS + FAC*Math.log((1-m)/m));
const MU0 = H0.mu[0];
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const kf = (v, d=1) => { const s = Math.abs(v).toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v<0?'−':'') + s.join(','); };
const ki = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pc = (v, d=1) => f(100*v, d) + '%';
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'glm', name:'Modelos Lineares (GLM)', full:'IRLS na logística de PD e escalonamento do scorecard', year:1972,
  authors:'John A. Nelder & Robert W. M. Wedderburn', venue:'Journal of the Royal Statistical Society, Series A',
  fam:'m5', tipo:'sup', apps:['tab'],
  summary:'O IRLS ajusta a logística de PD como uma sequência de regressões ponderadas: em quatro iterações a deviance cai de 487,8 para 2,7, e o PDO de 20 converte as PDs ajustadas em pontos de scorecard.',
  diaTitle:'família exponencial, dados agrupados, resposta de trabalho, mínimos quadrados ponderados, convergência e scorecard',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const hbar = (x, y, w, h, o) => `<rect class="grx" x="${x}" y="${y}" width="${Math.max(1,w).toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat(o)}/>`;
    /* P1: família */
    const TX = t => 56 + 20*(t+6), TY = v => 200 - 134*v;
    const ETA = H[12].eta, e0 = Math.min(...ETA), e1 = Math.max(...ETA);
    const th = Array.from({length:121}, (_,i) => -6 + i*.1);
    /* P5: convergência */
    const NB = 6, bw5 = 34, bx5 = k => 362 + k*41, lg = v => Math.max(0, Math.min(1, (Math.log10(v) + 8)/(Math.log10(GAP[0]) + 8)));
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'FAMÍLIA EXPONENCIAL · BERNOULLI',s:0,n:0,hot:[0]})}
    ${hline(52,300,200,0)}${D.curve('M56 66 L56 200',{s:0,n:0,col:'#7d8b9b',w:1.2})}
    <rect x="${TX(e0).toFixed(1)}" y="66" width="${(TX(e1)-TX(e0)).toFixed(1)}" height="134" fill="var(--bc)" fill-opacity=".13" ${D.dat({s:0,n:0,hot:[]})}/>
    ${D.txt((TX(e0)+TX(e1))/2,78,'η das 6 faixas',{c:'t2',s:0,n:0,size:10.5})}
    ${[0,.5,1].map(v => D.txt(50,TY(v)+4,f(v,1),{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[-6,-3,0,3,6].map(t => D.txt(TX(t),214,(t<0?'−':'')+Math.abs(t),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.curve(path(th.map(t => [TX(t), TY(expit(t))])),{s:0,n:0,col:DL.SER[0],w:2.6})}
    ${D.curve(path(th.map(t => [TX(t), TY(4*expit(t)*(1-expit(t)))])),{s:0,n:0,col:DL.SER[2],w:2.4})}
    ${D.txt(TX(3.4),TY(expit(3.4))-8,'μ',{c:'tmb',s:0,n:0,size:12.5})}${D.txt(TX(1.2),TY(4*expit(1.2)*(1-expit(1.2)))-6,'4V',{c:'tmb',s:0,n:0,size:12})}
    <g class="bx" ${D.dat({s:0,n:0})}><circle cx="${TX(H0.eta[0]).toFixed(1)}" cy="${TY(MU0).toFixed(1)}" r="4.5"/></g>
    ${D.txt(TX(H0.eta[0])+8,TY(MU0)-9,'partida '+pc(MU0),{c:'tmb',a:'start',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,236,'b(θ) = ln(1 + e'+sb('','θ')+') · μ = b′(θ)',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,254,'V(μ) = b″ = μ(1 − μ) · máx 0,25 em η = 0',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(165,270,'PD baixa: V minúscula, peso pequeno',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'DADOS · 6 FAIXAS DE COMPROMETIMENTO',s:1,n:1,hot:[1]})}
    ${D.txt(350,60,'faixa',{c:'tm',a:'start',s:1,n:1,size:10.5})}${D.txt(450,60,'n',{c:'tm',a:'end',s:1,n:1,size:10.5})}${D.txt(494,60,'defaults',{c:'tm',a:'end',s:1,n:1,size:10.5})}${D.txt(500,60,'% maus',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${LAB.map((l,j) => D.txt(350,82+j*24,l,{c:'tmb',a:'start',s:1,n:1,size:11.5}) + D.txt(450,82+j*24,ki(NN[j]),{c:'tm',a:'end',s:1,n:1,size:11}) + D.txt(494,82+j*24,String(DD[j]),{c:'tm',a:'end',s:1,n:1,size:11})
      + hbar(500,72+j*24,PH[j]*480,12,{s:1,n:1,hot:[1]}) + D.txt(504+PH[j]*480,82+j*24,pc(PH[j]),{c:'tmb',a:'start',s:1,n:1,size:10.5})).join('')}
    ${D.txt(480,232,'N = '+ki(NT)+' · '+DT+' defaults · p̂ = '+pc(DT/NT,2),{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,250,'ln(p/(1 − p)) = β'+sb('','0')+' + β'+sb('','1')+'·x'+sb('','j'),{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,268,'x = ponto médio da faixa, em 10 p.p.',{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'IRLS · ITERAÇÃO 0: W E z',s:2,n:2,hot:[2]})}
    ${D.txt(664,60,'faixa',{c:'tm',a:'start',s:2,n:2,size:10.5})}${D.txt(764,60,'W',{c:'tm',a:'end',s:2,n:2,size:10.5})}${D.txt(880,60,'z',{c:'tm',a:'end',s:2,n:2,size:10.5})}${D.txt(926,60,'η',{c:'tm',a:'end',s:2,n:2,size:10.5})}
    ${LAB.map((l,j) => D.txt(664,82+j*22,l,{c:'tmb',a:'start',s:2,n:2,size:11.5}) + D.txt(764,82+j*22,f(H0.W[j],1),{c:'tm',a:'end',s:2,n:2,size:11}) + hbar(772,73+j*22,H0.W[j]/170*70,11,{s:2,n:2,hot:[2]})
      + D.txt(880,82+j*22,f(H0.z[j],2),{c:'tmb',a:'end',s:2,n:2,size:11,hot:[2]}) + D.txt(926,82+j*22,f(H0.eta[j],2),{c:'tm',a:'end',s:2,n:2,size:11})).join('')}
    ${D.txt(795,224,'W = n·μ(1 − μ) · z = η + (p̂ − μ)/(μ(1 − μ))',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,244,'η = logit('+ki(DT)+'/'+ki(NT)+') = '+f(H0.eta[0],2)+' · μ = '+pc(MU0),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,262,'ΣW = '+f(H0.A[0][0],1)+' · peso maior onde há mais casos',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'MQ PONDERADOS · β⁽¹⁾',s:3,n:3,hot:[3]})}
    ${[[36,344,2,2,(i,j) => kf(H0.A[i][j],0),'XᵀWX'],[156,344,2,1,(i) => f(H0.bn[i],3),'β⁽¹⁾'],[230,344,2,1,(i) => kf(H0.r[i],0),'XᵀWz']].map(([gx,gy,R,C,fm,lb]) => D.grid({x:gx,y:gy,rows:R,cols:C,cell:46,gap:2,badge:false,vals:() => .3,s:3,n:3,label:lb,ly:16})
      + Array.from({length:R*C}, (_,q) => { const i = Math.floor(q/C), j = q%C; return D.txt(gx+j*48+23,gy+i*48+27,fm(i,j),{c:'tmb',s:3,n:3,size:11,hot:[3]}); }).join('')).join('')}
    ${D.op({x:142,y:391,r:9,t:'×',s:3,n:3})}${D.op({x:216,y:391,r:9,t:'=',s:3,n:3})}
    ${D.txt(165,484,'β⁽¹⁾ = (XᵀWX)⁻¹ XᵀWz',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(165,502,'(−2,99 ; 0) → ('+f(H0.bn[0],2)+' ; '+f(H0.bn[1],3)+')',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,520,'cada passo é uma regressão ponderada',{c:'t2',s:3,n:3})}
    ${D.txt(165,538,'ligação canônica: Fisher scoring = Newton',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CONVERGÊNCIA · DEVIANCE Dₖ',s:4,n:4,hot:[4]})}
    ${hline(352,606,450,4)}
    ${H.slice(0,NB).map((h,k) => `<rect class="gr" x="${bx5(k)}" y="${(450-100*lg(GAP[k])).toFixed(1)}" width="${bw5}" height="${Math.max(1,100*lg(GAP[k])).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:4,n:4,hot:[4]})}/>`
      + D.txt(bx5(k)+bw5/2,450-100*lg(GAP[k])-5,f(h.D,2),{c:'tmb',s:4,n:4,size:10,hot:[4]}) + D.txt(bx5(k)+bw5/2,464,String(k),{c:'tm',s:4,n:4,size:10.5})).join('')}
    ${D.txt(480,480,'iteração k · barra: log₁₀(Dₖ − D*)',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,500,'β₀: '+[0,1,2,3].map(k => f(H[k].b[0],2)).join(' → '),{c:'t2',s:4,n:4})}
    ${D.txt(480,517,'β₁: '+[0,1,2,3].map(k => f(H[k].b[1],2)).join(' → '),{c:'t2',s:4,n:4})}
    ${D.txt(480,538,'β̂ = ('+f(BH[0],3)+' ; '+f(BH[1],3)+') · D = '+f(DS,2),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'AJUSTE E SCORECARD · PDO 20',s:5,n:5,hot:[5]})}
    ${D.txt(664,334,'faixa',{c:'tm',a:'start',s:5,n:5,size:10.5})}${D.txt(756,334,'obs. × ajust.',{c:'tm',s:5,n:5,size:10.5})}${D.txt(858,334,'r',{c:'tm',a:'end',s:5,n:5,size:10.5})}${D.txt(926,334,'escore',{c:'tm',a:'end',s:5,n:5,size:10.5})}
    ${LAB.map((l,j) => D.txt(664,356+j*20,l,{c:'tmb',a:'start',s:5,n:5,size:11}) + hbar(712,348+j*20,PH[j]*480,5,{s:5,n:5,hot:[]}) + hbar(712,354+j*20,MUF[j]*480,5,{s:5,n:5,hot:[],op:.45})
      + D.txt(858,356+j*20,f(RP[j],2),{c:'tm',a:'end',s:5,n:5,size:11}) + D.txt(926,356+j*20,f(SCORE[j],0),{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11.5})).join('')}
    ${D.txt(795,486,'χ² de Pearson '+f(CHI,2)+' · deviance '+f(DS,2)+' (4 g.l.)',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,503,'OR por +10 p.p. = e'+sb('','β₁')+' = '+f(Math.exp(BH[1]),2),{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,520,'Factor = 20/ln 2 = '+f(FAC,2)+' · Offset = '+f(OFS,2),{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,537,'score = Offset + Factor·ln(bons/maus)',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Família exponencial', d:'$V(\\mu)=\\mu(1-\\mu)$', cap:'Na Bernoulli, a função cumulante é b(θ) = ln(1 + eᶿ): a média é b′(θ) = expit(θ) e a variância, b″(θ) = μ(1 − μ). Com PD baixa a variância é minúscula, e é ela que pondera o ajuste.',
      ex:'\\mu=\\operatorname{expit}('+tx(H0.eta[0],2)+')='+tx(100*MU0,1)+'\\%;\\ \\ V=\\mu(1-\\mu)='+tx(MU0*(1-MU0),3)},
    {t:'Dados agrupados', d:'$\\ln\\tfrac{p_j}{1-p_j}=\\beta_0+\\beta_1x_j$', cap:`Seis faixas de comprometimento de renda reúnem ${ki(NT)} tomadores e ${DT} defaults (${pc(DT/NT)}). A taxa de maus sobe de ${pc(PH[0])} na faixa de 5% de comprometimento para ${pc(PH[5])} na de 60%, e o modelo liga o logit à faixa.`,
      ex:'\\hat p_6=\\tfrac{'+DD[5]+'}{'+ki(NN[5]).replace('.','\\,')+'}='+tx(100*PH[5],1)+'\\%\\ \\text{(faixa de 60\\%)}'},
    {t:'Resposta de trabalho', d:'$z=\\eta+\\tfrac{\\hat p-\\mu}{\\mu(1-\\mu)}$', cap:`O IRLS parte de μ = ${pc(MU0)} em todas as faixas e lineariza a ligação: z corrige o preditor e o peso W = n·μ(1 − μ) é maior onde há mais casos (${f(H0.W[1],1)} na faixa 2, ${f(H0.W[5],1)} na de 60%).`,
      ex:'z_6='+tx(H0.eta[5],2)+'+\\tfrac{'+tx(PH[5],3)+'-'+tx(MU0,4)+'}{'+tx(MU0*(1-MU0),4)+'}='+tx(H0.z[5],2)},
    {t:'MQ ponderados', d:'$\\beta^{+}=(X^\\top WX)^{-1}X^\\top Wz$', cap:`Cada iteração resolve as equações normais ponderadas: XᵀWX é uma matriz 2×2 com ${kf(H0.A[0][0])}, ${kf(H0.A[0][1])} e ${kf(H0.A[1][1])}. A primeira solução já leva β de (${f(H0.b[0],2)}; 0) para (${f(H0.bn[0],2)}; ${f(H0.bn[1],3)}).`,
      ex:'\\beta^{(1)}=(X^\\top WX)^{-1}X^\\top Wz=('+tx(H0.bn[0],3)+';\\ '+tx(H0.bn[1],3)+')'},
    {t:'Convergência', d:'$D_k$: deviance', cap:`A deviance cai de ${f(H[0].D,2)} (modelo nulo) para ${f(H[1].D,2)}, ${f(H[2].D,2)} e ${f(H[3].D,2)}: em ${NITER} iterações o passo some e β̂ = (${f(BH[0],3)}; ${f(BH[1],3)}). A razão de chances por +10 p.p. de comprometimento é e^0,509 = ${f(Math.exp(BH[1]),2)}.`,
      ex:'D_k:\\ '+[0,1,2,3].map(k => tx(H[k].D,2)).join('\\to ')},
    {t:'Scorecard', d:'$\\text{Score}=O+F\\ln(\\text{odds})$', cap:`Com 600 pontos para odds de 50:1 e PDO de 20, Factor = ${f(FAC,2)} e Offset = ${f(OFS,2)}. As PDs ajustadas viram escores de ${f(SCORE[0],0)} (faixa de 5%) a ${f(SCORE[5],0)} (60%); o χ² de Pearson, ${f(CHI,2)} com 4 g.l., não indica falta de ajuste.`,
      ex:tx(OFS,2)+'+'+tx(FAC,2)+'\\ln\\tfrac{1-'+tx(MUF[0],4)+'}{'+tx(MUF[0],4)+'}='+tx(SCORE[0],1), ms:5400}
  ],
  fm:[
    {n:0, tex:'f(y;\\theta)=\\exp\\{y\\theta-b(\\theta)\\},\\quad \\mu=b^{\\prime}(\\theta),\\quad V(\\mu)=b^{\\prime\\prime}(\\theta)', lbl:'família exponencial: Bernoulli, b(θ) = ln(1 + e^θ)'},
    {n:1, tex:'\\ln\\frac{p_j}{1-p_j}=\\beta_0+\\beta_1x_j,\\qquad \\mathrm{OR}=e^{\\beta_1}', lbl:'logística em dados agrupados por faixa'},
    {n:2, tex:'W_j=\\frac{n_j}{V(\\mu_j)g^{\\prime}(\\mu_j)^2},\\quad z_j=\\eta_j+\\frac{\\hat p_j-\\mu_j}{\\mu_j(1-\\mu_j)}', lbl:'peso e resposta de trabalho (logit)'},
    {n:3, tex:'\\beta^{(m+1)}=(X^{\\top}WX)^{-1}X^{\\top}W\\,z^{(m)}', lbl:'IRLS: mínimos quadrados ponderados = Fisher scoring'},
    {n:4, tex:'D=2\\sum_j\\Big[d_j\\ln\\frac{d_j}{n_j\\hat\\mu_j}+(n_j-d_j)\\ln\\frac{n_j-d_j}{n_j(1-\\hat\\mu_j)}\\Big]', lbl:'deviance binomial: critério de convergência'},
    {n:5, tex:'\\text{Score}=\\text{Offset}+\\text{Factor}\\cdot\\ln\\frac{1-\\hat p}{\\hat p},\\quad \\text{Factor}=\\frac{\\text{PDO}}{\\ln2}', lbl:'escalonamento do scorecard por PDO'}
  ],
  charts:[
    {name:'PD observada × ajustada', prov:'calc', note:'Taxa de maus observada nas 6 faixas e a logística ajustada por IRLS, com os dados do diagrama (14.800 tomadores, 706 defaults). A curva acompanha as taxas observadas com deviance 2,73 e 4 graus de liberdade.',
      fn: api => { const xs = Array.from({length:56}, (_,i) => 5 + i);
        return DL.C.lines({xmin:0, xmax:65, ymin:0, ymax:20, xl:'comprometimento de renda (%)', yl:'taxa de maus (%)', xt:[0,10,20,30,40,50,60], yt:[0,5,10,15,20], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%', endLabels:false,
          series:[{name:'logística ajustada (IRLS)', pts:xs.map(x => [x, 100*expit(BH[0] + BH[1]*x/10)]), col:DL.SER[0], w:2.6},{name:'observado por faixa', pts:XV.map((x,j) => [x*10, 100*PH[j]]), col:DL.SER[4], dash:[4,4]}], dur:2400})(api); }},
    {name:'Deviance por iteração', prov:'calc', note:'Deviance da regressão logística a cada passo do IRLS, partindo da taxa média de 4,77% sem inclinação. Depois de 4 iterações o valor estabiliza em 2,73.',
      fn: api => DL.C.bars({cats:H.slice(0,6).map((_,k) => 'k = '+k), series:[{name:'deviance Dₖ', vals:H.slice(0,6).map(h => h.D)}], dec:2, unit:'', xl:'deviance', catHead:'Iteração'})(api)}
  ],
  cards:{
    oque:'Família de modelos de regressão para respostas binárias, de contagem ou positivas, estimada por IRLS: regressões ponderadas repetidas até a deviance estabilizar.',
    intuicao:'A cada passo, o IRLS troca o problema não linear por uma regressão linear ponderada: observações com PD próxima de 50% pesam mais, e a deviance mostra quando parar.',
    quando:'Scorecards e modelos de PD (logit), frequência de eventos (Poisson), severidade (Gama) e LGD fracionária; em Spark, a mesma lógica roda distribuída.',
    limite:'Com separação completa o estimador não existe e o IRLS diverge; a deviance de dados binários individuais não serve como teste de ajuste.',
    custo:'Cada iteração custa O(n·p² + p³): X′WX e uma solução p×p. Em geral 4 a 8 iterações; aqui, 6 faixas e 2 parâmetros bastam para ver o mecanismo.'
  },
  refs:[
    {k:'paper', t:'Nelder, J. A.; Wedderburn, R. W. M. (1972). Generalized Linear Models. Journal of the Royal Statistical Society, Series A, 135(3), 370–384.', u:'https://doi.org/10.2307/2344614'},
    {k:'paper', t:'Albert, A.; Anderson, J. A. (1984). On the Existence of Maximum Likelihood Estimates in Logistic Regression Models. Biometrika, 71(1), 1–10.', u:'https://doi.org/10.1093/biomet/71.1.1'},
    {k:'read', t:'McCullagh, P.; Nelder, J. A. (1989). Generalized Linear Models. 2. ed. Chapman & Hall.'}
  ],
  books:[]
});
})();
