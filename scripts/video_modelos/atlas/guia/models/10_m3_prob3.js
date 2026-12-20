/* Probabilidade III — método central: lei dos grandes números condicional no modelo de um fator
   (Vasicek) e a distribuição limite da taxa de perda que sustenta a fórmula de capital do IRB.
   Números: p = 2%, rho = 12% (como no capítulo), alfa = 99,9%, LGD = 45% (ilustrativa). */
(function(){
const f1 = v => Math.round(v*10)/10;
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const pth = (f, a, b, X, Y, N) => { N = N||72; let d = ''; for (let i=0;i<=N;i++){ const u = a+(b-a)*i/N; d += (i?' L':'M')+f1(X(u))+' '+f1(Y(f(u))); } return d; };
const P0 = 0.02, RHO = 0.12, K0 = ninv(P0);
const pZ = (z, p=P0, r=RHO) => Phi((ninv(p)-Math.sqrt(r)*z)/Math.sqrt(1-r));
const vq = (a, p=P0, r=RHO) => Phi((ninv(p)+Math.sqrt(r)*ninv(a))/Math.sqrt(1-r));
const vpdf = (x, p=P0, r=RHO) => { const a = ninv(x), k = ninv(p); return Math.sqrt((1-r)/r)*Math.exp(0.5*a*a-0.5/r*Math.pow(Math.sqrt(1-r)*a-k,2)); };
/* variância da taxa de perda limite: Phi2(k,k;rho) - p^2, por Fubini (integral 1D) */
const phi2 = (h, k, r) => { const a = -9, n = 900, dz = (h-a)/n; let s = 0; for (let i=0;i<=n;i++){ const z = a+i*dz, w = (i===0||i===n)?1:(i%2?4:2); s += w*phi(z)*Phi((k-r*z)/Math.sqrt(1-r*r)); } return s*dz/3; };
const VAR = phi2(K0, K0, RHO) - P0*P0, SD = Math.sqrt(VAR);
const npdf = (x, m, s) => Math.exp(-0.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
/* trajetórias da LGN condicional (gerador determinístico) */
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
const paths = [0, -2, -3.0902].map((z, j) => { const r = lcg(31+j*17), pz = pZ(z); let d = 0; const out = []; for (let n=1;n<=10000;n++){ if (r() < pz) d++; if (n>=10 && (n<40 || n%Math.ceil(n/30)===0 || n===10000)) out.push([n, d/n]); } return {pz, out}; });
/* partículas das setas nascem em (0,0) até a primeira animação; posicioná-las no início do traço
   evita que o enquadramento da câmera do vídeo inclua a origem do SVG */
const fixPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt').forEach(c => { if (!c.hasAttribute('cx')){ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); } }); });

DL.model({
  id:'prob3', name:'Probabilidade III', full:'LGN condicional e a lei de perdas de Vasicek', year:2002,
  authors:'Oldřich Vasicek · Michael Gordy', venue:'Risk (2002) · Journal of Financial Intermediation (2003)',
  fam:'m3', tipo:'gen', apps:['tab'],
  summary:'Numa carteira grande, a lei dos grandes números apaga o risco de cada devedor, mas não o do ciclo: a taxa de perda converge para uma variável aleatória, a lei de Vasicek, cujo quantil de 99,9% define o capital IRB.',
  diaTitle:'modelo de um fator, LGN condicional e quantil de capital',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  onStep: fixPts,
  diagram: D => {
    const sb = D.sb;
    /* célula 1: modelo de um fator */
    const c0 = `
    ${D.plate({x:16,y:26,w:300,h:250,label:'MODELO DE UM FATOR',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:50,w:104,h:44,t:'Z',sub:'ciclo · N(0, 1)',s:0,n:0,m:true})}
    ${D.box({x:30,y:150,w:104,h:44,t:sb('ε','i'),sub:'idiossincrático',s:0,n:0,m:true,badge:false})}
    ${D.edge([[134,72],[160,72]],{s:0,n:0})}
    ${D.op({x:175,y:72,r:15,t:'×',s:0,n:0})}
    ${D.txt(175,46,'√ρ = 0,35',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.edge([[134,172],[160,172]],{s:0,n:0})}
    ${D.op({x:175,y:172,r:15,t:'×',s:0,n:0})}
    ${D.txt(175,206,'√(1−ρ) = 0,94',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.edge([[190,72],[262,72],[262,107]],{s:0,n:0})}
    ${D.edge([[190,172],[262,172],[262,137]],{s:0,n:0})}
    ${D.op({x:262,y:122,r:15,t:'+',s:0,n:0})}
    ${D.edge([[262,137],[262,152]],{s:0,n:0,flow:false})}
    ${D.box({x:220,y:152,w:84,h:40,t:sb('A','i'),sub:'ativo',s:0,n:0,m:true,badge:false})}
    ${D.txt(166,240,'Corr(Aᵢ, Aⱼ) = ρ = 12%',{c:'t2',s:0,n:0,hot:[0],size:12.5})}
    ${D.txt(166,262,'mesmo Z para todos os devedores',{c:'t2',s:0,n:0,size:11.5})}`;
    /* célula 2: limiar de default */
    const Xa = a => 480 + a*31, Ya = v => 236 - v*320, th = Xa(K0);
    const c1 = `
    ${D.plate({x:330,y:26,w:300,h:250,label:'LIMIAR DE DEFAULT',s:1,n:1,hot:[1]})}
    ${D.box({x:350,y:46,w:260,h:42,t:'Dᵢ = 1{ Aᵢ < Φ⁻¹(p) }',sub:'default quando o ativo cruza o limiar',s:1,n:1,fs:14})}
    <path d="${pth(phi,-4,K0,Xa,Ya,40)} L${f1(th)} 236 L${f1(Xa(-4))} 236 Z" fill="var(--bc)" fill-opacity=".55" stroke="none" ${D.dat({s:1,n:1})}/>
    ${D.curve(pth(phi,-4,4,Xa,Ya),{s:1,n:1,w:2.2})}
    ${D.edge([[352,236],[612,236]],{s:1,n:1,hot:[],flow:false})}
    ${D.curve(`M${f1(th)} 236 L${f1(th)} 112`,{s:1,n:1,c:'dash',col:'#8d99a7',w:1.4})}
    ${D.txt(f1(th)-4,106,'Φ⁻¹(0,02) = −2,05',{c:'tmb',a:'middle',s:1,n:1,hot:[1]})}
    ${D.call({x:Xa(-2.45),y:228,tx:Xa(-3.6),ty:184,t:'p = 2%',c:'tmb',s:1,n:1})}
    ${[-2,0,2].map(a=>D.txt(Xa(a),252,String(a).replace('-','−'),{c:'tm',s:1,n:1,size:11})).join('')}
    ${D.txt(606,252,'Aᵢ',{c:'tx',a:'end',s:1,n:1,size:14})}
    ${D.txt(540,150,'N(0, 1)',{c:'t2',s:1,n:1,size:12})}`;
    /* célula 3: PD condicional */
    const Xz = z => 676 + (z+4)*33.5, Yp = p => 238 - p*560;
    const pts3 = [[-3.0902,'14,7%','Z = −3,09'],[0,'1,43%','Z = 0']];
    const c2 = `
    ${D.plate({x:644,y:26,w:300,h:250,label:'PD CONDICIONAL',s:2,n:2,hot:[2]})}
    ${D.box({x:664,y:46,w:262,h:42,t:'p(Z) = P(Dᵢ = 1 | Z)',sub:'PD dado o cenário do ciclo',s:2,n:2})}
    ${D.edge([[676,238],[920,238]],{s:2,n:2,hot:[],flow:false})}
    ${D.edge([[676,238],[676,100]],{s:2,n:2,hot:[],flow:false})}
    ${D.curve(`M676 ${f1(Yp(P0))} L914 ${f1(Yp(P0))}`,{s:2,n:2,c:'dash',col:'#8d99a7',w:1.3})}
    ${D.txt(682,Yp(P0)-5,'p = 2%',{c:'tm',a:'start',s:2,n:2,size:11})}
    ${D.curve(pth(z=>pZ(z),-4,3,Xz,Yp),{s:2,n:2,w:2.4})}
    ${pts3.map(q=>`<circle cx="${f1(Xz(q[0]))}" cy="${f1(Yp(pZ(q[0])))}" r="4.6" fill="var(--bc)" stroke="#fff" stroke-width="1.4" ${D.dat({s:2,n:2})}/>`).join('')}
    ${D.txt(Xz(-3.0902)+10,Yp(pZ(-3.0902))-6,'14,7% no pior cenário em mil',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(Xz(0)+8,Yp(pZ(0))-16,'1,43% (Z = 0)',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${[-4,-2,0,2].map(z=>D.txt(Xz(z),254,String(z).replace('-','−'),{c:'tm',s:2,n:2,size:11})).join('')}
    ${D.txt(918,254,'Z',{c:'tx',a:'end',s:2,n:2,size:14})}
    ${[0.1,0.2].map(v=>D.txt(672,Yp(v)+4,api_pct(v),{c:'tm',a:'end',s:2,n:2,size:11})).join('')}`;
    /* célula 4: LGN condicional (canto inferior direito) */
    const defs = new Set([3,9,14,22,27,33,41,48,52,61,66,74,79,88,95,101,108,113,121,127,136,142,150,157,163,171,178,186,194]);
    const Xn = n => 676 + Math.log10(n/10)/3*214, Yl = l => 532 - l*500;
    const c3 = `
    ${D.plate({x:644,y:296,w:300,h:250,label:'LGN CONDICIONAL',s:3,n:3,hot:[3]})}
    ${D.grid({x:668,y:318,rows:8,cols:25,cell:8.4,gap:1.8,vals:(i,j)=>defs.has(i*25+j)?1:.1,s:3,n:3})}
    ${D.txt(794,416,'200 devedores com Z = −3,09: 29 defaults',{c:'t2',s:3,n:3,hot:[3],size:11.5})}
    ${D.edge([[676,532],[896,532]],{s:3,n:3,hot:[],flow:false})}
    ${paths.map(P=>D.curve(`M676 ${f1(Yl(P.pz))} L890 ${f1(Yl(P.pz))}`,{s:3,n:3,c:'dash',col:'#8d99a7',w:1.2})).join('')}
    ${paths.map(P=>D.curve('M'+P.out.map(q=>`${f1(Xn(q[0]))} ${f1(Yl(Math.min(q[1],.2)))}`).join(' L'),{s:3,n:3,w:1.8})).join('')}
    ${D.txt(898,Yl(paths[2].pz)+4,'14,7%',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(898,Yl(paths[1].pz)+4,'7,3%',{c:'tm',a:'start',s:3,n:3,size:11})}
    ${D.txt(898,Yl(paths[0].pz)+2,'1,4%',{c:'tm',a:'start',s:3,n:3,size:11})}
    ${[[10,'10'],[100,'100'],[1000,'1 mil'],[10000,'10 mil']].map(q=>D.txt(Xn(q[0]),544,q[1],{c:'tm',s:3,n:3,size:10.5})).join('')}
    ${D.txt(682,440,'Lₙ → p(Z)',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}`;
    /* célula 5: lei de Vasicek (embaixo, ao centro) */
    const Xv = l => 356 + l*1250, Yv = d => 520 - d*3.1, qv = vq(0.999), qn = P0+3.0902*SD;
    const c4 = `
    ${D.plate({x:330,y:296,w:300,h:250,label:'LEI DE VASICEK',s:4,n:4,hot:[4]})}
    ${D.box({x:350,y:314,w:260,h:42,t:'L∞ = p(Z)  ~  Vasicek(p, ρ)',sub:'taxa de perda da carteira granular',s:4,n:4,fs:13.5})}
    <path d="${pth(x=>vpdf(x),qv,0.2,Xv,Yv,30)} L${f1(Xv(0.2))} 520 L${f1(Xv(qv))} 520 Z" fill="var(--bc)" fill-opacity=".55" stroke="none" ${D.dat({s:4,n:4})}/>
    ${D.curve(pth(x=>npdf(x,P0,SD),0,0.2,Xv,Yv,90),{s:4,n:4,c:'dash',col:'#8d99a7',w:1.5})}
    ${D.curve(pth(x=>vpdf(x),0.0004,0.2,Xv,Yv,120),{s:4,n:4,w:2.4})}
    ${D.edge([[356,520],[612,520]],{s:4,n:4,hot:[],flow:false})}
    ${D.curve(`M${f1(Xv(qv))} 520 L${f1(Xv(qv))} 404`,{s:4,n:4,c:'dash',col:'#8d99a7',w:1.3})}
    ${D.curve(`M${f1(Xv(qn))} 520 L${f1(Xv(qn))} 440`,{s:4,n:4,c:'dash',col:'#8d99a7',w:1.3})}
    ${D.txt(Xv(qv),398,'q99,9% = 14,7%',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(Xv(qn)+4,434,'normal: 7,9%',{c:'tm',a:'start',s:4,n:4,size:11})}
    ${D.txt(Xv(0.012)+14,380,'assimétrica',{c:'t2',a:'start',s:4,n:4,size:11.5})}
    ${[0,0.05,0.1,0.15,0.2].map(v=>D.txt(Xv(v),536,api_pct(v),{c:'tm',s:4,n:4,size:10.5})).join('')}`;
    /* célula 6: capital IRB (embaixo, à esquerda) */
    const Yk = v => 522 - v*880, qk = vq(0.999);
    const c5 = `
    ${D.plate({x:16,y:296,w:300,h:250,label:'CAPITAL IRB',s:5,n:5,hot:[5]})}
    ${D.box({x:34,y:314,w:266,h:44,t:'K = LGD · (q99,9% − p)',sub:'LGD 45% · sem ajuste de maturidade',s:5,n:5,fs:13.5})}
    ${D.edge([[46,522],[270,522]],{s:5,n:5,hot:[],flow:false})}
    <rect x="66" y="${f1(Yk(P0))}" width="46" height="${f1(522-Yk(P0))}" rx="3" fill="var(--bc)" fill-opacity=".45" ${D.dat({s:5,n:5})}/>
    <rect x="146" y="${f1(Yk(qk))}" width="46" height="${f1(522-Yk(qk))}" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5})}/>
    ${D.curve(`M146 ${f1(Yk(P0))} L192 ${f1(Yk(P0))}`,{s:5,n:5,c:'dash',col:'#8d99a7',w:1.2})}
    ${D.txt(89,Yk(P0)-6,'2,0%',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(169,Yk(qk)-6,'14,7%',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.brace({y1:f1(Yk(qk)),y2:f1(Yk(P0)),x:198,label:'UL 12,7%',s:5,n:5,hot:[5]})}
    ${D.txt(89,538,'PD (EL)',{c:'tm',s:5,n:5,size:11})}${D.txt(169,538,'q99,9%',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(258,478,'K = 5,73%',{c:'tmb',s:5,n:5,hot:[5],size:12.5})}
    ${D.txt(258,494,'da EAD',{c:'tm',s:5,n:5,size:11})}`;
    /* ligações entre as células (serpentina) */
    const links = `
    ${D.edge([[304,172],[346,172],[346,214],[362,214]],{s:1,n:1})}
    ${D.edge([[610,67],[664,67]],{s:2,n:2})}
    ${D.edge([[868,262],[868,312]],{s:3,n:3})}
    ${D.edge([[664,470],[616,470]],{s:4,n:4})}
    ${D.edge([[350,410],[290,410]],{s:5,n:5})}`;
    return c0 + c1 + c2 + c3 + c4 + c5 + links;
  },
  steps:[
    {t:'Fator comum', d:'um fator, ρ = 12%', cap:'O ativo de cada devedor soma um fator sistêmico Z, comum a toda a carteira, e um choque próprio εᵢ, todos normais padrão. O peso √ρ do fator faz a correlação entre dois devedores ser exatamente ρ = 12%.',
      ex:'A_i=0{,}35\\,Z+0{,}94\\,\\varepsilon_i'},
    {t:'Limiar de default', d:'$D_i=\\mathbf 1\\{A_i<\\Phi^{-1}(p)\\}$', cap:'O devedor entra em default quando o ativo cai abaixo do limiar Φ⁻¹(p). Com PD incondicional de 2%, o limiar fica em −2,05 desvios-padrão: a cauda esquerda da normal guarda exatamente 2% da massa.',
      ex:'\\Phi^{-1}(0{,}02)=-2{,}05'},
    {t:'PD condicional', d:'$p(Z)$, função do ciclo', cap:'Fixado o cenário Z, os defaults ficam independentes e cada devedor tem a PD condicional p(Z). Num ano neutro (Z = 0) ela vale 1,43%; no pior cenário em mil (Z = −3,09) salta para 14,7%.',
      ex:'p(-3{,}09)=\\Phi(-1{,}05)=14{,}7\\%'},
    {t:'LGN condicional', d:'$L_n\\to p(Z)$ quase certamente', cap:'Dado Z, a lei forte dos grandes números vale: a taxa de default de uma carteira grande converge para p(Z), e não para p. O risco idiossincrático some com a diversificação; o sistemático, não.',
      ex:'n=200:\\;L_n=29/200=14{,}5\\%\\approx p(Z)'},
    {t:'Lei de Vasicek', d:'distribuição de $L_\\infty$', cap:'Como p(Z) é monótona num fator normal, a perda limite tem distribuição fechada: a lei de Vasicek, assimétrica e de cauda longa. A normal com a mesma média e variância daria q99,9% de 7,9%, e não 14,7%.',
      ex:'q_{99{,}9\\%}=14{,}7\\%\\;\\text{contra}\\;7{,}9\\%\\text{ da normal}'},
    {t:'Capital IRB', d:'quantil menos perda esperada', cap:'O capital cobre a perda inesperada: o quantil de 99,9% menos a PD, vezes a LGD. Com p = 2%, ρ = 12% e LGD de 45%, K ≈ 5,7% da exposição, antes do ajuste de maturidade da fórmula de Basileia.',
      ex:'K=0{,}45\\times(14{,}73\\%-2\\%)=5{,}73\\%'}
  ],
  fm:[
    {n:0, tex:'A_i=\\sqrt{\\rho}\\,Z+\\sqrt{1-\\rho}\\,\\varepsilon_i', lbl:'retorno de ativos no modelo de um fator: Z, εᵢ ~ N(0, 1) independentes'},
    {n:1, tex:'D_i=\\mathbf 1\\{A_i<\\Phi^{-1}(p)\\},\\quad \\Pr(D_i=1)=p', lbl:'default como cruzamento de limiar'},
    {n:2, tex:'p(Z)=\\Phi\\!\\left(\\frac{\\Phi^{-1}(p)-\\sqrt{\\rho}\\,Z}{\\sqrt{1-\\rho}}\\right)', lbl:'PD condicional ao fator'},
    {n:3, tex:'L_n=\\frac1n\\sum_{i=1}^{n}D_i\\;\\xrightarrow{\\ \\text{q.c.}\\ }\\;p(Z)', lbl:'lei forte dos grandes números condicional a Z'},
    {n:4, tex:'\\Pr(L_\\infty\\le x)=\\Phi\\!\\left(\\frac{\\sqrt{1-\\rho}\\,\\Phi^{-1}(x)-\\Phi^{-1}(p)}{\\sqrt{\\rho}}\\right)', lbl:'distribuição de Vasicek: inverta o evento p(Z) ≤ x'},
    {n:5, tex:'K=\\text{LGD}\\cdot\\big[\\,q_{99{,}9\\%}(L_\\infty)-p\\,\\big]', lbl:'capital por unidade de exposição (antes do ajuste de maturidade)'}
  ],
  charts:[
    {name:'Vasicek × normal', prov:'calc', note:'Densidade da taxa de perda limite com p = 2% e ρ = 12%, contra a normal com a mesma média e variância (variância obtida por Φ₂ numa integral 1D). A normal corta a cauda: seu quantil de 99,9% é 7,9%, quase metade dos 14,7% de Vasicek.',
      fn: api => {
        const V = [], N = [];
        for (let i=1;i<=200;i++){ const x = i*0.001; V.push([x*100, vpdf(x)]); N.push([x*100, npdf(x,P0,SD)]); }
        return DL.C.lines({xmin:0, xmax:20, ymin:0, ymax:50, xl:'taxa de perda da carteira (%)', yl:'densidade', xt:[0,5,10,15,20], yt:[0,10,20,30,40,50],
          tf:v=>api.nf(v,2), xf:v=>String(v),
          series:[{name:'Vasicek (p = 2%, ρ = 12%)', pts:V, col:DL.SER[0], area:true},{name:'normal, mesmos dois momentos', pts:N, col:DL.SER[5], dash:[5,4]}],
          marks:[{x:+(vq(0.999)*100).toFixed(2), label:'q 14,7%'},{x:+((P0+3.0902*SD)*100).toFixed(2), label:'q normal'}], dur:2400})(api);
      }},
    {name:'Quantil × correlação', prov:'calc', note:'Quantil de 99,9% da lei de Vasicek em função da correlação de ativos, para três PDs. A fórmula do IRB usa exatamente esse quantil; a correlação pesa tanto quanto a própria PD.',
      fn: api => {
        const rs = Array.from({length:59},(_,i)=>0.01+i*0.005);
        const mk = p => rs.map(r=>[r*100, vq(0.999,p,r)*100]);
        return DL.C.lines({xmin:0, xmax:30, ymin:0, ymax:50, xl:'correlação de ativos ρ (%)', yl:'q99,9% da perda (%)', xt:[0,10,20,30], yt:[0,10,20,30,40,50], endLabels:true, tf:v=>api.nf(v,1),
          series:[{name:'PD 5%', pts:mk(0.05), col:DL.SER[1]},{name:'PD 2%', pts:mk(0.02), col:DL.SER[0]},{name:'PD 1%', pts:mk(0.01), col:DL.SER[2]}]})(api);
      }}
  ],
  cards:{
    oque:'Modelo de um fator em que a lei dos grandes números, aplicada <b>condicionalmente</b> ao ciclo, transforma defaults individuais numa distribuição fechada para a taxa de perda de uma carteira granular.',
    intuicao:'Diversificar apaga o risco de cada devedor, mas não o do ciclo: numa carteira grande a perda vira função do fator comum, e é a cauda desse fator que define o capital.',
    quando:'Capital regulatório IRB, capital econômico de carteiras granulares, estresse de PD condicionada a cenário macro e calibração de correlações implícitas em séries de taxas de default.',
    limite:'Um único fator, normalidade, granularidade infinita e ρ constante. Carteiras concentradas pedem ajuste de granularidade; caudas reais podem ser mais pesadas (cópula t, fatores múltiplos).',
    custo:'Fórmula fechada, O(1) por exposição. A checagem por simulação custa cenários do fator × uma binomial condicional por cenário.'
  },
  refs:[
    {k:'paper', t:'Vasicek, O. (2002). The distribution of loan portfolio value. Risk, 15(12), 160–162.'},
    {k:'paper', t:'Gordy, M. B. (2003). A risk-factor model foundation for ratings-based bank capital rules. Journal of Financial Intermediation, 12(3), 199–232.', u:'https://doi.org/10.1016/S1042-9573(03)00040-8'},
    {k:'read', t:'Basel Committee on Banking Supervision (2005). An Explanatory Note on the Basel II IRB Risk Weight Functions.', u:'https://www.bis.org/publications/explanatory-note-basel-ii-irb-risk-weight-functions'},
    {k:'paper', t:'Etemadi, N. (1981). An elementary proof of the strong law of large numbers. Zeitschrift für Wahrscheinlichkeitstheorie und verwandte Gebiete, 55, 119–122.', u:'https://doi.org/10.1007/BF01013465'}
  ],
  books:[]
});
function api_pct(v){ return Math.round(v*100)+'%'; }
})();
