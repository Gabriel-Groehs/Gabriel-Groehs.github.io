/* Cálculo IV (guia, cap. 13) — integrais múltiplas, jacobiano e quadratura em dimensão alta aplicados ao default conjunto de dois devedores:
   PD = 2%, correlação de ativos ρ = 0,20, c = Φ⁻¹(2%) = −2,054; p12 = P(X1<c, X2<c) = ∬ φ2 = ∫ Φ[(c−√ρ z)/√(1−ρ)]² φ(z) dz (condicionando no fator),
   resolvida por Gauss–Hermite (n = 2, 3, 5, 10) e comparada com a integral exata (trapézio fino). Jacobiano polar: det = r.
   Tudo sai das contas abaixo (conferido em Python com numpy.polynomial.hermite). */
(function(){
const PD = .02, RHO = .20;
const erfS = x => { let s = x, t = x; for (let n=1;n<90;n++){ t *= -x*x/n; s += t/(2*n+1); } return 2/Math.sqrt(Math.PI)*s; };
const erfcC = x => { let f = 0; for (let k=70;k>=1;k--) f = k/2/(x+f); return Math.exp(-x*x)/Math.sqrt(Math.PI)/(x+f); };
const Phi = z => Math.abs(z) < 3 ? .5*(1+erfS(z/Math.SQRT2)) : (z < 0 ? .5*erfcC(-z/Math.SQRT2) : 1 - .5*erfcC(z/Math.SQRT2));
const phi = z => Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
function PhiInv(p){ let a = -10, b = 10; for (let i=0;i<90;i++){ const m = (a+b)/2; if (Phi(m) < p) a = m; else b = m; } return (a+b)/2; }
const C = PhiInv(PD);
const cond = (z, rho) => Phi((PhiInv(PD) - Math.sqrt(rho)*z)/Math.sqrt(1-rho));
const g = z => Math.pow(cond(z, RHO), 2)*phi(z);
function p12Of(rho){ const n = 3000, a = -9, b = 9, h = (b-a)/n, c = PhiInv(PD); let s = 0; for (let i=0;i<=n;i++){ const z = a+i*h, q = Phi((c - Math.sqrt(rho)*z)/Math.sqrt(1-rho)); s += (i===0||i===n ? .5 : 1)*q*q*phi(z); } return s*h; }
const P12 = p12Of(RHO), P2 = PD*PD, RHOD = (P12-P2)/(PD*(1-PD));
function gaussHermite(n){   // nós e pesos de ∫ e^{−x²} f(x) dx
  const x = new Array(n), w = new Array(n), m = (n+1) >> 1; let z = 0;
  for (let i=0;i<m;i++){
    if (i === 0) z = Math.sqrt(2*n+1) - 1.85575*Math.pow(2*n+1, -1/6);
    else if (i === 1) z -= 1.14*Math.pow(n, .426)/z;
    else if (i === 2) z = 1.86*z - .86*x[0];
    else if (i === 3) z = 1.91*z - .91*x[1];
    else z = 2*z - x[i-2];
    let pp = 0;
    for (let it=0; it<30; it++){
      let p1 = Math.pow(Math.PI, -.25), p2 = 0;
      for (let j=1;j<=n;j++){ const p3 = p2; p2 = p1; p1 = z*Math.sqrt(2/j)*p2 - Math.sqrt((j-1)/j)*p3; }
      pp = Math.sqrt(2*n)*p2; const z1 = z; z = z1 - p1/pp; if (Math.abs(z-z1) < 1e-14) break;
    }
    x[i] = z; x[n-1-i] = -z; w[i] = 2/(pp*pp); w[n-1-i] = w[i];
  }
  return {x, w};
}
function ghP12(n){ const G = gaussHermite(n); let s = 0; for (let i=0;i<n;i++){ const q = cond(Math.SQRT2*G.x[i], RHO); s += G.w[i]*q*q; } return s/Math.sqrt(Math.PI); }
const NS = [2,3,5,10], GH = NS.map(n => ({n, v:ghP12(n)})), ERR = GH.map(r => Math.abs(r.v-P12)/P12);
const G5 = gaussHermite(5), Z5 = G5.x.map(x => Math.SQRT2*x).sort((a,b) => a-b);
const TH = Math.PI/6, RR = 1.5, JM = [[Math.cos(TH), -RR*Math.sin(TH)], [Math.sin(TH), RR*Math.cos(TH)]], DETJ = JM[0][0]*JM[1][1] - JM[0][1]*JM[1][0];
const SDF = (() => { const n = 3000, a = -9, b = 9, h = (b-a)/n; let s = 0; for (let i=0;i<=n;i++){ const z = a+i*h, q = cond(z, RHO); s += q*q*q*q*phi(z); } return Math.sqrt(s*h - P12*P12); })();
const MCSE = SDF/Math.sqrt(1e4)/P12;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const sup = n => String(n).replace('-','⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci = (v, d=1) => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return f(m,d) + '×10' + sup(e); };
const path = (fn, a, b, m, X, Y) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X(t).toFixed(1) + ' ' + Y(fn(t)).toFixed(1); }).join(' L');

DL.model({
  id:'calc4', name:'Cálculo IV', full:'Integrais múltiplas: jacobiano, condicionamento e Gauss–Hermite no default conjunto',
  authors:'Carl Friedrich Gauss · Charles Hermite', venue:'Métodos de quadratura gaussiana',
  fam:'m4', tipo:'rep', apps:['tab'],
  summary:'A chance de dois devedores de PD 2% falharem juntos é uma integral dupla. Condicionando no fator sistêmico, ela vira uma integral 1D que 5 pontos de Gauss–Hermite resolvem com erro de 0,02%: 0,1100%.',
  diaTitle:'região de default, jacobiano polar, condicionamento no fator, Gauss–Hermite e dimensão',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col) => `<g ${D.dat({s,n:s,hot:[s]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    const area = (d, s, op) => `<g ${D.dat({s,n:s,hot:[s]})}><path d="${d}" fill="var(--bc)" fill-opacity="${op||.2}" stroke="none"/></g>`;
    /* P0: região de default no plano (X1, X2) */
    const XP = u => 165 + u*22, YP = v => 126 - v*21;
    const ell = r => 'M' + Array.from({length:61}, (_,i) => { const t = 2*Math.PI*i/60, x = r*Math.cos(t), y = RHO*r*Math.cos(t) + Math.sqrt(1-RHO*RHO)*r*Math.sin(t); return XP(x).toFixed(1)+' '+YP(y).toFixed(1); }).join(' L');
    /* P1: polares */
    const PC = [415,128], PR = 19;
    const pol = (r, t) => [PC[0]+PR*r*Math.cos(t), PC[1]-PR*r*Math.sin(t)];
    const ring = (r) => 'M' + Array.from({length:49}, (_,i) => pol(r, 2*Math.PI*i/48).map(v => v.toFixed(1)).join(' ')).join(' L');
    const sector = (r0, r1, t0, t1) => { const a = [], n = 10; for (let i=0;i<=n;i++) a.push(pol(r1, t0+(t1-t0)*i/n)); for (let i=n;i>=0;i--) a.push(pol(r0, t0+(t1-t0)*i/n)); return 'M' + a.map(p => p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L') + ' Z'; };
    /* P2: integrando */
    const X2 = z => 795 + z*31, Y2 = v => 200 - v*112/.00055;
    /* P4: custo */
    const X4 = d => 355 + (d-1)/11*250, Y4 = l => 500 - l/12*120;
    /* P5 */
    const bh = 90, bmax = .0013;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'REGIÃO DE DEFAULT (X₁, X₂)',s:0,n:0,hot:[0]})}
    ${area(`M${XP(-3.5)} ${YP(C)} L${XP(C).toFixed(1)} ${YP(C).toFixed(1)} L${XP(C).toFixed(1)} ${YP(-3.5)} L${XP(-3.5)} ${YP(-3.5)} Z`, 0, .28)}
    ${hline(XP(-3.5),XP(3.5),YP(0),0)}
    ${D.curve(`M${XP(0)} ${YP(3.5)} L${XP(0)} ${YP(-3.5)}`,{s:0,n:0,col:'#7d8b9b',w:1.3})}
    ${[1,2,3].map(r => D.curve(ell(r),{s:0,n:0,w:r===2?2:1.4})).join('')}
    ${D.curve(`M${XP(C).toFixed(1)} ${YP(3.5)} L${XP(C).toFixed(1)} ${YP(-3.5)}`,{c:'dash',s:0,n:0,w:1.4})}
    ${D.curve(`M${XP(-3.5)} ${YP(C).toFixed(1)} L${XP(3.5)} ${YP(C).toFixed(1)}`,{c:'dash',s:0,n:0,w:1.4})}
    ${D.txt(XP(C),YP(3.5)-4,'c',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(XP(3.5)+4,YP(C)+4,'c',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(XP(3.5)+4,YP(0)+4,'X₁',{c:'tm',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(XP(0)+4,YP(3.5)-4,'X₂',{c:'tm',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(165,232,'P(X₁ &lt; c, X₂ &lt; c) = ∬ φ₂(x₁, x₂; ρ) dx₁dx₂',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,249,'c = Φ⁻¹(2%) = '+f(C,3)+' · ρ = 0,20 · sombreado: ambos em default',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,265,'elipses: 1, 2 e 3 desvios da normal bivariada',{c:'t2',s:0,n:0,size:10.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'JACOBIANO · COORDENADAS POLARES',s:1,n:1,hot:[1]})}
    ${area(sector(1.5, 2.1, Math.PI/6, Math.PI/3), 1, .35)}
    ${[1,2,3].map(r => D.curve(ring(r),{s:1,n:1,w:1.3})).join('')}
    ${Array.from({length:12}, (_,i) => D.curve(`M${PC[0]} ${PC[1]} L${pol(3.2, i*Math.PI/6).map(v => v.toFixed(1)).join(' ')}`,{s:1,n:1,w:1,col:'#9aa7b5'})).join('')}
    ${D.txt(pol(1.8,Math.PI/4)[0]+16,pol(1.8,Math.PI/4)[1]-6,'r dr dθ',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.grid({x:512,y:88,rows:2,cols:2,cell:44,gap:3,s:1,n:1,vals:(i,j) => .5,nums:true,fmt:(v,i,j) => f(JM[i][j],3),badge:false})}
    ${D.txt(534,80,'J em r = 1,5 · θ = 30°',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(560,196,'det J = '+f(DETJ,2),{c:'tmb',s:1,n:1,hot:[1],size:12})}
    ${D.txt(480,232,'dx dy = |det ∂(x,y)/∂(r,θ)| dr dθ = r dr dθ',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,249,'∬ e'+sb('','','−(x²+y²)')+' dx dy = ∫∫ e'+sb('','','−r²')+' r dr dθ = π',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,265,'daí ∫ e'+sb('','','−x²')+' dx = √π = '+f(Math.sqrt(Math.PI),4),{c:'t2',s:1,n:1,size:10.5})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CONDICIONAR NO FATOR Z',s:2,n:2,hot:[2,3]})}
    ${hline(672,918,200,2)}
    ${area(path(g, -4, 4, 100, X2, Y2) + ` L${X2(4)} 200 L${X2(-4)} 200 Z`, 2, .18)}
    ${D.curve(path(g, -4, 4, 100, X2, Y2),{s:2,n:2,w:2.6})}
    ${Z5.map(z => D.curve(`M${X2(z).toFixed(1)} ${Y2(g(z)).toFixed(1)} L${X2(z).toFixed(1)} 200`,{c:'dash',s:3,n:3,w:1.2}) + dot(X2(z), 200, 3, 4, '#e0891f')).join('')}
    ${[-4,-2,0,2,4].map(z => D.txt(X2(z),214,String(z).replace('-','−'),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,232,'p₁₂ = ∫ Φ[(c − √ρ·z)/√(1−ρ)]² φ(z) dz',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,249,'dado Z, os defaults são independentes · laranja: 5 nós',{c:'t2',s:2,n:2,hot:[3],size:10.5})}
    ${D.txt(795,265,'área = '+pc(P12,4)+' · integral 1D, não 2D',{c:'t2',s:2,n:2,hot:[2],size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'GAUSS–HERMITE · n NÓS',s:3,n:3,hot:[3]})}
    ${[[44,'n'],[130,'p₁₂ (%)'],[240,'erro relativo']].map(([x,t]) => D.txt(x,342,t,{c:'tmb',s:3,n:3,hot:[3],size:11})).join('')}
    ${hline(30,298,349,3)}
    ${GH.map((r,i) => [[44,String(r.n)],[130,f(100*r.v,5)],[240,sci(ERR[i])]].map(([x,t]) => D.txt(x,368+i*19,t,{c:'t2',s:3,n:3,hot:i===2?[3]:[],size:11})).join('')).join('')}
    ${[[44,'exata'],[130,f(100*P12,5)],[240,'—']].map(([x,t]) => D.txt(x,368+4*19,t,{c:'tmb',s:3,n:3,hot:[3],size:11})).join('')}
    ${D.bars({x:44,y:462,w:230,h:38,vals:ERR.map(e => -Math.log10(e)),max:7,gap:16,s:3,n:3,labels:NS.map(n => 'n = '+n),lsize:10})}
    ${D.txt(165,530,'barras: dígitos corretos de p₁₂ por número de nós',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,545,'∫ f(z)φ(z)dz ≈ π'+sb('','','−½')+' Σ wᵢ f(√2·xᵢ)',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'MALDIÇÃO DA DIMENSÃO',s:4,n:4,hot:[4]})}
    ${hline(355,605,500,4)}
    ${D.curve(`M355 ${Y4(4).toFixed(1)} L605 ${Y4(4).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.6,col:'#e0891f'})}
    ${D.curve(path(d => d, 1, 12, 11, X4, d => Y4(d*Math.log10(10))),{s:4,n:4,w:2.4,col:'#7d8b9b'})}
    ${D.curve(path(d => d, 1, 12, 11, X4, d => Y4(d*Math.log10(5))),{s:4,n:4,w:2.6})}
    ${dot(X4(10), Y4(10*Math.log10(5)), 4, 4, undefined)}
    ${D.curve(`M${X4(10).toFixed(1)} ${Y4(10*Math.log10(5)).toFixed(1)} L${X4(10).toFixed(1)} 500`,{c:'dash',s:4,n:4,w:1.2})}
    ${D.txt(X4(10)-6,490,'d = 10: 5¹⁰ = 9,8×10⁶',{c:'tmb',a:'end',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(X4(1)+2,352,'laranja: Monte Carlo, N = 10⁴ sorteios',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(X4(12),Y4(12)+14,'10ᵈ',{c:'tm',a:'end',s:4,n:4,size:10.5})}
    ${[1,4,8,12].map(d => D.txt(X4(d),514,String(d),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,329,'avaliações do integrando × dimensão d (log)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,531,'produto de grades: mᵈ avaliações · cinza m = 10, azul m = 5',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,546,'MC: erro ∝ 1/√N em qualquer d',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'DEFAULT CONJUNTO',s:5,n:5,hot:[5]})}
    ${hline(672,918,480,5)}
    ${D.bars({x:700,y:480-bh,w:190,h:bh,vals:[P2,P12],max:bmax,gap:50,s:5,n:5,labels:['independência p²','conjunto p₁₂'],lsize:10.5,vlabels:[pc(P2,3),pc(P12,3)]})}
    ${D.txt(795,366,'probabilidade de os dois defaultarem no horizonte',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,512,'p₁₂ = '+f(P12/P2,2)+'·p² · 1 par em '+Math.round(1/P12)+', não 1 em 2.500',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,528,'ρ_D = (p₁₂ − p²)/(p(1−p)) = '+pc(RHOD),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,544,'MC com 10⁴ sorteios: EP relativo '+pc(MCSE,1)+' · 5 nós: 0,02%',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Região de default', d:'$\\iint\\varphi_2\\,dx_1dx_2$', cap:'Dois devedores com PD 2% e correlação de ativos 0,20 falham juntos quando (X₁, X₂) cai no quadrante abaixo de c = −2,054. A probabilidade é a integral dupla da normal bivariada nessa região.',
      ex:'c=\\Phi^{-1}(0{,}02)='+tx(C,3)},
    {t:'Jacobiano polar', d:'$dx\\,dy=r\\,dr\\,d\\theta$', cap:'Mudar de variáveis exige o jacobiano: em polares, dx dy = r dr dθ. Em r = 1,5 e θ = 30° o determinante vale 1,5, e assim ∬ e^−(x²+y²) = π, a origem da constante da normal.',
      ex:'\\det J=0{,}866\\cdot1{,}299+0{,}75\\cdot0{,}5='+tx(DETJ,2)},
    {t:'Condicionar no fator', d:'$p_{12}=\\int\\Phi^2\\,\\varphi\\,dz$', cap:'Dado o fator sistêmico Z, os dois defaults são independentes: a integral dupla vira uma integral em Z de uma função ao quadrado. A área sob a curva é p₁₂ = 0,1100%.',
      ex:'p_{12}='+tx(P12,6)},
    {t:'Gauss–Hermite', d:'$\\int f\\varphi\\approx\\sum_i w_i f(z_i)$', cap:'Gauss–Hermite troca a integral por uma soma de n pontos. Com n = 5 nós o erro relativo é 2,4×10⁻⁴ e com n = 10, 2,3×10⁻⁷, contra 4,6% com n = 3.',
      ex:'\\hat p_{12}^{(5)}='+tx(GH[2].v,7)+'\\ \\ \\text{contra}\\ \\ '+tx(P12,7)},
    {t:'Maldição da dimensão', d:'$m^{d}$ avaliações', cap:'Com d fatores, a quadratura em produto custa mᵈ avaliações: com m = 5 e d = 10 são 9,8 milhões de nós. O Monte Carlo tem erro 1/√N em qualquer d, e por isso domina em dimensão alta.',
      ex:'5^{10}=9{,}8\\times10^{6}\\ \\ \\text{contra}\\ \\ N=10^{4}'},
    {t:'Default conjunto', d:'$\\rho_D$ a partir de $p_{12}$', cap:'A probabilidade conjunta é 0,1100%, 2,75 vezes a de independência (0,0400%): um par em 909 falha junto, e não um em 2.500. A correlação de default é 3,57%.',
      ex:'\\rho_D=\\tfrac{0{,}001100-0{,}0004}{0{,}02\\cdot0{,}98}='+tx(RHOD,4), ms:5400}
  ],
  fm:[
    {n:0, tex:'p_{12}=\\iint_{x_1,x_2<c}\\varphi_2(x_1,x_2;\\rho)\\,dx_1\\,dx_2', lbl:'default conjunto como integral dupla'},
    {n:1, tex:'dx\\,dy=\\Big|\\det\\frac{\\partial(x,y)}{\\partial(r,\\theta)}\\Big|dr\\,d\\theta=r\\,dr\\,d\\theta', lbl:'jacobiano das coordenadas polares'},
    {n:2, tex:'p_{12}=\\int\\Phi\\Big(\\frac{c-\\sqrt\\rho\\,z}{\\sqrt{1-\\rho}}\\Big)^{2}\\varphi(z)\\,dz', lbl:'condicionando no fator sistêmico Z'},
    {n:3, tex:'\\int f(z)\\varphi(z)dz\\approx\\frac1{\\sqrt\\pi}\\sum_{i=1}^{n}w_i\\,f(\\sqrt2\\,x_i)', lbl:'quadratura de Gauss–Hermite'},
    {n:4, tex:'\\text{custo}\\sim m^{d}\\quad\\text{vs}\\quad \\mathrm{EP}\\sim N^{-1/2}', lbl:'quadratura em produto contra Monte Carlo'},
    {n:5, tex:'\\rho_D=\\frac{p_{12}-p^{2}}{p(1-p)}', lbl:'correlação de default'}
  ],
  charts:[
    {name:'Erro de Gauss–Hermite × nós', prov:'calc', note:'Erro relativo de p₁₂ pela quadratura de Gauss–Hermite com n = 1 a 10 nós, contra a integral exata (trapézio fino). O erro cai mais rápido que qualquer potência de n, até 2,3×10⁻⁷.',
      fn: api => {
        const pts = []; for (let n=1;n<=10;n++) pts.push([n, Math.max(1e-9, Math.abs(ghP12(n)-P12)/P12)]);
        return DL.C.lines({xmin:1, xmax:10, ymin:1e-8, ymax:1, ylog:true, xl:'nós n', yl:'erro relativo de p₁₂', xt:[1,2,3,4,5,6,7,8,9,10], yt:[1e-8,1e-6,1e-4,1e-2,1], xf:v => String(v), yf:v => v === 1 ? '100%' : '10'+sup(Math.round(Math.log10(v)+2))+'%', tf:v => sci(v,1), l:64,
          series:[{name:'Gauss–Hermite', pts, col:DL.SER[0], w:2.6}], dur:2400})(api);
      }},
    {name:'Default conjunto × correlação', prov:'calc', note:'Probabilidade conjunta p₁₂ de dois devedores de PD 2% em função da correlação de ativos ρ, contra a independência (0,04%). Em ρ = 0,20 vale 0,1100%.',
      fn: api => {
        const A = [], B = []; for (let i=0;i<=40;i++){ const r = .01 + .79*i/40; A.push([r, 100*p12Of(r)]); B.push([r, 100*P2]); }
        return DL.C.lines({xmin:0, xmax:.8, ymin:0, ymax:.8, xl:'correlação de ativos ρ', yl:'p₁₂ (%)', xt:[0,.2,.4,.6,.8], yt:[0,.2,.4,.6,.8], xf:v => String(v).replace('.',','), yf:v => String(v).replace('.',','), tf:v => api.nf(v,3)+'%',
          series:[{name:'p₁₂(ρ)', pts:A, col:DL.SER[0], w:2.6},{name:'independência', pts:B, col:DL.SER[5], w:2, dash:[5,4]}], marks:[{x:RHO, label:'ρ = 0,20'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Calcula integrais de várias variáveis: muda coordenadas pelo jacobiano, reduz a dimensão por condicionamento e aproxima a integral restante por quadratura ou Monte Carlo.',
    intuicao:'Uma integral dupla difícil vira uma simples quando se condiciona no que torna os termos independentes: aqui, o fator sistêmico.',
    quando:'Default conjunto, derivativos multi-ativos, verossimilhanças com efeitos aleatórios e qualquer esperança sobre vetores gaussianos.',
    limite:'A quadratura em produto explode com a dimensão (mᵈ); acima de umas 5 a 6 dimensões use Monte Carlo, quasi-Monte Carlo ou grades esparsas.',
    custo:'Com 5 nós em 1 dimensão, o custo é desprezível; com 10 dimensões, 9,8 milhões de avaliações.'
  },
  refs:[
    {k:'read', t:'Press, W. H. et al. (2007). Numerical Recipes: The Art of Scientific Computing. 3. ed. Cambridge University Press. (cap. 4, quadratura gaussiana)'},
    {k:'read', t:'Rudin, W. (1976). Principles of Mathematical Analysis. 3. ed. McGraw-Hill. (mudança de variáveis e jacobiano)'},
    {k:'read', t:'Vasicek, O. A. (2002). The distribution of loan portfolio value. Risk, 15(12), 160–162.'}
  ],
  books:[]
});
})();
