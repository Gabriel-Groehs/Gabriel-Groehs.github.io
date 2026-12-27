/* Laboratório · Fundamentos, treino e avaliação
   STL, funções de ativação, treinamento de rede, métricas, backtesting e seleção de janela.
   Tudo é calculado aqui, em JS, sobre dados sintéticos reprodutíveis (sementes fixas). */
(function(){
'use strict';
const {K, M, tn} = LAB, nf = LAB.nf, f1 = LAB.f1;
const sq = v => v * v, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GREY = '#7a8794', INK = '#14202b';
const vari = a => { const m = M.mean(a); return M.mean(a.map(v => sq(v - m))); };
const acf = (x, L) => { const m = M.mean(x), d = M.sum(x.map(v => sq(v - m))); return M.range(L, 1).map(k => { let s = 0; for (let t = k; t < x.length; t++) s += (x[t] - m) * (x[t - k] - m); return s / d; }); };
/* caixa com um desenho dentro e a legenda na base */
const quadro = (x, y, w, h, t, s, n, extra = {}) => K.box(Object.assign({x, y, w, h, s, n}, extra)) + K.txt(x + w / 2, y + h - 8, t, {c:'t1', s, n, hot:[n]});

/* =====================================================================
   STL — decomposição sazonal-tendência por loess
   ===================================================================== */
/* loess de grau 1 com pesos tricúbicos; pontos em x = 0..n-1, avaliado em at[] */
function loess(y, q, at){
  const n = y.length, h0 = Math.min(q, n);
  return at.map(x0 => {
    let a = clamp(Math.round(x0 - h0 / 2), 0, n - h0), b = a + h0 - 1;
    while (a > 0 && x0 - (a - 1) < b - x0){ a--; b--; }
    while (b < n - 1 && (b + 1) - x0 < x0 - a){ a++; b++; }
    let h = Math.max(x0 - a, b - x0); if (q > n) h += (q - n) / 2; h *= 1.0001;
    let s0 = 0, s1 = 0, s2 = 0, t0 = 0, t1 = 0;
    for (let i = a; i <= b; i++){ const d = i - x0, u = Math.abs(d) / h, w = u < 1 ? Math.pow(1 - u * u * u, 3) : 0; s0 += w; s1 += w * d; s2 += w * d * d; t0 += w * y[i]; t1 += w * d * y[i]; }
    const D = s0 * s2 - s1 * s1; return Math.abs(D) < 1e-9 ? t0 / s0 : (s2 * t0 - s1 * t1) / D;
  });
}
const mma = (x, k) => { const o = []; let s = 0; x.forEach((v, i) => { s += v; if (i >= k) s -= x[i - k]; if (i >= k - 1) o.push(s / k); }); return o; };
function stl(y, m, ns, nt, nl, iters){
  const n = y.length, idx = M.range(n); let Tt = Array(n).fill(0), S = Array(n).fill(0);
  for (let it = 0; it < iters; it++){
    const C = Array(n + 2 * m).fill(0);
    for (let k = 0; k < m; k++){
      const sub = []; for (let t = k; t < n; t += m) sub.push(y[t] - Tt[t]);
      loess(sub, ns, M.range(sub.length + 2, -1)).forEach((v, j) => { C[k + j * m] = v; });
    }
    const Lw = loess(mma(mma(mma(C, m), m), 3), nl, idx);
    S = idx.map(t => C[t + m] - Lw[t]);
    Tt = loess(y.map((v, t) => v - S[t]), nt, idx);
  }
  return {T:Tt, S, R:y.map((v, t) => v - Tt[t] - S[t])};
}
LAB.add({
  id:'stl', ord:10, tipo:'base', fam:'anat', apps:['demanda', 'macro', 'energia'], topics:['decomposition', 'seasonality', 'white_noise'],
  name:'STL — a série aberta em tendência, sazonalidade e resíduo',
  title:'Decomposição sazonal-tendência por loess (Cleveland et al., 1990): duas suavizações se alternam até separar os componentes',
  oque:'Decomposição aditiva $y_t=T_t+S_t+R_t$. O algoritmo alterna duas regressões locais (*loess*): uma suaviza cada mês ao longo dos anos e gera $S_t$; a outra suaviza a série sem sazonalidade e gera $T_t$.',
  quando:'Antes de qualquer modelo: para enxergar a estrutura, medir a força de cada componente, detectar valores atípicos no resíduo e decidir entre modelos com ou sem sazonalidade.',
  limite:'É descritiva: não prevê sozinha. Supõe soma de componentes (série multiplicativa pede log antes) e a tendência nas pontas usa vizinhos de um lado só, por isso é menos confiável.',
  exec:'real',
  execNote:'Série mensal sintética de 12 anos com tendência que muda de ritmo e sazonalidade que cresce. O STL roda aqui com loess de grau 1, janela sazonal 11, janela de tendência 23 e quatro voltas do laço interno, sem pesos robustos.',
  summary:'O laço entre as duas suavizações separou a série em três parcelas que somam exatamente o observado. As forças $F_T$ e $F_S$ perto de 1 pedem um modelo com tendência e sazonalidade.',
  run(){
    const n = 144, m = 12, e = M.noise(n, 41, 2.3), perfil = [-6, -8, -2, 1, 3, 2, -1, -3, 0, 3, 6, 5];
    const y = M.range(n).map(t => 100 + .42 * t + 9 * Math.sin(2 * Math.PI * t / 150) + perfil[t % m] * (.8 + .005 * t) + e[t]);
    const {T, S, R} = stl(y, m, 11, 23, 13, 4);
    const soma = (a, b) => a.map((v, i) => v + b[i]);
    const FT = Math.max(0, 1 - vari(R) / vari(soma(T, R))), FS = Math.max(0, 1 - vari(R) / vari(soma(S, R)));
    const sm = Math.max(...S.map(Math.abs)), calor = M.range(m).map(k => M.range(12).map(a => (S[a * m + k] + sm) / (2 * sm)));
    const pesos = M.range(41).map(i => Math.pow(1 - Math.pow(Math.abs(i / 20 - 1), 3), 3));
    const erro = Math.max(...y.map((v, t) => Math.abs(v - T[t] - S[t] - R[t])));
    return {n, m, y, T, S, R, FT, FS, calor, pesos, sdR:M.sd(R), ac:acf(R, 12), lim:1.96 / Math.sqrt(n), erro, amp:Math.max(...S.slice(-12)) - Math.min(...S.slice(-12))};
  },
  steps:[
    {t:'Série observada', d:'$y_t$ mistura tudo', cap:'Doze anos de dados mensais. A subida, o desenho que se repete a cada ano e o ruído chegam somados no mesmo número.',
     live:R => `y_{144}=${tn(R.y[143], 1)}=T+S+R\\quad\\text{(as três parcelas ainda são desconhecidas)}`},
    {t:'Sazonalidade', d:'loess por mês', cap:'Retirada a tendência atual, a série é dobrada em 12 subséries: todos os janeiros, todos os fevereiros… Cada uma é suavizada ao longo dos anos, e o padrão pode evoluir devagar.',
     live:R => `S_{133},\\dots,S_{144}:\\;\\text{amplitude no último ano}=${tn(R.amp, 1)},\\quad S_{144}=${tn(R.S[143], 1)}`},
    {t:'Tendência', d:'loess em $y_t-S_t$', cap:'Sem a sazonalidade, uma regressão local com pesos tricúbicos percorre o tempo e desenha a tendência. Ela volta ao início do laço e refina a sazonalidade.',
     live:R => `T_1=${tn(R.T[0], 1)}\\;\\to\\;T_{72}=${tn(R.T[71], 1)}\\;\\to\\;T_{144}=${tn(R.T[143], 1)}`},
    {t:'Resíduo', d:'$R_t=y_t-T_t-S_t$', cap:'O que sobra depois de retirar os dois componentes. Sem estrutura aparente, a decomposição capturou o que havia para capturar; um pico isolado aqui seria candidato a valor atípico.',
     live:R => `R_{144}=${tn(R.y[143], 1)}-${tn(R.T[143], 1)}-(${tn(R.S[143], 1)})=${tn(R.R[143], 1)},\\quad\\hat\\sigma_R=${tn(R.sdR, 2)}`},
    {t:'Força dos componentes', d:'$F_T$ e $F_S$ de 0 a 1', cap:'A força compara a variância do resíduo com a do componente somado ao resíduo. Perto de 1, o componente domina; perto de 0, pode sair do modelo.',
     live:R => `F_T=1-\\frac{\\operatorname{Var}(R)}{\\operatorname{Var}(T+R)}=${tn(R.FT, 2)},\\quad F_S=1-\\frac{\\operatorname{Var}(R)}{\\operatorname{Var}(S+R)}=${tn(R.FS, 2)}`}
  ],
  live:R => `y_t=T_t+S_t+R_t\\quad F_T=${tn(R.FT, 2)}\\quad F_S=${tn(R.FS, 2)}\\quad\\hat\\sigma_R=${tn(R.sdR, 2)}`,
  formula:[
    [[0, 'y_t'], '=', [2, 'T_t'], '+', [1, 'S_t'], '+', [3, 'R_t'], '\\qquad', [1, 'S_t=\\text{loess}_{\\text{mês}}(y_t-T_t)'], '\\qquad', [2, 'T_t=\\text{loess}(y_t-S_t)']],
    [[3, 'R_t=y_t-T_t-S_t'], '\\qquad', [4, 'F_S=\\max\\Big(0,\\,1-\\dfrac{\\operatorname{Var}(R_t)}{\\operatorname{Var}(S_t+R_t)}\\Big)']]
  ],
  diagram(K, R){
    return `
      ${quadro(196, 112, 128, 76, 'série $y_t$', 0, 0)}
      ${K.spark({x:206, y:120, w:108, h:42, data:R.y, s:0, n:0})}
      ${K.edge([[196, 150], [92, 150]], {s:1, hot:[1], n:1})}
      ${K.op({x:80, y:150, t:'−', s:1, n:1})}
      ${K.edge([[80, 138], [80, 56], [106, 56]], {s:1, lbl:'$y-T$', lp:[58, 100]})}
      ${quadro(106, 12, 128, 86, '12 subséries', 1, 1)}
      ${K.grid({x:122, y:18, vals:R.calor, cw:8, ch:4.6, gap:.8, s:1, n:1})}
      ${K.edge([[234, 56], [268, 56]], {s:1})}
      ${quadro(268, 12, 132, 86, 'sazonal $S_t$', 1, 1, {badge:false})}
      ${K.spark({x:278, y:22, w:112, h:48, data:R.S.slice(-72), s:1, n:1})}
      ${K.edge([[400, 56], [432, 56], [432, 138]], {s:2, n:2, lbl:'$S_t$', lp:[446, 100]})}
      ${K.edge([[324, 150], [420, 150]], {s:2, n:2})}
      ${K.op({x:432, y:150, t:'−', s:2, n:2})}
      ${K.edge([[432, 162], [432, 238], [400, 238]], {s:2, lbl:'$y-S$', lp:[410, 206]})}
      ${quadro(268, 200, 132, 78, 'loess tricúbico', 2, 2)}
      ${K.curve(K.sv(R.pesos, {x:284, y:210, w:100, h:40, lo:0, hi:1}), {s:2, n:2})}
      ${K.line(282, 251, 386, 251, {s:2})}
      ${K.edge([[268, 238], [234, 238]], {s:2})}
      ${quadro(106, 200, 128, 78, 'tendência $T_t$', 2, 2, {badge:false})}
      ${K.spark({x:116, y:208, w:108, h:44, data:R.T, s:2, n:2})}
      ${K.edge([[106, 238], [80, 238], [80, 162]], {s:2, lbl:'$T_t$', lp:[66, 206]})}
      ${K.txt(28, 146, 'repete', {c:'tm', s:2, n:2, hot:[2]})}${K.txt(28, 159, '4 voltas', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[444, 150], [482, 150]], {s:3})}
      ${K.op({x:494, y:150, t:'−', s:3, n:3})}
      ${K.edge([[170, 278], [170, 292], [494, 292], [494, 162]], {s:3, lbl:'$T_t$', lp:[508, 206]})}
      ${K.edge([[506, 150], [536, 150]], {s:3})}
      ${quadro(536, 106, 134, 88, 'resíduo $R_t$', 3, 3)}
      ${K.bars({x:546, y:114, w:114, h:52, data:R.R, signed:true, gap:.1, s:3, n:3})}
      ${K.edge([[603, 106], [603, 86]], {s:4})}
      ${K.box({x:536, y:10, w:134, h:76, s:4, n:4})}
      ${K.txt(560, 38, '$F_T$', {c:'t1', s:4})}${K.txt(560, 64, '$F_S$', {c:'t1', s:4})}
      ${K.rect(576, 29, 52, 10, {s:4, n:4})}${K.rect(576, 29, f1(52 * R.FT), 10, {c:'solid', s:4, n:4, hot:[4]})}
      ${K.rect(576, 55, 52, 10, {s:4, n:4})}${K.rect(576, 55, f1(52 * R.FS), 10, {c:'solid', s:4, n:4, hot:[4]})}
      ${K.txt(650, 38, nf(R.FT, 2), {c:'tmb', s:4, n:4})}${K.txt(650, 64, nf(R.FS, 2), {c:'tmb', s:4, n:4})}
      ${K.edge([[603, 194], [603, 212]], {s:4})}
      ${quadro(536, 212, 134, 76, 'ACF do resíduo', 4, 4, {badge:false})}
      ${K.bars({x:548, y:218, w:110, h:44, data:R.ac.map(v => clamp(v, -.4, .4)), lo:-.4, hi:.4, signed:true, s:4, n:4})}
      ${K.line(546, f1(240 - R.lim / .8 * 44), 660, f1(240 - R.lim / .8 * 44), {c:'dsh', s:4})}${K.line(546, f1(240 + R.lim / .8 * 44), 660, f1(240 + R.lim / .8 * 44), {c:'dsh', s:4})}`;
  },
  chart(R){
    return {
      W:520, H:300, x:[0, R.n - 1], xlabel:'mês', xticks:M.range(7).map(i => [i * 24, String(i * 24)]),
      panels:[
        {h:.46, ylabel:'$y_t$ e $T_t$', layers:[
          {type:'line', data:R.y, s:0, n:0, c:'obs', w:1.5, label:'observado'},
          {type:'line', data:R.T, s:2, n:2, hot:[2], w:2.6, label:'tendência $T_t$'},
          {type:'scan', data:R.y, s:0, n:0}
        ]},
        {h:.28, ylabel:'$S_t$', layers:[{type:'line', data:R.S, s:1, n:1, hot:[1], w:1.7, label:'sazonalidade $S_t$'}]},
        {h:.26, y:[-3.2 * R.sdR, 5.4 * R.sdR], ylabel:'$R_t$', layers:[
          {type:'bars', data:R.R, s:3, n:3, wf:.6, label:'resíduo $R_t$'},
          {type:'hline', y:2 * R.sdR, s:4, n:4, label:'±2 desvios'}, {type:'hline', y:-2 * R.sdR, s:4, n:4}
        ]}
      ],
      readouts:[{label:'$F_T$', v:R.FT, dec:2, s:4, n:2}, {label:'$F_S$', v:R.FS, dec:2, s:4, n:1}, {label:'$\\hat\\sigma_R$', v:R.sdR, dec:2, s:3}]
    };
  }
});

/* =====================================================================
   Funções de ativação — e o gradiente em profundidade
   ===================================================================== */
const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const Phi = z => .5 * (1 + erf(z / Math.SQRT2)), phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
const ATV = {
  sig:{f:M.sigmoid, d:z => { const s = M.sigmoid(z); return s * (1 - s); }, v:1},
  tanh:{f:Math.tanh, d:z => 1 - sq(Math.tanh(z)), v:1},
  relu:{f:z => Math.max(0, z), d:z => z > 0 ? 1 : 0, v:2},
  gelu:{f:z => z * Phi(z), d:z => Phi(z) + z * phi(z), v:2}
};
/* rede densa larg × prof com pesos N(0, v/larg): norma do gradiente em cada camada, da saída à entrada */
function gradProf(a, prof, larg, seed){
  const r = M.rng(seed), W = Array.from({length:prof}, () => Array.from({length:larg}, () => Array.from({length:larg}, () => M.randn(r) * Math.sqrt(a.v / larg))));
  let h = Array.from({length:larg}, () => M.randn(r)); const D = [];
  W.forEach(w => { const z = w.map(l => M.dot(l, h)); D.push(z.map(a.d)); h = z.map(a.f); });
  let g = Array.from({length:larg}, () => M.randn(r)); const n0 = Math.sqrt(M.dot(g, g)), out = [];
  for (let l = prof - 1; l >= 0; l--){ const q = g.map((v, i) => v * D[l][i]); g = M.range(larg).map(j => { let s = 0; for (let i = 0; i < larg; i++) s += W[l][i][j] * q[i]; return s; }); out.push(Math.sqrt(M.dot(g, g)) / n0); }
  return out;
}
LAB.add({
  id:'ativacao', ord:10, tipo:'base', fam:'tre', apps:['escala', 'energia'], topics:['why_activation', 'sigmoid_tanh', 'relu_family', 'gelu_swish', 'vanishing_gradients'],
  name:'Ativações — a não linearidade e o gradiente',
  title:'O neurônio soma, a função de ativação curva; a derivada dela decide se o sinal de treino atravessa vinte camadas',
  oque:'A função $\\varphi$ aplicada à soma ponderada $z$. Sem ela, camadas empilhadas equivalem a uma única regressão linear. Sigmoide e tanh comprimem; ReLU e GELU deixam passar o lado positivo.',
  quando:'ReLU ou GELU nas camadas ocultas de MLPs, CNNs e Transformers; sigmoide e tanh nas portas de LSTM e GRU; softplus na saída quando a previsão precisa ser positiva.',
  limite:'Sigmoide e tanh saturam: longe de zero a derivada some e a rede profunda para de aprender. A ReLU pode zerar um neurônio de vez se $z$ ficar sempre negativo.',
  exec:'real',
  execNote:'Curvas e derivadas exatas. À direita do diagrama, quatro redes de 20 camadas × 32 neurônios recebem pesos aleatórios (variância $1/n$ para sigmoide e tanh, $2/n$ para ReLU e GELU) e o gradiente é retropropagado de verdade, sem treino.',
  summary:'Com a mesma profundidade, o gradiente da sigmoide praticamente desaparece antes de chegar à entrada; o da ReLU conserva a ordem de grandeza. É por isso que as camadas ocultas modernas usam ReLU ou GELU.',
  run(){
    const w = [.8, -.5, .6], x = [1.2, .4, .9], b = .1, z = M.dot(w, x) + b, g = M.range(161).map(i => -4 + i * .05), P = 20;
    const val = {}, der = {}, prof = {};
    Object.keys(ATV).forEach(k => {
      val[k] = g.map(ATV[k].f); der[k] = g.map(ATV[k].d);
      const rep = M.range(8).map(s => gradProf(ATV[k], P, 32, 100 + s).map(v => Math.log10(v)));
      prof[k] = M.range(P).map(l => M.mean(rep.map(q => q[l])));
    });
    return {w, x, b, z, g, val, der, prof, P};
  },
  steps:[
    {t:'Soma ponderada', d:'$z=\\mathbf w^\\top\\mathbf x+b$', cap:'Três defasagens entram, cada uma com seu peso, mais o viés. Até aqui é uma regressão linear.',
     live:R => `z=${tn(R.w[0], 1)}\\cdot${tn(R.x[0], 1)}${tn(R.w[1], 1)}\\cdot${tn(R.x[1], 1)}+${tn(R.w[2], 1)}\\cdot${tn(R.x[2], 1)}+${tn(R.b, 1)}=${tn(R.z, 2)}`},
    {t:'Sigmoide e tanh', d:'comprimem $z$', cap:'A sigmoide devolve um valor entre 0 e 1, ideal para portas; a tanh, entre −1 e 1, centrada em zero. As duas achatam os extremos.',
     live:R => `\\sigma(${tn(R.z, 2)})=${tn(ATV.sig.f(R.z), 3)},\\quad\\tanh(${tn(R.z, 2)})=${tn(Math.tanh(R.z), 3)}`},
    {t:'ReLU e GELU', d:'passam o positivo', cap:'A ReLU corta o negativo e mantém o positivo intacto. A GELU faz o mesmo com transição suave, e é o padrão nos Transformers.',
     live:R => `\\operatorname{ReLU}(${tn(R.z, 2)})=${tn(ATV.relu.f(R.z), 3)},\\quad\\operatorname{GELU}(${tn(R.z, 2)})=${tn(ATV.gelu.f(R.z), 3)}`},
    {t:'Derivada', d:'$\\varphi^\\prime(z)$', cap:'No treino, cada camada multiplica o gradiente pela derivada. A da sigmoide nunca passa de 0,25; a da ReLU é exatamente 1 no lado ativo.',
     live:R => `\\sigma'(0)=0{,}25,\\quad\\sigma'(3)=${tn(ATV.sig.d(3), 3)},\\quad\\operatorname{ReLU}'(3)=1`},
    {t:'Gradiente profundo', d:'20 camadas depois', cap:'O produto de vinte derivadas decide o que chega à primeira camada. O gráfico usa escala logarítmica: cada unidade é um fator de dez.',
     live:R => `\\frac{\\lVert g_{1}\\rVert}{\\lVert g_{20}\\rVert}:\\;\\sigma\\approx10^{${tn(R.prof.sig[R.P - 1], 1)}},\\quad\\tanh\\approx10^{${tn(R.prof.tanh[R.P - 1], 1)}},\\quad\\operatorname{ReLU}\\approx10^{${tn(R.prof.relu[R.P - 1], 1)}}`}
  ],
  live:R => `\\text{após 20 camadas: }\\sigma\\approx10^{${tn(R.prof.sig[R.P - 1], 1)}},\\;\\tanh\\approx10^{${tn(R.prof.tanh[R.P - 1], 1)}},\\;\\operatorname{ReLU}\\approx10^{${tn(R.prof.relu[R.P - 1], 1)}},\\;\\operatorname{GELU}\\approx10^{${tn(R.prof.gelu[R.P - 1], 1)}}`,
  formula:[
    [[0, 'z=\\textstyle\\sum_i w_i x_i+b'], '\\qquad', [1, '\\sigma(z)=\\dfrac{1}{1+e^{-z}}'], '\\quad', [1, '\\tanh(z)'], '\\qquad', [2, '\\operatorname{ReLU}(z)=\\max(0,z)'], '\\quad', [2, '\\operatorname{GELU}(z)=z\\,\\Phi(z)']],
    [[3, "h=\\varphi(z),\\;\\; \\partial h/\\partial z=\\varphi'(z)"], '\\qquad', [4, "\\dfrac{\\partial L}{\\partial h_1}=\\Big(\\textstyle\\prod_{l=2}^{20}W_l^{\\top}\\operatorname{diag}\\varphi'(z_l)\\Big)\\dfrac{\\partial L}{\\partial h_{20}}"]]
  ],
  diagram(K, R){
    const ent = [70, 130, 190], cart = (x, y, k, t, s) => quadro(x, y, 112, 78, t, s, s, {badge:k === 'sig' || k === 'relu'}) +
      K.line(x + 10, y + 54 - (k === 'tanh' ? 20 : 0), x + 102, y + 54 - (k === 'tanh' ? 20 : 0), {c:'dsh', s}) + K.curve(K.sv(R.val[k].filter((_, i) => R.g[i] <= 3 || k === 'sig' || k === 'tanh'), {x:x + 12, y:y + 12, w:88, h:42}), {s, n:s});
    const cam = [['sig', 'sigmoide'], ['tanh', 'tanh'], ['relu', 'ReLU'], ['gelu', 'GELU']];
    const lo = Math.min(...R.prof.sig, -1);
    return `
      ${ent.map((y, i) => `${K.circle(26, y, 15, {s:0, n:0, hot:[0]})}${K.txt(26, y + 4, `$x_${i + 1}$`, {c:'t1', s:0})}${K.edge([[41, y], [101, 130 + (i - 1) * 8]], {s:0, r:0, lbl:nf(R.w[i], 1), lp:[68, [82, 122, 178][i]]})}`).join('')}
      ${K.op({x:116, y:130, r:16, t:'Σ', s:0, n:0})}
      ${K.box({x:98, y:200, w:36, h:26, t:'$b$', s:0, n:0, badge:false})}${K.edge([[116, 200], [116, 146]], {s:0})}
      ${K.txt(116, 104, `z = ${nf(R.z, 2)}`, {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.edge([[132, 130], [166, 130]], {s:1, noarrow:true, lbl:'$z$', lp:[148, 122]})}
      ${K.edge([[166, 130], [166, 61], [190, 61]], {s:1})}${K.edge([[166, 61], [166, 20], [316, 20], [316, 26]], {s:1, r:5})}
      ${K.edge([[166, 130], [166, 199], [190, 199]], {s:2})}${K.edge([[166, 199], [166, 246], [316, 246], [316, 238]], {s:2, r:5})}
      ${cart(190, 26, 'sig', 'sigmoide', 1)}${cart(312, 26, 'tanh', 'tanh', 1)}
      ${cart(190, 160, 'relu', 'ReLU', 2)}${cart(312, 160, 'gelu', 'GELU', 2)}
      ${K.txt(307, 124, "derivada $φ'(z)$ de cada curva", {c:'tc', s:3, n:3, hot:[3]})}
      ${K.txt(307, 142, 'máx.: σ 0,25 · tanh 1 · ReLU 1 · GELU 1,13', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[424, 130], [462, 130]], {s:3, n:3, hot:[3]})}
      ${K.plate({x:462, y:14, w:208, h:262, label:'gradiente em 20 camadas', s:4})}
      ${cam.map(([k, t], i) => { const y = 42 + i * 56; return `${K.txt(474, y + 12, t, {c:'t1', a:'start', s:4, n:4, hot:[4]})}${K.txt(658, y + 12, `$10^{${nf(R.prof[k][R.P - 1], 1).replace('-', '−')}}$`, {c:'tmb', a:'end', s:4, n:4})}${K.bars({x:474, y:y + 18, w:184, h:28, data:R.prof[k].map(v => Math.max(0, 1 + v / -lo)), lo:0, hi:1.05, s:4, n:4, gap:.3})}`; }).join('')}
      ${K.txt(474, 270, 'camada 20 (saída)', {c:'tm', a:'start', s:4})}${K.txt(658, 270, 'camada 1', {c:'tm', a:'end', s:4})}
      ${K.txt(307, 276, 'quatro curvas para a mesma entrada $z$', {c:'t2', s:2})}`;
  },
  chart(R){
    const L = (o, k, s, n, label, extra) => Object.assign({type:'line', data:o[k], x0:-4, dx:.05, s, n, label, w:2}, extra);
    return {
      W:520, H:300, x:[-4, 4], xlabel:'soma ponderada $z$', xticks:[-4, -3, -2, -1, 0, 1, 2, 3, 4],
      panels:[
        {h:.55, y:[-1.2, 4.1], ylabel:'$φ(z)$', layers:[
          {type:'vline', x:R.z, s:0, n:0, text:`z = ${nf(R.z, 2)}`},
          L(R.val, 'sig', 1, 1, 'sigmoide', {hot:[1]}), L(R.val, 'tanh', 1, 3, 'tanh', {hot:[1]}),
          L(R.val, 'relu', 2, 2, 'ReLU', {hot:[2]}), L(R.val, 'gelu', 2, 4, 'GELU', {hot:[2]})
        ]},
        {h:.45, y:[-.2, 1.25], ylabel:"$φ'(z)$", layers:[
          L(R.der, 'sig', 3, 1, null, {hot:[3]}), L(R.der, 'tanh', 3, 3, null, {hot:[3]}),
          L(R.der, 'relu', 3, 2, null, {hot:[3], step:true}), L(R.der, 'gelu', 3, 4, null, {hot:[3]}),
          {type:'region', from:-4, to:-3, s:4, n:4}, {type:'region', from:3, to:4, s:4, n:4, label:'zona de saturação'}
        ]}
      ],
      readouts:[{label:'$\\sigma^\\prime$ máx.', v:.25, dec:2, s:3, n:1}, {label:'ReLU$^\\prime$', v:1, dec:0, s:3, n:2}]
    };
  }
});

/* =====================================================================
   Treinamento — perda, retropropagação, Adam e parada antecipada
   ===================================================================== */
LAB.add({
  id:'treino', ord:20, tipo:'base', fam:'tre', apps:['energia', 'escala'], topics:['backprop', 'optimizers', 'regularization', 'bias_variance', 'normalization', 'point_losses', 'lr_schedules'],
  name:'Treinamento — do erro ao peso ajustado',
  title:'Passagem direta, perda, retropropagação e Adam, época após época, até a validação mandar parar',
  oque:'O ciclo que ajusta os pesos de uma rede de previsão: prever, medir a perda, calcular o gradiente por retropropagação (*backpropagation*) e dar um passo com o otimizador Adam.',
  quando:'Em todo modelo neural deste atlas, da LSTM ao Transformer. O que muda é a arquitetura; o ciclo de treino é o mesmo.',
  limite:'A perda de treino sempre melhora; a de validação, não. Sem validação temporal e parada antecipada (*early stopping*), a rede decora o ruído do passado.',
  exec:'real',
  execNote:'Rede 12 → 16 (tanh) → 1 treinada aqui, com gradiente em lote completo e Adam, sobre 70 janelas de uma série sintética; 40 janelas seguintes validam. A semente e a taxa de aprendizado são fixas, e a melhor época é escolhida só pela validação.',
  summary:'A perda de treino continuou caindo, mas a de validação passou pelo mínimo e voltou a subir. Os pesos guardados são os da melhor época.',
  run(){
    const m = 12, H = 16, nT = 70, nV = 40, y0 = M.series({n:m + nT + nV, m, level:50, trend:.05, amp:7, noise:3.6, phi:.35, seed:23}), mu = M.mean(y0.slice(0, m + nT)), sd = M.sd(y0.slice(0, m + nT)), y = y0.map(v => (v - mu) / sd);
    const X = M.range(nT + nV).map(i => y.slice(i, i + m)), Y = M.range(nT + nV).map(i => y[i + m]);
    const r = M.rng(5), P = H * m + H + H + 1, p = M.range(P).map(i => i < H * m ? M.randn(r) / Math.sqrt(m) : i < H * m + H ? 0 : i < P - 1 ? M.randn(r) / Math.sqrt(H) : 0);
    const iB = H * m, iV = iB + H, iC = P - 1, h = Array(H);
    const fwd = x => { let o = p[iC]; for (let j = 0; j < H; j++){ let z = p[iB + j]; for (let k = 0; k < m; k++) z += p[j * m + k] * x[k]; h[j] = Math.tanh(z); o += p[iV + j] * h[j]; } return o; };
    const mse = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += sq(fwd(X[i]) - Y[i]); return s / (b - a); };
    const E = 240, lr = .01, b1 = .9, b2 = .999, mm = Array(P).fill(0), vv = Array(P).fill(0), tr = [], va = [], gn = []; let best = {v:Infinity}, g0 = null;
    const p0 = p.slice(), prev0 = M.range(nV).map(i => fwd(X[nT + i]));
    for (let e = 0; e <= E; e++){
      const g = Array(P).fill(0); let L = 0;
      for (let i = 0; i < nT; i++){
        const x = X[i], d = fwd(x) - Y[i]; L += d * d; const q = 2 * d / nT; g[iC] += q;
        for (let j = 0; j < H; j++){ g[iV + j] += q * h[j]; const u = q * p[iV + j] * (1 - h[j] * h[j]); g[iB + j] += u; for (let k = 0; k < m; k++) g[j * m + k] += u * x[k]; }
      }
      tr.push(L / nT); const v = mse(nT, nT + nV); va.push(v); gn.push(Math.sqrt(M.dot(g, g))); if (!g0) g0 = g.slice();
      if (v < best.v) best = {v, e, prev:M.range(nV).map(i => fwd(X[nT + i])), p:p.slice()};
      for (let i = 0; i < P; i++){ mm[i] = b1 * mm[i] + (1 - b1) * g[i]; vv[i] = b2 * vv[i] + (1 - b2) * g[i] * g[i]; p[i] -= lr * mm[i] / (1 - Math.pow(b1, e + 1)) / (Math.sqrt(vv[i] / (1 - Math.pow(b2, e + 1))) + 1e-8); }
    }
    const G = M.range(6).map(j => M.range(m).map(k => Math.abs(g0[j * m + k]))), gx = Math.max(...G.flat());
    return {m, H, nT, nV, E, lr, tr, va, gn, best, mu, sd, P, real:Y.slice(nT), prev0, y, G:G.map(l => l.map(v => v / gx)), w0:p0[0], g00:g0[0], w1:p0[0] - lr * Math.sign(g0[0]), pac:Math.min(E, best.e + 40)};
  },
  steps:[
    {t:'Janelas normalizadas', d:'$(y-\\mu)/s$', cap:'A série vira pares: 12 meses de entrada, o mês seguinte como alvo. A média e o desvio usados na escala vêm só do treino, para não vazar o futuro.',
     live:R => `\\mu=${tn(R.mu, 1)},\\; s=${tn(R.sd, 1)}\\quad\\Rightarrow\\quad ${R.nT}\\text{ janelas de treino, }${R.nV}\\text{ de validação}`},
    {t:'Previsão e perda', d:'$L=$ erro médio²', cap:'Com pesos aleatórios, a rede erra muito. A perda resume esse erro em um número, que o treino vai reduzir.',
     live:R => `L_{\\text{treino}}^{(0)}=${tn(R.tr[0], 2)},\\quad L_{\\text{val}}^{(0)}=${tn(R.va[0], 2)}`},
    {t:'Retropropagação', d:'$\\partial L/\\partial\\theta$', cap:'A regra da cadeia leva o erro da saída para trás e entrega a cada peso a sua parcela de culpa. O mapa mostra esses gradientes na primeira época.',
     live:R => `\\lVert\\nabla L\\rVert:\\;${tn(R.gn[0], 2)}\\;\\to\\;${tn(R.gn[R.best.e], 3)}\\quad(${R.P}\\text{ pesos})`},
    {t:'Passo do Adam', d:'$\\theta\\leftarrow\\theta-\\eta\\,\\hat m/\\sqrt{\\hat v}$', cap:'O Adam divide a média do gradiente pela sua escala típica. Todos os pesos andam em ritmo parecido, mesmo com gradientes de tamanhos muito diferentes.',
     live:R => `\\theta_1:\\;${tn(R.w0, 4)}\\;\\to\\;${tn(R.w1, 4)}\\quad(\\eta=${tn(R.lr, 2)},\\;g_1=${tn(R.g00, 3)})`},
    {t:'Parada antecipada', d:'menor $L_{val}$', cap:'Depois da melhor época, a rede começa a decorar o ruído: o treino melhora e a validação piora. Guardam-se os pesos do mínimo.',
     live:R => `\\text{melhor época}=${R.best.e},\\quad L_{\\text{val}}=${tn(R.best.v, 2)}\\;<\\;${tn(R.va[R.E], 2)}\\text{ na época }${R.E}`}
  ],
  live:R => `L_{\\text{val}}:\\;${tn(R.va[0], 2)}\\;\\to\\;${tn(R.best.v, 2)}\\text{ na época }${R.best.e}\\quad(\\text{época }${R.E}:\\;${tn(R.va[R.E], 2)})`,
  formula:[
    [[0, '\\tilde y_t=\\dfrac{y_t-\\mu_{\\text{treino}}}{s_{\\text{treino}}}'], '\\qquad', [1, 'L(\\theta)=\\tfrac1N\\textstyle\\sum_i(\\hat y_i-y_i)^2'], '\\qquad', [2, "\\dfrac{\\partial L}{\\partial W}=\\dfrac{\\partial L}{\\partial\\hat y}\\,\\dfrac{\\partial\\hat y}{\\partial h}\\,\\dfrac{\\partial h}{\\partial W}"]],
    [[3, '\\theta\\leftarrow\\theta-\\eta\\,\\dfrac{\\hat m}{\\sqrt{\\hat v}+\\epsilon}'], '\\qquad', [4, 'e^{*}=\\arg\\min_e L_{\\text{val}}^{(e)}']]
  ],
  diagram(K, R){
    const A = K.npos(176, 92, 5, 24), B = K.npos(256, 92, 6, 24), C = [[330, 92]];
    return `
      ${quadro(10, 44, 116, 96, 'janela de 12', 0, 0)}
      ${K.bars({x:20, y:54, w:96, h:58, data:R.y.slice(R.m, 2 * R.m), signed:true, s:0, n:0})}
      ${K.edge([[126, 92], [164, 92]], {s:1})}
      ${K.links(A, B, {s:1, n:1, hot:[1]})}${K.links(B, C, {s:1, n:1, hot:[1]})}
      ${K.neurons(A, {s:1, n:0})}${K.neurons(B, {s:1, n:1, hot:[1]})}${K.neurons(C, {s:1, n:1, r:9, hot:[1]})}
      ${K.txt(256, 14, '16 neurônios tanh', {c:'t2', s:1})}
      ${K.edge([[339, 92], [396, 92]], {s:1, lbl:'$ŷ$', lp:[366, 84]})}
      ${K.box({x:396, y:64, w:92, h:56, t:'perda $L$', sub:'$(ŷ-y)^2$ médio', s:1, n:1})}
      ${K.txt(442, 40, 'alvo $y$', {c:'t2', s:1})}${K.edge([[442, 46], [442, 64]], {s:1})}
      ${K.edge([[442, 120], [442, 206], [408, 206]], {s:2, lbl:'erro volta', lp:[478, 168]})}
      ${quadro(236, 172, 172, 104, 'gradiente $∂L/∂W$', 2, 2)}
      ${K.grid({x:250, y:182, vals:R.G, cw:12, ch:11, s:2, n:2})}
      ${K.edge([[236, 224], [176, 224]], {s:3})}
      ${K.box({x:56, y:194, w:120, h:60, t:'Adam', sub:['média $m$, escala $v$', 'taxa η = 0,01'], s:3, n:3})}
      ${K.edge([[146, 194], [146, 166], [216, 166], [216, 152]], {s:3, lbl:'novos pesos', lp:[106, 178]})}
      ${K.txt(216, 290, 'uma volta completa = uma época', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[488, 92], [520, 92]], {s:4})}
      ${quadro(520, 28, 150, 128, 'validação por época', 4, 4)}
      ${K.spark({x:532, y:44, w:126, h:80, data:R.va.map(v => Math.min(v, R.va[0])), s:4, n:4, w2:2})}
      ${K.circle(f1(532 + 126 * R.best.e / R.E), f1(44 + 80 - (R.best.v - Math.min(...R.va)) / ((R.va[0] - Math.min(...R.va)) || 1) * 80), 4, {c:'solid', s:4, n:4, hot:[4]})}
      ${K.edge([[595, 156], [595, 196]], {s:4})}
      ${K.box({x:520, y:196, w:150, h:58, t:'pesos guardados', sub:`época ${R.best.e} de ${R.E}`, s:4, n:4, badge:false})}`;
  },
  chart(R){
    const ing = M.mean(R.real.map((v, i) => sq(v - R.y[R.nT + i]))), cap = Math.max(R.va[0], ing) * 1.12;
    return {
      W:520, H:300, x:[0, R.E], xlabel:'época',
      panels:[
        {h:.68, y:[0, cap], ylabel:'erro quadrático médio', layers:[
          {type:'region', from:R.best.e, to:R.E, s:4, n:4, text:`decora o ruído após a época ${R.best.e}`},
          {type:'line', data:R.tr, s:1, n:1, hot:[1, 3], label:'treino'},
          {type:'line', data:R.va, s:3, n:3, hot:[3, 4], label:'validação'},
          {type:'hline', y:ing, s:0, n:0, label:'ingênuo sazonal'},
          {type:'pt', x:R.best.e, y:R.best.v, s:4, n:4}
        ]},
        {h:.32, ylabel:'norma do gradiente', layers:[{type:'line', data:R.gn, s:2, n:2, hot:[2], label:'gradiente'}]}
      ],
      readouts:[{label:'melhor época', v:R.best.e, dec:0, s:4}, {label:'$L_{val}$', v:R.best.v, dec:2, s:4}, {label:'$L_{treino}$', v:R.tr[R.best.e], dec:2, s:4, n:1}]
    };
  }
});

/* =====================================================================
   Métricas — o mesmo erro, cinco réguas
   ===================================================================== */
LAB.add({
  id:'metricas', ord:10, tipo:'base', fam:'val', apps:['demanda', 'estoque'], topics:['forecast_errors', 'mae_rmse', 'percentage_errors', 'mase', 'bias_metrics', 'relative_metrics'],
  name:'Métricas — o mesmo erro, cinco réguas',
  title:'O erro de previsão entra uma vez e sai como MAE, RMSE, MAPE, WAPE, MASE e viés; cada régua conta uma história',
  oque:'Formas de resumir os erros $e_t=y_t-\\hat y_t$ em um número. MAE e RMSE ficam na unidade da série; MAPE e WAPE em porcentagem; o MASE compara com a previsão ingênua sazonal.',
  quando:'MASE para comparar séries de escalas diferentes; WAPE para reportar ao negócio; RMSE quando erro grande custa muito mais; viés sempre, para saber se o modelo erra para um lado só.',
  limite:'O MAPE explode quando $y_t$ chega perto de zero e pune mais a previsão alta do que a baixa. Nenhuma métrica sozinha decide: veja o viés e o erro por horizonte.',
  exec:'real',
  execNote:'Demanda semanal sintética com quedas profundas a cada 13 semanas. A previsão vem de uma regressão de Fourier com tendência, ajustada nas primeiras 104 semanas; as métricas são calculadas nas 39 seguintes.',
  summary:'Os mesmos 39 erros geram leituras diferentes: o MAPE é dominado pelas poucas semanas de demanda baixa, o WAPE não. O MASE abaixo de 1 diz que o modelo supera o ingênuo sazonal.',
  run(){
    const n = 143, T = 104, m = 13, e = M.noise(n, 17, 5);
    const y = M.range(n).map(t => Math.max(1.5, 46 + .06 * t + 14 * Math.sin(2 * Math.PI * t / m) + (t % m === 10 ? -28 : t % m === 9 || t % m === 11 ? -9 : 0) + e[t]));
    const F = t => [1, t / 100, ...M.range(3, 1).flatMap(k => [Math.sin(2 * Math.PI * k * t / m), Math.cos(2 * Math.PI * k * t / m)])];
    const b = M.ols(M.range(T).map(F), y.slice(0, T), 1e-6), f = M.range(n - T).map(i => M.dot(F(T + i), b)), r = y.slice(T), er = r.map((v, i) => v - f[i]), ab = er.map(Math.abs);
    const Q = M.mean(M.range(T - m).map(i => Math.abs(y[i + m] - y[i]))), ape = r.map((v, i) => 100 * ab[i] / v);
    const pior = ape.indexOf(Math.max(...ape));
    return {n, T, m, y, f, r, er, ab, Q, ape, pior, mae:M.mean(ab), rmse:Math.sqrt(M.mean(er.map(sq))), mape:M.mean(ape), wape:100 * M.sum(ab) / M.sum(r), mase:M.mean(ab) / Q, me:M.mean(er), med:M.quantile(ape, .5)};
  },
  steps:[
    {t:'Erro', d:'$e_t=y_t-\\hat y_t$', cap:'O real menos o previsto, semana a semana, sempre fora da amostra de treino. Tudo o que vem depois é um jeito de resumir estas barras.',
     live:R => `e_{1}=${tn(R.r[0], 1)}-${tn(R.f[0], 1)}=${tn(R.er[0], 1)},\\quad ${R.er.length}\\text{ erros fora da amostra}`},
    {t:'Escala da série', d:'MAE e RMSE', cap:'O MAE é o erro típico em unidades. O RMSE eleva ao quadrado antes da média, então os erros grandes pesam mais: a distância entre os dois indica cauda.',
     live:R => `\\text{MAE}=${tn(R.mae, 2)},\\quad\\text{RMSE}=${tn(R.rmse, 2)},\\quad\\text{RMSE/MAE}=${tn(R.rmse / R.mae, 2)}`},
    {t:'Porcentagem', d:'MAPE e WAPE', cap:'O MAPE divide cada erro pelo real daquela semana: com demanda perto de zero, uma única semana domina a média. O WAPE divide a soma pela soma e não sofre com isso.',
     live:R => `\\text{MAPE}=${tn(R.mape, 1)}\\%,\\quad\\text{WAPE}=${tn(R.wape, 1)}\\%,\\quad\\text{pior semana}=${tn(R.ape[R.pior], 0)}\\%\\;(y=${tn(R.r[R.pior], 1)})`},
    {t:'Contra o ingênuo', d:'MASE', cap:'O MASE divide o MAE pelo erro médio do ingênuo sazonal no treino. Abaixo de 1, o modelo vale o esforço; acima, repetir a última estação seria melhor.',
     live:R => `\\text{MASE}=\\frac{${tn(R.mae, 2)}}{${tn(R.Q, 2)}}=${tn(R.mase, 2)}`},
    {t:'Viés', d:'para que lado erra?', cap:'A média dos erros com sinal. Longe de zero, o modelo erra sistematicamente para um lado, e nenhuma das métricas anteriores revela isso.',
     live:R => `\\text{ME}=\\tfrac1n\\textstyle\\sum e_t=${tn(R.me, 2)}\\quad(${tn(100 * R.me / M.mean(R.r), 1)}\\%\\text{ da média real})`}
  ],
  live:R => `\\text{MAE}=${tn(R.mae, 2)}\\;\\;\\text{RMSE}=${tn(R.rmse, 2)}\\;\\;\\text{MAPE}=${tn(R.mape, 1)}\\%\\;\\;\\text{WAPE}=${tn(R.wape, 1)}\\%\\;\\;\\text{MASE}=${tn(R.mase, 2)}\\;\\;\\text{ME}=${tn(R.me, 2)}`,
  formula:[
    [[0, 'e_t=y_t-\\hat y_t'], '\\qquad', [1, '\\text{MAE}=\\tfrac1n\\textstyle\\sum|e_t|'], '\\quad', [1, '\\text{RMSE}=\\sqrt{\\tfrac1n\\textstyle\\sum e_t^2}'], '\\qquad', [2, '\\text{MAPE}=\\tfrac{100}{n}\\textstyle\\sum\\dfrac{|e_t|}{y_t}'], '\\quad', [2, '\\text{WAPE}=100\\,\\dfrac{\\sum|e_t|}{\\sum y_t}']],
    [[3, '\\text{MASE}=\\dfrac{\\text{MAE}}{\\tfrac{1}{T-m}\\sum_{t>m}|y_t-y_{t-m}|}'], '\\qquad', [4, '\\text{ME}=\\tfrac1n\\textstyle\\sum e_t']]
  ],
  diagram(K, R){
    const L = [[28, 'módulo', '$|e_t|$', 1, 'MAE', nf(R.mae, 2)], [84, 'quadrado', '$e^2_t$', 1, 'RMSE', nf(R.rmse, 2)], [140, 'relativo ao real', '$|e_t|/y_t$', 2, 'MAPE', nf(R.mape, 1) + '%'], [196, 'soma sobre soma', '$Σ|e_t|/Σy_t$', 2, 'WAPE', nf(R.wape, 1) + '%'], [252, 'com sinal', '$e_t$', 4, 'viés (ME)', nf(R.me, 2)]];
    return `
      ${quadro(8, 34, 112, 74, 'real $y_t$', 0, 0)}${K.spark({x:18, y:42, w:92, h:40, data:R.r, s:0, n:0})}
      ${quadro(8, 190, 112, 74, 'previsto $ŷ_t$', 0, 0, {badge:false})}${K.spark({x:18, y:198, w:92, h:40, data:R.f, s:0, n:0})}
      ${K.edge([[64, 108], [64, 137]], {s:0})}${K.edge([[64, 190], [64, 161]], {s:0})}
      ${K.op({x:64, y:149, t:'−', s:0, n:0})}
      ${K.edge([[76, 149], [140, 149]], {s:0, lbl:'$e_t$', lp:[104, 142]})}
      ${quadro(140, 108, 92, 82, 'erros', 0, 0, {badge:false})}${K.bars({x:148, y:116, w:76, h:46, data:R.er, signed:true, gap:.1, s:0, n:0})}
      ${L.map(([y, a, b, s]) => K.edge([[232, 149], [256, 149], [256, y + 20], [274, y + 20]], {s, r:5})).join('')}
      ${L.map(([y, a, b, s]) => K.box({x:274, y, w:112, h:40, t:b, sub:a, s, n:s, badge:false})).join('')}
      ${L.map(([y, a, b, s, t]) => `${K.edge([[386, y + 20], [436, y + 20]], {s, lbl:t === 'RMSE' ? '√média' : t === 'WAPE' ? '' : 'média', lp:[408, y + 13]})}${K.box({x:436, y, w:82, h:40, t, s, n:s, badge:t === 'MAE' || t === 'MAPE' || t === 'viés (ME)'})}`).join('')}
      ${[[84, 1, 4], [140, 2, 2], [196, 2, 3], [252, 4, 5]].map(([y, s, i]) => K.txt(526, y + 24, L[i === 4 ? 1 : i === 5 ? 4 : i][5], {c:'tmb', a:'start', s, n:s, hot:[s]})).join('')}
      ${K.txt(526, 26, nf(R.mae, 2), {c:'tmb', a:'start', s:1, n:1, hot:[1]})}
      ${K.edge([[518, 48], [586, 48]], {s:3})}
      ${K.op({x:598, y:48, t:'÷', s:3, n:3})}
      ${K.box({x:582, y:128, w:88, h:56, t:'ingênuo', sub:['sazonal', `erro ${nf(R.Q, 2)}`], s:3, n:3, badge:false})}
      ${K.edge([[598, 128], [598, 60]], {s:3})}
      ${K.edge([[610, 48], [628, 48]], {s:3})}
      ${K.box({x:628, y:26, w:46, h:44, t:nf(R.mase, 2), s:3, n:3, tg:0})}
      ${K.txt(646, 86, 'MASE', {c:'tc', s:3, n:3, hot:[3]})}`;
  },
  chart(R){
    const x0 = R.T, hi = Math.max(...R.ape) * 1.12;
    return {
      W:520, H:300, x:[R.T - 26, R.n - 1], xlabel:'semana', origin:{x:R.T - .5, label:'origem', s:0},
      panels:[
        {h:.46, ylabel:'demanda', layers:[
          {type:'line', data:R.y.slice(R.T - 26), x0:R.T - 26, s:0, n:0, c:'obs', w:1.6, label:'real'},
          {type:'line', data:R.f, x0, s:0, n:0, w:2.2, label:'previsto'},
          {type:'pt', x:x0 + R.pior, y:R.r[R.pior], s:2, n:2, a:'end', text:'demanda baixa'}
        ]},
        {h:.27, ylabel:'erro $e_t$', layers:[
          {type:'bars', data:R.er, x0, s:0, n:0, wf:.6, label:'erro $e_t$'},
          {type:'hline', y:R.mae, s:1, n:1, label:'MAE'}, {type:'hline', y:R.me, s:4, n:4, label:'viés'}
        ]},
        {h:.27, y:[0, hi], ylabel:'$|e_t|/y_t$ (%)', layers:[
          {type:'bars', data:R.ape, x0, s:2, n:2, wf:.6, label:'erro percentual'},
          {type:'hline', y:R.wape, s:3, n:3, text:'WAPE'}
        ]}
      ],
      readouts:[{label:'MAE', v:R.mae, dec:2, s:1}, {label:'MAPE', v:R.mape, dec:1, suf:'%', s:2}, {label:'WAPE', v:R.wape, dec:1, suf:'%', s:2}, {label:'MASE', v:R.mase, dec:2, s:3}]
    };
  }
});

/* =====================================================================
   Backtesting — origem móvel, janela expansiva e deslizante
   ===================================================================== */
LAB.add({
  id:'backtest', ord:20, tipo:'base', fam:'val', apps:['demanda', 'macro', 'financas'], topics:['temporal_cv_principles', 'rolling_origin', 'sliding_window', 'walk_forward'],
  name:'Backtesting — a origem que caminha no tempo',
  title:'Validação por origem móvel: o modelo é reajustado a cada corte e julgado só pelo futuro que ainda não tinha visto',
  oque:'Simula o uso real do modelo. Em cada origem, ajusta com o passado, prevê os próximos $H$ passos e guarda o erro. A janela de treino pode crescer (expansiva) ou ter tamanho fixo (deslizante).',
  quando:'Sempre que for comparar modelos de séries temporais ou estimar o erro que terão em produção. Use várias origens: um único corte pode cair em um período fácil ou atípico.',
  limite:'O k-fold embaralhado comum vaza o futuro e não serve aqui. Se os alvos se sobrepõem ou há defasagem de publicação, deixe uma lacuna (*gap*) entre treino e teste.',
  exec:'real',
  execNote:'Série mensal sintética cuja tendência muda no mês 60. Em cada uma das 8 origens, uma regressão com tendência e indicadores mensais é reajustada nas duas janelas e comparada ao ingênuo sazonal; horizonte de 6 meses.',
  summary:'Oito cortes, 48 previsões por método. A média esconde o caminho: o erro por origem mostra quando cada janela de treino se adapta à mudança de tendência.',
  run(){
    const n = 126, H = 6, m = 12, W = 36, e = M.noise(n, 12, 2.4), pf = [-5, -6, -1, 2, 4, 2, -1, -3, -1, 2, 5, 2];
    const y = M.range(n).map(t => 80 + .5 * Math.min(t, 60) - .25 * Math.max(0, t - 60) + pf[t % m] + e[t]);
    const O = M.range(8).map(i => 72 + i * 6), linha = t => [1, t / 50, ...M.range(11, 1).map(k => t % m === k ? 1 : 0)];
    const prever = (a, o) => { const id = M.range(o - a, a), b = M.ols(id.map(linha), id.map(t => y[t]), 1e-6); return M.range(H).map(h => M.dot(linha(o + h), b)); };
    const Fx = O.map(o => prever(0, o)), Fd = O.map(o => prever(o - W, o)), Fn = O.map(o => M.range(H).map(h => y[o + h - m]));
    const q = M.mean(M.range(72 - m).map(i => Math.abs(y[i + m] - y[i])));
    const err = F => F.map((f, i) => f.map((v, h) => Math.abs(v - y[O[i] + h]) / q)), Ex = err(Fx), Ed = err(Fd), En = err(Fn);
    const porO = E => E.map(M.mean), porH = E => M.range(H).map(h => M.mean(E.map(l => l[h])));
    const tot = E => M.mean(E.flat()), mx = Math.max(...Ex.flat(), ...Ed.flat());
    return {n, H, W, y, O, Fx, Fd, Fn, Ex, Ed, En, ox:porO(Ex), od:porO(Ed), on:porO(En), hx:porH(Ex), hd:porH(Ed), hn:porH(En), tx:tot(Ex), td:tot(Ed), tn:tot(En), mx, q};
  },
  steps:[
    {t:'Primeiro corte', d:'treino | teste', cap:'O tempo é cortado em uma origem. À esquerda, o que o modelo pode ver; à direita, os 6 meses que ele precisa prever às cegas.',
     live:R => `T_1=${R.O[0]}:\\quad\\text{treino }1..${R.O[0]},\\quad\\text{teste }${R.O[0] + 1}..${R.O[0] + R.H}`},
    {t:'Janela expansiva', d:'usa todo o passado', cap:'A origem avança 6 meses e o treino cresce. Mais dados reduzem a variância, mas o passado distante continua pesando mesmo depois de uma mudança.',
     live:R => `\\text{MASE}_{\\text{expansiva}}=${tn(R.tx, 2)}\\quad\\text{(treino de }${R.O[0]}\\text{ até }${R.O[7]}\\text{ meses)}`},
    {t:'Janela deslizante', d:'últimos 36 meses', cap:'O treino tem tamanho fixo e esquece o que ficou para trás. Adapta-se mais depressa, ao preço de estimar com menos dados.',
     live:R => `\\text{MASE}_{\\text{deslizante}}=${tn(R.td, 2)}\\quad\\text{(sempre }${R.W}\\text{ meses de treino)}`},
    {t:'Matriz de erros', d:'origem × horizonte', cap:'Cada previsão deixa um erro na matriz. As linhas são as origens e as colunas, os meses à frente. Uma linha escura é um período difícil; uma coluna escura, um horizonte difícil.',
     live:R => `\\text{pior origem (expansiva)}:\\;T=${R.O[R.ox.indexOf(Math.max(...R.ox))]},\\;\\text{MASE}=${tn(Math.max(...R.ox), 2)}`},
    {t:'Veredito', d:'média por método', cap:'A média da matriz dá a nota de cada estratégia, sempre ao lado do ingênuo sazonal. Só depois disso o modelo é reajustado com todos os dados e vai para produção.',
     live:R => `\\text{expansiva }${tn(R.tx, 2)}\\quad\\text{deslizante }${tn(R.td, 2)}\\quad\\text{ingênuo sazonal }${tn(R.tn, 2)}`}
  ],
  live:R => `\\text{MASE médio em 8 origens}:\\;\\text{expansiva }${tn(R.tx, 2)},\\;\\text{deslizante }${tn(R.td, 2)},\\;\\text{ingênuo }${tn(R.tn, 2)}`,
  formula:[
    [[0, '\\hat y_{T+h\\mid T}=f\\big(y_1,\\dots,y_T\\big)'], '\\qquad', [1, '\\text{expansiva}:\\;\\{1,\\dots,T_k\\}'], '\\qquad', [2, '\\text{deslizante}:\\;\\{T_k-W+1,\\dots,T_k\\}']],
    [[3, 'E_{k,h}=\\dfrac{|y_{T_k+h}-\\hat y_{T_k+h\\mid T_k}|}{Q}'], '\\qquad', [4, '\\text{MASE}=\\dfrac{1}{KH}\\textstyle\\sum_{k}\\sum_{h}E_{k,h}']]
  ],
  diagram(K, R){
    const X = t => 22 + t / R.n * 278, sel = [0, 2, 4, 6, 7];
    const faixas = (y0, desl, s) => sel.map((k, i) => { const o = R.O[k], y = y0 + i * 18, a = desl ? o - R.W : 0, s1 = !desl && i === 0 ? 0 : s; return `${K.rect(f1(X(a)), y, f1(X(o) - X(a) - 1), 11, {s:s1, n:s1, hot:[s1]})}${K.rect(f1(X(o)), y, f1(X(o + R.H) - X(o)), 11, {c:'solid', s:s1, n:4, hot:[s1]})}`; }).join('');
    const G = E => E.map(l => l.map(v => v / R.mx)), bx = v => f1(v / Math.max(R.tx, R.td, R.tn) * 84);
    return `
      ${K.plate({x:10, y:12, w:302, h:124, label:'expansiva', s:0})}${faixas(38, false, 1)}
      ${K.plate({x:10, y:150, w:302, h:124, label:'deslizante · 36 meses', s:2})}${faixas(176, true, 2)}
      ${K.txt(22, 290, 'treino', {c:'tm', a:'start', s:0})}${K.txt(300, 290, 'tempo →', {c:'tm', a:'end', s:0})}
      ${K.rect(66, 282, 14, 9, {s:0, n:0})}${K.txt(112, 290, 'teste', {c:'tm', a:'start', s:0})}${K.rect(150, 282, 14, 9, {c:'solid', s:0, n:4})}
      ${K.edge([[312, 74], [346, 74]], {s:3})}${K.edge([[312, 212], [346, 212]], {s:3})}
      ${K.box({x:346, y:12, w:130, h:124, s:3, n:3})}${K.grid({x:372, y:34, vals:G(R.Ex), cw:15, ch:10.4, s:3, n:1, hot:[3]})}
      ${K.txt(411, 26, 'erros da expansiva', {c:'t2', s:3})}${K.txt(417, 129, 'horizonte $h$ →', {c:'tm', s:3})}${K.txt(359, 78, '$k$', {c:'tm', s:3})}
      ${K.box({x:346, y:150, w:130, h:124, s:3, n:3, badge:false})}${K.grid({x:372, y:172, vals:G(R.Ed), cw:15, ch:10.4, s:3, n:2, hot:[3]})}
      ${K.txt(411, 164, 'erros da deslizante', {c:'t2', s:3})}${K.txt(417, 267, 'horizonte $h$ →', {c:'tm', s:3})}${K.txt(359, 216, '$k$', {c:'tm', s:3})}
      ${K.edge([[476, 74], [504, 74], [504, 128], [530, 128]], {s:4, lbl:'média', lp:[500, 66]})}${K.edge([[476, 212], [504, 212], [504, 160], [530, 160]], {s:4, lbl:'média', lp:[500, 226]})}
      ${K.box({x:530, y:72, w:140, h:144, s:4, n:4})}
      ${K.txt(600, 92, 'MASE médio', {c:'t1', s:4})}
      ${[['expansiva', R.tx, 1], ['deslizante', R.td, 2], ['ingênuo', R.tn, 0]].map(([t, v, n], i) => `${K.txt(542, 112 + i * 34, t, {c:'t2', a:'start', s:4})}${K.rect(542, 117 + i * 34, bx(v), 10, {c:'solid', s:4, n, hot:[4]})}${K.txt(660, 126 + i * 34, nf(v, 2), {c:'tmb', a:'end', s:4, n})}`).join('')}`;
  },
  chart(R){
    const seg = (F, s, n, lab) => F.map((f, i) => ({type:'line', data:f, x0:R.O[i], s, n, w:2.1, label:i ? undefined : lab}));
    const po = o => R.O.map((t, i) => [t + 2.5, o[i]]);
    return {
      W:520, H:300, x:[30, R.n - 1], xlabel:'mês',
      panels:[
        {h:.6, ylabel:'série e previsões', layers:[
          {type:'line', data:R.y.slice(30), x0:30, s:0, n:0, c:'obs', w:1.4, label:'observado'},
          {type:'region', from:R.O[0], to:R.O[0] + R.H - 1, s:0, n:0, hot:[0], c:'only'},
          {type:'vline', x:60, s:0, n:0, text:'muda a tendência'},
          ...seg(R.Fx, 1, 1, 'expansiva'), ...seg(R.Fd, 2, 2, 'deslizante')
        ]},
        {h:.4, zero:true, ylabel:'MASE por origem', layers:[
          {type:'line', pts:po(R.on), s:3, n:0, dash:true, label:'ingênuo sazonal'},
          {type:'line', pts:po(R.ox), s:3, n:1}, {type:'dots', pts:po(R.ox), s:3, n:1, c:'solid', r:2.8},
          {type:'line', pts:po(R.od), s:3, n:2}, {type:'dots', pts:po(R.od), s:3, n:2, c:'solid', r:2.8},
          {type:'hline', y:1, s:4, n:4}
        ]}
      ],
      readouts:[{label:'expansiva', v:R.tx, dec:2, s:4, n:1}, {label:'deslizante', v:R.td, dec:2, s:4, n:2}, {label:'ingênuo', v:R.tn, dec:2, s:4, n:0}]
    };
  }
});

/* =====================================================================
   Seleção de janela — viés, variância e detecção de quebra
   ===================================================================== */
LAB.add({
  id:'janela', ord:30, tipo:'base', fam:'val', apps:['financas', 'operacoes', 'macro'], topics:['window_concepts', 'training_window', 'optimal_window', 'drift_detection', 'refit_policy'],
  name:'Seleção de janela — quanto passado usar?',
  title:'Janela curta é ruidosa, janela longa carrega o regime antigo; o erro fora da amostra encontra o equilíbrio e um detector avisa a quebra',
  oque:'Escolha de quantas observações recentes entram no ajuste. O erro de previsão soma variância, que cai com a janela, e viés ao quadrado, que cresce quando a janela atravessa uma quebra.',
  quando:'Séries com mudanças de regime, política ou comportamento. Também para fixar a frequência de reajuste e o alarme que dispara um reajuste antecipado.',
  limite:'A janela ótima de ontem pode não ser a de amanhã: ela depende do tamanho e da data da quebra. Combinar previsões de várias janelas costuma ser mais seguro do que escolher uma.',
  exec:'real',
  execNote:'Série sintética de 220 dias com salto de nível no dia 130. O modelo é a média móvel de $W$ dias, avaliada um passo à frente nos últimos 60 dias para cada $W$ de 2 a 150. O detector é o Page-Hinkley, com limiar fixo, aplicado aos erros da janela longa.',
  summary:'A curva de erro tem um vale: antes dele sobra ruído, depois dele entra o regime antigo. O detector acusou a quebra poucos dias depois, sinal para recomeçar a janela.',
  run(){
    const n = 220, B = 130, T0 = 160, e = M.noise(n, 8, 1), y = e.map((v, t) => 10 + v + (t >= B ? 2.2 : 0)), c = [0]; y.forEach(v => c.push(c[c.length - 1] + v));
    const mm = (t, W) => { const a = Math.max(0, t - W); return (c[t] - c[a]) / (t - a); };
    const Ws = M.range(149, 2), mse = Ws.map(W => M.mean(M.range(n - T0, T0).map(t => sq(y[t] - mm(t, W)))));
    const vr = Ws.map(W => 1 / W), v2 = Ws.map(W => M.mean(M.range(n - T0, T0).map(t => sq(2.2 * Math.max(0, W - (t - B)) / Math.min(W, t)))));
    const i = mse.indexOf(Math.min(...mse)), Wo = Ws[i], WC = 5, WL = 150, fx = W => M.range(n - 20, 20).map(t => mm(t, W));
    const ph = Array(20).fill(null); let s = 0, mn = 0, al = null; const lim = 14, del = .25;
    for (let t = 20; t < n; t++){ const er = y[t] - mm(t, WL); s += er - del; mn = Math.min(mn, s); ph.push(s - mn); if (al == null && s - mn > lim) al = t; }
    return {n, B, T0, y, Ws, mse, vr, v2, Wo, Wi:i, WC, WL, fc:fx(WC), fo:fx(Wo), fl:fx(WL), eC:mse[Ws.indexOf(WC)], eO:mse[i], eL:mse[Ws.indexOf(WL)], ph:ph.map(v => v == null ? null : Math.min(v, 40)), lim, al, atraso:al == null ? NaN : al - B};
  },
  steps:[
    {t:'A pergunta', d:'quanto passado usar?', cap:'A série salta de nível no dia 130. O histórico inteiro mistura dois regimes; só o trecho recente fala do presente.',
     live:R => `\\bar y_{1..130}=${tn(M.mean(R.y.slice(0, R.B)), 1)},\\quad\\bar y_{131..220}=${tn(M.mean(R.y.slice(R.B)), 1)}`},
    {t:'Janelas candidatas', d:'$W$ curta e longa', cap:'A janela de 5 dias persegue cada oscilação. A de 150 é estável, mas demora meses para acreditar no novo nível.',
     live:R => `\\text{EQM}(W=${R.WC})=${tn(R.eC, 2)},\\quad\\text{EQM}(W=${R.WL})=${tn(R.eL, 2)}`},
    {t:'Viés e variância', d:'$\\sigma^2/W$ contra viés²', cap:'A variância da média cai com 1/W. O viés aparece quando a janela alcança dados anteriores à quebra, e cresce depressa a partir daí.',
     live:R => `W=${R.WL}:\\;\\text{variância}=${tn(1 / R.WL, 3)},\\;\\text{viés}^2=${tn(R.v2[R.v2.length - 1], 2)}`},
    {t:'Janela ótima', d:'mínimo do erro', cap:'O erro um passo à frente, medido fora da amostra para cada W, tem um vale. É a janela que melhor equilibra os dois lados nesta série.',
     live:R => `W^{*}=${R.Wo},\\quad\\text{EQM}(W^{*})=${tn(R.eO, 2)}\\quad(\\text{ruído irredutível}\\approx1)`},
    {t:'Detector de quebra', d:'Page-Hinkley', cap:'O detector acumula os erros da janela longa. Quando a soma se afasta do mínimo além do limiar, soa o alarme: hora de descartar o passado e recomeçar.',
     live:R => R.al == null ? '\\text{sem alarme}' : `\\text{alarme no dia }${R.al},\\quad${R.atraso}\\text{ dias depois da quebra}`}
  ],
  live:R => `W^{*}=${R.Wo},\\quad\\text{EQM}:\\;${tn(R.eC, 2)}\\;(W=${R.WC}),\\;${tn(R.eO, 2)}\\;(W^{*}),\\;${tn(R.eL, 2)}\\;(W=${R.WL})`,
  formula:[
    [[0, 'y_t=\\mu_1+\\delta\\,\\mathbf 1(t\\ge t_b)+\\varepsilon_t'], '\\qquad', [1, '\\hat y_{t+1}=\\dfrac1W\\textstyle\\sum_{i=0}^{W-1}y_{t-i}'], '\\qquad', [2, '\\text{EQM}(W)=\\sigma^2+\\dfrac{\\sigma^2}{W}+\\text{viés}^2(W)']],
    [[3, 'W^{*}=\\arg\\min_W\\;\\text{EQM}(W)'], '\\qquad', [4, 'PH_t=S_t-\\min_{i\\le t}S_i>\\lambda,\\quad S_t=\\textstyle\\sum_{i\\le t}(e_i-\\kappa)']]
  ],
  diagram(K, R){
    const X = t => 20 + t / R.n * 252, top = 1.2, U = {x:356, y:34, w:182, h:112}, uy = v => f1(U.y + U.h - Math.min(v, top) / top * U.h), ux = W => f1(U.x + (W - 2) / 148 * U.w), exc = R.mse.map(v => clamp(v - 1, 0, top));
    return `
      ${quadro(10, 12, 272, 112, 'série com quebra no dia 130', 0, 0)}
      ${K.spark({x:20, y:22, w:252, h:70, data:R.y, s:0, n:0})}
      ${K.line(f1(X(R.B)), 20, f1(X(R.B)), 96, {c:'dsh', s:0, n:0, hot:[0]})}
      ${K.edge([[146, 124], [146, 146]], {s:1})}
      ${K.box({x:10, y:146, w:272, h:128, s:1, n:1})}
      ${K.txt(146, 164, 'que trecho entra na média?', {c:'t1', s:1})}
      ${[[R.WL, 'longa: 150', 1, 178], [R.Wo, `ótima: ${R.Wo}`, 3, 208], [R.WC, 'curta: 5', 1, 238]].map(([W, t, s, y]) => `${K.rect(20, y, 252, 12, {s, n:s, style:'fill-opacity:.35;stroke-opacity:.4'})}${K.rect(f1(X(R.n - W)), y, f1(X(R.n) - X(R.n - W)), 12, {c:'solid', s, n:s, hot:[s]})}${K.txt(22, y + 23, t, {c:'tm', a:'start', s, n:s})}`).join('')}
      ${K.line(f1(X(R.B)), 174, f1(X(R.B)), 264, {c:'dsh', s:1})}
      ${K.edge([[282, 90], [340, 90]], {s:2, lbl:'erro', lp:[311, 82]})}
      ${K.box({x:340, y:12, w:214, h:168, s:2, n:2})}
      ${K.txt(447, 28, 'erro acima do ruído', {c:'t1', s:2})}
      ${K.line(U.x, U.y + U.h, U.x + U.w, U.y + U.h, {s:2})}
      ${K.curve(K.sv(R.vr.map(v => Math.min(v, top)), Object.assign({lo:0, hi:top}, U)), {s:2, n:0, hot:[2], c:'thin'})}
      ${K.curve(K.sv(R.v2.map(v => v > top ? null : v), Object.assign({lo:0, hi:top}, U)), {s:2, n:1, hot:[2], c:'thin'})}
      ${K.curve(K.sv(exc, Object.assign({lo:0, hi:top}, U)), {s:3, n:3})}
      ${K.circle(ux(R.Wo), uy(exc[R.Wi]), 4.2, {c:'solid', s:3, n:3, hot:[3]})}
      ${K.txt(ux(R.Wo), uy(exc[R.Wi]) - 12, `W* = ${R.Wo}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.txt(U.x, 160, 'W curta', {c:'tm', a:'start', s:2})}${K.txt(U.x + U.w, 160, 'W longa', {c:'tm', a:'end', s:2})}
      ${K.txt(U.x, 173, 'variância', {c:'tc', a:'start', s:2, n:0})}${K.txt(U.x + U.w, 173, 'viés²', {c:'tc', a:'end', s:2, n:1})}
      ${K.edge([[554, 90], [576, 90]], {s:3})}
      ${K.box({x:576, y:60, w:94, h:60, t:`usa W = ${R.Wo}`, sub:'até novo alarme', s:3, n:3, badge:false})}
      ${K.edge([[282, 230], [340, 230]], {s:4, lbl:'erros $e_t$', lp:[311, 222]})}
      ${quadro(340, 194, 214, 86, 'Page-Hinkley', 4, 4)}
      ${K.spark({x:352, y:204, w:190, h:46, data:R.ph.map(v => v ?? 0), lo:0, hi:40, s:4, n:4})}
      ${K.line(350, f1(250 - R.lim / 40 * 46), 544, f1(250 - R.lim / 40 * 46), {c:'dsh', s:4, n:4, hot:[4]})}
      ${K.edge([[554, 237], [576, 237]], {s:4})}
      ${K.box({x:576, y:207, w:94, h:60, t:'alarme', sub:R.al == null ? 'não soou' : `dia ${R.al}`, s:4, n:4, badge:false})}
      ${K.edge([[623, 207], [623, 120]], {s:4, lbl:'recomeça', lp:[648, 168]})}`;
  },
  chart(R){
    return {
      W:520, H:300, x:[20, R.n - 1], xlabel:'dia',
      panels:[
        {h:.66, ylabel:'nível previsto', layers:[
          {type:'dots', data:R.y.slice(20), x0:20, s:0, n:0, c:'obs', r:1.5, label:'observado'},
          {type:'vline', x:R.B, s:0, n:0, text:'quebra', a:'end'},
          {type:'region', from:R.T0, to:R.n - 1, s:2, n:2, text:'trecho de avaliação'},
          {type:'line', data:R.fc, x0:20, s:1, n:0, w:1.2, label:'W = 5'},
          {type:'line', data:R.fl, x0:20, s:1, n:1, w:2.2, label:'W = 150'},
          {type:'line', data:R.fo, x0:20, s:3, n:3, hot:[3], w:2.6, label:`W* = ${R.Wo}`}
        ]},
        {h:.34, y:[0, 42], ylabel:'Page-Hinkley', layers:[
          {type:'line', data:R.ph, s:4, n:4, hot:[4], label:'detector'},
          {type:'hline', y:R.lim, s:4, n:4, text:'limiar λ'},
          ...(R.al == null ? [] : [{type:'vline', x:R.al, s:4, n:4, a:'end', text:'alarme'}])
        ]}
      ],
      readouts:[{label:'$W^{*}$', v:R.Wo, dec:0, s:3}, {label:'EQM($W^{*}$)', v:R.eO, dec:2, s:3}, {label:'EQM(150)', v:R.eL, dec:2, s:1}]
    };
  }
});
})();
