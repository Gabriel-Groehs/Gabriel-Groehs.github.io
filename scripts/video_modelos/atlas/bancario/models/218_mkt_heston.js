/* Heston (1993). Diagrama: preço e variância CIR acoplados (trajetória simulada), correlação por Cholesky,
   função característica afim, preço por uma integral de Fourier (forma de Lewis), smile e calibração.
   Parâmetros do exemplo: S0 = 100, r = 10%, v0 = θ = 0,0625, κ = 2, ξ = 0,4, ρ = −0,6.
   Preços calculados aqui (H.price): integral de Lewis com a função característica na forma
   "little trap" de Albrecher et al. (2007); vol implícita por bisseção em Black–Scholes. */
(function(){
const H = {};
/* complexos como [re, im] */
const cadd = (a,b)=>[a[0]+b[0],a[1]+b[1]], csub = (a,b)=>[a[0]-b[0],a[1]-b[1]], cmul = (a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const cdiv = (a,b)=>{ const d = b[0]*b[0]+b[1]*b[1]; return [(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]; };
const cexp = a=>{ const e = Math.exp(a[0]); return [e*Math.cos(a[1]), e*Math.sin(a[1])]; };
const clog = a=>[Math.log(Math.hypot(a[0],a[1])), Math.atan2(a[1],a[0])];
const csqrt = a=>{ const m = Math.hypot(a[0],a[1]); return [Math.sqrt((m+a[0])/2), (a[1]<0?-1:1)*Math.sqrt(Math.max(0,(m-a[0])/2))]; };
const sc = (a,k)=>[a[0]*k,a[1]*k];
H.P = {v0:.0625, ka:2, th:.0625, xi:.4, rho:-.6};
/* função característica de x_T = ln(S_T/S_0) − rT, argumento complexo u = [a, b] */
H.phi = (u, T, p) => {
  const iu = [-u[1], u[0]], u2 = cmul(u,u);
  const b = csub([p.ka,0], sc(iu, p.rho*p.xi));
  const d = csqrt(cadd(cmul(b,b), sc(cadd(iu,u2), p.xi*p.xi)));
  const bm = csub(b,d), g = cdiv(bm, cadd(b,d)), e = cexp(sc(d,-T));
  const one = [1,0], ge = cmul(g,e);
  const C = sc(csub(sc(bm,T), sc(clog(cdiv(csub(one,ge), csub(one,g))),2)), p.ka*p.th/(p.xi*p.xi));
  const D = cmul(sc(bm,1/(p.xi*p.xi)), cdiv(csub(one,e), csub(one,ge)));
  return cexp(cadd(C, sc(D,p.v0)));
};
/* integrando de Lewis (2001) e preço da call: C = S − √(SK)·e^(−rT/2)/π · ∫ Re[e^{iux} φ(u − i/2)]/(u² + 1/4) du */
H.g = (u, S, K, r, T, p) => { const x = Math.log(S/K)+r*T, f = H.phi([u,-.5],T,p); return (Math.cos(u*x)*f[0]-Math.sin(u*x)*f[1])/(u*u+.25); };
H.price = (S, K, r, T, p, n=800, U=100) => { const h = U/n; let s = H.g(0,S,K,r,T,p)+H.g(U,S,K,r,T,p);
  for (let i=1;i<n;i++) s += (i%2?4:2)*H.g(i*h,S,K,r,T,p);
  return S - Math.sqrt(S*K)*Math.exp(-r*T/2)/Math.PI*s*h/3; };
H.N = x => { const t = 1/(1+.2316419*Math.abs(x)), d = .3989422804014327*Math.exp(-x*x/2), q = d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429)))); return x>0 ? 1-q : q; };
H.bs = (S,K,r,s,T) => { const sq = s*Math.sqrt(T), d1 = (Math.log(S/K)+(r+s*s/2)*T)/sq; return S*H.N(d1)-K*Math.exp(-r*T)*H.N(d1-sq); };
H.iv = (c,S,K,r,T) => { let lo = .005, hi = 2; for (let i=0;i<60;i++){ const m = (lo+hi)/2; if (H.bs(S,K,r,m,T) < c) lo = m; else hi = m; } return (lo+hi)/2; };
H.smile = (T, p, Ks) => Ks.map(K => H.iv(H.price(100,K,.1,T,p),100,K,.1,T));
H.lcg = seed => { let s = seed>>>0; return ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
H.gauss = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());

DL.model({ id:'heston', name:'Heston', full:'Volatilidade estocástica com fórmula semifechada', year:1993,
  authors:'Steven L. Heston', venue:'Review of Financial Studies 6(2)',
  fam:'mkt', tipo:'gen', apps:['ts','tab'],
  summary:'A volatilidade vira um segundo processo aleatório, que reverte à média e cai ou sobe junto com o preço. Mesmo assim o preço da opção sai de uma única integral de Fourier, e o modelo reproduz o skew das ações.',
  diaTitle:'preço e variância CIR acoplados, Cholesky, função característica, Fourier, smile',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const f1 = v => Math.round(v*10)/10, nf = (v,d) => v.toFixed(d).replace('.',',').replace('-','−'), sb = D.sb;
    /* partículas das setas nascem no início da seta (sem isso o enquadramento da câmera inclui a origem 0,0) */
    const E = (p,o) => D.edge(p,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    const P = H.P;
    /* trajetória (Euler com truncamento, 250 passos, semente fixa) */
    const R = H.lcg(268), Np = 250, dt = 1/Np; let S = 100, v = P.v0; const Ss = [S], Vs = [Math.sqrt(v)];
    for (let i=0;i<Np;i++){ const z1 = H.gauss(R), z2 = H.gauss(R), w2 = P.rho*z1+Math.sqrt(1-P.rho*P.rho)*z2, vp = Math.max(v,0);
      S *= Math.exp((.1-vp/2)*dt + Math.sqrt(vp*dt)*z1); v = v + P.ka*(P.th-vp)*dt + P.xi*Math.sqrt(vp*dt)*w2; Ss.push(S); Vs.push(Math.sqrt(Math.max(v,0))); }
    const XP = i => 214+i/Np*238, YS = s => 176-(s-55)/90*120, YV = q => 366-q*100/50*130;
    const pS = Ss.map((s,i)=>`${i?'L':'M'}${f1(XP(i))} ${f1(YS(s))}`).join(' '), pV = Vs.map((q,i)=>`${i?'L':'M'}${f1(XP(i))} ${f1(YV(q))}`).join(' ');
    /* nuvem (dW1, dW2) com ρ = −0,6 */
    const R2 = H.lcg(5); let cloud = '';
    for (let i=0;i<150;i++){ const z1 = H.gauss(R2), z2 = H.gauss(R2), w2 = P.rho*z1+.8*z2, cl = q => Math.max(-3.2,Math.min(3.2,q));
      cloud += `<circle cx="${f1(373+cl(z1)*24)}" cy="${f1(483-cl(w2)*22)}" r="2.4" fill="var(--bc)" fill-opacity=".7" ${D.dat({s:2,n:2,hot:[]})}/>`; }
    /* função característica e integrando de Lewis (T = 1) */
    let pRe = '', pIm = ''; for (let i=0;i<=120;i++){ const u = i/10, f = H.phi([u,0],1,P), x = f1(506+u/12*420); pRe += (i?' L':'M')+`${x} ${f1(130-f[0]*24)}`; pIm += (i?' L':'M')+`${x} ${f1(130-f[1]*24)}`; }
    const gs = Array.from({length:121},(_,i)=>{ const u = i/10; return [u, H.g(u,100,100,.1,1,P)]; }), gmax = gs[0][1];
    const XG = u => 506+u/12*250, YG = q => 262-q/gmax*76;
    const pG = gs.map((q,i)=>`${i?'L':'M'}${f1(XG(q[0]))} ${f1(YG(q[1]))}`).join(' ');
    const area = `<path d="${pG} L${f1(XG(12))} 262 L506 262 Z" fill="var(--bc)" fill-opacity=".18" ${D.dat({s:4,n:4,hot:[]})}/>`;
    const c100 = H.price(100,100,.1,1,P), iv100 = H.iv(c100,100,100,.1,1);
    /* smile T = 1 */
    const Ks = Array.from({length:13},(_,i)=>70+5*i), sm = H.smile(1,P,Ks), sm0 = H.smile(1,Object.assign({},P,{rho:0}),Ks);
    const XK = K => 510+(K-70)/60*190, YK = q => 520-(q*100-18)/16*180;
    const pSm = sm.map((q,i)=>`${i?'L':'M'}${f1(XK(Ks[i]))} ${f1(YK(q))}`).join(' '), pSm0 = sm0.map((q,i)=>`${i?'L':'M'}${f1(XK(Ks[i]))} ${f1(YK(q))}`).join(' ');
    const mats = [['1','0'],['−0,6','0,8']];
    return `
    <!-- 1 · preço -->
    ${D.plate({x:14,y:26,w:456,h:164,label:'PREÇO · VOLATILIDADE INSTANTÂNEA √v',tw:262,s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:56,w:150,h:46,t:'preço S',sub:'rS dt + √v · S · '+sb('dW','1'),s:0,n:0})}
    ${E([[178,79],[208,79]],{s:0,n:0})}
    ${E([[214,178],[458,178]],{s:0,n:0,flow:false})}${E([[214,178],[214,50]],{s:0,n:0,flow:false})}
    ${D.txt(222,62,sb('S','t'),{c:'tx',a:'start',s:0,n:0})}
    ${D.txt(208,f1(YS(100))+4,'100',{c:'tm',a:'end',size:10.5,s:0,n:0})}
    ${D.curve(`M214 ${f1(YS(100))} L452 ${f1(YS(100))}`,{s:0,n:0,c:'dash',op:.45,w:1.2})}
    ${D.curve(pS,{s:0,n:0,w:1.8})}
    ${D.txt(452,64,'S₀ = 100 · r = 10% a.a.',{c:'tm',a:'end',size:10.5,s:0,n:0,hot:[0]})}
    ${D.txt(452,170,'1 ano, 250 passos',{c:'tm',a:'end',size:10,s:0,n:0})}
    <!-- 2 · variância CIR -->
    ${D.plate({x:14,y:204,w:456,h:176,label:'VARIÂNCIA · PROCESSO CIR',s:1,n:1,hot:[1]})}
    ${D.box({x:28,y:236,w:150,h:46,t:'variância v',sub:'κ(θ − v)dt + ξ√v·'+sb('dW','2'),s:1,n:1})}
    ${E([[103,236],[103,102]],{s:1,n:1,label:'√v',lx:112,ly:172,la:'start'})}
    ${E([[178,259],[208,259]],{s:1,n:1})}
    ${D.txt(103,306,'κ = 2 · θ = 0,0625',{c:'tm',size:10.5,s:1,n:1,hot:[1]})}${D.txt(103,324,'ξ = 0,4 · '+sb('v','0')+' = 0,0625',{c:'tm',size:10.5,s:1,n:1,hot:[1]})}
    ${D.txt(103,350,'meia-vida ln2/κ ≈ 0,35 ano',{c:'tm',size:10,s:1,n:1})}
    ${E([[214,368],[458,368]],{s:1,n:1,flow:false})}${E([[214,368],[214,232]],{s:1,n:1,flow:false})}
    ${D.txt(222,244,'√v (vol a.a.)',{c:'tm',a:'start',size:10.5,s:1,n:1})}
    ${D.curve(`M214 ${f1(YV(.25))} L452 ${f1(YV(.25))}`,{s:1,n:1,c:'dash',w:1.4})}
    ${D.txt(452,f1(YV(.25))-5,'√θ = 25%',{c:'tm',a:'end',size:10.5,s:1,n:1,hot:[1]})}
    ${D.curve(pV,{s:1,n:1,w:1.8})}
    <!-- 3 · correlação -->
    ${D.plate({x:14,y:394,w:456,h:172,label:'CORRELAÇÃO · CHOLESKY',s:2,n:2,hot:[2]})}
    ${D.box({x:28,y:432,w:64,h:30,t:sb('Z','1'),s:2,n:2,fs:13})}${D.box({x:28,y:468,w:64,h:30,t:sb('Z','2'),s:2,n:2,fs:13,badge:false})}
    ${E([[92,447],[114,447]],{s:2,n:2,flow:false})}${E([[92,483],[114,483]],{s:2,n:2,flow:false})}
    ${D.grid({x:118,y:430,rows:2,cols:2,cell:34,gap:2,vals:[[1,0],[.6,.8]],s:2,n:2})}
    ${mats.map((row,i)=>row.map((t,j)=>D.txt(135+j*36,451+i*36,t,{c:'t1',size:11.5,s:2,n:2})).join('')).join('')}
    ${D.txt(153,520,'L = chol(Σ)',{c:'tm',size:10.5,s:2,n:2})}
    ${E([[190,447],[212,447]],{s:2,n:2,flow:false})}${E([[190,483],[212,483]],{s:2,n:2,flow:false})}
    ${D.box({x:212,y:432,w:58,h:30,t:sb('dW','1'),s:2,n:2,fs:12.5,badge:false})}${D.box({x:212,y:468,w:58,h:30,t:sb('dW','2'),s:2,n:2,fs:12.5,badge:false})}
    ${D.txt(150,545,sb('dW','2')+' = ρ'+sb('dW','1')+' + √(1−ρ²)·'+sb('Z','2'),{c:'tmb',size:11,s:2,n:2,hot:[2]})}
    ${D.curve('M298 483 L448 483 M373 412 L373 554',{s:2,n:2,c:'thin',op:.5})}
    ${cloud}
    ${D.txt(446,476,sb('dW','1'),{c:'tm',a:'end',size:10.5,s:2,n:2})}${D.txt(380,420,sb('dW','2'),{c:'tm',a:'start',size:10.5,s:2,n:2})}
    ${D.txt(446,552,'ρ = −0,6',{c:'tmb',a:'end',size:11.5,s:2,n:2,hot:[2]})}
    <!-- 4–5 · fórmula semifechada -->
    ${D.plate({x:486,y:26,w:460,h:264,label:'FÓRMULA SEMIFECHADA · FOURIER',s:3,n:3,hot:[3,4]})}
    ${D.box({x:500,y:50,w:76,h:42,t:'u',sub:'frequência',s:3,n:3,fs:15})}
    ${E([[576,71],[592,71]],{s:3,n:3,flow:false})}
    ${D.box({x:592,y:50,w:172,h:42,t:'C(u, τ), D(u, τ)',sub:'Riccati com solução fechada',s:3,n:3,badge:false,fs:13})}
    ${E([[764,71],[780,71]],{s:3,n:3,flow:false})}
    ${D.box({x:780,y:50,w:152,h:42,t:'φ(u)',sub:'exp(C + D·'+sb('v','0')+')',s:3,n:3,badge:false,c:'dark',fs:15})}
    ${D.curve('M506 130 L928 130',{s:3,n:3,c:'thin',op:.5})}
    ${D.curve(pRe,{s:3,n:3,w:2})}${D.curve(pIm,{s:3,n:3,c:'dash',w:1.6,op:.8})}
    ${D.txt(560,112,'Re φ(u)',{c:'tm',a:'start',size:10.5,s:3,n:3,hot:[3]})}${D.txt(640,152,'Im φ(u)',{c:'tm',a:'start',size:10.5,s:3,n:3})}
    ${D.txt(928,152,'u →',{c:'tm',a:'end',size:10.5,s:3,n:3})}
    ${D.txt(506,174,'integrando de Lewis, K = 100, T = 1',{c:'tm',a:'start',size:10.5,s:4,n:4,hot:[4]})}
    ${E([[506,262],[760,262]],{s:4,n:4,flow:false})}
    ${area}${D.curve(pG,{s:4,n:4,w:2})}
    ${D.txt(758,254,'u',{c:'tx',a:'end',s:4,n:4})}
    ${D.txt(640,226,'área ∝ preço',{c:'tm',a:'start',size:10.5,s:4,n:4})}
    ${E([[764,206],[784,206]],{s:4,n:4,flow:false})}
    ${D.box({x:784,y:182,w:148,h:40,t:nf(c100,2),sub:'C(K = 100)',s:4,n:4,fs:14})}
    ${D.box({x:784,y:232,w:148,h:40,t:nf(iv100*100,2)+'%',sub:'vol implícita BSM',s:4,n:4,c:'dark',badge:false,fs:14})}
    <!-- 6 · smile -->
    ${D.plate({x:486,y:304,w:230,h:262,label:'SMILE · T = 1',s:5,n:5,hot:[5]})}
    ${E([[510,522],[706,522]],{s:5,n:5,flow:false})}${E([[510,522],[510,328]],{s:5,n:5,flow:false})}
    ${D.curve(`M510 ${f1(YK(.25))} L700 ${f1(YK(.25))}`,{s:5,n:5,c:'dash',w:1.4,op:.7})}
    ${D.curve(pSm0,{s:5,n:5,w:1.6,op:.45})}
    ${D.curve(pSm,{s:5,n:5,w:2.6})}
    ${D.txt(516,f1(YK(.30))+4,'30%',{c:'tm',a:'start',size:10,s:5,n:5})}${D.txt(516,f1(YK(.20))+4,'20%',{c:'tm',a:'start',size:10,s:5,n:5})}
    ${D.txt(f1(XK(78)),f1(YK(sm[0])-4),'ρ = −0,6',{c:'tmb',a:'start',size:11,s:5,n:5,hot:[5]})}
    ${D.txt(700,f1(YK(sm0[12]))-8,'ρ = 0',{c:'tm',a:'end',size:10.5,s:5,n:5})}
    ${D.txt(700,f1(YK(.25))+14,'BSM 25%',{c:'tm',a:'end',size:10.5,s:5,n:5})}
    ${D.txt(f1(XK(70)),538,'K = 70',{c:'tm',size:10.5,s:5,n:5})}${D.txt(f1(XK(100)),538,'100',{c:'tm',size:10.5,s:5,n:5})}${D.txt(f1(XK(130))-8,538,'130',{c:'tm',size:10.5,s:5,n:5})}
    ${D.txt(601,556,'ρ inclina · ξ curva',{c:'tm',size:10.5,s:5,n:5,hot:[5]})}
    <!-- 7 · calibração -->
    ${D.plate({x:730,y:304,w:216,h:262,label:'CALIBRAÇÃO',s:6,n:6,hot:[6]})}
    ${[[sb('v','0'),'0,0625','variância hoje'],['κ','2,0','reversão'],['θ','0,0625','nível longo'],['ξ','0,40','vol da vol'],['ρ','−0,60','alavancagem']].map((q,j)=>
      D.txt(752,344+j*28,q[0],{c:'tx',s:6,n:6}) + D.txt(772,344+j*28,q[1],{c:'tmb',a:'start',size:12,s:6,n:6,hot:[6]}) + D.txt(834,344+j*28,q[2],{c:'t2',a:'start',size:11,s:6,n:6})).join('')}
    ${D.box({x:744,y:486,w:188,h:34,t:'min Σ (σ'+'<tspan dy="3" font-size="74%">mod</tspan><tspan dy="-3"> − σ</tspan><tspan dy="3" font-size="74%">mkt</tspan><tspan dy="-3">)²</tspan>',s:6,n:6,c:'gold',fs:12.5})}
    ${D.txt(838,546,'Feller: 2κθ = 0,25 > ξ² = 0,16',{c:'tm',size:10.5,s:6,n:6,hot:[6]})}
    `;
  },
  steps:[
    {t:'Preço e variância', d:'$dS=rS\\,dt+\\sqrt v\\,S\\,dW_1$', cap:'No Heston a volatilidade deixa de ser constante: o preço S difunde com volatilidade instantânea √v<sub>t</sub>, que é ela própria um processo aleatório. Sob a medida neutra ao risco o drift do preço é a taxa r.',
      ex:'v_0=0{,}0625\\;\\Rightarrow\\;\\sqrt{v_0}=25\\%\\text{ a.a.}'},
    {t:'Variância CIR', d:'$\\kappa(\\theta-v)\\,dt+\\xi\\sqrt v\\,dW_2$', cap:'A variância segue um processo de raiz quadrada (Cox–Ingersoll–Ross): é puxada ao nível de longo prazo θ com velocidade κ e oscila com vol da vol ξ√v. Se 2κθ > ξ² (condição de Feller), v nunca toca zero.',
      ex:'\\kappa=2\\;\\Rightarrow\\;\\text{meia-vida}=\\ln2/\\kappa\\approx0{,}35\\text{ ano}'},
    {t:'Correlação ρ', d:'$dW_1\\,dW_2=\\rho\\,dt$', cap:'Os dois choques são correlacionados por ρ, montado por Cholesky a partir de normais independentes. Com ρ < 0 a volatilidade sobe quando o preço cai (efeito alavancagem, leverage effect), e daí nasce o skew das ações.',
      ex:'dW_2=-0{,}6\\,dW_1+0{,}8\\,Z_2\\sqrt{dt}'},
    {t:'Transformada φ(u)', d:'$\\varphi(u)=e^{C+D\\,v_0}$', cap:'O modelo é afim: a função característica (characteristic function) do log-preço é exponencial-afim em v₀, com C e D vindos de equações de Riccati de solução fechada. Esse foi o achado de Heston (1993).',
      sym:[['\\varphi(u)=\\mathbb E\\big[e^{iu\\ln(S_T/F)}\\big]','função característica'],['C,\\;D','soluções das EDOs de Riccati']]},
    {t:'Preço por Fourier', d:'uma integral real', cap:'Com φ em mãos, o preço vira uma integral numérica em uma dimensão (aqui na forma de Lewis). Não é preciso simular: cada preço custa cerca de um milissegundo, o que viabiliza calibrar.',
      ex:'C(K=100)=15{,}02\\;\\Rightarrow\\;\\sigma_{imp}=25{,}14\\%'},
    {t:'Smile e skew', d:'$\\rho$ inclina, $\\xi$ curva', cap:'Invertendo Black–Scholes sobre os preços de Heston aparece o smile. ρ negativo inclina a curva (puts fora do dinheiro mais caras) e ξ aumenta a curvatura; κ controla quanto o smile se achata com o prazo.',
      ex:'K=80:\\;28{,}1\\%\\quad K=100:\\;25{,}1\\%\\quad K=120:\\;22{,}7\\%'},
    {t:'Calibração', d:'$\\min\\sum(\\sigma^{H}-\\sigma^{mkt})^2$', cap:'Os cinco parâmetros são ajustados à superfície observada minimizando o erro em vol implícita. Calibrado, o modelo precifica exóticas coerentes com as vanillas e mede vega por prazo para o risco de mercado.',
      sym:[['\\Theta=(v_0,\\kappa,\\theta,\\xi,\\rho)','parâmetros'],['2\\kappa\\theta>\\xi^2','Feller: v fica positiva']], ms:5200}
  ],
  fm:[
    {n:0, tex:'dS_t=rS_t\\,dt+\\sqrt{v_t}\\,S_t\\,dW_1', lbl:'preço sob ℚ com variância instantânea v_t'},
    {n:1, tex:'dv_t=\\kappa(\\theta-v_t)\\,dt+\\xi\\sqrt{v_t}\\,dW_2', lbl:'variância CIR: reversão à média e vol da vol'},
    {n:1, tex:'2\\kappa\\theta>\\xi^2', lbl:'condição de Feller'},
    {n:2, tex:'dW_1\\,dW_2=\\rho\\,dt', lbl:'correlação entre os choques de preço e de variância'},
    {n:3, tex:'\\varphi(u)=\\exp\\!\\big(C(u,\\tau)+D(u,\\tau)\\,v_0\\big)', lbl:'função característica exponencial-afim'},
    {n:4, tex:'C=S-\\tfrac{\\sqrt{SK}e^{-rT/2}}{\\pi}\\!\\int_0^{\\infty}\\!\\tfrac{\\mathrm{Re}[e^{iuk}\\varphi(u-\\frac i2)]}{u^2+1/4}du', lbl:'preço por uma integral (Lewis), k = ln(S/K) + rT'},
    {n:5, tex:'\\sigma_{imp}(K)=\\mathrm{BS}^{-1}\\big(C^{H}(K)\\big)', lbl:'smile: inverter Black–Scholes nos preços de Heston'},
    {n:6, tex:'\\min_{\\Theta}\\textstyle\\sum_i\\big(\\sigma^{H}_i(\\Theta)-\\sigma^{mkt}_i\\big)^2', lbl:'calibração por mínimos quadrados em vol implícita'}
  ],
  charts:[
    {name:'Smile por ρ', prov:'calc', note:'Vol implícita de Black–Scholes obtida invertendo preços de Heston calculados pela integral de Lewis (v₀ = θ = 0,0625, κ = 2, ξ = 0,4, T = 0,5, r = 10%). ρ negativo cria o skew das ações; com ρ = 0 o smile é quase simétrico.',
      fn: api => {
        const Ks = Array.from({length:25},(_,i)=>70+2.5*i), ser = rho => { const v = H.smile(.5, Object.assign({},H.P,{rho}), Ks); return Ks.map((K,i)=>[K, v[i]*100]); };
        return DL.C.lines({xmin:70, xmax:130, ymin:18, ymax:34, xl:'strike K (S₀ = 100)', yl:'vol implícita (% a.a.)', xt:[70,80,90,100,110,120,130], yt:[18,22,26,30,34], yf:v=>v+'%', tf:v=>api.nf(v,2)+'%', xf:v=>String(v), dur:2400,
          series:[{name:'ρ = −0,6', pts:ser(-.6)},{name:'ρ = 0', pts:ser(0)},{name:'ρ = +0,5', pts:ser(.5)},{name:'Black–Scholes (√θ = 25%)', pts:[[70,25],[130,25]], col:'#8a96a3', dash:[5,4]}],
          marks:[{x:100, label:'no dinheiro'}]})(api);
      }},
    {name:'Smile por prazo', prov:'calc', note:'Mesmo modelo com ρ = −0,6 em três vencimentos. O skew é mais íngreme nos prazos curtos e se achata nos longos, porque a reversão à média (κ = 2) dilui a incerteza da variância ao longo do tempo.',
      fn: api => {
        const Ks = Array.from({length:25},(_,i)=>70+2.5*i), ser = T => { const v = H.smile(T, H.P, Ks); return Ks.map((K,i)=>[K, v[i]*100]); };
        return DL.C.lines({xmin:70, xmax:130, ymin:18, ymax:36, xl:'strike K (S₀ = 100)', yl:'vol implícita (% a.a.)', xt:[70,80,90,100,110,120,130], yt:[18,22,26,30,34], yf:v=>v+'%', tf:v=>api.nf(v,2)+'%', xf:v=>String(v),
          series:[{name:'T = 0,25', pts:ser(.25)},{name:'T = 1', pts:ser(1)},{name:'T = 2', pts:ser(2)}]})(api);
      }}
  ],
  cards:{
    oque:'Modelo de volatilidade estocástica em que a variância segue um processo CIR com reversão à média, correlacionado ao preço. O preço de opções europeias é semifechado, via função característica.',
    intuicao:'A volatilidade é um segundo ativo invisível: sobe nas quedas (ρ < 0) e volta ao normal com o tempo. Isso engorda a cauda esquerda e entorta o smile.',
    quando:'Opções de ações, índices e câmbio com vários vencimentos; base para exóticas (barreiras, cliquets) e para medir o risco de vega por prazo.',
    limite:'Skew de prazos muito curtos fraco (faltam saltos, como no modelo de Bates), parâmetros instáveis entre calibrações e Feller muitas vezes violada; simular exige esquemas cuidadosos (QE de Andersen).',
    custo:'Uma integral por preço (cerca de 1 ms); calibrar dezenas de opções leva segundos. Exóticas por Monte Carlo com discretização da variância.'
  },
  refs:[
    {k:'paper', t:'Heston, S. L. (1993). A closed-form solution for options with stochastic volatility with applications to bond and currency options. Review of Financial Studies, 6(2), 327–343.', u:'https://doi.org/10.1093/rfs/6.2.327'},
    {k:'paper', t:'Cox, J. C.; Ingersoll, J. E.; Ross, S. A. (1985). A theory of the term structure of interest rates. Econometrica, 53(2), 385–407.', u:'https://doi.org/10.2307/1911242'},
    {k:'paper', t:'Albrecher, H.; Mayer, P.; Schoutens, W.; Tistaert, J. (2007). The little Heston trap. Wilmott Magazine, janeiro, 83–92.'},
    {k:'read', t:'Lewis, A. L. (2000). Option Valuation under Stochastic Volatility. Newport Beach: Finance Press.'},
    {k:'read', t:'Gatheral, J. (2006). The Volatility Surface: A Practitioner’s Guide. Hoboken: Wiley.'}
  ],
  books:[]
});
})();
