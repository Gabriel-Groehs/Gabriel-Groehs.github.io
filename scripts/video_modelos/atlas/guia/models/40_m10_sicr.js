/* Aumento Significativo do Risco, SICR (guia, cap. 40) — velocidade, aceleração e a segunda derivada da PD, regra de estágio, CUSUM e ECL.
   Trajetória SIMULADA (gerador congruencial fixo, semente 21): PD lifetime de um contrato, p(t) = 2% + 14 pp·Λ(0,40·(t − 24)), 48 meses, ruído gaussiano de 0,30 pp.
   Derivadas CAUSAIS: ajuste quadrático por mínimos quadrados na janela de 7 meses até t (sem olhar o futuro). Limiares: relativo 2,5×, absoluto 2 pp;
   tendência: v > 0, z da aceleração > 2 e PD/PD₀ > 1,5; backstop de atraso > 30 dias suposto no mês 31 (hipótese do exemplo).
   CUSUM sobre a velocidade padronizada do log-odds (k = 0,5; h = 5). ECL: contrato de R$ 100 mil, LGD 45%, 36 meses restantes, desconto 2% ao mês.
   Conferido em Python (mesmos números, ajuste por numpy): ver CHK no bloco CORE. */
(function(){
/*CORE*/
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return (s+.5)/4294967296; }; };
const rnd = lcg(21), gz = () => Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const lam = x => 1/(1+Math.exp(-x)), lgt = p => Math.log(p/(1-p));
const NT = 48, P0 = .02, DEL = .14, T0 = 24, KK = .4, SIGN = .003;
const TRUE = Array.from({length:NT}, (_,t) => P0+DEL*lam(KK*(t-T0)));
const OBS = TRUE.map(v => v+SIGN*gz());
const vTrue = t => DEL*KK*lam(KK*(t-T0))*(1-lam(KK*(t-T0)));
const aTrue = t => DEL*KK*KK*lam(KK*(t-T0))*(1-lam(KK*(t-T0)))*(1-2*lam(KK*(t-T0)));
/* ajuste quadrático causal, janela de 7 pontos (offsets −6..0) */
const W = 7, OFF = Array.from({length:W}, (_,i) => i-(W-1));
const solve = (A, b) => { const n = b.length, M = A.map((row,i) => row.concat([b[i]]));
  for (let i=0;i<n;i++){ let p = i; for (let k=i+1;k<n;k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
    for (let k=i+1;k<n;k++){ const f = M[k][i]/M[i][i]; for (let j=i;j<=n;j++) M[k][j] -= f*M[i][j]; } }
  const x = new Array(n).fill(0); for (let i=n-1;i>=0;i--){ let s = M[i][n]; for (let j=i+1;j<n;j++) s -= M[i][j]*x[j]; x[i] = s/M[i][i]; } return x; };
const XtX = [0,1,2].map(i => [0,1,2].map(j => OFF.reduce((s,o) => s+Math.pow(o,i+j), 0)));
const WT = OFF.map(o => solve(XtX, [1,o,o*o]));              /* WT[j] = [peso de b0, b1, b2] da observação j */
const CV = WT.map(w => w[1]), CA = WT.map(w => 2*w[2]), C0 = WT.map(w => w[0]);
const S2V = CV.reduce((s,c) => s+c*c, 0), S2A = CA.reduce((s,c) => s+c*c, 0);
const loc = (t, c) => OFF.reduce((s,o,j) => s+c[j]*OBS[t+o], 0);
const SMOOTH = [], VH = [], AH = [];
for (let t=0;t<NT;t++){ if (t < W-1){ SMOOTH.push(null); VH.push(null); AH.push(null); } else { SMOOTH.push(loc(t,C0)); VH.push(loc(t,CV)); AH.push(loc(t,CA)); } }
/* σ̂ pelas segundas diferenças da janela estável (meses 6 a 17) */
const sd2 = []; for (let t=6;t<=17;t++) sd2.push((OBS[t]-2*OBS[t-1]+OBS[t-2])/Math.sqrt(6));
const SIGH = Math.sqrt(sd2.reduce((s,v) => s+v*v, 0)/sd2.length);
const ZA = AH.map(a => a === null ? null : a/(SIGH*Math.sqrt(S2A)));
/* regras de estágio */
const TH_REL = 2.5, TH_ABS = .02, TH_W = 1.5, CZ = 2, T_DPD = 31;
const first = fn => { for (let t=W-1;t<NT;t++) if (fn(t)) return t; return null; };
const T_LVL = first(t => SMOOTH[t]/P0 > TH_REL && SMOOTH[t]-P0 > TH_ABS);
const T_TR = first(t => VH[t] > 0 && ZA[t] > CZ && SMOOTH[t]/P0 > TH_W);
/* CUSUM na velocidade padronizada do log-odds */
const LO = SMOOTH.map(p => p === null ? null : lgt(p)), DLO = []; for (let t=0;t<NT;t++) DLO.push(t > W-1 && LO[t] !== null ? LO[t]-LO[t-1] : null);
const calib = DLO.slice(7,19), mcal = calib.reduce((s,v) => s+v, 0)/calib.length, SDD = Math.sqrt(calib.reduce((s,v) => s+(v-mcal)**2, 0)/(calib.length-1));
const KC = .5, HC = 5, SC = []; { let s = 0; for (let t=0;t<NT;t++){ if (DLO[t] === null){ SC.push(0); continue; } s = Math.max(0, s+DLO[t]/SDD-KC); SC.push(s); } }
const T_CU = (() => { for (let t=0;t<NT;t++) if (SC[t] > HC) return t; return null; })();
/* inflexão estimada: primeiro t com â ≤ 0 depois do pico de â */
const T_INF = (() => { let tm = W-1; for (let t=W-1;t<NT;t++) if (AH[t] > AH[tm]) tm = t; for (let t=tm+1;t<NT;t++) if (AH[t] <= 0) return t; return null; })();
/* ECL: contrato de R$ 100 mil, LGD 45%, 36 meses restantes, desconto 2% ao mês */
const EAD = 100, LGD = .45, REM = 36, DISC = .02;
const ecl = (p, H) => { const lamb = -Math.log(1-p)/REM; let s = 0; for (let k=1;k<=H;k++){ const marg = Math.exp(-lamb*(k-1))-Math.exp(-lamb*k); s += marg*LGD*EAD/Math.pow(1+DISC,k); } return s; };
const CHK = {S2V, S2A, SIGH, T_LVL, T_TR, T_CU, T_INF, p_tr:SMOOTH[T_TR], p_lvl:SMOOTH[T_LVL], z_tr:ZA[T_TR], v_tr:VH[T_TR], ecl12_tr:ecl(SMOOTH[T_TR],12), eclL_tr:ecl(SMOOTH[T_TR],36), ecl12_lvl:ecl(SMOOTH[T_LVL],12), eclL_lvl:ecl(SMOOTH[T_LVL],36), SDD, vmaxTrue:vTrue(T0), cw:CA};
/*ENDCORE*/
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const f1 = v => Math.round(v*10)/10;
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
const runs = (pts) => { const out = []; let cur = []; pts.forEach(p => { if (p[1] === null || isNaN(p[1])){ if (cur.length) out.push(cur); cur = []; } else cur.push(p); }); if (cur.length) out.push(cur); return out.map(path).join(' '); };

DL.model({
  id:'sicr', name:'SICR', full:'Velocidade, aceleração e a segunda derivada da PD',
  authors:'IASB; Comitê de Basileia', venue:'IFRS 9, seção 5.5',
  fam:'m10', tipo:'sup', apps:['tab'],
  summary:'Aumento significativo do risco não é nível alto: é deterioração ganhando força. A aceleração da PD, estimada de forma causal sobre dados ruidosos, dispara dois meses antes da regra de nível.',
  diaTitle:'nível, velocidade, aceleração causal, regra de estágio, CUSUM e ECL',
  vb:'0 0 960 570',
  legend:['box','edge'],
  diagram: D => {
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:'#7d8b9b', w:1.3});
    const tX = (t, x0, w) => x0+t/(NT-1)*w;
    /* P1: nível */
    const X1 = t => tX(t, 46, 250), Y1 = p => 208-p/.18*140;
    /* P2: estênceis */
    const sten = [['compacta', [1,-2,1], 6, -1], ['larga', [.25,0,-.5,0,.25], .375, -2], ['SG causal', CA, S2A, -6]];
    const SX = 456, SP = 20;
    /* P3: velocidade e aceleração */
    const X3 = t => tX(t, 694, 232);
    const VY = v => 140-v/.025*70+0, AY = a => 214-(a+.004)/.008*60;
    /* P4: razão PD/PD0 */
    const X4 = t => tX(t, 694, 232), RY = r => 462-(r-1)/8*118;
    /* P5: CUSUM */
    const X5 = t => tX(t, 372, 232), CYc = s => 462-s/8*118;
    /* P6: ECL */
    const mx = Math.max(ecl(SMOOTH[T_TR],36), ecl(SMOOTH[T_LVL],36), 1e-9), bx0 = 120, bs = 120/mx;
    const bar = (y, v, col, hot, lab) => D.txt(bx0-6,y+11,lab,{c:'tm',a:'end',s:5,n:5,size:10.5}) + `<rect class="grx" x="${bx0}" y="${y}" width="${(v*bs).toFixed(1)}" height="14" rx="2" fill="${col}" ${D.dat({s:5,n:5,hot:hot?[5]:[]})}/>` + D.txt(bx0+v*bs+6,y+11,f(v,2),{c:'tmb',a:'start',s:5,n:5,hot:hot?[5]:[],size:11.5});
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'NÍVEL · PD LIFETIME DO CONTRATO',s:0,n:0,hot:[0]})}
    ${hline(46,296,208,0)}${vline(46,60,208,0)}
    ${D.curve(`M46 ${f1(Y1(P0))} L296 ${f1(Y1(P0))}`,{c:'dash',s:0,n:0,w:1.2,col:'#9aa7b5'})}
    ${D.curve(`M46 ${f1(Y1(P0*TH_REL))} L296 ${f1(Y1(P0*TH_REL))}`,{c:'dash',s:0,n:0,w:1.2})}
    ${D.curve(path(TRUE.map((p,t) => [X1(t), Y1(p)])),{s:0,n:0,w:2.4})}
    <g ${D.dat({s:0,n:0})}>${OBS.map((p,t) => `<circle cx="${f1(X1(t))}" cy="${f1(Y1(p))}" r="1.9" fill="var(--bc)" fill-opacity=".55"/>`).join('')}</g>
    ${[0,.05,.10,.15].map(p => D.txt(40,f1(Y1(p))+4,pc(p,0),{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[0,12,24,36,47].map(t => D.txt(f1(X1(t)),222,String(t),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(80,f1(Y1(P0))+13,'origem 2%',{c:'tm',a:'start',s:0,n:0,size:10})}${D.txt(86,f1(Y1(P0*TH_REL))-5,'2,5 × origem',{c:'tm',a:'start',s:0,n:0,size:10})}
    ${D.txt(165,242,'p(t) = p₀ + Δ·Λ(k(t − t₀))',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,259,'p₀ = 2% · Δ = 14 pp · t₀ = 24 · k = 0,40',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,272,'meses · pontos: observado com ruído de 0,30 pp',{c:'t2',s:0,n:0,size:10})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'DERIVADA DE DADO RUIDOSO',s:1,n:1,hot:[1]})}
    ${sten.map((r,i) => { const y0 = 92+i*56, w = r[1], k = w.length, m = Math.max(...w.map(Math.abs)), x0 = SX+(r[3]+ (r[3] === -6 ? 0 : 0))*0;
      const pos = j => r[3] === -6 ? SX+(j)*SP : SX+(j+(r[1].length-3)/2+ (r[1].length===3 ? 1 : 0))*SP;
      return D.txt(346,y0-4,r[0],{c:'tmb',a:'start',s:1,n:1,hot:i===2?[1]:[],size:11}) + D.txt(346,y0+11,'Σc² = '+f(r[2],r[2] < 1 ? 3 : 2),{c:'t2',a:'start',s:1,n:1,size:10.5})
       + hline(SX-12,SX+W*SP,y0,1) + w.map((c,j) => { const px_ = SX+j*SP+(W-k)*SP, h = Math.abs(c)/m*22, up = c >= 0; return `<rect class="gr" x="${f1(px_-6)}" y="${f1(up ? y0-h : y0)}" width="12" height="${f1(Math.max(h,.5))}" rx="1.5" fill="${i===2?'var(--bc)':'#9aa7b5'}" fill-opacity="${i===2?.85:.8}" ${D.dat({s:1,n:1,hot:i===2?[1]:[]})}/>`; }).join(''); }).join('')}
    ${D.txt(480,254,'f̂″ = Σ cⱼ f(t+j)/h² · Var = σ²·Σc²/h⁴',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,270,'σ = 0,30 pp: desvio '+f(SIGN*100*Math.sqrt(6),2)+' · '+f(SIGN*100*Math.sqrt(.375),2)+' · '+f(SIGN*100*Math.sqrt(S2A),2)+' pp/mês²',{c:'t2',s:1,n:1,size:10})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'VELOCIDADE E ACELERAÇÃO',s:2,n:2,hot:[2]})}
    ${hline(694,926,140,2)}${vline(694,64,140,2)}${hline(694,926,214,2)}${vline(694,152,226,2)}
    ${D.curve(path(Array.from({length:NT}, (_,t) => [X3(t), VY(vTrue(t))])),{c:'dash',s:2,n:2,w:1.3})}
    ${D.curve(runs(VH.map((v,t) => [X3(t), v === null ? null : VY(v)])),{s:2,n:2,w:2.4})}
    ${D.curve(path(Array.from({length:NT}, (_,t) => [X3(t), AY(aTrue(t))])),{c:'dash',s:2,n:2,w:1.3})}
    ${D.curve(runs(AH.map((a,t) => [X3(t), a === null ? null : AY(Math.max(-.0044,Math.min(.0044,a)))])),{s:2,n:2,w:2.4})}
    ${D.curve(`M694 ${f1(AY(0))} L926 ${f1(AY(0))}`,{c:'dash',s:2,n:2,w:1,col:'#9aa7b5'})}
    ${D.curve(`M${f1(X3(T0))} 64 L${f1(X3(T0))} 226`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.txt(698,76,'v̂ (pp/mês)',{c:'tm',a:'start',s:2,n:2,size:10.5})}${D.txt(698,166,'â (pp/mês²)',{c:'tm',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(f1(X3(T0))+5,74,'t₀ = 24: v máx, a = 0',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,240,'causal: atraso até a = 0 em t = '+T_INF,{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,258,'v̂ máx '+f(Math.max(...VH.filter(v => v !== null))*100,2)+' pp/mês (verdade '+f(vTrue(T0)*100,2)+')',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,272,'pontilhada: curva verdadeira',{c:'t2',s:2,n:2,size:10})}

    ${E([[795,276],[795,300]],{s:3,n:3})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'REGRA DE ESTÁGIO 2 · PD/PD₀',s:3,n:3,hot:[3]})}
    ${hline(694,926,462,3)}${vline(694,340,462,3)}
    ${D.curve(`M694 ${f1(RY(TH_REL))} L926 ${f1(RY(TH_REL))}`,{c:'dash',s:3,n:3,w:1.3})}
    ${D.curve(`M694 ${f1(RY(TH_W))} L926 ${f1(RY(TH_W))}`,{c:'dash',s:3,n:3,w:1.1,col:'#9aa7b5'})}
    ${D.curve(runs(SMOOTH.map((p,t) => [X4(t), p === null ? null : RY(Math.min(9,p/P0))])),{s:3,n:3,w:2.6})}
    ${[[T_TR,'tendência',3],[T_LVL,'nível',3],[T_DPD,'30 dpd',3]].map((m,i) => D.curve(`M${f1(X4(m[0]))} 340 L${f1(X4(m[0]))} 462`,{c:'dash',s:3,n:3,w:1.2,col:i===0?'var(--bc)':'#7d8b9b'})).join('')}
    <g class="bx" ${D.dat({s:3,n:3})}><circle cx="${f1(X4(T_TR))}" cy="${f1(RY(SMOOTH[T_TR]/P0))}" r="4.4"/></g>
    ${[1,3,5,7,9].map(r => D.txt(688,f1(RY(r))+4,r+'×',{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[0,12,24,36,47].map(t => D.txt(f1(X4(t)),477,String(t),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(f1(X4(T_TR))-4,352,'tend. '+T_TR,{c:'tmb',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(f1(X4(T_LVL))+3,364,'nível '+T_LVL,{c:'tm',a:'start',s:3,n:3,size:10.5})}${D.txt(f1(X4(T_DPD))+3,352,'dpd '+T_DPD,{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(795,494,'razão PD suavizada / PD₀ · meses',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(795,512,'tendência no mês '+T_TR+' · nível no '+T_LVL+' · dpd no '+T_DPD,{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(795,530,'v̂ > 0 ∧ z(â) > 2 ∧ razão > 1,5  (z = '+f(ZA[T_TR],1)+')',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(795,546,'nível: razão > 2,5 ∧ Δ > 2 pp',{c:'t2',s:3,n:3,size:10.5})}

    ${E([[650,425],[625,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CUSUM · VELOCIDADE DO LOG-ODDS',s:4,n:4,hot:[4]})}
    ${hline(372,604,462,4)}${vline(372,340,462,4)}
    ${D.curve(`M372 ${f1(CYc(HC))} L604 ${f1(CYc(HC))}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.curve(path(SC.map((s,t) => [X5(t), CYc(Math.min(8,s))]).filter((_,t) => t >= W-1)),{s:4,n:4,w:2.6})}
    ${T_CU !== null ? `<g class="bx" ${D.dat({s:4,n:4})}><circle cx="${f1(X5(T_CU))}" cy="${f1(CYc(Math.min(8,SC[T_CU])))}" r="4.4"/></g>` : ''}
    ${[0,2,4,6,8].map(s => D.txt(366,f1(CYc(s))+4,String(s),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,12,24,36,47].map(t => D.txt(f1(X5(t)),477,String(t),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(378,f1(CYc(HC))-5,'h = 5',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(480,494,'Sₜ = máx{0, Sₜ₋₁ + zₜ − k} · meses',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,512,'alarme no mês '+T_CU+' · k = 0,5 · h = 5',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,530,'z = Δℓ̂ / σ̂Δ, σ̂Δ = '+f(SDD,3)+' (meses 7 a 18)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,546,'ruído do estável não acumula (S = 0)',{c:'t2',s:4,n:4,size:10})}

    ${E([[335,425],[310,425]],{s:5,n:5})}
    ${D.plate({x:20,y:300,w:290,h:250,label:'ECL · R$ MIL POR CONTRATO',s:5,n:5,hot:[5]})}
    ${D.txt(34,332,'no mês '+T_TR+' (gatilho de tendência)',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${bar(342,ecl(SMOOTH[T_TR],12),'#9aa7b5',false,'estágio 1 (12 m)')}
    ${bar(366,ecl(SMOOTH[T_TR],36),'var(--bc)',true,'estágio 2 (vida)')}
    ${D.txt(34,414,'no mês '+T_LVL+' (gatilho de nível)',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${bar(424,ecl(SMOOTH[T_LVL],12),'#9aa7b5',false,'estágio 1 (12 m)')}
    ${bar(448,ecl(SMOOTH[T_LVL],36),'#7d8b9b',false,'estágio 2 (vida)')}
    ${D.txt(165,494,'ECL = Σ PD marginal × LGD × EAD / (1 + r)ᵏ',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(165,512,'salto 12 m → vida: '+f(ecl(SMOOTH[T_TR],36)/ecl(SMOOTH[T_TR],12),1)+' × no mês '+T_TR,{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(165,530,'PD lifetime '+pc(SMOOTH[T_TR],1)+' → '+pc(SMOOTH[T_LVL],1),{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(165,546,'EAD R$ 100 mil · LGD 45% · 36 meses · 2% a.m.',{c:'t2',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Nível da PD', d:'$p(t)=p_0+\\Delta\\,\\Lambda(k(t-t_0))$', cap:`A PD lifetime sobe de 2% a 16% numa curva logística, vista com ruído de 0,30 pp. A regra de nível (2,5 × a origem) só dispara no mês <b>${T_LVL}</b>.`,
      ex:'p_0=2\\%,\\ \\Delta=14\\,\\text{pp},\\ t_0=24,\\ k=0{,}40'},
    {t:'Derivar com ruído', d:'$\\hat f\'\'=\\sum c_j f_{t+j}/h^2$', cap:`Derivar amplifica o ruído: com σ = 0,30 pp, o desvio de f″ cai de ${f(SIGN*100*Math.sqrt(6),2)} pp/mês² (compacta) a <b>${f(SIGN*100*Math.sqrt(S2A),2)}</b> (ajuste de 7 meses).`,
      ex:'\\text{Var}(\\hat f\'\')=\\sigma^2\\sum c_j^2='+tx(S2A,3)+'\\,\\sigma^2'},
    {t:'Aceleração da PD', d:'$v=p\',\\ a=p\'\'$', cap:`A velocidade é máxima onde a aceleração cruza zero (t₀ = 24). O estimador causal vê o cruzamento no mês <b>${T_INF}</b>, mas a aceleração sobe bem antes.`,
      ex:'p\'\'(t_0)=0\\ \\Rightarrow\\ p\'(t_0)=\\tfrac{\\Delta k}{4}='+tx(vTrue(T0)*100,2)+'\\,\\text{pp/mês}'},
    {t:'Regra de estágio 2', d:'$\\text{SICR}_t$', cap:`A regra de tendência dispara no mês <b>${T_TR}</b>, ${T_LVL-T_TR} meses antes da de nível (${T_LVL}), e o atraso de 30 dias só chega no mês ${T_DPD}. A tendência exige v̂ > 0, z(â) > 2 e PD/PD₀ > 1,5.`,
      ex:'t_{tend}='+T_TR+'<t_{nivel}='+T_LVL+'<t_{dpd}='+T_DPD},
    {t:'CUSUM', d:'$S_t=\\max\\{0,S_{t-1}+z_t-k\\}$', cap:`O CUSUM soma a velocidade padronizada do log-odds acima de k = 0,5 e soa ao passar de h = 5, no mês <b>${T_CU}</b>. Na carteira estável, não acumula.`,
      ex:'S_{'+T_CU+'}='+tx(SC[T_CU],1)+'>h=5'},
    {t:'Impacto no ECL', d:'$ECL=\\sum PD^{marg}\\,LGD\\,EAD$', cap:`No estágio 2 o horizonte passa de 12 meses à vida inteira: no mês ${T_TR} o ECL salta de R$ ${f(ecl(SMOOTH[T_TR],12),2)} mil para <b>R$ ${f(ecl(SMOOTH[T_TR],36),2)} mil</b>, ${f(ecl(SMOOTH[T_TR],36)/ecl(SMOOTH[T_TR],12),1)} vezes.`,
      ex:'ECL_{12}='+tx(ecl(SMOOTH[T_TR],12),2)+'\\to ECL_{vida}='+tx(ecl(SMOOTH[T_TR],36),2), ms:5400}
  ],
  fm:[
    {n:0, tex:'p(t+h)=p(t)+h\\,p\'(t)+\\tfrac{h^2}{2}\\,p\'\'(t)+o(h^2)', lbl:'nível, velocidade e aceleração (Taylor)'},
    {n:1, tex:'\\text{Var}\\big(\\hat f\'\'\\big)=\\frac{\\sigma^2}{h^4}\\sum_j c_j^2', lbl:'o preço de derivar dados com ruído'},
    {n:2, tex:'p\'\'(t^\\star)=0,\\ p\'\'\'(t^\\star)<0\\ \\Rightarrow\\ p\'\\ \\text{é máxima em }t^\\star', lbl:'a velocidade é máxima na inflexão'},
    {n:3, tex:'\\text{SICR}_t=\\Big[\\tfrac{p_t}{p_0}>\\theta_{rel}\\wedge p_t-p_0>\\theta_{abs}\\Big]\\vee\\big[\\hat v_t>0\\wedge z^a_t>c\\big]', lbl:'estágio 2: nível ou tendência'},
    {n:4, tex:'S_t=\\max\\{0,\\,S_{t-1}+z_t-k\\},\\quad N=\\inf\\{t:S_t>h\\}', lbl:'CUSUM de Page sobre a velocidade'},
    {n:5, tex:'\\text{ECL}=\\sum_{k=1}^{H_s}\\frac{\\text{PD}^{marg}_k\\,\\text{LGD}\\,\\text{EAD}}{(1+r)^{k}},\\ \\ H_1=12,\\ H_2=\\text{vida}', lbl:'o horizonte muda com o estágio'}
  ],
  charts:[
    {name:'Aceleração estimada', prov:'sim', note:`Aceleração da PD: curva verdadeira e estimador causal (ajuste quadrático de 7 meses) sobre a trajetória simulada com ruído de 0,30 pp. O estimador atrasa o cruzamento do zero em ${T_INF-T0} meses.`,
      fn: api => DL.C.lines({xmin:6, xmax:NT-1, ymin:-.45, ymax:.45, xt:[6,12,18,24,30,36,42,47], yt:[-.4,-.2,0,.2,.4], xf:v => f(v,0), yf:v => f(v,1), tf:v => api.nf(v,3), xl:'mês', yl:'aceleração (pp/mês²)', endLabels:false,
        series:[{name:'verdadeira', pts:Array.from({length:NT-6}, (_,i) => [i+6, aTrue(i+6)*100]), col:DL.SER[5], dash:[6,4], w:2},{name:'estimada (causal)', pts:AH.map((a,t) => a === null ? null : [t, a*100]).filter(Boolean), col:DL.SER[0], w:2.6}], dur:2400})(api)},
    {name:'CUSUM da velocidade', prov:'sim', note:`CUSUM de Page sobre a velocidade padronizada do log-odds (k = 0,5; h = 5) da mesma trajetória simulada: alarme no mês ${T_CU}, depois do gatilho de tendência (${T_TR}) e do de nível (${T_LVL}).`,
      fn: api => DL.C.lines({xmin:6, xmax:NT-1, ymin:0, ymax:12, xt:[6,12,18,24,30,36,42,47], yt:[0,3,6,9,12], xf:v => f(v,0), yf:v => f(v,0), tf:v => api.nf(v,2), xl:'mês', yl:'S(t)', endLabels:false,
        marks:[{x:T_CU, label:'alarme'}],
        series:[{name:'S(t)', pts:SC.map((s,t) => [t, s]).filter(p => p[0] >= 6), col:DL.SER[0], w:2.6},{name:'limiar h = 5', pts:[[6,HC],[NT-1,HC]], col:DL.SER[3], dash:[6,4], w:1.8}], dur:2400})(api)}
  ],
  cards:{
    oque:'SICR (IFRS 9 e Res. CMN 4.966): o risco aumentou de forma significativa desde a originação? Aqui o sinal vem da trajetória da PD: nível, velocidade e aceleração, com derivadas robustas ao ruído e CUSUM.',
    intuicao:'Quando a PD acelera, o pior ainda não aconteceu, mas está a caminho. A aceleração avisa antes do nível, desde que a derivada seja suavizada e causal.',
    quando:'Alocação de estágio 2 com sinal precoce, monitoramento de safras, alertas de carteira e revisão de limites; complementa os limiares relativo e absoluto e o backstop de 30 dias.',
    limite:'Derivar amplifica ruído: sem suavização o sinal vira barulho. Janela longa atrasa, curta ruidosa; use apenas dados passados e valide os limiares em safras antigas.',
    custo:'O ajuste local é um filtro linear fixo: O(n·w) por contrato, vetorizável com janelas lag em Spark; o CUSUM é O(n) com estado de uma variável.'
  },
  refs:[
    {k:'paper', t:'IASB (2014). IFRS 9 Financial Instruments, seção 5.5 (redução ao valor recuperável).', u:'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/'},
    {k:'paper', t:'Page, E. S. (1954). Continuous Inspection Schemes. Biometrika, 41(1/2), 100–115.', u:'https://doi.org/10.1093/biomet/41.1-2.100'},
    {k:'paper', t:'Savitzky, A.; Golay, M. J. E. (1964). Smoothing and Differentiation of Data by Simplified Least Squares Procedures. Analytical Chemistry, 36(8), 1627–1639.', u:'https://doi.org/10.1021/ac60214a047'},
    {k:'paper', t:'Moustakides, G. V. (1986). Optimal Stopping Times for Detecting Changes in Distributions. Annals of Statistics, 14(4), 1379–1387.', u:'https://doi.org/10.1214/aos/1176350164'},
    {k:'paper', t:'Basel Committee on Banking Supervision (2015). Guidance on credit risk and accounting for expected credit losses.', u:'https://www.bis.org/bcbs/publ/d350.htm'}
  ],
  books:[]
});
})();
