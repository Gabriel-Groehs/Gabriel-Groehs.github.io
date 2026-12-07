/* Laboratório · Estatística clássica: suavização exponencial
   SES, Holt amortecido, Holt-Winters, ETS, Theta, Croston/SBA/TSB e TBATS.
   Tudo roda aqui: filtros recursivos, busca em grade dos parâmetros, seleção por AICc
   e simulação de trajetórias para os intervalos. Dados sintéticos com semente fixa. */
(function(){
'use strict';
const {K, M, tn} = LAB, nf = LAB.nf, f1 = LAB.f1;
const Z95 = 1.959964, Z80 = 1.281552;

/* ---------- utilidades comuns ---------- */
/* SES com nível inicial dado: previsões 1 passo (f = ℓ_{t-1}), níveis (l) e SSE */
function sesRun(y, a, l0){
  const n = y.length, l = new Array(n), f = new Array(n); let L = l0, s = 0;
  for (let t = 0; t < n; t++){ f[t] = L; const e = y[t] - L; s += e * e; L += a * e; l[t] = L; }
  return {l, f, sse:s, lT:L};
}
/* SES com ℓ0 ótimo em forma fechada: a previsão é linear em ℓ0, com coeficiente (1−α)^t */
function sesOpt(y, a){
  const r0 = sesRun(y, a, 0); let num = 0, den = 0, c = 1;
  for (let t = 0; t < y.length; t++){ num += (y[t] - r0.f[t]) * c; den += c * c; c *= 1 - a; }
  const l0 = num / den; return Object.assign(sesRun(y, a, l0), {l0, a});
}
/* reta de mínimos quadrados em t = 0…n−1 */
function linfit(y){
  const n = y.length, mt = (n - 1) / 2, my = M.mean(y); let sxy = 0, sxx = 0;
  y.forEach((v, t) => { sxy += (t - mt) * (v - my); sxx += (t - mt) ** 2; });
  const b = sxy / sxx; return {a:my - b * mt, b};
}
/* quantis por horizonte a partir de trajetórias simuladas */
function qcols(P){
  const H = P[0].length, q = (c, p) => { const i = (c.length - 1) * p, a = Math.floor(i), b = Math.ceil(i); return c[a] + (c[b] - c[a]) * (i - a); };
  const C = Array.from({length:H}, (_, h) => P.map(p => p[h]).sort((a, b) => a - b));
  return {med:C.map(c => q(c, .5)), lo95:C.map(c => q(c, .025)), hi95:C.map(c => q(c, .975)), lo80:C.map(c => q(c, .1)), hi80:C.map(c => q(c, .9))};
}
/* banda (leque) como caminho SVG, para glifos do diagrama */
function bandD(lo, hi, b){
  const n = lo.length, X = i => b.x + (n === 1 ? 0 : i / (n - 1)) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)); });
  for (let i = n - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i]));
  return d + 'Z';
}
const bandEl = (d, s, n) => `<path class="rc" d="${d}" data-s="${s}" data-h="" style="--bc:${LAB.col(n)};fill:var(--bc);fill-opacity:.2;stroke:none"/>`;
/* glifo de previsão: histórico em cinza, leque, curvas extras e a previsão */
function fan(o){
  const vals = [...o.tail, ...o.lo, ...o.hi, ...(o.extra || []).flatMap(e => e.data)].filter(v => v != null && isFinite(v));
  let lo = Math.min(...vals), hi = Math.max(...vals); const pd = (hi - lo) * .06; lo -= pd; hi += pd;
  const xs = Math.round(o.x + o.w * (o.split ?? .55));
  const ob = {x:o.x, y:o.y, w:xs - o.x, h:o.h, lo, hi}, fb = {x:xs, y:o.y, w:o.x + o.w - xs, h:o.h, lo, hi};
  return K.spark({...ob, data:o.tail, s:o.s, n:0, hot:[]})
    + bandEl(bandD(o.lo, o.hi, fb), o.s, o.n)
    + (o.extra || []).map(e => K.curve(K.sv(e.data, e.pre ? ob : fb), {s:o.s, n:e.n ?? o.n, dash:e.dash, c:e.c || '', hot:e.hot || []})).join('')
    + K.curve(K.sv(o.fc, fb), {s:o.s, n:o.n})
    + K.line(xs, o.y - 3, xs, o.y + o.h + 3, {s:o.s, c:'dsh'});
}
const dot = (x, y, s, n) => K.circle(x, y, 2.8, {s, n, c:'solid'});
const aicc = (L, k, n) => L + 2 * k + 2 * k * (k + 1) / (n - k - 1);
/* caixa com título e subtítulos mais espaçados que K.box (lá o título e o primeiro
   subtítulo ficam a 13,2 px de distância e as caixas de texto se sobrepõem) */
function tbox(o){
  const subs = o.sub == null ? [] : [].concat(o.sub), n = o.n ?? o.s, cx = o.x + o.w / 2;
  const g0 = 15 + (/\$[^$]*_/.test(o.t) ? 4 : 0), D = subs.length ? g0 + 13.5 * (subs.length - 1) : 0;
  const b0 = o.y + o.h / 2 + 4 - D / 2;
  const {t, sub, ...rest} = o;
  return K.box(rest)
    + K.txt(f1(cx), f1(b0), o.t, {c:'t1', s:o.s, n, hot:o.hot ?? [n]})
    + subs.map((s, i) => K.txt(f1(cx), f1(b0 + g0 + 13.5 * i), s, {c:'t2', s:o.s, n, hot:[]})).join('');
}

/* ===================================================================
   SES — suavização exponencial simples
   =================================================================== */
LAB.add({
  id:'ses', ord:10, tipo:'estat', fam:'es', apps:['demanda', 'estoque', 'escala'], topics:['ses'],
  name:'SES — suavização exponencial simples',
  title:'Um único estado, o nível, corrigido a cada período por uma fração α do erro de previsão',
  oque:'O nível é uma média ponderada de todo o histórico com pesos que decaem geometricamente, $\\alpha(1-\\alpha)^k$. Na forma de correção de erro, o nível anda uma fração $\\alpha$ do último erro de previsão.',
  quando:'Séries sem tendência nem sazonalidade claras, demanda com nível que muda devagar e milhares de séries que pedem um benchmark rápido e robusto.',
  limite:'A previsão é plana: fica atrás de qualquer tendência e ignora a sazonalidade. Reage a outliers na proporção de $\\alpha$.',
  exec:'real',
  execNote:'Série semanal sintética de nível local (passeio aleatório com ruído) com uma quebra de nível na semana 56. $\\alpha$ sai de uma <b>busca em grade</b> de 0,01 a 1 que minimiza a soma dos erros um passo à frente ao quadrado; para cada $\\alpha$, o nível inicial $\\ell_0$ ótimo é calculado em forma fechada. As 12 últimas semanas são o teste.',
  summary:'O erro de previsão passa pelo ganho α e corrige o nível; o atraso z⁻¹ devolve o nível ao período seguinte. A previsão é plana no último nível, com um intervalo que abre a cada passo na proporção de α.',
  run(){
    const r = M.rng(24), N = 104, H = 12, T = N - H, y = [];
    let mu = 62;
    for (let t = 0; t < N; t++){ if (t === 56) mu += 9; mu += .7 * M.randn(r); y.push(mu + 3 * M.randn(r)); }
    const yT = y.slice(0, T), test = y.slice(T), curve = [];
    let best = null, ia = 0;
    for (let i = 1; i <= 100; i++){ const f = sesOpt(yT, i / 100); curve.push(f.sse); if (!best || f.sse < best.sse){ best = f; ia = i - 1; } }
    const a = best.a, lT = best.lT, fit = best.f, e = yT.map((v, t) => v - fit[t]);
    const sig = Math.sqrt(best.sse / (T - 2)), sdh = Array.from({length:H}, (_, h) => sig * Math.sqrt(1 + h * a * a));
    const fc = Array(H).fill(lT), band = z => ({lo:sdh.map(s => lT - z * s), hi:sdh.map(s => lT + z * s)});
    const b95 = band(Z95), b80 = band(Z80), fLo = sesOpt(yT, .05), fHi = sesOpt(yT, .9);
    const w = Array.from({length:16}, (_, k) => a * (1 - a) ** k);
    const age = (1 - a) / a, k90 = Math.max(1, Math.ceil(Math.log(.1) / Math.log(1 - a)));
    const mae = M.mae(test, fc), maeN = M.mae(test, Array(H).fill(yT[T - 1])), mase = M.mase(test, fc, yT, 1);
    const cover = test.filter((v, i) => v >= b95.lo[i] && v <= b95.hi[i]).length;
    return {N, H, T, y, yT, test, a, ia, l0:best.l0, lT, fit, e, sig, sse:best.sse, sseLo:fLo.sse, sseHi:fHi.sse, curve,
      fLo:fLo.f, fHi:fHi.f, sdh, fc, b95, b80, w, age, k90, mae, maeN, mase, cover, mean:M.mean(yT), sd:M.sd(yT)};
  },
  steps:[
    {t:'Série', d:'histórico $y_{1:T}$', cap:'A demanda semanal oscila em torno de um nível que muda devagar e salta na semana 56. Não há tendência nem sazonalidade: o único estado a acompanhar é o nível.',
     live:R => `T=${R.T}\\;\\text{semanas},\\quad \\bar y=${tn(R.mean, 1)},\\quad s_y=${tn(R.sd, 1)},\\quad y_T=${tn(R.yT[R.T - 1], 1)}`},
    {t:'Erro de previsão', d:'$e_t=y_t-\\ell_{t-1}$', cap:'O nível do período anterior é a previsão um passo à frente. O somador compara a observação com essa previsão: o erro é a surpresa do período.',
     live:R => `e_T=y_T-\\ell_{T-1}=${tn(R.yT[R.T - 1], 2)}-${tn(R.fit[R.T - 1], 2)}=${tn(R.e[R.T - 1], 2)}`},
    {t:'Ganho e laço', d:'$\\ell_t=\\ell_{t-1}+\\alpha e_t$', cap:'O ganho α decide que fração da surpresa vira nível. O atraso z⁻¹ guarda o nível e o devolve no período seguinte, fechando o laço: um filtro recursivo de primeira ordem.',
     live:R => `\\ell_T=${tn(R.fit[R.T - 1], 2)}+${tn(R.a, 2)}\\cdot(${tn(R.e[R.T - 1], 2)})=${tn(R.lT, 2)}`},
    {t:'α ótimo por SSE', d:'busca em grade', cap:'Cada α da grade roda o filtro inteiro e mede a soma dos erros quadrados. A curva tem um mínimo nítido: α baixo demora a absorver a quebra (linha fina contínua, α = 0,05); α alto copia o ruído (tracejada, α = 0,9).',
     live:R => `\\hat\\alpha=${tn(R.a, 2)},\\;\\hat\\ell_0=${tn(R.l0, 1)},\\;\\text{SSE}=${tn(R.sse, 0)}\\quad(\\alpha=0{,}05:\\;${tn(R.sseLo, 0)};\\;\\alpha=0{,}9:\\;${tn(R.sseHi, 0)})`},
    {t:'Pesos exponenciais', d:'$\\alpha(1-\\alpha)^k$', cap:'Desenrolada, a recursão vira uma média ponderada do histórico com pesos que caem à razão (1−α). A faixa no gráfico marca as semanas que somam 90% do peso.',
     live:R => `w_0=${tn(R.w[0], 3)},\\;w_1=${tn(R.w[1], 3)},\\;w_2=${tn(R.w[2], 3)},\\dots\\quad \\tfrac{1-\\alpha}{\\alpha}=${tn(R.age, 1)}\\;\\text{semanas}`},
    {t:'Previsão plana', d:'$\\hat y_{T+h}=\\ell_T$', cap:'A previsão repete o último nível em todo o horizonte. O intervalo do modelo ETS(A,N,N) abre com σ√(1+(h−1)α²): cada passo acumula choques ainda não observados.',
     live:R => `\\hat y_{T+h}=${tn(R.lT, 1)}\\;\\;[${tn(R.b95.lo[0], 1)};\\,${tn(R.b95.hi[0], 1)}]_{h=1}\\to[${tn(R.b95.lo[R.H - 1], 1)};\\,${tn(R.b95.hi[R.H - 1], 1)}]_{h=12}\\quad\\text{MASE}=${tn(R.mase, 2)}`}
  ],
  live:R => `\\hat\\alpha=${tn(R.a, 2)}\\quad\\hat y_{T+h}=\\ell_T=${tn(R.lT, 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs ingênuo}\\;${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'y_{1:T}'], '\\;\\to\\;', [1, 'e_t=y_t-\\ell_{t-1}'], '\\quad', [2, '\\ell_t=\\ell_{t-1}+\\alpha\\,e_t'], '\\quad', [5, '\\hat y_{T+h|T}=\\ell_T']],
    [[3, '\\hat\\alpha=\\arg\\min_{\\alpha}\\textstyle\\sum_t e_t^{2}'], '\\quad', [4, '\\ell_T=\\textstyle\\sum_{k\\ge0}\\alpha(1-\\alpha)^k\\,y_{T-k}'], '\\quad', [5, '\\sigma_h=\\sigma\\sqrt{1+(h-1)\\alpha^2}']]
  ],
  diagram(K, R){
    const T = R.T, lc = R.curve.map(Math.log), cmin = Math.min(...lc), cmax = Math.max(...lc), cb = {x:174, y:222, w:160, h:44};
    const ax = cb.x + R.ia / (lc.length - 1) * cb.w, ay = cb.y + cb.h - (lc[R.ia] - cmin) / ((cmax - cmin) || 1) * cb.h, rgt = ax > 262;
    return `
      ${K.txt(60, 64, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:72, w:100, h:76, s:0, n:0})}
      ${K.spark({x:18, y:82, w:84, h:56, data:R.yT, s:0, n:0, fill:true})}
      ${K.edge([[110, 110], [158, 110]], {s:0, lbl:'$y_t$', lp:[134, 102]})}
      ${K.op({x:170, y:110, t:'Σ', s:1, n:1})}
      ${K.txt(181, 95, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[182, 110], [226, 110]], {s:1, lbl:'$e_t$', lp:[204, 102]})}
      ${K.box({x:226, y:92, w:56, h:36, t:'×$α$', sub:'ganho', s:2, n:2, hot:[2, 3]})}
      ${K.edge([[282, 110], [318, 110]], {s:2, lbl:'$αe_t$', lp:[300, 102]})}
      ${K.op({x:330, y:110, t:'+', s:2, n:2})}
      ${K.edge([[342, 110], [420, 110]], {s:2, noarrow:true, lbl:'$ℓ_t$', lp:[374, 102], hot:[2, 5]})}
      ${dot(420, 110, 2, 2)}
      ${K.edge([[420, 110], [420, 59]], {s:2})}
      ${K.delay({x:401, y:33, s:2, n:2})}
      ${K.edge([[401, 46], [170, 46], [170, 98]], {s:2, lbl:'$ℓ_{t-1}$', lp:[250, 38]})}
      ${dot(330, 46, 2, 2)}
      ${K.edge([[330, 46], [330, 98]], {s:2})}
      ${K.edge([[60, 148], [60, 196]], {s:4, dash:true, flow:false})}
      ${K.box({x:10, y:196, w:136, h:94, s:4, n:4, badge:false})}
      ${K.txt(78, 211, 'pesos $α(1−α)^k$', {c:'tm', s:4})}
      ${K.bars({x:18, y:218, w:120, h:48, data:R.w.slice().reverse(), lo:0, hi:R.w[0], s:4, n:4})}
      ${K.txt(20, 281, '$T−15$', {c:'tm', a:'start', s:4})}${K.txt(136, 281, '$T$', {c:'tm', a:'end', s:4})}
      ${K.edge([[254, 196], [254, 128]], {s:3, n:3, dash:true, lbl:'$α^*$', lp:[260, 168], la:'start'})}
      ${K.box({x:160, y:196, w:188, h:94, s:3, n:3})}
      ${K.txt(254, 211, 'SSE($α$) · busca em grade', {c:'tm', s:3})}
      ${K.line(cb.x, cb.y + cb.h, cb.x + cb.w, cb.y + cb.h, {s:3})}
      ${K.curve(K.sv(lc, cb), {s:3, n:3})}
      ${K.line(f1(ax), cb.y - 2, f1(ax), cb.y + cb.h, {s:3, c:'dsh'})}
      ${K.circle(f1(ax), f1(ay), 3.6, {s:3, n:3, c:'solid'})}
      ${K.txt(f1(ax + (rgt ? -7 : 7)), f1(ay - 7), `$α^*$ = ${nf(R.a, 2)}`, {c:'tmb', a:rgt ? 'end' : 'start', s:3, n:3, hot:[3]})}
      ${K.txt(cb.x, 281, '0,01', {c:'tm', a:'start', s:3})}${K.txt(cb.x + cb.w, 281, '1', {c:'tm', a:'end', s:3})}${K.txt(cb.x + cb.w / 2, 281, '$α$', {c:'tm', s:3})}
      ${tbox({x:362, y:196, w:122, h:94, t:'memória efetiva', sub:['idade média $(1−α)/α$', `= ${nf(R.age, 1)} semanas`, `90% do peso: ${R.k90} sem.`], s:4, n:4})}
      ${K.edge([[420, 110], [498, 110]], {s:5})}
      ${K.txt(584, 54, 'previsão plana $ŷ_{T+h} = ℓ_T$', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:498, y:62, w:172, h:96, s:5, n:5})}
      ${fan({x:508, y:72, w:154, h:76, tail:R.yT.slice(T - 36), fc:R.fc, lo:R.b95.lo, hi:R.b95.hi, split:.64, s:5, n:5, extra:[{data:R.fit.slice(T - 36), pre:true, n:2, c:'thin'}]})}
      ${K.box({x:498, y:196, w:172, h:94, s:5, n:5, badge:false})}
      ${K.txt(584, 211, 'desvio $σ_h = σ√(1+(h−1)α^2)$', {c:'tm', s:5})}
      ${K.bars({x:508, y:218, w:152, h:48, data:R.sdh, lo:0, s:5, n:5})}
      ${K.txt(510, 281, '$h$ = 1', {c:'tm', a:'start', s:5})}${K.txt(658, 281, '12', {c:'tm', a:'end', s:5})}`;
  },
  chart(R){
    const T = R.T, lowY = Math.min(...R.yT, ...R.b95.lo);
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'semana',
      origin:{x:T - .5, label:'origem T', s:5},
      panels:[
        {h:.7, ylabel:'demanda semanal', layers:[
          {type:'region', from:T - R.k90 - .5, to:T - .5, s:4, n:4},
          {type:'text', x:T - R.k90 / 2 - .5, y:lowY, text:'90% do peso', s:4, n:4, c:'only'},
          {type:'line', data:R.yT, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fLo, s:3, n:3, w:1.2, c:'only'},
          {type:'line', data:R.fHi, s:3, n:3, w:1.1, dash:true, c:'only'},
          {type:'line', data:R.fit, s:2, n:2, w:1.8, label:'nível $ℓ_{t-1}$ (1 passo)', hot:[2, 3]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:5, n:5, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:5, n:5, op:.22},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2, label:'real (teste)'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.4, label:'previsão', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.3, ylabel:'erro $e_t$', layers:[
          {type:'bars', data:R.e, s:1, n:1, signed:true, wf:.7, hot:[1]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\alpha$', v:R.a, dec:2, s:3},
        {label:'idade média', v:R.age, dec:1, s:4},
        {label:'MAE', v:R.mae, dec:2, s:5},
        {label:'MASE', v:R.mase, dec:2, s:5}
      ]
    };
  }
});

/* ===================================================================
   Holt com tendência amortecida — dois estados em forma de inovações
   =================================================================== */
function holtRun(y, a, bs, ph, l0, b0){
  let l = l0, b = b0, s = 0; const f = [], L = [], B = [], E = [];
  for (let t = 0; t < y.length; t++){
    const yh = l + ph * b, e = y[t] - yh; f.push(yh); E.push(e); s += e * e;
    l = yh + a * e; b = ph * b + a * bs * e; L.push(l); B.push(b);
  }
  return {f, L, B, E, sse:s, l, b};
}
LAB.add({
  id:'holt', ord:20, tipo:'estat', fam:'es', apps:['demanda', 'planejamento', 'macro'], topics:['holt'],
  name:'Holt amortecido — nível e inclinação',
  title:'Dois estados realimentados pelo mesmo erro; o fator φ faz a tendência perder força no horizonte',
  oque:'O método de Holt soma à SES uma inclinação local $b_t$, também suavizada. O amortecimento $\\phi<1$ (Gardner e McKenzie, 1985) encolhe a inclinação a cada passo, e a previsão converge para uma assíntota.',
  quando:'Séries com tendência que tende a desacelerar, horizontes longos e dados anuais ou trimestrais; é um dos benchmarks mais robustos das competições M3 e M4.',
  limite:'Não trata sazonalidade; uma tendência estimada em poucos períodos é instável, e o Holt linear ($\\phi=1$) a extrapola sem limite.',
  exec:'real',
  execNote:'Série trimestral sintética que satura (curva exponencial com constante de 24 trimestres, mais um passeio aleatório e ruído). $\\alpha$, $\\beta^*$ e $\\phi$ saem de uma <b>busca em grade</b> (1.800 combinações) que minimiza o SSE um passo à frente; $\\ell_0$ e $b_0$ vêm de uma reta nos 8 primeiros trimestres. O Holt linear é ajustado na mesma grade com $\\phi=1$. Os 20 últimos trimestres são o teste.',
  summary:'Um único erro de previsão corrige os dois estados: o nível com ganho α e a inclinação com ganho αβ*. O fator φ encolhe a inclinação a cada passo, e a previsão dobra em direção à assíntota em vez de subir sem limite.',
  run(){
    const r = M.rng(5), N = 68, H = 20, T = N - H, y = [];
    let rw = 0;
    for (let t = 0; t < N; t++){ rw += .35 * M.randn(r); y.push(40 + 60 * (1 - Math.exp(-t / 24)) + rw + .9 * M.randn(r)); }
    const yT = y.slice(0, T), test = y.slice(T), ini = linfit(yT.slice(0, 8)), l0 = ini.a - ini.b, b0 = ini.b;
    const As = [], Bs = [.01, .02, .04, .07, .1, .15, .2, .3, .45], Ps = [];
    for (let i = 1; i <= 20; i++) As.push(i / 20);
    for (let i = 0; i <= 9; i++) Ps.push(.8 + .02 * i);
    let best = null, lin = null;
    for (const a of As) for (const bs of Bs){
      for (const ph of Ps){ const f = holtRun(yT, a, bs, ph, l0, b0); if (!best || f.sse < best.sse) best = Object.assign(f, {a, bs, ph}); }
      const g = holtRun(yT, a, bs, 1, l0, b0); if (!lin || g.sse < lin.sse) lin = Object.assign(g, {a, bs, ph:1});
    }
    const ga = [.1, .2, .3, .4, .5, .6, .7, .8, .9, 1], gb = [.01, .04, .1, .2, .3, .45];
    const G = gb.map(bs => ga.map(a => holtRun(yT, a, bs, best.ph, l0, b0).sse)), gmin = Math.min(...G.flat());
    const gv = G.map(row => row.map(v => Math.exp(-2.2 * (v / gmin - 1))));
    const gi = gb.reduce((k, v, i) => Math.abs(v - best.bs) < Math.abs(gb[k] - best.bs) ? i : k, 0), gj = ga.reduce((k, v, i) => Math.abs(v - best.a) < Math.abs(ga[k] - best.a) ? i : k, 0);
    const phiH = []; let acc = 0; for (let h = 1; h <= H; h++){ acc += best.ph ** h; phiH.push(acc); }
    const fc = phiH.map(p => best.l + p * best.b), fcL = M.range(H, 1).map(h => lin.l + h * lin.b);
    const sig = Math.sqrt(best.sse / (T - 6)), cj = phiH.map(p => best.a + best.a * best.bs * p);
    const sdh = M.range(H).map(h => sig * Math.sqrt(1 + M.sum(cj.slice(0, h).map(c => c * c))));
    const b95 = {lo:fc.map((v, h) => v - Z95 * sdh[h]), hi:fc.map((v, h) => v + Z95 * sdh[h])}, b80 = {lo:fc.map((v, h) => v - Z80 * sdh[h]), hi:fc.map((v, h) => v + Z80 * sdh[h])};
    const asym = best.l + best.ph * best.b / (1 - best.ph);
    const aD = aicc(T * Math.log(best.sse / T), 6, T), aL = aicc(T * Math.log(lin.sse / T), 5, T);
    const mae = M.mae(test, fc), maeL = M.mae(test, fcL);
    return {N, H, T, y, yT, test, a:best.a, bs:best.bs, ph:best.ph, fit:best.f, L:best.L, B:best.B, E:best.E, lT:best.l, bT:best.b,
      BL:lin.B, linA:lin.a, linBs:lin.bs, fc, fcL, sdh, b95, b80, asym, aD, aL, mae, maeL, gv, gi, gj, phiPow:M.range(16, 1).map(h => best.ph ** h),
      slopeFut:M.range(H, 1).map(h => best.ph ** h * best.b), s0:(yT[7] - yT[0]) / 7, s1:(yT[T - 1] - yT[T - 8]) / 7};
  },
  steps:[
    {t:'Série', d:'crescimento que perde força', cap:'Assinantes por trimestre: a série cresce, mas cada vez mais devagar. Uma reta extrapolada acertaria o começo e erraria o fim: o caso típico para tendência amortecida.',
     live:R => `\\Delta y\\;\\text{por trimestre: início}=${tn(R.s0, 2)}\\;\\to\\;\\text{fim}=${tn(R.s1, 2)}\\quad y_T=${tn(R.yT[R.T - 1], 1)}`},
    {t:'Nível', d:'$\\ell_t=\\hat y_t+\\alpha e_t$', cap:'O erro de previsão passa pelo ganho α e corrige o nível. O atraso z⁻¹ devolve o nível ao período seguinte, onde ele e a inclinação amortecida formam a previsão a priori $\\hat y_t$.',
     live:R => `e_T=${tn(R.yT[R.T - 1], 2)}-${tn(R.fit[R.T - 1], 2)}=${tn(R.E[R.T - 1], 2)}\\;\\Rightarrow\\;\\ell_T=${tn(R.fit[R.T - 1], 2)}+${tn(R.a, 2)}\\cdot(${tn(R.E[R.T - 1], 2)})=${tn(R.lT, 2)}`},
    {t:'Inclinação', d:'$b_t=\\phi b_{t-1}+\\alpha\\beta^*e_t$', cap:'A inclinação é um segundo estado com laço próprio. Recebe o mesmo erro, com ganho β = αβ*, e só muda quando o crescimento observado difere do previsto.',
     live:R => `b_T=${tn(R.ph, 2)}\\cdot${tn(R.B[R.T - 2], 3)}+${tn(R.a * R.bs, 3)}\\cdot(${tn(R.E[R.T - 1], 2)})=${tn(R.bT, 3)}`},
    {t:'Amortecimento φ', d:'$\\phi_h=\\phi+\\dots+\\phi^h$', cap:'O fator φ < 1 encolhe a inclinação a cada passo à frente. Somados, os pesos $\\phi^h$ convergem: a previsão tende à assíntota $\\ell_T+b_T\\phi/(1-\\phi)$ em vez de subir sem limite.',
     live:R => `\\hat\\phi=${tn(R.ph, 2)}:\\;\\phi^{4}=${tn(R.ph ** 4, 2)},\\;\\phi^{16}=${tn(R.ph ** 16, 2)}\\quad \\ell_T+\\tfrac{\\phi}{1-\\phi}\\,b_T=${tn(R.asym, 1)}`},
    {t:'Estimação', d:'grade e AICc', cap:'α, β* e φ são escolhidos na grade que minimiza o SSE um passo à frente; o mapa mostra o SSE no plano (α, β*) com φ fixo no ótimo. O AICc compara o amortecido com o Holt linear (φ = 1) e cobra o parâmetro extra.',
     live:R => `\\hat\\alpha=${tn(R.a, 2)},\\;\\hat\\beta^*=${tn(R.bs, 2)},\\;\\hat\\phi=${tn(R.ph, 2)}\\quad\\text{AICc}_{A_d}=${tn(R.aD, 1)}\\;\\text{vs}\\;\\text{AICc}_{A}=${tn(R.aL, 1)}`},
    {t:'Previsão', d:'linear × amortecida', cap:'A reta do Holt linear continua subindo; a amortecida dobra em direção à assíntota. O intervalo vem dos pesos $c_j=\\alpha+\\alpha\\beta^*\\phi_j$ do modelo de inovações.',
     live:R => `\\hat y_{T+${R.H}}=${tn(R.fc[R.H - 1], 1)}\\;\\text{(amortecida)}\\;\\text{vs}\\;${tn(R.fcL[R.H - 1], 1)}\\;\\text{(linear)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeL, 2)}`}
  ],
  live:R => `\\hat\\phi=${tn(R.ph, 2)}\\quad\\hat y_{T+h}\\to${tn(R.asym, 1)}\\;\\text{(assíntota)}\\quad\\text{MAE}_{A_d}=${tn(R.mae, 2)}\\;\\;\\text{MAE}_{A}=${tn(R.maeL, 2)}`,
  formula:[
    [[0, 'y_t'], '\\;\\to\\;', [1, 'e_t=y_t-(\\ell_{t-1}+\\phi b_{t-1})'], '\\quad', [1, '\\ell_t=\\ell_{t-1}+\\phi b_{t-1}+\\alpha e_t'], '\\quad', [2, 'b_t=\\phi b_{t-1}+\\alpha\\beta^{*}e_t']],
    [[3, '\\phi_h=\\textstyle\\sum_{i=1}^{h}\\phi^i'], '\\quad', [4, '(\\hat\\alpha,\\hat\\beta^*,\\hat\\phi)=\\arg\\min\\textstyle\\sum_t e_t^2'], '\\quad', [5, '\\hat y_{T+h}=\\ell_T+\\phi_h\\,b_T']]
  ],
  diagram(K, R){
    const T = R.T, gx = 584, gy = 228, cw = 8, ch = 7;
    return `
      ${K.txt(51, 88, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:96, w:86, h:68, s:0, n:0})}
      ${K.spark({x:14, y:104, w:74, h:52, data:R.yT, s:0, n:0, fill:true})}
      ${K.edge([[94, 130], [112, 130]], {s:0})}
      ${K.op({x:124, y:130, t:'Σ', s:1, n:1})}
      ${K.txt(135, 157, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[136, 130], [156, 130], [156, 70], [172, 70]], {s:1, lbl:'$e_t$', lp:[146, 122]})}
      ${K.box({x:172, y:54, w:40, h:32, t:'×$α$', s:1, n:1, hot:[1, 4]})}
      ${K.edge([[212, 70], [234, 70]], {s:1})}
      ${K.op({x:246, y:70, t:'+', s:1, n:1})}
      ${K.edge([[258, 70], [290, 70]], {s:1, lbl:'$ℓ_t$', lp:[274, 62]})}
      ${K.delay({x:290, y:57, s:1, n:1})}
      ${K.edge([[328, 70], [348, 70]], {s:1, noarrow:true})}
      ${dot(348, 70, 1, 1)}
      ${K.edge([[348, 70], [348, 30], [246, 30], [246, 58]], {s:1, lbl:'$ℓ_{t-1}$', lp:[297, 22]})}
      ${K.edge([[348, 70], [430, 70], [430, 118]], {s:1})}
      ${K.op({x:430, y:130, t:'+', s:1, n:1})}
      ${K.edge([[442, 130], [456, 130]], {s:1, noarrow:true})}
      ${dot(456, 130, 1, 1)}
      ${K.edge([[456, 130], [456, 270], [124, 270], [124, 142]], {s:1, lbl:'$ŷ_t = ℓ_{t-1}+φb_{t-1}$', lp:[290, 264]})}
      ${dot(156, 130, 2, 2)}
      ${K.edge([[156, 130], [156, 190], [172, 190]], {s:2})}
      ${K.box({x:172, y:174, w:40, h:32, t:'×$β$', s:2, n:2, hot:[2, 4]})}
      ${K.edge([[212, 190], [234, 190]], {s:2})}
      ${K.op({x:246, y:190, t:'+', s:2, n:2})}
      ${K.edge([[258, 190], [290, 190]], {s:2, lbl:'$b_t$', lp:[274, 182]})}
      ${K.delay({x:290, y:177, s:2, n:2})}
      ${K.edge([[328, 190], [350, 190]], {s:2})}
      ${K.box({x:350, y:176, w:40, h:28, t:'×$φ$', s:2, n:3, badge:false, hot:[3, 4]})}
      ${K.edge([[390, 190], [410, 190], [410, 230], [246, 230], [246, 202]], {s:2, lbl:'$φb_{t-1}$', lp:[328, 224]})}
      ${K.txt(192, 222, '$β = αβ^*$', {c:'tm', s:2})}
      ${dot(410, 190, 3, 3)}
      ${K.edge([[410, 190], [410, 110], [246, 110], [246, 82]], {s:3, lbl:'$φb_{t-1}$', lp:[328, 104]})}
      ${K.edge([[410, 190], [430, 190], [430, 142]], {s:3})}
      ${K.box({x:470, y:204, w:96, h:88, s:3, n:3, badge:false})}
      ${K.txt(518, 219, '$φ^h$, $h$ = 1…16', {c:'tm', s:3})}
      ${K.bars({x:478, y:226, w:80, h:42, data:R.phiPow, lo:0, hi:1, s:3, n:3})}
      ${K.txt(518, 284, `$φ$ = ${nf(R.ph, 2)}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.box({x:576, y:204, w:96, h:88, s:4, n:4, badge:false})}
      ${K.txt(624, 219, 'SSE($α$, $β^*$)', {c:'tm', s:4})}
      ${K.grid({x:gx, y:gy, vals:R.gv, cw, ch, s:4, n:4})}
      ${K.rect(gx + R.gj * cw - .6, gy + R.gi * ch - .6, cw + .2, ch + .2, {s:4, n:4, hot:[4], rx:1.5, style:'fill:none;stroke-width:1.8'})}
      ${K.txt(624, 284, `ΔAICc = ${nf(R.aL - R.aD, 1)}`, {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[456, 130], [470, 130]], {s:5})}
      ${K.txt(571, 62, '$ŷ_{T+h}$: linear × amortecida', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:470, y:70, w:202, h:120, s:5, n:5})}
      ${fan({x:480, y:80, w:184, h:100, tail:R.yT.slice(T - 24), fc:R.fc, lo:R.b95.lo, hi:R.b95.hi, split:.5, s:5, n:5, extra:[{data:R.fcL, n:0, dash:true, c:'thin'}]})}`;
  },
  chart(R){
    const T = R.T, showAsym = R.asym < Math.max(...R.fcL, ...R.b95.hi) * 1.02;
    const yAll = [...R.y, ...R.fcL, ...R.b95.lo, ...R.b95.hi, ...(showAsym ? [R.asym] : [])], yLo = Math.min(...yAll), yHi = Math.max(...yAll);
    const bAll = [...R.B, ...R.BL, ...R.slopeFut], bLo = Math.min(0, ...bAll), bHi = Math.max(...bAll), bPd = (bHi - bLo) * .06;
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'trimestre',
      origin:{x:T - .5, label:'origem T', s:5},
      panels:[
        {h:.66, ylabel:'assinantes (mil)', y:[yLo - (yHi - yLo) * .05, yHi + (yHi - yLo) * .2], layers:[
          {type:'line', data:R.yT, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fit, s:1, n:1, w:1.5, label:'ajuste 1 passo', hot:[1]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:5, n:5, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:5, n:5, op:.22},
          {type:'line', data:R.fcL, x0:T, s:5, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'Holt linear'},
          ...(showAsym ? [{type:'hline', y:R.asym, s:5, n:5, text:'assíntota'}] : []),
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2, label:'real (teste)'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.4, label:'amortecida', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.34, ylabel:'inclinação $b_t$ · $φ^h b_T$', y:[bLo - bPd, bHi + (bHi - bLo) * .45], layers:[
          {type:'line', data:R.BL, s:4, n:4, w:1.2, dash:true},
          {type:'line', data:R.B, s:2, n:2, w:1.7, hot:[2]},
          {type:'stems', data:R.slopeFut, x0:T, s:3, n:3}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\phi$', v:R.ph, dec:2, s:3},
        {label:'$\\hat\\beta^*$', v:R.bs, dec:2, s:4},
        {label:'MAE amort.', v:R.mae, dec:2, s:5},
        {label:'MAE linear', v:R.maeL, dec:2, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   Holt-Winters — nível, tendência e banco de m índices sazonais
   =================================================================== */
function hwInit(y, m, mult){
  const y1 = M.mean(y.slice(0, m)), y2 = M.mean(y.slice(m, 2 * m)), b0 = (y2 - y1) / m, tr = t => y1 + (t - (m - 1) / 2) * b0;
  let s = M.range(m).map(i => (mult ? y[i] / tr(i) + y[i + m] / tr(i + m) : y[i] - tr(i) + y[i + m] - tr(i + m)) / 2);
  const ms = M.mean(s); s = s.map(v => mult ? v / ms : v - ms);
  return {l0:tr(-1), b0, s0:s};
}
function hwRun(y, mult, a, bs, g, I, m){
  let l = I.l0, b = I.b0, sse = 0, sre = 0; const S = I.s0.slice(), f = [], L = [], B = [], Sx = [], eff = [];
  for (let t = 0; t < y.length; t++){
    const k = t % m, sm = S[k], lb = l + b, yh = mult ? lb * sm : lb + sm, e = y[t] - yh;
    f.push(yh); eff.push(yh - lb); sse += e * e; sre += (e / yh) ** 2;
    const ln = mult ? a * y[t] / sm + (1 - a) * lb : a * (y[t] - sm) + (1 - a) * lb;
    b = bs * (ln - l) + (1 - bs) * b;
    S[k] = mult ? g * y[t] / lb + (1 - g) * sm : g * (y[t] - lb) + (1 - g) * sm;
    l = ln; L.push(l); B.push(b); Sx.push(S[k]);
  }
  return {f, L, B, Sx, eff, sse, sre, l, b, S};
}
LAB.add({
  id:'holt_winters', ord:30, tipo:'estat', fam:'es', apps:['demanda', 'energia', 'macro'], topics:['holt_winters'],
  name:'Holt-Winters — nível, tendência e sazonalidade',
  title:'Três estados suavizados; a sazonalidade passa por um banco de m atrasos e volta um ciclo depois',
  oque:'Winters (1960) estendeu o Holt com $m$ índices sazonais atualizados a cada ciclo. Na versão aditiva o índice é somado em unidades da série; na multiplicativa é um fator relativo, e o padrão escala com o nível.',
  quando:'Séries mensais ou trimestrais com tendência e um padrão sazonal estável, pelo menos dois ciclos completos e período curto ($m$ = 4, 7, 12).',
  limite:'Um único período inteiro; com $m$ grande (52, 168) o número de estados iniciais torna o método mal condicionado. A versão multiplicativa exige dados positivos.',
  exec:'real',
  execNote:'Vendas mensais sintéticas com sazonalidade <b>multiplicativa</b>. Aditivo e multiplicativo rodam na mesma grade de $\\alpha$, $\\beta^*$ e $\\gamma$ (300 combinações cada), com estados iniciais por decomposição clássica dos dois primeiros anos; vence o menor SSE. O leque de 95% vem de 400 trajetórias simuladas do modelo de inovações equivalente. Os 24 últimos meses são o teste.',
  summary:'A observação é dessazonalizada pelo índice de um ano atrás, alimenta o nível e a tendência, e o novo índice entra no banco de 12 atrasos. A previsão projeta a tendência e reaplica o índice do mesmo mês.',
  run(){
    const r = M.rng(17), m = 12, N = 120, H = 24, T = N - H, y = [];
    let u = 0;
    for (let t = 0; t < N; t++){
      const base = 80 + .55 * t, seas = 1 + .2 * Math.sin(2 * Math.PI * t / m - .6) + .07 * Math.cos(4 * Math.PI * t / m);
      u = .35 * u + M.randn(r); y.push(base * seas * (1 + .022 * u));
    }
    const yT = y.slice(0, T), test = y.slice(T), As = [.05, .1, .15, .2, .3, .4, .5, .6, .7, .8], Bs = [.01, .03, .06, .1, .2], Gs = [.01, .05, .1, .2, .3, .4];
    const fit = mult => { const I = hwInit(yT, m, mult); let best = null;
      for (const a of As) for (const bs of Bs) for (const g of Gs){ const f = hwRun(yT, mult, a, bs, g, I, m); if (!best || f.sse < best.sse) best = Object.assign(f, {a, bs, g}); }
      return best; };
    const FM = fit(true), FA = fit(false), mult = FM.sse <= FA.sse, F = mult ? FM : FA, Fo = mult ? FA : FM, kp = 16;
    const fcOf = (G, mu) => M.range(H).map(h => { const s = G.S[(T + h) % m], lb = G.l + (h + 1) * G.b; return mu ? lb * s : lb + s; });
    const fc = fcOf(F, mult), fcO = fcOf(Fo, !mult), sig = mult ? Math.sqrt(F.sre / (T - kp)) : Math.sqrt(F.sse / (T - kp));
    const rs = M.rng(7), P = [];
    for (let p = 0; p < 400; p++){
      let l = F.l, b = F.b; const S = F.S.slice(), out = [];
      for (let h = 0; h < H; h++){
        const k = (T + h) % m, sm = S[k], lb = l + b, mu = mult ? lb * sm : lb + sm, e = sig * M.randn(rs), yy = mult ? mu * (1 + e) : mu + e;
        out.push(yy);
        const ln = mult ? F.a * yy / sm + (1 - F.a) * lb : F.a * (yy - sm) + (1 - F.a) * lb;
        b = F.bs * (ln - l) + (1 - F.bs) * b; S[k] = mult ? F.g * yy / lb + (1 - F.g) * sm : F.g * (yy - lb) + (1 - F.g) * sm; l = ln;
      }
      P.push(out);
    }
    const Q = qcols(P), mape = v => 100 * M.mean(test.map((x, i) => Math.abs(x - v[i]) / x));
    const amp = M.range(T / m).map(k => { const s = yT.slice(k * m, k * m + m); return Math.max(...s) - Math.min(...s); });
    const reg = M.range(m).map(i => F.S[(T - 1 - i + m * 4) % m]);
    const prior = F.L[T - 2] + F.B[T - 2], sOld = F.Sx[T - 1 - m];
    return {N, H, T, m, y, yT, test, mult, a:F.a, bs:F.bs, g:F.g, fit:F.f, L:F.L, B:F.B, Sx:F.Sx, lT:F.l, bT:F.b,
      fc, fcO, Q, amp, reg, prior, sOld, sNew:F.Sx[T - 1], sMean:M.mean(F.S), rmse:Math.sqrt(F.sse / T), rmseO:Math.sqrt(Fo.sse / T),
      aO:Fo.a, mape:mape(fc), mapeO:mape(fcO), trendFc:M.range(H, 1).map(h => F.l + h * F.b), s1:F.S[T % m], sFut:M.range(H).map(h => F.S[(T + h) % m])};
  },
  steps:[
    {t:'Série sazonal', d:'amplitude cresce com o nível', cap:'Vendas mensais com tendência e um ciclo anual cuja amplitude aumenta junto com o nível: sinal de sazonalidade multiplicativa.',
     live:R => `\\text{amplitude anual: ano 1}=${tn(R.amp[0], 1)}\\;\\to\\;\\text{ano ${R.amp.length}}=${tn(R.amp[R.amp.length - 1], 1)}\\quad m=12`},
    {t:'Nível', d:'dessazonaliza e suaviza', cap:'A observação é dividida pelo índice de um ano atrás, $s_{t-m}$, e misturada com a previsão a priori $\\ell_{t-1}+b_{t-1}$: o nível é uma média exponencial da série dessazonalizada.',
     live:R => `\\ell_T=${tn(R.a, 2)}\\cdot\\tfrac{${tn(R.yT[R.T - 1], 1)}}{${tn(R.sOld, 3)}}+${tn(1 - R.a, 2)}\\cdot${tn(R.prior, 1)}=${tn(R.lT, 1)}`},
    {t:'Tendência', d:'suaviza $\\ell_t-\\ell_{t-1}$', cap:'A inclinação é a média exponencial das variações do nível, com peso β*. Cada estado tem seu atraso z⁻¹, que guarda o valor para o mês seguinte.',
     live:R => `b_T=${tn(R.bs, 2)}\\cdot(${tn(R.lT, 1)}-${tn(R.L[R.T - 2], 1)})+${tn(1 - R.bs, 2)}\\cdot${tn(R.B[R.T - 2], 3)}=${tn(R.bT, 3)}`},
    {t:'Sazonal', d:'$m=12$ índices', cap:'O índice do mês é atualizado com a razão $y_t/(\\ell_{t-1}+b_{t-1})$ e entra num banco de 12 atrasos. Ele só volta a ser usado um ano depois: cada mês tem a sua própria memória.',
     live:R => `s_T=${tn(R.g, 2)}\\cdot\\tfrac{${tn(R.yT[R.T - 1], 1)}}{${tn(R.prior, 1)}}+${tn(1 - R.g, 2)}\\cdot${tn(R.sOld, 3)}=${tn(R.sNew, 3)}\\quad\\bar s=${tn(R.sMean, 3)}`},
    {t:'Aditivo × mult.', d:'mesma grade, menor SSE', cap:'Os dois métodos rodam na mesma grade de α, β* e γ. Como a amplitude cresce com o nível, os fatores relativos ajustam melhor que desvios fixos em unidades.',
     live:R => `\\text{RMSE}_{${R.mult ? 'M' : 'A'}}=${tn(R.rmse, 2)}\\;\\text{vs}\\;\\text{RMSE}_{${R.mult ? 'A' : 'M'}}=${tn(R.rmseO, 2)}\\quad(\\hat\\alpha,\\hat\\beta^*,\\hat\\gamma)=(${tn(R.a, 2)},\\,${tn(R.bs, 2)},\\,${tn(R.g, 2)})`},
    {t:'Previsão e leque', d:'$(\\ell_T+hb_T)\\,s_{T+h-m}$', cap:'A previsão projeta a tendência e reaplica o índice do mesmo mês. O leque de 95% vem de 400 trajetórias simuladas do modelo de inovações equivalente.',
     live:R => `\\hat y_{T+1}=(${tn(R.lT, 1)}+${tn(R.bT, 2)})\\cdot${tn(R.s1, 3)}=${tn(R.fc[0], 1)}\\;\\;[${tn(R.Q.lo95[0], 1)};\\,${tn(R.Q.hi95[0], 1)}]_{95\\%}\\quad\\text{MAPE}=${tn(R.mape, 1)}\\%`}
  ],
  live:R => `\\text{MAPE}_{${R.mult ? 'M' : 'A'}}=${tn(R.mape, 1)}\\%\\;\\;\\text{vs}\\;\\;\\text{MAPE}_{${R.mult ? 'A' : 'M'}}=${tn(R.mapeO, 1)}\\%\\quad(\\hat\\alpha,\\hat\\beta^*,\\hat\\gamma)=(${tn(R.a, 2)},\\,${tn(R.bs, 2)},\\,${tn(R.g, 2)})`,
  formula:[
    [[0, 'y_t'], '\\;\\to\\;', [1, '\\ell_t=\\alpha\\tfrac{y_t}{s_{t-m}}+(1-\\alpha)(\\ell_{t-1}+b_{t-1})'], '\\quad', [2, 'b_t=\\beta^*(\\ell_t-\\ell_{t-1})+(1-\\beta^*)\\,b_{t-1}']],
    [[3, 's_t=\\gamma\\tfrac{y_t}{\\ell_{t-1}+b_{t-1}}+(1-\\gamma)\\,s_{t-m}'], '\\quad', [4, '\\text{A: }y_t-s_{t-m}\\;\\;\\text{M: }y_t/s_{t-m}'], '\\quad', [5, '\\hat y_{T+h}=(\\ell_T+h\\,b_T)\\,s_{T+h-m}']]
  ],
  diagram(K, R){
    const T = R.T, op = R.mult ? '÷' : '−', rv = R.reg, rmin = Math.min(...rv), rmax = Math.max(...rv);
    const cells = [rv.map(v => .12 + .88 * (v - rmin) / ((rmax - rmin) || 1))];
    return `
      ${K.txt(50, 96, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:104, w:84, h:64, s:0, n:0})}
      ${K.spark({x:14, y:112, w:72, h:48, data:R.yT, s:0, n:0, fill:true})}
      ${K.edge([[92, 136], [110, 136]], {s:0, noarrow:true})}
      ${dot(110, 136, 0, 0)}
      ${K.edge([[110, 136], [110, 52], [136, 52]], {s:1})}
      ${K.edge([[148, 14], [148, 40]], {s:1, n:3, hot:[1, 3], lbl:'$s_{t-m}$', lp:[156, 24], la:'start'})}
      ${K.op({x:148, y:52, t:op, s:1, n:1})}
      ${K.edge([[160, 52], [176, 52]], {s:1})}
      ${tbox({x:176, y:32, w:74, h:40, t:'nível $ℓ$', sub:`$α$ = ${nf(R.a, 2)}`, s:1, n:1, hot:[1, 4]})}
      ${K.edge([[250, 52], [282, 52]], {s:1, noarrow:true, lbl:'$ℓ_t$', lp:[266, 44]})}
      ${dot(282, 52, 1, 1)}
      ${K.edge([[282, 52], [282, 70]], {s:1})}
      ${K.delay({x:263, y:70, s:1, n:1})}
      ${K.edge([[263, 83], [213, 83], [213, 72]], {s:1, lbl:'$ℓ_{t-1}+b_{t-1}$', lp:[236, 98]})}
      ${K.edge([[282, 52], [340, 52], [340, 116]], {s:2})}
      ${K.box({x:296, y:116, w:88, h:40, t:'tendência $b$', sub:`$β^*$ = ${nf(R.bs, 2)}`, s:2, n:2, hot:[2, 4]})}
      ${K.edge([[384, 136], [404, 136]], {s:2, noarrow:true, lbl:'$b_t$', lp:[394, 128]})}
      ${dot(404, 136, 2, 2)}
      ${K.edge([[404, 136], [404, 168]], {s:2})}
      ${K.delay({x:385, y:168, s:2, n:2})}
      ${K.edge([[385, 181], [340, 181], [340, 156]], {s:2, lbl:'$b_{t-1}$', lp:[362, 196]})}
      ${K.edge([[110, 136], [110, 236], [136, 236]], {s:3})}
      ${K.op({x:148, y:236, t:op, s:3, n:3})}
      ${K.edge([[148, 288], [148, 248]], {s:3, lbl:'$ℓ_{t-1}+b_{t-1}$', lp:[156, 290], la:'start'})}
      ${K.edge([[160, 236], [176, 236]], {s:3})}
      ${tbox({x:176, y:216, w:74, h:40, t:'sazonal $s$', sub:`$γ$ = ${nf(R.g, 2)}`, s:3, n:3, hot:[3, 4]})}
      ${K.edge([[250, 236], [272, 236]], {s:3, lbl:'$s_t$', lp:[261, 228]})}
      ${K.plate({x:272, y:206, w:236, h:50, label:'banco de m = 12 atrasos', s:3, c:'tint', n:3})}
      ${K.grid({x:281, y:226, vals:cells, cw:18, ch:22, s:3, n:3})}
      ${K.edge([[508, 236], [520, 236], [520, 272], [213, 272], [213, 256]], {s:3, lbl:'$s_{t-m}$', lp:[372, 266]})}
      ${K.box({x:548, y:170, w:124, h:96, s:4, n:4, badge:false})}
      ${K.txt(610, 185, 'amplitude por ano', {c:'tm', s:4})}
      ${K.bars({x:558, y:192, w:104, h:42, data:R.amp, lo:0, s:4, n:4})}
      ${K.txt(610, 250, `RMSE ${R.mult ? 'M' : 'A'} ${nf(R.rmse, 1)} · ${R.mult ? 'A' : 'M'} ${nf(R.rmseO, 1)}`, {c:'tmb', s:4, n:4, hot:[4]})}
      ${dot(340, 52, 5, 5)}
      ${K.edge([[340, 52], [466, 52], [466, 84]], {s:5})}
      ${K.edge([[404, 136], [466, 136], [466, 108]], {s:5})}
      ${K.op({x:466, y:96, t:'+', s:5, n:5})}
      ${K.edge([[478, 96], [508, 96]], {s:5, lbl:'×$h$', lp:[493, 88]})}
      ${K.op({x:520, y:96, t:R.mult ? '×' : '+', s:5, n:5})}
      ${dot(520, 236, 5, 5)}
      ${K.edge([[520, 236], [520, 108]], {s:5})}
      ${K.edge([[532, 96], [548, 96]], {s:5})}
      ${K.txt(610, 32, 'previsão com leque de 95%', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:548, y:40, w:124, h:112, s:5, n:5})}
      ${fan({x:556, y:50, w:108, h:92, tail:R.yT.slice(T - 36), fc:R.fc, lo:R.Q.lo95, hi:R.Q.hi95, split:.52, s:5, n:5})}`;
  },
  chart(R){
    const T = R.T, sLo = Math.min(...R.Sx), sHi = Math.max(...R.Sx);
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:5},
      panels:[
        {h:.64, ylabel:'vendas (índice)', layers:[
          {type:'line', data:R.yT, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.L, s:1, n:1, w:1.4, label:'nível $ℓ_t$', hot:[1]},
          {type:'line', data:R.trendFc, x0:T, s:2, n:2, w:1.4, dash:true, label:'$ℓ_T+hb_T$', hot:[2]},
          {type:'line', data:R.fit, s:3, n:3, w:1.1, label:'ajuste', hot:[3], c:'only'},
          {type:'line', data:R.fcO, x0:T, s:4, n:4, w:1.3, dash:true, label:R.mult ? 'aditivo' : 'multiplicativo'},
          {type:'band', lo:R.Q.lo95, hi:R.Q.hi95, x0:T, s:5, n:5, op:.14, label:'95%'},
          {type:'band', lo:R.Q.lo80, hi:R.Q.hi80, x0:T, s:5, n:5, op:.22},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.3, label:R.mult ? 'multiplicativo' : 'aditivo', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.36, ylabel:R.mult ? 'índice sazonal $s_t$ (fator)' : 'índice sazonal $s_t$', y:[sLo - (sHi - sLo) * .08, sHi + (sHi - sLo) * .5], layers:[
          {type:'hline', y:R.mult ? 1 : 0, s:3, n:3},
          {type:'line', data:R.Sx, s:3, n:3, w:1.5, hot:[3]},
          {type:'line', data:R.sFut, x0:T, s:5, n:5, w:1.8, dash:true, hot:[5]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\alpha$', v:R.a, dec:2, s:1},
        {label:'$\\hat\\gamma$', v:R.g, dec:2, s:3},
        {label:`MAPE ${R.mult ? 'M' : 'A'}`, v:R.mape, dec:1, suf:'%', s:5},
        {label:`MAPE ${R.mult ? 'A' : 'M'}`, v:R.mapeO, dec:1, suf:'%', s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   ETS — espaço de estados de inovações e seleção por AICc
   =================================================================== */
/* recursão comum (método) para erro A ou M; muda só a verossimilhança */
function etsRun(y, E, Tr, S, a, bs, ph, g, I, m){
  const phi = Tr === 'Ad' ? ph : 1, SS = S === 'N' ? null : (S === 'M' ? I.sM.slice() : I.sA.slice());
  let l = I.l0, b = Tr === 'N' ? 0 : I.b0, s1 = 0, s2 = 0, slog = 0, ok = true;
  const f = [], L = [], B = [], Sx = [], eps = [];
  for (let t = 0; t < y.length; t++){
    const k = t % m, sm = SS ? SS[k] : (S === 'M' ? 1 : 0), lb = l + phi * b, mu = S === 'M' ? lb * sm : lb + sm, e = y[t] - mu;
    if (!(mu > 0) && E === 'M'){ ok = false; break; }
    f.push(mu); s1 += e * e; s2 += (e / mu) ** 2; slog += Math.log(Math.abs(mu)); eps.push(E === 'M' ? e / mu : e);
    const ln = S === 'M' ? a * y[t] / sm + (1 - a) * lb : a * (y[t] - sm) + (1 - a) * lb;
    if (Tr !== 'N') b = bs * (ln - l) + (1 - bs) * phi * b;
    if (SS) SS[k] = S === 'M' ? g * y[t] / lb + (1 - g) * sm : g * (y[t] - lb) + (1 - g) * sm;
    l = ln; L.push(l); B.push(b); Sx.push(SS ? SS[k] : sm);
  }
  const n = y.length, Ls = !ok ? Infinity : E === 'A' ? n * Math.log(s1) : n * Math.log(s2) + 2 * slog;
  return {f, L, B, Sx, eps, s1, s2, Ls, l, b, SS, phi};
}
LAB.add({
  id:'ets', ord:40, tipo:'estat', fam:'es', apps:['escala', 'demanda', 'macro'], topics:['ets_taxonomy'],
  name:'ETS — espaço de estados de inovações',
  title:'Uma única inovação ε alimenta nível, tendência e sazonalidade; 15 modelos disputam pelo AICc',
  oque:'Cada método de suavização exponencial é a previsão ótima de um modelo de espaço de estados com uma <b>única fonte de erro</b>. A notação ETS(Erro, Tendência, Sazonalidade) organiza a família e dá verossimilhança, AICc e intervalos.',
  quando:'Seleção automática em muitas séries (AutoETS), dados positivos com variância que cresce com o nível, necessidade de componentes interpretáveis e intervalos de previsão.',
  limite:'Erro multiplicativo exige dados positivos; a distribuição de previsão dos modelos não lineares sai por simulação. Não compare o AICc do ETS com o de um ARIMA diferenciado.',
  exec:'real',
  execNote:'Pernoites mensais sintéticos com tendência e sazonalidade multiplicativa. Os <b>15 modelos admissíveis</b> são estimados aqui pela verossimilhança concentrada $L^*$ numa grade de $\\alpha$, $\\beta^*$, $\\phi$ e $\\gamma$, com estados iniciais por decomposição clássica dos dois primeiros anos; o AICc escolhe. A previsão do vencedor sai de 500 trajetórias simuladas. Os 12 últimos meses são o teste.',
  summary:'O estado de ontem gera a previsão; a surpresa, absoluta ou relativa, é a inovação que corrige todos os estados ao mesmo tempo. A verossimilhança dá o AICc, que escolhe entre 15 modelos, e a simulação dá o leque.',
  run(){
    const r = M.rng(29), m = 12, N = 108, H = 12, T = N - H, y = [];
    let lv = 100;
    for (let t = 0; t < N; t++){
      const s = 1 + .22 * Math.sin(2 * Math.PI * t / m) + .08 * Math.cos(4 * Math.PI * t / m + .5), e = .035 * M.randn(r);
      lv = lv * (1 + .2 * e) + 1.2; y.push(lv * s * (1 + e));
    }
    const yT = y.slice(0, T), test = y.slice(T);
    const y1 = M.mean(yT.slice(0, m)), y2 = M.mean(yT.slice(m, 2 * m)), b0 = (y2 - y1) / m, tr = t => y1 + (t - (m - 1) / 2) * b0;
    const nrm = (s, mu) => { const q = M.mean(s); return s.map(v => mu ? v / q : v - q); };
    const I = {l0:tr(-1), b0, sA:nrm(M.range(m).map(i => (yT[i] - tr(i) + yT[i + m] - tr(i + m)) / 2), false), sM:nrm(M.range(m).map(i => (yT[i] / tr(i) + yT[i + m] / tr(i + m)) / 2), true)};
    const As = [.05, .1, .2, .3, .45, .6, .8], Bs = [.02, .08, .2], Ps = [.9, .98], Gs = [.02, .08, .2];
    const mods = [];
    for (const E of ['A', 'M']) for (const Tr of ['N', 'A', 'Ad']) for (const S of ['N', 'A', 'M']){
      const name = `\\text{ETS}(${E},${Tr === 'Ad' ? 'A_d' : Tr},${S})`, svg = `ETS(${E}, ${Tr === 'Ad' ? '$A_d$' : Tr}, ${S})`;
      if (E === 'A' && S === 'M'){ mods.push({E, Tr, S, name, svg, ok:false}); continue; }
      let best = null;
      for (const a of As) for (const bs of (Tr === 'N' ? [0] : Bs)) for (const ph of (Tr === 'Ad' ? Ps : [1])) for (const g of (S === 'N' ? [0] : Gs)){
        const f = etsRun(yT, E, Tr, S, a, bs, ph, g, I, m); if (!best || f.Ls < best.Ls) best = Object.assign(f, {a, bs, ph, g});
      }
      const k = 1 + (Tr !== 'N' ? 2 : 0) + (Tr === 'Ad' ? 1 : 0) + (S !== 'N' ? m : 0) + 1 + 1;
      mods.push({E, Tr, S, name, svg, ok:true, fit:best, k, aicc:aicc(best.Ls, k, T)});
    }
    const adm = mods.filter(d => d.ok).sort((p, q) => p.aicc - q.aicc), W = adm[0], W2 = adm[1], F = W.fit;
    const sig = W.E === 'M' ? Math.sqrt(F.s2 / T) : Math.sqrt(F.s1 / T);
    const sim = (D, sg, nP, seed) => {
      const G = D.fit, rs = M.rng(seed), P = [];
      for (let p = 0; p < nP; p++){
        let l = G.l, b = G.b; const SS = G.SS ? G.SS.slice() : null, out = [];
        for (let h = 0; h < H; h++){
          const k = (T + h) % m, sm = SS ? SS[k] : (D.S === 'M' ? 1 : 0), lb = l + G.phi * b, mu = D.S === 'M' ? lb * sm : lb + sm;
          const z = sg * M.randn(rs), yy = D.E === 'M' ? mu * (1 + z) : mu + z; out.push(yy);
          const ln = D.S === 'M' ? G.a * yy / sm + (1 - G.a) * lb : G.a * (yy - sm) + (1 - G.a) * lb;
          if (D.Tr !== 'N') b = G.bs * (ln - l) + (1 - G.bs) * G.phi * b;
          if (SS) SS[k] = D.S === 'M' ? G.g * yy / lb + (1 - G.g) * sm : G.g * (yy - lb) + (1 - G.g) * sm;
          l = ln;
        }
        P.push(out);
      }
      return P;
    };
    const P = sim(W, sig, 500, 3), Q = qcols(P), fc2 = sim(W2, 0, 1, 1)[0];
    const paths = P.slice(0, 6), mase = M.mase(test, Q.med, yT, m), cover = test.filter((v, i) => v >= Q.lo95[i] && v <= Q.hi95[i]).length;
    const grid = [], best = W.aicc;
    for (const E of ['A', 'M']) for (const Tr of ['N', 'A', 'Ad']) grid.push(['N', 'A', 'M'].map(S => mods.find(d => d.E === E && d.Tr === Tr && d.S === S)));
    const gv = grid.map(row => row.map(d => d.ok ? Math.exp(-(d.aicc - best) / 12) : 0));
    const gt = grid.map(row => row.map(d => d.ok ? (d.aicc - best < .05 ? '0' : '+' + nf(d.aicc - best, 0)) : '×'));
    const wi = grid.findIndex(row => row.includes(W)), wj = grid[wi].indexOf(W);
    const beta = F.a * F.bs, last = T - 1;
    const wo = adm[adm.length - 1];
    return {N, H, T, m, y, yT, test, name:W.name, name2:W2.name, svg:W.svg, svg2:W2.svg, E:W.E, Tr:W.Tr, S:W.S, aiccW:W.aicc, aicc2:W2.aicc, nameWo:wo.name, aiccWo:wo.aicc,
      a:F.a, beta, g:F.g, phi:F.phi, fit:F.f, L:F.L, B:F.B, Sx:F.Sx, eps:F.eps, sig, Q, fc2, paths, mase, cover, gv, gt, wi, wj,
      yhT:F.f[last], epsT:F.eps[last], nAdm:adm.length};
  },
  steps:[
    {t:'Série', d:'positiva, com sazonalidade', cap:'Pernoites mensais: dados positivos, tendência e sazonalidade cuja amplitude acompanha o nível. Erros aditivos e multiplicativos são candidatos.',
     live:R => `n=${R.T},\\;m=12,\\quad \\min y=${tn(Math.min(...R.yT), 1)}>0,\\quad y_T=${tn(R.yT[R.T - 1], 1)}`},
    {t:'Observação e inovação', d:'$\\varepsilon_t$: única fonte de erro', cap:'O estado de ontem gera a previsão $\\hat y_t=w(x_{t-1})$. A inovação é o erro um passo à frente, absoluto (erro A, $r=1$) ou relativo (erro M, $r=\\hat y_t$).',
     live:R => R.E === 'M' ? `\\varepsilon_T=\\tfrac{y_T-\\hat y_T}{\\hat y_T}=\\tfrac{${tn(R.yT[R.T - 1], 1)}-${tn(R.yhT, 1)}}{${tn(R.yhT, 1)}}=${tn(R.epsT, 4)}\\quad\\hat\\sigma=${tn(R.sig, 4)}` : `\\varepsilon_T=y_T-\\hat y_T=${tn(R.yT[R.T - 1], 1)}-${tn(R.yhT, 1)}=${tn(R.epsT, 2)}\\quad\\hat\\sigma=${tn(R.sig, 2)}`},
    {t:'Transição de estados', d:'$x_t=f(x_{t-1})+g\\,\\varepsilon_t$', cap:'A mesma inovação alimenta todos os estados, cada um com o seu ganho: α no nível, β na inclinação, γ na sazonalidade. É isso que dá ao método uma verossimilhança.',
     live:R => `g=(\\alpha,\\beta,\\gamma)=(${tn(R.a, 2)},\\,${tn(R.beta, 3)},\\,${tn(R.g, 2)})${R.Tr === 'Ad' ? `\\quad\\phi=${tn(R.phi, 2)}` : ''}\\quad \\ell_T=${tn(R.L[R.T - 1], 1)}`},
    {t:'Seleção por AICc', d:'15 modelos admissíveis', cap:'Cada combinação de erro, tendência e sazonalidade é estimada de verdade pela verossimilhança concentrada. Vence o menor AICc; erro aditivo com sazonalidade multiplicativa fica fora por instabilidade numérica.',
     live:R => `${R.name}:\\;${tn(R.aiccW, 1)}\\quad ${R.name2}:\\;${tn(R.aicc2, 1)}\\quad\\dots\\quad ${R.nameWo}:\\;${tn(R.aiccWo, 1)}`},
    {t:'Previsão por simulação', d:'trajetórias e quantis', cap:'Com erro multiplicativo não há fórmula fechada para a variância: simulam-se 500 trajetórias com inovações sorteadas, e os quantis por horizonte formam o leque.',
     live:R => `\\hat y_{T+1}=${tn(R.Q.med[0], 1)}\\;\\;[${tn(R.Q.lo95[0], 1)};\\,${tn(R.Q.hi95[0], 1)}]_{95\\%}\\quad\\text{MASE}=${tn(R.mase, 2)}\\quad\\text{cobertura}=${R.cover}/${R.H}`}
  ],
  live:R => `\\text{vencedor: }${R.name}\\quad\\text{AICc}=${tn(R.aiccW, 1)}\\;\\;(\\Delta_{2^\\circ}=${tn(R.aicc2 - R.aiccW, 1)})\\quad\\text{MASE}=${tn(R.mase, 2)}`,
  formula:[
    [[0, 'y_t'], '=', [1, 'w(x_{t-1})+r(x_{t-1})\\,\\varepsilon_t'], '\\qquad', [2, 'x_t=f(x_{t-1})+g(x_{t-1})\\,\\varepsilon_t']],
    [[3, 'L^*=n\\log\\textstyle\\sum\\varepsilon_t^2+2\\sum\\log|r(x_{t-1})|'], '\\quad', [3, '\\text{AICc}=L^*+2k+\\tfrac{2k(k+1)}{n-k-1}'], '\\quad', [4, '\\hat y_{T+h}=\\operatorname{med}\\{y^{(i)}_{T+h}\\}_{i=1}^{500}']]
  ],
  diagram(K, R){
    const T = R.T, tail = 36, gx = 500, gy = 58, cw = 56, ch = 22, rows = ['A, N', 'A, A', 'A, $A_d$', 'M, N', 'M, A', 'M, $A_d$'];
    const st = (y0, lab, data, n, on) => `${K.box({x:318, y:y0, w:92, h:44, s:2, n:2, badge:false, c:on ? '' : 'ghost', hot:on ? [2] : []})}
      ${K.txt(326, y0 + 26, lab, {c:'tmb', a:'start', s:2, n, hot:on ? [2] : []})}
      ${on ? K.spark({x:348, y:y0 + 6, w:56, h:32, data, s:2, n:2}) : K.txt(376, y0 + 26, 'ausente', {c:'tm', s:2})}`;
    const tr = R.Tr !== 'N', se = R.S !== 'N';
    let cells = '';
    R.gt.forEach((row, i) => row.forEach((t, j) => { cells += K.txt(gx + j * cw + cw / 2 - .7, gy + i * ch + ch / 2 + 3.4, t, {c:'tm', s:3, style:R.gv[i][j] > .5 ? 'fill:#fff;font-weight:700' : ''}); }));
    const tl =R.yT.slice(T - 24), lo = Math.min(...tl, ...R.Q.lo95), hi = Math.max(...tl, ...R.Q.hi95);
    const ob = {x:456, y:240, w:104, h:46, lo, hi}, fb = {x:560, y:240, w:104, h:46, lo, hi};
    return `
      ${K.txt(50, 36, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:44, w:84, h:56, s:0, n:0})}
      ${K.spark({x:14, y:52, w:72, h:40, data:R.yT, s:0, n:0, fill:true})}
      ${K.edge([[92, 72], [112, 72]], {s:0})}
      ${K.op({x:124, y:72, t:'Σ', s:1, n:1})}
      ${K.txt(114, 99, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[136, 72], [150, 72]], {s:1})}
      ${K.box({x:150, y:58, w:40, h:28, t:'÷$r$', s:1, n:1, badge:false})}
      ${K.txt(170, 50, `$r$ = ${R.E === 'M' ? 'ŷ (erro M)' : '1 (erro A)'}`, {c:'tm', s:1})}
      ${K.edge([[190, 72], [212, 72]], {s:1})}
      ${K.op({x:230, y:72, r:18, t:'$ε_t$', s:1, n:1, c:'dark', fs:14})}
      ${K.edge([[230, 90], [230, 128], [262, 128]], {s:2})}
      ${dot(230, 128, 2, 2)}
      ${K.edge([[230, 128], [230, 178], [262, 178]], {s:2})}
      ${dot(230, 178, 2, 2)}
      ${K.edge([[230, 178], [230, 228], [262, 228]], {s:2})}
      ${K.box({x:262, y:114, w:40, h:28, t:'×$α$', s:2, n:2})}
      ${K.box({x:262, y:164, w:40, h:28, t:'×$β$', s:2, n:2, badge:false, c:tr ? '' : 'ghost'})}
      ${K.box({x:262, y:214, w:40, h:28, t:'×$γ$', s:2, n:2, badge:false, c:se ? '' : 'ghost'})}
      ${K.edge([[302, 128], [318, 128]], {s:2})}${K.edge([[302, 178], [318, 178]], {s:2})}${K.edge([[302, 228], [318, 228]], {s:2})}
      ${st(106, '$ℓ$', R.L.slice(T - tail), 2, true)}
      ${st(156, '$b$', R.B.slice(T - tail), 2, tr)}
      ${st(206, '$s$', R.Sx.slice(T - tail), 2, se)}
      ${K.edge([[410, 128], [428, 128], [428, 272], [419, 272]], {s:2})}
      ${K.edge([[410, 178], [428, 178]], {s:2, noarrow:true})}${dot(428, 178, 2, 2)}
      ${K.edge([[410, 228], [428, 228]], {s:2, noarrow:true})}${dot(428, 228, 2, 2)}
      ${K.txt(437, 152, '$x_t$', {c:'tm', a:'start', s:2})}
      ${K.delay({x:381, y:259, s:1, n:1})}
      ${K.edge([[381, 272], [356, 272]], {s:1, lbl:'$x_{t-1}$', lp:[368, 290]})}
      ${K.box({x:292, y:258, w:64, h:28, t:'$w(x)$', s:1, n:1, badge:false})}
      ${K.edge([[292, 272], [124, 272], [124, 84]], {s:1, lbl:'$ŷ_t = w(x_{t-1})$', lp:[206, 266]})}
      ${K.txt(574, 22, 'ΔAICc · 15 modelos admissíveis', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.txt(gx + 1.5 * cw, 38, 'sazonalidade S', {c:'th', s:3})}
      ${['N', 'A', 'M'].map((t, j) => K.txt(gx + j * cw + cw / 2, 52, t, {c:'tm', s:3})).join('')}
      ${K.txt(494, 52, 'E, T', {c:'th', a:'end', s:3})}
      ${rows.map((t, i) => K.txt(494, gy + i * ch + ch / 2 + 3.4, t, {c:'tm', a:'end', s:3})).join('')}
      ${K.grid({x:gx, y:gy, vals:R.gv, cw, ch, s:3, n:3})}
      ${cells}
      ${K.rect(gx + R.wj * cw - 1, gy + R.wi * ch - 1, cw + .6, ch + .6, {s:3, n:3, hot:[3], rx:3, style:'fill:none;stroke-width:2.2'})}
      ${K.txt(574, 210, `${R.svg} · AICc ${nf(R.aiccW, 1)}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.box({x:446, y:222, w:226, h:72, s:4, n:4})}
      ${K.txt(456, 236, '500 trajetórias', {c:'tm', a:'start', s:4})}
      ${K.spark({...ob, data:tl, s:4, n:0, hot:[]})}
      ${bandEl(bandD(R.Q.lo95, R.Q.hi95, fb), 4, 4)}
      ${R.paths.map(p => K.curve(K.sv(p, fb), {s:4, n:4, c:'thin', hot:[]})).join('')}
      ${K.curve(K.sv(R.Q.med, fb), {s:4, n:4})}
      ${K.line(560, 238, 560, 290, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.68, ylabel:'pernoites (mil)', layers:[
          {type:'line', data:R.yT, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fit, s:1, n:1, w:1.2, label:'ajuste $ŷ_t$', hot:[1]},
          {type:'line', data:R.L, s:2, n:2, w:1.5, label:'nível $ℓ_t$', hot:[2]},
          {type:'line', data:R.fc2, x0:T, s:3, n:3, w:1.4, dash:true, label:'2º colocado'},
          {type:'band', lo:R.Q.lo95, hi:R.Q.hi95, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.Q.lo80, hi:R.Q.hi80, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.Q.med, x0:T, s:4, n:4, w:2.3, label:'vencedor', hot:[4]},
          {type:'scan', data:R.Q.med, x0:T, s:4, n:4}
        ]},
        {h:.32, ylabel:'inovação $ε_t$', layers:[
          {type:'bars', data:R.eps, s:1, n:1, signed:true, wf:.7, hot:[1]}
        ]}
      ],
      readouts:[
        {label:'AICc', v:R.aiccW, dec:1, s:3},
        {label:'Δ 2º', v:R.aicc2 - R.aiccW, dec:1, s:3},
        {label:'MASE', v:R.mase, dec:2, s:4},
        {label:'cobertura 95%', v:100 * R.cover / R.H, dec:0, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   Theta — linhas θ = 0 e θ = 2, SES e combinação
   =================================================================== */
LAB.add({
  id:'theta', ord:50, tipo:'estat', fam:'es', apps:['escala', 'demanda', 'macro'], topics:['theta'],
  name:'Theta — duas linhas de curvatura',
  title:'A reta (θ = 0) e a curvatura dobrada (θ = 2) suavizada por SES, combinadas meio a meio',
  oque:'A série é decomposta em linhas theta com a curvatura multiplicada por $\\theta$: $\\theta=0$ é a reta de regressão, $\\theta=2$ dobra o comportamento de curto prazo. Cada linha é extrapolada e as duas são combinadas com pesos iguais.',
  quando:'Benchmark obrigatório em dados mensais, trimestrais e anuais, sozinho ou dentro de combinações; venceu a competição M3 e continua difícil de bater.',
  limite:'A tendência é extrapolada pela metade: em crescimento forte e persistente o Theta subestima. Dados sazonais precisam ser dessazonalizados antes.',
  exec:'real',
  execNote:'Índice mensal sintético sem sazonalidade, com deriva e nível que vagueia. A reta é ajustada por mínimos quadrados; a linha $\\theta=2$ passa por uma SES com $\\alpha$ e $\\ell_0$ ótimos (grade de 0,01 a 1). A equivalência com a SES com deriva $b/2$ é verificada numericamente. Os 12 últimos meses são o teste.',
  summary:'A reta carrega a tendência de longo prazo, a linha θ = 2 carrega o curto prazo e a SES a suaviza; a média das duas é a previsão Theta, idêntica a uma SES com deriva igual à metade da inclinação.',
  run(){
    const r = M.rng(8), N = 72, H = 12, T = N - H, y = [];
    let lv = 40;
    for (let t = 0; t < N; t++){ lv += .3 + .8 * M.randn(r); y.push(lv + 1.6 * M.randn(r)); }
    const yT = y.slice(0, T), test = y.slice(T), lf = linfit(yT), b = lf.b, a0 = lf.a;
    const L0 = M.range(N).map(t => a0 + b * t), L2 = yT.map((v, t) => 2 * v - L0[t]);
    let best = null; for (let i = 1; i <= 100; i++){ const f = sesOpt(L2, i / 100); if (!best || f.sse < best.sse) best = f; }
    const al = best.a, l2T = best.lT, fc = M.range(H).map(h => .5 * (L0[T + h] + l2T));
    const sy = sesOpt(yT, al), fd = M.range(H, 1).map(h => sy.lT + b / 2 * (h - 1 + 1 / al));
    const maxd = Math.max(...fc.map((v, i) => Math.abs(v - fd[i])));
    const fit = yT.map((_, t) => .5 * (L0[t] + best.f[t])), res = yT.map((v, t) => v - fit[t]);
    const sig = Math.sqrt(M.sum(res.map(v => v * v)) / (T - 3)), sdh = M.range(H).map(h => sig * Math.sqrt(1 + h * al * al));
    const b95 = {lo:fc.map((v, h) => v - Z95 * sdh[h]), hi:fc.map((v, h) => v + Z95 * sdh[h])}, b80 = {lo:fc.map((v, h) => v - Z80 * sdh[h]), hi:fc.map((v, h) => v + Z80 * sdh[h])};
    const d2 = yT.map((v, t) => t >= 2 ? v - 2 * yT[t - 1] + yT[t - 2] : null), d2L2 = d2.map(v => v == null ? null : 2 * v);
    const mase = M.mase(test, fc, yT, 1), maseS = M.mase(test, Array(H).fill(sy.lT), yT, 1), maseL = M.mase(test, L0.slice(T), yT, 1);
    return {N, H, T, y, yT, test, a0, b, L0, L2, al, l2T, lev2:best.l, sesF:best.f, fc, fd, maxd, b95, b80, d2, d2L2, mase, maseS, maseL, lyT:sy.lT};
  },
  steps:[
    {t:'Série', d:'tendência e ruído', cap:'Índice mensal sem sazonalidade, com uma deriva e um nível que vagueia. O método decompõe a série em duas linhas com curvaturas diferentes.',
     live:R => `T=${R.T},\\quad y_1=${tn(R.yT[0], 1)}\\to y_T=${tn(R.yT[R.T - 1], 1)}`},
    {t:'Linha θ = 0', d:'reta de MQO', cap:'Com θ = 0 a curvatura some: a linha é a reta de mínimos quadrados a + bt, que carrega só a tendência de longo prazo e é extrapolada sem mudanças.',
     live:R => `\\hat a=${tn(R.a0, 2)},\\;\\hat b=${tn(R.b, 3)}\\quad Y_0(T+12)=${tn(R.L0[R.N - 1], 1)}`},
    {t:'Linha θ = 2', d:'curvatura dobrada', cap:'Com θ = 2 as segundas diferenças dobram: Y₂ = 2y − (a + bt). A linha amplifica o curto prazo e não tem tendência.',
     live:R => `\\nabla^2Y_2(T)=2\\nabla^2y_T=2\\cdot(${tn(R.d2[R.T - 1], 2)})=${tn(R.d2L2[R.T - 1], 2)}\\quad Y_2(T)=${tn(R.L2[R.T - 1], 1)}`},
    {t:'SES na linha θ = 2', d:'α por SSE', cap:'A linha θ = 2 é suavizada por SES, com α escolhido por busca em grade. A previsão dessa linha é plana no último nível.',
     live:R => `\\hat\\alpha=${tn(R.al, 2)},\\quad\\tilde\\ell_T=${tn(R.l2T, 2)}`},
    {t:'Combinação ½ + ½', d:'média das duas linhas', cap:'A previsão Theta é a média simples das duas extrapolações. Como (Y₀ + Y₂)/2 = y, a combinação reconstrói a série no histórico.',
     live:R => `\\hat y_{T+1}=\\tfrac12(${tn(R.L0[R.T], 1)}+${tn(R.l2T, 1)})=${tn(R.fc[0], 2)}\\quad\\text{MASE}=${tn(R.mase, 2)}`},
    {t:'Equivalência', d:'SES com deriva b/2', cap:'Hyndman e Billah (2003): a mesma previsão sai de uma SES na série original com deriva igual à metade da inclinação. A tendência é extrapolada, mas pela metade.',
     live:R => `\\ell_T+\\tfrac{\\hat b}{2}\\big(h-1+\\tfrac{1}{\\hat\\alpha}\\big)\\big|_{h=1}=${tn(R.fd[0], 2)}\\;\\text{vs}\\;${tn(R.fc[0], 2)}\\quad\\max_h|\\Delta|=${tn(R.maxd, 4)}`}
  ],
  live:R => `\\text{MASE: Theta}=${tn(R.mase, 2)}\\;\\;\\text{SES}=${tn(R.maseS, 2)}\\;\\;\\text{reta}=${tn(R.maseL, 2)}\\quad\\text{deriva}=\\tfrac{\\hat b}{2}=${tn(R.b / 2, 3)}`,
  formula:[
    [[0, 'y_t'], '\\;\\to\\;', [1, 'Y_0(t)=a+bt'], '\\quad', [2, 'Y_2(t)=2y_t-(a+bt)'], '\\quad', [3, '\\tilde\\ell_t=\\tilde\\ell_{t-1}+\\alpha\\big(Y_2(t)-\\tilde\\ell_{t-1}\\big)']],
    [[4, '\\hat y_{T+h}=\\tfrac12\\big[a+b(T+h)+\\tilde\\ell_T\\big]'], '\\quad', [5, '=\\ell_T+\\tfrac{b}{2}\\big(h-1+\\tfrac{1}{\\alpha}\\big)']]
  ],
  diagram(K, R){
    const T = R.T, N = R.N, all = [...R.y, ...R.L2, ...R.L0], lo = Math.min(...all), hi = Math.max(...all);
    const g0 = {x:260, y:38, w:120, h:52, lo, hi}, g2 = {x:260, y:190, w:120, h:52, lo, hi};
    const pad = a => a.concat(Array(N - a.length).fill(null)), xo = 260 + (T - 1) / (N - 1) * 120;
    const lev = pad(R.lev2).map((v, t) => t >= T ? R.l2T : v);
    return `
      ${K.txt(52, 100, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:108, w:88, h:64, s:0, n:0})}
      ${K.spark({x:14, y:116, w:76, h:48, data:R.yT, s:0, n:0, fill:true})}
      ${K.edge([[96, 140], [116, 140]], {s:0, noarrow:true})}
      ${dot(116, 140, 0, 0)}
      ${K.edge([[116, 140], [116, 64], [136, 64]], {s:1})}
      ${K.box({x:136, y:44, w:96, h:40, t:'MQO', sub:'reta $a+bt$', s:1, n:1})}
      ${K.edge([[232, 64], [252, 64]], {s:1})}
      ${K.txt(316, 22, 'linha $θ$ = 0: curvatura zero', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:252, y:30, w:128, h:68, s:1, n:1, badge:false})}
      ${K.spark({...g0, data:pad(R.yT), s:1, n:0, hot:[]})}
      ${K.curve(K.sv(R.L0, g0), {s:1, n:1})}
      ${K.line(f1(xo), 34, f1(xo), 94, {s:1, c:'dsh'})}
      ${K.edge([[184, 84], [184, 196]], {s:2, lbl:'$a+bt$', lp:[190, 144], la:'start'})}
      ${K.edge([[116, 140], [116, 216], [136, 216]], {s:2})}
      ${K.box({x:136, y:196, w:96, h:40, t:'$θ$ = 2', sub:'$2y_t-(a+bt)$', s:2, n:2})}
      ${K.edge([[232, 216], [252, 216]], {s:2})}
      ${K.box({x:252, y:182, w:128, h:68, s:2, n:2, badge:false})}
      ${K.spark({...g2, data:pad(R.L2), s:2, n:2})}
      ${K.curve(K.sv(lev, g2), {s:3, n:3, c:'thin'})}
      ${K.line(f1(xo), 186, f1(xo), 246, {s:2, c:'dsh'})}
      ${K.txt(316, 266, 'linha $θ$ = 2: curvatura dobrada', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.edge([[380, 216], [408, 216]], {s:3})}
      ${K.box({x:408, y:196, w:84, h:40, t:'SES', sub:`$α$ = ${nf(R.al, 2)}`, s:3, n:3})}
      ${K.edge([[380, 64], [520, 64], [520, 126]], {s:4, lbl:'$a+b(T+h)$', lp:[450, 56]})}
      ${K.edge([[492, 216], [520, 216], [520, 154]], {s:4, lbl:'$ℓ_T$', lp:[514, 190], la:'end'})}
      ${K.op({x:520, y:140, r:14, t:'½Σ', fs:12, s:4, n:4})}
      ${K.edge([[534, 140], [552, 140]], {s:4})}
      ${K.txt(612, 80, 'previsão Theta', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:552, y:88, w:120, h:104, s:4, n:4})}
      ${fan({x:560, y:98, w:104, h:84, tail:R.yT.slice(T - 24), fc:R.fc, lo:R.b95.lo, hi:R.b95.hi, split:.55, s:4, n:4})}
      ${K.edge([[612, 192], [612, 212]], {s:5, dash:true, flow:false})}
      ${tbox({x:552, y:212, w:120, h:70, t:'≡ SES + deriva', sub:[`deriva $b/2$ = ${nf(R.b / 2, 3)}`, `máx |Δ| = ${nf(R.maxd, 4)}`], s:5, n:5})}`;
  },
  chart(R){
    const T = R.T, pad = a => a.concat(Array(R.N - a.length).fill(null));
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.66, ylabel:'índice de produção', layers:[
          {type:'line', data:R.yT, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.L0, s:1, n:1, w:1.5, label:'$θ$ = 0', hot:[1]},
          {type:'line', data:R.L2, s:2, n:2, w:1, label:'$θ$ = 2', hot:[2], c:'thin'},
          {type:'line', data:pad(R.sesF).map((v, t) => t >= T ? R.l2T : v), s:3, n:3, w:1.4, label:'SES($θ$ = 2)', hot:[3], c:'only'},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.6, label:'Theta', hot:[4]},
          {type:'line', data:R.fd, x0:T, s:5, n:5, w:1.6, dash:true, label:'SES + deriva', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.34, ylabel:'curvatura $∇^2$', layers:[
          {type:'bars', data:R.d2, s:0, n:0, wf:.6, signed:true},
          {type:'hline', y:0, s:1, n:1, text:'$∇^2Y_0$ = 0', hot:[1]},
          {type:'line', data:R.d2L2, s:2, n:2, w:1.2, hot:[2]}
        ]}
      ],
      readouts:[
        {label:'$\\hat b$', v:R.b, dec:3, s:1},
        {label:'$\\hat\\alpha$', v:R.al, dec:2, s:3},
        {label:'MASE Theta', v:R.mase, dec:2, s:4},
        {label:'MASE SES', v:R.maseS, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   Croston, SBA e TSB — demanda intermitente
   =================================================================== */
LAB.add({
  id:'croston', ord:60, tipo:'estat', fam:'es', apps:['estoque', 'demanda', 'escala'], topics:['intermittent'],
  name:'Croston, SBA e TSB — demanda intermitente',
  title:'Duas SES separadas, tamanho e intervalo, só atualizadas quando há demanda; a razão é a taxa por período',
  oque:'Croston (1972) separa a demanda intermitente em quanto se vende quando há venda ($z_t$) e de quanto em quanto tempo ($p_t$). A previsão por período é $z_t/p_t$; o SBA corrige o viés da razão e o TSB troca o intervalo pela probabilidade de venda.',
  quando:'Peças de reposição, itens de cauda longa e SKUs com mais da metade dos períodos sem venda (ADI acima de 1,32).',
  limite:'Dá uma taxa média, não a distribuição: estoque de segurança pede quantis da demanda no lead time. MAPE é indefinido com zeros e o MAE premia a previsão zero.',
  exec:'real',
  execNote:'Demanda semanal sintética: venda com probabilidade 0,28 e tamanho log-normal arredondado. Croston, SBA e TSB rodam com $\\alpha=0{,}15$ (e $\\beta=0{,}1$ na probabilidade do TSB), inicializados com as 26 primeiras semanas. A taxa verdadeira $\\mu$ do processo é calculada por Monte Carlo. As 24 últimas semanas são o teste.',
  summary:'O detector separa as semanas com venda: o tamanho e o intervalo têm SES próprias, congeladas nos zeros, e a razão dá a taxa por semana. O SBA tira o viés da razão; o TSB atualiza a probabilidade de venda toda semana.',
  run(){
    const r = M.rng(32), N = 104, H = 24, T = N - H, P = .28, y = [];
    const size = rr => Math.max(1, Math.round(Math.exp(1.35 + .5 * M.randn(rr))));
    for (let t = 0; t < N; t++) y.push(r() < P ? size(r) : 0);
    const r2 = M.rng(99); let acc = 0; for (let i = 0; i < 20000; i++) acc += size(r2); const mu = P * acc / 20000;
    const yT = y.slice(0, T), test = y.slice(T), nz = yT.filter(v => v > 0), adi = T / nz.length, cv2 = (M.sd(nz) / M.mean(nz)) ** 2;
    const a = .15, bt = .1, w0 = yT.slice(0, 26), nz0 = w0.filter(v => v > 0);
    let z = M.mean(nz0), p = 26 / nz0.length, q = 0, pi = nz0.length / 26, lS = M.mean(w0);
    const Z = [], Pp = [], Pi = [], fC = [], fS = [], fT = [], fSes = [];
    for (let t = 0; t < T; t++){
      fC.push(z / p); fS.push((1 - a / 2) * z / p); fT.push(pi * z); fSes.push(lS);
      q++;
      if (yT[t] > 0){ z += a * (yT[t] - z); p += a * (q - p); q = 0; }
      pi += bt * ((yT[t] > 0 ? 1 : 0) - pi); lS += a * (yT[t] - lS);
      Z.push(z); Pp.push(p); Pi.push(pi);
    }
    const cro = z / p, sba = (1 - a / 2) * cro, tsb = pi * z, ses = lS, tot = M.sum(test);
    const ext = (f, v) => f.concat(Array(H).fill(v)), err = v => 100 * (H * v - tot) / tot, rmse = v => Math.sqrt(M.mean(test.map(x => (x - v) ** 2)));
    return {N, H, T, y, yT, test, mu, adi, cv2, nnz:nz.length, zbar:M.mean(nz), a, bt, Z, Pp, Pi, z, p, pi, cro, sba, tsb, ses,
      lC:ext(fC, cro), lS:ext(fS, sba), lT:ext(fT, tsb), lSes:ext(fSes, ses), tot, errC:err(cro), errS:err(sba), errT:err(tsb), errSes:err(ses),
      rmseC:rmse(cro), rmseS:rmse(sba), rmseT:rmse(tsb), rmseSes:rmse(ses), cls:adi > 1.32 ? (cv2 < .49 ? 'intermitente' : 'irregular') : (cv2 < .49 ? 'suave' : 'errática')};
  },
  steps:[
    {t:'Demanda', d:'ADI e CV²', cap:'Peças de reposição por semana: em cerca de 7 de cada 10 semanas não há venda. O intervalo médio entre vendas (ADI) e a variabilidade dos tamanhos (CV²) classificam a série pelo esquema de Syntetos e Boylan.',
     live:R => `\\text{ADI}=\\tfrac{${R.T}}{${R.nnz}}=${tn(R.adi, 2)}\\;(>1{,}32),\\quad\\text{CV}^2=${tn(R.cv2, 2)}\\;(${R.cv2 < .49 ? '<' : '>'}0{,}49)\\;\\Rightarrow\\;\\text{${R.cls}}`},
    {t:'Tamanho', d:'SES só quando $y_t>0$', cap:'O detector deixa passar apenas as semanas com venda. O tamanho médio $z_t$ é uma SES sobre esses valores e fica congelado nas semanas sem venda.',
     live:R => `z_T=${tn(R.z, 2)}\\;\\;(\\alpha=${tn(R.a, 2)})\\quad\\bar z_{\\text{obs}}=${tn(R.zbar, 2)}`},
    {t:'Intervalo', d:'contador e SES', cap:'O contador $q_t$ mede há quantas semanas não há venda. Quando a venda chega, $q_t$ alimenta uma segunda SES, o intervalo $p_t$, e o contador zera.',
     live:R => `p_T=${tn(R.p, 2)}\\quad\\text{ADI}_{\\text{obs}}=${tn(R.adi, 2)}`},
    {t:'Razão de Croston', d:'$\\hat y=z_t/p_t$', cap:'A previsão por semana é o tamanho dividido pelo intervalo: uma taxa. Ela só muda depois de uma venda, ao contrário da SES aplicada direto, que salta a cada venda e decai nos zeros.',
     live:R => `\\hat y^{C}=\\tfrac{z_T}{p_T}=\\tfrac{${tn(R.z, 2)}}{${tn(R.p, 2)}}=${tn(R.cro, 3)}\\quad\\hat y^{\\text{SES}}=${tn(R.ses, 3)}`},
    {t:'Correção SBA', d:'$\\times(1-\\alpha/2)$', cap:'A razão de duas estimativas é enviesada para cima. Syntetos e Boylan corrigem com o fator (1 − α/2), o que aproxima a previsão da taxa verdadeira do processo.',
     live:R => `\\hat y^{SBA}=${tn(1 - R.a / 2, 3)}\\cdot${tn(R.cro, 3)}=${tn(R.sba, 3)}\\quad\\mu=${tn(R.mu, 3)}\\quad\\text{erro total}=${tn(R.errS, 1)}\\%`},
    {t:'TSB', d:'probabilidade $\\pi_t$', cap:'O TSB troca o intervalo pela probabilidade de venda $\\pi_t$, atualizada toda semana. Se o item parar de vender, $\\pi_t$ cai e a previsão acompanha: proteção contra obsolescência.',
     live:R => `\\hat y^{TSB}=\\pi_T\\,z_T=${tn(R.pi, 3)}\\cdot${tn(R.z, 2)}=${tn(R.tsb, 3)}\\quad\\text{erro no total}=${tn(R.errT, 1)}\\%`}
  ],
  live:R => `\\mu=${tn(R.mu, 3)}\\quad\\text{Croston}=${tn(R.cro, 3)}\\;\\;\\text{SBA}=${tn(R.sba, 3)}\\;\\;\\text{TSB}=${tn(R.tsb, 3)}`,
  formula:[
    [[0, 'y_t\\in\\{0,1,2,\\dots\\}'], '\\quad', [1, 'z_t=z_{t-1}+\\alpha(y_t-z_{t-1})'], '\\quad', [2, 'p_t=p_{t-1}+\\alpha(q_t-p_{t-1})'], '\\;\\;(\\text{se }y_t>0)'],
    [[3, '\\hat y^{C}=z_t/p_t'], '\\quad', [4, '\\hat y^{SBA}=\\big(1-\\tfrac{\\alpha}{2}\\big)\\,z_t/p_t'], '\\quad', [5, '\\hat y^{TSB}=\\pi_t z_t,\\;\\;\\pi_t=\\pi_{t-1}+\\beta(\\mathbb 1[y_t>0]-\\pi_{t-1})']]
  ],
  diagram(K, R){
    const T = R.T, win = R.yT.slice(T - 40), tail = 52, ymax = Math.max(R.cro, R.sba, R.tsb, R.mu) * 1.15;
    const bx = (i, v, s, n) => K.bars({x:600 + i * 22, y:84, w:16, h:140, data:[v], lo:0, hi:ymax, s, n, gap:0});
    const yMu = 84 + 140 - R.mu / ymax * 140;
    return `
      ${K.txt(56, 100, 'demanda $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:108, w:96, h:84, s:0, n:0})}
      ${K.bars({x:14, y:116, w:84, h:68, data:win, lo:0, s:0, n:0, gap:.3})}
      ${K.txt(56, 210, `ADI ${nf(R.adi, 2)} · CV² ${nf(R.cv2, 2)}`, {c:'tm', s:0})}
      ${K.txt(56, 224, R.cls, {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.edge([[104, 150], [122, 150]], {s:0})}
      ${K.box({x:122, y:134, w:44, h:32, t:'>0?', s:1, n:1, badge:false, hot:[1, 2, 5]})}
      ${K.edge([[166, 150], [188, 150]], {s:1})}
      ${K.box({x:188, y:130, w:100, h:40, t:'SES tamanho', sub:'$z_t$ se $y_t$ > 0', s:1, n:1})}
      ${K.edge([[288, 150], [304, 150]], {s:1})}
      ${K.txt(354, 118, '$z_t$ (tamanho)', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:304, y:124, w:100, h:52, s:1, n:1, badge:false})}
      ${K.spark({x:310, y:130, w:88, h:40, data:R.Z.slice(T - tail), s:1, n:1})}
      ${K.edge([[404, 150], [470, 150]], {s:3, noarrow:true})}
      ${dot(470, 150, 3, 3)}
      ${K.edge([[144, 166], [144, 244], [170, 244]], {s:2})}
      ${K.box({x:170, y:226, w:70, h:36, t:'contador', sub:'$q_t$', s:2, n:2})}
      ${K.edge([[240, 244], [256, 244]], {s:2})}
      ${K.box({x:256, y:224, w:100, h:40, t:'SES intervalo', sub:'$p_t$ se $y_t$ > 0', s:2, n:2, badge:false})}
      ${K.edge([[356, 244], [372, 244]], {s:2})}
      ${K.txt(410, 212, '$p_t$ (intervalo)', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:372, y:218, w:76, h:52, s:2, n:2, badge:false})}
      ${K.spark({x:378, y:224, w:64, h:40, data:R.Pp.slice(T - tail), s:2, n:2})}
      ${K.edge([[448, 244], [470, 244], [470, 209]], {s:3})}
      ${K.edge([[470, 150], [470, 185]], {s:3})}
      ${K.op({x:470, y:197, t:'÷', s:3, n:3})}
      ${K.edge([[482, 197], [512, 197]], {s:3, lbl:'$z/p$', lp:[497, 189]})}
      ${K.box({x:512, y:181, w:72, h:32, t:'×(1−$α$/2)', s:4, n:4})}
      ${K.edge([[584, 197], [592, 197]], {s:4})}
      ${K.txt(632, 56, '$ŷ$ por semana', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:592, y:64, w:80, h:212, s:4, n:4, badge:false})}
      ${bx(0, R.cro, 4, 3)}${bx(1, R.sba, 4, 4)}${bx(2, R.tsb, 5, 5)}
      ${K.line(598, f1(yMu), 666, f1(yMu), {s:4, c:'dsh'})}
      ${K.txt(608, 240, 'C', {c:'tm', s:4})}${K.txt(630, 240, 'SBA', {c:'tm', s:4})}${K.txt(652, 240, 'TSB', {c:'tm', s:5})}
      ${K.txt(632, 262, `μ = ${nf(R.mu, 2)}`, {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[144, 134], [144, 56], [188, 56]], {s:5})}
      ${K.box({x:188, y:36, w:100, h:40, t:'SES probab.', sub:'$π_t$ toda semana', s:5, n:5})}
      ${K.edge([[288, 56], [304, 56]], {s:5})}
      ${K.txt(354, 24, '$π_t$ (probabilidade)', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:304, y:30, w:100, h:52, s:5, n:5, badge:false})}
      ${K.spark({x:310, y:36, w:88, h:40, data:R.Pi.slice(T - tail), s:5, n:5})}
      ${K.edge([[404, 56], [470, 56], [470, 91]], {s:5})}
      ${K.edge([[470, 150], [470, 115]], {s:5})}
      ${K.op({x:470, y:103, t:'×', s:5, n:5})}
      ${K.edge([[482, 103], [512, 103]], {s:5})}
      ${K.box({x:512, y:85, w:72, h:36, t:'TSB', sub:'$π_t z_t$', s:5, n:5, badge:false})}
      ${K.edge([[584, 103], [592, 103]], {s:5})}`;
  },
  chart(R){
    const T = R.T, tr = R.yT.map((v, t) => [t, v]), te = R.test.map((v, i) => [T + i, v]);
    const rAll = [...R.lC, ...R.lS, ...R.lT, R.mu], rLo = Math.min(...rAll), rHi = Math.max(...rAll);
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'semana',
      origin:{x:T - .5, label:'origem T', s:3},
      panels:[
        {h:.34, ylabel:'unidades por semana', layers:[
          {type:'stems', pts:tr, s:0, n:0, col:'#5f6b77', label:'demanda'},
          {type:'stems', pts:te, s:3, n:0, col:'#aab4bd'}
        ]},
        {h:.38, ylabel:'taxa prevista · $μ$ tracejada', y:[rLo - (rHi - rLo) * .25, rHi + (rHi - rLo) * .7], layers:[
          {type:'line', data:R.lSes, s:3, n:0, w:1.1, dash:true, col:'#5f6b77', label:'SES'},
          {type:'line', data:R.lC, s:3, n:3, w:1.6, step:true, label:'Croston', hot:[3]},
          {type:'line', data:R.lS, s:4, n:4, w:1.8, step:true, label:'SBA', hot:[4]},
          {type:'hline', y:R.mu, s:4, n:0},
          {type:'line', data:R.lT, s:5, n:5, w:1.8, step:true, label:'TSB', hot:[5]}
        ]},
        {h:.28, ylabel:'$z_t$ · $p_t$', layers:[
          {type:'line', data:R.Z, s:1, n:1, w:1.6, step:true, label:'$z_t$', hot:[1]},
          {type:'line', data:R.Pp, s:2, n:2, w:1.6, step:true, label:'$p_t$', hot:[2]}
        ]}
      ],
      readouts:[
        {label:'ADI', v:R.adi, dec:2, s:0},
        {label:'CV²', v:R.cv2, dec:2, s:0},
        {label:'SBA', v:R.sba, dec:2, s:4},
        {label:'erro total SBA', v:R.errS, dec:1, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   TBATS — Box-Cox, harmônicos trigonométricos (24 h e 168 h) e erro AR(1)
   =================================================================== */
LAB.add({
  id:'tbats', ord:70, tipo:'estat', fam:'es', apps:['energia', 'operacoes', 'demanda'], topics:['tbats'],
  name:'TBATS — múltiplas sazonalidades trigonométricas',
  title:'Box-Cox, nível, harmônicos que giram para 24 h e 168 h e erro AR(1), todos atualizados pelo mesmo erro',
  oque:'TBATS (De Livera, Hyndman e Snyder, 2011): Trigonometric seasonality, Box-Cox, ARMA errors, Trend e Seasonal. Cada sazonalidade é uma soma de poucos harmônicos que giram e são corrigidos pelo erro, o que aceita vários períodos, inclusive não inteiros.',
  quando:'Dados horários ou diários com mais de um ciclo (dia e semana, semana e ano), períodos longos como 168 ou 365,25 e variância que cresce com o nível.',
  limite:'Ajuste lento em séries longas, intervalos às vezes largos demais e nenhum tratamento de feriados: efeitos de calendário pedem regressores.',
  exec:'real',
  execNote:'Carga horária sintética (32 dias) com ciclo diário, vale semanal centrado no sábado e ruído AR(1). Versão enxuta do TBATS calculada aqui: $\\omega$ da Box-Cox, $\\alpha$, $\\phi_1$ e $\\gamma_1=\\gamma_2$ saem de uma grade de 250 configurações pela verossimilhança com jacobiano; $k_1=3$ e $k_2=4$ harmônicos fixos, sem tendência. Estados iniciais por regressão de Fourier nas duas primeiras semanas. Leque por 300 trajetórias simuladas; as 48 últimas horas são o teste.',
  summary:'A carga entra na escala Box-Cox; o erro $d_t$ corrige o nível e sete osciladores (três diários, quatro semanais), e o resto autocorrelacionado vira um AR(1). Na previsão, os osciladores seguem girando e a soma volta à escala original.',
  run(){
    const N = 768, H = 48, T = N - H, r = M.rng(41), y = [];
    let u = 0;
    for (let t = 0; t < N; t++){
      const h = t % 24, ph = 2 * Math.PI * (t - 132) / 168, wk = 1 - .09 * (1 + Math.cos(ph)) - .025 * (1 + Math.cos(2 * ph));
      const b = 96 + 16 * Math.exp(-(((h - 9) / 2.6) ** 2)) + 24 * Math.exp(-(((h - 19) / 2.3) ** 2)) - 12 * Math.exp(-(((h - 3) / 3.2) ** 2));
      u = .7 * u + M.randn(r); y.push(b * wk * (1 + .02 * u) + .01 * t);
    }
    const yT = y.slice(0, T), test = y.slice(T), logS = M.sum(yT.map(Math.log));
    const HR = [[24, 1], [24, 2], [24, 3], [168, 1], [168, 2], [168, 3], [168, 4]], nh = HR.length;
    const lam = HR.map(([m, j]) => 2 * Math.PI * j / m), C = lam.map(Math.cos), Sn = lam.map(Math.sin);
    const bc = (v, w) => w === 0 ? Math.log(v) : (v ** w - 1) / w, ibc = (z, w) => w === 0 ? Math.exp(z) : Math.max(1e-6, w * z + 1) ** (1 / w);
    const init = z => {
      const X = [], Y = []; for (let t = 0; t < 336; t++){ X.push([1, ...lam.flatMap(l => [Math.cos(l * t), Math.sin(l * t)])]); Y.push(z[t]); }
      const c = M.ols(X, Y); return {l0:c[0], s:lam.map((_, j) => c[1 + 2 * j]), ss:lam.map((_, j) => c[2 + 2 * j])};
    };
    const runT = (z, I, al, ph, g, keep) => {
      let l = I.l0, dp = 0, sse = 0; const s = I.s.slice(), ss = I.ss.slice(), out = keep ? {L:[], D:[], d24:[], d168:[], f:[]} : null;
      for (let t = 0; t < z.length; t++){
        let s24 = 0, s168 = 0; for (let j = 0; j < nh; j++){ if (j < 3) s24 += s[j]; else s168 += s[j]; }
        const zh = l + s24 + s168 + ph * dp, e = z[t] - zh, d = ph * dp + e; sse += e * e;
        if (keep){ out.f.push(zh); out.d24.push(s24); out.d168.push(s168); }
        l += al * d;
        for (let j = 0; j < nh; j++){ const a = s[j], b = ss[j]; s[j] = a * C[j] + b * Sn[j] + g * d; ss[j] = -a * Sn[j] + b * C[j] + g * d; }
        dp = d; if (keep){ out.L.push(l); out.D.push(d); }
      }
      return {sse, l, dp, s, ss, out};
    };
    const Ws = [0, .25, .5, .75, 1], As = [.01, .03, .08, .15, .3], Ps = [0, .3, .5, .7, .85], Gs = [.0005, .002];
    let best = null; const prof = [];
    for (const w of Ws){
      const z = yT.map(v => bc(v, w)), I = init(z); let bw = Infinity;
      for (const al of As) for (const ph of Ps) for (const g of Gs){
        const f = runT(z, I, al, ph, g, false), Ls = T * Math.log(f.sse / T) - 2 * (w - 1) * logS;
        if (Ls < bw) bw = Ls; if (!best || Ls < best.Ls) best = {Ls, w, al, ph, g, z, I};
      }
      prof.push(bw);
    }
    const {w, al, ph, g, z, I} = best, F = runT(z, I, al, ph, g, true), sig = Math.sqrt(F.sse / T);
    const amp = F.s.map((v, j) => Math.hypot(v, F.ss[j])), ang = F.s.map((v, j) => Math.atan2(F.ss[j], v));
    const step = (st, d) => { for (let j = 0; j < nh; j++){ const a = st.s[j], b = st.ss[j]; st.s[j] = a * C[j] + b * Sn[j] + g * d; st.ss[j] = -a * Sn[j] + b * C[j] + g * d; } };
    const fz = [], f24 = [], f168 = []; { const st = {s:F.s.slice(), ss:F.ss.slice()}; let dp = F.dp;
      for (let h = 0; h < H; h++){ let a = 0, b = 0; for (let j = 0; j < nh; j++){ if (j < 3) a += st.s[j]; else b += st.s[j]; } dp = ph * dp; fz.push(F.l + a + b + dp); f24.push(a); f168.push(b); step(st, 0); } }
    const fc = fz.map(v => ibc(v, w)), rs = M.rng(5), P = [];
    for (let p = 0; p < 300; p++){
      const st = {s:F.s.slice(), ss:F.ss.slice()}; let l = F.l, dp = F.dp; const out = [];
      for (let h = 0; h < H; h++){
        let a = 0; for (let j = 0; j < nh; j++) a += st.s[j];
        const d = ph * dp + sig * M.randn(rs); out.push(ibc(l + a + d, w)); l += al * d; step(st, d); dp = d;
      }
      P.push(out);
    }
    const Q = qcols(P), sn = y.slice(T - 168, T - 168 + H), mae = M.mae(test, fc), maeN = M.mae(test, sn);
    const W0 = T - 336, fit = F.out.f.map(v => ibc(v, w));
    return {N, H, T, W0, y, yT, test, w, al, ph, g, sig, prof, Ws, fc, Q, sn, mae, maeN, fit, amp, ang,
      L:F.out.L, d24:F.out.d24.concat(f24), d168:F.out.d168.concat(f168), D:F.out.D, zT:z[T - 1], zhT:F.out.f[T - 1], lT:F.l, lP:F.out.L[T - 2]};
  },
  steps:[
    {t:'Série e Box-Cox', d:'escolhe $\\omega$', cap:'Carga horária com ciclo diário (24 h) e semanal (168 h): no fim de semana o perfil inteiro desce, e a amplitude diária encolhe junto. A Box-Cox estabiliza a variância; ω é escolhido pelo perfil da verossimilhança, que inclui o jacobiano da transformação.',
     live:R => `\\hat\\omega=${tn(R.w, 2)}\\quad L^*(\\omega):\\;${R.prof.map(v => tn(v, 0)).join(',\\;')}\\;\\;(\\omega=0,\\dots,1)`},
    {t:'Erro', d:'previsão a priori', cap:'A soma dos estados de ontem (nível, harmônicos e o termo AR) é a previsão $\\hat z_t$. O erro $d_t=z_t-\\ell_{t-1}-\\sum s_{t-1}$ é o único sinal que atualiza todos os estados.',
     live:R => `z_T=${tn(R.zT, 3)},\\;\\hat z_T=${tn(R.zhT, 3)}\\;\\Rightarrow\\;d_T=${tn(R.D[R.T - 1], 3)}\\quad\\hat\\sigma=${tn(R.sig, 3)}`},
    {t:'Nível', d:'$\\ell_t=\\ell_{t-1}+\\alpha d_t$', cap:'O nível absorve uma fração α do erro e acompanha a deriva lenta da carga, já sem o ciclo diário e semanal.',
     live:R => `\\ell_T=${tn(R.lP, 3)}+${tn(R.al, 2)}\\cdot(${tn(R.D[R.T - 1], 3)})=${tn(R.lT, 3)}`},
    {t:'Harmônicos de 24 h', d:'$k_1=3$ osciladores', cap:'Cada harmônico j é um oscilador: o par $(s,s^*)$ gira $\\lambda_j=2\\pi j/24$ por hora e recebe a correção $\\gamma d_t$. Três pares bastam para o perfil diário; o raio de cada rotor é a amplitude estimada.',
     live:R => `\\lambda_j=\\tfrac{2\\pi j}{24}:\\;|s_1|=${tn(R.amp[0], 3)},\\;|s_2|=${tn(R.amp[1], 3)},\\;|s_3|=${tn(R.amp[2], 3)}`},
    {t:'168 h e AR(1)', d:'$k_2=4$ e erro ARMA', cap:'Quatro harmônicos de 168 h desenham o padrão semanal, inclusive o fim de semana. O que sobra ainda é autocorrelacionado e vira um erro AR(1): $\\phi_1 d_{t-1}$ entra na previsão.',
     live:R => `|s^{(168)}_{1}|=${tn(R.amp[3], 3)},\\;|s^{(168)}_{2}|=${tn(R.amp[4], 3)}\\quad\\hat\\phi_1=${tn(R.ph, 2)},\\;\\hat\\gamma=${tn(R.g, 4)}`},
    {t:'Previsão 48 h', d:'gira, soma e destransforma', cap:'Os osciladores seguem girando sem correções, o termo AR decai e a soma volta à escala original pela Box-Cox inversa. O leque vem de 300 trajetórias simuladas.',
     live:R => `\\text{MAE}_{\\text{TBATS}}=${tn(R.mae, 2)}\\;\\text{vs}\\;\\text{MAE}_{\\text{sazonal 168}}=${tn(R.maeN, 2)}\\quad 2(k_1+k_2)=14\\;\\text{estados sazonais}`}
  ],
  live:R => `\\hat\\omega=${tn(R.w, 2)},\\;\\hat\\alpha=${tn(R.al, 2)},\\;\\hat\\phi_1=${tn(R.ph, 2)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs ingênuo semanal}\\;${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'z_t=\\tfrac{y_t^{\\omega}-1}{\\omega}'], '\\quad', [1, 'z_t=\\ell_{t-1}+\\textstyle\\sum_i s^{(i)}_{t-1}+d_t'], '\\quad', [2, '\\ell_t=\\ell_{t-1}+\\alpha d_t'], '\\quad', [4, 'd_t=\\phi_1 d_{t-1}+\\varepsilon_t']],
    [[[3, 4], '\\begin{pmatrix}s_{j,t}\\\\ s^*_{j,t}\\end{pmatrix}=\\begin{pmatrix}\\cos\\lambda_j&\\sin\\lambda_j\\\\-\\sin\\lambda_j&\\cos\\lambda_j\\end{pmatrix}\\begin{pmatrix}s_{j,t-1}\\\\ s^*_{j,t-1}\\end{pmatrix}+\\begin{pmatrix}\\gamma_1\\\\ \\gamma_2\\end{pmatrix}d_t'], '\\quad', [5, '\\hat y_{T+h}=\\text{BoxCox}^{-1}(\\hat z_{T+h})']]
  ],
  diagram(K, R){
    const T = R.T, m24 = Math.max(...R.amp.slice(0, 3)), m168 = Math.max(...R.amp.slice(3));
    const rot = (x, y, j, s, n, mx, lab) => {
      const rr = 14, L = 3 + (rr - 5) * R.amp[j] / mx, ex = x + L * Math.cos(R.ang[j]), ey = y - L * Math.sin(R.ang[j]);
      return K.circle(x, y, rr, {s, n}) + K.line(x, y, f1(ex), f1(ey), {s, n, style:'stroke:var(--bc);stroke-width:1.8'}) + K.circle(f1(ex), f1(ey), 2.6, {s, n, c:'solid'}) + K.txt(x, y + 26, lab, {c:'tm', s});
    };
    const pv = R.prof, pmin = Math.min(...pv), pb = {x:112, y:130, w:56, h:28}, ix = pv.indexOf(pmin);
    const px = pb.x + ix / (pv.length - 1) * pb.w, py = pb.y + pb.h - (pmin - pmin) / ((Math.max(...pv) - pmin) || 1) * pb.h;
    return `
      ${K.txt(50, 36, 'carga $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:44, w:84, h:56, s:0, n:0})}
      ${K.spark({x:14, y:52, w:72, h:40, data:R.yT.slice(T - 336), s:0, n:0})}
      ${K.edge([[92, 72], [108, 72]], {s:0})}
      ${tbox({x:108, y:54, w:64, h:36, t:'Box-Cox', sub:`$ω$ = ${nf(R.w, 2)}`, s:0, n:0, badge:false})}
      ${K.edge([[140, 112], [140, 90]], {s:0, dash:true, flow:false})}
      ${K.box({x:104, y:112, w:72, h:58, s:0, n:0, badge:false})}
      ${K.txt(140, 125, '$L^*(ω)$', {c:'tm', s:0})}
      ${K.curve(K.sv(pv, pb), {s:0, n:0})}
      ${K.circle(f1(px), f1(py), 3.2, {s:0, n:0, c:'solid'})}
      ${K.txt(pb.x, 167, '0', {c:'tm', a:'start', s:0})}${K.txt(pb.x + pb.w, 167, '1', {c:'tm', a:'end', s:0})}
      ${K.edge([[172, 72], [194, 72]], {s:0, lbl:'$z_t$', lp:[183, 64]})}
      ${K.op({x:206, y:72, t:'Σ', s:1, n:1})}
      ${K.txt(196, 54, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[218, 72], [234, 72]], {s:1})}
      ${K.op({x:248, y:72, r:14, t:'$d_t$', s:1, n:1, c:'dark', fs:13})}
      ${K.op({x:566, y:30, t:'Σ', s:1, n:1})}
      ${K.edge([[554, 30], [206, 30], [206, 60]], {s:1, lbl:'$ẑ_t$ (a priori)', lp:[380, 22]})}
      ${K.edge([[262, 72], [306, 72]], {s:2})}
      ${tbox({x:306, y:52, w:96, h:40, t:'nível $ℓ_t$', sub:`$α$ = ${nf(R.al, 2)}`, s:2, n:2})}
      ${K.edge([[402, 72], [566, 72], [566, 42]], {s:2})}
      ${dot(290, 72, 3, 3)}
      ${K.edge([[290, 72], [290, 140], [306, 140]], {s:3})}
      ${K.plate({x:306, y:104, w:196, h:72, label:'diária · m = 24 · k = 3', s:3, c:'tint', n:3})}
      ${rot(352, 144, 0, 3, 3, m24, '$j$ = 1')}${rot(404, 144, 1, 3, 3, m24, '2')}${rot(456, 144, 2, 3, 3, m24, '3')}
      ${K.edge([[502, 140], [566, 140], [566, 72]], {s:3, noarrow:true})}${dot(566, 72, 3, 3)}
      ${dot(290, 140, 4, 4)}
      ${K.edge([[290, 140], [290, 221], [306, 221]], {s:4})}
      ${K.plate({x:306, y:184, w:250, h:74, label:'semanal · m = 168 · k = 4', s:4, c:'tint', n:4})}
      ${rot(352, 224, 3, 4, 4, m168, '$j$ = 1')}${rot(404, 224, 4, 4, 4, m168, '2')}${rot(456, 224, 5, 4, 4, m168, '3')}${rot(508, 224, 6, 4, 4, m168, '4')}
      ${K.edge([[556, 221], [566, 221], [566, 140]], {s:4, noarrow:true})}${dot(566, 140, 4, 4)}
      ${dot(290, 221, 4, 4)}
      ${K.edge([[290, 221], [290, 279], [306, 279]], {s:4})}
      ${K.box({x:306, y:266, w:120, h:26, t:`AR(1) · $φ_1$ = ${nf(R.ph, 2)}`, s:4, n:4, badge:false})}
      ${K.edge([[426, 279], [566, 279], [566, 221]], {s:4, noarrow:true})}${dot(566, 221, 4, 4)}
      ${K.edge([[578, 30], [632, 30], [632, 48]], {s:5})}
      ${K.box({x:592, y:48, w:80, h:112, s:5, n:5})}
      ${fan({x:598, y:58, w:68, h:92, tail:R.yT.slice(T - 72), fc:R.fc, lo:R.Q.lo95, hi:R.Q.hi95, split:.5, s:5, n:5})}
      ${K.txt(632, 174, 'previsão 48 h', {c:'t2', s:5, n:5, hot:[5]})}
      ${tbox({x:592, y:188, w:80, h:64, t:'14 estados', sub:['sazonais', '(HW: 168)'], s:5, n:5, badge:false})}`;
  },
  chart(R){
    const T = R.T, W0 = R.W0, win = a => a.slice(W0).map((v, i) => [W0 + i, v]);
    const lw = R.L.slice(W0), lLo = Math.min(...lw), lHi = Math.max(...lw);
    const sw = [...R.d168.slice(W0), ...R.d24.slice(W0)], sLo = Math.min(...sw), sHi = Math.max(...sw);
    return {
      W:520, H:300, x:[W0, R.N - 1], xlabel:'hora',
      xticks:[[W0, '−14 d'], [W0 + 168, '−7 d'], [T, 'origem'], [R.N - 1, '+48 h']],
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.5, ylabel:'carga (MW)', layers:[
          {type:'line', pts:win(R.yT), s:0, n:0, c:'obs', w:1.2, label:'observado'},
          {type:'line', pts:win(R.fit), s:1, n:1, w:1, label:'$ŷ_t$ 1 passo', hot:[1], c:'only'},
          {type:'line', data:R.sn, x0:T, s:5, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'band', lo:R.Q.lo95, hi:R.Q.hi95, x0:T, s:5, n:5, op:.16, label:'95%'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:1.6, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.2, label:'TBATS', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.22, ylabel:'nível $ℓ_t$', ticks:2, fmtY:v => nf(v, 2), y:[lLo - (lHi - lLo) * .08, lHi + (lHi - lLo) * .55], layers:[
          {type:'line', pts:win(R.L), s:2, n:2, w:1.5, hot:[2]}
        ]},
        {h:.28, ylabel:'sazonais 24 h · 168 h', y:[sLo - (sHi - sLo) * .06, sHi + (sHi - sLo) * .5], layers:[
          {type:'line', pts:win(R.d168), s:4, n:4, w:1.7, hot:[4]},
          {type:'line', pts:win(R.d24), s:3, n:3, w:1.1, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\omega$', v:R.w, dec:2, s:0},
        {label:'$\\hat\\phi_1$', v:R.ph, dec:2, s:4},
        {label:'MAE TBATS', v:R.mae, dec:2, s:5},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:5, n:0}
      ]
    };
  }
});

})();
