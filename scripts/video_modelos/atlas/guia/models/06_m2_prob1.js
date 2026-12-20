/* Probabilidade I (guia, cap. 8) — probabilidade condicional, Bayes e a taxa-base em alertas de default (early warning);
   lei da probabilidade total e Bayes sobre cenários (IFRS 9): ECL ponderada por cenários e desigualdade de Jensen.
   Números do capítulo: prevalência π = 2%, sensibilidade S = 90%, especificidade E = 95%, n = 1.000 clientes;
   cenários base/adverso/otimista com pesos 55/30/15%, PD condicional 1,3/3,8/1,0% (ilustrativas, P(D) = 2,005% ≈ 2%)
   e ECL de 100/180/70 milhões. Tudo sai das constantes abaixo (conferido em Python). */
(function(){
const N = 1000, PI = .02, S = .9, E = .95;
const ND = N*PI, TP = ND*S, FN = ND-TP, FP = (N-ND)*(1-E), TN = (N-ND)*E, NPOS = TP+FP, NNEG = FN+TN;
const ppv = (p, s=S, e=E) => s*p/(s*p + (1-e)*(1-p));
const PPV = TP/NPOS, FOM = FN/NNEG, LR = S/(1-E), ODDS0 = PI/(1-PI);
const W = [.55,.30,.15], PDS = [.013,.038,.010], ECL = [100,180,70];
const JOINT = W.map((w,i) => w*PDS[i]), PD = JOINT.reduce((a,b) => a+b, 0), POST = JOINT.map(j => j/PD);
const CONT = W.map((w,i) => w*ECL[i]), TOT = CONT.reduce((a,b) => a+b, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pct = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'prob1', name:'Probabilidade I', full:'Condicionamento, Bayes e a taxa-base de um alerta de default', year:1763,
  authors:'Thomas Bayes · Andrei Kolmogorov', venue:'Philosophical Transactions of the Royal Society (1763)',
  fam:'m2', tipo:'rep', apps:['tab'],
  summary:'Um alerta de default com 90% de sensibilidade e 95% de especificidade acerta só 27% das vezes quando a taxa-base é 2%. Bayes e a lei da probabilidade total explicam por quê.',
  diaTitle:'população, matriz de confusão, Bayes, taxa-base, partição de cenários e ECL ponderada',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E2 = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    /* P0: população */
    const cls = k => k < TP ? 3 : k < ND ? 2 : k < ND+FP ? 1 : 0;
    /* P2: precisão × taxa-base */
    const ax = 692, aw = 206, ay = 70, ah = 150;
    const X = p => ax + aw*p/.2, Y = v => ay + ah - ah*v;
    const PP = Array.from({length:41}, (_,i) => i*.005);
    const crv = e => 'M' + PP.map(p => X(p).toFixed(1)+' '+Y(ppv(Math.max(p,.0005),S,e)).toFixed(1)).join(' L');
    /* P3: barras horizontais */
    const alts = [['S 90% · E 95%',S,E],['S 99% · E 95%',.99,E],['S 90% · E 99%',S,.99],['S 99% · E 99%',.99,.99]];
    const hrect = (x, y, w, h, n, op) => `<rect class="grx" x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${op||.85}" ${D.dat({s:n,n})}/>`;
    /* P4: partição */
    const segx = [350, 350+260*W[0], 350+260*(W[0]+W[1])], segw = W.map(w => 260*w);
    const ops = [.85,.55,.3];
    const colx = [478,534,590];
    /* P5: cascata */
    const bx = i => 688 + i*58, by0 = 470, sc = .8;
    const wf = [[0,CONT[0]],[CONT[0],CONT[0]+CONT[1]],[CONT[0]+CONT[1],TOT],[0,TOT]];
    const wfo = [.85,.85,.85,.45];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'1.000 CLIENTES · TAXA-BASE 2%',s:0,n:0,hot:[0]})}
    ${D.grid({x:46,y:56,rows:25,cols:40,cell:5,gap:1,s:0,n:0,vals:(i,j) => 1,opf:(v,i,j) => [.08,.5,.75,1][cls(i*40+j)],badge:false})}
    ${D.txt(166,228,f(TP,0)+' verdadeiros · '+f(FN,0)+' sem alerta · '+f(FP,0)+' falsos',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(166,246,'n·π = 1.000 × 2% = '+f(ND,0)+' defaults · '+f(N-ND,0)+' adimplentes',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(166,264,'alerta: sensibilidade S = 90%, especificidade E = 95%',{c:'t2',s:0,n:0})}

    ${E2([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'MATRIZ DE CONFUSÃO',s:1,n:1,hot:[1]})}
    ${['D','não D'].map((t,j) => D.txt(469+j*62,60,t,{c:'tmb',s:1,n:1,size:12}) + D.txt(469+j*62,73,j?'(980)':'(20)',{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(430,115,'alerta +',{c:'tmb',a:'end',s:1,n:1,size:11.5})}${D.txt(430,177,'alerta −',{c:'tmb',a:'end',s:1,n:1,size:11.5})}
    ${D.grid({x:438,y:84,rows:2,cols:2,cell:58,gap:4,s:1,n:1,badge:false,vals:(i,j) => [[1,.55],[.2,.1]][i][j]})}
    ${[[TP,FP],[FN,TN]].map((r,i) => r.map((v,j) => D.txt(467+j*62,84+i*62+36,f(v,0),{c:'tmb',s:1,n:1,size:17,hot:i===0&&j===0?[1]:[]})).join('')).join('')}
    ${D.txt(480,222,'P(D | +) = '+f(TP,0)+' / '+f(NPOS,0)+' = '+pct(PPV),{c:'tmb',s:1,n:1,hot:[1],size:12.5})}
    ${D.txt(480,240,'alertas: '+f(NPOS,0)+' · só '+f(TP,0)+' são defaults reais',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(480,258,'P(D | −) = '+f(FN,0)+' / '+f(NNEG,0)+' = '+pct(FOM,2),{c:'t2',s:1,n:1})}

    ${E2([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'BAYES · PRECISÃO × TAXA-BASE',s:2,n:2,hot:[2]})}
    ${[0,.5,1].map(v => D.txt(ax-6,Y(v)+4,Math.round(100*v)+'%',{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${hline(ax,ax+aw,ay+ah,2)}${D.curve(`M${ax} ${ay} L${ax} ${ay+ah}`,{s:2,n:2,col:'#7d8b9b',w:1.3})}
    ${[0,.05,.1,.15,.2].map(p => D.txt(X(p),ay+ah+15,Math.round(100*p)+'%',{c:'tm',s:2,n:2,size:10})).join('')}
    ${[.9,.95,.99].map((e,k) => D.curve(crv(e),{s:2,n:2,col:k===1?'var(--bc)':'#7d8b9b',w:k===1?2.8:1.8,op:k===1?1:.8}) + D.txt(ax+aw+6,Y(ppv(.2,S,e))+4,'E '+Math.round(100*e)+'%',{c:k===1?'tmb':'tm',a:'start',s:2,n:2,size:10,hot:k===1?[2]:[]})).join('')}
    ${D.curve(`M${X(PI).toFixed(1)} ${ay+ah} L${X(PI).toFixed(1)} ${Y(PPV).toFixed(1)}`,{s:2,n:2,c:'dash',w:1.4})}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${X(PI).toFixed(1)}" cy="${Y(PPV).toFixed(1)}" r="5"/></g>
    ${D.txt(X(PI)+9,Y(PPV)+16,pct(PPV),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,254,'P(D | +) = S·π / (S·π + (1−E)(1−π))',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,270,'π = 10% → '+pct(ppv(.1))+' · π = 20% → '+pct(ppv(.2)),{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'S OU E: QUAL MELHORA MAIS?',s:3,n:3,hot:[3]})}
    ${alts.map(([t,s,e],i) => { const y = 330+i*40, v = ppv(PI,s,e); return D.txt(34,y+13,t,{c:'tmb',a:'start',s:3,n:3,size:11.5,hot:i===0?[3]:[]}) + hrect(144,y,108*v/.7,20,3,i===2?.95:.8) + D.txt(144+108*v/.7+5,y+14,pct(v),{c:'tmb',a:'start',s:3,n:3,size:11.5,hot:[3]}); }).join('')}
    ${D.curve('M144 322 L144 484',{s:3,n:3,col:'#7d8b9b',w:1.3})}
    ${D.txt(165,502,'razão de chances: π/(1−π) × S/(1−E)',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,520,'0,0204 × '+f(LR,0)+' = '+f(ODDS0*LR,3)+' → '+pct(PPV),{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(165,538,'+9 pontos de S: +'+f(100*(ppv(PI,.99,E)-PPV),1)+' p.p. · +4 de E: +'+f(100*(ppv(PI,S,.99)-PPV),1)+' p.p.',{c:'t2',s:3,n:3,hot:[3]})}

    ${E2([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PARTIÇÃO DE CENÁRIOS · IFRS 9',s:4,n:4,hot:[4]})}
    ${W.map((w,i) => hrect(segx[i].toFixed(1),322,segw[i]-(i<2?2:0),22,4,ops[i])).join('')}
    ${['base','adverso','otim.'].map((t,i) => D.txt(segx[i]+segw[i]/2-(i<2?1:0),360,t,{c:'tm',s:4,n:4,size:11}) + D.txt(segx[i]+segw[i]/2-(i<2?1:0),374,pct(W[i],0),{c:'tmb',s:4,n:4,size:11})).join('')}
    ${['base','adverso','otim.'].map((t,i) => D.txt(colx[i],392,t,{c:'tmb',s:4,n:4,size:11,hot:i===1?[4]:[]})).join('')}
    ${D.txt(350,414,'P(D | S)',{c:'t2',a:'start',s:4,n:4,size:11})}${D.txt(350,434,'P(D ∩ S)',{c:'t2',a:'start',s:4,n:4,size:11})}${D.txt(350,454,'P(S | D)',{c:'tmb',a:'start',s:4,n:4,size:11,hot:[4]})}
    ${PDS.map((p,i) => D.txt(colx[i],414,pct(p),{c:'t2',s:4,n:4,size:11}) + D.txt(colx[i],434,f(100*JOINT[i],3)+'%',{c:'t2',s:4,n:4,size:11}) + D.txt(colx[i],454,pct(POST[i]),{c:'tmb',s:4,n:4,size:11,hot:i===1?[4]:[]})).join('')}
    ${hline(346,614,470,4)}
    ${D.txt(480,490,'P(D) = Σ P(D | S)·P(S) = '+f(100*PD,3)+'% ≈ 2,0%',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(480,510,'adverso: 30% do tempo, '+f(100*POST[1],0)+'% dos defaults',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(480,528,'Bayes sobre cenários: P(S | D) = P(D | S)·P(S) / P(D)',{c:'t2',s:4,n:4})}

    ${E2([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'ECL PONDERADA POR CENÁRIOS',s:5,n:5,hot:[5]})}
    ${D.txt(795,334,'wₛ × ECLₛ (milhões): 55 × 100 · 30 × 180 · 15 × 70',{c:'t2',s:5,n:5,size:10.5})}
    ${hline(676,920,by0,5)}
    ${wf.map(([a,b],i) => `<rect class="gr" x="${bx(i)}" y="${(by0-sc*b).toFixed(1)}" width="44" height="${(sc*(b-a)).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${wfo[i]}" ${D.dat({s:5,n:5})}/>`).join('')}
    ${D.curve(`M676 ${(by0-sc*100).toFixed(1)} L920 ${(by0-sc*100).toFixed(1)}`,{s:5,n:5,c:'dash',w:1.4})}
    ${D.txt(928,by0-sc*100+4,'100',{c:'tm',a:'start',s:5,n:5,size:10})}
    ${[CONT[0],CONT[1],CONT[2],TOT].map((v,i) => D.txt(bx(i)+22,by0-sc*[CONT[0],CONT[0]+CONT[1],TOT,TOT][i]-5,(i>0&&i<3?'+':'')+f(v,1),{c:'tmb',s:5,n:5,hot:i===3?[5]:[],size:11})).join('')}
    ${['base','adverso','otim.','ECL'].map((t,i) => D.txt(bx(i)+22,486,t,{c:'tm',s:5,n:5,size:10.5})).join('')}
    ${['×0,55','×0,30','×0,15','Σ'].map((t,i) => D.txt(bx(i)+22,499,t,{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(795,522,'ECL = Σ wₛ·ECLₛ = '+f(TOT,1)+' milhões',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(795,540,'+'+f(TOT-100,1)+' sobre o cenário base (tracejado, 100,0)',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Taxa-base', d:'$\\pi=2\\%$ de $n=1.000$', cap:'Em 1.000 clientes, 2% (20) entram em default. Um alerta com sensibilidade de 90% e especificidade de 95% marca 18 desses 20, mas também 5% dos 980 adimplentes: 49 falsos alertas.',
      ex:'N_{TP}=20\\cdot0{,}9=18;\\ N_{FP}=980\\cdot0{,}05=49'},
    {t:'Condicionamento', d:'$\\mathbb{P}(D\\mid+)$', cap:'Condicionar em alerta restringe o universo às 67 linhas marcadas: P(D | +) = P(D ∩ +) / P(+). Só 18 de 67 alertas são defaults reais, 26,9%; quem não recebe alerta tem 0,2% de chance.',
      ex:'\\mathbb{P}(D\\mid+)=\\tfrac{18}{18+49}='+tx(100*PPV,1)+'\\%'},
    {t:'Fórmula de Bayes', d:'$\\frac{S\\pi}{S\\pi+(1-E)(1-\\pi)}$', cap:'Bayes reescreve a mesma conta com os parâmetros do alerta. A precisão cresce com a taxa-base: 26,9% em π = 2%, 66,7% em 10% e 81,8% em 20%, com os mesmos S e E.',
      ex:'\\tfrac{0{,}9\\cdot0{,}02}{0{,}9\\cdot0{,}02+0{,}05\\cdot0{,}98}='+tx(PPV,3)},
    {t:'E pesa mais que S', d:'razão de chances', cap:'Em chances, a posteriori é a priori vezes a razão de verossimilhança S/(1−E) = 18. Subir E de 95% para 99% leva a precisão a 64,7%, enquanto subir S de 90% para 99% leva só a 28,8%.',
      ex:'\\tfrac{0{,}02}{0{,}98}\\times18='+tx(ODDS0*LR,3)+'\\Rightarrow'+tx(100*PPV,1)+'\\%'},
    {t:'Partição de cenários', d:'$\\mathbb{P}(D)=\\sum\\mathbb{P}(D\\mid S_s)\\mathbb{P}(S_s)$', cap:'Três cenários macro (base 55%, adverso 30%, otimista 15%) formam uma partição de Ω. A lei da probabilidade total dá P(D) = 2,0%, e Bayes mostra que o adverso responde por 57% dos defaults.',
      ex:'0{,}55\\cdot1{,}3\\%+0{,}30\\cdot3{,}8\\%+0{,}15\\cdot1{,}0\\%='+tx(100*PD,2)+'\\%'},
    {t:'ECL ponderada', d:'$\\mathrm{ECL}=\\sum w_s\\mathrm{ECL}_s$', cap:'O IFRS 9 pede a média ponderada das perdas por cenário: 55,0 + 54,0 + 10,5 = 119,5 milhões. Como a perda é convexa no cenário, é 19,5% a mais que a perda no cenário base (100), pela desigualdade de Jensen.',
      ex:tx(CONT[0],1)+'+'+tx(CONT[1],1)+'+'+tx(CONT[2],1)+'='+tx(TOT,1)+'\\ \\text{contra}\\ 100', ms:5000}
  ],
  fm:[
    {n:0, tex:'N_{TP}=n\\pi S,\\qquad N_{FP}=n(1-\\pi)(1-E)', lbl:'contagens esperadas de alertas verdadeiros e falsos'},
    {n:1, tex:'\\mathbb{P}(D\\mid+)=\\frac{\\mathbb{P}(D\\cap+)}{\\mathbb{P}(+)}', lbl:'probabilidade condicional: a precisão do alerta'},
    {n:2, tex:'\\mathbb{P}(D\\mid+)=\\frac{S\\pi}{S\\pi+(1-E)(1-\\pi)}', lbl:'fórmula de Bayes com a lei da probabilidade total no denominador'},
    {n:3, tex:'\\frac{\\mathbb{P}(D\\mid+)}{\\mathbb{P}(D^{c}\\mid+)}=\\frac{\\pi}{1-\\pi}\\cdot\\frac{S}{1-E}', lbl:'chances a posteriori = chances a priori × razão de verossimilhança'},
    {n:4, tex:'\\mathbb{P}(D)=\\sum_{s}\\mathbb{P}(D\\mid S_s)\\mathbb{P}(S_s)', lbl:'lei da probabilidade total sobre a partição de cenários'},
    {n:4, tex:'\\mathbb{P}(S_s\\mid D)=\\frac{\\mathbb{P}(D\\mid S_s)\\mathbb{P}(S_s)}{\\mathbb{P}(D)}', lbl:'Bayes sobre cenários: de onde vêm os defaults'},
    {n:5, tex:'\\mathrm{ECL}=\\sum_{s}w_s\\,\\mathrm{ECL}_s\\;\\neq\\;\\mathrm{ECL}(\\bar s)', lbl:'média das perdas difere da perda no cenário médio (Jensen)'}
  ],
  charts:[
    {name:'Precisão × taxa-base', prov:'calc', note:'P(D | +) = Sπ / (Sπ + (1−E)(1−π)) com S = 90% e três especificidades. Com E = 95% e π = 2%, a precisão é 26,9%; com E = 99%, 64,7%.',
      fn: api => DL.C.lines({xmin:0, xmax:20, ymin:0, ymax:100, xl:'taxa-base π (%)', yl:'precisão P(D | +) (%)', xt:[0,5,10,15,20], yt:[0,25,50,75,100], xf:v => String(v), tf:v => api.nf(v,1)+'%', dur:2400,
        series:[{name:'E = 99%', pts:Array.from({length:40}, (_,i) => [(i+1)*.5, 100*ppv((i+1)*.005,S,.99)]), col:DL.SER[2]},{name:'E = 95%', pts:Array.from({length:40}, (_,i) => [(i+1)*.5, 100*ppv((i+1)*.005,S,.95)]), col:DL.SER[0], w:2.8},{name:'E = 90%', pts:Array.from({length:40}, (_,i) => [(i+1)*.5, 100*ppv((i+1)*.005,S,.90)]), col:DL.SER[1]}],
        marks:[{x:2, label:'π = 2%'}]})(api)},
    {name:'ECL × peso do adverso', prov:'calc', note:'ECL ponderada = (0,85 − w)·100 + w·180 + 0,15·70, variando o peso w do cenário adverso. Mesmo com w = 10%, a ponderação supera o cenário base (100).',
      fn: api => DL.C.lines({xmin:10, xmax:50, ymin:90, ymax:140, xl:'peso do cenário adverso (%)', yl:'ECL (milhões)', xt:[10,20,30,40,50], yt:[90,100,110,120,130,140], xf:v => String(v), tf:v => api.nf(v,1), dur:2200,
        series:[{name:'ponderada', pts:[10,15,20,25,30,35,40,45,50].map(w => [w, (.85-w/100)*100 + w/100*180 + .15*70]), col:DL.SER[0], w:2.6},{name:'só base', pts:[[10,100],[50,100]], col:DL.SER[1], dash:[5,4]}],
        marks:[{x:30, label:'w = 30%'}]})(api)}
  ],
  cards:{
    oque:'Probabilidade condicional e a fórmula de Bayes aplicadas a alertas de default e a cenários macro: a precisão depende da taxa-base, e a PD é a média das PDs condicionais.',
    intuicao:'Com poucos defaults, um bom alerta ainda erra mais do que acerta: a precisão depende tanto da taxa-base quanto da qualidade do teste.',
    quando:'Early warning, fraude e lavagem de dinheiro, escolha de limiar por custos, PD e ECL ponderadas por cenários macroeconômicos (IFRS 9).',
    limite:'Assume S e E estáveis: mudou a prevalência (recessão), mudou a precisão. Pesos e PDs por cenário são julgamento e precisam de governança.',
    custo:'O(1) por alerta e por cenário. O custo real está em estimar S, E e a prevalência com poucos eventos.'
  },
  refs:[
    {k:'paper', t:'Bayes, T. (1763). An essay towards solving a problem in the doctrine of chances. Philosophical Transactions of the Royal Society of London, 53, 370–418.', u:'https://doi.org/10.1098/rstl.1763.0053'},
    {k:'read', t:'Kolmogorov, A. N. (1933). Grundbegriffe der Wahrscheinlichkeitsrechnung. Springer.'},
    {k:'read', t:'IFRS Foundation (2014). IFRS 9 Financial Instruments, seção 5.5: perdas de crédito esperadas.'}
  ],
  books:[]
});
})();
