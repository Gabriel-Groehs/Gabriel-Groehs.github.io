/* Random Survival Forest — Ishwaran, Kogalur, Blackstone & Lauer (2008). Bootstrap + mtry, corte pela estatística
   log-rank, árvore profunda com Nelson–Aalen nas folhas, média das funções de hazard acumulado (ensemble) e
   validação fora da bolsa (C-index, VIMP). Gráfico: uma floresta pequena treinada no navegador em dados simulados. */
(function(){
const f1 = v => Math.round(v*10)/10;
const nf = (v, d=1) => v.toFixed(d).replace('.', ',');
/* ---------- mini-RSF (dados simulados com interação atraso × limite estourado) ---------- */
function rngS(seed){ let s = seed>>>0; return () => { s = (s*1664525 + 1013904223)>>>0; return s/4294967296; }; }
const lamOf = x => .008*Math.exp(1.0*x[0] + .9*(x[1]>.7) + .5*x[0]*(x[1]>.7) - .4*x[2]);
function simData(N, seed){
  const r = rngS(seed), X = [], T = [], E = [];
  for (let i=0;i<N;i++){
    const x = [r()<.25?1:0, r(), r(), r()], t = -Math.log(1-r())/lamOf(x), c = Math.min(36, -Math.log(1-r())/.012);
    X.push(x); T.push(Math.min(t, c)); E.push(t<=c?1:0);
  }
  return {X, T, E};
}
function logrank(srt, T, E, g){
  let Y = srt.length, Y1 = 0; srt.forEach(i => { if (g(i)) Y1++; });
  let num = 0, vr = 0, k = 0;
  while (k < srt.length){
    const t = T[srt[k]]; let d = 0, d1 = 0, n = 0, n1 = 0;
    while (k < srt.length && T[srt[k]] === t){ const i = srt[k], gi = g(i); n++; if (gi) n1++; if (E[i]){ d++; if (gi) d1++; } k++; }
    if (d > 0 && Y > 1){ num += d1 - Y1*d/Y; vr += (Y1/Y)*(1-Y1/Y)*(Y-d)/(Y-1)*d; }
    Y -= n; Y1 -= n1;
  }
  return vr > 0 ? Math.abs(num)/Math.sqrt(vr) : 0;
}
function forest(D, B, seed){
  const r = rngS(seed), N = D.T.length, P = 4, MTRY = 2, MINN = 12, MAXD = 9;
  const leaf = idx => { const srt = idx.slice().sort((a,b) => D.T[a]-D.T[b]); const H = new Float64Array(37); let Y = srt.length, acc = 0, k = 0, m = 0;
    for (const i of srt){ while (m < 37 && m < D.T[i]){ H[m] = acc; m++; } if (D.E[i]) acc += 1/Y; Y--; } while (m < 37){ H[m] = acc; m++; } return {H}; };
  const grow = (idx, dep) => {
    if (idx.length < 2*MINN || dep >= MAXD) return leaf(idx);
    const srt = idx.slice().sort((a,b) => D.T[a]-D.T[b]); let best = null;
    const vars = []; while (vars.length < MTRY){ const v = Math.floor(r()*P); if (!vars.includes(v)) vars.push(v); }
    for (const v of vars){
      const xs = idx.map(i => D.X[i][v]).sort((a,b) => a-b), cuts = v===0 ? [.5] : [.1,.2,.3,.4,.5,.6,.7,.8,.9].map(q => xs[Math.floor(q*xs.length)]);
      for (const c of cuts){ let nl = 0; idx.forEach(i => { if (D.X[i][v] <= c) nl++; }); if (nl < MINN || idx.length-nl < MINN) continue;
        const L = logrank(srt, D.T, D.E, i => D.X[i][v] > c); if (!best || L > best.L) best = {v, c, L}; }
    }
    if (!best || best.L < .5) return leaf(idx);
    const Lx = idx.filter(i => D.X[i][best.v] <= best.c), Rx = idx.filter(i => D.X[i][best.v] > best.c);
    return {v:best.v, c:best.c, l:grow(Lx, dep+1), r:grow(Rx, dep+1)};
  };
  const trees = [];
  for (let b=0;b<B;b++){ const idx = Array.from({length:N}, () => Math.floor(r()*N)); trees.push(grow(idx, 0)); }
  const predH = x => { const H = new Float64Array(37); trees.forEach(t => { let n = t; while (!n.H) n = x[n.v] <= n.c ? n.l : n.r; for (let m=0;m<37;m++) H[m] += n.H[m]/B; }); return H; };
  return {predH};
}
/* ---------- geometria do diagrama ---------- */
const KMY = s => 250 - (s-.4)/.6*80, KMX = t => 352 + t/36*248;
const step = (fS, X, Y) => { let d = `M${X(0)} ${f1(Y(1))}`; for (let t=3;t<=36;t+=3){ d += ` H${f1(X(t))} V${f1(Y(fS(t)))}`; } return d; };
const NA = [[3,120,2],[7,112,3],[12,101,4],[18,88,2],[26,70,3]];
const EXX = t => 356 + t/36*240, EXY = h => 452 - h/.25*118;
const TR = [[[4,.03],[9,.05],[15,.04],[22,.06],[30,.05]],[[2,.02],[7,.04],[12,.05],[19,.03],[25,.06],[33,.04]],[[5,.04],[11,.06],[17,.03],[27,.07]]];
const stepH = (J, X, Y) => { let h = 0, d = `M${X(0)} ${f1(Y(0))}`; J.forEach(([t, dh]) => { d += ` H${f1(X(t))}`; h += dh; d += ` V${f1(Y(h))}`; }); return d + ` H${f1(X(36))}`; };

DL.model({
  id:'random_survival_forest', name:'Random Survival Forest', full:'Floresta aleatória para dados censurados', year:2008,
  authors:'Hemant Ishwaran, Udaya B. Kogalur, Eugene H. Blackstone & Michael S. Lauer', venue:'The Annals of Applied Statistics 2(3)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Centenas de árvores, cada uma cortando a carteira onde as curvas de sobrevivência mais se separam (log-rank). A média dos hazards acumulados das folhas dá a PD lifetime sem impor forma nem proporcionalidade.',
  diaTitle:'bootstrap, corte log-rank, Nelson–Aalen e ensemble',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb;
    /* ---------- A: bootstrap ---------- */
    let A = D.plate({x:20,y:34,w:260,h:242,label:'BOOTSTRAP · B = 500',s:0,n:0,hot:[0]});
    A += D.box({x:40,y:54,w:220,h:40,t:'carteira de treino',sub:'N = 20 mil · p = 40 · com censura',s:0,n:0,fs:13});
    [[67,'boot 1',36],[143,'boot 2',112],[241,'boot 500',210]].forEach(([cx, t, x], i) => {
      A += D.edge([[150,94],[150,108],[cx,108],[cx,124]], {s:0, n:0, flow:false});
      A += D.box({x,y:124,w:62,h:30,t,s:0,n:0,fs:12,badge:false,rx:6});
      A += `<rect x="${x}" y="164" width="${f1(62*.63)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:0,n:0})}/><rect x="${f1(x+62*.63)}" y="164" width="${f1(62*.37)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:0,n:0})}/>`;
    });
    A += D.txt(192, 144, '⋯', {c:'t2', s:0, n:0, size:14});
    A += D.txt(36, 192, 'in-bag 63%', {c:'tm', a:'start', s:0, n:0, size:10.5}) + D.txt(272, 192, 'fora da bolsa 37%', {c:'tm', a:'end', s:0, n:0, size:10.5});
    A += D.txt(150, 224, 'cada nó: mtry = √p ≈ 6 variáveis', {c:'tmb', s:0, n:0, hot:[0], size:11.5});
    A += D.txt(150, 248, 'sorteadas → árvores descorrelacionadas', {c:'t2', s:0, n:0, size:11});
    /* ---------- B: corte por log-rank ---------- */
    let B = D.plate({x:300,y:34,w:320,h:242,label:'CORTE · ESTATÍSTICA LOG-RANK',s:1,n:1,hot:[1]});
    B += D.txt(312, 60, 'candidatos sorteados no nó · |L|', {c:'t2', a:'start', s:1, n:1, size:11});
    [['atraso > 0',41.2],['utilização > 0,7',28.5],['renda < 2,5 mil',12.1],['tempo conta < 1a',9.4]].forEach(([l, v], i) => {
      const y = 80 + i*22, w = v/45*150;
      B += D.txt(312, y+4, l, {c:i?'t2':'tmb', a:'start', s:1, n:1, size:11, hot:i?[]:[1]});
      B += `<rect x="420" y="${y-7}" width="${f1(w)}" height="14" rx="3" fill="var(--bc)" fill-opacity="${i?.35:.95}" ${D.dat({s:1,n:1,style:`transition-delay:${i*60}ms`})}/>`;
      B += D.txt(f1(426+w), y+4, nf(v), {c:'tm', a:'start', s:1, n:1, size:10.5});
    });
    B += D.edge([[352,168],[352,250],[604,250]], {s:1, n:1, hot:[], flow:false, noarrow:true, r:0});
    B += D.txt(346, 174, '1', {c:'tm', a:'end', s:1, n:1, size:10}) + D.txt(346, 254, '0,4', {c:'tm', a:'end', s:1, n:1, size:10});
    B += D.curve(step(t => Math.exp(-.006*t), KMX, KMY), {s:1, n:2, w:2.6, hot:[1]});
    B += D.curve(step(t => Math.exp(-.02*t), KMX, KMY), {s:1, n:1, w:2.6, hot:[1]});
    B += D.txt(598, 188, 'filho: atraso = 0', {c:'t2', a:'end', s:1, n:1, size:11});
    B += D.txt(440, 240, 'filho: atraso > 0', {c:'t2', s:1, n:1, size:11});
    B += D.txt(600, 266, 'S(t) · 36 meses', {c:'tm', a:'end', s:1, n:1, size:10});
    /* ---------- C: árvore profunda ---------- */
    let C = D.plate({x:640,y:34,w:300,h:242,label:'ÁRVORE PROFUNDA',s:2,n:2,hot:[2]});
    C += D.box({x:744,y:52,w:92,h:26,t:'atraso > 0',s:2,n:1,hot:[2],fs:12,rx:6});
    C += D.box({x:666,y:112,w:92,h:26,t:'utiliz. > 0,7',s:2,n:2,fs:12,rx:6,badge:false});
    C += D.box({x:822,y:112,w:92,h:26,t:'renda < 2,5k',s:2,n:2,fs:12,rx:6,badge:false});
    C += D.edge([[770,78],[770,92],[712,92],[712,112]], {s:2, n:2, flow:false}) + D.edge([[810,78],[810,92],[868,92],[868,112]], {s:2, n:2, flow:false});
    C += D.txt(728, 87, 'não', {c:'tm', s:2, n:2, size:10.5}) + D.txt(852, 87, 'sim', {c:'tm', s:2, n:2, size:10.5});
    const LV = [[649,.18,700,680],[715,.45,724,746],[803,.62,856,834],[869,1,880,900]];
    LV.forEach(([x, hh, ex, cx]) => {
      C += D.edge([[ex,138],[ex,156],[cx,156],[cx,176]], {s:2, n:2, flow:false});
      C += D.box({x,y:176,w:62,h:52,t:'',s:2,n:3,hot:[2,3],rx:6,badge:false});
      let d = `M${x+8} 220`, h = 0; [.2,.45,.7,1].forEach((f, j) => { d += ` H${f1(x+8+(j+1)*11)}`; h += hh*(.18+.1*j); d += ` V${f1(220-Math.min(1,h)*36)}`; }); d += ` H${x+54}`;
      C += D.curve(d, {s:2, n:3, w:2, hot:[2,3]});
    });
    C += D.txt(790, 250, 'cada folha guarda sua curva Ĥ(t)', {c:'t2', s:2, n:2, size:11});
    C += D.txt(790, 267, 'folhas com ≥ 15 defaults', {c:'tm', s:2, n:2, size:10.5});
    /* ---------- D: Nelson–Aalen na folha ---------- */
    let Dd = D.plate({x:20,y:306,w:280,h:234,label:'FOLHA · NELSON–AALEN',s:3,n:3,hot:[3]});
    const CX = [50, 100, 144, 196, 258];
    ['t','Y','d','d/Y','Ĥ(t)'].forEach((h, j) => { Dd += D.txt(CX[j], 334, h, {c:'tmb', s:3, n:3, hot:[3], size:11.5}); });
    Dd += D.edge([[34,341],[286,341]], {s:3, n:3, hot:[], flow:false, noarrow:true});
    Dd += `<rect x="34" y="387" width="252" height="17" rx="3" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:3,n:3})}/>`;
    let acc = 0;
    NA.forEach(([t, Y, d], i) => { acc += d/Y; const y = 358 + i*20;
      [String(t), String(Y), String(d), nf(d/Y,3), nf(acc,3)].forEach((v, j) => { Dd += D.txt(CX[j], y, v, {c:'tm', s:3, n:3, size:11}); }); });
    const NX = t => 46 + t/36*238, NY = h => 522 - h/.16*60;
    Dd += D.edge([[46,454],[46,522],[288,522]], {s:3, n:3, hot:[], flow:false, noarrow:true, r:0});
    Dd += D.curve(stepH(NA.map(([t, Y, d]) => [t, d/Y]), NX, NY), {s:3, n:3, w:2.6, hot:[3]});
    Dd += D.txt(282, 458, 'Ĥ(36) = 0,149', {c:'tmb', a:'end', s:3, n:3, hot:[3], size:11.5});
    Dd += D.txt(52, 538, 'Y: em risco · d: defaults no mês t', {c:'t2', a:'start', s:3, n:3, size:10.5});
    /* ---------- E: ensemble ---------- */
    let E = D.plate({x:320,y:306,w:300,h:234,label:'ENSEMBLE · MÉDIA DAS ÁRVORES',s:4,n:4,hot:[4]});
    E += D.edge([[356,330],[356,452],[604,452]], {s:4, n:4, hot:[], flow:false, noarrow:true, r:0});
    E += D.txt(350, 456, '0', {c:'tm', a:'end', s:4, n:4, size:10.5}) + D.txt(350, f1(EXY(.2)+4), '0,2', {c:'tm', a:'end', s:4, n:4, size:10.5});
    [0,12,24,36].forEach(t => { E += D.txt(f1(EXX(t)), 466, String(t), {c:'tm', s:4, n:4, size:10.5}); });
    TR.forEach((J, i) => { E += D.curve(stepH(J, EXX, EXY), {s:4, n:[3,5,6][i], w:1.4, op:.75}); });
    E += D.curve('M' + Array.from({length:37}, (_, t) => f1(EXX(t))+' '+f1(EXY(.0065*t))).join(' L'), {s:4, n:4, w:3.4});
    E += D.txt(462, 334, 'média de 500 árvores', {c:'tmb', a:'start', s:4, n:4, hot:[4], size:11.5});
    E += D.txt(470, 444, 'árvores individuais', {c:'t2', s:4, n:4, size:10.5});
    E += D.box({x:330,y:476,w:100,h:28,t:'H̄ = média',s:4,n:4,fs:12,badge:false,rx:6});
    E += D.edge([[430,490],[446,490]], {s:4, n:4, flow:false});
    E += D.box({x:446,y:476,w:84,h:28,t:'S = '+sb('e','','−H̄'),s:4,n:4,fs:12,badge:false,rx:6});
    E += D.edge([[530,490],[544,490]], {s:4, n:4, flow:false});
    E += D.box({x:544,y:476,w:68,h:28,t:'PD 7,5%',s:4,n:4,fs:12,badge:false,rx:6,c:'dark'});
    E += D.txt(470, 528, 'em 12 meses · em 36 meses: 20,9%', {c:'t2', s:4, n:4, size:11});
    /* ---------- F: OOB e importância ---------- */
    let F = D.plate({x:640,y:306,w:300,h:234,label:'FORA DA BOLSA · C-INDEX E VIMP',s:5,n:5,hot:[5]});
    F += D.txt(790, 342, 'C-index OOB = 0,78', {c:'tmb', s:5, n:5, hot:[5], size:14});
    F += D.txt(790, 362, 'pares concordantes ÷ pares comparáveis', {c:'t2', s:5, n:5, size:11});
    F += D.txt(652, 392, 'VIMP: queda do C ao permutar', {c:'t2', a:'start', s:5, n:5, size:11});
    [['atraso',.061],['utilização',.044],['renda',.018],['tempo de conta',.009],['UF',.001]].forEach(([l, v], i) => {
      const y = 412 + i*24, w = Math.max(2, v/.061*130);
      F += D.txt(652, y+4, l, {c:'t2', a:'start', s:5, n:5, size:11});
      F += `<rect x="750" y="${y-7}" width="${f1(w)}" height="14" rx="3" fill="var(--bc)" fill-opacity="${i<2?.9:.45}" ${D.dat({s:5,n:5,style:`transition-delay:${i*60}ms`})}/>`;
      F += D.txt(f1(756+w), y+4, nf(v,3), {c:'tm', a:'start', s:5, n:5, size:10.5});
    });
    return A + B + C + Dd + E + F;
  },
  onStep:(k, svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Bootstrap', d:'B = 500 amostras', cap:'Cada árvore cresce numa amostra bootstrap da carteira: cerca de 63% dos contratos entram e 37% ficam fora da bolsa (out-of-bag), servindo de validação. Em cada nó, só mtry ≈ √p variáveis sorteadas competem pelo corte.',
      ex:'P(\\text{fora})=(1-1/N)^N\\approx e^{-1}=0{,}37'},
    {t:'Corte log-rank', d:'$\\max_{x,c}|L(x,c)|$', cap:'O corte escolhido é o que mais separa as curvas de sobrevivência dos dois filhos, medido pela estatística log-rank, que respeita a censura. Neste nó, atraso > 0 vence com |L| = 41,2.',
      ex:'|L|_{\\text{atraso}}=41{,}2\\;>\\;|L|_{\\text{utiliz.}}=28{,}5'},
    {t:'Árvore profunda', d:'sem poda', cap:'A árvore cresce sem poda até as folhas terem poucos defaults (por exemplo, 15). Cada folha reúne contratos de perfil parecido, e interações como atraso combinado com limite estourado aparecem sozinhas.',
      sym:[['d_0=15','defaults mínimos por folha'],['h(x)','folha onde o contrato x cai']]},
    {t:'Nelson–Aalen', d:'$\\hat H(t)=\\sum d_l/Y_l$', cap:'Em cada folha, o hazard acumulado é estimado por Nelson–Aalen: a cada mês com default, soma-se defaults sobre contratos em risco. O censurado sai do denominador Y sem contar como evento.',
      ex:'\\hat H(12)=\\tfrac{2}{120}+\\tfrac{3}{112}+\\tfrac{4}{101}=0{,}083'},
    {t:'Ensemble', d:'$\\bar H=\\frac{1}{B}\\sum_b \\hat H_b$', cap:'Um contrato novo desce por todas as árvores e a floresta faz a média das 500 curvas Ĥ das folhas onde ele cai. A média é suave, e S = e<sup>−H̄</sup> dá a PD em qualquer horizonte.',
      ex:'\\bar H(12)=0{,}078\\;\\Rightarrow\\;PD_{12m}=1-e^{-0{,}078}=7{,}5\\%'},
    {t:'OOB e VIMP', d:'C-index fora da bolsa', cap:'Cada contrato é avaliado só pelas árvores que não o viram: o C-index fora da bolsa mede a ordenação de risco sem separar amostra de teste. Permutar uma variável e medir a queda do C dá sua importância (VIMP).',
      ex:'C_{OOB}=0{,}78\\qquad VIMP_{\\text{atraso}}=0{,}061'}
  ],
  fm:[
    {n:0, tex:'P\\big(i\\notin\\text{amostra}_b\\big)=\\big(1-\\tfrac1N\\big)^N\\approx e^{-1}', lbl:'fração fora da bolsa (out-of-bag) por árvore'},
    {n:1, tex:'L(x,c)=\\frac{\\sum_l\\big(d_{l,1}-Y_{l,1}\\,d_l/Y_l\\big)}{\\sqrt{\\sum_l v_l}}', lbl:'log-rank entre os filhos; v_l = variância hipergeométrica'},
    {n:2, tex:'x\\;\\mapsto\\;h(x)\\;\\Rightarrow\\;\\hat H(t\\mid x)=\\hat H_{h(x)}(t)', lbl:'cada árvore devolve a curva da folha onde x cai'},
    {n:3, tex:'\\hat H_h(t)=\\sum_{t_{l}\\le t}\\frac{d_{l,h}}{Y_{l,h}}', lbl:'Nelson–Aalen: defaults sobre contratos em risco'},
    {n:4, tex:'\\bar H(t\\mid x)=\\frac{1}{B}\\sum_{b=1}^{B}\\hat H_b(t\\mid x),\\quad S=e^{-\\bar H}', lbl:'ensemble: média das curvas e sobrevivência'},
    {n:5, tex:'C=\\frac{\\#\\{\\text{pares concordantes}\\}}{\\#\\{\\text{pares comparáveis}\\}}', lbl:'C-index de Harrell, calculado fora da bolsa'}
  ],
  charts:[
    {name:'Floresta ao vivo', prov:'sim', note:'Uma floresta de 80 árvores (mtry = 2, corte log-rank, Nelson–Aalen nas folhas) é treinada agora sobre 800 contratos simulados com interação atraso × limite estourado. Sólidas: sobrevivência estimada; tracejadas: a verdadeira de cada perfil.',
      fn: api => {
        const Dt = simData(800, 7), F = forest(Dt, 80, 11);
        const prof = [['sem atraso, uso 30%',[0,.3,.5,.5]],['sem atraso, uso 85%',[0,.85,.5,.5]],['atraso, uso 85%',[1,.85,.5,.5]]];
        const S = []; prof.forEach(([nm, x], i) => { const H = F.predH(x), lam = lamOf(x);
          S.push({name:nm, pts:Array.from({length:37}, (_, t) => [t, Math.exp(-H[t])]), col:DL.SER[[2,0,4][i]], ldy:[0,0,0][i]});
          S.push({name:nm+' (verdade)', pts:Array.from({length:37}, (_, t) => [t, Math.exp(-lam*t)]), col:DL.SER[[2,0,4][i]], dash:[5,4], nolabel:true, nolegend:true, w:1.4}); });
        return DL.C.lines({xmin:0, xmax:36, ymin:0, ymax:1, xl:'mês', yl:'sobrevivência S(t)', xt:[0,6,12,18,24,30,36], yt:[0,.25,.5,.75,1], endLabels:true, tf:v => api.nf(v, 3), series:S})(api);
      }},
    {name:'Log-rank por corte', prov:'sim', note:'Estatística |L| do log-rank no nó raiz para cada ponto de corte da utilização do limite, nos mesmos 800 contratos simulados. O pico perto de 0,7 recupera o limiar verdadeiro usado na simulação.',
      fn: api => {
        const Dt = simData(800, 7), idx = Dt.T.map((_, i) => i), srt = idx.slice().sort((a,b) => Dt.T[a]-Dt.T[b]);
        const pts = []; for (let c=.05;c<=.951;c+=.025) pts.push([+c.toFixed(3), logrank(srt, Dt.T, Dt.E, i => Dt.X[i][1] > c)]);
        const mx = Math.max(...pts.map(p => p[1]));
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:Math.ceil(mx/2)*2+2, xl:'corte na utilização do limite', yl:'|L| log-rank', xt:[0,.2,.4,.6,.8,1], tf:v => api.nf(v, 2),
          series:[{name:'|L(utilização, c)|', pts, col:DL.SER[1]}], marks:[{x:.7, label:'limiar verdadeiro 0,7'}]})(api);
      }}
  ],
  cards:{
    oque:'Floresta aleatória adaptada à <b>censura</b>: cada árvore corta pelo log-rank, guarda nas folhas o hazard acumulado de Nelson–Aalen, e a floresta faz a média das curvas.',
    intuicao:'Cada árvore é um analista que separa a carteira onde as curvas de sobrevivência mais divergem; a média de 500 opiniões ruidosas vira uma curva estável.',
    quando:'PD lifetime com muitas variáveis, interações e não linearidades desconhecidas; benchmark e desafiante de modelos Cox ou logit por intervalo; seleção de variáveis por VIMP.',
    limite:'Menos interpretável que um Cox; curvas por folha ficam ruidosas em carteiras com poucos defaults; extrapola mal além do horizonte observado e não traz covariáveis que variam no tempo.',
    custo:'O(B · N log N · mtry) no treino, paralelizável por árvore; previsão exige percorrer B árvores e guardar uma curva por folha.'
  },
  refs:[
    {k:'paper', t:'Ishwaran, H.; Kogalur, U. B.; Blackstone, E. H.; Lauer, M. S. (2008). Random survival forests. The Annals of Applied Statistics, 2(3), 841–860.', u:'https://doi.org/10.1214/08-AOAS169'},
    {k:'paper', t:'Breiman, L. (2001). Random forests. Machine Learning, 45(1), 5–32.', u:'https://doi.org/10.1023/A:1010933404324'},
    {k:'paper', t:'Harrell, F. E.; Califf, R. M.; Pryor, D. B.; Lee, K. L.; Rosati, R. A. (1982). Evaluating the yield of medical tests. JAMA, 247(18), 2543–2546.', u:'https://doi.org/10.1001/jama.1982.03320430047030'},
    {k:'soft', t:'randomForestSRC (R) e scikit-survival (Python): implementações de RSF com VIMP e C-index fora da bolsa.'}
  ],
  books:[]
});
})();
