/* Regressão descontínua (RDD) — Thistlethwaite & Campbell (1960). Diagrama: amostra em torno do corte de score,
   janela e núcleo triangular, retas locais de cada lado, salto τ, versão difusa (Wald) e teste de densidade
   de McCrary. Gráficos: simulação de 200 000 clientes com efeito verdadeiro de +1,8 p.p., estimativa local
   linear calculada no navegador e sensibilidade à janela h. */
(function(){
const C = 600, H = 40, TAU = 1.8;
/* ---------- simulação (determinística) ---------- */
const rng = s => { let x = s>>>0; return ()=>{ x = (x*1664525 + 1013904223)>>>0; return x/4294967296; }; };
const gs = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());
const mY = s => s < C ? 5.0 + .03*(C-s) + .00012*(C-s)*(C-s) : 5.0 + TAU - .022*(s-C) + .00008*(s-C)*(s-C);   /* % */
const SIM = (()=>{
  const r = rng(2024), N = 200000, xs = [], ys = [];
  while (xs.length < N){ const s = 600 + 50*gs(r); if (s < 520 || s >= 680) continue; xs.push(s); ys.push(r()*100 < mY(s) ? 1 : 0); }
  return {xs, ys};
})();
/* reta local com núcleo triangular: intercepto em c, inclinação e erro-padrão robusto (sanduíche) */
function llr(side, h){
  let S0=0, S1=0, S2=0, T0=0, T1=0; const U = [];
  for (let i=0;i<SIM.xs.length;i++){
    const s = SIM.xs[i], z = s - C;
    if (Math.abs(z) >= h || (side < 0 ? s >= C : s < C)) continue;
    const k = 1 - Math.abs(z)/h, y = SIM.ys[i]*100;
    S0 += k; S1 += k*z; S2 += k*z*z; T0 += k*y; T1 += k*z*y; U.push([k, z, y]);
  }
  const det = S0*S2 - S1*S1, a = (S2*T0 - S1*T1)/det, b = (S0*T1 - S1*T0)/det;
  let M0=0, M1=0, M2=0;
  U.forEach(([k,z,y])=>{ const e = y - a - b*z, w = k*k*e*e; M0 += w; M1 += w*z; M2 += w*z*z; });
  const r0 = S2/det, r1 = -S1/det;
  return {a, b, se:Math.sqrt(r0*r0*M0 + 2*r0*r1*M1 + r1*r1*M2), n:U.length};
}
const L40 = llr(-1, H), R40 = llr(1, H);
const TH = R40.a - L40.a, TSE = Math.hypot(L40.se, R40.se);
const nf = (v, d=1) => v.toFixed(d).replace('.', ',').replace('-', '−');

/* ---------- geometria do diagrama ---------- */
const X = s => 70 + (s-520)*2.6875, Y = p => 340 - p*260/12;           /* gráfico principal */
const NZ = [.25,-.2,.1,-.3,.15,.3,-.1,-.25,.2,-.05,.1,-.25,.3,-.1,-.2,.25,-.15,.05,.2,-.3];
const BINS = Array.from({length:20},(_,i)=>524+8*i);
const lin = s => s < C ? 5.0 + .03*(C-s) : 6.8 - .022*(s-C);
const X2 = s => 580 + (s-520)*2, P2 = p => 190 - p*120;                 /* painel difuso */

DL.model({
  id:'regression_discontinuity', name:'Regressão Descontínua', full:'Regression Discontinuity Design (RDD): o salto no corte', year:1960,
  authors:'Donald L. Thistlethwaite & Donald T. Campbell', venue:'Journal of Educational Psychology 51(6)',
  fam:'eco', tipo:'sup', apps:['tab'],
  summary:'Quando uma regra de corte decide quem é tratado (score ≥ 600 ganha mais limite), quem está logo acima e logo abaixo é quase idêntico: o salto do resultado no corte é o efeito causal local.',
  diaTitle:'amostra no corte, retas locais, salto τ, versão difusa e teste de densidade',
  vb:'0 0 960 440',
  legend:['box','edge'],
  diagram: D => {
    const pts = BINS.map((s,i)=>`<circle cx="${X(s).toFixed(1)}" cy="${Y(lin(s)+NZ[i]).toFixed(1)}" r="4.4" fill="var(--bc)" fill-opacity="${s<C?.55:.95}" stroke="var(--bc)" stroke-width="1.2" ${D.dat({s:0,n:0,style:`transition-delay:${i*30}ms`})}/>`).join('');
    const dens = BINS.map(s=>Math.exp(-((s-600)**2)/(2*50*50)));
    const pD = s => s < C ? .06 + .0005*(s-520) : .85 + .000625*(s-C);
    const fz = Array.from({length:11},(_,i)=>520+16*i).filter(s=>s!==600).map(s=>`<circle cx="${X2(s)}" cy="${P2(pD(s)).toFixed(1)}" r="3.6" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:4,n:4})}/>`).join('');
    return `
    ${D.plate({x:18,y:30,w:506,h:394,label:'AMOSTRA NO CORTE',s:0,n:0,hot:[0,1,2,3]})}
    <rect x="${X(560)}" y="84" width="${X(640)-X(560)}" height="256" fill="var(--bc)" fill-opacity=".10" ${D.dat({s:1,n:1,hot:[1,2]})}/>
    ${D.edge([[70,340],[500,340]],{s:0,n:0,noarrow:true,flow:false})}
    ${D.edge([[70,340],[70,84]],{s:0,n:0,noarrow:true,flow:false})}
    ${[0,4,8,12].map(p=>D.txt(62,Y(p)+4,p+'%',{c:'tm',a:'end',s:0,n:0,size:10.5})).join('')}
    ${[520,560,640,680].map(s=>D.txt(X(s),358,String(s),{c:'tm',s:0,n:0,size:10.5})).join('')}
    ${D.txt(285,358,'c = 600',{c:'tmb',s:0,n:0,hot:[0],size:12})}
    ${D.txt(285,380,'score interno X (variável de corte)',{c:'t2',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(34,212,'inadimplência em 12 meses',{c:'tm',s:0,n:0,size:10.5,rot:-90})}
    ${D.edge([[285,90],[285,340]],{s:0,n:0,noarrow:true,flow:false,dash:true})}
    ${D.txt(178,110,'D = 0 · limite atual',{c:'t2',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(392,110,'D = 1 · limite maior',{c:'t2',s:0,n:0,hot:[0],size:11.5})}
    ${pts}
    <!-- janela e núcleo -->
    ${D.brace({x1:285,x2:X(640),y:84,up:true,label:'h = 40',c:'tmb',s:1,n:1,hot:[1]})}
    ${D.bars({x:X(560)+2,y:304,w:X(640)-X(560)-4,h:34,vals:[.1,.3,.5,.7,.9,.9,.7,.5,.3,.1],max:1,gap:3.5,s:1,n:1,op:.55})}
    ${D.curve(`M${X(560)} 338 L285 300 L${X(640)} 338`,{s:1,n:1,hot:[1],w:1.8})}
    ${D.txt(X(640)+8,326,'K(u) = 1 − |u|',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    <!-- retas locais -->
    ${D.curve(`M${X(560)} ${Y(lin(560)).toFixed(1)} L285 ${Y(5.0).toFixed(1)}`,{s:2,n:2,hot:[2,3],w:3.4})}
    ${D.curve(`M285 ${Y(6.8).toFixed(1)} L${X(640)} ${Y(lin(640)).toFixed(1)}`,{s:2,n:2,hot:[2,3],w:3.4})}
    ${D.txt(279,Y(5.0)+22,'α̂₋ = 5,0%',{c:'t1',a:'end',s:2,n:2,hot:[2],size:12})}
    ${D.txt(296,Y(6.8)-12,'α̂₊ = 6,8%',{c:'t1',a:'start',s:2,n:2,hot:[2],size:12})}
    ${D.txt(496,140,'reta ponderada por K, um lado de cada vez',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5})}
    <!-- salto -->
    ${D.edge([[285,Y(5.0)-3],[285,Y(6.8)+3]],{s:3,n:3,thick:true,flow:false})}
    ${D.txt(296,Y(4.0)+4,'τ̂ = +1,8 p.p.',{c:'t1',a:'start',s:3,n:3,hot:[3],size:13})}
    ${D.txt(296,Y(4.0)+20,'efeito local em X = c',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    <!-- difuso -->
    ${D.plate({x:540,y:30,w:402,h:200,label:'RDD DIFUSO · EXCEÇÕES DE ALÇADA',s:4,n:4,hot:[4]})}
    ${D.edge([[580,190],[900,190]],{s:4,n:4,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[740,62],[740,190]],{s:4,n:4,noarrow:true,flow:false,dash:true,hot:[]})}
    ${D.txt(572,P2(0)+4,'0',{c:'tm',a:'end',s:4,n:4,size:10.5})}${D.txt(572,P2(1)+4,'1',{c:'tm',a:'end',s:4,n:4,size:10.5})}
    ${D.txt(584,62,'P(D = 1 | X)',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(740,56,'c',{c:'tmb',s:4,n:4,size:11.5})}
    ${D.curve(`M580 ${P2(.06).toFixed(1)} L740 ${P2(.10).toFixed(1)}`,{s:4,n:4,hot:[4],w:2.4})}
    ${D.curve(`M740 ${P2(.85).toFixed(1)} L900 ${P2(.95).toFixed(1)}`,{s:4,n:4,hot:[4],w:2.4})}
    ${fz}
    ${D.edge([[750,P2(.10)-2],[750,P2(.85)+3]],{s:4,n:4,thick:true,flow:false})}
    ${D.txt(760,P2(.47),'ΔD = 0,75',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:12})}
    ${D.txt(741,214,D.sb('τ̂','F')+' = ΔY ÷ ΔD = 1,8 ÷ 0,75 = 2,4 p.p.',{c:'t1',s:4,n:4,hot:[4],size:13})}
    <!-- densidade -->
    ${D.plate({x:540,y:250,w:402,h:174,label:'TESTE DE DENSIDADE · McCRARY',s:5,n:5,hot:[5]})}
    ${D.txt(584,284,'densidade de X',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.bars({x:580,y:296,w:320,h:80,vals:dens,max:1,gap:2,s:5,n:5,op:.6})}
    ${D.edge([[580,376],[900,376]],{s:5,n:5,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[740,280],[740,376]],{s:5,n:5,noarrow:true,flow:false,dash:true,hot:[]})}
    ${D.curve('M592 '+(376-80*Math.exp(-((524-600)**2)/5000)).toFixed(1)+' Q680 '+(376-80*1.18).toFixed(1)+' 740 '+(376-80).toFixed(1),{s:5,n:5,hot:[5],w:2.6})}
    ${D.curve('M740 '+(376-80).toFixed(1)+' Q800 '+(376-80*1.18).toFixed(1)+' 888 '+(376-80*Math.exp(-((676-600)**2)/5000)).toFixed(1),{s:5,n:5,hot:[5],w:2.6})}
    ${D.txt(741,404,'θ̂ = ln f̂₊(c) − ln f̂₋(c) = 0,02   (p = 0,71)',{c:'t1',s:5,n:5,hot:[5],size:13})}
    `;
  },
  steps:[
    {t:'Regra de corte', d:'$D=\\mathbf 1[X\\ge c]$', cap:'O banco concede aumento de limite a quem tem score interno X ≥ 600 (variável de corte, <i>running variable</i>). Logo acima e logo abaixo do corte os clientes são praticamente iguais: só a regra os separa.',
      ex:'X=612\\Rightarrow D=1;\\quad X=596\\Rightarrow D=0'},
    {t:'Janela e núcleo', d:'janela $h$, peso $K(u)$', cap:'Só entram clientes perto do corte, dentro da janela |X − c| < h, e o núcleo triangular dá mais peso a quem está mais perto de c. Janela menor reduz o viés e aumenta a variância.',
      ex:'h=40:\\;X=620\\Rightarrow u=0{,}5,\\;K(u)=0{,}5'},
    {t:'Reta local', d:'MQP de cada lado', cap:'De cada lado do corte ajusta-se uma reta por mínimos quadrados ponderados por K (regressão linear local). O intercepto de cada reta, em X = c, estima o limite de E[Y | X] por aquele lado.',
      ex:'\\hat\\alpha_-=5{,}0\\%,\\;\\;\\hat\\beta_-=-0{,}03\\text{ p.p. por ponto}'},
    {t:'Salto no corte', d:'$\\hat\\tau=\\hat\\alpha_+-\\hat\\alpha_-$', cap:'O efeito é a diferença entre os dois interceptos: 6,8% − 5,0% = 1,8 p.p. a mais de inadimplência com o limite maior. É um efeito local, válido para clientes com score perto de 600.',
      ex:'\\hat\\tau=6{,}8\\%-5{,}0\\%=+1{,}8\\text{ p.p.}'},
    {t:'RDD difuso', d:'razão de saltos (Wald)', cap:'Exceções de alçada fazem a probabilidade de tratamento saltar só de 0,10 para 0,85 no corte. Dividir o salto de Y pelo salto de D dá o efeito para quem obedece à regra (LATE).',
      ex:'\\hat\\tau_F=1{,}8\\,/\\,(0{,}85-0{,}10)=2{,}4\\text{ p.p.}'},
    {t:'Validação', d:'densidade sem salto', cap:'Se clientes ou gerentes manipulassem o score para passar do corte, haveria acúmulo logo acima de 600. O teste de McCrary compara a densidade dos dois lados; janelas e cortes placebo completam a checagem.',
      ex:'\\hat\\theta=0{,}02\\;(p=0{,}71)\\Rightarrow\\text{sem manipulação}'}
  ],
  fm:[
    {n:0, tex:'D_i=\\mathbf 1[X_i\\ge c],\\qquad c=600', lbl:'regra de corte: o score decide o tratamento'},
    {n:1, tex:'u_i=\\frac{X_i-c}{h},\\qquad K(u)=(1-|u|)\\,\\mathbf 1[|u|<1]', lbl:'janela h e núcleo triangular'},
    {n:2, tex:'\\min_{\\alpha,\\beta}\\sum_{X_i<c}K(u_i)\\big(Y_i-\\alpha-\\beta(X_i-c)\\big)^2', lbl:'reta local ponderada (lado esquerdo; idem à direita)'},
    {n:3, tex:'\\tau=\\lim_{x\\downarrow c}E[Y|x]-\\lim_{x\\uparrow c}E[Y|x]', lbl:'efeito causal no corte: diferença dos limites laterais', hot:[3]},
    {n:3, tex:'\\hat\\tau=\\hat\\alpha_{+}-\\hat\\alpha_{-}', lbl:'estimador: diferença dos interceptos', hot:[3]},
    {n:4, tex:'\\tau_F=\\frac{\\lim_{x\\downarrow c}E[Y|x]-\\lim_{x\\uparrow c}E[Y|x]}{\\lim_{x\\downarrow c}E[D|x]-\\lim_{x\\uparrow c}E[D|x]}', lbl:'RDD difuso: razão de saltos (estimador de Wald)'},
    {n:5, tex:'\\hat\\theta=\\ln\\hat f_{+}(c)-\\ln\\hat f_{-}(c)\\approx0', lbl:'teste de densidade (McCrary, 2008): sem acúmulo no corte'}
  ],
  charts:[
    {name:'Salto no corte', prov:'sim', note:`Simulação de 200 000 clientes com efeito verdadeiro de +1,8 p.p.; pontos são médias por faixa de 8 pontos de score e as retas locais (núcleo triangular, h = 40) foram estimadas no navegador. Estimativa: τ̂ = ${nf(TH,2)} p.p. (EP ${nf(TSE,2)}).`,
      fn: api => {
        const pts = [];
        BINS.forEach(c0=>{ let n=0, s=0; for (let i=0;i<SIM.xs.length;i++){ const x = SIM.xs[i]; if (x>=c0-4 && x<c0+4){ n++; s += SIM.ys[i]; } } pts.push({x:c0, y:100*s/n, r:3.6, col:c0<C?DL.SER[0]:DL.SER[1]}); });
        return DL.C.lines({xmin:520, xmax:680, ymin:2, ymax:10, xl:'score interno X', yl:'inadimplência 12 meses (%)', xt:[520,560,600,640,680], yt:[2,4,6,8,10], yf:v=>v+'%',
          tf:v=>api.nf(v,2)+'%', marks:[{x:600, label:'corte c = 600'}], dur:1600,
          series:[{name:'reta local · limite atual (D = 0)', pts:[[560, L40.a-40*L40.b],[600, L40.a]], col:DL.SER[0], w:3},
                  {name:'reta local · limite maior (D = 1)', pts:[[600, R40.a],[640, R40.a+40*R40.b]], col:DL.SER[1], w:3}],
          points:pts.concat([{x:600, y:L40.a, r:5, col:DL.SER[0], label:'α̂₋ = '+nf(L40.a,1)+'%', dx:-8, dy:16, align:'right'},{x:600, y:R40.a, r:5, col:DL.SER[1], label:'α̂₊ = '+nf(R40.a,1)+'%', dx:8, dy:-8}])})(api);
      }},
    {name:'Sensibilidade à janela', prov:'sim', note:'Mesma simulação: τ̂ estimado com janelas h de 10 a 80 pontos e faixa de 95% (erro-padrão robusto). Janelas estreitas têm pouco viés e muita variância; largas, o contrário. A linha tracejada é o efeito verdadeiro.',
      fn: api => {
        const hs = Array.from({length:15},(_,i)=>10+5*i), est = [], lo = [], hi = [];
        hs.forEach(h=>{ const a = llr(-1,h), b = llr(1,h), t = b.a-a.a, se = Math.hypot(a.se,b.se); est.push([h,t]); lo.push([h,t-1.96*se]); hi.push([h,t+1.96*se]); });
        return DL.C.lines({xmin:10, xmax:80, ymin:-1, ymax:5, xl:'janela h (pontos de score)', yl:'τ̂ (p.p.)', xt:[10,20,30,40,50,60,70,80], yt:[-1,0,1,2,3,4,5], yf:v=>String(v).replace('-','−'),
          tf:v=>api.nf(v,2), marks:[{x:40, label:'h usado'}], bands:[{col:DL.SER[0], lo, hi}],
          series:[{name:'τ̂(h)', pts:est, col:DL.SER[0]},{name:'efeito verdadeiro 1,8', pts:[[10,TAU],[80,TAU]], col:DL.SER[5], dash:[5,4]}]})(api);
      }}
  ],
  cards:{
    oque:'Desenho quase experimental: quando o tratamento muda bruscamente num corte de uma variável contínua (score, renda, idade), compara-se o resultado de quem está logo acima com quem está logo abaixo.',
    intuicao:'Quem tirou 601 e quem tirou 599 são o mesmo tipo de cliente; só a regra os separa. O degrau que aparece no corte é o efeito da política, isolado do resto.',
    quando:'Políticas de crédito com regra de corte: aprovação por score, alçadas de limite, faixas de taxa, elegibilidade a renegociação ou a programas públicos com teto de renda.',
    limite:'Efeito apenas local (no corte); exige muitos dados perto de c; quebra se o score puder ser manipulado ou se outra política mudar no mesmo corte. Escolha de h exige cuidado (CCT robusto).',
    custo:'Barato: duas regressões ponderadas por janela. A escolha ótima de h (Imbens–Kalyanaraman, Calonico–Cattaneo–Titiunik) e os intervalos com correção de viés vêm prontos no rdrobust.'
  },
  refs:[
    {k:'paper', t:'Thistlethwaite, D. L.; Campbell, D. T. (1960). Regression-discontinuity analysis: an alternative to the ex post facto experiment. Journal of Educational Psychology, 51(6), 309–317.', u:'https://doi.org/10.1037/h0044319'},
    {k:'paper', t:'Imbens, G. W.; Lemieux, T. (2008). Regression discontinuity designs: a guide to practice. Journal of Econometrics, 142(2), 615–635.', u:'https://doi.org/10.1016/j.jeconom.2007.05.001'},
    {k:'paper', t:'McCrary, J. (2008). Manipulation of the running variable in the regression discontinuity design: a density test. Journal of Econometrics, 142(2), 698–714.', u:'https://doi.org/10.1016/j.jeconom.2007.05.005'},
    {k:'paper', t:'Calonico, S.; Cattaneo, M. D.; Titiunik, R. (2014). Robust nonparametric confidence intervals for regression-discontinuity designs. Econometrica, 82(6), 2295–2326.', u:'https://doi.org/10.3982/ECTA11757'},
    {k:'read', t:'Lee, D. S.; Lemieux, T. (2010). Regression discontinuity designs in economics. Journal of Economic Literature, 48(2), 281–355.', u:'https://doi.org/10.1257/jel.48.2.281'},
    {k:'soft', t:'rdrobust / rdpackages (R, Stata, Python): estimação local polinomial, janela ótima e teste de densidade.', u:'https://rdpackages.github.io/'}
  ],
  books:[]
});
})();
