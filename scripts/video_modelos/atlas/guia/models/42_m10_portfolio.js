/* Modelos de Carteira de Crédito (guia, cap. portfolio) — método central: modelo de limiar gaussiano de um fator (Vasicek/Gordy):
   da binomial independente à PD condicional, à perda no quantil de 99,9%, à correlação de default, às contribuições de Euler e à granularidade.
   Exemplo ILUSTRATIVO: carteira de R$ 1 bilhão em 1.000 devedores iguais de R$ 1 milhão (PD 2%, LGD 45%, correlação de ativos 12%);
   para a alocação de Euler, quatro segmentos (consignado, cartões, PME, corporate) na mesma carteira de R$ 1 bilhão.
   Tudo sai das contas abaixo (conferido em Python por quadratura independente). */
(function(){
const PD = .02, RHO = .12, N = 1000, LGD = .45, EADT = 1000, Q = .999;
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const C = ninv(PD), ZQ = ninv(1-Q);
const pz = (z, p=PD, r=RHO) => Phi((ninv(p)-Math.sqrt(r)*z)/Math.sqrt(1-r));
/* grade de quadratura do fator Z */
const ZG = Array.from({length:2001}, (_,i) => -7+14*i/2000), W0 = ZG.map(phi), WS = W0.reduce((s,v) => s+v, 0), ZW = W0.map(v => v/WS), PZ = ZG.map(z => pz(z));
const LF = [0]; for (let i=1;i<=1100;i++) LF.push(LF[i-1]+Math.log(i));
const lbin = (k, n, p) => LF[n]-LF[k]-LF[n-k]+k*Math.log(p)+(n-k)*Math.log(1-p);
const binP = (k, n, p) => Math.exp(lbin(k, n, p));
const mixP = (k, n) => { let s = 0; for (let i=0;i<ZG.length;i++){ const p = PZ[i]; if (p>1e-300) s += ZW[i]*binP(k, n, p); } return s; };
const qCount = (n, pmf) => { let c = 0; for (let k=0;k<=n;k++){ c += pmf(k); if (c >= Q) return k; } return n; };
const BIN = k => binP(k, N, PD), MIX = k => mixP(k, N);
const QB = qCount(N, BIN), QM = qCount(N, MIX);
const SDB = Math.sqrt(N*PD*(1-PD));
let m1 = 0, m2 = 0; for (let k=0;k<=260;k++){ const q = MIX(k); m1 += k*q; m2 += k*k*q; }
const SDM = Math.sqrt(m2-m1*m1);
/* taxa de default e perda no quantil (limite granular) */
const PQ = pz(ZQ), VARR = LGD*PQ, CAPR = LGD*(PQ-PD), CAPM = CAPR*EADT, EL0 = LGD*PD;
const P0 = pz(0);
/* correlação de default */
const RD = (r, p=PD) => { const c = ninv(p); let s = 0; for (let i=0;i<ZG.length;i++){ const q = Phi((c-Math.sqrt(r)*ZG[i])/Math.sqrt(1-r)); s += ZW[i]*q*q; } return (s-p*p)/(p*(1-p)); };
const RDS = [.05,.12,.24].map(r => RD(r));
/* densidade de Vasicek da taxa de default */
const dens = x => { const y = ninv(x), a = Math.sqrt(1-RHO); return Math.sqrt((1-RHO)/RHO)*Math.exp(-.5*Math.pow(a*y-C, 2)/RHO+.5*y*y); };
/* Euler por segmento (limite granular) */
const SEG = [['Consignado','Consig.',400,.035,.40,.04],['Cartões','Cartões',150,.12,.75,.04],['PME','PME',250,.05,.45,.12],['Corporate','Corp.',200,.012,.45,.22]];
const EU = SEG.map(([n,ab,e,p,l,r]) => { const pc = pz(ZQ,p,r); return {n, ab, e, el:e*l*p, v:e*l*pc, ce:e*l*(pc-p)}; });
const ELT = EU.reduce((s,u) => s+u.el, 0), CET = EU.reduce((s,u) => s+u.ce, 0), VT = EU.reduce((s,u) => s+u.v, 0);
/* granularidade */
const GN = [25,50,100,250,1000];
const QG = GN.map(n => qCount(n, k => mixP(k, n))/n);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

DL.model({
  id:'portfolio', name:'Modelos de Carteira', full:'Limiar gaussiano de um fator: PD condicional, perda de Vasicek, correlação de default, Euler e granularidade',
  year:2003, authors:'Michael Gordy · Oldřich Vasicek', venue:'Journal of Financial Intermediation (2003) · Risk (2002)',
  fam:'m10', tipo:'rep', apps:['tab'],
  summary:'Mil devedores de R$ 1 milhão com PD de 2%: independentes, o quantil de 99,9% é 35 defaults; com correlação de ativos de 12%, 149. A perda no quantil é 6,63% da EAD e o capital, R$ 57,3 milhões.',
  diaTitle:'binomial independente, limiar gaussiano e PD condicional, perda de Vasicek, correlação de default, contribuições de Euler e granularidade',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0: pmf em escala log */
    const X0 = k => 40+k/160*250, Y0 = v => 200-(Math.log10(Math.max(v,1e-6))+6)/5*118;
    const path0 = fn => 'M' + Array.from({length:81}, (_,i) => { const k = 2*i; return X0(k).toFixed(1)+' '+Y0(fn(k)).toFixed(1); }).join(' L');
    /* P1: PD condicional */
    const X1 = z => 355+(z+4)/8*230, Y1 = p => 200-p/.3*120;
    const path1 = 'M' + Array.from({length:81}, (_,i) => { const z = -4+i*.1; return X1(z).toFixed(1)+' '+Y1(pz(z)).toFixed(1); }).join(' L');
    /* P2: densidade */
    const X2 = x => 672+x/.25*236;
    const xs2 = Array.from({length:100}, (_,i) => .0025*(i+1)), dmax = Math.max(...xs2.map(dens));
    const Y2 = d => 200-Math.min(d/dmax,1)*112;
    /* P4 */
    const shares = EU.flatMap(u => [100*u.el/ELT, 100*u.ce/CET]);
    /* P5 */
    const qv = QG.map(v => 100*v).concat([100*PQ]);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'DEFAULTS INDEPENDENTES · BINOMIAL',s:0,n:0,hot:[0]})}
    ${hline(40,290,200,0)}
    ${D.curve(path0(MIX),{s:0,n:0,w:2.2,col:'#7d8b9b'})}
    ${D.curve(path0(BIN),{s:0,n:0,w:2.6})}
    ${D.curve(`M${X0(QB).toFixed(1)} 70 L${X0(QB).toFixed(1)} 200`,{c:'dash',s:0,n:0,w:1.4})}
    ${D.curve(`M${X0(QM).toFixed(1)} 70 L${X0(QM).toFixed(1)} 200`,{c:'dash',s:0,n:0,w:1.3,col:'#7d8b9b'})}
    ${D.txt(X0(QB)+4,84,'binomial '+QB,{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(X0(QM)-4,100,'mistura '+QM,{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${[0,40,80,120,160].map(k => D.txt(X0(k),214,String(k),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,230,'P(D = k), escala log · defaults em 1.000 devedores',{c:'t2',s:0,n:0,size:10})}
    ${D.txt(165,247,'cinza: com fator comum · cor: independentes',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,264,'desvio '+f(SDB,1)+' (indep.) × '+f(SDM,1)+' (fator)',{c:'tmb',s:0,n:0,hot:[0],size:11})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LIMIAR GAUSSIANO · PD CONDICIONAL',s:1,n:1,hot:[1]})}
    ${hline(355,585,200,1)}
    ${D.curve(path1,{s:1,n:1,w:2.6})}
    ${[-4,-2,0,2,4].map(z => D.txt(X1(z),214,String(z),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.curve(`M${X1(ZQ).toFixed(1)} 70 L${X1(ZQ).toFixed(1)} 200`,{c:'dash',s:1,n:1,w:1.3})}
    ${dot(X1(ZQ), Y1(PQ), 1, 5, '#e0891f', [1])}${dot(X1(0), Y1(P0), 1, 4, undefined, [1])}
    ${D.txt(X1(ZQ)+9,Y1(PQ)-4,pc(PQ,2),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11,fill:'#c2640a'})}
    ${D.txt(X1(0)+8,Y1(P0)-8,pc(P0,2),{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(480,232,'X = √ρ·Z + √(1−ρ)·ε · default se X ≤ c',{c:'t2',s:1,n:1,hot:[1],size:10})}
    ${D.txt(480,248,'c = Φ⁻¹(2%) = '+f(C,3)+' · ρ = 12%',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,264,'Z = '+f(ZQ,2)+' (q 99,9%): p(Z) = '+pc(PQ,2),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PERDA E CAPITAL · VASICEK',s:2,n:2,hot:[2]})}
    ${hline(672,908,200,2)}
    ${D.curve('M' + xs2.map(x => X2(x).toFixed(1)+' '+Y2(dens(x)).toFixed(1)).join(' L'),{s:2,n:2,w:2.6})}
    ${[0,.05,.10,.15,.20,.25].map(x => D.txt(X2(x),214,pc(x,0),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.curve(`M${X2(PD).toFixed(1)} 90 L${X2(PD).toFixed(1)} 200`,{c:'dash',s:2,n:2,w:1.2,col:'#7d8b9b'})}
    ${D.curve(`M${X2(PQ).toFixed(1)} 70 L${X2(PQ).toFixed(1)} 200`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.txt(X2(PD)+4,84,'média 2%',{c:'tm',a:'start',s:2,n:2,size:10})}
    ${D.txt(X2(PQ)-4,64,'q 99,9% = '+pc(PQ,2),{c:'tmb',a:'end',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,232,'perda = LGD · taxa de default da carteira',{c:'t2',s:2,n:2,size:10})}
    ${D.txt(795,248,'0,45 · '+pc(PQ,2)+' = '+pc(VARR,2)+' da EAD',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,264,'capital = '+pc(CAPR,2)+' · 1.000 = R$ '+f(CAPM,1)+' mi',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'CORRELAÇÃO DE DEFAULT',s:3,n:3,hot:[3]})}
    ${hline(40,290,450,3)}
    ${D.bars({x:60,y:340,w:210,h:110,vals:RDS.map(v => 100*v),max:5,gap:26,s:3,n:3,vlabels:RDS.map(v => f(100*v,2)+'%'),labels:['ρ = 5%','ρ = 12%','ρ = 24%'],lsize:10.5,cols:i => i===1 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(165,326,'correlação de default ρD (PD de 2%)',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,486,'ρD = [Φ₂(c, c; ρ) − p²] / [p(1−p)]',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,504,'ρ = 12% de ativos vira ρD = '+pc(RDS[1],2),{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,522,'var(D) = Np(1−p)[1 + (N−1)ρD]',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,539,'N = 1.000: desvio '+f(SDB,1)+' → '+f(SDM,1)+' defaults',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CONTRIBUIÇÕES DE EULER',s:4,n:4,hot:[4]})}
    ${hline(355,605,448,4)}
    ${D.bars({x:361,y:352,w:238,h:96,vals:shares,max:56,gap:4,s:4,n:4,vlabels:shares.map(v => f(v,0)),lsize:10,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${EU.map((u,k) => D.txt(361+k*(238/4)+238/8, 462, u.ab, {c:'tmb', s:4, n:4, size:10.5})).join('')}
    ${D.txt(480,328,'cinza: % da perda esperada · cor: % do capital',{c:'t2',s:4,n:4,size:10})}
    ${D.txt(480,486,'CEᵢ = EADᵢ · LGDᵢ · [pᵢ(z) − pᵢ]',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,504,'Cartões: '+f(100*EU[1].el/ELT,1)+'% da EL, '+f(100*EU[1].ce/CET,1)+'% do capital',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,521,'Corporate: '+f(100*EU[3].el/ELT,1)+'% da EL, '+f(100*EU[3].ce/CET,1)+'% do capital',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,538,'capital R$ '+f(CET,1)+' mi = VaR '+f(VT,1)+' − EL '+f(ELT,1),{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'GRANULARIDADE · N DEVEDORES',s:5,n:5,hot:[5]})}
    ${hline(670,920,448,5)}
    ${D.bars({x:676,y:340,w:240,h:108,vals:qv,max:27,gap:10,s:5,n:5,vlabels:qv.map(v => f(v,1)),labels:['25','50','100','250','1.000','∞'],lsize:10.5,cols:i => i===5 ? '#7d8b9b' : (i===4 ? 'var(--bc)' : '#b9c3ce')})}
    ${D.curve(`M672 ${(448-108*qv[5]/27).toFixed(1)} L920 ${(448-108*qv[5]/27).toFixed(1)}`,{c:'dash',s:5,n:5,w:1.2})}
    ${D.txt(795,326,'quantil 99,9% da taxa de default (%)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,486,'n devedores iguais, ρ = 12%, PD de 2%',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,504,'n = 25: '+f(qv[0],1)+'% · n = 100: '+f(qv[2],1)+'%',{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,522,'limite ASRF (n → ∞): '+f(qv[5],2)+'%',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,539,'pouco nome: concentração pede ajuste',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Defaults independentes', d:'$D_N\\sim\\mathrm{Bin}(N,p)$', cap:'Com 1.000 devedores iguais e PD de 2%, defaults independentes dão média 20 e desvio 4,4: o quantil de 99,9% é de só 35 defaults, ou 3,5% da carteira.',
      ex:'\\sqrt{1000\\cdot0{,}02\\cdot0{,}98}='+tx(SDB,1)},
    {t:'Limiar gaussiano', d:'$X_i=\\sqrt\\rho Z+\\sqrt{1-\\rho}\\,\\varepsilon_i$', cap:'Um fator Z move todos os devedores: default se X ≤ c = −2,054. Com ρ = 12%, a PD condicional vai de 1,43% (Z = 0) a 14,73% (Z = −3,09).',
      ex:'p(-3{,}09)='+tx(100*PQ,2)+'\\%'},
    {t:'Perda de Vasicek', d:'$VaR=LGD\\cdot p(z_{0{,}1\\%})$', cap:'Em carteira granular, a perda no quantil de 99,9% é LGD × p(−3,09) = 6,63% da EAD. Sem a perda esperada de 0,90%, o capital é R$ 57,3 mi em R$ 1 bi.',
      ex:'(0{,}0663-0{,}0090)\\cdot1000='+tx(CAPM,1)},
    {t:'Correlação default', d:'$\\rho_D=\\tfrac{\\Phi_2(c,c;\\rho)-p^2}{p(1-p)}$', cap:'A correlação de ativos de 12% vira correlação de default de só 1,83% para PD de 2%. É ela que engorda a cauda: o desvio dos defaults sobe de 4,4 para 19,4.',
      ex:'\\rho_D='+tx(100*RDS[1],2)+'\\%,\\ \\sigma_D='+tx(SDM,1)},
    {t:'Contribuição Euler', d:'$CE_i=EAD_i\\,LGD_i\\,[p_i(z)-p_i]$', cap:'Cada segmento contribui com EAD · LGD · p(−3,09). Cartões têm 52,3% da perda esperada, mas 26,2% do capital; o Corporate tem 4,2% e 21,4%, pela correlação alta.',
      ex:'CE_{\\mathrm{cart}}='+tx(EU[1].ce,1)+'\\ \\text{de }'+tx(CET,1)},
    {t:'Granularidade', d:'$q_n=\\min\\{k:P(D_n\\le k)\\ge0{,}999\\}$', cap:'Com poucos devedores o quantil excede o limite ASRF: 24,0% com 25, 17,0% com 100, 14,9% com 1.000, contra 14,73% no limite. Carteira concentrada pede ajuste.',
      ex:'q_{1000}='+tx(100*QG[4],1)+'\\%\\ \\text{vs}\\ '+tx(100*PQ,2)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\Pr(D_N=k)=\\binom{N}{k}p^{k}(1-p)^{N-k}', lbl:'defaults independentes: binomial'},
    {n:1, tex:'p(z)=\\Phi\\Big(\\tfrac{\\Phi^{-1}(p)-\\sqrt{\\rho}\\,z}{\\sqrt{1-\\rho}}\\Big)', lbl:'PD condicional ao fator sistêmico Z'},
    {n:2, tex:'\\mathrm{VaR}_{\\alpha}=LGD\\cdot p\\big(\\Phi^{-1}(1-\\alpha)\\big)', lbl:'perda no quantil (carteira granular): CE = VaR − EL'},
    {n:3, tex:'\\rho_D=\\dfrac{\\Phi_2(c,c;\\rho)-p^{2}}{p\\,(1-p)}', lbl:'correlação de default a partir da de ativos'},
    {n:4, tex:'CE_i=EAD_i\\,LGD_i\\,\\big[p_i(z_q)-p_i\\big]', lbl:'alocação de Euler: contribuição de cada segmento'},
    {n:5, tex:'q_n=\\min\\{k:\\ \\Pr(D_n\\le k)\\ge0{,}999\\}', lbl:'quantil exato de n devedores contra o limite ASRF'}
  ],
  charts:[
    {name:'Defaults: independentes × fator', prov:'calc', note:'Probabilidade de k defaults em 1.000 devedores (PD de 2%): binomial independente contra a mistura do limiar gaussiano (ρ = 12%). A mistura tem a mesma média e uma cauda muito mais longa.',
      fn: api => {
        const kk = Array.from({length:141}, (_,i) => i);
        return DL.C.lines({xmin:0, xmax:140, ymin:0, ymax:.1, xl:'defaults em 1.000 devedores', yl:'probabilidade', xt:[0,20,40,60,80,100,120,140], yt:[0,.025,.05,.075,.1], xf:v => String(v), tf:v => api.nf(100*v,1)+'%', l:56,
          series:[{name:'independentes (binomial)', pts:kk.map(k => [k, BIN(k)]), col:DL.SER[5], w:2.6},{name:'com fator comum (ρ = 12%)', pts:kk.map(k => [k, MIX(k)]), col:DL.SER[0], w:2.6}], marks:[{x:QB, label:'q 99,9% indep.'}], dur:2400})(api);
      }},
    {name:'Quantil × número de devedores', prov:'calc', note:'Quantil de 99,9% da taxa de default de n devedores iguais (PD 2%, ρ = 12%), exato pela mistura, contra o limite ASRF de 14,73%.',
      fn: api => DL.C.lines({xmin:25, xmax:1000, ymin:10, ymax:26, xlog:true, xl:'número de devedores (escala log)', yl:'quantil 99,9% (% da carteira)', xt:[25,50,100,250,500,1000], yt:[10,14,18,22,26], xf:v => fi(v), tf:v => api.nf(v,0)+'%',
        series:[{name:'exato com n devedores', pts:GN.map((n,i) => [n, 100*QG[i]]), col:DL.SER[0], w:2.6},{name:'limite ASRF', pts:[[25,100*PQ],[1000,100*PQ]], col:DL.SER[5], w:2, dash:[6,4]}], dur:2400})(api)}
  ],
  cards:{
    oque:'Modela a perda da carteira de crédito com um fator sistêmico comum: a PD vira variável aleatória, e a correlação de default surge da dependência desse fator.',
    intuicao:'Diversificar elimina o azar de cada devedor, não o ciclo. O capital existe para o cenário em que o fator comum dá errado para todos de uma vez.',
    quando:'Capital econômico e regulatório de crédito (IRB), alocação de capital por segmento, limites de concentração e testes de estresse.',
    limite:'Supõe um fator e carteira granular; a PD e a correlação vêm de estimativas com erro, e a cauda depende da cópula escolhida (gaussiano × t).',
    custo:'A forma fechada é barata; a alocação de Euler e a granularidade exata pedem quadratura ou simulação, ainda leves para milhares de devedores.'
  },
  refs:[
    {k:'paper', t:'Gordy, M. B. (2003). A risk-factor model foundation for ratings-based bank capital rules. Journal of Financial Intermediation, 12(3), 199–232.', u:'https://doi.org/10.1016/S1042-9573(03)00040-8'},
    {k:'paper', t:'Emmer, S. & Tasche, D. (2005). Calculating credit risk capital charges with the one-factor model. Journal of Risk, 7(2), 85–101.', u:'https://doi.org/10.21314/jor.2005.110'},
    {k:'read', t:'Vasicek, O. (2002). The distribution of loan portfolio value. Risk, 15(12), 160–162.'}
  ],
  books:[]
});
})();
