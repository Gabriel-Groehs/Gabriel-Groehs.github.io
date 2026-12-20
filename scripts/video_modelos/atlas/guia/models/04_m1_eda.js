/* Análise Exploratória de Dados Financeiros (guia, cap. 4) — caudas pesadas: escala robusta, curtose instável, QQ,
   estimador de Hill e quantil extremo de Weissman. Dados SIMULADOS e reprodutíveis: 1.000 retornos diários
   r = 1,2% · t(4)/√2 (semente 2026, gerador mulberry32 + Box–Muller); índice de cauda verdadeiro α = 4.
   Todos os números saem do código abaixo (conferidos em Python com o mesmo gerador). */
(function(){
const NOBS = 1000, SC = .012/Math.sqrt(2), NU = 4, SEED = 2026;
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1 | a); t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t; return ((t ^ t>>>14) >>> 0)/4294967296; }; }
function gen(seed){
  const u = mulberry32(seed); let c = null;
  const n = () => { if (c !== null){ const z = c; c = null; return z; } const u1 = Math.max(u(),1e-12), u2 = u(), r = Math.sqrt(-2*Math.log(u1)); c = r*Math.sin(2*Math.PI*u2); return r*Math.cos(2*Math.PI*u2); };
  return () => { const z = n(); let s = 0; for (let i=0;i<4;i++){ const w = n(); s += w*w; } return SC*z/Math.sqrt(s/4); };
}
const sample = (seed, n=NOBS) => { const g = gen(seed); return Array.from({length:n}, () => g()); };
const mean = a => a.reduce((x,y) => x+y, 0)/a.length;
const sdev = a => { const m = mean(a); return Math.sqrt(a.reduce((s,x) => s + (x-m)*(x-m), 0)/(a.length-1)); };
const quant = (sorted, p) => { const pos = (sorted.length-1)*p, lo = Math.floor(pos), fr = pos-lo; return lo+1 < sorted.length ? sorted[lo]*(1-fr) + sorted[lo+1]*fr : sorted[lo]; };
const kurt = a => { const m = mean(a); let m2 = 0, m4 = 0; a.forEach(x => { const d = x-m; m2 += d*d; m4 += d*d*d*d; }); m2 /= a.length; m4 /= a.length; return m4/(m2*m2); };
const skew = a => { const m = mean(a); let m2 = 0, m3 = 0; a.forEach(x => { const d = x-m; m2 += d*d; m3 += d*d*d; }); m2 /= a.length; m3 /= a.length; return m3/Math.pow(m2,1.5); };
function ninv(p){   // Acklam
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = .02425; let q, r;
  if (p < pl){ q = Math.sqrt(-2*Math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  if (p > 1-pl){ q = Math.sqrt(-2*Math.log(1-p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  q = p-.5; r = q*q; return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
const t4cdf = t => { const x = t/Math.sqrt(1 + t*t/4); return .5 + 3/8*x*(1 - x*x/12); };
const t4ppf = p => { let lo = 0, hi = 100; for (let i=0;i<200;i++){ const m = (lo+hi)/2; if (t4cdf(m) < p) lo = m; else hi = m; } return lo; };

const X = sample(SEED), MU = mean(X), SD = sdev(X);
const XS = X.slice().sort((a,b) => a-b);
const Z = XS.map(v => (v-MU)/SD);
const MED = quant(XS,.5), MAD = quant(X.map(v => Math.abs(v-MED)).sort((a,b) => a-b), .5);
const S_SD = SD, S_MAD = 1.4826*MAD, S_IQR = (quant(XS,.75) - quant(XS,.25))/1.349;
const EXC = X.map((v,i) => Math.abs(v-MU) > 3*SD ? i : -1).filter(i => i >= 0);
const EXN = NOBS*2*(1 - .9986501019683699);                 // 2·(1 − Φ(3))·n
const KUR = Array.from({length:12}, (_,i) => kurt(sample(SEED+i)));
const LS = X.map(v => -v).sort((a,b) => b-a);               // perdas em ordem decrescente
const xi = k => { let s = 0; for (let i=0;i<k;i++) s += Math.log(LS[i]); return s/k - Math.log(LS[k]); };
const HILL = k => 1/xi(k);
const KH = 50, XIH = xi(KH), AH = 1/XIH, PQ = .999;
const Q_HILL = LS[KH]*Math.pow(KH/(NOBS*(1-PQ)), XIH);
const Q_NORM = 3.090232306167813*SD - MU, Q_EMP = quant(LS.slice().reverse(), PQ), Q_TRUE = t4ppf(PQ)*SC;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const KMIN = Math.min(...KUR), KMAX = Math.max(...KUR);

DL.model({
  id:'eda', name:'EDA Financeira', full:'Caudas pesadas: robustez, QQ e estimador de Hill', year:1975,
  authors:'Bruce M. Hill', venue:'The Annals of Statistics',
  fam:'m1', tipo:'rep', apps:['tab','ts'],
  summary:'Retornos diários têm caudas mais pesadas que a normal: o desvio-padrão engorda, a curtose oscila e o VaR de 99,9% da normal fica 36% abaixo do verdadeiro. O gráfico QQ e o estimador de Hill medem a cauda.',
  diaTitle:'retornos, escala robusta, curtose instável, QQ, Hill e quantil extremo',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const dot = (x, y, r, n, fill, op) => `<circle class="gr" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" fill-opacity="${op||.75}" ${D.dat({s:n,n})}/>`;
    const hrect = (x, y, w, h, n) => `<rect class="grx" x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:n,n})}/>`;
    /* P1: série */
    const sx = i => 44 + i*.255, sy = r => 148 - 800*r;
    const serie = 'M' + X.map((v,i) => sx(i).toFixed(1) + ' ' + sy(v).toFixed(1)).join(' L');
    /* P2 */
    const b2 = [S_SD, S_MAD, S_IQR], b2x = i => 380 + i*(66.67+20) + 33.3;
    /* P3 */
    const kx = k => 676 + k*6;
    /* P4: QQ */
    const qx = q => 170 + q*34, qy = z => 410 - 11.3*z;
    const keep = i => i < 30 || i >= NOBS-30 || i % 6 === 0;
    /* P5: Hill */
    const hx = k => 372 + (k-10)*238/290, hy = a => 478 - 150*Math.min(a,6)/6;
    const hp = 'M' + Array.from({length:146}, (_,i) => { const k = 10 + 2*i; return hx(k).toFixed(1) + ' ' + hy(HILL(k)).toFixed(1); }).join(' L');
    /* P6 */
    const qbars = [['normal',Q_NORM],['empírico',Q_EMP],['Hill',Q_HILL],['verdade',Q_TRUE]];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'RETORNOS DIÁRIOS · 1.000 DIAS',s:0,n:0,hot:[0]})}
    ${D.txt(44,58,'r (%)',{c:'tm',a:'start',s:0,n:0,size:10})}
    ${D.txt(43,sy(.1)+4,'+10',{c:'tm',a:'end',s:0,n:0,size:10})}${D.txt(43,152,'0',{c:'tm',a:'end',s:0,n:0,size:10})}${D.txt(43,sy(-.1)+4,'−10',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.curve(`M44 148 L300 148`,{s:0,n:0,col:'#7d8b9b',w:1.2})}
    ${D.curve(serie,{s:0,n:0,w:1.1})}
    ${[1,-1].map(sg => D.curve(`M44 ${sy(MU+sg*3*SD).toFixed(1)} L300 ${sy(MU+sg*3*SD).toFixed(1)}`,{c:'dash',s:0,n:0,col:'#7d8b9b',w:1.3})).join('')}
    ${EXC.map(i => dot(sx(i), sy(X[i]), 2.6, 0, '#c2416b', .9)).join('')}
    ${D.txt(165,244,EXC.length+' dias além de ±3σ̂ (normal: '+f(EXN,1)+')',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(165,262,'pior dia '+f(100*XS[0],1)+'% · melhor dia +'+f(100*XS[NOBS-1],1)+'%',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'ESCALA ROBUSTA',s:1,n:1,hot:[1]})}
    ${D.curve('M372 202 L612 202',{s:1,n:1,col:'#7d8b9b',w:1.3})}
    ${D.bars({x:380,y:82,w:240,h:120,vals:b2.map(v => 100*v),max:1.4,gap:20,s:1,n:1})}
    ${b2.map((v,i) => D.txt(b2x(i),82+120-120*100*v/1.4-5,pc(v),{c:'tmb',s:1,n:1,hot:[1],size:11})).join('')}
    ${['desvio-padrão','MAD × 1,4826','IQR / 1,349'].map((t,i) => D.txt(b2x(i),220,t,{c:'tm',s:1,n:1,size:10.5})).join('')}
    ${D.txt(480,244,'o desvio-padrão é '+Math.round(100*(S_SD/S_MAD-1))+'% maior que o miolo',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(480,262,'ruptura: mediana 50% · média 0%',{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CURTOSE AMOSTRAL · 12 AMOSTRAS',s:2,n:2,hot:[2]})}
    ${KUR.map((k,i) => hrect(676,70+i*12,k*6,8,2) + D.txt(kx(k)+5,70+i*12+8,f(k,1),{c:'tm',a:'start',s:2,n:2,size:10})).join('')}
    ${D.curve(`M${kx(3)} 66 L${kx(3)} 216`,{c:'dash',s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${D.txt(kx(3)+4,62,'normal = 3',{c:'tm',a:'start',s:2,n:2,size:10})}
    ${[0,10,20,30].map(k => D.txt(kx(k),228,String(k),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,248,'ν = 4: curtose teórica infinita',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(795,265,'de '+f(KMIN,1)+' a '+f(KMAX,1)+' em amostras iguais',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'GRÁFICO QQ · NORMAL',s:3,n:3,hot:[3]})}
    ${D.curve('M50 410 L292 410',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${D.curve('M50 330 L50 500',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${D.curve(`M${qx(-3.5).toFixed(1)} ${qy(-3.5).toFixed(1)} L${qx(3.5).toFixed(1)} ${qy(3.5).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.6})}
    ${Z.map((z,i) => keep(i) ? dot(qx(ninv((i+.5)/NOBS)), qy(z), 1.9, 3, (i < NOBS*.01 || i >= NOBS*.99) ? '#c2416b' : 'var(--bc)', .8) : '').join('')}
    ${[-3,0,3].map(q => D.txt(qx(q),514,String(q).replace('-','−'),{c:'tm',s:3,n:3,size:10})).join('')}
    ${[-6,0,6].map(z => D.txt(44,qy(z)+4,String(z).replace('-','−'),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${D.txt(165,531,'pior dia: '+f(Z[0],1)+'σ̂ contra '+f(ninv(.5/NOBS),1)+'σ̂ da normal',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(165,545,'quantil normal × retorno padronizado',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'ÍNDICE DE CAUDA · HILL',s:4,n:4,hot:[4]})}
    ${D.curve('M366 478 L614 478',{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${D.curve('M372 478 L372 326',{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[0,2,4,6].map(a => D.txt(366,hy(a)+4,String(a),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[50,100,200,300].map(k => D.txt(hx(k),492,String(k),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(`M372 ${hy(NU).toFixed(1)} L614 ${hy(NU).toFixed(1)}`,{c:'dash',s:4,n:4,col:'#7d8b9b',w:1.4})}
    ${D.txt(612,hy(NU)-5,'α verdadeiro = 4',{c:'tm',a:'end',s:4,n:4,size:10})}
    ${D.curve(hp,{s:4,n:4,w:2.4})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${hx(KH).toFixed(1)}" cy="${hy(AH).toFixed(1)}" r="5"/></g>
    ${D.txt(hx(KH)+4,hy(AH)+48,'k = '+KH+': α̂ = '+f(AH),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,518,'ξ̂ = (1/k) Σ ln X₍ᵢ₎ − ln X₍ₖ₊₁₎',{c:'t2',s:4,n:4})}
    ${D.txt(480,536,'ξ̂ = '+f(XIH,3)+' ⇒ α̂ = 1/ξ̂ = '+f(AH),{c:'tmb',s:4,n:4,hot:[4]})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'PERDA EXTREMA · 99,9%',s:5,n:5,hot:[5]})}
    ${D.txt(795,336,'perda de 1 dia (% da carteira)',{c:'t2',s:5,n:5})}
    ${D.curve('M676 480 L912 480',{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${D.bars({x:680,y:360,w:226,h:120,vals:qbars.map(q => 100*q[1]),max:9,gap:14,s:5,n:5})}
    ${qbars.map((q,i) => D.txt(680+i*60+23,480-120*100*q[1]/9-5,pc(q[1],1),{c:'tmb',s:5,n:5,hot:[5],size:11}) + D.txt(680+i*60+23,497,q[0],{c:'tm',s:5,n:5,size:10.5})).join('')}
    ${D.txt(795,520,'q̂ₚ = X₍ₖ₊₁₎ · (k / (n(1 − p)))'+sb('',null,'ξ̂'),{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(795,538,'a normal fica '+Math.round(100*(1-Q_NORM/Q_TRUE))+'% abaixo do verdadeiro',{c:'t2',s:5,n:5})}
    `;
  },
  steps:[
    {t:'Fatos estilizados', d:'retorno logarítmico', cap:'Em 1.000 dias simulados com caudas t de 4 graus, 16 retornos passam de ±3 desvios-padrão; uma normal teria 2,7. O pior dia perde 9,5% e o melhor ganha 8,0%: eventos extremos são rotina, não exceção.',
      ex:'16\\ \\text{dias}\\ (>3\\hat\\sigma)\\ \\text{contra}\\ '+tx(EXN,1)+'\\ \\text{esperados}'},
    {t:'Escala robusta', d:'MAD e IQR', cap:'O desvio-padrão (1,25%) é puxado pelas caudas e fica 36% acima da escala do miolo dos dados, medida por MAD e IQR (0,93%). Mediana e quantis têm ponto de ruptura de 50%; a média, de 0%.',
      ex:'1{,}4826\\cdot\\text{MAD}='+tx(100*S_MAD)+'\\%\\ <\\ \\hat\\sigma='+tx(100*S_SD)+'\\%'},
    {t:'Curtose instável', d:'$g_2$ sem convergir', cap:'Com ν = 4, o momento de quarta ordem não existe: a curtose amostral varia de 4,8 a 32,5 em 12 amostras idênticas de 1.000 dias. Um único número de curtose não descreve a cauda de forma confiável.',
      ex:'g_2\\in['+tx(KMIN-3,1)+',\\,'+tx(KMAX-3,1)+']\\ \\text{(excesso)};\\ \\mathbb{E}X^4=\\infty'},
    {t:'Gráfico QQ', d:'quantis amostrais × normais', cap:'Cada ponto é um retorno ordenado contra o quantil da normal. Caudas pesadas desenham um S: o pior dia está 7,5 desvios abaixo da média, e a normal esperaria 3,3. A mesma distorção aparece nos ganhos.',
      ex:'z_{(1)}='+tx(Z[0],1)+'\\ \\text{contra}\\ \\Phi^{-1}(0{,}0005)='+tx(ninv(.5/NOBS),1)},
    {t:'Estimador de Hill', d:'$\\hat\\xi_k$ e $\\hat\\alpha$', cap:'Para medir a cauda, usa-se o estimador de Hill das k maiores perdas. Com k = 50, α̂ = 2,72 (o verdadeiro é 4): o gráfico de Hill varia com k, e a escolha de k é o dilema central.',
      ex:'\\hat\\xi_{50}='+tx(XIH,3)+'\\Rightarrow\\hat\\alpha=1/\\hat\\xi='+tx(AH)},
    {t:'Quantil extremo', d:'VaR 99,9% por Weissman', cap:'Extrapolando a cauda de Pareto, o estimador de Weissman dá perda de 8,2% a 99,9%; a normal ajustada daria 3,9%, e o verdadeiro é 6,1%. Ignorar a cauda subestima o risco em 36%.',
      ex:tx(100*LS[KH])+'\\%\\cdot50^{'+tx(XIH,3)+'}='+tx(100*Q_HILL,1)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'r_t=\\ln\\frac{P_t}{P_{t-1}},\\qquad R_t=e^{r_t}-1', lbl:'retorno logarítmico: soma no tempo'},
    {n:1, tex:'\\hat\\sigma_{\\text{MAD}}=1{,}4826\\,\\operatorname{med}\\big|x_i-\\operatorname{med}(x)\\big|', lbl:'escala robusta, consistente na normal'},
    {n:2, tex:'g_2=\\frac{m_4}{m_2^{2}}-3,\\qquad \\mathbb{E}|X|^{k}<\\infty\\iff k<\\alpha', lbl:'curtose e existência de momentos'},
    {n:3, tex:'\\Big(\\Phi^{-1}\\big(\\tfrac{i-1/2}{n}\\big),\\;x_{(i)}\\Big),\\quad i=1,\\dots,n', lbl:'gráfico QQ contra a normal'},
    {n:4, tex:'\\hat\\xi_k=\\frac1k\\sum_{i=1}^{k}\\ln X_{(i)}-\\ln X_{(k+1)}', lbl:'estimador de Hill (X₍ᵢ₎: i-ésima maior perda)'},
    {n:5, tex:'\\hat q_p=X_{(k+1)}\\Big(\\frac{k}{n(1-p)}\\Big)^{\\hat\\xi_k}', lbl:'quantil extremo de Weissman a partir de Hill'}
  ],
  charts:[
    {name:'Gráfico de Hill', prov:'sim', note:'Estimador de Hill das perdas da amostra simulada (n = 1.000; ν = 4, α verdadeiro = 4), em função de k. Com poucos pontos há ruído; com muitos, o miolo da distribuição enviesa α̂ para baixo.',
      fn: api => {
        const pts = Array.from({length:146}, (_,i) => { const k = 10 + 2*i; return [k, Math.min(HILL(k), 6)]; });
        return DL.C.lines({xmin:10, xmax:300, ymin:0, ymax:6, xl:'k maiores perdas', yl:'índice de cauda α̂', xt:[10,50,100,200,300], yt:[0,1,2,3,4,5,6], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2),
          series:[{name:'Hill α̂', pts, col:DL.SER[1], w:2.6},{name:'verdadeiro α = 4', pts:[[10,4],[300,4]], col:DL.SER[0], dash:[5,4]}],
          points:[{x:KH, y:AH, label:'k = 50: '+f(AH), col:DL.SER[1], dx:8, dy:-14}], dur:2400})(api);
      }},
    {name:'Curtose de 12 amostras', prov:'sim', note:'Curtose amostral de 12 amostras independentes de 1.000 retornos t(4). Como o momento de quarta ordem é infinito, os valores não se aproximam de um limite.',
      fn: api => DL.C.bars({cats:KUR.map((_,i) => 'A'+(i+1)), series:[{name:'curtose', vals:KUR}], dec:1, unit:'', xl:'curtose amostral', catHead:'Amostra', ref:{v:3, label:'normal = 3'}})(api)}
  ],
  cards:{
    oque:'Rotina exploratória para retornos: escala robusta, curtose, gráfico QQ, estimador de Hill e extrapolação do quantil extremo.',
    intuicao:'A média diária de um retorno engana: o risco mora em poucos dias extremos. QQ e Hill mostram o tamanho desses dias; a normal os apaga.',
    quando:'Antes de escolher distribuição para VaR e ES, ao limpar variáveis de PD e LGD, e para ver se um modelo gaussiano subestima o estresse.',
    limite:'Hill depende de k e de caudas tipo Pareto; com 1.000 dias há só 10 a 50 pontos úteis na cauda. Complemente com teoria de valores extremos.',
    custo:'O(n log n) pela ordenação; Hill e QQ saem da mesma ordenação, sem custo adicional.'
  },
  refs:[
    {k:'paper', t:'Hill, B. M. (1975). A simple general approach to inference about the tail of a distribution. The Annals of Statistics, 3(5), 1163–1174.', u:'https://doi.org/10.1214/aos/1176343247'},
    {k:'paper', t:'Cont, R. (2001). Empirical properties of asset returns: stylized facts and statistical issues. Quantitative Finance, 1(2), 223–236.', u:'https://doi.org/10.1088/1469-7688/1/2/304'},
    {k:'paper', t:'Weissman, I. (1978). Estimation of parameters and large quantiles based on the k largest observations. Journal of the American Statistical Association, 73(364), 812–815.', u:'https://doi.org/10.1080/01621459.1978.10480104'}
  ],
  books:[]
});
})();
