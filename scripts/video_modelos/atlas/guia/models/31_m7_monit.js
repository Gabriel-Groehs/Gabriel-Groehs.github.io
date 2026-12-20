/* Monitoramento Estatístico de Modelos (guia, cap. 31) — método central: CUSUM de Page (1954) sobre a taxa de default mensal de uma carteira de varejo.
   Meta μ0 = 2,0% e σ = 0,30 p.p.; a partir do mês 25 a taxa sobe 1σ (série ILUSTRATIVA de 48 meses, gerada com semente fixa e embutida abaixo).
   Shewhart 3σ não alarma; CUSUM (k = 0,5; h = 4) alarma no mês 29; EWMA (λ = 0,2; L = 3) no mês 30. ARL: Siegmund. PSI: deciles N(0,1) deslocados 0,4 dp.
   Calibração por grau: binomial exata. Tudo sai das contas abaixo (conferido em Python). */
(function(){
const MU0 = 2.0, SD = .30, T0 = 25, K = .5, H = 4, LAM = .2, LL3 = 3;
const XS = [1.92,2.15,1.93,1.91,1.72,1.94,2.33,2.13,2.31,2.07,2.12,2.06,1.5,2.26,2.15,2.15,1.49,1.48,1.73,1.86,2.09,1.99,2.16,1.81,2.39,2.42,2.1,2.82,2.47,2.66,2.11,2.08,2.2,2.27,2.49,2.37,2.17,2.01,2.14,2.67,2.06,2.37,2.43,1.85,2.31,2.69,1.7,2.2];
const T = XS.length;
const CS = [], ZS = [], HW = [];
{ let c = 0, z = MU0; XS.forEach((x,i) => { c = Math.max(0, c + (x-MU0)/SD - K); CS.push(c); z = LAM*x + (1-LAM)*z; ZS.push(z); HW.push(LL3*SD*Math.sqrt(LAM/(2-LAM)*(1-Math.pow(1-LAM, 2*(i+1))))); }); }
const firstIdx = fn => { for (let i=0;i<T;i++) if (fn(i)) return i+1; return 0; };
const AC = firstIdx(i => CS[i] > H), AE = firstIdx(i => Math.abs(ZS[i]-MU0) > HW[i]), AS = firstIdx(i => Math.abs(XS[i]-MU0) > 3*SD);
const UCL = MU0 + 3*SD, LCL = MU0 - 3*SD, HWINF = LL3*SD*Math.sqrt(LAM/(2-LAM));
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const arlS = d => 1/(1 - Phi(3-d) + Phi(-3-d));
const arlC = d => { const D = d - K, b = H + 1.166; return Math.abs(D) < 1e-9 ? b*b : (Math.exp(-2*D*b) + 2*D*b - 1)/(2*D*D); };
/* PSI: decis do desenvolvimento N(0,1); atual N(0,4; 1) */
const SH = .4, A = [], CON = [];
{ const es = Array.from({length:9}, (_,j) => ninv((j+1)/10)); const cdf = [0].concat(es.map(e => Phi(e-SH)), [1]); for (let j=0;j<10;j++){ const a = cdf[j+1]-cdf[j]; A.push(a); CON.push((a-.1)*Math.log(a/.1)); } }
const PSI = CON.reduce((s,v) => s+v, 0);
/* calibração por grau */
const lgm = [0]; for (let i=1;i<=4001;i++) lgm[i] = lgm[i-1] + Math.log(i);
const tailB = (N, p, d) => { let s = 0; for (let k=d;k<=N;k++) s += Math.exp(lgm[N]-lgm[k]-lgm[N-k]+k*Math.log(p)+(N-k)*Math.log(1-p)); return s; };
const GR = [['A',4000,.005,22],['B',3500,.012,47],['C',2500,.025,76],['D',1500,.05,92],['E',500,.10,72]].map(([g,N,p,d]) => ({g, N, p, d, e:N*p, pv:tailB(N,p,d)}));
const LIGHT = pv => pv >= .05 ? 0 : pv >= .01 ? 1 : 2;
const LCOL = ['#2f9e6b','#e0891f','#c2416b'];
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const path = (fn, a, b, m, X, Y) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X(t).toFixed(1) + ' ' + Y(fn(t)).toFixed(1); }).join(' L');

DL.model({
  id:'monit', name:'Monitoramento de Modelos', full:'CUSUM, EWMA e PSI no monitoramento de uma PD de varejo',
  year:1954, authors:'E. S. Page · S. W. Roberts · S. Kullback & R. Leibler', venue:'Biometrika (1954) · Technometrics (1959) · Annals of Mathematical Statistics (1951)',
  fam:'m7', tipo:'rep', apps:['tab'],
  summary:'A taxa de default sobe 1σ no mês 25 e a carta de Shewhart não vê. O CUSUM alarma no mês 29, o EWMA no 30; o PSI de 0,153 acusa o deslocamento do escore e a binomial aponta o grau E.',
  diaTitle:'cartas de Shewhart, CUSUM e EWMA, comprimento de sequência, PSI e calibração por grau',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    const XT = t => 40 + (t-1)*250/(T-1);
    /* P0 Shewhart */
    const Y0 = v => 190 - (v-1.0)/2.1*115;
    /* P1 CUSUM */
    const bw1 = 250/T;
    /* P2 EWMA */
    const X2 = t => 355 + (t-1)*250/(T-1), Y2 = v => 190 - (v-1.5)/1.0*115;
    /* P3 ARL */
    const X3 = d => 40 + d*250/3, Y3 = v => 500 - Math.log10(v)/2.7*125;
    /* P4 PSI */
    const bw4 = 250/10;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'SHEWHART · LIMITES DE 3σ',s:0,n:0,hot:[0]})}
    ${hline(40,290,190,0)}
    ${D.curve(`M40 ${Y0(UCL).toFixed(1)} L290 ${Y0(UCL).toFixed(1)}`,{c:'dash',s:0,n:0,w:1.3})}
    ${D.curve(`M40 ${Y0(LCL).toFixed(1)} L290 ${Y0(LCL).toFixed(1)}`,{c:'dash',s:0,n:0,w:1.3})}
    ${D.curve(`M40 ${Y0(MU0).toFixed(1)} L290 ${Y0(MU0).toFixed(1)}`,{s:0,n:0,w:1,col:'#7d8b9b'})}
    ${D.curve('M' + XS.map((x,i) => XT(i+1).toFixed(1) + ' ' + Y0(x).toFixed(1)).join(' L'),{s:0,n:0,w:1.8})}
    ${D.curve(`M${XT(T0).toFixed(1)} 66 L${XT(T0).toFixed(1)} 190`,{c:'dash',s:0,n:0,w:1.2,col:'#c2416b'})}
    ${D.txt(XT(T0)-4,76,'mês 25: +1σ',{c:'tmb',a:'end',s:0,n:0,hot:[0],size:11,fill:'#c2416b'})}
    ${D.txt(292,Y0(UCL)-4,'LSC '+f(UCL,2)+'%',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(292,Y0(LCL)-4,'LIC '+f(LCL,2)+'%',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(42,Y0(MU0)+12,'meta 2,0%',{c:'tm',a:'start',s:0,n:0,size:10})}
    ${[1,12,24,36,48].map(t => D.txt(XT(t),204,String(t),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,222,'taxa de default mensal (%) · 48 meses (ilustrativa)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,240,'pontos fora de ±3σ: '+(AS||'nenhum'),{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,257,'ARL₀ = 1/0,0027 = '+f(arlS(0),0)+' · ARL(1σ) = '+f(arlS(1),1),{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,271,'máx. observado '+f(Math.max(...XS),2)+'% < LSC '+f(UCL,2)+'%',{c:'t2',s:0,n:0,size:10})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'CUSUM DE PAGE · C⁺ₜ',s:1,n:1,hot:[1]})}
    ${hline(355,605,190,1)}
    ${D.bars({x:355,y:75,w:250,h:115,vals:CS,max:8,gap:1,s:1,n:1,cols:(i) => i+1 >= AC ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(`M355 ${(190-115*H/8).toFixed(1)} L605 ${(190-115*H/8).toFixed(1)}`,{c:'dash',s:1,n:1,w:1.5})}
    ${D.txt(357,190-115*H/8-5,'h = 4',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.txt(355+(AC-.5)*bw1-6,84,'alarme: mês '+AC,{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${[1,12,24,36,48].map(t => D.txt(355+(t-.5)*bw1,204,String(t),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(480,222,'Cₜ = máx(0, Cₜ₋₁ + (xₜ − μ₀)/σ − k) · k = 0,5',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${[27,28,AC].map((t,j) => D.txt(480,238+j*14,'mês '+t+': x = '+f(XS[t-1],2)+'% → z − k = '+f((XS[t-1]-MU0)/SD-K,2)+' → C = '+f(CS[t-1],2),{c:j===2?'tmb':'t2',s:1,n:1,hot:[1],size:10.5})).join('')}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'EWMA · MÉDIA MÓVEL EXPONENCIAL',s:2,n:2,hot:[2]})}
    ${hline(672,918,190,2)}
    ${D.curve('M' + HW.map((h,i) => (672+(i)*246/(T-1)).toFixed(1) + ' ' + Y2(MU0+h).toFixed(1)).join(' L'),{c:'dash',s:2,n:2,w:1.4})}
    ${D.curve('M' + HW.map((h,i) => (672+(i)*246/(T-1)).toFixed(1) + ' ' + Y2(MU0-h).toFixed(1)).join(' L'),{c:'dash',s:2,n:2,w:1.4})}
    ${D.curve(`M672 ${Y2(MU0).toFixed(1)} L918 ${Y2(MU0).toFixed(1)}`,{s:2,n:2,w:1,col:'#7d8b9b'})}
    ${D.curve('M' + XS.map((x,i) => (672+i*246/(T-1)).toFixed(1) + ' ' + Y2(Math.min(2.5,Math.max(1.5,x))).toFixed(1)).join(' L'),{s:2,n:2,w:1,col:'#b9c3ce'})}
    ${D.curve('M' + ZS.map((z,i) => (672+i*246/(T-1)).toFixed(1) + ' ' + Y2(z).toFixed(1)).join(' L'),{s:2,n:2,w:2.6})}
    ${dot(672+(AE-1)*246/(T-1), Y2(ZS[AE-1]), 2, 4.5, undefined, [2])}
    ${D.txt(672+(AE-1)*246/(T-1)-8,Y2(ZS[AE-1])-12,'alarme: mês '+AE,{c:'tmb',a:'end',s:2,n:2,hot:[2],size:11})}
    ${D.txt(916,Y2(MU0+HWINF)-24,'±'+f(HWINF,2)+' p.p.',{c:'tm',a:'end',s:2,n:2,size:10})}
    ${[1,12,24,36,48].map(t => D.txt(672+(t-1)*246/(T-1),204,String(t),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,222,'zₜ = λxₜ + (1−λ)zₜ₋₁ · λ = 0,2 · L = 3',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,240,'limite: ±Lσ√[λ/(2−λ)·(1−(1−λ)²ᵗ)]',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,257,'z₃₀ = '+f(ZS[29],3)+'% fora de '+f(MU0+HW[29],3)+'%',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,271,'cinza: série bruta (cortada em 1,5–2,5)',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'COMPRIMENTO MÉDIO DE SEQUÊNCIA',s:3,n:3,hot:[3]})}
    ${hline(40,290,500,3)}
    ${D.curve(path(arlS, 0, 3, 60, X3, Y3),{s:3,n:3,w:2.6,col:'#7d8b9b'})}
    ${D.curve(path(arlC, 0, 3, 60, X3, Y3),{s:3,n:3,w:2.6})}
    ${[1,10,100].map(v => D.curve(`M40 ${Y3(v).toFixed(1)} L290 ${Y3(v).toFixed(1)}`,{c:'dash',s:3,n:3,w:.7,col:'#b9c3ce'}) + D.txt(44,Y3(v)-3,String(v),{c:'tm',a:'start',s:3,n:3,size:10})).join('')}
    ${[0,1,2,3].map(d => D.txt(X3(d),514,d+'σ',{c:'tm',s:3,n:3,size:10})).join('')}
    ${dot(X3(1), Y3(arlS(1)), 3, 4.5, '#7d8b9b')}${dot(X3(1), Y3(arlC(1)), 3, 4.5)}
    ${D.txt(X3(1)+8,Y3(arlS(1))-4,'Shewhart '+f(arlS(1),1),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(X3(1)+8,Y3(arlC(1))-8,'CUSUM '+f(arlC(1),1),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(46,325,'ARL em períodos · escala log',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(165,531,'ARL₀: Shewhart '+f(arlS(0),0)+' · CUSUM '+f(arlC(0),0)+' (h = 4, k = 0,5)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,546,'deslocamento de 1σ: '+f(arlS(1)/arlC(1),1)+'× mais rápido',{c:'tmb',s:3,n:3,hot:[3],size:11})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PSI · ESTABILIDADE DO ESCORE',s:4,n:4,hot:[4]})}
    ${hline(355,605,470,4)}
    ${D.bars({x:355,y:350,w:250,h:120,vals:A,max:.2,gap:4,s:4,n:4,cols:(i) => CON[i] > .03 ? 'var(--bc)' : '#b9c3ce',labels:['F1','F2','F3','F4','F5','F6','F7','F8','F9','F10'],lsize:10})}
    ${D.curve(`M355 ${(470-120*.1/.2).toFixed(1)} L605 ${(470-120*.1/.2).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.txt(357,470-120*.1/.2-5,'esperado 10%',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${D.txt(355+9.5*bw4+bw4/2-24,470-120*A[9]/.2-6,pc(A[9]),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,325,'população atual por decil do desenvolvimento',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,507,'PSI = Σ(aⱼ − eⱼ)·ln(aⱼ/eⱼ) = '+f(PSI,3),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,523,'< 0,10 estável · 0,10–0,25 atenção · > 0,25 ação',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,539,'F10 contribui '+f(CON[9],3)+' ('+pc(CON[9]/PSI,0)+' do PSI)',{c:'t2',s:4,n:4,size:10.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'CALIBRAÇÃO POR GRAU · BINOMIAL',s:5,n:5,hot:[5]})}
    ${['grau','N','PD','D / esp.','p'].map((h,i) => D.txt([676,722,764,842,898][i],346,h,{c:'tm',a:i?'end':'start',s:5,n:5,size:10.5})).join('')}
    ${hline(668,926,352,5)}
    ${GR.map((r,j) => { const y = 374 + j*28, lt = LIGHT(r.pv); return D.txt(676,y,r.g,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:12})
        + D.txt(722,y,fi(r.N),{c:'t2',a:'end',s:5,n:5,size:11}) + D.txt(764,y,pc(r.p,1),{c:'t2',a:'end',s:5,n:5,size:11})
        + D.txt(842,y,r.d+' / '+f(r.e,1),{c:'t2',a:'end',s:5,n:5,size:11}) + D.txt(898,y,pc(r.pv,1),{c:lt?'tmb':'t2',a:'end',s:5,n:5,hot:lt?[5]:[],size:11})
        + dot(915,y-4,5,6,LCOL[lt],[5]); }).join('')}
    ${hline(668,926,496,5)}
    ${D.txt(795,516,'p = P(Bin(N, PD) ≥ D) · verde ≥ 5%',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,534,'âmbar 1–5% · vermelho < 1%: E subestimada',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Shewhart', d:'$\\mu_0\\pm3\\sigma$', cap:'A taxa de default mensal sobe 1σ no mês 25, de 2,0% para cerca de 2,3%, mas fica abaixo do limite de 3σ (2,90%). A carta de Shewhart tem ARL₀ de 370, porém só vê saltos grandes: o ARL com 1σ é 43,9.',
      ex:'\\mathrm{ARL}_0=1/0{,}0027\\approx370'},
    {t:'CUSUM', d:'$C_t=\\max(0,\\,C_{t-1}+z_t-k)$', cap:'O CUSUM acumula os desvios padronizados acima da folga k = 0,5 e zera quando a evidência some. Ele cruza o limite h = 4 no mês 29, quatro meses depois da mudança, sem alarme falso antes.',
      ex:'C_{29}='+tx(CS[27],2)+'+'+tx((XS[28]-MU0)/SD-K,2)+'='+tx(CS[28],2)},
    {t:'EWMA', d:'$z_t=\\lambda x_t+(1-\\lambda)z_{t-1}$', cap:'O EWMA suaviza a série com memória geométrica (λ = 0,2) e usa limites que se alargam até ±0,30 p.p. Ele alarma no mês 30, um mês depois do CUSUM, e reage melhor a saltos moderados.',
      ex:'z_{30}='+tx(ZS[29],3)+'>'+tx(MU0+HW[29],3)},
    {t:'ARL', d:'$\\mathrm{ARL}(\\delta)$ por Siegmund', cap:'O comprimento médio de sequência mede quantos meses até o alarme. Para um deslocamento de 1σ, o CUSUM leva 8,3 períodos e o Shewhart 43,9, com ARL₀ parecido (338 contra 370).',
      ex:'\\tfrac{43{,}9}{8{,}3}\\approx'+tx(arlS(1)/arlC(1),1)+'\\times'},
    {t:'PSI', d:'$\\sum(a_j-e_j)\\ln\\tfrac{a_j}{e_j}$', cap:'Em paralelo, o PSI compara a distribuição atual do escore com a do desenvolvimento por decil. Um deslocamento de 0,4 desvio-padrão dá PSI = 0,153, faixa de atenção, concentrado no decil F10 (18,9% contra 10%).',
      ex:'F10:\\ (0{,}189-0{,}10)\\ln1{,}89='+tx(CON[9],3)},
    {t:'Calibração por grau', d:'$P(\\mathrm{Bin}(N,PD)\\ge D)$', cap:'Estabilidade não é acerto: por grau de rating, o teste binomial compara defaults observados e esperados. O grau E tem 72 defaults contra 50 esperados (p = 0,1%), PD subestimada, e o grau D fica em âmbar.',
      ex:'p_E=P(\\mathrm{Bin}(500;0{,}10)\\ge72)='+tx(GR[4].pv,4), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\mathrm{LSC},\\mathrm{LIC}=\\mu_0\\pm L\\sigma,\\quad \\mathrm{ARL}=\\tfrac{1}{p_{\\text{sinal}}}', lbl:'carta de Shewhart e comprimento médio de sequência'},
    {n:1, tex:'C_t^{+}=\\max\\!\\big(0,\\,C_{t-1}^{+}+\\tfrac{x_t-\\mu_0}{\\sigma}-k\\big)', lbl:'CUSUM tabular de Page: alarme se C > h'},
    {n:2, tex:'z_t=\\lambda x_t+(1-\\lambda)\\,z_{t-1}', lbl:'EWMA de Roberts: limites crescem até o regime estacionário'},
    {n:3, tex:'\\mathrm{ARL}\\approx\\frac{e^{-2\\Delta b}+2\\Delta b-1}{2\\Delta^{2}}', lbl:'aproximação de Siegmund: Δ = δ − k, b = h + 1,166'},
    {n:4, tex:'\\mathrm{PSI}=\\mathrm{KL}(a\\|e)+\\mathrm{KL}(e\\|a)', lbl:'PSI: divergência de Jeffreys entre faixas de escore'},
    {n:5, tex:'p=\\textstyle\\sum_{k\\ge D}\\tbinom Nk\\,PD^{k}(1-PD)^{N-k}', lbl:'teste binomial de calibração por grau'}
  ],
  charts:[
    {name:'ARL: Shewhart × CUSUM', prov:'calc', note:'Comprimento médio de sequência (escala log) pela aproximação de Siegmund para o CUSUM unilateral (h = 4, k = 0,5) e exato para o Shewhart de 3σ. Com 1σ, o CUSUM detecta em 8,3 períodos e o Shewhart em 43,9.',
      fn: api => {
        const S = [], C = []; for (let i=0;i<=60;i++){ const d = 3*i/60; S.push([d, arlS(d)]); C.push([d, arlC(d)]); }
        return DL.C.lines({xmin:0, xmax:3, ymin:1, ymax:1000, ylog:true, xl:'deslocamento da média (σ)', yl:'ARL (períodos)', xt:[0,.5,1,1.5,2,2.5,3], yt:[1,10,100,1000], xf:v => f(v,1), tf:v => api.nf(v,1),
          series:[{name:'Shewhart 3σ', pts:S, col:DL.SER[5], w:2.6},{name:'CUSUM h = 4, k = 0,5', pts:C, col:DL.SER[0], w:2.6}], marks:[{x:1, label:'1σ'}], dur:2400})(api);
      }},
    {name:'CUSUM da taxa de default', prov:'sim', note:'Estatística C⁺ das 48 observações ilustrativas (semente fixa, +1σ a partir do mês 25). Cruza h = 4 no mês 29. A série é simulada, não é dado real.',
      fn: api => {
        const pts = CS.map((c,i) => [i+1, c]);
        return DL.C.lines({xmin:1, xmax:48, ymin:0, ymax:8, xl:'mês', yl:'C⁺', xt:[1,12,24,36,48], yt:[0,2,4,6,8], xf:v => String(v), tf:v => api.nf(v,0), l:50,
          series:[{name:'C⁺ₜ', pts, col:DL.SER[0], w:2.6},{name:'limite h = 4', pts:[[1,H],[48,H]], col:DL.SER[4], w:2, dash:[5,4]}], marks:[{x:T0, label:'mudança'},{x:AC, label:'alarme'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Trata métricas do modelo (taxa de default, PSI, exceções) como processos sob controle e dispara alarmes de taxa conhecida: CUSUM e EWMA para deslocamentos pequenos, PSI para o escore, binomial para a calibração.',
    intuicao:'O Shewhart olha um mês por vez e ignora o pequeno desvio persistente; o CUSUM soma esses desvios até virarem sinal.',
    quando:'Monitoramento mensal de PD, LGD e escores em produção, com governança dos alarmes e revalidação por gatilho.',
    limite:'Limiares do PSI (0,10 e 0,25) são convenções, não níveis de significância. CUSUM e EWMA supõem observações independentes e σ estável.',
    custo:'Barato: uma recursão por métrica e por mês, além de uma contagem por faixa e grau.'
  },
  refs:[
    {k:'paper', t:'Page, E. S. (1954). Continuous inspection schemes. Biometrika, 41(1–2), 100–115.', u:'https://doi.org/10.1093/biomet/41.1-2.100'},
    {k:'paper', t:'Roberts, S. W. (1959). Control chart tests based on geometric moving averages. Technometrics, 1(3), 239–250.', u:'https://doi.org/10.1080/00401706.1959.10489860'},
    {k:'paper', t:'Kullback, S.; Leibler, R. A. (1951). On information and sufficiency. The Annals of Mathematical Statistics, 22(1), 79–86.', u:'https://doi.org/10.1214/aoms/1177729694'}
  ],
  books:[]
});
})();
