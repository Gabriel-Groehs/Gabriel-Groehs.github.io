/* Laboratório · Machine learning (lineares, kernels, análogos, árvores, estratégias) e Incerteza/Combinação
   ml › lin    : ridge (Ridge/Lasso nos lags), svr (SVR RBF pelo dual), knn (análogos)
   ml › tree   : cart (árvore de regressão), rf (Random Forest), gbm (gradient boosting)
   ml › strat  : multistep (recursiva × direta × MIMO)
   incerteza   : quantile (regressão quantílica, pinball), combination (média, erro inverso, stacking)
   Tudo roda de verdade em JS sobre séries sintéticas determinísticas: matriz de lags, ridge em forma
   fechada, Lasso por descida coordenada, dual da SVR, CART/floresta/boosting com o mesmo construtor
   de árvores, IRLS para quantis e pesos de combinação estimados em validação temporal. */
(function(){
'use strict';
const {K, M, tn} = LAB;
const nf = LAB.nf, f1 = LAB.f1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ext = a => { const v = a.filter(z => z != null && isFinite(z)); return [Math.min(...v), Math.max(...v)]; };
const pct = v => nf(100 * v, 0) + '%';

/* ---------- séries ---------- */
/* carga horária: mesma receita de LAB.cargaHoraria (cópia local; este arquivo carrega antes de labs-dl-seq.js) */
function carga(N, seed){
  const r = M.rng(seed), y = []; let u = 0;
  for (let t = 0; t < N; t++){
    const h = t % 24, d = Math.floor(t / 24) % 7;
    let b = 100 + 18 * Math.exp(-(((h - 9) / 2.5) ** 2)) + 22 * Math.exp(-(((h - 19) / 2.2) ** 2)) - 10 * Math.exp(-(((h - 3) / 3) ** 2));
    if (d >= 5) b *= .82;
    u = .6 * u + 2.2 * M.randn(r); y.push(b + u + .02 * t);
  }
  return y;
}
const fds = t => Math.floor(t / 24) % 7 >= 5 ? 1 : 0;

/* ---------- modelos lineares ---------- */
function stdz(X){
  const p = X[0].length, mu = M.range(p).map(j => M.mean(X.map(r => r[j]))), sd = M.range(p).map(j => M.sd(X.map(r => r[j])) || 1);
  return {mu, sd, Z:X.map(r => r.map((v, j) => (v - mu[j]) / sd[j]))};
}
/* ridge com colunas padronizadas; o intercepto (média de y) não é penalizado */
function ridgeFit(X, y, lam){
  const {mu, sd, Z} = stdz(X), yb = M.mean(y), b = M.ols(Z, y.map(v => v - yb), lam, false);
  return {b, mu, sd, yb, pred:x => yb + M.dot(b, x.map((v, j) => (v - mu[j]) / sd[j]))};
}
/* Lasso por descida coordenada: (1/2n)‖y − Zβ‖² + α‖β‖₁ */
function lassoFit(X, y, alpha){
  const {mu, sd, Z} = stdz(X), n = X.length, p = X[0].length, yb = M.mean(y), res = y.map(v => v - yb), b = Array(p).fill(0);
  const zz = M.range(p).map(j => M.mean(Z.map(r => r[j] * r[j])));
  for (let it = 0; it < 300; it++){
    let dm = 0;
    for (let j = 0; j < p; j++){
      let rho = 0; for (let i = 0; i < n; i++) rho += Z[i][j] * res[i];
      rho = rho / n + zz[j] * b[j];
      const nb = Math.sign(rho) * Math.max(0, Math.abs(rho) - alpha) / zz[j], d = nb - b[j];
      if (d){ for (let i = 0; i < n; i++) res[i] -= Z[i][j] * d; b[j] = nb; dm = Math.max(dm, Math.abs(d)); }
    }
    if (dm < 1e-8) break;
  }
  return {b, mu, sd, yb, pred:x => yb + M.dot(b, x.map((v, j) => (v - mu[j]) / sd[j]))};
}
/* Holt-Winters aditivo com parâmetros fixos; devolve SSE de 1 passo e previsão de H passos */
function holtW(y, m, a, b, g, H){
  let l = M.mean(y.slice(0, m)), tr = (M.mean(y.slice(m, 2 * m)) - l) / m, sse = 0;
  const s = y.slice(0, m).map(v => v - l);
  for (let t = m; t < y.length; t++){
    const e = y[t] - (l + tr + s[t % m]); sse += e * e;
    const lp = l; l = a * (y[t] - s[t % m]) + (1 - a) * (l + tr); tr = b * (l - lp) + (1 - b) * tr; s[t % m] = g * (y[t] - l) + (1 - g) * s[t % m];
  }
  return {sse, fc:M.range(H).map(h => l + (h + 1) * tr + s[(y.length + h) % m])};
}

/* ---------- árvore de regressão (CART) ----------
   pesos de linha (contagens do bootstrap), saída escalar ou vetorial (MIMO), λ de folha (XGBoost),
   sorteio de mtry atributos por corte (Random Forest) e índices pré-ordenados por atributo. */
function cart(X, Y, rows, o = {}){
  const N = X.length, p = X[0].length, vec = Array.isArray(Y[rows[0]]), D = vec ? Y[rows[0]].length : 1;
  const yv = vec ? (i => Y[i]) : (i => [Y[i]]);
  const w = new Float64Array(N); rows.forEach(i => { w[i]++; });
  const order = o.order || M.range(p).map(j => M.range(N).sort((a, b) => X[a][j] - X[b][j]));
  const flag = new Uint8Array(N), lam = o.lambda || 0, minLeaf = o.minLeaf || 1, dmax = o.depth ?? 3, imp = Array(p).fill(0);
  let nid = 0;
  const build = (ids, d) => {
    let n = 0; const S = Array(D).fill(0);
    ids.forEach(i => { n += w[i]; const v = yv(i); for (let k = 0; k < D; k++) S[k] += w[i] * v[k]; });
    const node = {id:nid++, n, d, v:vec ? S.map(s => s / (n + lam)) : S[0] / (n + lam)};
    if (d >= dmax || n < 2 * minLeaf) return node;
    let feats = M.range(p);
    if (o.mtry && o.mtry < p){ for (let i = p - 1; i > 0; i--){ const j = Math.floor(o.rng() * (i + 1)); [feats[i], feats[j]] = [feats[j], feats[i]]; } feats = feats.slice(0, o.mtry); }
    node.cand = feats;
    ids.forEach(i => { flag[i] = 1; });
    const base = S.reduce((a, s) => a + s * s, 0) / (n + lam);
    let best = null;
    for (const j of feats){
      const mem = order[j].filter(i => flag[i]), L = Array(D).fill(0); let nl = 0;
      for (let q = 0; q < mem.length - 1; q++){
        const i = mem[q], v = yv(i); nl += w[i]; for (let k = 0; k < D; k++) L[k] += w[i] * v[k];
        const nr = n - nl; if (nl < minLeaf || nr < minLeaf) continue;
        const a = X[i][j], b = X[mem[q + 1]][j]; if (a === b) continue;
        let g = -base; for (let k = 0; k < D; k++){ const Rk = S[k] - L[k]; g += L[k] * L[k] / (nl + lam) + Rk * Rk / (nr + lam); }
        if (!best || g > best.g) best = {g, j, s:(a + b) / 2};
      }
    }
    ids.forEach(i => { flag[i] = 0; });
    if (!best || best.g <= 1e-9) return node;
    node.j = best.j; node.s = best.s; node.g = best.g; imp[best.j] += best.g;
    node.l = build(ids.filter(i => X[i][best.j] <= best.s), d + 1);
    node.r = build(ids.filter(i => X[i][best.j] > best.s), d + 1);
    return node;
  };
  const root = build(M.range(N).filter(i => w[i] > 0), 0);
  return {root, imp, w};
}
const tpred = (node, x, dmax = 99) => { while (node.j != null && node.d < dmax) node = x[node.j] <= node.s ? node.l : node.r; return node.v; };
const leaves = node => node.j == null ? 1 : leaves(node.l) + leaves(node.r);

/* ---------- peças de desenho reutilizadas ---------- */
/* faixa (lo, hi) dentro de uma área do diagrama */
function bandPath(lo, hi, b){
  const n = lo.length, X = i => b.x + (n === 1 ? 0 : i / (n - 1)) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)); });
  for (let i = n - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i]));
  return d + 'Z';
}
const bandEl = (d, s, n, op = .2) => `<path class="rc" d="${d}" data-s="${s}" data-h="" style="--bc:${LAB.col(n)};fill:var(--bc);fill-opacity:${op};stroke:none"/>`;
/* caminho em degraus (previsão constante por partes) */
function stepPath(data, b){
  const n = data.length, X = i => b.x + i / n * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; data.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)) + 'L' + f1(X(i + 1)) + ' ' + f1(Y(v)); });
  return d;
}
/* pequenos pontos (valores reais) dentro de uma área */
const dotsIn = (K, data, b, o) => data.map((v, i) => K.circle(f1(b.x + (data.length === 1 ? 0 : i / (data.length - 1)) * b.w), f1(b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h), o.r || 1.6, o)).join('');
/* célula rotulada (tabela de atributos) */
const cell = (K, x, y, w, t, o) => K.rect(x, y, w, 18, Object.assign({rx:3}, o)) + K.txt(f1(x + w / 2), y + 12.6, t, {c:'tm', s:o.s});
const GRAY = '#8a96a3';
/* K.box com mais respiro entre título e subtítulos: o motor deixa 13,2 px de base a base, e a caixa de
   texto do título (−13,2/+4,8 px) encosta na do subtítulo (−10,8/+3,6 px). Aqui o título sobe 1,5 px e
   cada subtítulo desce 1,5 px a mais que o anterior; o texto continua dentro do <g class="bx">. */
const box = o => {
  const s = K.box(o); if (!o.t || o.sub == null) return s;
  let i = 0;
  return s.replace(/<text class="(t1|t2)" x="([^"]+)" y="([^"]+)"/g, (m, c, x, y) => `<text class="${c}" x="${x}" y="${f1(+y + (c === 't1' ? -1.5 : 1.5 * ++i))}"`);
};

/* ===================================================================
   RIDGE / LASSO — redução supervisionada sobre a matriz de lags
   =================================================================== */
LAB.add({
  id:'ridge', ord:10, tipo:'ml', fam:'lin', apps:['demanda','macro','escala'], topics:['regularized_linear','lag_features','ml_reduction'],
  name:'Ridge e Lasso — regressão sobre os lags',
  title:'Redução supervisionada: a janela deslizante vira tabela, a penalidade estabiliza os pesos e a previsão é recursiva',
  oque:'A previsão vira regressão: cada linha da tabela é uma janela com as defasagens $y_{t-1},\\dots,y_{t-12}$ e o alvo é $y_t$. Um modelo linear penalizado aprende um peso por lag: o **Ridge** ($\\lambda\\|\\beta\\|_2^2$) encolhe todos, o **Lasso** ($\\lambda\\|\\beta\\|_1$) zera os fracos.',
  quando:'Séries curtas ou médias, muitos lags e covariáveis correlacionados, e a necessidade de um baseline rápido e interpretável que, por ser linear, extrapola a tendência.',
  limite:'Só capta relações lineares nos lags; a penalidade depende da escala (padronize as colunas) e $\\lambda$ exige validação temporal, nunca k-fold aleatório.',
  exec:'real',
  execNote:'Série mensal sintética (tendência, sazonalidade de 12 meses e ruído AR(1)). A matriz de lags é montada aqui; o Ridge é resolvido em forma fechada para 25 valores de λ e o Lasso por descida coordenada. λ* minimiza o erro de 1 passo nos 24 meses finais do treino, estimando com os anteriores (validação temporal). Teste: 24 meses com previsão recursiva.',
  summary:'A janela deslizante transforma a série em tabela; a penalidade escolhida por validação temporal encolhe os 12 pesos; na previsão, cada $\\hat y$ volta à janela como a defasagem mais recente.',
  run(){
    const N = 144, H = 24, T = N - H, L = 12, V = 24;
    const y = M.series({n:N, m:12, level:100, trend:.3, amp:11, amp2:.35, noise:2.6, phi:.35, seed:21});
    const lags = M.range(L, 1), feat = (a, t) => lags.map(k => a[t - k]);
    const rows = M.range(T - L, L), X = rows.map(t => feat(y, t)), Y = rows.map(t => y[t]), n = rows.length, na = n - V;
    const Xa = X.slice(0, na), Ya = Y.slice(0, na), Xv = X.slice(na), Yv = Y.slice(na);
    const mse = (f, Xs, Ys) => M.mean(Xs.map((x, i) => (Ys[i] - f.pred(x)) ** 2));
    const G = M.range(25).map(i => -2 + i / 4);
    const vR = G.map(u => mse(ridgeFit(Xa, Ya, 10 ** u), Xv, Yv)), iR = vR.indexOf(Math.min(...vR)), uR = G[iR], lam = 10 ** uR;
    const GL = M.range(19).map(i => -2.4 + i * .15);
    const vL = GL.map(u => mse(lassoFit(Xa, Ya, 10 ** u), Xv, Yv)), iL = vL.indexOf(Math.min(...vL)), alpha = 10 ** GL[iL];
    const fR = ridgeFit(X, Y, lam), fL = lassoFit(X, Y, alpha), fO = ridgeFit(X, Y, 1e-8);
    const path = G.map(u => ({u, b:ridgeFit(X, Y, 10 ** u).b}));
    const rec = f => { const a = y.slice(0, T); for (let h = 0; h < H; h++) a.push(f.pred(feat(a, T + h))); return a.slice(T); };
    const fc = rec(fR), fcL = rec(fL), test = y.slice(T), sn = M.range(H).map(h => y[T - 12 + (h % 12)]);
    const fit = y.map((_, t) => t >= L && t < T ? fR.pred(feat(y, t)) : null);
    const norm = b => Math.sqrt(M.sum(b.map(v => v * v)));
    const zc = v => clamp((v + 2.2) / 4.4, 0, 1), sY = M.sd(Y);
    return {N, H, T, L, y, n, lam, uR, vR, vmin:vR[iR], alpha, G, path, bR:fR.b, bL:fL.b, nO:norm(fO.b), nR:norm(fR.b),
      act:fL.b.filter(v => Math.abs(v) > 1e-6).length, fc, fcL, test, sn, fit,
      mae:M.mae(fc, test), maeL:M.mae(fcL, test), maeN:M.mae(sn, test), mase:M.mase(test, fc, y.slice(0, T), 12),
      gridZ:M.range(8, n - 8).map(i => X[i].map((v, j) => zc((v - fR.mu[j]) / fR.sd[j]))), gridY:M.range(8, n - 8).map(i => [zc((Y[i] - fR.yb) / sY)])};
  },
  steps:[
    {t:'Redução', d:'janela → tabela', cap:'A série vira uma tabela supervisionada: cada linha é uma janela de 12 defasagens e o alvo é o valor seguinte. A janela desliza um mês por linha, por isso a matriz mostra diagonais: o mesmo valor reaparece uma coluna à direita na linha de baixo.',
     live:R => `X\\in\\mathbb R^{${R.n}\\times 12},\\quad \\mathbf x_T=[${tn(R.y[R.T - 1], 1)},\\,${tn(R.y[R.T - 2], 1)},\\,\\dots,\\,${tn(R.y[R.T - 12], 1)}]\\;\\to\\;y_T`},
    {t:'Ridge', d:'forma fechada', cap:'Com as colunas padronizadas, o Ridge soma λ à diagonal de $X^\\top X$. Lags vizinhos são quase colineares; a penalidade estabiliza a inversão e encolhe o vetor de pesos, sem nenhuma iteração.',
     live:R => `\\|\\hat\\beta_{\\text{OLS}}\\|_2=${tn(R.nO, 2)}\\;\\to\\;\\|\\hat\\beta_{\\lambda^*}\\|_2=${tn(R.nR, 2)}\\qquad(\\lambda^*=${tn(R.lam, 2)})`},
    {t:'Caminho', d:'$\\hat\\beta_k(\\lambda)$', cap:'Variando λ de 0,01 a 10⁴, cada coeficiente encolhe continuamente até zero. Os pesos do lag 1 (nível recente) e do lag 12 (mesmo mês do ano anterior) dominam o caminho: carregam a maior parte do sinal.',
     live:R => `\\hat\\beta_1:\\;${tn(R.path[0].b[0], 2)}\\,(\\lambda=0{,}01)\\to${tn(R.bR[0], 2)}\\,(\\lambda^*)\\to${tn(R.path[24].b[0], 2)}\\,(\\lambda=10^4)`},
    {t:'Lasso e validação', d:'λ* fora da amostra', cap:'λ* minimiza o erro de 1 passo nos 24 meses finais do treino, com o modelo estimado nos meses anteriores. O Lasso, com penalidade ℓ₁, aplica soft-thresholding: zera os lags fracos e escolhe a ordem sozinho.',
     live:R => `\\lambda^*=${tn(R.lam, 2)}\\;(\\text{MSE}_{\\text{val}}=${tn(R.vmin, 2)}),\\quad\\text{Lasso: }${R.act}\\text{ de 12 pesos}\\neq0`},
    {t:'Recursão', d:'$\\hat y$ volta à janela', cap:'Para prever 24 meses com um modelo de 1 passo, cada previsão entra na janela como $y_{t-1}$ da etapa seguinte. Por ser linear nos lags, o modelo acompanha a tendência, algo que uma árvore não faz.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;(\\text{sazonal ingênuo: }${tn(R.maeN, 2)})`}
  ],
  live:R => `\\text{MAE}_{\\text{Ridge}}=${tn(R.mae, 2)},\\;\\text{MAE}_{\\text{Lasso}}=${tn(R.maeL, 2)},\\;\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad\\text{MASE}_{12}=${tn(R.mase, 2)}`,
  formula:[
    [[0, '\\mathbf x_t=[y_{t-1},\\dots,y_{t-12}]\\to y_t'], '\\qquad', [1, '\\hat\\beta_\\lambda=(X^\\top X+\\lambda I)^{-1}X^\\top y'], '\\qquad', [2, '\\hat\\beta_k(\\lambda)\\xrightarrow[\\lambda\\to\\infty]{}0']],
    [[3, '\\min_\\beta\\|y-X\\beta\\|^2+\\lambda\\|\\beta\\|_1,\\;\\;\\lambda^*=\\arg\\min\\text{MSE}_{\\text{val}}'], '\\qquad', [4, '\\hat y_{T+h}=\\hat\\beta_0+\\textstyle\\sum_k\\hat\\beta_k\\,\\tilde y_{T+h-k}']]
  ],
  diagram(K, R){
    const T = R.T, PX = 498, PY = 42, PW = 166, PH = 82, px = u => PX + (u + 2) / 6 * PW;
    const [pa, pb] = ext(R.path.flatMap(p => p.b)), pp = (pb - pa) * .08, pl = pa - pp, ph = pb + pp, py = v => PY + PH - (v - pl) / (ph - pl) * PH;
    const curves = R.bR.map((_, j) => K.curve(K.sv(R.path.map(p => p.b[j]), {x:PX, y:PY, w:PW, h:PH, lo:pl, hi:ph}), {s:2, n:2, c:j === 0 || j === 11 ? '' : 'thin'})).join('');
    const bm = Math.max(...R.bR.map(Math.abs), ...R.bL.map(Math.abs)) * 1.05, xs = px(R.uR), right = xs > 630;
    const [va, vb] = ext(R.vR), vbx = {x:360, y:194, w:100, h:46, lo:va, hi:vb}, iR = R.vR.indexOf(R.vmin);
    const tail = R.y.slice(T - 36, T), [ta, tb] = ext([...tail, ...R.fc]), gb = {lo:ta - 3, hi:tb + 3};
    return `
      ${K.txt(58, 30, 'Série $y_t$', {c:'t1', s:0})}
      ${box({x:8, y:40, w:100, h:76, s:0, n:0})}
      ${K.spark({x:14, y:48, w:88, h:60, data:R.y.slice(0, T), s:0, n:0, fill:true})}
      ${K.edge([[108, 78], [124, 78]], {s:0})}
      ${K.plate({x:124, y:18, w:206, h:126, label:'janela deslizante', s:0})}
      ${K.grid({x:134, y:44, vals:R.gridZ, cw:12, ch:10, s:0, n:0})}
      ${K.grid({x:290, y:44, vals:R.gridY, cw:12, ch:10, s:0, n:0, col:'#14202b', hot:[0]})}
      ${K.txt(140, 138, '$y_{t-1}$', {c:'tm', s:0})}
      ${K.txt(278, 138, '$y_{t-12}$', {c:'tm', a:'end', s:0})}
      ${K.txt(296, 138, '$y_t$', {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.edge([[330, 80], [340, 80], [340, 56], [350, 56]], {s:1})}
      ${box({x:350, y:30, w:120, h:52, t:'Ridge', sub:'penalidade $λΣβ_k^2$', s:1, n:1})}
      ${K.edge([[330, 80], [340, 80], [340, 126], [350, 126]], {s:3})}
      ${box({x:350, y:100, w:120, h:52, t:'Lasso', sub:'penalidade $λΣ|β_k|$', s:3, n:3})}
      ${K.edge([[470, 56], [490, 56]], {s:2})}
      ${K.txt(581, 24, 'caminho $β_k(λ)$ do Ridge', {c:'t2', s:2, n:2, hot:[2]})}
      ${box({x:490, y:30, w:182, h:110, s:2, n:2})}
      ${K.line(PX, f1(py(0)), PX + PW, f1(py(0)), {s:2, c:'dsh'})}
      ${curves}
      ${K.line(f1(xs), 36, f1(xs), 128, {s:3, n:3, hot:[3]})}
      ${K.txt(f1(xs + (right ? -4 : 4)), 46, 'λ*', {c:'tmb', a:right ? 'end' : 'start', s:3, n:3})}
      ${K.txt(PX, 136, 'λ = 0,01', {c:'tm', a:'start', s:2})}
      ${K.txt(PX + PW, 136, '10⁴ →', {c:'tm', a:'end', s:2})}
      ${K.edge([[410, 152], [410, 172]], {s:3})}
      ${box({x:350, y:172, w:120, h:80, s:3, n:3, badge:false})}
      ${K.txt(410, 187, 'MSE de validação', {c:'tm', s:3})}
      ${K.curve(K.sv(R.vR, vbx), {s:3, n:1, c:'thin', hot:[3]})}
      ${K.circle(f1(vbx.x + iR / (R.vR.length - 1) * vbx.w), f1(vbx.y + vbx.h - (R.vmin - va) / ((vb - va) || 1) * vbx.h), 3.2, {s:3, n:3, c:'solid'})}
      ${K.edge([[470, 212], [490, 212]], {s:3})}
      ${K.edge([[650, 140], [650, 160]], {s:3})}
      ${K.txt(560, 154, 'pesos $β_k$ em λ*', {c:'t2', s:3})}
      ${box({x:490, y:160, w:182, h:104, s:3, n:3, badge:false})}
      ${K.txt(498, 191, 'Ridge', {c:'tm', a:'start', s:3})}
      ${K.line(540, 187, 664, 187, {s:3, c:'dsh'})}
      ${K.bars({x:540, y:169, w:124, h:36, data:R.bR, lo:-bm, hi:bm, signed:true, s:3, n:1, hot:[3]})}
      ${K.txt(498, 241, 'Lasso', {c:'tm', a:'start', s:3})}
      ${K.line(540, 237, 664, 237, {s:3, c:'dsh'})}
      ${K.bars({x:540, y:219, w:124, h:36, data:R.bL, lo:-bm, hi:bm, signed:true, s:3, n:3})}
      ${K.edge([[600, 264], [600, 282], [250, 282], [250, 264]], {s:4})}
      ${box({x:170, y:204, w:160, h:60, t:'Previsão recursiva', sub:'$ŷ_{T+h}=β_0+Σβ_k y_{T+h-k}$', s:4, n:4})}
      ${K.edge([[210, 204], [210, 186]], {s:4})}
      ${K.delay({x:191, y:160, t:'$z^{-1}$', s:4, n:4})}
      ${K.edge([[210, 160], [210, 144]], {s:4})}
      ${K.txt(236, 177, 'ŷ vira $y_{t-1}$', {c:'tm', a:'start', s:4, n:4, hot:[4]})}
      ${K.edge([[170, 234], [116, 234]], {s:4})}
      ${K.txt(62, 190, 'previsão 24 meses', {c:'t2', s:4, n:4, hot:[4]})}
      ${box({x:8, y:198, w:108, h:72, s:4, n:4, badge:false})}
      ${K.spark({x:14, y:206, w:58, h:56, data:tail, lo:gb.lo, hi:gb.hi, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {x:72, y:206, w:38, h:56, lo:gb.lo, hi:gb.hi}), {s:4, n:4})}
      ${K.line(72, 204, 72, 264, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 48, x1 = R.N - 1, XL = u => x0 + (u + 2) / 6 * (x1 - x0), P = R.path;
    return {
      W:520, H:300, x:[x0, x1], xlabel:'penalidade λ, escala log (eixo do painel inferior)',
      xticks:M.range(7).map(i => [XL(i - 2), ['0,01', '0,1', '1', '10', '100', '10³', '10⁴'][i]]),
      panels:[
        {h:.6, ylabel:'demanda (unid.)', layers:[
          {type:'region', from:T - .5, to:x1, s:4, n:4, text:'teste · 24 meses'},
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fit.slice(x0, T), x0, s:1, n:1, w:1.2, label:'ajuste 1 passo', hot:[1]},
          {type:'vline', x:T - .5, s:4, n:4, text:'origem', a:'end'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fcL, x0:T, s:4, n:3, dash:true, w:1.6, label:'Lasso'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, label:'Ridge λ*', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.4, ylabel:'$β_k(λ)$ padronizado', zero:true, y:(() => { const [a, b] = ext(P.flatMap(p => p.b)); return [Math.min(0, a) - .08 * (b - a), b + .3 * (b - a)]; })(), layers:[
          ...M.range(10, 1).map(j => ({type:'line', pts:P.map(p => [XL(p.u), p.b[j]]), s:2, n:2, w:1, c:'thin ghost', label:j === 1 ? 'demais lags' : undefined})),
          {type:'line', pts:P.map(p => [XL(p.u), p.b[11]]), s:2, n:2, dash:true, w:1.8, label:'$β_{12}$'},
          {type:'line', pts:P.map(p => [XL(p.u), p.b[0]]), s:2, n:2, w:2.3, label:'$β_1$', hot:[2]},
          {type:'vline', x:XL(R.uR), s:3, n:3, text:'λ* (validação)', a:XL(R.uR) > x1 - 22 ? 'end' : 'start'}
        ]}
      ],
      readouts:[
        {label:'λ*', v:R.lam, dec:2, s:3, n:3},
        {label:'Lasso ativos', v:R.act, dec:0, suf:'/12', s:3, n:3},
        {label:'MAE Ridge', v:R.mae, dec:2, s:4},
        {label:'MASE', v:R.mase, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   SVR — kernel RBF, tubo ε e vetores de suporte (dual)
   =================================================================== */
LAB.add({
  id:'svr', ord:20, tipo:'ml', fam:'lin', apps:['energia','operacoes','financas'], topics:['svr'],
  name:'SVR — regressão por vetores de suporte',
  title:'Kernel RBF sobre a janela, perda ε-insensível e uma previsão que depende só dos vetores de suporte',
  oque:'A SVR ajusta uma função tão plana quanto possível e ignora erros menores que $\\varepsilon$ (o **tubo**). Com o kernel RBF, a previsão é uma soma de semelhanças $k(\\mathbf x_s,\\mathbf x)$ com os **vetores de suporte**, os pontos sobre a borda do tubo ou fora dele.',
  quando:'Séries curtas ou médias com dinâmica não linear suave, poucos atributos bem escalados e interesse em robustez a outliers (a perda fora do tubo é linear, como no MAE).',
  limite:'Custo entre $O(n^2)$ e $O(n^3)$ no número de linhas; exige padronização e busca conjunta de $C$, $\\varepsilon$ e $\\gamma$; com RBF, fora da região de treino a previsão volta para a média.',
  exec:'real',
  execNote:'Carga horária sintética; treino nas últimas 168 h. O dual é resolvido aqui por <b>descida coordenada</b> em β = α − α*, com |β| ≤ C; o viés é absorvido no kernel (K + 1), o que dispensa a restrição Σβ = 0 da formulação clássica. Hiperparâmetros fixos (γ, ε, C). Previsão recursiva das 24 h seguintes.',
  summary:'O kernel RBF mede a semelhança entre a janela atual e cada hora do treino; o dual escolhe os pesos β e zera os pontos dentro do tubo; a previsão soma só os vetores de suporte e volta à janela, hora a hora.',
  run(){
    const N = 288, H = 24, T = N - H, n = 168, y = carga(N, 13);
    const tr = y.slice(0, T), mu = M.mean(tr), sd = M.sd(tr), z = v => (v - mu) / sd;
    const feat = (a, t) => [z(a[t - 1]), z(a[t - 24]), Math.sin(2 * Math.PI * (t % 24) / 24), Math.cos(2 * Math.PI * (t % 24) / 24), fds(t)];
    const t0 = T - n, X = M.range(n).map(i => feat(y, t0 + i)), Z = M.range(n).map(i => z(y[t0 + i]));
    const gam = .5, C = 3, eps = .2;
    const kf = (a, b) => { let s = 0; for (let j = 0; j < a.length; j++){ const d = a[j] - b[j]; s += d * d; } return Math.exp(-gam * s); };
    const Kx = X.map(a => X.map(b => kf(a, b) + 1));
    const beta = Array(n).fill(0), f = Array(n).fill(0), obj = [];
    for (let it = 0; it < 3000; it++){
      let dm = 0;
      for (let i = 0; i < n; i++){
        const Ki = Kx[i], g = Z[i] - (f[i] - Ki[i] * beta[i]);
        const nb = clamp(Math.sign(g) * Math.max(0, Math.abs(g) - eps) / Ki[i], -C, C), d = nb - beta[i];
        if (d !== 0){ for (let k = 0; k < n; k++) f[k] += Ki[k] * d; beta[i] = nb; dm = Math.max(dm, Math.abs(d)); }
      }
      obj.push(.5 * M.dot(beta, f) - M.dot(Z, beta) + eps * M.sum(beta.map(Math.abs)));
      if (dm < 1e-5) break;
    }
    const u = Z.map((v, i) => v - f[i]), sv = M.range(n).filter(i => Math.abs(beta[i]) > 1e-9), nBound = sv.filter(i => Math.abs(beta[i]) >= C - 1e-9).length;
    const pz = x => sv.reduce((s, i) => s + beta[i] * (kf(X[i], x) + 1), 0);
    const a = y.slice(0, T); for (let h = 0; h < H; h++) a.push(mu + sd * pz(feat(a, T + h)));
    const fc = a.slice(T), test = y.slice(T), sn = y.slice(T - 24, T);
    const xT = feat(y, T), kAll = M.range(n).map(i => kf(X[i], xT));
    const top = sv.map(i => ({i, t:t0 + i, k:kAll[i], c:beta[i] * kAll[i]})).sort((p, q) => Math.abs(q.c) - Math.abs(p.c)).slice(0, 6);
    const gi = M.range(12).map(i => n - 24 + 2 * i), gram = gi.map(i => gi.map(j => kf(X[i], X[j])));
    return {N, H, T, n, t0, y, mu, sd, gam, C, eps, beta, fit:f.map(v => mu + sd * v), u, sv, nSV:sv.length, nBound, b:M.sum(beta),
      fc, test, sn, mae:M.mae(fc, test), maeN:M.mae(sn, test), xT, kAll, top, gram, obj, it:obj.length,
      inside:n - sv.length};
  },
  steps:[
    {t:'Atributos', d:'janela padronizada', cap:'Cada hora vira um vetor com a carga da hora anterior, a da mesma hora de ontem, a hora do dia em seno e cosseno e o indicador de fim de semana. As cargas são padronizadas: a distância do kernel depende da escala.',
     live:R => `\\mathbf x_T=[${R.xT.map(v => tn(v, 2)).join(',\\,')}]`},
    {t:'Kernel RBF', d:'semelhança entre janelas', cap:'O kernel gaussiano transforma distância em semelhança: 1 para janelas idênticas, perto de 0 para janelas distantes. A matriz de Gram reúne essa semelhança para todos os pares do treino; γ controla o alcance.',
     live:R => `k(\\mathbf x_s,\\mathbf x_T)=e^{-${tn(R.gam, 1)}\\|\\mathbf x_s-\\mathbf x_T\\|^2}:\\;${R.top.slice(0, 3).map(q => tn(q.k, 2)).join(',\\,')},\\dots`},
    {t:'Tubo insensível', d:'perda ε-insensível', cap:'Resíduos dentro do tubo de largura ±ε não custam nada; fora dele a perda cresce linearmente. É isso que torna a solução esparsa: quem fica dentro do tubo não influencia o ajuste.',
     live:R => `\\varepsilon=${tn(R.eps, 2)}\\,\\sigma_y=${tn(R.eps * R.sd, 2)}\\text{ MW}:\\quad ${R.inside}\\text{ de }${R.n}\\text{ horas dentro do tubo}`},
    {t:'Dual', d:'vetores de suporte', cap:'O dual ajusta um peso β por hora de treino, limitado a [−C, C]. Os pontos dentro do tubo ficam com β = 0; os demais são os vetores de suporte e são os únicos que entram na previsão.',
     live:R => `${R.nSV}\\text{ vetores de suporte }(${R.nBound}\\text{ em }|\\beta|=C),\\quad b=\\textstyle\\sum\\beta_s=${tn(R.b, 3)},\\quad ${R.it}\\text{ varreduras}`},
    {t:'Previsão', d:'recursiva, 24 h', cap:'A previsão soma as semelhanças com os vetores de suporte, ponderadas por β. Cada hora prevista volta como $y_{t-1}$ da hora seguinte, até completar o dia.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;(\\text{ontem: }${tn(R.maeN, 2)})`}
  ],
  live:R => `\\text{MAE}_{\\text{SVR}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{ontem}}=${tn(R.maeN, 2)}\\quad ${R.nSV}/${R.n}\\text{ vetores de suporte}`,
  formula:[
    [[0, '\\mathbf x_t=[y_{t-1},y_{t-24},\\sin,\\cos,\\text{fds}]'], '\\quad', [1, 'k(\\mathbf x,\\mathbf x\')=e^{-\\gamma\\|\\mathbf x-\\mathbf x\'\\|^2}'], '\\quad', [2, '|u|_\\varepsilon=\\max(0,|u|-\\varepsilon)']],
    [[3, '\\min_{|\\beta_i|\\le C}\\tfrac12\\beta^\\top K\\beta-y^\\top\\beta+\\varepsilon\\|\\beta\\|_1'], '\\quad', [4, '\\hat f(\\mathbf x)=\\textstyle\\sum_{s\\in\\mathcal{SV}}\\beta_s\\,k(\\mathbf x_s,\\mathbf x)+b']]
  ],
  diagram(K, R){
    const lab = ['$y_{t-1}$', '$y_{t-24}$', 'sen $h$', 'cos $h$', 'fim de sem.'];
    const disp = R.xT.map((v, j) => j < 2 ? clamp((v + 2.2) / 4.4, 0, 1) : j < 4 ? (v + 1) / 2 : v);
    const ny = K.npos(208, 94, 6, 20);
    const tail = R.y.slice(R.T - 24, R.T), [ga, gb] = ext([...tail, ...R.fc, ...R.test]), gx = {lo:ga - 2, hi:gb + 2};
    const ur = R.u.slice(R.n - 48), bt = R.beta.slice(R.n - 48), um = Math.max(R.eps * 2.4, ...ur.map(Math.abs)), ts = 42 / um, ty = 240, tw = 186;
    const ux = i => f1(356 + i * tw / 47), uy = v => f1(ty - v * ts);
    const pts = ur.map((v, i) => Math.abs(bt[i]) > 1e-9 ? '' : K.circle(ux(i), uy(v), 2, {s:2, n:2})).join('');
    const sps = ur.map((v, i) => Math.abs(bt[i]) > 1e-9 ? K.circle(ux(i), uy(v), 2.6, {s:3, n:3, c:'solid'}) : '').join('');
    return `
      ${K.edge([[454, 70], [454, 10], [112, 10], [112, 36]], {s:4, n:4})}
      ${K.txt(386, 24, 'ŷ realimenta $y_{t-1}$', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.txt(54, 28, 'entrada $x_t$', {c:'t1', s:0})}
      ${box({x:8, y:36, w:112, h:116, s:0, n:0})}
      ${lab.map((l, i) => K.txt(16, 57.5 + 20 * i, l, {c:'tm', a:'start', s:0})).join('')}
      ${K.grid({x:92, y:45, vals:disp.map(v => [v]), cw:20, ch:20, s:0, n:0})}
      ${K.txt(250, 28, 'kernel $k(x_s,x_t)$', {c:'t2', s:1})}
      ${K.links(lab.map((_, i) => [112, 54 + 20 * i]), ny, {s:1, n:1, r:8})}
      ${K.neurons(ny, {s:1, n:1, r:8})}
      ${R.top.map((q, i) => K.rect(222, ny[i][1] - 5, 56, 10, {s:1, rx:2}) + K.rect(222, ny[i][1] - 5, f1(Math.max(1.5, 56 * q.k)), 10, {s:1, n:1, c:'solid', rx:2}) + K.txt(284, ny[i][1] + 3.6, nf(q.k, 2), {c:'tm', a:'start', s:1}) + K.txt(318, ny[i][1] + 3.6, `${q.t - R.T} h`, {c:'tm', a:'start', s:3, n:3, hot:[3]})).join('')}
      ${K.txt(290, 170, `6 de ${R.nSV} vetores de suporte`, {c:'tm', s:3, n:3, hot:[3]})}
      ${K.links(ny.map(p => [356, p[1]]), [[380, 94]], {s:3, n:3, r:.01})}
      ${K.op({x:392, y:94, t:'Σ', s:3, n:3})}
      ${K.txt(392, 72, '$β_s$', {c:'tm', s:3})}
      ${K.edge([[404, 94], [414, 94]], {s:4})}
      ${box({x:414, y:70, w:80, h:48, t:'$ŷ_{t+1}$', sub:`$b$ = ${nf(R.b, 2)}`, s:4, n:4})}
      ${K.edge([[494, 94], [512, 94]], {s:4})}
      ${K.txt(592, 28, 'previsão 24 h', {c:'t2', s:4, n:4, hot:[4]})}
      ${box({x:512, y:36, w:160, h:116, s:4, n:4, badge:false})}
      ${K.spark({x:520, y:46, w:72, h:96, data:tail, lo:gx.lo, hi:gx.hi, s:4, n:0, hot:[]})}
      ${dotsIn(K, R.test, {x:592, y:46, w:72, h:96, lo:gx.lo, hi:gx.hi}, {s:4, r:1.5})}
      ${K.curve(K.sv(R.fc, {x:592, y:46, w:72, h:96, lo:gx.lo, hi:gx.hi}), {s:4, n:4})}
      ${K.line(592, 42, 592, 146, {s:4, c:'dsh'})}
      ${K.txt(64, 180, 'matriz de Gram $K_{ij}$', {c:'t2', s:1})}
      ${box({x:8, y:186, w:112, h:104, s:1, n:1, badge:false})}
      ${K.grid({x:16, y:190, vals:R.gram, cw:8, ch:8, s:1, n:1})}
      ${K.edge([[120, 238], [146, 238]], {s:3})}
      ${box({x:146, y:206, w:176, h:64, t:'Dual · coordenadas', sub:['mín $½β^⊤Kβ−y^⊤β+ε|β|_1$', `$|β_i|≤C$, viés em $K+1$`], s:3, n:3})}
      ${K.edge([[208, 206], [208, 154]], {s:3})}
      ${K.edge([[346, 238], [322, 238]], {s:3})}
      ${K.txt(456, 180, 'tubo $ε$: resíduos $u_t$, 48 h', {c:'t2', s:2})}
      ${box({x:346, y:186, w:220, h:104, s:2, n:2})}
      ${K.rect(356, f1(ty - R.eps * ts), tw, f1(2 * R.eps * ts), {s:2, n:2, rx:1})}
      ${K.line(356, f1(ty - R.eps * ts), 356 + tw, f1(ty - R.eps * ts), {s:2, c:'dsh'})}
      ${K.line(356, f1(ty + R.eps * ts), 356 + tw, f1(ty + R.eps * ts), {s:2, c:'dsh'})}
      ${K.txt(560, f1(ty - R.eps * ts + 3.5), '+ε', {c:'tm', a:'end', s:2})}
      ${K.txt(560, f1(ty + R.eps * ts + 3.5), '−ε', {c:'tm', a:'end', s:2})}
      ${pts}${sps}
      ${box({x:578, y:186, w:94, h:104, t:'hiperparâm.', sub:[`$γ$ = ${nf(R.gam, 2)}`, `$ε$ = ${nf(R.eps, 2)}σ`, `$C$ = ${nf(R.C, 0)}`, `SV ${R.nSV}/${R.n}`], s:3, n:3, badge:false})}`;
  },
  chart(R){
    const T = R.T, v0 = T - 96, iv = M.range(R.n).filter(i => R.t0 + i >= v0), xa = R.t0 + iv[0];
    return {
      W:520, H:300, x:[v0, R.N - 1], xlabel:'hora',
      xticks:[0, 24, 48, 72, 96, 119].map(v => [v0 + v, v === 96 ? 'origem' : v < 96 ? '−' + (96 - v) + ' h' : '+24 h']),
      panels:[
        {h:.64, ylabel:'carga (MW)', layers:[
          {type:'band', lo:iv.map(i => R.fit[i] - R.eps * R.sd), hi:iv.map(i => R.fit[i] + R.eps * R.sd), x0:xa, s:2, n:2, op:.22, label:'tubo ±ε'},
          {type:'line', data:R.y.slice(v0, T), x0:v0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:iv.map(i => R.fit[i]), x0:xa, s:2, n:2, w:1.2, label:'$f(x)$', hot:[2]},
          {type:'dots', pts:iv.filter(i => Math.abs(R.beta[i]) > 1e-9).map(i => [R.t0 + i, R.y[R.t0 + i]]), s:3, n:3, c:'solid', r:2.2, label:'vetores de suporte'},
          {type:'vline', x:T - .5, s:4, n:4, text:'origem', a:'end'},
          {type:'line', data:R.sn, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'ontem'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:1.9, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, label:'SVR', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.36, ylabel:'$k(x_t,x_T)$ · pesos $β_t$', zero:true, y:[-R.C * 1.12, R.C * 1.7], layers:[
          {type:'area', pts:iv.map(i => [R.t0 + i, R.kAll[i]]), s:1, n:1, base:0, op:.22, c:'only'},
          {type:'stems', pts:iv.map(i => [R.t0 + i, R.beta[i]]).filter(q => Math.abs(q[1]) > 1e-9), s:3, n:3, signed:true, label:'$β_t$ (dual)'}
        ]}
      ],
      readouts:[
        {label:'SV', v:R.nSV, dec:0, suf:'/' + R.n, s:3, n:3},
        {label:'MAE SVR', v:R.mae, dec:2, s:4},
        {label:'MAE ontem', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   kNN — previsão por análogos
   =================================================================== */
LAB.add({
  id:'knn', ord:30, tipo:'ml', fam:'lin', apps:['energia','operacoes'], topics:['knn_ts'],
  name:'kNN — previsão por análogos',
  title:'A janela atual é comparada a todas as janelas do histórico; os k dias mais parecidos emprestam a sua continuação',
  oque:'O histórico **é** o modelo: procura-se as $k$ janelas passadas mais parecidas com a situação atual e a previsão é a média ponderada do que aconteceu depois delas. É o método dos análogos de Lorenz e o kNN de Farmer e Sidorowich.',
  quando:'Padrões recorrentes (carga, tráfego, sensores), dinâmica difícil de parametrizar, necessidade de uma previsão de trajetória inteira coerente (saída MIMO natural).',
  limite:'Não extrapola para regimes nunca vistos; janelas longas sofrem a maldição da dimensionalidade; a normalização e a métrica mudam quem é vizinho; a busca é cara em históricos enormes.',
  exec:'real',
  execNote:'Carga horária sintética com ciclo diário e fim de semana; 10 dias de histórico. Janela L = 24 h normalizada por z-score; distância euclidiana (RMS) contra todas as janelas com continuação conhecida; k = 4 vizinhos com separação mínima de 12 h; pesos 1/d. A continuação de cada vizinho é reescalada para o nível e a amplitude da janela atual.',
  summary:'A janela atual, normalizada, é comparada a cada janela do histórico; as k mais próximas emprestam as suas 24 horas seguintes; a média ponderada, de volta à escala atual, é a previsão.',
  run(){
    const N = 264, H = 24, T = N - H, L = 24, k = 4, y = carga(N, 9);
    const zs = a => { const m = M.mean(a), s = M.sd(a) || 1; return {m, s, z:a.map(v => (v - m) / s)}; };
    const cur = zs(y.slice(T - L, T)), cand = [];
    for (let s = L - 1; s + H <= T - 1; s++){ const w = zs(y.slice(s - L + 1, s + 1)); cand.push({s, m:w.m, sd:w.s, z:w.z, d:Math.sqrt(M.mean(w.z.map((v, i) => (v - cur.z[i]) ** 2)))}); }
    const srt = [...cand].sort((a, b) => a.d - b.d), nb = [];
    for (const c of srt){ if (nb.every(q => Math.abs(q.s - c.s) >= 12)) nb.push(c); if (nb.length === k) break; }
    const iw = nb.map(c => 1 / (c.d + 1e-9)), sw = M.sum(iw);
    nb.forEach((c, i) => { c.w = iw[i] / sw; c.cz = y.slice(c.s + 1, c.s + 1 + H).map(v => (v - c.m) / c.sd); });
    const zf = M.range(H).map(h => M.sum(nb.map(c => c.w * c.cz[h]))), fc = zf.map(v => cur.m + cur.s * v);
    const test = y.slice(T), sn = y.slice(T - 24, T);
    const far = [srt[Math.floor(srt.length * .55)], srt[srt.length - 1]];
    return {N, H, T, L, k, y, cur, nb, far, zf, fc, test, sn, mae:M.mae(fc, test), maeN:M.mae(sn, test),
      prof:cand.map(c => [c.s, c.d]), nc:cand.length, dmed:M.quantile(cand.map(c => c.d), .5)};
  },
  steps:[
    {t:'Janela atual', d:'z-score local', cap:'As últimas 24 horas formam o vetor de atraso. Cada janela é normalizada pela própria média e desvio: assim se comparam formas, não níveis.',
     live:R => `\\mu_t=${tn(R.cur.m, 1)},\\;\\sigma_t=${tn(R.cur.s, 2)}\\;\\Rightarrow\\;\\tilde{\\mathbf x}_t=(\\mathbf x_t-\\mu_t)/\\sigma_t\\in\\mathbb R^{24}`},
    {t:'Distâncias', d:'contra todo o histórico', cap:'A janela atual é comparada a cada janela passada que tem as 24 horas seguintes conhecidas. O perfil de distância mostra vales a cada 24 horas: as janelas que começam na mesma hora do dia são as mais parecidas.',
     live:R => `${R.nc}\\text{ janelas candidatas},\\quad d_{\\min}=${tn(R.nb[0].d, 3)},\\;\\tilde d=${tn(R.dmed, 3)}`},
    {t:'k vizinhos', d:'os mais próximos', cap:'Os k = 4 menores vales são os análogos, com separação mínima de 12 horas para não contar duas vezes o mesmo dia. Janelas distantes, como as de outro horário, ficam de fora.',
     live:R => `d:\\;${R.nb.map(c => tn(c.d, 3)).join(',\\,')}\\quad\\text{(dias }${R.nb.map(c => Math.floor(c.s / 24) + 1).join(',\\,')}\\text{)}`},
    {t:'Continuações', d:'pesos $1/d$', cap:'Cada vizinho empresta as suas 24 horas seguintes, na escala da própria janela. Quem é mais parecido pesa mais: o peso é proporcional ao inverso da distância.',
     live:R => `w:\\;${R.nb.map(c => tn(c.w, 2)).join(',\\,')}\\quad\\textstyle\\sum w_s=1`},
    {t:'Previsão', d:'reescala e média', cap:'A média ponderada das continuações volta para a escala da janela atual (μ e σ de hoje). A saída já é uma trajetória inteira de 24 horas, coerente entre horizontes.',
     live:R => `\\hat y_{T+h}=\\mu_t+\\sigma_t\\textstyle\\sum_s w_s\\tilde y_{s+h}:\\;\\hat y_{T+1}=${tn(R.fc[0], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;(\\text{ontem: }${tn(R.maeN, 2)})`}
  ],
  live:R => `\\text{MAE}_{k\\text{NN}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{ontem}}=${tn(R.maeN, 2)}\\quad k=${R.k},\\;L=${R.L}\\text{ h}`,
  formula:[
    [[0, '\\tilde{\\mathbf x}_t=(\\mathbf x_t-\\mu_t)/\\sigma_t'], '\\quad', [1, 'd_s=\\|\\tilde{\\mathbf x}_t-\\tilde{\\mathbf x}_s\\|'], '\\quad', [2, '\\mathcal N_k=\\arg\\min_{|S|=k}\\textstyle\\sum_{s\\in S}d_s']],
    [[3, 'w_s=\\dfrac{1/d_s}{\\sum_{j}1/d_j}'], '\\quad', [4, '\\hat y_{T+h}=\\mu_t+\\sigma_t\\textstyle\\sum_{s\\in\\mathcal N_k}w_s\\,\\tilde y_{s+h}']]
  ],
  diagram(K, R){
    const T = R.T, zb = {lo:-2.4, hi:2.4}, rows = [...R.nb, ...R.far], dmx = Math.max(...rows.map(c => c.d));
    const ry = i => i < 4 ? 40 + 34 * i : 66 + 34 * i;
    const lib = rows.map((c, i) => {
      const y0 = ry(i), isN = i < 4, b = {x:248, y:y0 + 3, w:70, h:22, lo:zb.lo, hi:zb.hi};
      return K.rect(244, y0, 78, 28, {s:2, rx:4, n:isN ? 2 : 0, col:isN ? undefined : GRAY})
        + K.curve(K.sv(R.cur.z, b), {s:2, n:0, c:'thin', dash:true, hot:[]})
        + K.curve(K.sv(c.z, b), isN ? {s:2, n:2} : {s:2, col:GRAY, hot:[]})
        + K.rect(330, y0 + 9, f1(Math.max(2, 68 * c.d / dmx)), 10, {s:2, n:isN ? 2 : 0, col:isN ? undefined : GRAY, c:'solid', rx:2})
        + K.txt(404, y0 + 18, nf(c.d, 2), {c:'tm', a:'start', s:2})
        + K.txt(446, y0 + 18, isN ? pct(c.w) : '—', isN ? {c:'tmb', a:'start', s:3, n:3} : {c:'tm', a:'start', s:3});
    }).join('');
    const cz = R.nb.flatMap(c => c.cz), [ca, cb] = ext([...cz, ...R.zf]), cbx = {x:514, y:44, w:150, h:90, lo:ca - .2, hi:cb + .2};
    const prof = R.prof.map(p => p[1]), [pa, pb] = ext(prof), pbx = {x:16, y:164, w:190, h:74, lo:0, hi:pb * 1.05}, s0 = R.prof[0][0], s1 = R.prof[R.prof.length - 1][0];
    const tail = R.y.slice(T - 24, T), [ta, tb] = ext([...tail, ...R.fc, ...R.test]), ob = {lo:ta - 2, hi:tb + 2};
    return `
      ${K.txt(64, 26, 'janela atual · 24 h', {c:'t2', s:0})}
      ${box({x:8, y:34, w:112, h:80, s:0, n:0})}
      ${K.spark({x:16, y:42, w:96, h:64, data:R.y.slice(T - R.L, T), s:0, n:0, fill:true})}
      ${K.edge([[120, 74], [138, 74]], {s:0})}
      ${box({x:138, y:52, w:76, h:44, t:'z-score', sub:'$(x−μ_t)/σ_t$', s:0, n:0, badge:false})}
      ${K.edge([[176, 96], [176, 154]], {s:1})}
      ${K.txt(110, 146, 'distância $d(x_t,x_s)$ no histórico', {c:'t2', s:1})}
      ${box({x:8, y:154, w:206, h:110, s:1, n:1})}
      ${K.spark({...pbx, data:prof, s:1, n:1})}
      ${R.nb.map(c => K.circle(f1(pbx.x + (c.s - s0) / (s1 - s0) * pbx.w), f1(pbx.y + pbx.h - c.d / pbx.hi * pbx.h), 3.4, {s:2, n:2, c:'solid'})).join('')}
      ${K.txt(16, 256, 'dia 1', {c:'tm', a:'start', s:1})}
      ${K.txt(206, 256, 'dia 9', {c:'tm', a:'end', s:1})}
      ${K.edge([[214, 210], [234, 210]], {s:2})}
      ${K.plate({x:234, y:14, w:252, h:256, label:'janelas do histórico', s:2})}
      ${K.txt(418, 29, '$d$', {c:'tm', s:2})}
      ${K.txt(458, 29, '$w$', {c:'tm', s:3})}
      ${lib}
      ${K.txt(282, 192, '⋯', {c:'t1', s:2})}
      ${K.line(244, 184, 476, 184, {s:2, c:'dsh'})}
      ${K.edge([[486, 89], [506, 89]], {s:3})}
      ${K.txt(589, 26, 'continuações $z_{s+1…s+24}$', {c:'t2', s:3})}
      ${box({x:506, y:34, w:166, h:110, s:3, n:3})}
      ${R.nb.map(c => K.curve(K.sv(c.cz, cbx), {s:3, n:3, c:'thin', hot:[3]})).join('')}
      ${K.curve(K.sv(R.zf, cbx), {s:3, n:4, hot:[3, 4]})}
      ${K.edge([[589, 144], [589, 166]], {s:4})}
      ${box({x:506, y:166, w:166, h:46, t:'reescala', sub:'$ŷ=μ_t+σ_t Σ_s w_s z_{s+h}$', s:4, n:4})}
      ${K.edge([[589, 212], [589, 228]], {s:4})}
      ${box({x:506, y:228, w:166, h:62, s:4, n:4, badge:false})}
      ${K.spark({x:514, y:234, w:75, h:50, data:tail, lo:ob.lo, hi:ob.hi, s:4, n:0, hot:[]})}
      ${dotsIn(K, R.test, {x:589, y:234, w:75, h:50, lo:ob.lo, hi:ob.hi}, {s:4, r:1.4})}
      ${K.curve(K.sv(R.fc, {x:589, y:234, w:75, h:50, lo:ob.lo, hi:ob.hi}), {s:4, n:4})}
      ${K.line(589, 232, 589, 286, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, L = R.L, H = R.H;
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'hora do histórico',
      xticks:[[0, 'dia 1'], [48, 'dia 3'], [96, 'dia 5'], [144, 'dia 7'], [192, 'dia 9'], [T, 'origem'], [R.N - 1, '+24 h']],
      panels:[
        {h:.64, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.y.slice(0, T), s:0, c:'obs', w:1.1, label:'observado'},
          {type:'line', data:R.y.slice(T - L, T), x0:T - L, s:0, n:0, w:2.4, label:'janela atual', hot:[0]},
          ...R.nb.map((c, i) => ({type:'line', data:R.y.slice(c.s - L + 1, c.s + 1), x0:c.s - L + 1, s:2, n:2, w:2.3, label:i ? undefined : 'vizinhos', hot:[2]})),
          ...R.nb.map((c, i) => ({type:'line', data:R.y.slice(c.s + 1, c.s + 1 + H), x0:c.s + 1, s:3, n:3, w:2.3, label:i ? undefined : 'continuações', hot:[3]})),
          {type:'vline', x:T - .5, s:4, n:4},
          {type:'line', data:R.sn, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'ontem'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:1.7, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, label:'kNN', hot:[4]}
        ]},
        {h:.36, ylabel:'distância $d_s$', layers:[
          {type:'line', pts:R.prof, s:1, n:1, w:1.3, label:'$d(x_t,x_s)$', hot:[1]},
          {type:'dots', pts:R.nb.map(c => [c.s, c.d]), s:2, n:2, c:'solid', r:3.2}
        ]}
      ],
      readouts:[
        {label:'$d_{\\min}$', v:R.nb[0].d, dec:3, s:2, n:2},
        {label:'MAE kNN', v:R.mae, dec:2, s:4},
        {label:'MAE ontem', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   CART — árvore de regressão e a falha de extrapolação
   =================================================================== */
LAB.add({
  id:'cart', ord:10, tipo:'ml', fam:'tree', apps:['demanda','operacoes'], topics:['decision_trees','tree_extrapolation'],
  name:'CART — árvore de regressão',
  title:'Cortes por limiar, folhas constantes e uma previsão em degraus que não passa do maior valor visto no treino',
  oque:'Uma árvore divide o espaço dos atributos em retângulos, escolhendo a cada nó o atributo e o limiar que mais reduzem a soma de quadrados, e prevê a **média do alvo** em cada folha: uma função em degraus.',
  quando:'Relações com limiares e interações (calendário, promoções, regimes), atributos de escalas diferentes e como bloco de construção de florestas e boosting.',
  limite:'Variância alta (um corte diferente muda a árvore inteira) e **nenhuma extrapolação**: toda previsão é uma média de alvos de treino, por isso fica presa ao intervalo observado.',
  exec:'real',
  execNote:'Série mensal sintética com tendência forte. Atributos: $y_{t-1}$, $y_{t-12}$ e o mês. A árvore é construída aqui por busca exaustiva de cortes (profundidade 3, mínimo de 6 observações por folha) sobre 108 meses; a previsão de 24 meses é recursiva. O híbrido ajusta uma tendência linear por MQO e a mesma árvore sobre o resíduo.',
  summary:'Os cortes gulosos particionam os atributos e cada folha devolve uma média: o ajuste em degraus é bom dentro do treino, mas a previsão bate no teto do maior alvo visto. Tirar a tendência antes resolve.',
  run(){
    const N = 144, H = 24, T = N - H;
    const y = M.series({n:N, m:12, level:100, trend:.42, amp:10, amp2:.3, noise:2, phi:.3, seed:5});
    const feat = (a, t) => [a[t - 1], a[t - 12], t % 12 + 1];
    const rows = M.range(T - 12, 12), X = rows.map(t => feat(y, t)), Y = rows.map(t => y[t]);
    const tr = cart(X, Y, M.range(X.length), {depth:3, minLeaf:6}), root = tr.root;
    const fitD = d => y.map((_, t) => t >= 12 && t < T ? tpred(root, feat(y, t), d) : null);
    const a = y.slice(0, T); for (let h = 0; h < H; h++) a.push(tpred(root, feat(a, T + h)));
    const fc = a.slice(T), test = y.slice(T), ymax = Math.max(...Y);
    const ols = M.ols(M.range(T).map(t => [1, t]), y.slice(0, T)), trend = t => ols[0] + ols[1] * t;
    const e = y.slice(0, T).map((v, t) => v - trend(t)), XE = rows.map(t => feat(e, t)), YE = rows.map(t => e[t]);
    const rootE = cart(XE, YE, M.range(XE.length), {depth:3, minLeaf:6}).root;
    const ae = e.slice(); for (let h = 0; h < H; h++) ae.push(tpred(rootE, feat(ae, T + h)));
    const fcH = M.range(H).map(h => trend(T + h) + ae[T + h]);
    const sst = M.sum(Y.map(v => (v - M.mean(Y)) ** 2)), impS = M.sum(tr.imp) || 1;
    const fit3 = fitD(3);
    return {N, H, T, y, root, names:['$y_{t-1}$', '$y_{t-12}$', 'mês'], imp:tr.imp.map(v => v / impS), fit1:fitD(1), fit2:fitD(2), fit3,
      fc, fcH, test, ymax, ols, nLeaf:leaves(root), rootGain:root.g / sst, r2:M.sum([...M.range(T - 12, 12)].map(t => (y[t] - fit3[t]) ** 2)),
      sst, mae:M.mae(fc, test), maeH:M.mae(fcH, test), bias:M.mean(test.map((v, i) => v - fc[i])), over:test.filter(v => v > ymax).length};
  },
  steps:[
    {t:'Atributos', d:'lags e calendário', cap:'Cada mês vira uma linha com o valor do mês anterior, o do mesmo mês do ano anterior e o número do mês. A árvore não vê o tempo: só esses três atributos.',
     live:R => `\\mathbf x_T=[${tn(R.y[R.T - 1], 1)},\\;${tn(R.y[R.T - 12], 1)},\\;${R.T % 12 + 1}]\\quad 108\\text{ linhas}`},
    {t:'1º corte', d:'busca exaustiva', cap:'Para cada atributo e cada limiar possível, calcula-se quanto a soma de quadrados cai ao separar os dados em dois grupos. O melhor par (atributo, limiar) vira a raiz.',
     live:R => `${R.names[R.root.j].replace(/\$/g, '')}\\le${tn(R.root.s, 1)}:\\;\\text{SSE cai }${tn(100 * R.rootGain, 0)}\\%`},
    {t:'Recursão', d:'até profundidade 3', cap:'O mesmo procedimento se repete dentro de cada grupo, até a profundidade 3 ou até sobrarem menos de 12 observações. Cada nível dobra o número de degraus do ajuste.',
     live:R => `\\text{importância: }${R.names.map((nm, j) => `${nm.replace(/\$/g, '').replace('mês', '\\text{mês}')}\\;${tn(100 * R.imp[j], 0)}\\%`).join(',\\;')}`},
    {t:'Folhas', d:'constantes $c_m$', cap:'Cada folha prevê a média dos alvos que caíram nela. O ajuste dentro do treino vira uma escada com tantos níveis quanto folhas.',
     live:R => `${R.nLeaf}\\text{ folhas},\\quad c_m\\in[${tn(Math.min(...R.fit3.filter(v => v != null)), 1)};\\,${tn(Math.max(...R.fit3.filter(v => v != null)), 1)}]`},
    {t:'Teto', d:'não extrapola', cap:'Na previsão recursiva, a tendência leva os lags para fora do intervalo de treino e eles caem sempre nas folhas extremas. A previsão fica presa abaixo do maior alvo visto: o erro cresce com o horizonte.',
     live:R => `\\max_t y_t=${tn(R.ymax, 1)}\\;\\Rightarrow\\;\\hat y\\le${tn(R.ymax, 1)};\\quad\\text{viés}=${tn(R.bias, 1)},\\;\\text{MAE}=${tn(R.mae, 2)}`},
    {t:'Remédio', d:'tendência + árvore', cap:'Tira-se a tendência linear antes (por MQO) e a árvore modela apenas o resíduo sazonal. A tendência, que extrapola, volta somada na previsão.',
     live:R => `\\hat y_{T+h}=${tn(R.ols[0], 1)}+${tn(R.ols[1], 3)}\\,(T+h)+\\hat g(\\mathbf x):\\quad\\text{MAE}=${tn(R.maeH, 2)}\\;\\text{vs}\\;${tn(R.mae, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{árvore}}=${tn(R.mae, 2)}\\;(\\text{viés }${tn(R.bias, 1)})\\quad\\text{MAE}_{\\text{híbrido}}=${tn(R.maeH, 2)}`,
  formula:[
    [[0, '\\mathbf x_t=[y_{t-1},\\,y_{t-12},\\,\\text{mês}]'], '\\quad', [1, '\\min_{j,s}\\textstyle\\sum_{R_1}(y-\\bar y_{R_1})^2+\\sum_{R_2}(y-\\bar y_{R_2})^2'], '\\quad', [2, 'd\\le3,\\;n_{\\text{folha}}\\ge6']],
    [[3, '\\hat f(\\mathbf x)=\\textstyle\\sum_{m}c_m\\mathbf 1\\{\\mathbf x\\in R_m\\}'], '\\quad', [4, '\\min_t y_t\\le\\hat f\\le\\max_t y_t'], '\\quad', [5, 'y_t=a+bt+g(\\mathbf x_t)']]
  ],
  diagram(K, R){
    const T = R.T, Wd = [110, 100, 88, 44], Ys = [22, 82, 142, 202], cxOf = (d, i) => 146 + (i + .5) * 384 / 2 ** d;
    let nodes = '', edges = '';
    const draw = (nd, d, i) => {
      const cx = cxOf(d, i), leaf = nd.j == null, w = leaf ? 44 : Wd[d], s = leaf ? 3 : d === 0 ? 1 : 2;
      nodes += leaf ? box({x:Math.round(cx - w / 2), y:Ys[d], w, h:34, t:nf(nd.v, 1), sub:`n=${nd.n}`, s, n:s, badge:false, rx:6})
        : box({x:Math.round(cx - w / 2), y:Ys[d], w, h:34, t:R.names[nd.j], sub:`≤ ${nf(nd.s, 1)}`, s, n:s, badge:d === 0 || (d === 1 && i === 0)});
      if (!leaf){
        [[nd.l, 2 * i], [nd.r, 2 * i + 1]].forEach(([ch, ci]) => {
          const qx = cxOf(d + 1, ci), mid = Ys[d] + 34 + 13, cs = ch.j == null ? 3 : 2;
          edges += K.edge([[cx, Ys[d] + 34], [cx, mid], [qx, mid], [qx, Ys[d + 1]]], {s:cs, n:cs, r:5});
          draw(ch, d + 1, ci);
        });
      }
    };
    draw(R.root, 0, 0);
    const trY = R.y.slice(12, T), f3 = R.fit3.slice(12, T), [fa, fb] = ext(trY), fbx = {x:556, y:198, w:108, h:56, lo:fa - 2, hi:fb + 2};
    const tail = R.y.slice(T - 36, T), [ga, gb] = ext([...tail, ...R.fc, ...R.fcH, ...R.test]), gx = {lo:ga - 2, hi:gb + 2};
    const yMax = f1(42 + 92 - (R.ymax - gx.lo) / (gx.hi - gx.lo) * 92);
    return `
      ${K.txt(72, 22, 'atributos · importância', {c:'t2', s:0})}
      ${box({x:8, y:30, w:128, h:112, s:0, n:0})}
      ${R.names.map((nm, j) => K.txt(16, 60 + 32 * j, nm, {c:'tm', a:'start', s:0}) + K.rect(60, 51 + 32 * j, 44, 12, {s:0, rx:2}) + K.rect(60, 51 + 32 * j, f1(Math.max(1.5, 44 * R.imp[j])), 12, {s:2, n:2, c:'solid', rx:2}) + K.txt(108, 60 + 32 * j, pct(R.imp[j]), {c:'tm', a:'start', s:2})).join('')}
      ${K.edge([[136, 39], [283, 39]], {s:1})}
      ${edges}${nodes}
      ${K.txt(286, 75, 'sim', {c:'tm', s:1})}
      ${K.txt(390, 75, 'não', {c:'tm', s:1})}
      ${K.txt(338, 262, 'profundidade 3 · mín. 6 por folha · 108 linhas', {c:'tm', s:2})}
      ${K.txt(338, 284, 'cada folha é uma média de alvos do treino', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[528, 219], [548, 219]], {s:3})}
      ${box({x:548, y:176, w:124, h:86, s:3, n:3, badge:false})}
      ${K.txt(610, 191, 'ajuste em degraus', {c:'tm', s:3})}
      ${K.spark({...fbx, data:trY, s:3, col:GRAY, hot:[]})}
      ${K.curve(stepPath(f3, fbx), {s:3, n:3})}
      ${K.edge([[610, 176], [610, 142]], {s:4})}
      ${K.txt(610, 22, 'previsão com teto', {c:'t2', s:4, n:4, hot:[4]})}
      ${box({x:548, y:30, w:124, h:112, s:4, n:4, badge:false})}
      ${K.spark({x:556, y:42, w:66, h:92, data:tail, lo:gx.lo, hi:gx.hi, s:4, n:0, hot:[]})}
      ${dotsIn(K, R.test, {x:622, y:42, w:44, h:92, lo:gx.lo, hi:gx.hi}, {s:4, r:1.3})}
      ${K.line(556, yMax, 666, yMax, {s:4, n:4, c:'dsh', hot:[4]})}
      ${K.curve(K.sv(R.fc, {x:622, y:42, w:44, h:92, lo:gx.lo, hi:gx.hi}), {s:4, n:4})}
      ${K.curve(K.sv(R.fcH, {x:622, y:42, w:44, h:92, lo:gx.lo, hi:gx.hi}), {s:5, n:5})}
      ${K.line(622, 38, 622, 138, {s:4, c:'dsh'})}
      ${K.edge([[72, 176], [72, 142]], {s:5})}
      ${box({x:8, y:176, w:128, h:66, t:'Remédio híbrido', sub:['$y_t=a+bt+g(x_t)$', 'árvore no resíduo'], s:5, n:5})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[12, R.N - 1], xlabel:'mês',
      panels:[
        {h:.66, ylabel:'demanda (unid.)', layers:[
          {type:'line', data:R.y.slice(0, T), s:0, n:0, c:'obs', w:1.4, label:'observado'},
          {type:'line', data:R.fit1, s:1, n:1, w:1.8, step:true, c:'only', hot:[1]},
          {type:'line', data:R.fit2, s:2, n:2, w:1.6, step:true, c:'only', hot:[2]},
          {type:'line', data:R.fit3, s:3, n:3, w:1.4, step:true, label:'ajuste (8 folhas)', hot:[3]},
          {type:'hline', y:R.ymax, s:4, n:4},
          {type:'text', x:14, y:R.ymax + 2.4, a:'start', s:4, n:4, text:'teto: máx. do treino'},
          {type:'vline', x:T - .5, s:4, n:4, text:'origem', a:'end'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, step:true, label:'árvore', hot:[4]},
          {type:'line', data:R.fcH, x0:T, s:5, n:5, w:2.3, label:'híbrido', hot:[5]}
        ]},
        {h:.34, ylabel:'erro $y-ŷ$', zero:true, layers:[
          {type:'bars', data:R.y.map((v, t) => t >= 12 && t < T ? v - R.fit3[t] : null), s:3, n:3, wf:.7},
          {type:'bars', data:R.test.map((v, i) => v - R.fc[i]), x0:T, s:4, n:4, wf:.7},
          {type:'line', data:R.test.map((v, i) => v - R.fcH[i]), x0:T, s:5, n:5, w:1.8}
        ]}
      ],
      readouts:[
        {label:'1º corte: SSE', v:-100 * R.rootGain, dec:0, suf:'%', s:1, n:1},
        {label:'MAE árvore', v:R.mae, dec:2, s:4},
        {label:'MAE híbrido', v:R.maeH, dec:2, s:5}
      ]
    };
  }
});

/* ===================================================================
   RANDOM FOREST — bootstrap, sorteio de atributos e média
   =================================================================== */
LAB.add({
  id:'rf', ord:20, tipo:'ml', fam:'tree', apps:['demanda','escala','operacoes'], topics:['random_forest'],
  name:'Random Forest — floresta de árvores decorrelacionadas',
  title:'Bootstrap das linhas, sorteio de atributos a cada corte, média das árvores e a dispersão entre elas',
  oque:'Média de muitas árvores profundas, cada uma treinada numa **amostra bootstrap** das linhas e com um **subconjunto aleatório de atributos** a cada corte. A aleatoriedade decorrelaciona as árvores e derruba a variância.',
  quando:'Baseline robusto e quase sem tuning para dados tabulares com lags, janelas e calendário; interações e não linearidades; importâncias de atributos.',
  limite:'Não extrapola tendência (média de folhas); o erro out-of-bag fica otimista com janelas sobrepostas; a dispersão entre árvores mede a incerteza do modelo, não o ruído da série.',
  exec:'real',
  execNote:'Série mensal sintética com tendência fraca. 30 árvores (profundidade 5, mínimo de 3 por folha), cada uma numa amostra bootstrap das 108 linhas e com 2 dos 5 atributos sorteados a cada corte. A previsão de 24 meses é recursiva com a média da floresta; a faixa é o intervalo P10–P90 das 30 árvores em cada mês.',
  summary:'Cada árvore vê uma reamostragem diferente das linhas e só alguns atributos por corte; a média das 30 é estável, e a dispersão entre elas mostra onde o modelo está inseguro.',
  run(){
    const N = 144, H = 24, T = N - H, B = 30, mtry = 2;
    const y = M.series({n:N, m:12, level:120, trend:.06, amp:14, amp2:.45, noise:3, phi:.7, seed:33});
    const feat = (a, t) => [a[t - 1], a[t - 2], a[t - 12], (a[t - 1] + a[t - 2] + a[t - 3]) / 3, t % 12 + 1];
    const rows = M.range(T - 12, 12), X = rows.map(t => feat(y, t)), Y = rows.map(t => y[t]), n = rows.length;
    const order = M.range(5).map(j => M.range(n).sort((a, b) => X[a][j] - X[b][j]));
    const r = M.rng(7), trees = [];
    for (let b = 0; b < B; b++){ const bs = M.range(n).map(() => Math.floor(r() * n)); trees.push(cart(X, Y, bs, {depth:5, minLeaf:3, mtry, rng:r, order})); }
    const oob = M.range(n).map(i => { const ps = trees.filter(t => t.w[i] === 0).map(t => tpred(t.root, X[i])); return ps.length ? M.mean(ps) : null; });
    const ok = M.range(n).filter(i => oob[i] != null), maeOOB = M.mean(ok.map(i => Math.abs(Y[i] - oob[i])));
    const a = y.slice(0, T), P = [];
    for (let h = 0; h < H; h++){ const ps = trees.map(t => tpred(t.root, feat(a, T + h))); P.push(ps); a.push(M.mean(ps)); }
    const fc = P.map(M.mean), lo = P.map(ps => M.quantile(ps, .1)), hi = P.map(ps => M.quantile(ps, .9)), test = y.slice(T);
    const single = trees.map(t => { const a2 = y.slice(0, T); for (let h = 0; h < H; h++) a2.push(tpred(t.root, feat(a2, T + h))); return M.mae(a2.slice(T), test); });
    const sdTr = M.range(n).map(i => M.sd(trees.map(t => tpred(t.root, X[i]))));
    const imp = M.range(5).map(j => M.sum(trees.map(t => t.imp[j]))), is = M.sum(imp);
    const sn = M.range(H).map(h => y[T - 12 + (h % 12)]);
    return {N, H, T, B, mtry, y, n, rows, trees:trees.slice(0, 4).map(t => ({j:t.root.j, s:t.root.s, cand:t.root.cand, counts:M.range(36).map(i => t.w[i]), leaves:leaves(t.root)})),
      uniq:M.mean(trees.map(t => Array.from(t.w).filter(v => v > 0).length / n)), oob:y.map((_, t) => t >= 12 && t < T ? oob[t - 12] : null), maeOOB,
      P, fc, lo, hi, sdF:P.map(ps => M.sd(ps)), sdTr, test, sn, mae:M.mae(fc, test), maeTree:M.mean(single), maeN:M.mae(sn, test),
      cover:M.mean(test.map((v, i) => v >= lo[i] && v <= hi[i] ? 1 : 0)), imp:imp.map(v => v / is), counts1:Array.from(trees[0].w),
      names:['$y_{t-1}$', '$y_{t-2}$', '$y_{t-12}$', '$ȳ_3$', 'mês'], gridV:M.range(10).map(i => { const k = n - 10 + i; return [...X[k].map((v, j) => j === 4 ? v / 12 : clamp((v - 95) / 55, 0, 1)), clamp((Y[k] - 95) / 55, 0, 1)]; })};
  },
  steps:[
    {t:'Tabela', d:'lags, média, mês', cap:'A série vira uma tabela com cinco atributos: os dois meses anteriores, o mesmo mês do ano anterior, a média dos últimos três meses e o número do mês.',
     live:R => `${R.n}\\text{ linhas}\\times5\\text{ atributos};\\quad\\mathbf x_T=[${tn(R.y[R.T - 1], 1)},\\,${tn(R.y[R.T - 2], 1)},\\,${tn(R.y[R.T - 12], 1)},\\dots]`},
    {t:'Bootstrap', d:'linhas com reposição', cap:'Cada árvore recebe uma amostra do mesmo tamanho, sorteada com reposição: algumas linhas entram duas ou três vezes, cerca de um terço fica de fora (out-of-bag).',
     live:R => `\\text{linhas distintas por árvore: }${tn(100 * R.uniq, 0)}\\%\\;(\\approx 1-e^{-1}=63\\%)`},
    {t:'Árvores', d:'2 de 5 atributos por corte', cap:'A cada corte, a árvore só pode escolher entre dois atributos sorteados. Árvores diferentes começam por cortes diferentes: é isso que as decorrelaciona.',
     live:R => `\\text{raízes: }${R.trees.map(t => R.names[t.j].replace(/\$/g, '').replace('mês', '\\text{mês}')).join(',\\;')}\\quad(m_{\\text{try}}=${R.mtry})`},
    {t:'Média', d:'$\\frac1B\\sum_b T_b$', cap:'A floresta prevê a média das 30 árvores. Cada árvore sozinha é instável; a média é bem mais precisa, como mostra o erro no teste.',
     live:R => `\\text{MAE: 1 árvore (média)}=${tn(R.maeTree, 2)}\\;\\to\\;\\text{floresta}=${tn(R.mae, 2)}\\quad(\\text{OOB}=${tn(R.maeOOB, 2)})`},
    {t:'Dispersão', d:'P10–P90 entre árvores', cap:'A discordância entre as árvores vira uma faixa P10–P90. Ela mede a incerteza do modelo, não o ruído da série: a cobertura real costuma ficar abaixo do nominal.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)}\\;[${tn(R.lo[0], 1)};\\,${tn(R.hi[0], 1)}]_{\\text{P10–P90}}\\quad\\text{cobertura no teste}=${tn(100 * R.cover, 0)}\\%`}
  ],
  live:R => `\\text{MAE}_{\\text{RF}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{1 árvore}}=${tn(R.maeTree, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}`,
  formula:[
    [[0, '\\mathbf x_t=[y_{t-1},y_{t-2},y_{t-12},\\bar y_3,\\text{mês}]'], '\\quad', [1, '\\mathcal D^*_b\\sim\\text{bootstrap}(\\mathcal D)'], '\\quad', [2, 'T_b=\\text{CART}(\\mathcal D^*_b;\\,m_{\\text{try}}=2)']],
    [[3, '\\hat f_{\\text{RF}}(\\mathbf x)=\\tfrac1B\\textstyle\\sum_{b=1}^{B}T_b(\\mathbf x)'], '\\quad', [4, '\\operatorname{Var}=\\rho\\sigma^2+\\tfrac{1-\\rho}{B}\\sigma^2']]
  ],
  diagram(K, R){
    const T = R.T, lc = [46, 104, 162, 220];
    const tail = R.y.slice(T - 24, T), [ga, gb] = ext([...tail, ...R.lo, ...R.hi, ...R.fc]), gx = {lo:ga - 2, hi:gb + 2}, fb = {x:598, y:48, w:66, h:90, ...gx};
    const p1 = R.P[0], [qa, qb] = ext(p1), qx = v => 540 + (v - qa) / ((qb - qa) || 1) * 118;
    const lanes = R.trees.map((t, b) => {
      const y0 = lc[b];
      return K.txt(150, y0 - 17, `$D^*_${b + 1}$`, {c:'tm', a:'start', s:1})
        + K.bars({x:150, y:y0 - 11, w:96, h:24, data:t.counts, lo:0, hi:4, s:1, n:1, gap:.25})
        + K.edge([[112, 93], [130, 93], [130, y0], [146, y0]], {s:1})
        + K.edge([[248, y0], [266, y0]], {s:2})
        + K.tree({x:272, y:y0 - 15, w:62, h:30, depth:2, s:2, n:2})
        + K.txt(344, y0 - 5, `{${t.cand.map(j => R.names[j]).join(', ')}}`, {c:'tm', a:'start', s:2})
        + K.txt(344, y0 + 13, `${R.names[t.j]} ≤ ${nf(t.s, 1)}`, {c:'tmb', a:'start', s:2, n:2});
    }).join('');
    return `
      ${K.txt(60, 30, 'tabela $(x_t,y_t)$', {c:'t2', s:0})}
      ${box({x:8, y:38, w:104, h:110, s:0, n:0})}
      ${K.grid({x:16, y:46, vals:R.gridV, cw:15, ch:9.6, s:0, n:0})}
      ${K.txt(60, 164, `${R.n} linhas × 5`, {c:'tm', s:0})}
      ${lanes}
      ${K.txt(300, 262, `⋯ B = ${R.B} árvores`, {c:'tmb', s:2, n:2})}
      ${K.links(lc.map(v => [464, v]), [[490, 133]], {s:3, n:3, r:.01})}
      ${K.op({x:502, y:133, t:'Σ', s:3, n:3})}
      ${K.txt(502, 112, '÷B', {c:'tmb', s:3, n:3})}
      ${K.edge([[514, 133], [530, 133]], {s:3})}
      ${K.txt(601, 30, 'média e faixa P10–P90', {c:'t2', s:3})}
      ${box({x:530, y:38, w:142, h:110, s:3, n:3, badge:false})}
      ${K.spark({x:538, y:48, w:60, h:90, data:tail, lo:gx.lo, hi:gx.hi, s:3, n:0, hot:[]})}
      ${bandEl(bandPath(R.lo, R.hi, fb), 4, 4, .22)}
      ${dotsIn(K, R.test, fb, {s:4, r:1.3})}
      ${K.curve(K.sv(R.fc, fb), {s:3, n:3})}
      ${K.line(598, 44, 598, 142, {s:3, c:'dsh'})}
      ${K.edge([[502, 145], [502, 214], [530, 214]], {s:4})}
      ${K.txt(601, 172, 'as 30 árvores em $T+1$', {c:'t2', s:4})}
      ${box({x:530, y:180, w:142, h:76, s:4, n:4})}
      ${K.line(540, 220, 658, 220, {s:4})}
      ${p1.map((v, b) => K.circle(f1(qx(v)), 200 + (b % 3) * 7, 2.6, {s:4, n:4, c:b % 2 ? '' : 'solid'})).join('')}
      ${K.line(f1(qx(R.fc[0])), 190, f1(qx(R.fc[0])), 226, {s:4, n:3, hot:[4]})}
      ${K.line(f1(qx(R.lo[0])), 224, f1(qx(R.hi[0])), 224, {s:4, n:4, hot:[4]})}
      ${K.txt(538, 244, `P10 ${nf(R.lo[0], 1)}`, {c:'tm', a:'start', s:4})}
      ${K.txt(664, 244, `P90 ${nf(R.hi[0], 1)}`, {c:'tm', a:'end', s:4})}
      ${K.txt(601, 276, 'Var = ρσ² + (1−ρ)σ²/B', {c:'tm', s:4, n:4, hot:[4]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 48;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:[0, 12, 24, 36, 48, 60, 71].map(v => [x0 + v, v === 48 ? 'origem' : v < 48 ? '−' + (48 - v) : '+' + (v - 47)]),
      panels:[
        {h:.66, ylabel:'demanda (unid.)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          ...M.range(R.B).map(b => ({type:'line', data:R.P.map(ps => ps[b]), x0:T, s:2, n:2, w:.8, c:'thin ghost', label:b ? undefined : 'árvores'})),
          {type:'line', data:R.oob.slice(x0, T), x0, s:3, n:3, w:1.2, label:'ajuste OOB'},
          {type:'band', lo:R.lo, hi:R.hi, x0:T, s:4, n:4, op:.2, label:'P10–P90'},
          {type:'vline', x:T - .5, s:3, n:3, text:'origem', a:'end'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:3, n:3, w:2.3, label:'média (RF)', hot:[3]},
          {type:'scan', data:R.fc, x0:T, s:3, n:3}
        ]},
        {h:.34, ylabel:'bootstrap · dispersão', zero:true, layers:[
          {type:'stems', data:R.counts1.slice(R.n - 36), x0:T - 36, s:1, n:1, c:'only'},
          {type:'bars', data:R.sdTr.slice(R.n - 48), x0, s:4, n:2, wf:.6, label:'desvio entre árvores'},
          {type:'bars', data:R.sdF, x0:T, s:4, n:4, wf:.6}
        ]}
      ],
      readouts:[
        {label:'MAE 1 árvore', v:R.maeTree, dec:2, s:3, n:2},
        {label:'MAE floresta', v:R.mae, dec:2, s:3, n:3},
        {label:'cobertura', v:100 * R.cover, dec:0, suf:'%', s:4, n:4}
      ]
    };
  }
});

/* ===================================================================
   GRADIENT BOOSTING — cada árvore ajusta o resíduo (estilo XGBoost)
   =================================================================== */
LAB.add({
  id:'gbm', ord:30, tipo:'ml', fam:'tree', apps:['energia','demanda','escala'], topics:['gbm'],
  name:'Gradient boosting — árvores sobre o resíduo',
  title:'Estilo XGBoost: cada árvore rasa ajusta o resíduo do conjunto, entra na soma com passo η e a perda cai a cada iteração',
  oque:'O modelo é uma soma de árvores rasas construída em etapas: cada nova árvore ajusta o **gradiente negativo** da perda (na perda quadrática, o resíduo) e entra com um passo pequeno $\\eta$. As folhas usam o peso regularizado $w^*=G/(H+\\lambda)$ do XGBoost.',
  quando:'O padrão da previsão tabular: lags, janelas, calendário e exógenas, muitas séries (modelo global), objetivos adequados ao alvo (Tweedie, quantil).',
  limite:'Não extrapola tendência, depende da engenharia de atributos e sobreajusta com iterações demais: o número de árvores deve vir de validação temporal (early stopping).',
  exec:'real',
  execNote:'Carga horária sintética, 21 dias de treino. Atributos: lags de 1, 2, 24 e 168 h, hora e fim de semana. 80 árvores de profundidade 3 construídas aqui sobre o resíduo, com η = 0,15, λ = 1 e mínimo de 5 por folha. O painel inferior usa o eixo de iterações; a perda de teste é a de 1 passo (lags reais) nas 24 h finais. Previsão das 24 h recursiva.',
  summary:'Parte-se da média; cada árvore aprende o que o conjunto ainda erra e entra com passo η; a perda de treino cai a cada iteração, e a previsão de 24 h volta, hora a hora, à defasagem de 1 h.',
  run(){
    const N = 24 * 29, H = 24, T = N - H, y = carga(N, 4), Mx = 80, eta = .15, lam = 1;
    const feat = (a, t) => [a[t - 1], a[t - 2], a[t - 24], a[t - 168], t % 24, fds(t)];
    const rows = M.range(T - 168, 168), X = rows.map(t => feat(y, t)), Y = rows.map(t => y[t]), n = rows.length;
    const order = M.range(6).map(j => M.range(n).sort((a, b) => X[a][j] - X[b][j]));
    const Xt = M.range(H).map(h => feat(y, T + h)), Yt = y.slice(T);
    const F0 = M.mean(Y); let F = Y.map(() => F0), Ft = Xt.map(() => F0);
    const mse = (A, B) => M.mean(A.map((v, i) => (v - B[i]) ** 2));
    const lossTr = [mse(Y, F)], lossTe = [mse(Yt, Ft)], trees = [], snaps = {}, samp = M.range(12).map(i => n - 36 + 3 * i), res = {};
    for (let m = 1; m <= Mx; m++){
      const r = Y.map((v, i) => v - F[i]);
      if (m <= 2 || m === Mx) res[m] = samp.map(i => r[i]);
      const tr = cart(X, r, M.range(n), {depth:3, minLeaf:5, lambda:lam, order}); trees.push(tr.root);
      F = F.map((v, i) => v + eta * tpred(tr.root, X[i])); Ft = Ft.map((v, i) => v + eta * tpred(tr.root, Xt[i]));
      lossTr.push(mse(Y, F)); lossTe.push(mse(Yt, Ft));
      if ([1, 5, Mx].includes(m)) snaps[m] = F.slice(n - 72);
    }
    const pred = x => F0 + eta * M.sum(trees.map(t => tpred(t, x)));
    const a = y.slice(0, T); for (let h = 0; h < H; h++) a.push(pred(feat(a, T + h)));
    const fc = a.slice(T), sw = y.slice(T - 168, T - 168 + H);
    const best = lossTe.indexOf(Math.min(...lossTe));
    return {N, H, T, y, n, Mx, eta, lam, F0, lossTr, lossTe, best, res, snaps, fc, test:Yt, sw, mae:M.mae(fc, Yt), maeN:M.mae(sw, Yt),
      leaf1:leaves(trees[0]), r1:Math.sqrt(lossTr[0]), rM:Math.sqrt(lossTr[Mx])};
  },
  steps:[
    {t:'Atributos', d:'lags · calendário', cap:'O tempo vira colunas: defasagens de 1, 2, 24 e 168 horas, a hora do dia e o indicador de fim de semana. O modelo não tem memória própria: tudo o que sabe do passado está nessas colunas.',
     live:R => `${R.n}\\text{ linhas}\\times6\\text{ atributos:}\\;[y_{t-1},y_{t-2},y_{t-24},y_{t-168},\\text{hora},\\text{fds}]`},
    {t:'Resíduo', d:'$r=y-F_{m-1}$', cap:'O ponto de partida é a média do treino. Na perda quadrática, o gradiente negativo é o próprio resíduo: o que o conjunto atual ainda erra em cada linha.',
     live:R => `F_0=\\bar y=${tn(R.F0, 1)}\\;\\Rightarrow\\;\\text{RMSE}(r_1)=${tn(R.r1, 2)}`},
    {t:'Árvore', d:'ajusta o resíduo', cap:'Uma árvore rasa (profundidade 3) é ajustada ao resíduo. O ganho de cada corte e o valor de cada folha usam somas de gradientes regularizadas por λ, como no XGBoost.',
     live:R => `h_1:\\;${R.leaf1}\\text{ folhas},\\;w_j^*=\\dfrac{\\sum_{i\\in j}r_i}{n_j+\\lambda},\\;\\lambda=${tn(R.lam, 0)}`},
    {t:'Soma com passo', d:'$F_m=F_{m-1}+\\eta h_m$', cap:'Cada árvore entra na soma com passo η = 0,15: correções pequenas e muitas árvores. A perda de treino cai a cada iteração; a de teste cai e se estabiliza.',
     live:R => `\\text{RMSE}_{\\text{treino}}:\\;${tn(Math.sqrt(R.lossTr[0]), 2)}\\to${tn(Math.sqrt(R.lossTr[R.Mx]), 2)}\\quad\\text{RMSE}_{\\text{teste}}^{\\min}=${tn(Math.sqrt(R.lossTe[R.best]), 2)}\\text{ em }m=${R.best}`},
    {t:'Recursão', d:'24 h, hora a hora', cap:'Para cobrir o dia seguinte, a previsão de cada hora vira a defasagem de 1 hora da hora seguinte; as defasagens de 24 e 168 h continuam vindo do histórico real.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;(\\text{semana passada: }${tn(R.maeN, 2)})`}
  ],
  live:R => `\\text{MAE}_{\\text{GBM}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{semana passada}}=${tn(R.maeN, 2)}\\quad M=${R.Mx},\\;\\eta=${tn(R.eta, 2)}`,
  formula:[
    [[0, '\\mathbf x_t=[y_{t-1},y_{t-2},y_{t-24},y_{t-168},\\text{hora},\\text{fds}]'], '\\quad', [1, 'r_{t,m}=-\\dfrac{\\partial\\ell}{\\partial F}=y_t-F_{m-1}(\\mathbf x_t)']],
    [[2, 'h_m=\\arg\\min_h\\textstyle\\sum_t(r_{t,m}-h(\\mathbf x_t))^2,\\;w_j^*=\\dfrac{G_j}{H_j+\\lambda}'], '\\quad', [3, 'F_m=F_{m-1}+\\eta\\,h_m'], '\\quad', [4, '\\hat y_{T+h}=F_M(\\hat y_{T+h-1},\\dots)']]
  ],
  diagram(K, R){
    const cols = [[290, 1], [400, 2], [600, R.Mx]], A = Math.max(...R.res[1].map(Math.abs)) * 1.05;
    return `
      ${K.plate({x:8, y:18, w:150, h:186, label:'atributos X', s:0})}
      ${K.txt(18, 48, 'defasagens (h)', {c:'tm', a:'start', s:0})}
      ${['1', '2', '24', '168'].map((t, i) => cell(K, 18 + 33 * i, 54, 30, t, {s:0, n:0, hot:[0]})).join('')}
      ${K.txt(18, 96, 'calendário', {c:'tm', a:'start', s:0})}
      ${['hora', 'fds'].map((t, i) => cell(K, 18 + 66 * i, 102, 63, t, {s:0, n:0, hot:[0]})).join('')}
      ${K.txt(18, 144, 'alvo', {c:'tm', a:'start', s:0})}
      ${cell(K, 18, 150, 63, '$y_t$', {s:0, col:'#14202b'})}
      ${K.txt(83, 192, `${R.n} linhas (21 dias)`, {c:'tm', s:0})}
      ${K.edge([[158, 114], [176, 114]], {s:1})}
      ${box({x:176, y:92, w:62, h:44, t:'$F_0$', sub:`= ${nf(R.F0, 1)}`, s:1, n:1})}
      ${K.edge([[238, 134], [252, 134]], {s:1})}
      ${cols.map(([cx, m], i) => K.txt(cx, 34, `$T_{${m}}$`, {c:'tmb', s:2, n:2})
        + K.tree({x:cx - 34, y:44, w:68, h:44, depth:3, s:2, n:2})
        + K.line(cx - 38, 134, cx + 38, 134, {s:i ? 2 : 1, c:'dsh'})
        + K.bars({x:cx - 38, y:112, w:76, h:44, data:R.res[m], lo:-A, hi:A, signed:true, s:i ? 2 : 1, n:1, gap:.3})
        + K.txt(cx, 172, `$r_{${m}}$`, {c:'tm', s:i ? 2 : 1})).join('')}
      ${K.txt(500, 72, '⋯', {c:'t1', s:2})}
      ${K.txt(500, 138, '⋯', {c:'t1', s:2})}
      ${K.txt(445, 194, 'folhas: $w_j=G_j/(H_j+λ)$ · resíduo cada vez menor', {c:'tm', s:2, n:2, hot:[2]})}
      ${cols.map(([cx]) => K.edge([[cx, 180], [cx, 222]], {s:3, noarrow:true, flow:false})).join('')}
      ${K.edge([[290, 222], [628, 222]], {s:3})}
      ${cols.map(([cx, m]) => K.txt(cx + 5, 214, `η·$T_{${m}}$`, {c:'tm', a:'start', s:3, n:3, hot:[3]})).join('')}
      ${K.txt(500, 214, `η = ${nf(R.eta, 2)}`, {c:'tmb', s:3, n:3})}
      ${K.op({x:640, y:222, t:'Σ', s:3, n:3})}
      ${K.edge([[640, 234], [640, 246]], {s:4})}
      ${box({x:592, y:246, w:80, h:42, t:'$ŷ(x)$', sub:'$F_0+ηΣT_m$', s:4, n:4})}
      ${K.edge([[592, 267], [83, 267], [83, 204]], {s:4, n:4})}
      ${K.txt(330, 286, 'ŷ(h) vira $y_{t-1}$ da hora h+1', {c:'tm', s:4, n:4, hot:[4]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 72, x1 = R.N - 1, XM = m => x0 + m / R.Mx * (x1 - x0), tr = R.y.slice(x0, T);
    const [la, lb] = ext([...tr, ...R.fc, ...R.test, ...R.sw, ...R.snaps[1]]);
    return {
      W:520, H:300, x:[x0, x1], xlabel:'iteração m do boosting (eixo do painel inferior)',
      xticks:[0, 20, 40, 60, 80].map(m => [XM(m), 'm = ' + m]),
      panels:[
        {h:.62, y:[la - 4, lb + 4], ylabel:'carga (MW)', layers:[
          ...[-48, -24].map(v => ({type:'vline', x:T + v - .5, s:0, col:'#9aa5b1', text:v + ' h'})),
          {type:'line', data:tr, x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'hline', y:R.F0, s:1, n:1, text:'$F_0$', c:'only'},
          {type:'line', data:R.snaps[1], x0, s:2, n:2, w:1.4, c:'only', hot:[2]},
          {type:'line', data:R.snaps[5], x0, s:3, n:3, w:1.2, c:'only'},
          {type:'line', data:R.snaps[R.Mx], x0, s:3, n:3, w:1.3, label:'$F_{80}$ (treino)'},
          {type:'vline', x:T - .5, s:4, n:4, text:'origem'},
          {type:'line', data:R.sw, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'semana passada'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:1.9, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, label:'GBM', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.38, ylabel:'RMSE por iteração', layers:[
          {type:'line', pts:R.lossTe.map((v, m) => [XM(m), Math.sqrt(v)]), s:3, n:4, w:1.6, dash:true, label:'teste (1 passo)'},
          {type:'line', pts:R.lossTr.map((v, m) => [XM(m), Math.sqrt(v)]), s:3, n:3, w:2.2, label:'treino', hot:[3]}
        ]}
      ],
      readouts:[
        {label:'RMSE treino', v:Math.sqrt(R.lossTr[R.Mx]), dec:2, s:3, n:3},
        {label:'MAE GBM', v:R.mae, dec:2, s:4},
        {label:'MAE semana', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   ESTRATÉGIAS MULTI-STEP — recursiva × direta × MIMO
   =================================================================== */
LAB.add({
  id:'multistep', ord:10, tipo:'ml', fam:'strat', apps:['planejamento','demanda','energia'], topics:['multistep'],
  name:'Estratégias multi-step — recursiva, direta e MIMO',
  title:'O mesmo modelo base, três maneiras de prever 12 passos: realimentar, treinar um modelo por horizonte ou emitir o vetor inteiro',
  oque:'Prever $H$ passos com um modelo de um passo exige uma estratégia: **recursiva** (um modelo, as previsões realimentam a janela), **direta** (um modelo $f_h$ por horizonte) ou **MIMO** (um único modelo com saída vetorial).',
  quando:'Sempre que o horizonte passa de um passo. A recursiva é barata e coerente; a direta resiste a erro de especificação; a MIMO preserva a forma da trajetória entre horizontes.',
  limite:'Recursiva acumula erro; direta custa $H$ ajustes e ignora a dependência entre horizontes; MIMO impõe a mesma estrutura a todos os horizontes. Avalie sempre o erro por horizonte.',
  exec:'real',
  execNote:'Série mensal sintética. Modelo base em todas as estratégias: árvore CART (profundidade 4, mínimo de 5 por folha) sobre 12 lags e o mês. Recursiva: 1 árvore; direta: 12 árvores; MIMO: 1 árvore multi-saída (corte que minimiza o SSE somado dos 12 horizontes, folha = vetor médio). Erro por horizonte: média em 24 origens rolantes, sem reajuste.',
  summary:'Com o mesmo modelo base, a recursiva realimenta as próprias previsões, a direta treina um modelo por horizonte e a MIMO devolve a trajetória inteira; o erro por horizonte, em 24 origens, mostra o custo de cada escolha.',
  run(){
    const N = 168, H = 12, L = 12, T0 = 120, nO = 24, oS = 132;
    const y = M.series({n:N, m:12, level:100, trend:.05, amp:12, amp2:.45, noise:1.5, phi:.8, seed:47});
    const feat = (a, t) => [...M.range(L, 1).map(k => a[t - k]), t % 12 + 1];
    const opt = {depth:4, minLeaf:5};
    const r1 = M.range(T0 - L, L), fR = cart(r1.map(t => feat(y, t)), r1.map(t => y[t]), M.range(r1.length), opt).root;
    const fD = M.range(H).map(h => { const rr = M.range(T0 - L - h, L); return cart(rr.map(t => feat(y, t)), rr.map(t => y[t + h]), M.range(rr.length), opt).root; });
    const rM = M.range(T0 - L - H + 1, L), fM = cart(rM.map(t => feat(y, t)), rM.map(t => y.slice(t, t + H)), M.range(rM.length), opt).root;
    const fcR = o => { const a = y.slice(0, o); for (let h = 0; h < H; h++) a.push(tpred(fR, feat(a, o + h))); return a.slice(o); };
    const fcD = o => fD.map(f => tpred(f, feat(y, o))), fcM = o => tpred(fM, feat(y, o)), fcN = o => M.range(H).map(h => y[o + h - 12]);
    const origins = M.range(nO, T0);
    const err = fn => { const E = M.range(H).map(() => []); origins.forEach(o => fn(o).forEach((v, h) => E[h].push(Math.abs(y[o + h] - v)))); return E.map(M.mean); };
    const eR = err(fcR), eD = err(fcD), eM = err(fcM), eN = err(fcN);
    return {N, H, L, T0, nO, oS, y, eR, eD, eM, eN, mR:M.mean(eR), mD:M.mean(eD), mM:M.mean(eM), mN:M.mean(eN),
      sR:fcR(oS), sD:fcD(oS), sM:fcM(oS), real:y.slice(oS, oS + H), win:y.slice(oS - L, oS), nTr:[r1.length, M.range(T0 - L - H + 1).length, rM.length]};
  },
  steps:[
    {t:'Janela e base', d:'CART sobre 12 lags', cap:'As três estratégias usam o mesmo modelo base, uma árvore de regressão sobre as 12 últimas observações e o mês. Muda apenas a forma de cobrir os 12 passos.',
     live:R => `\\mathbf x_t=(y_{t-1},\\dots,y_{t-12},\\text{mês});\\quad\\text{origem }t=${R.oS}:\\;y_{t-1}=${tn(R.y[R.oS - 1], 1)}`},
    {t:'Recursiva', d:'1 modelo realimentado', cap:'Um único modelo de 1 passo é aplicado 12 vezes; cada previsão entra na janela do passo seguinte. É barata e coerente, mas o erro de um passo contamina os seguintes.',
     live:R => `\\hat y_{t+h}=f(\\hat y_{t+h-1},\\dots,y_t,\\dots):\\;\\text{MAE}(1)=${tn(R.eR[0], 2)}\\to\\text{MAE}(12)=${tn(R.eR[11], 2)}`},
    {t:'Direta', d:'12 modelos', cap:'Uma árvore por horizonte, cada uma treinada com o alvo $y_{t+h}$ a partir da mesma janela. Não há realimentação, mas são 12 ajustes independentes e o modelo do horizonte 12 tem menos linhas.',
     live:R => `\\hat y_{t+h}=f_h(\\mathbf x_t):\\;\\text{MAE}(1)=${tn(R.eD[0], 2)}\\to\\text{MAE}(12)=${tn(R.eD[11], 2)}`},
    {t:'MIMO', d:'1 modelo, vetor de saída', cap:'Uma única árvore multi-saída: o corte minimiza o erro somado dos 12 horizontes e cada folha guarda uma trajetória média inteira. A previsão sai coerente, com a forma de um ano real.',
     live:R => `[\\hat y_{t+1},\\dots,\\hat y_{t+12}]=F(\\mathbf x_t):\\;\\text{MAE}(1)=${tn(R.eM[0], 2)}\\to\\text{MAE}(12)=${tn(R.eM[11], 2)}`},
    {t:'Erro por horizonte', d:'24 origens rolantes', cap:'Cada estratégia prevê a partir de 24 origens consecutivas, sem reajuste, e o erro absoluto é medido em cada horizonte. A média por horizonte mostra onde cada estratégia ganha ou perde.',
     live:R => `\\overline{\\text{MAE}}:\\;\\text{rec.}=${tn(R.mR, 2)},\\;\\text{dir.}=${tn(R.mD, 2)},\\;\\text{MIMO}=${tn(R.mM, 2)},\\;\\text{sazonal}=${tn(R.mN, 2)}`}
  ],
  live:R => `\\overline{\\text{MAE}}_{1..12}:\\;\\text{rec.}\\;${tn(R.mR, 2)},\\;\\text{dir.}\\;${tn(R.mD, 2)},\\;\\text{MIMO}\\;${tn(R.mM, 2)},\\;\\text{sazonal}\\;${tn(R.mN, 2)}`,
  formula:[
    [[0, '\\mathbf x_t=(y_{t-1},\\dots,y_{t-12},\\text{mês})'], '\\quad', [1, '\\hat y_{t+h|t}=f(\\hat y_{t+h-1|t},\\dots,y_t,\\dots)'], '\\quad', [2, '\\hat y_{t+h|t}=f_h(\\mathbf x_t)']],
    [[3, '[\\hat y_{t+1},\\dots,\\hat y_{t+12}]=F(\\mathbf x_t)'], '\\quad', [4, '\\text{MAE}(h)=\\tfrac{1}{24}\\textstyle\\sum_{o}|y_{o+h}-\\hat y_{o+h|o}|']]
  ],
  diagram(K, R){
    const [wa, wb] = ext(R.win), all = [...R.win, ...R.real, ...R.sR, ...R.sD, ...R.sM], [ga, gb] = ext(all), gx = {lo:ga - 2, hi:gb + 2};
    const em = Math.max(...R.eR, ...R.eD, ...R.eM);
    const glyph = (y0, h, fc, e, k) => box({x:562, y:y0, w:110, h, s:k, n:k, badge:false})
      + K.spark({x:568, y:y0 + 6, w:48, h:h - 32, data:R.win, lo:gx.lo, hi:gx.hi, s:k, n:0, hot:[]})
      + dotsIn(K, R.real, {x:618, y:y0 + 6, w:48, h:h - 32, lo:gx.lo, hi:gx.hi}, {s:k, r:1.3})
      + K.curve(K.sv(fc, {x:618, y:y0 + 6, w:48, h:h - 32, lo:gx.lo, hi:gx.hi}), {s:k, n:k})
      + K.line(617, y0 + 4, 617, y0 + h - 24, {s:k, c:'dsh'})
      + K.bars({x:568, y:y0 + h - 20, w:98, h:15, data:e, lo:0, hi:em, s:4, n:k, hot:[4], gap:.3});
    const fr = (x, k, t, sub, first) => box({x, y:45, w:48, h:30, t, s:1, n:1, badge:first});
    const fd = (x, t, sub, first) => box({x, y:138, w:52, h:36, t, sub, s:2, n:2, badge:first});
    const mz = R.sM, [ma, mb] = ext(mz);
    return `
      ${K.txt(58, 112, 'janela $y_{t-12…t-1}$', {c:'t2', s:0})}
      ${box({x:8, y:120, w:100, h:70, s:0, n:0})}
      ${K.bars({x:14, y:128, w:88, h:54, data:R.win, lo:wa - 6, hi:wb + 2, s:0, n:0})}
      ${box({x:8, y:214, w:100, h:60, t:'base: CART', sub:['prof. 4 · mín. 5', '12 lags + mês'], s:0, n:0, badge:false})}
      ${K.plate({x:132, y:12, w:418, h:84, label:'recursiva · 1 modelo realimentado', s:1, n:1, c:'tint'})}
      ${K.plate({x:132, y:104, w:418, h:96, label:'direta · 1 modelo por horizonte', s:2, n:2, c:'tint'})}
      ${K.plate({x:132, y:208, w:418, h:84, label:'MIMO · 1 modelo, saída vetorial', s:3, n:3, c:'tint'})}
      ${K.edge([[108, 155], [120, 155], [120, 60], [146, 60]], {s:1})}
      ${K.edge([[108, 155], [140, 155], [140, 128], [148, 128]], {s:2, noarrow:true})}
      ${K.edge([[108, 155], [120, 155], [120, 250], [146, 250]], {s:3})}
      ${fr(146, 1, '$f$', '', true)}${fr(236, 1, '$f$', '', false)}${fr(326, 1, '$f$', '', false)}
      ${K.edge([[194, 60], [236, 60]], {s:1, lbl:'$ŷ_{t+1}$', lp:[215, 53]})}
      ${K.edge([[284, 60], [326, 60]], {s:1, lbl:'$ŷ_{t+2}$', lp:[305, 53]})}
      ${K.edge([[374, 60], [562, 60]], {s:1, lbl:'$ŷ_{t+3}$ ⋯ $ŷ_{t+12}$', lp:[440, 53]})}
      ${K.txt(286, 89, 'cada $ŷ$ entra na janela do passo seguinte', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[148, 128], [432, 128]], {s:2, noarrow:true, flow:false})}
      ${[176, 240, 304, 406].map(x => K.edge([[x, 128], [x, 138]], {s:2, flow:false})).join('')}
      ${fd(150, '$f_1$', '$ŷ_{t+1}$', true)}${fd(214, '$f_2$', '$ŷ_{t+2}$', false)}${fd(278, '$f_3$', '$ŷ_{t+3}$', false)}${fd(380, '$f_{12}$', '$ŷ_{t+12}$', false)}
      ${K.txt(355, 160, '⋯', {c:'t1', s:2})}
      ${[176, 240, 304, 406].map(x => K.edge([[x, 174], [x, 186]], {s:2, noarrow:true, flow:false})).join('')}
      ${K.edge([[176, 186], [562, 186]], {s:2})}
      ${box({x:146, y:228, w:122, h:44, t:'$F$ multi-saída', sub:'folha = vetor de 12', s:3, n:3})}
      ${K.edge([[268, 250], [290, 250]], {s:3})}
      ${K.grid({x:292, y:240, vals:[mz.map(v => .15 + .85 * (v - ma) / ((mb - ma) || 1))], cw:18, ch:20, s:3, n:3})}
      ${K.txt(400, 278, '$[ŷ_{t+1},…,ŷ_{t+12}]$ de uma vez', {c:'tm', s:3})}
      ${K.edge([[508, 250], [562, 250]], {s:3})}
      ${glyph(16, 76, R.sR, R.eR, 1)}
      ${glyph(110, 88, R.sD, R.eD, 2)}
      ${glyph(214, 76, R.sM, R.eM, 3)}`;
  },
  chart(R){
    const H = R.H, hs = M.range(H, 1), hist = R.y.slice(R.oS - 7, R.oS);
    return {
      W:520, H:300, x:[-6, H], xlabel:'meses em relação à origem (h)',
      xticks:[[-6, '−6'], [-3, '−3'], [0, '0'], [1, '1'], [3, '3'], [6, '6'], [9, '9'], [12, '12']],
      panels:[
        {h:.6, ylabel:`origem t = ${R.oS}`, layers:[
          {type:'line', pts:hist.map((v, i) => [i - 6, v]), s:0, n:0, c:'obs', label:'observado'},
          {type:'vline', x:.5, s:0, n:0, text:'origem', a:'end'},
          {type:'dots', pts:R.real.map((v, i) => [i + 1, v]), s:1, c:'obs', r:2.2, label:'real'},
          {type:'line', pts:R.sR.map((v, i) => [i + 1, v]), s:1, n:1, w:2.1, label:'recursiva', hot:[1]},
          {type:'line', pts:R.sD.map((v, i) => [i + 1, v]), s:2, n:2, w:2.1, label:'direta', hot:[2]},
          {type:'line', pts:R.sM.map((v, i) => [i + 1, v]), s:3, n:3, w:2.1, label:'MIMO', hot:[3]}
        ]},
        {h:.4, ylabel:'MAE(h), 24 origens', layers:[
          {type:'text', x:-3, y:(Math.max(...R.eR, ...R.eD, ...R.eM) + Math.min(...R.eR, ...R.eD, ...R.eM)) / 2, s:4, n:4, text:'erro médio por horizonte →'},
          {type:'line', pts:hs.map((h, i) => [h, R.eN[i]]), s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'line', pts:hs.map((h, i) => [h, R.eR[i]]), s:1, n:1, w:1.8, hot:[1, 4]},
          {type:'dots', pts:hs.map((h, i) => [h, R.eR[i]]), s:1, n:1, c:'solid', r:2},
          {type:'line', pts:hs.map((h, i) => [h, R.eD[i]]), s:2, n:2, w:1.8, hot:[2, 4]},
          {type:'dots', pts:hs.map((h, i) => [h, R.eD[i]]), s:2, n:2, c:'solid', r:2},
          {type:'line', pts:hs.map((h, i) => [h, R.eM[i]]), s:3, n:3, w:1.8, hot:[3, 4]},
          {type:'dots', pts:hs.map((h, i) => [h, R.eM[i]]), s:3, n:3, c:'solid', r:2}
        ]}
      ],
      readouts:[
        {label:'recursiva', v:R.mR, dec:2, s:4, n:1},
        {label:'direta', v:R.mD, dec:2, s:4, n:2},
        {label:'MIMO', v:R.mM, dec:2, s:4, n:3}
      ]
    };
  }
});

/* ===================================================================
   REGRESSÃO QUANTÍLICA — perda pinball, IRLS e cobertura
   =================================================================== */
LAB.add({
  id:'quantile', ord:10, tipo:'incerteza', fam:'unc', apps:['estoque','energia','financas'], topics:['quantile_regression'],
  name:'Regressão quantílica — perda pinball',
  title:'Três cabeças lineares, uma por quantil: a perda assimétrica faz cada uma mirar o seu τ, e a faixa abre onde a série é mais incerta',
  oque:'Em vez da média, estima-se diretamente o quantil $\\tau$ da distribuição condicional minimizando a **perda pinball** $\\rho_\\tau(u)=u(\\tau-\\mathbf 1\\{u<0\\})$: subprever custa $\\tau$ por unidade, sobreprever custa $1-\\tau$. Com $\\tau=0{,}1$ e $0{,}9$ sai um intervalo de 80%.',
  quando:'Decisões que dependem de um quantil (estoque: $\\tau^*=c_u/(c_u+c_o)$), incerteza que muda com o nível ou a estação (heterocedasticidade) e distribuições assimétricas.',
  limite:'Quantis ajustados separadamente podem se cruzar (reordene); quantis extremos têm poucos dados; a cobertura precisa ser conferida em validação temporal e pode exigir calibração conformal.',
  exec:'real',
  execNote:'Série mensal sintética com ruído assimétrico (log-normal) cuja dispersão cresce nos picos sazonais. Atributos: 1, $y_{t-12}$ e o nível médio $\\ell_{t-12}$ (média de 12 meses), conhecidos com 12 meses de antecedência, o que vale como previsão direta até 12 passos. Cada quantil é estimado aqui por IRLS (40 iterações) sobre 96 meses; teste: 24 meses.',
  summary:'A perda pinball assimétrica empurra cada cabeça para o seu quantil; com pesos que acompanham o nível sazonal, a faixa 10–90 se abre nos picos e se fecha nos vales, e a cobertura é medida no teste.',
  run(){
    const N = 144, H = 24, T = N - H, r = M.rng(21), y = [];
    for (let t = 0; t < N; t++){
      const s = 1 + .2 * Math.sin(2 * Math.PI * t / 12) + .06 * Math.cos(4 * Math.PI * t / 12), lev = (100 + .22 * t) * s;
      const sc = 1 + 10 * Math.max(0, s - .85), z = M.randn(r);
      y.push(lev + sc * (Math.exp(.6 * z) - Math.exp(.18)) / .7);
    }
    const lvl = t => M.mean(y.slice(t - 23, t - 11)), feat = t => [1, y[t - 12], lvl(t)];
    const rows = M.range(T - 24, 24), X = rows.map(feat), Y = rows.map(t => y[t]);
    const taus = [.1, .5, .9];
    const qfit = tau => {
      let b = M.ols(X, Y, 0); const loss = [];
      for (let it = 0; it < 40; it++){
        const u = Y.map((v, i) => v - M.dot(b, X[i]));
        loss.push(M.mean(u.map(v => v * (tau - (v < 0 ? 1 : 0)))));
        const w = u.map(v => (v >= 0 ? tau : 1 - tau) / Math.max(Math.abs(v), 1e-3)), A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], c = [0, 0, 0];
        X.forEach((x, i) => { for (let p = 0; p < 3; p++){ c[p] += w[i] * x[p] * Y[i]; for (let q = 0; q < 3; q++) A[p][q] += w[i] * x[p] * x[q]; } });
        b = M.solve(A, c);
      }
      const u = Y.map((v, i) => v - M.dot(b, X[i])); loss.push(M.mean(u.map(v => v * (tau - (v < 0 ? 1 : 0)))));
      return {b, loss};
    };
    const fits = taus.map(qfit), all = M.range(N - 24, 24);
    const Q = all.map(t => fits.map(f => M.dot(f.b, feat(t))).sort((a, b) => a - b));
    const q = k => y.map((_, t) => t >= 24 ? Q[t - 24][k] : null);
    const q10 = q(0), q50 = q(1), q90 = q(2), inI = t => y[t] >= q10[t] && y[t] <= q90[t] ? 1 : 0;
    const pin = (tau, a, b) => M.mean(M.range(b - a, a).map(t => { const u = y[t] - q(taus.indexOf(tau))[t]; return u * (tau - (u < 0 ? 1 : 0)); }));
    const ols = M.ols(X, Y, 0), sdR = M.sd(Y.map((v, i) => v - M.dot(ols, X[i])));
    const gIn = M.mean(M.range(H, T).map(t => { const m = M.dot(ols, feat(t)); return Math.abs(y[t] - m) <= 1.2816 * sdR ? 1 : 0; }));
    const wid = M.range(N - 24, 24).map(t => q90[t] - q10[t]);
    return {N, H, T, y, taus, fits, q10, q50, q90, covTr:M.mean(rows.map(inI)), covTe:M.mean(M.range(H, T).map(inI)),
      pinTe:taus.map(tau => pin(tau, T, N)), gIn, sdR, wMin:Math.min(...wid), wMax:Math.max(...wid), out:M.range(H, T).filter(t => !inI(t)).length};
  },
  steps:[
    {t:'Atributos', d:'conhecidos 12 meses antes', cap:'Cada quantil é uma combinação linear do intercepto, do valor do mesmo mês do ano anterior e do nível médio daquele ano. Por usar só defasagens de 12 meses ou mais, o modelo prevê até 12 passos de forma direta.',
     live:R => `\\mathbf x_t=[1,\\;y_{t-12},\\;\\ell_{t-12}]:\\;\\mathbf x_T=[1;\\;${tn(R.y[R.T - 12], 1)};\\;${tn(M.mean(R.y.slice(R.T - 23, R.T - 11)), 1)}]`},
    {t:'Perda pinball', d:'assimétrica', cap:'Para τ = 0,9, ficar abaixo do valor real custa 0,9 por unidade e ficar acima custa só 0,1: o ótimo é um valor que o real supera em apenas 10% dos casos. Com τ = 0,5, a perda é o MAE e o alvo é a mediana.',
     live:R => `\\rho_{0{,}9}(u)=\\begin{cases}0{,}9\\,u,&u\\ge0\\\\0{,}1\\,|u|,&u<0\\end{cases}\\qquad\\rho_{0{,}5}(u)=\\tfrac12|u|`},
    {t:'IRLS', d:'reponderação', cap:'A perda pinball não é diferenciável no zero; o IRLS a resolve como uma sequência de mínimos quadrados ponderados, com peso τ/|u| para resíduos positivos e (1−τ)/|u| para negativos.',
     live:R => `\\bar\\rho_{0{,}9}:\\;${tn(R.fits[2].loss[0], 3)}\\to${tn(R.fits[2].loss[40], 3)},\\quad\\hat\\beta_{0{,}9}=(${R.fits[2].b.map(v => tn(v, 2)).join(';\\,')})`},
    {t:'Quantis', d:'10 · 50 · 90', cap:'As três cabeças produzem a mediana e a faixa de 80%. Os coeficientes de $y_{t-12}$ diferem entre os quantis, por isso a faixa se alarga nos picos sazonais, onde o ruído é maior, e se estreita nos vales.',
     live:R => `\\text{largura }\\hat q_{0{,}9}-\\hat q_{0{,}1}\\in[${tn(R.wMin, 1)};\\,${tn(R.wMax, 1)}]\\quad\\hat\\beta_{y_{t-12}}:\\;${R.fits.map(f => tn(f.b[1], 2)).join(',\\,')}`},
    {t:'Cobertura', d:'meta de 80%', cap:'A fração dos valores reais que caem dentro da faixa mede a calibração. Um intervalo normal com σ constante, para comparação, erra a forma: largo demais nos vales e estreito demais nos picos.',
     live:R => `\\text{cobertura: treino }${tn(100 * R.covTr, 0)}\\%,\\;\\text{teste }${tn(100 * R.covTe, 0)}\\%\\quad(\\text{normal com }\\sigma\\text{ fixo: }${tn(100 * R.gIn, 0)}\\%)`}
  ],
  live:R => `\\text{cobertura 10–90 no teste}=${tn(100 * R.covTe, 0)}\\%\\quad\\bar\\rho_{0{,}1;\\,0{,}5;\\,0{,}9}:\\;${R.pinTe.map(v => tn(v, 2)).join(',\\,')}`,
  formula:[
    [[0, '\\hat q_\\tau(\\mathbf x_t)=\\mathbf x_t^\\top\\beta_\\tau'], '\\quad', [1, '\\rho_\\tau(u)=u\\,(\\tau-\\mathbf 1\\{u<0\\})'], '\\quad', [2, '\\hat\\beta_\\tau=\\arg\\min_\\beta\\textstyle\\sum_t\\rho_\\tau(y_t-\\mathbf x_t^\\top\\beta)']],
    [[3, '[\\hat q_{0{,}1},\\,\\hat q_{0{,}5},\\,\\hat q_{0{,}9}]'], '\\quad', [4, '\\text{cob}=\\tfrac1n\\textstyle\\sum_t\\mathbf 1\\{\\hat q_{0{,}1}\\le y_t\\le\\hat q_{0{,}9}\\}']]
  ],
  diagram(K, R){
    const T = R.T, ys = [20, 80, 140], tl = [.9, .5, .1], fi = [2, 1, 0];
    const fb = {x:324, y:30, w:180, h:146}, a0 = R.T - 24, idx = M.range(48, a0), [ga, gb] = ext([...idx.map(t => R.q10[t]), ...idx.map(t => R.q90[t]), ...idx.map(t => R.y[t])]);
    Object.assign(fb, {lo:ga - 2, hi:gb + 2});
    const px = u => 20 + (u + 1) / 2 * 198, pyv = v => 272 - v / .9 * 42;
    const pinD = tau => `M${f1(px(-1))} ${f1(pyv(1 - tau))}L${f1(px(0))} ${f1(pyv(0))}L${f1(px(1))} ${f1(pyv(tau))}`;
    const g80 = f1(52 + 96 * .2);
    const lossN = R.fits.map(f => f.loss.map(v => v / f.loss[0])), [la, lb] = ext(lossN.flat()), lbx = {x:484, y:212, w:178, h:66, lo:la - .02, hi:lb + .02};
    return `
      ${K.txt(62, 26, 'atributos $x_t$', {c:'t2', s:0})}
      ${box({x:8, y:34, w:108, h:96, s:0, n:0})}
      ${['1 (intercepto)', '$y_{t-12}$ · sazonal', '$ℓ_{t-12}$ · nível'].map((t, i) => K.txt(62, 62 + 24 * i, t, {c:'t2', s:0})).join('')}
      ${ys.map(y0 => K.edge([[116, 82], [138, 82], [138, y0 + 22], [160, y0 + 22]], {s:2})).join('')}
      ${ys.map((y0, i) => { const b = R.fits[fi[i]].b; return box({x:160, y:y0, w:130, h:44, t:`$τ$ = ${nf(tl[i], 1)}`, sub:`$β_1$ ${nf(b[1], 2)} · $β_2$ ${nf(b[2], 2)}`, s:2, n:2, badge:i === 0}); }).join('')}
      ${ys.map(y0 => K.edge([[290, y0 + 22], [316, y0 + 22]], {s:3})).join('')}
      ${K.txt(414, 16, 'quantis 10 · 50 · 90', {c:'t2', s:3})}
      ${box({x:316, y:22, w:196, h:162, s:3, n:3, badge:false})}
      ${bandEl(bandPath(idx.map(t => R.q10[t]), idx.map(t => R.q90[t]), fb), 3, 3, .22)}
      ${K.curve(K.sv(idx.map(t => R.q50[t]), fb), {s:3, n:3})}
      ${dotsIn(K, idx.map(t => R.y[t]), fb, {s:3, r:1.5})}
      ${K.line(f1(fb.x + 23.5 / 47 * fb.w), 26, f1(fb.x + 23.5 / 47 * fb.w), 180, {s:3, c:'dsh'})}
      ${K.txt(f1(fb.x + 23.5 / 47 * fb.w + 4), 172, 'teste', {c:'tm', a:'start', s:3})}
      ${K.edge([[512, 102], [532, 102]], {s:4})}
      ${box({x:532, y:22, w:140, h:162, s:4, n:4})}
      ${K.txt(602, 42, 'cobertura (meta 80%)', {c:'tm', s:4})}
      ${K.gate({x:568, y:52, w:16, h:96, v:R.covTr, s:4, n:4})}
      ${K.gate({x:620, y:52, w:16, h:96, v:R.covTe, s:4, n:4})}
      ${K.line(556, g80, 648, g80, {s:4, c:'dsh'})}
      ${K.txt(576, 162, 'treino', {c:'tm', s:4})}
      ${K.txt(628, 162, 'teste', {c:'tm', s:4})}
      ${K.txt(576, 177, pct(R.covTr), {c:'tmb', s:4, n:4})}
      ${K.txt(628, 177, pct(R.covTe), {c:'tmb', s:4, n:4})}
      ${K.txt(119, 200, 'perda pinball $ρ_τ(u)$', {c:'t2', s:1})}
      ${box({x:8, y:208, w:222, h:84, s:1, n:1})}
      ${K.line(20, 272, 218, 272, {s:1})}
      ${K.line(119, 228, 119, 276, {s:1, c:'dsh'})}
      ${[.9, .5, .1].map(tau => K.curve(pinD(tau), {s:1, n:1, c:tau === .5 ? 'thin' : ''})).join('')}
      ${K.txt(214, 224, 'τ = 0,9', {c:'tmb', a:'end', s:1, n:1})}
      ${K.txt(24, 224, 'τ = 0,1', {c:'tmb', a:'start', s:1, n:1})}
      ${K.txt(119, 286, '$u=y-q$', {c:'tm', s:1})}
      ${K.edge([[230, 246], [252, 246]], {s:2})}
      ${box({x:252, y:214, w:196, h:64, t:'IRLS · reponderação', sub:['peso $τ/|u|$ se $u≥0$', '$(1−τ)/|u|$ se $u<0$'], s:2, n:2, badge:false})}
      ${K.edge([[270, 214], [270, 184]], {s:2})}
      ${K.edge([[448, 246], [474, 246]], {s:2})}
      ${K.txt(573, 200, 'perda média por iteração', {c:'t2', s:2})}
      ${box({x:474, y:206, w:198, h:86, s:2, n:2, badge:false})}
      ${lossN.map(l => K.curve(K.sv(l, lbx), {s:2, n:2, c:'thin'})).join('')}
      ${K.txt(662, 288, 'iteração →', {c:'tm', a:'end', s:2})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 48, ts = M.range(R.N - x0, x0);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:[0, 12, 24, 36, 48, 60, 71].map(v => [x0 + v, v === 48 ? 'origem' : v < 48 ? '−' + (48 - v) : '+' + (v - 47)]),
      panels:[
        {h:.64, ylabel:'demanda (unid.)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'band', lo:ts.map(t => R.q10[t]), hi:ts.map(t => R.q90[t]), x0, s:3, n:3, op:.2, label:'$q_{0,1}$–$q_{0,9}$'},
          {type:'line', data:ts.map(t => R.q90[t]), x0, s:2, n:2, w:1.1, c:'only'},
          {type:'line', data:ts.map(t => R.q10[t]), x0, s:2, n:2, w:1.1, c:'only'},
          {type:'line', data:ts.map(t => R.q50[t]), x0, s:3, n:3, w:2, label:'mediana', hot:[3]},
          {type:'vline', x:T - .5, s:3, n:3, text:'origem', a:'end'},
          {type:'dots', data:R.y.slice(T), x0:T, s:3, c:'obs', r:2, label:'real (teste)'},
          {type:'dots', pts:ts.filter(t => R.y[t] < R.q10[t] || R.y[t] > R.q90[t]).map(t => [t, R.y[t]]), s:4, n:4, c:'solid', r:2.6, label:'fora da faixa'}
        ]},
        {h:.36, ylabel:'$y-q_{0,5}$ e faixa', zero:true, layers:[
          {type:'band', lo:ts.map(t => R.q10[t] - R.q50[t]), hi:ts.map(t => R.q90[t] - R.q50[t]), x0, s:4, n:4, op:.2},
          {type:'bars', data:ts.map(t => R.y[t] - R.q50[t]), x0, s:1, n:1, wf:.6, hot:[1]}
        ]}
      ],
      readouts:[
        {label:'cob. treino', v:100 * R.covTr, dec:0, suf:'%', s:4, n:4},
        {label:'cob. teste', v:100 * R.covTe, dec:0, suf:'%', s:4, n:4},
        {label:'$\\bar\\rho_{0,5}$', v:R.pinTe[1], dec:2, s:3, n:3}
      ]
    };
  }
});

/* ===================================================================
   COMBINAÇÃO E STACKING — média, erro inverso e meta-modelo
   =================================================================== */
LAB.add({
  id:'combination', ord:10, tipo:'incerteza', fam:'comb', apps:['demanda','macro','escala'], topics:['forecast_combination'],
  name:'Combinação de previsões — média, erro inverso e stacking',
  title:'Três modelos base, três regras de peso estimadas numa validação temporal e a comparação honesta no teste',
  oque:'Combinar previsões de modelos diferentes reduz o erro e o risco. A **média simples** não estima nada; os **pesos por erro inverso** usam o MSE de validação; o **stacking** aprende os pesos com um meta-modelo sobre as previsões fora da amostra.',
  quando:'Sempre que houver modelos razoáveis e diferentes entre si (estatístico + ML); em produção, como seguro contra a falha de um único modelo.',
  limite:'Pesos estimados com poucos pontos carregam erro de estimação (o "puzzle da combinação": a média simples costuma vencer); as previsões do nível 1 precisam vir de backtests fora da amostra.',
  exec:'real',
  execNote:'Série mensal sintética. Modelos base reestimados em cada origem: sazonal ingênuo, Holt-Winters aditivo (α, β, γ por grade de SSE) e Ridge com 12 lags (λ = 5, recursivo). Validação: 24 meses a partir da origem 120; teste: 24 meses a partir da origem 144. Stacking: pesos no simplex (Σw = 1, w ≥ 0) por busca em grade de passo 0,02 sobre o MSE de validação.',
  summary:'Os três modelos erram de formas diferentes; a validação temporal estima os pesos; no teste, a combinação comparada com cada modelo isolado mostra quanto a diversidade rende e quanto custa estimar pesos.',
  run(){
    const N = 168, H = 24, V = 120, T = 144;
    const y = M.series({n:N, m:12, level:100, trend:.25, amp:10, amp2:.4, noise:3, phi:.55, seed:61});
    const sn = o => M.range(H).map(h => y[o + h - 12 * Math.ceil((h + 1) / 12)]);
    const hw = o => { let best = null; const tr = y.slice(0, o); for (const a of [.1, .2, .35, .5]) for (const b of [.01, .05, .15]) for (const g of [.05, .15, .3]){ const r = holtW(tr, 12, a, b, g, H); if (!best || r.sse < best.sse) best = r; } return best.fc; };
    const rg = o => { const L = 12, feat = (arr, t) => M.range(L, 1).map(k => arr[t - k]), rows = M.range(o - L, L), f = ridgeFit(rows.map(t => feat(y, t)), rows.map(t => y[t]), 5); const a = y.slice(0, o); for (let h = 0; h < H; h++) a.push(f.pred(feat(a, o + h))); return a.slice(o); };
    const bases = [sn, hw, rg], fv = bases.map(f => f(V)), ft = bases.map(f => f(T)), yv = y.slice(V, V + H), yt = y.slice(T, T + H);
    const mseV = fv.map(f => M.mean(f.map((v, i) => (yv[i] - v) ** 2)));
    const iv = mseV.map(m => 1 / m), wS = [1 / 3, 1 / 3, 1 / 3], wI = iv.map(v => v / M.sum(iv));
    const comb = (F, w) => F[0].map((_, i) => w[0] * F[0][i] + w[1] * F[1][i] + w[2] * F[2][i]);
    let wK = null, bK = Infinity;
    for (let a = 0; a <= 50; a++) for (let b = 0; a + b <= 50; b++){ const w = [a / 50, b / 50, (50 - a - b) / 50], c = comb(fv, w), m = M.mean(c.map((v, i) => (yv[i] - v) ** 2)); if (m < bK){ bK = m; wK = w; } }
    const W = [wS, wI, wK], fc = W.map(w => comb(ft, w)), fcV = W.map(w => comb(fv, w));
    const maeB = ft.map(f => M.mae(f, yt)), maeC = fc.map(f => M.mae(f, yt));
    const cum = (f, yy) => { let s = 0; return f.map((v, i) => (s += Math.abs(yy[i] - v)) / (i + 1)); };
    return {N, H, V, T, y, fv, ft, fc, fcV, mseV, W, mseK:bK, maeB, maeC, cumV:fv.map(f => cum(f, yv)), cumT:ft.map(f => cum(f, yt)), cumC:fc.map(f => cum(f, yt)),
      bestB:Math.min(...maeB), names:['sNaive', 'HW', 'Ridge']};
  },
  steps:[
    {t:'Modelos base', d:'3 previsões fora da amostra', cap:'Sazonal ingênuo, Holt-Winters e Ridge nos lags são reestimados em cada origem e preveem 24 meses: primeiro na validação, depois no teste. Os erros de validação são o insumo das regras de peso.',
     live:R => `\\text{MSE}_{\\text{val}}:\\;\\text{sNaive}=${tn(R.mseV[0], 1)},\\;\\text{HW}=${tn(R.mseV[1], 1)},\\;\\text{Ridge}=${tn(R.mseV[2], 1)}`},
    {t:'Média simples', d:'$w_m=1/3$', cap:'A média simples não estima nada: é robusta exatamente por isso. Funciona bem quando os modelos têm precisão parecida e erros pouco correlacionados.',
     live:R => `\\hat y^{c}=\\tfrac13(\\hat y^{(1)}+\\hat y^{(2)}+\\hat y^{(3)}):\\quad\\text{MAE}_{\\text{teste}}=${tn(R.maeC[0], 2)}`},
    {t:'Erro inverso', d:'$w_m\\propto 1/\\text{MSE}_m$', cap:'Cada modelo pesa na proporção inversa do seu erro de validação. É um meio-termo: usa a informação da validação sem tentar otimizar os pesos.',
     live:R => `w=(${R.W[1].map(v => tn(v, 2)).join(';\\,')}):\\quad\\text{MAE}_{\\text{teste}}=${tn(R.maeC[1], 2)}`},
    {t:'Stacking', d:'pesos no simplex', cap:'Um meta-modelo linear escolhe os pesos que minimizam o erro de validação, com pesos não negativos que somam 1. Aprende mais, mas com só 24 pontos o erro de estimação dos pesos pesa.',
     live:R => `w^*=(${R.W[2].map(v => tn(v, 2)).join(';\\,')}),\\;\\text{MSE}_{\\text{val}}=${tn(R.mseK, 1)}:\\quad\\text{MAE}_{\\text{teste}}=${tn(R.maeC[2], 2)}`},
    {t:'Erros comparados', d:'MAE no teste', cap:'No teste, cada combinação é comparada com cada modelo isolado. O painel de baixo acumula o erro absoluto médio mês a mês: na validação, o dos modelos base; no teste, o de todos.',
     live:R => `\\text{MAE}:\\;\\text{melhor base}=${tn(R.bestB, 2)},\\;\\text{média}=${tn(R.maeC[0], 2)},\\;1/\\text{MSE}=${tn(R.maeC[1], 2)},\\;\\text{stacking}=${tn(R.maeC[2], 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{teste}}:\\;\\text{melhor base }${tn(R.bestB, 2)}\\;\\big|\\;\\text{média }${tn(R.maeC[0], 2)},\\;1/\\text{MSE }${tn(R.maeC[1], 2)},\\;\\text{stacking }${tn(R.maeC[2], 2)}`,
  formula:[
    [[0, '\\hat y^{(1)},\\,\\hat y^{(2)},\\,\\hat y^{(3)}'], '\\quad', [1, '\\hat y^{c}=\\tfrac13\\textstyle\\sum_m\\hat y^{(m)}'], '\\quad', [2, 'w_m=\\dfrac{1/\\text{MSE}_m}{\\sum_j 1/\\text{MSE}_j}']],
    [[3, 'w^*=\\arg\\min_{w\\in\\Delta}\\textstyle\\sum_t\\big(y_t-\\sum_m w_m\\hat y_t^{(m)}\\big)^2'], '\\quad', [4, '\\text{MAE}=\\tfrac1H\\textstyle\\sum_h|y_{T+h}-\\hat y^{c}_{T+h}|']]
  ],
  diagram(K, R){
    const T = R.T, by = [33, 123, 213], nm = ['Sazonal ingênuo', 'Holt-Winters', 'Ridge AR(12)'], rl = ['média', '1/MSE', 'stacking'];
    const maes = [...R.maeB, ...R.maeC], mx = Math.max(...maes), lbl = ['sNaive', 'HW', 'Ridge', 'média', '1/MSE', 'stack.'];
    return `
      ${K.txt(54, 100, 'Série $y_t$', {c:'t1', s:0})}
      ${box({x:8, y:108, w:92, h:76, s:0, n:0})}
      ${K.spark({x:14, y:116, w:80, h:60, data:R.y.slice(0, T), s:0, n:0, fill:true})}
      ${by.map(y0 => K.edge(y0 + 23 === 146 ? [[100, 146], [126, 146]] : [[100, 146], [112, 146], [112, y0 + 23], [126, y0 + 23]], {s:0})).join('')}
      ${by.map((y0, i) => box({x:126, y:y0, w:124, h:46, t:nm[i], sub:`MSE val = ${nf(R.mseV[i], 1)}`, s:0, n:0, badge:i === 0})).join('')}
      ${by.map(y0 => K.edge([[250, y0 + 23], [276, y0 + 23]], {s:1})).join('')}
      ${K.plate({x:276, y:30, w:216, h:236, label:'pesos por combinação', s:1})}
      ${['sNaive', 'HW', 'Ridge'].map((t, j) => K.txt(368 + 48 * j, 66, t, {c:'tm', s:1})).join('')}
      ${R.W.map((w, i) => K.txt(286, 100 + 44 * i, rl[i], {c:'tm', a:'start', s:i + 1, n:i + 1, hot:[i + 1]})
        + K.grid({x:344, y:76 + 44 * i, vals:[w.map(v => .1 + .55 * v)], cw:48, ch:40, s:i + 1, n:i + 1})
        + w.map((v, j) => K.txt(368 + 48 * j, 100 + 44 * i, nf(v, 2), {c:'t1', s:i + 1})).join('')).join('')}
      ${K.txt(384, 228, 'Σ$w_m$ = 1 · $w_m$ ≥ 0', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.txt(384, 250, 'pesos estimados na validação (24 meses)', {c:'tm', s:1})}
      ${K.edge([[492, 140], [504, 140]], {s:4})}
      ${K.op({x:516, y:140, t:'Σ', s:4, n:4})}
      ${K.edge([[528, 140], [540, 140]], {s:4})}
      ${K.txt(606, 32, 'MAE no teste', {c:'t2', s:4, n:4, hot:[4]})}
      ${box({x:540, y:40, w:132, h:208, s:4, n:4})}
      ${maes.map((v, i) => { const yy = 68 + 32 * i, o = i < 3 ? {col:GRAY} : {n:i - 2}; return K.txt(548, yy + 4, lbl[i], {c:'tm', a:'start', s:4})
        + K.rect(588, yy - 6, f1(Math.max(2, 42 * v / mx)), 12, Object.assign({s:4, c:'solid', rx:2}, o))
        + K.txt(636, yy + 4, nf(v, 2), {c:i < 3 ? 'tm' : 'tmb', a:'start', s:4, n:i < 3 ? 0 : i - 2}); }).join('')}
      ${K.line(548, 154, 664, 154, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const V = R.V, T = R.T, x0 = V - 12, cols = ['#5f6b77', '#8a96a3', '#a8b2bc'], dash = [true, false, false];
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:[[x0, '−12'], [V, 'origem val.'], [V + 12, '+12'], [T, 'origem teste'], [T + 12, '+12'], [R.N - 1, '+24']],
      panels:[
        {h:.62, ylabel:'demanda (unid.)', layers:[
          {type:'region', from:V - .5, to:T - .5, s:0, n:0, text:'validação: estima os pesos'},
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          ...R.fv.map((f, m) => ({type:'line', data:f, x0:V, s:0, n:0, w:1.2, dash:dash[m], col:cols[m], label:R.names[m]})),
          ...R.ft.map((f, m) => ({type:'line', data:f, x0:T, s:0, n:0, w:1.2, dash:dash[m], col:cols[m]})),
          {type:'dots', data:R.y.slice(T), x0:T, s:0, c:'obs', r:2, label:'real'},
          {type:'vline', x:T - .5, s:0, n:0},
          {type:'line', data:R.fc[0], x0:T, s:1, n:1, w:2.1, label:'média', hot:[1]},
          {type:'line', data:R.fc[1], x0:T, s:2, n:2, w:2.1, label:'1/MSE', hot:[2]},
          {type:'line', data:R.fc[2], x0:T, s:3, n:3, w:2.1, label:'stacking', hot:[3]}
        ]},
        {h:.38, ylabel:'MAE acumulado', layers:[
          ...R.cumV.map((c, m) => ({type:'line', data:c, x0:V, s:0, n:0, w:1.2, dash:dash[m], col:cols[m]})),
          ...R.cumT.map((c, m) => ({type:'line', data:c, x0:T, s:4, n:0, w:1.2, dash:dash[m], col:cols[m]})),
          ...R.cumC.map((c, k) => ({type:'line', data:c, x0:T, s:k + 1, n:k + 1, w:2, hot:[k + 1, 4]}))
        ]}
      ],
      readouts:[
        {label:'melhor base', v:R.bestB, dec:2, s:0, n:0},
        {label:'média', v:R.maeC[0], dec:2, s:1, n:1},
        {label:'1/MSE', v:R.maeC[1], dec:2, s:2, n:2},
        {label:'stacking', v:R.maeC[2], dec:2, s:3, n:3}
      ]
    };
  }
});

})();
