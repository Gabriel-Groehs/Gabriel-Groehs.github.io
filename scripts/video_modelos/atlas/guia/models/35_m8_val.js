/* Validação e Risco de Modelo (guia, cap. 35) — validação de um modelo de PD de varejo com 7 graus (12.800 contratos, 609 defaults, 4,76%).
   Discriminação (ROC, AUC, Gini, KS), calibração (Hosmer–Lemeshow e binomial por grau), incerteza do AUC (Hanley–McNeil), estabilidade (PSI) e a decisão de governança.
   A tabela de graus (N, PD atribuída, defaults observados e a distribuição do desenvolvimento) é ILUSTRATIVA; os limites do scorecard são limites de política de exemplo.
   Tudo o mais sai das contas abaixo (conferido em Python). */
(function(){
const N = [1500,2400,3000,2600,1800,1000,500], PDG = [.003,.008,.018,.035,.07,.14,.28], DEF = [5,22,52,96,128,165,141];
const DEV = [.17,.22,.22,.18,.12,.06,.03], AUCDEV = .815;
const K = N.length, GOOD = N.map((n,i) => n-DEF[i]);
const NT = N.reduce((s,v) => s+v, 0), DT = DEF.reduce((s,v) => s+v, 0), GT = NT - DT;
/* ROC: do grau mais arriscado ao menos arriscado */
const FPR = [0], TPR = [0]; { let cb = 0, cg = 0; for (let i=K-1;i>=0;i--){ cb += DEF[i]; cg += GOOD[i]; TPR.push(cb/DT); FPR.push(cg/GT); } }
let AUC = 0; for (let i=0;i<K;i++) AUC += (FPR[i+1]-FPR[i])*(TPR[i+1]+TPR[i])/2;
const GINI = 2*AUC - 1;
/* KS: acumuladas do menos ao mais arriscado */
const CB = [0], CG = [0]; { let cb = 0, cg = 0; for (let i=0;i<K;i++){ cb += DEF[i]; cg += GOOD[i]; CB.push(cb/DT); CG.push(cg/GT); } }
const GAP = CB.map((v,i) => Math.abs(v-CG[i])), KS = Math.max(...GAP), KSI = GAP.indexOf(KS);
/* calibração */
const EXP = N.map((n,i) => n*PDG[i]), OBS = DEF.map((d,i) => d/N[i]);
const HL = DEF.reduce((s,d,i) => s + Math.pow(d-EXP[i],2)/(EXP[i]*(1-PDG[i])), 0);
const gammaP = (a, x) => { let s = 1/a, t = s; for (let n=1;n<400;n++){ t *= x/(a+n); s += t; if (Math.abs(t) < 1e-14*Math.abs(s)) break; } let lg = 0; { const g = [676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]; let z = a-1, x2 = .99999999999980993; g.forEach((c,i) => x2 += c/(z+i+1)); const t2 = z+g.length-.5; lg = .5*Math.log(2*Math.PI) + (z+.5)*Math.log(t2) - t2 + Math.log(x2); } return s*Math.exp(-x + a*Math.log(x) - lg); };
const PHL = 1 - gammaP(K/2, HL/2);
const ZG = DEF.map((d,i) => (d-EXP[i])/Math.sqrt(EXP[i]*(1-PDG[i])));
const lgm = [0]; for (let i=1;i<=N[0];i++) lgm[i] = lgm[i-1] + Math.log(i);
const tailB = (n, p, d) => { let s = 0; for (let k=d;k<=n;k++) s += Math.exp(lgm[n]-lgm[k]-lgm[n-k]+k*Math.log(p)+(n-k)*Math.log(1-p)); return s; };
const PG6 = tailB(N[5], PDG[5], DEF[5]);
const CIO = OBS.map((o,i) => 1.96*Math.sqrt(o*(1-o)/N[i]));
/* Hanley–McNeil */
const Q1 = AUC/(2-AUC), Q2 = 2*AUC*AUC/(1+AUC);
const SE = Math.sqrt((AUC*(1-AUC) + (DT-1)*(Q1-AUC*AUC) + (GT-1)*(Q2-AUC*AUC))/(DT*GT));
const LO = AUC - 1.96*SE, HI = AUC + 1.96*SE;
/* PSI */
const CUR = N.map(n => n/NT), CON = CUR.map((c,i) => (c-DEV[i])*Math.log(c/DEV[i])), PSI = CON.reduce((s,v) => s+v, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const LC = ['#2f9e6b','#e0891f','#c2416b'];
const TESTS = [['Gini', f(GINI,3), '≥ 0,50', GINI >= .5 ? 0 : 2], ['KS', pc(KS), '≥ 35%', KS >= .35 ? 0 : 2], ['AUC (IC inf.)', f(LO,3), '≥ 0,75', LO >= .75 ? 0 : 2],
  ['HL (p)', pc(PHL), '≥ 5%', PHL >= .05 ? 0 : 2], ['grau 6 (p)', pc(PG6), '≥ 5%', PG6 >= .05 ? 0 : 1], ['PSI', f(PSI,3), '< 0,10', PSI < .1 ? 0 : 2]];
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'val', name:'Validação de Modelos', full:'Discriminação, calibração, estabilidade e governança na validação de um modelo de PD',
  year:1982, authors:'J. Hanley & B. McNeil · D. Hosmer & S. Lemeshow · E. DeLong et al.', venue:'Radiology (1982) · Communications in Statistics (1980) · Biometrics (1988)',
  fam:'m8', tipo:'rep', apps:['tab'],
  summary:'Um modelo de PD com 7 graus tem AUC de 0,807 (Gini 0,615) e KS de 47,8%. O teste agregado de calibração passa (p = 53%), mas o grau 6 subestima o risco: aprovado, com ressalva.',
  diaTitle:'curva ROC e Gini, KS, calibração por grau, intervalo do AUC, PSI e scorecard de validação',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0 ROC */
    const X0 = v => 85 + v*160, Y0 = v => 190 - v*120;
    /* P1 KS */
    const X1 = i => 355 + i*250/K, Y1 = v => 190 - v*115;
    /* P2 calibração log-log */
    const lo = Math.log10(.2), hi = Math.log10(40);
    const X2 = v => 372 + (Math.log10(v)-lo)/(hi-lo)*218, Y2 = v => 190 - (Math.log10(v)-lo)/(hi-lo)*118;
    /* P3 AUC */
    const X3 = a => 40 + (a-.70)/.20*250;
    /* P4 PSI */
    const pairs = []; for (let i=0;i<K;i++) pairs.push(DEV[i], CUR[i]);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'CURVA ROC · AUC E GINI',s:0,n:0,hot:[0]})}
    ${hline(85,245,190,0)}${D.curve(`M85 190 L85 70`,{s:0,n:0,w:1.3,col:'#7d8b9b'})}
    ${D.curve(`M${X0(0)} ${Y0(0)} L${X0(1)} ${Y0(1)}`,{c:'dash',s:0,n:0,w:1.2})}
    ${D.curve(path(FPR.map((v,i) => [X0(v), Y0(TPR[i])])),{s:0,n:0,w:2.8})}
    ${FPR.map((v,i) => i && i<K ? dot(X0(v), Y0(TPR[i]), 0, 3.5, undefined, [0]) : '').join('')}
    ${D.txt(X0(.55),Y0(.48)+16,'AUC = '+f(AUC,3),{c:'tmb',a:'start',s:0,n:0,hot:[0],size:12})}
    ${D.txt(X0(.5),204,'taxa de falsos positivos (bons)',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(76,130,'maus',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(165,224,'7 graus = 7 cortes · bons '+fi(GT)+' · maus '+DT,{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,241,'AUC = Σ trapézios = '+f(AUC,3),{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,258,'Gini = 2 · AUC − 1 = '+f(GINI,3),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,272,'AUC = P(escore mau > escore bom)',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'KS · DISTRIBUIÇÕES ACUMULADAS',s:1,n:1,hot:[1]})}
    ${hline(355,605,190,1)}
    ${D.curve(path(CG.map((v,i) => [X1(i), Y1(v)])),{s:1,n:1,w:2.4,col:'#7d8b9b'})}
    ${D.curve(path(CB.map((v,i) => [X1(i), Y1(v)])),{s:1,n:1,w:2.8})}
    ${D.curve(`M${X1(KSI).toFixed(1)} ${Y1(CG[KSI]).toFixed(1)} L${X1(KSI).toFixed(1)} ${Y1(CB[KSI]).toFixed(1)}`,{s:1,n:1,w:3,col:'#c2416b'})}
    ${D.txt(X1(KSI)+8,Y1(CB[KSI])+16,'KS = '+pc(KS),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5,fill:'#c2416b'})}
    ${D.txt(X1(2)+4,Y1(CG[2])-8,'bons',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(X1(5)+4,Y1(CB[5])+16,'maus',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:10.5})}
    ${Array.from({length:K}, (_,i) => D.txt(X1(i+1),204,'g'+(i+1),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(480,222,'% acumulado de cada grupo, do menor ao maior risco',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,240,'KS = máx |F_mau − F_bom|, no grau 4',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,257,f(CG[KSI]*100,1)+'% dos bons × '+f(CB[KSI]*100,1)+'% dos maus',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,271,'mede onde a separação é máxima',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CALIBRAÇÃO POR GRAU',s:2,n:2,hot:[2]})}
    ${D.txt(795,56,'taxa observada ± IC 95% × PD atribuída (log)',{c:'t2',s:2,n:2,size:10})}
    ${hline(676,894,190,2)}
    ${D.curve(`M${X2(.2)+304-0} ${Y2(.2).toFixed(1)} L${X2(40)+304} ${Y2(40).toFixed(1)}`,{c:'dash',s:2,n:2,w:1.3})}
    ${PDG.map((p,i) => { const x = X2(100*p)+304, o = 100*OBS[i], lo_ = Math.max(.2, o-100*CIO[i]), hi_ = o+100*CIO[i], bad = i===5; return D.curve(`M${x.toFixed(1)} ${Y2(lo_).toFixed(1)} L${x.toFixed(1)} ${Y2(hi_).toFixed(1)}`,{s:2,n:2,w:1.6,col:bad?'#c2416b':undefined}) + dot(x, Y2(o), 2, bad?5:3.5, bad?'#c2416b':undefined, bad?[2]:[]) + D.txt(x+6,Y2(o)+(bad?14:(i===0?-6:12)),'g'+(i+1),{c:bad?'tmb':'tm',a:'start',s:2,n:2,size:10,hot:bad?[2]:[]}); }).join('')}
    ${D.txt(795,206,'diagonal = calibrado · PD de 0,3% a 28%',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,224,'HL = Σ(D−E)²/[E(1−PD)] = '+f(HL,2)+' · p = '+pc(PHL),{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,242,'grau 6: '+pc(OBS[5])+' × '+pc(PDG[5])+' (z = '+f(ZG[5],2)+')',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,260,'binomial g6: p = '+pc(PG6)+' · agregado passa',{c:'t2',s:2,n:2,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'AUC · INTERVALO DE HANLEY–MCNEIL',s:3,n:3,hot:[3]})}
    ${hline(40,290,430,3)}
    ${[.70,.75,.80,.85,.90].map(a => D.curve(`M${X3(a).toFixed(1)} 426 L${X3(a).toFixed(1)} 434`,{s:3,n:3,w:1.1}) + D.txt(X3(a),448,f(a,2),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.curve(`M${X3(LO).toFixed(1)} 400 L${X3(HI).toFixed(1)} 400`,{s:3,n:3,w:7,col:'var(--bc)',op:.35})}
    ${D.curve(`M${X3(LO).toFixed(1)} 392 L${X3(LO).toFixed(1)} 408`,{s:3,n:3,w:2})}${D.curve(`M${X3(HI).toFixed(1)} 392 L${X3(HI).toFixed(1)} 408`,{s:3,n:3,w:2})}
    ${dot(X3(AUC), 400, 3, 5.5, undefined, [3])}
    ${D.txt(X3(AUC)-4,376,'AUC '+f(AUC,3),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(X3(LO)-3,420,f(LO,3),{c:'tm',a:'end',s:3,n:3,size:10.5})}${D.txt(X3(HI)+3,420,f(HI,3),{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${D.curve(`M${X3(.75).toFixed(1)} 338 L${X3(.75).toFixed(1)} 430`,{c:'dash',s:3,n:3,w:1.3,col:'#c2416b'})}
    ${D.txt(X3(.75)-4,350,'piso 0,75',{c:'tm',a:'end',s:3,n:3,size:10.5})}
    ${D.curve(`M${X3(AUCDEV).toFixed(1)} 378 L${X3(AUCDEV).toFixed(1)} 392`,{c:'dash',s:3,n:3,w:1.1})}
    ${D.txt(X3(AUCDEV)+4,376,'desenv. '+f(AUCDEV,3),{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.txt(165,326,'AUC de validação com IC de 95%',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,478,'SE² = [A(1−A) + (n₁−1)(Q₁−A²) + …]/n₁n₂',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,497,'SE = '+f(SE,4)+' ('+DT+' maus · '+fi(GT)+' bons)',{c:'tmb',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,516,'IC95% = ['+f(LO,3)+'; '+f(HI,3)+'] · acima do piso',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,534,'0,815 do desenvolvimento está dentro do IC',{c:'t2',s:3,n:3,size:10.5})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'ESTABILIDADE · PSI POR GRAU',s:4,n:4,hot:[4]})}
    ${hline(355,605,450,4)}
    ${D.bars({x:355,y:340,w:250,h:110,vals:pairs,max:.26,gap:2,s:4,n:4,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${Array.from({length:K}, (_,i) => D.txt(355+(i+.5)*250/K,464,'g'+(i+1),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,326,'cinza: desenvolvimento · cor: validação (% de contratos)',{c:'t2',s:4,n:4,size:10})}
    ${D.txt(480,490,'PSI = Σ(aⱼ − eⱼ)·ln(aⱼ/eⱼ) = '+f(PSI,3),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,507,'< 0,10: população estável',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,524,'maior contribuição: g1 ('+f(CON[0],3)+')',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,541,'estabilidade ≠ acerto: veja a calibração',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'SCORECARD DE VALIDAÇÃO',s:5,n:5,hot:[5]})}
    ${['teste','resultado','limite'].map((h,i) => D.txt([676,828,884][i],338,h,{c:'tm',a:i?'end':'start',s:5,n:5,size:10.5})).join('')}
    ${hline(668,926,344,5)}
    ${TESTS.map((r,j) => { const y = 366 + j*24; return D.txt(676,y,r[0],{c:'t2',a:'start',s:5,n:5,size:11}) + D.txt(828,y,r[1],{c:r[3]?'tmb':'t2',a:'end',s:5,n:5,hot:r[3]?[5]:[],size:11}) + D.txt(884,y,r[2],{c:'tm',a:'end',s:5,n:5,size:10.5}) + dot(912,y-4,5,6,LC[r[3]],[5]); }).join('')}
    ${hline(668,926,490,5)}
    ${D.txt(795,512,'aprovado, com ressalva no grau 6',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,529,'recalibrar g6 · monitorar mensal',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,545,'limites de política ilustrativos',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Curva ROC e Gini', d:'$AUC=\\sum\\tfrac{\\Delta f\\,(t_i+t_{i+1})}{2}$', cap:'Ordenando os 12.800 contratos pelos 7 graus, a curva ROC mostra a fração de maus (609) captada para cada fração de bons. A área é AUC = 0,807, e o Gini, 2·AUC − 1, é 0,615.',
      ex:'\\text{Gini}=2\\cdot'+tx(AUC,3)+'-1='+tx(GINI,3)},
    {t:'KS', d:'$KS=\\max|F_{mau}-F_{bom}|$', cap:'O KS é a maior distância entre as distribuições acumuladas de maus e de bons por grau. Aqui ocorre no grau 4: 76,5% dos bons contra 28,7% dos maus, KS = 47,8%.',
      ex:'KS='+tx(CG[KSI],3)+'-'+tx(CB[KSI],3)+'='+tx(KS,3)},
    {t:'Calibração', d:'$HL=\\sum\\tfrac{(D-E)^2}{E(1-PD)}$', cap:'Discriminar não é acertar a PD. O teste de Hosmer–Lemeshow agregado passa (HL = 6,06, p = 53,2%), mas o grau 6 tem 16,5% de default contra 14,0% atribuídos: z = 2,28, p = 1,4%.',
      ex:'z_{g6}=\\tfrac{165-140}{\\sqrt{140\\cdot0{,}86}}='+tx(ZG[5],2)},
    {t:'Incerteza do AUC', d:'$AUC\\pm1{,}96\\,SE$', cap:'O AUC de uma amostra tem erro. Pela fórmula de Hanley–McNeil, SE = 0,0108 e o intervalo de 95% é 0,786 a 0,828: acima do piso de 0,75, e o 0,815 do desenvolvimento cabe nele.',
      ex:'IC_{95}=['+tx(LO,3)+';\\,'+tx(HI,3)+']'},
    {t:'Estabilidade', d:'$\\sum(a_j-e_j)\\ln\\tfrac{a_j}{e_j}$', cap:'O PSI compara a população atual por grau com a do desenvolvimento. Com PSI = 0,039, abaixo de 0,10, a população é estável, e a maior contribuição vem do grau 1 (0,020).',
      ex:'PSI='+tx(PSI,3)+'<0{,}10'},
    {t:'Governança', d:'regras do scorecard', cap:'A decisão junta os testes a limites de política: cinco passam e o grau 6 falha na calibração. O modelo é aprovado com ressalva: recalibrar o grau 6 e manter o monitoramento mensal.',
      ex:'5\\ \\text{de}\\ 6\\ \\text{testes passam}', ms:5400}
  ],
  fm:[
    {n:0, tex:'AUC=\\sum_i\\tfrac{(f_{i+1}-f_i)(t_{i+1}+t_i)}{2},\\ \\ Gini=2\\,AUC-1', lbl:'área sob a curva ROC e coeficiente de Gini'},
    {n:1, tex:'KS=\\max_s\\big|F_{mau}(s)-F_{bom}(s)\\big|', lbl:'estatística de Kolmogorov–Smirnov'},
    {n:2, tex:'HL=\\sum_{g}\\dfrac{(D_g-E_g)^{2}}{E_g(1-PD_g)}\\sim\\chi^2_{G}', lbl:'Hosmer–Lemeshow por grau (g.l. = G na validação)'},
    {n:3, tex:'SE^{2}=\\dfrac{A(1-A)+(n_1-1)(Q_1-A^2)+(n_2-1)(Q_2-A^2)}{n_1n_2}', lbl:'erro-padrão do AUC (Hanley–McNeil)'},
    {n:4, tex:'PSI=\\sum_j(a_j-e_j)\\ln\\tfrac{a_j}{e_j}', lbl:'índice de estabilidade populacional'},
    {n:5, tex:'Gini\\ge0{,}5,\\ KS\\ge35\\%,\\ PSI<0{,}10', lbl:'aprovação: todos os testes dentro dos limites de política'}
  ],
  charts:[
    {name:'Curva ROC do modelo', prov:'calc', note:'Curva ROC obtida dos 7 graus (12.800 contratos, 609 defaults), contra o acaso. A área é 0,807 e o Gini, 0,615. Cada ponto é o corte em um grau.',
      fn: api => {
        const pts = FPR.map((v,i) => [Math.round(100*v*10)/10, Math.round(100*TPR[i]*10)/10]);
        return DL.C.lines({xmin:0, xmax:100, ymin:0, ymax:100, xl:'falsos positivos: bons classificados como maus (%)', yl:'verdadeiros positivos: maus (%)', xt:[0,20,40,60,80,100], yt:[0,20,40,60,80,100], xf:v => String(v), tf:v => api.nf(v,1)+'%',
          series:[{name:'modelo (AUC '+f(AUC,3)+')', pts, col:DL.SER[0], w:2.8},{name:'acaso (AUC 0,5)', pts:[[0,0],[100,100]], col:DL.SER[5], w:2, dash:[5,4]}], dur:2400})(api);
      }},
    {name:'Calibração por grau', prov:'calc', note:'Taxa de default observada por grau contra a PD atribuída, em %. O grau 6 (16,5% contra 14,0%) é o único cujo intervalo de 95% deixa de cobrir a PD atribuída.',
      fn: api => {
        const A = PDG.map((p,i) => [100*p, 100*p]), B = PDG.map((p,i) => [100*p, 100*OBS[i]]);
        return DL.C.lines({xmin:0, xmax:30, ymin:0, ymax:30, xl:'PD atribuída (%)', yl:'taxa observada (%)', xt:[0,5,10,15,20,25,30], yt:[0,5,10,15,20,25,30], xf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'calibrado (diagonal)', pts:[[0,0],[30,30]], col:DL.SER[5], w:2, dash:[5,4]},{name:'observado por grau', pts:B, col:DL.SER[4], w:2.6}], marks:[{x:14, label:'g6'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Confere se um modelo de risco serve ao uso: se ordena bem (ROC, Gini, KS), se acerta o nível (calibração), se é estável e se a governança aceita o resultado.',
    intuicao:'Ordenar bem não basta: um modelo pode separar maus de bons e errar o nível da PD. Por isso a validação mede discriminação, calibração e estabilidade juntas.',
    quando:'Validação independente (SR 11-7, Resolução 4.557), revalidação periódica e antes de usar um modelo novo em provisão ou capital.',
    limite:'Poucos defaults dão IC largo; o teste agregado de calibração esconde graus ruins; limites de política são convenções, não verdades estatísticas.',
    custo:'Baixo para as métricas; alto no esforço de governança, documentação e desafio independente, que costuma pesar mais que a conta.'
  },
  refs:[
    {k:'paper', t:'Hanley, J. A.; McNeil, B. J. (1982). The meaning and use of the area under a receiver operating characteristic (ROC) curve. Radiology, 143(1), 29–36.', u:'https://doi.org/10.1148/radiology.143.1.7063747'},
    {k:'paper', t:'Hosmer, D. W.; Lemeshow, S. (1980). Goodness of fit tests for the multiple logistic regression model. Communications in Statistics, Theory and Methods, 9(10), 1043–1069.', u:'https://doi.org/10.1080/03610928008827941'},
    {k:'paper', t:'DeLong, E. R.; DeLong, D. M.; Clarke-Pearson, D. L. (1988). Comparing the areas under two or more correlated receiver operating characteristic curves: a nonparametric approach. Biometrics, 44(3), 837–845.', u:'https://doi.org/10.2307/2531595'},
    {k:'read', t:'Federal Reserve; OCC (2011). SR 11-7: Supervisory guidance on model risk management.'}
  ],
  books:[]
});
})();
