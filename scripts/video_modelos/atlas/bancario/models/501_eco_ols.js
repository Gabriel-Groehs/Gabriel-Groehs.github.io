/* OLS (mínimos quadrados ordinários) — Legendre (1805), Gauss (1809). Modelo satélite de inadimplência.
   Números do diagrama: 8 trimestres ilustrativos, β̂ calculado exatamente (numpy) e conferido. */
(function(){
const nf = (v,d)=> (v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',',');
/* matriz numérica com colchetes: células coloridas pela cor do passo e valores legíveis (≥ 10 px) */
const MX = (D,x,y,V,o) => {
  const cw = o.cw||44, ch = o.ch||20, W = V[0].length*cw, H = V.length*ch, fs = o.fs||10.5;
  let r = '';
  V.forEach((row,i)=>row.forEach((v,j)=>{
    const op = o.op ? o.op(v,i,j) : .16;
    r += `<rect class="gc" x="${x+j*cw+1}" y="${y+i*ch+1}" width="${cw-2}" height="${ch-2}" rx="2.5" fill="var(--bc)" fill-opacity="${op.toFixed(2)}"/>`;
    const t = typeof v==='string' ? v : (o.fmt ? o.fmt(v,i,j) : nf(v, o.d!=null?o.d:2));
    r += `<text class="tm" x="${x+j*cw+cw/2}" y="${(y+i*ch+ch/2+3.8).toFixed(1)}" text-anchor="middle" style="font-size:${fs}px">${t}</text>`;
  }));
  r += `<path class="brc" d="M${x-3} ${y-2} h-4 v${H+4} h4 M${x+W+3} ${y-2} h4 v${H+4} h-4"/>`;
  return `<g class="grd lbl" ${D.dat(o)}>${r}</g>`;
};
const PT = (D,pts,o,r=3.8) => `<g ${D.dat(o)}>${pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="var(--bc)" fill-opacity=".92"/>`).join('')}</g>`;
const LN = (D,d,o) => `<g class="lbl" ${D.dat(o,[])}><path class="brc" d="${d}"${o.dash?' stroke-dasharray="3 3"':''}/></g>`;

/* dados ilustrativos: desemprego (%), Selic (%), inadimplência PF (%) */
const U = [6.8,8.0,9.6,11.3,12.6,12.2,11.6,9.3], S = [11.0,12.75,14.25,14.25,13.0,7.5,6.5,9.25], Y = [2.8,2.8,3.5,3.8,4.0,3.6,3.3,3.1];
const YH = [2.665,3.020,3.442,3.791,3.981,3.558,3.373,3.070];
const nrm = (a,v)=>(v-Math.min(...a))/(Math.max(...a)-Math.min(...a));

DL.model({
  id:'ols', name:'OLS', full:'Mínimos quadrados ordinários (ordinary least squares)', year:1805,
  authors:'Adrien-Marie Legendre & Carl Friedrich Gauss', venue:'Nouvelles méthodes… (1805) · Theoria motus (1809)',
  fam:'eco', tipo:'sup', apps:['tab','ts'],
  summary:'A regressão linear que sustenta modelos satélite de estresse: escolhe os coeficientes que minimizam a soma dos quadrados dos resíduos, o que equivale a projetar y ortogonalmente no espaço das variáveis.',
  diaTitle:'dados, equações normais, projeção ortogonal e cenário de estresse',
  vb:'0 0 960 540',
  legend:['op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* região 1: dados */
    const Xv = U.map((u,i)=>['1', u, S[i]]);
    const fmtX = (v,i,j)=> typeof v==='string' ? v : (Number.isInteger(v*10) ? nf(v,1) : nf(v,2));
    /* região 2: dispersão no tempo com quadrados dos resíduos */
    const tx = t => 56 + (t-1)*230/7, ty = v => 500 - (v-2.6)*100;
    const sq = Y.map((y,i)=>{ const e = y-YH[i], s = Math.abs(e)*100, x = tx(i+1), top = Math.min(ty(y), ty(YH[i])); return `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="var(--bc)" fill-opacity=".3" stroke="var(--bc)" stroke-width="1"/>`; }).join('');
    const fitPath = 'M' + YH.map((v,i)=>`${tx(i+1).toFixed(1)} ${ty(v).toFixed(1)}`).join(' L');
    return `
    ${D.plate({x:14,y:24,w:296,h:266,label:'DADOS · 8 TRIMESTRES',s:0,n:0})}
    ${D.txt(296,41,'y = Xβ + ε',{c:'tx',a:'end',s:0,n:0,hot:[0],size:15})}
    ${D.txt(63,64,'1',{c:'tx',s:0,n:0,size:15})}${D.txt(109,64,'u',{c:'tx',s:0,n:0,size:15})}${D.txt(155,64,'s',{c:'tx',s:0,n:0,size:15})}${D.txt(241,64,'y',{c:'tx',s:0,n:0,size:15})}
    ${MX(D,40,72,Xv,{cw:46,ch:21,s:0,n:0,fmt:fmtX,op:(v,i,j)=>j===0?.12:.1+.5*nrm(j===1?U:S,v)})}
    ${MX(D,214,72,Y.map(v=>[v]),{cw:54,ch:21,s:0,n:0,fmt:v=>nf(v,1),op:v=>.1+.55*nrm(Y,v)})}
    ${D.txt(109,262,'X  (n×k = 8×3)',{c:'tm',s:0,n:0,hot:[0]})}${D.txt(241,262,'y  (8×1)',{c:'tm',s:0,n:0,hot:[0]})}
    ${D.txt(162,281,'u desemprego · s Selic · y inadimplência (%)',{c:'t2',s:0,n:0,size:11})}

    ${D.plate({x:14,y:310,w:296,h:216,label:'MÍNIMOS QUADRADOS',s:1,n:1})}
    ${D.edge([[44,508],[300,508]],{s:1,n:1,hot:[],flow:false})}
    ${D.edge([[44,508],[44,336]],{s:1,n:1,hot:[],flow:false})}
    ${D.txt(40,464,'3,0',{c:'tm',a:'end',s:1,n:1,size:10})}${D.txt(40,364,'4,0',{c:'tm',a:'end',s:1,n:1,size:10})}
    ${D.txt(176,522,'trimestre t = 1 … 8',{c:'t2',s:1,n:1,size:10.5})}
    <g ${D.dat({s:1,n:1})}>${sq}</g>
    ${D.curve(fitPath,{s:1,n:1,w:2})}
    ${PT(D,Y.map((y,i)=>[tx(i+1),ty(y)]),{s:1,n:1})}
    ${D.txt(240,382,'ŷ = Xβ̂',{c:'tx',a:'start',s:1,n:1,hot:[1],size:15})}
    ${D.txt(58,350,'Σ e² = 0,078 (mínimo)',{c:'tmb',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(118,486,'e²',{c:'tx',a:'start',s:1,n:1,size:13})}

    ${D.plate({x:330,y:24,w:300,h:266,label:'EQUAÇÕES NORMAIS',s:2,n:2})}
    ${D.edge([[278,150],[340,150],[340,128]],{s:2,n:2,flow:false})}
    ${D.txt(397,80,'Xᵀ',{c:'tx',s:2,n:2,size:15})}
    ${D.grid({x:346,y:88,rows:3,cols:8,cell:12,gap:1,s:2,n:2,vals:(i,j)=>i===0?.25:.15+.6*nrm(i===1?U:S,(i===1?U:S)[j])})}
    ${D.op({x:468,y:107,r:11,t:'×',s:2,n:2})}
    ${D.txt(507,50,'X',{c:'tx',s:2,n:2,size:15})}
    ${D.grid({x:488,y:56,rows:8,cols:3,cell:12,gap:1,s:2,n:2,vals:(i,j)=>j===0?.25:.15+.6*nrm(j===1?U:S,(j===1?U:S)[i])})}
    ${D.edge([[548,118],[548,170],[415,170],[415,186]],{s:2,n:2,flow:false})}
    ${D.txt(556,150,'Σ'+sb('x','ij')+sb('x','il'),{c:'tx',a:'start',s:2,n:2,hot:[2],size:14})}
    ${MX(D,346,192,[[8,81.4,88.5],[81.4,858.7,891.4],[88.5,891.4,1042.8]],{cw:46,ch:21,s:2,n:2,fmt:v=>Number.isInteger(v)?String(v):nf(v,1),op:(v,i,j)=>i===j?.34:.14})}
    ${D.txt(496,227,'·',{c:'t1',s:2,n:2,size:18})}
    ${MX(D,506,192,[['?'],['?'],['?']],{cw:30,ch:21,s:2,n:2,op:()=>.06})}
    ${D.txt(552,227,'=',{c:'t1',s:2,n:2,size:16})}
    ${MX(D,566,192,[[26.9],[279.41],[299.65]],{cw:54,ch:21,s:2,n:2,fmt:v=>nf(v,2),op:()=>.2})}
    ${D.txt(415,274,'XᵀX (k×k, simétrica)',{c:'tm',s:2,n:2,hot:[2]})}${D.txt(521,274,'β̂',{c:'tx',s:2,n:2,size:14})}${D.txt(593,274,'Xᵀy',{c:'tm',s:2,n:2,hot:[2]})}

    ${D.plate({x:650,y:24,w:296,h:266,label:'SOLUÇÃO',s:3,n:3})}
    ${D.edge([[624,224],[640,224],[640,104],[657,104]],{s:3,n:3,flow:false})}
    ${D.txt(747,60,'(XᵀX)⁻¹',{c:'tx',s:3,n:3,size:15})}
    ${MX(D,666,72,[[6.785,-0.403,-0.2314],[-0.403,0.03426,0.00491],[-0.2314,0.00491,0.0164]],{cw:54,ch:21,s:3,n:3,fmt:v=>Math.abs(v)>=.1?nf(v,3):nf(v,4),op:(v,i,j)=>i===j?.34:.12})}
    ${D.op({x:846,y:104,r:11,t:'×',s:3,n:3})}
    ${D.txt(893,60,'Xᵀy',{c:'tx',s:3,n:3,size:15})}
    ${MX(D,866,72,[[26.9],[279.41],[299.65]],{cw:56,ch:21,s:3,n:3,fmt:v=>nf(v,2),op:()=>.2})}
    ${D.edge([[846,117],[846,160],[722,160],[722,176]],{s:3,n:3,flow:false})}
    ${MX(D,690,182,[[0.586],[0.206],[0.062]],{cw:64,ch:24,fs:12,s:3,n:3,fmt:v=>nf(v,3),op:()=>.38})}
    ${D.txt(674,218,'β̂ =',{c:'tx',a:'end',s:3,n:3,size:15})}
    ${D.txt(770,198,'intercepto',{c:'t2',a:'start',s:3,n:3})}${D.txt(770,222,'desemprego u',{c:'t2',a:'start',s:3,n:3})}${D.txt(770,246,'Selic s',{c:'t2',a:'start',s:3,n:3})}
    ${D.txt(798,276,'na prática: QR ou Cholesky, sem inverter',{c:'t2',s:3,n:3,size:10.5})}

    ${D.plate({x:330,y:310,w:300,h:216,label:'PROJEÇÃO ORTOGONAL',s:4,n:4})}
    <g ${D.dat({s:4,n:4})}><path d="M350 492 L556 492 L612 434 L406 434 Z" fill="var(--bc)" fill-opacity=".13" stroke="var(--bc)" stroke-width="1.4" stroke-linejoin="round"/></g>
    ${D.txt(560,484,'col(X)',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.edge([[400,476],[538,453]],{s:4,n:4,r:0,flow:false})}
    ${D.edge([[400,476],[540,354]],{s:4,n:4,r:0,flow:false})}
    ${D.edge([[540,452],[540,358]],{s:4,n:4,dash:true,flow:false})}
    ${LN(D,'M540 442 L530.1 443.6 L530.1 453.6',{s:4,n:4,hot:[4]})}
    ${D.txt(552,356,'y',{c:'tx',a:'start',s:4,n:4,size:16})}
    ${D.txt(452,486,'ŷ = Hy',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(550,404,'e = (I − H)y',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(550,420,'eᵀe = 0,078',{c:'tm',a:'start',s:4,n:4})}
    ${D.txt(344,346,'H = X(XᵀX)⁻¹Xᵀ',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(344,366,'Xᵀe = 0  (e ⟂ col X)',{c:'tm',a:'start',s:4,n:4})}

    ${D.plate({x:650,y:310,w:296,h:104,label:'INFERÊNCIA',s:5,n:5})}
    ${D.txt(664,342,'σ̂²<tspan style="font-family:var(--mono);font-style:normal;font-size:12px;font-weight:700"> = eᵀe/(n−k) = 0,078/5 = 0,0157</tspan>',{c:'tx',a:'start',s:5,n:5,hot:[5],size:15})}
    ${LN(D,'M700 352 V400',{s:5,n:5,hot:[],dash:true})}
    ${D.txt(700,410,'0',{c:'tm',s:5,n:5,size:10})}
    ${LN(D,'M797.3 366 H876.7 M797.3 360 V372 M876.7 360 V372',{s:5,n:5,hot:[5]})}
    ${LN(D,'M713.9 390 H768.7 M713.9 384 V396 M768.7 384 V396',{s:5,n:5,hot:[5]})}
    ${PT(D,[[837.3,366],[741.3,390]],{s:5,n:5},4.6)}
    ${D.txt(690,370,sb('β̂','u'),{c:'tx',a:'end',s:5,n:5,size:14})}${D.txt(690,394,sb('β̂','s'),{c:'tx',a:'end',s:5,n:5,size:14})}
    ${D.txt(936,370,'t = 8,9',{c:'tm',a:'end',s:5,n:5,hot:[5]})}${D.txt(936,394,'t = 3,9',{c:'tm',a:'end',s:5,n:5,hot:[5]})}

    ${D.plate({x:650,y:430,w:296,h:96,label:'CENÁRIO DE ESTRESSE',s:6,n:6})}
    ${D.txt(664,462,sb('x','base')+' = (1; 9; 10,5)',{c:'tm',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(664,482,sb('x','adv')+' = (1; 14; 15)',{c:'tm',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(664,510,sb('ŷ','0')+' = '+sb('x','0')+'ᵀβ̂',{c:'tx',a:'start',s:6,n:6,hot:[6],size:15})}
    ${D.bars({x:832,y:452,w:98,h:58,vals:[3.086,4.393],max:5,gap:6,s:6,n:6})}
    ${LN(D,'M856 465.4 V473.6 M851 465.4 H861 M851 473.6 H861',{s:6,n:6,hot:[6]})}
    ${LN(D,'M908 452.5 V463.1 M903 452.5 H913 M903 463.1 H913',{s:6,n:6,hot:[6]})}
    ${D.txt(856,460,'3,1%',{c:'tm',s:6,n:6,hot:[6],size:10.5})}${D.txt(908,447,'4,4%',{c:'tm',s:6,n:6,hot:[6],size:10.5})}
    ${D.txt(856,522,'base',{c:'t2',s:6,n:6,size:10.5})}${D.txt(908,522,'adverso',{c:'t2',s:6,n:6,size:10.5})}
    `;
  },
  steps:[
    {t:'Dados', d:'$y=X\\beta+\\varepsilon$', cap:'Cada linha é um trimestre: X (n×k) tem uma coluna de 1, o desemprego e a Selic; y é a inadimplência da carteira PF. O modelo supõe y linear nas colunas de X, mais um erro ε de média zero.',
      ex:'y_1=2{,}8\\%,\\;\\;x_1=(1;\\;6{,}8;\\;11{,}0)'},
    {t:'Mínimos quadrados', d:'$\\min\\sum e_i^2$', cap:'Mínimos quadrados ordinários (ordinary least squares) escolhem β que minimiza a soma dos quadrados dos resíduos e = y − Xβ. Cada quadrado do gráfico é um e²: o ajuste é o que deixa a menor área total.',
      ex:'S(\\hat\\beta)=0{,}135^2+0{,}220^2+\\dots=0{,}078'},
    {t:'Equações normais', d:'$X^\\top X\\beta=X^\\top y$', cap:'Derivar a soma dos quadrados e igualar a zero dá as equações normais XᵀXβ = Xᵀy. XᵀX é a matriz de Gram k×k (somas de produtos cruzados) e Xᵀy cruza cada regressor com a inadimplência.',
      ex:'(X^\\top X)_{11}=n=8,\\;\\;(X^\\top y)_1=\\textstyle\\sum y_i=26{,}9'},
    {t:'Solução', d:'$\\hat\\beta=(X^\\top X)^{-1}X^\\top y$', cap:'Com colunas linearmente independentes, XᵀX é invertível e a solução única é (XᵀX)⁻¹Xᵀy. Cada coeficiente é um efeito parcial: +1 p.p. de desemprego eleva a inadimplência em 0,21 p.p., com a Selic constante.',
      ex:'\\hat\\beta=(0{,}586;\\;0{,}206;\\;0{,}062)'},
    {t:'Projeção', d:'$\\hat y=Hy,\\;X^\\top e=0$', cap:'O ajuste ŷ = Hy é a projeção ortogonal de y no plano gerado pelas colunas de X. O resíduo e fica perpendicular a esse plano (Xᵀe = 0): nada do que sobrou é explicável por X.',
      ex:'\\hat y_1=2{,}66,\\;\\;e_1=2{,}80-2{,}66=0{,}14'},
    {t:'Inferência', d:'$\\hat\\sigma^2(X^\\top X)^{-1}$', cap:'Sob as hipóteses de Gauss–Markov, o OLS é o melhor estimador linear não viesado (BLUE), com variância σ²(XᵀX)⁻¹. Com σ̂² = eᵀe/(n−k) saem erros-padrão, estatísticas t e intervalos de 95%.',
      ex:'t_u=0{,}206/0{,}023\\approx8{,}9'},
    {t:'Estresse', d:'$\\hat y_0=x_0^\\top\\hat\\beta$', cap:'No modelo satélite do teste de estresse, o cenário macro entra como x₀ e a projeção é ŷ₀ = x₀ᵀ vezes os coeficientes estimados. Desemprego de 14% e Selic de 15% levam a inadimplência projetada de 3,1% para 4,4%.',
      ex:'\\hat y_{adv}=0{,}59+0{,}206\\cdot14+0{,}062\\cdot15\\approx4{,}39'}
  ],
  fm:[
    {n:0, tex:'y=X\\beta+\\varepsilon,\\qquad X\\in\\mathbb{R}^{n\\times k}', lbl:'modelo linear em forma matricial'},
    {n:1, tex:'S(\\beta)=(y-X\\beta)^{\\top}(y-X\\beta)=\\sum_i e_i^2', lbl:'soma dos quadrados dos resíduos'},
    {n:2, tex:'\\frac{\\partial S}{\\partial\\beta}=0\\;\\Rightarrow\\;X^{\\top}X\\,\\hat\\beta=X^{\\top}y', lbl:'equações normais'},
    {n:3, tex:'\\hat\\beta=(X^{\\top}X)^{-1}X^{\\top}y', lbl:'solução fechada (em software: QR ou Cholesky)'},
    {n:4, tex:'\\hat y=Hy,\\quad H=X(X^{\\top}X)^{-1}X^{\\top},\\quad X^{\\top}e=0', lbl:'projeção ortogonal e resíduo perpendicular'},
    {n:5, tex:'\\widehat{\\mathrm{Var}}(\\hat\\beta)=\\hat\\sigma^2(X^{\\top}X)^{-1},\\quad \\hat\\sigma^2=\\frac{e^{\\top}e}{n-k}', lbl:'variância do estimador e erros-padrão'},
    {n:6, tex:'\\hat y_0=x_0^{\\top}\\hat\\beta\\pm t\\,\\hat\\sigma\\sqrt{1+x_0^{\\top}(X^{\\top}X)^{-1}x_0}', lbl:'projeção do cenário com intervalo de previsão'}
  ],
  charts:[
    {name:'Satélite de inadimplência', prov:'calc', note:'OLS calculado agora sobre 40 trimestres <b>sintéticos</b> (inadimplência = 0,6 + 0,21·desemprego + 0,06·Selic + erro). Depois, os coeficientes projetam 8 trimestres em dois cenários; a faixa é o intervalo de previsão de 95% do cenário adverso.',
      fn: api => {
        const r = api.rng(7), T = 40, Hh = 8, u = [], s = [], y = [];
        let e = 0;
        for (let t=0;t<T;t++){
          u.push(9.4 + 2.6*Math.sin((t-6)/6.5) + .25*api.gauss(r));
          s.push(10.5 + 3.2*Math.sin((t+2)/5) + .3*api.gauss(r));
          e = .3*e + .11*api.gauss(r);
          y.push(.6 + .21*u[t] + .06*s[t] + e);
        }
        const X = u.map((v,i)=>[1,v,s[i]]);
        const A = [[0,0,0],[0,0,0],[0,0,0]], b = [0,0,0];
        X.forEach((x,i)=>{ for (let a=0;a<3;a++){ b[a] += x[a]*y[i]; for (let c=0;c<3;c++) A[a][c] += x[a]*x[c]; } });
        const inv3 = M => { const [a,b2,c] = M[0], [d,e2,f] = M[1], [g,h,k] = M[2]; const det = a*(e2*k-f*h)-b2*(d*k-f*g)+c*(d*h-e2*g);
          return [[e2*k-f*h, c*h-b2*k, b2*f-c*e2],[f*g-d*k, a*k-c*g, c*d-a*f],[d*h-e2*g, b2*g-a*h, a*e2-b2*d]].map(row=>row.map(v=>v/det)); };
        const Ai = inv3(A), be = Ai.map(row=>row[0]*b[0]+row[1]*b[1]+row[2]*b[2]);
        const fit = X.map(x=>x[0]*be[0]+x[1]*be[1]+x[2]*be[2]);
        const s2 = y.reduce((a,v,i)=>a+(v-fit[i])**2,0)/(T-3);
        const q = x0 => x0.reduce((a,v,i)=>a+v*(Ai[i][0]*x0[0]+Ai[i][1]*x0[1]+Ai[i][2]*x0[2]),0);
        const base = [], adv = [], lo = [], hi = [];
        base.push([T-1, fit[T-1]]); adv.push([T-1, fit[T-1]]); lo.push([T-1, fit[T-1]]); hi.push([T-1, fit[T-1]]);
        for (let h=1;h<=Hh;h++){
          const w = Math.min(1, h/4), xb = [1, 9, 10.5], xa = [1, 9+5*w, 10.5+4.5*w];
          const yb = xb.reduce((a,v,i)=>a+v*be[i],0), ya = xa.reduce((a,v,i)=>a+v*be[i],0), sp = 1.96*Math.sqrt(s2*(1+q(xa)));
          base.push([T-1+h, yb]); adv.push([T-1+h, ya]); lo.push([T-1+h, ya-sp]); hi.push([T-1+h, ya+sp]);
        }
        return DL.C.lines({xmin:0, xmax:T-1+Hh, ymin:2, ymax:5.5, xl:'trimestre', yl:'inadimplência PF (%)', yt:[2,3,4,5], xt:[0,10,20,30,40], yf:v=>api.nf(v,0), tf:v=>api.nf(v,2)+'%',
          series:[{name:'observado', pts:y.map((v,i)=>[i,v]), col:'#9aa7b5', w:1.5},{name:'ajuste ŷ', pts:fit.map((v,i)=>[i,v]), col:DL.SER[0]},{name:'cenário base', pts:base, col:DL.SER[2]},{name:'cenário adverso', pts:adv, col:DL.SER[1]}],
          bands:[{lo, hi, col:DL.SER[1]}], marks:[{x:T-1, label:'cenários'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Estimador que escolhe os coeficientes de um modelo linear minimizando a soma dos quadrados dos resíduos; tem solução fechada β̂ = (XᵀX)⁻¹Xᵀy.',
    intuicao:'O ajuste é a sombra de y projetada no plano das variáveis explicativas; o resíduo é o que sobra, perpendicular a esse plano.',
    quando:'Modelos satélite de teste de estresse, elasticidades de preço e volume, decomposição de drivers de margem e de inadimplência, linha de base para modelos mais complexos.',
    limite:'Sensível a outliers e à multicolinearidade; regressores endógenos (omissão, simultaneidade) viesam β̂; erros heterocedásticos ou autocorrelacionados pedem erros-padrão robustos, WLS ou GLS.',
    custo:'O(n·k²) para formar XᵀX e O(k³) para resolver; a fatoração QR custa o mesmo e é numericamente mais estável.'
  },
  refs:[
    {k:'paper', t:'Legendre, A.-M. (1805). Nouvelles méthodes pour la détermination des orbites des comètes. Paris: Firmin Didot (apêndice “Sur la méthode des moindres quarrés”).'},
    {k:'paper', t:'Gauss, C. F. (1809). Theoria motus corporum coelestium in sectionibus conicis solem ambientium. Hamburgo: Perthes & Besser.'},
    {k:'read', t:'Weisstein, E. W. Least Squares Fitting. MathWorld (Wolfram Research).', u:'https://mathworld.wolfram.com/LeastSquaresFitting.html'},
    {k:'read', t:'Wooldridge, J. M. (2019). Introductory Econometrics: A Modern Approach, 7. ed. Boston: Cengage.'},
    {k:'read', t:'Basel Committee on Banking Supervision (2018). Stress testing principles. Bank for International Settlements.', u:'https://www.bis.org/bcbs/publ/d450.htm'}
  ],
  books:[['murphy1','Cap. 11 — Linear Regression']]
});
})();
