/* Séries Temporais II (guia, cap. 24) — GARCH(1,1) e volatilidade realizada (dados SIMULADOS, ilustrativos): 20 dias de 8 retornos intradiários (hora a hora, em %).
   GARCH(1,1) com ω = 0,02, α = 0,08, β = 0,90 (variância de longo prazo 1,00 %²/dia = 15,9% a.a.), σ²₁ = 1; retorno diário = soma dos 8 retornos intradiários
   (cada um simulado com variância σ²ₜ/8); RV = Σ rᵢ²; carteira de R$ 100 mi; VaR 99% = 2,326·σ.
   Conferido em Python (numpy): σ²₁₉ = 2,1370, σ²₂₁ = 1,8942 (σ = 1,376% = 21,8% a.a.), VaR 1 dia 3,201% (cte 2,326%), 10 dias GARCH 9,917%, raiz do tempo 10,123%, meia-vida 34,3 dias. */
(function(){
const I = [[0.21,-0.67,-0.25,-0.56,-0.69,-0.02,0.08,-0.13],[-0.89,0.19,0.45,-0.17,-0.16,0.04,0.04,0.34],[0.15,-0.45,-0.07,0.49,0.17,-1.03,0.39,-0.73],[0.4,0.08,0.19,0.59,-0.17,-0.38,-0.65,-0.1],
  [-0.11,-0.45,-0.22,-0.43,-0.07,0.61,-0.27,0.42],[-0.05,-0.13,0.54,0.2,-0.08,-0.0,0.42,0.32],[0.21,0.63,0.39,-0.1,0.39,-0.81,-0.5,0.09],[0.25,0.36,0.8,-0.07,0.09,-0.07,0.62,0.21],
  [-0.26,-0.65,-0.3,-0.15,-0.4,0.21,-0.69,-0.01],[0.85,0.73,-0.46,0.39,0.82,-0.65,0.11,0.48],[0.3,0.26,0.04,0.33,-0.09,-0.05,-0.54,0.36],[1.06,0.14,-0.87,0.33,-1.33,0.57,0.21,-0.22],
  [0.39,0.43,-0.3,-0.25,0.36,-0.72,-0.08,-0.07],[0.09,0.28,-0.17,0.77,0.3,0.45,0.74,-0.2],[-0.24,-0.88,-0.07,-0.58,0.26,0.34,-0.09,0.57],[0.88,0.02,0.12,0.43,-0.69,-0.66,0.38,0.25],
  [-0.15,-0.58,-0.13,-0.53,0.61,-0.02,0.23,-0.01],[-0.99,-0.78,-0.21,-0.39,-0.94,0.21,0.0,-0.18],[-0.79,0.02,0.9,-0.27,-0.55,0.3,0.4,0.51],[0.8,0.71,0.71,-0.66,-0.8,-0.5,-0.86,-0.55]];
const T = 20, OM = .02, AL = .08, BE = .90, PER = AL + BE, SB2 = OM/(1-PER), Q99 = 2.326, VPOS = 100;
const R = I.map(r => r.reduce((s,v) => s+v, 0)), E2 = R.map(v => v*v), RV = I.map(r => r.reduce((s,v) => s + v*v, 0));
const S2 = [1]; for (let t=0;t<T;t++) S2.push(OM + AL*E2[t] + BE*S2[t]);       // S2[t] = σ² do dia t+1; S2[T] = previsão do dia 21
const SG = S2.map(Math.sqrt), ZR = R.map((r,i) => r/SG[i]);
const FC = h => SB2 + Math.pow(PER, h-1)*(S2[T] - SB2);                          // E_T[σ²_{T+h}]
const HL = Math.log(.5)/Math.log(PER), ANN = v => Math.sqrt(252*v);
const KS = 17;                                                                  // dia 18 (índice 17): choque
const VAR1 = Q99*Math.sqrt(S2[T]), VAR1C = Q99*Math.sqrt(SB2);
const sumF = H => Array.from({length:H}, (_,i) => FC(i+1)).reduce((s,v) => s+v, 0);
const VAR10 = Q99*Math.sqrt(sumF(10)), VAR10R = Q99*Math.sqrt(10*S2[T]), VAR10C = Q99*Math.sqrt(10*SB2);
const RVD = RV[T-1], RVW = RV.slice(T-5).reduce((s,v) => s+v, 0)/5, RVM = RV.reduce((s,v) => s+v, 0)/T;
const CORR = (() => { const a = RV, b = S2.slice(0,T), ma = a.reduce((s,v) => s+v, 0)/T, mb = b.reduce((s,v) => s+v, 0)/T;
  return a.reduce((s,v,i) => s + (v-ma)*(b[i]-mb), 0)/Math.sqrt(a.reduce((s,v) => s + (v-ma)*(v-ma), 0)*b.reduce((s,v) => s + (v-mb)*(v-mb), 0)); })();
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'ts2', name:'Séries Temporais II', full:'GARCH(1,1) e volatilidade realizada', year:1986,
  authors:'Tim Bollerslev', venue:'Journal of Econometrics',
  fam:'m6', tipo:'sup', apps:['ts'],
  summary:'A volatilidade muda e se aglomera: após um choque de −3,3%, o GARCH(1,1) eleva a volatilidade diária de 1,18% para 1,46% e o VaR 99% de um dia sobe de 2,33% para '+f(VAR1,2)+'%.',
  diaTitle:'retornos e clusters, recursão GARCH, previsão a h passos, volatilidade realizada, HAR e VaR condicional',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n, col, dash) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:col||'#7d8b9b', w:1.2, c:dash?'dash':''});
    const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const cell = (x, y, w, h, c, o) => `<g class="bx ${c}" ${D.dat(o)}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="2"/></g>`;
    const dot = (x, y, s, r, hot) => `<g class="bx dark" ${D.dat({s, n:s, hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/></g>`;
    /* P1: retornos */
    const P1X = i => 44 + i*12.6 + 5.5, P1Y = v => 134 - 18*v;
    /* P3: previsão */
    const FX = h => 684 + (h-1)*3.9, FY = v => 170 - (v-.9)/.6*110;
    /* P4: intradiário */
    const IX = i => 52 + i*29 + 12, IY = v => 372 - 38*v;
    const cmpX = 112, cmpS = 150/10.8;
    /* P5 */
    const bw5 = 9, X5 = i => 362 + i*12.1 + bw5/2, Y5 = v => 445 - 105*v/4.5;
    /* P6 */
    const bw6 = (240 - 4*6)/5, X6 = i => 668 + i*(bw6+6) + bw6/2, V6 = [VAR1C, VAR1, VAR10C, VAR10R, VAR10], m6 = 11;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'RETORNOS DIÁRIOS · 20 DIAS',s:0,n:0,hot:[0]})}
    ${hline(40,298,P1Y(0),0)}${vline(40,52,218,0)}
    ${[-4,-2,0,2,4].map(v => D.txt(36,P1Y(v)+4,v === 0 ? '0' : String(v),{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[1,5,10,15,20].map(d => D.txt(P1X(d-1),232,String(d),{c:'tm',s:0,n:0,size:10})).join('')}
    ${R.map((r,i) => cell(P1X(i)-4.8, r >= 0 ? P1Y(r) : P1Y(0), 9.6, 18*Math.abs(r), i === KS ? 'gold' : 'soft', {s:0, n:0, hot:i === KS ? [0] : []})).join('')}
    ${D.curve(path(SG.slice(0,T).map((v,i) => [P1X(i), P1Y(1.96*v)])),{s:0,n:0,w:2.2})}
    ${D.curve(path(SG.slice(0,T).map((v,i) => [P1X(i), P1Y(-1.96*v)])),{s:0,n:0,w:2.2})}
    ${D.txt(P1X(KS)-8,P1Y(R[KS])+14,f(R[KS],2)+'%',{c:'tmb',a:'end',s:0,n:0,size:10.5,hot:[0]})}
    ${D.txt(165,250,'bandas: ±1,96·σₜ do GARCH · dias úteis',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,268,'dia '+(KS+1)+': z = '+f(ZR[KS],2)+' (choque de '+f(Math.abs(ZR[KS]),1)+'σ)',{c:'tmb',s:0,n:0,hot:[0],size:11})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'RECURSÃO GARCH(1,1) · DIA 19',s:1,n:1,hot:[1]})}
    ${D.box({x:350,y:56,w:72,h:46,t:'ω',sub:f(OM,3),n:1,badge:false,c:'soft',s:1,m:true})}
    ${D.op({x:431,y:79,r:8,t:'+',s:1,n:1})}
    ${D.box({x:440,y:56,w:72,h:46,t:'α·ε²',sub:f(AL*E2[KS],3),n:1,badge:false,c:'gold',s:1,hot:[1]})}
    ${D.op({x:521,y:79,r:8,t:'+',s:1,n:1})}
    ${D.box({x:530,y:56,w:72,h:46,t:'β·σ²',sub:f(BE*S2[KS],3),n:1,badge:false,c:'soft',s:1,hot:[1]})}
    ${D.txt(386,116,'piso',{c:'tm',s:1,n:1,size:10.5})}${D.txt(476,116,'choque de ontem',{c:'tm',s:1,n:1,size:10.5})}${D.txt(566,116,'memória',{c:'tm',s:1,n:1,size:10.5})}
    ${D.brace({x1:350,x2:602,y:124,label:'',s:1,n:1,hot:[1]})}
    ${D.box({x:420,y:152,w:112,h:44,t:'σ²₁₉ = '+f(S2[KS+1],3),n:1,badge:false,c:'dark',s:1,hot:[1],fs:14})}
    ${D.txt(380,176,'ε₁₈ = '+f(R[KS],2),{c:'tm',a:'end',s:1,n:1,size:10.5})}${D.txt(546,176,'σ = '+f(SG[KS+1],2)+'%',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(480,218,'σ²ₜ = ω + α·ε²ₜ₋₁ + β·σ²ₜ₋₁ · α+β = '+f(PER,2),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,236,'σ̄² = ω/(1−α−β) = '+f(SB2,2)+' ('+f(ANN(SB2),1)+'% a.a.)',{c:'tm',s:1,n:1,size:11})}
    ${D.txt(480,254,'ε₁₈² = '+f(E2[KS],2)+' vs σ²₁₈ = '+f(S2[KS],2)+': choque de '+f(Math.abs(ZR[KS]),1)+'σ',{c:'t2',s:1,n:1})}
    ${D.txt(480,270,'σ₁₈ = '+f(SG[KS],2)+'% → σ₁₉ = '+f(SG[KS+1],2)+'%',{c:'t2',s:1,n:1,hot:[1]})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PREVISÃO A h PASSOS',s:2,n:2,hot:[2]})}
    ${vline(680,58,172,2)}${hline(680,918,FY(.9)+0,2)}
    ${[1,1.2,1.4].map(v => D.txt(674,FY(v)+4,f(v,1),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${[1,20,40,60].map(h => D.txt(FX(h),186,String(h),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,200,'horizonte h (dias úteis)',{c:'t2',s:2,n:2,size:10.5})}
    ${D.curve(`M680 ${FY(Math.sqrt(SB2)).toFixed(1)} L918 ${FY(Math.sqrt(SB2)).toFixed(1)}`,{s:2,n:2,col:'#c9a24a',w:1.2,c:'dash'})}${D.txt(916,FY(1)-6,'σ̄ = 1,00',{c:'tm',a:'end',s:2,n:2,size:10})}
    ${D.curve(path(Array.from({length:60}, (_,i) => [FX(i+1), FY(Math.sqrt(FC(i+1)))])),{s:2,n:2,w:2.6})}
    ${[1,10].map(h => dot(FX(h), FY(Math.sqrt(FC(h))), 2, 3.6, [2])).join('')}
    ${D.txt(FX(1)+6,FY(Math.sqrt(FC(1)))-8,'h=1: '+f(Math.sqrt(FC(1)),2)+'%',{c:'tmb',a:'start',s:2,n:2,size:10.5,hot:[2]})}
    ${D.txt(FX(10)+6,FY(Math.sqrt(FC(10)))+28,'h=10: '+f(Math.sqrt(FC(10)),2),{c:'tm',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(795,222,'σ²(T+h) = σ̄² + 0,98^(h−1)·(σ²(T+1) − σ̄²)',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,240,'σ(T+1) = '+f(SG[T],2)+'% = '+f(ANN(S2[T]),1)+'% a.a. · σ̄ = '+f(ANN(SB2),1)+'%',{c:'tm',s:2,n:2,size:10.5})}
    ${D.txt(795,258,'meia-vida do desvio: '+f(HL,1)+' dias úteis',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,272,'h = 60: σ = '+f(Math.sqrt(FC(60)),2)+'% (ainda acima de σ̄)',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'VOLATILIDADE REALIZADA · DIA 18',s:3,n:3,hot:[3]})}
    ${hline(44,298,IY(0),3)}
    ${I[KS].map((r,i) => cell(IX(i)-9, r >= 0 ? IY(r) : IY(0), 18, 38*Math.abs(r), 'soft', {s:3, n:3, hot:[3]}) + D.txt(IX(i), r >= 0 ? IY(r)-4 : IY(r)+12, f(r,2), {c:'tm', s:3, n:3, size:10})).join('')}
    ${D.txt(IX(0)-14,326,'8 retornos de 1 hora (%)',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    ${[['ε² = (Σrᵢ)²',E2[KS],'soft'],['RV = Σ rᵢ²',RV[KS],'gold'],['σ² GARCH',S2[KS],'soft']].map(([t,v,c],k) => D.txt(104,446+k*18,t,{c:k === 1 ? 'tmb' : 'tm',a:'end',s:3,n:3,size:10.5,hot:k === 1 ? [3] : []}) + cell(112,435+k*18,cmpS*v,12,c,{s:3,n:3,hot:k === 1 ? [3] : []}) + D.txt(112+cmpS*v+5,446+k*18,f(v,2),{c:'tmb',a:'start',s:3,n:3,size:10.5})).join('')}
    ${D.txt(165,514,'RV₁₈ = Σ rᵢ² = '+f(RV[KS],2)+' · ε₁₈² = '+f(E2[KS],2),{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,531,'RV usa todos os retornos do dia, ε² só o fechamento',{c:'t2',s:3,n:3})}
    ${D.txt(165,546,'RV → variação quadrática quando M cresce',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'RV DIÁRIA × σ² GARCH · HAR',s:4,n:4,hot:[4]})}
    ${hline(356,606,445,4)}${D.curve(`M356 ${Y5(SB2).toFixed(1)} L606 ${Y5(SB2).toFixed(1)}`,{s:4,n:4,col:'#c9a24a',w:1.2,c:'dash'})}
    ${RV.map((v,i) => cell(X5(i)-bw5/2, Y5(v), bw5, 445-Y5(v), i === KS ? 'gold' : 'soft', {s:4, n:4, hot:i === KS ? [4] : []})).join('')}
    ${D.curve(path(S2.slice(0,T).map((v,i) => [X5(i), Y5(v)])),{s:4,n:4,w:2.6})}
    ${[1,5,10,15,20].map(d => D.txt(X5(d-1),458,String(d),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,332,'barras: RV · linha: σ²ₜ (GARCH) · tracejado σ̄²',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,484,'corr(RV, σ²) = '+f(CORR,2)+' · RV médio = '+f(RVM,2),{c:'tm',s:4,n:4,size:11})}
    ${D.txt(480,502,'RVₜ₊₁ = β₀ + β_d·RVᵈ + β_w·RVʷ + β_m·RVᵐ',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,520,'RVᵈ '+f(RVD,2)+' · RVʷ '+f(RVW,2)+' · RVᵐ '+f(RVM,2)+' (1, 5, 20 d)',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,538,'regressores observáveis: OLS com erros HAC',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'VaR 99% · CARTEIRA DE R$ 100 MI',s:5,n:5,hot:[5]})}
    ${hline(660,926,445,5)}
    ${D.bars({x:668,y:345,w:240,h:100,vals:V6,max:m6,gap:6,s:5,n:5,labels:['1d σ̄','1d G','10d σ̄','10d √h','10d G'],lsize:10,cols:i => i === 1 || i === 4 ? 'var(--bc)' : '#b7c0cb'})}
    ${V6.map((v,i) => D.txt(X6(i),445-100*v/m6-4,f(v,2)+'%',{c:'tmb',s:5,n:5,size:10})).join('')}
    ${D.txt(795,334,'VaR 99% (% da carteira)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,476,'1 dia: R$ '+f(VPOS*VAR1/100,2)+' mi (GARCH) × '+f(VPOS*VAR1C/100,2)+' (σ̄)',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,494,'σ̄ constante subestima '+pc(1-VAR1C/VAR1,0)+' do VaR de hoje',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(795,512,'10 dias: GARCH '+f(VAR10,2)+'% × √h '+f(VAR10R,2)+'%',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(795,530,'a vol. decai: a raiz do tempo exagera',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Retornos e clusters', d:'$\\varepsilon_t=\\sigma_tz_t$', cap:`Vinte dias de retornos, com um choque de ${f(R[KS],2)}% no dia 18 (${f(Math.abs(ZR[KS]),1)} desvios-padrão). As bandas de ±1,96·σₜ, do GARCH, abrem depois do choque: grandes variações vêm juntas.`,
      ex:'z_{18}=\\tfrac{'+tx(R[KS],2)+'}{'+tx(SG[KS],2)+'}='+tx(ZR[KS],2)},
    {t:'Recursão GARCH', d:'$\\sigma_t^2$ recursiva', cap:`A variância de hoje soma um piso, o choque de ontem e a variância de ontem: σ²₁₉ = ω + α·ε²₁₈ + β·σ²₁₈ = ${f(S2[KS+1],3)}. O choque de ${f(R[KS],2)}% contribui com ${f(AL*E2[KS],3)}; a volatilidade sobe de ${f(SG[KS],2)}% para ${f(SG[KS+1],2)}%.`,
      ex:'\\sigma_{19}^2='+tx(OM,2)+'+'+tx(AL,2)+'\\times'+tx(E2[KS],2)+'+'+tx(BE,2)+'\\times'+tx(S2[KS],2)+'='+tx(S2[KS+1],3)},
    {t:'Previsão a h passos', d:'$(\\alpha+\\beta)^{h-1}$', cap:`A previsão converge para a variância de longo prazo σ̄² = ω/(1−α−β) = 1,00 em ritmo (α+β)^(h−1): a meia-vida é ${f(HL,1)} dias. Hoje a vol. prevista é ${f(SG[T],2)}% (${f(ANN(S2[T]),1)}% a.a.), contra ${f(ANN(SB2),1)}% de longo prazo.`,
      ex:'h_{1/2}=\\tfrac{\\ln(1/2)}{\\ln('+tx(PER,2)+')}='+tx(HL,1)+'\\text{ dias}'},
    {t:'Vol. realizada', d:'$RV=\\sum r_i^2$', cap:`Com retornos intradiários, a variância deixa de ser latente: RV = Σ rᵢ² soma os quadrados dos 8 retornos de 1 hora. No dia 18, RV = ${f(RV[KS],2)}, contra ε² = ${f(E2[KS],2)} do fechamento e σ² = ${f(S2[KS],2)} do GARCH.`,
      ex:'RV_{18}=\\textstyle\\sum_{i=1}^{8}r_i^2='+tx(RV[KS],2)},
    {t:'RV e HAR', d:'$RV_{t+1}$ por HAR', cap:`A RV diária acompanha o σ²ₜ do GARCH (correlação ${f(CORR,2)}), mas é muito mais ruidosa por ter só 8 pontos. O HAR prevê RV por regressão em três médias: a de ontem (${f(RVD,2)}), a de 5 dias (${f(RVW,2)}) e a de 20 dias (${f(RVM,2)}).`,
      ex:'\\overline{RV}_{5}='+tx(RVW,2)+';\\ \\ \\overline{RV}_{20}='+tx(RVM,2)},
    {t:'VaR condicional', d:'$2{,}326\\,\\sigma_{T+1}$', cap:`O VaR 99% de 1 dia da carteira de R$ 100 mi é 2,326·σ₂₁ = ${f(VAR1,2)}%, R$ ${f(VPOS*VAR1/100,2)} mi, contra ${f(VAR1C,2)}% com volatilidade constante. Em 10 dias, o GARCH dá ${f(VAR10,2)}% e a raiz do tempo ${f(VAR10R,2)}%: ela exagera, pois a vol. decai.`,
      ex:'\\mathrm{VaR}_{1d}='+tx(Q99,3)+'\\times'+tx(SG[T],3)+'='+tx(VAR1,2)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'r_t=\\mu+\\varepsilon_t,\\quad \\varepsilon_t=\\sigma_t z_t,\\quad z_t\\sim(0,1)', lbl:'retorno = média + choque escalado pela volatilidade'},
    {n:1, tex:'\\sigma_t^2=\\omega+\\alpha\\,\\varepsilon_{t-1}^2+\\beta\\,\\sigma_{t-1}^2', lbl:'GARCH(1,1): piso, choque de ontem, memória'},
    {n:1, tex:'\\bar\\sigma^2=\\frac{\\omega}{1-\\alpha-\\beta},\\qquad \\alpha+\\beta<1', lbl:'variância de longo prazo e estacionariedade'},
    {n:2, tex:'\\mathbb E_t\\big[\\sigma^2_{t+h}\\big]-\\bar\\sigma^2=(\\alpha+\\beta)^{h-1}\\,d_t', lbl:'previsão multi-passo; d = σ²(t+1) − σ̄²'},
    {n:2, tex:'h_{1/2}=\\frac{\\ln(1/2)}{\\ln(\\alpha+\\beta)}', lbl:'meia-vida de um choque'},
    {n:3, tex:'RV_t=\\sum_{i=1}^{M}r_{t,i}^2\\ \\to\\ \\int_{t-1}^{t}\\sigma_s^2\\,ds', lbl:'variância realizada: soma de quadrados intradiários'},
    {n:4, tex:'RV_{t+1}=\\beta_0+\\beta_dRV^{d}+\\beta_wRV^{w}+\\beta_mRV^{m}', lbl:'HAR (Corsi): médias de 1, 5 e 22 dias'},
    {n:5, tex:'\\mathrm{VaR}_{99\\%}=2{,}326\\,\\sigma_{T+1}', lbl:'VaR paramétrico normal condicional'},
    {n:5, tex:'\\sigma^2_{T+1:T+H}=\\sum_{h=1}^{H}\\mathbb E_T\\big[\\sigma^2_{T+h}\\big]', lbl:'variância agregada em H dias (sem raiz do tempo)'}
  ],
  charts:[
    {name:'Volatilidade condicional', prov:'sim', note:'Retornos simulados com a recursão GARCH(1,1) do diagrama (ω = 0,02, α = 0,08, β = 0,90). Dias 1 a 21: σₜ filtrada; depois, previsão a h passos, que decai para 15,9% a.a. com meia-vida de 34 dias.',
      fn: api => { const pts = S2.map((v,i) => [i+1, ANN(v)]).concat(Array.from({length:59}, (_,i) => [22+i, ANN(FC(i+2))]));
        return DL.C.lines({xmin:1, xmax:80, ymin:10, ymax:40, xl:'dia (1 a 21 filtrado, depois previsto)', yl:'vol. anualizada (%)', xt:[1,20,40,60,80], yt:[10,20,30,40], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,1)+'%', endLabels:false,
          series:[{name:'σₜ do GARCH', pts, col:DL.SER[0], w:2.6},{name:'longo prazo (15,9%)', pts:[[1,ANN(SB2)],[80,ANN(SB2)]], col:'#c9a24a', dash:[5,4], w:1.6}], marks:[{x:KS+1, label:'choque'}], dur:2400})(api); }},
    {name:'RV × variância GARCH', prov:'sim', note:'Variância realizada (soma de 8 retornos de 1 hora, simulados) e variância condicional do GARCH, dia a dia. A RV é ruidosa com só 8 pontos; o ponto do dia 18 mostra o choque.',
      fn: api => { const ds = Array.from({length:T}, (_,i) => i+1);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:4.5, xl:'dia', yl:'variância (%²)', xt:[1,5,10,15,20], yt:[0,1,2,3,4], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2), endLabels:false,
          series:[{name:'RV (intradiária)', pts:ds.map((d,i) => [d, RV[i]]), col:DL.SER[1], w:2.2},{name:'σ² GARCH', pts:ds.map((d,i) => [d, S2[i]]), col:DL.SER[0], w:2.6}], dur:2400})(api); }}
  ],
  cards:{
    oque:'O GARCH(1,1) modela a variância condicional como função do choque e da variância de ontem; a volatilidade realizada a mede diretamente com retornos intradiários.',
    intuicao:'Volatilidade vem em ondas: um choque grande eleva a variância de amanhã, que decai devagar para o nível de longo prazo. O VaR de hoje precisa da volatilidade de hoje, não da média.',
    quando:'VaR e ES condicionais, previsão de volatilidade em vários horizontes, precificação de opções e dimensionamento de posições.',
    limite:'Trata choques de sinais opostos de forma simétrica (GJR e EGARCH corrigem) e supõe estacionariedade; persistência perto de 1 pode refletir quebras estruturais.',
    custo:'Estimação por QMLE é O(T) por avaliação de verossimilhança; em Spark, um ajuste por ativo via applyInPandas.'
  },
  refs:[
    {k:'paper', t:'Bollerslev, T. (1986). Generalized autoregressive conditional heteroskedasticity. Journal of Econometrics, 31(3), 307–327.', u:'https://doi.org/10.1016/0304-4076(86)90063-1'},
    {k:'paper', t:'Engle, R. F. (1982). Autoregressive Conditional Heteroscedasticity with Estimates of the Variance of United Kingdom Inflation. Econometrica, 50(4), 987–1007.', u:'https://doi.org/10.2307/1912773'},
    {k:'paper', t:'Andersen, T. G.; Bollerslev, T.; Diebold, F. X.; Labys, P. (2003). Modeling and Forecasting Realized Volatility. Econometrica, 71(2), 579–625.', u:'https://doi.org/10.1111/1468-0262.00418'},
    {k:'paper', t:'Corsi, F. (2009). A Simple Approximate Long-Memory Model of Realized Volatility. Journal of Financial Econometrics, 7(2), 174–196.', u:'https://doi.org/10.1093/jjfinec/nbp001'}
  ],
  books:[]
});
})();
