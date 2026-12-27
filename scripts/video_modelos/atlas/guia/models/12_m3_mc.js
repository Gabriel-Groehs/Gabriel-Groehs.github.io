/* Monte Carlo e Reamostragem (guia, cap. 12) — probabilidade de cauda de um portfólio de crédito (modelo de um fator, Vasicek):
   PD = 2%, ρ = 0,15, evento "perda da carteira > 10%" ⇔ Z < z* = −2,252 (p = 1,216%). Monte Carlo simples, antitética e amostragem
   por importância N(z*,1) (variâncias exatas por quadratura), erro × N e bootstrap percentil de uma PD (250 contratos, 5 defaults;
   com B → ∞ a distribuição bootstrap é exatamente Bin(250; 0,02)/250). Tudo sai das contas abaixo (conferido em Python). */
(function(){
const PD = .02, RHO = .15, XL = .10, NMC = 10000, NB = 250, DB = 5;
const erf = x => { const t = 1/(1+.3275911*Math.abs(x)), y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - .284496736)*t + .254829592)*t*Math.exp(-x*x); return x >= 0 ? y : -y; };
const Phi = z => .5*(1+erf(z/Math.SQRT2)), phi = z => Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
function PhiInv(p){ let a = -10, b = 10; for (let i=0;i<80;i++){ const m = (a+b)/2; if (PhiP(m) < p) a = m; else b = m; } return (a+b)/2; }
function PhiP(z){ // Φ de alta precisão (série/fração contínua) para a cauda
  if (z > -3 && z < 3) return .5*(1+erfS(z/Math.SQRT2));
  return .5*erfcC(Math.abs(z)/Math.SQRT2)*(z < 0 ? 1 : 0) + (z > 0 ? 1 - .5*erfcC(z/Math.SQRT2) : 0);
}
function erfS(x){ let s = x, t = x; for (let n=1;n<80;n++){ t *= -x*x/n; s += t/(2*n+1); } return 2/Math.sqrt(Math.PI)*s; }
function erfcC(x){ let f = 0; for (let k=60;k>=1;k--) f = k/2/(x+f); return Math.exp(-x*x)/Math.sqrt(Math.PI)/(x+f); }
const C0 = PhiInv(PD), ZS = (C0 - Math.sqrt(1-RHO)*PhiInv(XL))/Math.sqrt(RHO), P = PhiP(ZS);
const LOSS = z => PhiP((C0 - Math.sqrt(RHO)*z)/Math.sqrt(1-RHO));
const VPL = P*(1-P), SEPL = Math.sqrt(VPL/NMC);
/* variância exata do estimador por importância com proposta N(μ,1), μ = z*: ∫ φ²/φ_μ sobre z < z*, menos p² */
function vIS(mu){ const n = 20000, a = ZS-12, h = (ZS-a)/n; let s = 0; for (let i=0;i<n;i++){ const z = a+(i+.5)*h; s += phi(z)*phi(z)/phi(z-mu); } return s*h - P*P; }
const VIS = vIS(ZS), SEIS = Math.sqrt(VIS/NMC), GAIN = VPL/VIS, VAN = P*(1-2*P), GAN = VPL/VAN, WZ = Math.exp(-ZS*ZS/2);
const N5PL = VPL/Math.pow(.05*P,2), N5IS = VIS/Math.pow(.05*P,2);
/* bootstrap: d* ~ Bin(250; 0,02) */
const PB = DB/NB, lgm = [0]; for (let i=1;i<=NB+1;i++) lgm[i] = lgm[i-1] + Math.log(i);
const pmf = k => Math.exp(lgm[NB] - lgm[k] - lgm[NB-k] + k*Math.log(PB) + (NB-k)*Math.log(1-PB));
const QLO = 1, QHI = 10, SEB = Math.sqrt(PB*(1-PB)/NB), WLO = PB-1.96*SEB, WHI = PB+1.96*SEB, CPLO = .006525, CPHI = .046054;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const ki = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const sci = v => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return f(m,2) + '×10' + String(e).replace('-','⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
const path = (fn, a, b, m, X, Y) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X(t).toFixed(1) + ' ' + Y(fn(t)).toFixed(1); }).join(' L');
let seed = 11; const U = () => { seed = (seed*1664525 + 1013904223) >>> 0; return seed/4294967296; };
const G = () => Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(2*Math.PI*U());
const ZP = Array.from({length:170}, () => G()), YP = ZP.map(() => U()), ZI = Array.from({length:170}, () => ZS + G()), YI = ZI.map(() => U());

DL.model({
  id:'mc', name:'Monte Carlo', full:'Cauda de perda de crédito: Monte Carlo, importância e bootstrap',
  authors:'Nicholas Metropolis & Stanislaw Ulam · Bradley Efron', venue:'Journal of the American Statistical Association (1949) · The Annals of Statistics (1979)', year:1949,
  fam:'m3', tipo:'rep', apps:['tab'],
  summary:'Estimar a chance de a perda da carteira passar de 10% (1,2%) exige 32 mil sorteios no Monte Carlo simples. Com amostragem por importância bastam mil: a variância cai 31 vezes. O bootstrap dá o intervalo.',
  diaTitle:'perda no modelo de um fator, Monte Carlo simples, importância, variância, erro × N e bootstrap',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col) => `<g ${D.dat({s,n:s,hot:[s]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    const dots = (zs, ys, s, x0, y0, hit) => zs.map((z,i) => z > -4 && z < 4 ? dot(x0+z*31, y0+ys[i]*20, s, 2.1, hit(z) ? '#e0891f' : '#7d8b9b') : '').join('');
    /* P0 */
    const X0 = z => 40 + (z+4)/5.5*250, Y0 = v => 200 - v*120/.3;
    /* P1/P2 */
    const XS = z => 165 + z*31;
    /* P4 */
    const X4 = l => 40 + (l-2)/4*250 + 315, Y4 = l => 500 - (l+5)/3.5*120 + 0;
    const sePL = n => Math.log10(Math.sqrt(VPL/n)), seIS = n => Math.log10(Math.sqrt(VIS/n));
    const lt = Math.log10(.05*P);
    /* P5 */
    const NK = 17, BX = k => 672 + (k+.5)*246/NK, BH = 100, BY = v => 490 - BH*v/.18;
    const bpm = Array.from({length:NK}, (_,k) => pmf(k));
    /* P3 */
    const gv = [1, GAN, GAIN];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'PERDA L(Z) · UM FATOR',s:0,n:0,hot:[0]})}
    ${hline(40,290,200,0)}
    ${D.curve(path(phi, -4, 1.5, 60, X0, v => 200 - v*40/.4),{c:'dash',s:0,n:0,w:1.3,col:'#7d8b9b'})}
    ${D.curve(path(LOSS, -4, 1.5, 90, X0, v => Y0(Math.min(v,.3))),{s:0,n:0,w:2.6})}
    ${D.curve(`M40 ${Y0(XL).toFixed(1)} L${X0(ZS).toFixed(1)} ${Y0(XL).toFixed(1)} L${X0(ZS).toFixed(1)} 200`,{c:'dash',s:0,n:0,w:1.4})}
    ${dot(X0(ZS), Y0(XL), 0, 4.5)}
    ${D.txt(X0(ZS)+8,Y0(XL)-8,'z* = '+f(ZS,3),{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(46,Y0(XL)-6,'10%',{c:'tm',a:'start',s:0,n:0,size:10})}
    ${[-4,-2,0,1].map(z => D.txt(X0(z),214,String(z).replace('-','−'),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,232,'L(Z) = Φ[(Φ⁻¹(PD) − √ρ·Z)/√(1−ρ)]',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,249,'PD = 2% · ρ = 0,15 · Z ~ N(0,1) · tracejado: φ(Z)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,266,'p = P(L > 10%) = Φ(z*) = '+pc(P,3),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'MONTE CARLO SIMPLES',s:1,n:1,hot:[1]})}
    ${hline(350,610,200,1)}
    ${D.curve(path(phi, -4, 4, 80, z => XS(z)+315, v => 200 - v*110/.4),{s:1,n:1,w:2.2})}
    ${dots(ZP, YP, 1, 480, 176, z => z < ZS)}
    ${D.curve(`M${XS(ZS)+315} 82 L${XS(ZS)+315} 200`,{c:'dash',s:1,n:1,w:1.4})}
    ${D.txt(XS(ZS)+315-4,92,'z*',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${[-4,-2,0,2,4].map(z => D.txt(XS(z)+315,214,String(z).replace('-','−'),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(480,232,'p̂ = (1/N) Σ 1{Zᵢ &lt; z*} · Zᵢ ~ N(0, 1)',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,249,'N = 10.000 → ≈ '+ki(NMC*P)+' acertos (laranja)',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,265,'EP = √(p(1−p)/N) = '+f(100*SEPL,3)+' p.p. = '+f(100*SEPL/P,1)+'% de p',{c:'t2',s:1,n:1,hot:[1],size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'AMOSTRAGEM POR IMPORTÂNCIA',s:2,n:2,hot:[2]})}
    ${hline(672,918,200,2)}
    ${D.curve(path(phi, -4, 4, 80, z => XS(z)+630, v => 200 - v*110/.4),{c:'dash',s:2,n:2,w:1.5,col:'#7d8b9b'})}
    ${D.curve(path(z => phi(z-ZS), -4, 4, 80, z => XS(z)+630, v => 200 - v*110/.4),{s:2,n:2,w:2.4})}
    ${dots(ZI, YI, 2, 795, 176, z => z < ZS)}
    ${D.curve(`M${XS(ZS)+630} 82 L${XS(ZS)+630} 200`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.txt(XS(ZS)+630+6,92,'μ = z*',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11})}
    ${[-4,-2,0,2,4].map(z => D.txt(XS(z)+630,214,String(z).replace('-','−'),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,232,'Zᵢ ~ N(z*, 1) · p̂ = (1/N) Σ 1{Zᵢ&lt;z*}·w(Zᵢ)',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,249,'w = φ(z)/φ(z−μ) = e'+sb('','','−μz+μ²/2')+' · w(z*) = '+f(WZ,3),{c:'t2',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,265,'metade dos sorteios cai na região (50%)',{c:'t2',s:2,n:2,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'GANHO DE VARIÂNCIA',s:3,n:3,hot:[3]})}
    ${hline(40,290,470,3)}
    ${D.bars({x:50,y:380,w:230,h:90,vals:gv,max:36,gap:22,s:3,n:3,labels:['simples','antitética','importância'],lsize:10.5,vlabels:gv.map(v => f(v,v<2?2:1)+'×')})}
    ${D.txt(165,500,'Var por sorteio: '+sci(VPL)+' · '+sci(VAN)+' · '+sci(VIS),{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,517,'antitética: Cov(1{Z&lt;z*}, 1{−Z&lt;z*}) = −p², ganho 1,01×',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,534,'importância: Var = E_q[1{z&lt;z*}·w²] − p²',{c:'tmb',s:3,n:3,hot:[3],size:11})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'ERRO-PADRÃO × N',s:4,n:4,hot:[4]})}
    ${hline(355,605,500,4)}
    ${D.curve(`M355 ${Y4(lt).toFixed(1)} L605 ${Y4(lt).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.3})}
    ${D.curve(path(l => sePL(Math.pow(10,l)), 2, 6, 40, X4, Y4),{s:4,n:4,w:2.6,col:'#7d8b9b'})}
    ${D.curve(path(l => seIS(Math.pow(10,l)), 2, 6, 40, X4, Y4),{s:4,n:4,w:2.6})}
    ${[Math.log10(N5PL), Math.log10(N5IS)].map((l,i) => D.curve(`M${X4(l).toFixed(1)} ${Y4(lt).toFixed(1)} L${X4(l).toFixed(1)} 500`,{c:'dash',s:4,n:4,w:1.2}) + dot(X4(l), Y4(lt), 4, 4, i ? undefined : '#7d8b9b')).join('')}
    ${[2,3,4,5,6].map(l => D.txt(X4(l),514,'10'+'⁰¹²³⁴⁵⁶⁷⁸⁹'[l],{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(X4(Math.log10(N5PL))+6,Y4(lt)-8,ki(N5PL),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(X4(Math.log10(N5IS))-6,Y4(lt)-8,ki(N5IS),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(358,Y4(lt)+16,'5% de p',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${D.txt(480,329,'cinza: simples · azul: importância · log–log, N sorteios',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,531,'EP ∝ 1/√N nos dois · N = σ²/(0,05·p)²',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,546,ki(N5PL)+' contra '+ki(N5IS)+' sorteios: '+f(N5PL/N5IS,0)+' vezes menos',{c:'t2',s:4,n:4,hot:[4],size:11})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'BOOTSTRAP · PD DE 250',s:5,n:5,hot:[5]})}
    ${hline(672,918,490,5)}
    ${D.bars({x:672,y:490-BH,w:246,h:BH,vals:bpm,max:.18,gap:2,s:5,n:5,cols:(i) => (i >= QLO && i <= QHI) ? 'var(--bc)' : '#b9c3ce'})}
    ${[QLO,QHI].map(k => D.curve(`M${BX(k).toFixed(1)} 370 L${BX(k).toFixed(1)} 490`,{c:'dash',s:5,n:5,w:1.4})).join('')}
    ${[0,5,10,15].map(k => D.txt(BX(k),504,String(k),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(795,366,'d* ~ Bin(250; 0,02) · 5 defaults em 250 (2,0%)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,520,'percentil 95%: ['+pc(QLO/NB)+'; '+pc(QHI/NB)+']',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,535,'Wald ['+pc(WLO)+'; '+pc(WHI)+'] · exato ['+pc(CPLO)+'; '+pc(CPHI)+']',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,548,'EP bootstrap = '+f(100*SEB,2)+' p.p.',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Alvo e modelo', d:'$p=P(L>10\\%)$', cap:'Na carteira de um fator (Vasicek), com PD 2% e correlação 0,15, a perda passa de 10% quando o fator sistêmico Z cai abaixo de z* = −2,252. A probabilidade p = 1,216% é um evento raro.',
      ex:'p=\\Phi(-2{,}252)='+tx(P,5)},
    {t:'Monte Carlo simples', d:'$\\hat p=\\tfrac1N\\sum \\mathbb 1\\{Z_i<z^*\\}$', cap:'Sorteie N = 10.000 valores de Z e conte os que ficam abaixo de z*: só cerca de 122 acertos. O erro-padrão é √(p(1−p)/N) = 0,110 p.p., ou 9,0% do próprio p.',
      ex:'\\sqrt{0{,}01216\\cdot0{,}98784/10^{4}}='+tx(SEPL,5)},
    {t:'Importância', d:'$Z\\sim N(z^*,1)$ e peso $w$', cap:'Sorteie Z de N(z*; 1), onde o evento é comum (50% de acertos), e corrija cada acerto pelo peso w = φ(z)/φ(z−μ). Em z* o peso vale 0,079 e o estimador segue não viesado.',
      ex:'w(z^*)=e^{-2{,}252^{2}/2}='+tx(WZ,4)},
    {t:'Variância comparada', d:'antitética × importância', cap:'A antitética (Z e −Z) quase não ajuda na cauda: os eventos são disjuntos e o ganho é 1,01 vez. A importância reduz a variância 31,3 vezes: de 1,20×10⁻² para 3,84×10⁻⁴ por sorteio.',
      ex:'\\tfrac{1{,}201\\times10^{-2}}{3{,}835\\times10^{-4}}='+tx(GAIN,1)},
    {t:'Erro × N', d:'$\\mathrm{EP}\\propto 1/\\sqrt N$', cap:'O erro cai com 1/√N nos dois métodos, mas em níveis diferentes. Para 5% de erro relativo em p, o simples pede 32.496 sorteios e a importância, 1.038: 31 vezes menos.',
      ex:'N=\\tfrac{\\sigma^2}{(0{,}05\\,p)^2}:\\ 32.496\\ \\text{contra}\\ 1.038'},
    {t:'Bootstrap', d:'$d^*\\sim\\text{Bin}(250;0{,}02)$', cap:'Com 5 defaults em 250 contratos, reamostrar com reposição dá d* ~ Bin(250; 0,02). O intervalo percentil de 95% é [0,40%; 4,00%], contra Wald [0,26%; 3,74%] e exato [0,65%; 4,61%].',
      ex:'\\text{IC}_{95\\%}=[0{,}40\\%;\\,4{,}00\\%]', ms:5400}
  ],
  fm:[
    {n:0, tex:'L(Z)=\\Phi\\!\\Big(\\frac{\\Phi^{-1}(PD)-\\sqrt\\rho\\,Z}{\\sqrt{1-\\rho}}\\Big)', lbl:'perda da carteira no modelo de um fator'},
    {n:1, tex:'\\hat p=\\frac1N\\sum_{i=1}^{N}\\mathbb 1\\{Z_i<z^*\\},\\quad Z_i\\sim N(0,1)', lbl:'Monte Carlo simples'},
    {n:2, tex:'\\hat p_{IS}=\\frac1N\\sum_i\\mathbb 1\\{Z_i<z^*\\}\\,\\frac{\\varphi(Z_i)}{\\varphi(Z_i-\\mu)}', lbl:'amostragem por importância, Z ~ N(μ, 1)'},
    {n:3, tex:'\\mathrm{Var}_{IS}=\\mathbb E_q\\big[\\mathbb 1\\{Z<z^*\\}w^{2}\\big]-p^{2}', lbl:'variância do estimador por importância'},
    {n:4, tex:'\\mathrm{EP}=\\sqrt{\\sigma^{2}/N}\\ \\Rightarrow\\ N=\\sigma^{2}/(0{,}05\\,p)^{2}', lbl:'erro-padrão e N para 5% de erro relativo'},
    {n:5, tex:'p^{*}_{b}=d^{*}_{b}/n,\\quad \\big[p^{*}_{(2{,}5\\%)},\\,p^{*}_{(97{,}5\\%)}\\big]', lbl:'bootstrap: intervalo percentil'}
  ],
  charts:[
    {name:'Erro-padrão × tamanho da amostra', prov:'calc', note:'Erro-padrão de p̂ para o Monte Carlo simples e para a importância, de 100 a 1 milhão de sorteios (variâncias exatas por quadratura). A linha de importância fica sempre 5,6 vezes abaixo.',
      fn: api => {
        const A = [], B = [];
        for (let i=0;i<=40;i++){ const l = 2 + 4*i/40, n = Math.pow(10,l); A.push([n, Math.sqrt(VPL/n)]); B.push([n, Math.sqrt(VIS/n)]); }
        return DL.C.lines({xmin:100, xmax:1e6, ymin:1e-5, ymax:2e-2, xlog:true, ylog:true, xl:'sorteios N', yl:'erro-padrão de p̂', l:66, xt:[1e2,1e3,1e4,1e5,1e6], yt:[1e-5,1e-4,1e-3,1e-2], xf:v => '10'+'⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.round(Math.log10(v))], yf:v => (v*100).toString().replace('.',',')+'%', tf:v => api.nf(v*100,4)+'%',
          series:[{name:'simples', pts:A, col:DL.SER[5], w:2.6},{name:'importância', pts:B, col:DL.SER[0], w:2.6}], dur:2400})(api);
      }},
    {name:'Distribuição bootstrap de d*', prov:'calc', note:'Para uma amostra Bernoulli com 5 defaults em 250, o bootstrap com B → ∞ é exatamente Bin(250; 0,02). O intervalo percentil de 95% vai de 1 a 10 defaults.',
      fn: api => DL.C.lines({xmin:0, xmax:16, ymin:0, ymax:20, xl:'defaults d* na reamostra (de 250)', yl:'probabilidade (%)', xt:[0,4,8,12,16], yt:[0,5,10,15,20], xf:v => String(v), tf:v => api.nf(v,2)+'%',
        series:[{name:'Bin(250; 0,02)', pts:Array.from({length:17}, (_,k) => [k, 100*pmf(k)]), col:DL.SER[0], w:2.6}], marks:[{x:1, label:'2,5%'},{x:10, label:'97,5%'}], dur:2400})(api)}
  ],
  cards:{
    oque:'Calcula probabilidades e quantis por sorteio aleatório; a importância desloca os sorteios para a cauda e o bootstrap reamostra os dados para medir incerteza.',
    intuicao:'Para eventos raros, sorteie onde o evento acontece e corrija com pesos: o mesmo erro com 31 vezes menos simulações.',
    quando:'VaR e perdas de cauda de crédito, risco operacional, precificação de derivativos e intervalos de confiança sem fórmula fechada.',
    limite:'Má proposta de importância gera pesos explosivos e variância infinita; o bootstrap falha com poucos dados e dependência temporal sem blocos.',
    custo:'Erro ∝ 1/√N: cada casa decimal custa 100 vezes mais sorteios; quasi-Monte Carlo e variáveis de controle melhoram a taxa.'
  },
  refs:[
    {k:'paper', t:'Metropolis, N.; Ulam, S. (1949). The Monte Carlo method. Journal of the American Statistical Association, 44(247), 335–341.', u:'https://doi.org/10.1080/01621459.1949.10483310'},
    {k:'paper', t:'Efron, B. (1979). Bootstrap methods: another look at the jackknife. The Annals of Statistics, 7(1), 1–26.', u:'https://doi.org/10.1214/aos/1176344552'},
    {k:'read', t:'Glasserman, P. (2004). Monte Carlo Methods in Financial Engineering. Springer.'}
  ],
  books:[]
});
})();
