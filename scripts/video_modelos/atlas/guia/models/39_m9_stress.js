/* Testes de Estresse (guia, cap. 39) — modelo satélite ARDL, cenário macro, projeção de PD e CET1, estresse reverso.
   Histórico SIMULADO (gerador congruencial fixo, semente 68): 40 trimestres de desemprego u (AR(1), média 8%) e Selic r (AR(1), média 10%, correlação 0,45),
   logit da taxa de default y_t = −0,875 + 0,75·y_{t−1} + 0,10·(u − 8) + 0,03·(r − 10) + ε (σ = 0,08); os coeficientes são ESTIMADOS por MQO nos dados simulados.
   Banco fictício: carteira de R$ 200 bi, LGD 55%, RWA R$ 150 bi, CET1 inicial R$ 18 bi (12,0%), PPNR de R$ 1,05 bi por trimestre, imposto 25%, sem dividendos
   no estresse; requisito de CET1 7,0%. Cenário adverso: Δu = +2,0 pp, ΔSelic = +1,5 pp (rampa de 4 trimestres, decaimento 0,85 ao trimestre).
   Conferido em Python (MQO por numpy, mesmo pipeline, busca angular independente): ver CHK no bloco CORE. */
(function(){
/*CORE*/
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return (s+.5)/4294967296; }; };
const rnd = lcg(68), gz = () => Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const lg = x => 1/(1+Math.exp(-x)), logit = p => Math.log(p/(1-p));
const NH = 40, HIST = []; { let u = 8, r = 10, y = -3.5;
  for (let t=0;t<NH;t++){ const z1 = gz(), z2 = .4*z1+Math.sqrt(1-.16)*gz(), e = gz(); u = 8+.9*(u-8)+.45*z1; r = 10+.92*(r-10)+.5*z2;
    const yn = -.875+.75*y+.10*(u-8)+.03*(r-10)+.08*e; HIST.push({u, r, y:yn, yl:y}); y = yn; } }
/* MQO: y = a + φ·y(−1) + β1(u−8) + β2(r−10) */
const solve = (A, b) => { const n = b.length, M = A.map((row,i) => row.concat([b[i]]));
  for (let i=0;i<n;i++){ let p = i; for (let k=i+1;k<n;k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
    for (let k=i+1;k<n;k++){ const f = M[k][i]/M[i][i]; for (let j=i;j<=n;j++) M[k][j] -= f*M[i][j]; } }
  const x = new Array(n).fill(0); for (let i=n-1;i>=0;i--){ let s = M[i][n]; for (let j=i+1;j<n;j++) s -= M[i][j]*x[j]; x[i] = s/M[i][i]; } return x; };
const XR = HIST.map(h => [1, h.yl, h.u-8, h.r-10]), YR = HIST.map(h => h.y);
const XtX = [0,1,2,3].map(i => [0,1,2,3].map(j => XR.reduce((s,x) => s+x[i]*x[j], 0))), Xty = [0,1,2,3].map(i => XR.reduce((s,x,k) => s+x[i]*YR[k], 0));
const BH = solve(XtX, Xty), AH = BH[0], PH = BH[1], B1H = BH[2], B2H = BH[3];
const FIT = XR.map(x => BH[0]*x[0]+BH[1]*x[1]+BH[2]*x[2]+BH[3]*x[3]);
const ymean = YR.reduce((s,v) => s+v, 0)/NH, R2 = 1-YR.reduce((s,v,k) => s+(v-FIT[k])**2, 0)/YR.reduce((s,v) => s+(v-ymean)**2, 0);
const MLR = B1H/(1-PH), HALF = Math.log(.5)/Math.log(PH);
const UT = HIST[NH-1].u, RT = HIST[NH-1].r, YT = HIST[NH-1].y;
/* pipeline de estresse */
const EAD = 200, LGD = .55, PPNR = 1.05, RWA = 150, C0 = 18, REQ = .07, HOR = 12;
const shape = q => q <= 4 ? q/4 : Math.pow(.85, q-4);
const run = (du, dr) => { let y = YT, c = C0; const DR = [], K = [], U = [], PV = []; U.push(UT);
  for (let q=1;q<=HOR;q++){ const uu = UT+du*shape(q), rr = RT+dr*shape(q); y = AH+PH*y+B1H*(uu-8)+B2H*(rr-10); const d = lg(y), prov = d/4*LGD*EAD, pre = PPNR-prov; c += pre-.25*Math.max(pre,0); DR.push(d); K.push(c/RWA); U.push(uu); PV.push(prov); }
  return {DR, K, U, PV}; };
const ADV = [2, 1.5], B0 = run(0,0), AD = run(ADV[0], ADV[1]);
const K12 = (du, dr) => run(du, dr).K[HOR-1], K120 = K12(0,0), LOSS = (du, dr) => (K120-K12(du,dr))*RWA, KTH = (K120-REQ)*RWA;
/* estresse reverso: Σ dos choques, gradiente por diferença central, solução linear e solução exata (busca angular) */
const SU = 1.5, SR = 1.0, RH = .45, SIG = [[SU*SU, RH*SU*SR], [RH*SU*SR, SR*SR]];
const maha = x => { const det = SIG[0][0]*SIG[1][1]-SIG[0][1]**2; return Math.sqrt((SIG[1][1]*x[0]*x[0]-2*SIG[0][1]*x[0]*x[1]+SIG[0][0]*x[1]*x[1])/det); };
const h_ = .01, BU = (LOSS(h_,0)-LOSS(-h_,0))/(2*h_), BR = (LOSS(0,h_)-LOSS(0,-h_))/(2*h_);
const SB = [SIG[0][0]*BU+SIG[0][1]*BR, SIG[1][0]*BU+SIG[1][1]*BR], BSB = BU*SB[0]+BR*SB[1];
const XLIN = [SB[0]*KTH/BSB, SB[1]*KTH/BSB], DLIN = KTH/Math.sqrt(BSB);
const LEVEL = []; let XNL = null, DNL = 1e9;
for (let a=0;a<720;a++){ const th = a*Math.PI/360, dx = Math.cos(th), dy = Math.sin(th); let lo = 0, hi = 12;
  if (LOSS(hi*dx, hi*dy) < KTH) continue; for (let i=0;i<60;i++){ const m = (lo+hi)/2; if (LOSS(m*dx, m*dy) < KTH) lo = m; else hi = m; }
  const x = [lo*dx, lo*dy], d = maha(x); LEVEL.push(x); if (d < DNL){ DNL = d; XNL = x; } }
const XS = run(XNL[0], XNL[1]);
const CHK = {AH, PH, B1H, B2H, R2, MLR, HALF, UT, RT, DR_T:lg(YT), mDR:HIST.reduce((s,h) => s+lg(h.y), 0)/NH, base12:B0.K[HOR-1], advmin:Math.min(...AD.K), advDRmax:Math.max(...AD.DR), K120, BU, BR, KTH, XLIN, DLIN, XNL, DNL, dAdv:maha(ADV), LNL:LOSS(XNL[0], XNL[1]), Llin:LOSS(XLIN[0], XLIN[1]), kxs:Math.min(...XS.K), Lposs:LOSS(ADV[0], ADV[1])};
/*ENDCORE*/
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const f1 = v => Math.round(v*10)/10;
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
const ADVMIN = Math.min(...AD.K), ADVQ = AD.K.indexOf(ADVMIN)+1, DRPK = Math.max(...AD.DR), DRQ = AD.DR.indexOf(DRPK)+1;
const DRB = B0.DR[HOR-1];

DL.model({
  id:'stress', name:'Testes de Estresse', full:'Satélite macro, cenário, CET1 e estresse reverso',
  authors:'Basel Committee on Banking Supervision', venue:'Stress testing principles',
  fam:'m9', tipo:'sup', apps:['tab'],
  summary:'O teste de estresse leva a macroeconomia ao capital. Um satélite ARDL liga desemprego e Selic ao default; no cenário adverso o CET1 cai a 8,6%, e o estresse reverso acha o choque mais plausível que cruza 7%.',
  diaTitle:'satélite ARDL, multiplicadores, cenário macro, PD estressada, CET1 e estresse reverso',
  vb:'0 0 960 570',
  legend:['box','edge'],
  diagram: D => {
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:'#7d8b9b', w:1.3});
    /* P1: taxa de default observada e ajustada */
    const P1X = i => 46+i/(NH-1)*250, P1Y = d => 214-d/.05*140;
    const obs = HIST.map((h,i) => [P1X(i), P1Y(lg(h.y))]), fit = FIT.map((v,i) => [P1X(i), P1Y(lg(v))]);
    /* P2: multiplicadores */
    const mult = Array.from({length:9}, (_,h) => B1H*Math.pow(PH,h)), cum = mult.map((_,h) => mult.slice(0,h+1).reduce((s,v) => s+v, 0));
    const MXs = h => 392+h*24, MYs = v => 212-v/.42*140;
    /* P3: desemprego nos dois cenários */
    const TXq = q => 372+q/HOR*232, UY = u => 212-(u-UT+1)/(ADV[0]+2.2)*140;
    /* P4: taxa de default projetada */
    const DYp = d => 462-d/.075*118;
    /* P5: CET1 */
    const KY = k => 462-(k-.06)/.08*118;
    /* P6: estresse reverso */
    const X0 = -1.5, X1 = 5, Y0 = -1, Y1 = 3.4, RX = x => 56+(x-X0)/(X1-X0)*232, RY = y => 480-(y-Y0)/(Y1-Y0)*136;
    const inB = p => p[0] >= X0 && p[0] <= X1 && p[1] >= Y0 && p[1] <= Y1;
    const runsOf = pts => { const out = []; let cur = []; pts.forEach(p => { if (inB(p)) cur.push(p); else if (cur.length){ out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out.map(r => path(r.map(q => [RX(q[0]), RY(q[1])]))).join(' '); };
    const ell = d => { const pts = []; for (let a=0;a<=60;a++){ const t = a*2*Math.PI/60, z = [d*Math.cos(t), d*Math.sin(t)]; pts.push([SU*z[0], RH*SR*z[0]+SR*Math.sqrt(1-RH*RH)*z[1]]); } return runsOf(pts); };
    const lvl = runsOf(LEVEL);
    const linPts = runsOf(Array.from({length:121}, (_,i) => { const t = -6+i*.1; return [XLIN[0]+t*BR, XLIN[1]-t*BU]; }));
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'SATÉLITE · logit DA TAXA DE DEFAULT',s:0,n:0,hot:[0]})}
    ${hline(46,296,214,0)}${vline(46,66,214,0)}
    ${D.curve(path(fit),{s:0,n:0,w:2.4})}
    <g ${D.dat({s:0,n:0})}>${obs.map(p => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="2.4" fill="var(--bc)" fill-opacity=".55"/>`).join('')}</g>
    ${[0,.02,.04].map(d => D.txt(40,f1(P1Y(d))+4,pc(d,0),{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[0,10,20,30,39].map(i => D.txt(f1(P1X(i)),228,String(i+1),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(171,50,'40 trimestres · pontos: observado · linha: MQO',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,246,'φ̂ = '+f(PH,2)+' · β̂u = '+f(B1H,3)+' · β̂r = '+f(B2H,3),{c:'tmb',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,263,'R² = '+f(R2,3)+' · σ(ε) simulado = 0,08',{c:'t2',s:0,n:0,size:11})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'MULTIPLICADORES DINÂMICOS',s:1,n:1,hot:[1]})}
    ${hline(372,604,212,1)}${vline(372,66,212,1)}
    ${mult.map((m,h) => `<rect class="gr" x="${f1(MXs(h)-8)}" y="${f1(MYs(m))}" width="16" height="${f1(212-MYs(m))}" rx="1.5" fill="var(--bc)" fill-opacity=".8" ${D.dat({s:1,n:1})}/>`).join('')}
    ${D.curve(path(cum.map((c,h) => [MXs(h), MYs(c)])),{s:1,n:1,w:2.2,col:'#7d8b9b'})}
    ${D.curve(`M372 ${f1(MYs(MLR))} L604 ${f1(MYs(MLR))}`,{c:'dash',s:1,n:1,w:1.3})}
    ${[0,2,4,6,8].map(h => D.txt(MXs(h),228,String(h),{c:'tm',s:1,n:1,size:10})).join('')}
    ${[0,.2,.4].map(v => D.txt(366,f1(MYs(v))+4,f(v,1),{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${D.txt(560,MYs(MLR)-5,'longo prazo '+f(MLR,2),{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,50,'efeito em y de +1 pp de desemprego, por trimestre h',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,246,'βφʰ · impacto '+f(B1H,3)+' · meia-vida '+f(HALF,1),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,263,'longo prazo β/(1 − φ) → PD × '+f(Math.exp(MLR),2)+' por pp',{c:'t2',s:1,n:1,size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CENÁRIO MACRO · DESEMPREGO',s:2,n:2,hot:[2]})}
    ${hline(692,926,212,2)}${vline(692,66,212,2)}
    ${D.curve(`M692 ${f1(UY(UT))} L926 ${f1(UY(UT))}`,{s:2,n:2,w:2.2,col:'#7d8b9b'})}
    ${D.curve(path(AD.U.map((u,q) => [692+q/HOR*234, UY(u)])),{s:2,n:2,w:2.6})}
    ${[0,4,8,12].map(q => D.txt(692+q/HOR*234,228,String(q),{c:'tm',s:2,n:2,size:10})).join('')}
    ${[UT, UT+ADV[0]].map(u => D.txt(686,f1(UY(u))+4,f(u,1),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${D.txt(795,50,'trimestres à frente · desemprego (%)',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,246,'adverso: +'+f(ADV[0],1)+' pp u e +'+f(ADV[1],1)+' pp Selic',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,263,'pico no 4º trimestre, depois ×0,85 ao trimestre',{c:'t2',s:2,n:2,size:10.5})}

    ${E([[795,276],[795,300]],{s:3,n:3})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'PD ESTRESSADA · TAXA DE DEFAULT',s:3,n:3,hot:[3]})}
    ${hline(692,926,462,3)}${vline(692,340,462,3)}
    ${D.curve(path(B0.DR.map((d,q) => [692+(q+1)/HOR*234, DYp(d)])),{s:3,n:3,w:2.2,col:'#7d8b9b'})}
    ${D.curve(path(AD.DR.map((d,q) => [692+(q+1)/HOR*234, DYp(d)])),{s:3,n:3,w:2.6})}
    <g class="bx" ${D.dat({s:3,n:3})}><circle cx="${f1(692+DRQ/HOR*234)}" cy="${f1(DYp(DRPK))}" r="4.4"/></g>
    ${D.txt(f1(692+DRQ/HOR*234)+8,f1(DYp(DRPK))-6,pc(DRPK,1),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${[0,.025,.05,.075].map(d => D.txt(686,f1(DYp(d))+4,pc(d,d%.05<1e-9?0:1),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[0,4,8,12].map(q => D.txt(692+q/HOR*234,477,String(q),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(795,494,'taxa de default anualizada · trimestres à frente',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(795,512,'base '+pc(B0.DR[0],1)+' → '+pc(DRB,1)+' · adverso pico '+pc(DRPK,1),{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(795,530,'provisão = DR/4 × LGD 55% × R$ 200 bi',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(795,546,'pico: R$ '+f(Math.max(...AD.PV),2)+' bi por trimestre',{c:'t2',s:3,n:3,size:10.5})}

    ${E([[650,425],[625,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CAPITAL · CET1 / RWA',s:4,n:4,hot:[4]})}
    ${hline(372,604,462,4)}${vline(372,340,462,4)}
    ${D.curve(`M372 ${f1(KY(REQ))} L604 ${f1(KY(REQ))}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.curve(path([[372,KY(C0/RWA)]].concat(B0.K.map((k,q) => [372+(q+1)/HOR*232, KY(k)]))),{s:4,n:4,w:2.2,col:'#7d8b9b'})}
    ${D.curve(path([[372,KY(C0/RWA)]].concat(AD.K.map((k,q) => [372+(q+1)/HOR*232, KY(k)]))),{s:4,n:4,w:2.6})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${f1(372+ADVQ/HOR*232)}" cy="${f1(KY(ADVMIN))}" r="4.4"/></g>
    ${[.06,.08,.10,.12,.14].map(k => D.txt(366,f1(KY(k))+4,pc(k,0),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,4,8,12].map(q => D.txt(372+q/HOR*232,477,String(q),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,KY(REQ)-6,'requisito '+pc(REQ,1),{c:'tm',a:'start',s:4,n:4,size:10.5}).replace('x="480"','x="378"')}
    ${D.txt(480,494,'trimestres · CET1 = CET1₋₁ + PPNR − Prov − imposto',{c:'t2',s:4,n:4,size:10})}
    ${D.txt(480,512,'adverso: mínimo '+pc(ADVMIN,1)+' (base '+pc(B0.K[HOR-1],1)+')',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,530,'perda de capital '+f(LOSS(ADV[0],ADV[1]),1)+' bi vs base',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,546,'folga sobre 7%: R$ '+f((ADVMIN-REQ)*RWA,1)+' bi',{c:'t2',s:4,n:4,size:10.5})}

    ${E([[335,425],[310,425]],{s:5,n:5})}
    ${D.plate({x:20,y:300,w:290,h:250,label:'ESTRESSE REVERSO · Δu × ΔSELIC',s:5,n:5,hot:[5]})}
    ${hline(56,288,RY(0),5)}${vline(RX(0),344,480,5)}
    ${[1,2,3].map(d => D.curve(ell(d),{c:'dash',s:5,n:5,w:1.1,col:'#9aa7b5'})).join('')}
    ${D.curve(lvl,{s:5,n:5,w:2.6})}
    ${D.curve(linPts,{c:'dash',s:5,n:5,w:1.4,col:'#7d8b9b'})}
    <g class="bx soft" ${D.dat({s:5,n:5,hot:[]})}><circle cx="${f1(RX(0))}" cy="${f1(RY(0))}" r="3.4"/><circle cx="${f1(RX(ADV[0]))}" cy="${f1(RY(ADV[1]))}" r="3.4"/></g>
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${f1(RX(XNL[0]))}" cy="${f1(RY(XNL[1]))}" r="4.6"/></g>
    ${D.txt(f1(RX(ADV[0]))-6,f1(RY(ADV[1]))+14,'adverso',{c:'tm',a:'end',s:5,n:5,size:10})}
    ${D.txt(f1(RX(XNL[0]))+8,f1(RY(XNL[1]))-6,'x*',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:12})}
    ${D.txt(f1(RX(1))+2,f1(RY(0))+14,'1σ',{c:'tm',a:'start',s:5,n:5,size:10})}${D.txt(f1(RX(3))+2,f1(RY(0))+14,'2σ',{c:'tm',a:'start',s:5,n:5,size:10})}
    ${D.txt(172,496,'Δ desemprego (pp) · eixo vertical: ΔSelic (pp)',{c:'t2',s:5,n:5,size:10})}
    ${D.txt(165,514,'x* = ('+f(XNL[0],2)+'; '+f(XNL[1],2)+') · d* = '+f(DNL,2)+'σ',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(165,531,'linear: d = '+f(DLIN,2)+'σ · adverso: '+f(maha(ADV),2)+'σ',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(165,546,'curva cheia: perda = folga de R$ '+f(KTH,1)+' bi',{c:'t2',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Modelo satélite', d:'$\\text{logit}(DR_t)=\\alpha+\\phi\\,y_{t-1}+\\beta^\\top x_t$', cap:`Em 40 trimestres simulados, o MQO liga o logit da taxa de default ao desemprego e à Selic, com φ̂ = <b>${f(PH,2)}</b> e R² = ${f(R2,2)}. O efeito de +1 pp de desemprego no trimestre é ${f(B1H,3)}.`,
      ex:'\\hat\\phi='+tx(PH,2)+',\\ \\hat\\beta_u='+tx(B1H,3)+',\\ \\hat\\beta_r='+tx(B2H,3)+';\\ R^2='+tx(R2,2)},
    {t:'Multiplicadores', d:'$m_h=\\beta\\,\\phi^{\\,h}$', cap:`+1 pp de desemprego move o logit em ${f(B1H,3)}, decai com meia-vida de <b>${f(HALF,1)} trimestres</b> e multiplica a PD por ${f(Math.exp(MLR),2)} no longo prazo. É o multiplicador βφʰ, com soma β/(1 − φ).`,
      ex:'m_\\infty=\\tfrac{'+tx(B1H,3)+'}{1-'+tx(PH,2)+'}='+tx(MLR,2)+';\\ e^{m_\\infty}='+tx(Math.exp(MLR),2)},
    {t:'Cenário macro', d:'$x^{(s)}_t$', cap:`O adverso soma <b>+${f(ADV[0],1)} pp</b> ao desemprego e +${f(ADV[1],1)} pp à Selic em 4 trimestres e recua 15% ao trimestre. A base fica no nível atual (${f(UT,1)}% e ${f(RT,1)}%).`,
      ex:'u:\\ '+tx(UT,1)+'\\%\\to'+tx(UT+ADV[0],1)+'\\%;\\ \\ r:\\ '+tx(RT,1)+'\\%\\to'+tx(RT+ADV[1],1)+'\\%'},
    {t:'PD estressada', d:'$\\widehat{DR}^{(s)}_t=\\Lambda(\\hat y^{(s)}_t)$', cap:`A taxa de default anualizada vai de ${pc(DRB,1)} na base a um pico de <b>${pc(DRPK,1)}</b> no ${DRQ}º trimestre, com provisão de até R$ ${f(Math.max(...AD.PV),2)} bi por trimestre.`,
      ex:'\\hat y\\Rightarrow DR='+px(DRB,1)+'\\to'+px(DRPK,1)+';\\ Prov=\\tfrac{DR}{4}\\cdot LGD\\cdot EAD'},
    {t:'Capital CET1', d:'$\\kappa_t=\\text{CET1}_t/\\text{RWA}_t$', cap:`No adverso o CET1 cai de 12,0% a um mínimo de <b>${pc(ADVMIN,1)}</b> (base: ${pc(B0.K[HOR-1],1)}), ainda R$ ${f((ADVMIN-REQ)*RWA,1)} bi acima do requisito de 7%. Resultado menos provisão e imposto alimentam o capital.`,
      ex:'\\kappa_{12}='+px(ADVMIN,1)+'\\ \\text{vs}\\ \\kappa^{req}=7{,}0\\%'},
    {t:'Estresse reverso', d:'$x^\\star=\\mu+\\tfrac{k-a-b^\\top\\mu}{b^\\top\\Sigma b}\\Sigma b$', cap:`O choque mais plausível que leva o CET1 a 7% é <b>Δu = ${f(XNL[0],2)} pp e ΔSelic = ${f(XNL[1],2)} pp</b>, a ${f(DNL,2)}σ do cenário base. O adverso está a ${f(maha(ADV),2)}σ; a linearização dá ${f(DLIN,2)}σ.`,
      ex:'d^\\star=\\tfrac{k}{\\sqrt{b^\\top\\Sigma b}}='+tx(DLIN,2)+'\\ (\\text{linear});\\ \\ '+tx(DNL,2)+'\\ (\\text{exato})', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\text{logit}(DR_t)=\\alpha+\\phi\\,\\text{logit}(DR_{t-1})+\\beta^\\top x_t+\\varepsilon_t', lbl:'modelo satélite ARDL'},
    {n:1, tex:'\\frac{\\partial y_{t+h}}{\\partial x_t}=\\phi^{h}\\beta,\\qquad m_\\infty=\\frac{\\beta}{1-\\phi}', lbl:'multiplicadores dinâmicos'},
    {n:2, tex:'x^{(s)}_t=x_0+\\delta\\cdot w_t,\\qquad w_t=\\min(t/4,1)\\,0{,}85^{\\max(t-4,0)}', lbl:'trajetória do cenário adverso'},
    {n:3, tex:'\\widehat{DR}_t=\\Lambda(\\hat y_t),\\qquad \\text{Prov}_t=\\tfrac{\\widehat{DR}_t}{4}\\,LGD\\cdot EAD', lbl:'PD estressada e provisão'},
    {n:4, tex:'\\text{CET1}_t=\\text{CET1}_{t-1}+\\text{PPNR}_t-\\text{Prov}_t-\\text{Imp}_t', lbl:'projeção do capital'},
    {n:5, tex:'x^\\star=\\mu+\\frac{k-a-b^\\top\\mu}{b^\\top\\Sigma b}\\,\\Sigma b,\\quad d^\\star=\\frac{k-a-b^\\top\\mu}{\\sqrt{b^\\top\\Sigma b}}', lbl:'cenário de ruptura mais plausível'}
  ],
  charts:[
    {name:'CET1 por cenário', prov:'sim', note:`Banco fictício (R$ 200 bi de carteira, RWA R$ 150 bi) sobre histórico simulado, satélite estimado por MQO. O adverso termina em ${pc(AD.K[HOR-1],1)}; o choque do estresse reverso leva o índice a ${pc(XS.K[HOR-1],1)}, o requisito.`,
      fn: api => { const pts = k => [[0, C0/RWA]].concat(k.map((v,q) => [q+1, v]));
        return DL.C.lines({xmin:0, xmax:HOR, ymin:.06, ymax:.14, xt:[0,2,4,6,8,10,12], yt:[.06,.08,.10,.12,.14], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,2)+'%', xl:'trimestres à frente', yl:'CET1 / RWA', endLabels:false,
          series:[{name:'base', pts:pts(B0.K), col:DL.SER[5], w:2.2},{name:'adverso (+2,0 pp; +1,5 pp)', pts:pts(AD.K), col:DL.SER[0], w:2.6},{name:'estresse reverso x*', pts:pts(XS.K), col:DL.SER[3], w:2.4, dash:[6,4]}], dur:2400})(api); }},
    {name:'Taxa de default projetada', prov:'sim', note:`Taxa de default anualizada sob a base, o adverso e o choque reverso, a partir do satélite estimado (φ̂ = ${f(PH,2)}). O adverso tem pico de ${pc(DRPK,1)}; o reverso, de ${pc(Math.max(...XS.DR),1)}.`,
      fn: api => { const pts = d => d.map((v,q) => [q+1, v]);
        return DL.C.lines({xmin:1, xmax:HOR, ymin:0, ymax:.09, xt:[1,3,5,7,9,11], yt:[0,.03,.06,.09], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,2)+'%', xl:'trimestres à frente', yl:'taxa de default anualizada', endLabels:false,
          series:[{name:'base', pts:pts(B0.DR), col:DL.SER[5], w:2.2},{name:'adverso', pts:pts(AD.DR), col:DL.SER[0], w:2.6},{name:'estresse reverso x*', pts:pts(XS.DR), col:DL.SER[3], w:2.4, dash:[6,4]}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Teste de estresse: leva a macroeconomia ao capital com modelos satélite, cenários coerentes, projeção de resultado e CET1, e o estresse reverso que procura o choque mais plausível que rompe o requisito.',
    intuicao:'O satélite traduz desemprego e juros em default; o cenário o empurra; o capital mostra a folga. O estresse reverso pergunta qual choque, e quão provável, esgota essa folga.',
    quando:'ICAAP, testes supervisórios (BCB, EBA, Fed), planejamento de capital e dividendos, limites de risco e provisões prospectivas do IFRS 9 por cenário.',
    limite:'O satélite é estimado em períodos calmos e aplicado a choques extremos (crítica de Lucas); a perda é convexa, então a solução linear do reverso subestima o choque necessário.',
    custo:'Baixo no satélite (MQO), alto na escala: ECL por contrato e cenário. O reverso exige uma busca no conjunto de choques, simples em 2 fatores.'
  },
  refs:[
    {k:'paper', t:'Basel Committee on Banking Supervision (2018). Stress testing principles. Bank for International Settlements.', u:'https://www.bis.org/bcbs/publ/d450.htm'},
    {k:'paper', t:'Pesaran, M. H.; Schuermann, T.; Treutler, B.-J.; Weiner, S. M. (2006). Macroeconomic Dynamics and Credit Risk: A Global Perspective. Journal of Money, Credit and Banking, 38(5), 1211–1261.', u:'https://doi.org/10.1353/mcb.2006.0074'},
    {k:'paper', t:'Borio, C.; Drehmann, M.; Tsatsaronis, K. (2014). Stress-testing macro stress testing: Does it live up to expectations? Journal of Financial Stability, 12, 3–15.', u:'https://doi.org/10.1016/j.jfs.2013.06.001'},
    {k:'paper', t:'Breuer, T.; Csiszár, I. (2013). Systematic stress tests with entropic plausibility constraints. Journal of Banking & Finance, 37(5), 1552–1559.', u:'https://doi.org/10.1016/j.jbankfin.2012.04.013'},
    {k:'paper', t:'Lucas, R. E. (1976). Econometric Policy Evaluation: A Critique. Carnegie-Rochester Conference Series on Public Policy, 1, 19–46.', u:'https://doi.org/10.1016/S0167-2231(76)80003-6'}
  ],
  books:[]
});
})();
