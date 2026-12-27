/* Regressão logística para PD — Cox (1958). Exemplo ILUSTRATIVO de PD de 12 meses para pessoa física:
   β = (−2,40; 1,50 utilização; 0,45 atraso; −0,40 renda; −0,12 conta), cliente x = (0,80; 2; 4,5; 3 anos) → η = −2,46, PD 7,87%.
   Verossimilhança: 5 faixas de utilização (n = 2.000; 3.000; 2.500; 1.500; 1.000; 498 defaults), demais termos fixos em −3,66; Newton parte de β = 0
   e converge em 4 passos a β̂ = 1,5008. ECL = PD·45%·R$ 10.000; IRB com LGD 45%, M = 2,5, q = 99,9%. Tudo conferido em Python. */
(function(){
const B = {b0:-2.40, util:1.50, atr:0.45, renda:-0.40, conta:-0.12};
const X = {util:0.80, atr:2, renda:4.5, conta:3};
const sg = u => 1/(1+Math.exp(-u));
const PARTS = [B.b0, B.util*X.util, B.atr*X.atr, B.renda*X.renda, B.conta*X.conta];
const ETA = PARTS.reduce((s,v) => s+v, 0), PD = sg(ETA), ODDS = PD/(1-PD);
const EAD = 10000, LGD = .45, ECL = PD*LGD*EAD;
/* sigmoide desenhada: η ∈ [−6, 6] → x ∈ [680, 920]; p ∈ [0, 1] → y ∈ [250, 98] */
const SX = e => 680 + 20*(e+6), SY = p => 250 - 152*p;
/* verossimilhança em 5 faixas de utilização */
const UB = [.1,.3,.5,.7,.9], NB = [2000,3000,2500,1500,1000], DB = [58,116,132,104,88], OFF = B.b0 + B.atr*X.atr + B.renda*X.renda + B.conta*X.conta;
const ll = b => UB.reduce((s,u,i) => s + DB[i]*(OFF+b*u) - NB[i]*Math.log(1+Math.exp(OFF+b*u)), 0);
const NEW = []; { let b = 0; for (let k=0;k<5;k++){ let U = 0, I = 0; UB.forEach((u,i) => { const m = sg(OFF+b*u); U += u*(DB[i]-NB[i]*m); I += u*u*NB[i]*m*(1-m); }); NEW.push({k, b, U, I, st:U/I, l:ll(b)}); b += U/I; } }
const BH = NEW[4].b;
/* IRB */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const IRB = (pd, lgd=.45, M=2.5) => { const w = (1-Math.exp(-50*pd))/(1-Math.exp(-50)), R = .12*w + .24*(1-w), b = Math.pow(.11852-.05478*Math.log(pd), 2);
  const k0 = lgd*(Phi((ninv(pd)+Math.sqrt(R)*ninv(.999))/Math.sqrt(1-R)) - pd); return k0*(1+(M-2.5)*b)/(1-1.5*b); };
const KIRB = IRB(PD), RWA = 12.5*KIRB*EAD;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const sgn = v => (v<0?'−':'+') + f(Math.abs(v),2);

DL.model({
  id:'regressao_logistica', name:'Regressão Logística', full:'Logit binário para a probabilidade de default (PD)', year:1958,
  authors:'David R. Cox', venue:'Journal of the Royal Statistical Society B 20(2)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Quatro atributos do cliente somam −2,46 em log-odds, e a sigmoide converte em PD de 7,9% em 12 meses. É o modelo de referência do crédito: auditável, calibrado, base de scorecards, IFRS 9 e IRB.',
  diaTitle:'preditor linear, sigmoide, razões de chances, verossimilhança por Newton e uso na provisão e no capital',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const feats = [['utilização','0,80'],['atrasos 12m','2'],['renda (R$ mil)','4,5'],['tempo de conta','3 anos']];
    const bk = ['util','atr','renda','conta'];
    const ys = [64,120,176,232];
    let F = '';
    feats.forEach((fe,i) => {
      F += D.box({x:30,y:ys[i],w:122,h:40,t:fe[0],sub:fe[1],s:0,n:0,badge:i===0,fs:12.5});
      F += D.edge([[152,ys[i]+20],[190,ys[i]+20]],{s:1,n:1});
      F += D.box({x:190,y:ys[i],w:100,h:40,t:sb('β',String(i+1))+' = '+f(B[bk[i]],2),sub:sb('β',String(i+1))+sb('x',String(i+1))+' = '+sgn(PARTS[i+1]),s:1,n:1,badge:i===0,fs:12.5});
      F += D.edge([[290,ys[i]+20],[402,168]],{s:1,n:1,curve:true,flow:i===0?1:false});
    });
    let sp = ''; for (let i=0;i<=60;i++){ const e = -6+i*.2; sp += (i?' L':'M')+SX(e).toFixed(1)+' '+SY(sg(e)).toFixed(1); }
    const px = SX(ETA), py = SY(PD);
    /* cascata de contribuições: 0 → β0 → ... → η */
    const nm = ['β₀','util.','atraso','renda','conta'], WY = v => 352 - 50*v;
    let acc = 0, W = '';
    PARTS.forEach((v,i) => {
      const a = acc, b = acc + v; acc = b;
      const x = 40 + i*46, y0 = Math.min(WY(a),WY(b)), h = Math.abs(WY(a)-WY(b));
      W += `<rect class="gr" x="${x}" y="${y0.toFixed(1)}" width="34" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${v>0&&i>0?.88:.42}" ${D.dat({s:3,n:3})}/>`;
      W += D.txt(x+17, i===0 ? (y0+h+13).toFixed(1) : (y0-5).toFixed(1), sgn(v), {c:'tm',s:3,n:3,size:10.5});
      W += D.txt(x+17, 504, nm[i], {c:'t2',s:3,n:3,size:11});
    });
    W += `<rect class="gr" x="270" y="${WY(0)}" width="34" height="${(WY(ETA)-WY(0)).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:3,n:3})}/>`;
    W += D.txt(287, 344, f(ETA,2), {c:'tmb',s:3,n:3,hot:[3],size:11.5});
    W += D.txt(287, 504, 'η', {c:'tx',s:3,n:3,size:14});
    /* verossimilhança: ℓ(β) em β ∈ [0, 3] e os passos de Newton */
    const LX = b => 356 + b/3*236, ls = [0,.5,1,1.5,2,2.5,3].map(b => ll(b)), LMIN = Math.min(...ls), LMAX = ll(BH), LY = v => 438 - (v-LMIN)/(LMAX-LMIN)*62;
    const lpath = Array.from({length:61}, (_,i) => (i?'L':'M') + LX(i*.05).toFixed(1) + ' ' + LY(ll(i*.05)).toFixed(1)).join(' ');
    let MLE = D.curve(`M356 438 L596 438`,{s:4,n:4,col:'#7d8b9b',w:1.2}) + D.curve(lpath,{s:4,n:4,w:2.4,col:'#8d99a7'});
    NEW.slice(0,4).forEach(h => { MLE += `<circle cx="${LX(h.b).toFixed(1)}" cy="${LY(h.l).toFixed(1)}" r="${h.k===3?5.5:4.2}" fill="var(--bc)" fill-opacity="${(.45+.17*h.k).toFixed(2)}" ${D.dat({s:4,n:4})}/>`;
      MLE += D.txt(LX(h.b)+(h.k===0?9:0), LY(h.l)-(h.k===1?8:9), String(h.k), {c:'tmb',s:4,n:4,size:10.5}); });
    MLE += [0,1,2,3].map(b => D.txt(LX(b), 452, String(b), {c:'tm',s:4,n:4,size:10})).join('') + D.txt(600,452,'β',{c:'tx',a:'start',s:4,n:4,size:12});
    MLE += D.txt(346,354,'ℓ(β) · só o β da utilização varia',{c:'t2',a:'start',s:4,n:4,size:10.5});
    MLE += ['k','β','U(β)','passo'].map((h,i) => D.txt([368,430,502,572][i], 472, h, {c:'tm',s:4,n:4,size:10.5})).join('');
    NEW.slice(0,4).forEach((h,i) => { MLE += [String(h.k), f(h.b,4), f(h.U,1), (h.st<0?'−':'+')+f(Math.abs(h.st),4)].map((t,c) => D.txt([368,430,502,572][c], 488+i*15, t, {c:c===1?'tmb':'tm',s:4,n:4,size:10.5,hot:c===1?[4]:[]})).join(''); });
    MLE += D.txt(478,554,'β ← β + U(β) / I(β) · I = Σ x² n p(1−p)',{c:'tmb',s:4,n:4,hot:[4],size:11});
    return `
    ${D.plate({x:16,y:40,w:300,h:252,label:'MUTUÁRIO · VETOR x',s:0,n:0,hot:[0]})}
    ${F}
    ${D.plate({x:330,y:40,w:296,h:252,label:'PREDITOR LINEAR',s:1,n:1,hot:[1]})}
    ${D.box({x:372,y:62,w:96,h:40,t:sb('β','0')+' = '+f(B.b0,2),sub:'intercepto',s:1,n:1,badge:false,fs:12.5})}
    ${D.edge([[420,102],[420,150]],{s:1,n:1})}
    ${D.op({x:420,y:168,r:18,t:'Σ',s:1,n:1})}
    ${D.edge([[438,168],[486,168]],{s:1,n:1})}
    ${D.box({x:486,y:144,w:126,h:48,t:'η = '+f(ETA,2),sub:'log-odds (logit)',s:1,n:1,fs:14})}
    ${D.txt(478,232,'η = β₀ + Σ βⱼxⱼ',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(478,254,'linear nos log-odds',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.edge([[612,168],[664,168]],{s:2,n:2})}
    ${D.plate({x:640,y:40,w:304,h:252,label:'LIGAÇÃO LOGÍSTICA',s:2,n:2,hot:[2]})}
    ${D.edge([[680,250],[930,250]],{s:2,n:2,flow:false})}
    ${D.edge([[680,250],[680,86]],{s:2,n:2,flow:false})}
    ${D.curve(`M680 ${SY(.5)} L920 ${SY(.5)}`,{s:2,n:2,c:'dash',col:'#6f7d8f',w:1})}
    ${D.curve(sp,{s:2,n:2,w:2.8})}
    ${D.curve(`M${px.toFixed(1)} 250 L${px.toFixed(1)} ${py.toFixed(1)} L680 ${py.toFixed(1)}`,{s:2,n:2,c:'dash',w:1.6})}
    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="var(--bc)" ${D.dat({s:2,n:2})}/>
    ${D.txt(px+12,py-12,'p = '+pc(PD),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:12})}
    ${D.txt(806,76,'σ(η) = 1 / (1 + '+sb('e',null,'−η')+')',{c:'tmb',s:2,n:2,hot:[2],size:13})}
    ${D.txt(680,268,'−6',{c:'t2',s:2,n:2,size:11})}${D.txt(800,268,'0',{c:'t2',s:2,n:2,size:11})}${D.txt(920,268,'+6',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(672,SY(1)+4,'1',{c:'t2',a:'end',s:2,n:2,size:11})}${D.txt(926,SY(.5)-6,'0,5',{c:'t2',a:'end',s:2,n:2,size:11})}
    ${D.txt(930,240,'η',{c:'tx',a:'end',s:2,n:2,size:14})}
    ${D.plate({x:16,y:320,w:300,h:246,label:'RAZÕES DE CHANCES · βⱼxⱼ',s:3,n:3,hot:[3]})}
    ${D.curve('M32 352 L308 352',{s:3,n:3,c:'dash',col:'#6f7d8f',w:1})}
    ${W}
    ${D.txt(36,530,'atraso: '+sb('e',null,'0,45')+' = '+f(Math.exp(B.atr),2)+' × as chances',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}
    ${D.txt(36,552,'renda: '+sb('e',null,'−0,40')+' = '+f(Math.exp(B.renda),2)+' × as chances',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}
    ${D.plate({x:330,y:320,w:296,h:246,label:'MÁXIMA VEROSSIMILHANÇA · NEWTON',s:4,n:4,hot:[4]})}
    ${MLE}
    ${D.edge([[792,292],[792,340]],{s:5,n:5})}
    ${D.plate({x:640,y:320,w:304,h:246,label:'USO NO BANCO',s:5,n:5,hot:[5]})}
    ${D.box({x:702,y:340,w:180,h:40,t:'PD = '+pc(PD),sub:'12 meses · point-in-time',s:5,n:5,fs:14})}
    ${D.box({x:662,y:400,w:78,h:30,t:'aprova',s:5,n:5,c:'soft',badge:false,fs:12})}
    ${D.box({x:740,y:400,w:190,h:30,t:'mitigar ou recusar',s:5,n:5,c:'soft',badge:false,fs:12})}
    ${D.curve('M765.8 392 L765.8 438',{s:5,n:5,w:3})}
    <circle cx="765.8" cy="392" r="4.5" fill="var(--bc)" ${D.dat({s:5,n:5})}/>
    ${D.txt(736,447,'corte 6%',{c:'t2',a:'end',s:5,n:5,size:11})}${D.txt(772,447,'cliente '+pc(PD),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.box({x:662,y:456,w:268,h:42,t:'IFRS 9: ECL = PD × LGD × EAD',sub:f(PD,4)+' × 45% × R$ 10 mil = R$ '+fi(ECL),s:5,n:5,badge:false,fs:12.5})}
    ${D.box({x:662,y:510,w:268,h:42,t:'Basileia IRB: PD → K(PD, LGD)',sub:'K = '+pc(KIRB)+' da EAD · RWA R$ '+fi(RWA),s:5,n:5,badge:false,fs:12.5})}
    `;
  },
  /* partículas das setas nascem em (0,0) até a primeira animação; posicioná-las no início do traço
     evita que a câmera do vídeo enquadre a origem do SVG */
  onStep:(k,svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Vetor do cliente', d:'$x\\in\\mathbb{R}^p$', cap:'Cada proposta vira um vetor <b>x</b> de atributos: utilização do limite, atrasos nos últimos 12 meses, renda e tempo de relacionamento. São dados de cadastro, bureau e comportamento observados antes da concessão.',
      ex:'x=(0{,}80;\\;2;\\;4{,}5;\\;3)'},
    {t:'Preditor linear', d:'$\\eta=\\beta_0+x^{\\top}\\beta$', cap:'Cada atributo é multiplicado pelo seu peso β e tudo é somado ao intercepto β₀. O resultado <b>η</b> é o log-odds de default (logit): uma escala sem limites, onde os efeitos se somam.',
      ex:'\\eta='+tx(B.b0)+'+'+tx(PARTS[1])+'+'+tx(PARTS[2])+tx(PARTS[3])+tx(PARTS[4])+'='+tx(ETA)},
    {t:'Sigmoide', d:'$p=\\sigma(\\eta)$', cap:`A função logística comprime η em (0, 1) e entrega a <b>probabilidade de default</b>. Com η = ${f(ETA,2)}, as chances de default são de 1 para ${f(1/ODDS,1)}, ou seja, PD de ${pc(PD)} em 12 meses.`,
      ex:'p=1/(1+e^{'+tx(-ETA)+'})='+tx(PD,4)},
    {t:'Razão de chances', d:'$e^{\\beta_j}$', cap:'Um coeficiente se lê como <b>razão de chances</b>: somar 1 a xⱼ multiplica as chances de default por e^βⱼ, sempre pelo mesmo fator. Renda e tempo de conta puxam o risco para baixo; utilização e atrasos, para cima.',
      ex:'e^{0{,}45}='+tx(Math.exp(B.atr))+'\\;\\text{por atraso a mais}'},
    {t:'Verossimilhança', d:'Newton–Raphson', cap:`Os β saem da <b>máxima verossimilhança</b> da Bernoulli: o escore U = Σ x(y − p) aponta o passo. Newton parte de β = 0 e chega a β = ${f(BH,4)} em 4 iterações.`,
      ex:'\\beta^{(1)}=0+\\tfrac{'+tx(NEW[0].U,1)+'}{'+tx(NEW[0].I,1)+'}='+tx(NEW[1].b,2)},
    {t:'Uso no banco', d:'corte, IFRS 9 e IRB', cap:`A PD alimenta a política de concessão (corte de 6%), a <b>perda esperada</b> do IFRS 9 (R$ ${fi(ECL)} em R$ 10 mil) e o capital do IRB (K = ${pc(KIRB)} da EAD). Antes, a PD é calibrada e validada por AUC, KS e Hosmer–Lemeshow.`,
      ex:'ECL='+tx(PD,4)+'\\times0{,}45\\times10.000='+fi(ECL)}
  ],
  fm:[
    {n:0, tex:'x=(x_1,\\dots,x_p)^{\\top}', lbl:'atributos do mutuário observados na concessão'},
    {n:1, tex:'\\eta=\\ln\\frac{p}{1-p}=\\beta_0+\\sum_{j}\\beta_j x_j', lbl:'preditor linear = log-odds de default'},
    {n:2, tex:'p=\\sigma(\\eta)=\\frac{1}{1+e^{-\\eta}}', lbl:'sigmoide: log-odds → probabilidade'},
    {n:3, tex:'\\frac{\\text{odds}(x_j+1)}{\\text{odds}(x_j)}=e^{\\beta_j}', lbl:'razão de chances constante por unidade de xⱼ'},
    {n:4, tex:'\\ell(\\beta)=\\sum_i y_i\\ln p_i+(1-y_i)\\ln(1-p_i)', lbl:'log-verossimilhança Bernoulli (a maximizar)'},
    {n:4, tex:'\\beta\\leftarrow\\beta+\\big(X^{\\top}WX\\big)^{-1}X^{\\top}(y-\\hat p)', lbl:'passo de Newton–Raphson (= IRLS)'},
    {n:5, tex:'\\text{ECL}=PD\\times LGD\\times EAD', lbl:'perda esperada (IFRS 9); a PD também entra no IRB'}
  ],
  charts:[
    {name:'PD × utilização', prov:'calc', note:'PD do modelo do diagrama por utilização do limite, de 0 a 3 atrasos (renda R$ 4,5 mil, 3 anos de conta). A razão de chances é constante, mas o salto de PD cresce onde o risco já é alto. O ponto marca o cliente.',
      fn: api => {
        const us = Array.from({length:41}, (_,i) => i/40);
        const pd = (u,a) => sg(B.b0 + B.util*u + B.atr*a + B.renda*X.renda + B.conta*X.conta);
        const S = [0,1,2,3].map(a => ({name:`${a} atraso${a===1?'':'s'}`, pts:us.map(u => [u, pd(u,a)*100]), col:DL.SER[a]}));
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:16, xl:'utilização do limite', yl:'PD 12 meses (%)', xt:[0,.2,.4,.6,.8,1], yt:[0,4,8,12,16],
          xf:v => api.nf(v*100,0)+'%', yf:v => api.nf(v,0), tf:v => api.nf(v,2)+'%', series:S,
          points:[{x:.8, y:pd(.8,2)*100, col:DL.SER[2], label:'cliente: '+api.nf(PD*100,1)+'%', dx:-8, dy:-10, align:'right'}]})(api);
      }},
    {name:'Newton converge', prov:'calc', note:'Coeficiente da utilização a cada iteração de Newton, a partir de β = 0, na carteira de 5 faixas do diagrama (498 defaults em 10.000). Ultrapassa o alvo, volta e estabiliza em 1,50 na 4ª iteração.',
      fn: api => DL.C.lines({xmin:0, xmax:5, ymin:0, ymax:3, xl:'iteração de Newton', yl:'β da utilização', xt:[0,1,2,3,4,5], yt:[0,1,2,3], xf:v => String(v), yf:v => api.nf(v,0), tf:v => api.nf(v,4),
        series:[{name:'β das iterações', pts:NEW.map(h => [h.k, h.b]), col:DL.SER[0], w:2.6},{name:'β̂ = '+api.nf(BH,2), pts:[[0,BH],[5,BH]], col:DL.SER[4], dash:[4,4]}], dur:2200})(api)}
  ],
  cards:{
    oque:'Modelo linear generalizado com ligação <b>logit</b>: a log-odds de default é uma combinação linear das variáveis e a sigmoide converte em PD.',
    intuicao:'Cada atributo soma ou subtrai pontos de log-odds; a sigmoide só traduz o placar em probabilidade. Por isso um scorecard é, no fundo, uma logística.',
    quando:'PD de concessão e de comportamento, scorecards regulatórios, benchmark para modelos de machine learning e calibração de escores.',
    limite:'Efeitos lineares e aditivos nos log-odds: não linearidades e interações pedem transformação (WOE, splines) ou outro modelo. Sensível a separação perfeita e multicolinearidade.',
    custo:'Treino O(n·p²) por iteração de Newton, 4 a 8 iterações; escoragem O(p) por cliente.'
  },
  refs:[
    {k:'paper', t:'Cox, D. R. (1958). The regression analysis of binary sequences. Journal of the Royal Statistical Society: Series B, 20(2), 215–232.', u:'https://doi.org/10.1111/j.2517-6161.1958.tb00292.x'},
    {k:'paper', t:'Nelder, J. A.; Wedderburn, R. W. M. (1972). Generalized linear models. Journal of the Royal Statistical Society: Series A, 135(3), 370–384.', u:'https://doi.org/10.2307/2344614'},
    {k:'read', t:'Hosmer, D. W.; Lemeshow, S.; Sturdivant, R. X. (2013). Applied Logistic Regression, 3. ed. Wiley.', u:'https://doi.org/10.1002/9781118548387'},
    {k:'read', t:'Basel Committee on Banking Supervision (2005). An Explanatory Note on the Basel II IRB Risk Weight Functions.', u:'https://www.bis.org/bcbs/irbriskweight.pdf'}
  ],
  books:[['murphy1','Cap. 10 — Logistic Regression'],['geron','Cap. 4 — Training Models (Logistic Regression)']]
});
})();
