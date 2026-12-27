/* Estatística Não Paramétrica (guia, cap. 16) — estatísticas de postos no crédito: Mann–Whitney, AUC, KS e teste de permutação.
   Amostra didática de 20 tomadores (14 bons, 6 maus) com escore de risco (0 a 100; maior = mais arriscado).
   Tudo sai das contas abaixo: postos, U = R1 − n1(n1+1)/2, AUC = U/(n1 n0), KS das distribuições empíricas,
   distribuição EXATA de U sob H0 (as C(20,6) = 38.760 atribuições, por programação dinâmica) e ligação binormal.
   Conferido em Python (itertools): U = 64, AUC = 0,7619, KS = 0,4762 em s = 45, p exato = 1.468/38.760 = 0,0379. */
(function(){
const BOM = [12,18,22,25,31,34,38,41,45,52,58,63,70,77], MAU = [36,47,55,64,72,86];
const n0 = BOM.length, n1 = MAU.length, N = n0 + n1;
const ALL = BOM.map(v => ({v, m:0})).concat(MAU.map(v => ({v, m:1}))).sort((a,b) => a.v - b.v);
ALL.forEach((o,i) => o.r = i + 1);
const RM = ALL.filter(o => o.m).map(o => o.r), R1 = RM.reduce((x,y) => x+y, 0);
const U = R1 - n1*(n1+1)/2, NP = n1*n0, AUC = U/NP, GINI = 2*AUC - 1;
const CNT = MAU.map(m => BOM.filter(b => b < m).length);
/* ECDFs e KS */
const Fb = s => BOM.filter(v => v <= s).length/n0, Fm = s => MAU.filter(v => v <= s).length/n1;
let KS = 0, SKS = 0; ALL.forEach(o => { const g = Math.abs(Fb(o.v) - Fm(o.v)); if (g > KS + 1e-12){ KS = g; SKS = o.v; } });
const KCRIT = 1.358*Math.sqrt((n0+n1)/(n0*n1));
/* distribuição exata de U sob H0: número de subconjuntos de tamanho n1 de {1..N} com cada soma de postos */
const WAYS = (() => { const w = Array.from({length:n1+1}, () => new Float64Array(N*(N+1)/2+1)); w[0][0] = 1;
  for (let k=1;k<=N;k++) for (let j=n1;j>=1;j--) for (let s=N*(N+1)/2;s>=k;s--) w[j][s] += w[j-1][s-k]; return w[n1]; })();
const OFF = n1*(n1+1)/2, UMAX = NP;
const DU = Array.from({length:UMAX+1}, (_,u) => WAYS[u+OFF]);
const TOT = DU.reduce((x,y) => x+y, 0), GE = DU.slice(U).reduce((x,y) => x+y, 0), PV = GE/TOT;
const MU = NP/2, SDU = Math.sqrt(NP*(N+1)/12), ZU = (U - MU)/SDU;
/* binormal */
const erf = x => { const t = 1/(1+.3275911*Math.abs(x)), y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - .284496736)*t + .254829592)*t*Math.exp(-x*x); return x >= 0 ? y : -y; };
const Phi = x => .5*(1 + erf(x/Math.SQRT2));
const PhiInv = p => { let lo = -8, hi = 8; for (let i=0;i<80;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const DH = Math.SQRT2*PhiInv(AUC), KSB = 2*Phi(DH/2) - 1;
const aucD = d => Phi(d/Math.SQRT2), ksD = d => 2*Phi(d/2) - 1;
/* escada ROC: do escore mais alto para o mais baixo */
const ROC = (() => { const p = [[0,0]]; let x = 0, y = 0; ALL.slice().reverse().forEach(o => { if (o.m) y += 1/n1; else x += 1/n0; p.push([x,y]); }); return p; })();
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const ki = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const kt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '{.}');
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'np', name:'Não Paramétrica', full:'Postos, AUC, KS e permutação: a estatística U de Mann–Whitney', year:1947,
  authors:'Henry B. Mann & Donald R. Whitney', venue:'Annals of Mathematical Statistics',
  fam:'m4', tipo:'sup', apps:['tab'],
  summary:'Um escore de crédito só precisa ordenar: a AUC é a estatística U de Mann–Whitney. Com 6 maus e 14 bons, U = 64 dá AUC 0,762, e o teste de permutação exato dispensa qualquer hipótese de distribuição.',
  diaTitle:'postos, estatística U, curva ROC, KS e teste de permutação exato',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const cell = (x, y, w, h, c, o) => `<g class="bx ${c}" ${D.dat(o)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></g>`;
    /* P1: postos */
    const P1 = ALL.map((o,i) => { const row = i < 10 ? 0 : 1, col = i % 10, x = 34 + col*26.5, y = 62 + row*56;
      return cell(x, y, 24, 44, o.m ? 'gold' : 'soft', {s:0, n:0, hot:o.m ? [0] : []})
        + D.txt(x+12, y+16, String(o.r), {c:'tm', s:0, n:0, size:10.5}) + D.txt(x+12, y+36, String(o.v), {c:'tmb', s:0, n:0, size:12, hot:o.m ? [0] : []}); }).join('');
    /* P2: contagem U */
    const ux = 412, uu = 11.5, uy = i => 62 + i*22;
    /* P3: ROC */
    const RX = x => 690 + 200*x, RY = y => 200 - 140*y;
    /* P4: ECDF */
    const EX = s => 48 + 2.4*s, EY = F => 480 - 120*F;
    const ecdf = (arr, n) => { const s = arr.slice().sort((a,b) => a-b); let d = `M${EX(0)} ${EY(0)}`, c = 0;
      s.forEach(v => { d += ` L${EX(v).toFixed(1)} ${EY(c/n).toFixed(1)} L${EX(v).toFixed(1)} ${EY((c+1)/n).toFixed(1)}`; c++; });
      return d + ` L${EX(100)} ${EY(1)}`; };
    /* P5: permutação */
    const NB = 43, BIN = Array.from({length:NB}, (_,i) => (DU[2*i] || 0) + (DU[2*i+1] || 0)), bmax = Math.max(...BIN);
    const bw = (250 - .6*(NB-1))/NB, PX = u => 356 + (u/2)*(bw+.6) + bw/2;
    /* P6: binormal */
    const BX = d => 690 + d*70, BY = v => 460 - 110*v;
    const dpts = fn => 'M' + Array.from({length:61}, (_,i) => { const d = i*.05; return BX(d).toFixed(1) + ' ' + BY(fn(d)).toFixed(1); }).join(' L');
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'ESCORES E POSTOS · 20 TOMADORES',s:0,n:0,hot:[0]})}
    ${P1}
    ${D.txt(165,186,'em cima: posto · embaixo: escore',{c:'t2',s:0,n:0,size:11})}
    ${cell(34,198,14,12,'gold',{s:0,n:0,hot:[]})}${D.txt(54,208,'mau (default)',{c:'tm',a:'start',s:0,n:0,size:11})}${cell(150,198,14,12,'soft',{s:0,n:0,hot:[]})}${D.txt(170,208,'bom',{c:'tm',a:'start',s:0,n:0,size:11})}
    ${D.txt(165,230,'postos dos maus: '+RM.join(' '),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,248,'R'+sb('','1')+' = '+R1+' · n'+sb('','1')+' = '+n1+' maus, n'+sb('','0')+' = '+n0+' bons',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(165,266,'o escore só entra pela ordem',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'U DE MANN–WHITNEY · MAU × BOM',s:1,n:1,hot:[1]})}
    ${D.txt(350,54,'mau',{c:'tm',a:'start',s:1,n:1,size:10.5})}${D.txt(ux,54,'bons com escore menor',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${MAU.map((m,i) => D.txt(350,uy(i)+10,String(m),{c:'tmb',a:'start',s:1,n:1,size:11.5}) + `<rect class="grx" x="${ux}" y="${uy(i)}" width="${(CNT[i]*uu).toFixed(1)}" height="12" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:1,n:1,hot:[1]})}/>` + D.txt(ux+CNT[i]*uu+6,uy(i)+10,String(CNT[i]),{c:'tmb',a:'start',s:1,n:1,size:11.5})).join('')}
    ${D.curve(`M${ux} 56 L${ux} 188`,{s:1,n:1,col:'#7d8b9b',w:1.2})}
    ${D.txt(480,210,'U = R'+sb('','1')+' − n'+sb('','1')+'(n'+sb('','1')+'+1)/2 = '+R1+' − '+(n1*(n1+1)/2)+' = '+U,{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,228,'Σ das barras = '+CNT.join('+')+' = '+U+' de '+NP+' pares',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(480,246,'AUC = U / (n'+sb('','1')+'n'+sb('','0')+') = '+U+'/'+NP+' = '+f(AUC,3),{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,264,'Gini = 2·AUC − 1 = '+f(GINI,3),{c:'t2',s:1,n:1,hot:[1]})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CURVA ROC EM ESCADA',s:2,n:2,hot:[2]})}
    <path d="${path(ROC.concat([[1,0]]).map(p => [RX(p[0]), RY(p[1])]))} Z" fill="var(--bc)" fill-opacity=".16" ${D.dat({s:2,n:2})}/>
    ${hline(690,890,200,2)}${hline(690,690,60,2)}
    ${D.curve(`M690 60 L690 200`,{s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${D.curve(`M${RX(0)} ${RY(0)} L${RX(1)} ${RY(1)}`,{c:'dash',s:2,n:2,w:1.3})}
    ${D.curve(path(ROC.map(p => [RX(p[0]), RY(p[1])])),{s:2,n:2,w:2.6})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(684,RY(v)+4,t,{c:'tm',a:'end',s:2,n:2,size:10}) + D.txt(RX(v),214,t,{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(692,52,'TPR: maus capturados',{c:'t2',a:'start',s:2,n:2,size:11})}
    ${D.txt(790,230,'FPR: bons classificados como maus',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,248,'área = AUC = '+f(AUC,3)+' · aleatório: 0,5',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,266,'cada mau sobe 1/'+n1+' · cada bom avança 1/'+n0,{c:'t2',s:2,n:2,hot:[2]})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'KS · ECDF DE BONS E MAUS',s:3,n:3,hot:[3]})}
    ${D.curve(`M38 336 L56 336`,{s:3,n:3,col:DL.SER[0],w:2.6})}${D.txt(62,340,'bons',{c:'tm',a:'start',s:3,n:3,size:11})}
    ${D.curve(`M118 336 L136 336`,{s:3,n:3,col:DL.SER[4],w:2.6})}${D.txt(142,340,'maus',{c:'tm',a:'start',s:3,n:3,size:11})}
    ${hline(44,292,480,3)}${D.curve(`M48 360 L48 480`,{s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(42,EY(v)+4,t,{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${D.curve(ecdf(BOM,n0),{s:3,n:3,col:DL.SER[0],w:2.4})}${D.curve(ecdf(MAU,n1),{s:3,n:3,col:DL.SER[4],w:2.4})}
    ${D.curve(`M${EX(SKS)} ${EY(Fm(SKS))} L${EX(SKS)} ${EY(Fb(SKS))}`,{s:3,n:3,w:3.2})}
    <g class="bx" ${D.dat({s:3,n:3})}><circle cx="${EX(SKS)}" cy="${EY(Fm(SKS))}" r="4.5"/><circle cx="${EX(SKS)}" cy="${EY(Fb(SKS))}" r="4.5"/></g>
    ${D.txt(EX(SKS)+9,EY((Fb(SKS)+Fm(SKS))/2)+4,'KS',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}
    ${[0,25,50,75,100].map(s => D.txt(EX(s),495,String(s),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(170,510,'escore de risco s',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,528,'KS = máx |F'+sb('','b')+' − F'+sb('','m')+'| = '+f(KS,3),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,545,'crítico 5%: 1,358·√(20/84) = '+f(KCRIT,3),{c:'t2',s:3,n:3,hot:[3]})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PERMUTAÇÃO EXATA · U SOB H₀',s:4,n:4,hot:[4]})}
    ${hline(354,608,452,4)}
    ${D.bars({x:356,y:348,w:250,h:104,vals:BIN,max:bmax,gap:.6,s:4,n:4,cols:i => (2*i+1 >= U ? 'var(--bc)' : '#b7c0cb')})}
    ${D.curve(`M${PX(U).toFixed(1)} 340 L${PX(U).toFixed(1)} 452`,{c:'dash',s:4,n:4,w:1.5})}
    ${D.txt(PX(U)+4,340,'U = '+U,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${[0,MU,UMAX].map(u => D.txt(PX(u),466,String(u),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,482,'U* de cada atribuição de rótulos',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,502,'p = #{U* ≥ '+U+'} / C(20,6)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,520,ki(GE)+' / '+ki(TOT)+' = '+f(PV,4)+' (exato)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,538,'normal: z = '+f(ZU,2)+' · média '+MU+', dp '+f(SDU,1),{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'DISCRIMINAÇÃO · AUC E KS × d',s:5,n:5,hot:[5]})}
    ${hline(688,900,460,5)}${D.curve(`M690 350 L690 460`,{s:5,n:5,col:'#7d8b9b',w:1.2})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(684,BY(v)+4,t,{c:'tm',a:'end',s:5,n:5,size:10})).join('')}
    ${[0,1,2,3].map(d => D.txt(BX(d),474,String(d),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.curve(dpts(aucD),{s:5,n:5,col:DL.SER[0],w:2.4})}${D.curve(dpts(ksD),{s:5,n:5,col:DL.SER[4],w:2.4})}
    ${D.txt(BX(3)-2,BY(aucD(3))-6,'AUC',{c:'tmb',a:'end',s:5,n:5,size:11})}${D.txt(BX(3)-2,BY(ksD(3))+14,'KS',{c:'tmb',a:'end',s:5,n:5,size:11})}
    ${D.curve(`M${BX(DH).toFixed(1)} 350 L${BX(DH).toFixed(1)} 460`,{c:'dash',s:5,n:5,w:1.3})}
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${BX(DH).toFixed(1)}" cy="${BY(AUC).toFixed(1)}" r="4.5"/><circle cx="${BX(DH).toFixed(1)}" cy="${BY(KSB).toFixed(1)}" r="4.5"/></g>
    ${D.txt(BX(DH)+8,BY(AUC)-4,f(AUC,3),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}${D.txt(BX(DH)+8,BY(KSB)+14,f(KSB,3),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,342,'d = separação (desvios-padrão)',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,492,'AUC = Φ(d/√2) · KS = 2Φ(d/2) − 1',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,510,'AUC '+f(AUC,3)+' ⇒ d = '+f(DH,2)+' ⇒ KS binormal '+f(KSB,3),{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(795,528,'KS empírico '+f(KS,3)+': 20 casos oscilam',{c:'t2',s:5,n:5})}
    ${D.txt(795,544,'ordem, não o nível das PDs',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Postos dos escores', d:'$R_i$: a ordem, não o valor', cap:'Escore de crédito tem escala arbitrária, então só a ordem importa. Com 20 tomadores, 6 maus e 14 bons, os maus ocupam os postos '+RM.slice(0,-1).join(', ')+' e '+RM[n1-1]+', que somam R₁ = '+R1+'.',
      ex:'R_1=7+11+13+16+18+20='+R1},
    {t:'U de Mann–Whitney', d:'$U=R_1-n_1(n_1+1)/2$', cap:`U conta, para cada mau, quantos bons têm escore menor: ${CNT.slice(0,-1).join(', ')} e ${CNT[n1-1]}, soma ${U} de ${NP} pares. A AUC é U/(n₁n₀) = ${f(AUC,3)} e o Gini, 2·AUC − 1 = ${f(GINI,3)}.`,
      ex:'U='+R1+'-'+(n1*(n1+1)/2)+'='+U+';\\ \\ \\mathrm{AUC}=\\tfrac{'+U+'}{'+NP+'}='+tx(AUC,3)},
    {t:'Curva ROC', d:'$\\mathrm{AUC}=\\text{área}$', cap:`Do escore mais alto ao mais baixo, cada mau sobe a curva 1/${n1} e cada bom a move 1/${n0} para a direita. A área sob a escada é exatamente a AUC: ${f(AUC,3)}, contra 0,5 de um escore aleatório.`,
      ex:'\\tfrac{'+CNT.join('+')+'}{'+n0+'\\cdot'+n1+'}='+tx(AUC,3)},
    {t:'KS do crédito', d:'$KS=\\max_s|F_b-F_m|$', cap:`O KS é a maior distância entre as acumuladas de bons e maus: em s = ${SKS}, ${f(100*Fb(SKS),1)}% dos bons e ${f(100*Fm(SKS),1)}% dos maus estão abaixo. Com 20 casos, ${f(KS,3)} fica abaixo do crítico de 5% (${f(KCRIT,3)}).`,
      ex:'KS=\\tfrac{9}{14}-\\tfrac{1}{6}='+tx(KS,3)+'\\lt'+tx(KCRIT,3)},
    {t:'Teste de permutação', d:'$p=\\#\\{U^*\\ge U\\}/\\tbinom{20}{6}$', cap:`Sob H₀ os rótulos são trocáveis: das C(20, 6) = ${ki(TOT)} atribuições, ${ki(GE)} têm U ≥ ${U}, então p = ${f(PV,3)}. O teste é exato, sem supor normalidade, e rejeita H₀ a 5%, ao contrário do KS.`,
      ex:'p=\\tfrac{'+kt(GE)+'}{'+kt(TOT)+'}='+tx(PV,4)},
    {t:'Só discriminação', d:'$\\mathrm{AUC}=\\Phi(d/\\sqrt2)$', cap:`No modelo binormal de variâncias iguais, AUC = Φ(d/√2) e KS = 2Φ(d/2) − 1. A AUC de ${f(AUC,3)} implica d = ${f(DH,2)} e KS = ${f(KSB,3)}. Nenhum dos dois diz se as PDs estão no nível certo.`,
      ex:'d=\\sqrt2\\,\\Phi^{-1}('+tx(AUC,3)+')='+tx(DH,2)+';\\ \\ KS='+tx(KSB,3), ms:5400}
  ],
  fm:[
    {n:0, tex:'R_i=\\#\\{j:\\ s_j\\le s_i\\},\\qquad R_1=\\sum_{i\\in\\text{maus}}R_i', lbl:'posto do escore e soma dos postos dos maus'},
    {n:1, tex:'U=R_1-\\frac{n_1(n_1+1)}{2}', lbl:'estatística de Mann–Whitney'},
    {n:1, tex:'\\mathrm{AUC}=\\frac{U}{n_1n_0},\\qquad \\mathrm{Gini}=2\\,\\mathrm{AUC}-1', lbl:'AUC e Gini a partir de U'},
    {n:2, tex:'\\mathrm{AUC}=\\Pr(S_{\\text{mau}}>S_{\\text{bom}})+\\tfrac12\\Pr(S_{\\text{mau}}=S_{\\text{bom}})', lbl:'área da escada ROC: ordena um par sorteado'},
    {n:3, tex:'KS=\\max_s\\big|F_{\\text{bom}}(s)-F_{\\text{mau}}(s)\\big|', lbl:'distância máxima entre as acumuladas empíricas'},
    {n:4, tex:'p=\\frac{\\#\\{U^{*}\\ge U_{\\text{obs}}\\}}{\\binom{n}{n_1}}', lbl:'p de permutação exato (com B sorteios, (1+#)/(1+B))'},
    {n:5, tex:'\\mathrm{AUC}=\\Phi\\big(d/\\sqrt2\\big),\\qquad KS=2\\Phi(d/2)-1', lbl:'modelo binormal com variâncias iguais'}
  ],
  charts:[
    {name:'Curva ROC empírica', prov:'calc', note:'Escada ROC dos 20 tomadores do diagrama (6 maus, 14 bons): cada ponto é um corte do escore. A área sob a escada é U/(n₁n₀) = 64/84 = 0,762; a diagonal é o escore aleatório.',
      fn: api => DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1, xl:'FPR: bons classificados como maus', yl:'TPR: maus capturados', xt:[0,.25,.5,.75,1], yt:[0,.25,.5,.75,1], xf:v => f(v,2), yf:v => f(v,2), tf:v => api.nf(v,3),
        series:[{name:'ROC (AUC = '+f(AUC,3)+')', pts:ROC, col:DL.SER[0], w:2.6},{name:'aleatório', pts:[[0,0],[1,1]], col:DL.SER[1], dash:[5,4]}], dur:2400})(api)},
    {name:'AUC e KS × separação', prov:'calc', note:'Modelo binormal de variâncias iguais: AUC = Φ(d/√2) e KS = 2Φ(d/2) − 1 para d de 0 a 3. A AUC cresce mais devagar que o KS no começo e ambas saturam em 1.',
      fn: api => { const ds = Array.from({length:61}, (_,i) => i*.05);
        return DL.C.lines({xmin:0, xmax:3, ymin:0, ymax:1, xl:'separação d (desvios-padrão)', yl:'estatística', xt:[0,.5,1,1.5,2,2.5,3], yt:[0,.25,.5,.75,1], xf:v => f(v,1), yf:v => f(v,2), tf:v => api.nf(v,3), endLabels:false,
          series:[{name:'AUC', pts:ds.map(d => [d, aucD(d)]), col:DL.SER[0], w:2.6},{name:'KS', pts:ds.map(d => [d, ksD(d)]), col:DL.SER[4]}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Estatísticas de postos e de distribuições empíricas que avaliam um escore sem supor distribuição: U, AUC, Gini, KS e testes de permutação exatos.',
    intuicao:'A AUC é a chance de um mau sorteado receber escore maior que um bom sorteado: só importa a ordem, então qualquer transformação monótona do escore dá a mesma AUC.',
    quando:'Validação de PD (discriminação, KS, Gini), comparação de políticas com poucos defaults, VaR histórico e bandas livres de distribuição (DKW).',
    limite:'Discriminação não é calibração: AUC e KS não detectam PDs no nível errado. Com poucos maus (6), KS e AUC são ruidosos e o teste exato mostra quão pouco se prova.',
    custo:'U sai de uma ordenação, O(N log N). A distribuição exata de permutação usa programação dinâmica O(n₁·N²); com amostras grandes, a aproximação normal ou Monte Carlo.'
  },
  refs:[
    {k:'paper', t:'Mann, H. B.; Whitney, D. R. (1947). On a Test of Whether One of Two Random Variables Is Stochastically Larger than the Other. Annals of Mathematical Statistics, 18(1), 50–60.', u:'https://doi.org/10.1214/aoms/1177730491'},
    {k:'paper', t:'Hanley, J. A.; McNeil, B. J. (1982). The Meaning and Use of the Area under a Receiver Operating Characteristic (ROC) Curve. Radiology, 143(1), 29–36.', u:'https://doi.org/10.1148/radiology.143.1.7063747'},
    {k:'paper', t:'Massart, P. (1990). The Tight Constant in the Dvoretzky–Kiefer–Wolfowitz Inequality. Annals of Probability, 18(3), 1269–1283.', u:'https://doi.org/10.1214/aop/1176990746'},
    {k:'read', t:'DeLong, E. R.; DeLong, D. M.; Clarke-Pearson, D. L. (1988). Comparing the Areas under Two or More Correlated Receiver Operating Characteristic Curves. Biometrics, 44(3), 837–845.', u:'https://doi.org/10.2307/2531595'}
  ],
  books:[]
});
})();
