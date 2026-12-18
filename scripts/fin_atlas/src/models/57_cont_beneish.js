/* M-score de Beneish — Beneish (1999), "The Detection of Earnings Manipulation", Financial Analysts Journal.
   Modelo probit de 8 variáveis; os coeficientes abaixo são os do modelo de 8 variáveis como reproduzidos na literatura
   (constante −4,84; DSRI 0,920; GMI 0,528; AQI 0,404; SGI 0,892; DEPI 0,115; SGAI −0,172; TATA 4,679; LVGI −0,327) — confira com a
   tabela do artigo. O limiar (−1,78) é de uso corrente; no artigo o corte depende do custo relativo dos erros.
   Exemplo: a Tomadora S.A. pede crédito; as demonstrações de t−1 e t são ILUSTRATIVAS. TATA usa a forma simples (LL − FCO)/ativo.
   Premissas do Banco (PD 2,0%, multiplicador 1,5, LGD 45%, EAD R$ 200 mi) também são ilustrativas. Tudo sai de run(). */
(function(){
/* ---------- demonstrações (R$ milhões) ---------- */
const F0 = {rev:1000, rec:120, cogs:600, sga:150, dep:50, ppe:400, ca:350, ta:1000, liab:550};     // t−1
const F1 = {rev:1300, rec:260, cogs:845, sga:190, dep:45, ppe:430, ca:450, ta:1250, liab:750, ni:112, cfo:68};   // t
const COEF = {c0:-4.84, DSRI:0.920, GMI:0.528, AQI:0.404, SGI:0.892, DEPI:0.115, SGAI:-0.172, TATA:4.679, LVGI:-0.327};
const KEYS = ['DSRI','GMI','AQI','SGI','DEPI','SGAI','TATA','LVGI'];
const CUT = -1.78, PD0 = 0.02, MULT = 1.5, LGD = 0.45, EAD = 200;
const erf = x => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a); return s * y; };
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
function run() {
  const a = F0, b = F1;
  const gm0 = (a.rev - a.cogs) / a.rev, gm1 = (b.rev - b.cogs) / b.rev;
  const X = {
    DSRI: (b.rec / b.rev) / (a.rec / a.rev),
    GMI: gm0 / gm1,
    AQI: (1 - (b.ca + b.ppe) / b.ta) / (1 - (a.ca + a.ppe) / a.ta),
    SGI: b.rev / a.rev,
    DEPI: (a.dep / (a.dep + a.ppe)) / (b.dep / (b.dep + b.ppe)),
    SGAI: (b.sga / b.rev) / (a.sga / a.rev),
    TATA: (b.ni - b.cfo) / b.ta,
    LVGI: (b.liab / b.ta) / (a.liab / a.ta)
  };
  const term = {}; KEYS.forEach(k => term[k] = COEF[k] * X[k]);
  const M = COEF.c0 + KEYS.reduce((s, k) => s + term[k], 0);
  const neutral = {}; KEYS.forEach(k => neutral[k] = k === 'TATA' ? 0 : 1);
  const M0 = COEF.c0 + KEYS.reduce((s, k) => s + COEF[k] * neutral[k], 0);
  const dM = {}; KEYS.forEach(k => dM[k] = COEF[k] * (X[k] - neutral[k]));
  const pd1 = PD0 * MULT, el0 = PD0 * LGD * EAD, el1 = pd1 * LGD * EAD;
  return {X, term, M, M0, dM, gm0, gm1, pM:Phi(M), pM0:Phi(M0), pC:Phi(CUT), pd1, el0, el1, over:M - CUT};
}
const R = run(), X = R.X;

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const NAME = {DSRI:'DSRI', GMI:'GMI', AQI:'AQI', SGI:'SGI', DEPI:'DEPI', SGAI:'SGAI', TATA:'TATA', LVGI:'LVGI'};
const ORDER = ['DSRI','GMI','AQI','SGI','DEPI','SGAI','TATA','LVGI'];
const top = ORDER.slice().sort((p, q) => R.dM[q] - R.dM[p]);

DL.model({
  id:'beneish', name:'M-score de Beneish', full:'Detecção de manipulação do lucro: oito índices e um probit', year:1999,
  authors:'Messod D. Beneish', venue:'Financial Analysts Journal',
  fam:'cont', tipo:'det', apps:['credito','supervisao'],
  summary:`O M-score resume oito índices das demonstrações em um escore probit. A Tomadora S.A. marca M = ${nf(R.M,2)}, acima do limiar de ${nf(CUT,2)}, puxada pelo salto das contas a receber (DSRI = ${nf(X.DSRI,2)}): vira alerta no comitê de crédito.`,
  diaTitle:'demonstrações → 8 índices → M-score → o que pesa → limiar → comitê',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end'},o||{}));
    const ln = (x1,y1,x2,y2,n,o)=>{ o = o||{}; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:o.s!=null?o.s:n,n,hot:o.hot||[]})}/>`; };
    const rect = (x,y,w,h,n,fill,op)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(w,1).toFixed(1)}" height="${Math.max(h,1).toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n})}/>`;
    /* 1. tabela de demonstrações */
    const rows = [['Receita',F0.rev,F1.rev],['Contas a receber',F0.rec,F1.rec],['Custo dos produtos',F0.cogs,F1.cogs],['SG&A',F0.sga,F1.sga],['Depreciação',F0.dep,F1.dep],
      ['Imobilizado líquido',F0.ppe,F1.ppe],['Ativo circulante',F0.ca,F1.ca],['Ativo total',F0.ta,F1.ta],['Passivo total',F0.liab,F1.liab]];
    let tab = Rr(236,72,'t−1',0,{c:'tmb'}) + Rr(304,72,'t',0,{c:'tmb'}) + ln(30,78,308,78,0,{col:'#9aa7b5',s:0});
    rows.forEach((r, i) => { const y = 96 + i * 19; tab += L(32,y,r[0],0,{size:11}) + Rr(236,y,nf(r[1],0),0,{size:11,c:'tmb'}) + Rr(304,y,nf(r[2],0),0,{size:11,c:'tmb'}); });
    tab += ln(30,271,308,271,0,{col:'#c3ccd6',dash:'2 3',s:0}) + L(32,284,'Lucro '+F1.ni+' · caixa operacional '+F1.cfo+' (t)',0,{size:10.5});
    /* 2. índices */
    const idx = ORDER.map((k, i) => D.box({x:i % 2 ? 178 : 30, y:346 + Math.floor(i / 2) * 44, w:136, h:38, t:k, sub:nf(X[k], k === 'TATA' ? 4 : 3), fs:14, s:1, n:1, badge:false, c:k === 'DSRI' ? 'gold' : (i % 2 ? '' : 'soft')})).join('');
    /* 3. coeficientes × índices */
    let ct = L(362,70,'variável',2,{c:'tmb'}) + Rr(466,70,'coef.',2,{c:'tmb'}) + Rr(540,70,'índice',2,{c:'tmb'}) + Rr(626,70,'termo',2,{c:'tmb'}) + ln(356,76,632,76,2,{s:2});
    ct += L(362,95,'constante',2,{size:11}) + Rr(466,95,nf(COEF.c0,3),2,{size:11}) + Rr(626,95,nf(COEF.c0,3),2,{size:11,c:'tmb'});
    ORDER.forEach((k, i) => { const y = 95 + (i + 1) * 21; ct += L(362,y,k,2,{size:11}) + Rr(466,y,nf(COEF[k],3),2,{size:11}) + Rr(540,y,nf(X[k],k === 'TATA' ? 4 : 3),2,{size:11}) + Rr(626,y,nf(R.term[k],3),2,{size:11,c:'tmb'}); });
    ct += ln(356,288,632,288,2,{col:'#c3ccd6',dash:'2 3',s:2});
    /* 5. contribuições ao M (plate 4, coluna 2 embaixo) */
    const zx = 452, sc = 230;
    let cb = ln(zx,384,zx,532,3,{col:'#7b8794',s:3});
    ORDER.forEach((k, i) => { const y = 392 + i * 17, v = R.dM[k], w = Math.abs(v) * sc;
      cb += L(360,y+9,k,3,{size:10.5}) + rect(v >= 0 ? zx : zx - w, y, w, 12, 3, v >= 0 ? HUE[1] : HUE[0]) + (v >= 0 ? L(zx + w + 4, y + 10, '+' + nf(v,3), 3, {size:10,c:'tmb'}) : Rr(zx - w - 4, y + 10, nf(v,3), 3, {size:10,c:'tmb'})); });
    /* 6. escala do M */
    const sx0 = 690, sx1 = 924, mlo = -3.5, mhi = 0, SX = m => sx0 + (m - mlo) / (mhi - mlo) * (sx1 - sx0), sy = 214;
    let sc6 = rect(SX(CUT), sy - 22, SX(mhi) - SX(CUT), 44, 4, '#b0413e', .10) + ln(sx0,sy,sx1,sy,4,{col:'#7b8794',s:4});
    [-3,-2,-1,0].forEach(m => { sc6 += ln(SX(m),sy-4,SX(m),sy+4,4,{col:'#7b8794',s:4}) + T(SX(m),sy+19,nf(m,0),4,{size:10,hot:[]}); });
    sc6 += ln(SX(CUT),sy-40,SX(CUT),sy+30,4,{col:'#b0413e',w:1.6,dash:'5 3',s:4}) + T(SX(CUT),sy-46,'limiar '+nf(CUT,2),4,{size:10.5,c:'tmb'});
    sc6 += `<circle cx="${SX(R.M0).toFixed(1)}" cy="${sy}" r="5.5" fill="#7b8794" ${D.dat({s:4,n:4})}/>${T(SX(R.M0),sy-12,'neutra '+nf(R.M0,2),4,{size:10,hot:[]})}`;
    sc6 += `<circle cx="${SX(R.M).toFixed(1)}" cy="${sy}" r="6.5" fill="${HUE[1]}" ${D.dat({s:4,n:4})}/>${T(SX(R.M)+8,sy+50,'Tomadora '+nf(R.M,2),4,{size:11,c:'tmb',a:'middle'})}`;
    sc6 += T(SX(-0.7),sy-26,'zona de alerta',4,{size:10,c:'t2',hot:[]});
    return `
    <!-- 1. Demonstrações -->
    ${D.plate({x:16,y:40,w:304,h:250,label:'TOMADORA S.A. · DEMONSTRAÇÕES (R$ MI)',tw:272,s:0,n:0,hot:[0]})}
    ${tab}
    <!-- 2. Índices -->
    ${D.plate({x:16,y:316,w:304,h:224,label:'OS 8 ÍNDICES (t CONTRA t−1)',tw:210,s:1,n:1,hot:[1]})}
    ${D.edge([[168,290],[168,314]],{s:1,n:1,flow:false})}
    ${idx}
    <!-- 3. M-score -->
    ${D.plate({x:344,y:40,w:300,h:304,label:'M-SCORE = CONSTANTE + Σ COEF × ÍNDICE',tw:290,s:2,n:2,hot:[2]})}
    ${D.edge([[320,430],[332,430],[332,170],[344,170]],{s:2,n:2,flow:false})}
    ${ct}
    ${D.box({x:362,y:296,w:268,h:38,t:'M = '+nf(R.M,3),sub:'soma dos termos',fs:15,s:2,n:2,badge:false,c:'gold'})}
    <!-- 4. Contribuições -->
    ${D.plate({x:344,y:364,w:300,h:176,label:'CONTRIBUIÇÃO AO M · VS. NEUTRA',tw:236,s:3,n:3,hot:[3]})}
    ${D.edge([[494,344],[494,364]],{s:3,n:3,flow:false})}
    ${cb}
    <!-- 5. Escala -->
    ${D.plate({x:668,y:40,w:276,h:304,label:'M-SCORE × LIMIAR',tw:150,s:4,n:4,hot:[4]})}
    ${D.edge([[644,452],[656,452],[656,192],[668,192]],{s:4,n:4,flow:false})}
    ${L(684,74,'M neutra: todos os índices = 1, TATA = 0',4,{size:10,c:'t2'})}
    ${sc6}
    ${L(684,276,'probit: Φ(M) = '+pc(R.pM,1)+' (Tomadora)',4,{size:11,c:'tmb'})}
    ${L(684,296,'Φ(neutra) = '+pc(R.pM0,1)+' · Φ(limiar) = '+pc(R.pC,1),4,{size:10.5})}
    ${L(684,318,'não é a probabilidade real de fraude',4,{size:10,c:'t2'})}
    <!-- 6. Comitê -->
    ${D.plate({x:668,y:364,w:276,h:176,label:'COMITÊ DE CRÉDITO',tw:150,s:5,n:5,hot:[5]})}
    ${D.edge([[806,344],[806,364]],{s:5,n:5,flow:false})}
    ${D.box({x:684,y:386,w:244,h:34,t:'M '+nf(R.M,2)+' > '+nf(CUT,2)+' → alerta',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:684,y:428,w:244,h:34,t:'PD '+pc(PD0,1)+' → '+pc(R.pd1,1)+' (× '+nf(MULT,1)+')',fs:13,s:5,n:5,badge:false,c:'soft'})}
    ${D.box({x:684,y:470,w:244,h:56,t:'Perda esperada '+nf(R.el0,1)+' → '+nf(R.el1,1),sub:'PD × LGD '+pc(LGD,0)+' × EAD R$ '+EAD+' mi',fs:13,s:5,n:5,c:'gold'})}
    `;
  },
  steps:[
    {t:'Demonstrações', d:'t−1 e t', cap:`A Tomadora S.A. pede crédito e o comitê olha duas demonstrações seguidas: t−1 e t. A receita cresceu 30% (R$ ${F0.rev} para ${F1.rev} mi), mas as contas a receber mais que dobraram (R$ ${F0.rec} para ${F1.rec} mi). Os números são <b>ilustrativos</b>.`,
      sym:[['REV','receita'],['REC','contas a receber'],['TA','ativo total']],
      ex:`\\dfrac{REC}{REV}:\\ \\dfrac{${F0.rec}}{${nf(F0.rev,0).replace('.','\\,')}}=${tx(F0.rec/F0.rev*100,1)}\\%\\ \\to\\ \\dfrac{${F1.rec}}{${nf(F1.rev,0).replace('.','\\,')}}=${tx(F1.rec/F1.rev*100,1)}\\%`},
    {t:'Oito índices', d:'t contra t−1', cap:`Cada índice compara o ano t com o t−1. DSRI (contas a receber sobre vendas) = ${nf(X.DSRI,3)}, GMI (margem bruta) = ${nf(X.GMI,3)}, AQI (qualidade dos ativos) = ${nf(X.AQI,3)}, SGI (crescimento) = ${nf(X.SGI,3)}, DEPI, SGAI, LVGI e TATA (accruals sobre o ativo) = ${nf(X.TATA,4)}. Índice 1 é neutro, exceto TATA, em que o neutro é 0.`,
      sym:[['DSRI','days sales in receivables index'],['GMI','gross margin index'],['AQI','asset quality index'],['SGI','sales growth index'],['TATA','total accruals to total assets']],
      ex:`DSRI=\\dfrac{${tx(F1.rec/F1.rev,4)}}{${tx(F0.rec/F0.rev,4)}}=${tx(X.DSRI,3)}`},
    {t:'M-score', d:'constante + Σ βX', cap:`O M-score é um probit de oito variáveis, com uma constante e um coeficiente por índice. M = −4,84 + 0,920·DSRI + 0,528·GMI + 0,404·AQI + 0,892·SGI + 0,115·DEPI − 0,172·SGAI + 4,679·TATA − 0,327·LVGI. Para a Tomadora, a soma dá M = ${nf(R.M,2)}. Uma empresa neutra (índices 1, TATA 0) teria M = ${nf(R.M0,2)}.`,
      sym:[['M','M-score (escore probit de manipulação)']],
      ex:`M=${tx(COEF.c0,2)}+${tx(R.term.DSRI,3)}+${tx(R.term.GMI,3)}+\\dots=${tx(R.M,2)}`},
    {t:'O que pesa', d:'contribuição ao M', cap:`Subtraindo a empresa neutra, ${nf(R.M - R.M0,2)} ponto de M vem dos desvios da Tomadora. O maior é o DSRI (${nf(R.dM.DSRI,3)}), seguido do SGI (${nf(R.dM.SGI,3)}) e do TATA (${nf(R.dM.TATA,3)}): contas a receber disparando, crescimento rápido e lucro sem caixa. O LVGI e o SGAI quase não contam. Os demais índices somam o resto.`,
      sym:[['\\Delta M_j','contribuição do índice j sobre a empresa neutra']],
      ex:`\\Delta M_{DSRI}=${tx(COEF.DSRI,3)}\\,(${tx(X.DSRI,3)}-1)=${tx(R.dM.DSRI,3)}`},
    {t:'Limiar e probit', d:`M > ${nf(CUT,2)}`, cap:`O limiar de uso corrente é M > ${nf(CUT,2)}; a Tomadora passa dele por ${nf(R.over,2)}. O probit converte o escore em Φ(M) = ${pc(R.pM,1)}, contra ${pc(R.pM0,1)} da empresa neutra e ${pc(R.pC,1)} no limiar. Φ(M) é um índice relativo à amostra do artigo, não a probabilidade real de manipulação. O corte ideal depende do custo relativo dos erros do Banco.`,
      sym:[['\\Phi','função de distribuição normal padrão (probit)']],
      ex:`\\Phi(${tx(R.M,2)})=${tx(R.pM*100,1)}\\%\\ ;\\quad ${tx(R.M,2)}>${tx(CUT,2)}`},
    {t:'Comitê de crédito', d:'alerta e PD', cap:`Acima do limiar, o analista pede demonstrações auditadas e revê a operação. Como política do exemplo, a PD interna sobe de ${pc(PD0,1)} para ${pc(R.pd1,1)} (× ${nf(MULT,1)}). Com LGD de ${pc(LGD,0)} e EAD de R$ ${EAD} mi, a perda esperada passa de R$ ${nf(R.el0,1)} mi para R$ ${nf(R.el1,1)} mi. O M-score é triagem, não prova: o alerta abre a investigação.`,
      sym:[['EL','perda esperada (PD × LGD × EAD)']],
      ex:`EL=${tx(R.pd1,3)}\\times${tx(LGD,2)}\\times${EAD}=${tx(R.el1,1)}\\ \\text{(R\\$ mi)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'TATA_t=\\dfrac{NI_t-CFO_t}{TA_t}', lbl:'accruals totais sobre ativo (forma simples; o artigo detalha o capital de giro)'},
    {n:1, tex:'DSRI=\\dfrac{REC_t/REV_t}{REC_{t-1}/REV_{t-1}}', lbl:'índice de contas a receber; os outros seguem t contra t−1'},
    {n:2, tex:'M=-4{,}84+0{,}920\\,DSRI+0{,}528\\,GMI+0{,}404\\,AQI+0{,}892\\,SGI', lbl:'M-score (metade 1 de 2)'},
    {n:2, tex:'\\phantom{M=}+0{,}115\\,DEPI-0{,}172\\,SGAI+4{,}679\\,TATA-0{,}327\\,LVGI', lbl:'M-score (metade 2 de 2)'},
    {n:3, tex:'\\Delta M_j=\\beta_j\\,(X_j-X_j^{neutro})', lbl:'contribuição de cada índice, comparado à empresa neutra'},
    {n:4, tex:'\\Phi(M)=\\Pr(Z\\le M),\\ Z\\sim N(0,1)', lbl:'probit; alerta se M > −1,78 (limiar de uso corrente)'},
    {n:5, tex:'EL=PD\\times LGD\\times EAD', lbl:'perda esperada do Banco após o alerta'}
  ],
  charts:[
    {name:'Índices da Tomadora', prov:'calc', note:`Os sete índices em razão de t contra t−1 (1,0 = neutro), calculados exatamente sobre demonstrações <b>ilustrativas</b>; o TATA (${nf(X.TATA,4)}) fica de fora da escala. O DSRI de ${nf(X.DSRI,2)} diz que a razão contas a receber/vendas subiu ${nf((X.DSRI-1)*100,0)}%.`,
      fn: api => { const ks = ['DSRI','GMI','AQI','SGI','DEPI','SGAI','LVGI'];
        return DL.C.bars({horiz:false, cats:ks, series:[{name:'índice (1,0 = neutro)', vals:ks.map(k => X[k]), colf:i => i === 0 ? DL.SER[1] : DL.SER[0]}], dec:3, catHead:'Índice', yl:'t contra t−1', ny:4, max:1.9, min:0, ref:{v:1, label:'neutro 1,0'}, hl:[0]})(api); }},
    {name:'Probit × M-score', prov:'calc', note:`Φ(M) exato para M de −4 a −0,5, com os coeficientes do modelo de 8 variáveis como reproduzidos na literatura (confira no artigo). Φ não é a probabilidade real de manipulação.`,
      fn: api => { const pts = []; for (let m = -4; m <= -0.499; m += 0.1) pts.push([+m.toFixed(1), Phi(m)]);
        return DL.C.lines({series:[{name:'Φ(M)', pts, col:DL.SER[0]}],
          points:[{x:R.M0, y:R.pM0, label:'neutra ' + pc(R.pM0, 1), dx:-8, dy:-10, align:'right', col:DL.SER[2]}, {x:CUT, y:R.pC, label:'limiar ' + pc(R.pC, 1), dx:-8, dy:-8, align:'right', col:DL.SER[4]}, {x:R.M, y:R.pM, label:'Tomadora ' + pc(R.pM, 1), dx:-8, dy:-8, align:'right', col:DL.SER[1]}],
          marks:[{x:CUT, label:'limiar'}], xmin:-4, xmax:-0.5, ymin:0, ymax:0.35, xt:[-4,-3,-2,-1], xl:'M-score', yl:'Φ(M)', xf:v => nf(v, 0), yf:v => nf(v * 100, 0) + '%', tf:v => nf(v * 100, 2) + '%', ny:5})(api); }},
    {name:'Perda esperada', prov:'calc', note:`Contas exatas, com premissas do exemplo: PD de ${pc(PD0,1)} (×${nf(MULT,1)} após o alerta = ${pc(R.pd1,1)}), LGD ${pc(LGD,0)} e EAD de R$ ${EAD} mi. A perda esperada passa de R$ ${nf(R.el0,1)} para R$ ${nf(R.el1,1)} mi.`,
      fn: api => DL.C.bars({horiz:false, cats:['Antes do alerta', 'Após o alerta'], series:[{name:'perda esperada (R$ mi)', vals:[R.el0, R.el1], colf:i => DL.SER[i]}], dec:1, catHead:'Cenário', yl:'R$ milhões', ny:4, max:3.2, hl:[1]})(api)}
  ],
  cards:{
    oque:'Resume oito índices contábeis em um escore probit (o M-score) para sinalizar empresas com indícios de manipulação do lucro. Índices altos de contas a receber, de crescimento e de accruals empurram o escore para cima.',
    intuicao:'Quem infla o lucro deixa marcas: recebíveis crescem mais que as vendas, os accruals dominam o lucro, a margem aperta. O M-score junta as marcas em um único número.',
    quando:'Triagem de tomadores antes do crédito e no monitoramento; como alerta ao comitê, à auditoria e à supervisão, sempre antes de uma análise de campo e nunca como prova.',
    limite:'Pontua semelhança com a amostra do artigo, não fraude provada. O limiar troca falsos positivos por falsos negativos; setores e países diferentes pedem recalibração, e os índices variam muito com operações atípicas.',
    custo:'Muito baixo: contas de balanço e demonstração do resultado de dois anos seguidos. O custo real está em investigar os alertas, que são muitos quando o limiar é baixo.'
  },
  refs:[
    {k:'paper', t:'Beneish, M. D. (1999). The Detection of Earnings Manipulation. Financial Analysts Journal, 55(5), 24–36.', u:'https://doi.org/10.2469/faj.v55.n5.2296'}
  ],
  books:[['penman','Qualidade do lucro, accruals e reformulação das demonstrações']]
});
})();
