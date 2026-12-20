/* Gompertz Survival — Gompertz (1825). Hazard exponencial na idade do contrato, PD lifetime e ECL do IFRS 9.
   Diagrama: contratos censurados, hazard h(t) = λe^{γt} com área H(t), PD acumulada 1 − S(t), covariáveis em
   riscos proporcionais, superfície de log-verossimilhança esperada (calculada aqui) e PD marginal → ECL. */
(function(){
const f1 = v => Math.round(v*10)/10;
const nf = (v, d=1) => v.toFixed(d).replace('.', ',');
const LAM = .008, GAM = .30, LGD = .45, EAD = 100000, EIR = .08;
const hz = (t, l=LAM, g=GAM) => l*Math.exp(g*t);
const Hz = (t, l=LAM, g=GAM) => l/g*(Math.exp(g*t)-1);
const Sv = (t, l=LAM, g=GAM) => Math.exp(-Hz(t, l, g));
const pth = (fn, a, b, X, Y, n=60) => 'M'+Array.from({length:n+1}, (_, i) => { const t = a+(b-a)*i/n; return f1(X(t))+' '+f1(Y(fn(t))); }).join(' L');
/* PD marginal por ano e ECL descontada pela taxa efetiva */
const MPD = [1,2,3,4,5].map(k => Sv(k-1)-Sv(k));
const ECL12 = MPD[0]*LGD*EAD/(1+EIR);
const ECLLT = MPD.reduce((a, m, i) => a + m*LGD*EAD/Math.pow(1+EIR, i+1), 0);
/* log-verossimilhança ESPERADA (por contrato) sob os parâmetros verdadeiros, censura administrativa em 5 anos */
const C5 = 5, NI = 400;
const Ell = (l, g) => { let s = 0; for (let i=0;i<NI;i++){ const t = (i+.5)*C5/NI, f = hz(t)*Sv(t); s += f*(Math.log(hz(t, l, g)) - Hz(t, l, g))*C5/NI; } return s - Sv(C5)*Hz(C5, l, g); };
const GR = [], GG = [.45,.40,.35,.30,.25,.20,.15,.10], GL = [4,5,6,7,8,9,10,11,12].map(v => v/1000);
GG.forEach(g => GR.push(GL.map(l => Ell(l, g))));
const EMAX = Math.max(...GR.flat()), EMIN = Math.min(...GR.flat());
/* geometria */
const BX = t => 362 + t*46, BY = v => 232 - v/.04*164;
const CX = t => 684 + t*46, CY = v => 238 - v/.10*134;
const LOANS = [[5,0],[2.3,1],[3.6,0],[5,0],[4.4,1],[1.2,0]];
const LX = t => 62 + t*44;

DL.model({
  id:'gompertz_survival', name:'Gompertz Survival', full:'Hazard exponencial na idade do contrato', year:1825,
  authors:'Benjamin Gompertz', venue:'Philosophical Transactions of the Royal Society 115',
  fam:'cred', tipo:'sup', apps:['tab','ts'],
  summary:'O risco de default não é constante: cresce com o tempo de casa do contrato. Gompertz descreve isso com um hazard exponencial, h(t) = λ·e^(γt), e entrega a curva de PD lifetime que o IFRS 9 exige.',
  diaTitle:'hazard exponencial, PD lifetime e ECL',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* ---------- A: dados censurados ---------- */
    let A = D.plate({x:20,y:34,w:280,h:242,label:'CARTEIRA · DADOS CENSURADOS',s:0,n:0,hot:[0]});
    LOANS.forEach(([t, d], i) => {
      const y = 70 + i*28;
      A += D.txt(36, y+4, 'c'+(i+1), {c:'tm', a:'start', s:0, n:0, size:11});
      A += D.edge([[LX(0), y],[LX(t), y]], {s:0, n:0, hot:[0], noarrow:true, flow:false, thick:true});
      A += d ? `<path d="M${f1(LX(t)-5)} ${y-5} L${f1(LX(t)+5)} ${y+5} M${f1(LX(t)+5)} ${y-5} L${f1(LX(t)-5)} ${y+5}" stroke="var(--bc)" stroke-width="2.6" stroke-linecap="round" ${D.dat({s:0,n:1,hot:[0]})}/>`
             : `<circle cx="${f1(LX(t))}" cy="${y}" r="5" fill="none" stroke="var(--bc)" stroke-width="2" ${D.dat({s:0,n:0,hot:[0]})}/>`;
    });
    A += D.edge([[LX(0),234],[LX(5)+8,234]], {s:0, n:0, hot:[], flow:false});
    [0,1,2,3,4,5].forEach(t => { A += D.txt(LX(t), 249, String(t), {c:'tm', s:0, n:0, size:10.5}); });
    A += D.txt(160, 266, '✕ default (δ = 1)   ○ censura (δ = 0)', {c:'t2', s:0, n:0, size:11});
    A += D.txt(LX(5)+4, 226, 'anos', {c:'tm', a:'end', s:0, n:0, size:10});
    /* ---------- B: hazard ---------- */
    let B = D.plate({x:320,y:34,w:300,h:242,label:'HAZARD DE GOMPERTZ',s:1,n:1,hot:[1,2]});
    B += D.edge([[362,62],[362,232],[600,232]], {s:1, n:1, hot:[], flow:false, noarrow:true, r:0});
    [0,.01,.02,.03,.04].forEach(v => { B += D.txt(356, f1(BY(v)+4), v ? nf(v*100,0)+'%' : '0', {c:'tm', a:'end', s:1, n:1, size:10.5}); });
    [0,1,2,3,4,5].forEach(t => { B += D.txt(BX(t), 248, String(t), {c:'tm', s:1, n:1, size:10.5}); });
    B += D.txt(480, 266, 'idade do contrato (anos)', {c:'t2', s:1, n:1, size:11});
    B += `<path d="${pth(t => hz(t), 0, 5, BX, BY)} L${BX(5)} 232 L${BX(0)} 232 Z" fill="var(--bc)" fill-opacity=".2" ${D.dat({s:2,n:2})}/>`;
    B += D.txt(540, 196, 'H(5) = ∫h = 0,093', {c:'tmb', s:2, n:2, hot:[2]});
    B += D.edge([[362,f1(BY(Hz(5)/5))],[592,f1(BY(Hz(5)/5))]], {s:1, n:1, hot:[], dash:true, noarrow:true, flow:false});
    B += D.txt(366, 150, 'exponencial (h fixo)', {c:'t2', a:'start', s:1, n:1, size:11});
    B += D.curve(pth(t => hz(t), 0, 5, BX, BY), {s:1, n:1, w:3});
    B += `<circle cx="${BX(0)}" cy="${f1(BY(LAM))}" r="4.5" fill="var(--bc)" ${D.dat({s:1,n:1})}/><circle cx="${BX(5)}" cy="${f1(BY(hz(5)))}" r="4.5" fill="var(--bc)" ${D.dat({s:1,n:1})}/>`;
    B += D.txt(372, 214, 'λ = 0,008', {c:'tmb', a:'start', s:1, n:1, hot:[1]});
    B += D.txt(452, 96, 'γ = 0,30: +35% ao ano', {c:'tmb', s:1, n:1, hot:[1]});
    B += D.txt(582, 76, '0,036', {c:'tm', a:'end', s:1, n:1, size:10.5});
    /* ---------- C: sobrevivência e PD ---------- */
    let C = D.plate({x:640,y:34,w:300,h:242,label:'SOBREVIVÊNCIA → PD LIFETIME',s:3,n:3,hot:[3]});
    C += D.box({x:654,y:50,w:62,h:30,t:'H(t)',s:3,n:3,fs:13,badge:false});
    C += D.edge([[716,65],[732,65]], {s:3, n:3, flow:false});
    C += D.box({x:732,y:50,w:94,h:30,t:'S = '+sb('e','','−H'),s:3,n:3,fs:13});
    C += D.edge([[826,65],[842,65]], {s:3, n:3, flow:false});
    C += D.box({x:842,y:50,w:88,h:30,t:'PD = 1 − S',s:3,n:3,fs:12.5,badge:false});
    C += D.edge([[684,98],[684,238],[924,238]], {s:3, n:3, hot:[], flow:false, noarrow:true, r:0});
    [0,.02,.04,.06,.08,.10].forEach(v => { C += D.txt(678, f1(CY(v)+4), v ? nf(v*100,0)+'%' : '0', {c:'tm', a:'end', s:3, n:3, size:10.5}); });
    [0,1,2,3,4,5].forEach(t => { C += D.txt(CX(t), 253, String(t), {c:'tm', s:3, n:3, size:10.5}); });
    C += D.txt(804, 270, 'anos', {c:'t2', s:3, n:3, size:11});
    C += D.edge([[CX(1),238],[CX(1),148]], {s:3, n:3, hot:[], dash:true, noarrow:true, flow:false});
    C += D.curve(pth(t => 1-Sv(t), 0, 5, CX, CY), {s:3, n:3, w:3});
    C += `<circle cx="${CX(1)}" cy="${f1(CY(1-Sv(1)))}" r="4.5" fill="var(--bc)" ${D.dat({s:3,n:3})}/><circle cx="${CX(5)}" cy="${f1(CY(1-Sv(5)))}" r="4.5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>`;
    C += D.txt(736, 146, 'PD 12m = 0,93%', {c:'tmb', a:'start', s:3, n:3, hot:[3,6]});
    C += D.txt(906, 114, 'PD 5a = 8,87%', {c:'tmb', a:'end', s:3, n:3, hot:[3,6]});
    /* ---------- D: covariáveis ---------- */
    let Dd = D.plate({x:20,y:306,w:280,h:234,label:'COVARIÁVEIS · RISCO PROPORCIONAL',s:4,n:4,hot:[4]});
    Dd += D.txt(137, 336, sb('x','i'), {c:'tmb', s:4, n:4, hot:[4]}) + D.txt(203, 336, 'β', {c:'tmb', s:4, n:4, hot:[4]});
    [['score C','1','0,35'],['LTV','0,85','0,40'],['renda compr.','0,38','0,60']].forEach(([l, x, b], i) => {
      const y = 344 + i*32;
      Dd += D.txt(32, y+17, l, {c:'t2', a:'start', s:4, n:4});
      Dd += D.box({x:112,y,w:50,h:26,t:x,s:4,n:4,fs:13,badge:false,rx:5});
      Dd += D.txt(170, y+18, '×', {c:'t2', s:4, n:4, size:13});
      Dd += D.box({x:178,y,w:50,h:26,t:b,s:4,n:4,fs:13,badge:false,rx:5,c:'soft'});
    });
    Dd += D.edge([[170,442],[170,452],[90,452],[90,462]], {s:4, n:4});
    Dd += D.box({x:34,y:462,w:112,h:32,t:'Σ xβ = 0,92',s:4,n:4,fs:13});
    Dd += D.edge([[146,478],[164,478]], {s:4, n:4, flow:false});
    Dd += D.op({x:181,y:478,r:16,t:'exp',fs:11.5,s:4,n:4});
    Dd += D.edge([[197,478],[212,478]], {s:4, n:4, flow:false});
    Dd += D.box({x:212,y:462,w:76,h:32,t:'HR = 2,5',s:4,n:4,fs:13,badge:false,c:'dark'});
    Dd += D.txt(160, 524, sb('λ','i')+' = 2,5 × 0,008 = 0,020', {c:'tmb', s:4, n:4, hot:[4]});
    /* ---------- E: máxima verossimilhança ---------- */
    let E = D.plate({x:320,y:306,w:300,h:234,label:'MÁXIMA VEROSSIMILHANÇA',s:5,n:5,hot:[5]});
    E += D.grid({x:372,y:332,rows:8,cols:9,cell:17,gap:1,s:5,n:5,vals:(i,j)=>Math.exp(2000*(GR[i][j]-EMAX)/8)});
    E += `<circle cx="${372+4*18+8.5}" cy="${332+3*18+8.5}" r="10" fill="none" stroke="var(--bc)" stroke-width="2.4" ${D.dat({s:5,n:5})}/>`;
    E += D.txt(366, 344, '0,45', {c:'tm', a:'end', s:5, n:5, size:10.5}) + D.txt(366, 470, '0,10', {c:'tm', a:'end', s:5, n:5, size:10.5});
    E += D.txt(340, 404, 'γ', {c:'tmb', s:5, n:5, hot:[5], size:14});
    E += D.txt(380, 492, '0,004', {c:'tm', s:5, n:5, size:10.5}) + D.txt(526, 492, '0,012', {c:'tm', s:5, n:5, size:10.5}) + D.txt(453, 492, 'λ', {c:'tmb', s:5, n:5, hot:[5], size:14});
    E += D.txt(546, 352, 'ℓ(λ, γ)', {c:'tmb', a:'start', s:5, n:5, hot:[5]});
    E += D.txt(546, 374, 'N = 2.000', {c:'t2', a:'start', s:5, n:5, size:11}) + D.txt(546, 390, 'censura 5a', {c:'t2', a:'start', s:5, n:5, size:11});
    E += D.txt(546, 420, 'crista:', {c:'t2', a:'start', s:5, n:5, size:11}) + D.txt(546, 436, 'λ e γ se', {c:'t2', a:'start', s:5, n:5, size:11}) + D.txt(546, 452, 'compensam', {c:'t2', a:'start', s:5, n:5, size:11});
    E += D.txt(470, 522, 'máximo: λ̂ = 0,008 · γ̂ = 0,30', {c:'tmb', s:5, n:5, hot:[5]});
    /* ---------- F: PD marginal e ECL ---------- */
    let F = D.plate({x:640,y:306,w:300,h:234,label:'PD MARGINAL → ECL (IFRS 9)',s:6,n:6,hot:[6]});
    F += D.txt(660, 336, 'PD marginal por ano (%)', {c:'t2', a:'start', s:6, n:6, size:11});
    const bw = 26, bg = 8, bmax = 3.2, by0 = 452, bh = 100;
    MPD.forEach((m, i) => {
      const x = 662 + i*(bw+bg), hh = m*100/bmax*bh;
      F += `<rect class="gr" x="${x}" y="${f1(by0-hh)}" width="${bw}" height="${f1(hh)}" rx="2" fill="var(--bc)" fill-opacity="${i===0?.95:.6}" ${D.dat({s:6,n:6,style:`transition-delay:${i*60}ms`})}/>`;
      F += D.txt(x+bw/2, f1(by0-hh-5), nf(m*100, 2), {c:'tm', s:6, n:6, size:10});
      F += D.txt(x+bw/2, by0+15, String(i+1), {c:'tm', s:6, n:6, size:10.5});
    });
    F += D.edge([[658,by0],[834,by0]], {s:6, n:6, hot:[], flow:false, noarrow:true});
    F += D.brace({x1:662,x2:828,y:472,label:'Σ PD·LGD·EAD·DF',c:'tm',s:6,n:6});
    F += D.box({x:846,y:342,w:84,h:46,t:'Estágio 1',sub:'R$ '+Math.round(ECL12),s:6,n:6,fs:12.5,badge:false});
    F += D.box({x:846,y:404,w:84,h:46,t:'Estágio 2',sub:'R$ '+Math.round(ECLLT).toLocaleString('pt-BR'),s:6,n:6,fs:12.5,badge:false,c:'dark'});
    F += D.txt(790, 528, 'LGD 45% · EAD R$ 100 mil · taxa 8%', {c:'t2', s:6, n:6, size:10.5});
    return A + B + C + Dd + E + F;
  },
  /* partículas das setas nascem em (0,0) até o 1º quadro animado: posiciona-as no início do traço (câmera do vídeo) */
  onStep:(k, svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Dados censurados', d:'$(t_i,\\,\\delta_i)$', cap:'Cada contrato entra com o tempo observado t<sub>i</sub> e um indicador δ<sub>i</sub>: 1 se entrou em default (90 dias de atraso), 0 se foi censurado (quitou, foi cedido ou a janela acabou). Descartar os censurados enviesa a PD; a análise de sobrevivência usa os dois.',
      ex:'c_2=(2{,}3;\\,\\delta=1)\\qquad c_3=(3{,}6;\\,\\delta=0)'},
    {t:'Hazard Gompertz', d:'$h(t)=\\lambda e^{\\gamma t}$', cap:'O hazard (taxa de risco) é a intensidade de default de quem ainda está ativo. Gompertz o faz crescer exponencialmente com a idade: λ é o risco na originação e γ a aceleração, de modo que ln h é uma reta no tempo.',
      ex:'h(5)=0{,}008\\,e^{0{,}30\\cdot 5}=0{,}036\\text{ ao ano}'},
    {t:'Hazard acumulado', d:'$H(t)=\\int_0^t h$', cap:'Integrar o hazard dá o risco acumulado, com forma fechada (λ/γ)(e<sup>γt</sup> − 1). É a área sob a curva: em 5 anos, 0,093 unidades de risco, contra o hazard constante que concentraria o risco cedo demais.',
      ex:'H(5)=\\tfrac{0{,}008}{0{,}30}\\,(e^{1{,}5}-1)=0{,}093'},
    {t:'PD lifetime', d:'$PD(0,t)=1-S(t)$', cap:'A sobrevivência é S(t) = e<sup>−H(t)</sup> e a PD acumulada é 1 − S(t). Com λ = 0,008 e γ = 0,30, a PD de 12 meses é 0,93% e a de 5 anos chega a 8,87%: o risco se concentra no fim do prazo.',
      ex:'PD_{12m}=1-e^{-0{,}0093}=0{,}93\\%'},
    {t:'Covariáveis', d:'$\\lambda_i=\\lambda_0 e^{x_i\\beta}$', cap:'O perfil do cliente multiplica o nível do hazard, um modelo de riscos proporcionais (proportional hazards). Score C, LTV de 85% e 38% da renda comprometida somam xβ = 0,92: o cliente tem 2,5 vezes o risco da base.',
      ex:'e^{0{,}92}=2{,}5\\;\\Rightarrow\\;PD_{5a}=1-e^{-2{,}5\\cdot0{,}093}=20{,}7\\%'},
    {t:'Verossimilhança', d:'$\\ell(\\lambda,\\gamma)$', cap:'Quem deu default contribui com ln h(t<sub>i</sub>); todos, censurados ou não, pagam −H(t<sub>i</sub>) pelo tempo sobrevivido. A superfície tem uma crista diagonal: λ e γ se compensam, e seus erros-padrão são correlacionados.',
      sym:[['\\delta_i\\ln h(t_i)','só para quem deu default'],['-H(t_i)','todos: tempo em risco']]},
    {t:'ECL do IFRS 9', d:'$\\sum_k PD_k\\,LGD\\,EAD\\,DF_k$', cap:'A PD marginal de cada ano, S(k−1) − S(k), vezes LGD, EAD e o desconto pela taxa efetiva, soma a perda esperada. No estágio 1 conta só o primeiro ano (R$ 387); no estágio 2, a vida inteira (R$ 3.054), quase oito vezes mais.',
      ex:'0{,}93\\%\\cdot45\\%\\cdot100\\text{ mil}/1{,}08=R\\$\\,387'}
  ],
  fm:[
    {n:0, tex:'\\delta_i=\\mathbb{1}\\{\\text{default observado em }t_i\\}', lbl:'evento observado (1) ou censura (0)'},
    {n:1, tex:'h(t)=\\lambda\\,e^{\\gamma t},\\qquad \\ln h(t)=\\ln\\lambda+\\gamma t', lbl:'hazard de Gompertz: log-linear na idade'},
    {n:2, tex:'H(t)=\\int_0^t h(u)\\,du=\\frac{\\lambda}{\\gamma}\\big(e^{\\gamma t}-1\\big)', lbl:'hazard acumulado em forma fechada'},
    {n:3, tex:'S(t)=e^{-H(t)},\\qquad PD(0,t)=1-S(t)', lbl:'sobrevivência e PD acumulada (lifetime)'},
    {n:4, tex:'\\lambda_i=\\lambda_0\\,e^{x_i^{\\top}\\beta}\\;\\Rightarrow\\;H_i(t)=e^{x_i^{\\top}\\beta}H_0(t)', lbl:'riscos proporcionais: o perfil escala o hazard'},
    {n:5, tex:'\\ell(\\lambda,\\gamma)=\\sum_i\\big[\\delta_i\\ln h(t_i)-H(t_i)\\big]', lbl:'log-verossimilhança com censura à direita'},
    {n:6, tex:'ECL=\\sum_{k=1}^{T}\\big[S(k\\!-\\!1)-S(k)\\big]\\,LGD\\,EAD\\,DF_k', lbl:'PD marginal × LGD × EAD × desconto; T = 1 no estágio 1'},
    {n:6, tex:'DF_k=(1+r)^{-k},\\quad r=\\text{taxa efetiva de juros}', lbl:'desconto pela taxa efetiva do contrato', hot:[]}
  ],
  charts:[
    {name:'PD lifetime por faixa', prov:'calc', note:'Equações de Gompertz com λ = 0,008 e γ = 0,30 ao ano na base e razões de risco e<sup>xβ</sup> de 0,5 e 2,5. A tracejada é um hazard constante com a mesma PD de 5 anos: põe risco demais no início e de menos no fim. Passe o mouse para ler os valores.',
      fn: api => {
        const ts = Array.from({length:61}, (_, i) => i/12);
        const pd = hr => ts.map(t => [t, (1-Math.exp(-hr*Hz(t)))*100]);
        const hc = Hz(5)/5;
        return DL.C.lines({xmin:0, xmax:5, ymin:0, ymax:22, xl:'anos desde a originação', yl:'PD acumulada (%)', xt:[0,1,2,3,4,5], yt:[0,5,10,15,20], endLabels:true,
          tf:v => api.nf(v, 2)+'%', xf:v => api.nf(v, v%1 ? 2 : 0), marks:[{x:1, label:'12 meses (estágio 1)'}],
          series:[{name:'faixa C · HR 2,5', pts:pd(2.5), col:DL.SER[4]},{name:'base · HR 1', pts:pd(1), col:DL.SER[0], ldy:-3},{name:'faixa A · HR 0,5', pts:pd(.5), col:DL.SER[2], ldy:3},
                  {name:'exponencial', pts:ts.map(t => [t, (1-Math.exp(-hc*t))*100]), col:DL.SER[5], dash:[5,4], ldy:12}]})(api);
      }},
    {name:'PD marginal e ECL', prov:'calc', note:'PD marginal S(k−1) − S(k) por ano para a base e para a faixa C. Com LGD de 45%, EAD de R$ 100 mil e taxa efetiva de 8%, a ECL é de R$ '+Math.round(ECL12)+' no estágio 1 e de R$ '+Math.round(ECLLT).toLocaleString('pt-BR')+' no estágio 2.',
      fn: api => {
        const m2 = [1,2,3,4,5].map(k => Math.exp(-2.5*Hz(k-1)) - Math.exp(-2.5*Hz(k)));
        return DL.C.bars({cats:['ano 1','ano 2','ano 3','ano 4','ano 5'], horiz:false, dec:2, unit:'%', labelAll:true, catHead:'Ano',
          series:[{name:'base (HR 1)', vals:MPD.map(v => v*100)},{name:'faixa C (HR 2,5)', vals:m2.map(v => v*100), col:DL.SER[4]}]})(api);
      }}
  ],
  cards:{
    oque:'Modelo paramétrico de sobrevivência com hazard <b>exponencial na idade</b>, h(t) = λe<sup>γt</sup>. Com covariáveis no nível λ vira um modelo de riscos proporcionais, estimado por máxima verossimilhança com censura.',
    intuicao:'Cada ano de vida do contrato multiplica o risco por e^γ: com γ = 0,30, o hazard sobe 35% ao ano e a PD se acumula no fim do prazo.',
    quando:'Carteiras com seasoning crescente (imobiliário, consignado longo), extrapolação de PD lifetime além do histórico observado, mortalidade em seguros e previdência.',
    limite:'Forma rígida: não captura o pico de default dos primeiros meses típico do crédito pessoal (melhor log-logística ou hazard por intervalos). Extrapolar γ para prazos longos explode o risco.',
    custo:'Dois parâmetros de forma mais β; H(t) tem forma fechada, a MV converge em poucas iterações de Newton–Raphson, O(N·p) por iteração.'
  },
  refs:[
    {k:'paper', t:'Gompertz, B. (1825). On the nature of the function expressive of the law of human mortality, and on a new mode of determining the value of life contingencies. Philosophical Transactions of the Royal Society of London, 115, 513–583.', u:'https://doi.org/10.1098/rstl.1825.0026'},
    {k:'paper', t:'Bellotti, T.; Crook, J. (2009). Credit scoring with macroeconomic variables using survival analysis. Journal of the Operational Research Society, 60(12), 1699–1707.', u:'https://doi.org/10.1057/jors.2008.130'},
    {k:'read', t:'IASB (2014). IFRS 9 Financial Instruments, seção 5.5 (Impairment): perda esperada de 12 meses e lifetime.', u:'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/'}
  ],
  books:[]
});
})();
