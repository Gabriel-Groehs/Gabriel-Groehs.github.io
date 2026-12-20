/* Cálculo Estocástico (guia, cap. 36) — Itô, Girsanov e o modelo estrutural de Merton/KMV.
   Caso do capítulo (milhões): ação E = 4.200, σE = 45% a.a., dívida de curto prazo 3.000 e de longo 2.400, ponto de default D = 3.000 + ½·2.400 = 4.200,
   r = 11%, μ = 14%, T = 1 ano. Trajetória browniana de 4.096 passos e 12 trajetórias de ação SIMULADAS (gerador congruencial fixo, semente 7).
   Conferido em Python (Newton com Jacobiano numérico, independente): V = 7.962,2, σV = 23,75%, d1 = 3,275, d2 = 3,038, DD = 3,164,
   PD física = 0,0778%, PD neutra = 0,1192%, ρ de Basileia = 0,2354, K = 1,2465% (LGD 45%). */
(function(){
/*CORE*/
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return (s+.5)/4294967296; }; };
const rnd = lcg(7), gz = () => Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const erfc = x => { const z = Math.abs(x), t = 1/(1+.5*z);
  const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x>=0 ? r : 2-r; };
const Phi = z => .5*erfc(-z/Math.SQRT2), phi = z => Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
const Phinv = p => { let lo = -9, hi = 9; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
/* ---- movimento browniano: 4.096 passos em [0,1] ---- */
const NB = 4096, WP = [0]; for (let i=0;i<NB;i++) WP.push(WP[i]+Math.sqrt(1/NB)*gz());
const qv = n => { const st = NB/n; let a = 0, b = 0; for (let i=0;i<n;i++){ const d = WP[(i+1)*st]-WP[i*st]; a += d*d; b += Math.abs(d); } return {n, qv:a, tv:b}; };
const QVT = [16,256,4096].map(qv);
let ITO = 0; for (let i=0;i<NB;i++) ITO += WP[i]*(WP[i+1]-WP[i]);
const WT = WP[NB], ITO_F = .5*WT*WT-.5, CLASS_F = .5*WT*WT;
/* ---- ação como MBG: 12 trajetórias, 252 passos ---- */
const S0 = 100, MU = .14, R = .11, SE = .45, NS = 12, NT = 252;
const PATHS = []; for (let k=0;k<NS;k++){ const p = [S0]; for (let i=0;i<NT;i++) p.push(p[i]*Math.exp((MU-.5*SE*SE)/NT+SE*Math.sqrt(1/NT)*gz())); PATHS.push(p); }
const MEANT = S0*Math.exp(MU), MEDT = S0*Math.exp(MU-.5*SE*SE);
/* ---- Merton ---- */
const E0 = 4200, DEBT = 3000+.5*2400, T1 = 1;
const dd12 = (V, s, T, m) => { const d1 = (Math.log(V/DEBT)+(m+.5*s*s)*T)/(s*Math.sqrt(T)); return [d1, d1-s*Math.sqrt(T)]; };
const callV = (V, s, T=T1) => { const [d1, d2] = dd12(V, s, T, R); return V*Phi(d1)-DEBT*Math.exp(-R*T)*Phi(d2); };
const solveV = s => { let lo = DEBT*.3, hi = 1e5; for (let i=0;i<200;i++){ const m = (lo+hi)/2; if (callV(m, s) < E0) lo = m; else hi = m; } return (lo+hi)/2; };
const solveSig = V => { let lo = .01, hi = 1.5; for (let i=0;i<200;i++){ const m = (lo+hi)/2; if (m*Phi(dd12(V, m, T1, R)[0])*V < SE*E0) lo = m; else hi = m; } return (lo+hi)/2; };
const ITER = []; { let s = SE*E0/(E0+DEBT), V;
  for (let k=0;k<6;k++){ V = solveV(s); ITER.push({k, s, V}); s = SE*E0/(Phi(dd12(V, s, T1, R)[0])*V); } }
const VV = solveV(solveSig(solveV(.2375))), SV = solveSig(VV);
const [D1, D2] = dd12(VV, SV, T1, R), DELTA = Phi(D1);
const DD = (Math.log(VV/DEBT)+(MU-.5*SV*SV)*T1)/(SV*Math.sqrt(T1)), PDP = Phi(-DD), PDQ = Phi(-D2);
const ddT = (T, m) => (Math.log(VV/DEBT)+(m-.5*SV*SV)*T)/(SV*Math.sqrt(T));
const THETA = (MU-R)/SV;
const wb = (1-Math.exp(-50*PDP))/(1-Math.exp(-50)), RHO = .12*wb+.24*(1-wb), LGD = .45;
const pdc = M => Phi((Phinv(PDP)-Math.sqrt(RHO)*M)/Math.sqrt(1-RHO));
const ZQ = Phinv(.999), PDC = pdc(-ZQ), KCAP = LGD*(PDC-PDP);
const CHK = {QVT, ITO, ITO_F, CLASS_F, WT, MEANT, MEDT, ITER, VV, SV, D1, D2, DELTA, DD, PDP, PDQ, THETA, RHO, PDC, KCAP, pd5p:Phi(-ddT(5,MU)), pd5q:Phi(-ddT(5,R)), pd10p:Phi(-ddT(10,MU)), pd10q:Phi(-ddT(10,R)), call:callV(VV,SV)};
/*ENDCORE*/
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const f1 = v => Math.round(v*10)/10;
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
const th = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.');
const thT = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '\\,');

DL.model({
  id:'stocalc', name:'Cálculo Estocástico', full:'Itô, Girsanov e o modelo de Merton: ação como call e PD', year:1974,
  authors:'Robert C. Merton', venue:'Journal of Finance 29(2)',
  fam:'m9', tipo:'sup', apps:['tab'],
  summary:'O movimento browniano tem variação quadrática t. Com Itô e Girsanov a ação vira uma call sobre os ativos da firma: de E = 4.200 e σ = 45% saem V = 7.962, DD de 3,16 e PD de 0,078%.',
  diaTitle:'variação quadrática, lema de Itô, ação como call, calibração KMV, Girsanov e Vasicek',
  vb:'0 0 960 570',
  legend:['box','edge'],
  diagram: D => {
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:'#7d8b9b', w:1.3});
    /* P1: trajetória browniana e faixa ±2√t */
    const wmin = Math.min(...WP, -2), wmax = Math.max(...WP, 2), WX = t => 46+t*250, WY = w => 176-(w-wmin)/(wmax-wmin)*120;
    const wpath = path(WP.filter((_,i) => i%8===0).map((w,i) => [WX(i*8/NB), WY(w)]));
    const bandU = path(Array.from({length:41}, (_,i) => [WX(i/40), WY(2*Math.sqrt(i/40))])), bandL = path(Array.from({length:41}, (_,i) => [WX(i/40), WY(-2*Math.sqrt(i/40))]));
    /* P2: trajetórias da ação */
    const smax = Math.ceil(Math.max(...PATHS.map(p => Math.max(...p)), MEANT)/20)*20, smin = Math.floor(Math.min(...PATHS.map(p => Math.min(...p)))/20)*20;
    const SX = t => 372+t*232, SY = s => 212-(s-smin)/(smax-smin)*150;
    /* P3: ação como call */
    const VXa = v => 696+(v-2000)/10000*230, CY = e => 212-e/8500*152;
    const vs = Array.from({length:41}, (_,i) => 2000+i*250);
    /* P4: cobweb KMV */
    const kx = v => 690+(v-7900)/550*236, ky = s => 436-(s-.215)/.045*96;
    const cA = path(Array.from({length:21}, (_,i) => { const s = .215+i*.045/20; return [kx(solveV(s)), ky(s)]; }).filter(p => p[0] >= 690 && p[0] <= 926));
    const cB = path(Array.from({length:21}, (_,i) => { const v = 7900+i*27.5; return [kx(v), ky(solveSig(v))]; }));
    const web = [[kx(E0+DEBT), ky(ITER[0].s)]]; ITER.slice(0,4).forEach((it, i) => { web.push([kx(it.V), ky(it.s)]); web.push([kx(it.V), ky(ITER[i+1].s)]); web.push([kx(ITER[i+1].V), ky(ITER[i+1].s)]); });
    /* P5: PD por horizonte */
    const Ts = Array.from({length:40}, (_,i) => .25+i*.25);
    const pdmax = .03, TX = t => 372+(t-0)/10*232, PYv = p => 462-p/pdmax*110;
    /* P6: PD condicional de Vasicek */
    const MX = m => 58+(m+3.5)/6.5*232, MYv = p => 472-p/.05*118;
    const ms = Array.from({length:66}, (_,i) => -3.5+i*.1);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'BROWNIANO · VARIAÇÃO QUADRÁTICA',s:0,n:0,hot:[0]})}
    ${hline(46,296,WY(0),0)}${vline(46,52,180,0)}
    ${D.curve(bandU,{c:'dash',s:0,n:0,w:1.2})}${D.curve(bandL,{c:'dash',s:0,n:0,w:1.2})}
    ${D.curve(wpath,{s:0,n:0,w:1.9})}
    ${D.txt(290,50,'±2√t',{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(48,196,'n',{c:'tm',a:'start',s:0,n:0,size:10.5})}${D.txt(116,196,'Σ(ΔW)²',{c:'tm',a:'start',s:0,n:0,size:10.5})}${D.txt(204,196,'Σ|ΔW|',{c:'tm',a:'start',s:0,n:0,size:10.5})}
    ${QVT.map((q,i) => D.txt(48,212+i*15,th(q.n),{c:'t2',a:'start',s:0,n:0,size:11}) + D.txt(116,212+i*15,f(q.qv,3),{c:'tmb',a:'start',s:0,n:0,hot:i===2?[0]:[],size:11}) + D.txt(204,212+i*15,f(q.tv,1),{c:'t2',a:'start',s:0,n:0,size:11})).join('')}
    ${D.txt(165,264,'∫W dW (Itô) = '+f(ITO,3)+' = ½W² − ½t = '+f(ITO_F,3),{c:'tmb',s:0,n:0,hot:[0],size:11})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LEMA DE ITÔ · AÇÃO COMO MBG',s:1,n:1,hot:[1]})}
    ${hline(372,604,212,1)}${vline(372,56,212,1)}
    ${PATHS.map((p,k) => D.curve(path(p.filter((_,i) => i%4===0 || i===NT).map((s,i) => [SX(Math.min(i*4,NT)/NT), SY(s)])),{s:1,n:1,w:1,col:'#9aa7b5',op:.8})).join('')}
    ${D.curve(`M${SX(0)} ${f1(SY(S0))} L${SX(1)} ${f1(SY(MEANT))}`,{c:'dash',s:1,n:1,w:2})}
    ${D.curve(path(Array.from({length:21}, (_,i) => [SX(i/20), SY(S0*Math.exp((MU-.5*SE*SE)*i/20))])),{s:1,n:1,w:2.6})}
    ${[0,.5,1].map(t => D.txt(SX(t),228,f(t,t===.5?1:0),{c:'tm',s:1,n:1,size:10})).join('')}
    ${[smin, S0, smax].map(s => D.txt(366,f1(SY(s))+4,String(s),{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${D.txt(480,60,'12 trajetórias · σ = 45%',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,246,'média '+f(MEANT,1)+' (tracejada) · mediana '+f(MEDT,1),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,264,'correção de Itô −σ²/2 = '+f(-.5*SE*SE*100,1)+'% ao ano',{c:'t2',s:1,n:1,hot:[1],size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'AÇÃO = CALL SOBRE OS ATIVOS',s:2,n:2,hot:[2]})}
    ${hline(696,926,212,2)}${vline(696,56,212,2)}
    ${D.curve(`M${VXa(2000)} 212 L${VXa(DEBT)} 212 L${VXa(12000)} ${f1(CY(12000-DEBT))}`,{c:'dash',s:2,n:2,w:1.6})}
    ${D.curve(path(vs.map(v => [VXa(v), CY(callV(v, SV))])),{s:2,n:2,w:2.6})}
    ${D.curve(`M${VXa(DEBT)} 212 L${VXa(DEBT)} 168`,{c:'dash',s:2,n:2,w:1.2})}
    ${D.curve(`M696 ${f1(CY(E0))} L${f1(VXa(VV))} ${f1(CY(E0))} L${f1(VXa(VV))} 212`,{c:'dash',s:2,n:2,w:1.2})}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${f1(VXa(VV))}" cy="${f1(CY(E0))}" r="4.4"/></g>
    ${[2,4,6,8,10,12].map(v => D.txt(VXa(v*1000),228,String(v),{c:'tm',s:2,n:2,size:10})).join('')}
    ${[0,4,8].map(e => D.txt(690,CY(e*1000)+4,String(e),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${D.txt(VXa(DEBT),160,'D = '+th(DEBT),{c:'tm',a:'middle',s:2,n:2,size:10.5})}
    ${D.txt(804,60,'valor dos ativos V (mil) · pontilhada: max(V − D, 0)',{c:'t2',s:2,n:2,size:10})}
    ${D.txt(795,244,'E = VΦ(d₁) − De^(−rT)Φ(d₂)',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,262,'V = '+th(VV)+' → E = '+th(E0)+' (V − D = '+th(VV-DEBT)+')',{c:'t2',s:2,n:2,size:11})}

    ${E([[795,276],[795,300]],{s:3,n:3})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'CALIBRAÇÃO KMV · V E σV',s:3,n:3,hot:[3]})}
    ${hline(690,926,436,3)}${vline(690,336,436,3)}
    ${D.curve(cA,{s:3,n:3,w:2,col:'#7d8b9b'})}${D.curve(cB,{s:3,n:3,w:2})}
    ${D.curve(path(web),{c:'dash',s:3,n:3,w:1.5})}
    <g class="bx" ${D.dat({s:3,n:3})}><circle cx="${f1(kx(VV))}" cy="${f1(ky(SV))}" r="4.4"/></g>
    ${[7900,8100,8300].map(v => D.txt(f1(kx(v)),450,th(v),{c:'tm',s:3,n:3,size:10})).join('')}
    ${[.22,.24,.26].map(s => D.txt(684,f1(ky(s))+4,f(s,2),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${D.txt(702,350,'E = C(V, σV)',{c:'t2',a:'start',s:3,n:3,size:10.5})}${D.txt(902,352,'σE·E = Φ(d₁)·σV·V',{c:'t2',a:'end',s:3,n:3,size:10.5})}
    ${ITER.slice(0,3).map((it,i) => D.txt(676,470+i*14,'k = '+i+' · σ = '+f(it.s*100,2)+'% → V = '+th(it.V),{c:'t2',a:'start',s:3,n:3,size:10.5})).join('')}
    ${D.txt(795,520,'V = '+th(VV)+' · σV = '+f(SV*100,2)+'%',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(795,538,'Δ = Φ(d₁) = '+f(DELTA,4)+' → σV ≈ σE·E/V',{c:'t2',s:3,n:3,size:11})}

    ${E([[650,425],[625,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'GIRSANOV · PD FÍSICA × NEUTRA',s:4,n:4,hot:[4]})}
    ${hline(372,604,462,4)}${vline(372,340,462,4)}
    ${D.curve(path(Ts.map(t => [TX(t), PYv(Phi(-ddT(t,R)))])),{s:4,n:4,w:2.4,col:'#7d8b9b'})}
    ${D.curve(path(Ts.map(t => [TX(t), PYv(Phi(-ddT(t,MU)))])),{s:4,n:4,w:2.6})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${f1(TX(1))}" cy="${f1(PYv(PDP))}" r="4"/><circle cx="${f1(TX(1))}" cy="${f1(PYv(PDQ))}" r="4"/></g>
    ${[0,2,4,6,8,10].map(t => D.txt(f1(TX(t)),477,String(t),{c:'tm',s:4,n:4,size:10})).join('')}
    ${[0,.01,.02,.03].map(p => D.txt(366,f1(PYv(p))+4,f(p*100,0)+'%',{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${D.curve('M392 326 L408 326',{s:4,n:4,w:2.6})}${D.txt(414,330,'física P (μ)',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.curve('M502 326 L518 326',{s:4,n:4,w:2.4,col:'#7d8b9b'})}${D.txt(524,330,'neutra Q (r)',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(480,494,'horizonte da dívida T (anos)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,512,'θ = (μ − r)/σV = '+f(THETA,3)+' · DD = '+f(DD,2),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,530,'T = 1: '+pc(PDP,3)+' (P) × '+pc(PDQ,3)+' (Q)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,546,'em T curto o default quase não existe',{c:'t2',s:4,n:4,size:10.5})}

    ${E([[335,425],[310,425]],{s:5,n:5})}
    ${D.plate({x:20,y:300,w:290,h:250,label:'VASICEK · PD CONDICIONAL E CAPITAL',s:5,n:5,hot:[5]})}
    ${hline(58,290,472,5)}${vline(58,340,472,5)}
    ${D.curve(path(ms.map(m => [MX(m), MYv(pdc(m))])),{s:5,n:5,w:2.6})}
    ${D.curve(`M${f1(MX(-ZQ))} ${f1(MYv(PDC))} L${f1(MX(-ZQ))} 472`,{c:'dash',s:5,n:5,w:1.3})}${D.curve(`M58 ${f1(MYv(PDC))} L${f1(MX(-ZQ))} ${f1(MYv(PDC))}`,{c:'dash',s:5,n:5,w:1.3})}
    ${D.curve(`M58 ${f1(MYv(PDP))} L290 ${f1(MYv(PDP))}`,{c:'dash',s:5,n:5,w:1.1,col:'#9aa7b5'})}
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${f1(MX(-ZQ))}" cy="${f1(MYv(PDC))}" r="4.4"/></g>
    ${[-3,-2,-1,0,1,2].map(m => D.txt(f1(MX(m)),486,String(m).replace('-','−'),{c:'tm',s:5,n:5,size:10})).join('')}
    ${[0,.02,.04].map(p => D.txt(52,f1(MYv(p))+4,f(p*100,0)+'%',{c:'tm',a:'end',s:5,n:5,size:10})).join('')}
    ${D.txt(174,500,'fator sistêmico M · PD(M)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(162,520,'ρ = '+f(RHO,3)+' · M = −'+f(ZQ,2)+' → PD(M) = '+pc(PDC,2),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(165,538,'K = 45% · ('+f(PDC*100,2)+'% − '+f(PDP*100,3)+'%) = '+pc(KCAP,2),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(150,356,'PD(M) = Φ((Φ⁻¹(PD) − √ρ·M)/√(1−ρ))',{c:'t2',a:'start',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Browniano', d:'$[W]_t=t$', cap:`Nos 4.096 passos, Σ(ΔW)² converge a <b>t = 1</b> (${f(QVT[2].qv,3)}); a variação total só cresce (${f(QVT[0].tv,1)} com 16 passos, ${f(QVT[2].tv,1)} com 4.096).`,
      ex:'\\sum(\\Delta W)^2='+tx(QVT[2].qv,3)+';\\ \\ \\int W\\,dW='+tx(ITO,3)+'\\approx\\tfrac12W^2-\\tfrac12t'},
    {t:'Lema de Itô', d:'$d\\ln S=(\\mu-\\tfrac12\\sigma^2)dt+\\sigma dW$', cap:`Como (dW)² = dt, o lema de Itô ganha o termo −σ²/2: com μ = 14% e σ = 45%, a média em 1 ano é ${f(MEANT,1)}, mas a <b>mediana é ${f(MEDT,1)}</b>.`,
      ex:'S_0e^{\\mu}='+tx(MEANT,1)+';\\ \\ S_0e^{\\mu-\\sigma^2/2}='+tx(MEDT,1)},
    {t:'Ação como call', d:'$E_0=V_0\\Phi(d_1)-De^{-rT}\\Phi(d_2)$', cap:`A <b>ação é uma call</b> sobre os ativos: com D = ${th(DEBT)} e V = ${th(VV)}, E = (V − D) + ${th(E0-(VV-DEBT))} de valor no tempo = ${th(E0)}. D = 3.000 + ½·2.400 é o ponto de default da KMV.`,
      ex:'E_0='+thT(E0)+'=('+thT(VV)+'-'+thT(DEBT)+')+'+thT(E0-(VV-DEBT))+'\\;\\text{de tempo}'},
    {t:'Calibração KMV', d:'$\\sigma_EE=\\Phi(d_1)\\sigma_VV$', cap:`Duas equações, preço e volatilidade (ligadas por Itô), dão <b>V = ${th(VV)}</b> e σV = ${f(SV*100,2)}%, partindo de σ = 22,50% em poucas iterações.`,
      ex:'\\sigma_V=\\tfrac{0{,}45\\cdot4.200}{'+tx(DELTA,4)+'\\cdot'+thT(VV)+'}='+px(SV,2)},
    {t:'Girsanov e PD', d:'$\\theta=(\\mu-r)/\\sigma_V$', cap:`Girsanov troca μ por r (θ = ${f(THETA,3)}): com DD = ${f(DD,2)}, a PD cai de ${pc(PDQ,3)} (neutra) para <b>${pc(PDP,3)}</b> na medida física.`,
      ex:'DD='+tx(DD,2)+';\\ \\Phi(-DD)='+px(PDP,3)+'\\ \\text{vs}\\ \\Phi(-d_2)='+px(PDQ,3)},
    {t:'Vasicek e IRB', d:'$K=LGD\\,[PD(M)-PD]$', cap:`Com ρ = ${f(RHO,3)}, a PD no pior 0,1% do ciclo é ${pc(PDC,2)} e o capital do IRB é <b>K = ${f(KCAP*100,2)}%</b> (LGD de 45%). É a perda inesperada, antes do ajuste de prazo.`,
      ex:'K=0{,}45\\,('+px(PDC,2)+'-'+px(PDP,3)+')='+px(KCAP,2), ms:5400}
  ],
  fm:[
    {n:0, tex:'[W]_t=\\lim\\sum_i(\\Delta W_i)^2=t,\\qquad (dW)^2=dt', lbl:'variação quadrática do browniano'},
    {n:1, tex:'d\\ln S_t=\\Big(\\mu-\\tfrac12\\sigma^2\\Big)dt+\\sigma\\,dW_t', lbl:'lema de Itô aplicado ao logaritmo'},
    {n:2, tex:'E_0=V_0\\Phi(d_1)-De^{-rT}\\Phi(d_2)', lbl:'ação como call sobre os ativos (Merton)'},
    {n:3, tex:'\\sigma_E\\,E_0=\\Phi(d_1)\\,\\sigma_V\\,V_0', lbl:'volatilidade da ação: segunda equação do KMV'},
    {n:4, tex:'DD=\\frac{\\ln(V_0/D)+(\\mu_V-\\frac12\\sigma_V^2)T}{\\sigma_V\\sqrt T},\\quad PD=\\Phi(-DD)', lbl:'distância ao default e PD física'},
    {n:5, tex:'PD(M)=\\Phi\\Big(\\tfrac{\\Phi^{-1}(PD)-\\sqrt\\rho\\,M}{\\sqrt{1-\\rho}}\\Big)', lbl:'PD condicional de Vasicek (base do IRB)'}
  ],
  charts:[
    {name:'PD de Merton por horizonte', prov:'calc', note:`Com V = ${th(VV)}, σV = ${f(SV*100,2)}% e D = ${th(DEBT)}, a PD ao vencimento T da dívida pela fórmula de Merton: física (μ = 14%) e neutra ao risco (r = 11%). Em T = 1: ${pc(PDP,3)} e ${pc(PDQ,3)}.`,
      fn: api => { const pts = m => { const o = []; for (let t=.25;t<=10.001;t+=.25) o.push([t, Phi(-ddT(t,m))]); return o; };
        return DL.C.lines({xmin:0, xmax:10, ymin:0, ymax:.03, xt:[0,2,4,6,8,10], yt:[0,.01,.02,.03], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,3)+'%', xl:'horizonte da dívida T (anos)', yl:'PD ao vencimento', endLabels:false,
          series:[{name:'neutra ao risco Q (r = 11%)', pts:pts(R), col:DL.SER[5], w:2.4},{name:'física P (μ = 14%)', pts:pts(MU), col:DL.SER[0], w:2.6}], dur:2400})(api); }},
    {name:'PD condicional de Vasicek', prov:'calc', note:`PD(M) para PD = ${pc(PDP,3)} e ρ = ${f(RHO,3)} (fórmula de Basileia para PD baixa). No quantil de 99,9% do fator (M = −3,09) a PD sobe a ${pc(PDC,2)}; o capital do IRB é a diferença vezes a LGD.`,
      fn: api => { const pts = []; for (let m=-3.5;m<=3.001;m+=.1) pts.push([m, pdc(m)]);
        return DL.C.lines({xmin:-3.5, xmax:3, ymin:0, ymax:.05, xt:[-3,-2,-1,0,1,2,3], yt:[0,.01,.02,.03,.04,.05], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,2)+'%', xl:'fator sistêmico M (ciclo econômico)', yl:'PD condicional', endLabels:false,
          series:[{name:'PD(M)', pts, col:DL.SER[3], w:2.6}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Cálculo estocástico: integral e lema de Itô, mudança de medida de Girsanov e o modelo estrutural de Merton, que lê a ação como call sobre os ativos e a PD como distância ao default.',
    intuicao:'A ação é uma opção sobre os ativos: do preço e da volatilidade dela se recuperam V e σV, e a distância ao default vira PD, que o Vasicek transforma em capital.',
    quando:'Monitoramento de empresas listadas, gatilho de revisão de limites, evidência de aumento significativo de risco (IFRS 9) e ponte entre PD individual e capital regulatório.',
    limite:'Com trajetórias contínuas o default de curto prazo é quase nulo; supõe dívida zero-cupom única e ativos lognormais. Modelos de intensidade casam melhor com spreads curtos.',
    custo:'Resolver duas equações por firma e data é barato: Newton ou iteração em poucos passos; em escala, roda em lote com mapInPandas.'
  },
  refs:[
    {k:'paper', t:'Merton, R. C. (1974). On the Pricing of Corporate Debt: The Risk Structure of Interest Rates. Journal of Finance, 29(2), 449–470.', u:'https://doi.org/10.1111/j.1540-6261.1974.tb03058.x'},
    {k:'paper', t:'Black, F.; Scholes, M. (1973). The Pricing of Options and Corporate Liabilities. Journal of Political Economy, 81(3), 637–654.', u:'https://doi.org/10.1086/260062'},
    {k:'paper', t:'Girsanov, I. V. (1960). On Transforming a Certain Class of Stochastic Processes by Absolutely Continuous Substitution of Measures. Theory of Probability and Its Applications, 5(3), 285–301.', u:'https://doi.org/10.1137/1105027'},
    {k:'paper', t:'Itô, K. (1944). Stochastic Integral. Proceedings of the Imperial Academy, 20(8), 519–524.', u:'https://doi.org/10.3792/pia/1195572786'},
    {k:'paper', t:'Gordy, M. B. (2003). A Risk-Factor Model Foundation for Ratings-Based Bank Capital Rules. Journal of Financial Intermediation, 12(3), 199–232.', u:'https://doi.org/10.1016/S1042-9573(03)00040-8'}
  ],
  books:[]
});
})();
