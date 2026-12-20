/* Credit Risk Analytics na Prática (guia, cap. analytics) — método central: completar safras imaturas por fatores de desenvolvimento (chain ladder),
   escolher a janela de desempenho pela maturação e reconhecer a não identificação idade–safra–calendário.
   Exemplo ILUSTRATIVO: crédito pessoal, 6 safras semestrais de 10.000 contratos (EAD de R$ 8.000 cada = R$ 80 milhões por safra), maus acumulados
   (90+ dias) em MOB 6, 12, ..., 36 observados até a data de corte; taxa final de S1..S6 = 6,0; 6,2; 5,8; 6,1; 7,4; 7,8% (as duas últimas deterioradas).
   Tudo sai das contas abaixo (conferido em Python). */
(function(){
const NV = 10000, EADV = 80, LGD = .45, AGES = [6,12,18,24,30,36];
const SHARE = [.30,.58,.78,.90,.96,1.0], ULT = [600,620,580,610,740,780];
const M = ULT.map((u,v) => SHARE.map(s => Math.round(u*s)).slice(0, 6-v));
/* fatores idade a idade e fatores até o final */
const FN = [], FD = [], FA = [];
for (let a=0;a<5;a++){ let num=0, den=0; M.forEach(r => { if (r.length > a+1){ num += r[a+1]; den += r[a]; } }); FN.push(num); FD.push(den); FA.push(num/den); }
const FC = [1,1,1,1,1,1]; for (let a=4;a>=0;a--) FC[a] = FC[a+1]*FA[a];
const OBS = M.map(r => r[r.length-1]), AGE_OBS = M.map(r => r.length-1);
const PROJ = M.map((r,v) => OBS[v]*FC[AGE_OBS[v]]);
const RATE = PROJ.map(p => p/NV), RATE_OBS = OBS.map(o => o/NV);
const PI = FC.map(F => 1/F);
const ECL_O = RATE_OBS.map(r => r*LGD*EADV), ECL_C = RATE.map(r => r*LGD*EADV);
/* identificação: inclinações por semestre (logit do hazard) */
const B0 = [-.10,.06,.04], CSH = .08, B1 = [B0[0]+CSH, B0[1]+CSH, B0[2]-CSH];
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

DL.model({
  id:'analytics', name:'Credit Risk Analytics', full:'Safras de crédito: chain ladder, janela de desempenho e a não identificação idade–safra–calendário',
  authors:'Joseph L. Breeden · Thomas Mack · David J. Hand & William E. Henley', venue:'Computational Statistics & Data Analysis (2007) · ASTIN Bulletin (1993) · IMA J. Mathematics Applied in Business and Industry (1993)',
  fam:'m10', tipo:'rep', apps:['tab'],
  summary:'A safra mais nova mostra 234 maus em 10.000, ou 2,34%. Os fatores de desenvolvimento a completam para 7,80% e o ECL de vida sobe de R$ 0,84 para R$ 2,81 milhões.',
  diaTitle:'triângulo de safras, fatores idade a idade, completamento chain ladder, janela de desempenho, identificação idade–safra–calendário e ECL',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    const rect = (x, y, w, h, s, fill, op, hot, extra) => `<g ${D.dat({s,n:s,hot:hot||[]})}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op==null?.85:op}"${extra||''}/></g>`;
    /* P0: triângulo */
    const CX0 = 66, CW = 38, CY0 = 72, CH = 24;
    let tri = '';
    AGES.forEach((a,j) => { tri += D.txt(CX0+CW*j+CW/2-1, 64, String(a), {c:'tm', s:0, n:0, size:10.5}); });
    M.forEach((r,v) => {
      tri += D.txt(46, CY0+CH*v+CH/2+4, 'S'+(v+1), {c:'tmb', s:0, n:0, size:11});
      AGES.forEach((a,j) => {
        const x = CX0+CW*j, y = CY0+CH*v;
        if (j < r.length){
          const last = j === r.length-1;
          tri += rect(x, y, CW-2, CH-2, 0, 'var(--bc)', .12+.5*r[j]/620, last?[0]:[]) + D.txt(x+CW/2-1, y+CH/2+3.5, String(r[j]), {c:last?'tmb':'t2', s:0, n:0, size:10.5, hot:last?[0]:[]});
        } else {
          tri += `<g ${D.dat({s:0,n:0,hot:[]})}><rect x="${x}" y="${y}" width="${CW-2}" height="${CH-2}" rx="2" fill="none" stroke="#9aa7b5" stroke-width="1" stroke-dasharray="3 3"/></g>`;
        }
      });
    });
    /* P1: fatores */
    const fl = FA.map(v => f(v,3)), fx = FA.map((_,a) => AGES[a]+'→'+AGES[a+1]);
    /* P2: taxa final por safra */
    const B2X = 676, B2W = 240, B2G = 8, B2N = 6, B2BW = (B2W-B2G*(B2N-1))/B2N, c2 = i => B2X + i*(B2BW+B2G) + B2BW/2;
    /* P3: curva de captura */
    const X3 = a => 52 + a/36*226, Y3 = p => 470 - p*118;
    const pts3 = [[0,0]].concat(AGES.map((a,j) => [a, PI[j]]));
    /* P4: barras com sinal */
    const Y4 = 430, SC4 = 330;
    const grp = (b, x0) => b.map((v,i) => { const h = Math.abs(v)*SC4, x = x0+i*30; return rect(x, v>=0?Y4-h:Y4, 22, h, 4, i===2?'#e0891f':'var(--bc)', .85, [4]) + D.txt(x+11, v>=0?Y4-h-5:Y4+h+12, f(v,2), {c:'tm', s:4, n:4, size:10}) + D.txt(x+11, 494, i===0?'βa':i===1?'βv':'βt', {c:'tmb', s:4, n:4, size:11}); }).join('');
    /* P5 */
    const eclv = [3,4,5].flatMap(v => [ECL_O[v], ECL_C[v]]);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'SAFRAS · TRIÂNGULO DE MAUS',s:0,n:0,hot:[0]})}
    ${D.txt(66,48,'idade em meses (MOB)',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${tri}
    ${D.txt(165,238,'maus acumulados em cada 10.000 contratos',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,254,'S1 = mais antiga · vazio = ainda não visto',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,269,'S6 só tem 6 meses de vida: 234 maus',{c:'tmb',s:0,n:0,hot:[0],size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'FATORES IDADE A IDADE',s:1,n:1,hot:[1]})}
    ${hline(355,605,150,1)}
    ${D.bars({x:361,y:64,w:238,h:86,vals:FA,max:2.1,gap:10,s:1,n:1,vlabels:fl,labels:fx,lsize:10,cols:i => i===0 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(480,186,'f(a→a+1) = Σ M(a+1) / Σ M(a)',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,204,'só safras que já chegaram à idade seguinte',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,226,'f(6→12) = '+fi(FN[0])+' / '+FD[0]+' = '+f(FA[0],3),{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,246,'f(30→36) = '+FN[4]+' / '+FD[4]+' = '+f(FA[4],3),{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,264,'a cauda usa só a S1: pouco dado, mais incerteza',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'COMPLETAMENTO · CHAIN LADDER',s:2,n:2,hot:[2]})}
    ${hline(670,920,148,2)}
    ${D.bars({x:B2X,y:64,w:B2W,h:84,vals:RATE.map(r => 100*r),max:9,gap:B2G,s:2,n:2,vlabels:RATE.map(r => f(100*r,2)),labels:['S1','S2','S3','S4','S5','S6'],lsize:10.5,cols:i => i===5 ? 'var(--bc)' : (i>=4 ? '#e0891f' : '#b9c3ce')})}
    ${D.txt(796,176,'taxa final (%) · abaixo: observado e fator F',{c:'t2',s:2,n:2,size:10})}
    ${RATE_OBS.map((r,i) => D.txt(c2(i), 196, f(100*r,2), {c:'tm', s:2, n:2, size:10})).join('')}
    ${FC.map((F,i) => D.txt(c2(i), 212, '×'+f(F,2), {c:i===5?'tmb':'t2', s:2, n:2, size:10, hot:i===5?[2]:[]})).join('')}
    ${D.txt(796,236,'M(∞) = M(A) · Π f = 234 · '+f(FC[0],3)+' = '+f(PROJ[5],0),{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(796,254,'incerteza: reamostre safras, não contratos',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(796,269,'S5 e S6 ficam acima de 7%: piora de originação',{c:'t2',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'JANELA DE DESEMPENHO',s:3,n:3,hot:[3]})}
    ${hline(52,278,470,3)}
    ${D.curve(`M${X3(0).toFixed(1)} ${Y3(0).toFixed(1)} L`+pts3.slice(1).map(([a,p]) => X3(a).toFixed(1)+' '+Y3(p).toFixed(1)).join(' L'),{s:3,n:3,w:2.6})}
    ${AGES.map((a,j) => dot(X3(a), Y3(PI[j]), 3, a===12||a===24?5:3.2, a===12?'#e0891f':undefined, a===12||a===24?[3]:[]) + D.txt(X3(a), 484, String(a), {c:'tm', s:3, n:3, size:10})).join('')}
    ${D.curve(`M52 ${Y3(.9).toFixed(1)} L278 ${Y3(.9).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.2})}
    ${D.txt(28,Y3(.9)-5,'90%',{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.txt(X3(12)+8,Y3(PI[1])+16,pc(PI[1],1),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11,fill:'#c2640a'})}
    ${D.txt(X3(24)-6,Y3(PI[3])+16,pc(PI[3],1),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,326,'fração dos maus eventuais já vista na idade w',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,504,'π(w) = 1 / F(w) = D(w) / D(∞)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,522,'12 meses: '+pc(1-PI[1],1)+' dos maus viram "bons"',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,540,'idade em meses (MOB) · curva das safras 1 a 6',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'IDADE · SAFRA · CALENDÁRIO',s:4,n:4,hot:[4]})}
    ${D.txt(480,324,'logit h(v,a) = F(a) + G(v) + H(t),  t = v + a',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${hline(352,608,Y4,4)}
    ${D.txt(408,356,'original',{c:'tm',s:4,n:4,size:10.5})}${D.txt(546,356,'deslocada: c = +'+f(CSH,2),{c:'tm',s:4,n:4,size:10.5})}
    ${grp(B0, 366)}${grp(B1, 504)}
    ${D.txt(480,516,'βa+βt = '+f(B0[0]+B0[2],2)+' e '+f(B1[0]+B1[2],2)+' · βv+βt = '+f(B0[1]+B0[2],2)+' e '+f(B1[1]+B1[2],2),{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,534,'tendências livres, somas fixas',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'EFEITO NA PROVISÃO · ECL',s:5,n:5,hot:[5]})}
    ${hline(670,920,448,5)}
    ${D.bars({x:676,y:344,w:240,h:104,vals:eclv,max:3.2,gap:6,s:5,n:5,vlabels:eclv.map(v => f(v,2)),labels:['obs.','compl.','obs.','compl.','obs.','compl.'],lsize:9.5,cols:i => i%2 ? 'var(--bc)' : '#b9c3ce'})}
    ${[3,4,5].map((v,k) => D.txt(676+82*k+38, 478, 'S'+(v+1), {c:'tmb', s:5, n:5, size:10.5})).join('')}
    ${D.txt(795,328,'ECL de vida por safra (R$ milhões)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,506,'ECL = taxa final · LGD 45% · EAD R$ 80 mi',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,524,'S6: '+f(RATE[5]*100,2)+'% · 0,45 · 80 = R$ '+f(ECL_C[5],2)+' mi',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,541,'sem completar: R$ '+f(ECL_O[5],2)+' mi ('+f(ECL_C[5]/ECL_O[5],1)+'× menos)',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Triângulo de safras', d:'$M_v(a)$ maus acumulados', cap:'Cada linha é uma safra de 10.000 contratos; cada coluna, a idade em meses (MOB). A S1 tem 36 meses de vida, a S6 só 6: mostra apenas 234 maus.',
      ex:'M_6(6)='+OBS[5]+',\\ M_1(36)='+OBS[0]},
    {t:'Fatores de idade', d:'$\\hat f_a=\\sum M(a{+}1)/\\sum M(a)$', cap:'O fator divide os maus na idade seguinte pelos da idade atual, só entre safras que a atingiram. De 6 a 12 meses: 1.827 / 945 = 1,933.',
      ex:'\\hat f_{6\\to12}='+FN[0]+'/'+FD[0]+'='+tx(FA[0],3)},
    {t:'Completar safras', d:'$\\hat M_v(\\infty)=M_v(A_v)\\prod\\hat f_a$', cap:'A safra imatura parte da última idade vista e multiplica pelos fatores que faltam: a S6 vai de 234 a 780 maus (×3,33), taxa final de 7,80%.',
      ex:'234\\cdot'+tx(FC[0],3)+'='+Math.round(PROJ[5])},
    {t:'Janela de desempenho', d:'$\\pi(w)=D_v(w)/D_v(\\infty)$', cap:'A janela de w meses captura 1/F dos maus eventuais: 58,0% aos 12 meses, 90,0% aos 24. Com 12 meses, 42,0% dos futuros maus entram como bons.',
      ex:'\\pi(12)='+tx(PI[1],3)+',\\ \\pi(24)='+tx(PI[3],3)},
    {t:'Idade, safra, tempo', d:'$\\mathrm{logit}\\,h=F(a)+G(v)+H(t)$', cap:'O hazard soma maturação, safra e calendário, mas t = v + a. Somar c a idade e safra e tirar do calendário não muda o ajuste: só somas são identificadas.',
      ex:'\\beta_a+\\beta_t='+tx(B0[0]+B0[2],2)+'\\ \\text{em ambas}'},
    {t:'Efeito na provisão', d:'$ECL=PD\\cdot LGD\\cdot EAD$', cap:'Sem completar, a S6 mostra 2,34% de maus e ECL de R$ 0,84 mi. Completada, 7,80% e R$ 2,81 mi de ECL de vida (LGD 45%, EAD R$ 80 mi): 3,3 vezes.',
      ex:'0{,}078\\cdot0{,}45\\cdot80='+tx(ECL_C[5],2), ms:5400}
  ],
  fm:[
    {n:0, tex:'M_v(a)=\\sum_{k=1}^{a}b_v(k)', lbl:'maus acumulados da safra v até a idade a; b = maus do mês'},
    {n:1, tex:'\\hat f_{a}=\\dfrac{\\sum_{v}M_v(a+1)}{\\sum_{v}M_v(a)}', lbl:'fator idade a idade, só safras que atingiram a+1'},
    {n:2, tex:'\\hat M_v(\\infty)=M_v(A_v)\\prod_{a\\ge A_v}\\hat f_{a}', lbl:'completamento chain ladder da safra imatura'},
    {n:3, tex:'\\pi(w)=\\dfrac{D_v(w)}{D_v(\\infty)}=\\dfrac{1}{\\prod_{a\\ge w}\\hat f_a}', lbl:'fração dos maus eventuais capturada pela janela'},
    {n:4, tex:'\\mathrm{logit}\\,h(v,a)=F(a)+G(v)+H(t),\\ \\ t=v+a', lbl:'decomposição idade, safra e calendário'},
    {n:5, tex:'ECL_v=\\hat D_v(\\infty)\\cdot LGD\\cdot EAD_v', lbl:'provisão de vida com a taxa completada'}
  ],
  charts:[
    {name:'Maus capturados × janela', prov:'calc', note:'Fração dos maus eventuais capturada por uma janela de w meses, pelos fatores de desenvolvimento do exemplo. Aos 12 meses é 58,0%; aos 24, 90,0%.',
      fn: api => {
        const pts = [[0,0]].concat(AGES.map((a,j) => [a, 100*PI[j]]));
        return DL.C.lines({xmin:0, xmax:36, ymin:0, ymax:105, xl:'janela de desempenho (meses de vida)', yl:'maus eventuais capturados (%)', xt:[0,6,12,18,24,30,36], yt:[0,25,50,75,100], xf:v => String(v), tf:v => api.nf(v,0)+'%',
          series:[{name:'π(w) das safras 1 a 6', pts, col:DL.SER[0], w:2.6}], marks:[{x:12, label:'12 meses'},{x:24, label:'90%'}], dur:2400})(api);
      }},
    {name:'Taxa de maus: observada × completada', prov:'calc', note:'Taxa de maus de cada safra: a última idade observada e a taxa final projetada pelo chain ladder. A diferença é grande onde a safra é jovem.',
      fn: api => DL.C.lines({xmin:1, xmax:6, ymin:0, ymax:9, xl:'safra (S1 = mais antiga)', yl:'maus (% dos contratos)', xt:[1,2,3,4,5,6], yt:[0,3,6,9], xf:v => 'S'+v, tf:v => api.nf(v,0)+'%',
        series:[{name:'observada até o corte', pts:RATE_OBS.map((r,i) => [i+1, 100*r]), col:DL.SER[5], w:2.6},{name:'completada (final)', pts:RATE.map((r,i) => [i+1, 100*r]), col:DL.SER[0], w:2.6}], dur:2400})(api)}
  ],
  cards:{
    oque:'Completa safras imaturas por fatores de desenvolvimento, escolhe a janela de desempenho pela maturação e separa idade, safra e calendário no hazard de default.',
    intuicao:'Safra nova parece boa só porque ainda não deu tempo de dar errado. O fator de desenvolvimento diz quanto do mau ainda falta aparecer.',
    quando:'Definição do alvo e da janela de desempenho, projeção de PD de vida para o IFRS 9 e testes de estresse por safra.',
    limite:'O chain ladder supõe que a velocidade de maturação das safras novas é a das antigas; se a política muda a maturação, o fator erra. Idade, safra e calendário exigem restrição externa.',
    custo:'Barato: somas e produtos sobre o triângulo. O custo está em manter a base de safras limpa e em reamostrar safras inteiras para os intervalos.'
  },
  refs:[
    {k:'paper', t:'Breeden, J. L. (2007). Modeling data with multiple time dimensions. Computational Statistics & Data Analysis, 51(9), 4761–4785.', u:'https://doi.org/10.1016/j.csda.2007.01.023'},
    {k:'paper', t:'Mack, T. (1993). Distribution-free calculation of the standard error of chain ladder reserve estimates. ASTIN Bulletin, 23(2), 213–225.', u:'https://doi.org/10.2143/AST.23.2.2005092'},
    {k:'paper', t:'Hand, D. J. & Henley, W. E. (1993). Can reject inference ever work? IMA Journal of Mathematics Applied in Business and Industry, 5(1), 45–55.', u:'https://doi.org/10.1093/imaman/5.1.45'}
  ],
  books:[]
});
})();
