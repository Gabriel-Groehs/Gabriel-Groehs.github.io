/* Cálculo II (guia, cap. 5) — perda agregada de Poisson composta (risco operacional, LDA) pela recursão de Panjer:
   frequência Poisson(λ = 12), severidade lognormal(0; σ = 1,2) discretizada em h = 0,1 (4.001 pontos até 400),
   g_0 = e^(−λ(1−f_0)), g_k = (λ/k) Σ j f_j g_(k−j). A FGM da lognormal não existe: por isso Panjer (ou FFT).
   Tudo sai das contas abaixo (conferido em Python; quantil = menor x com G(x) ≥ 99,9%). Severidade em milhões. */
(function(){
const LAM = 12, SIG = 1.2, H = .1, M = 4000, PQ = .999;
const pdf = (x, s) => x <= 0 ? 0 : Math.exp(-Math.pow(Math.log(x), 2)/(2*s*s))/(x*s*Math.sqrt(2*Math.PI));
function cell(j, s){   // massa de [jh − h/2, jh + h/2] por Simpson (8 subintervalos)
  const a = Math.max(0, j*H - H/2), b = j*H + H/2, n = j === 0 ? 200 : j < 20 ? 64 : 8, w = (b-a)/n; let t = pdf(a,s) + pdf(b,s);
  for (let i=1;i<n;i++) t += (i%2 ? 4 : 2)*pdf(a + i*w, s);
  return t*w/3;
}
function panjer(s){
  const f = Array.from({length:M+1}, (_,j) => cell(j,s)), jf = f.map((v,j) => j*v), g = new Float64Array(M+1);
  g[0] = Math.exp(-LAM*(1-f[0]));
  for (let k=1;k<=M;k++){ let t = 0; for (let j=1;j<=k;j++) t += jf[j]*g[k-j]; g[k] = LAM/k*t; }
  const cdf = []; let c = 0; for (let k=0;k<=M;k++){ c += g[k]; cdf.push(c); }
  let kq = cdf.findIndex(v => v >= PQ); if (kq < 0) kq = M;
  let k99 = cdf.findIndex(v => v >= .99); if (k99 < 0) k99 = M;
  let el = 0, e2 = 0; for (let k=0;k<=M;k++){ el += k*H*g[k]; e2 += k*H*k*H*g[k]; }
  return {f, jf, g, cdf, mass:c, el, vr:e2-el*el, q:kq*H, q99:k99*H};
}
const R = panjer(SIG);
const SENS = [.6,.8,1,1.2].map(s => Object.assign({s}, s === SIG ? R : panjer(s)));
const EX = Math.exp(SIG*SIG/2), EX2 = Math.exp(2*SIG*SIG), EL_T = LAM*EX, VR_T = LAM*EX2;
const pois = n => { let p = Math.exp(-LAM); for (let i=1;i<=n;i++) p *= LAM/i; return p; };
const P0 = pois(0), PGT20 = 1 - Array.from({length:21}, (_,n) => pois(n)).reduce((x,y) => x+y, 0);
const K3 = 100, T3A = R.jf.slice(1,K3+1), T3B = Array.from({length:K3}, (_,i) => R.g[K3-(i+1)]), T3C = T3A.map((v,i) => v*T3B[i]);
const G3 = LAM/K3*T3C.reduce((x,y) => x+y, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const sci = v => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return f(m,1) + '×10' + String(e).replace('-','⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
const sciT = v => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return tx(m,1) + '\\times10^{' + e + '}'; };
const ki = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

DL.model({
  id:'calc2', name:'Cálculo II', full:'Perda agregada: Poisson composta e recursão de Panjer', year:1981,
  authors:'Harry H. Panjer', venue:'ASTIN Bulletin',
  fam:'m2', tipo:'rep', apps:['tab'],
  summary:'Frequência de Poisson e severidade lognormal geram a perda anual de risco operacional. A recursão de Panjer calcula essa distribuição exata: a média é 24,7 milhões, mas o quantil de 99,9% é 121,9.',
  diaTitle:'frequência Poisson, severidade discretizada, recursão de Panjer, quantil e sensibilidade',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    /* P1: Poisson */
    const NP = 30, pv = Array.from({length:NP}, (_,n) => pois(n));
    /* P2: severidade */
    const NS = 100, sv = Array.from({length:NS}, (_,j) => R.f[j]);
    /* P4 */
    const BIN = Array.from({length:141}, (_,x) => { let t = 0; for (let i=0;i<10;i++) t += R.g[x*10+i]; return t; });
    const gx = x => 44 + x*256/140, gmax = Math.max(...BIN), gy = v => 470 - 120*v/gmax;
    const dist = 'M' + BIN.map((v,i) => gx(i).toFixed(1) + ' ' + gy(v).toFixed(1)).join(' L');
    /* P6 */
    const sbx = i => 680 + i*60 + 25, sh = 112, smax = 130;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'FREQUÊNCIA N · POISSON(12)',s:0,n:0,hot:[0]})}
    ${D.curve('M36 190 L298 190',{s:0,n:0,col:'#7d8b9b',w:1.3})}
    ${D.bars({x:40,y:70,w:254,h:120,vals:pv,max:.12,gap:2,s:0,n:0,labels:pv.map((_,n) => n%5===0 ? String(n) : ''),lsize:10})}
    ${D.curve('M'+(40+12*(254+2)/NP+(254-2*(NP-1))/NP/2).toFixed(1)+' 62 L'+(40+12*(254+2)/NP+(254-2*(NP-1))/NP/2).toFixed(1)+' 190',{c:'dash',s:0,n:0,w:1.4})}
    ${D.txt(40+12*(254+2)/NP+(254-2*(NP-1))/NP/2+6,66,'λ = 12',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,222,'E[N] = Var[N] = λ = 12 eventos/ano',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(165,240,'P(N = 0) = e'+sb('',null,'−12')+' = '+sci(P0),{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(165,258,'P(N > 20) = '+f(100*PGT20,1)+'%',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'SEVERIDADE X · LOGNORMAL',s:1,n:1,hot:[1]})}
    ${hline(350,610,190,1)}
    ${D.bars({x:354,y:70,w:250,h:120,vals:sv,max:Math.max(...sv),gap:0,s:1,n:1})}
    ${[0,2,4,6,8,10].map(x => D.txt(354+x*250/10,204,String(x),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(480,222,'f'+sb('','j')+' = F(jh + h/2) − F(jh − h/2)',{c:'tmb',s:1,n:1,hot:[1],size:12})}
    ${D.txt(480,240,'h = 0,1 · mediana 1,00 · média '+f(EX),{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(480,258,'cauda além de 10: '+f(100*(1-R.f.slice(0,101).reduce((x,y) => x+y, 0)+R.f[100]/2),1)+'% · 4.001 pontos',{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'RECURSÃO DE PANJER · k = 100',s:2,n:2,hot:[2]})}
    ${[['j·fⱼ',T3A,60],['g'+'₁₀₀₋ⱼ',T3B,112],['produto',T3C,164]].map(([t,v,y]) => D.txt(662,y+22,t,{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11}) + D.bars({x:716,y,w:206,h:34,vals:v,max:Math.max(...v),gap:.4,s:2,n:2})).join('')}
    ${D.op({x:690,y:150,r:8,t:'×',s:2,n:2})}
    ${D.op({x:690,y:204,r:8,t:'Σ',s:2,n:2})}
    ${D.txt(795,236,'g'+sb('','k')+' = (λ/k) Σ'+sb('','j')+' j·f'+sb('','j')+'·g'+sb('','k−j'),{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(795,254,'g'+sb('','100')+' = (12/100) · Σ = '+f(G3,4),{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(795,270,'8,0 milhões de produtos em 4.000 passos',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'DISTRIBUIÇÃO DA PERDA L',s:3,n:3,hot:[3]})}
    ${hline(40,300,470,3)}
    ${D.curve(dist,{s:3,n:3,w:2.4})}
    ${[[R.el,'E[L]'],[R.q,'q99,9%']].map(([x,t],i) => D.curve(`M${gx(x).toFixed(1)} 350 L${gx(x).toFixed(1)} 470`,{c:'dash',s:3,n:3,w:1.5}) + D.txt(gx(x)+(i===1?-2:4),344,t+' '+f(x,1),{c:'tmb',a:i===1?'end':'start',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${[0,50,100,140].map(x => D.txt(gx(x),486,String(x),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(165,508,'perda anual L (milhões) · massa = '+f(R.mass,6),{c:'t2',s:3,n:3})}
    ${D.txt(165,526,'quantil: menor x com G(x) ≥ 99,9%',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(165,543,'q99,9% é '+f(R.q/R.el,1)+' vezes a perda esperada',{c:'t2',s:3,n:3,hot:[3]})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CONFERÊNCIA DOS MOMENTOS',s:4,n:4,hot:[4]})}
    ${D.txt(412,342,'fórmula',{c:'tmb',s:4,n:4,hot:[4]})}${D.txt(558,342,'Panjer',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.box({x:350,y:354,w:124,h:50,t:'λ·E[X] = '+f(EL_T),sub:'média de L',fs:12.5,s:4,n:4,badge:false})}
    ${D.op({x:485,y:379,r:9,t:'≈',s:4,n:4})}
    ${D.box({x:496,y:354,w:114,h:50,t:'Σ x·g = '+f(R.el),sub:'dif. '+f(100*Math.abs(R.el/EL_T-1),2)+'%',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:350,y:420,w:124,h:50,t:'λ·E[X²] = '+f(VR_T,1),sub:'variância de L',fs:12.5,s:4,n:4,badge:false})}
    ${D.op({x:485,y:445,r:9,t:'≈',s:4,n:4})}
    ${D.box({x:496,y:420,w:114,h:50,t:'Var = '+f(R.vr,1),sub:'Σ x²g − E², dif. '+f(100*Math.abs(R.vr/VR_T-1),1)+'%',fs:12,s:4,n:4,badge:false})}
    ${D.txt(480,494,'E[L] = λE[X] · Var(L) = λE[X²]',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(480,512,'FGM da lognormal não existe:',{c:'t2',s:4,n:4})}
    ${D.txt(480,530,'Panjer (ou FFT) dá a distribuição exata',{c:'t2',s:4,n:4,hot:[4]})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'SENSIBILIDADE À SEVERIDADE σ',s:5,n:5,hot:[5]})}
    ${hline(672,918,468,5)}
    ${D.bars({x:680,y:468-sh,w:230,h:sh,vals:SENS.map(r => r.q),max:smax,gap:10,s:5,n:5})}
    ${SENS.map((r,i) => `<g ${D.dat({s:5,n:5,hot:[]})}><path d="M${sbx(i)-24} ${(468-sh*r.el/smax).toFixed(1)} L${sbx(i)+24} ${(468-sh*r.el/smax).toFixed(1)}" stroke="#b8892f" stroke-width="3"/></g>` + D.txt(sbx(i),468-sh*r.q/smax-5,f(r.q,1),{c:'tmb',s:5,n:5,hot:[5],size:11}) + D.txt(sbx(i),484,'σ = '+f(r.s,1),{c:'tm',s:5,n:5,size:10.5})).join('')}
    ${D.txt(795,336,'q99,9% (barra) e E[L] (traço ocre), milhões',{c:'t2',s:5,n:5})}
    ${D.txt(795,512,'E[L] ×'+f(SENS[3].el/SENS[0].el,1)+' · q99,9% ×'+f(SENS[3].q/SENS[0].q,1),{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(795,530,'de σ = 0,6 a 1,2: a cauda manda no capital',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Frequência Poisson', d:'$N\\sim\\text{Poisson}(\\lambda)$', cap:'Eventos de perda operacional chegam a 12 por ano em média, com variância também 12. A chance de nenhum evento no ano é de só 6,1×10⁻⁶, e mais de 20 eventos ocorrem em 1,2% dos anos.',
      ex:'P(N=0)=e^{-12}='+sciT(P0)},
    {t:'Severidade discreta', d:'$f_j$ em passos de $h=0{,}1$', cap:'Cada perda é lognormal com mediana 1 e dispersão σ = 1,2 (milhões). A recursão precisa de uma severidade discreta: f_j é a massa em cada passo de 0,1, em 4.001 pontos até 400.',
      ex:'E[X]=e^{1{,}2^{2}/2}='+tx(EX)+';\\ \\ \\text{mediana}=1'},
    {t:'Recursão de Panjer', d:'$g_k=\\tfrac{\\lambda}{k}\\sum j f_j g_{k-j}$', cap:'A perda agregada L = Σ Xᵢ tem massa g_k em k·h, calculada de baixo para cima: cada g_k soma os produtos j·f_j·g_(k−j), multiplicados por λ/k. É exata para a severidade discretizada.',
      ex:'g_{100}=\\tfrac{12}{100}\\sum_{j=1}^{100}jf_jg_{100-j}='+tx(G3,4)},
    {t:'Distribuição e quantil', d:'$G(x)$ e $q_{99{,}9\\%}$', cap:'Acumulando g_k, a perda esperada é 24,65 milhões e o quantil de 99,9% é 121,9: a cauda pesada pede capital de 4,9 vezes a perda esperada. A massa acumulada chega a 0,999995.',
      ex:'q_{0{,}999}=\\min\\{x:G(x)\\ge0{,}999\\}='+tx(R.q,1)},
    {t:'Conferência', d:'momentos da composta', cap:'Como teste, a média de g bate com λ·E[X] = 24,65 e a variância, com λ·E[X²] = 213,8 (diferença de 0,6%, do corte em 400). A FGM da lognormal não existe, então a recursão é o caminho exato.',
      ex:'\\mathrm{Var}(L)=12\\,e^{2\\cdot1{,}44}='+tx(VR_T,1)},
    {t:'Sensibilidade a σ', d:'cauda manda no capital', cap:'Subindo σ de 0,6 para 1,2, a perda esperada cresce 1,7 vez, de 14,4 para 24,7, mas o quantil de 99,9% cresce 3,7 vezes, de 33,2 para 121,9. O capital segue a cauda da severidade.',
      ex:'\\tfrac{121{,}9}{33{,}2}='+tx(SENS[3].q/SENS[0].q,1)+'\\ \\text{contra}\\ \\tfrac{24{,}7}{14{,}4}='+tx(SENS[3].el/SENS[0].el,1), ms:5400}
  ],
  fm:[
    {n:0, tex:'N\\sim\\text{Poisson}(\\lambda),\\quad \\Pr(N=n)=e^{-\\lambda}\\frac{\\lambda^{n}}{n!}', lbl:'frequência anual de eventos de perda'},
    {n:1, tex:'f_j=F_X\\big(jh+\\tfrac h2\\big)-F_X\\big(jh-\\tfrac h2\\big)', lbl:'severidade discretizada em passos de h'},
    {n:2, tex:'g_0=e^{-\\lambda(1-f_0)},\\quad g_k=\\frac{\\lambda}{k}\\sum_{j=1}^{k}j\\,f_j\\,g_{k-j}', lbl:'recursão de Panjer para a Poisson composta'},
    {n:3, tex:'q_{p}=\\min\\Big\\{kh:\\ \\sum_{i\\le k}g_i\\ge p\\Big\\}', lbl:'quantil da perda agregada'},
    {n:4, tex:'\\mathbb{E}[L]=\\lambda\\,\\mathbb{E}[X],\\qquad \\operatorname{Var}(L)=\\lambda\\,\\mathbb{E}[X^{2}]', lbl:'momentos da Poisson composta'},
    {n:5, tex:'\\mathbb{E}[X^{k}]=e^{k^{2}\\sigma^{2}/2}\\;\\Rightarrow\\;\\operatorname{Var}(L)=\\lambda e^{2\\sigma^{2}}', lbl:'lognormal(0; σ): momentos e sensibilidade'}
  ],
  charts:[
    {name:'Distribuição da perda anual', prov:'calc', note:'Massa g_k da perda agregada (Poisson 12, severidade lognormal σ = 1,2, h = 0,1) pela recursão de Panjer, por faixas de 1 milhão. A cauda longa à direita leva o quantil de 99,9% a 121,9.',
      fn: api => {
        const pts = Array.from({length:141}, (_,x) => { let s = 0; for (let i=0;i<10;i++) s += R.g[x*10+i]; return [x, 100*s]; });
        return DL.C.lines({xmin:0, xmax:140, ymin:0, ymax:5, xl:'perda anual L (milhões)', yl:'probabilidade por faixa de 1 (%)', xt:[0,25,50,75,100,125], yt:[0,1,2,3,4,5], xf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'Panjer', pts, col:DL.SER[0], w:2.6}],
          marks:[{x:R.el, label:'E[L]'},{x:R.q, label:'q99,9%'}], dur:2400})(api);
      }},
    {name:'Capital × σ da severidade', prov:'calc', note:'Perda esperada e quantil de 99,9% da perda agregada (λ = 12) para σ de 0,6 a 1,2, cada um por Panjer. O quantil cresce muito mais que a média.',
      fn: api => DL.C.bars({cats:SENS.map(r => 'σ = '+f(r.s,1)), series:[{name:'E[L]', vals:SENS.map(r => r.el)},{name:'q99,9%', vals:SENS.map(r => r.q)}], dec:1, unit:'', xl:'milhões', catHead:'Severidade'})(api)}
  ],
  cards:{
    oque:'Cálculo exato da distribuição de perdas de uma Poisson composta por recursão, sem simulação, para severidades discretizadas.',
    intuicao:'A perda anual é a soma de poucos eventos, mas o quantil extremo vem de um evento enorme: a frequência dá o piso, a cauda da severidade dá o teto.',
    quando:'Risco operacional (LDA), sinistros e perdas de crédito por frequência e severidade; também valida simulação de Monte Carlo com a mesma entrada.',
    limite:'Exige severidade discretizada e grade grande o bastante para cobrir a cauda; só vale para frequências das famílias (a, b, 0), como Poisson e binomial negativa.',
    custo:'O(m²) por distribuição: com m = 4.000 pontos, 8 milhões de produtos, em milissegundos; a FFT reduz para O(m log m).'
  },
  refs:[
    {k:'paper', t:'Panjer, H. H. (1981). Recursive evaluation of a family of compound distributions. ASTIN Bulletin, 12(1), 22–26.', u:'https://doi.org/10.1017/S0515036100006796'},
    {k:'read', t:'Klugman, S. A.; Panjer, H. H.; Willmot, G. E. (2019). Loss Models: From Data to Decisions. 5. ed. Wiley.'}
  ],
  books:[]
});
})();
