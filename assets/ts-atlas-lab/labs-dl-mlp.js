/* Laboratório · Deep learning: MLP profundos (N-BEATS, N-HiTS, TiDE, DLinear, TSMixer) e PatchTST
   Padrão neural honesto: tudo o que tem forma fechada é treinado aqui (camadas lineares por mínimos
   quadrados, projeções nas bases, PCA); o que exigiria descida de gradiente fica fixo e é declarado em execNote. */
(function(){
'use strict';
const {K, M, tn} = LAB;
const nf = LAB.nf, f1 = LAB.f1;

/* ---------- utilidades locais ---------- */
/* cópia da série horária de carga de labs-dl-seq.js (usada só se LAB.cargaHoraria não existir) */
function cargaLocal(N = 360, seed = 3){
  const r = M.rng(seed), y = []; let u = 0;
  for (let t = 0; t < N; t++){
    const h = t % 24, d = Math.floor(t / 24) % 7;
    let b = 100 + 18 * Math.exp(-(((h - 9) / 2.5) ** 2)) + 22 * Math.exp(-(((h - 19) / 2.2) ** 2)) - 10 * Math.exp(-(((h - 3) / 3) ** 2));
    if (d >= 5) b *= .82;
    u = .6 * u + 2.2 * M.randn(r); y.push(b + u + .02 * t);
  }
  return y;
}
const carga = (N, seed) => (LAB.cargaHoraria || cargaLocal)(N, seed);

/* mínimos quadrados com várias saídas: B (p×m) = (XᵀX + λI)⁻¹ XᵀY; a 1ª coluna (intercepto) não é penalizada */
function olsM(X, Y, lam = 1e-3, pen0 = false){
  const p = X[0].length, m = Y[0].length, w = p + m;
  const A = Array.from({length:p}, () => new Float64Array(w));
  for (let r = 0; r < X.length; r++){
    const x = X[r], y = Y[r];
    for (let i = 0; i < p; i++){ const xi = x[i]; if (!xi) continue; const Ai = A[i]; for (let j = i; j < p; j++) Ai[j] += xi * x[j]; for (let k = 0; k < m; k++) Ai[p + k] += xi * y[k]; }
  }
  for (let i = 0; i < p; i++){ for (let j = 0; j < i; j++) A[i][j] = A[j][i]; if (pen0 || i > 0) A[i][i] += lam; }
  for (let c = 0; c < p; c++){
    let pv = c; for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
    const tmp = A[c]; A[c] = A[pv]; A[pv] = tmp;
    const Ac = A[c], d = Ac[c] || 1e-12; for (let k = c; k < w; k++) Ac[k] /= d;
    for (let r = 0; r < p; r++){ if (r === c) continue; const Ar = A[r], f = Ar[c]; if (!f) continue; for (let k = c; k < w; k++) Ar[k] -= f * Ac[k]; }
  }
  return Array.from({length:p}, (_, i) => Array.from({length:m}, (_, k) => A[i][p + k]));
}
/* linha x (p) vezes B (p×m) */
const mul = (x, B) => { const m = B[0].length, o = Array(m).fill(0); x.forEach((v, i) => { if (v) for (let k = 0; k < m; k++) o[k] += v * B[i][k]; }); return o; };
/* média móvel com preenchimento pela repetição das bordas (DLinear) */
function ma(x, k){
  const p = (k - 1) / 2, n = x.length, xp = [...Array(p).fill(x[0]), ...x, ...Array(p).fill(x[n - 1])];
  return x.map((_, i) => M.mean(xp.slice(i, i + k)));
}
/* heatmap com sinal para o diagrama: positivos na cor do passo, negativos em vermelho */
function hm(o){
  const cw = o.cw || 3, ch = o.ch || 3, g = o.gap ?? 0, n = o.n ?? o.s ?? 0, s = o.s || 0;
  const hot = (o.hot ?? [n]).join(' '), mx = o.max || Math.max(...o.vals.flat().map(Math.abs)) || 1;
  let P = '', Q = '';
  o.vals.forEach((row, i) => row.forEach((v, j) => {
    const a = Math.min(1, Math.abs(v) / mx), r = `<rect x="${f1(o.x + j * cw)}" y="${f1(o.y + i * ch)}" width="${f1(cw - (o.gx ?? g))}" height="${f1(ch - (o.gy ?? g))}" style="fill-opacity:${(.04 + .96 * a).toFixed(3)}"/>`;
    if (v >= 0 || !o.signed) P += r; else Q += r;
  }));
  return `<g class="gd" data-s="${s}" data-h="${hot}" style="--bc:${LAB.col(n)}">${P}</g>` + (Q ? `<g class="gd" data-s="${s}" data-h="${hot}" style="--bc:#b03a48">${Q}</g>` : '');
}
/* marcas de eixo em horas relativas à origem */
const hTicks =(T, back, H, step = 24) => { const o = []; for (let v = -back; v < 0; v += step) o.push([T + v, v + ' h']); o.push([T, 'origem']); o.push([T + H - 1, '+' + H + ' h']); return o; };
/* série horária ao estilo M4: tendência lenta (deriva + onda de ~11 dias) + ciclo diário + ruído AR(1) */
function demandaTend(N, seed){
  const r = M.rng(seed), y = []; let u = 0;
  for (let t = 0; t < N; t++){
    const h = t % 24, lv = 100 + .03 * t + 8 * Math.sin(2 * Math.PI * t / 260 + 4.9);
    u = .6 * u + 1.8 * M.randn(r);
    y.push(lv + 16 * Math.exp(-(((h - 9) / 2.5) ** 2)) + 20 * Math.exp(-(((h - 19) / 2.2) ** 2)) - 9 * Math.exp(-(((h - 3) / 3) ** 2)) + u);
  }
  return y;
}
/* projetor de mínimos quadrados numa base B (n×k): devolve x ↦ θ = (BᵀB)⁻¹Bᵀx */
function projector(B){
  const k = B[0].length, G = M.range(k).map(a => M.range(k).map(b => M.sum(B.map(r => r[a] * r[b]))));
  const Gi = M.range(k).map(a => M.solve(G, M.range(k).map(b => +(a === b))));
  const P = Gi.map(g => B.map(r => M.dot(g, r)));
  return xv => P.map(row => M.dot(row, xv));
}
const mv = (B, th) => B.map(r => M.dot(r, th));
const varr = a => { const m = M.mean(a); return M.mean(a.map(v => (v - m) ** 2)); };
/* caixa com título e subtítulo em textos separados (contorna o espaçamento curto de K.box t+sub, ver relatório) */
const tbox = o => { const cx = o.x + o.w / 2, cy = o.y + o.h / 2, b = {...o}; delete b.t; delete b.sub; return K.box(b) + K.txt(cx, cy - 2, o.t, {c:'t1', s:o.s || 0}) + K.txt(cx, cy + 14, o.sub, {c:'t2', s:o.s || 0}); };
const symAbs = a => Math.max(1e-9, ...a.map(Math.abs));

/* ===================================================================
   N-BEATS interpretável — pilhas de tendência e de sazonalidade
   =================================================================== */
LAB.add({
  id:'nbeats', ord:10, tipo:'dl', fam:'mlp', apps:['escala','demanda','energia'], topics:['nbeats', 'basis_expansion'],
  name:'N-BEATS — expansão em bases, duplamente residual',
  title:'N-BEATS interpretável: uma pilha de tendência (polinômio) e uma de sazonalidade (Fourier); o backcast é subtraído e as previsões são somadas',
  oque:'Pilha profunda de blocos densos sem recorrência nem atenção. Cada bloco emite coeficientes $\\theta^b$ e $\\theta^f$ que, multiplicados por bases fixas, dão o *backcast* (o que o bloco explica da janela) e a previsão parcial.',
  quando:'Muitas séries univariadas (modelo global), horizonte fixo e necessidade de uma previsão decomposta em tendência e sazonalidade, explicável ao negócio.',
  limite:'O original não aceita covariáveis (use N-BEATSx ou TiDE); a base de Fourier sobre o horizonte só vê ciclos que caibam nele; precisa de normalização e de muitas janelas.',
  exec:'hibrida',
  execNote:'As bases são as do artigo (polinômio de grau 2; Fourier com 3 harmônicos) e o empilhamento duplamente residual é executado de verdade. O MLP FC×4 de cada bloco é substituído pelo seu ótimo em <b>forma fechada</b>: $\\theta^b$ é a projeção de mínimos quadrados da entrada na base, e $\\theta^f=A_\\ell[1;\\theta^b_\\ell]$, com $A_1,A_2$ treinados <b>conjuntamente por mínimos quadrados</b> em todas as janelas do histórico. Série horária sintética ao estilo M4 (tendência lenta e ciclo diário, sem efeito semanal); o último dia, num trecho de subida da tendência, é o teste.',
  summary:'A pilha de tendência tira da janela o que é lento; a sazonal tira o ciclo diário do que sobrou; o resíduo final é quase ruído, e a previsão é a soma das duas previsões parciais, já decomposta.',
  run(){
    const N = 600, H = 24, L = 72, T = N - H, Kh = 3, y = demandaTend(N, 7);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const tb = M.range(L).map(i => (i - L) / H), tf = M.range(H).map(h => h / H);
    const Pm = t => [1, t, t * t], Fm = t => { const o = []; for (let i = 1; i <= Kh; i++) o.push(Math.cos(2 * Math.PI * i * t), Math.sin(2 * Math.PI * i * t)); return o; };
    const Pb = tb.map(Pm), Pf = tf.map(Pm), Fb = tb.map(Fm), Ff = tf.map(Fm), projP = projector(Pb), projF = projector(Fb);
    const block = t0 => {
      const x1 = x.slice(t0 - L, t0), b1 = projP(x1), h1 = mv(Pb, b1), x2 = x1.map((v, i) => v - h1[i]);
      const b2 = projF(x2), h2 = mv(Fb, b2), x3 = x2.map((v, i) => v - h2[i]);
      return {x1, b1, h1, x2, b2, h2, x3, z1:[1, ...b1], z2:[1, ...b2]};
    };
    const feats = (bk, h) => { const o = []; Pf[h].forEach(pk => bk.z1.forEach(zj => o.push(pk * zj))); Ff[h].forEach(fk => bk.z2.forEach(zj => o.push(fk * zj))); return o; };
    const X = [], Y = []; let nw = 0;
    for (let t = L; t + H <= T; t++){ const bk = block(t); nw++; for (let h = 0; h < H; h++){ X.push(feats(bk, h)); Y.push([x[t + h]]); } }
    const Wv = olsM(X, Y, 1).map(r => r[0]), n1 = 3 * 4;
    const A1 = M.range(3).map(k => Wv.slice(k * 4, k * 4 + 4)), A2 = M.range(2 * Kh).map(k => Wv.slice(n1 + k * (2 * Kh + 1), n1 + (k + 1) * (2 * Kh + 1)));
    const bk = block(T), f1v = A1.map(a => M.dot(a, bk.z1)), f2v = A2.map(a => M.dot(a, bk.z2));
    const y1 = mv(Pf, f1v), y2 = mv(Ff, f2v), fc = y1.map((v, h) => (v + y2[h]) * sd + mu);
    const test = y.slice(T), snaive = y.slice(T - 24, T), mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    const S = v => v * sd;
    return {N, H, L, T, Kh, y, nw, npar:Wv.length, b1:bk.b1, b2:bk.b2, f1:f1v, f2:f2v,
      win:bk.x1.map(v => v * sd + mu), x1:bk.x1, x3:bk.x3, fit:bk.h1.map((v, i) => (v + bk.h2[i]) * sd + mu),
      tB:bk.h1.map(S), tF:y1.map(S), sB:bk.h2.map(S), sF:y2.map(S), res:bk.x3.map(S),
      v2:varr(bk.x2) / varr(bk.x1), v3:varr(bk.x3) / varr(bk.x1), ampB:Math.hypot(bk.b2[0], bk.b2[1]) * sd, ampF:Math.hypot(f2v[0], f2v[1]) * sd,
      Pb, Pf, Fb, Ff, fc, test, snaive, mae, maeN, hs:19};
  },
  steps:[
    {t:'Janela', d:'$L=72$ h, padronizada', cap:'O bloco recebe as últimas 72 horas (três vezes o horizonte, como no artigo), padronizadas pela média e pelo desvio do treino. A saída são as 24 horas seguintes.',
     live:R => `x_1=\\tfrac{y-\\bar y}{s}\\in\\mathbb R^{${R.L}},\\quad x_{1,T}=${tn(R.x1[R.L - 1], 3)}\\quad\\Rightarrow\\quad\\hat y\\in\\mathbb R^{${R.H}}`},
    {t:'Pilha de tendência', d:'base polinomial, backcast', cap:'A pilha de tendência só sabe produzir polinômios de grau 2 ($1,t,t^2$). Os coeficientes $\\theta^b$ dão o backcast, a parte lenta da janela, que é subtraída: a entrada da próxima pilha é o resíduo.',
     live:R => `\\theta^b_1=(${tn(R.b1[0], 3)};\\,${tn(R.b1[1], 3)};\\,${tn(R.b1[2], 3)})\\quad \\tfrac{\\operatorname{Var}(x_2)}{\\operatorname{Var}(x_1)}=${tn(R.v2, 2)}`},
    {t:'Pilha sazonal', d:'base de Fourier, backcast', cap:'Sobre o resíduo, a pilha sazonal ajusta harmônicos de 24, 12 e 8 horas. Depois de subtrair o seu backcast, o que sobra $x_3$ é quase ruído: as duas pilhas explicaram a janela.',
     live:R => `|\\theta^b_{2,24\\text{h}}|=${tn(R.ampB, 1)}\\;\\text{MW}\\quad \\tfrac{\\operatorname{Var}(x_3)}{\\operatorname{Var}(x_1)}=${tn(R.v3, 3)}`},
    {t:'Cabeças de previsão', d:'$\\theta^f$ e bases do horizonte', cap:'Cada bloco também emite $\\theta^f$, que passa pela mesma família de bases avaliada no horizonte. Aqui $\\theta^f=A_\\ell[1;\\theta^b_\\ell]$, com as duas matrizes treinadas juntas por mínimos quadrados em todas as janelas.',
     live:R => `\\theta^f_1=(${tn(R.f1[0], 2)};\\,${tn(R.f1[1], 2)};\\,${tn(R.f1[2], 2)}),\\;\\;|\\theta^f_{2,24\\text{h}}|=${tn(R.ampF, 1)}\\;\\text{MW}\\quad(${R.npar}\\text{ parâmetros},\\;${R.nw}\\text{ janelas})`},
    {t:'Soma das pilhas', d:'$\\hat y=\\hat y_1+\\hat y_2$', cap:'A previsão final é a soma das previsões parciais, desfeita a padronização. Ela já sai decomposta: a curva lenta vem da pilha de tendência e o ciclo, da pilha sazonal.',
     live:R => `\\hat y_{T+${R.hs + 1}}=\\bar y+${tn(R.tF[R.hs], 1)}+${tn(R.sF[R.hs], 1)}=${tn(R.fc[R.hs], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{N-BEATS}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad\\text{backcast explica }${tn(100 * (1 - R.v3), 0)}\\%\\text{ da janela}`,
  formula:[
    [[0, 'x_1=\\tfrac{y-\\bar y}{s}'], '\\quad', [1, '\\hat x_1=P\\,\\theta^b_1,\\;\\; x_2=x_1-\\hat x_1'], '\\quad', [2, '\\hat x_2=F\\,\\theta^b_2,\\;\\; x_3=x_2-\\hat x_2']],
    [[[1, 2], 'P=[1,t,t^2],\\;\\; F=[\\cos 2\\pi i t,\\,\\sin 2\\pi i t]_{i\\le 3}'], '\\quad', [3, '\\theta^f_\\ell=A_\\ell[1;\\theta^b_\\ell],\\;\\;\\hat y_\\ell=g^f_\\ell(\\theta^f_\\ell)'], '\\quad', [4, '\\hat y=\\hat y_1+\\hat y_2']]
  ],
  diagram(K, R){
    const tail = R.win.slice(-24), lo = Math.min(...tail, ...R.fc) - 3, hi = Math.max(...tail, ...R.fc) + 3;
    const basis = (B, cols, bx, n, s) => cols.map(c => { const v = B.map(r => r[c]), m = symAbs(v); return K.curve(K.sv(v.map(z => z / m), {...bx, lo:-1.1, hi:1.1}), {s, n, c:'thin'}); }).join('');
    const stack = (x0, k, lbl, cap, Bb, Bf, cols, tb, tf) => {
      const cx = x0 + 182, net = [0, 1, 2, 3].map(i => K.npos(x0 + 22 + i * 14, 142, 5, 13));
      return `
      ${K.plate({x:x0, y:14, w:230, h:208, label:lbl, s:k, n:k, c:'tint'})}
      ${K.circle(x0 + 44, 68, 2.6, {s:k, n:k, c:'solid'})}
      ${K.edge([[x0 + 44, 68], [x0 + 44, 92]], {s:k})}
      ${K.box({x:x0 + 12, y:92, w:64, h:100, s:k, n:k})}
      ${net.slice(1).map((c, i) => K.links(net[i], c, {s:k, n:k, r:4})).join('')}${net.map(c => K.neurons(c, {s:k, n:k, r:4})).join('')}
      ${K.txt(x0 + 44, 206, 'FC×4 · ReLU', {c:'tm', s:k})}
      ${K.edge([[x0 + 76, 112], [x0 + 90, 112]], {s:k})}
      ${K.box({x:x0 + 90, y:95, w:44, h:34, s:k, n:k, badge:false})}
      ${K.bars({x:x0 + 96, y:100, w:32, h:24, data:tb, lo:-symAbs(tb), hi:symAbs(tb), signed:true, s:k, n:k, gap:.3})}
      ${K.txt(x0 + 112, 145, '$θ^b$ · $θ^f$', {c:'tm', s:k})}
      ${K.edge([[x0 + 134, 112], [x0 + 148, 112]], {s:k})}
      ${K.box({x:x0 + 148, y:90, w:68, h:44, s:k, n:k, badge:false})}
      ${basis(Bb, cols, {x:x0 + 154, y:95, w:56, h:22}, k, k)}
      ${K.txt(cx, 128, cap, {c:'tm', s:k})}
      ${K.txt(cx, 146, '$g^b$ · $g^f$', {c:'tm', s:k})}
      ${K.edge([[cx, 90], [cx, 80]], {s:k, lbl:'$x̂$', lp:[cx + 12, 89], la:'start'})}
      ${K.op({x:cx, y:68, t:'Σ', s:k, n:k})}
      ${K.txt(cx - 10, 88, '−', {c:'tmb', s:k, n:k, hot:[k]})}
      ${K.edge([[x0 + 76, 172], [x0 + 90, 172]], {s:3})}
      ${K.box({x:x0 + 90, y:155, w:44, h:34, s:3, n:3, badge:false})}
      ${K.bars({x:x0 + 96, y:160, w:32, h:24, data:tf, lo:-symAbs(tf), hi:symAbs(tf), signed:true, s:3, n:3, gap:.3})}
      ${K.edge([[x0 + 134, 172], [x0 + 148, 172]], {s:3})}
      ${K.box({x:x0 + 148, y:150, w:68, h:44, s:3, n:3, badge:false})}
      ${basis(Bf, cols, {x:x0 + 154, y:155, w:56, h:22}, 3, 3)}
      ${K.txt(cx, 188, cap, {c:'tm', s:3})}`;
    };
    return `
      ${K.txt(50, 32, 'janela $x$ · 72 h', {c:'t1', s:0})}
      ${K.box({x:8, y:40, w:84, h:56, s:0, n:0})}
      ${K.spark({x:14, y:48, w:72, h:40, data:R.win, s:0, n:0, fill:true})}
      ${stack(104, 1, 'pilha 1 · tendência', '1, t, t²', R.Pb, R.Pf, [0, 1, 2], R.b1, R.f1)}
      ${stack(346, 2, 'pilha 2 · sazonalidade', 'cos, sin', R.Fb, R.Ff, [0, 1, 2], R.b2, R.f2)}
      ${K.edge([[92, 68], [274, 68]], {s:1, n:0, hot:[0, 1], lbl:'$x_1$', lp:[100, 61], la:'start'})}
      ${K.edge([[298, 68], [516, 68]], {s:2, n:1, hot:[1, 2], lbl:'$x_2$', lp:[302, 61], la:'start'})}
      ${K.edge([[540, 68], [586, 68]], {s:2, lbl:'$x_3$', lp:[548, 61], la:'start'})}
      ${K.txt(629, 32, 'resíduo $x_3$', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:586, y:40, w:86, h:56, s:2, n:2, badge:false})}
      ${K.line(592, 68, 666, 68, {s:2, c:'dsh'})}
      ${K.spark({x:592, y:46, w:74, h:44, data:R.x3, lo:-symAbs(R.x1) / 2, hi:symAbs(R.x1) / 2, s:2, n:2})}
      ${K.txt(629, 112, 'Var $x_3$ / Var $x_1$', {c:'tm', s:2})}
      ${K.txt(629, 131, nf(R.v3, 3), {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.txt(629, 150, '$x_{ℓ+1}$ = $x_ℓ$ − $x̂_ℓ$', {c:'tm', s:2})}
      ${K.txt(629, 166, '$ŷ$ = Σ $ŷ_ℓ$', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.edge([[286, 194], [286, 252], [516, 252]], {s:4, n:3, hot:[3, 4]})}
      ${K.edge([[528, 194], [528, 240]], {s:4, n:3, hot:[3, 4]})}
      ${K.op({x:528, y:252, t:'+', s:4, n:4})}
      ${K.txt(400, 244, '$ŷ_1$ tendência', {c:'tm', s:4, n:1, hot:[4]})}
      ${K.txt(470, 272, '$ŷ_2$ sazonal', {c:'tm', s:4, n:2, hot:[4]})}
      ${K.edge([[540, 252], [586, 252]], {s:4})}
      ${K.txt(14, 276, 'backcast subtraído · previsões somadas', {c:'tm', a:'start', s:4})}
      ${K.txt(629, 204, 'previsão $ŷ$ · 24 h', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:586, y:212, w:86, h:80, s:4, n:4})}
      ${K.spark({x:592, y:220, w:36, h:64, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:628, y:220, w:38, h:64, lo, hi}), {s:4, n:4})}
      ${K.line(628, 216, 628, 288, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, L = R.L, x0 = T - L;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora', xticks:hTicks(T, L, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.6, ylabel:'demanda (MW)', layers:[
          {type:'line', data:R.win, x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fit, x0, s:2, n:2, w:1.4, dash:true, label:'backcast $x̂_1$+$x̂_2$'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'N-BEATS'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.4, ylabel:'componentes (MW, desvio da média)', zero:true, layers:[
          {type:'bars', data:R.res, x0, s:2, n:0, col:'#8a96a3', wf:.55},
          {type:'line', data:R.tB, x0, s:1, n:1, w:1.8, hot:[1], label:'tendência'},
          {type:'line', data:R.sB, x0, s:2, n:2, w:1.5, hot:[2], label:'sazonalidade'},
          {type:'line', data:R.tF, x0:T, s:3, n:1, w:2.4, hot:[3]},
          {type:'line', data:R.sF, x0:T, s:3, n:2, w:2.2, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'Var($x_3$)/Var($x_1$)', v:R.v3, dec:3, s:2, n:2},
        {label:'MAE N-BEATS', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   N-HiTS — pooling multi-taxa e interpolação hierárquica
   =================================================================== */
/* matriz de interpolação linear (len × n nós igualmente espaçados); n = len dá a identidade */
function interpM(n, len){
  if (n === len) return M.range(len).map(h => M.range(len).map(j => +(h === j)));
  const st = (len - 1) / (n - 1);
  return M.range(len).map(h => M.range(n).map(j => Math.max(0, 1 - Math.abs(h - j * st) / st)));
}
const maxPool = (v, k) => M.range(v.length / k).map(j => Math.max(...v.slice(j * k, j * k + k)));
LAB.add({
  id:'nhits', ord:20, tipo:'dl', fam:'mlp', apps:['energia','operacoes','escala'], topics:['nhits'],
  name:'N-HiTS — interpolação hierárquica multi-taxa',
  title:'Cada pilha vê a janela numa taxa (max-pooling), prevê poucos nós e os interpola até o horizonte; as pilhas somam do grosso ao fino',
  oque:'Sucessor do N-BEATS para horizontes longos: a pilha $\\ell$ aplica max-pooling de kernel $k_\\ell$ na entrada e prevê só $\\lceil r_\\ell H\\rceil$ coeficientes, que uma interpolação linear expande para os $H$ passos.',
  quando:'Horizontes longos (dezenas a centenas de passos) em séries de alta frequência com ciclos em várias escalas: energia, tráfego, sensores.',
  limite:'Pooling e taxas maiores que o período sazonal apagam essa sazonalidade na pilha; em horizontes curtos o ganho sobre o N-BEATS é pequeno.',
  exec:'hibrida',
  execNote:'Pooling, interpolação e empilhamento duplamente residual são executados de verdade. O MLP de cada pilha é substituído por uma camada linear sobre a entrada reduzida, treinada por <b>mínimos quadrados</b> (ridge) e em <b>estágios</b>: a pilha 1 prevê o futuro, a 2 o que a 1 não explicou, a 3 o restante (como em boosting). O backcast de cada pilha é o ajuste linear por partes da janela na própria taxa. Lookback de 168 h, horizonte de 48 h; série horária sintética de carga.',
  summary:'A pilha grossa vê médias diárias e prevê três nós; a intermediária vê blocos de 6 h e prevê o desenho do dia; a fina só acrescenta detalhes. A soma das três é uma decomposição por resolução aprendida.',
  run(){
    const N = 1104, H = 48, L = 168, T = N - H, y = carga(N, 9);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const cfg = [{k:24, n:3, lam:1}, {k:6, n:13, lam:10}, {k:1, n:48, lam:300}];
    cfg.forEach((c, l) => { c.I = interpM(c.n, H); c.pI = c.n === H ? (r => r) : projector(c.I); if (l < 2){ c.Ib = interpM(L / c.k + 1, L); c.pB = projector(c.Ib); } });
    const origins = []; for (let t = L; t + H <= T; t += 2) origins.push(t);
    let X = origins.map(t => x.slice(t - L, t)), Rr = origins.map(t => x.slice(t, t + H));
    cfg.forEach((c, l) => {
      const Z = X.map(v => [1, ...maxPool(v, c.k)]);
      c.A = olsM(Z, Rr.map(r => c.pI(r)), c.lam);
      Rr = Rr.map((r, i) => { const p = mv(c.I, mul(Z[i], c.A)); return r.map((v, h) => v - p[h]); });
      if (l < 2) X = X.map(v => { const b = mv(c.Ib, c.pB(v)); return v.map((u, i) => u - b[i]); });
    });
    let xv = x.slice(T - L, T); const S = [];
    cfg.forEach((c, l) => {
      const p = maxPool(xv, c.k), th = mul([1, ...p], c.A), part = mv(c.I, th), st = (H - 1) / (c.n - 1);
      const s = {k:c.k, n:c.n, xin:xv.slice(), pool:p, th, part, knots:th.map((v, j) => [T + j * st, v * sd]), npar:c.A.length * c.n};
      if (l < 2){ const b = mv(c.Ib, c.pB(xv)); s.back = b; xv = xv.map((u, i) => u - b[i]); }
      S.push(s);
    });
    const fc = M.range(H).map(h => M.sum(S.map(s => s.part[h])) * sd + mu), fc12 = M.range(H).map(h => (S[0].part[h] + S[1].part[h]) * sd + mu);
    const test = y.slice(T), snaive = M.range(H).map(h => y[T - 24 + h % 24]);
    const mae = M.mae(fc, test), maeN = M.mae(snaive, test), mae12 = M.mae(fc12, test);
    return {N, H, L, T, y, S, fc, test, snaive, mae, maeN, mae12, win:y.slice(T - L, T), xT:x[T - 1], sd, mu, nw:origins.length};
  },
  steps:[
    {t:'Janela', d:'$L=168$ h → $H=48$ h', cap:'Horizonte longo: 48 horas a partir de uma semana de histórico, padronizada pela média e pelo desvio do treino. O N-BEATS precisaria de 48 saídas por bloco; o N-HiTS distribui essa carga entre resoluções.',
     live:R => `x_1=\\tfrac{y-\\bar y}{s}\\in\\mathbb R^{${R.L}},\\;\\; x_{1,T}=${tn(R.xT, 3)}\\quad\\Rightarrow\\quad\\hat y\\in\\mathbb R^{${R.H}}`},
    {t:'Pilha grossa', d:'$k=24$ · 3 nós', cap:'O max-pooling de 24 h reduz a semana a 7 máximos diários: a pilha só enxerga o nível de cada dia. Ela prevê 3 nós, interpolados em uma reta por partes nas 48 horas, e o seu backcast sai da janela.',
     live:R => `\\mathrm{MaxPool}_{24}:\\;${R.L}\\to${R.S[0].pool.length},\\quad \\theta_1=(${R.S[0].knots.map(q => tn(q[1], 1)).join(';\\,')})\\;\\text{MW}`},
    {t:'Pilha intermediária', d:'$k=6$ · 13 nós', cap:'Sobre o resíduo, blocos de 6 h preservam o desenho do dia: a pilha prevê 13 nós, um a cada 4 horas, e a interpolação já reproduz os picos da manhã e da noite.',
     live:R => `\\mathrm{MaxPool}_{6}:\\;${R.L}\\to${R.S[1].pool.length},\\;\\; \\theta_2\\in\\mathbb R^{13},\\;\\;\\text{MAE}(\\hat y_1+\\hat y_2)=${tn(R.mae12, 2)}`},
    {t:'Pilha fina', d:'$k=1$ · 48 nós', cap:'A última pilha vê o resíduo em resolução plena e prevê um coeficiente por hora. Sobra pouco para ela: as pilhas grossas já levaram a maior parte do sinal.',
     live:R => `\\theta_3\\in\\mathbb R^{48},\\quad \\max_h|\\hat y_{3,h}|=${tn(Math.max(...R.S[2].part.map(Math.abs)) * R.sd, 2)}\\;\\text{MW}`},
    {t:'Soma hierárquica', d:'$\\hat y=\\sum_\\ell\\hat y_\\ell$', cap:'A previsão é a soma das três trajetórias interpoladas, do grosso ao fino, desfeita a padronização. É uma decomposição multi-resolução aprendida, parente da análise por ondaletas.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\dots,\\;\\hat y_{T+48}=${tn(R.fc[47], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{N-HiTS}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad${R.mae < R.maeN ? '\\text{nós: }3+13+48' : '\\text{(a régua sazonal vence nestas 48 h)}'}`,
  formula:[
    [[0, 'x_1=\\tfrac{y-\\bar y}{s}'], '\\quad', [[1, 2, 3], 'x^{(p)}_\\ell=\\mathrm{MaxPool}(x_\\ell,k_\\ell)'], '\\;\\to\\;', [[1, 2, 3], '\\theta_\\ell=\\mathrm{MLP}_\\ell\\big(x^{(p)}_\\ell\\big)\\in\\mathbb R^{\\lceil r_\\ell H\\rceil}'], '\\quad', [[1, 2], 'x_{\\ell+1}=x_\\ell-\\hat x_\\ell']],
    [[[1, 2, 3], '\\hat y_\\ell(\\tau)=\\theta_\\ell[t_1]+\\tfrac{\\theta_\\ell[t_2]-\\theta_\\ell[t_1]}{t_2-t_1}(\\tau-t_1)'], '\\quad', [1, 'k_1{=}24'], [2, 'k_2{=}6'], [3, 'k_3{=}1'], '\\quad', [4, '\\hat y=\\textstyle\\sum_{\\ell}\\hat y_\\ell']]
  ],
  diagram(K, R){
    const rows = [58, 146, 234], H = R.H;
    const tail = R.win.slice(-48), lo = Math.min(...tail, ...R.fc) - 3, hi = Math.max(...tail, ...R.fc) + 3;
    const row = (s, l) => {
      const yc = rows[l], k = l + 1, m = symAbs([...s.th, ...s.part]), top = yc - 18, bh = 36;
      const kx = j => 274 + j / (s.n - 1) * 48, ky = v => top + bh / 2 - v / m * bh / 2;
      const net = [0, 1, 2].map(i => K.npos(212 + i * 14, yc, 4, 11));
      const pin = l < 2 ? K.bars({x:118, y:yc - 20, w:60, h:40, data:s.pool, lo:Math.min(0, ...s.pool), hi:Math.max(...s.pool), signed:true, s:k, n:k, gap:.25})
                        : K.spark({x:118, y:yc - 20, w:60, h:40, data:s.pool, lo:-symAbs(s.pool), hi:symAbs(s.pool), s:k, n:k});
      return `
      ${K.txt(148, yc - 31, `MaxPool $k$ = ${s.k}`, {c:'tm', s:k, n:k, hot:[k]})}
      ${K.box({x:112, y:yc - 26, w:72, h:52, s:k, n:k})}
      ${pin}
      ${K.edge([[184, yc], [200, yc]], {s:k})}
      ${K.txt(226, yc - 31, 'MLP', {c:'tm', s:k})}
      ${K.box({x:200, y:yc - 26, w:52, h:52, s:k, n:k, badge:false})}
      ${net.slice(1).map((c, i) => K.links(net[i], c, {s:k, n:k, r:3.5})).join('')}${net.map(c => K.neurons(c, {s:k, n:k, r:3.5})).join('')}
      ${K.edge([[252, yc], [268, yc]], {s:k})}
      ${K.txt(298, yc - 31, `$θ_${k}$ · ${s.n} nós`, {c:'tm', s:k, n:k, hot:[k]})}
      ${K.box({x:268, y:yc - 26, w:60, h:52, s:k, n:k, badge:false})}
      ${K.line(272, yc, 324, yc, {s:k, c:'dsh'})}
      ${K.curve(s.th.map((v, j) => (j ? 'L' : 'M') + f1(kx(j)) + ' ' + f1(ky(v))).join(''), {s:k, n:k, c:'thin'})}
      ${s.n <= 13 ? s.th.map((v, j) => K.circle(f1(kx(j)), f1(ky(v)), 2.4, {s:k, n:k, c:'solid'})).join('') : ''}
      ${K.edge([[328, yc], [344, yc]], {s:k})}
      ${K.txt(390, yc - 31, 'interp. → 48 h', {c:'tm', s:k})}
      ${K.box({x:344, y:yc - 26, w:92, h:52, s:k, n:k, badge:false})}
      ${K.line(350, yc, 430, yc, {s:k, c:'dsh'})}
      ${K.curve(K.sv(s.part, {x:350, y:top, w:80, h:bh, lo:-m, hi:m}), {s:k, n:k})}
      ${s.n <= 13 ? s.th.map((v, j) => K.circle(f1(350 + j / (s.n - 1) * 80), f1(ky(v)), 2.4, {s:k, n:k, c:'solid'})).join('') : ''}`;
    };
    return `
      ${K.txt(46, 24, 'janela · 168 h', {c:'t1', s:0})}
      ${K.box({x:8, y:32, w:76, h:52, s:0, n:0})}
      ${K.spark({x:14, y:38, w:64, h:40, data:R.win, s:0, n:0, fill:true})}
      ${R.S.map(row).join('')}
      ${K.edge([[84, 58], [112, 58]], {s:1, n:0, hot:[0, 1]})}
      ${K.circle(100, 58, 2.6, {s:1, n:1, c:'solid'})}
      ${K.edge([[100, 58], [100, 82]], {s:1})}
      ${K.op({x:100, y:94, t:'Σ', s:1, n:1})}
      ${K.edge([[226, 84], [226, 94], [112, 94]], {s:1})}
      ${K.txt(234, 98, 'backcast $x̂_1$', {c:'tm', a:'start', s:1})}${K.txt(86, 84, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[100, 106], [100, 146], [112, 146]], {s:2, lbl:'$x_2$', lp:[86, 130]})}
      ${K.circle(100, 146, 2.6, {s:2, n:2, c:'solid'})}
      ${K.edge([[100, 146], [100, 170]], {s:2})}
      ${K.op({x:100, y:182, t:'Σ', s:2, n:2})}
      ${K.edge([[226, 172], [226, 182], [112, 182]], {s:2})}
      ${K.txt(234, 186, 'backcast $x̂_2$', {c:'tm', a:'start', s:2})}${K.txt(86, 172, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.edge([[100, 194], [100, 234], [112, 234]], {s:3, lbl:'$x_3$', lp:[86, 218]})}
      ${K.edge([[436, 58], [466, 58], [466, 134]], {s:4, n:1, hot:[4]})}
      ${K.edge([[436, 146], [454, 146]], {s:4, n:2, hot:[4]})}
      ${K.op({x:466, y:146, t:'+', s:4, n:4})}
      ${K.edge([[466, 158], [466, 222]], {s:4})}
      ${K.edge([[436, 234], [454, 234]], {s:4, n:3, hot:[4]})}
      ${K.op({x:466, y:234, t:'+', s:4, n:4})}
      ${K.edge([[478, 234], [496, 234]], {s:4})}
      ${K.txt(584, 24, 'hierarquia de taxas', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:496, y:32, w:176, h:96, sub:['pooling $k$: 24 · 6 · 1', 'nós: 3 · 13 · 48', 'razão $r$ = nós / $H$', `parâmetros: ${R.S.map(s => s.npar).join(' · ')}`], s:4, n:4, badge:false, c:'soft'})}
      ${K.txt(584, 174, 'previsão $ŷ$ · 48 h', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:496, y:182, w:176, h:104, s:4, n:4})}
      ${K.spark({x:504, y:192, w:80, h:84, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:584, y:192, w:80, h:84, lo, hi}), {s:4, n:4})}
      ${K.line(584, 188, 584, 280, {s:4, c:'dsh'})}
      ${K.txt(274, 290, 'do grosso ao fino: cada pilha prevê o que as anteriores deixaram', {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, V = 72, x0 = T - V, L = R.L, sd = R.sd;
    const stepPts = (p, k, f) => { const o = []; p.forEach((v, j) => { const a = T - L + j * k; if (a >= x0) o.push([a, f(v)], [a + k, f(v)]); }); return o; };
    const S = R.S;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora', xticks:hTicks(T, V, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.58, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.win.slice(-V), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', pts:stepPts(S[0].pool, 24, v => v * sd + R.mu), s:1, n:1, w:1.6, c:'only', hot:[1], label:'MaxPool 24 h'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'N-HiTS'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.42, ylabel:'pilhas (MW, desvio da média)', zero:true, layers:[
          {type:'line', pts:stepPts(S[1].pool, 6, v => v * sd), s:2, n:2, w:1.1, c:'only', hot:[2]},
          {type:'line', data:S[0].part.map(v => v * sd), x0:T, s:1, n:1, w:2, hot:[1], label:'pilha 1'},
          {type:'dots', pts:S[0].knots, s:1, n:1, c:'solid', r:3},
          {type:'line', data:S[1].part.map(v => v * sd), x0:T, s:2, n:2, w:1.8, hot:[2], label:'pilha 2'},
          {type:'dots', pts:S[1].knots, s:2, n:2, c:'solid', r:2.4},
          {type:'line', data:S[2].part.map(v => v * sd), x0:T, s:3, n:3, w:1.3, hot:[3], label:'pilha 3'}
        ]}
      ],
      readouts:[
        {label:'MAE pilhas 1+2', v:R.mae12, dec:2, s:2, n:2},
        {label:'MAE N-HiTS', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   TiDE — encoder/decoder denso com covariáveis futuras e atalho linear
   =================================================================== */
/* carga horária com temperatura: resfriamento acima de 24 °C; o dia de teste tem onda de calor prevista */
function cargaTemp(N, seed, hotDay){
  const r = M.rng(seed), y = [], temp = [], D = Math.ceil(N / 24), a = []; let ad = 0, u = 0;
  for (let d = 0; d < D; d++){ ad = .7 * ad + 2.6 * M.randn(r); a.push(d === hotDay ? 7 : ad); }
  for (let t = 0; t < N; t++){
    const h = t % 24, d = Math.floor(t / 24), wk = d % 7 >= 5 ? 1 : 0;
    const T = 21 + a[d] + 5 * Math.sin(2 * Math.PI * (h - 9) / 24);
    let b = 100 + 18 * Math.exp(-(((h - 9) / 2.5) ** 2)) + 22 * Math.exp(-(((h - 19) / 2.2) ** 2)) - 10 * Math.exp(-(((h - 3) / 3) ** 2));
    if (wk) b *= .82;
    u = .6 * u + 2 * M.randn(r); temp.push(T); y.push(b + 2.2 * Math.max(0, T - 24) + u);
  }
  return {y, temp};
}
LAB.add({
  id:'tide', ord:30, tipo:'dl', fam:'mlp', apps:['energia','demanda','escala'], topics:['tide'],
  name:'TiDE — encoder-decoder denso com covariáveis',
  title:'Encoder denso do passado e do futuro conhecido, decoder por hora com a covariável daquela hora e atalho linear',
  oque:'Modelo do Google (Das et al., 2023) feito só de blocos densos residuais: projeta as covariáveis de cada instante, codifica passado e futuro conhecido num vetor $e$, decodifica um $d_t$ por passo e soma um atalho linear $A\\,y_{1:L}$.',
  quando:'Muitas séries com covariáveis conhecidas no futuro (calendário, preço planejado, previsão do tempo) e horizontes longos em que Transformers seriam caros.',
  limite:'Depende de as covariáveis futuras estarem disponíveis com a mesma qualidade em produção; não modela explicitamente a relação entre séries.',
  exec:'hibrida',
  execNote:'A projeção de features (12 ReLU) e o encoder denso (64 ReLU) têm <b>pesos fixos sorteados</b>, como num reservatório. São treinados aqui por <b>mínimos quadrados</b>: o atalho linear $A$ (48 → 24), o decoder denso $D$ e o decoder temporal $c$ (compartilhado entre as horas), estes dois por retroajuste alternado. Série horária sintética de carga com temperatura; o dia de teste tem uma onda de calor <b>prevista</b>.',
  summary:'O atalho linear repete o padrão recente; o encoder lê passado e futuro conhecido; o decoder temporal casa cada hora com a temperatura prevista para ela, e é isso que antecipa o pico de calor que nem o passado nem a régua sazonal mostram.',
  run(){
    const N = 744, H = 24, L = 48, T = N - H, P = 12, E = 64, {y, temp} = cargaTemp(N, 4, 30);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const cov = t => { const h = t % 24, d = Math.floor(t / 24) % 7; return [Math.cos(2 * Math.PI * h / 24), Math.sin(2 * Math.PI * h / 24), d >= 5 ? 1 : 0, (temp[t] - 21) / 5]; };
    const r = M.rng(21), U = () => r() * 2 - 1;
    const Wp = M.range(P).map(() => ({w:M.range(4).map(U), b:U() * .8}));
    const proj = t => { const c = cov(t); return Wp.map(q => Math.max(0, M.dot(q.w, c) + q.b)); };
    const XT = M.range(N).map(proj);
    const We = M.range(E).map(() => ({w:M.range(L + H * P).map(() => U() / Math.sqrt(L + H * P) * 2.2), b:U() * .3}));
    const enc = t0 => { const v = [...x.slice(t0 - L, t0)]; for (let h = 0; h < H; h++) v.push(...XT[t0 + h]); return [1, ...We.map(q => Math.max(0, M.dot(q.w, v) + q.b))]; };
    const O = []; for (let t = L; t + H <= T; t++) O.push(t);
    const Ylab = O.map(t => x.slice(t, t + H));
    const Zl = O.map(t => [1, ...x.slice(t - L, t)]), A = olsM(Zl, Ylab, 1), lin = Zl.map(z => mul(z, A));
    const Ze = O.map(enc);
    let De = O.map(() => Array(H).fill(0)), Cx = O.map(() => Array(H).fill(0)), D = null, c = null;
    for (let it = 0; it < 3; it++){
      const Xc = [], Yc = []; O.forEach((t, i) => { for (let h = 0; h < H; h++){ Xc.push([1, ...XT[t + h]]); Yc.push([Ylab[i][h] - lin[i][h] - De[i][h]]); } });
      c = olsM(Xc, Yc, .1).map(q => q[0]);
      Cx = O.map(t => M.range(H).map(h => M.dot(c, [1, ...XT[t + h]])));
      D = olsM(Ze, O.map((t, i) => Ylab[i].map((v, h) => v - lin[i][h] - Cx[i][h])), 3);
      De = Ze.map(z => mul(z, D));
    }
    const zl = [1, ...x.slice(T - L, T)], ze = enc(T), fl = mul(zl, A), fd = mul(ze, D), fx = M.range(H).map(h => M.dot(c, [1, ...XT[T + h]]));
    const fc = fl.map((v, h) => (v + fd[h] + fx[h]) * sd + mu), fcLin = fl.map(v => v * sd + mu);
    const test = y.slice(T), snaive = y.slice(T - 24, T), mae = M.mae(fc, test), maeL = M.mae(fcLin, test), maeN = M.mae(snaive, test);
    const hp = fx.reduce((b, v, h) => v > fx[b] ? h : b, 0);
    return {N, H, L, T, P, E, y, temp, fc, fcLin, test, snaive, mae, maeL, maeN, nw:O.length, e:ze.slice(1), xt:XT[T + hp], hp,
      cS:fx.map(v => v * sd), dS:fd.map(v => v * sd), win:y.slice(T - L, T), tmax:Math.max(...temp.slice(T)), tmaxP:Math.max(...temp.slice(T - 24, T))};
  },
  steps:[
    {t:'Passado', d:'$y_{1:L}$, $L=48$ h', cap:'O alvo entra como uma janela achatada das últimas 48 horas, padronizada. Sozinho, o passado não sabe que amanhã vai fazer calor.',
     live:R => `y_{T-47:T}\\in\\mathbb R^{${R.L}},\\quad y_T=${tn(R.win[R.L - 1], 1)}\\;\\text{MW}`},
    {t:'Covariáveis', d:'projeção de features', cap:'Hora do dia, fim de semana e temperatura são conhecidas também nas 24 horas futuras (a temperatura vem da previsão do tempo). Uma camada densa com ReLU projeta cada instante em 12 dimensões: $\\tilde x_t$.',
     live:R => `x_t=[\\cos,\\sin,\\text{fds},\\text{temp}]\\to\\tilde x_t\\in\\mathbb R^{${R.P}},\\quad T^{\\max}_{\\text{amanhã}}=${tn(R.tmax, 1)}\\,^\\circ\\text{C}\\;(\\text{hoje } ${tn(R.tmaxP, 1)})`},
    {t:'Encoder denso', d:'$e=\\mathrm{Enc}(y,\\tilde x)$', cap:'O encoder recebe o passado achatado e as covariáveis projetadas de todo o horizonte e as comprime num vetor latente $e$ de 64 unidades. Custo linear em $L$ e $H$, sem atenção.',
     live:R => `[y_{1:L};\\tilde x_{L+1:L+H}]\\in\\mathbb R^{${R.L + R.H * R.P}}\\;\\to\\; e\\in\\mathbb R^{${R.E}},\\;\\;\\|e\\|=${tn(Math.hypot(...R.e), 2)}`},
    {t:'Decoders', d:'denso e temporal', cap:'O decoder denso abre $e$ em uma contribuição por hora do horizonte; o decoder temporal soma, hora a hora, o efeito da covariável projetada daquela mesma hora. É por aqui que a onda de calor chega à previsão.',
     live:R => `\\text{hora }+${R.hp + 1}:\\;(De)_t=${tn(R.dS[R.hp], 1)},\\;\\; c^\\top\\tilde x_{L+t}=${tn(R.cS[R.hp], 1)}\\;\\text{MW}`},
    {t:'Atalho linear e soma', d:'$\\hat y=\\mathrm{TD}+Ay$', cap:'Um atalho linear global $A\\in\\mathbb R^{24\\times48}$ leva o passado direto ao horizonte e é somado à saída: o TiDE é, no mínimo, tão bom quanto um modelo linear. A parte densa corrige o resto.',
     live:R => `\\text{MAE}:\\;\\text{TiDE }${tn(R.mae, 2)}\\;\\cdot\\;\\text{só }Ay\\;${tn(R.maeL, 2)}\\;\\cdot\\;\\text{sazonal }${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{TiDE}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{Ay}=${tn(R.maeL, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'y_{1:L}'], '\\quad', [1, '\\tilde x_t=\\mathrm{ReLU}(W_p x_t+b_p)'], '\\quad', [2, 'e=\\mathrm{Enc}\\big(y_{1:L},\\tilde x_{L+1:L+H}\\big)']],
    [[3, '\\hat y_{L+t}=\\underbrace{(De)_t}_{\\text{decoder}}+\\underbrace{c^\\top\\tilde x_{L+t}}_{\\text{temporal}}'], '\\;+\\;', [4, '(A\\,y_{1:L})_t']]
  ],
  diagram(K, R){
    const tA = R.temp.slice(R.T - R.L, R.T + R.H), tl = Math.min(...tA) - 1, th = Math.max(...tA) + 1, cut = 14 + 72 * R.L / (R.L + R.H - 1);
    const tail = R.win.slice(-24), lo = Math.min(...tail, ...R.fc, ...R.test) - 3, hi = Math.max(...tail, ...R.fc, ...R.test) + 3;
    const net = [0, 1, 2, 3].map(i => K.npos(222 + i * 18, 144, 6, 12));
    return `
      ${K.txt(50, 16, 'passado $y$ · 48 h', {c:'t1', s:0})}
      ${K.box({x:8, y:24, w:84, h:48, s:0, n:0})}
      ${K.spark({x:14, y:30, w:72, h:36, data:R.win, s:0, n:0, fill:true})}
      ${K.txt(50, 168, 'covariáveis · 72 h', {c:'t1', s:1})}
      ${K.box({x:8, y:176, w:84, h:56, s:1, n:1})}
      ${K.rect(f1(cut), 180, f1(86 - cut), 48, {s:1, n:1, rx:2})}
      ${K.spark({x:14, y:182, w:72, h:44, data:tA, lo:tl, hi:th, s:1, n:1})}
      ${K.txt(50, 246, 'temperatura:', {c:'tm', s:1})}${K.txt(50, 258, 'futuro conhecido', {c:'tm', s:1})}
      ${K.edge([[92, 204], [110, 204]], {s:1})}
      ${tbox({x:110, y:180, w:70, h:48, t:'Projeção', sub:'ReLU · 12', s:1, n:1, badge:false})}
      ${K.edge([[50, 72], [50, 120], [204, 120]], {s:2, n:0, hot:[0, 2]})}
      ${K.edge([[145, 180], [145, 168], [204, 168]], {s:2, n:1, hot:[1, 2], lbl:'$x̃_{1:L+H}$', lp:[156, 160], la:'start'})}
      ${K.txt(252, 88, 'Encoder denso', {c:'t1', s:2})}
      ${K.box({x:204, y:96, w:96, h:96, s:2, n:2})}
      ${net.slice(1).map((q, i) => K.links(net[i], q, {s:2, n:2, r:4})).join('')}${net.map(q => K.neurons(q, {s:2, n:2, r:4})).join('')}
      ${K.edge([[300, 144], [316, 144]], {s:2})}
      ${K.txt(344, 112, '$e$ · 64', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.box({x:316, y:120, w:56, h:48, s:2, n:2, badge:false})}
      ${K.bars({x:320, y:126, w:48, h:36, data:R.e.slice(0, 24), lo:0, hi:Math.max(...R.e), s:2, n:2, gap:.25})}
      ${K.edge([[372, 144], [386, 144]], {s:3})}
      ${tbox({x:386, y:116, w:76, h:56, t:'Decoder', sub:'denso · $D$', s:3, n:3})}
      ${K.edge([[462, 144], [478, 144]], {s:3, lbl:'$d_t$', lp:[470, 137]})}
      ${K.box({x:478, y:116, w:80, h:56, t:'Temporal', sub:'$d_t$ ‖ $x̃_{L+t}$', s:3, n:3, badge:false})}
      ${K.edge([[180, 204], [518, 204], [518, 172]], {s:3, n:1, hot:[1, 3], lbl:'$x̃_{L+1:L+H}$ por hora', lp:[350, 197]})}
      ${K.edge([[92, 48], [298, 48]], {s:4, n:0, hot:[4]})}
      ${tbox({x:298, y:24, w:132, h:48, t:'Atalho linear', sub:'$A$ · 48 → 24 · MQ', s:4, n:4})}
      ${K.edge([[430, 48], [590, 48], [590, 132]], {s:4})}
      ${K.edge([[558, 144], [578, 144]], {s:4, n:3, hot:[4]})}
      ${K.op({x:590, y:144, t:'+', s:4, n:4})}
      ${K.edge([[590, 156], [590, 236]], {s:4})}
      ${K.txt(532, 262, 'previsão $ŷ$', {c:'t2', a:'end', s:4, n:4, hot:[4]})}
      ${K.box({x:540, y:236, w:132, h:58, s:4, n:4, badge:false})}
      ${K.spark({x:546, y:242, w:56, h:46, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:604, y:242, w:62, h:46, lo, hi}), {s:4, n:4})}
      ${K.line(604, 240, 604, 290, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, L = R.L, x0 = T - L;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora', xticks:hTicks(T, L, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.62, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.win, x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'region', from:x0, to:T - .5, s:2, n:2, c:'only', hot:[2], text:'passado achatado → $e$'},
          {type:'line', data:R.fcLin, x0:T, s:4, n:0, dash:true, w:1.5, label:'só atalho $Ay$'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'TiDE'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.38, ylabel:'temperatura (°C)', layers:[
          {type:'line', data:R.temp.slice(x0, T), x0, s:1, c:'obs', w:1.5},
          {type:'region', from:T - .5, to:R.N - 1, s:1, n:1},
          {type:'line', data:R.temp.slice(T), x0:T, s:1, n:1, w:2.2, hot:[1, 3]},
          {type:'pt', x:T + R.hp, y:R.temp[T + R.hp], s:3, n:3, text:`previsão do tempo · maior efeito +${R.hp + 1} h`, a:'end'}
        ]}
      ],
      readouts:[
        {label:'MAE TiDE', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE só $Ay$', v:R.maeL, dec:2, s:4, n:0},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   TSMixer — mistura no tempo e entre canais
   =================================================================== */
/* quatro regiões com um fator comum lento (clima) e ruído próprio: misturar canais ajuda a ler o fator */
function regioes(N, seed){
  const r = M.rng(seed), C = 4, sc = [1, .62, 1.35, .8], sh = [0, 1, -1, 2], Y = M.range(C).map(() => []), e = Array(C).fill(0); let f = 0;
  for (let t = 0; t < N; t++){
    const h = t % 24; f = .985 * f + .55 * M.randn(r);
    for (let c = 0; c < C; c++){
      const hh = h - sh[c]; e[c] = .5 * e[c] + 3.2 * M.randn(r);
      Y[c].push(sc[c] * (100 + 16 * Math.exp(-(((hh - 9) / 2.5) ** 2)) + 20 * Math.exp(-(((hh - 19) / 2.2) ** 2)) - 9 * Math.exp(-(((hh - 3) / 3) ** 2)) + 5 * f + e[c]));
    }
  }
  return Y;
}
LAB.add({
  id:'tsmixer', ord:50, tipo:'dl', fam:'mlp', apps:['operacoes','energia','demanda'], topics:['tsmixer'],
  name:'TSMixer — mistura no tempo e entre canais',
  title:'A matriz tempo × canal passa por um MLP ao longo do tempo e por uma mistura entre canais, ambos com resíduo, e por uma projeção L → H',
  oque:'Arquitetura all-MLP do Google (Chen et al., 2023): sobre $X\\in\\mathbb R^{L\\times C}$, alterna *time-mixing* (a mesma transformação em cada coluna, isto é, em cada série) e *feature-mixing* (a mesma transformação em cada linha, isto é, em cada instante), com conexões residuais.',
  quando:'Várias séries com dependência real entre si (sensores de uma planta, regiões de uma rede), em que um modelo por canal desperdiça informação comum.',
  limite:'Fixa o conjunto de séries no treino; se as séries forem pouco relacionadas, a mistura entre canais só acrescenta ruído. Compare sempre com a versão independente por canal.',
  exec:'hibrida',
  execNote:'RevIN, resíduos e projeção são executados de verdade. O MLP de <b>tempo</b> ($48\\to48$, ReLU, compartilhado entre canais) tem pesos fixos sorteados; a mistura entre canais $B$ ($4\\times4$) e a projeção temporal $P$ ($48\\to24$, compartilhada) são treinadas por <b>mínimos quadrados alternados</b>. A régua "sem mistura" é o mesmo modelo com $B=0$. Quatro séries horárias sintéticas com um fator comum lento e ruído próprio.',
  summary:'O time-mixing lê o padrão de cada série com os mesmos pesos; a mistura entre canais usa as outras regiões para separar o fator comum do ruído local; a projeção leva as 48 horas às 24 seguintes, para os quatro canais de uma vez.',
  run(){
    const N = 720, H = 24, L = 48, C = 4, T = N - H, Y = regioes(N, 13);
    const r = M.rng(31), U0 = () => r() * 2 - 1, Wt = M.range(L).map(() => ({w:M.range(L).map(() => U0() * 1.7 / Math.sqrt(L)), b:U0() * .2}));
    const tmix = col => col.map((v, i) => v + .5 * Math.max(0, M.dot(Wt[i].w, col) + Wt[i].b));
    const win = t0 => {
      const cols = M.range(C).map(c => { const w = Y[c].slice(t0 - L, t0), m = M.mean(w), s = M.sd(w); return {m, s, n:w.map(v => (v - m) / s)}; });
      return {cols, U:cols.map(q => tmix(q.n))};
    };
    const O = []; for (let t = L; t + H <= T; t += 2) O.push(t);
    const Wn = O.map(win), Yn = O.map((t, i) => M.range(C).map(c => Y[c].slice(t, t + H).map(v => (v - Wn[i].cols[c].m) / Wn[i].cols[c].s)));
    const mixV = (w, B, c) => { const v = [1]; for (let l = 0; l < L; l++){ let q = w.U[c][l]; for (let j = 0; j < C; j++) q += w.U[j][l] * B[j][c]; v.push(q); } return v; };
    const fitP = B => { const X = [], Yt = []; Wn.forEach((w, i) => { for (let c = 0; c < C; c++){ X.push(mixV(w, B, c)); Yt.push(Yn[i][c]); } }); return olsM(X, Yt, 3); };
    const Zof = (P, w) => M.range(C).map(c => mul([0, ...w.U[c]], P));
    const fitB = P => {
      const p0 = P[0], Zs = Wn.map(w => Zof(P, w)), X = [];
      Zs.forEach(Z => { for (let h = 0; h < H; h += 2) X.push([1, ...M.range(C).map(j => Z[j][h])]); });
      return M.range(C).map(c => {
        const Yt = []; Zs.forEach((Z, i) => { for (let h = 0; h < H; h += 2) Yt.push([Yn[i][c][h] - p0[h] - Z[c][h]]); });
        return olsM(X, Yt, 5).slice(1).map(q => q[0]);
      });
    };
    let B = M.range(C).map(() => Array(C).fill(0)), P = fitP(B); const P0 = P;
    for (let it = 0; it < 2; it++){ const Bc = fitB(P); B = M.range(C).map(j => M.range(C).map(c => Bc[c][j])); P = fitP(B); }
    const pred = (P, B, w) => M.range(C).map(c => mul(mixV(w, B, c), P).map(v => v * w.cols[c].s + w.cols[c].m));
    const w = win(T), fc = pred(P, B, w), fc0 = pred(P0, M.range(C).map(() => Array(C).fill(0)), w);
    const test = M.range(C).map(c => Y[c].slice(T)), sn = M.range(C).map(c => Y[c].slice(T - 24, T));
    const avg = F => M.mean(M.range(C).map(c => M.mae(F[c], test[c])));
    const mae = avg(fc), mae0 = avg(fc0), maeN = avg(sn);
    const g = v => v.map(q => q);
    return {N, H, L, C, T, Y, B, w, fc, fc0, test, sn, mae, mae0, maeN, nw:O.length,
      Xn:w.cols.map(q => q.n), Un:w.U, V0:M.range(L).map(l => w.U[0][l] + M.sum(M.range(C).map(j => w.U[j][l] * B[j][0]))), Fn:fc.map((f, c) => f.map(v => (v - w.cols[c].m) / w.cols[c].s)), m0:w.cols[0].m, s0:w.cols[0].s, g};
  },
  steps:[
    {t:'Matriz tempo × canal', d:'$X\\in\\mathbb R^{48\\times4}$', cap:'Quatro regiões de uma mesma rede, 48 horas de cada: a entrada é uma matriz em que cada coluna é uma série e cada linha um instante. As regiões compartilham um fator lento (o clima) e têm ruído próprio.',
     live:R => `X\\in\\mathbb R^{${R.L}\\times${R.C}},\\quad y_{A,T}=${tn(R.Y[0][R.T - 1], 1)},\\; y_{C,T}=${tn(R.Y[2][R.T - 1], 1)}\\;\\text{MW}`},
    {t:'RevIN', d:'normaliza cada canal', cap:'A normalização reversível (RevIN) tira de cada canal a média e o desvio da própria janela; as escalas diferentes somem e voltam só na saída.',
     live:R => `\\tilde x_A=\\tfrac{x_A-${tn(R.w.cols[0].m, 1)}}{${tn(R.w.cols[0].s, 2)}},\\quad \\tilde x_C=\\tfrac{x_C-${tn(R.w.cols[2].m, 1)}}{${tn(R.w.cols[2].s, 2)}}`},
    {t:'Mistura no tempo', d:'MLP $L\\to L$ por canal', cap:'O time-mixing aplica o mesmo MLP ao longo do eixo do tempo de cada coluna, com resíduo: os pesos são compartilhados entre os canais, como num modelo independente por canal.',
     live:R => `U=\\tilde X+\\tfrac12\\mathrm{ReLU}(W_t\\tilde X+b_t),\\;\\; W_t\\in\\mathbb R^{${R.L}\\times${R.L}}\\;(\\text{fixo})`},
    {t:'Mistura entre canais', d:'$B$ ($C\\times C$) por instante', cap:'O feature-mixing combina, a cada instante, os quatro canais. A matriz $B$ treinada mostra quanto cada região empresta das outras: é a média entre regiões que limpa o ruído local e revela o fator comum.',
     live:R => `V=U(I+B),\\quad B_{B\\to A}=${tn(R.B[1][0], 2)},\\; B_{C\\to A}=${tn(R.B[2][0], 2)},\\; B_{D\\to A}=${tn(R.B[3][0], 2)}`},
    {t:'Projeção temporal', d:'$P$: 48 → 24, desfaz RevIN', cap:'Uma camada linear compartilhada leva as 48 linhas às 24 horas seguintes em cada canal, e a RevIN é desfeita. A mesma matriz $P$ serve aos quatro canais.',
     live:R => `\\text{MAE médio}:\\;\\text{TSMixer }${tn(R.mae, 2)}\\;\\cdot\\;\\text{sem mistura }${tn(R.mae0, 2)}\\;\\cdot\\;\\text{sazonal }${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{TSMixer}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{B=0}=${tn(R.mae0, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\;\\;(\\text{média dos 4 canais})`,
  formula:[
    [[0, 'X\\in\\mathbb R^{L\\times C}'], '\\;\\to\\;', [1, '\\tilde X=\\tfrac{X-\\mu_X}{\\sigma_X}'], '\\;\\to\\;', [2, 'U=\\tilde X+\\sigma\\big(W_t\\tilde X\\big)']],
    [[3, 'V=U+U\\,B,\\;\\; B\\in\\mathbb R^{C\\times C}'], '\\;\\to\\;', [4, '\\hat Y=\\sigma_X\\odot\\big(P\\,V\\big)+\\mu_X,\\;\\; P\\in\\mathbb R^{H\\times L}']]
  ],
  diagram(K, R){
    const nz = A => { const f = A.flat(), lo = Math.min(...f), hi = Math.max(...f); return A.map(r => r.map(v => (v - lo) / (hi - lo || 1))); };
    const gX = nz(R.Xn), gU = nz(R.Un), gF = nz(R.Fn), Bm = Math.max(...R.B.flat().map(Math.abs)), ch = ['A', 'B', 'C', 'D'];
    const tail = R.Y[0].slice(R.T - 24, R.T), lo = Math.min(...tail, ...R.fc[0]) - 3, hi = Math.max(...tail, ...R.fc[0]) + 3;
    return `
      ${K.txt(65, 100, '$X$ · 48 h × 4 canais', {c:'t1', s:0})}
      ${K.box({x:8, y:108, w:110, h:72, s:0, n:0})}
      ${ch.map((c, i) => K.txt(20, 124 + i * 13 + 4, c, {c:'tm', s:0})).join('')}
      ${hm({x:28, y:118, vals:gX, cw:1.75, ch:13, gx:0, gy:1.5, max:1, s:0, n:0})}
      ${K.edge([[118, 144], [130, 144]], {s:1})}
      ${tbox({x:130, y:120, w:52, h:48, t:'RevIN', sub:'μ, σ', s:1, n:1})}
      ${K.plate({x:194, y:44, w:270, h:226, label:'bloco mixer', s:2, n:2, c:'tint'})}
      ${K.edge([[182, 144], [204, 144]], {s:2})}
      ${K.circle(194, 144, 2.6, {s:2, n:2, c:'solid'})}
      ${K.edge([[194, 144], [194, 90], [314, 90], [314, 132]], {s:2, n:2, lbl:'resíduo', lp:[254, 84]})}
      ${K.box({x:204, y:104, w:96, h:80, s:2, n:2})}
      ${hm({x:212, y:112, vals:gU, cw:1.7, ch:9, gx:0, gy:1.2, max:1, s:2, n:2})}
      ${K.rect(210, 120, 86, 10, {s:2, n:2, rx:2})}
      ${K.edge([[214, 125], [292, 125]], {s:2, n:2, noarrow:false, flow:true})}
      ${K.txt(252, 162, 'MLP no tempo', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.txt(252, 176, '$L$→$L$ · fixo', {c:'tm', s:2})}
      ${K.edge([[300, 144], [302, 144]], {s:2, noarrow:true, flow:false})}
      ${K.op({x:314, y:144, t:'+', s:2, n:2})}
      ${K.edge([[326, 144], [344, 144]], {s:3})}
      ${K.circle(334, 144, 2.6, {s:3, n:3, c:'solid'})}
      ${K.edge([[334, 144], [334, 248], [440, 248], [440, 156]], {s:3, n:3, lbl:'resíduo', lp:[388, 262]})}
      ${K.box({x:344, y:104, w:84, h:80, s:3, n:3})}
      ${hm({x:352, y:112, vals:gU, cw:1.4, ch:9, gx:0, gy:1.2, max:1, s:3, n:3})}
      ${K.rect(381, 109, 7, 42, {s:3, n:3, rx:2})}
      ${K.edge([[384.5, 112], [384.5, 150]], {s:3, n:3})}
      ${K.txt(386, 162, 'mistura', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.txt(386, 176, 'entre canais', {c:'tm', s:3})}
      ${K.txt(386, 200, '$B$ · 4 × 4 · MQ', {c:'tmb', s:3, n:3, hot:[3]})}
      ${hm({x:362, y:206, cw:12, ch:9, gap:1.4, vals:R.B, max:Bm, signed:true, s:3, n:3})}
      ${K.edge([[428, 144], [428, 144]], {s:3, noarrow:true, flow:false})}
      ${K.op({x:440, y:144, t:'+', s:3, n:3})}
      ${K.edge([[452, 144], [480, 144]], {s:4})}
      ${tbox({x:480, y:116, w:76, h:56, t:'Projeção', sub:'$P$: 48 → 24', s:4, n:4})}
      ${K.edge([[556, 144], [572, 144]], {s:4})}
      ${K.txt(622, 100, '$Ŷ$ · 24 h × 4', {c:'t1', s:4})}
      ${K.box({x:572, y:108, w:100, h:72, s:4, n:4, badge:false})}
      ${hm({x:580, y:118, vals:gF, cw:3.5, ch:13, gx:0, gy:1.5, max:1, s:4, n:4})}
      ${K.edge([[622, 180], [622, 200]], {s:4, lbl:'canal A', lp:[630, 194], la:'start'})}
      ${K.box({x:572, y:200, w:100, h:70, s:4, n:4, badge:false})}
      ${K.spark({x:578, y:208, w:44, h:54, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc[0], {x:622, y:208, w:44, h:54, lo, hi}), {s:4, n:4})}
      ${K.line(622, 204, 622, 266, {s:4, c:'dsh'})}
      ${K.txt(96, 236, 'pesos do tempo: os mesmos', {c:'tm', s:2})}${K.txt(96, 250, 'para os 4 canais', {c:'tm', s:2})}`;
  },
  chart(R){
    const T = R.T, L = R.L, x0 = T - L, cs = ['#14202b', '#5f6b77', '#8a96a3', '#b9c3cc'];
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora', xticks:hTicks(T, L, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.6, ylabel:'canal A (MW)', layers:[
          {type:'line', data:R.Y[0].slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.sn[0], x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'line', data:R.fc0[0], x0:T, s:4, n:0, dash:true, w:1.5, label:'sem mistura ($B$=0)'},
          {type:'dots', data:R.test[0], x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc[0], x0:T, s:4, n:4, w:2.4, hot:[4], label:'TSMixer'},
          {type:'scan', data:R.fc[0], x0:T, s:4, n:4}
        ]},
        {h:.4, ylabel:'4 canais após RevIN', layers:[
          ...R.Xn.map((d, c) => ({type:'line', data:d, x0, s:1, n:1, w:c ? 1 : 1.6, c:c ? 'thin' : '', col:c ? cs[c] : undefined})),
          ...R.Un.map((d, c) => ({type:'line', data:d, x0, s:2, n:2, w:1.1, c:'only', hot:[2]})),
          {type:'line', data:R.V0, x0, s:3, n:3, w:1.8, c:'only', hot:[3]},
          ...R.Fn.map((d, c) => ({type:'line', data:d, x0:T, s:4, n:4, w:c ? 1.1 : 1.8, c:c ? 'thin' : ''}))
        ]}
      ],
      readouts:[
        {label:'$B_{C\\to A}$', v:R.B[2][0], dec:2, s:3, n:3},
        {label:'MAE TSMixer', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE $B$=0', v:R.mae0, dec:2, s:4, n:0},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   PatchTST — patches, atenção entre patches, independência de canais
   =================================================================== */
LAB.add({
  id:'patchtst', ord:30, tipo:'dl', fam:'trf', apps:['energia','operacoes','escala'], topics:['patchtst'],
  name:'PatchTST — patches e independência de canais',
  title:'21 patches de 16 h com passo 8, atenção entre patches e cabeça linear achatada, com os mesmos pesos em cada canal',
  oque:'Transformer de Nie et al. (2023): cada canal, normalizado por RevIN, é fatiado em patches que viram tokens; o encoder de atenção relaciona os patches e uma cabeça linear sobre a saída achatada prevê o horizonte. Todos os canais usam os mesmos pesos, sem mistura.',
  quando:'Lookbacks longos e várias séries de escalas diferentes; quando se quer atenção barata ($O((L/S)^2)$ em vez de $O(L^2)$) e transferência entre séries.',
  limite:'Ignora dependências entre canais (o iTransformer ataca esse ponto); sensível a $P$, $S$ e $L$, que pedem validação temporal.',
  exec:'hibrida',
  execNote:'RevIN, padding, patches ($P=16$, $S=8$) e a atenção são calculados de verdade: o embedding $W_p$ (16 → 8) é a <b>PCA</b> dos patches de treino, e a atenção usa $W_Q=W_K=W_V=I$, isto é, o produto escalar dos patches normalizados com temperatura fixa $\\beta=4$ (sem pesos aprendidos; a posição entra pela cabeça achatada). A cabeça linear (168 → 24) é treinada por <b>mínimos quadrados</b> nas janelas dos <b>três canais juntos</b>. Séries horárias sintéticas de carga em três escalas.',
  summary:'Cada canal entra sozinho e normalizado; os patches dão semântica local aos tokens; a atenção junta os trechos que se parecem, como a mesma hora em dias anteriores; a cabeça achatada, comum aos canais, emite as 24 horas.',
  run(){
    const N = 1080, H = 24, L = 168, P = 16, S = 8, d = 8, beta = 4, T = N - H, NP = Math.floor((L - P) / S) + 2;
    const Y = [carga(N, 11), carga(N, 12).map(v => .45 * v + 8), carga(N, 13).map(v => 2.3 * v - 40)];
    const rev = w => { const m = M.mean(w), s = M.sd(w) || 1; return {m, s, n:w.map(v => (v - m) / s)}; };
    const patches = xn => { const xp = [...xn, ...Array(S).fill(xn[L - 1])]; return M.range(NP).map(j => xp.slice(j * S, j * S + P)); };
    const O = []; for (let t = L; t + H <= T; t += 3) O.push(t);
    const Cv = M.range(P).map(() => Array(P).fill(0)); let np = 0;
    O.filter((_, i) => i % 4 === 0).forEach(t => Y.forEach(y => patches(rev(y.slice(t - L, t)).n).forEach(p => { np++; for (let a = 0; a < P; a++) for (let b = 0; b < P; b++) Cv[a][b] += p[a] * p[b]; })));
    Cv.forEach(r => r.forEach((v, j) => { r[j] = v / np; }));
    const Wp = [], ev = []; const Cd = Cv.map(r => r.slice());
    for (let k = 0; k < d; k++){
      let v = M.range(P).map(i => Math.cos(i * (k + 1) * .7) + .1);
      for (let it = 0; it < 80; it++){ const u = Cd.map(r => M.dot(r, v)), nn = Math.hypot(...u) || 1; v = u.map(q => q / nn); }
      const lam = M.dot(v, Cd.map(r => M.dot(r, v))); ev.push(lam); Wp.push(v);
      for (let a = 0; a < P; a++) for (let b = 0; b < P; b++) Cd[a][b] -= lam * v[a] * v[b];
    }
    const enc = xn => {
      const ps = patches(xn), z = ps.map(p => Wp.map(w => M.dot(w, p))), zh = z.map(q => { const nn = Math.hypot(...q) || 1; return q.map(v => v / nn); });
      const A = [], f = [1];
      for (let i = 0; i < NP; i++){
        const e = new Array(NP); let mx = -Infinity;
        for (let j = 0; j < NP; j++){ let q = 0; for (let c = 0; c < d; c++) q += zh[i][c] * zh[j][c]; e[j] = beta * q; if (e[j] > mx) mx = e[j]; }
        let sm = 0; for (let j = 0; j < NP; j++){ e[j] = Math.exp(e[j] - mx); sm += e[j]; }
        for (let j = 0; j < NP; j++) e[j] /= sm;
        A.push(e);
        for (let c = 0; c < d; c++){ let v = z[i][c]; for (let j = 0; j < NP; j++) v += e[j] * z[j][c]; f.push(v); }
      }
      return {ps, z, A, f};
    };
    const X = [], Yt = [];
    O.forEach(t => Y.forEach(y => { const r = rev(y.slice(t - L, t)); X.push(enc(r.n).f); Yt.push(y.slice(t, t + H).map(v => (v - r.m) / r.s)); }));
    const B = olsM(X, Yt, 10);
    const out = Y.map(y => { const r = rev(y.slice(T - L, T)), e = enc(r.n), fc = mul(e.f, B).map(v => v * r.s + r.m), test = y.slice(T), sn = y.slice(T - 24, T); return {r, e, fc, test, sn, mae:M.mae(fc, test), maeN:M.mae(sn, test)}; });
    const c0 = out[0], last = c0.e.A[NP - 1];
    let jb = 0; last.forEach((v, j) => { if (j < NP - 2 && v > last[jb]) jb = j; });
    return {N, H, L, P, S, d, NP, T, Y, out, c0, last, jb, lagB:(NP - 1 - jb) * S, ev, varx:M.sum(ev) / M.sum(Cv.map((r, i) => r[i])), nrows:X.length, win:Y[0].slice(T - L, T)};
  },
  steps:[
    {t:'Canais independentes', d:'mesmos pesos, sem mistura', cap:'Três séries de escalas muito diferentes passam pelo mesmo modelo, uma de cada vez. Compartilhar os pesos multiplica os exemplos de treino e evita que uma série contamine a outra.',
     live:R => `\\hat y^{(i)}=f_\\theta\\big(x^{(i)}\\big),\\; i=1,2,3:\\quad \\bar x^{(1)}=${tn(R.out[0].r.m, 1)},\\;\\bar x^{(2)}=${tn(R.out[1].r.m, 1)},\\;\\bar x^{(3)}=${tn(R.out[2].r.m, 1)}`},
    {t:'RevIN e patches', d:'$P=16$, $S=8$ → 21', cap:'Cada janela de 168 h é normalizada pela própria média e desvio (RevIN), recebe o último valor repetido 8 vezes e é fatiada em patches de 16 horas que se sobrepõem pela metade: 21 tokens em vez de 168.',
     live:R => `N=\\left\\lfloor\\tfrac{${R.L}-${R.P}}{${R.S}}\\right\\rfloor+2=${R.NP},\\quad \\tilde x=\\tfrac{x-${tn(R.c0.r.m, 1)}}{${tn(R.c0.r.s, 2)}}`},
    {t:'Embedding', d:'$z_j=W_p\\,p_j$', cap:'Cada patch de 16 valores é projetado em 8 dimensões. Aqui $W_p$ são as 8 componentes principais dos patches de treino, a projeção linear que menos perde informação.',
     live:R => `W_p\\in\\mathbb R^{${R.d}\\times${R.P}}\\;(\\text{PCA}),\\quad \\text{variância retida}=${tn(100 * R.varx, 1)}\\%`},
    {t:'Atenção entre patches', d:'$\\mathrm{softmax}(\\beta\\,\\hat z\\hat z^\\top)$', cap:'A atenção compara todos os patches com todos pelo produto escalar dos embeddings normalizados. As diagonais paralelas aparecem a cada 3 patches (24 h): cada trecho olha para a mesma hora dos dias anteriores.',
     live:R => `a_{21,j}:\\;\\text{maior peso fora da vizinhança no patch }${R.jb + 1}\\;(${R.lagB}\\text{ h antes}) = ${tn(R.last[R.jb], 3)}`},
    {t:'Cabeça achatada', d:'$21\\times8\\to24$', cap:'As 21 saídas do encoder são achatadas num vetor de 168 posições e uma camada linear, treinada nas janelas dos três canais, emite as 24 horas; a RevIN é desfeita no fim.',
     live:R => `\\text{MAE}^{(1)}=${tn(R.c0.mae, 2)}\\;\\text{vs sazonal}\\;${tn(R.c0.maeN, 2)}\\quad \\text{MAE}^{(3)}=${tn(R.out[2].mae, 2)}\\;\\text{vs}\\;${tn(R.out[2].maeN, 2)}`}
  ],
  live:R => `\\text{MAE}^{(1)}_{\\text{PatchTST}}=${tn(R.c0.mae, 2)}\\quad\\text{MAE}^{(1)}_{\\text{sazonal}}=${tn(R.c0.maeN, 2)}\\quad ${R.nrows}\\text{ janelas de 3 canais}`,
  formula:[
    [[0, '\\hat y^{(i)}=f_\\theta\\big(x^{(i)}\\big)'], '\\quad', [1, '\\tilde x=\\tfrac{x-\\mu}{\\sigma},\\;\\; N=\\big\\lfloor\\tfrac{L-P}{S}\\big\\rfloor+2'], '\\quad', [2, 'z_j=W_p\\,p_j\\in\\mathbb R^{8}']],
    [[3, 'A=\\mathrm{softmax}\\big(\\beta\\,\\hat z\\hat z^{\\top}\\big),\\;\\; h=z+Az'], '\\quad', [4, '\\hat y=\\sigma\\big(W_h\\,\\mathrm{vec}(h)+b\\big)+\\mu']]
  ],
  diagram(K, R){
    const NP = R.NP, c0 = R.c0, sx = 148 / (R.L + R.S), xn = c0.r.n;
    const Amax = Math.max(...c0.e.A.flat()), Z = c0.e.z, zT = M.range(R.d).map(k => Z.map(z => z[k]));
    const tail = R.win.slice(-24), lo = Math.min(...tail, ...c0.fc, ...c0.test) - 3, hi = Math.max(...tail, ...c0.fc, ...c0.test) + 3;
    const ch = [0, 1, 2].map(i => {
      const y0 = 34 + i * 54, w = R.Y[i].slice(R.T - R.L, R.T);
      return `${K.box({x:8, y:y0, w:84, h:44, s:0, n:0, badge:i === 0 ? undefined : false})}${K.spark({x:14, y:y0 + 5, w:72, h:24, data:w, s:0, n:0, fill:i === 0})}${K.txt(50, y0 + 40, `canal ${i + 1} · μ = ${nf(R.out[i].r.m, 0)}`, {c:'tm', s:0})}`;
    }).join('');
    const stripes = M.range(NP).filter(j => j % 4 === 0).map(j => K.rect(f1(182 + j * R.S * sx), 34, f1(R.P * sx), 52, {s:1, n:1, rx:1})).join('');
    return `
      ${K.txt(50, 26, '3 canais · 168 h', {c:'t1', s:0})}
      ${ch}
      ${K.txt(8, 210, 'mesmo $θ$ nos três canais', {c:'tm', a:'start', s:0, n:0, hot:[0]})}
      ${K.edge([[92, 56], [108, 56]], {s:1})}
      ${K.edge([[92, 110], [100, 110], [100, 66], [108, 66]], {s:1, dash:true, flow:false})}
      ${K.edge([[92, 164], [100, 164], [100, 110]], {s:1, dash:true, flow:false, noarrow:true})}
      ${tbox({x:108, y:36, w:56, h:48, t:'RevIN', sub:'μ, σ', s:1, n:1})}
      ${K.edge([[164, 60], [176, 60]], {s:1})}
      ${K.txt(256, 22, `${NP} patches · $P$ = 16 · $S$ = 8`, {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.box({x:176, y:28, w:160, h:64, s:1, n:1, badge:false})}
      ${stripes}
      ${K.spark({x:182, y:38, w:148 * R.L / (R.L + R.S), h:44, data:xn, s:1, n:1})}
      ${K.edge([[256, 92], [256, 108]], {s:2})}
      ${K.box({x:176, y:108, w:160, h:54, s:2, n:2})}
      ${hm({x:184, y:116, vals:zT, cw:144 / NP, ch:4.6, gx:.8, gy:.6, signed:true, s:2, n:2})}
      ${K.txt(256, 178, '$z_j$ = $W_p$ $p_j$ · PCA 16 → 8', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[336, 135], [352, 135]], {s:3})}
      ${K.txt(408, 22, 'atenção entre patches', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:352, y:30, w:112, h:112, s:3, n:3})}
      ${hm({x:356.5, y:34.5, vals:c0.e.A, cw:103 / NP, ch:103 / NP, gx:.5, gy:.5, max:Amax * .6, s:3, n:3})}
      ${K.txt(408, 158, `linha do último patch`, {c:'tm', s:3})}
      ${K.box({x:352, y:164, w:112, h:46, s:3, n:3, badge:false, c:'soft'})}
      ${K.bars({x:357, y:170, w:103, h:34, data:R.last, lo:0, hi:Math.max(...R.last), s:3, n:3, gap:.2})}
      ${K.txt(408, 226, '$h$ = $z$ + $Az$ (resíduo)', {c:'tm', s:3})}
      ${K.edge([[464, 86], [480, 86]], {s:4})}
      ${tbox({x:480, y:58, w:84, h:56, t:'Achatar', sub:'168 → 24 · MQ', s:4, n:4})}
      ${K.edge([[564, 86], [580, 86]], {s:4})}
      ${K.txt(626, 22, '$ŷ$ canal 1 · 24 h', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:580, y:30, w:92, h:112, s:4, n:4, badge:false})}
      ${K.spark({x:586, y:40, w:40, h:92, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(c0.fc, {x:626, y:40, w:40, h:92, lo, hi}), {s:4, n:4})}
      ${K.line(626, 36, 626, 136, {s:4, c:'dsh'})}
      ${K.txt(626, 158, 'desfaz RevIN', {c:'tm', s:4})}
      ${K.txt(626, 172, '$σ·ŷ$ + $μ$', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.txt(522, 252, `custo da atenção: ${NP}² = ${NP * NP} pares`, {c:'tm', s:3})}
      ${K.txt(522, 266, `em vez de 168² = ${168 * 168}`, {c:'tm', s:3})}`;
  },
  chart(R){
    const T = R.T, V = 72, x0 = T - V, c0 = R.c0, s0 = T - R.L;
    const regs = M.range(R.NP).filter(j => j % 4 === 0 && s0 + j * R.S >= x0).map(j => ({type:'region', from:s0 + j * R.S - .5, to:Math.min(T - .5, s0 + j * R.S + R.P - .5), s:1, n:1, c:'only', hot:[1]}));
    const att = R.last.map((v, j) => [s0 + j * R.S + R.P / 2 - .5, v]).filter(q => q[0] >= x0 && q[0] < T);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora', xticks:hTicks(T, V, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.62, ylabel:'canal 1 (MW)', layers:[
          ...regs,
          {type:'line', data:R.win.slice(-V), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:c0.sn, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:c0.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:c0.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'PatchTST'},
          {type:'scan', data:c0.fc, x0:T, s:4, n:4}
        ]},
        {h:.38, ylabel:'atenção do último patch', layers:[
          {type:'stems', pts:att, s:3, n:3, hot:[3]},
          {type:'pt', x:att[att.length - 1][0], y:att[att.length - 1][1], s:3, n:3, text:'o próprio patch', a:'end'}
        ]}
      ],
      readouts:[
        {label:'patches', v:R.NP, dec:0, s:1, n:1},
        {label:'MAE PatchTST', v:c0.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:c0.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   DLinear — decomposição + duas camadas lineares
   =================================================================== */
LAB.add({
  id:'dlinear', ord:40, tipo:'dl', fam:'mlp', apps:['energia','operacoes','escala'], topics:['dlinear'],
  name:'DLinear — decomposição e duas camadas lineares',
  title:'Média móvel separa tendência e resto; uma camada linear L → H para cada parte, somadas na saída',
  oque:'Baseline linear de Zeng et al. (2023): a janela é decomposta por média móvel em tendência $X_t$ e resto sazonal $X_s$, e cada parte passa por uma única camada linear $W\\in\\mathbb R^{H\\times L}$.',
  quando:'Como régua obrigatória de qualquer modelo profundo de longo prazo; séries com sazonalidade forte e estável e lookbacks longos.',
  limite:'Não captura interações não lineares nem efeitos de covariáveis; mudanças de regime fora da janela passam despercebidas.',
  exec:'real',
  execNote:'É exatamente o modelo: média móvel de kernel 25 com bordas repetidas e duas camadas lineares (com viés) treinadas por <b>mínimos quadrados</b> com ridge sobre todas as janelas do histórico. Lookback de uma semana (168 h), λ = 10 fixo. Série horária sintética de carga com ciclo diário e semanal; o último dia (uma quarta-feira) é o teste.',
  summary:'A média móvel separa o lento do periódico; cada camada linear aprende quanto cada hora da janela pesa em cada hora do horizonte, e a soma das duas é a previsão.',
  run(){
    const N = 1080, H = 24, L = 168, T = N - H, kk = 25, lam = 10, y = carga(N, 5);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const feat = t0 => { const w = x.slice(t0 - L, t0), tr = ma(w, kk), se = w.map((v, i) => v - tr[i]); return {w, tr, se, f:[1, ...tr, ...se]}; };
    const X = [], Y = []; for (let t = L; t + H <= T; t += 2){ X.push(feat(t).f); Y.push(x.slice(t, t + H)); }
    const B = olsM(X, Y, lam), n = X.length, F = feat(T);
    const best = {lam};
    const Wt = Array.from({length:H}, (_, h) => Array.from({length:L}, (_, j) => B[1 + j][h]));
    const Ws = Array.from({length:H}, (_, h) => Array.from({length:L}, (_, j) => B[1 + L + j][h]));
    const ft = Wt.map((r, h) => (M.dot(r, F.tr) + B[0][h]) * sd + mu), fs = Ws.map(r => M.dot(r, F.se) * sd);
    const fc = ft.map((v, h) => v + fs[h]), test = y.slice(T), snaive = y.slice(T - 24, T);
    const mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    const trM = F.tr.map(v => v * sd + mu), seM = F.se.map(v => v * sd), win = F.w.map(v => v * sd + mu);
    const hs = 19, w24 = Ws[hs][L - 24 + hs], w1 = Ws[hs][L - 1];
    const conc = (() => { let a = 0, b = 0; Ws.forEach((r, h) => r.forEach((v, j) => { b += Math.abs(v); if ((L - j + h) % 24 === 0) a += Math.abs(v); })); return a / b; })();
    return {N, H, L, T, y, kk, lam:best.lam, n, Wt, Ws, ft, fs, fc, test, snaive, mae, maeN, trM, seM, win, hs, w24, w1, conc, npar:2 * L * H + H};
  },
  steps:[
    {t:'Janela', d:'$L=168$ h → $H=24$ h', cap:'A entrada é a janela das últimas 168 horas de carga (uma semana inteira, para que o ciclo semanal caiba nela); a saída são as 24 horas seguintes de uma vez (estratégia direta). Nenhuma recorrência, nenhuma atenção.',
     live:R => `X=(y_{T-167},\\dots,y_T),\\;\\; y_T=${tn(R.win[R.L - 1], 1)}\\;\\text{MW}\\quad\\Rightarrow\\quad \\hat Y\\in\\mathbb R^{${R.H}}`},
    {t:'Média móvel', d:'tendência $X_t$', cap:'Uma média móvel de 25 horas, com as bordas preenchidas pela repetição do primeiro e do último valor, extrai a componente lenta da janela: a tendência.',
     live:R => `X_{t,T}=\\tfrac{1}{25}\\textstyle\\sum_{j=-12}^{12} X_{T+j}=${tn(R.trM[R.L - 1], 1)}\\;\\text{MW}`},
    {t:'Resto sazonal', d:'$X_s=X-X_t$', cap:'O que sobra depois de tirar a tendência é o ciclo diário: o resto sazonal oscila em torno de zero e carrega os picos da manhã e da noite.',
     live:R => `X_{s,T}=X_T-X_{t,T}=${tn(R.win[R.L - 1], 1)}-${tn(R.trM[R.L - 1], 1)}=${tn(R.seM[R.L - 1], 1)}`},
    {t:'Camadas lineares', d:'$W_t,W_s$ por MQ', cap:'Cada componente passa por uma camada linear 168 → 24, treinada aqui por mínimos quadrados com ridge sobre todas as janelas do histórico. As bandas diagonais em $W_s$ são a defasagem de 24 h: cada hora do futuro olha para a mesma hora dos dias anteriores.',
     live:R => `${R.npar}\\text{ parâmetros},\\;${R.n}\\text{ janelas},\\;\\lambda=${tn(R.lam, 1)}\\quad W_s[+${R.hs + 1},\\,\\text{lag }24]=${tn(R.w24, 3)}`},
    {t:'Soma', d:'$\\hat Y=\\hat Y_t+\\hat Y_s$', cap:'A previsão é a soma das duas saídas lineares mais o viés. É um modelo linear da janela, mas a decomposição dá a cada parte a sua própria regra de extrapolação.',
     live:R => `\\hat y_{T+${R.hs + 1}}=${tn(R.ft[R.hs], 1)}+(${tn(R.fs[R.hs], 1)})=${tn(R.fc[R.hs], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{DLinear}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad\\text{peso nos lags }24k:\\;${tn(100 * R.conc, 0)}\\%`,
  formula:[
    [[0, 'X\\in\\mathbb R^{168}'], '\\;\\to\\;', [1, 'X_t=\\mathrm{AvgPool}_{25}\\big(\\mathrm{Pad}(X)\\big)'], '\\quad', [2, 'X_s=X-X_t']],
    [[3, '\\hat W=\\arg\\min\\textstyle\\sum\\|Y-W_tX_t-W_sX_s-b\\|^2+\\lambda\\|W\\|^2'], '\\quad', [4, '\\hat Y=W_tX_t+W_sX_s+b']]
  ],
  diagram(K, R){
    const q98 = A => M.quantile(A.flat().map(Math.abs), .98), qt = q98(R.Wt), qs = q98(R.Ws), qb = M.quantile(R.Ws[R.hs].map(Math.abs), .97), clip = v => Math.max(-qb, Math.min(qb, v));
    const tail = R.win.slice(-24), lo = Math.min(...tail, ...R.fc) - 3, hi = Math.max(...tail, ...R.fc) + 3;
    const flo = Math.min(...R.ft, ...R.trM), fhi = Math.max(...R.ft, ...R.trM), slo = Math.min(...R.fs, ...R.seM), shi = Math.max(...R.fs, ...R.seM);
    return `
      ${K.txt(50, 96, 'janela $X$ · 168 h', {c:'t1', s:0})}
      ${K.box({x:8, y:104, w:84, h:64, s:0, n:0})}
      ${K.spark({x:14, y:112, w:72, h:48, data:R.win, s:0, n:0, fill:true})}
      ${K.edge([[92, 136], [100, 136], [100, 70], [112, 70]], {s:1})}
      ${K.box({x:112, y:46, w:72, h:48, t:'AvgPool', s:1, n:1})}
      ${K.txt(148, 36, '$k$ = 25 · bordas', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[184, 70], [200, 70]], {s:1})}
      ${K.txt(238, 32, 'tendência $X_t$', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:200, y:40, w:76, h:60, s:1, n:1, badge:false})}
      ${K.spark({x:206, y:48, w:64, h:44, data:R.trM, lo:flo - 2, hi:fhi + 2, s:1, n:1})}
      ${K.edge([[92, 136], [100, 136], [100, 200], [136, 200]], {s:2})}
      ${K.edge([[148, 94], [148, 188]], {s:2, n:1})}
      ${K.op({x:148, y:200, t:'Σ', s:2, n:2})}
      ${K.txt(160, 182, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.txt(122, 192, '+', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.edge([[160, 200], [200, 200]], {s:2})}
      ${K.txt(238, 162, 'resto sazonal $X_s$', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:200, y:170, w:76, h:60, s:2, n:2, badge:false})}
      ${K.line(206, 200 - 0, 270, 200, {s:2, c:'dsh'})}
      ${K.spark({x:206, y:178, w:64, h:44, data:R.seM, lo:-Math.max(-slo, shi), hi:Math.max(-slo, shi), s:2, n:2})}
      ${K.edge([[276, 70], [292, 70]], {s:3})}
      ${K.edge([[276, 200], [292, 200]], {s:3})}
      ${K.txt(372, 28, '$W_t$ · 24 × 168', {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.box({x:292, y:34, w:160, h:72, s:3, n:3})}
      ${hm({x:300, y:46, cw:144 / R.L, ch:2, vals:R.Wt, max:qt, signed:true, s:3, n:3})}
      ${K.txt(372, 158, '$W_s$ · 24 × 168', {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.box({x:292, y:164, w:160, h:72, s:3, n:3, badge:false})}
      ${hm({x:300, y:176, cw:144 / R.L, ch:2, vals:R.Ws, max:qs, signed:true, s:3, n:3})}
      ${K.txt(300, 102, 'lag 168', {c:'tm', a:'start', s:3})}${K.txt(444, 102, 'lag 1', {c:'tm', a:'end', s:3})}
      ${K.box({x:292, y:244, w:160, h:48, s:3, n:3, badge:false, c:'soft'})}
      ${K.line(300, 268, 444, 268, {s:3, c:'dsh'})}
      ${K.bars({x:300, y:250, w:144, h:36, data:R.Ws[R.hs].map(clip), lo:-qb, hi:qb, signed:true, s:3, n:3, gap:.1})}
      ${K.txt(242, 262, `linha $h$ = +${R.hs + 1}`, {c:'tm', s:3, n:3, hot:[3]})}
      ${K.txt(242, 276, 'de $W_s$ por lag', {c:'tm', s:3})}
      ${K.edge([[452, 70], [468, 70]], {s:3})}
      ${K.box({x:468, y:40, w:72, h:60, s:3, n:3, badge:false})}
      ${K.spark({x:474, y:48, w:60, h:44, data:R.ft, lo:flo - 2, hi:fhi + 2, s:3, n:3})}
      ${K.txt(504, 32, '$Ŷ_t$', {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.edge([[452, 200], [468, 200]], {s:3})}
      ${K.box({x:468, y:170, w:72, h:60, s:3, n:3, badge:false})}
      ${K.line(474, 200, 534, 200, {s:3, c:'dsh'})}
      ${K.spark({x:474, y:178, w:60, h:44, data:R.fs, lo:-Math.max(-slo, shi), hi:Math.max(-slo, shi), s:3, n:3})}
      ${K.txt(504, 162, '$Ŷ_s$', {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.edge([[540, 70], [566, 70], [566, 123]], {s:4})}
      ${K.edge([[540, 200], [566, 200], [566, 147]], {s:4})}
      ${K.op({x:566, y:135, t:'+', s:4, n:4})}
      ${K.edge([[578, 135], [592, 135]], {s:4})}
      ${K.txt(632, 84, '$Ŷ$ · 24 h', {c:'t1', s:4})}
      ${K.box({x:592, y:92, w:80, h:86, s:4, n:4, badge:false})}
      ${K.spark({x:598, y:102, w:34, h:66, data:tail, lo, hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:632, y:102, w:34, h:66, lo, hi}), {s:4, n:4})}
      ${K.line(632, 98, 632, 172, {s:4, c:'dsh'})}
      ${K.txt(632, 198, `MAE ${nf(R.mae, 2)}`, {c:'tmb', s:4, n:4})}
      ${K.txt(632, 212, `sazonal ${nf(R.maeN, 2)}`, {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, V = 72, x0 = T - V, last = a => a.slice(-V);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora (últimas 72 h da janela de 168 h)', xticks:hTicks(T, V, R.H),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.64, ylabel:'carga (MW)', layers:[
          {type:'line', data:last(R.win), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:last(R.trM), x0, s:1, n:1, w:1.8, hot:[1], label:'tendência $X_t$'},
          {type:'line', data:R.ft, x0:T, s:3, n:1, dash:true, w:1.6, label:'$Ŷ_t$'},
          {type:'line', data:R.snaive, x0:T, s:4, n:4, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, hot:[4], label:'DLinear'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.36, ylabel:'resto sazonal (MW)', zero:true, layers:[
          {type:'hline', y:0, s:2, n:2, c:'thin'},
          {type:'line', data:last(R.seM), x0, s:2, n:2, w:1.6, hot:[2]},
          {type:'line', data:R.fs, x0:T, s:3, n:3, w:2, hot:[3]},
          {type:'pt', x:T + R.hs, y:R.fs[R.hs], s:3, n:3, text:`$h$ = +${R.hs + 1}`, a:'end'}
        ]}
      ],
      readouts:[
        {label:'ridge $\\lambda$', v:R.lam, dec:1, s:3, n:3},
        {label:'MAE DLinear', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

})();
