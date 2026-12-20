/* Discrete-Time Hazard Logit — Allison (1982). Painel pessoa-período, baseline α_t por mês, covariáveis que variam
   no tempo (macro e comportamento), verossimilhança = logit empilhado, sobrevivência por produto e PD lifetime
   ponderada por cenários (IFRS 9 forward-looking). Números calculados aqui a partir de h₀(t) e β. */
(function(){
const f1 = v => Math.round(v*10)/10;
const nf = (v, d=1) => v.toFixed(d).replace('.', ',');
const sg = u => 1/(1+Math.exp(-u)), lg = p => Math.log(p/(1-p));
const h0 = t => .0012 + .0055*(t/6)*Math.exp(1-t/6);            /* hazard mensal de base (pico no 6º mês) */
const BD = .15;                                                  /* β do desemprego por p.p. */
const SCN = {base:t => 0, adv:t => Math.min(t,12)/12*3, oti:t => -Math.min(t,12)/12};
const curve = (dfun, xb=0, T=36) => { let S = 1; const out = [[0,0]]; for (let t=1;t<=T;t++){ S *= 1 - sg(lg(h0(t)) + xb + BD*dfun(t)); out.push([t, 1-S]); } return out; };
const PB = curve(SCN.base), PA = curve(SCN.adv), PO = curve(SCN.oti);
const PW = PB.map((p, i) => [p[0], .5*p[1] + .3*PA[i][1] + .2*PO[i][1]]);
const pth = (pts, X, Y) => 'M' + pts.map(p => f1(X(p[0]))+' '+f1(Y(p[1]))).join(' L');
const EX = t => 366 + t/36*234, EY = v => 500 - v/.15*116;
const UX = t => 668 + t/36*122, UY = d => 440 - (d-6)/6*100;

DL.model({
  id:'discrete_time_hazard_logit', name:'Hazard Discreto Logit', full:'Hazard em tempo discreto com painel pessoa-período', year:1982,
  authors:'Paul D. Allison', venue:'Sociological Methodology 13',
  fam:'cred', tipo:'sup', apps:['tab','ts'],
  summary:'Transforme cada contrato em uma linha por mês em risco e rode uma regressão logística: sai a probabilidade de default mês a mês, com macroeconomia e comportamento que mudam no tempo, e a curva de PD lifetime.',
  diaTitle:'painel pessoa-período, logit do hazard e cenários',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* ---------- A: painel pessoa-período ---------- */
    let A = D.plate({x:20,y:34,w:280,h:242,label:'CONTRATO → PESSOA-PERÍODO',s:0,n:0,hot:[0]});
    A += D.box({x:34,y:54,w:118,h:38,t:'contrato 17',sub:'6 meses · default',s:0,n:0,fs:12.5});
    A += D.box({x:168,y:54,w:118,h:38,t:'contrato 42',sub:'4 meses · censura',s:0,n:0,fs:12.5,badge:false});
    A += D.edge([[93,92],[93,106]], {s:0, n:0, flow:false}) + D.edge([[227,92],[227,106]], {s:0, n:0, flow:false});
    const CX = [48, 78, 134, 200, 262];
    ['i','t','desemp.','atraso','y'].forEach((h, j) => { A += D.txt(CX[j], 121, h, {c:'tmb', s:0, n:0, hot:[0], size:11.5}); });
    A += D.edge([[34,128],[286,128]], {s:0, n:0, hot:[], flow:false, noarrow:true});
    A += `<rect x="34" y="194" width="252" height="16" rx="3" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:0,n:0})}/>`;
    [['17','1','8,0%','0','0'],['17','2','8,2%','0','0'],['⋮','','⋮','',''],['17','5','8,8%','1','0'],['17','6','9,0%','1','1'],['42','1','8,0%','0','0'],['⋮','','⋮','',''],['42','4','8,6%','0','0']].forEach((r, i) => {
      r.forEach((v, j) => { if (v) A += D.txt(CX[j], 143 + i*16, v, {c:'tm', s:0, n:0, size:11, hot:(i===4&&j===4)?[0,3]:[]}); });
    });
    A += D.txt(160, 271, '1 linha por contrato-mês em risco', {c:'t2', s:0, n:0, size:11});
    /* ---------- B: baseline α_t ---------- */
    let B = D.plate({x:320,y:34,w:300,h:242,label:'BASELINE · UM α POR MÊS',s:1,n:1,hot:[1]});
    B += D.edge([[358,64],[358,232],[604,232]], {s:1, n:1, hot:[], flow:false, noarrow:true, r:0});
    B += D.bars({x:362,y:72,w:238,h:160,vals:Array.from({length:24}, (_, i) => h0(i+1)),max:.008,gap:2,s:1,n:1});
    [[0,'0'],[.004,'0,4%'],[.008,'0,8%']].forEach(([v, l]) => { B += D.txt(352, f1(232 - v/.008*160 + 4), l, {c:'tm', a:'end', s:1, n:1, size:10.5}); });
    [1,6,12,18,24].forEach(t => { B += D.txt(f1(362 + (t-1)*238/24 + 238/48), 248, String(t), {c:'tm', s:1, n:1, size:10.5}); });
    B += D.txt(480, 268, 'mês desde a originação (t)', {c:'t2', s:1, n:1, size:11});
    B += D.txt(368, 66, sb('h','0')+'(t) = σ('+sb('α','t')+')', {c:'tmb', a:'start', s:1, n:1, hot:[1]});
    B += D.call({x:f1(362 + 5*238/24 + 238/48), y:96, tx:470, ty:94, t:'', s:1, n:1});
    B += D.txt(474, 92, 'pico no 6º mês', {c:'t2', a:'start', s:1, n:1, size:11});
    B += D.txt(474, 108, sb('α','6')+' = −5,0 → 0,67%', {c:'tmb', a:'start', s:1, n:1, hot:[1], size:11.5});
    /* ---------- C: preditor linear no mês 6 ---------- */
    let C = D.plate({x:640,y:34,w:300,h:242,label:'LOGIT DO HAZARD · MÊS 6',s:2,n:2,hot:[2]});
    [['Δ desemprego','+1,0','0,15','0,15'],['atraso 1–30 d','1','0,80','0,80'],['Δ utilização','+0,30','0,50','0,15']].forEach(([l, x, b, p], r) => {
      const y = 54 + r*32;
      C += D.txt(650, y+17, l, {c:'t2', a:'start', s:2, n:2, size:11});
      C += D.box({x:734,y,w:50,h:26,t:x,s:2,n:2,fs:12.5,badge:false,rx:5});
      C += D.txt(794, y+18, '×', {c:'t2', s:2, n:2, size:13});
      C += D.box({x:804,y,w:50,h:26,t:b,s:2,n:2,fs:12.5,badge:false,rx:5,c:'soft'});
      C += D.txt(862, y+18, '= '+p, {c:'tm', a:'start', s:2, n:2, size:11});
    });
    C += D.edge([[884,150],[884,170]], {s:2, n:2, flow:false});
    C += D.op({x:884,y:186,r:16,t:'Σ',s:2,n:2});
    C += D.box({x:654,y:172,w:110,h:28,t:sb('α','6')+' = −5,0',s:2,n:1,hot:[2],fs:13,badge:false,c:'dark'});
    C += D.edge([[764,186],[868,186]], {s:2, n:2, label:'baseline + xβ', lx:816, ly:180});
    C += D.edge([[884,202],[884,216]], {s:2, n:2, flow:false});
    C += D.box({x:854,y:216,w:60,h:26,t:'σ(η)',s:2,n:2,fs:12.5,badge:false});
    C += D.txt(840, 234, 'η = −3,90 → h = 1,98%', {c:'tmb', a:'end', s:2, n:2, hot:[2]});
    C += D.txt(790, 262, 'xβ = 1,10 · hazard ×2,9', {c:'t2', s:2, n:2, size:11});
    /* ---------- D: verossimilhança ---------- */
    let Dd = D.plate({x:20,y:306,w:280,h:234,label:'VEROSSIMILHANÇA · LOGIT EMPILHADO',s:3,n:3,hot:[3]});
    const YV = [0,0,0,0,0,1,0,0,0,0], HV = [.3,.5,.6,.7,1.7,2.0,.3,.5,.6,.7];
    Dd += D.txt(38, 349, sb('y','it'), {c:'tmb', s:3, n:3, hot:[3]}) + D.txt(38, 381, sb('ĥ','it'), {c:'tmb', s:3, n:3, hot:[3]});
    Dd += D.grid({x:54,y:334,rows:1,cols:10,cell:22,gap:2,vals:YV,s:3,n:0,hot:[3]});
    Dd += D.grid({x:54,y:366,rows:1,cols:10,cell:22,gap:2,vals:HV.map(v => v/2.4),s:3,n:2,hot:[3]});
    YV.forEach((v, i) => { Dd += D.txt(65 + i*24, 349, String(v), {c:'tm', s:3, n:3, size:10.5}); });
    HV.forEach((v, i) => { Dd += D.txt(65 + i*24, 381, nf(v), {c:'tm', s:3, n:3, size:10}); });
    Dd += D.txt(290, 404, 'ĥ em % ao mês', {c:'t2', a:'end', s:3, n:3, size:10.5});
    Dd += D.edge([[172,410],[172,422]], {s:3, n:3, flow:false});
    Dd += D.box({x:46,y:422,w:240,h:40,t:'regressão logística binomial',sub:'α̂, β̂ por máxima verossimilhança',s:3,n:3,fs:12.5});
    Dd += D.txt(160, 488, '20 mil contratos → 412 mil linhas', {c:'tmb', s:3, n:3, hot:[3], size:12});
    Dd += D.txt(160, 512, 'y ln h + (1 − y) ln(1 − h) por linha', {c:'t2', s:3, n:3, size:11});
    /* ---------- E: sobrevivência por produto ---------- */
    let E = D.plate({x:320,y:306,w:300,h:234,label:'SOBREVIVÊNCIA · PRODUTO',s:4,n:4,hot:[4]});
    const bx = (x, t) => D.box({x,y:328,w:46,h:28,t,s:4,n:4,fs:12,badge:false,rx:5});
    E += bx(332, '1 − '+sb('h','1')) + D.txt(389, 347, '×', {c:'t2', s:4, n:4, size:13}) + bx(400, '1 − '+sb('h','2')) + D.txt(457, 347, '×', {c:'t2', s:4, n:4, size:13});
    E += D.txt(471, 346, '⋯', {c:'t2', s:4, n:4, size:13}) + D.txt(485, 347, '×', {c:'t2', s:4, n:4, size:13}) + bx(496, '1 − '+sb('h','t')) + D.txt(554, 347, '=', {c:'t2', s:4, n:4, size:13});
    E += D.box({x:566,y:328,w:46,h:28,t:'S(t)',s:4,n:4,fs:12.5,c:'dark'});
    E += D.edge([[366,380],[366,500],[604,500]], {s:4, n:4, hot:[], flow:false, noarrow:true, r:0});
    [[0,'0'],[.05,'5%'],[.10,'10%'],[.15,'15%']].forEach(([v, l]) => { E += D.txt(360, f1(EY(v)+4), l, {c:'tm', a:'end', s:4, n:4, size:10.5}); });
    [0,12,24,36].forEach(t => { E += D.txt(f1(EX(t)), 515, String(t), {c:'tm', s:4, n:4, size:10.5}); });
    E += D.txt(483, 532, 'meses · PD acumulada do cliente-base', {c:'t2', s:4, n:4, size:11});
    E += D.edge([[f1(EX(12)),500],[f1(EX(12)),f1(EY(PB[12][1]))]], {s:4, n:4, hot:[], dash:true, noarrow:true, flow:false});
    E += D.curve(pth(PB, EX, EY), {s:4, n:4, w:3});
    E += `<circle cx="${f1(EX(12))}" cy="${f1(EY(PB[12][1]))}" r="4.5" fill="var(--bc)" ${D.dat({s:4,n:4})}/><circle cx="${f1(EX(36))}" cy="${f1(EY(PB[36][1]))}" r="4.5" fill="var(--bc)" ${D.dat({s:4,n:4})}/>`;
    E += D.txt(452, 474, 'PD 12m = '+nf(PB[12][1]*100,2)+'%', {c:'tmb', a:'start', s:4, n:4, hot:[4]});
    E += D.txt(598, 394, 'PD 36m = '+nf(PB[36][1]*100,2)+'%', {c:'tmb', a:'end', s:4, n:4, hot:[4]});
    /* ---------- F: cenários macro ---------- */
    let F = D.plate({x:640,y:306,w:300,h:234,label:'CENÁRIOS MACRO · IFRS 9',s:5,n:5,hot:[5]});
    F += D.edge([[668,336],[668,440],[796,440]], {s:5, n:5, hot:[], flow:false, noarrow:true, r:0});
    [[6,'6%'],[9,'9%'],[12,'12%']].forEach(([d, l]) => { F += D.txt(662, f1(UY(d)+4), l, {c:'tm', a:'end', s:5, n:5, size:10.5}); });
    F += D.txt(668, 455, '0', {c:'tm', s:5, n:5, size:10.5}) + D.txt(790, 455, '36', {c:'tm', s:5, n:5, size:10.5}) + D.txt(729, 455, 'mês', {c:'t2', s:5, n:5, size:10.5});
    F += D.txt(676, 334, 'desemprego', {c:'t2', a:'start', s:5, n:5, size:11});
    const up = f => Array.from({length:37}, (_, t) => [t, 8 + f(t)]);
    F += D.curve(pth(up(SCN.adv), UX, UY), {s:5, n:4, w:2.4}) + D.curve(pth(up(SCN.base), UX, UY), {s:5, n:5, w:2.4}) + D.curve(pth(up(SCN.oti), UX, UY), {s:5, n:2, w:2.4});
    const scn = [['adverso · 30%', PA, 4, 336],['base · 50%', PB, 5, 382],['otimista · 20%', PO, 2, 428]];
    scn.forEach(([t, P, n, y]) => { F += D.box({x:818,y,w:114,h:36,t,sub:'PD 36m '+nf(P[36][1]*100,1)+'%',s:5,n,hot:[5],fs:12,badge:false}); });
    F += D.edge([[792,f1(UY(11))],[818,354]], {s:5, n:4, hot:[5], curve:true, flow:false}) + D.edge([[792,f1(UY(8))],[818,400]], {s:5, n:5, curve:true, flow:false}) + D.edge([[792,f1(UY(7))],[818,446]], {s:5, n:2, hot:[5], curve:true, flow:false});
    F += D.edge([[875,464],[875,478]], {s:5, n:5, flow:false});
    F += D.op({x:875,y:494,r:15,t:'Σ',s:5,n:5});
    F += D.txt(854, 499, 'PD 36m ponderada = '+nf(PW[36][1]*100,1)+'%', {c:'tmb', a:'end', s:5, n:5, hot:[5]});
    F += D.txt(790, 528, 'pesos pₛ dos cenários · visão prospectiva', {c:'t2', s:5, n:5, size:10.5});
    return A + B + C + Dd + E + F;
  },
  onStep:(k, svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Pessoa-período', d:'uma linha por mês', cap:'O histórico de cada contrato vira um painel: uma linha por mês em que ele esteve em risco, com y = 1 só no mês do default. O censurado apenas para de gerar linhas, sem enviesar a estimativa.',
      ex:'c_{17}:\\;6\\text{ linhas},\\;y=(0,0,0,0,0,1)'},
    {t:'Baseline por mês', d:'$\\alpha_t$', cap:'Cada mês de vida tem o seu próprio intercepto α<sub>t</sub> (dummies ou spline), que desenha o hazard de base sem impor forma paramétrica. No crédito pessoal ele sobe até o 6º mês e depois decai.',
      ex:'h_0(6)=\\sigma(-5{,}0)=0{,}67\\%\\text{ ao mês}'},
    {t:'Covariáveis no tempo', d:'$x_{it}^{\\top}\\beta$', cap:'As covariáveis mudam mês a mês: desemprego, atraso de 1 a 30 dias, uso do limite. No 6º mês elas somam xβ = 1,10 ao logit e levam o hazard de 0,67% para 1,98% ao mês.',
      ex:'\\eta=-5{,}0+1{,}10=-3{,}90\\;\\Rightarrow\\;h=\\sigma(\\eta)=1{,}98\\%'},
    {t:'Logit empilhado', d:'uma Bernoulli por linha', cap:'A verossimilhança é um produto de Bernoullis, uma por linha do painel: estimar o modelo é rodar uma regressão logística nos dados empilhados (Allison, 1982). Mesmo software e mesma validação da PD de 12 meses.',
      sym:[['y_{it}\\in\\{0,1\\}','default no mês t'],['h_{it}','hazard previsto']]},
    {t:'Sobrevivência', d:'$S(t)=\\prod_s(1-h_s)$', cap:'Chegar vivo ao mês t exige sobreviver a cada mês anterior, então S(t) é o produto das chances mensais. Para o cliente-base, a PD de 12 meses é 6,73% e a de 36 meses, 12,33%.',
      ex:'PD_{36}=1-\\prod_{s=1}^{36}(1-h_s)=12{,}33\\%'},
    {t:'Cenários macro', d:'$\\sum_s p_s\\,PD_s$', cap:'O IFRS 9 exige visão prospectiva: o mesmo modelo roda com trajetórias de desemprego base, adversa e otimista. Ponderada por 50%, 30% e 20%, a PD de 36 meses sobe para 13,5%, acima do cenário base.',
      ex:'0{,}5\\cdot12{,}3+0{,}3\\cdot17{,}1+0{,}2\\cdot11{,}1=13{,}5\\%'}
  ],
  fm:[
    {n:0, tex:'y_{it}=\\mathbb{1}\\{\\text{default no mês }t\\},\\quad t=1,\\dots,T_i', lbl:'painel pessoa-período: só os meses em risco'},
    {n:1, tex:'h_0(t)=\\sigma(\\alpha_t)=\\frac{1}{1+e^{-\\alpha_t}}', lbl:'hazard de base: um intercepto por mês de vida'},
    {n:2, tex:'\\operatorname{logit}h_{it}=\\alpha_t+x_{it}^{\\top}\\beta', lbl:'o modelo: logit do hazard com covariáveis no tempo'},
    {n:3, tex:'\\ell=\\sum_{i,t}\\big[y_{it}\\ln h_{it}+(1-y_{it})\\ln(1-h_{it})\\big]', lbl:'verossimilhança binomial no painel empilhado'},
    {n:4, tex:'S_i(t)=\\prod_{s=1}^{t}\\big(1-h_{is}\\big),\\quad PD_i=1-S_i(t)', lbl:'sobrevivência por produto e PD acumulada'},
    {n:4, tex:'PD^{\\text{marg}}_{it}=h_{it}\\,S_i(t-1)', lbl:'PD marginal do mês t', hot:[]},
    {n:5, tex:'PD^{FL}(0,T)=\\sum_{s}p_s\\,PD\\big(0,T\\mid \\text{cenário } s\\big)', lbl:'PD prospectiva ponderada pelos cenários'}
  ],
  charts:[
    {name:'PD lifetime por cenário', prov:'calc', note:'Hazard mensal h<sub>0</sub>(t) com pico no 6º mês e β = 0,15 por ponto de desemprego, cliente-base (xβ = 0). Adverso: desemprego de 8% a 11% em 12 meses; otimista: a 7%. A tracejada é a ponderação 50/30/20 exigida pela visão prospectiva.',
      fn: api => DL.C.lines({xmin:0, xmax:36, ymin:0, ymax:18, xl:'mês desde a originação', yl:'PD acumulada (%)', xt:[0,6,12,18,24,30,36], yt:[0,3,6,9,12,15,18], endLabels:true,
        tf:v => api.nf(v, 2)+'%', marks:[{x:12, label:'12 meses'}],
        series:[{name:'adverso', pts:PA.map(p => [p[0], p[1]*100]), col:DL.SER[4]},{name:'ponderada', pts:PW.map(p => [p[0], p[1]*100]), col:DL.SER[1], dash:[5,4], ldy:-4},
                {name:'base', pts:PB.map(p => [p[0], p[1]*100]), col:DL.SER[0], ldy:2},{name:'otimista', pts:PO.map(p => [p[0], p[1]*100]), col:DL.SER[2], ldy:12}]})(api)},
    {name:'Hazard mensal', prov:'calc', note:'Hazard mês a mês σ(α<sub>t</sub> + xβ) para o cliente-base e para o mesmo cliente com atraso de 1 a 30 dias (β = 0,80): o atraso multiplica a chance mensal por e<sup>0,8</sup> ≈ 2,2.',
      fn: api => { const T = Array.from({length:36}, (_, i) => i+1);
        return DL.C.lines({xmin:1, xmax:36, ymin:0, ymax:1.6, xl:'mês', yl:'hazard mensal (%)', xt:[1,6,12,18,24,30,36], yt:[0,.4,.8,1.2,1.6], endLabels:true, tf:v => api.nf(v, 2)+'%',
          series:[{name:'com atraso', pts:T.map(t => [t, sg(lg(h0(t))+.8)*100]), col:DL.SER[4]},{name:'base', pts:T.map(t => [t, h0(t)*100]), col:DL.SER[0]}]})(api); }}
  ],
  cards:{
    oque:'Modelo de sobrevivência em <b>tempo discreto</b>: o histórico vira um painel pessoa-período e o hazard de cada mês é uma regressão logística com baseline α<sub>t</sub> livre e covariáveis que variam no tempo.',
    intuicao:'Em vez de perguntar “vai dar default em 12 meses?”, pergunta-se todo mês “dado que está vivo, dá default agora?”. Multiplicar as respostas dá a curva inteira.',
    quando:'PD lifetime do IFRS 9 e CECL com variáveis macro e comportamentais mensais; stress test com trajetórias de cenário; carteiras com histórico mensal de performance.',
    limite:'O painel infla os dados (uma linha por mês); hazards por intervalo exigem eventos suficientes em cada mês; o efeito proporcional no logit é uma hipótese a validar.',
    custo:'Uma regressão logística em N·T̄ linhas (centenas de milhares), segundos em qualquer pacote; previsão exige projetar as covariáveis mês a mês.'
  },
  refs:[
    {k:'paper', t:'Allison, P. D. (1982). Discrete-time methods for the analysis of event histories. Sociological Methodology, 13, 61–98.', u:'https://doi.org/10.2307/270718'},
    {k:'paper', t:'Shumway, T. (2001). Forecasting bankruptcy more accurately: a simple hazard model. The Journal of Business, 74(1), 101–124.', u:'https://doi.org/10.1086/209665'},
    {k:'paper', t:'Bellotti, T.; Crook, J. (2009). Credit scoring with macroeconomic variables using survival analysis. Journal of the Operational Research Society, 60(12), 1699–1707.', u:'https://doi.org/10.1057/jors.2008.130'}
  ],
  books:[]
});
})();
