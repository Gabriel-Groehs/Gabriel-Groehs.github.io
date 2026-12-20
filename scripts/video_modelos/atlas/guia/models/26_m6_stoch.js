/* Processos Estocásticos (guia, cap. 26) — migração de rating como cadeia de Markov com default absorvente.
   Gerador Q (taxas anuais, 4 ratings vivos + D), P = e^Q (exponencial de matriz por escala e quadrados), P^n, PD acumulada,
   matriz fundamental (I − L)^-1 e intensidade de default por rating (processo de Cox: spread ≈ λ·LGD, LGD = 45%).
   Conferido em Python (numpy, expm própria): P(BB→D, 1 a) = 2,07%, P²(BB→D) = 4,57%, PD_BB(5) = 13,32%, PD_BB(10) = 28,18%,
   E[τ_BB] = 29,36 anos, P(1/4)(BB→D) = 0,469%, hazard BB: 1,80% (t=0) → 3,89% (t=10). Matriz ilustrativa, não de agência. */
(function(){
const ST = ['A','BBB','BB','B','D'], LV = 4, NS = 5;
const QR = [[0,.08,.01,.003,.001],[.03,0,.09,.012,.004],[.002,.05,0,.10,.018],[0,.005,.06,0,.09],[0,0,0,0,0]];
const Q = QR.map((r,i) => r.map((v,j) => i===j ? -r.reduce((a,b)=>a+b,0) : v));
const eye = n => Array.from({length:n}, (_,i) => Array.from({length:n}, (_,j) => i===j ? 1 : 0));
const mm = (A,B) => A.map(r => B[0].map((_,j) => r.reduce((s,v,k) => s + v*B[k][j], 0)));
const ms = (A,c) => A.map(r => r.map(v => v*c));
const ma = (A,B) => A.map((r,i) => r.map((v,j) => v + B[i][j]));
const expm = M => { const nrm = Math.max(...M.map(r => r.reduce((s,v)=>s+Math.abs(v),0))), k = Math.max(0, Math.ceil(Math.log2(Math.max(nrm,1e-9)))+4);
  const A = ms(M, 1/Math.pow(2,k)); let E = eye(M.length), T = eye(M.length);
  for (let i=1;i<=24;i++){ T = ms(mm(T,A), 1/i); E = ma(E,T); } for (let i=0;i<k;i++) E = mm(E,E); return E; };
const P = expm(Q), P2 = mm(P,P), PQ = expm(ms(Q,.25));
const Pn = n => { let R = eye(NS); for (let i=0;i<n;i++) R = mm(R,P); return R; };
const PDn = (r,n) => Pn(n)[r][4];
const L = P.slice(0,LV).map(r => r.slice(0,LV));
const inv = A => { const n = A.length, M = A.map((r,i) => r.concat(eye(n)[i]));
  for (let c=0;c<n;c++){ let p = c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c],M[p]] = [M[p],M[c]];
    const d = M[c][c]; M[c] = M[c].map(v => v/d); for (let r=0;r<n;r++) if (r!==c){ const f = M[r][c]; M[r] = M[r].map((v,j) => v - f*M[c][j]); } }
  return M.map(r => r.slice(n)); };
const IL = L.map((r,i) => r.map((v,j) => (i===j?1:0) - v)), NM = inv(IL), ET = NM.map(r => r.reduce((a,b)=>a+b,0));
const BB = 2, LGD = .45; const LAMB = Q[BB][4];
const hz = t => { const Pt = expm(ms(Q,t)), PQt = mm(Pt,Q); return PQt[BB][4]/(1-Pt[BB][4]); };
const HZ = Array.from({length:21}, (_,i) => [i*.5, hz(i*.5)]);
const SPR = LAMB*LGD*1e4;
const sumP2 = ST.map((_,k) => P[BB][k]*P[k][4]);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const px = (v, d=2) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'stoch', name:'Processos Estocásticos', full:'Migração de rating: cadeia de Markov com default absorvente', year:1997,
  authors:'Robert Jarrow, David Lando & Stuart Turnbull', venue:'Review of Financial Studies',
  fam:'m6', tipo:'gen', apps:['tab'],
  summary:'O rating migra como cadeia de Markov e o default é absorvente: P^n dá a PD acumulada em qualquer horizonte. Um BB tem 2,07% em 1 ano, 13,3% em 5 e 28,2% em 10, e o gerador Q leva a matriz a trimestres.',
  diaTitle:'gerador Q, matriz de migração P, Chapman–Kolmogorov, PD acumulada e intensidade',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    /* matriz com números: grade (intensidade) + texto sobreposto escuro */
    const mat = (x, y, rows, cols, cs, M, fmt, o) => {
      let r = D.grid(Object.assign({x, y, rows, cols, cell:cs, gap:2, vals:(i,j) => Math.pow(Math.abs(M[i][j]), .35), opf:v => .06 + .5*v}, o));
      for (let i=0;i<rows;i++) for (let j=0;j<cols;j++)
        r += D.txt(x + j*(cs+2) + cs/2, y + i*(cs+2) + cs/2 + 4, fmt(M[i][j], i, j), {c:'tmb', size:o.fs||11, s:o.s, n:o.n, hot:[]});
      return r;
    };
    const cl = (x, y, cs, cols, labs, o) => labs.map((t,j) => D.txt(x + j*(cs+2) + cs/2, y, t, Object.assign({c:'tm', size:10.5}, o))).join('');
    const rl = (x, y, cs, labs, o) => labs.map((t,i) => D.txt(x, y + i*(cs+2) + cs/2 + 4, t, Object.assign({c:'tm', a:'end', size:10.5}, o))).join('');
    /* P3: PD acumulada */
    const TX = n => 692 + 21*n, TY = v => 200 - 140*v/.6;
    const curvePD = r => path(Array.from({length:11}, (_,n) => [TX(n), TY(PDn(r,n))]));
    /* P6 */
    const HX = t => 812 + 11*t, HY = v => 452 - 1200*v;
    const bmax = .1;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'MIGRAÇÃO · P = e^Q · 1 ANO (%)',s:0,n:0,hot:[0]})}
    ${cl(64,56,34,5,ST,{s:0,n:0})}${rl(58,64,34,ST,{s:0,n:0})}
    ${mat(64,64,5,5,34,P,v => f(100*v,1),{s:0,n:0})}
    ${D.txt(272,56,'Σ',{c:'tm',s:0,n:0,size:10.5})}${P.map((r,i) => D.txt(272,64+i*36+21,f(100*r.reduce((a,b)=>a+b,0),0),{c:'tm',s:0,n:0,size:10.5})).join('')}
    ${D.curve(`M62 ${64+2*36-1} L246 ${64+2*36-1} L246 ${64+3*36-1} L62 ${64+3*36-1} Z`,{s:0,n:0,w:2})}
    ${D.txt(165,262,'linha BB: de onde sai o default',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'CHAPMAN–KOLMOGOROV · P² (%)',s:1,n:1,hot:[1]})}
    ${cl(379,56,34,5,ST,{s:1,n:1})}${rl(373,64,34,ST,{s:1,n:1})}
    ${mat(379,64,5,5,34,P2,v => f(100*v,1),{s:1,n:1})}
    ${D.curve(`M377 ${64+2*36-1} L561 ${64+2*36-1} L561 ${64+3*36-1} L377 ${64+3*36-1} Z`,{s:1,n:1,w:2})}
    ${D.txt(480,254,'BB→D em 2 anos = Σₖ p(BB,k)·p(k,D)',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,270,sumP2.map(v => f(100*v,2)).join(' + ')+' = '+pc(P2[BB][4],2),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PD ACUMULADA · ÚLTIMA COLUNA DE Pⁿ',s:2,n:2,hot:[2]})}
    ${hline(692,902,200,2)}${D.curve(`M692 56 L692 200`,{s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${[[0,'0%'],[.3,'30%'],[.6,'60%']].map(([v,t]) => D.txt(686,TY(v)+4,t,{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${[0,5,10].map(n => D.txt(TX(n),214,String(n),{c:'tm',s:2,n:2,size:10})).join('')}
    ${[0,1,2,3].map(r => D.curve(curvePD(r),{s:2,n:2,col:DL.SER[r === 3 ? 4 : r],w:2.4})).join('')}
    ${[0,1,2,3].map(r => D.txt(TX(10)-3,TY(PDn(r,10))-5,ST[r],{c:'tmb',a:'end',s:2,n:2,size:11})).join('')}
    ${[1,2,5,10].map(n => `<g class="bx" ${D.dat({s:2,n:2})}><circle cx="${TX(n)}" cy="${TY(PDn(BB,n)).toFixed(1)}" r="3.6"/></g>`).join('')}
    ${D.txt(795,232,'horizonte n (anos)',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,252,'BB: '+[1,2,5,10].map(n => f(100*PDn(BB,n),n<5?2:1)+'%').join(' · '),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,268,'n = 1, 2, 5, 10 · D absorve tudo',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'TEMPO ATÉ O DEFAULT · (I − L)⁻¹',s:3,n:3,hot:[3]})}
    ${cl(56,342,28,4,ST.slice(0,4),{s:3,n:3})}${rl(50,350,28,ST.slice(0,4),{s:3,n:3})}
    ${mat(56,350,4,4,28,NM,v => f(v,1),{s:3,n:3,fs:10.5})}
    ${D.curve(`M54 ${350+2*30-1} L172 ${350+2*30-1} L172 ${350+3*30-1} L54 ${350+3*30-1} Z`,{s:3,n:3,w:2})}
    ${D.txt(186,342,'Σ = E[τ]',{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${ET.map((v,i) => `<rect class="grx" x="186" y="${352+i*30}" width="${(v/50*74).toFixed(1)}" height="20" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3,hot:i===BB?[3]:[]})}/>` + D.txt(186+v/50*74+4,367+i*30,f(v,1),{c:'tmb',a:'start',s:3,n:3,size:11})).join('')}
    ${D.txt(165,486,'N(i,j) = anos esperados em j partindo de i',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,506,'E[τ_BB] = '+ET[BB].toFixed(2).replace('.',',')+' anos até o default',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,524,'L: bloco dos ratings vivos de P',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,540,'horizonte médio ≫ PD de 1 ano',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'GERADOR Q · P(t) = exp(tQ) · % a.a.',s:4,n:4,hot:[4]})}
    ${cl(379,342,32,5,ST,{s:4,n:4})}${rl(373,350,32,ST.slice(0,4),{s:4,n:4})}
    ${mat(379,350,4,5,32,Q.slice(0,4),v => (v<0?'−':'')+Math.abs(100*v).toFixed(1).replace('.',','),{s:4,n:4,fs:10.5})}
    ${D.bars({x:560,y:372,w:50,h:72,vals:[PQ[BB][4],P[BB][4],P2[BB][4]],max:P2[BB][4],gap:5,s:4,n:4,labels:['¼','1','2'],vlabels:[f(100*PQ[BB][4],2),f(100*P[BB][4],2),f(100*P2[BB][4],2)]})}
    ${D.txt(585,358,'BB→D (%)',{c:'t2',s:4,n:4,size:10.5})}${D.txt(585,470,'t (anos)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,494,'q_ii = −Σ q_ij · linhas somam 0',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,512,'P(t) = Σ (tQ)ᵏ/k! · P(1) = e^Q do painel 1',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,530,'trimestre: P(¼)[BB→D] = '+pc(PQ[BB][4],3),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,545,'horizonte fracionário só existe via Q',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'INTENSIDADE DE DEFAULT · COX',s:5,n:5,hot:[5]})}
    ${D.bars({x:674,y:350,w:112,h:100,vals:Q.slice(0,4).map(r => r[4]),max:bmax,gap:6,s:5,n:5,labels:ST.slice(0,4),vlabels:Q.slice(0,4).map(r => f(100*r[4],1)),cols:i => i===BB ? 'var(--bc)' : '#b7c0cb'})}
    ${D.txt(730,340,'λ = q(i, D) (% a.a.)',{c:'t2',s:5,n:5,size:10.5})}
    ${hline(812,926,452,5)}${D.curve(`M812 392 L812 452`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${D.curve(`M812 ${HY(LAMB)} L926 ${HY(LAMB)}`,{c:'dash',s:5,n:5,w:1.4})}
    ${D.curve(path(HZ.map(p => [HX(p[0]), HY(p[1])])),{s:5,n:5,w:2.6})}
    ${D.txt(806,HY(.04)+4,'4%',{c:'tm',a:'end',s:5,n:5,size:10})}${D.txt(806,HY(.02)+4,'2%',{c:'tm',a:'end',s:5,n:5,size:10})}
    ${[0,5,10].map(t => D.txt(HX(t),466,String(t),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(870,340,'hazard BB ao longo do tempo',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,486,'S(t) = E[exp(−∫λₛ ds)] · PD = 1 − S',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,504,'h(0) = '+pc(HZ[0][1],2)+' → h(10) = '+pc(HZ[20][1],2),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,522,'spread ≈ λ·LGD = '+pc(LAMB,2)+' · '+Math.round(LGD*100)+'% = '+Math.round(SPR)+' bp',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,540,'λ muda com o rating: intensidade aleatória',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Matriz de migração', d:'$P=e^{Q},\\ \\sum_j p_{ij}=1$', cap:`Cada linha de P é a distribuição do rating daqui a um ano, e D é <b>absorvente</b>: quem chega lá não sai. Um BB fica BB com ${pc(P[BB][2],1)} e vai a default com ${pc(P[BB][4],2)}; as linhas somam 100%.`,
      ex:'p_{BB,D}='+px(P[BB][4],2)+';\\ \\ \\sum_j p_{BB,j}=100\\%'},
    {t:'Chapman–Kolmogorov', d:'$P^{(m+n)}=P^{(m)}P^{(n)}$', cap:`Horizontes se compõem por multiplicação de matrizes: P² é a matriz de dois anos. Para um BB, o default em dois anos soma os caminhos via cada rating, e dá <b>${pc(P2[BB][4],2)}</b>, mais que o dobro de 1 ano por causa do rebaixamento.`,
      ex:'p^{(2)}_{BB,D}=\\sum_k p_{BB,k}\\,p_{k,D}='+px(P2[BB][4],2)},
    {t:'PD acumulada', d:'$PD_i(n)=[(I-L^n)\\mathbf 1]_i$', cap:`Com P em blocos [L r; 0 1], a PD em n anos é a última coluna de Pⁿ. O BB acumula ${pc(PDn(BB,5),1)} em 5 anos e <b>${pc(PDn(BB,10),1)}</b> em 10, bem mais que a soma simples de PDs anuais.`,
      ex:'PD_{BB}(5)='+px(PDn(BB,5),1)+';\\ \\ PD_{BB}(10)='+px(PDn(BB,10),1)},
    {t:'Tempo até o default', d:'$E[\\tau]=(I-L)^{-1}\\mathbf 1$', cap:`A matriz fundamental N = (I − L)⁻¹ conta os anos esperados em cada rating antes de absorver. A soma da linha BB dá <b>${f(ET[BB],1)} anos</b> até o default, contra ${f(ET[0],1)} para o A.`,
      ex:'E[\\tau_{BB}]=\\sum_j N_{BB,j}='+tx(ET[BB],1)+'\\ \\text{anos}'},
    {t:'Gerador e trimestre', d:'$P(t)=e^{tQ}$', cap:`O gerador Q guarda as taxas anuais de migração, com linhas somando zero, e e^{tQ} entrega qualquer horizonte. O BB tem ${pc(PQ[BB][4],3)} de default em um trimestre, algo que P sozinha não permite.`,
      ex:'P(\\tfrac14)_{BB,D}='+px(PQ[BB][4],3)+';\\ \\ P(1)=e^{Q}'},
    {t:'Intensidade de default', d:'$S(t)=E[e^{-\\int\\lambda}]$', cap:`O default é o primeiro salto de um processo de Cox, com intensidade λ = q(i, D) que muda com o rating. O hazard do BB sobe de ${pc(HZ[0][1],2)} para ${pc(HZ[20][1],2)} em 10 anos, e o spread é ≈ λ·LGD.`,
      ex:'s\\approx\\lambda\\cdot LGD='+px(LAMB,2)+'\\cdot45\\%='+Math.round(SPR)+'\\ \\mathrm{bp}', ms:5400}
  ],
  fm:[
    {n:0, tex:'P=e^{Q},\\qquad \\textstyle\\sum_{j}p_{ij}=1,\\quad p_{DD}=1', lbl:'matriz de migração a partir do gerador; D absorvente'},
    {n:1, tex:'P^{(m+n)}=P^{(m)}\\,P^{(n)}=P^{m+n}', lbl:'Chapman–Kolmogorov: horizontes se compõem'},
    {n:1, tex:'p^{(2)}_{ij}=\\sum_{k}p_{ik}\\,p_{kj}', lbl:'dois anos: soma dos caminhos pelo rating intermediário k'},
    {n:2, tex:'P^{n}=\\begin{pmatrix}L^{n}&(I-L^{n})\\mathbf 1\\\\0&1\\end{pmatrix}', lbl:'blocos: L vivos, última coluna = PD acumulada'},
    {n:3, tex:'E[\\tau_i]=\\big[(I-L)^{-1}\\mathbf 1\\big]_i', lbl:'tempo esperado até o default (matriz fundamental)'},
    {n:4, tex:'P(t)=e^{tQ}=\\sum_{k\\ge0}\\frac{(tQ)^{k}}{k!}', lbl:'exponencial de matriz: qualquer horizonte'},
    {n:4, tex:'q_{ii}=-\\textstyle\\sum_{j\\ne i}q_{ij}', lbl:'linhas do gerador somam zero'},
    {n:5, tex:'S(t)=E\\big[e^{-\\int_0^t\\lambda_s\\,ds}\\big]', lbl:'sobrevivência de Cox: PD = 1 − S'},
    {n:5, tex:'s\\approx\\lambda\\cdot LGD', lbl:'triângulo de crédito (neutro ao risco)'}
  ],
  charts:[
    {name:'PD acumulada por rating', prov:'calc', note:'Última coluna de Pⁿ, com P = e^Q da matriz ilustrativa do diagrama (não é matriz de agência). Ratings piores acumulam rápido e depois desaceleram; os bons acumulam de forma convexa.',
      fn: api => DL.C.lines({xmin:0, xmax:10, ymin:0, ymax:.6, xl:'horizonte n (anos)', yl:'PD acumulada', xt:[0,2,4,6,8,10], yt:[0,.1,.2,.3,.4,.5,.6], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,2)+'%', endLabels:false,
        series:[0,1,2,3].map(r => ({name:ST[r], pts:Array.from({length:11}, (_,n) => [n, PDn(r,n)]), col:DL.SER[r === 3 ? 4 : r], w:2.4})), dur:2400})(api)},
    {name:'Hazard do BB × intensidade constante', prov:'calc', note:'h(t) = [P(t)Q]_{BB,D} / (1 − PD_BB(t)), com a mesma Q do diagrama. O BB começa em 1,80% e sobe a 3,89% em 10 anos, porque sobreviventes migram para ratings piores.',
      fn: api => DL.C.lines({xmin:0, xmax:10, ymin:0, ymax:.05, xl:'tempo (anos)', yl:'hazard (a.a.)', xt:[0,2,4,6,8,10], yt:[0,.01,.02,.03,.04,.05], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,2)+'%', endLabels:false,
        series:[{name:'hazard do BB (Markov)', pts:HZ, col:DL.SER[0], w:2.6},{name:'λ constante = q(BB, D)', pts:[[0,LAMB],[10,LAMB]], col:DL.SER[1], dash:[5,4]}], dur:2400})(api)}
  ],
  cards:{
    oque:'Cadeias de Markov, processos de Poisson e de Cox e movimento browniano: a linguagem de migração de rating, intensidade de default e modelos estruturais.',
    intuicao:'P^n compõe horizontes, e o default é um poço: quem cai não volta. O gerador Q dá o mesmo processo em tempo contínuo e permite trimestres.',
    quando:'PD lifetime do IFRS 9, SICR por migração, CreditMetrics, spreads de CDS e CVA, perdas operacionais (Poisson composto) e barreiras de covenant.',
    limite:'A hipótese de Markov ignora o momentum de rating, e a matriz histórica é through-the-cycle. Matrizes de coorte podem não ter gerador exato (imersão).',
    custo:'Pⁿ e e^{tQ} custam O(S³ log n) por matriz com S estados; S é pequeno (8 ratings), então o gargalo é estimar Q com poucas transições raras.'
  },
  refs:[
    {k:'paper', t:'Jarrow, R. A.; Lando, D.; Turnbull, S. M. (1997). A Markov Model for the Term Structure of Credit Risk Spreads. Review of Financial Studies, 10(2), 481–523.', u:'https://doi.org/10.1093/rfs/10.2.481'},
    {k:'paper', t:'Lando, D.; Skødeberg, T. M. (2002). Analyzing Rating Transitions and Rating Drift with Continuous Observations. Journal of Banking & Finance, 26(2–3), 423–444.', u:'https://doi.org/10.1016/S0378-4266(01)00228-X'},
    {k:'paper', t:'Israel, R. B.; Rosenthal, J. S.; Wei, J. Z. (2001). Finding Generators for Markov Chains via Empirical Transition Matrices, with Applications to Credit Ratings. Mathematical Finance, 11(2), 245–265.', u:'https://doi.org/10.1111/1467-9965.00114'},
    {k:'read', t:'Lando, D. (1998). On Cox Processes and Credit Risky Securities. Review of Derivatives Research, 2, 99–120.', u:'https://doi.org/10.1007/BF01531332'}
  ],
  books:[]
});
})();
