/* Cálculo V (guia, cap. 17) — EDOs lineares aplicadas à migração de rating: equação de Kolmogorov P′ = PQ, P(t) = e^(Qt).
   Gerador anual ilustrativo da página (A, B, C, D absorvente). Exponencial por escala e quadratura (norma ≤ 0,5, 16 termos de Taylor),
   autovalores do bloco transiente por iteração QR, PD acumulada = coluna D de P(t), PD marginal e lifetime (IFRS 9).
   Conferido em Python (numpy): P(1)[A,D] = 0,003194, PD_B(5) = 15,06%, autovalores −0,0314, −0,1438, −0,3048. */
(function(){
const NM = ['A','B','C','D'];
const Q = [[-0.08,0.07,0.008,0.002],[0.05,-0.15,0.08,0.02],[0.01,0.10,-0.25,0.14],[0,0,0,0]];
const mmul = (A,B) => A.map(r => B[0].map((_,j) => r.reduce((s,a,k) => s + a*B[k][j], 0)));
function expm(M){
  const nrm = Math.max(...M.map(r => r.reduce((s,v) => s + Math.abs(v), 0))); let s = 0; while (nrm/Math.pow(2,s) > .5) s++;
  const A = M.map(r => r.map(v => v/Math.pow(2,s))); let E = A.map((r,i) => r.map((_,j) => i===j?1:0)), T = E.map(r => r.slice());
  for (let k=1;k<=16;k++){ T = mmul(T,A).map(r => r.map(v => v/k)); E = E.map((r,i) => r.map((v,j) => v + T[i][j])); }
  for (let i=0;i<s;i++) E = mmul(E,E);
  return {E, s, nrm};
}
const Pt = t => expm(Q.map(r => r.map(v => v*t))).E;
const P1 = Pt(1), P2 = Pt(2), P5 = Pt(5), P10 = Pt(10), X10 = expm(Q.map(r => r.map(v => v*10)));
const PD = (i,t) => Pt(t)[i][3];
/* autovalores do bloco transiente (3×3) por iteração QR com Gram–Schmidt */
function eig3(T){
  let A = T.map(r => r.slice());
  for (let it=0; it<400; it++){
    const q = [[0,0,0],[0,0,0],[0,0,0]], r = [[0,0,0],[0,0,0],[0,0,0]];
    for (let j=0;j<3;j++){ const v = [0,1,2].map(i => A[i][j]);
      for (let k=0;k<j;k++){ r[k][j] = [0,1,2].reduce((s,i) => s + q[i][k]*A[i][j], 0); for (let i=0;i<3;i++) v[i] -= r[k][j]*q[i][k]; }
      r[j][j] = Math.hypot(...v); for (let i=0;i<3;i++) q[i][j] = v[i]/r[j][j]; }
    A = mmul(r,q);
  }
  return [0,1,2].map(i => A[i][i]).sort((a,b) => b - a);   // λ₁ (mais lento) ... λ₃
}
const LAM = eig3(Q.slice(0,3).map(r => r.slice(0,3)));
const HL = LAM.map(l => Math.LN2/(-l));
/* semigrupo: P(2)[A,D] = Σ_k P(1)[A,k]·P(1)[k,D] */
const TERMS = [0,1,2,3].map(k => P1[0][k]*P1[k][3]), PAD2 = TERMS.reduce((x,y) => x+y, 0);
const SGERR = Math.max(...mmul(P1,P1).map((r,i) => Math.max(...r.map((v,j) => Math.abs(v - P2[i][j])))));
/* PD marginal e lifetime do rating B */
const FB = Array.from({length:11}, (_,t) => t === 0 ? 0 : PD(1,t)), MB = FB.slice(1).map((v,i) => v - FB[i]);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const sup = v => String(v).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

DL.model({
  id:'calc5', name:'Cálculo V', full:'Migração de rating: gerador Q e exponencial de matriz', year:1997,
  authors:'Robert A. Jarrow, David Lando & Stuart M. Turnbull', venue:'Review of Financial Studies',
  fam:'m5', tipo:'rep', apps:['tab'],
  summary:'A migração de rating em tempo contínuo é uma EDO linear: P′ = PQ. Sua solução e^(Qt) transforma um gerador anual em PD para qualquer horizonte: o rating B chega a 15,1% de PD em cinco anos.',
  diaTitle:'gerador Q, autovalores, exponencial de matriz, curva de PD, semigrupo e PD lifetime',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const heat = (x, y, cell, gap, M, o) => D.grid(Object.assign({x, y, rows:4, cols:4, cell, gap, badge:false, vals:(i,j) => M[i][j]}, o, {nums:false}))
      + (o.fmt ? Array.from({length:16}, (_,q) => { const i = Math.floor(q/4), j = q%4; return D.txt(x+j*(cell+gap)+cell/2, y+i*(cell+gap)+cell/2+4, o.fmt(0,i,j), {c:'tmb', s:o.s, n:o.n, size:11}); }).join('') : '');
    /* P2: modos */
    const MX = t => 372 + 11*t, MY = v => 206 - 130*v;
    /* P4: PD */
    const TX = t => 56 + 23.4*t, TY = v => 476 - 110*v/.6;
    const SC = [DL.SER[0], DL.SER[2], DL.SER[4]];
    /* P6: PD marginal */
    const mx = .04, mbw = (240 - 9*3)/10, mX = i => 668 + i*(mbw+3) + mbw/2;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'GERADOR Q · INTENSIDADES (% A.A.)',s:0,n:0,hot:[0]})}
    ${NM.map((t,j) => D.txt(100+j*36,64,'→'+t,{c:'tm',s:0,n:0,size:10.5})).join('')}
    ${NM.map((t,i) => D.txt(78,94+i*36,t,{c:'tmb',a:'end',s:0,n:0,size:12})).join('')}
    ${heat(84,72,34,2,Q,{s:0,n:0,nums:true,fmt:(v,i,j) => f(100*Q[i][j],1),vals:(i,j) => i===j ? 0 : Math.min(.5,Q[i][j]/.12*.5)})}
    ${[0,1,2,3].map(i => D.txt(236,94+i*36,'Σ = 0',{c:'tm',a:'start',s:0,n:0,size:10.5})).join('')}
    ${D.txt(165,232,'Qᵢⱼ ≥ 0 (i ≠ j) · Qᵢᵢ = −Σⱼ Qᵢⱼ',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,250,'D é absorvente: a linha D é toda zero',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(165,268,'permanência em A: 1/0,08 = 12,5 anos',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'AUTOVALORES · MODOS e^(λt)',s:1,n:1,hot:[1]})}
    ${hline(366,596,206,1)}${D.curve('M370 70 L370 206',{s:1,n:1,col:'#7d8b9b',w:1.2})}
    ${[0,.5,1].map(v => D.txt(364,MY(v)+4,f(v,1),{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${[0,5,10,15,20].map(t => D.txt(MX(t),220,String(t),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(596,234,'anos t',{c:'t2',a:'end',s:1,n:1,size:10.5})}
    ${LAM.map((l,k) => D.curve(path(Array.from({length:41}, (_,i) => [MX(i*.5), MY(Math.exp(l*i*.5))])),{s:1,n:1,col:SC[k],w:2.4})).join('')}
    ${LAM.map((l,k) => D.curve(`M345 ${[246,258,270][k]-4} L359 ${[246,258,270][k]-4}`,{s:1,n:1,col:SC[k],w:3}) + D.txt(366,[246,258,270][k],'λ'+['₁','₂','₃'][k]+' = '+f(l,3)+' · meia-vida '+f(HL[k],1)+' a',{c:k===0?'tmb':'tm',a:'start',s:1,n:1,hot:k===0?[1]:[],size:11})).join('')}
    ${D.txt(560,92,'e^(λt)',{c:'t2',s:1,n:1,size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'EXPONENCIAL DE MATRIZ · P(1)',s:2,n:2,hot:[2]})}
    ${NM.map((t,j) => D.txt(718+j*38,64,'→'+t,{c:'tm',s:2,n:2,size:10.5})).join('')}
    ${NM.map((t,i) => D.txt(696,92+i*38,t,{c:'tmb',a:'end',s:2,n:2,size:12})).join('')}
    ${heat(702,70,36,2,P1,{s:2,n:2,nums:true,fmt:(v,i,j) => f(100*P1[i][j],1),vals:(i,j) => .5*Math.sqrt(P1[i][j])})}
    ${[0,1,2,3].map(i => D.txt(860,92+i*38,'Σ = 100',{c:'tm',a:'start',s:2,n:2,size:10.5})).join('')}
    ${D.txt(795,234,'P(t) = Σ (Qt)ᵏ/k! · P(1) em %',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,252,'t = 10: ‖Qt‖ = '+f(X10.nrm,1)+' → ÷2'+sup(X10.s)+', '+X10.s+' quadraturas',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(795,268,'linhas somam 100% · D permanece em D',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'CURVA DE PD · COLUNA D DE P(t)',s:3,n:3,hot:[3]})}
    ${hline(48,296,476,3)}${D.curve('M52 360 L52 476',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${[0,.2,.4,.6].map(v => D.txt(46,TY(v)+4,String(Math.round(100*v))+'%',{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[0,5,10].map(t => D.txt(TX(t),490,String(t),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(172,503,'horizonte t (anos)',{c:'t2',s:3,n:3,size:10.5})}
    ${[0,1,2].map(k => D.curve(path(Array.from({length:41}, (_,i) => [TX(i*.25), TY(i === 0 ? 0 : PD(k,i*.25))])),{s:3,n:3,col:SC[k],w:2.4})).join('')}
    ${[0,1,2].map(k => `<g class="bx" ${D.dat({s:3,n:3,hot:[]})}><circle cx="${TX(5).toFixed(1)}" cy="${TY(PD(k,5)).toFixed(1)}" r="3.8"/></g>` + D.txt(TX(10)-4,TY(PD(k,10))-6,NM[k]+' '+pc(PD(k,10)),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${D.txt(165,522,'PD'+sb('','i')+'(t) = [e^(Qt)]'+sb('','iD')+' · 5 anos (pontos):',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,540,'A '+pc(PD(0,5))+' · B '+pc(PD(1,5))+' · C '+pc(PD(2,5)),{c:'t2',s:3,n:3,hot:[3]})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'SEMIGRUPO · P(2) = P(1)·P(1)',s:4,n:4,hot:[4]})}
    ${heat(348,334,17,1,P1,{s:4,n:4,vals:(i,j) => Math.min(1,Math.sqrt(P1[i][j]))})}
    ${D.op({x:431,y:370,r:9,t:'×',s:4,n:4})}
    ${heat(443,334,17,1,P1,{s:4,n:4,vals:(i,j) => Math.min(1,Math.sqrt(P1[i][j]))})}
    ${D.op({x:526,y:370,r:9,t:'=',s:4,n:4})}
    ${heat(538,334,17,1,P2,{s:4,n:4,vals:(i,j) => Math.min(1,Math.sqrt(P2[i][j]))})}
    ${D.txt(384,420,'P(1)',{c:'tm',s:4,n:4,size:11})}${D.txt(479,420,'P(1)',{c:'tm',s:4,n:4,size:11})}${D.txt(574,420,'P(2)',{c:'tm',s:4,n:4,size:11})}
    ${D.txt(480,444,'P'+sb('','AD')+'(2) = Σ'+sb('','k')+' P'+sb('','Ak')+'(1)·P'+sb('','kD')+'(1)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,462,TERMS.slice(0,2).map(v => f(v,4)).join(' + ')+' +',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(480,478,TERMS.slice(2).map(v => f(v,4)).join(' + ')+' = '+f(PAD2,4),{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(480,500,'e^(2Q) direto: '+f(P2[0][3],4)+' · dif. '+(SGERR < 1e-12 ? '< 10⁻¹²' : SGERR.toExponential(1)),{c:'t2',s:4,n:4})}
    ${D.txt(480,520,'P(s+t) = P(s)·P(t): qualquer horizonte',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,538,'nem toda matriz anual tem gerador (imersão)',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'PD LIFETIME · RATING B (IFRS 9)',s:5,n:5,hot:[5]})}
    ${hline(664,916,452,5)}
    ${D.bars({x:668,y:350,w:240,h:102,vals:MB,max:mx,gap:3,s:5,n:5,labels:MB.map((_,i) => String(i+1)),lsize:10,cols:i => i < 5 ? 'var(--bc)' : '#b7c0cb'})}
    ${MB.map((v,i) => D.txt(mX(i),452-102*v/mx-4,f(100*v,1),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(795,342,'PD marginal por ano (%) · estágio 2: ano 1 a 5',{c:'t2',s:5,n:5,size:10.5})}
    ${D.brace({x1:668,x2:668+5*(mbw+3)-3,y:472,label:'lifetime 5 a',s:5,n:5,hot:[5]})}
    ${D.txt(795,516,'PD marginal = F(t) − F(t−1)',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,531,'F(5) = '+pc(FB[5],2)+' · F(10) = '+pc(FB[10],1),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,545,'pico marginal: '+f(100*Math.max(...MB),1)+'% no ano '+(MB.indexOf(Math.max(...MB))+1),{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Gerador Q', d:'$Q$: intensidades a.a.', cap:'Uma matriz de migração em tempo contínuo é um gerador Q: fora da diagonal, as intensidades de passar de um rating a outro; na diagonal, menos a soma da linha. D é absorvente. De A, a saída é 8% ao ano.',
      ex:'Q_{AA}=-(0{,}07+0{,}008+0{,}002)=-0{,}08'},
    {t:'Estabilidade', d:'$\\lambda_i(Q)\\le0$', cap:`Os autovalores do bloco transiente são ${f(LAM[0],3)}, ${f(LAM[1],3)} e ${f(LAM[2],3)}, todos negativos, mais o zero do default. Cada modo decai como e^(λt): a massa sai de A, B e C e termina em D; o mais lento tem meia-vida de ${f(HL[0],0)} anos.`,
      ex:'e^{10\\lambda_1}=e^{'+tx(10*LAM[0],3)+'}='+tx(Math.exp(10*LAM[0]),2)+';\\ \\ t_{1/2}='+tx(HL[0],1)+'\\text{ anos}'},
    {t:'Exponencial de matriz', d:'$P(t)=e^{Qt}$', cap:`A equação progressiva de Kolmogorov P′ = PQ, com P(0) = I, tem solução P(t) = e^(Qt) = Σ (Qt)ᵏ/k!. Calculada por escala e quadratura, P(1) mantém A em A com ${pc(P1[0][0])} e leva A a default com ${pc(P1[0][3],2)}.`,
      ex:'P_{AD}(1)='+tx(P1[0][3],4)+';\\ \\ \\textstyle\\sum_jP_{Aj}(1)='+tx(P1[0].reduce((x,y) => x+y, 0),2)},
    {t:'Curva de PD', d:'$PD_i(t)=[e^{Qt}]_{iD}$', cap:`A coluna D de P(t) é a PD acumulada: em 5 anos, ${pc(PD(0,5))} para A, ${pc(PD(1,5))} para B e ${pc(PD(2,5))} para C; em 10 anos, ${pc(PD(0,10))}, ${pc(PD(1,10))} e ${pc(PD(2,10))}. A chega a D por caminhos indiretos, como A→B→C→D.`,
      ex:'PD_B(5)='+tx(100*PD(1,5),2)+'\\%;\\ \\ PD_B(10)='+tx(100*PD(1,10),1)+'\\%'},
    {t:'Semigrupo', d:'$P(s+t)=P(s)\\,P(t)$', cap:`Como e^(Q(s+t)) = e^(Qs)·e^(Qt), a matriz de 2 anos é a de 1 ano ao quadrado: P_AD(2) = Σₖ P_Ak(1)·P_kD(1) = ${f(PAD2,4)}. A mesma Q serve para qualquer horizonte, até frações de ano.`,
      ex:'P_{AD}(2)='+TERMS.map(v => tx(v,4)).join('+')+'='+tx(PAD2,4)},
    {t:'PD lifetime', d:'$F(t)-F(t-1)$ por ano', cap:`No IFRS 9, um contrato B em estágio 2 provisiona pela vida toda. A PD marginal por ano sai de P(t): ${pc(MB[0])} no 1º ano, pico de ${pc(Math.max(...MB))} no 5º; a PD acumulada em 5 anos é ${pc(FB[5])}.`,
      ex:'F_B(5)=\\textstyle\\sum_{t=1}^{5}\\big[F_B(t)-F_B(t-1)\\big]='+tx(100*FB[5],2)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'Q_{ij}\\ge0\\ (i\\ne j),\\qquad Q_{ii}=-\\sum_{j\\ne i}Q_{ij}', lbl:'gerador: intensidades de migração, linhas somam zero'},
    {n:1, tex:'e^{Q_{TT}t}x_0\\to0\\iff\\operatorname{Re}\\lambda_i(Q_{TT})\\lt0', lbl:'estabilidade do bloco transiente (autovalores)'},
    {n:2, tex:'P^{\\prime}(t)=P(t)\\,Q,\\quad P(0)=I\\;\\Rightarrow\\;P(t)=e^{Qt}=\\sum_{k\\ge0}\\frac{(Qt)^k}{k!}', lbl:'equação de Kolmogorov e exponencial de matriz'},
    {n:3, tex:'\\mathrm{PD}_i(t)=\\big[e^{Qt}\\big]_{i,D}', lbl:'PD acumulada: estrutura a termo do default'},
    {n:4, tex:'P(s+t)=P(s)\\,P(t)', lbl:'propriedade de semigrupo'},
    {n:5, tex:'\\mathrm{PD}^{\\text{marg}}_t=F_i(t)-F_i(t-1),\\quad F_i=\\mathrm{PD}_i', lbl:'PD marginal; lifetime = F(T)'}
  ],
  charts:[
    {name:'PD acumulada por rating', prov:'calc', note:'Coluna D de e^(Qt) para o gerador do diagrama, de 0 a 10 anos. A PD do rating A acelera com o tempo; a do C satura, porque a massa restante já é pequena.',
      fn: api => { const ts = Array.from({length:41}, (_,i) => i*.25);
        return DL.C.lines({xmin:0, xmax:10, ymin:0, ymax:65, xl:'horizonte (anos)', yl:'PD acumulada (%)', xt:[0,2,4,6,8,10], yt:[0,10,20,30,40,50,60], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%', endLabels:false,
          series:[0,1,2].map(k => ({name:'Rating '+NM[k], pts:ts.map(t => [t, t === 0 ? 0 : 100*PD(k,t)]), col:SC0[k], w:2.6})), dur:2400})(api); }},
    {name:'Migração a partir de A', prov:'calc', note:'Linha A de e^(Qt): probabilidade de estar em cada rating depois de t anos, partindo de A. A massa migra para os ratings piores e, devagar, para D (absorvente).',
      fn: api => { const ts = Array.from({length:41}, (_,i) => i*.25);
        return DL.C.lines({xmin:0, xmax:10, ymin:0, ymax:100, xl:'horizonte (anos)', yl:'probabilidade (%)', xt:[0,2,4,6,8,10], yt:[0,20,40,60,80,100], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%', endLabels:false,
          series:[0,1,2,3].map(k => ({name:'em '+NM[k], pts:ts.map(t => [t, 100*Pt(t)[0][k]]), col:[DL.SER[0],DL.SER[2],DL.SER[4],DL.SER[1]][k], w:k===0?2.6:2})), dur:2400})(api); }}
  ],
  cards:{
    oque:'A migração de rating em tempo contínuo é um sistema linear x′ = xQ: a solução e^(Qt) dá a matriz de transição e a PD acumulada para qualquer horizonte.',
    intuicao:'Uma taxa de saída por ano vira, pela exponencial de matriz, a probabilidade de estar em cada rating depois de t anos, inclusive caminhos indiretos como A→B→C→D.',
    quando:'PD lifetime no IFRS 9, estrutura a termo de crédito por rating, precificação de risco de migração e cenários com Q condicionado à economia.',
    limite:'Nem toda matriz empírica tem gerador válido (problema de imersão); migrações têm memória e dependem do ciclo, que o modelo markoviano homogêneo ignora.',
    custo:'Exponencial por escala e quadratura: O(n³ log ‖Qt‖) por horizonte; para n = 4, microssegundos. Em Spark, uma UDF por horizonte ou álgebra matricial colunar.'
  },
  refs:[
    {k:'paper', t:'Jarrow, R. A.; Lando, D.; Turnbull, S. M. (1997). A Markov Model for the Term Structure of Credit Risk Spreads. Review of Financial Studies, 10(2), 481–523.', u:'https://doi.org/10.1093/rfs/10.2.481'},
    {k:'paper', t:'Israel, R. B.; Rosenthal, J. S.; Wei, J. Z. (2001). Finding Generators for Markov Chains via Empirical Transition Matrices, with Applications to Credit Ratings. Mathematical Finance, 11(2), 245–265.', u:'https://doi.org/10.1111/1467-9965.00114'},
    {k:'paper', t:'Kolmogorov, A. N. (1931). Über die analytischen Methoden in der Wahrscheinlichkeitsrechnung. Mathematische Annalen, 104, 415–458.', u:'https://doi.org/10.1007/BF01457949'},
    {k:'read', t:'Norris, J. R. (1997). Markov Chains. Cambridge University Press.'}
  ],
  books:[]
});
const SC0 = [DL.SER[0], DL.SER[2], DL.SER[4]];
})();
