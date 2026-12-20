/* Black–Scholes–Merton (1973). Diagrama: GBM, carteira de réplica (Itô e anulação do choque dW), EDP, medida
   neutra ao risco, fórmula fechada com S = K = 100, σ = 25%, r = 10%, T = 1, gregas e volatilidade implícita.
   Todos os números do diagrama são calculados aqui (BSM.bs). */
(function(){
const BSM = {};
BSM.N = x => { const t = 1/(1+.2316419*Math.abs(x)), d = .3989422804014327*Math.exp(-x*x/2), p = d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429)))); return x>0 ? 1-p : p; };
BSM.phi = x => .3989422804014327*Math.exp(-x*x/2);
BSM.bs = (S,K,r,s,T) => { const sq = s*Math.sqrt(T), d1 = (Math.log(S/K)+(r+s*s/2)*T)/sq, d2 = d1-sq;
  return {d1, d2, c:S*BSM.N(d1)-K*Math.exp(-r*T)*BSM.N(d2), delta:BSM.N(d1), gamma:BSM.phi(d1)/(S*sq), vega:S*BSM.phi(d1)*Math.sqrt(T)}; };
BSM.lcg = seed => { let s = seed>>>0; return ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
BSM.gauss = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());

DL.model({ id:'blackscholesmerton', name:'Black–Scholes–Merton', full:'Precificação de opções europeias por réplica dinâmica (delta hedge)', year:1973,
  authors:'Fischer Black, Myron Scholes & Robert C. Merton', venue:'J. Political Economy 81(3) · Bell J. Economics 4(1)',
  fam:'mkt', tipo:'gen', apps:['ts','tab'],
  summary:'Se uma opção pode ser replicada com ação e caixa, ela vale o custo da réplica. O retorno esperado da ação sai da conta: só a volatilidade importa, e o preço vira fórmula fechada com N(d₁) e N(d₂).',
  diaTitle:'GBM, carteira de réplica, EDP, medida neutra ao risco, fórmula e gregas',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const f1 = v => Math.round(v*10)/10, nf = (v,d) => v.toFixed(d).replace('.',',').replace('-','−'), sb = D.sb;
    /* partículas das setas nascem no início da seta (sem isso o enquadramento da câmera inclui a origem 0,0) */
    const E = (p,o) => D.edge(p,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    /* parâmetros do exemplo */
    const S0 = 100, K = 100, r = .10, sg = .25, T = 1, MU = .16;
    const o = BSM.bs(S0,K,r,sg,T), thetaD = (-S0*BSM.phi(o.d1)*sg/(2*Math.sqrt(T)) - r*K*Math.exp(-r*T)*BSM.N(o.d2))/252;
    /* painel A: trajetórias GBM e densidade lognormal de S_T */
    const PX = t => 44+t*180, PY = S => 250-(S-40)/160*180;
    const rr = BSM.lcg(20);
    let paths = '';
    for (let p=0;p<6;p++){ let S = 100, d = `M${PX(0)} ${f1(PY(100))}`; for (let i=1;i<=40;i++){ S *= Math.exp((MU-sg*sg/2)/40 + sg*Math.sqrt(1/40)*BSM.gauss(rr)); d += ` L${f1(PX(i/40))} ${f1(PY(Math.max(44,Math.min(196,S))))}`; } paths += D.curve(d,{s:0,n:0,w:p===0?1.9:1.2,op:p===0?1:.5}); }
    const lnpdf = (S,m,s) => Math.exp(-Math.pow(Math.log(S)-m,2)/(2*s*s))/(S*s*Math.sqrt(2*Math.PI));
    const mP = Math.log(100)+(MU-sg*sg/2)*T, mQ = Math.log(100)+(r-sg*sg/2)*T;
    let dens = ''; for (let S=44;S<=196;S+=2) dens += (dens?' L':'M')+`${f1(232+lnpdf(S,mP,sg)*3900)} ${f1(PY(S))}`;
    /* painel C: densidades sob P e Q e payoff */
    const XC = S => 664+(S-40)/180*266, YB = 226;
    const dC = m => { let d = ''; for (let S=40;S<=220;S+=2) d += (d?' L':'M')+`${f1(XC(S))} ${f1(YB-lnpdf(S,m,sg)*5000)}`; return d; };
    /* painel F: smile ilustrativo (Heston T = 1, ver modelo Heston) */
    const SM = [29.86,28.98,28.14,27.34,26.57,25.84,25.14,24.48,23.85,23.27,22.73,22.24,21.79];
    const XF = m => 718+(m-70)/60*208, YF = v => 498-(v-20)/11*110;
    const smile = SM.map((v,i)=>`${i?'L':'M'}${f1(XF(70+5*i))} ${f1(YF(v))}`).join(' ');
    /* painel E: delta x S */
    const XE = S => 446+(S-60)/80*222, YE = v => 420-84*v;
    let dl = ''; for (let S=60;S<=140;S+=2) dl += (dl?' L':'M')+`${f1(XE(S))} ${f1(YE(BSM.bs(S,K,r,sg,T).delta))}`;
    const gpx = o.gamma*(80/222)*84;            /* inclinação da tangente em px por px */
    const bar = (x,y,w,v,s,n) => `<rect class="grx" x="${x}" y="${y}" width="${f1(w*v)}" height="12" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s,n})}/><rect x="${x}" y="${y}" width="${w}" height="12" rx="2" fill="none" stroke="var(--bc)" stroke-opacity=".45" ${D.dat({s,n,hot:[]})}/>`;
    return `
    <!-- A · GBM -->
    ${D.plate({x:14,y:26,w:292,h:260,label:'ATIVO · MOVIMENTO BROWNIANO GEOMÉTRICO',tw:262,s:0,n:0,hot:[0]})}
    ${E([[44,252],[230,252]],{s:0,n:0,flow:false})}
    ${E([[44,252],[44,62]],{s:0,n:0,flow:false})}
    ${D.txt(38,f1(PY(100))+4,'100',{c:'tm',a:'end',size:10.5,s:0,n:0})}
    ${D.txt(52,70,sb('S','t'),{c:'tx',a:'start',s:0,n:0})}
    ${D.txt(44,268,'0',{c:'tm',size:10.5,s:0,n:0})}${D.txt(224,268,'T = 1 ano',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(150,52,'μ = 16% · σ = 25% a.a.',{c:'tmb',size:11.5,s:0,n:0,hot:[0]})}
    ${paths}
    ${D.curve('M232 66 L232 250',{s:0,n:0,c:'thin',op:.5})}
    ${D.curve(dens,{s:0,n:0,w:2})}
    ${D.txt(268,232,sb('S','T'),{c:'tx',s:0,n:0})}
    ${D.txt(268,280,'lognormal',{c:'tm',size:10.5,s:0,n:0,hot:[0]})}
    <!-- B · carteira de réplica -->
    ${D.plate({x:320,y:26,w:314,h:260,label:'CARTEIRA DE RÉPLICA',s:1,n:1,hot:[1,2]})}
    ${D.box({x:334,y:46,w:134,h:40,t:'V(S, t)',sub:'opção comprada',s:1,n:1})}
    ${D.op({x:484,y:66,r:11,t:'−',s:1,n:1})}
    ${D.box({x:500,y:46,w:120,h:40,t:'Δ · S',sub:'ações vendidas',s:1,n:1,badge:false})}
    ${E([[401,86],[401,100]],{s:1,n:1,flow:false})}
    ${D.box({x:334,y:100,w:134,h:36,t:'termo em dt',sub:sb('V','t')+' + ½σ²S²'+sb('V','SS'),s:1,n:1,badge:false,fs:12.5,c:'soft'})}
    ${E([[334,66],[326,66],[326,160],[334,160]],{s:1,n:1,r:5})}
    ${D.box({x:334,y:142,w:134,h:36,t:'choque dW',sub:'+ σS · '+sb('V','S'),s:1,n:1,badge:false,fs:12.5})}
    ${E([[606,86],[606,142]],{s:1,n:1})}
    ${D.box({x:500,y:142,w:120,h:36,t:'choque dW',sub:'− Δ · σS',s:1,n:1,badge:false,fs:12.5})}
    ${D.txt(548,120,'Π = V − Δ·S',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.op({x:484,y:160,r:11,t:'+',s:2,n:2})}
    ${E([[484,171],[484,192]],{s:2,n:2})}
    ${D.box({x:356,y:192,w:256,h:30,t:'Δ = ∂V/∂S  ⇒  choques se anulam',s:2,n:2,c:'gold',fs:12.5})}
    ${E([[484,222],[484,236]],{s:2,n:2})}
    ${D.box({x:334,y:236,w:286,h:42,t:sb('V','t')+' + rS'+sb('V','S')+' + ½σ²S²'+sb('V','SS')+' = rV',sub:'dΠ = rΠ dt: sem risco, rende r',s:2,n:2,c:'dark',badge:false,fs:13.5})}
    <!-- C · medida neutra ao risco -->
    ${D.plate({x:648,y:26,w:298,h:260,label:'MEDIDA NEUTRA AO RISCO ℚ',s:3,n:3,hot:[3]})}
    ${D.box({x:660,y:46,w:100,h:40,t:'ℙ: μ = 16%',sub:'mundo real',s:3,n:3,fs:13})}
    ${E([[760,66],[832,66]],{s:3,n:3,label:'Girsanov',lx:796,ly:58})}
    ${D.box({x:832,y:46,w:102,h:40,t:'ℚ: μ → r',sub:'r = 10% a.a.',s:3,n:3,fs:13,badge:false})}
    ${E([[664,226],[936,226]],{s:3,n:3,flow:false})}
    ${D.curve(dC(mP),{s:3,n:3,c:'dash',op:.6,w:1.6})}
    ${D.curve(dC(mQ),{s:3,n:3,w:2})}
    ${D.curve(`M${f1(XC(40))} ${YB} L${f1(XC(100))} ${YB} L${f1(XC(220))} ${f1(YB-120*.62)}`,{s:3,n:3,w:2.8})}
    ${D.txt(f1(XC(100)),241,'K = 100',{c:'tm',size:10.5,s:3,n:3})}
    ${D.txt(f1(XC(84)),132,'ℚ',{c:'tx',s:3,n:3})}${D.txt(f1(XC(150)),150,'ℙ',{c:'tx',s:3,n:3})}
    ${D.txt(f1(XC(214)),142,'(S − K)⁺',{c:'tm',a:'end',size:10.5,s:3,n:3,hot:[3]})}
    ${D.txt(797,262,D.sb('E','','ℚ')+'[(S − K)⁺] = '+nf(o.c*Math.exp(r*T),2),{c:'tmb',size:12,s:3,n:3,hot:[3]})}
    ${D.txt(797,279,'C₀ = '+D.sb('e','','−rT')+' × '+nf(o.c*Math.exp(r*T),2)+' = '+nf(o.c,2),{c:'tmb',size:12,s:3,n:3,hot:[3]})}
    <g transform="translate(0 20)">
    <!-- D · fórmula fechada -->
    ${D.plate({x:14,y:306,w:400,h:240,label:'FÓRMULA FECHADA · CALL EUROPEIA',s:4,n:4,hot:[4]})}
    ${[['100',sb('S','0')],['100','K'],['25%','σ'],['10%','r'],['1 ano','T']].map((q,i)=>D.box({x:28+i*76,y:324,w:68,h:36,t:q[0],sub:q[1],s:4,n:4,fs:13,badge:i===0?undefined:false})).join('')}
    ${D.curve('M62 360 V370 H366 M138 360 V370 M214 360 V370 M290 360 V370 M366 360 V370',{s:4,n:4,c:'thin'})}
    ${E([[118,370],[118,384]],{s:4,n:4})}
    ${D.box({x:28,y:384,w:184,h:30,t:sb('d','1')+' = '+nf(o.d1,3),s:4,n:4,badge:false,fs:13})}
    ${D.box({x:28,y:422,w:184,h:30,t:sb('d','2')+' = '+sb('d','1')+' − σ√T = '+nf(o.d2,3),s:4,n:4,badge:false,fs:12.5})}
    ${E([[212,399],[232,399]],{s:4,n:4,flow:false})}${E([[212,437],[232,437]],{s:4,n:4,flow:false})}
    ${D.txt(238,393,'N('+sb('d','1')+') = '+nf(BSM.N(o.d1),3),{c:'tm',a:'start',size:11,s:4,n:4,hot:[4]})}${bar(238,398,160,BSM.N(o.d1),4,4)}
    ${D.txt(238,431,'N('+sb('d','2')+') = '+nf(BSM.N(o.d2),3),{c:'tm',a:'start',size:11,s:4,n:4,hot:[4]})}${bar(238,436,160,BSM.N(o.d2),4,4)}
    ${D.box({x:28,y:468,w:124,h:40,t:nf(S0*BSM.N(o.d1),2),sub:sb('S','0')+' · N('+sb('d','1')+')',s:4,n:4,badge:false,fs:13})}
    ${D.op({x:168,y:488,r:11,t:'−',s:4,n:4})}
    ${D.box({x:184,y:468,w:124,h:40,t:nf(K*Math.exp(-r*T)*BSM.N(o.d2),2),sub:'K·'+D.sb('e','','−rT')+' · N('+sb('d','2')+')',s:4,n:4,badge:false,fs:13})}
    ${D.op({x:324,y:488,r:11,t:'=',s:4,n:4})}
    ${D.box({x:340,y:468,w:66,h:40,t:nf(o.c,2),sub:sb('C','0'),s:4,n:4,badge:false,c:'dark',fs:13.5})}
    ${D.txt(214,532,'put pela paridade: P = C − S₀ + K·'+D.sb('e','','−rT')+' = '+nf(o.c-S0+K*Math.exp(-r*T),2),{c:'tm',size:10.5,s:4,n:4})}
    <!-- E · gregas -->
    ${D.plate({x:428,y:306,w:256,h:240,label:'GREGAS · HEDGE',s:5,n:5,hot:[5]})}
    ${E([[446,422],[674,422]],{s:5,n:5,flow:false})}
    ${E([[446,422],[446,330]],{s:5,n:5,flow:false})}
    ${D.txt(454,340,'Δ(S)',{c:'tx',a:'start',s:5,n:5})}
    ${D.txt(f1(XE(100)),436,'S = 100',{c:'tm',size:10.5,s:5,n:5})}
    ${D.curve(dl,{s:5,n:5,w:2.2})}
    ${D.curve(`M${f1(XE(100)-34)} ${f1(YE(o.delta)+34*gpx)} L${f1(XE(100)+34)} ${f1(YE(o.delta)-34*gpx)}`,{s:5,n:5,c:'dash',w:1.6})}
    <circle cx="${f1(XE(100))}" cy="${f1(YE(o.delta))}" r="4.5" fill="var(--bc)" ${D.dat({s:5,n:5})}/>
    ${D.txt(f1(XE(100)+8),f1(YE(o.delta)+16),'inclinação = Γ',{c:'tm',a:'start',size:10.5,s:5,n:5})}
    ${['Δ = N(d₁) = '+nf(o.delta,3)+' ação/opção','Γ = ∂Δ/∂S = '+nf(o.gamma,4)+' por R$','vega = '+nf(o.vega/100,3)+' por 1 p.p. de σ','Θ = '+nf(thetaD,3)+' por dia útil','100 calls: vender '+Math.round(100*o.delta)+' ações'].map((t,j)=>D.txt(556,452+j*19,t,{c:j===4?'tmb':'tm',size:10.5,s:5,n:5,hot:[5]})).join('')}
    <!-- F · volatilidade implícita -->
    ${D.plate({x:698,y:306,w:248,h:240,label:'VOLATILIDADE IMPLÍCITA',s:6,n:6,hot:[6]})}
    ${D.box({x:710,y:326,w:62,h:32,t:sb('C','mkt'),s:6,n:6,fs:13})}
    ${E([[772,342],[786,342]],{s:6,n:6,flow:false})}
    ${D.box({x:786,y:326,w:70,h:32,t:'BSM⁻¹',s:6,n:6,c:'gold',fs:13,badge:false})}
    ${E([[856,342],[870,342]],{s:6,n:6,flow:false})}
    ${D.box({x:870,y:326,w:64,h:32,t:sb('σ','imp'),s:6,n:6,fs:13,badge:false})}
    ${E([[718,500],[934,500]],{s:6,n:6,flow:false})}
    ${E([[718,500],[718,380]],{s:6,n:6,flow:false})}
    ${D.curve(`M718 ${YF(25)} L926 ${YF(25)}`,{s:6,n:6,c:'dash',w:1.6,op:.8})}
    ${D.curve(smile,{s:6,n:6,w:2.4})}
    ${D.txt(926,YF(25)-6,'BSM: σ = 25%',{c:'tm',a:'end',size:10.5,s:6,n:6})}
    ${D.txt(726,392,'mercado (ilustrativo)',{c:'tm',a:'start',size:10.5,s:6,n:6,hot:[6]})}
    ${D.txt(f1(XF(70)),514,'K = 70',{c:'tm',size:10.5,s:6,n:6})}${D.txt(f1(XF(100)),514,'100',{c:'tm',size:10.5,s:6,n:6})}${D.txt(f1(XF(130))-6,514,'130',{c:'tm',size:10.5,s:6,n:6})}
    ${D.txt(822,534,'puts fora do dinheiro mais caras',{c:'tm',size:10.5,s:6,n:6,hot:[6]})}
    </g>`;
  },
  steps:[
    {t:'Ativo lognormal', d:'$dS=\\mu S\\,dt+\\sigma S\\,dW$', cap:'O preço da ação segue um movimento browniano geométrico (geometric Brownian motion): retorno médio μ e volatilidade σ constantes. Assim ln S<sub>T</sub> é normal e S<sub>T</sub> é lognormal, sempre positivo. No painel, seis trajetórias com μ = 16% e σ = 25% ao ano.',
      ex:'\\ln S_T\\sim\\mathcal N\\big(\\ln S_0+(\\mu-\\tfrac{\\sigma^2}{2})T,\\;\\sigma^2T\\big)'},
    {t:'Carteira de réplica', d:'$\\Pi=V-\\Delta S$', cap:'Compre a opção V(S,t) e venda Δ ações. Pelo lema de Itô (Itô’s lemma), dV tem um termo em dt e um choque σS·V<sub>S</sub>·dW, o mesmo choque aleatório que move a ação vendida. A carteira Π = V − ΔS soma os dois.',
      sym:[['\\Delta','ações vendidas por opção'],['V_S,\\;V_{SS}','sensibilidades da opção a S']]},
    {t:'Sem risco: EDP', d:'$\\Delta=\\partial V/\\partial S$', cap:'Com Δ = ∂V/∂S, os choques em dW se anulam e a carteira fica sem risco; sem arbitragem, ela tem de render a taxa livre de risco r. Sai a equação diferencial parcial (EDP) de Black–Scholes, na qual μ não aparece.',
      ex:'\\Delta=0{,}70\\;\\Rightarrow\\;d\\Pi=r\\,\\Pi\\,dt'},
    {t:'Neutro ao risco', d:'$\\mu\\to r$ (medida $\\mathbb Q$)', cap:'Como μ sumiu da EDP, o preço é o mesmo de um mundo em que a ação rende r: a medida neutra ao risco ℚ (risk-neutral measure). O preço é o payoff esperado sob ℚ, descontado a r (Feynman–Kac).',
      ex:'C_0=e^{-0{,}10}\\times16{,}55=14{,}98'},
    {t:'Fórmula fechada', d:'$d_1,\\;d_2,\\;N(\\cdot)$', cap:'Integrar o payoff contra a lognormal dá a fórmula fechada. S₀N(d₁) é o valor presente da ação recebida no exercício, Ke<sup>−rT</sup>N(d₂) o do strike pago, e N(d₂) é a probabilidade neutra ao risco de exercício.',
      ex:'d_1=0{,}525,\\;d_2=0{,}275\\;\\Rightarrow\\;C=14{,}98'},
    {t:'Gregas e hedge', d:'$\\Delta,\\;\\Gamma,\\;\\text{vega},\\;\\Theta$', cap:'As derivadas do preço (gregas, Greeks) ditam o hedge: Δ = 0,70 ação por opção, Γ mede quanto o Δ muda e vega a exposição à volatilidade. Quem está comprado em Γ paga Θ todo dia; a mesa rebalanceia o Δ.',
      ex:'\\Gamma=0{,}0139,\\;\\text{vega}=0{,}35,\\;\\Theta=-0{,}039/\\text{dia}'},
    {t:'Vol. implícita', d:'$C_{mkt}\\to\\sigma_{imp}$', cap:'O mercado cota opções pela volatilidade implícita (implied volatility): o σ que, na fórmula, reproduz o preço observado. Se o BSM fosse exato ela seria plana; o smile revela caudas e assimetria. Heston e SABR nasceram para explicá-lo.',
      sym:[['\\sigma_{imp}(K,T)','superfície de volatilidade'],['C_{mkt}','preço observado no mercado']], ms:5200}
  ],
  fm:[
    {n:0, tex:'dS_t=\\mu S_t\\,dt+\\sigma S_t\\,dW_t', lbl:'movimento browniano geométrico (GBM)'},
    {n:1, tex:'dV=\\big(V_t+\\tfrac12\\sigma^2S^2V_{SS}\\big)dt+V_S\\,dS', lbl:'lema de Itô aplicado ao preço da opção'},
    {n:2, tex:'V_t+rSV_S+\\tfrac12\\sigma^2S^2V_{SS}=rV', lbl:'EDP de Black–Scholes (Δ = ∂V/∂S elimina dW)'},
    {n:3, tex:'C_0=e^{-rT}\\,\\mathbb{E}^{\\mathbb{Q}}\\big[(S_T-K)^+\\big]', lbl:'Feynman–Kac: payoff esperado sob ℚ, descontado'},
    {n:4, tex:'C=S_0N(d_1)-Ke^{-rT}N(d_2)', lbl:'fórmula fechada da call europeia'},
    {n:4, tex:'d_{1,2}=\\frac{\\ln(S_0/K)+(r\\pm\\sigma^2/2)T}{\\sigma\\sqrt T}', lbl:'d₁ e d₂ (d₂ = d₁ − σ√T)'},
    {n:5, tex:'\\Delta=N(d_1),\\quad\\Gamma=\\frac{\\varphi(d_1)}{S\\sigma\\sqrt T}', lbl:'delta e gama da call'},
    {n:6, tex:'C_{BS}(\\sigma_{imp})=C_{mkt}', lbl:'volatilidade implícita: inverter a fórmula (Newton ou bisseção)'}
  ],
  charts:[
    {name:'Preço × spot', prov:'calc', note:'Fórmula de BSM com K = 100, σ = 25% e r = 10% a.a. para três prazos. Quanto mais longe do vencimento, maior o valor temporal acima do payoff; perto de T a curva encosta no “taco de hóquei” (S − K)⁺. Passe o mouse para ler os valores.',
      fn: api => {
        const Ss = Array.from({length:81},(_,i)=>60+i), ser = T => Ss.map(S=>[S, BSM.bs(S,100,.1,.25,T).c]);
        return DL.C.lines({xmin:60, xmax:140, ymin:0, ymax:55, xl:'preço à vista S (R$)', yl:'valor da call (R$)', xt:[60,80,100,120,140], yt:[0,10,20,30,40,50], tf:v=>api.nf(v,2), xf:v=>String(v), dur:2400,
          series:[{name:'T = 1 ano', pts:ser(1)},{name:'T = 0,5 ano', pts:ser(.5)},{name:'T = 0,1 ano', pts:ser(.1)},{name:'payoff (S − K)⁺', pts:Ss.map(S=>[S,Math.max(0,S-100)]), col:'#8a96a3', dash:[5,4]}],
          marks:[{x:100, label:'K = 100'}], points:[{x:100, y:BSM.bs(100,100,.1,.25,1).c, label:'C = 14,98', col:DL.SER[0], align:'right', dx:-8, dy:-8}]})(api);
      }},
    {name:'Delta × spot', prov:'calc', note:'Δ = N(d₁) para K = 100, σ = 25% e r = 10%. Longe do vencimento o delta varia devagar; perto de T ele vira um degrau em K e o hedge exige rebalancear muito (gama alto no dinheiro).',
      fn: api => {
        const Ss = Array.from({length:81},(_,i)=>60+i), ser = T => Ss.map(S=>[S, BSM.bs(S,100,.1,.25,T).delta]);
        return DL.C.lines({xmin:60, xmax:140, ymin:0, ymax:1.05, xl:'preço à vista S (R$)', yl:'Δ (ações por opção)', xt:[60,80,100,120,140], yt:[0,.25,.5,.75,1], yf:v=>api.nf(v,2), tf:v=>api.nf(v,3), xf:v=>String(v),
          series:[{name:'T = 1 ano', pts:ser(1)},{name:'T = 0,25 ano', pts:ser(.25)},{name:'T = 0,02 ano', pts:ser(.02)}], marks:[{x:100, label:'K'}]})(api);
      }},
    {name:'Hedge discreto', prov:'sim', note:'Simulação: 1.500 trajetórias GBM (μ = 16%, σ = 25%) para uma call vendida a 14,98 e protegida com delta hedge em N datas. O desvio-padrão do erro de réplica cai aproximadamente como 1/√N; só no limite contínuo a réplica é perfeita.',
      fn: api => {
        const r = api.rng(3), K = 100, rr = .1, s = .25, T = 1, M = 1500, mu = .16, Ns = [4,12,52,252];
        const sd = Ns.map(N => { const dt = T/N; let s1 = 0, s2 = 0;
          for (let m=0;m<M;m++){ let S = 100; const o = BSM.bs(S,K,rr,s,T); let D = o.delta, cash = o.c - D*S;
            for (let i=1;i<=N;i++){ S *= Math.exp((mu-s*s/2)*dt + s*Math.sqrt(dt)*api.gauss(r)); cash *= Math.exp(rr*dt); if (i<N){ const nd = BSM.bs(S,K,rr,s,T-i*dt).delta; cash -= (nd-D)*S; D = nd; } }
            const pl = cash + D*S - Math.max(0,S-K); s1 += pl; s2 += pl*pl; }
          const mean = s1/M; return Math.sqrt(Math.max(0, s2/M - mean*mean)); });
        return DL.C.bars({cats:['trimestral (4)','mensal (12)','semanal (52)','diário (252)'], series:[{name:'desvio do erro de réplica (R$)', vals:sd}], dec:2, xl:'desvio-padrão do P&L do hedge por opção (R$)', catHead:'rebalanceamento (N por ano)'})(api);
      }}
  ],
  cards:{
    oque:'Modelo de precificação de opções europeias em que o ativo segue um GBM e a opção é replicada por uma carteira dinâmica de ação e caixa. O preço independe do retorno esperado μ.',
    intuicao:'Se dá para montar a opção com ação e caixa, ela vale o custo dessa réplica. O retorno esperado sai da conta: só a volatilidade importa.',
    quando:'Marcação e hedge de opções vanilla, gregas para limites de risco de mercado, cotação em volatilidade implícita e referência para modelos com smile.',
    limite:'Supõe volatilidade constante, sem saltos e rebalanceamento contínuo sem custos. Na prática há smile, caudas grossas e custo de hedge; exóticas e prazos longos pedem vol local ou estocástica.',
    custo:'Fórmula fechada: O(1) por opção, microssegundos. Gregas analíticas; vol implícita exige inversão numérica (Newton–Raphson ou bisseção).'
  },
  refs:[
    {k:'paper', t:'Black, F.; Scholes, M. (1973). The pricing of options and corporate liabilities. Journal of Political Economy, 81(3), 637–654.', u:'https://doi.org/10.1086/260062'},
    {k:'paper', t:'Merton, R. C. (1973). Theory of rational option pricing. Bell Journal of Economics and Management Science, 4(1), 141–183.', u:'https://doi.org/10.2307/3003143'},
    {k:'paper', t:'Leland, H. E. (1985). Option pricing and replication with transactions costs. Journal of Finance, 40(5), 1283–1301.'},
    {k:'read', t:'Hull, J. C. Options, Futures, and Other Derivatives. Pearson (caps. sobre o modelo Black–Scholes–Merton e as gregas).'}
  ],
  books:[]
});
})();
