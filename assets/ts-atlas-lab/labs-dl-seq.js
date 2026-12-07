/* Laboratório · Deep learning: recorrentes e convolucionais
   Exemplar de referência: LSTM (célula com portas), com passada real da célula sobre a série
   e cabeça densa treinada por mínimos quadrados. */
(function(){
'use strict';
const {K, M, tn} = LAB;

/* série horária de carga com ciclo diário, efeito de fim de semana e ruído AR(1) (reutilizável) */
function cargaHoraria(N = 360, seed = 3){
  const r = M.rng(seed), y = []; let u = 0;
  for (let t = 0; t < N; t++){
    const h = t % 24, d = Math.floor(t / 24) % 7;
    let b = 100 + 18 * Math.exp(-(((h - 9) / 2.5) ** 2)) + 22 * Math.exp(-(((h - 19) / 2.2) ** 2)) - 10 * Math.exp(-(((h - 3) / 3) ** 2));
    if (d >= 5) b *= .82;
    u = .6 * u + 2.2 * M.randn(r); y.push(b + u + .02 * t);
  }
  return y;
}
LAB.cargaHoraria = cargaHoraria;

/* ===================================================================
   LSTM — célula de memória com portas
   =================================================================== */
LAB.add({
  id:'lstm', ord:20, tipo:'dl', fam:'rnn', apps:['energia','demanda','operacoes'], topics:['lstm'],
  name:'LSTM — célula de memória com portas',
  title:'Long Short-Term Memory: esquecer, gravar e mostrar, hora a hora, e uma cabeça densa para as 24 h',
  oque:'Rede recorrente cuja célula carrega um estado de memória $c_t$ que atravessa o tempo quase sem alteração; três portas sigmoides decidem o que esquecer, o que gravar e o que mostrar.',
  quando:'Séries longas com dependências não lineares e defasagens relevantes, muitas séries relacionadas (modelo global) e dados suficientes para treino supervisionado.',
  limite:'Sensível à escala, à semente e aos hiperparâmetros; com pouco histórico raramente supera um sazonal ingênuo ou um ETS bem ajustado.',
  exec:'hibrida',
  execNote:'A célula roda de verdade, hora a hora, com <b>32 unidades</b> e pesos recorrentes fixos (sorteados; a semente é escolhida no dia de validação). Só a <b>cabeça densa</b> é treinada aqui, por mínimos quadrados com ridge: é a abordagem de reservatório. As curvas de baixo são as portas reais da unidade mais ativa.',
  summary:'A janela entra hora a hora; as portas regulam a memória $c_t$, que resume o ciclo diário; a cabeça densa lê o último estado e emite as 24 horas de uma vez, sem realimentar erros.',
  run(){
    const N = 432, T = 408, H = 24, Hd = 32, y = cargaHoraria(N, 3);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const sig = M.sigmoid;
    const forward = seed => {
      const r = M.rng(seed), U = () => r() * 2 - 1;
      const mk = (bias) => Array.from({length:Hd}, () => ({wx:U() * .8, wh:Array.from({length:Hd}, () => U() * .3 / Math.sqrt(Hd) * 2), b:bias}));
      const Wf = mk(1), Wi = mk(0), Wc = mk(0), Wo = mk(0);
      let h = Array(Hd).fill(0), c = Array(Hd).fill(0); const S = [], G = [];
      for (let t = 0; t < N; t++){
        const pre = W => W.map(w => w.wx * x[t] + M.dot(w.wh, h) + w.b);
        const f = pre(Wf).map(sig), i = pre(Wi).map(sig), cc = pre(Wc).map(Math.tanh), o = pre(Wo).map(sig);
        c = c.map((v, k) => f[k] * v + i[k] * cc[k]); h = c.map((v, k) => o[k] * Math.tanh(v));
        S.push([1, ...h, ...c]); G.push({f, i, cc, o, c:c.slice(), h:h.slice()});
      }
      return {S, G};
    };
    const fitHead = (S, end) => {
      const rows = []; for (let t = 48; t < end - H; t++) rows.push(t);
      const X = rows.map(t => S[t]), p = X[0].length, A = Array.from({length:p}, () => Array(p).fill(0));
      X.forEach(row => { for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) A[a][b] += row[a] * row[b]; });
      for (let a = 0; a < p; a++) A[a][a] += .01;
      return Array.from({length:H}, (_, h) => { const b = Array(p).fill(0); rows.forEach((t, j) => { for (let a = 0; a < p; a++) b[a] += X[j][a] * x[t + 1 + h]; }); return M.solve(A, b); });
    };
    const predict = (S, B, t) => B.map(b => M.dot(b, S[t]) * sd + mu);
    let best = null;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]){
      const F = forward(seed), Bv = fitHead(F.S, T - H), pv = predict(F.S, Bv, T - H - 1), mv = M.mae(pv, y.slice(T - H, T));
      if (!best || mv < best.mv) best = {seed, F, mv};
    }
    const {S, G} = best.F, B = fitHead(S, T), fc = predict(S, B, T - 1);
    const test = y.slice(T, T + H), snaive = y.slice(T - 24, T), mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    let ku = 0, kv = -1; for (let k = 0; k < Hd; k++){ const v = M.sd(G.slice(T - 96, T).map(g => g.c[k])); if (v > kv){ kv = v; ku = k; } }
    const g = G[T - 1], gp = G[T - 2], mean = a => M.mean(a);
    const unit = key => G.map((q, t) => t >= T - 96 && t < T ? q[key][ku] : null);
    return {N, T, H, Hd, y, x, fc, test, snaive, mae, maeN, seed:best.seed, ku, g, gp, xT:x[T - 1],
      fM:mean(g.f), iM:mean(g.i), oM:mean(g.o), uf:unit('f'), ui:unit('i'), uc:unit('c'), uh:unit('h')};
  },
  steps:[
    {t:'Entrada', d:'janela e estado anterior', cap:'Cada hora da janela entra padronizada (média e desvio do treino) e é concatenada ao estado oculto da hora anterior: é esse vetor que alimenta as quatro portas.',
     live:R => `x_T=\\dfrac{y_T-\\bar y}{s}=${tn(R.xT, 3)},\\quad [h_{T-1},x_T]\\in\\mathbb R^{${R.Hd + 1}}`},
    {t:'Esquecer', d:'porta $f_t$', cap:'A porta de esquecimento, entre 0 e 1, multiplica a memória anterior. Perto de 1 a memória passa intacta; perto de 0 é apagada. O viés inicial +1 favorece lembrar.',
     live:R => `f_T^{(${R.ku + 1})}=\\sigma(\\cdot)=${tn(R.g.f[R.ku], 3)},\\quad \\bar f_T=${tn(R.fM, 3)}`},
    {t:'Gravar', d:'porta $i_t$ e candidato', cap:'A porta de entrada decide quanto do candidato tanh será gravado; o produto dos dois é a informação nova da hora.',
     live:R => `i_T=${tn(R.g.i[R.ku], 3)},\\;\\tilde c_T=${tn(R.g.cc[R.ku], 3)}\\;\\Rightarrow\\; i_T\\tilde c_T=${tn(R.g.i[R.ku] * R.g.cc[R.ku], 3)}`},
    {t:'Memória', d:'estado $c_t$', cap:'A nova memória é a soma do que foi mantido com o que foi gravado. Essa rodovia aditiva é o que deixa o gradiente atravessar centenas de passos sem desaparecer.',
     live:R => `c_T=${tn(R.g.f[R.ku], 3)}\\cdot${tn(R.gp.c[R.ku], 3)}+${tn(R.g.i[R.ku], 3)}\\cdot${tn(R.g.cc[R.ku], 3)}=${tn(R.g.c[R.ku], 3)}`},
    {t:'Mostrar', d:'porta $o_t$ e $h_t$', cap:'A porta de saída filtra a memória comprimida por tanh e produz o estado oculto, que segue para a próxima hora e, na última, para a cabeça densa.',
     live:R => `h_T=o_T\\tanh(c_T)=${tn(R.g.o[R.ku], 3)}\\cdot\\tanh(${tn(R.g.c[R.ku], 3)})=${tn(R.g.h[R.ku], 3)}`},
    {t:'Cabeça densa', d:'24 horas de uma vez', cap:'O último estado alimenta uma camada linear com 24 saídas, uma por hora do dia seguinte (estratégia MIMO): nenhum erro de uma hora contamina a seguinte.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\dots,\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{LSTM}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad${R.mae < R.maeN ? `(${tn(100 * (1 - R.mae / R.maeN), 0)}\\%\\text{ menor})` : '\\text{(a régua sazonal vence neste dia)}'}`,
  formula:[
    [[0, '[h_{t-1},\\,x_t]'], '\\;\\to\\;', [1, 'f_t=\\sigma(W_f[h_{t-1},x_t]+b_f)'], '\\quad', [2, 'i_t=\\sigma(W_i[\\cdot]+b_i),\\;\\; \\tilde c_t=\\tanh(W_c[\\cdot]+b_c)']],
    [[3, 'c_t=f_t\\odot c_{t-1}+i_t\\odot\\tilde c_t'], '\\quad', [4, 'o_t=\\sigma(W_o[\\cdot]+b_o),\\;\\; h_t=o_t\\odot\\tanh(c_t)'], '\\quad', [5, '\\hat y_{T+1:T+24}=W_d\\,[1,h_T,c_T]']]
  ],
  diagram(K, R){
    const win = R.x.slice(R.T - 48, R.T), f1 = LAB.f1;
    const tail = R.y.slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc) - 2, hi = Math.max(...tail, ...R.fc) + 2;
    return `
      ${K.plate({x:126, y:14, w:390, h:276, label:`célula LSTM · ${R.Hd} unidades · repetida a cada hora`, s:0})}
      ${K.txt(52, 84, 'janela $x_{t-47…t}$', {c:'t1', s:0})}
      ${K.box({x:8, y:92, w:90, h:84, s:0, n:0})}
      ${K.bars({x:14, y:100, w:78, h:68, data:win, signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[98, 134], [112, 134], [112, 262], [150, 262]], {s:0})}
      ${K.edge([[150, 262], [470, 262]], {s:0, noarrow:true, flow:false, hot:[0]})}
      ${K.txt(318, 282, '$[h_{t-1},\\,x_t]$ alimenta as quatro portas', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.edge([[134, 56], [184, 56]], {s:1, n:3, hot:[1, 3]})}
      ${K.txt(140, 46, '$c_{t-1}$', {c:'tmb', a:'start', s:1, n:3, hot:[3]})}
      ${K.op({x:196, y:56, t:'×', s:1, n:1})}
      ${K.edge([[196, 262], [196, 232]], {s:1})}
      ${K.box({x:172, y:196, w:48, h:36, t:'σ', sub:'esquecer', s:1, n:1})}
      ${K.gate({x:224, y:196, h:36, w:7, v:R.fM, s:1, n:1})}
      ${K.edge([[196, 196], [196, 68]], {s:1})}
      ${K.edge([[208, 56], [326, 56]], {s:3, n:3})}
      ${K.edge([[276, 262], [276, 232]], {s:2})}
      ${K.box({x:252, y:196, w:48, h:36, t:'σ', sub:'gravar', s:2, n:2})}
      ${K.gate({x:236, y:196, h:36, w:7, v:R.iM, s:2, n:2, hot:[2]})}
      ${K.edge([[338, 262], [338, 232]], {s:2})}
      ${K.box({x:310, y:196, w:56, h:36, t:'tanh', sub:'candidato', s:2, n:2, badge:false})}
      ${K.edge([[276, 196], [276, 140], [326, 140]], {s:2})}
      ${K.edge([[338, 196], [338, 152]], {s:2})}
      ${K.op({x:338, y:140, t:'×', s:2, n:2})}
      ${K.edge([[338, 128], [338, 68]], {s:2})}
      ${K.op({x:338, y:56, t:'+', s:3, n:3})}
      ${K.edge([[350, 56], [508, 56]], {s:3})}
      ${K.txt(500, 46, '$c_t$', {c:'tmb', a:'end', s:3, n:3, hot:[3]})}
      ${K.edge([[434, 262], [434, 232]], {s:4})}
      ${K.box({x:410, y:196, w:48, h:36, t:'σ', sub:'mostrar', s:4, n:4})}
      ${K.gate({x:462, y:196, h:36, w:7, v:R.oM, s:4, n:4, hot:[4]})}
      ${K.edge([[434, 56], [434, 84]], {s:4})}
      ${K.box({x:408, y:84, w:52, h:24, t:'tanh', s:4, n:4, rx:6, badge:false})}
      ${K.edge([[434, 108], [434, 128]], {s:4})}
      ${K.edge([[434, 196], [434, 152]], {s:4})}
      ${K.op({x:434, y:140, t:'×', s:4, n:4})}
      ${K.edge([[446, 140], [524, 140], [524, 95], [540, 95]], {s:4, n:4, hot:[4, 5], lbl:'$h_t$', lp:[488, 132]})}
      ${K.txt(486, 166, 'volta como $h_{t-1}$', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.box({x:540, y:70, w:132, h:50, t:'Dense · ridge', sub:'$[1,h_T,c_T]$ → 24 saídas', s:5, n:5})}
      ${K.edge([[606, 120], [606, 148]], {s:5})}
      ${K.box({x:540, y:148, w:132, h:96, s:5, n:5, badge:false})}
      ${K.txt(606, 164, '$ŷ_{T+1…T+24}$', {c:'tc', s:5, n:5})}
      ${K.spark({x:548, y:172, w:58, h:62, data:tail, lo, hi, s:5, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:606, y:172, w:58, h:62, lo, hi}), {s:5, n:5})}
      ${K.line(606, 170, 606, 238, {s:5, c:'dsh'})}
      ${K.txt(606, 262, 'sem realimentação', {c:'tm', s:5, n:5, hot:[5]})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[T - 96, R.N - 1], xlabel:'hora',
      xticks:[0, 24, 48, 72, 96, 119].map(v => [T - 96 + v, v === 96 ? 'origem' : (v < 96 ? '−' + (96 - v) + ' h' : '+24 h')]),
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.66, ylabel:'carga (MW)', layers:[
          {type:'line', pts:R.y.slice(T - 96, T).map((v, i) => [T - 96 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.snaive, x0:T, s:5, n:5, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.4, label:'LSTM', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.34, ylabel:`portas da unidade ${R.ku + 1}`, layers:[
          {type:'line', data:R.uf, s:1, n:1, w:1.3, hot:[1], c:'only', label:'$f_t$'},
          {type:'line', data:R.ui, s:2, n:2, w:1.3, hot:[2], c:'only', label:'$i_t$'},
          {type:'line', data:R.uc, s:3, n:3, w:1.6, hot:[3], label:'$c_t$'},
          {type:'line', data:R.uh, s:4, n:4, w:1.3, hot:[4], label:'$h_t$'}
        ]}
      ],
      readouts:[
        {label:'$\\bar f_T$', v:R.fM, dec:2, s:1, n:1},
        {label:'MAE LSTM', v:R.mae, dec:2, s:5, n:5},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   Utilidades comuns às redes abaixo: pesos fixos sorteados (reservatório),
   cabeça ridge com várias saídas e seleção de semente/λ na validação
   =================================================================== */
/* produto interno com laço simples (mais rápido que reduce nos laços quentes) */
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const U1 = r => r() * 2 - 1;
const randM = (r, a, b, sc) => Array.from({length:a}, () => Array.from({length:b}, () => U1(r) * sc));
const randV = (r, a, sc, c = 0) => Array.from({length:a}, () => c + U1(r) * sc);
const mv = (W, v) => W.map(row => dot(row, v));
const relu = v => v > 0 ? v : 0;
/* norma espectral (maior valor singular) por iteração de potência em WᵀW */
function specNorm(W, it = 60){
  const m = W.length, n = W[0].length; let v = Array(n).fill(1 / Math.sqrt(n)), s = 0;
  for (let k = 0; k < it; k++){
    const u = mv(W, v), w = Array(n).fill(0);
    for (let i = 0; i < m; i++){ const Wi = W[i], ui = u[i]; for (let j = 0; j < n; j++) w[j] += Wi[j] * ui; }
    const nw = Math.hypot(...w) || 1; s = Math.sqrt(nw); v = w.map(z => z / nw);
  }
  return s;
}
const scaleTo = (W, rho) => { const k = rho / specNorm(W); return W.map(row => row.map(v => v * k)); };
/* raio espectral pela taxa média de crescimento de ‖Wᵏv‖ (vale também para autovalores complexos) */
function specRad(W){ const r = M.rng(99); let v = W.map(() => U1(r)), acc = 0; for (let k = 0; k < 300; k++){ v = mv(W, v); const n = Math.hypot(...v) || 1e-12; if (k >= 100) acc += Math.log(n); v = v.map(z => z / n); } return Math.exp(acc / 200); }
const scaleRad = (W, rho) => { const k = rho / specRad(W); return W.map(row => row.map(v => v * k)); };
/* calendário horário: 2 harmônicos da hora do dia e o dia da semana */
const calH = t => { const a = 2 * Math.PI * (t % 24) / 24, d = 2 * Math.PI * Math.floor(t / 24) / 7; return [Math.sin(a), Math.cos(a), Math.sin(2 * a), Math.cos(2 * a), Math.sin(d), Math.cos(d)]; };
/* avaliação em várias origens com a cabeça fixa: MAE do modelo e do sazonal ingênuo de período m */
function rollEval(F, B, y, mu, sd, origins, H, m){
  let e = 0, eN = 0; const per = [], perN = [];
  origins.forEach(o => { const p = predM(B, F(o)); let d = 0, dN = 0; for (let h = 0; h < H; h++){ d += Math.abs(p[h] * sd + mu - y[o + 1 + h]); dN += Math.abs(y[o + 1 + h - m * Math.ceil((h + 1) / m)] - y[o + 1 + h]); } e += d; eN += dN; per.push(d / H); perN.push(dN / H); });
  const n = origins.length * H; return {mae:e / n, maeN:eN / n, per, perN};
}
/* ridge com várias saídas: gram() acumula XᵀX e XᵀY uma vez; solveG() resolve para um λ (1ª coluna sem penalidade) */
function gram(X, Y){
  const p = X[0].length, H = Y[0].length, A = Array.from({length:p}, () => Array(p + H).fill(0));
  for (let j = 0; j < X.length; j++){
    const x = X[j], y = Y[j];
    for (let a = 0; a < p; a++){ const xa = x[a]; if (!xa) continue; const Aa = A[a]; for (let b = a; b < p; b++) Aa[b] += xa * x[b]; for (let h = 0; h < H; h++) Aa[p + h] += xa * y[h]; }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) A[a][b] = A[b][a];
  return {A, p, H};
}
function solveG(G, lam){
  const {p, H} = G, A = G.A.map(r => r.slice());
  for (let a = 1; a < p; a++) A[a][a] += lam;
  for (let c = 0; c < p; c++){
    let q = c; for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[q][c])) q = r;
    [A[c], A[q]] = [A[q], A[c]]; const d = A[c][c] || 1e-12, Ac = A[c];
    for (let r = 0; r < p; r++){ if (r === c) continue; const Ar = A[r], f = Ar[c] / d; if (!f) continue; for (let k = c; k < p + H; k++) Ar[k] -= f * Ac[k]; }
  }
  return Array.from({length:H}, (_, h) => A.map((row, i) => row[p + h] / (row[i] || 1e-12)));
}
const ridgeM = (X, Y, lam = .01) => solveG(gram(X, Y), lam);
const predM = (B, f) => B.map(b => dot(b, f));
const zstd = (y, T) => { const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)); return {mu, sd, x:y.map(v => (v - mu) / sd)}; };
const hod = t => [Math.sin(2 * Math.PI * (t % 24) / 24), Math.cos(2 * Math.PI * (t % 24) / 24)];
const dow = t => [Math.sin(2 * Math.PI * (t % 7) / 7), Math.cos(2 * Math.PI * (t % 7) / 7)];
const LAMS = [.01, .1, 1];
/* cabeça MIMO many-to-one: features F(t) da origem t → alvos x[t+1 … t+H] */
function gramMIMO(F, x, from, end, H, keep = null){ const X = [], Y = []; for (let t = from; t + H < end; t++){ if (keep && !keep(t)) continue; X.push(F(t)); Y.push(x.slice(t + 1, t + 1 + H)); } return gram(X, Y); }
/* validação: ajusta com alvos anteriores a end − nv·H e mede o MAE (escala padronizada) em nv origens seguidas
   (keep opcional: só as origens t com keep(t), p.ex. a hora fixa de emissão) */
function valMIMO(F, x, from, end, H, nv = 3, keep = null){
  const G = gramMIMO(F, x, from, end - nv * H, H, keep);
  return LAMS.map(lam => { const B = solveG(G, lam); let e = 0; for (let k = 0; k < nv; k++){ const o = end - H - 1 - k * H, p = predM(B, F(o)); for (let h = 0; h < H; h++) e += Math.abs(p[h] - x[o + 1 + h]); } return {lam, e:e / (nv * H)}; });
}
/* sazonal ingênuo de período m para H passos a partir da origem T */
const snaiveOf = (y, T, H, m) => Array.from({length:H}, (_, h) => y[T - m + (h % m)]);
/* aresta ortogonal com "ponte" (salto semicircular) onde cruza outro fio sem conexão, como em desenho técnico */
function edgeHop(pts, hops, o = {}){
  const f = LAB.f1, s = o.s || 0, n = o.n !== undefined ? o.n : s, hot = o.hot !== undefined ? o.hot : [n], rr = 7, hr = 5;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++){
    const a = pts[i - 1], b = pts[i];
    if (a[1] === b[1]){
      const dir = Math.sign(b[0] - a[0]);
      hops.filter(h => h[1] === a[1] && (h[0] - a[0]) * (h[0] - b[0]) < 0).sort((u, v) => (u[0] - v[0]) * dir)
        .forEach(h => { d += ` L${f(h[0] - dir * hr)} ${f(h[1])} A${hr} ${hr} 0 0 ${dir > 0 ? 1 : 0} ${f(h[0] + dir * hr)} ${f(h[1])}`; });
    }
    if (i === pts.length - 1){ d += ` L${f(b[0])} ${f(b[1])}`; break; }
    const c = pts[i + 1], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(rr, l1 / 2, l2 / 2);
    d += ` L${f(b[0] - (b[0] - a[0]) / l1 * r)} ${f(b[1] - (b[1] - a[1]) / l1 * r)} Q${f(b[0])} ${f(b[1])} ${f(b[0] + (c[0] - b[0]) / l2 * r)} ${f(b[1] + (c[1] - b[1]) / l2 * r)}`;
  }
  const e = pts[pts.length - 1], q = pts[pts.length - 2], ang = Math.atan2(e[1] - q[1], e[0] - q[0]), L = 7.5, W = 3.6;
  const ah = `<polygon class="ah" points="${f(e[0])},${f(e[1])} ${f(e[0] - L * Math.cos(ang) + W * Math.sin(ang))},${f(e[1] - L * Math.sin(ang) - W * Math.cos(ang))} ${f(e[0] - L * Math.cos(ang) - W * Math.sin(ang))},${f(e[1] - L * Math.sin(ang) + W * Math.cos(ang))}"/>`;
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const pt = `<circle class="pt" r="3.1"><animateMotion dur="${Math.max(1.1, len / 85).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>`;
  const lbl = o.lbl ? `<text class="el" x="${o.lp[0]}" y="${o.lp[1]}" text-anchor="${o.la || 'middle'}">${LAB.tx(o.lbl)}</text>` : '';
  return `<g class="ed ${o.dash ? 'dsh' : ''}" data-s="${s}" data-h="${[].concat(hot).join(' ')}" style="--bc:${LAB.col(n)}"><path class="ln" pathLength="1" d="${d}"/>${ah}${pt}${lbl}</g>`;
}
/* rótulos do eixo x relativos à origem (−96 h … origem … +24 h) */
const relTicks = (T, back, fwd, stepB, unit) => { const out = []; for (let v = -back; v < 0; v += stepB) out.push([T + v, '−' + (-v) + ' ' + unit]); out.push([T, 'origem']); out.push([T + fwd - 1, '+' + fwd + ' ' + unit]); return out; };
/* série diária de vendas: perfil semanal multiplicativo, onda trimestral, tendência e ruído AR(1) */
function vendasDiarias(N = 308, seed = 4){
  const r = M.rng(seed), prof = [.93, .88, .9, .97, 1.12, 1.36, .84], y = []; let u = 0;
  for (let t = 0; t < N; t++){ u = .6 * u + .04 * M.randn(r); const lvl = 240 + .16 * t + 12 * Math.sin(2 * Math.PI * t / 91); y.push(lvl * prof[t % 7] * (1 + u)); }
  return y;
}

/* ===================================================================
   RNN simples (Elman) desenrolada no tempo + BPTT
   =================================================================== */
LAB.add({
  id:'rnn', ord:10, tipo:'dl', fam:'rnn', apps:['energia','operacoes'], topics:['rnn_basic','bptt'],
  name:'RNN simples — a célula tanh desenrolada no tempo',
  title:'Rede de Elman: a mesma célula aplicada hora a hora, uma cabeça densa para as 24 h e o gradiente que se apaga para trás',
  oque:'Rede recorrente em que um vetor de estado $h_t$ resume a história: a cada hora, a mesma função $\\tanh$ combina o estado anterior, via $W_{hh}$ (compartilhada no tempo), com a entrada nova.',
  quando:'Baseline didático e referência conceitual; dependências curtas, de dezenas de passos, com padrão local estável e poucas covariáveis.',
  limite:'Memória efetiva curta: o gradiente que liga $h_T$ a $h_t$ é um produto de Jacobianos e encolhe geometricamente. Dependências longas pedem LSTM, GRU, TCN ou atenção.',
  exec:'hibrida',
  execNote:'A recorrência roda de verdade, hora a hora, com <b>32 unidades</b> e pesos fixos sorteados ($W_{hh}$ reescalada para raio espectral $\\rho=0{,}95$; semente e ridge escolhidos em 3 dias de validação). Só a <b>cabeça densa</b> é treinada, por mínimos quadrados, e avaliada em 7 origens diárias fora do treino (o gráfico mostra a última). O painel de baixo traz a norma espectral real de $\\partial h_T/\\partial h_t$, o produto dos Jacobianos ao longo da trajetória.',
  summary:'A janela entra hora a hora; a mesma célula tanh atualiza o estado com os mesmos pesos; a cabeça densa lê o último estado e emite as 24 horas. Para trás, o gradiente cai pela metade em poucas horas: é a memória curta da RNN simples.',
  run(){
    const N = 600, Ttr = 432, H = 24, Hd = 32, RHO = .95, NO = 7, y = cargaHoraria(N, 8), {mu, sd, x} = zstd(y, Ttr);
    const net = seed => {
      const r = M.rng(seed), Wx = randM(r, Hd, 7, .9), Wh = scaleRad(randM(r, Hd, Hd, 1), RHO), b = randV(r, Hd, .2);
      let h = Array(Hd).fill(0); const S = [];
      for (let t = 0; t < N; t++){ const u = [x[t], ...calH(t)]; h = Wh.map((row, i) => Math.tanh(dot(row, h) + dot(Wx[i], u) + b[i])); S.push(h); }
      return {Wx, Wh, b, S};
    };
    let best = null;
    for (let seed = 1; seed <= 8; seed++){ const F = net(seed), f = t => [1, ...F.S[t]]; valMIMO(f, x, 48, Ttr, H).forEach(v => { if (!best || v.e < best.e) best = {e:v.e, lam:v.lam, seed, F}; }); }
    const {S, Wh, Wx, b} = best.F, feat = t => [1, ...S[t]], B = solveG(gramMIMO(feat, x, 48, Ttr, H), best.lam);
    const ev = rollEval(feat, B, y, mu, sd, Array.from({length:NO}, (_, j) => Ttr - 1 + 24 * j), H, 24), T = Ttr + 24 * (NO - 1);
    const fc = predM(B, feat(T - 1)).map(v => v * sd + mu), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 24);
    const mae = ev.mae, maeN = ev.maeN, maeD = M.mae(fc, test), maeND = M.mae(snaive, test), L1 = T - 1, K = 96, smax = specNorm(Wh);
    /* ∂h_{L1}/∂h_{L1−k} = J_{L1}·J_{L1−1}⋯J_{L1−k+1}, com J_j = diag(1 − h_j²)·W_hh */
    let P = Array.from({length:Hd}, (_, i) => Array.from({length:Hd}, (_, j) => +(i === j))); const gn = [1];
    for (let k = 1; k < K; k++){
      const D = S[L1 - k + 1].map(v => 1 - v * v);
      P = P.map(row => { const out = Array(Hd).fill(0); for (let c = 0; c < Hd; c++){ const v = row[c] * D[c]; if (!v) continue; const Wc = Wh[c]; for (let q = 0; q < Hd; q++) out[q] += v * Wc[q]; } return out; });
      gn.push(specNorm(P, 25));
    }
    const kh = gn.findIndex(v => v < .5);
    const sdU = Array.from({length:Hd}, (_, k) => M.sd(S.slice(T - 96, T).map(h => h[k]))), order = sdU.map((v, k) => [v, k]).sort((a, c) => c[0] - a[0]).map(q => q[1]);
    const ku = order[0], top8 = order.slice(0, 8);
    const strip = [3, 2, 1, 0].map(k => top8.map(u => (S[L1 - k][u] + 1) / 2));
    const uT = [x[L1], ...calH(L1)], rec = dot(Wh[ku], S[L1 - 1]), inp = dot(Wx[ku], uT), aT = rec + inp + b[ku];
    const uh = S.map((h, t) => t >= T - 96 && t < T ? h[ku] : null);
    return {N, T, Ttr, NO, H, Hd, RHO, smax, y, x, fc, test, snaive, mae, maeN, maeD, maeND, seed:best.seed, lam:best.lam, gn, kh, ku, strip, uT, rec, inp, bk:b[ku], aT, hT:S[L1][ku], uh,
      xs:[3, 2, 1, 0].map(k => x[L1 - k]), npar:Hd * (Hd + 7 + 1)};
  },
  steps:[
    {t:'Entrada', d:'carga e calendário', cap:'Cada hora entra como um vetor pequeno: a carga padronizada e o calendário (dois harmônicos da hora do dia e o dia da semana, covariáveis conhecidas). A janela é lida uma hora por vez.',
     live:R => `x_T=\\dfrac{y_T-\\bar y}{s}=${tn(R.uT[0], 3)},\\quad u_T=[x_T,\\,\\text{hora},\\,\\text{dia}]\\in\\mathbb R^{7}`},
    {t:'Célula tanh', d:'$h_t=\\tanh(\\cdot)$', cap:'A célula soma duas contribuições, o estado anterior multiplicado por $W_{hh}$ e a entrada multiplicada por $W_{xh}$, e comprime o resultado em $(-1,1)$ com a tangente hiperbólica.',
     live:R => `h_T^{(${R.ku + 1})}=\\tanh(${tn(R.rec, 2)}${R.inp < 0 ? '' : '+'}${tn(R.inp, 2)}${R.bk < 0 ? '' : '+'}${tn(R.bk, 2)})=\\tanh(${tn(R.aT, 2)})=${tn(R.hT, 3)}`},
    {t:'Desenrolar', d:'mesmos pesos em cada cópia', cap:'Desenrolada, a rede vira uma cadeia de cópias da mesma célula. O número de parâmetros não depende do comprimento da janela, porque $W_{hh}$ e $W_{xh}$ são compartilhadas por todas as horas.',
     live:R => `|\\theta_{\\text{célula}}|=H(H+d+1)=${R.Hd}\\cdot${R.Hd + 8}=${R.npar.toLocaleString('pt-BR').replace('.', '\\,')},\\quad \\rho(W_{hh})=${tn(R.RHO, 2)},\\;\\sigma_{\\max}(W_{hh})=${tn(R.smax, 2)}`},
    {t:'Cabeça densa', d:'24 horas de uma vez', cap:'O último estado alimenta uma camada linear com 24 saídas (estratégia MIMO). É a única parte treinada aqui, por mínimos quadrados com ridge, e é avaliada em 7 dias fora do treino.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\dots,\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}_{7\\text{ dias}}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(sazonal)}`},
    {t:'BPTT', d:'o gradiente decai', cap:'No treino por retropropagação através do tempo, o sinal de erro volta pela cadeia multiplicado a cada hora por $\\operatorname{diag}(1-h_j^2)W_{hh}$. A norma real desse produto cai pela metade em poucas horas, bem mais rápido que a taxa linear $\\rho^k$: a saturação da tanh também encolhe o gradiente.',
     live:R => `\\Big\\|\\tfrac{\\partial h_T}{\\partial h_{T-1}}\\Big\\|=${tn(R.gn[1], 2)},\\;\\Big\\|\\tfrac{\\partial h_T}{\\partial h_{T-6}}\\Big\\|=${tn(R.gn[6], 3)},\\;\\Big\\|\\tfrac{\\partial h_T}{\\partial h_{T-24}}\\Big\\|=${tn(R.gn[24], 4)}\\quad k_{1/2}=${R.kh}\\text{ h}`}
  ],
  live:R => `\\text{MAE}_{7\\text{ dias}}:\\;\\text{RNN}=${tn(R.mae, 2)},\\;\\text{sazonal}=${tn(R.maeN, 2)}\\quad\\text{meia-vida do gradiente}=${R.kh}\\text{ h}`,
  formula:[
    [[0, 'u_t=[x_t,\\,\\text{cal}_t]'], '\\quad', [1, 'h_t=\\tanh(W_{hh}h_{t-1}+W_{xh}u_t+b)'], '\\quad', [2, 'h_T=f_\\theta(\\cdots f_\\theta(f_\\theta(h_0,u_1),u_2)\\cdots,u_T)']],
    [[3, '\\hat y_{T+1:T+24}=W_{hy}[1,h_T]'], '\\qquad', [4, '\\frac{\\partial h_T}{\\partial h_t}=\\prod_{j=t+1}^{T}\\operatorname{diag}(1-h_j^{2})\\,W_{hh}']]
  ],
  diagram(K, R){
    const cx = [160, 252, 344, 436], win = R.x.slice(R.T - 48, R.T);
    const tail = R.y.slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc) - 2, hi = Math.max(...tail, ...R.fc) + 2;
    let s = `
      ${K.plate({x:108, y:14, w:372, h:276, label:`RNN desenrolada · ${R.Hd} unidades · mesmos pesos a cada hora`, s:2})}
      ${K.txt(52, 108, 'janela $x_{t−47…t}$', {c:'t1', s:0})}
      ${K.box({x:8, y:120, w:88, h:76, s:0, n:0})}
      ${K.bars({x:14, y:128, w:76, h:60, data:win, signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[52, 196], [52, 262], [436, 262]], {s:0, noarrow:true, flow:false, hot:[0]})}
      ${K.txt(294, 282, 'mesma função $f_θ$ e mesmos pesos em todas as cópias', {c:'tm', s:2, n:2, hot:[2]})}`;
    cx.forEach((c, i) => {
      const last = i === 3, st = last ? 1 : 2, tl = last ? 'T' : `T−${3 - i}`;
      s += K.edge([[c, 262], [c, 212]], {s:0, lbl:i === 0 ? '$W_{xh}$' : null, lp:[c - 6, 236], la:'end'});
      s += K.txt(c + 6, 248, `$u_{${tl}}$`, {c:'tm', a:'start', s:0, n:0, hot:[0]});
      s += K.op({x:c, y:200, r:11, t:'+', s:st, n:st});
      s += K.edge([[c, 189], [c, 150]], {s:st, n:st});
      s += K.box({x:c - 24, y:120, w:48, h:30, t:'tanh', s:st, n:st, badge:last || i === 0});
      s += K.edge([[c, 120], [c, 100]], {s:st, n:st});
      s += K.grid({x:c - 24, y:86, vals:[R.strip[i]], cw:6, ch:12, s:st, n:st});
      s += K.txt(c, 79, `$h_{${tl}}$`, {c:'tm', s:st, n:st, hot:[st]});
    });
    for (let i = 0; i < 3; i++) s += K.edge([[cx[i] + 24, 135], [cx[i] + 46, 135], [cx[i] + 46, 200], [cx[i + 1] - 11, 200]], {s:i === 2 ? 1 : 2, n:i === 2 ? 1 : 2, lbl:'$W_{hh}$', lp:[cx[i] + 64, 218]});
    s += K.edge([[112, 200], [cx[0] - 11, 200]], {s:2, lbl:'$h_{T−4}$', lp:[130, 192]});
    s += `
      ${K.edge([[460, 135], [528, 135]], {s:3, n:3, hot:[3, 4], lbl:'$h_T$', lp:[494, 127]})}
      ${K.box({x:528, y:110, w:144, h:50, t:'Dense · ridge', sub:'$[1,h_T]$ → 24 saídas', s:3, n:3})}
      ${K.edge([[600, 160], [600, 184]], {s:3})}
      ${K.box({x:528, y:184, w:144, h:96, s:3, n:3, badge:false})}
      ${K.txt(600, 201, '$ŷ_{T+1…T+24}$', {c:'tc', s:3, n:3})}
      ${K.spark({x:536, y:210, w:60, h:60, data:tail, lo, hi, s:3, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:600, y:210, w:64, h:60, lo, hi}), {s:3, n:3})}
      ${K.line(600, 208, 600, 272, {s:3, c:'dsh'})}
      ${K.txt(58, 50, '$‖∂h_T/∂h_t‖$', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[600, 110], [600, 46], [460, 46]], {s:4, n:4, dash:true, lbl:'$∂L/∂h_T$', lp:[534, 39]})}`;
    cx.forEach((c, i) => { const g = R.gn[3 - i], gm = Math.max(1, ...R.gn.slice(0, 4)); s += K.txt(c, 50, LAB.nf(g, 2), {c:'tmb', s:4, n:4, hot:[4]}) + K.rect(c - 24, 56, 48, 4, {s:4, n:4, rx:2}) + K.rect(c - 24, 56, Math.max(1.5, 48 * g / gm), 4, {s:4, n:4, c:'solid', rx:2}); });
    for (let i = 0; i < 3; i++) s += K.edge([[cx[i + 1] - 20, 46], [cx[i] + 20, 46]], {s:4, n:4, dash:true});
    return s;
  },
  chart(R){
    const T = R.T, gpts = R.gn.map((g, k) => [T - 1 - k, g]), bpts = R.gn.map((g, k) => [T - 1 - k, Math.pow(R.RHO, k)]);
    return {
      W:520, H:300, x:[T - 96, R.N - 1], xlabel:'hora', xticks:relTicks(T, 96, 24, 24, 'h'),
      origin:{x:T - .5, label:'origem', s:3},
      panels:[
        {h:.62, ylabel:'carga (MW)', layers:[
          {type:'line', pts:R.y.slice(T - 96, T).map((v, i) => [T - 96 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'dots', pts:[3, 2, 1, 0].map(k => [T - 1 - k, R.y[T - 1 - k]]), s:2, n:2, c:'solid', r:3, hot:[2]},
          {type:'line', data:R.snaive, x0:T, s:3, n:3, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:3, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:3, n:3, w:2.4, label:'RNN', hot:[3]},
          {type:'scan', data:R.fc, x0:T, s:3, n:3}
        ]},
        {h:.38, ylabel:'$h_t$ · ‖∂$h_T$/∂$h_t$‖', layers:[
          {type:'line', data:R.uh, s:1, n:1, w:1.3, hot:[1], c:'only', label:'$h_t$'},
          {type:'line', pts:bpts, s:4, n:4, dash:true, w:1.3, c:'ghost', label:'taxa linear $ρ^k$'},
          {type:'line', pts:gpts, s:4, n:4, w:2.2, hot:[4], label:'‖∂$h_T$/∂$h_t$‖'},
          {type:'vline', x:T - 1 - R.kh, s:4, n:4, text:`meia-vida ${R.kh} h`, a:'end'}
        ]}
      ],
      readouts:[
        {label:'meia-vida', v:R.kh, dec:0, suf:' h', s:4, n:4},
        {label:'MAE 7 d RNN', v:R.mae, dec:2, s:3, n:3},
        {label:'sazonal', v:R.maeN, dec:2, s:3, n:0}
      ]
    };
  }
});

/* ===================================================================
   GRU — portas de reset e de atualização
   =================================================================== */
LAB.add({
  id:'gru', ord:30, tipo:'dl', fam:'rnn', apps:['demanda','escala'], topics:['gru'],
  name:'GRU — reset, atualização e interpolação',
  title:'Gated Recurrent Unit: duas portas e uma média ponderada entre o estado antigo e o candidato, dia a dia, sobre vendas diárias',
  oque:'Recorrente com portas que funde célula e estado: a porta de reset (*reset gate*) $r_t$ filtra o passado usado no candidato e a porta de atualização (*update gate*) $z_t$ interpola entre o estado anterior e o candidato.',
  quando:'Mesmo terreno da LSTM com cerca de 25% menos parâmetros: modelos globais de demanda, encoders de seq2seq, dados ou orçamento de treino limitados.',
  limite:'Sem vencedor universal frente à LSTM; com $z_t$ quase constante ela se reduz a uma suavização exponencial, então compare sempre com ETS e com o sazonal ingênuo.',
  exec:'hibrida',
  execNote:'A célula roda de verdade, dia a dia, com <b>24 unidades</b> e pesos fixos sorteados (semente e ridge escolhidos em 3 quinzenas de validação). Só a <b>cabeça densa</b> é treinada, por mínimos quadrados, e avaliada em 4 origens semanais fora do treino (o gráfico mostra a última). As curvas de baixo são as portas reais da unidade mais ativa; a convenção é a do artigo original (Cho et al., 2014).',
  summary:'O reset decide quanto do passado entra no candidato; a atualização mistura estado antigo e candidato, como uma suavização exponencial com $\\alpha=z_t$ que muda por unidade e por dia; a cabeça densa emite as duas semanas seguintes.',
  run(){
    const N = 315, Ttr = 280, NO = 4, H = 14, Hd = 24, y = vendasDiarias(N, 4), {mu, sd, x} = zstd(y, Ttr), sig = M.sigmoid;
    const net = seed => {
      const r = M.rng(seed), mk = bc => ({W:randM(r, Hd, 3, .8), U:scaleTo(randM(r, Hd, Hd, 1), .9), b:randV(r, Hd, .2, bc)});
      const Z = mk(-.6), Rg = mk(.4), C = mk(0); let h = Array(Hd).fill(0); const S = [], G = [];
      for (let t = 0; t < N; t++){
        const u = [x[t], ...dow(t)];
        const z = Z.W.map((w, i) => sig(dot(w, u) + dot(Z.U[i], h) + Z.b[i]));
        const rr = Rg.W.map((w, i) => sig(dot(w, u) + dot(Rg.U[i], h) + Rg.b[i]));
        const rh = rr.map((v, i) => v * h[i]);
        const hc = C.W.map((w, i) => Math.tanh(dot(w, u) + dot(C.U[i], rh) + C.b[i]));
        const hp = h; h = h.map((v, i) => (1 - z[i]) * v + z[i] * hc[i]);
        S.push(h); G.push({z, r:rr, hc, h, hp});
      }
      return {S, G};
    };
    let best = null;
    for (let seed = 1; seed <= 8; seed++){ const F = net(seed), f = t => [1, ...F.S[t]]; valMIMO(f, x, 28, Ttr, H).forEach(v => { if (!best || v.e < best.e) best = {e:v.e, lam:v.lam, seed, F}; }); }
    const {S, G} = best.F, feat = t => [1, ...S[t]], B = solveG(gramMIMO(feat, x, 28, Ttr, H), best.lam);
    const ev = rollEval(feat, B, y, mu, sd, Array.from({length:NO}, (_, j) => Ttr - 1 + 7 * j), H, 7), T = Ttr + 7 * (NO - 1);
    const fc = predM(B, feat(T - 1)).map(v => v * sd + mu), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 7);
    const mae = ev.mae, maeN = ev.maeN;
    let ku = 0, kv = -1; for (let k = 0; k < Hd; k++){ const v = M.sd(G.slice(T - 56, T).map(g => g.h[k])); if (v > kv){ kv = v; ku = k; } }
    const g = G[T - 1], unit = key => G.map((q, t) => t >= T - 56 && t < T ? q[key][ku] : null);
    const zBar = M.mean(G.slice(T - 56, T).map(q => M.mean(q.z)));
    return {N, T, H, Hd, y, x, fc, test, snaive, mae, maeN, seed:best.seed, ku, g, zM:M.mean(g.z), rM:M.mean(g.r), zBar,
      uz:unit('z'), ur:unit('r'), uc:unit('hc'), uh:unit('h'), xT:x[T - 1]};
  },
  steps:[
    {t:'Entrada', d:'vendas e dia da semana', cap:'Cada dia entra padronizado, com o seno e o cosseno do dia da semana, e é concatenado ao estado do dia anterior: é esse vetor que alimenta as duas portas e o candidato.',
     live:R => `x_T=${tn(R.xT, 3)},\\quad [h_{T-1},u_T]\\in\\mathbb R^{${R.Hd + 3}}`},
    {t:'Reset', d:'porta $r_t$', cap:'A porta de reset, entre 0 e 1, multiplica o estado anterior antes de ele entrar no candidato. Perto de 0, o candidato é calculado quase só com a entrada nova.',
     live:R => `r_T^{(${R.ku + 1})}=\\sigma(\\cdot)=${tn(R.g.r[R.ku], 3)},\\quad \\bar r_T=${tn(R.rM, 3)}`},
    {t:'Candidato', d:'$\\tilde h_t$ com $r_t\\odot h_{t-1}$', cap:'O candidato é uma tangente hiperbólica da entrada com o passado já filtrado pelo reset. O fio do reset cruza a porta de atualização sem tocá-la, por isso o salto no desenho.',
     live:R => `\\tilde h_T^{(${R.ku + 1})}=\\tanh\\big(W_hu_T+U_h(r_T\\odot h_{T-1})+b_h\\big)=${tn(R.g.hc[R.ku], 3)}`},
    {t:'Atualização', d:'porta $z_t$', cap:'A porta de atualização decide quanto do estado será trocado pelo candidato. Com $z_t$ pequeno o estado é copiado, o que abre um caminho direto para o gradiente.',
     live:R => `z_T^{(${R.ku + 1})}=${tn(R.g.z[R.ku], 3)},\\quad \\bar z_T=${tn(R.zM, 3)}\\quad(\\approx\\alpha\\text{ de uma suavização exponencial})`},
    {t:'Interpolação', d:'$(1-z)h_{t-1}+z\\tilde h_t$', cap:'O novo estado é uma média ponderada do antigo e do candidato. Com $z$ constante seria exatamente uma suavização exponencial simples; aqui o peso varia por unidade e por dia.',
     live:R => `h_T=(1-${tn(R.g.z[R.ku], 2)})\\cdot${tn(R.g.hp[R.ku], 3)}+${tn(R.g.z[R.ku], 2)}\\cdot${tn(R.g.hc[R.ku], 3)}=${tn(R.g.h[R.ku], 3)}`},
    {t:'Cabeça densa', d:'14 dias de uma vez', cap:'O último estado alimenta uma camada linear com 14 saídas, uma por dia das duas semanas seguintes; é a única parte treinada aqui, por ridge, e é avaliada em 4 origens semanais fora do treino.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\dots,\\;\\hat y_{T+14}=${tn(R.fc[13], 1)}\\quad\\text{MAE}_{4\\text{ origens}}=${tn(R.mae, 1)}\\;\\text{vs}\\;${tn(R.maeN, 1)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE}_{4\\text{ origens}}:\\;\\text{GRU}=${tn(R.mae, 1)},\\;\\text{sazonal}=${tn(R.maeN, 1)}\\quad\\bar z=${tn(R.zBar, 2)}`,
  formula:[
    [[0, '[h_{t-1},u_t]'], '\\;\\to\\;', [1, 'r_t=\\sigma(W_ru_t+U_rh_{t-1}+b_r)'], '\\quad', [2, '\\tilde h_t=\\tanh\\big(W_hu_t+U_h(r_t\\odot h_{t-1})+b_h\\big)']],
    [[3, 'z_t=\\sigma(W_zu_t+U_zh_{t-1}+b_z)'], '\\quad', [4, 'h_t=(1-z_t)\\odot h_{t-1}+z_t\\odot\\tilde h_t'], '\\quad', [5, '\\hat y_{T+1:T+14}=W_d[1,h_T]']]
  ],
  diagram(K, R){
    const win = R.x.slice(R.T - 28, R.T), tail = R.y.slice(R.T - 21, R.T), lo = Math.min(...tail, ...R.fc) - 4, hi = Math.max(...tail, ...R.fc) + 4;
    return `
      ${K.plate({x:120, y:14, w:400, h:276, label:`célula GRU · ${R.Hd} unidades · repetida a cada dia`, s:0})}
      ${K.txt(52, 80, 'janela $x_{t−27…t}$', {c:'t1', s:0})}
      ${K.box({x:8, y:92, w:90, h:84, s:0, n:0})}
      ${K.bars({x:14, y:100, w:78, h:68, data:win, signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[98, 134], [112, 134], [112, 262], [150, 262]], {s:0})}
      ${K.edge([[150, 262], [470, 262]], {s:0, noarrow:true, flow:false, hot:[0]})}
      ${K.txt(318, 282, '$[h_{t−1}, u_t]$ alimenta as duas portas e o candidato', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.edge([[128, 56], [278, 56]], {s:1, n:4, hot:[1, 4]})}
      ${K.txt(132, 46, '$h_{t−1}$', {c:'tmb', a:'start', s:1, n:4, hot:[4]})}
      ${K.circle(150, 56, 2.6, {c:'solid', s:1, n:1})}
      ${K.edge([[150, 56], [150, 160], [172, 160]], {s:1, n:1})}
      ${K.edge([[184, 262], [184, 232]], {s:1})}
      ${K.box({x:160, y:196, w:48, h:36, t:'σ', sub:'reset', s:1, n:1})}
      ${K.gate({x:212, y:196, h:36, w:7, v:R.rM, s:1, n:1})}
      ${K.edge([[184, 196], [184, 172]], {s:1})}
      ${K.op({x:184, y:160, t:'×', s:1, n:1})}
      ${edgeHop([[196, 160], [352, 160], [352, 214], [380, 214]], [[290, 160]], {s:2, n:2, lbl:'$r_t⊙h_{t−1}$', lp:[242, 151]})}
      ${K.edge([[410, 262], [410, 232]], {s:2})}
      ${K.box({x:380, y:196, w:60, h:36, t:'tanh', sub:'candidato', s:2, n:2})}
      ${K.edge([[410, 196], [410, 144]], {s:2})}
      ${K.edge([[290, 262], [290, 232]], {s:3})}
      ${K.box({x:266, y:196, w:48, h:36, t:'σ', sub:'atualizar', s:3, n:3})}
      ${K.gate({x:318, y:196, h:36, w:7, v:R.zM, s:3, n:3})}
      ${K.edge([[290, 196], [290, 116]], {s:3})}
      ${K.op({x:290, y:104, t:'1−', fs:11.5, s:3, n:3})}
      ${K.txt(298, 84, '$1−z_t$', {c:'tm', a:'start', s:3, n:3, hot:[3]})}
      ${K.edge([[290, 92], [290, 68]], {s:4, n:3})}
      ${K.circle(290, 132, 2.6, {c:'solid', s:4, n:3})}
      ${K.edge([[290, 132], [398, 132]], {s:4, n:3, lbl:'$z_t$', lp:[352, 125]})}
      ${K.op({x:290, y:56, t:'×', s:4, n:4})}
      ${K.edge([[302, 56], [398, 56]], {s:4, n:4})}
      ${K.op({x:410, y:132, t:'×', s:4, n:4})}
      ${K.edge([[410, 120], [410, 68]], {s:4, n:4})}
      ${K.op({x:410, y:56, t:'+', s:4, n:4})}
      ${K.edge([[422, 56], [540, 56]], {s:4, n:4, hot:[4, 5], lbl:'$h_t$', lp:[476, 48]})}
      ${K.txt(470, 86, 'volta como $h_{t−1}$', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.box({x:540, y:32, w:132, h:50, t:'Dense · ridge', sub:'$[1,h_T]$ → 14 saídas', s:5, n:5})}
      ${K.edge([[606, 82], [606, 108]], {s:5})}
      ${K.box({x:540, y:108, w:132, h:104, s:5, n:5, badge:false})}
      ${K.txt(606, 125, '$ŷ_{T+1…T+14}$', {c:'tc', s:5, n:5})}
      ${K.spark({x:548, y:134, w:58, h:70, data:tail, lo, hi, s:5, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:606, y:134, w:58, h:70, lo, hi}), {s:5, n:5})}
      ${K.line(606, 132, 606, 206, {s:5, c:'dsh'})}
      ${K.txt(606, 240, `média de $z_t$ = ${LAB.nf(R.zBar, 2)}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.txt(606, 256, '≈ α de uma suavização', {c:'tm', s:3, n:3})}
      ${K.txt(606, 270, 'exponencial adaptativa', {c:'tm', s:3, n:3})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[T - 56, R.N - 1], xlabel:'dia', xticks:relTicks(T, 56, 14, 14, 'd'),
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.64, ylabel:'vendas (unid.)', layers:[
          {type:'line', pts:R.y.slice(T - 56, T).map((v, i) => [T - 56 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.snaive, x0:T, s:5, n:5, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2.3, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.4, label:'GRU', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.36, y:[-1.05, 1.05], ylabel:`portas da unidade ${R.ku + 1}`, layers:[
          {type:'line', data:R.ur, s:1, n:1, w:1.3, hot:[1], c:'only', label:'$r_t$'},
          {type:'line', data:R.uc, s:2, n:2, w:1.3, hot:[2], c:'only', label:'candidato'},
          {type:'line', data:R.uz, s:3, n:3, w:1.5, hot:[3], label:'$z_t$'},
          {type:'line', data:R.uh, s:4, n:4, w:1.7, hot:[4], label:'$h_t$'}
        ]}
      ],
      readouts:[
        {label:'$\\bar z$', v:R.zBar, dec:2, s:3, n:3},
        {label:'MAE 4 orig. GRU', v:R.mae, dec:1, s:5, n:5},
        {label:'sazonal', v:R.maeN, dec:1, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   Seq2seq — encoder, contexto e decoder (teacher forcing × autorregressivo)
   =================================================================== */
LAB.add({
  id:'seq2seq', ord:40, tipo:'dl', fam:'rnn', apps:['energia','demanda'], topics:['seq2seq'],
  name:'Seq2seq — encoder, contexto e decoder',
  title:'Encoder–decoder recorrente: lê a janela, resume em um vetor de contexto e gera as 24 horas passo a passo, com teacher forcing no treino e realimentação na previsão',
  oque:'Separa ler o passado de gerar o futuro: o encoder resume a janela em um contexto $c$; o decoder, iniciado em $c$, produz $\\hat y_{T+1},\\dots,\\hat y_{T+H}$ recebendo a saída anterior e covariáveis conhecidas no futuro.',
  quando:'Previsão multi-horizonte com covariáveis futuras conhecidas (calendário, preços planejados) e dependência entre horizontes; base dos modelos com atenção.',
  limite:'Treinado com o valor verdadeiro (*teacher forcing*), o decoder nunca vê os próprios erros: na inferência eles se acumulam (*exposure bias*). E um único vetor $c$ é gargalo para janelas longas.',
  exec:'hibrida',
  execNote:'Encoder e decoder são células tanh com <b>24 unidades</b> e pesos fixos sorteados (semente e ridge escolhidos em 4 origens de validação). A <b>leitura do decoder</b> é treinada por ridge com teacher forcing. O painel de baixo compara, em 11 origens fora do treino, o erro por horizonte quando o decoder recebe o valor real e quando realimenta a própria previsão.',
  summary:'O encoder comprime 48 horas em $c$; o decoder parte de $c$ e gera hora a hora com o calendário como covariável. No treino ele recebe o valor real; na previsão recebe a própria saída, e o erro cresce com o horizonte: é o exposure bias.',
  run(){
    const N = 576, H = 24, T = N - H, T0 = 432, Hd = 24, y = cargaHoraria(N, 12), {mu, sd, x} = zstd(y, T0);
    const net = seed => {
      const r = M.rng(seed);
      const We = randM(r, Hd, 7, .9), Ue = scaleRad(randM(r, Hd, Hd, 1), .9), be = randV(r, Hd, .2);
      const Wd = randM(r, Hd, 7, .9), Ud = scaleRad(randM(r, Hd, Hd, 1), .9), bd = randV(r, Hd, .2), C = randM(r, Hd, Hd, 1.2 / Math.sqrt(Hd));
      let h = Array(Hd).fill(0); const E = [];
      for (let t = 0; t < N; t++){ const u = [x[t], ...calH(t)]; h = Ue.map((row, i) => Math.tanh(dot(row, h) + dot(We[i], u) + be[i])); E.push(h); }
      /* decoder a partir da origem o (último índice observado); tf = recebe o valor real */
      const dec = (o, w, tf) => {
        let s = mv(C, E[o]).map(Math.tanh), prev = x[o]; const out = [], St = [];
        for (let k = 1; k <= H; k++){
          const u = [prev, ...calH(o + k)]; s = Ud.map((row, i) => Math.tanh(dot(row, s) + dot(Wd[i], u) + bd[i]));
          const f = [1, ...s]; St.push(f); const p = w ? dot(w, f) : 0; out.push(p); prev = tf ? x[o + k] : p;
        }
        return {out, St};
      };
      return {E, dec};
    };
    const gramTF = (F, end) => { const X = [], Y = []; for (let o = 48; o + H < end; o += 2){ F.dec(o, null, true).St.forEach((f, k) => { X.push(f); Y.push([x[o + 1 + k]]); }); } return gram(X, Y); };
    let best = null;
    for (let seed = 1; seed <= 5; seed++){
      const F = net(seed), G = gramTF(F, T0 - 96);
      LAMS.forEach(lam => { const w = solveG(G, lam)[0]; let e = 0; [T0 - 97, T0 - 73, T0 - 49, T0 - 25].forEach(o => { F.dec(o, w, false).out.forEach((p, k) => { e += Math.abs(p - x[o + 1 + k]); }); }); if (!best || e < best.e) best = {e, lam, seed, F}; });
    }
    const F = best.F, w = solveG(gramTF(F, T0), best.lam)[0], back = v => v * sd + mu;
    const origins = Array.from({length:11}, (_, j) => T0 - 1 + 12 * j), maeTF = Array(H).fill(0), maeAR = Array(H).fill(0), maeN = Array(H).fill(0);
    origins.forEach(o => { const a = F.dec(o, w, false).out, b = F.dec(o, w, true).out; for (let k = 0; k < H; k++){ maeAR[k] += Math.abs(back(a[k]) - y[o + 1 + k]) / origins.length; maeTF[k] += Math.abs(back(b[k]) - y[o + 1 + k]) / origins.length; maeN[k] += Math.abs(y[o + 1 + k - 24] - y[o + 1 + k]) / origins.length; } });
    const fcAR = F.dec(T - 1, w, false).out.map(back), fcTF = F.dec(T - 1, w, true).out.map(back), test = y.slice(T);
    const c = F.E[T - 1], cOrd = c.map((v, k) => [Math.abs(v), k]).sort((a, b) => b[0] - a[0]).slice(0, 8).map(q => q[1]).sort((a, b) => a - b);
    return {N, T, T0, H, Hd, y, x, fcAR, fcTF, test, maeTF, maeAR, maeN, mTF:M.mean(maeTF), mAR:M.mean(maeAR), mN:M.mean(maeN), seed:best.seed, nO:origins.length,
      c8:cOrd.map(k => (c[k] + 1) / 2), cN:Math.hypot(...c) / Math.sqrt(Hd), xs:[3, 2, 1, 0].map(k => x[T - 1 - k]), cK:cOrd.slice(0, 3).map(k => c[k])};
  },
  steps:[
    {t:'Encoder', d:'lê 48 horas', cap:'O encoder é uma célula recorrente que lê a janela hora a hora (carga padronizada, hora do dia e dia da semana). Só o último estado interessa: ele precisa resumir tudo o que o decoder vai usar.',
     live:R => `h^{\\text{enc}}_t=\\tanh(U_eh^{\\text{enc}}_{t-1}+W_e[x_t,\\text{cal}_t]+b_e),\\quad x_{T-3:T}=${R.xs.map(v => tn(v, 2)).join(';\\,')}`},
    {t:'Contexto', d:'$c=h_T^{\\text{enc}}$', cap:'O vetor de contexto é o estado final do encoder: um resumo de dimensão fixa, qualquer que seja o tamanho da janela. Aqui são 24 números (8 deles desenhados).',
     live:R => `c=h_T^{\\text{enc}}\\in\\mathbb R^{${R.Hd}},\\quad \\|c\\|/\\sqrt{${R.Hd}}=${tn(R.cN, 3)},\\quad c_{1:3}=${R.cK.map(v => tn(v, 2)).join(';\\,')}`},
    {t:'Decoder', d:'gera hora a hora', cap:'O decoder parte de $s_0=\\tanh(Cc)$ e, a cada hora, recebe a saída anterior e o calendário da hora que será prevista (covariável conhecida no futuro). Uma leitura linear devolve $\\hat y_{T+h}$.',
     live:R => `\\hat y_{T+1}=${tn(R.fcAR[0], 1)},\\;\\hat y_{T+2}=${tn(R.fcAR[1], 1)},\\;\\hat y_{T+3}=${tn(R.fcAR[2], 1)},\\;\\dots`},
    {t:'Teacher forcing', d:'treino com o valor real', cap:'No treino, a entrada de cada passo do decoder é o valor <b>verdadeiro</b> da hora anterior. A otimização fica estável e rápida, mas o modelo nunca vê os próprios erros.',
     live:R => `\\text{MAE}_{\\text{TF}}(h)=${tn(R.maeTF[0], 2)}\\;(h=1),\\;${tn(R.maeTF[23], 2)}\\;(h=24),\\quad\\text{média}=${tn(R.mTF, 2)}`},
    {t:'Autorregressivo', d:'realimenta $\\hat y$', cap:'Na previsão real não há valor verdadeiro: cada saída volta como entrada do passo seguinte. Os erros se acumulam ao longo do horizonte, a diferença para a curva de teacher forcing é o exposure bias.',
     live:R => `\\text{MAE}_{\\text{AR}}(h)=${tn(R.maeAR[0], 2)}\\;(h=1),\\;${tn(R.maeAR[23], 2)}\\;(h=24),\\quad\\text{média}=${tn(R.mAR, 2)}\\;\\text{vs}\\;${tn(R.mTF, 2)}\\;\\text{(TF)},\\;${tn(R.mN, 2)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE}:\\;\\text{autorregressivo}=${tn(R.mAR, 2)},\\;\\text{teacher forcing}=${tn(R.mTF, 2)},\\;\\text{sazonal}=${tn(R.mN, 2)}\\quad(${R.nO}\\text{ origens}\\times 24\\text{ h})`,
  formula:[
    [[0, 'h^{\\text{enc}}_t=f_e(h^{\\text{enc}}_{t-1},x_t)'], '\\quad', [1, 'c=h^{\\text{enc}}_T'], '\\quad', [2, 's_h=f_d(s_{h-1},\\,\\tilde y_{T+h-1},\\,w_{T+h}),\\;\\; \\hat y_{T+h}=v^{\\top}[1,s_h]']],
    [[3, '\\tilde y_{T+h-1}=y_{T+h-1}\\;(\\text{treino})'], '\\qquad', [4, '\\tilde y_{T+h-1}=\\hat y_{T+h-1}\\;(\\text{previsão})']]
  ],
  diagram(K, R){
    const ce = [60, 124, 188, 252], cd = [384, 456, 528, 600], win = R.x.slice(R.T - 48, R.T);
    let s = `
      ${K.plate({x:8, y:70, w:292, h:222, label:'encoder · lê 48 h', s:0})}
      ${K.plate({x:340, y:70, w:332, h:222, s:2})}
      ${K.box({x:16, y:204, w:276, h:52, s:0, n:0})}
      ${K.bars({x:22, y:210, w:264, h:40, data:win, signed:true, s:0, n:0, gap:.3})}
      ${K.txt(154, 276, 'janela padronizada, 48 h', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.txt(22, 124, '⋯', {c:'tmb', s:0, n:0})}
      ${K.edge([[28, 120], [38, 120]], {s:0, flow:false})}`;
    ce.forEach((c, i) => {
      const tl = i === 3 ? 'T' : `T−${3 - i}`;
      s += K.box({x:c - 22, y:102, w:44, h:36, t:'tanh', s:0, n:0, c:'soft', badge:false});
      s += K.edge([[c, 178], [c, 138]], {s:0});
      s += K.txt(c, 192, `$x_{${tl}}$`, {c:'tm', s:0, n:0, hot:[0]});
      if (i < 3) s += K.edge([[c + 22, 120], [ce[i + 1] - 22, 120]], {s:0});
    });
    s += `
      ${K.edge([[274, 120], [308, 120]], {s:1, n:1})}
      ${K.grid({x:310, y:88, vals:R.c8.map(v => [v]), cw:12, ch:8, s:1, n:1})}
      ${K.txt(316, 80, '$c$', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.txt(316, 168, '$h^{enc}_T$', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[324, 120], [360, 120]], {s:2, n:1, hot:[1, 2], lbl:'$s_0$', lp:[342, 112]})}
      ${K.edge([[624, 120], [648, 120]], {s:2, flow:false})}
      ${K.txt(660, 124, '⋯', {c:'tmb', s:2, n:2})}
      ${K.edge([[352, 262], [586, 262]], {s:3, n:3, noarrow:true, flow:false})}
      ${K.txt(506, 282, '$y$ real da hora anterior (só no treino)', {c:'tm', s:3, n:3, hot:[3]})}`;
    cd.forEach((c, i) => {
      s += K.box({x:c - 24, y:100, w:48, h:40, t:'tanh', s:2, n:2, badge:i === 0});
      if (i < 3) s += K.edge([[c + 24, 120], [cd[i + 1] - 24, 120]], {s:2});
      s += K.edge([[c + 10, 100], [c + 10, 52]], {s:2});
      s += K.box({x:c - 16, y:18, w:52, h:34, t:LAB.nf(R.fcAR[i], 1), sub:`$ŷ_{T+${i + 1}}$`, s:2, n:2, badge:false});
      s += K.edge([[c + 12, 182], [c + 12, 140]], {s:2});
      s += K.txt(c + 12, 196, `$w_{T+${i + 1}}$`, {c:'tm', s:2, n:2, hot:[2]});
      s += K.edge([[c - 10, 262], [c - 10, 140]], {s:3, n:3});
      if (i < 3){ s += K.circle(c + 10, 76, 2.6, {c:'solid', s:4, n:4}); s += K.edge([[c + 10, 76], [c + 62, 76], [c + 62, 100]], {s:4, n:4, dash:true, lbl:i === 0 ? '$ŷ$' : null, lp:[c + 36, 70]}); }
    });
    return s;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[T - 24, R.N - 1], xlabel:'hora (à direita da origem: horizonte h)', xticks:[[T - 24, '−24 h'], [T - 12, '−12 h'], [T, 'origem'], [T + 5, 'h = 6'], [T + 11, '12'], [T + 17, '18'], [T + 23, '24']],
      origin:{x:T - .5, label:'origem', s:1},
      panels:[
        {h:.6, ylabel:'carga (MW)', layers:[
          {type:'line', pts:R.y.slice(T - 24, T).map((v, i) => [T - 24 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'dots', data:R.test, x0:T, s:2, c:'obs', r:2.2, label:'real'},
          {type:'line', data:R.fcTF, x0:T, s:3, n:3, dash:true, w:1.8, label:'teacher forcing', hot:[3]},
          {type:'line', data:R.fcAR, x0:T, s:4, n:4, w:2.4, label:'autorregressivo', hot:[4]},
          {type:'scan', data:R.fcAR, x0:T, s:4, n:4}
        ]},
        {h:.4, ylabel:`MAE por horizonte · ${R.nO} origens`, layers:[
          {type:'line', data:R.maeN, x0:T, s:2, n:2, w:1.3, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'line', data:R.maeTF, x0:T, s:3, n:3, w:1.8, dash:true, hot:[3]},
          {type:'area', data:R.maeAR, x0:T, s:4, n:4, op:.12},
          {type:'line', data:R.maeAR, x0:T, s:4, n:4, w:2.2, hot:[4]}
        ]}
      ],
      readouts:[
        {label:'MAE TF', v:R.mTF, dec:2, s:3, n:3},
        {label:'MAE AR', v:R.mAR, dec:2, s:4, n:4},
        {label:'sazonal', v:R.mN, dec:2, s:2, n:0}
      ]
    };
  }
});

/* ===================================================================
   DeepAR — RNN global com saída gaussiana e amostragem de trajetórias
   =================================================================== */
/* vendas diárias de várias lojas: escalas muito diferentes, perfil semanal, ruído heterocedástico (maior no fim de semana) */
function lojasDiarias(nS = 8, N = 238, seed = 17){
  const r = M.rng(seed), prof = [.86, .82, .88, .96, 1.1, 1.34, 1.04], out = [];
  for (let i = 0; i < nS; i++){
    const L = 14 * Math.exp(3 * r()), a = .6 + .8 * r(), g = (r() - .35) * .003, y = [];
    for (let t = 0; t < N; t++){ const d = t % 7, m = L * (1 + g * t) * (1 + a * (prof[d] - 1)), sd = (.55 * Math.sqrt(m) + .05 * m) * (d >= 5 ? 1.5 : 1); y.push(Math.max(0, m + sd * M.randn(r))); }
    out.push(y);
  }
  return out;
}
const bellPath = (cx, base, hw, ht) => { let d = ''; for (let k = 0; k <= 40; k++){ const u = -3.5 + 7 * k / 40; d += (k ? 'L' : 'M') + LAB.f1(cx + u / 3.5 * hw) + ' ' + LAB.f1(base - ht * Math.exp(-u * u / 2)); } return d; };
const bandPath = (lo, hi, b) => { const n = lo.length, X = i => b.x + i / (n - 1) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h; let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + LAB.f1(X(i)) + ' ' + LAB.f1(Y(v)); }); for (let i = n - 1; i >= 0; i--) d += 'L' + LAB.f1(X(i)) + ' ' + LAB.f1(Y(lo[i])); return d + 'Z'; };
LAB.add({
  id:'deepar', ord:50, tipo:'dl', fam:'rnn', apps:['escala','demanda','estoque'], topics:['deepar','probabilistic_dl'],
  name:'DeepAR — RNN global probabilística',
  title:'Uma única rede recorrente para 8 lojas: emite μ e σ de uma gaussiana a cada dia, sorteia trajetórias realimentando as amostras e lê os quantis do leque',
  oque:'Modelo global autorregressivo: a mesma RNN lê todas as séries (escaladas por $\\nu_i$) e, a cada passo, emite os parâmetros de uma distribuição; a previsão é feita sorteando trajetórias inteiras (*ancestral sampling*).',
  quando:'Muitas séries relacionadas (lojas, SKUs, sensores), séries curtas que se beneficiam do aprendizado conjunto e decisões que pedem quantis (estoque, capacidade).',
  limite:'A verossimilhança escolhida importa (gaussiana para valores contínuos, binomial negativa para contagens); a amostragem é cara, e escalas muito heterogêneas exigem $\\nu_i$ bem escolhido.',
  exec:'hibrida',
  execNote:'A RNN global (tanh, <b>24 unidades</b>, pesos fixos sorteados) roda de verdade sobre as 8 lojas; as duas <b>cabeças</b> são treinadas por ridge: $\\mu$ por mínimos quadrados e $\\log\\sigma$ pela regressão do log do resíduo absoluto (semente escolhida pela log-verossimilhança em 4 semanas de validação). As <b>200 trajetórias</b> por loja são sorteadas de fato, realimentando cada amostra (truncada em zero).',
  summary:'Cada loja é dividida pela sua escala $\\nu_i$; a mesma RNN lê todas; a cada dia emite $\\mu$ e $\\sigma$; 200 trajetórias são sorteadas realimentando as próprias amostras; os quantis por horizonte formam o leque e a cobertura é medida nas 8 lojas.',
  run(){
    const nS = 8, N = 238, H = 14, T = N - H, Hd = 24, S = 200, Y = lojasDiarias(nS, N, 17);
    const nu = Y.map(y => 1 + M.mean(y.slice(0, T))), sc = nu.map(v => Math.log(v) / 5);
    const net = seed => {
      const r = M.rng(seed), W = randM(r, Hd, 4, .9), Uw = scaleRad(randM(r, Hd, Hd, 1), .9), b = randV(r, Hd, .2);
      const step = (h, zp, t, i) => { const u = [zp, ...dow(t), sc[i]]; return Uw.map((row, k) => Math.tanh(dot(row, h) + dot(W[k], u) + b[k])); };
      const Hs = Y.map((y, i) => { let h = Array(Hd).fill(0); const o = [null]; for (let t = 1; t < N; t++){ h = step(h, y[t - 1] / nu[i], t, i); o.push(h); } return o; });
      return {step, Hs};
    };
    const design = (F, end) => { const X = [], Z = []; for (let i = 0; i < nS; i++) for (let t = 14; t < end; t++){ X.push([1, ...F.Hs[i][t]]); Z.push([Y[i][t] / nu[i]]); } return {X, Z, G:gram(X, Z)}; };
    const heads = (D, lam) => { const wm = solveG(D.G, lam)[0], L = D.X.map((f, j) => [Math.log(Math.abs(D.Z[j][0] - dot(wm, f)) + 1e-4)]); return {wm, ws:ridgeM(D.X, L, lam)[0]}; };
    const ms = (hd, h) => { const f = [1, ...h]; return [dot(hd.wm, f), Math.exp(dot(hd.ws, f) + .635)]; };
    let best = null;
    for (let seed = 1; seed <= 6; seed++){
      const F = net(seed), D = design(F, T - 28);
      LAMS.forEach(lam => { const hd = heads(D, lam); let nll = 0; for (let i = 0; i < nS; i++) for (let t = T - 28; t < T; t++){ const [m, sg] = ms(hd, F.Hs[i][t]); nll += Math.log(sg) + .5 * ((Y[i][t] / nu[i] - m) / sg) ** 2; } if (!best || nll < best.nll) best = {nll, lam, seed, F}; });
    }
    const F = best.F, hd = heads(design(F, T), best.lam), rS = M.rng(4242), Q = [], qs = [.1, .25, .5, .75, .9];
    let cov = 0, cov50 = 0; const paths0 = [], sigP = Array(H).fill(0);
    for (let i = 0; i < nS; i++){
      const P = Array.from({length:H}, () => []);
      for (let s = 0; s < S; s++){
        let h = F.Hs[i][T]; const path = [], rep = [];
        for (let k = 0; k < H; k++){
          const [m, sg] = ms(hd, h), z = Math.max(0, nu[i] * (m + sg * M.randn(rS)));
          P[k].push(z); path.push(z); rep.push([nu[i] * m, nu[i] * sg, z]);
          if (i === 0) sigP[k] += nu[i] * sg / S;
          if (k < H - 1) h = F.step(h, z / nu[i], T + k + 1, i);
        }
        if (i === 0 && s < 4) paths0.push({path, rep});
      }
      const q = qs.map(p => P.map(col => M.quantile(col, p)));
      for (let k = 0; k < H; k++){ const v = Y[i][T + k]; if (v >= q[0][k] && v <= q[4][k]) cov++; if (v >= q[1][k] && v <= q[3][k]) cov50++; }
      Q.push(q);
    }
    const i0 = 0, y = Y[i0], q = Q[i0], test = y.slice(T), snaive = snaiveOf(y, T, H, 7);
    const mae = M.mae(q[2], test), maeN = M.mae(snaive, test);
    const muIn = y.map((v, t) => t >= T - 56 && t < T ? nu[i0] * ms(hd, F.Hs[i0][t])[0] : null), sgIn = y.map((v, t) => t >= T - 56 && t < T ? nu[i0] * ms(hd, F.Hs[i0][t])[1] : null);
    const show = [0, ...nu.map((v, i) => [v, i]).filter(p => p[1] !== 0).sort((a, b) => b[0] - a[0]).map(p => p[1]).filter((_, j) => j === 0 || j === 6)];
    return {nS, N, T, H, S, Y, nu, i0, q, test, snaive, mae, maeN, cov:cov / (nS * H), cov50:cov50 / (nS * H), paths0, sigP, muIn, sgIn, show, seed:best.seed,
      rep:paths0[0].rep, wm0:hd.wm[0], sgMean:M.mean(sgIn.filter(v => v != null))};
  },
  steps:[
    {t:'Escala por série', d:'$z_{i,t}/\\nu_i$', cap:'As lojas vendem de dezenas a centenas de unidades por dia. Cada série é dividida pela sua escala $\\nu_i$ (1 + média histórica), para que a mesma rede trate todas na mesma faixa numérica.',
     live:R => `\\nu_1=${tn(R.nu[R.show[0]], 1)},\\;\\nu_{\\max}=${tn(Math.max(...R.nu), 1)},\\;\\nu_{\\min}=${tn(Math.min(...R.nu), 1)}\\quad(${R.nS}\\text{ lojas})`},
    {t:'RNN global', d:'mesmos pesos para todas', cap:'A mesma célula recorrente lê todas as lojas: a entrada é a venda escalada do dia anterior, o dia da semana e o log da escala. Os pesos são compartilhados, o estado é de cada loja.',
     live:R => `h_{i,t}=\\tanh\\big(Uh_{i,t-1}+W[\\,z_{i,t-1}/\\nu_i,\\;\\text{dia}_t,\\;\\log\\nu_i\\,]+b\\big),\\quad ${R.nS}\\times${R.T}\\text{ passos}`},
    {t:'Média e desvio', d:'duas cabeças: μ e σ', cap:'Duas cabeças lineares leem o estado: uma dá a média e a outra o log do desvio-padrão. O desvio muda com o dia: o fim de semana tem mais incerteza, e a rede capta isso.',
     live:R => `\\nu_1\\mu_{T+1}=${tn(R.rep[0][0], 1)},\\quad \\nu_1\\sigma_{T+1}=${tn(R.rep[0][1], 2)},\\quad \\bar\\sigma_{\\text{histórico}}=${tn(R.sgMean, 2)}`},
    {t:'Gaussiana', d:'verossimilhança', cap:'Cada dia vira uma distribuição normal completa, não um ponto. No treino, maximizar a log-verossimilhança equivale a ajustar a média e o desvio de cada dia ao mesmo tempo.',
     live:R => `\\log\\mathcal L=\\sum_{i,t}\\log\\phi\\Big(\\tfrac{z_{i,t}-\\nu_i\\mu_{i,t}}{\\nu_i\\sigma_{i,t}}\\Big)-\\log(\\nu_i\\sigma_{i,t}),\\quad z_{T+1}\\sim\\mathcal N(${tn(R.rep[0][0], 1)},\\,${tn(R.rep[0][1], 1)}^2)`},
    {t:'Amostragem', d:'realimenta a amostra', cap:'Para prever, sorteia-se um valor da gaussiana do dia, que vira a entrada do dia seguinte; repetindo 200 vezes obtêm-se 200 trajetórias coerentes no tempo, cada uma com a sua própria incerteza acumulada.',
     live:R => `\\tilde z_{T+1}=${tn(R.rep[0][2], 1)}\\;\\to\\;\\tilde z_{T+2}=${tn(R.rep[1][2], 1)}\\;\\to\\;\\tilde z_{T+3}=${tn(R.rep[2][2], 1)}\\;\\cdots\\quad(\\text{trajetória }1\\text{ de }${R.S})`},
    {t:'Quantis', d:'leque P10–P90', cap:'Os quantis das 200 amostras em cada horizonte formam o leque. A cobertura é medida nas 8 lojas: um intervalo de 80% bem calibrado deve conter cerca de 80% dos valores reais.',
     live:R => `\\text{cobertura}_{80\\%}=${tn(100 * R.cov, 0)}\\%,\\;\\text{cobertura}_{50\\%}=${tn(100 * R.cov50, 0)}\\%\\;(${R.nS}\\times${R.H}\\text{ pontos}),\\quad\\text{MAE}_{P50}=${tn(R.mae, 1)}\\;\\text{vs}\\;${tn(R.maeN, 1)}`}
  ],
  live:R => `\\text{cobertura do intervalo de 80\\%}=${tn(100 * R.cov, 0)}\\%\\quad\\text{MAE}_{P50}=${tn(R.mae, 1)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 1)}`,
  formula:[
    [[0, '\\tilde z_{i,t}=z_{i,t}/\\nu_i'], '\\quad', [1, 'h_{i,t}=f_\\theta(h_{i,t-1},\\,\\tilde z_{i,t-1},\\,x_{i,t})'], '\\quad', [2, '\\mu_{i,t}=w_\\mu^{\\top}h_{i,t},\\;\\;\\sigma_{i,t}=e^{\\,w_\\sigma^{\\top}h_{i,t}}']],
    [[3, 'z_{i,t}\\sim\\mathcal N\\big(\\nu_i\\mu_{i,t},\\,(\\nu_i\\sigma_{i,t})^2\\big)'], '\\quad', [4, '\\tilde z^{(s)}_{i,T+h}\\sim\\mathcal N(\\cdot)\\;\\to\\;h_{i,T+h+1}'], '\\quad', [5, '\\hat q_\\tau(h)=Q_\\tau\\{\\tilde z^{(s)}_{T+h}\\}_{s=1}^{200}']]
  ],
  diagram(K, R){
    const cx = [212, 322, 432], T = R.T, f1 = LAB.f1;
    let s = `${K.plate({x:172, y:6, w:302, h:284, label:`RNN global · mesmos pesos para as ${R.nS} lojas`, s:1})}`;
    R.show.forEach((i, j) => {
      const y0 = 26 + j * 54, d = R.Y[i].slice(T - 28, T);
      s += K.box({x:8, y:y0, w:100, h:44, s:0, n:0, badge:j === 0});
      s += K.spark({x:14, y:y0 + 7, w:60, h:30, data:d, s:0, n:0});
      s += K.txt(92, y0 + 19, '$ν_i$', {c:'tm', s:0});
      s += K.txt(92, y0 + 34, LAB.nf(R.nu[i], 0), {c:'tmb', s:0, n:0, hot:[0]});
      s += K.line(108, y0 + 22, 120, y0 + 22, {s:0});
    });
    s += `
      ${K.txt(58, 204, `⋯ ${R.nS} lojas`, {c:'tm', s:0, n:0, hot:[0]})}
      ${K.line(120, 48, 120, 170, {s:0})}
      ${K.edge([[120, 170], [136, 170]], {s:0, flow:false})}
      ${K.op({x:148, y:170, t:'÷', s:0, n:0})}
      ${K.txt(148, 196, '$ν_i$', {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.edge([[160, 170], [186, 170]], {s:1, n:0, hot:[0, 1]})}
      ${K.txt(322, 274, '$x_t$: dia da semana e escala log $ν_i$ da loja', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[458, 188], [470, 188]], {s:1, flow:false, noarrow:true})}
      ${K.edge([[464, 60], [494, 60]], {s:4, n:4})}`;
    cx.forEach((c, j) => {
      const [m, sg, z] = R.rep[j], u = Math.max(-3.3, Math.min(3.3, (z - m) / sg)), dx = c + u / 3.5 * 28, dy = 70 - 30 * Math.exp(-u * u / 2);
      s += K.box({x:c - 26, y:160, w:52, h:40, t:'tanh', s:1, n:1, badge:j === 0});
      s += K.edge([[c, 236], [c, 200]], {s:1});
      s += K.txt(c, 250, `$x_{T+${j + 1}}$`, {c:'tm', s:1, n:1});
      if (j < 2) s += K.edge([[c + 26, 188], [c + 84, 188]], {s:1});
      s += K.edge([[c, 160], [c, 130]], {s:2});
      s += K.box({x:c - 30, y:104, w:60, h:26, t:'μ · σ', s:2, n:2, badge:j === 0});
      s += K.edge([[c, 104], [c, 90]], {s:3});
      s += K.box({x:c - 32, y:30, w:64, h:60, s:3, n:3, badge:j === 0});
      s += K.line(c - 28, 70, c + 28, 70, {s:3});
      s += K.curve(bellPath(c, 70, 28, 30), {s:3, n:3});
      s += K.txt(c, 84, `${LAB.nf(m, 0)} ± ${LAB.nf(sg, 1)}`, {c:'tm', s:3, n:3, hot:[3]});
      s += K.line(f1(dx), 70, f1(dx), f1(dy), {s:4, n:4, c:'hot'});
      s += K.circle(f1(dx), 70, 3, {c:'solid', s:4, n:4});
      if (j < 2) s += K.edge([[c + 32, 52], [c + 70, 52], [c + 70, 170], [c + 84, 170]], {s:4, n:4, dash:true, lbl:j === 0 ? 'amostra' : null, lp:[c + 55, 44]});
    });
    const tail = R.Y[R.i0].slice(T - 20, T), q = R.q, last = tail[tail.length - 1];
    const lo = Math.min(...tail, ...q[0]) * .96, hi = Math.max(...tail, ...q[4]) * 1.03, W = 162, n = 20 + R.H, xo = 502 + 19 / (n - 1) * W, wf = R.H / (n - 1) * W;
    const fb = {x:xo, y:56, w:wf, h:112, lo, hi}, wPre = [last, ...q[0]], wPos = [last, ...q[4]];
    s += `
      ${K.box({x:494, y:30, w:178, h:148, s:4, n:4, badge:false})}
      ${K.txt(583, 46, `${R.S} trajetórias · loja 1`, {c:'tc', s:4, n:4})}
      ${K.spark({x:502, y:56, w:19 / (n - 1) * W, h:112, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${R.paths0.slice(0, 4).map(p => K.curve(K.sv([last, ...p.path], fb), {s:4, n:4, c:'thin'})).join('')}
      <path class="rc" d="${bandPath(wPre, wPos, fb)}" data-s="5" data-h="" style="--bc:${LAB.col(5)};fill:var(--bc);fill-opacity:.2;stroke:none"/>
      ${K.curve(K.sv([last, ...q[2]], fb), {s:5, n:5})}
      ${K.line(f1(xo), 54, f1(xo), 170, {s:4, c:'dsh'})}
      ${K.edge([[583, 178], [583, 196]], {s:5})}
      ${K.box({x:494, y:196, w:178, h:44, s:5, n:5})}
      ${K.txt(583, 214, 'quantis das amostras', {c:'t1', s:5, n:5})}
      ${K.txt(583, 231, 'P10 · P50 · P90 por dia', {c:'t2', s:5, n:5})}
      ${K.txt(583, 258, `cobertura 80%: ${LAB.nf(100 * R.cov, 0)}%`, {c:'tmb', s:5, n:5, hot:[5]})}`;
    return s;
  },
  chart(R){
    const T = R.T, y = R.Y[R.i0], q = R.q;
    const k80 = 1.2816, bLo = R.muIn.map((m, t) => m == null ? NaN : m - k80 * R.sgIn[t]), bHi = R.muIn.map((m, t) => m == null ? NaN : m + k80 * R.sgIn[t]);
    return {
      W:520, H:300, x:[T - 42, R.N - 1], xlabel:'dia', xticks:relTicks(T, 42, 14, 14, 'd'),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.66, ylabel:'vendas da loja 1 (unid.)', layers:[
          {type:'line', pts:y.slice(T - 42, T).map((v, i) => [T - 42 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'band', lo:bLo.slice(T - 42, T), hi:bHi.slice(T - 42, T), x0:T - 42, s:3, n:3, op:.16, label:'μ ± 1,28σ (1 passo)'},
          ...R.Y.map((yj, j) => j === R.i0 ? null : {type:'line', pts:yj.slice(T - 42, T).map((v, i) => [T - 42 + i, v / R.nu[j] * R.nu[R.i0]]), s:1, n:1, w:.9, c:'only thin', hot:[1], label:j === 1 ? 'outras lojas (reescaladas)' : null}).filter(Boolean),
          {type:'line', pts:R.muIn.slice(T - 42, T).map((v, i) => [T - 42 + i, v]), s:2, n:2, w:1.2, c:'only', hot:[2]},
          ...R.paths0.slice(0, 4).map((p, j) => ({type:'line', data:[y[T - 1], ...p.path], x0:T - 1, s:4, n:4, w:1.1, c:'only thin', hot:[4], label:j === 0 ? 'amostras' : null})),
          {type:'band', lo:q[0], hi:q[4], x0:T, s:5, n:5, op:.15, label:'P10–P90'},
          {type:'band', lo:q[1], hi:q[3], x0:T, s:5, n:5, op:.22},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2.3, label:'real'},
          {type:'line', data:q[2], x0:T, s:5, n:5, w:2.3, hot:[5], label:'P50'}
        ]},
        {h:.34, ylabel:'σ emitido (unid.)', layers:[
          {type:'line', pts:R.sgIn.slice(T - 42, T).map((v, i) => [T - 42 + i, v]), s:2, n:2, w:1.6, hot:[2]},
          {type:'line', data:R.sigP, x0:T, s:4, n:4, w:1.8, dash:true, hot:[4]}
        ]}
      ],
      readouts:[
        {label:'cobertura 80%', v:100 * R.cov, dec:0, suf:'%', s:5, n:5},
        {label:'MAE P50', v:R.mae, dec:1, s:5, n:5},
        {label:'sazonal', v:R.maeN, dec:1, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   ES-RNN — Holt-Winters local + rede global sobre a série normalizada
   =================================================================== */
/* séries mensais heterogêneas (estilo M4): nível, crescimento, sazonalidade multiplicativa e ruído próprios */
function mensaisM4(nS = 6, N = 144, seed = 23){
  const r = M.rng(seed), out = [];
  for (let i = 0; i < nS; i++){
    const L0 = 80 * Math.exp(3.4 * r()), g = -.003 + .013 * r(), amp = .07 + .18 * r(), ph = 2 * Math.PI * r(), nsd = .015 + .015 * r(); let u = 0; const y = [];
    for (let t = 0; t < N; t++){ u = .3 * u + nsd * M.randn(r); const m = t % 12, s = 1 + amp * (Math.sin(2 * Math.PI * m / 12 + ph) + .35 * Math.sin(4 * Math.PI * m / 12 + 2 * ph)); y.push(L0 * Math.exp(g * t + u) * s); }
    out.push(y);
  }
  return out;
}
const smape = (a, f) => 200 * M.mean(a.map((v, i) => Math.abs(v - f[i]) / (Math.abs(v) + Math.abs(f[i]))));
LAB.add({
  id:'esrnn', ord:60, tipo:'dl', fam:'rnn', apps:['escala','macro','demanda'], topics:['esrnn'],
  name:'ES-RNN — Holt-Winters local + rede global',
  title:'O híbrido vencedor da M4: cada série tem o seu nível e a sua sazonalidade; uma rede comum a todas prevê a forma da trajetória já normalizada',
  oque:'Dois níveis de parâmetros: localmente, um Holt-Winters multiplicativo por série ($\\alpha_i,\\gamma_i$) estima nível $\\ell_t$ e sazonalidade $s_t$; globalmente, uma rede recorrente lê a janela dividida por eles e prevê a continuação em log.',
  quando:'Milhares de séries heterogêneas em escala e sazonalidade (competições M, varejo, indicadores), em que o padrão de tendência é compartilhável depois da normalização.',
  limite:'Parâmetros por série tornam o modelo transdutivo (série nova pede novos $\\alpha_i,\\gamma_i$); o treino conjunto original é delicado e não virou biblioteca de uso amplo.',
  exec:'hibrida',
  execNote:'Seis séries mensais sintéticas. O Holt-Winters de cada uma é <b>ajustado de verdade</b> (grade de $\\alpha,\\gamma$ pelo erro em log de 1 passo). A rede global é uma RNN tanh de <b>24 unidades</b> com pesos fixos, lendo janelas de 12 meses de todas as séries; só a <b>cabeça</b> de 12 saídas é treinada, por ridge. No original (Smyl, 2018) tudo é treinado junto por gradiente, com LSTMs dilatadas.',
  summary:'O Holt-Winters de cada série tira escala e sazonalidade; as janelas normalizadas de todas as séries treinam a mesma rede, que aprende a forma da tendência; a previsão volta à escala multiplicando por $\\ell_T$ e $s_{T+h}$. O ganho sobre o Holt-Winters sozinho vem da tendência que ele não modela.',
  run(){
    const nS = 6, N = 144, H = 12, L = 12, T = N - H, Hd = 24, Ys = mensaisM4(nS, N, 23);
    const hw = (y, a, gm) => { const l0 = M.mean(y.slice(0, 12)), l = Array(12).fill(l0), s = y.slice(0, 12).map(v => v / l0); let sse = 0; for (let t = 12; t < T; t++){ sse += Math.log(y[t] / (l[t - 1] * s[t - 12])) ** 2; l.push(a * y[t] / s[t - 12] + (1 - a) * l[t - 1]); s.push(gm * y[t] / l[t] + (1 - gm) * s[t - 12]); } return {l, s, sse, a, gm}; };
    const HW = Ys.map(y => { let b = null; for (let a = .05; a < .96; a += .05) for (const gm of [.01, .03, .05, .1, .15, .2, .3, .4, .5]){ const f = hw(y, a, gm); if (!b || f.sse < b.sse) b = f; } return b; });
    const win = (i, t) => Array.from({length:L}, (_, j) => Math.log(Ys[i][t - L + 1 + j] / (HW[i].l[t] * HW[i].s[t - L + 1 + j])));
    const tgt = (i, t) => Array.from({length:H}, (_, h) => Math.log(Ys[i][t + 1 + h] / (HW[i].l[t] * HW[i].s[t + 1 + h - 12])));
    const net = seed => { const r = M.rng(seed), W = randV(r, Hd, 1.2), U = scaleRad(randM(r, Hd, Hd, 1), .9), b = randV(r, Hd, .2); return w => { let h = Array(Hd).fill(0); w.forEach(v => { h = U.map((row, k) => Math.tanh(dot(row, h) + W[k] * 4 * v + b[k])); }); return [1, ...h, ...w]; }; };
    const design = (f, end) => { const X = [], Yt = []; for (let i = 0; i < nS; i++) for (let t = 23; t + H < end; t++){ X.push(f(win(i, t))); Yt.push(tgt(i, t)); } return gram(X, Yt); };
    const fcOf = (f, B, i, t) => predM(B, f(win(i, t))).map((v, h) => Math.exp(v) * HW[i].l[t] * HW[i].s[t + 1 + h - 12]);
    let best = null;
    for (let seed = 1; seed <= 6; seed++){
      const f = net(seed), G = design(f, T - H);
      LAMS.forEach(lam => { const B = solveG(G, lam); let e = 0; for (let i = 0; i < nS; i++) e += smape(Ys[i].slice(T - H, T), fcOf(f, B, i, T - H - 1)); if (!best || e < best.e) best = {e, lam, seed, f}; });
    }
    const f = best.f, B = solveG(design(f, T), best.lam), o = T - 1;
    const fcES = Ys.map((_, i) => fcOf(f, B, i, o)), fcHW = Ys.map((_, i) => Array.from({length:H}, (_, h) => HW[i].l[o] * HW[i].s[o + 1 + h - 12]));
    const sES = M.mean(Ys.map((y, i) => smape(y.slice(T), fcES[i]))), sHW = M.mean(Ys.map((y, i) => smape(y.slice(T), fcHW[i]))), sN = M.mean(Ys.map(y => smape(y.slice(T), y.slice(T - 12, T))));
    const xw = Ys.map((_, i) => win(i, o)), xf = fcES.map((fc, i) => fc.map((v, h) => Math.log(v / (HW[i].l[o] * HW[i].s[o + 1 + h - 12]))));
    const gro = Ys.map(y => Math.log(y[T - 1] / y[T - 25]) / 24), i0 = gro.indexOf(Math.max(...gro)), y = Ys[i0];
    return {nS, N, T, H, L, Ys, HW:HW.map(h => ({a:h.a, gm:h.gm})), i0, y, l:HW[i0].l, s:HW[i0].s, fcES, fcHW, test:y.slice(T), sES, sHW, sN, xw, xf, seed:best.seed,
      sE0:smape(y.slice(T), fcES[i0]), sH0:smape(y.slice(T), fcHW[i0])};
  },
  steps:[
    {t:'Holt-Winters local', d:'$\\ell_t$ e $s_t$ por série', cap:'Cada série ganha o seu Holt-Winters multiplicativo, sem tendência: nível e índices sazonais atualizados mês a mês, com $\\alpha_i$ e $\\gamma_i$ próprios. Escala e sazonalidade ficam com a parte local.',
     live:R => `\\alpha_{${R.i0 + 1}}=${tn(R.HW[R.i0].a, 2)},\\;\\gamma_{${R.i0 + 1}}=${tn(R.HW[R.i0].gm, 2)},\\quad \\ell_T=${tn(R.l[R.T - 1], 1)},\\quad s_{T}=${tn(R.s[R.T - 1], 3)}`},
    {t:'Normalização', d:'divide por $\\ell_T s_t$, log', cap:'A janela de 12 meses é dividida pelo nível atual e pelos índices sazonais e passa ao log. O que sobra é a forma local da trajetória, perto de zero, comparável entre séries de escalas muito diferentes.',
     live:R => `\\tilde x_{T-j}=\\log\\dfrac{y_{T-j}}{\\ell_T\\,s_{T-j}}:\\;${R.xw[R.i0].slice(-4).map(v => tn(v, 3)).join(';\\,')}`},
    {t:'Rede global', d:'mesmos pesos, 6 séries', cap:'Uma única rede recorrente lê as janelas normalizadas de todas as séries. Ela vê exemplos de crescimento, estabilidade e queda de todas, e aprende a forma da continuação.',
     live:R => `h_j=\\tanh(Uh_{j-1}+w\\,\\tilde x_{T-12+j}+b),\\; j=1..12,\\quad ${R.nS}\\text{ séries}\\times${R.T - 23 - R.H}\\text{ janelas}`},
    {t:'Cabeça', d:'12 meses em log', cap:'Uma camada linear lê o último estado e, por uma conexão residual, a própria janela, e devolve os 12 meses seguintes ainda na escala normalizada: valores perto de zero significam seguir o nível atual.',
     live:R => `\\hat x_{T+1}=${tn(R.xf[R.i0][0], 3)},\\;\\hat x_{T+6}=${tn(R.xf[R.i0][5], 3)},\\;\\hat x_{T+12}=${tn(R.xf[R.i0][11], 3)}`},
    {t:'Desnormalização', d:'$\\times\\,\\ell_T s_{T+h}$, exp', cap:'A previsão volta à escala da série: exponencial, vezes o nível atual e o índice sazonal do mês. O sMAPE das 6 séries mostra o ganho sobre o Holt-Winters sozinho, que não tem tendência.',
     live:R => `\\hat y_{T+1}=e^{${tn(R.xf[R.i0][0], 3)}}\\cdot${tn(R.l[R.T - 1], 1)}\\cdot${tn(R.s[R.T - 12], 3)}=${tn(R.fcES[R.i0][0], 1)}\\quad\\text{sMAPE}=${tn(R.sES, 2)}\\%\\;\\text{vs}\\;${tn(R.sHW, 2)}\\%`}
  ],
  live:R => `\\text{sMAPE das 6 séries}:\\;\\text{ES-RNN}=${tn(R.sES, 2)}\\%,\\;\\text{Holt-Winters}=${tn(R.sHW, 2)}\\%,\\;\\text{sazonal ingênuo}=${tn(R.sN, 2)}\\%`,
  formula:[
    [[0, '\\ell_t=\\alpha_i\\tfrac{y_t}{s_{t-12}}+(1-\\alpha_i)\\ell_{t-1},\\;\\; s_t=\\gamma_i\\tfrac{y_t}{\\ell_t}+(1-\\gamma_i)s_{t-12}'], '\\quad', [1, '\\tilde x_{t-j}=\\log\\tfrac{y_{t-j}}{\\ell_t\\,s_{t-j}}']],
    [[2, 'h=\\text{RNN}_\\theta(\\tilde x_{t-11:t})'], '\\quad', [3, '\\hat x_{t+h}=v_h^{\\top}[1,\\,h,\\,\\tilde x_{t-11:t}]'], '\\quad', [4, '\\hat y_{t+h}=e^{\\hat x_{t+h}}\\,\\ell_t\\,s_{t+h-12}']]
  ],
  diagram(K, R){
    const T = R.T, y = R.y, lv = R.l.slice(12, T), sv = R.s.slice(T - 12, T), xw = R.xw[R.i0], xf = R.xf[R.i0];
    const tail = y.slice(T - 12, T), lo = Math.min(...tail, ...R.fcES[R.i0], ...R.fcHW[R.i0]) * .97, hi = Math.max(...tail, ...R.fcES[R.i0], ...R.fcHW[R.i0]) * 1.02;
    const fb = {y:226, h:48, lo, hi}, mx = a => Math.max(.04, ...a.map(Math.abs));
    return `
      ${K.txt(56, 20, `série ${R.i0 + 1} de ${R.nS}`, {c:'t1', s:0})}
      ${K.box({x:8, y:28, w:96, h:64, s:0, n:0})}
      ${K.spark({x:14, y:36, w:84, h:48, data:y.slice(0, T), s:0, n:0, fill:true})}
      ${K.edge([[104, 60], [124, 60]], {s:0})}
      ${K.txt(184, 28, 'local: um por série', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.box({x:124, y:36, w:120, h:48, s:0, n:0, badge:false})}
      ${K.txt(184, 56, 'Holt-Winters', {c:'t1', s:0, n:0})}
      ${K.txt(184, 74, `$α$ = ${LAB.nf(R.HW[R.i0].a, 2)} · $γ$ = ${LAB.nf(R.HW[R.i0].gm, 2)}`, {c:'t2', s:0, n:0})}
      ${K.edge([[244, 46], [268, 46]], {s:0})}
      ${K.edge([[244, 74], [256, 74], [256, 92], [268, 92]], {s:0})}
      ${K.box({x:268, y:22, w:92, h:40, s:0, n:0, badge:false})}
      ${K.txt(276, 46, '$ℓ_t$', {c:'tmb', a:'start', s:0, n:0, hot:[0]})}
      ${K.spark({x:294, y:28, w:60, h:28, data:lv, s:0, n:0})}
      ${K.box({x:268, y:72, w:92, h:40, s:0, n:0, badge:false})}
      ${K.txt(276, 96, '$s_t$', {c:'tmb', a:'start', s:0, n:0, hot:[0]})}
      ${K.bars({x:294, y:78, w:60, h:28, data:sv.map(v => v - 1), signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[56, 92], [56, 176], [124, 176]], {s:1, n:1, lbl:'$y_{t−j}$', lp:[90, 169]})}
      ${K.edge([[184, 84], [184, 156]], {s:1, n:1, lbl:'$ℓ_T$ e $s_{t−j}$', lp:[190, 124], la:'start'})}
      ${K.box({x:124, y:156, w:120, h:40, t:'normaliza', sub:'÷ $ℓ_T s_{t−j}$ e log', s:1, n:1})}
      ${K.edge([[244, 180], [260, 180]], {s:1})}
      ${K.txt(308, 142, `${R.nS} janelas normalizadas`, {c:'tm', s:1, n:1, hot:[1]})}
      ${K.box({x:268, y:150, w:96, h:52, s:1, n:1, c:'ghost', badge:false})}
      ${K.box({x:264, y:154, w:96, h:52, s:1, n:1, c:'ghost', badge:false})}
      ${K.box({x:260, y:158, w:96, h:52, s:1, n:1, badge:false})}
      ${K.bars({x:266, y:164, w:84, h:40, data:xw, signed:true, lo:-mx(xw), hi:mx(xw), s:1, n:1, gap:.3})}
      ${K.plate({x:376, y:134, w:200, h:156, label:'rede global · mesmos pesos', s:2, c:'tint'})}
      ${K.edge([[356, 182], [392, 182]], {s:2, n:2})}
      ${[414, 470, 526].map((c, j) => K.box({x:c - 22, y:166, w:44, h:32, t:'tanh', s:2, n:2, badge:j === 0})).join('')}
      ${K.edge([[436, 182], [448, 182]], {s:2})}${K.edge([[492, 182], [504, 182]], {s:2})}
      ${K.txt(470, 216, '12 passos, um mês por vez', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[526, 198], [526, 230]], {s:3})}
      ${K.edge([[308, 210], [308, 254], [448, 254]], {s:3, n:3, dash:true, lbl:'residual', lp:[386, 248]})}
      ${K.box({x:448, y:230, w:116, h:48, s:3, n:3})}
      ${K.bars({x:454, y:236, w:104, h:36, data:xf, signed:true, lo:-mx(xf), hi:mx(xf), s:3, n:3, gap:.3})}
      ${K.txt(412, 278, 'ridge · 12 saídas', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[360, 42], [634, 42], [634, 108]], {s:4, n:0})}
      ${K.edge([[360, 92], [600, 92], [600, 120], [622, 120]], {s:4, n:0})}
      ${K.op({x:634, y:120, t:'×', s:4, n:4})}
      ${K.txt(646, 104, '$ℓ_T s_{T+h}$', {c:'tm', a:'start', s:4, n:4, hot:[4]})}
      ${K.edge([[634, 132], [634, 152]], {s:4})}
      ${K.edge([[564, 254], [580, 254], [580, 174], [596, 174]], {s:4, n:3, hot:[3, 4]})}
      ${K.box({x:596, y:152, w:76, h:44, t:'exp · ×', sub:'volta à escala', s:4, n:4})}
      ${K.edge([[634, 196], [634, 210]], {s:4})}
      ${K.box({x:596, y:210, w:76, h:72, s:4, n:4, badge:false})}
      ${K.spark({...fb, x:602, w:30, data:tail, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fcHW[R.i0], {...fb, x:634, w:32}), {s:4, n:0, dash:true, c:'thin'})}
      ${K.curve(K.sv(R.fcES[R.i0], {...fb, x:634, w:32}), {s:4, n:4})}
      ${K.line(633, 222, 633, 276, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, y = R.y, x0 = T - 48;
    const nl = [];
    R.xw.forEach((w, i) => { const main = i === R.i0; nl.push({type:'line', data:w, x0:T - 12, s:1, n:1, w:main ? 2 : 1, c:main ? '' : 'thin', label:i === 0 ? 'janelas normalizadas' : null}); nl.push({type:'line', data:[w[w.length - 1], ...R.xf[i]], x0:T - 1, s:3, n:3, w:main ? 2 : 1, c:main ? '' : 'thin', hot:[3], label:i === 0 ? 'previsão normalizada' : null}); });
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês', xticks:relTicks(T, 48, 12, 12, 'm'),
      origin:{x:T - .5, label:'origem', s:3},
      panels:[
        {h:.62, ylabel:`série ${R.i0 + 1} (nível)`, layers:[
          {type:'line', pts:y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', pts:R.l.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, w:1.2, dash:true, label:'nível $ℓ_t$'},
          {type:'line', data:R.fcHW[R.i0], x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'Holt-Winters sozinho'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.3, label:'real'},
          {type:'line', data:R.fcES[R.i0], x0:T, s:4, n:4, w:2.4, hot:[4], label:'ES-RNN'},
          {type:'scan', data:R.fcES[R.i0], x0:T, s:4, n:4}
        ]},
        {h:.38, ylabel:'escala normalizada (log)', zero:true, layers:[
          {type:'hline', y:0, s:1, n:1},
          {type:'region', from:T - 12.5, to:T - .5, s:2, n:2, hot:[2], c:'only', text:'12 passos da RNN'},
          ...nl
        ]}
      ],
      readouts:[
        {label:'sMAPE ES-RNN', v:R.sES, dec:2, suf:'%', s:4, n:4},
        {label:'Holt-Winters', v:R.sHW, dec:2, suf:'%', s:4, n:0},
        {label:'$\\alpha$', v:R.HW[R.i0].a, dec:2, s:0, n:0}
      ]
    };
  }
});

/* ===================================================================
   TCN — pilha de convoluções causais dilatadas
   =================================================================== */
/* vazão de uma linha medida a cada 5 min: ciclo de 12 leituras (1 h), pico na 4ª leitura, ruído AR(1) e ruído de medição */
function sensorCiclo(N = 600, seed = 5){
  const r = M.rng(seed), y = []; let u = 0;
  for (let t = 0; t < N; t++){ u = .7 * u + .7 * M.randn(r); const ph = 2 * Math.PI * (t % 12) / 12; y.push(60 + 7 * Math.sin(ph) + 3 * Math.cos(2 * ph + .8) + (t % 12 === 3 ? 5 : 0) + u + 1.4 * M.randn(r)); }
  return y;
}
const TCN_D = [1, 2, 4, 8];
/* nós de cada camada que alimentam a saída em T (árvore binária do campo receptivo) */
const tcnTree = (() => { const S = [[15]]; for (let l = 3; l >= 0; l--){ const d = TCN_D[l], up = S[0], s = new Set(); up.forEach(c => { s.add(c); if (c - d >= 0) s.add(c - d); }); S.unshift([...s].sort((a, b) => a - b)); } return S; })();
LAB.add({
  id:'tcn', ord:10, tipo:'dl', fam:'cnn', apps:['operacoes','energia'], topics:['tcn','causal_conv','dilated_conv'],
  name:'TCN — convoluções causais dilatadas',
  title:'Temporal Convolutional Network: quatro camadas causais com dilatação 1, 2, 4 e 8 enxergam 16 leituras com um kernel de tamanho 2',
  oque:'Rede convolucional 1D para séries: cada camada aplica um filtro **causal** (só olha o passado) com dilatação $d$ crescente, de modo que o campo receptivo dobra a cada camada; blocos residuais somam a entrada à saída e estabilizam a pilha.',
  quando:'Séries de alta frequência (sensores, energia, tráfego) em que se quer treino paralelo e memória longa controlada, como alternativa às recorrentes.',
  limite:'O campo receptivo é fixo: o que está além dele é invisível. Sazonalidades longas pedem mais camadas, dilatações maiores ou kernels maiores.',
  exec:'hibrida',
  execNote:'As quatro camadas rodam de verdade sobre a série (16 canais, kernel 2, ReLU e conexão residual), com <b>filtros fixos sorteados</b>; só a <b>cabeça linear</b> de 12 saídas é treinada, por ridge (semente e $\\lambda$ escolhidos em 3 horas de validação), e avaliada em 9 origens horárias fora do treino. A sensibilidade do painel de baixo é a derivada numérica real da previsão em relação a cada leitura.',
  summary:'A janela causal entra por baixo; cada camada combina dois instantes separados por $d=1,2,4,8$; a saída em $T$ depende de exatamente 16 leituras, e nada antes disso. A cabeça linear lê os 16 canais do topo e devolve a próxima hora.',
  run(){
    const N = 600, Ttr = 480, H = 12, C = 16, NO = 9, y = sensorCiclo(N, 5), {mu, sd, x} = zstd(y, Ttr);
    const make = seed => { const r = M.rng(seed); return TCN_D.map((d, l) => { const ci = l ? C : 1; return {d, A:randM(r, C, ci, 1.2 / Math.sqrt(ci)), Bm:randM(r, C, ci, 1.2 / Math.sqrt(ci)), b:randV(r, C, .1), R:l ? null : randV(r, C, 1)}; }); };
    const fwd = (Ls, xs) => { let h = xs.map(v => [v]); const outs = []; Ls.forEach((ly, l) => { const nh = h.map((ht, t) => { const hp = t - ly.d >= 0 ? h[t - ly.d] : null; return ly.A.map((row, c) => relu((hp ? dot(row, hp) : 0) + dot(ly.Bm[c], ht) + ly.b[c]) + (l ? ht[c] : ly.R[c] * ht[0])); }); outs.push(nh); h = nh; }); return outs; };
    let best = null;
    for (let seed = 1; seed <= 4; seed++){ const Ls = make(seed), O = fwd(Ls, x), f = t => [1, ...O[3][t]]; valMIMO(f, x, 24, Ttr, H).forEach(v => { if (!best || v.e < best.e) best = {e:v.e, lam:v.lam, seed, Ls, O}; }); }
    const {Ls, O} = best, feat = t => [1, ...O[3][t]], B = solveG(gramMIMO(feat, x, 24, Ttr, H), best.lam);
    const ev = rollEval(feat, B, y, mu, sd, Array.from({length:NO}, (_, j) => Ttr - 1 + 12 * j), H, 12), T = Ttr + 12 * (NO - 1), o = T - 1;
    const fc = predM(B, feat(o)).map(v => v * sd + mu), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 12);
    /* sensibilidade |∂x̂_{T+1}/∂x_{T−j}| por diferença finita na janela local */
    const Wn = 40, win = x.slice(o - Wn + 1, o + 1), top = W => fwd(Ls, W)[3][Wn - 1], y1 = W => dot(B[0], [1, ...top(W)]), base = y1(win), eps = 1e-4;
    const sens = Array.from({length:24}, (_, j) => { const W2 = win.slice(); W2[Wn - 1 - j] += eps; return Math.abs(y1(W2) - base) / eps; });
    const sMax = Math.max(...sens), rf = sens.findIndex((v, j) => j > 0 && sens.slice(j).every(z => z < 1e-9));
    const l1 = O[0][o], c0 = l1.indexOf(Math.max(...l1)), L0 = Ls[0], pre = {a:L0.A[c0][0] * x[o - 1], b:L0.Bm[c0][0] * x[o], c:L0.b[c0], r:L0.R[c0] * x[o]};
    const nrm = v => Math.hypot(...v), resid = O[3][o].map((v, c) => v - O[2][o][c]);
    const chan = (l, c) => { const s = O[l].slice(T - 48, T).map(h => h[c]), m = Math.max(...s.map(Math.abs)) || 1; return s.map(v => v / m); };
    const l3 = O[2][o], c3 = l3.indexOf(Math.max(...l3));
    const share = O[3].slice(T - 48, T).map((h, k) => { const t = T - 48 + k; return nrm(h.map((v, c) => v - O[2][t][c])) / (nrm(h) || 1); });
    const npar = TCN_D.reduce((a, d, l) => a + 2 * C * (l ? C : 1) + C + (l ? 0 : C), 0);
    return {N, T, Ttr, H, C, NO, y, x, fc, test, snaive, mae:ev.mae, maeN:ev.maeN, seed:best.seed, lam:best.lam, sens:sens.map(v => v / sMax), sensRaw:sens, rf, pre, c0, h1:l1[c0], c3, h3:l3[c3],
      ch1:chan(0, c0), ch3:chan(2, c3), share, rN:nrm(resid), tN:nrm(O[3][o]), npar, win16:x.slice(o - 15, o + 1)};
  },
  steps:[
    {t:'Janela causal', d:'só o passado entra', cap:'A rede vê as leituras até $T$ e nenhuma depois: cada filtro é deslocado para trás (preenchimento só à esquerda), por isso a previsão nunca usa o futuro, nem no treino.',
     live:R => `x_T=${tn(R.x[R.T - 1], 2)},\\;x_{T-1}=${tn(R.x[R.T - 2], 2)},\\;x_{T-2}=${tn(R.x[R.T - 3], 2)}\\quad(\\text{padronizadas},\\;12\\text{ leituras}=1\\text{ h})`},
    {t:'Camada d = 1', d:'kernel 2, vizinhos', cap:'A primeira camada combina cada leitura com a anterior, em 16 canais, e aplica ReLU; uma projeção $1\\times1$ da entrada é somada (residual). Cada nó vê 2 leituras.',
     live:R => `h^{(1)}_{T,${R.c0 + 1}}=\\text{ReLU}(${tn(R.pre.a, 2)}${R.pre.b < 0 ? '' : '+'}${tn(R.pre.b, 2)}${R.pre.c < 0 ? '' : '+'}${tn(R.pre.c, 2)})${R.pre.r < 0 ? '' : '+'}${tn(R.pre.r, 2)}=${tn(R.h1, 3)}`},
    {t:'Camadas d = 2 e 4', d:'pulam 2 e 4 passos', cap:'As camadas seguintes usam o mesmo kernel de tamanho 2, mas com furos: a de $d=2$ combina $t$ e $t-2$, a de $d=4$ combina $t$ e $t-4$. O campo receptivo dobra a cada camada sem aumentar os pesos.',
     live:R => `\\text{campo}(h^{(2)})=4,\\;\\text{campo}(h^{(3)})=8\\quad h^{(3)}_{T,${R.c3 + 1}}=${tn(R.h3, 3)}`},
    {t:'Campo receptivo', d:'d = 8: 16 leituras', cap:'Com $d=8$ no topo, a saída em $T$ depende de exatamente 16 leituras. O painel de baixo confirma numericamente: a derivada da previsão em relação a $x_{T-j}$ é zero a partir de $j=16$.',
     live:R => `\\text{RF}=1+(k-1)\\textstyle\\sum d=1+1+2+4+8=16,\\quad \\Big|\\tfrac{\\partial\\hat x_{T+1}}{\\partial x_{T-16}}\\Big|=0,\\quad |\\theta_{\\text{conv}}|=${R.npar}`},
    {t:'Bloco residual', d:'$h+\\text{ReLU}(\\cdot)$', cap:'Cada camada soma a sua entrada à saída do filtro: a informação atravessa a pilha pela identidade e cada camada só acrescenta uma correção. É isso que permite empilhar dezenas de camadas.',
     live:R => `\\|h^{(4)}_T-h^{(3)}_T\\|=${tn(R.rN, 2)}\\;\\text{de}\\;\\|h^{(4)}_T\\|=${tn(R.tN, 2)}\\quad(\\text{parcela nova da última camada})`},
    {t:'Cabeça linear', d:'12 leituras de uma vez', cap:'Uma camada linear lê os 16 canais do topo em $T$ e emite a próxima hora inteira (12 leituras). É a única parte treinada aqui, avaliada em 9 origens fora do treino contra o sazonal ingênuo.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\hat y_{T+12}=${tn(R.fc[11], 1)}\\quad\\text{MAE}_{9\\text{ origens}}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE em 9 origens}:\\;\\text{TCN}=${tn(R.mae, 2)},\\;\\text{sazonal}=${tn(R.maeN, 2)}\\quad\\text{campo receptivo}=${R.rf}\\text{ leituras}`,
  formula:[
    [[0, 'h^{(0)}_t=x_t'], '\\quad', [1, 'z^{(\\ell)}_t=W^{(\\ell)}_0h^{(\\ell-1)}_{t-d_\\ell}+W^{(\\ell)}_1h^{(\\ell-1)}_t+b^{(\\ell)}'], '\\quad', [2, 'd_\\ell=2^{\\ell-1}']],
    [[3, '\\text{RF}=1+(k-1)\\textstyle\\sum_\\ell d_\\ell'], '\\quad', [4, 'h^{(\\ell)}_t=h^{(\\ell-1)}_t+\\text{ReLU}(z^{(\\ell)}_t)'], '\\quad', [5, '\\hat x_{T+1:T+12}=V\\,[1,h^{(4)}_T]']]
  ],
  diagram(K, R){
    const X = c => 56 + 22 * c, ys = [196, 168, 124, 80, 38], f1 = LAB.f1, stOf = [0, 1, 2, 2, 3];
    const tail = R.y.slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc) - 1, hi = Math.max(...tail, ...R.fc) + 1;
    let s = `
      ${K.txt(8, 218, '$x_t$', {c:'tmb', a:'start', s:0, n:0, hot:[0]})}
      ${K.bars({x:45, y:198, w:352, h:36, data:R.win16, signed:true, s:0, n:0, gap:.35})}
      ${K.line(45, 236, 397, 236, {s:0})}
      ${K.txt(386, 250, '$T$', {c:'tm', s:0, n:0})}${K.txt(56, 250, '$T−15$', {c:'tm', s:0, n:0})}
      ${K.txt(221, 250, 'janela causal: só o passado', {c:'tm', s:0, n:0, hot:[0]})}`;
    for (let l = 1; l <= 4; l++){
      const st = stOf[l], d = TCN_D[l - 1], yy = ys[l], yp = ys[l - 1];
      s += K.txt(8, yy + 4, `d = ${d}`, {c:'tmb', a:'start', s:st, n:st, hot:[st]});
      tcnTree[l].forEach(c => [c, c - d].forEach(src => { if (src < 0) return; const y0 = l === 1 ? yp : yp - 5; s += K.line(f1(X(src)), y0, f1(X(c)), yy + 5, {s:st, n:st}); }));
      for (let c = 0; c < 16; c++){ const on = tcnTree[l].includes(c); s += K.circle(f1(X(c)), yy, on ? 4.6 : 3.4, {s:st, n:st, c:on ? 'solid' : ''}); }
    }
    s += `
      ${K.txt(386, 22, '$h^{(4)}_T$', {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.line(45, 264, 45, 272, {s:3})}${K.line(397, 264, 397, 272, {s:3})}
      ${K.line(45, 268, 397, 268, {s:3, c:'dsh'})}
      ${K.txt(221, 286, `campo receptivo: ${R.rf} leituras`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.plate({x:436, y:12, w:236, h:156, label:'bloco residual (camada ℓ)', s:4})}
      ${K.txt(512, 160, '$h^{(ℓ−1)}$', {c:'tm', a:'end', s:4, n:4})}
      ${K.edge([[520, 162], [520, 136]], {s:4})}
      ${K.box({x:476, y:112, w:88, h:24, t:'conv k=2 · d', s:4, n:4})}
      ${K.edge([[520, 112], [520, 96]], {s:4})}
      ${K.box({x:476, y:72, w:88, h:24, t:'ReLU', s:4, n:4, badge:false})}
      ${K.edge([[520, 72], [520, 63]], {s:4})}
      ${K.op({x:520, y:52, r:11, t:'+', s:4, n:4})}
      ${K.edge([[520, 150], [612, 150], [612, 52], [531, 52]], {s:4, n:4, dash:true, lbl:'identidade', lp:[618, 104], la:'start'})}
      ${K.edge([[509, 52], [452, 52]], {s:4, lbl:'$h^{(ℓ)}$', lp:[476, 45]})}
      ${K.edge([[391, 38], [420, 38], [420, 208], [440, 208]], {s:5, n:5})}
      ${K.box({x:440, y:190, w:104, h:36, t:'Dense · ridge', s:5, n:5})}
      ${K.txt(492, 244, '16 canais → 12 saídas', {c:'tm', s:5, n:5, hot:[5]})}
      ${K.edge([[544, 208], [560, 208]], {s:5})}
      ${K.box({x:560, y:180, w:112, h:100, s:5, n:5, badge:false})}
      ${K.txt(616, 197, '$ŷ_{T+1…T+12}$', {c:'tc', s:5, n:5})}
      ${K.spark({x:566, y:206, w:48, h:64, data:tail, lo, hi, s:5, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:616, y:206, w:50, h:64, lo, hi}), {s:5, n:5})}
      ${K.line(615, 204, 615, 272, {s:5, c:'dsh'})}`;
    return s;
  },
  chart(R){
    const T = R.T, x0 = T - 48;
    return {
      W:520, H:300, x:[x0, T + R.H - 1], xlabel:'leitura (5 min)', xticks:[[T - 48, '−4 h'], [T - 36, '−3 h'], [T - 24, '−2 h'], [T - 12, '−1 h'], [T, 'origem'], [T + 11, '+1 h']],
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.6, ylabel:'vazão (m³/h)', layers:[
          {type:'line', pts:R.y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'region', from:T - 16.5, to:T - .5, s:3, n:3, label:'campo receptivo'},
          {type:'line', data:R.snaive, x0:T, s:5, n:5, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2.2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.4, hot:[5], label:'TCN'},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.4, ylabel:'escala relativa (0 a 1)', y:[-.08, 1.12], layers:[
          {type:'line', data:R.ch1, x0, s:1, n:1, w:1.2, c:'only', hot:[1], label:'canal da camada 1'},
          {type:'line', data:R.ch3, x0, s:2, n:2, w:1.2, c:'only', hot:[2], label:'canal da camada 3'},
          {type:'bars', pts:R.sens.map((v, j) => [T - 1 - j, v]), s:3, n:3, label:'|∂x̂/∂x| relativa'},
          {type:'line', data:R.share, x0, s:4, n:4, w:1.4, c:'only', hot:[4], label:'parcela nova (camada 4)'}
        ]}
      ],
      readouts:[
        {label:'MAE TCN', v:R.mae, dec:2, s:5, n:5},
        {label:'sazonal', v:R.maeN, dec:2, s:5, n:0},
        {label:'campo', v:R.rf, dec:0, suf:' leituras', s:3, n:3}
      ]
    };
  }
});

/* ===================================================================
   WaveNet — convolução dilatada com porta e conexões de salto
   =================================================================== */
/* geração solar horária: zero à noite, curva diurna e fator de nebulosidade diário com memória AR(1) */
function solarHoraria(N = 960, seed = 7){
  const r = M.rng(seed), y = []; let c = 0;
  for (let t = 0; t < N; t++){ if (t % 24 === 0) c = .7 * c + .5 * M.randn(r); const s = Math.max(0, Math.sin(Math.PI * ((t % 24) - 6) / 12)), cl = 1 / (1 + Math.exp(-(1.2 + c))); y.push(Math.max(0, 100 * s ** 1.3 * cl * (1 + .08 * M.randn(r)))); }
  return y;
}
const sigm = v => 1 / (1 + Math.exp(-v));
LAB.add({
  id:'wavenet', ord:20, tipo:'dl', fam:'cnn', apps:['energia','operacoes'], topics:['wavenet'],
  name:'WaveNet — convolução dilatada com porta',
  title:'Oito camadas causais dilatadas em dois ciclos (1, 2, 4, 8), ativação com porta tanh ⊙ σ e saltos somados que alimentam a cabeça',
  oque:'Arquitetura convolucional causal criada para áudio: cada camada filtra com dilatação $d$ e passa o resultado por uma **porta** $\\tanh(\\cdot)\\odot\\sigma(\\cdot)$; uma saída residual segue para a próxima camada e uma saída de **salto** (skip) vai direto para o somatório final.',
  quando:'Séries longas e de alta frequência com padrões locais fortes (energia, sensores, demanda horária), sobretudo com muitas séries para treinar a rede.',
  limite:'Muitos pesos e treino pesado; o campo receptivo é fixo e a geração autorregressiva passo a passo é lenta. Para previsão de médio prazo costuma perder para modelos mais simples bem ajustados.',
  exec:'hibrida',
  execNote:'As 8 camadas rodam de verdade (8 canais, kernel 2, porta $\\tanh\\odot\\sigma$, projeções $1\\times1$ residual e de salto), com <b>pesos fixos sorteados</b>. A previsão é emitida todo dia às 23h: só a <b>cabeça</b> $V[1,\\text{ReLU}(s_T)]$ de 24 saídas é treinada, por ridge, com essas origens (semente e $\\lambda$ escolhidos em 3 dias de validação) e avaliada em 8 dias fora do treino.',
  summary:'A série entra na pilha de 8 camadas dilatadas; em cada uma a porta $\\sigma$ decide quanto do filtro $\\tanh$ passa; a saída residual segue e a de salto é somada. A soma dos saltos, depois de uma ReLU, alimenta a cabeça que emite as 24 horas do dia seguinte.',
  run(){
    const N = 960, Ttr = 768, H = 24, C = 8, NO = 8, D = [1, 2, 4, 8, 1, 2, 4, 8], y = solarHoraria(N, 7), {mu, sd, x} = zstd(y, Ttr);
    const net = seed => {
      const r = M.rng(seed), q = 1 / Math.sqrt(C), W0 = randV(r, C, 1), L = D.map(d => ({d, Af:randM(r, C, C, q), Bf:randM(r, C, C, q), Ag:randM(r, C, C, q), Bg:randM(r, C, C, q), bg:randV(r, C, .3), R:randM(r, C, C, .5 * q), Sk:randM(r, C, C, q)}));
      let h = x.map(v => W0.map(w => w * v)); const h0 = h, skip = x.map(() => Array(C).fill(0)), gm = [];
      L.forEach(ly => { const g = []; h = h.map((ht, t) => { const hp = t - ly.d >= 0 ? h[t - ly.d] : null; let gs = 0; const z = ly.Af.map((row, c) => { const gv = sigm((hp ? dot(ly.Ag[c], hp) : 0) + dot(ly.Bg[c], ht) + ly.bg[c]); gs += gv; return Math.tanh((hp ? dot(row, hp) : 0) + dot(ly.Bf[c], ht)) * gv; }); g.push(gs / C); const sk = mv(ly.Sk, z), rz = mv(ly.R, z); for (let c = 0; c < C; c++) skip[t][c] += sk[c]; return ht.map((v, c) => v + rz[c]); }); gm.push(g); });
      return {skip, gm, h0, hL:h};
    };
    const at23 = t => t % 24 === 23;
    let best = null;
    for (let seed = 1; seed <= 3; seed++){ const F = net(seed), f = t => [1, ...F.skip[t].map(relu)]; valMIMO(f, x, 32, Ttr, H, 3, at23).forEach(v => { if (!best || v.e < best.e) best = {e:v.e, lam:v.lam, seed, F}; }); }
    const F = best.F, feat = t => [1, ...F.skip[t].map(relu)], B = solveG(gramMIMO(feat, x, 32, Ttr, H, at23), best.lam);
    const ev = rollEval(feat, B, y, mu, sd, Array.from({length:NO}, (_, j) => Ttr - 1 + 24 * j), H, 24), T = Ttr + 24 * (NO - 1), o = T - 1;
    const fc = predM(B, feat(o)).map(v => Math.max(0, v * sd + mu)), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 24);
    const sN = F.skip.map(v => Math.hypot(...v)), sMax = Math.max(...sN.slice(T - 72, T)), nrm = v => Math.hypot(...v);
    const res = F.hL.map((h, t) => nrm(h.map((v, c) => v - F.h0[t][c])) / (nrm(h) || 1));
    const gDay = M.mean(F.gm[0].filter((_, t) => t >= T - 72 && t < T && y[t] > 5)), gNight = M.mean(F.gm[0].filter((_, t) => t >= T - 72 && t < T && y[t] <= 5));
    return {N, T, Ttr, H, C, NO, D, y, x, fc, test, snaive, mae:ev.mae, maeN:ev.maeN, seed:best.seed, lam:best.lam, rf:1 + D.reduce((a, d) => a + d, 0),
      g1:F.gm[0].slice(T - 72, T), g8:F.gm[7].slice(T - 72, T), sk:sN.slice(T - 72, T).map(v => v / sMax), res:res.slice(T - 72, T), gDay, gNight,
      skT:F.skip[o].map(relu)};
  },
  steps:[
    {t:'Pilha dilatada', d:'2 ciclos de 1, 2, 4, 8', cap:'Oito camadas causais com kernel 2 e dilatações 1, 2, 4, 8, repetidas duas vezes: a saída em $T$ enxerga 31 horas, mais de um dia inteiro, com apenas dois pesos por filtro.',
     live:R => `\\text{RF}=1+2\\,(1+2+4+8)=${R.rf}\\text{ h},\\quad ${R.C}\\text{ canais},\\quad x_T=${tn(R.x[R.T - 1], 2)}`},
    {t:'Porta tanh ⊙ σ', d:'filtro vezes porta', cap:'Cada camada calcula dois filtros dilatados: um passa por $\\tanh$ (o conteúdo) e outro por $\\sigma$ (a porta, entre 0 e 1). O produto deixa passar o conteúdo só onde a porta abre; na primeira camada, a abertura média muda entre o dia e a noite.',
     live:R => `\\bar\\sigma^{(1)}_{\\text{dia}}=${tn(R.gDay, 3)},\\;\\bar\\sigma^{(1)}_{\\text{noite}}=${tn(R.gNight, 3)}\\quad u=\\tanh(W_f\\ast_d h)\\odot\\sigma(W_g\\ast_d h)`},
    {t:'Residual', d:'$h+R\\,u$', cap:'A saída da porta passa por uma projeção $1\\times1$ e é somada à entrada da camada: o sinal atravessa as 8 camadas pela identidade, e cada uma acrescenta uma correção.',
     live:R => `\\dfrac{\\|h^{(8)}_T-h^{(0)}_T\\|}{\\|h^{(8)}_T\\|}=${tn(R.res[R.res.length - 1], 3)}\\quad(\\text{quanto as 8 camadas mudaram o sinal})`},
    {t:'Saltos somados', d:'$s=\\sum S^{(\\ell)}u^{(\\ell)}$', cap:'Cada camada também envia, por outra projeção $1\\times1$, uma saída de salto direto ao fim. A soma dos saltos junta o que cada escala de tempo (1 h a 31 h) detectou.',
     live:R => `\\text{ReLU}(s_T)=[${R.skT.slice(0, 4).map(v => tn(v, 2)).join(',\\,')},\\dots]\\in\\mathbb R^{${R.C}}`},
    {t:'Cabeça', d:'24 horas às 23h', cap:'A soma dos saltos passa por uma ReLU e por uma camada linear de 24 saídas: a geração de amanhã, hora a hora. A cabeça é treinada só nas origens das 23h e avaliada em 8 dias fora do treino.',
     live:R => `\\max_h\\hat y_{T+h}=${tn(Math.max(...R.fc), 1)}\\;\\text{kW}\\quad\\text{MAE}_{8\\text{ dias}}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(ontem)}`}
  ],
  live:R => `\\text{MAE em 8 dias}:\\;\\text{WaveNet}=${tn(R.mae, 2)},\\;\\text{sazonal ingênuo}=${tn(R.maeN, 2)}\\quad\\text{campo receptivo}=${R.rf}\\text{ h}`,
  formula:[
    [[0, 'h^{(0)}=w_0\\,x,\\;\\;d_\\ell\\in\\{1,2,4,8,1,2,4,8\\}'], '\\quad', [1, 'u^{(\\ell)}=\\tanh(W_f\\ast_{d}h^{(\\ell-1)})\\odot\\sigma(W_g\\ast_{d}h^{(\\ell-1)})']],
    [[2, 'h^{(\\ell)}=h^{(\\ell-1)}+R^{(\\ell)}u^{(\\ell)}'], '\\quad', [3, 's=\\textstyle\\sum_{\\ell=1}^{8}S^{(\\ell)}u^{(\\ell)}'], '\\quad', [4, '\\hat y_{T+1:T+24}=V\\,[1,\\text{ReLU}(s_T)]']]
  ],
  diagram(K, R){
    const tail = R.y.slice(R.T - 24, R.T), lo = 0, hi = Math.max(...tail, ...R.fc) * 1.05;
    let s = `
      ${K.txt(70, 26, `pilha · campo de ${R.rf} h`, {c:'tm', s:0, n:0, hot:[0]})}
      ${K.box({x:8, y:244, w:124, h:44, s:0, n:0, badge:false})}
      ${K.spark({x:14, y:250, w:112, h:32, data:R.y.slice(R.T - 48, R.T), s:0, n:0, fill:true})}
      ${K.edge([[70, 244], [70, 236]], {s:0, flow:false})}`;
    R.D.forEach((d, i) => {
      const yy = 214 - 25 * i;
      s += K.box({x:20, y:yy, w:100, h:19, t:`d = ${d}`, s:0, n:0, badge:i === 0, rx:5});
      if (i) s += K.line(70, yy + 19, 70, yy + 25, {s:0});
      s += K.line(120, yy + 9.5, 140, yy + 9.5, {s:3, n:3});
    });
    s += `
      ${K.line(140, 48.5, 140, 284, {s:3, n:3})}
      ${K.edge([[140, 284], [540, 284], [540, 162]], {s:3, n:3, lbl:'saltos das 8 camadas', lp:[330, 278]})}
      ${K.plate({x:180, y:14, w:336, h:254, label:'bloco com porta (camada ℓ)', s:1})}
      ${K.txt(318, 262, '$h^{(ℓ−1)}$', {c:'tm', s:1, n:1})}
      ${K.edge([[318, 252], [318, 232], [268, 232], [268, 214]], {s:1})}
      ${K.edge([[318, 232], [368, 232], [368, 214]], {s:1})}
      ${K.box({x:226, y:186, w:84, h:28, t:'filtro · tanh', s:1, n:1})}
      ${K.box({x:326, y:186, w:84, h:28, t:'porta · σ', s:1, n:1, badge:false})}
      ${K.txt(318, 179, 'conv dilatada', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[268, 186], [268, 150], [306, 150]], {s:1})}
      ${K.edge([[368, 186], [368, 150], [330, 150]], {s:1})}
      ${K.op({x:318, y:150, t:'⊙', s:1, n:1})}
      ${K.edge([[318, 138], [318, 118]], {s:2, n:2})}
      ${K.box({x:278, y:92, w:80, h:26, t:'1×1 · R', s:2, n:2})}
      ${K.edge([[318, 92], [318, 64]], {s:2})}
      ${K.op({x:318, y:52, t:'+', s:2, n:2})}
      ${K.edge([[318, 244], [200, 244], [200, 52], [306, 52]], {s:2, n:2, dash:true, lbl:'identidade', lp:[206, 140], la:'start'})}
      ${K.edge([[330, 52], [420, 52]], {s:2, lbl:'$h^{(ℓ)}$ → camada ℓ+1', lp:[428, 56], la:'start'})}
      ${K.edge([[318, 128], [420, 128]], {s:3, n:3})}
      ${K.box({x:420, y:115, w:80, h:26, t:'1×1 · S', s:3, n:3})}
      ${K.edge([[500, 128], [540, 128], [540, 138]], {s:3})}
      ${K.op({x:540, y:150, t:'Σ', s:3, n:3})}
      ${K.edge([[552, 150], [576, 150]], {s:4})}
      ${K.box({x:576, y:136, w:96, h:28, t:'ReLU', s:4, n:4})}
      ${K.edge([[624, 164], [624, 178]], {s:4})}
      ${K.box({x:576, y:178, w:96, h:26, t:'Dense · ridge', s:4, n:4, badge:false})}
      ${K.edge([[624, 204], [624, 214]], {s:4})}
      ${K.box({x:568, y:214, w:104, h:74, s:4, n:4, badge:false})}
      ${K.spark({x:574, y:222, w:44, h:58, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:620, y:222, w:46, h:58, lo, hi}), {s:4, n:4})}
      ${K.line(619, 220, 619, 282, {s:4, c:'dsh'})}
      ${K.txt(624, 124, 'amanhã, 24 h', {c:'tm', s:4, n:4, hot:[4]})}`;
    return s;
  },
  chart(R){
    const T = R.T, x0 = T - 72;
    return {
      W:520, H:300, x:[x0, T + R.H - 1], xlabel:'hora', xticks:relTicks(T, 72, 24, 24, 'h'),
      origin:{x:T - .5, label:'23h', s:4},
      panels:[
        {h:.6, ylabel:'geração (kW)', layers:[
          {type:'area', pts:R.y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', op:.08},
          {type:'line', pts:R.y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'ontem (sazonal)'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'WaveNet'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.4, ylabel:'porta e sinais internos (0 a 1)', y:[-.05, 1.1], layers:[
          {type:'line', data:R.g1, x0, s:1, n:1, w:1.6, label:'porta média σ̄, camada 1'},
          {type:'line', data:R.g8, x0, s:1, n:1, w:1.1, dash:true, label:'camada 8'},
          {type:'line', data:R.res, x0, s:2, n:2, w:1.2, c:'only', hot:[2], label:'parcela residual'},
          {type:'line', data:R.sk, x0, s:3, n:3, w:1.6, hot:[3], label:'soma dos saltos (relativa)'}
        ]}
      ],
      readouts:[
        {label:'MAE WaveNet', v:R.mae, dec:2, s:4, n:4},
        {label:'ontem', v:R.maeN, dec:2, s:4, n:0},
        {label:'campo', v:R.rf, dec:0, suf:' h', s:0, n:0}
      ]
    };
  }
});

/* ===================================================================
   TimesNet — períodos pela FFT, série dobrada em 2D e convolução 2D
   =================================================================== */
LAB.add({
  id:'timesnet', ord:30, tipo:'dl', fam:'cnn', apps:['energia','demanda','planejamento'], topics:['timesnet'],
  name:'TimesNet — a série dobrada em 2D',
  title:'A FFT escolhe os períodos dominantes; a série é dobrada numa grade período × ciclo; um kernel 2D prevê a próxima coluna; os ramos são somados com pesos dados pela amplitude',
  oque:'Arquitetura que transforma a variação temporal 1D em 2D: para cada período $p$ dominante no espectro, a série vira uma matriz (fase dentro do ciclo × ciclo), onde a variação **intraperíodo** corre nas linhas e a **interperíodo** nas colunas; convoluções 2D capturam as duas ao mesmo tempo.',
  quando:'Séries com múltiplas sazonalidades (horária, semanal), cuja forma muda lentamente de um ciclo para o outro; tarefas gerais de previsão, imputação e classificação.',
  limite:'Depende de períodos bem definidos no espectro; o original é pesado (blocos Inception 2D). Com períodos que não dividem bem a série, o preenchimento das grades introduz artefatos.',
  exec:'hibrida',
  execNote:'O espectro é a <b>DFT real</b> das 4 semanas de treino (padronizadas) e os dois períodos de maior amplitude são escolhidos por ela. Em cada ramo, o kernel 2D de $2\\times3$ (duas colunas anteriores × três fases vizinhas, mais viés) é <b>treinado por mínimos quadrados</b> para prever a próxima coluna; quando o horizonte passa de um período, a previsão é recursiva. A agregação usa o softmax das amplitudes, como no TimesNet. Avaliação em 7 origens diárias fora do treino.',
  summary:'O espectro aponta os períodos dominantes; cada um dobra a série numa grade em que o mesmo horário de ciclos consecutivos fica lado a lado; um kernel 2D aprende a passar de uma coluna à seguinte; os ramos são somados com pesos dados pela força de cada período.',
  run(){
    const N = 864, Ttr = 672, H = 24, NO = 7, n = 672, y = cargaHoraria(N, 21), {mu, sd, x} = zstd(y, Ttr);
    const seg = x.slice(Ttr - n, Ttr), m = M.mean(seg), amp = [];
    for (let k = 1; k <= n / 2; k++){ let re = 0, im = 0; for (let t = 0; t < n; t++){ const a = 2 * Math.PI * k * t / n; re += (seg[t] - m) * Math.cos(a); im -= (seg[t] - m) * Math.sin(a); } amp.push(2 * Math.hypot(re, im) / n); }
    const top = amp.map((A, i) => ({k:i + 1, A})).sort((a, b) => b.A - a.A).slice(0, 2), P = top.map(q => Math.round(n / q.k));
    const ex = top.map(q => Math.exp(q.A)), wts = ex.map(v => v / (ex[0] + ex[1]));
    const reg = (z, t, p) => [1, z[t - 2 * p - 1], z[t - 2 * p], z[t - 2 * p + 1], z[t - p - 1], z[t - p], z[t - p + 1]];
    const K2 = P.map(p => { const X = [], Y = []; for (let t = 2 * p + 1; t < Ttr; t++){ X.push(reg(x, t, p)); Y.push([x[t]]); } return solveG(gram(X, Y), .1)[0]; });
    const branch = (i, o) => { const z = x.slice(0, o + 1); for (let h = 1; h <= H; h++) z.push(dot(K2[i], reg(z, o + h, P[i]))); return z.slice(o + 1); };
    let e = 0, eN = 0; const eB = [0, 0];
    for (let j = 0; j < NO; j++){ const o = Ttr - 1 + 24 * j, b = [branch(0, o), branch(1, o)]; for (let h = 0; h < H; h++){ const tr = y[o + 1 + h], v = wts[0] * b[0][h] + wts[1] * b[1][h]; e += Math.abs(v * sd + mu - tr); eB[0] += Math.abs(b[0][h] * sd + mu - tr); eB[1] += Math.abs(b[1][h] * sd + mu - tr); eN += Math.abs(y[o + 1 + h - 24] - tr); } }
    const nn = NO * H, T = Ttr + 24 * (NO - 1), o = T - 1, br = [branch(0, o), branch(1, o)].map(b => b.map(v => v * sd + mu));
    const fc = br[0].map((v, h) => wts[0] * v + wts[1] * br[1][h]), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 24);
    /* grades para o desenho: ciclos mais recentes nas linhas, fase nas colunas */
    const fold = (p, cyc, bins) => { const G = []; for (let c = cyc; c >= 1; c--){ const st = T - c * p, row = []; for (let b = 0; b < bins; b++){ const w = p / bins; row.push(M.mean(x.slice(st + Math.round(b * w), st + Math.round((b + 1) * w)))); } G.push(row); } const lo = Math.min(...G.flat()), hi = Math.max(...G.flat()); return G.map(r => r.map(v => (v - lo) / (hi - lo))); };
    const Pl = P.map(p => p >= 48 ? {cyc:4, bins:42} : {cyc:8, bins:p});
    const grids = P.map((p, i) => fold(p, Pl[i].cyc, Pl[i].bins));
    const pL = Math.max(...P), nh = Math.min(4, Math.floor(T / pL)), heat = Array.from({length:nh}, (_, r) => y.slice(T - (nh - r) * pL, T - (nh - 1 - r) * pL));
    const DN = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'], hlab = Array.from({length:pL}, (_, j) => { const t = T - nh * pL + j; return t % 24 === 12 ? DN[Math.floor(t / 24) % 7] : ''; });
    return {N, T, Ttr, H, NO, n, y, x, amp:amp.slice(0, 64), top, P, wts, K2, br, fc, test, snaive, mae:e / nn, maeN:eN / nn, maeB:eB.map(v => v / nn), grids, Pl, heat, pL, hlab};
  },
  steps:[
    {t:'Espectro', d:'FFT das 4 semanas', cap:'A transformada de Fourier das 4 semanas de treino mede quanto de cada frequência há na série. Os picos indicam ciclos que se repetem: aqui, os de 12 horas (dois picos por dia) e de uma semana.',
     live:R => `A_{f}=\\tfrac{2}{n}\\big|\\textstyle\\sum_t x_te^{-2\\pi i ft/n}\\big|,\\;n=${R.n}:\\quad A_{${R.top[0].k}}=${tn(R.top[0].A, 3)},\\;A_{${R.top[1].k}}=${tn(R.top[1].A, 3)}`},
    {t:'Top-2 períodos', d:`$p=n/f$`, cap:'Os dois picos mais altos definem dois ramos. O período de cada um é $n/f$: a frequência 56 em 672 horas é um ciclo de 12 h; a frequência 4 é um ciclo de 168 h, a semana.',
     live:R => `p_1=${R.n}/${R.top[0].k}=${R.P[0]}\\text{ h},\\quad p_2=${R.n}/${R.top[1].k}=${R.P[1]}\\text{ h}`},
    {t:'Dobra 1D → 2D', d:'fase × ciclo', cap:'Cada ramo dobra a série numa grade: as linhas são ciclos consecutivos e as colunas, a fase dentro do ciclo. A mesma hora de ciclos vizinhos fica lado a lado, e o padrão aparece como faixas verticais.',
     live:R => `X^{2D}_1\\in\\mathbb R^{${Math.floor(R.T / R.P[0])}\\times${R.P[0]}},\\quad X^{2D}_2\\in\\mathbb R^{${Math.floor(R.T / R.P[1])}\\times${R.P[1]}}`},
    {t:'Kernel 2D', d:'2 ciclos × 3 fases', cap:'Um kernel $2\\times3$ olha as duas linhas anteriores, na mesma fase e nas vizinhas, e prevê a próxima linha. Os pesos são ajustados por mínimos quadrados em cada ramo; quando o horizonte passa de um período, a previsão é recursiva.',
     live:R => `K_{${R.P[1]}}:\\;w_{c-1,\\varphi}=${tn(R.K2[1][5], 2)},\\;w_{c-2,\\varphi}=${tn(R.K2[1][2], 2)}\\quad\\text{MAE}_{p=${R.P[0]}}=${tn(R.maeB[0], 2)},\\;\\text{MAE}_{p=${R.P[1]}}=${tn(R.maeB[1], 2)}`},
    {t:'Agregação', d:'softmax das amplitudes', cap:'Os ramos são somados com pesos dados pelo softmax das amplitudes: o período mais forte no espectro pesa mais. A regra é a do TimesNet, e não escolhe o melhor ramo; aqui os dois pesam quase o mesmo.',
     live:R => `\\hat x=${tn(R.wts[0], 2)}\\,\\hat x^{(${R.P[0]})}+${tn(R.wts[1], 2)}\\,\\hat x^{(${R.P[1]})}\\quad\\text{MAE}_{7\\text{ dias}}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE em 7 dias}:\\;\\text{TimesNet}=${tn(R.mae, 2)},\\;\\text{ramo }${R.P[1]}\\text{ h}=${tn(R.maeB[1], 2)},\\;\\text{sazonal}=${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'A=\\big|\\text{FFT}(x)\\big|'], '\\quad', [1, '\\{f_1,f_2\\}=\\text{top}_2(A),\\;p_i=n/f_i'], '\\quad', [2, 'X^{2D}_i=\\text{Reshape}_{\\,n/p_i\\times p_i}(x)']],
    [[3, '\\hat X^{2D}_{i,c}=K_i\\ast\\big[X^{2D}_{i,c-2};X^{2D}_{i,c-1}\\big]'], '\\quad', [4, '\\hat x=\\textstyle\\sum_i\\text{softmax}(A_{f_i})\\,\\hat x^{(i)}']]
  ],
  diagram(K, R){
    const f1 = LAB.f1, bx = k => 14 + 208 * (k - .5) / 64, amax = Math.max(...R.amp), yc = [70, 200];
    const tail = R.y.slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc, ...R.br.flat()) - 2, hi = Math.max(...tail, ...R.fc, ...R.br.flat()) + 2;
    let s = `
      ${K.txt(118, 190, 'série padronizada · 4 semanas', {c:'tm', s:0, n:0})}
      ${K.box({x:8, y:198, w:220, h:86, s:0, n:0, badge:false})}
      ${K.spark({x:14, y:206, w:208, h:70, data:R.x.slice(R.Ttr - R.n, R.Ttr), s:0, n:0})}
      ${K.edge([[118, 198], [118, 124]], {s:0, lbl:'FFT', lp:[126, 164], la:'start'})}
      ${K.box({x:8, y:22, w:220, h:102, s:0, n:0})}
      ${K.bars({x:14, y:42, w:208, h:74, data:R.amp, lo:0, hi:amax, s:0, n:0, gap:.2})}
      ${K.txt(118, 16, 'amplitude por frequência', {c:'tm', s:0, n:0, hot:[0]})}`;
    R.top.forEach((q, i) => { s += K.txt(f1(Math.min(206, Math.max(30, bx(q.k)))), 36, `${R.P[i]} h`, {c:'tmb', s:1, n:1, hot:[1]}); });
    s += `
      ${K.edge([[228, 60], [252, 60]], {s:1, n:1})}
      ${K.edge([[228, 100], [238, 100], [238, 196], [252, 196]], {s:1, n:1})}`;
    R.P.forEach((p, i) => {
      const g = R.grids[i], pl = R.Pl[i], cw = 144 / pl.bins, ch = (i === 0 ? 56 : 52) / pl.cyc, y0 = yc[i] - 34;
      s += K.txt(331, y0 - 6, `p = ${p} · ${pl.cyc} ciclos × ${p} ${p > 48 ? 'h' : 'fases'}`, {c:'tm', s:2, n:2, hot:[2]});
      s += K.box({x:252, y:y0, w:158, h:70, s:2, n:2, badge:i === 0});
      s += K.grid({x:259, y:y0 + 7, vals:g, cw:f1(cw), ch:f1(ch), s:2, n:2});
      s += K.edge([[410, yc[i]], [430, yc[i]]], {s:3});
      const kv = [[1, 2, 3].map(j => Math.abs(R.K2[i][j])), [4, 5, 6].map(j => Math.abs(R.K2[i][j]))], km = Math.max(...kv.flat());
      s += K.box({x:430, y:yc[i] - 26, w:72, h:52, s:3, n:3, badge:i === 0});
      s += K.grid({x:439, y:yc[i] - 18, vals:kv.map(r => r.map(v => v / km)), cw:18, ch:18, s:3, n:3});
      s += K.txt(466, yc[i] - 32, 'kernel 2×3', {c:'tm', s:3, n:3, hot:[3]});
      s += K.edge(i === 0 ? [[502, 70], [540, 70], [540, 121]] : [[502, 200], [540, 200], [540, 145]], {s:4, n:4, lbl:`w = ${LAB.nf(R.wts[i], 2)}`, lp:[546, i === 0 ? 100 : 176], la:'start'});
    });
    s += `
      ${K.txt(452, 266, 'cada ramo prevê a próxima linha a partir das 2 anteriores', {c:'tm', s:3, n:3})}
      ${K.op({x:540, y:133, t:'Σ', s:4, n:4})}
      ${K.edge([[552, 133], [592, 133]], {s:4})}
      ${K.box({x:592, y:86, w:80, h:94, s:4, n:4, badge:false})}
      ${K.txt(632, 102, '$ŷ_{T+1…T+24}$', {c:'tc', s:4, n:4})}
      ${K.spark({x:597, y:110, w:34, h:62, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${R.br.map(b => K.curve(K.sv(b, {x:634, y:110, w:32, h:62, lo, hi}), {s:4, n:0, dash:true, c:'thin'})).join('')}
      ${K.curve(K.sv(R.fc, {x:634, y:110, w:32, h:62, lo, hi}), {s:4, n:4})}
      ${K.line(633, 108, 633, 174, {s:4, c:'dsh'})}`;
    return s;
  },
  chart(R){
    const T = R.T, x0 = T - 180;
    return {
      W:520, H:300, x:[x0, T + R.H - 1], xlabel:'hora', xticks:relTicks(T, 168, 24, 48, 'h'),
      panels:[
        {h:.32, noGrid:true, layers:[
          {type:'heat', M:R.heat, s:2, n:2, rowLbl:R.heat.map((_, i) => `sem ${i + 1}`), colLbl:R.hlab}
        ]},
        {h:.68, ylabel:'carga (MW)', layers:[
          {type:'line', pts:R.y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'vline', x:T - R.P[0] - .5, s:1, n:1, label:'um período antes (12 h e 168 h)'},
          {type:'vline', x:T - R.P[1] - .5, s:1, n:1},
          {type:'vline', x:T - .5, s:0, n:4, text:'origem', a:'end'},
          {type:'line', data:R.br[0], x0:T, s:3, n:3, w:1.1, c:'thin', label:`ramo ${R.P[0]} h`},
          {type:'line', data:R.br[1], x0:T, s:3, n:3, w:1.1, dash:true, label:`ramo ${R.P[1]} h`},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'TimesNet'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]}
      ],
      readouts:[
        {label:'MAE TimesNet', v:R.mae, dec:2, s:4, n:4},
        {label:`ramo ${R.P[1]} h`, v:R.maeB[1], dec:2, s:3, n:3},
        {label:'sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   CNN-LSTM — filtros locais seguidos de uma LSTM
   =================================================================== */
/* chamados de suporte por hora: ciclo diário e surtos (incidentes) com subida rápida e decaimento exponencial */
function chamadosHora(N = 720, seed = 5){
  const r = M.rng(seed), y = [], EV = []; let u = 0, next = 20 + Math.floor(30 * r());
  for (let t = 0; t < N; t++){
    if (t === next){ EV.push({t, a:14 + 16 * r(), tau:5 + 6 * r()}); next = t + 18 + Math.floor(40 * r()); }
    let e = 0; EV.forEach(q => { const k = t - q.t; if (k >= 0) e += q.a * (k < 3 ? (k + 1) / 3 : Math.exp(-(k - 2) / q.tau)); });
    u = .5 * u + 1.2 * M.randn(r); const h = t % 24; y.push(40 + 9 * Math.sin(2 * Math.PI * (h - 8) / 24) + 4 * Math.cos(4 * Math.PI * h / 24) + e + u);
  }
  return y;
}
const CL_K = [[.2, .2, .2, .2, .2], [-.5, -.25, 0, .25, .5], [.5, .25, 0, -.25, -.5], [-.5, -.25, 1.5, -.25, -.5]], CL_N = ['média', 'subida', 'descida', 'pico'];
LAB.add({
  id:'cnn_lstm', ord:40, tipo:'dl', fam:'cnn', apps:['operacoes','demanda'], topics:['cnn_lstm'],
  name:'CNN-LSTM — filtros locais e memória',
  title:'Quatro filtros de 5 horas detectam padrões locais, o max-pooling resume cada bloco de 4 horas e uma LSTM lê a sequência de 12 blocos',
  oque:'Arquitetura em dois estágios: convoluções 1D extraem **padrões locais** (nível, subida, descida, pico) da janela, o pooling reduz a resolução e uma LSTM modela a **dinâmica** da sequência de mapas resumidos.',
  quando:'Séries ruidosas em que eventos de forma característica (surtos, rampas, picos) ditam o que vem a seguir: chamados, tráfego, sensores, demanda com promoções.',
  limite:'Mais hiperparâmetros (tamanho do kernel, pooling, janela) e mais dados para treinar; o pooling descarta o instante exato dos eventos dentro do bloco.',
  exec:'hibrida',
  execNote:'Os <b>4 filtros</b> são fixos e interpretáveis (média, subida, descida, pico), aplicados de verdade com ReLU e MaxPool de 4; a <b>LSTM</b> de 16 unidades roda sobre os 12 blocos com pesos fixos sorteados, recebendo também o calendário de cada bloco. Só a <b>cabeça</b> de 12 saídas é treinada, por ridge (semente e $\\lambda$ na validação), e avaliada em 30 origens a cada 6 h fora do treino (o treino usa as origens de hora ímpar); o gráfico mostra a origem com o maior surto recente.',
  summary:'A janela de 48 h passa por quatro filtros locais; a ReLU e o MaxPool resumem cada bloco de 4 h; a LSTM lê os 12 blocos em ordem e guarda o estado do surto em curso; a cabeça densa projeta as 12 horas seguintes, incluindo o decaimento do surto.',
  run(){
    const N = 720, Ttr = 528, H = 12, Lw = 48, Hd = 16, NO = 30, y = chamadosHora(N, 5), {mu, sd, x} = zstd(y, Ttr);
    const cv = CL_K.map(k => x.map((_, t) => t < 4 ? 0 : relu(k[0] * x[t - 4] + k[1] * x[t - 3] + k[2] * x[t - 2] + k[3] * x[t - 1] + k[4] * x[t])));
    const pool = (o, i) => { const e = o - Lw + 4 * i + 4; return cv.map(c => Math.max(c[e - 3], c[e - 2], c[e - 1], c[e])); };
    const lstmOf = seed => {
      const r = M.rng(seed), ni = 10, Wg = Array.from({length:4}, () => randM(r, Hd, ni + Hd, 1.5 / Math.sqrt(ni + Hd))), bg = [randV(r, Hd, .2, 1), randV(r, Hd, .2), randV(r, Hd, .2), randV(r, Hd, .2)], S = {};
      const run = o => { let h = Array(Hd).fill(0), c = Array(Hd).fill(0); const hs = []; for (let i = 0; i < 12; i++){ const u = [...pool(o, i), ...calH(o - Lw + 4 * i + 4), ...h]; const g = Wg.map((W, q) => W.map((row, k) => dot(row, u) + bg[q][k])); c = c.map((cc, k) => sigm(g[0][k]) * cc + sigm(g[1][k]) * Math.tanh(g[2][k])); h = c.map((cc, k) => sigm(g[3][k]) * Math.tanh(cc)); hs.push(h); } return hs; };
      const f = o => S[o] || (S[o] = [1, ...run(o)[11], ...calH(o + 1)]);
      return {f, run};
    };
    let best = null;
    const odd = t => t % 2 === 1;
    for (let seed = 1; seed <= 3; seed++){ const L = lstmOf(seed); valMIMO(L.f, x, Lw, Ttr, H, 4, odd).forEach(v => { if (!best || v.e < best.e) best = {e:v.e, lam:v.lam, seed, L}; }); }
    const {f, run} = best.L, B = solveG(gramMIMO(f, x, Lw, Ttr, H, odd), best.lam), OR = Array.from({length:NO}, (_, j) => Ttr - 1 + 6 * j);
    const ev = rollEval(f, B, y, mu, sd, OR, H, 24);
    const o = OR.reduce((a, q) => Math.max(...cv[3].slice(q - 7, q + 1)) > Math.max(...cv[3].slice(a - 7, a + 1)) ? q : a, OR[0]), T = o + 1;
    const fc = predM(B, f(o)).map(v => v * sd + mu), test = y.slice(T, T + H), snaive = snaiveOf(y, T, H, 24);
    const maps = cv.map(c => c.slice(T - Lw, T)), pooled = Array.from({length:12}, (_, i) => pool(o, i)), pm = Math.max(...pooled.flat()) || 1;
    const hs = run(o), act = hs[11].map(Math.abs), ku = act.indexOf(Math.max(...act)), kern = CL_K.map(k => k.map(v => v));
    return {N, T, Ttr, H, Lw, Hd, NO, y, x, fc, test, snaive, mae:ev.mae, maeN:ev.maeN, seed:best.seed, lam:best.lam, maps, pooled, grid:CL_K.map((_, k) => pooled.map(p => p[k] / pm)), kern,
      hu:hs.map(h => h[ku]), ku, a0:maps.map(m => m[Lw - 1]), pk:pooled[11]};
  },
  steps:[
    {t:'Janela', d:'48 h de chamados', cap:'A entrada é a janela das últimas 48 horas, padronizada. Um surto de chamados aparece como subida rápida seguida de decaimento lento; o sazonal ingênuo não sabe que ele vai passar.',
     live:R => `x_{T}=${tn(R.x[R.T - 1], 2)},\\;x_{T-1}=${tn(R.x[R.T - 2], 2)},\\;x_{T-2}=${tn(R.x[R.T - 3], 2)}\\quad(48\\text{ h})`},
    {t:'Conv1D', d:'4 filtros de 5 h', cap:'Quatro filtros de largura 5 percorrem a janela: média local, inclinação positiva (subida), inclinação negativa (descida) e pico. A ReLU zera as respostas negativas, e cada mapa acende onde o seu padrão aparece.',
     live:R => `a_T=\\text{ReLU}(w\\ast x)_T:\\;${R.a0.map((v, k) => `\\text{${CL_N[k]}}=${tn(v, 2)}`).join(',\\;')}`},
    {t:'MaxPool', d:'blocos de 4 h', cap:'O max-pooling guarda a resposta mais forte de cada bloco de 4 horas: 48 instantes viram 12 blocos por 4 canais. A resolução cai, mas o evento mais marcante de cada bloco sobrevive.',
     live:R => `p_{12}=\\max_{t\\in\\text{bloco }12}a_t:\\;[${R.pk.map(v => tn(v, 2)).join(',\\,')}]\\quad 48\\times4\\to12\\times4`},
    {t:'LSTM', d:'12 blocos em ordem', cap:'A LSTM lê os 12 blocos em ordem, junto com o calendário de cada um, e guarda no estado se há um surto em curso e há quanto tempo começou. É essa memória que permite prever o decaimento.',
     live:R => `h^{(${R.ku + 1})}_j:\\;${R.hu.filter((_, j) => j % 3 === 2).map(v => tn(v, 2)).join('\\to')}\\quad(j=3,6,9,12)`},
    {t:'Cabeça densa', d:'12 horas', cap:'Uma camada linear lê o último estado e o calendário da próxima hora e emite as 12 horas seguintes. Só ela é treinada aqui; a avaliação cobre 30 origens a cada 6 horas.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\hat y_{T+12}=${tn(R.fc[11], 1)}\\quad\\text{MAE}_{30\\text{ origens}}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE em 30 origens}:\\;\\text{CNN-LSTM}=${tn(R.mae, 2)},\\;\\text{sazonal ingênuo}=${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'x_{T-47:T}'], '\\quad', [1, 'a^{(k)}_t=\\text{ReLU}\\big(\\textstyle\\sum_{j=0}^{4}w^{(k)}_jx_{t-4+j}\\big)'], '\\quad', [2, 'p^{(k)}_j=\\max_{t\\in\\text{bloco }j}a^{(k)}_t']],
    [[3, 'h_j=\\text{LSTM}\\big(h_{j-1},[p_j,\\,c_{t_j}]\\big)'], '\\quad', [4, '\\hat y_{T+1:T+12}=V\\,[1,h_{12},c_{T+1}]']]
  ],
  diagram(K, R){
    const ry = [22, 50, 78, 106], cx = [206, 290, 446];
    const tail = R.y.slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc) - 2, hi = Math.max(...tail, ...R.fc) + 2;
    let s = `
      ${K.txt(68, 34, 'janela de 48 h', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.box({x:8, y:42, w:120, h:64, s:0, n:0})}
      ${K.spark({x:14, y:50, w:108, h:48, data:R.y.slice(R.T - R.Lw, R.T), s:0, n:0})}
      ${K.edge([[128, 72], [138, 72]], {s:1, flow:false, noarrow:true})}
      ${K.line(138, 33, 138, 117, {s:1})}
      ${K.txt(176, 14, 'filtros', {c:'tm', s:1, n:1})}
      ${K.txt(300, 14, 'mapas após ReLU', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.txt(422, 14, 'MaxPool 4', {c:'tm', s:2, n:2, hot:[2]})}`;
    ry.forEach((yy, k) => {
      const kv = R.kern[k], km = Math.max(...kv.map(Math.abs));
      s += K.edge([[138, yy + 11], [152, yy + 11]], {s:1});
      s += K.box({x:152, y:yy, w:48, h:22, s:1, n:1, badge:k === 0, rx:5});
      s += K.bars({x:157, y:yy + 3, w:38, h:16, data:kv, signed:true, lo:-km, hi:km, s:1, n:1, gap:.3});
      s += K.edge([[200, yy + 11], [214, yy + 11]], {s:1});
      s += K.box({x:214, y:yy, w:170, h:22, s:1, n:1, badge:false, rx:5});
      s += K.txt(220, yy + 15, CL_N[k], {c:'t2', a:'start', s:1, n:1});
      s += K.spark({x:262, y:yy + 3, w:116, h:16, data:R.maps[k], lo:0, s:1, n:1});
      s += K.edge([[384, yy + 11], [460, yy + 11]], {s:2});
    });
    s += `
      ${K.grid({x:460, y:22, vals:R.grid, cw:10, ch:28, s:2, n:2})}
      ${K.txt(628, 74, '12 blocos', {c:'tm', s:2, n:2})}${K.txt(628, 88, '× 4 canais', {c:'tm', s:2, n:2})}
      ${K.line(520, 136, 520, 150, {s:3})}
      ${K.line(cx[0], 150, 520, 150, {s:3})}
      ${K.txt(368, 146, 'bloco j → passo j', {c:'tm', s:3, n:3})}
      ${K.plate({x:160, y:160, w:330, h:120, label:'LSTM · 16 unidades', s:3, c:'tint'})}`;
    cx.forEach((c, j) => {
      s += K.edge([[c, 150], [c, 186]], {s:3});
      s += K.box({x:c - 30, y:186, w:60, h:36, t:'LSTM', s:3, n:3, badge:j === 0});
      s += K.edge([[c, 252], [c, 222]], {s:3});
      s += K.txt(c, 266, ['$c_{t_1}$', '$c_{t_2}$', '$c_{t_{12}}$'][j], {c:'tm', s:3, n:3});
    });
    s += `
      ${K.edge([[236, 204], [260, 204]], {s:3})}
      ${K.edge([[320, 204], [344, 204]], {s:3})}
      ${K.txt(380, 208, '⋯', {c:'t1', s:3, n:3})}
      ${K.edge([[392, 204], [416, 204]], {s:3})}
      ${K.txt(368, 266, 'calendário', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[476, 204], [504, 204]], {s:4, n:4, lbl:'$h_{12}$', lp:[490, 197]})}
      ${K.box({x:504, y:186, w:72, h:36, t:'Dense', s:4, n:4})}
      ${K.edge([[576, 204], [588, 204]], {s:4})}
      ${K.box({x:588, y:150, w:84, h:120, s:4, n:4, badge:false})}
      ${K.txt(630, 166, '$ŷ_{T+1…T+12}$', {c:'tc', s:4, n:4})}
      ${K.spark({x:594, y:176, w:36, h:86, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:632, y:176, w:34, h:86, lo, hi}), {s:4, n:4})}
      ${K.line(631, 174, 631, 264, {s:4, c:'dsh'})}`;
    return s;
  },
  chart(R){
    const T = R.T, x0 = T - R.Lw, mm = Math.max(...R.maps.flat()) || 1;
    return {
      W:520, H:300, x:[x0, T + R.H - 1], xlabel:'hora', xticks:relTicks(T, 48, 12, 12, 'h'),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.58, ylabel:'chamados por hora', layers:[
          {type:'line', pts:R.y.slice(x0, T).map((v, i) => [x0 + i, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'CNN-LSTM'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.42, ylabel:'mapas e estado (relativos)', y:[-1.1, 1.1], layers:[
          {type:'hline', y:0, s:1, n:1},
          ...R.maps.map((m, k) => k === 0 ? null : {type:'line', data:m.map(v => v / mm), x0, s:1, n:1, w:k === 3 ? 1.6 : 1, c:k === 3 ? '' : 'thin', label:k === 3 ? 'mapas: subida, descida, pico' : null}).filter(Boolean),
          {type:'bars', pts:R.pooled.map((p, i) => [x0 + 4 * i + 3, p[3] / mm]), s:2, n:2, wf:2.2, label:'MaxPool (pico)'},
          {type:'line', pts:R.hu.map((v, i) => [x0 + 4 * i + 3, v / Math.max(...R.hu.map(Math.abs))]), s:3, n:3, w:1.8, label:'estado da LSTM'}
        ]}
      ],
      readouts:[
        {label:'MAE CNN-LSTM', v:R.mae, dec:2, s:4, n:4},
        {label:'sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

})();
