/* Scorecard WOE + Logit — Siddiqi (2006). Exemplo ILUSTRATIVO: 10.000 contratos, 800 maus e 9.200 bons; quatro variáveis em faixas
   (utilização 5, atrasos 4, renda 4, tempo de conta 4). WoE = ln(%bons/%maus), IV = Σ(%bons − %maus)·WoE (0,340; 0,476; 0,308; 0,119).
   Coeficientes ILUSTRATIVOS da logística sobre WoE (β = 0,95; 1,10; 0,88; 1,05; β0 = ln(9.200/800) = 2,442), não estimados aqui.
   Escala: 600 pontos para odds de 50:1 e PDO 20 (Fator 28,85; Offset 487,12). Cliente: utilização 72%, 1 atraso, renda R$ 4,5 mil, 4 anos de conta → 559,6 pontos, PD 7,5%.
   Tudo conferido em Python. */
(function(){
const V = [
  {k:'util', nm:'utilização', lab:['< 30%','30–60%','60–80%','80–95%','> 95%'], n:[2800,3000,2000,1400,800], b:[90,190,200,190,130], beta:.95, cli:2, val:'72%'},
  {k:'atr', nm:'atrasos 12m', lab:['0','1','2','3 ou mais'], n:[6500,2000,900,600], b:[300,200,140,160], beta:1.10, cli:1, val:'1'},
  {k:'renda', nm:'renda (R$ mil)', lab:['< 2','2–4','4–8','> 8'], n:[1500,3500,3500,1500], b:[260,300,190,50], beta:.88, cli:2, val:'4,5'},
  {k:'conta', nm:'tempo de conta', lab:['< 1 ano','1–3 anos','3–6 anos','> 6 anos'], n:[1800,2700,3000,2500], b:[230,240,200,130], beta:1.05, cli:2, val:'4 anos'}
];
const G = 9200, BD = 800, B0 = Math.log(G/BD);
const FAC = 20/Math.LN2, OFS = 600 - FAC*Math.log(50), BASE = (OFS + FAC*B0)/4;
V.forEach(v => { v.g = v.n.map((n,i) => n - v.b[i]); v.pg = v.g.map(g => g/G); v.pb = v.b.map(b => b/BD); v.w = v.pg.map((p,i) => Math.log(p/v.pb[i]));
  v.iv = v.pg.reduce((s,p,i) => s + (p - v.pb[i])*v.w[i], 0); v.pts = v.w.map(w => FAC*v.beta*w + BASE); v.rate = v.b.map((b,i) => b/v.n[i]); });
const U = V[0];
const CW = V.map(v => v.w[v.cli]), CT = V.map(v => v.beta*v.w[v.cli]);
const ETA = B0 + CT.reduce((s,x) => s+x, 0), SCORE = OFS + FAC*ETA, PD = 1/(1+Math.exp(ETA));
const CPTS = V.map(v => v.pts[v.cli]), LOST = V.map(v => Math.max(...v.pts) - v.pts[v.cli]);
const CUT = 580, PDCUT = 1/(1+Math.exp((CUT-OFS)/FAC));
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const sgn = (v, d=2) => (v<0?'−':'+') + f(Math.abs(v), d);
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

DL.model({
  id:'scorecard_woe_logit', name:'Scorecard WOE + Logit', full:'Faixas, WoE, IV, logística e pontos com PDO de 20', year:2006,
  authors:'Naeem Siddiqi', venue:'Credit Risk Scorecards (Wiley)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Faixas viram WoE, a logística soma as evidências e o PDO de 20 converte em pontos: o cliente faz 560, com PD de 7,5%, abaixo do corte de 580. Os códigos de razão dizem por quê.',
  diaTitle:'faixas e WoE, valor de informação, transformação, logística sobre WoE, escala em pontos e códigos de razão',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const hbar = (x, y, w, h, o) => `<rect class="grx" x="${w<0 ? (x+w).toFixed(1) : x}" y="${y}" width="${Math.max(1,Math.abs(w)).toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat(o)}/>`;
    const th = (x, y, t, n, a) => D.txt(x, y, t, {c:'tm', a:a||'end', s:n, n, size:10.5});
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'FAIXAS · UTILIZAÇÃO DO LIMITE',s:0,n:0,hot:[0]})}
    ${th(32,56,'faixa',0,'start')}${th(114,56,'bons',0)}${th(154,56,'maus',0)}${th(206,56,'%bons',0)}${th(252,56,'%maus',0)}${th(298,56,'WoE',0)}
    ${U.lab.map((l,j) => D.txt(32,78+j*22,l,{c:'tmb',a:'start',s:0,n:0,size:10.5}) + D.txt(114,78+j*22,fi(U.g[j]),{c:'tm',a:'end',s:0,n:0,size:10.5}) + D.txt(154,78+j*22,String(U.b[j]),{c:'tm',a:'end',s:0,n:0,size:10.5})
      + D.txt(206,78+j*22,pc(U.pg[j]),{c:'tm',a:'end',s:0,n:0,size:10.5}) + D.txt(252,78+j*22,pc(U.pb[j]),{c:'tm',a:'end',s:0,n:0,size:10.5}) + D.txt(298,78+j*22,sgn(U.w[j],3),{c:'tmb',a:'end',s:0,n:0,size:10.5,hot:[0]})).join('')}
    ${hline(32,300,176,0)}
    ${D.txt(32,194,'total',{c:'tmb',a:'start',s:0,n:0,size:10.5})}${D.txt(114,194,fi(G),{c:'tmb',a:'end',s:0,n:0,size:10.5})}${D.txt(154,194,String(BD),{c:'tmb',a:'end',s:0,n:0,size:10.5})}${D.txt(206,194,'100%',{c:'tm',a:'end',s:0,n:0,size:10.5})}${D.txt(252,194,'100%',{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(165,218,'WoE = ln(%bons / %maus)',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,236,'faixa 1: ln('+pc(U.pg[0])+' / '+pc(U.pb[0])+') = '+f(U.w[0],3),{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,254,'taxa de mau: '+pc(U.rate[0])+' → '+pc(U.rate[4])+' (monótona)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,270,'agrupa-se até a ordem de risco ser monótona',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'WoE E VALOR DE INFORMAÇÃO',s:1,n:1,hot:[1]})}
    ${D.txt(350,54,'WoE da utilização',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.curve('M450 60 L450 150',{s:1,n:1,c:'dash',col:'#7d8b9b',w:1})}
    ${U.lab.map((l,j) => D.txt(350,76+j*18,l,{c:'t2',a:'start',s:1,n:1,size:10.5}) + hbar(450,67+j*18,U.w[j]*50,11,{s:1,n:1,hot:[1],op:U.w[j]>0?.85:.4}) + D.txt(612,76+j*18,sgn(U.w[j],3),{c:'tmb',a:'end',s:1,n:1,size:10.5})).join('')}
    ${D.txt(350,176,'IV por variável',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${[.1,.3,.5].map(t => D.curve(`M${(402+t*340).toFixed(1)} 182 L${(402+t*340).toFixed(1)} 262`,{s:1,n:1,c:'dash',col:'#b9c3ce',w:1}) + D.txt(402+t*340,272,f(t,1),{c:'tm',s:1,n:1,size:9.5})).join('')}
    ${V.map((v,j) => D.txt(350,196+j*20,v.nm.split(' ')[0],{c:'t2',a:'start',s:1,n:1,size:10.5}) + hbar(402,187+j*20,v.iv*340,11,{s:1,n:1,hot:[1],op:j===0?.9:.5}) + D.txt(402+v.iv*340+5,196+j*20,f(v.iv,3),{c:'tmb',a:'start',s:1,n:1,size:10.5,hot:j===0?[1]:[]})).join('')}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'TRANSFORMAÇÃO x → WoE · CLIENTE',s:2,n:2,hot:[2]})}
    ${V.map((v,j) => D.box({x:662,y:54+j*42,w:78,h:32,t:v.val,sub:v.nm.split(' ')[0],s:2,n:2,badge:false,fs:12,fs2:10})
      + D.edge([[740,70+j*42],[756,70+j*42]],{s:2,n:2,flow:false})
      + D.box({x:756,y:54+j*42,w:86,h:32,t:v.lab[v.cli],sub:'faixa',s:2,n:2,badge:false,fs:11.5,fs2:10,c:'soft'})
      + D.edge([[842,70+j*42],[858,70+j*42]],{s:2,n:2,flow:false})
      + D.box({x:858,y:54+j*42,w:70,h:32,t:sgn(CW[j],3),sub:'WoE',s:2,n:2,badge:false,fs:12,fs2:10,c:'gold'})).join('')}
    ${D.txt(795,236,'cada variável vira evidência em log-odds',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,254,'WoE > 0: perfil de bom pagador',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,270,'ausentes: faixa própria, com WoE próprio',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'LOGÍSTICA SOBRE O WoE',s:3,n:3,hot:[3]})}
    ${th(160,332,'β',3)}${th(212,332,'WoE',3)}${th(298,332,'β · WoE',3)}${th(32,332,'termo',3,'start')}
    ${D.txt(32,354,'intercepto',{c:'tmb',a:'start',s:3,n:3,size:10.5})}${D.txt(298,354,sgn(B0,3),{c:'tmb',a:'end',s:3,n:3,size:10.5})}${D.txt(160,354,f(B0,3),{c:'tm',a:'end',s:3,n:3,size:10.5})}
    ${V.map((v,j) => D.txt(32,376+j*22,v.nm.split(' ')[0],{c:'tmb',a:'start',s:3,n:3,size:10.5}) + D.txt(160,376+j*22,f(v.beta,2),{c:'tm',a:'end',s:3,n:3,size:10.5}) + D.txt(212,376+j*22,sgn(CW[j],3),{c:'tm',a:'end',s:3,n:3,size:10.5})
      + D.txt(298,376+j*22,sgn(CT[j],3),{c:'tmb',a:'end',s:3,n:3,size:10.5,hot:[3]})).join('')}
    ${hline(32,300,456,3)}
    ${D.txt(165,478,'ln(bons/maus) = '+f(ETA,3),{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(165,498,'PD = 1 / (1 + '+sb('e',null,f(ETA,3))+') = '+pc(PD),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,518,'β perto de 1: o WoE já está na escala certa',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,536,'sem dummies: um coeficiente por variável',{c:'t2',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PONTOS · PDO 20 · UTILIZAÇÃO',s:4,n:4,hot:[4]})}
    ${U.lab.map((l,j) => D.txt(350,340+j*21,l,{c:'tmb',a:'start',s:4,n:4,size:10.5}) + hbar(420,331+j*21,U.pts[j]/170*150,12,{s:4,n:4,hot:[4],op:j===U.cli?.95:.4}) + D.txt(420+U.pts[j]/170*150+5,340+j*21,f(U.pts[j],1),{c:j===U.cli?'tmb':'tm',a:'start',s:4,n:4,size:10.5})).join('')}
    ${D.txt(480,456,'Fator = 20 / ln 2 = '+f(FAC,2)+' · Offset = '+f(OFS,2),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,476,'ponto = Fator·β·WoE + (Offset + Fator·β₀)/4',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,496,'base por variável = '+f(BASE,1)+' pontos',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,516,'600 pontos = odds de 50:1 · +20 pontos dobram as odds',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,536,'60–80%: '+f(FAC,2)+'·0,95·('+f(U.w[2],3)+') + '+f(BASE,1)+' = '+f(U.pts[2],1),{c:'t2',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'SCORE, CORTE E CÓDIGOS DE RAZÃO',s:5,n:5,hot:[5]})}
    ${D.box({x:668,y:320,w:254,h:42,t:'Score '+f(SCORE,0)+' · PD '+pc(PD),sub:'corte '+CUT+' (PD '+pc(PDCUT,2)+') → revisão manual',s:5,n:5,badge:false,fs:14,fs2:10.5,c:'gold'})}
    ${D.txt(795,384,'pontos perdidos vs a melhor faixa',{c:'t2',s:5,n:5,size:10.5})}
    ${V.map((v,j) => D.txt(664,406+j*22,v.nm.split(' ')[0],{c:'tmb',a:'start',s:5,n:5,size:10.5}) + hbar(750,397+j*22,LOST[j]*3.4,12,{s:5,n:5,hot:[5],op:j<2?.9:.4}) + D.txt(750+LOST[j]*3.4+5,406+j*22,'−'+f(LOST[j],1),{c:j<2?'tmb':'tm',a:'start',s:5,n:5,size:10.5})).join('')}
    ${D.txt(795,500,'razão 1: utilização na faixa 60–80%',{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,518,'razão 2: 1 atraso nos últimos 12 meses',{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,538,'tabela auditável, monotônica e explicável',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  onStep:(k,svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Faixas e WoE', d:'$WoE_i=\\ln(\\%bons_i/\\%maus_i)$', cap:`A utilização é cortada em 5 faixas e cada uma recebe o <b>WoE</b> (weight of evidence), o log da razão entre a fração de bons e de maus. Na faixa mais baixa, WoE = ${f(U.w[0],3)}; na mais alta, ${f(U.w[4],3)}.`,
      ex:'\\ln\\tfrac{'+tx(100*U.pg[0],1)+'\\%}{'+tx(100*U.pb[0],2)+'\\%}='+tx(U.w[0],3)},
    {t:'Valor de informação', d:'$IV=\\sum(\\%bons-\\%maus)\\,WoE$', cap:`O <b>IV</b> (information value) resume o poder da variável: ${f(U.iv,3)} na utilização, ${f(V[1].iv,3)} nos atrasos, ${f(V[2].iv,3)} na renda e ${f(V[3].iv,3)} no tempo de conta. De 0,1 a 0,3 é médio e de 0,3 a 0,5, forte; acima, vale desconfiar de vazamento.`,
      ex:'IV_{util}='+tx(U.iv,3)+';\\ IV_{atr}='+tx(V[1].iv,3)},
    {t:'Transformação', d:'$x\\mapsto WoE(x)$', cap:`O valor bruto é trocado pelo WoE da sua faixa: utilização de 72% cai em 60–80% (${f(CW[0],3)}), 1 atraso vale ${f(CW[1],3)}, renda de R$ 4,5 mil vale ${f(CW[2],3)} e 4 anos de conta, ${f(CW[3],3)}. Tudo fica na mesma escala de log-odds.`,
      ex:'x=72\\%\\to WoE='+tx(CW[0],3)},
    {t:'Logística sobre WoE', d:'$\\ln\\tfrac{bons}{maus}=\\beta_0+\\sum\\beta_j WoE_j$', cap:`A regressão logística combina os WoE com um coeficiente por variável (perto de 1, ilustrativos) e o intercepto ln(9.200/800) = ${f(B0,3)}. Para o cliente, o log das chances de bom pagador é ${f(ETA,3)}: PD de ${pc(PD)}.`,
      ex:tx(B0,3)+tx(CT[0],3)+tx(CT[1],3)+'+'+tx(CT[2],3)+'+'+tx(CT[3],3)+'='+tx(ETA,3)},
    {t:'Pontos e PDO', d:'$S=O+F\\ln(\\text{odds})$', cap:`A escala fixa 600 pontos para odds de 50:1 e PDO de 20, ou seja, a cada 20 pontos as chances dobram: Fator = ${f(FAC,2)} e Offset = ${f(OFS,2)}. Cada faixa vale F·β·WoE mais a parte do intercepto: de ${f(Math.min(...U.pts),1)} a ${f(Math.max(...U.pts),1)} pontos na utilização.`,
      ex:tx(OFS,2)+'+'+tx(FAC,2)+'\\cdot'+tx(ETA,3)+'='+tx(SCORE,1)},
    {t:'Score e razões', d:'$PD=1/(1+e^{(S-O)/F})$', cap:`O cliente soma ${f(SCORE,0)} pontos, abaixo do corte de ${CUT} (PD de ${pc(PDCUT,2)}), com PD de ${pc(PD)}. Os <b>códigos de razão</b> mostram onde perdeu mais pontos: utilização (−${f(LOST[0],1)}) e atrasos (−${f(LOST[1],1)}).`,
      ex:'PD=\\tfrac{1}{1+'+tx(Math.exp(ETA),2)+'}='+tx(100*PD,1)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'WoE_i=\\ln\\dfrac{\\%\\text{bons}_i}{\\%\\text{maus}_i}=\\ln\\dfrac{g_i/G}{b_i/B}', lbl:'evidência da faixa i em log-odds'},
    {n:1, tex:'IV=\\sum_i\\big(\\%\\text{bons}_i-\\%\\text{maus}_i\\big)\\,WoE_i', lbl:'valor de informação da variável'},
    {n:2, tex:'x_j\\;\\longmapsto\\;WoE_j(x_j)\\ \\text{(por faixa)}', lbl:'transformação por faixas: monotônica e sem dummies'},
    {n:3, tex:'\\ln\\dfrac{P(\\text{bom})}{P(\\text{mau})}=\\beta_0+\\sum_j\\beta_j\\,WoE_j', lbl:'regressão logística sobre os WoE'},
    {n:4, tex:'S=\\text{Offset}+F\\ln(\\text{odds}),\\quad F=\\dfrac{PDO}{\\ln 2}', lbl:'escala de pontos: PDO = 20'},
    {n:5, tex:'PD=\\dfrac{1}{1+e^{(S-\\text{Offset})/F}}', lbl:'do score de volta à PD'}
  ],
  charts:[
    {name:'IV por variável', prov:'calc', note:'Valor de informação das quatro variáveis, calculado das contagens de bons e maus (10.000 contratos, 800 maus). A linha marca 0,3 (início do forte); acima de 0,5, suspeito de vazamento.',
      fn: api => DL.C.bars({cats:V.map(v => v.nm), series:[{name:'IV', vals:V.map(v => v.iv)}], dec:3, xl:'valor de informação (IV)', catHead:'Variável', ref:{v:.3,label:'forte 0,3'}, max:.6, hl:[0]})(api)},
    {name:'Score × PD', prov:'calc', note:'PD em função do score pela escala do exemplo (600 pontos = odds de 50:1, PDO 20): a cada 20 pontos a PD cai quase pela metade. Marcas: o cliente (559,6) e o corte (580).',
      fn: api => { const pts = Array.from({length:49}, (_,i) => { const s = 440 + i*5; return [s, 100/(1+Math.exp((s-OFS)/FAC))]; });
        return DL.C.lines({xmin:440, xmax:680, ymin:0, ymax:30, xl:'score (pontos)', yl:'PD (%)', xt:[440,480,520,560,600,640,680], yt:[0,10,20,30], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'PD pela escala', pts, col:DL.SER[0], w:2.6}], points:[{x:SCORE, y:100*PD, col:DL.SER[4], label:'cliente '+api.nf(100*PD,1)+'%', dx:10, dy:-8},{x:CUT, y:100*PDCUT, col:DL.SER[2], label:'corte '+api.nf(100*PDCUT,2)+'%', dx:10, dy:-8}], dur:2200})(api); }}
  ],
  cards:{
    oque:'Transforma cada variável em faixas com WoE, combina as evidências numa regressão logística e converte o resultado em pontos com PDO, gerando um score auditável.',
    intuicao:'Cada faixa vale uma quantidade de pontos; somar os pontos é somar log-odds. Quem perdeu pontos, e onde, sai direto da tabela.',
    quando:'Application e behavior scores, modelos regulatórios de PD, políticas de corte e alçada, e qualquer decisão que precise de códigos de razão.',
    limite:'Perde informação dentro da faixa e depende de binning estável; interações e não linearidades finas exigem outros modelos. Os β aqui são ilustrativos, não estimados.',
    custo:'Barato: contagens por faixa e uma logística em poucas variáveis; escoragem por tabela de consulta. O custo está no binning, na monotonicidade e na validação.'
  },
  refs:[
    {k:'read', t:'Siddiqi, N. (2006). Credit Risk Scorecards: Developing and Implementing Intelligent Credit Scoring. Wiley.', u:'https://doi.org/10.1002/9781119201731'},
    {k:'paper', t:'Cox, D. R. (1958). The regression analysis of binary sequences. Journal of the Royal Statistical Society: Series B, 20(2), 215–232.', u:'https://doi.org/10.1111/j.2517-6161.1958.tb00292.x'},
    {k:'read', t:'Thomas, L. C.; Edelman, D. B.; Crook, J. N. (2002). Credit Scoring and Its Applications. SIAM.'}
  ],
  books:[]
});
})();
