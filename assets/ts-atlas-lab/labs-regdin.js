/* Laboratório · Regressão dinâmica e decomponíveis (dynreg, fourier, prophet, gam, hier)
   e Incerteza: intervalos e reamostragem (conformal, bootstrap).
   Todos os modelos rodam de verdade em JS. dynreg e gam usam dados reais (dados-macro.js); os demais, sintéticos determinísticos. */
(function(){
'use strict';
const {K, M, tn} = LAB, nf = LAB.nf, f1 = LAB.f1, col = LAB.col;
const RED = '#b03a48', TEAL = '#1f7a8c', GREY = '#5f6b77';

/* ---------- utilidades locais ---------- */
const nfm = (v, d = 2) => nf(v, d).replace('-', '−');
const hs = h => h == null ? '' : [].concat(h).join(' ');
const P = (a, i0, i1) => a.slice(i0, i1).map((v, i) => [i0 + i, v]);
const acf = (a, k) => { const m = M.mean(a), d = M.sum(a.map(v => (v - m) ** 2)); let s = 0; for (let i = k; i < a.length; i++) s += (a[i] - m) * (a[i - k] - m); return s / d; };
const lbox = (res, L, df) => { const n = res.length; let Q = 0; for (let k = 1; k <= L; k++) Q += acf(res, k) ** 2 / (n - k); Q *= n * (n + 2); const wh = (Math.cbrt(Q / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df)); return {Q, p:1 - (window.TS ? TS.normCdf(wh) : .5)}; };
const gram = A => { const p = A[0].length, G = Array.from({length:p}, () => Array(p).fill(0)); A.forEach(r => { for (let i = 0; i < p; i++){ const ri = r[i]; if (!ri) continue; for (let j = i; j < p; j++) G[i][j] += ri * r[j]; } }); for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) G[i][j] = G[j][i]; return G; };
const xty = (A, y) => { const p = A[0].length, g = Array(p).fill(0); A.forEach((r, t) => { for (let i = 0; i < p; i++) g[i] += r[i] * y[t]; }); return g; };
function inv(A){
  const n = A.length, a = A.map((r, i) => [...r, ...Array.from({length:n}, (_, j) => +(i === j))]);
  for (let c = 0; c < n; c++){
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-12; for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++){ if (r === c) continue; const f = a[r][c]; if (!f) continue; for (let k = c; k < 2 * n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map(r => r.slice(n));
}
const tp = A => A[0].map((_, j) => A.map(r => r[j]));
const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const mv = (A, v) => A.map(r => M.dot(r, v));
/* faixa (lo, hi) desenhada dentro de uma área do diagrama */
function bandD(lo, hi, b){
  const n = lo.length, X = i => b.x + (n === 1 ? 0 : i / (n - 1)) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)); });
  for (let i = n - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i]));
  return d + 'Z';
}
const band = (lo, hi, b, o) => `<path class="rc" d="${bandD(lo, hi, b)}" data-s="${o.s}" data-h="${hs(o.hot)}" style="--bc:${o.col || col(o.n ?? o.s)};fill:var(--bc);fill-opacity:${o.op ?? .2};stroke:none"/>`;
/* barras em posições x arbitrárias (mesma marcação de K.bars) */
const barsAt = (xs, vals, o) => {
  const r = xs.map((x, i) => { const v = vals[i], h = Math.max(.6, Math.abs(v) * o.sc); return `<rect class="mb ${v < 0 ? 'neg' : ''}" x="${f1(x - o.w / 2)}" y="${f1(v >= 0 ? o.y0 - h : o.y0)}" width="${o.w}" height="${f1(h)}" style="transition-delay:${(i * 30) % 900}ms"/>`; }).join('');
  return `<g class="mbs" data-s="${o.s}" data-h="${hs(o.hot ?? (o.n ?? o.s))}" style="--bc:${o.col || col(o.n ?? o.s)}">${r}</g>`;
};
/* contorno de destaque (sem preenchimento) */
const outline = (x, y, w, h, o) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="2" data-s="${o.s}" data-h="${hs(o.hot)}" style="fill:none;stroke:${o.stroke || '#14202b'};stroke-width:${o.sw || 1.6}"/>`;
/* Holt-Winters aditivo (erros 1 passo, estado final e previsão) */
function hwFit(z, a, b, g, m, H){
  const n = z.length; let L = M.mean(z.slice(0, m)), B = (M.mean(z.slice(m, 2 * m)) - L) / m, sse = 0;
  const S = z.slice(0, m).map(v => v - L), fit = Array(n).fill(null);
  for (let t = m; t < n; t++){
    const s = S[t % m], f = L + B + s, e = z[t] - f; fit[t] = f; sse += e * e;
    const L0 = L; L = a * (z[t] - s) + (1 - a) * (L + B); B = b * (L - L0) + (1 - b) * B; S[t % m] = g * (z[t] - L) + (1 - g) * s;
  }
  return {sse, fit, fc:M.range(H).map(h => L + (h + 1) * B + S[(n + h) % m])};
}
const HWGRID = []; for (const a of [.1, .2, .35, .5, .7]) for (const b of [.01, .05, .12]) for (const g of [.05, .15, .3]) HWGRID.push([a, b, g]);
const hwBest = (z, m, H, grid = HWGRID) => { let best = null; grid.forEach(([a, b, g]) => { const o = hwFit(z, a, b, g, m, H); if (!best || o.sse < best.sse) best = Object.assign(o, {a, b, g}); }); return best; };

/* ---------- dados reais (dados-macro.js): Banco Central e Tesouro; índice 0 = jan/2012 ---------- */
const MAC = window.LAB_MACRO;
const mesAno = i => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][i % 12] + '/' + (12 + Math.floor(i / 12));

/* ===================================================================
   Regressão dinâmica: fatores de risco da taxa prefixada, com erros AR(1)
   =================================================================== */
LAB.add({
  id:'dynreg', ord:10, tipo:'regdin', fam:'dr', apps:['financas', 'macro'], topics:['dynamic_regression'],
  name:'Regressão dinâmica — regressores com erros ARIMA',
  title:'O que move a taxa prefixada de 2 anos: Selic, dólar e IPCA, com erro AR(1) e choque de estresse (dados reais)',
  oque:'Uma regressão em que cada fator entra com um ganho $\\beta$ (a sensibilidade) e o erro $\\eta_t$ não é ruído: segue um ARIMA, aqui um AR(1). Os dois blocos são estimados juntos.',
  quando:'Em risco de mercado, para medir a sensibilidade de uma taxa, de um preço ou de uma carteira a fatores macro e transformar um cenário de Selic, câmbio e inflação em perda.',
  limite:'Serve mais para medir sensibilidade do que para prever: os fatores reduzem pouco o erro. Os betas são médias do período e mudam (o do dólar dobrou nos últimos anos), e medem associação, não causa.',
  exec:'real',
  execNote:'<b>Dados reais</b> mensais de fev/2012 a nov/2026: taxa prefixada de 2 anos interpolada dos títulos do Tesouro Direto, Selic (SGS 4189), dólar médio (3698) e IPCA do mês (433). Os 12 últimos meses ficam fora da estimação. Cenário base: Selic e dólar parados e IPCA médio. O erro fora da amostra (RMSE) vem dos 60 últimos meses, um a um, com reestimação a cada mês e fatores realizados. β e φ por mínimos quadrados condicionais: busca em φ e OLS nas variáveis quase-diferenciadas. O IPCA entra no mês de referência, embora só seja divulgado no mês seguinte.',
  summary:'Cada fator passa pelo seu ganho β; o erro da regressão ganha um AR(1). A soma dos efeitos traduz um cenário de Selic, dólar e IPCA em variação da taxa e, daí, em perda na marcação a mercado de um título prefixado.',
  run(){
    const L0 = MAC.pre2, n1 = Math.min(L0.length, MAC.selic.length, MAC.cambio.length, MAC.ipca.length), N = n1 - 1, H = 12, T = N - H;
    const niv = L0.slice(1, n1), y = M.range(N).map(t => L0[t + 1] - L0[t]);
    const sel = M.range(N).map(t => MAC.selic[t + 1] - MAC.selic[t]), fx = M.range(N).map(t => 100 * Math.log(MAC.cambio[t + 1] / MAC.cambio[t])), ipca = MAC.ipca.slice(1, n1);
    const X = t => [1, sel[t], fx[t], ipca[t]], Xo = M.range(T).map(X), bO = M.ols(Xo, y.slice(0, T)), etaO = M.range(T).map(t => y[t] - M.dot(bO, X(t)));
    let best = null;
    for (let k = -50; k <= 96; k++){
      const ph = k / 100, Xs = [], ys = [];
      for (let t = 1; t < T; t++){ const x1 = X(t), x0 = X(t - 1); Xs.push(x1.map((v, j) => v - ph * x0[j])); ys.push(y[t] - ph * y[t - 1]); }
      const b = M.ols(Xs, ys); let s = 0; Xs.forEach((row, i) => { s += (ys[i] - M.dot(b, row)) ** 2; });
      if (!best || s < best.s) best = {s, ph, b, Xs};
    }
    const b = best.b, phi = best.ph, sig = Math.sqrt(best.s / (T - 6)), Vi = inv(gram(best.Xs)), se = b.map((_, j) => sig * Math.sqrt(Vi[j][j]));
    const s2O = M.sum(etaO.map(v => v * v)) / (T - 4), seO = Math.sqrt(s2O * inv(gram(Xo))[2][2]);
    const reg = M.range(N).map(t => M.dot(b, X(t))), eta = M.range(T).map(t => y[t] - reg[t]), eps = eta.map((v, t) => t ? v - phi * eta[t - 1] : null);
    const my = M.mean(y.slice(0, T)), r2 = 1 - M.sum(eta.map(v => v * v)) / M.sum(y.slice(0, T).map(v => (v - my) ** 2));
    const etaF = M.range(H).map(h => phi ** (h + 1) * eta[T - 1]), choque = [1, 10, .5], efeito = choque.map((c, j) => c * b[j + 1]), dT = M.sum(efeito);
    const neutro = b[0] + b[3] * M.mean(ipca.slice(0, T)), acum = k => { let s = niv[T - 1]; return M.range(H).map(h => (s += neutro + etaF[h] + (h ? 0 : k * dT))); };
    const fB = acum(0), fH = acum(1), fC = acum(-1);
    const psi = M.range(H).map(j => M.sum(M.range(j + 1).map(i => phi ** i))), sdh = M.range(H).map(h => sig * Math.sqrt(M.sum(psi.slice(0, h + 1).map(v => v * v))));
    const lo95 = fB.map((v, h) => v - 1.96 * sdh[h]), hi95 = fB.map((v, h) => v + 1.96 * sdh[h]), test = niv.slice(T);
    const pu = r => (1 + r / 100) ** -2, r0 = niv[T - 1], mtm = 100 * (pu(r0 + dT) / pu(r0) - 1);
    const x0 = T - 48, regN = [niv[x0]]; for (let t = x0 + 1; t < T; t++) regN.push(regN[regN.length - 1] + reg[t]);
    /* 60 meses fora da amostra: em cada mês, β e φ reestimados com o passado e aplicados aos fatores do mês */
    const q0 = [], q1 = []; for (let n = N - 60; n < N; n++){
      const Z = M.range(n).map(X), v = y.slice(0, n), c = M.ols(Z, v), u = v.map((a, t) => a - M.dot(c, Z[t])); let a1 = 0, a0 = 0; for (let t = 1; t < n; t++){ a1 += u[t] * u[t - 1]; a0 += u[t - 1] ** 2; }
      const f = a1 / a0, g = M.ols(M.range(n - 1).map(t => Z[t + 1].map((w, j) => w - f * Z[t][j])), M.range(n - 1).map(t => v[t + 1] - f * v[t]));
      q1.push(y[n] - M.dot(g, X(n)) - f * (v[n - 1] - M.dot(g, Z[n - 1]))); q0.push(y[n]);
    }
    const rq = a => Math.sqrt(M.mean(a.map(v => v * v)));
    const epsv = eps.slice(1), acfE = M.range(10).map(k => acf(epsv, k + 1)), acfN = M.range(10).map(k => acf(eta, k + 1));
    return {N, H, T, y, niv, sel, fx, ipca, b, se, phi, sig, seO, reg, regN, x0, eta, eps, etaF, efeito, dT, fB, fH, fC, lo95, hi95, test, r2, mtm, r0,
      rf:rq(q1), r0f:rq(q0), acfE, acfN, lb:lbox(epsv, 10, 9)};
  },
  steps:[
    {t:'Taxa e fatores', d:'Selic, dólar e IPCA', cap:'A taxa prefixada de 2 anos é um fator de risco de mercado: quando sobe, o título prefixado perde valor. Três candidatos a explicar a sua variação mensal: a mudança da Selic, a do dólar e o IPCA do mês.',
     live:R => `\\text{${mesAno(R.T)}}:\\;\\nabla y_T=${tn(R.y[R.T - 1], 2)}\\text{ p.p.}\\quad \\nabla\\text{Selic}=${tn(R.sel[R.T - 1], 2)}\\quad \\nabla\\text{US\\$}=${tn(R.fx[R.T - 1], 1)}\\%\\quad \\text{IPCA}=${tn(R.ipca[R.T - 1], 2)}\\%`},
    {t:'Sensibilidades', d:'ganho β de cada fator', cap:'Cada fator passa por um ganho: quantos pontos percentuais a taxa sobe por 1 p.p. de Selic, por 1% de alta do dólar e por 1 p.p. de IPCA no mês. É a mesma ideia do beta de uma carteira, com fatores macro.',
     live:R => `\\hat\\beta_{\\text{Selic}}=${tn(R.b[1], 2)}\\;(\\pm${tn(R.se[1], 2)})\\quad\\hat\\beta_{\\text{US\\$}}=${tn(R.b[2], 3)}\\;(\\pm${tn(R.se[2], 3)})\\quad\\hat\\beta_{\\text{IPCA}}=${tn(R.b[3], 2)}\\;(\\pm${tn(R.se[3], 2)})`},
    {t:'Erro com memória', d:'$\\eta_t=y_t-\\beta^\\top x_t$', cap:'Os três fatores explicam só parte da variação; o resto é prêmio de risco, cenário externo e fiscal. Esse erro ainda guarda alguma memória de um mês para o outro, e tratá-lo como ruído desperdiça informação.',
     live:R => `R^2=${tn(R.r2, 2)}\\qquad r_1(\\hat\\eta)=${tn(R.acfN[0], 2)},\\;\\; r_2(\\hat\\eta)=${tn(R.acfN[1], 2)}`},
    {t:'Erros AR(1)', d:'β e φ estimados juntos', cap:'O erro segue um AR(1), $\\eta_t=\\phi\\,\\eta_{t-1}+\\varepsilon_t$. β e φ saem juntos por mínimos quadrados condicionais. A inovação $\\varepsilon_t$ fica quase sem memória no lag 1, e o erro-padrão de β passa a considerá-la.',
     live:R => `\\hat\\phi=${tn(R.phi, 2)},\\;\\hat\\sigma_\\varepsilon=${tn(R.sig, 2)}\\text{ p.p.},\\;r_1(\\hat\\varepsilon)=${tn(R.acfE[0], 2)},\\;\\; \\text{e.p.}(\\hat\\beta_{\\text{US\\$}}):\\;${tn(R.seO, 4)}_{\\text{OLS}}\\to${tn(R.se[2], 4)}`},
    {t:'Choque de estresse', d:'cenário vira taxa e perda', cap:'Cenário de estresse no primeiro mês: Selic +1 p.p., dólar +10% e IPCA +0,5 p.p. A soma dos efeitos desloca toda a curva prevista, e o título prefixado de 2 anos perde valor na marcação a mercado. O alívio é o choque inverso.',
     live:R => `\\Delta y=${R.efeito.map(v => tn(v, 2)).join('+')}=${tn(R.dT, 2)}\\text{ p.p.}\\;\\Rightarrow\\;\\Delta\\text{PU}=\\left(\\tfrac{1+y}{1+y+\\Delta y}\\right)^{2}-1=${tn(R.mtm, 1)}\\%`}
  ],
  live:R => `\\text{estresse:}\\;{{+}${tn(R.dT, 2)}\\text{ p.p. na taxa},\\;${tn(R.mtm, 1)}\\%\\text{ no preço}}\\quad\\allowbreak{\\text{erro mensal: }${tn(R.rf, 2)}\\text{ com fatores},\\;${tn(R.r0f, 2)}\\text{ sem}}`,
  formula:[
    [[0, '\\nabla y_t'], '=', [1, '\\beta_0+\\beta_1\\nabla\\text{Selic}_t+\\beta_2\\nabla\\text{US\\$}_t+\\beta_3\\,\\text{IPCA}_t'], '+', [2, '\\eta_t']],
    [[3, '(1-\\phi B)\\,\\eta_t=\\varepsilon_t,\\;\\;\\varepsilon_t\\sim\\text{RB}(0,\\sigma^2)'], '\\qquad', [4, '\\hat y_{T+h}=y_T+\\textstyle\\sum_{j\\le h}\\big(\\hat\\beta^{\\top}x^{(c)}_{T+j}+\\hat\\phi^{\\,j}\\,\\hat\\eta_T\\big)']]
  ],
  diagram(K, R){
    const T = R.T, hy = R.niv.slice(T - 36, T), lo = Math.min(...hy, ...R.lo95, ...R.fC) - .1, hi = Math.max(...hy, ...R.hi95, ...R.fH) + .1;
    const hb = {x:470, y:144, w:100, h:102, lo, hi}, fb = {x:570, y:144, w:94, h:102, lo, hi}, z0 = f1(38 + 44 - .1 / .35 * 44);
    const cx = (y, d, b) => K.box({x:10, y, w:102, h:44, s:0, n:0, badge:b}) + K.bars({x:16, y:y + 6, w:90, h:32, data:d.slice(T - 40, T), signed:true, s:0, n:0, gap:.15});
    return `
      ${K.txt(61, 24, '$x_1$ Δ Selic (p.p.)', {c:'t2', s:0})}${cx(30, R.sel, true)}
      ${K.txt(61, 92, '$x_2$ Δ dólar (%)', {c:'t2', s:0})}${cx(98, R.fx, false)}
      ${K.txt(61, 160, '$x_3$ IPCA (%)', {c:'t2', s:0})}${cx(166, R.ipca, false)}
      ${K.edge([[112, 52], [136, 52]], {s:1})}${K.edge([[112, 120], [136, 120]], {s:1})}${K.edge([[112, 188], [136, 188]], {s:1})}
      ${K.box({x:136, y:34, w:70, h:36, t:'β₁', sub:`${nfm(R.b[1], 2)} por p.p.`, s:1, n:1})}
      ${K.box({x:136, y:102, w:70, h:36, t:'β₂', sub:`${nfm(R.b[2], 2)} por 1%`, s:1, n:1, badge:false})}
      ${K.box({x:136, y:170, w:70, h:36, t:'β₃', sub:`${nfm(R.b[3], 2)} por p.p.`, s:1, n:1, badge:false})}
      ${K.edge([[206, 52], [250, 52], [250, 108]], {s:1})}${K.edge([[206, 120], [238, 120]], {s:1})}${K.edge([[206, 188], [250, 188], [250, 132]], {s:1})}
      ${K.op({x:250, y:120, t:'Σ', s:1, n:1})}
      ${K.txt(244, 98, '$β_0$ +', {c:'tm', a:'end', s:1})}
      ${K.edge([[262, 120], [420, 120], [420, 176]], {s:1, lbl:'$β′x_t$', lp:[336, 136]})}
      ${K.op({x:420, y:188, t:'+', s:1, n:1, hot:[1, 2]})}
      ${K.edge([[432, 188], [462, 188]], {s:1, lbl:'$∇y_t$', lp:[446, 180]})}
      ${K.txt(354, 24, 'ACF de $η_t$ e de $ε_t$', {c:'t2', s:2})}
      ${K.box({x:296, y:30, w:116, h:72, s:2, n:2})}
      ${K.line(302, z0, 406, z0, {s:2, c:'dsh'})}
      ${K.bars({x:302, y:38, w:48, h:44, data:R.acfN, lo:-.1, hi:.25, signed:true, s:2, n:2})}
      ${K.bars({x:358, y:38, w:48, h:44, data:R.acfE, lo:-.1, hi:.25, signed:true, s:3, n:3})}
      ${K.txt(326, 96, '$η_t$', {c:'tm', s:2, n:2, hot:[2]})}${K.txt(382, 96, '$ε_t$', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.op({x:250, y:256, t:'Σ', s:2, n:2, hot:[2, 3]})}
      ${K.edge([[262, 256], [420, 256], [420, 200]], {s:2, lbl:'$η_t$', lp:[296, 249]})}
      ${K.txt(61, 228, 'inovação $ε_t$', {c:'t2', s:3})}
      ${K.box({x:10, y:234, w:102, h:44, s:3, n:3})}
      ${K.spark({x:16, y:240, w:90, h:32, data:R.eps.slice(T - 56, T), s:3, n:3})}
      ${K.edge([[112, 256], [238, 256]], {s:3})}
      ${K.edge([[380, 256], [380, 226], [357, 226]], {s:3})}
      ${K.delay({x:319, y:213, t:'$B$', s:3, n:3})}
      ${K.edge([[319, 226], [302, 226]], {s:3})}
      ${K.op({x:290, y:226, r:11, t:'$φ$', fs:13, s:3, n:3})}
      ${K.edge([[279, 226], [250, 226], [250, 244]], {s:3})}
      ${K.txt(338, 204, `$φ$ = ${nfm(R.phi, 2)}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.txt(338, 288, '$(1 − φB) η_t = ε_t$', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.box({x:462, y:24, w:210, h:72, t:'Choque de estresse', tg:3, sub:['Selic +1 p.p. · dólar +10% · IPCA +0,5', `taxa +${nfm(R.dT, 2)} p.p. · preço ${nfm(R.mtm, 1)}%`], s:4, n:4})}
      ${K.edge([[567, 96], [567, 118]], {s:4})}
      ${K.box({x:462, y:118, w:210, h:140, s:0, n:0, badge:false})}
      ${K.txt(470, 135, 'taxa pré 2 anos (%)', {c:'tm', a:'start', s:0})}
      ${K.txt(664, 135, 'cenários', {c:'tm', a:'end', s:4, n:4, hot:[4]})}
      ${K.spark({...hb, data:hy, s:0, n:0})}
      ${band(R.lo95, R.hi95, fb, {s:4, n:4, op:.18})}
      ${K.line(570, 142, 570, 250, {s:4, c:'dsh'})}
      ${K.curve(K.sv(R.fC, fb), {s:4, col:TEAL, c:'thin'})}
      ${K.curve(K.sv(R.fH, fb), {s:4, col:RED, c:'thin'})}
      ${K.curve(K.sv(R.fB, fb), {s:4, n:4})}
      ${K.txt(500, 276, 'alívio', {c:'tmb', col:TEAL, s:4})}
      ${K.txt(567, 276, 'base', {c:'tmb', s:4, n:4})}
      ${K.txt(632, 276, 'estresse', {c:'tmb', col:RED, s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = R.x0;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:M.range(R.N).filter(t => t >= x0 && (t + 1) % 12 === 0).map(t => [t, mesAno(t + 1)]),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.66, ylabel:'taxa prefixada de 2 anos (% a.a.)', layers:[
          {type:'line', pts:P(R.niv, x0, T), s:0, n:0, c:'obs', label:'observada'},
          {type:'line', data:R.regN, x0, s:1, n:1, w:1.4, label:'só fatores, acumulado', hot:[1]},
          {type:'band', lo:R.lo95, hi:R.hi95, x0:T, s:4, n:4, op:.16},
          {type:'line', data:[R.r0, ...R.fH], x0:T - 1, s:4, col:RED, dash:true, w:1.6, label:'estresse'},
          {type:'line', data:[R.r0, ...R.fC], x0:T - 1, s:4, col:TEAL, dash:true, w:1.6, label:'alívio'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.2, label:'real'},
          {type:'line', data:[R.r0, ...R.fB], x0:T - 1, s:4, n:4, w:2.3, label:'base', hot:[4]},
          {type:'scan', data:R.fB, x0:T, s:4, n:4}
        ]},
        {h:.34, ylabel:'$η_t$ · $ε_t$ (p.p.)', layers:[
          {type:'bars', pts:P(R.eta, x0, T), s:2, n:2, wf:.7, c:'only', hot:[2]},
          {type:'bars', pts:P(R.eps, x0, T), s:3, n:3, wf:.7, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\beta$ Selic', v:R.b[1], dec:2, s:1},
        {label:'$\\hat\\beta$ dólar', v:R.b[2], dec:2, s:1},
        {label:'Choque na taxa', v:R.dT, dec:2, suf:' p.p.', s:4},
        {label:'Perda no preço', v:R.mtm, dec:1, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   Regressão harmônica dinâmica: Fourier 24 h + 168 h com erros ARMA
   =================================================================== */
LAB.add({
  id:'fourier', ord:20, tipo:'regdin', fam:'dr', apps:['energia', 'operacoes', 'demanda'], topics:['fourier_terms'],
  name:'Regressão harmônica dinâmica — Fourier + ARMA',
  title:'Pares seno/cosseno de 24 h e de 168 h somados, K escolhido por AIC e erros ARMA(1,1) na carga horária',
  oque:'Uma regressão cujos regressores são senos e cossenos do tempo: $K_d$ pares de período 24 h desenham o formato do dia e $K_w$ pares de 168 h o formato da semana. O que sobra, $\\eta_t$, segue um ARMA.',
  quando:'Sazonalidades longas ou múltiplas (horária com ciclo diário e semanal, diária com anual) e padrão sazonal estável: $2K$ coeficientes substituem $m-1$ dummies.',
  limite:'O padrão sazonal é fixo no tempo; se ele evolui, prefira sazonalidade estocástica (SARIMA, ETS, TBATS). $K$ grande com pouco histórico ajusta ruído.',
  exec:'real',
  execNote:'Carga horária sintética de 4 semanas (672 h de treino) com ciclo diário, vale de fim de semana e ruído AR(1); teste nas 24 h seguintes (uma segunda-feira). Para cada um dos <b>60 pares</b> ($K_d$ = 1…10, $K_w$ = 0…5) ajusta-se o OLS e calcula-se o AIC com erro AR(1); no par escolhido, o ARMA(1,1) do resíduo é estimado por CSS (duas etapas, como no SARIMAX da defesa).',
  summary:'Os harmônicos de 24 h e de 168 h somados reconstroem o ciclo determinístico; o AIC decide quantos pares usar e o ARMA(1,1) absorve a memória de poucas horas. A previsão estende os senos e cossenos e propaga o erro ARMA.',
  run(){
    const T = 672, H = 24, N = T + H, r = M.rng(8), KD = 10, KW = 5, PC = 1 + 2 * KD + 2 * KW;
    const cd = (a, c, p) => { const d = Math.abs(a - c) % p; return Math.min(d, p - d); };
    const y = []; let u = 0;
    for (let t = 0; t < N; t++){
      const h = t % 24, w = t % 168;
      const day = 18 * Math.exp(-((cd(h, 9.5, 24) / 3) ** 2)) + 24 * Math.exp(-((cd(h, 19, 24) / 2.6) ** 2)) - 12 * Math.exp(-((cd(h, 3.5, 24) / 3.2) ** 2));
      u = .72 * u + 2 * M.randn(r);
      y.push(100 + day - 17 * Math.exp(-((cd(w, 146, 168) / 22) ** 2)) + u);
    }
    const cv = (t, j) => { if (!j) return 1; const w = j <= 2 * KD, jj = w ? j : j - 2 * KD, k = Math.ceil(jj / 2), f = 2 * Math.PI * k * t / (w ? 24 : 168); return jj % 2 ? Math.sin(f) : Math.cos(f); };
    const X = Array.from({length:N}, (_, t) => Array.from({length:PC}, (_, j) => cv(t, j)));
    const G = gram(X.slice(0, T)), g = xty(X.slice(0, T), y);
    const idx = (kd, kw) => [0, ...M.range(2 * kd, 1), ...M.range(2 * kw, 1 + 2 * KD)];
    const fit = (kd, kw) => { const I = idx(kd, kw), b = M.solve(I.map(i => I.map(j => G[i][j])), I.map(i => g[i])), full = Array(PC).fill(0); I.forEach((i, q) => { full[i] = b[q]; }); return full; };
    const aic = []; let best = null;
    for (let kw = 0; kw <= KW; kw++){
      const row = [];
      for (let kd = 1; kd <= KD; kd++){
        const bf = fit(kd, kw), e = M.range(T).map(t => y[t] - M.dot(bf, X[t])), r1 = acf(e, 1);
        let s = 0; for (let t = 1; t < T; t++) s += (e[t] - r1 * e[t - 1]) ** 2;
        const A = T * Math.log(s / T) + 2 * (2 * kd + 2 * kw + 3);
        row.push(A); if (!best || A < best.A) best = {A, kd, kw, bf};
      }
      aic.push(row);
    }
    const {kd, kw, bf} = best;
    const comp = (a, b) => M.range(N).map(t => { let s = 0; for (let j = a; j < b; j++) s += bf[j] * X[t][j]; return s; });
    const s24 = comp(1, 1 + 2 * KD), s168 = comp(1 + 2 * KD, PC), det = s24.map((v, t) => bf[0] + v + s168[t]);
    const eta = M.range(T).map(t => y[t] - det[t]);
    const css = (ph, th) => { let s = 0, ep = 0; for (let t = 1; t < T; t++){ ep = eta[t] - ph * eta[t - 1] - th * ep; s += ep * ep; } return s; };
    let bA = null;
    for (let i = 0; i <= 74; i++) for (let j = 0; j <= 80; j++){ const ph = -.5 + i * .02, th = -.8 + j * .02, s = css(ph, th); if (!bA || s < bA.s) bA = {s, ph, th}; }
    const phi = bA.ph, th = bA.th, sig = Math.sqrt(bA.s / (T - 1)), e = Array(T).fill(0);
    for (let t = 1; t < T; t++) e[t] = eta[t] - phi * eta[t - 1] - th * e[t - 1];
    const etaF = []; for (let h = 0; h < H; h++) etaF.push(h ? phi * etaF[h - 1] : phi * eta[T - 1] + th * e[T - 1]);
    const psi = [1]; for (let j = 1; j < H; j++) psi.push(j === 1 ? phi + th : phi * psi[j - 1]);
    const sdh = psi.map((_, h) => sig * Math.sqrt(M.sum(psi.slice(0, h + 1).map(p => p * p))));
    const fc = M.range(H).map(h => det[T + h] + etaF[h]), lo = fc.map((v, h) => v - 1.96 * sdh[h]), hi = fc.map((v, h) => v + 1.96 * sdh[h]);
    const test = y.slice(T), snaive = y.slice(T - 168, T - 168 + H), mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    const b11 = fit(1, 0), under = M.range(N).map(t => M.dot(b11, X[t]));
    const harm = (k, w) => { const j = w ? 2 * KD + 2 * k - 1 : 2 * k - 1; return [bf[j], bf[j + 1]]; };
    const amp = (k, w) => Math.hypot(...harm(k, w));
    const wave = (ks, w, n) => M.range(n).map(i => { const t = i / (n - 1) * (w ? 168 : 24); return M.sum(ks.map(k => { const [a, b] = harm(k, w), f = 2 * Math.PI * k * t / (w ? 168 : 24); return a * Math.sin(f) + b * Math.cos(f); })); });
    return {T, H, N, y, kd, kw, KD, KW, aic, aicMin:best.A, s24, s168, det, b0:bf[0], eta, e, phi, th, sig, fc, lo, hi, test, snaive, mae, maeN, under,
      amp, wave, r1eta:acf(eta, 1), r1e:acf(e.slice(1), 1), etaFull:eta.concat(etaF)};
  },
  steps:[
    {t:'Série horária', d:'ciclos de 24 h e 168 h', cap:'Quatro semanas de carga horária: um formato diário com picos de manhã e à noite, e um vale no fim de semana. São duas sazonalidades com períodos 24 e 168, grandes demais para dummies.',
     live:R => `y_T=${tn(R.y[R.T - 1], 1)}\\,\\text{MW},\\quad m_1=24,\\;m_2=168,\\quad n=${R.T}\\text{ h}`},
    {t:'Fourier 24 h', d:'$K_d$ pares seno/cosseno', cap:'Cada par seno/cosseno de frequência $k/24$ é uma onda com amplitude e fase próprias, estimadas por OLS. Somadas, desenham o formato médio do dia; harmônicos altos dão picos mais agudos.',
     live:R => `K_d=${R.kd}:\\quad A_1=${tn(R.amp(1, 0), 1)},\\;A_2=${tn(R.amp(2, 0), 1)},\\;A_3=${tn(R.amp(3, 0), 1)}\\qquad(A_k=\\sqrt{a_k^2+b_k^2})`},
    {t:'Fourier 168 h', d:'$K_w$ pares semanais', cap:'Os harmônicos de 168 h descrevem o que muda entre os dias: aqui, o vale de sábado e domingo. Frequências que coincidem com as diárias (k = 7, 14…) ficam de fora.',
     live:R => `K_w=${R.kw}:\\quad A^{(168)}_1=${tn(R.amp(1, 1), 1)},\\;A^{(168)}_2=${tn(R.amp(2, 1), 1)}`},
    {t:'K por AIC', d:'parcimônia: $2K$ vs. $m-1$', cap:'Os 60 pares ($K_d$, $K_w$) são ajustados na mesma amostra e o AIC pune cada coeficiente extra. Com K pequeno o formato do dia fica raso (linha tracejada no gráfico); o mínimo do AIC equilibra ajuste e parcimônia.',
     live:R => `\\min\\text{AIC}=${tn(R.aicMin, 1)}\\;\\text{em}\\;(K_d,K_w)=(${R.kd},${R.kw}):\\;\\;${2 * R.kd + 2 * R.kw}\\;\\text{coeficientes vs. }23+167\\text{ dummies}`},
    {t:'Erros ARMA', d:'memória curta em $\\eta_t$', cap:'O resíduo da parte determinística ainda tem inércia de poucas horas. Um ARMA(1,1) estimado por CSS absorve essa memória; a inovação que sobra é quase ruído branco.',
     live:R => `\\hat\\phi=${tn(R.phi, 2)},\\;\\hat\\theta=${tn(R.th, 2)},\\;\\hat\\sigma=${tn(R.sig, 2)}\\qquad r_1(\\eta)=${tn(R.r1eta, 2)}\\to r_1(\\varepsilon)=${tn(R.r1e, 2)}`},
    {t:'Previsão 24 h', d:'Fourier futuro + ARMA', cap:'Os senos e cossenos são conhecidos no futuro: basta avaliá-los nas horas seguintes. O termo ARMA corrige as primeiras horas com o desvio atual e converge a zero; os pesos ψ abrem o intervalo.',
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)}\\;[${tn(R.lo[0], 1)};\\,${tn(R.hi[0], 1)}]_{95\\%}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs.}\\;${tn(R.maeN, 2)}_{\\text{sazonal}}`}
  ],
  live:R => `\\text{MAE}_{\\text{DHR}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal 168 h}}=${tn(R.maeN, 2)}\\quad${2 * R.kd + 2 * R.kw + 1}\\text{ coeficientes}+\\phi,\\theta`,
  formula:[
    [[0, 'y_t'], '=', '\\beta_0', '+', [1, '\\textstyle\\sum_{k=1}^{K_d}\\big[a_k\\sin\\frac{2\\pi kt}{24}+b_k\\cos\\frac{2\\pi kt}{24}\\big]'], '+', [2, '\\textstyle\\sum_{k=1}^{K_w}\\big[c_k\\sin\\frac{2\\pi kt}{168}+d_k\\cos\\frac{2\\pi kt}{168}\\big]'], '+', [4, '\\eta_t']],
    [[3, '(K_d,K_w)=\\arg\\min\\,\\text{AIC}'], '\\quad', [4, '(1-\\phi B)\\,\\eta_t=(1+\\theta B)\\,\\varepsilon_t'], '\\quad', [5, '\\hat y_{T+h}=\\hat s(T+h)+\\hat\\eta_{T+h|T}']]
  ],
  diagram(K, R){
    const T = R.T, kd = R.kd, kw = R.kw, n = 73;
    const dRows = [[1], [2], [3], M.range(Math.max(0, kd - 3), 4)].filter(k => k.length && k[0] <= kd);
    const wRows = [[1], [2], M.range(Math.max(0, kw - 2), 3)].filter(k => k.length && k[0] <= kw);
    const dW = dRows.map(k => R.wave(k, 0, n)), wW = wRows.map(k => R.wave(k, 1, 169));
    const dA = Math.max(...dW.flat().map(Math.abs)), wA = Math.max(...wW.flat().map(Math.abs)) || 1;
    const lbl = k => k.length > 1 ? `k=${k[0]}…${k[k.length - 1]}` : `k=${k[0]}`;
    const fan = (ys, cy, s) => ys.map(yk => { const sn = Math.max(-.72, Math.min(.72, (yk - cy) / 50)), ex = 196 - 13 * Math.sqrt(1 - sn * sn), ey = cy + 13 * sn; return K.edge([[150, yk], [+f1(ex), +f1(ey)]], {s, curve:'h', noarrow:true}); }).join('');
    const dy = [40, 64, 88, 112].slice(0, dRows.length), wy = [162, 186, 210].slice(0, wRows.length);
    const rows = (W, ys, A, s, labs) => W.map((d, i) => `${K.txt(48, ys[i] + 3.5, labs[i], {c:'tm', a:'end', s})}${K.line(54, ys[i], 150, ys[i], {s, c:'dsh'})}${K.curve(K.sv(d, {x:54, y:ys[i] - 9, w:96, h:18, lo:-A, hi:A}), {s, n:s})}`).join('');
    const ai = R.aic.flat(), amin = Math.min(...ai), amax = Math.max(...ai);
    const gv = R.aic.map(rw => rw.map(v => 1 - Math.pow((v - amin) / (amax - amin), .35)));
    const tail = R.y.slice(T - 48, T), lo = Math.min(...tail, ...R.lo) - 2, hi = Math.max(...tail, ...R.hi) + 2;
    const hb = {x:460, y:142, w:136, h:104, lo, hi}, fb = {x:596, y:142, w:68, h:104, lo, hi};
    return `
      ${K.txt(100, 22, `base 24 h · $K_d$ = ${kd}`, {c:'t2', s:1})}
      ${rows(dW, dy, dA, 1, dRows.map(lbl))}
      ${fan(dy, 76, 1)}
      ${K.op({x:196, y:76, t:'Σ', s:1, n:1})}
      ${K.txt(100, 144, `base 168 h · $K_w$ = ${kw}`, {c:'t2', s:2})}
      ${rows(wW, wy, wA, 2, wRows.map(lbl))}
      ${fan(wy, 186, 2)}
      ${K.op({x:196, y:186, t:'Σ', s:2, n:2})}
      ${K.edge([[209, 76], [228, 76]], {s:1})}
      ${K.txt(304, 36, 'sazonalidade diária $s_{24}(t)$', {c:'t2', s:1})}
      ${K.box({x:228, y:44, w:152, h:64, s:1, n:1})}
      ${K.spark({x:236, y:52, w:136, h:48, data:R.s24.slice(T - 48, T), s:1, n:1})}
      ${K.edge([[209, 186], [228, 186]], {s:2})}
      ${K.txt(304, 146, 'sazonalidade semanal $s_{168}(t)$', {c:'t2', s:2})}
      ${K.box({x:228, y:154, w:152, h:64, s:2, n:2})}
      ${K.spark({x:236, y:162, w:136, h:48, data:R.s168.slice(T - 168, T), s:2, n:2})}
      ${K.txt(102, 234, 'inovação $ε_t$', {c:'t2', s:4})}
      ${K.box({x:54, y:240, w:96, h:36, s:4, n:4, badge:false})}
      ${K.spark({x:60, y:244, w:84, h:28, data:R.e.slice(T - 168, T), s:4, n:4})}
      ${K.edge([[150, 258], [228, 258]], {s:4})}
      ${K.box({x:228, y:236, w:152, h:44, t:'ARMA(1,1)', sub:`φ = ${nfm(R.phi, 2)} · θ = ${nfm(R.th, 2)}`, s:4, n:4})}
      ${K.edge([[380, 76], [412, 76], [412, 173]], {s:1})}
      ${K.edge([[380, 186], [399, 186]], {s:2})}
      ${K.edge([[380, 258], [412, 258], [412, 199]], {s:4, lbl:'$η_t$', lp:[396, 251]})}
      ${K.op({x:412, y:186, t:'Σ', s:1, n:1, hot:[1, 2, 4]})}
      ${K.txt(428, 168, '+ $β_0$', {c:'tm', a:'start', s:1})}
      ${K.edge([[425, 186], [452, 186]], {s:1})}
      ${K.txt(562, 20, 'AIC($K_d$, $K_w$) · 60 modelos', {c:'t2', s:3})}
      ${K.grid({x:482, y:28, vals:gv, cw:16, ch:11, s:3, n:3})}
      ${outline(482 + (kd - 1) * 16 - 1, 28 + kw * 11 - 1, 16.6, 11.6, {s:3, hot:[3]})}
      ${K.txt(476, 36.5, '0', {c:'tm', a:'end', s:3})}${K.txt(476, 91.5, '5', {c:'tm', a:'end', s:3})}${K.txt(470, 65, '$K_w$', {c:'tm', a:'end', s:3})}
      ${K.txt(489, 106, '1', {c:'tm', s:3})}${K.txt(633, 106, '10', {c:'tm', s:3})}${K.txt(562, 106, `$K_d$ · mínimo em (${kd}, ${kw})`, {c:'tm', s:3, n:3, hot:[3]})}
      ${K.box({x:452, y:118, w:220, h:136, s:0, n:0, badge:false})}
      ${K.txt(462, 134, 'carga $y_t$ (48 h)', {c:'t2', a:'start', s:0})}
      ${K.txt(662, 134, 'previsão 24 h', {c:'tc', a:'end', s:5, n:5})}
      ${K.spark({...hb, data:tail, s:0, n:0})}
      ${band(R.lo, R.hi, fb, {s:5, n:5, op:.2})}
      ${K.line(596, 140, 596, 248, {s:5, c:'dsh'})}
      ${K.curve(K.sv(R.fc, fb), {s:5, n:5})}
      ${K.txt(562, 274, `MAE ${nf(R.mae, 2)} · sazonal ${nf(R.maeN, 2)}`, {c:'tmb', s:5, n:5, hot:[5]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 168, wd = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'hora (última semana + 24 h)',
      xticks:[...wd.map((d, i) => [x0 + 24 * i, d]), [T, 'origem']],
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.64, ylabel:'carga (MW)', layers:[
          {type:'line', pts:P(R.y, x0, T), s:0, n:0, c:'obs', w:1.4, label:'observado'},
          {type:'line', pts:P(R.s24.map(v => v + R.b0), x0, R.N), s:1, n:1, w:1.3, c:'only', hot:[1]},
          {type:'line', pts:P(R.det, x0, T), s:2, n:2, w:1.3, label:'Fourier 24 h + 168 h', hot:[2]},
          {type:'line', pts:P(R.under, x0, T), s:3, n:3, w:1.6, dash:true, c:'only', hot:[3]},
          {type:'band', lo:R.lo, hi:R.hi, x0:T, s:5, n:5, op:.2},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.3, label:'previsão', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.36, ylabel:'$s_{24}$ · $s_{168}$ · $η_t$', layers:[
          {type:'line', pts:P(R.s24, x0, R.N), s:1, n:1, w:1.2, hot:[1]},
          {type:'line', pts:P(R.s168, x0, R.N), s:2, n:2, w:1.8, hot:[2]},
          {type:'line', pts:P(R.etaFull, x0, R.N), s:4, n:4, w:1.1, hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$K_d$', v:R.kd, dec:0, s:3},
        {label:'$K_w$', v:R.kw, dec:0, s:3},
        {label:'MAE', v:R.mae, dec:2, s:5, n:5},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   Prophet: tendência por partes + Fourier + feriados (MAP)
   =================================================================== */
LAB.add({
  id:'prophet', ord:30, tipo:'regdin', fam:'dr', apps:['demanda', 'escala'], topics:['prophet', 'calendar_effects'],
  name:'Prophet — tendência, sazonalidade e feriados',
  title:'Tendência linear por partes com changepoints esparsos, Fourier anual e feriados somados, ajustados por MAP',
  oque:'Um modelo aditivo $y=g+s+h+\\varepsilon$: tendência linear por partes cujos saltos de taxa $\\delta_j$ têm prior de Laplace (quase todos encolhem a zero), sazonalidade por série de Fourier e feriados como dummies.',
  quando:'Séries diárias ou semanais de negócio com sazonalidade forte, várias temporadas de histórico, feriados e eventos conhecidos, e analistas que precisam ler e ajustar os componentes.',
  limite:'Não tem termo autorregressivo: a autocorrelação de curto prazo fica no resíduo. Raramente supera ETS, ARIMA ou boosting bem ajustados; valide com origem rolante.',
  exec:'real',
  execNote:'Vendas semanais sintéticas (182 semanas de treino, 26 de teste) com tendência em três trechos, sazonalidade anual e três feriados (Black Friday, Natal, Carnaval móvel). O ajuste é o <b>MAP do Prophet</b> com y/máx e t ∈ [0, 1]: 25 changepoints nos primeiros 80% do histórico, prior Laplace(0; 0,05) nos δ (resolvida por mínimos quadrados reponderados), Fourier anual com K = 10 e prior normal nos demais. O intervalo de 80% vem de 300 tendências futuras simuladas, como no Prophet.',
  summary:'A tendência se dobra só onde os dados pedem; Fourier e feriados entram por cima, e a previsão é a soma dos três. A incerteza vem de supor que o futuro terá changepoints com a mesma frequência e magnitude média do passado.',
  run(){
    const N = 208, H = 26, T = N - H, Pd = 52.18, r = M.rng(5);
    const BF = [47, 99, 151, 204], NAT = [51, 103, 155, 207], CAR = [7, 61, 111, 164];
    const g0 = t => t < 70 ? 100 + .35 * t : t < 130 ? 124.5 + .95 * (t - 70) : 181.5 + .15 * (t - 130);
    const y = []; let u = 0;
    for (let t = 0; t < N; t++){
      const w = 2 * Math.PI * t / Pd;
      u = .4 * u + 2.6 * M.randn(r);
      y.push(g0(t) + 9 * Math.sin(w + .9) + 5 * Math.cos(2 * w + .3) + 2.5 * Math.sin(3 * w) + (BF.includes(t) ? 22 : 0) + (NAT.includes(t) ? 30 : 0) - (CAR.includes(t) ? 10 : 0) + u);
    }
    const ymax = Math.max(...y.slice(0, T)), ys = y.map(v => v / ymax), ts = t => t / (T - 1);
    const S = 25, hist = Math.floor(T * .8), cpi = M.range(S).map(j => Math.round((j + 1) * (hist - 1) / S)), cps = cpi.map(ts), KF = 10;
    const row = t => { const x = ts(t), w = 2 * Math.PI * t / Pd, f = []; for (let k = 1; k <= KF; k++) f.push(Math.sin(k * w), Math.cos(k * w)); return [1, x, ...cps.map(c => Math.max(0, x - c)), ...f, +BF.includes(t), +NAT.includes(t), +CAR.includes(t)]; };
    const p = 2 + S + 2 * KF + 3, X = M.range(N).map(row), Xt = X.slice(0, T), XtX = gram(Xt), Xy = xty(Xt, ys);
    const iD = j => j >= 2 && j < 2 + S, iF = j => j >= 2 + S && j < 2 + S + 2 * KF, iH = j => j >= 2 + S + 2 * KF, tau = .05;
    const rss = b => M.sum(Xt.map((rw, t) => (ys[t] - M.dot(b, rw)) ** 2));
    let beta = M.solve(XtX.map((rw, i) => rw.map((v, j) => v + (i === j ? (iD(i) ? 1e-3 : 1e-8) : 0))), Xy), sig2 = rss(beta) / T;
    for (let it = 0; it < 60; it++){
      const A = XtX.map((rw, i) => rw.map((v, j) => i !== j ? v : v + (iD(i) ? sig2 / tau / (Math.abs(beta[i]) + 1e-6) : (iF(i) || iH(i)) ? sig2 / 100 : 1e-8)));
      beta = M.solve(A, Xy); sig2 = rss(beta) / T;
    }
    const part = f => M.range(N).map(t => { let s = 0; for (let j = 0; j < p; j++) if (f(j)) s += beta[j] * X[t][j]; return s * ymax; });
    const g = part(j => j < 2 + S), s = part(iF), h = part(iH), fit = g.map((v, t) => v + s[t] + h[t]);
    const dl = beta.slice(2, 2 + S), dmax = Math.max(...dl.map(Math.abs)), active = dl.map(v => Math.abs(v) > .05 * dmax);
    const slope = (beta[1] + M.sum(dl)) * ymax / (T - 1), slope0 = beta[1] * ymax / (T - 1);
    const rs = M.rng(99), lam = M.mean(dl.map(Math.abs)) + 1e-8, sigma = Math.sqrt(sig2), NS = 300;
    const tF = M.range(H).map(k => ts(T + k)), tmax = tF[H - 1];
    const pois = mu => { const L = Math.exp(-mu); let k = 0, q = 1; do { k++; q *= rs(); } while (q > L); return k - 1; };
    const lap = () => { const v = rs() - .5; return -lam * Math.sign(v) * Math.log(1 - 2 * Math.abs(v)); };
    const sims = [], trends = [];
    for (let i = 0; i < NS; i++){
      const nc = pois(S * (tmax - 1)), locs = M.range(nc).map(() => 1 + rs() * (tmax - 1)), ds = locs.map(lap);
      const tr = tF.map((x, k) => { let v = g[T + k] / ymax; locs.forEach((c, q) => { if (x > c) v += ds[q] * (x - c); }); return v * ymax; });
      if (i < 18) trends.push(tr);
      sims.push(tr.map((v, k) => v + s[T + k] + h[T + k] + sigma * ymax * M.randn(rs)));
    }
    const q = pp => M.range(H).map(k => M.quantile(sims.map(sm => sm[k]), pp));
    const lo = q(.1), hi = q(.9), fc = fit.slice(T), test = y.slice(T);
    const mape = 100 * M.mean(test.map((v, i) => Math.abs(v - fc[i]) / v)), cov = 100 * M.mean(test.map((v, i) => +(v >= lo[i] && v <= hi[i])));
    const kap = j => beta[2 + S + 2 * KF + j] * ymax, sT = s.slice(0, T);
    return {N, H, T, y, g, s, h, fit, fc, lo, hi, test, mape, cov, cpi, cps, dl, dmax, active, nAct:active.filter(Boolean).length, slope, slope0, trends,
      kBF:kap(0), kNat:kap(1), kCar:kap(2), sAmp:Math.max(...sT) - Math.min(...sT), ymax, NS, BF, NAT, CAR};
  },
  steps:[
    {t:'Série semanal', d:'vendas, 3,5 anos', cap:'Vendas semanais com tendência que muda de inclinação, sazonalidade anual e picos de feriado. O Prophet trabalha em escala: y dividido pelo máximo e o tempo do treino mapeado em [0, 1].',
     live:R => `y_T=${tn(R.y[R.T - 1], 0)},\\quad n=${R.T}\\text{ semanas},\\quad \\tilde y=y/${tn(R.ymax, 0)},\\;\\tilde t\\in[0,1]`},
    {t:'Tendência por partes', d:'changepoints e prior Laplace', cap:'25 changepoints candidatos, espaçados nos primeiros 80% do histórico, podem mudar a taxa de crescimento. A prior de Laplace age como um lasso: quase todos os saltos δ encolhem a zero e só sobram as dobras que os dados exigem.',
     live:R => `S=25,\\;\\tau=0{,}05:\\;\\;${R.nAct}\\text{ changepoints ativos};\\quad\\text{taxa }${tn(R.slope0, 2)}\\to${tn(R.slope, 2)}\\text{ por semana}`},
    {t:'Sazonalidade de Fourier', d:'$K=10$ harmônicos anuais', cap:'A sazonalidade anual é uma série de Fourier com período de 52,18 semanas e 10 pares seno/cosseno (o padrão do Prophet), com prior normal que suaviza os coeficientes.',
     live:R => `s(t):\\;K=10,\\;P=52{,}18\\text{ sem.},\\quad\\max s-\\min s=${tn(R.sAmp, 1)}`},
    {t:'Feriados', d:'dummies com efeito próprio', cap:'Cada evento ganha um coeficiente κ, aplicado na semana em que cai, inclusive no futuro: Black Friday e Natal elevam as vendas, o Carnaval (móvel) as reduz.',
     live:R => `\\hat\\kappa_{\\text{BF}}=${tn(R.kBF, 1)},\\quad\\hat\\kappa_{\\text{Natal}}=${tn(R.kNat, 1)},\\quad\\hat\\kappa_{\\text{Carnaval}}=${tn(R.kCar, 1)}`},
    {t:'Soma e incerteza', d:'$\\hat y=g+s+h$ e leque', cap:'A previsão é a soma dos componentes. O intervalo simula tendências futuras com changepoints na mesma frequência do passado e saltos Laplace de escala média |δ|: por isso ele se abre com o horizonte. Aqui a cobertura fica abaixo dos 80%: o resíduo tem memória AR(1), que o Prophet não modela.',
     live:R => `\\hat y_{T+h}=\\hat g+\\hat s+\\hat h:\\quad\\text{MAPE}=${tn(R.mape, 1)}\\%,\\quad\\text{cobertura do IC 80\\%}=${tn(R.cov, 0)}\\%`}
  ],
  live:R => `${R.nAct}\\text{ dobras ativas de 25},\\quad\\hat\\kappa_{\\text{Natal}}=${tn(R.kNat, 1)},\\quad\\text{MAPE}=${tn(R.mape, 1)}\\%,\\quad ${R.NS}\\text{ tendências simuladas}`,
  formula:[
    [[0, 'y(t)'], '=', [1, 'g(t)'], '+', [2, 's(t)'], '+', [3, 'h(t)'], '+\\,\\varepsilon_t', '\\qquad', [1, 'g(t)=kt+m+\\textstyle\\sum_j\\delta_j\\,(t-s_j)_+,\\;\\;\\delta_j\\sim\\text{Laplace}(0,\\tau)']],
    [[2, 's(t)=\\textstyle\\sum_{k=1}^{10}\\big[a_k\\sin\\frac{2\\pi kt}{P}+b_k\\cos\\frac{2\\pi kt}{P}\\big]'], '\\quad', [3, 'h(t)=\\textstyle\\sum_i\\kappa_i\\,\\mathbf 1_{D_i}(t)'], '\\quad', [4, '\\hat y_{T+h}=\\hat g+\\hat s+\\hat h']]
  ],
  diagram(K, R){
    const T = R.T, yt = R.y.slice(0, T), glo = Math.min(...yt), ghi = Math.max(...yt);
    const gb = {x:136, y:44, w:236, h:40, lo:glo, hi:ghi}, X = t => 136 + t / (T - 1) * 236;
    const Yg = v => gb.y + gb.h - (v - glo) / (ghi - glo) * gb.h;
    const ticks = R.cpi.map((t, j) => K.line(f1(X(t)), 87, f1(X(t)), R.active[j] ? 92 : 90, {s:1, n:1, hot:R.active[j] ? [1] : []})).join('');
    const dots = R.cpi.map((t, j) => R.active[j] ? K.circle(f1(X(t)), f1(Yg(R.g[t])), 2.8, {s:1, n:1, c:'solid'}) : '').join('');
    const lapl = M.range(41).map(i => { const v = (i - 20) / 6; return Math.exp(-Math.abs(v)); });
    const sT = R.s.slice(0, T), hT = R.h.slice(0, T), hl = Math.min(...hT), hh = Math.max(...hT);
    const hy = R.y.slice(T - 104, T), lo = Math.min(...hy, ...R.lo) - 3, hi = Math.max(...hy, ...R.hi) + 3;
    const ob = {x:460, y:118, w:163, h:128, lo, hi}, fb = {x:623, y:118, w:41, h:128, lo, hi};
    const gl = R.g.slice(T - 26, T), tlo = Math.min(...gl, ...R.trends.flat()), thi = Math.max(...gl, ...R.trends.flat());
    const tb1 = {x:462, y:40, w:101, h:32, lo:tlo, hi:thi}, tb2 = {x:563, y:40, w:101, h:32, lo:tlo, hi:thi};
    return `
      ${K.box({x:8, y:50, w:84, h:44, t:'$t$', sub:'semanas', s:0, n:0})}
      ${K.box({x:8, y:222, w:84, h:52, t:'eventos', sub:'do calendário', s:0, n:0, badge:false})}
      ${K.edge([[92, 72], [124, 72]], {s:1})}
      ${K.edge([[108, 72], [108, 174], [124, 174]], {s:2})}
      ${K.edge([[92, 248], [124, 248]], {s:3})}
      ${K.box({x:124, y:20, w:260, h:112, s:1, n:1})}
      ${K.txt(136, 36, 'tendência por partes $g(t)$', {c:'t1', a:'start', s:1})}
      ${K.curve(K.sv(yt, gb), {s:1, col:'#9fb0bf', c:'thin'})}
      ${K.curve(K.sv(R.g.slice(0, T), gb), {s:1, n:1})}
      ${ticks}${dots}
      ${K.line(136, 108, 330, 108, {s:1, c:'dsh'})}
      ${barsAt(R.cpi.map(t => +f1(X(t))), R.dl, {y0:108, sc:12 / R.dmax, w:4, s:1, n:1})}
      ${K.curve(K.sv(lapl, {x:338, y:96, w:38, h:18, lo:0, hi:1}), {s:1, n:1, c:'thin'})}
      ${K.txt(357, 126, 'Laplace', {c:'tm', s:1})}
      ${K.box({x:124, y:144, w:260, h:60, s:2, n:2})}
      ${K.txt(136, 160, 'sazonalidade $s(t)$ · Fourier, $K$ = 10', {c:'t1', a:'start', s:2})}
      ${K.spark({x:136, y:166, w:236, h:32, data:sT, s:2, n:2})}
      ${K.box({x:124, y:216, w:260, h:64, s:3, n:3})}
      ${K.txt(136, 232, 'feriados $h(t)$: BF, Natal, Carnaval', {c:'t1', a:'start', s:3})}
      ${K.bars({x:136, y:238, w:236, h:36, data:hT, lo:hl, hi:hh, signed:true, gap:0, s:3, n:3})}
      ${K.edge([[384, 76], [420, 76], [420, 161]], {s:1})}
      ${K.edge([[384, 174], [407, 174]], {s:2})}
      ${K.edge([[384, 248], [420, 248], [420, 187]], {s:3})}
      ${K.op({x:420, y:174, t:'Σ', s:1, n:1, hot:[1, 4]})}
      ${K.edge([[433, 174], [452, 174]], {s:4})}
      ${K.box({x:452, y:18, w:220, h:60, s:4, n:4})}
      ${K.txt(462, 33, 'tendências futuras simuladas', {c:'t2', a:'start', s:4})}
      ${K.spark({...tb1, data:gl, s:4, n:1, hot:[]})}
      ${R.trends.map(tr => K.curve(K.sv([gl[25], ...tr], tb2), {s:4, n:4, c:'thin', style:'stroke-opacity:.5'})).join('')}
      ${K.edge([[562, 78], [562, 92]], {s:4})}
      ${K.box({x:452, y:92, w:220, h:164, s:0, n:0, badge:false})}
      ${K.txt(462, 108, 'vendas semanais', {c:'t2', a:'start', s:0})}
      ${K.txt(662, 108, '$ŷ = g + s + h$', {c:'tc', a:'end', s:4, n:4})}
      ${K.spark({...ob, data:hy, s:0, n:0})}
      ${band(R.lo, R.hi, fb, {s:4, n:4, op:.2})}
      ${K.line(623, 114, 623, 250, {s:4, c:'dsh'})}
      ${K.curve(K.sv(R.fc, fb), {s:4, n:4})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[40, R.N - 1], xlabel:'semana',
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.64, ylabel:'vendas (R$ mil)', layers:[
          {type:'line', pts:P(R.y, 40, T), s:0, n:0, c:'obs', w:1.3, label:'observado'},
          {type:'line', pts:P(R.g, 40, R.N), s:1, n:1, w:1.8, label:'tendência $g(t)$', hot:[1]},
          {type:'dots', pts:R.cpi.filter((t, j) => R.active[j] && t >= 40).map(t => [t, R.g[t]]), s:1, n:1, c:'solid', r:3.2},
          {type:'line', pts:P(R.fit, 40, T), s:3, n:3, w:1.1, c:'only', hot:[3]},
          {type:'band', lo:R.lo, hi:R.hi, x0:T, s:4, n:4, op:.2, label:'IC 80%'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.2, label:'$g + s + h$', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.36, ylabel:'$s(t)$ · $h(t)$', layers:[
          {type:'line', pts:P(R.s, 40, R.N), s:2, n:2, w:1.5, label:'$s(t)$', hot:[2]},
          {type:'bars', pts:P(R.h, 40, R.N), s:3, n:3, signed:true, wf:1, label:'$h(t)$'}
        ]}
      ],
      readouts:[
        {label:'dobras ativas', v:R.nAct, dec:0, s:1},
        {label:'MAPE', v:R.mape, dec:1, suf:'%', s:4},
        {label:'cobertura 80%', v:R.cov, dec:0, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   GAM: P-splines (B-splines cúbicas + penalidade de 2ª diferença), λ por GCV
   =================================================================== */
LAB.add({
  id:'gam', ord:40, tipo:'regdin', fam:'dr', apps:['financas', 'macro'], topics:['gam'],
  name:'GAM — splines penalizadas',
  title:'Volatilidade semanal do dólar em função do retorno da semana anterior (curva em U) e do IPCA em 12 meses (dados reais)',
  oque:'Um modelo aditivo $y=\\beta_0+f_1(x_1)+f_2(x_2)+\\varepsilon$ em que cada $f_j$ é uma combinação de funções-base (B-splines) e uma penalidade de curvatura $\\lambda\\beta^\\top S\\beta$ decide quão suave ela fica.',
  quando:'Efeitos não lineares de variáveis observadas. Em risco de mercado, o exemplo clássico é a volatilidade: sobe depois de grandes quedas e de grandes altas, e nenhuma reta descreve esse U.',
  limite:'Splines extrapolam mal fora da faixa observada, e as curvas mostram associação: IPCA alto coincide com períodos de crise. Com erros autocorrelacionados, o GCV escolhe pouca suavidade, como na curva do IPCA aqui: leia o nível geral, não as ondulações.',
  exec:'real',
  execNote:'<b>Dados reais</b>: dólar diário (SGS 1) agregado em semanas desde 2012 e IPCA em 12 meses (SGS 13522), usado com dois meses de atraso, para contar só com o que já foi divulgado. $y$ é o log da volatilidade realizada. Base de <b>10 B-splines cúbicas</b> por variável e penalidade de 2ª diferença (P-splines de Eilers e Marx); 169 pares (λ₁, λ₂) avaliados por GCV; as 104 últimas semanas são o teste, previsto uma semana à frente. O modelo não inclui a volatilidade passada, que um GARCH usaria.',
  summary:'Cada efeito é uma soma ponderada de funções-base; a penalidade troca ajuste por suavidade e o GCV escolhe o ponto. O resultado é legível: um U para o retorno do dólar e um nível de risco maior nos períodos de inflação alta.',
  run(){
    const S = MAC.fxSem, N = S.r.length - 1, H = 104, T = N - H, vol = S.v.slice(1), y = vol.map(Math.log);
    const ret = S.r.slice(0, N), ip = S.m.slice(0, N).map(m => MAC.ipca12[Math.max(0, m - 2)]);
    const KB = 10, cub = v => v < 0 || v >= 4 ? 0 : v < 1 ? v ** 3 / 6 : v < 2 ? (-3 * v ** 3 + 12 * v ** 2 - 12 * v + 4) / 6 : v < 3 ? (3 * v ** 3 - 24 * v ** 2 + 60 * v - 44) / 6 : (4 - v) ** 3 / 6;
    const base = x => { const lo = Math.min(...x) - .01, hi = Math.max(...x) + .01, d = (hi - lo) / (KB - 3); return {lo, hi, B:v => M.range(KB).map(j => cub((v - (lo + (j - 3) * d)) / d))}; };
    const b_1 = base(ret), b_2 = base(ip), B1 = b_1.B, B2 = b_2.B;
    const D2 = M.range(KB - 2).map(i => { const w = Array(KB).fill(0); w[i] = 1; w[i + 1] = -2; w[i + 2] = 1; return w; }), S1 = gram(D2), p = 1 + 2 * KB;
    const X = M.range(N).map(t => [1, ...B1(ret[t]), ...B2(ip[t])]), Xt = X.slice(0, T), G = gram(Xt), g = xty(Xt, y), yy = M.sum(y.slice(0, T).map(v => v * v));
    const evalL = (l1, l2) => {
      const A = G.map((rw, i) => rw.map((v, j) => { let s = v; if (i && j && i <= KB && j <= KB) s += l1 * S1[i - 1][j - 1]; if (i > KB && j > KB) s += l2 * S1[i - 1 - KB][j - 1 - KB]; if (i === j && i) s += 1e-4; return s; }));
      const Ai = inv(A), b = mv(Ai, g); let edf = 0, e1 = 0, e2 = 0;
      for (let i = 0; i < p; i++){ let s = 0; for (let k = 0; k < p; k++) s += Ai[i][k] * G[k][i]; edf += s; if (i >= 1 && i <= KB) e1 += s; else if (i > KB) e2 += s; }
      const rss = yy - 2 * M.dot(b, g) + M.dot(b, mv(G, b)); return {gcv:T * rss / (T - edf) ** 2, edf, e1, e2, rss, b, Ai, l1, l2};
    };
    const LG = M.range(13).map(k => Math.pow(10, -1 + .5 * k)); let best = null; const tab = [];
    LG.forEach((l1, i) => { tab.push([]); LG.forEach(l2 => { const o = evalL(l1, l2); tab[i].push(o.gcv); if (!best || o.gcv < best.gcv) best = o; }); });
    const j2 = LG.indexOf(best.l2), gcvCurve = tab.map(rw => rw[j2]), i1 = LG.indexOf(best.l1), b = best.b, sig2 = best.rss / (T - best.edf);
    const parcial = (B, x, off) => {
      const co = b.slice(off, off + KB), Bx = x.slice(0, T).map(B), bb = M.range(KB).map(j => M.mean(Bx.map(r => r[j]))), m = M.dot(co, bb), s = x.slice().sort((a, c) => a - c), q0 = s[Math.floor(.005 * s.length)], q1 = s[Math.floor(.995 * s.length)];
      const gr = M.range(61).map(i => q0 + i * (q1 - q0) / 60), f = gr.map(v => M.dot(co, B(v)) - m);
      const se = gr.map(v => { const c = B(v).map((u, j) => u - bb[j]); let a = 0; for (let i = 0; i < KB; i++) for (let j = 0; j < KB; j++) a += c[i] * best.Ai[i + off][j + off] * c[j]; return Math.sqrt(sig2 * a); });
      return {gr, f, se, c:x.map(v => M.dot(co, B(v)) - m), em:v => M.dot(co, B(v)) - m, bas:M.range(KB).map(j => gr.map(v => B(v)[j])), cen:co.map(v => v - M.mean(co)), q0, q1};
    };
    const F1 = parcial(B1, ret, 1), F2 = parcial(B2, ip, 1 + KB), yh = X.map(r => M.dot(b, r)), sd = Math.sqrt(sig2), ex = a => a.map(Math.exp);
    const XL = M.range(N).map(t => [1, ret[t], ip[t]]), bL = M.ols(XL.slice(0, T), y.slice(0, T)), yL = XL.map(r => M.dot(bL, r)), cte = M.mean(y.slice(0, T));
    const te = y.slice(T), rm = f => Math.sqrt(M.mean(te.map((v, i) => (v - f[i]) ** 2))), big = evalL(1e7, best.l2), x0 = T - 104;
    const iMin = F1.f.indexOf(Math.min(...F1.f));
    return {N, T, H, x0, y, vol, ret, ip, F1, F2, fit:ex(yh), fc:ex(yh.slice(T)), lo:yh.slice(T).map(v => Math.exp(v - 1.96 * sd)), hi:yh.slice(T).map(v => Math.exp(v + 1.96 * sd)), fcL:ex(yL.slice(T)), test:vol.slice(T),
      yBig:ex(X.map(r => M.dot(big.b, r))), heat:M.range(KB).map(j => M.range(N - x0).map(i => B1(ret[x0 + i])[j])), best, LG, gcvCurve, i1, S1, sd,
      rG:rm(yh.slice(T)), rL:rm(yL.slice(T)), r0:rm(te.map(() => cte)), xMin:F1.gr[iMin], alta:Math.exp(F1.em(4) - F1.f[iMin]) - 1, queda:Math.exp(F1.em(-4) - F1.f[iMin]) - 1,
      cob:te.filter((v, i) => Math.abs(v - yh[T + i]) <= 1.96 * sd).length / H, M0:S.m};
  },
  steps:[
    {t:'Variáveis', d:'retorno do dólar e IPCA', cap:'A volatilidade do dólar na próxima semana depende do que aconteceu nesta, para cima ou para baixo, e do ambiente de inflação. O GAM vai estimar uma curva para cada variável, sem impor forma.',
     live:R => `\\sigma_T=${tn(R.vol[R.T - 1], 1)}\\%\\text{ a.a.}\\qquad r_{T-1}=${tn(R.ret[R.T - 1], 2)}\\%\\text{ na semana anterior}\\qquad \\text{IPCA}_{12}=${tn(R.ip[R.T - 1], 2)}\\%`},
    {t:'Base de B-splines', d:'10 cúbicas por variável', cap:'Cada variável é expandida em funções-base locais: a matriz X tem uma coluna por base. No gráfico, a ativação de cada base ao longo do tempo: semanas de grande oscilação acendem as bases das pontas.',
     live:R => `X=[\\,\\mathbf 1,\\;B_1(r_{t-1}),\\;B_2(\\text{IPCA}_t)\\,]\\in\\mathbb R^{${R.T}\\times 21},\\quad \\textstyle\\sum_j B_j(x)=1`},
    {t:'Penalidade', d:'$\\lambda\\,\\beta^\\top S\\beta$', cap:'A penalidade soma os quadrados das 2ª diferenças dos coeficientes vizinhos: pune curvatura, não nível. Com λ enorme a curva do retorno vira reta e o ajuste perde os picos das semanas extremas (linha tracejada).',
     live:R => `\\hat\\beta=(X^{\\top}X+\\lambda_1S+\\lambda_2S)^{-1}X^{\\top}y,\\quad S=D_2^{\\top}D_2,\\;\\;(D_2\\beta)_i=\\beta_i-2\\beta_{i+1}+\\beta_{i+2}`},
    {t:'Suavidade por GCV', d:'λ e graus de liberdade efetivos', cap:'Para cada par (λ₁, λ₂) calcula-se o GCV, que pune o erro pelo número efetivo de parâmetros (o traço da matriz chapéu). O mínimo define a suavidade de cada curva.',
     live:R => `\\hat\\lambda_1=${tn(R.best.l1, 2)},\\;\\hat\\lambda_2=${tn(R.best.l2, 2)}:\\quad\\text{edf}_1=${tn(R.best.e1, 1)},\\;\\text{edf}_2=${tn(R.best.e2, 1)},\\;\\text{GCV}=${tn(R.best.gcv, 3)}`},
    {t:'Funções parciais', d:'$f_1(r)$ e $f_2(\\text{IPCA})$', cap:'A curva do retorno é um U: semanas calmas são seguidas de semanas calmas, e movimentos grandes, nos dois sentidos, elevam a volatilidade. Numa oscilação de 4%, a alta do dólar pesa mais que a queda. Já o IPCA acima de uns 7% marca períodos mais turbulentos.',
     live:R => `{\\text{após dólar +4\\%: }\\sigma\\;${tn(100 * R.alta, 0)}\\%\\text{ acima do mínimo}}\\quad\\allowbreak{\\text{após −4\\%: }${tn(100 * R.queda, 0)}\\%}`},
    {t:'Previsão', d:'uma semana à frente', cap:'A previsão soma as curvas e volta do log. Uma regressão linear nas mesmas variáveis não captura o U e erra mais. O ganho é modesto: a volatilidade semanal é muito ruidosa, e a faixa larga mostra isso.',
     live:R => `\\text{RMSE do log}:\\;${tn(R.rG, 3)}\\text{ GAM},\\;\\;${tn(R.rL, 3)}\\text{ linear},\\;\\;${tn(R.r0, 3)}\\text{ constante}\\qquad\\text{cobertura }${tn(100 * R.cob, 0)}\\%`}
  ],
  live:R => `\\text{edf}_1=${tn(R.best.e1, 1)},\\;\\text{edf}_2=${tn(R.best.e2, 1)}\\quad\\allowbreak{\\text{RMSE: }${tn(R.rG, 3)}\\text{ GAM},\\;${tn(R.rL, 3)}\\text{ linear},\\;${tn(R.r0, 3)}\\text{ constante}}`,
  formula:[
    [[0, '\\ln\\sigma_t'], '=', '\\beta_0', '+', [4, 'f_1(r_{t-1})'], '+', [4, 'f_2(\\text{IPCA}_t)'], '+\\,\\varepsilon_t', '\\qquad', [1, 'f_j(x)=\\textstyle\\sum_k\\beta_{jk}B_{jk}(x)']],
    [[2, '\\min_\\beta\\|y-X\\beta\\|^2+\\textstyle\\sum_j\\lambda_j\\beta_j^{\\top}S\\beta_j'], '\\quad', [3, '\\text{GCV}=\\dfrac{n\\,\\text{RSS}}{(n-\\text{edf})^2}'], '\\quad', [5, '\\hat\\sigma_{t+1}=\\exp(\\hat\\beta_0+\\hat f_1+\\hat f_2)']]
  ],
  diagram(K, R){
    const T = R.T, kn = M.range(8).map(i => 106 + i * 144 / 7), {F1, F2} = R;
    const cx = F => ({lo:Math.min(...F.f.map((v, i) => v - 2 * F.se[i])), hi:Math.max(...F.f.map((v, i) => v + 2 * F.se[i]))});
    const fb1 = {x:362, y:38, w:110, h:64, ...cx(F1)}, fb2 = {x:362, y:146, w:110, h:64, ...cx(F2)};
    const s1 = R.S1.map(rw => rw.map(v => Math.abs(v) / 6));
    const gl = R.gcvCurve.map(Math.log), gB = {x:298, y:248, w:174, h:36};
    const gx = gB.x + R.i1 / 12 * gB.w, gy = gB.y + gB.h - (gl[R.i1] - Math.min(...gl)) / ((Math.max(...gl) - Math.min(...gl)) || 1) * gB.h;
    const tail = R.vol.slice(T - 78, T), lo = 0, hi = Math.max(...tail, ...R.fc) * 1.02;
    const hb = {x:542, y:78, w:72, h:108, lo, hi}, fb = {x:614, y:78, w:50, h:108, lo, hi};
    return `
      ${K.box({x:8, y:44, w:72, h:52, t:'dólar', sub:'retorno (%)', s:0, n:0})}
      ${K.box({x:8, y:152, w:72, h:52, t:'IPCA', sub:'12 meses (%)', s:0, n:0, badge:false})}
      ${K.edge([[80, 70], [100, 70]], {s:1})}${K.edge([[80, 178], [100, 178]], {s:1})}
      ${K.txt(178, 24, 'B-splines cúbicas · $K$ = 10', {c:'t2', s:1})}
      ${K.box({x:100, y:30, w:156, h:84, s:1, n:1})}
      ${F1.bas.map(d => K.curve(K.sv(d, {x:106, y:38, w:144, h:56, lo:0, hi:.7}), {s:1, n:1, c:'thin'})).join('')}
      ${kn.map(x => K.line(f1(x), 96, f1(x), 100, {s:1})).join('')}
      ${K.txt(106, 109, `${nfm(F1.q0, 0)}%`, {c:'tm', a:'start', s:1})}${K.txt(250, 109, `+${nf(F1.q1, 0)}%`, {c:'tm', a:'end', s:1})}
      ${K.txt(178, 130, 'mesma base para o IPCA', {c:'t2', s:1})}
      ${K.box({x:100, y:136, w:156, h:84, s:1, n:1, badge:false})}
      ${F2.bas.map(d => K.curve(K.sv(d, {x:106, y:144, w:144, h:56, lo:0, hi:.7}), {s:1, n:1, c:'thin'})).join('')}
      ${K.txt(106, 215, `${nf(F2.q0, 0)}%`, {c:'tm', a:'start', s:1})}${K.txt(250, 215, `${nf(F2.q1, 0)}%`, {c:'tm', a:'end', s:1})}
      ${K.edge([[256, 70], [274, 70]], {s:2})}${K.edge([[256, 178], [274, 178]], {s:2})}
      ${K.txt(305, 36, '$β_1$', {c:'tm', s:2})}
      ${K.box({x:274, y:42, w:62, h:56, s:2, n:2})}
      ${K.bars({x:279, y:48, w:52, h:44, data:F1.cen, signed:true, s:2, n:2})}
      ${K.txt(305, 144, '$β_2$', {c:'tm', s:2})}
      ${K.box({x:274, y:150, w:62, h:56, s:2, n:2, badge:false})}
      ${K.bars({x:279, y:156, w:52, h:44, data:F2.cen, signed:true, s:2, n:2})}
      ${K.edge([[336, 70], [354, 70]], {s:4})}${K.edge([[336, 178], [354, 178]], {s:4})}
      ${K.txt(417, 24, '$f_1$(retorno) ± 2 e.p.', {c:'t2', s:4})}
      ${K.box({x:354, y:30, w:126, h:80, s:4, n:4})}
      ${band(F1.f.map((v, i) => v - 2 * F1.se[i]), F1.f.map((v, i) => v + 2 * F1.se[i]), fb1, {s:4, n:4, op:.22})}
      ${K.curve(K.sv(F1.f, fb1), {s:4, n:4})}
      ${K.txt(417, 130, '$f_2$(IPCA) ± 2 e.p.', {c:'t2', s:4})}
      ${K.box({x:354, y:136, w:126, h:84, s:4, n:4, badge:false})}
      ${band(F2.f.map((v, i) => v - 2 * F2.se[i]), F2.f.map((v, i) => v + 2 * F2.se[i]), fb2, {s:4, col:TEAL, op:.18})}
      ${K.curve(K.sv(F2.f, fb2), {s:4, col:TEAL})}
      ${K.edge([[480, 70], [502, 70], [502, 112]], {s:4})}${K.edge([[480, 178], [502, 178], [502, 136]], {s:4})}
      ${K.op({x:502, y:124, t:'Σ', s:4, n:4})}
      ${K.edge([[514, 124], [534, 124]], {s:5})}
      ${K.box({x:534, y:54, w:138, h:140, s:0, n:0, badge:false})}
      ${K.txt(542, 70, 'volatilidade', {c:'t2', a:'start', s:0})}
      ${K.txt(664, 70, 'teste', {c:'tc', a:'end', s:5, n:5})}
      ${K.spark({...hb, data:tail, s:0, n:0})}
      ${K.line(614, 76, 614, 188, {s:5, c:'dsh'})}
      ${K.curve(K.sv(R.fc, fb), {s:5, n:5})}
      ${K.txt(155, 236, 'penalidade $λ‖D_2β‖^2$', {c:'t2', s:2})}
      ${K.grid({x:130, y:243, vals:s1, cw:5, ch:4.9, s:2, n:2})}
      ${K.txt(124, 272, '$S$', {c:'tm', a:'end', s:2})}
      ${K.edge([[186, 266], [290, 266]], {s:3})}
      ${K.txt(385, 234, `GCV($λ_1$) · edf$_1$ = ${nf(R.best.e1, 1)}`, {c:'t2', s:3})}
      ${K.box({x:290, y:240, w:190, h:52, s:3, n:3})}
      ${K.curve(K.sv(gl, gB), {s:3, n:3})}
      ${K.circle(f1(gx), f1(gy), 3.4, {s:3, n:3, c:'solid'})}
      ${K.txt(f1(gx + (gx > 400 ? -6 : 6)), 254, `λ$_1$ = ${nf(R.best.l1, 1)}`, {c:'tm', a:gx > 400 ? 'end' : 'middle', s:3, n:3})}
      ${K.edge([[305, 240], [305, 206]], {s:3, dash:true, flow:false})}
      ${K.edge([[603, 194], [603, 214]], {s:5})}
      ${K.box({x:500, y:214, w:172, h:72, sub:['104 semanas de teste', `RMSE do log: GAM ${nf(R.rG, 3)}`, `linear ${nf(R.rL, 3)} · constante ${nf(R.r0, 3)}`], s:5, n:5})}`;
  },
  chart(R){
    const T = R.T, x0 = R.x0, m0 = R.M0;
    const tk = []; for (let t = x0 + 1; t < R.N; t++) if (m0[t + 1] % 6 === 0 && m0[t] !== m0[t + 1]) tk.push([t, mesAno(m0[t + 1])]);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'semana', xticks:tk,
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.62, ylabel:'volatilidade do dólar (% a.a.)', layers:[
          {type:'line', pts:P(R.vol, x0, T), s:0, n:0, c:'obs', w:1.3, label:'observada'},
          {type:'line', pts:P(R.yBig, x0, T), s:2, n:2, w:1.5, dash:true, c:'only', hot:[2]},
          {type:'line', pts:P(R.fit, x0, T), s:3, n:3, w:1.5, label:'ajuste GAM', hot:[3]},
          {type:'band', lo:R.lo, hi:R.hi, x0:T, s:5, n:5, op:.13, label:'95%'},
          {type:'line', data:R.fcL, x0:T, s:5, col:GREY, dash:true, w:1.4, label:'linear'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:1.6, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2, label:'GAM', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.38, ylabel:'efeitos parciais (log)', layers:[
          {type:'heat', M:R.heat, s:1, n:1, c:'only', hot:[1]},
          {type:'line', pts:P(R.F1.c, x0, R.N), s:4, n:4, w:1.4, label:'$f_1$(retorno)', hot:[4]},
          {type:'line', pts:P(R.F2.c, x0, R.N), s:4, col:TEAL, w:1.8, label:'$f_2$(IPCA)', hot:[4]}
        ]}
      ],
      readouts:[
        {label:'edf $f_1$', v:R.best.e1, dec:1, s:3},
        {label:'edf $f_2$', v:R.best.e2, dec:1, s:3},
        {label:'RMSE GAM', v:R.rG, dec:3, s:5, n:5},
        {label:'RMSE linear', v:R.rL, dec:3, s:5, n:0}
      ]
    };
  }
});

/* ===================================================================
   Reconciliação hierárquica: Total → regiões → lojas
   =================================================================== */
LAB.add({
  id:'hier', ord:10, tipo:'regdin', fam:'hier', apps:['planejamento', 'demanda', 'escala'], topics:['hierarchical'],
  name:'Reconciliação hierárquica — bottom-up, OLS e MinT',
  title:'Total → 2 regiões → 4 lojas: matriz de soma S, previsões base incoerentes e projeção em previsões coerentes',
  oque:'Previsões feitas série a série não somam: a do total difere da soma das lojas. A reconciliação escreve toda previsão coerente como $\\tilde y=SG\\hat y$, com $S$ a matriz de soma e $G$ o método (bottom-up, OLS, MinT).',
  quando:'Séries que se agregam (total → regiões → lojas, carteira → produto → segmento) e planos que precisam bater entre níveis: orçamento, estoque, liquidez.',
  limite:'MinT supõe previsões base não viesadas e precisa estimar a covariância dos erros; com poucas observações, use shrinkage. Viés num nível contamina os demais.',
  exec:'real',
  execNote:'Quatro lojas mensais sintéticas (60 meses de treino, 12 de teste) com choques regionais comuns. Previsões base: <b>Holt-Winters aditivo no log</b> de cada uma das 7 séries, com (α, β, γ) escolhidos por SSE numa grade de 45 combinações. W do MinT: covariância dos erros 1 passo com <b>shrinkage de Schäfer-Strimmer</b> rumo à diagonal. MASE com escala do sazonal ingênuo no treino, média das 7 séries.',
  summary:'As previsões base, feitas série a série, não somam. A matriz S codifica a hierarquia e cada método escolhe G: o bottom-up usa só as lojas, o OLS projeta ortogonalmente e o MinT pondera pela covariância dos erros. Todas as reconciliadas são coerentes por construção.',
  run(){
    const N = 72, H = 12, T = N - H, m = 12, r = M.rng(34);
    const spec = [[120, .55, 14, 0, 7], [80, .25, 9, .5, 6], [100, .4, 12, 1, 6.5], [55, .18, 7, 1.4, 5]];
    const bot = [[], [], [], []]; let zN = 0, zS = 0;
    for (let t = 0; t < N; t++){
      zN = .6 * zN + 4 * M.randn(r); zS = .6 * zS + 4 * M.randn(r);
      spec.forEach(([L, b, A, ph, sd], i) => bot[i].push(Math.max(5, L + b * t + A * Math.sin(2 * Math.PI * t / 12 + ph) + (i < 2 ? zN : zS) * (i % 2 ? .6 : 1) + sd * M.randn(r))));
    }
    const S = [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], St = tp(S);
    const all = S.map(rw => M.range(N).map(t => M.dot(rw, bot.map(s => s[t]))));
    const base = all.map(z => { const o = hwBest(z.slice(0, T).map(Math.log), m, H); return {a:o.a, b:o.b, g:o.g, fc:o.fc.map(Math.exp), fit:o.fit.map(v => v == null ? null : Math.exp(v))}; });
    const F = M.range(H).map(h => base.map(o => o.fc[h]));
    const E = M.range(T - m).map(k => base.map((o, i) => all[i][m + k] - o.fit[m + k])), n = E.length;
    const mu = M.range(7).map(i => M.mean(E.map(e => e[i]))), sd = M.range(7).map(i => M.sd(E.map(e => e[i])));
    const Z = E.map(e => e.map((v, i) => (v - mu[i]) / sd[i]));
    let num = 0, den = 0; const Rc = Array.from({length:7}, () => Array(7).fill(1));
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++){ if (i === j) continue;
      const w = Z.map(z => z[i] * z[j]), wb = M.mean(w), rij = M.sum(w) / (n - 1); Rc[i][j] = rij;
      num += n / (n - 1) ** 3 * M.sum(w.map(v => (v - wb) ** 2)); den += rij * rij; }
    const lam = Math.max(0, Math.min(1, num / den));
    const W = Rc.map((rw, i) => rw.map((v, j) => (i === j ? 1 : (1 - lam) * v) * sd[i] * sd[j]));
    const Gof = Wi => mm(mm(inv(mm(mm(St, Wi), S)), St), Wi);
    const I7 = M.range(7).map(i => M.range(7).map(j => +(i === j)));
    const G = {bu:M.range(4).map(i => M.range(7).map(j => +(j === i + 3))), ols:Gof(I7), mint:Gof(inv(W))};
    const rec = Gm => F.map(f => mv(S, mv(Gm, f)));
    const RC = {base:F, bu:rec(G.bu), ols:rec(G.ols), mint:rec(G.mint)};
    const scale = all.map(z => M.mean(z.slice(m, T).map((v, t) => Math.abs(v - z[t]))));
    const mase = k => M.mean(M.range(7).map(i => M.mean(M.range(H).map(h => Math.abs(all[i][T + h] - RC[k][h][i]))) / scale[i]));
    const MASE = {base:mase('base'), bu:mase('bu'), ols:mase('ols'), mint:mase('mint')};
    const incF = F.map(f => f[3] + f[4] + f[5] + f[6] - f[0]);
    const incIn = M.range(T).map(t => t >= m ? base[3].fit[t] + base[4].fit[t] + base[5].fit[t] + base[6].fit[t] - base[0].fit[t] : null);
    const absR = Rc.map(rw => rw.map(v => Math.abs(v))), lamOK = lam;
    return {N, H, T, all, F, RC, MASE, incF, incIn, lam:lamOK, absR, yT:all.map(z => z[T - 1]), tot:M.range(4).map(k => ['base', 'bu', 'ols', 'mint'][k]).map(k => RC[k].map(v => v[0]))};
  },
  steps:[
    {t:'Hierarquia', d:'Total → regiões → lojas', cap:'Sete séries em três níveis: o total, duas regiões e quatro lojas. Os dados somam por definição; os números nas caixas são o último mês observado.',
     live:R => `y_{\\text{Total}}=${tn(R.yT[0], 0)}=\\underbrace{${tn(R.yT[1], 0)}}_{\\text{Norte}}+\\underbrace{${tn(R.yT[2], 0)}}_{\\text{Sul}}=${tn(R.yT[3], 0)}+${tn(R.yT[4], 0)}+${tn(R.yT[5], 0)}+${tn(R.yT[6], 0)}`},
    {t:'Matriz de soma S', d:'$y_t=S\\,b_t$', cap:'A matriz S (7×4) leva as quatro lojas, a base $b_t$, a todas as séries: cada linha diz quais lojas compõem a série; as quatro últimas formam a identidade.',
     live:R => `y_t=S\\,b_t,\\quad S=\\begin{bmatrix}1&1&1&1\\\\1&1&0&0\\\\0&0&1&1\\\\&I_4&&\\end{bmatrix}\\in\\{0,1\\}^{7\\times4}`},
    {t:'Previsões base', d:'série a série, incoerentes', cap:'Cada série recebe o seu Holt-Winters no log, com parâmetros próprios. Como o modelo não é linear nos dados, a soma das previsões das lojas não bate com a previsão do total.',
     live:R => `\\textstyle\\sum\\hat y_{\\text{lojas}}-\\hat y_{\\text{Total}}=${tn(R.incF[0], 1)}\\;(h=1),\\quad ${tn(R.incF[R.H - 1], 1)}\\;(h=12)\\quad\\text{MASE}=${tn(R.MASE.base, 3)}`},
    {t:'Bottom-up', d:'$G=[\\,0\\;I_4\\,]$', cap:'O bottom-up descarta as previsões agregadas e soma as das lojas. É coerente e usa o detalhe local, mas herda o ruído das séries de baixo nível.',
     live:R => `\\tilde y^{\\text{BU}}_{\\text{Total},T+1}=${tn(R.tot[1][0], 1)}\\;\\;(\\text{base }${tn(R.tot[0][0], 1)}),\\quad\\text{MASE}=${tn(R.MASE.bu, 3)}`},
    {t:'OLS', d:'$G=(S^\\top S)^{-1}S^\\top$', cap:'A reconciliação OLS projeta ortogonalmente o vetor de 7 previsões no espaço coerente: usa todos os níveis, com o mesmo peso para cada um.',
     live:R => `\\tilde y^{\\text{OLS}}_{\\text{Total},T+1}=${tn(R.tot[2][0], 1)},\\quad\\text{MASE}=${tn(R.MASE.ols, 3)}`},
    {t:'MinT', d:'pondera por $W_h$', cap:'O MinT pondera cada previsão pela covariância dos seus erros (W, estimada com shrinkage): séries mais previsíveis e correlacionadas pesam mais. Minimiza a variância total dos erros reconciliados.',
     live:R => `G=(S^{\\top}W^{-1}S)^{-1}S^{\\top}W^{-1},\\;\\lambda_{\\text{shrink}}=${tn(R.lam, 2)}:\\;\\;\\tilde y_{\\text{Total},T+1}=${tn(R.tot[3][0], 1)},\\;\\text{MASE}=${tn(R.MASE.mint, 3)}`}
  ],
  live:R => `\\text{MASE médio: base }${tn(R.MASE.base, 3)},\\;\\text{BU }${tn(R.MASE.bu, 3)},\\;\\text{OLS }${tn(R.MASE.ols, 3)},\\;\\text{MinT }${tn(R.MASE.mint, 3)}\\quad\\textstyle\\sum\\tilde y_{\\text{lojas}}-\\tilde y_{\\text{Total}}=0`,
  formula:[
    [[0, '\\mathbf y_t'], '=', [1, 'S\\,\\mathbf b_t'], '\\qquad', [2, '\\hat{\\mathbf y}_h\\;(\\text{incoerente})'], '\\;\\to\\;', [[3, 4, 5], '\\tilde{\\mathbf y}_h=S\\,G\\,\\hat{\\mathbf y}_h']],
    [[3, 'G_{\\text{BU}}=[\\,0\\;\\;I_4\\,]'], '\\quad', [4, 'G_{\\text{OLS}}=(S^{\\top}S)^{-1}S^{\\top}'], '\\quad', [5, 'G_{\\text{MinT}}=(S^{\\top}W_h^{-1}S)^{-1}S^{\\top}W_h^{-1}']]
  ],
  diagram(K, R){
    const nm = ['Total', 'Norte', 'Sul', 'L1', 'L2', 'L3', 'L4'], yv = R.yT.map(v => nf(v, 0));
    const node = (i, x, y, w, o = {}) => K.box(Object.assign({x, y, w, h:36, t:nm[i], sub:`$y_T$ ${yv[i]}`, s:0, n:0, badge:i === 0}, o));
    const rowY = i => 74 + 16 * i, vmax = Math.max(...R.F[0], ...R.RC.mint[0]) * 1.02;
    const hb = (x, yc, v, L, o) => K.rect(x, f1(yc), f1(Math.max(1, v / vmax * L)), o.h, Object.assign({c:'solid', rx:1}, o));
    const Sg = [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const ms = [['base', R.MASE.base, 2], ['BU', R.MASE.bu, 3], ['OLS', R.MASE.ols, 4], ['MinT', R.MASE.mint, 5]], mx = Math.max(...ms.map(q => q[1]));
    return `
      ${node(0, 80, 26, 80)}
      ${node(1, 24, 110, 80)}${node(2, 136, 110, 80)}
      ${node(3, 8, 194, 50)}${node(4, 64, 194, 50)}${node(5, 126, 194, 50)}${node(6, 182, 194, 50)}
      ${[[33, 64], [89, 64], [151, 176], [207, 176]].map(([c, p]) => K.edge([[c, 194], [c, 172], [p, 172], [p, 146]], {s:0, r:5})).join('')}
      ${[64, 176].map(c => K.edge([[c, 110], [c, 86], [120, 86], [120, 62]], {s:0, r:5})).join('')}
      ${K.txt(120, 252, 'base $b_t$: 4 lojas', {c:'t2', s:0})}
      ${K.txt(306, 40, 'matriz de soma $S$', {c:'t1', s:1})}
      ${K.grid({x:274, y:66, vals:Sg, cw:16, ch:16, s:1, n:1})}
      ${nm.map((t, i) => K.txt(268, f1(rowY(i) + 3.5), t, {c:'tm', a:'end', s:1})).join('')}
      ${['L1', 'L2', 'L3', 'L4'].map((t, j) => K.txt(281.3 + 16 * j, 60, t, {c:'tm', s:1})).join('')}
      ${K.txt(306, 200, '$y_t$ = $S b_t$', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.txt(378, 54, '$ŷ_h$ base', {c:'t2', s:2})}
      ${K.box({x:350, y:64, w:56, h:118, s:2, n:2})}
      ${R.F[0].map((v, i) => hb(354, rowY(i) - 4, v, 48, {h:8, s:2, n:2})).join('')}
      ${K.txt(378, 200, `Δ = ${nfm(R.incF[0], 1)}`, {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.edge([[406, 123], [420, 123], [420, 67], [436, 67]], {s:3})}
      ${K.edge([[420, 123], [436, 123]], {s:4})}
      ${K.edge([[420, 123], [420, 179], [436, 179]], {s:5})}
      ${K.box({x:436, y:48, w:112, h:38, t:'bottom-up', sub:'soma as lojas $b_h$', s:3, n:3})}
      ${K.box({x:436, y:104, w:112, h:38, t:'OLS', sub:'$W = I_7$', s:4, n:4})}
      ${K.box({x:436, y:160, w:112, h:38, t:'MinT-shrink', sub:'pondera por $W_h$', s:5, n:5})}
      ${K.edge([[548, 67], [566, 67], [566, 123], [584, 123]], {s:3})}
      ${K.edge([[548, 123], [584, 123]], {s:4})}
      ${K.edge([[548, 179], [566, 179], [566, 123]], {s:5, noarrow:true})}
      ${K.txt(626, 54, 'ỹ$_h$ coerentes', {c:'t2', s:3})}
      ${K.box({x:584, y:64, w:86, h:118, s:3, n:3, badge:false})}
      ${M.range(7).map(i => hb(588, rowY(i) - 6.2, R.RC.bu[0][i], 76, {h:3.6, s:3, n:3}) + hb(588, rowY(i) - 1.8, R.RC.ols[0][i], 76, {h:3.6, s:4, n:4}) + hb(588, rowY(i) + 2.6, R.RC.mint[0][i], 76, {h:3.6, s:5, n:5})).join('')}
      ${K.txt(626, 200, 'Σ lojas = Total', {c:'tmb', s:3, n:3, hot:[3, 4, 5]})}
      ${K.edge([[478, 222], [478, 198]], {s:5, dash:true, flow:false})}
      ${K.grid({x:446, y:222, vals:R.absR, cw:9, ch:9, s:5, n:5})}
      ${K.txt(518, 240, '$W_h$ (correlações)', {c:'tm', a:'start', s:5})}
      ${K.txt(518, 256, `shrinkage λ = ${nf(R.lam, 2)}`, {c:'tmb', a:'start', s:5, n:5, hot:[5]})}
      ${K.txt(350, 230, 'MASE médio (7 séries)', {c:'t2', s:2})}
      ${ms.map(([t, v, k], i) => { const x = 306 + 30 * i, h = v / mx * 30; return K.rect(x - 9, f1(276 - h), 18, f1(h), {s:k, n:k, c:'solid'}) + K.txt(x, f1(272 - h), nf(v, 2), {c:'tm', s:k}) + K.txt(x, 290, t, {c:'tm', s:k, n:k, hot:[k]}); }).join('')}`;
  },
  chart(R){
    const T = R.T, x0 = 36, tot = R.all[0];
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem', s:2},
      panels:[
        {h:.64, ylabel:'Total (4 lojas)', layers:[
          {type:'line', pts:P(tot, x0, T), s:0, n:0, c:'obs', label:'observado'},
          {type:'dots', data:tot.slice(T), x0:T, s:2, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.tot[0], x0:T, s:2, n:2, w:1.6, dash:true, label:'base', hot:[2]},
          {type:'line', data:R.tot[1], x0:T, s:3, n:3, w:1.6, label:'bottom-up', hot:[3]},
          {type:'line', data:R.tot[2], x0:T, s:4, n:4, w:1.6, label:'OLS', hot:[4]},
          {type:'line', data:R.tot[3], x0:T, s:5, n:5, w:2.3, label:'MinT', hot:[5]},
          {type:'scan', data:R.tot[3], x0:T, s:5, n:5}
        ]},
        {h:.36, ylabel:'incoerência $Σ$lojas − Total', zero:true, layers:[
          {type:'bars', pts:P(R.incIn, x0, T), s:2, n:2, wf:.6, signed:true},
          {type:'bars', data:R.incF, x0:T, s:2, n:2, wf:.6, signed:true},
          {type:'hline', y:0, s:1, n:1, hot:[1, 3, 4, 5]}
        ]}
      ],
      readouts:[
        {label:'Δ base (h = 1)', v:R.incF[0], dec:1, s:2},
        {label:'MASE base', v:R.MASE.base, dec:3, s:2, n:2},
        {label:'MASE BU', v:R.MASE.bu, dec:3, s:3, n:3},
        {label:'MASE MinT', v:R.MASE.mint, dec:3, s:5, n:5}
      ]
    };
  }
});

/* ===================================================================
   Conformal split + ACI (Adaptive Conformal Inference)
   =================================================================== */
LAB.add({
  id:'conformal', ord:20, tipo:'incerteza', fam:'unc', apps:['energia', 'financas', 'operacoes'], topics:['conformal'],
  name:'Conformal split e ACI — intervalos com cobertura',
  title:'Escores de calibração, quantil conformal e um nível α adaptativo quando a escala do erro muda no meio do teste',
  oque:'A predição conformal transforma qualquer previsor pontual num intervalo: mede os erros absolutos num trecho de calibração e usa o seu quantil como meia-largura. O ACI ajusta o nível $\\alpha_t$ a cada acerto ou erro de cobertura.',
  quando:'Quando se precisa de intervalos com cobertura verificável em torno de um modelo qualquer (ML, deep learning, estatístico), sem supor normalidade dos erros.',
  limite:'A garantia exige permutabilidade, que séries violam; o ACI recupera a cobertura de longo prazo, não a condicional (picos sazonais podem continuar mal cobertos). Intervalos simétricos ignoram assimetria.',
  exec:'real',
  execNote:'Série sintética de 600 pontos (sazonal de período 40 com ruído AR(1)) cuja escala do ruído <b>salta 2,2×</b> em t = 420. Previsor: AR(1) + seno/cosseno por OLS em t < 200; calibração em t = 200…299 (n = 100); teste em t ≥ 300. ACI de Gibbs e Candès com γ = 0,015 e janela deslizante de 100 escores; α = 0,10.',
  summary:'O split conformal transforma os erros de calibração num intervalo com cobertura de 90% enquanto o mundo se parece com a calibração. Quando a escala muda, a cobertura despenca; o ACI reage a cada erro, baixa $\\alpha_t$, alarga o intervalo e recupera a cobertura de longo prazo.',
  run(){
    const N = 600, Tt = 200, Tc = 300, Tb = 420, n = 100, alpha = .1, gamma = .015, r = M.rng(14);
    const y = []; let u = 0;
    for (let t = 0; t < N; t++){ u = .6 * u + (t < Tb ? 1 : 2.2) * M.randn(r); y.push(20 + 3 * Math.sin(2 * Math.PI * t / 40) + u); }
    const xr = t => [1, y[t - 1], Math.sin(2 * Math.PI * t / 40), Math.cos(2 * Math.PI * t / 40)];
    const bt = M.ols(M.range(Tt - 1, 1).map(xr), y.slice(1, Tt)), yh = y.map((_, t) => t ? M.dot(bt, xr(t)) : y[0]);
    const err = y.map((v, t) => Math.abs(v - yh[t])), sc = err.slice(Tc - n, Tc), srt = [...sc].sort((a, b) => a - b);
    const k = Math.ceil((n + 1) * (1 - alpha)), q = srt[k - 1];
    const covS = M.range(N).map(t => t >= Tc ? +(err[t] <= q) : null);
    let at = alpha, nInf = 0; const win = sc.slice(), qA = Array(N).fill(null), aT = Array(N).fill(null), covA = Array(N).fill(null);
    for (let t = Tc; t < N; t++){
      const s = [...win].sort((a, b) => a - b), kk = Math.ceil((n + 1) * (1 - at));
      const qt = kk > n ? Infinity : s[Math.max(0, kk - 1)]; if (!isFinite(qt)) nInf++;
      qA[t] = qt; aT[t] = at; covA[t] = +(err[t] <= qt); at += gamma * (alpha - (1 - covA[t]));
      win.shift(); win.push(err[t]);
    }
    const roll = c => c.map((_, t) => t >= Tc + 49 ? M.mean(c.slice(t - 49, t + 1)) : null);
    const avg = (c, a, b) => 100 * M.mean(c.slice(a, b));
    const qmax = Math.max(...qA.filter(isFinite)), qd = qA.map(v => v == null ? null : Math.min(v, qmax));
    const lifo = M.range(N - Tc).map(i => yh[Tc + i]);
    return {N, Tt, Tc, Tb, n, alpha, gamma, y, yh, bt, sc, srt, k, q, qA:qd, aT, nInf,
      covSpre:avg(covS, Tc, Tb), covSpost:avg(covS, Tb, N), covApre:avg(covA, Tc, Tb), covApost:avg(covA, Tb, N),
      rS:roll(covS), rA:roll(covA), oneMinus:aT.map(v => v == null ? null : 1 - v), aEnd:at,
      wA:2 * M.mean(qd.slice(Tb).filter(v => v != null)), sLo:lifo.map(v => v - q), sHi:lifo.map(v => v + q),
      aLo:lifo.map((v, i) => v - qd[Tc + i]), aHi:lifo.map((v, i) => v + qd[Tc + i]), cLo:yh.slice(Tc - n, Tc).map(v => v - q), cHi:yh.slice(Tc - n, Tc).map(v => v + q),
      rmse:M.rmse(y.slice(1, Tt), yh.slice(1, Tt))};
  },
  steps:[
    {t:'Previsor pontual', d:'qualquer modelo $\\hat y_t$', cap:'O conformal não depende do modelo: aqui um AR(1) com termos sazonais, ajustado por OLS nos primeiros 200 pontos, produz a previsão de 1 passo $\\hat y_t$.',
     live:R => `\\hat y_t=${tn(R.bt[0], 2)}+${tn(R.bt[1], 2)}\\,y_{t-1}+\\dots,\\quad\\text{RMSE}_{\\text{treino}}=${tn(R.rmse, 2)}`},
    {t:'Escores de calibração', d:'$s_i=|y_i-\\hat y_i|$', cap:'Num trecho reservado (calibração, que o modelo não viu) mede-se o erro absoluto de cada ponto: são os escores de não conformidade, aqui ordenados do menor para o maior.',
     live:R => `n=${R.n},\\quad\\bar s=${tn(M.mean(R.sc), 2)},\\quad s_{(1)}=${tn(R.srt[0], 2)},\\;\\; s_{(n)}=${tn(R.srt[R.n - 1], 2)}`},
    {t:'Quantil conformal', d:'$k=\\lceil(n+1)(1-\\alpha)\\rceil$', cap:'A meia-largura é o k-ésimo menor escore, com a correção (n+1) de amostra finita. Se os dados forem permutáveis, o próximo ponto cai no intervalo com probabilidade de pelo menos 1 − α.',
     live:R => `k=\\lceil ${R.n + 1}\\cdot0{,}9\\rceil=${R.k}\\;\\Rightarrow\\;\\hat q=s_{(${R.k})}=${tn(R.q, 2)}`},
    {t:'Intervalo split', d:'$\\hat y_t\\pm\\hat q$', cap:'O intervalo fixo cobre bem enquanto o teste se parece com a calibração. Quando a escala do ruído salta em t = 420, a cobertura despenca: a permutabilidade deixou de valer.',
     live:R => `\\text{cobertura split: }${tn(R.covSpre, 0)}\\%\\text{ antes}\\;\\to\\;${tn(R.covSpost, 0)}\\%\\text{ depois da mudança}`},
    {t:'ACI: nível adaptativo', d:'$\\alpha_{t+1}=\\alpha_t+\\gamma(\\alpha-\\text{err}_t)$', cap:'O ACI trata o nível como estado: cada ponto fora do intervalo baixa $\\alpha_t$ (o intervalo alarga); cada acerto o sobe um pouco. A janela de calibração também desliza e incorpora os escores novos.',
     live:R => `\\text{cobertura ACI: }${tn(R.covApre, 0)}\\%\\to${tn(R.covApost, 0)}\\%,\\quad\\alpha_T=${tn(R.aEnd, 3)},\\quad\\text{largura média}=${tn(R.wA, 2)}\\;\\text{vs.}\\;${tn(2 * R.q, 2)}`}
  ],
  live:R => `\\text{após }t=420:\\;\\text{split }${tn(R.covSpost, 0)}\\%\\quad\\text{ACI }${tn(R.covApost, 0)}\\%\\quad(\\text{nominal }90\\%)`,
  formula:[
    [[0, '\\hat y_t=f(y_{t-1},\\dots)'], '\\quad', [1, 's_i=|y_i-\\hat y_i|,\\;i\\in\\mathcal C'], '\\quad', [2, '\\hat q=s_{(\\lceil(n+1)(1-\\alpha)\\rceil)}'], '\\quad', [3, 'C_t=[\\hat y_t-\\hat q,\\;\\hat y_t+\\hat q]']],
    [[2, '\\mathbb P(y_{n+1}\\in C)\\ge1-\\alpha'], '\\qquad', [4, '\\alpha_{t+1}=\\alpha_t+\\gamma\\,(\\alpha-\\text{err}_t),\\;\\;\\text{err}_t=\\mathbf 1\\{y_t\\notin C_t(\\alpha_t)\\}']]
  ],
  diagram(K, R){
    const Tc = R.Tc, N = R.N, hiS = R.srt[R.n - 1] * 1.05, bb = {x:262, y:118, w:170, h:70};
    const yq = bb.y + bb.h - R.q / hiS * bb.h, xk = bb.x + (R.k - .5) / R.n * bb.w, ykk = bb.y + bb.h - R.srt[R.k - 1] / hiS * bb.h;
    const tst = R.y.slice(Tc), lo = Math.min(...tst, ...R.aLo), hi = Math.max(...tst, ...R.aHi), rb = {x:504, y:50, w:160, h:138, lo, hi};
    const xb = 504 + (R.Tb - Tc) / (N - Tc - 1) * 160, a = R.aT.slice(Tc), alo = Math.min(...a, 0), ahi = Math.max(...a, .2);
    const ab = {x:262, y:240, w:170, h:42, lo:alo, hi:ahi}, ya = ab.y + ab.h - (R.alpha - alo) / (ahi - alo) * ab.h;
    return `
      ${K.txt(54, 24, 'série $y_t$', {c:'t2', s:0})}
      ${K.box({x:8, y:30, w:92, h:52, s:0, n:0})}
      ${K.spark({x:14, y:36, w:80, h:40, data:R.y.slice(80, 200), s:0, n:0})}
      ${K.edge([[100, 56], [124, 56]], {s:0})}
      ${K.box({x:124, y:36, w:106, h:40, t:'previsor $f$', sub:'AR(1) + sazonal', s:0, n:0, badge:false})}
      ${K.edge([[230, 56], [457, 56]], {s:0, lbl:'$ŷ_t$', lp:[344, 48]})}
      ${K.txt(54, 121, 'calibração', {c:'t2', s:1})}
      ${K.box({x:8, y:127, w:92, h:52, s:1, n:1})}
      ${K.spark({x:14, y:133, w:80, h:40, data:R.y.slice(Tc - R.n, Tc), s:1, n:1})}
      ${K.edge([[177, 76], [177, 133]], {s:1, lbl:'$ŷ_i$', lp:[184, 108], la:'start'})}
      ${K.edge([[100, 153], [124, 153]], {s:1})}
      ${K.box({x:124, y:133, w:106, h:40, t:'|y − ŷ|', sub:'escores $s_i$', s:1, n:1, badge:false})}
      ${K.edge([[230, 153], [254, 153]], {s:1})}
      ${K.txt(347, 101, 'escores ordenados $s_{(i)}$', {c:'t2', s:1})}
      ${K.box({x:254, y:110, w:186, h:86, s:1, n:1, badge:false})}
      ${K.bars({...bb, data:R.srt, lo:0, hi:hiS, s:1, n:1, gap:.2})}
      ${K.line(262, f1(yq), 432, f1(yq), {s:2, n:2, c:'dsh', hot:[2]})}
      ${K.circle(f1(xk), f1(ykk), 3.2, {s:2, n:2, c:'solid'})}
      ${K.txt(266, 130, `$q$ = $s_{(${R.k})}$ = ${nf(R.q, 2)}`, {c:'tmb', a:'start', s:2, n:2, hot:[2]})}
      ${K.edge([[440, 153], [470, 153], [470, 69]], {s:2, lbl:'$q_t$', lp:[476, 120], la:'start'})}
      ${K.box({x:8, y:222, w:222, h:62, t:'garantia sob permutabilidade', sub:['P($y_{n+1}$ ∈ $C$) ≥ 1 − α', `k = ⌈(n+1)(1−α)⌉ = ${R.k}`], s:2, n:2, c:'soft'})}
      ${K.edge([[230, 253], [242, 253], [242, 180], [254, 180]], {s:2, dash:true, flow:false})}
      ${K.op({x:470, y:56, t:'±', s:3, n:3})}
      ${K.edge([[483, 56], [496, 56]], {s:3})}
      ${K.box({x:496, y:24, w:176, h:172, s:3, n:3})}
      ${K.txt(584, 41, 'teste: $y_t$ e $C_t$', {c:'t2', s:3})}
      ${band(R.aLo, R.aHi, rb, {s:4, n:4, op:.2})}
      ${band(R.sLo, R.sHi, rb, {s:3, n:3, op:.22})}
      ${K.spark({...rb, data:tst, s:3, n:3, hot:[], col:'#14202b', w2:.9})}
      ${K.line(f1(xb), 48, f1(xb), 190, {s:3, c:'dsh'})}
      ${K.box({x:254, y:214, w:186, h:76, s:4, n:4})}
      ${K.txt(347, 230, '$α_{t+1} = α_t + γ(α − err_t)$', {c:'t2', s:4})}
      ${K.line(262, f1(ya), 432, f1(ya), {s:4, c:'dsh'})}
      ${K.spark({...ab, data:a, s:4, n:4})}
      ${K.edge([[584, 196], [584, 252], [440, 252]], {s:4, lbl:'$err_t$', lp:[520, 246]})}
      ${K.edge([[347, 214], [347, 196]], {s:4, dash:true, lbl:'$α_t$', lp:[354, 209], la:'start'})}
      ${K.txt(566, 276, `pós-mudança: split ${nf(R.covSpost, 0)}%`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.txt(566, 292, `ACI ${nf(R.covApost, 0)}%`, {c:'tmb', s:4, n:4, hot:[4]})}`;
  },
  chart(R){
    const Tc = R.Tc, x0 = Tc - R.n, ylo = Math.min(...R.aLo, ...R.y.slice(x0)), yhi = Math.max(...R.aHi, ...R.y.slice(x0));
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'t',
      origin:{x:Tc - .5, label:'teste', s:3},
      panels:[
        {h:.6, y:[ylo, yhi], ylabel:'$y_t$', layers:[
          {type:'region', from:x0, to:Tc - .5, s:1, n:1, hot:[1]},
          {type:'text', x:x0 + 50, y:ylo + .03 * (yhi - ylo), s:1, n:1, text:'calibração'},
          {type:'band', lo:R.cLo, hi:R.cHi, x0, s:2, n:2, op:.25, c:'only', hot:[2]},
          {type:'band', lo:R.sLo, hi:R.sHi, x0:Tc, s:3, n:3, op:.2, label:'split'},
          {type:'band', lo:R.aLo, hi:R.aHi, x0:Tc, s:4, n:4, op:.22, label:'ACI'},
          {type:'line', pts:P(R.y, x0, R.N), s:0, n:0, c:'obs thin', label:'observado'},
          {type:'vline', x:R.Tb, s:3, n:3, text:'escala ×2,2', hot:[3]}
        ]},
        {h:.4, y:[.5, 1.04], ylabel:'cobertura (janela 50)', layers:[
          {type:'hline', y:.9, s:2, n:2, text:'1 − α = 90%'},
          {type:'line', pts:P(R.rS, Tc, R.N), s:3, n:3, w:1.6, label:'cobertura split', hot:[3]},
          {type:'line', pts:P(R.oneMinus, Tc, R.N), s:4, col:TEAL, w:1.2, dash:true, label:'$1 − α_t$'},
          {type:'line', pts:P(R.rA, Tc, R.N), s:4, n:4, w:2, label:'cobertura ACI', hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$\\hat q$', v:R.q, dec:2, s:2},
        {label:'split pós', v:R.covSpost, dec:0, suf:'%', s:3},
        {label:'ACI pós', v:R.covApost, dec:0, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   Bootstrap de blocos móveis (MBB) + bagging de Holt-Winters
   =================================================================== */
LAB.add({
  id:'bootstrap', ord:30, tipo:'incerteza', fam:'unc', apps:['demanda', 'financas', 'macro'], topics:['bootstrap_ts'],
  name:'Bootstrap de blocos e bagging — réplicas da série',
  title:'Decompor, reamostrar o resíduo em blocos de 24 meses, reajustar o modelo em cada réplica e agregar previsões e trajetórias',
  oque:'O bootstrap de blocos móveis (MBB) cria séries alternativas plausíveis recombinando trechos contíguos do resíduo, o que preserva a autocorrelação. Reajustar o modelo em cada réplica e tirar a média é o bagging; as trajetórias simuladas dão um leque de incerteza sem supor normalidade.',
  quando:'Quando a incerteza de especificação e de parâmetros pesa (séries curtas, modelos instáveis) ou quando os erros não são normais nem independentes; também para medir a variabilidade de qualquer estatística de uma série.',
  limite:'O tamanho do bloco é uma escolha (curto quebra a dependência; longo dá pouca variedade). A decomposição inicial é tratada como fixa, e o resíduo precisa ser aproximadamente estacionário. Custo: B reajustes do modelo.',
  exec:'real',
  execNote:'Série mensal sintética (log) de 132 meses: tendência com leve curvatura, sazonalidade anual e ruído AR(1) com φ = 0,55; treino de 120 meses e teste de 12. Decomposição clássica (média móvel 2×12) em tendência + sazonal + resto; MBB com blocos de b = 24 e <b>B = 100 réplicas</b>; Holt-Winters aditivo reajustado em cada réplica (grade de 12 combinações α, β, γ por SSE) e 3 blocos futuros do resto por réplica (300 trajetórias).',
  summary:'O resto, recombinado em blocos, mantém a autocorrelação que o i.i.d. destruiria. Cada réplica gera um Holt-Winters com parâmetros próprios; a média dessas previsões (bagging) é mais estável que um único ajuste, e as 300 trajetórias formam o leque de 80% e 95%.',
  run(){
    const N = 132, H = 12, T = N - H, m = 12, b = 24, B = 100, r = M.rng(47);
    const z = []; let u = 0;
    for (let t = 0; t < N; t++){
      u = .55 * u + .032 * M.randn(r);
      z.push(4.6 + .0062 * t - .000012 * t * t + .11 * Math.sin(2 * Math.PI * t / 12) + .05 * Math.cos(4 * Math.PI * t / 12) + u);
    }
    const zt = z.slice(0, T);
    /* decomposição clássica: MA 2×12, extremos por reta nos 12 primeiros/últimos valores da MA */
    const ma = Array(T).fill(null);
    for (let t = 6; t < T - 6; t++){ let s = (zt[t - 6] + zt[t + 6]) / 2; for (let k = -5; k <= 5; k++) s += zt[t + k]; ma[t] = s / 12; }
    const lin = (i0, i1) => { const xs = M.range(i1 - i0, i0), bb = M.ols(xs.map(x => [1, x]), xs.map(x => ma[x])); return x => bb[0] + bb[1] * x; };
    const fA = lin(6, 18), fB = lin(T - 18, T - 6), tr = ma.map((v, t) => v != null ? v : t < 6 ? fA(t) : fB(t));
    const sm = M.range(m).map(j => M.mean(M.range(T).filter(t => t % m === j).map(t => zt[t] - tr[t])));
    const smc = sm.map(v => v - M.mean(sm)), ts = tr.map((v, t) => v + smc[t % m]), R = zt.map((v, t) => v - ts[t]);
    /* MBB */
    const nb = Math.ceil(T / b);
    const mbb = () => { const k = M.range(nb).map(() => Math.floor(r() * (T - b + 1))), o = []; k.forEach(s => { for (let i = 0; i < b && o.length < T; i++) o.push(R[s + i]); }); return {k, o}; };
    const G12 = [[.2, .01, .1], [.2, .05, .1], [.35, .01, .1], [.35, .05, .1], [.5, .01, .1], [.5, .05, .1], [.2, .01, .3], [.35, .01, .3], [.5, .01, .3], [.35, .05, .3], [.7, .01, .1], [.7, .01, .3]];
    const reps = [], fcs = [], pars = [], paths = Array.from({length:H}, () => []);
    let r1M = 0, r1I = 0;
    for (let j = 0; j < B; j++){
      const bs = mbb();
      const zs = ts.map((v, t) => v + bs.o[t]), hw = hwBest(zs, m, H, G12);
      reps.push(zs); fcs.push(hw.fc); pars.push(hw.a);
      r1M += acf(bs.o, 1) / B;
      const sh = [...R]; for (let i = T - 1; i > 0; i--){ const q = Math.floor(r() * (i + 1)); [sh[i], sh[q]] = [sh[q], sh[i]]; } r1I += acf(sh, 1) / B;
      for (let p = 0; p < 3; p++){ const s = Math.floor(r() * (T - H + 1)); for (let h = 0; h < H; h++) paths[h].push(hw.fc[h] + R[s + h]); }
    }
    const one = hwBest(zt, m, H), bag = M.range(H).map(h => M.mean(fcs.map(f => f[h])));
    const ex = a => a.map(Math.exp), y = ex(z), yTe = y.slice(T);
    const q = tau => ex(paths.map(p => M.quantile(p, tau)));
    const lo80 = q(.1), hi80 = q(.9), lo95 = q(.025), hi95 = q(.975);
    const mape = f => 100 * M.mean(f.map((v, h) => Math.abs(v - yTe[h]) / yTe[h]));
    const cov80 = 100 * M.mean(yTe.map((v, h) => +(v >= lo80[h] && v <= hi80[h]))), cov95 = 100 * M.mean(yTe.map((v, h) => +(v >= lo95[h] && v <= hi95[h])));
    const ex0 = (() => { const rr = M.rng(41 * 7), k = M.range(nb).map(() => Math.floor(rr() * (T - b + 1))), o = []; k.forEach(s => { for (let i = 0; i < b && o.length < T; i++) o.push(R[s + i]); }); return {k, o}; })();
    const sdA = M.sd(pars), aRange = [Math.min(...pars), Math.max(...pars)];
    return {N, T, H, m, b, B, nb, z, y, yTe, tr, smc, ts, R, Rs:ex0.o, ks:ex0.k, reps:reps.map(ex), fcs:fcs.map(ex), bag:ex(bag), one:ex(one.fc), oneA:one.a,
      lo80, hi80, lo95, hi95, mBag:mape(ex(bag)), mOne:mape(ex(one.fc)), cov80, cov95, r1R:acf(R, 1), r1M, r1I, sdA, aRange,
      vR:100 * M.sd(R) ** 2 / M.sd(zt) ** 2, nPaths:3 * B, sdRep:M.mean(M.range(T).map(t => M.sd(reps.map(s => s[t]))))};
  },
  steps:[
    {t:'Decomposição', d:'$z_t=T_t+S_t+R_t$', cap:'A série (em log) é separada em tendência, sazonalidade e resto por média móvel 2×12. Só o resto será reamostrado: tendência e sazonalidade ficam fixas em todas as réplicas.',
     live:R => `\\hat R_t:\\;\\text{var}=${tn(R.vR, 1)}\\%\\text{ da série},\\quad r_1(\\hat R)=${tn(R.r1R, 2)}`},
    {t:'Blocos móveis', d:'$b=24$ meses contíguos', cap:'O resto é recortado em blocos de 24 meses com início sorteado e recolado. Dentro de cada bloco a dependência temporal sobrevive; um bootstrap i.i.d. a destruiria.',
     live:R => `r_1:\\;\\text{original }${tn(R.r1R, 2)},\\;\\;\\text{MBB }${tn(R.r1M, 2)},\\;\\;\\text{i.i.d. }${tn(Math.abs(R.r1I) < .005 ? 0 : R.r1I, 2)}\\quad(${R.nb}\\text{ blocos por réplica})`},
    {t:'Réplicas', d:'$z^{*(b)}=T+S+R^{*(b)}$', cap:'Somar tendência e sazonalidade a cada resto reamostrado gera B = 100 séries que o processo poderia ter produzido: mesmo nível e padrão sazonal, trajetórias de ruído diferentes.',
     live:R => `B=${R.B}\\;\\text{réplicas},\\quad\\text{dispersão média entre réplicas}=${tn(100 * R.sdRep, 1)}\\%`},
    {t:'Modelo em cada réplica', d:'Holt-Winters reajustado', cap:'Um Holt-Winters é reajustado em cada réplica, com parâmetros escolhidos por SSE. A variação dos parâmetros entre réplicas é a incerteza de estimação que um único ajuste esconde.',
     live:R => `\\alpha\\in[${tn(R.aRange[0], 2)};\\,${tn(R.aRange[1], 2)}],\\;\\;\\text{dp}(\\alpha)=${tn(R.sdA, 2)},\\quad\\text{ajuste único: }\\alpha=${tn(R.oneA, 2)}`},
    {t:'Bagging e leque', d:'média e quantis', cap:'A média das 100 previsões é o bagging. Somando a cada uma blocos futuros do resto obtêm-se 300 trajetórias, cujos quantis desenham o leque de 80% e 95% sem supor normalidade.',
     live:R => `\\text{MAPE: bagging }${tn(R.mBag, 1)}\\%\\;\\text{vs. único }${tn(R.mOne, 1)}\\%,\\quad\\text{cobertura 80\\%}=${tn(R.cov80, 0)}\\%`}
  ],
  live:R => `\\text{MAPE bagging }${tn(R.mBag, 1)}\\%\\;\\text{vs. }${tn(R.mOne, 1)}\\%,\\quad\\text{cobertura: }${tn(R.cov80, 0)}\\%\\,(80)\\;\\;${tn(R.cov95, 0)}\\%\\,(95)`,
  formula:[
    [[0, 'z_t=\\log y_t=\\hat T_t+\\hat S_t+\\hat R_t'], '\\quad', [1, 'R^{*}=\\big(\\hat R_{k_1+1:k_1+b},\\;\\hat R_{k_2+1:k_2+b},\\dots\\big)'], '\\quad', [2, 'z^{*(b)}_t=\\hat T_t+\\hat S_t+R^{*(b)}_t']],
    [[3, '\\hat z^{(b)}_{T+h}=\\text{HW}_{\\hat\\theta^{(b)}}\\big(z^{*(b)}\\big)'], '\\quad', [4, '\\hat y^{\\,\\text{bag}}_{T+h}=\\exp\\Big(\\tfrac1B\\sum_b\\hat z^{(b)}_{T+h}\\Big)'], '\\quad', [4, '\\big[q_{.1},q_{.9}\\big]\\{\\hat z^{(b)}_{T+h}+R^{\\dagger}_h\\}']]
  ],
  diagram(K, R){
    const T = R.T, b = R.b, sb = {x:176, y:146, w:228, h:30}, db = {x:176, y:196, w:228, h:30};
    const Rlo = Math.min(...R.R, ...R.Rs), Rhi = Math.max(...R.R, ...R.Rs), X = (bx, i) => bx.x + i / (T - 1) * bx.w;
    const seg = (bx, data, i0, i1) => K.sv(data.slice(i0, i1), {x:X(bx, i0), y:bx.y, w:X(bx, i1 - 1) - X(bx, i0), h:bx.h, lo:Rlo, hi:Rhi});
    let blocks = '';
    R.ks.forEach((k, j) => {
      const d0 = j * b, d1 = Math.min(T, d0 + b), len = d1 - d0, c = col(j % 6);
      const sx = X(sb, k), sw = X(sb, k + len - 1) - sx, dx = X(db, d0), dw = X(db, d1 - 1) - dx;
      blocks += `<g data-s="1" data-h="1"><rect x="${f1(sx)}" y="${sb.y - 2}" width="${f1(sw)}" height="${sb.h + 4}" rx="2" style="fill:${c};fill-opacity:.12;stroke:${c};stroke-width:1.1"/>`
        + `<rect x="${f1(dx)}" y="${db.y - 2}" width="${f1(dw)}" height="${db.h + 4}" rx="2" style="fill:${c};fill-opacity:.12;stroke:${c};stroke-width:1.1"/>`
        + `<line x1="${f1(sx + sw / 2)}" y1="${sb.y + sb.h + 2}" x2="${f1(dx + dw / 2)}" y2="${db.y - 2}" style="stroke:${c};stroke-width:1;stroke-dasharray:3 2"/>`
        + `<path d="${seg(db, R.Rs, d0, d1)}" style="fill:none;stroke:${c};stroke-width:1.3"/></g>`;
    });
    const w0 = T - 36, zo = R.reps.slice(0, 14), rlo = Math.min(...zo.map(s => Math.min(...s.slice(w0)))), rhi = Math.max(...zo.map(s => Math.max(...s.slice(w0))));
    const rb = {x:474, y:46, w:190, h:92, lo:rlo, hi:rhi};
    const fb = {x:474, y:230, w:190, h:54}, yy = R.y.slice(T - 24), flo = Math.min(...R.lo95, ...yy), fhi = Math.max(...R.hi95, ...yy);
    const fX = i => fb.x + i / 35 * fb.w, fY = v => fb.y + fb.h - (v - flo) / (fhi - flo) * fb.h;
    const pl = (a, i0) => a.map((v, i) => (i ? 'L' : 'M') + f1(fX(i0 + i)) + ' ' + f1(fY(v))).join('');
    const bnd = (lo, hi) => pl(hi, 24) + lo.map((v, i) => 'L' + f1(fX(24 + lo.length - 1 - i)) + ' ' + f1(fY(lo[lo.length - 1 - i]))).join('') + 'Z';
    return `
      ${K.box({x:8, y:24, w:132, h:202, s:0, n:0})}
      ${K.txt(74, 40, 'série $z_t$ (log)', {c:'t2', s:0})}
      ${K.spark({x:16, y:46, w:116, h:38, data:R.z.slice(0, T), s:0, n:0})}
      ${K.txt(74, 102, 'tendência + sazonal', {c:'t2', s:0})}
      ${K.spark({x:16, y:108, w:116, h:38, data:R.ts, s:0, n:0})}
      ${K.txt(74, 164, 'resto $R_t$', {c:'t2', s:0})}
      ${K.spark({x:16, y:170, w:116, h:44, data:R.R, s:0, n:0})}
      ${K.box({x:8, y:238, w:132, h:54, sub:[`$r_1$ original: ${nf(R.r1R, 2)}`, `$r_1$ MBB: ${nf(R.r1M, 2)}`, `$r_1$ i.i.d.: ${nfm(Math.abs(R.r1I) < .005 ? 0 : R.r1I, 2)}`], s:1, n:1, c:'soft'})}
      ${K.edge([[140, 90], [423, 90]], {s:2, lbl:'$T_t + S_t$', lp:[282, 104]})}
      ${K.txt(288, 40, 'ACF do resto, defasagens 1 a 12', {c:'t2', s:0})}
      ${K.box({x:172, y:46, w:232, h:40, s:0, n:0, badge:false})}
      ${K.bars({x:180, y:50, w:216, h:32, data:M.range(12, 1).map(k => acf(R.R, k)), lo:-.6, hi:.6, s:0, n:0, gap:.35})}
      ${K.edge([[140, 191], [164, 191]], {s:1})}
      ${K.box({x:164, y:118, w:252, h:118, s:1, n:1})}
      ${K.txt(176, 138, 'resto (cima) → réplica $R^*$ (baixo), $b$ = 24', {c:'t2', a:'start', s:1})}
      ${K.spark({...sb, data:R.R, lo:Rlo, hi:Rhi, s:1, n:1, col:GREY, w2:1})}
      ${blocks}
      ${K.edge([[416, 211], [436, 211], [436, 103]], {s:2, lbl:'$R^*$', lp:[442, 160], la:'start'})}
      ${K.op({x:436, y:90, t:'+', s:2, n:2})}
      ${K.edge([[449, 90], [466, 90]], {s:2})}
      ${K.box({x:466, y:24, w:206, h:122, s:2, n:2})}
      ${K.txt(569, 40, `${R.B} réplicas $z^*$ (últimos 36 meses)`, {c:'t2', s:2})}
      ${zo.map((s, j) => K.spark({...rb, data:s.slice(w0), s:2, n:2, col:col(j % 6), w2:.8, style:'stroke-opacity:.6'})).join('')}
      ${K.spark({...rb, data:R.y.slice(w0, T), s:2, n:2, col:'#14202b', w2:1.6})}
      ${K.edge([[569, 146], [569, 160]], {s:3})}
      ${K.box({x:466, y:160, w:206, h:42, t:'Holt-Winters por réplica', sub:`$α_b$ de ${nf(R.aRange[0], 2)} a ${nf(R.aRange[1], 2)} entre réplicas`, s:3, n:3})}
      ${K.edge([[569, 202], [569, 214]], {s:4})}
      ${K.box({x:466, y:214, w:206, h:78, s:4, n:4})}
      ${K.txt(569, 226, 'bagging + leque 80% e 95%', {c:'t2', s:4})}
      <g data-s="4" data-h="4"><path d="${bnd(R.lo95, R.hi95)}" style="fill:${col(4)};fill-opacity:.14;stroke:none"/><path d="${bnd(R.lo80, R.hi80)}" style="fill:${col(4)};fill-opacity:.26;stroke:none"/>
      <path d="${pl(yy, 0)}" style="fill:none;stroke:#14202b;stroke-width:1.2"/><path d="${pl(R.yTe, 24)}" style="fill:none;stroke:#14202b;stroke-width:1;stroke-dasharray:2 2"/>
      <path d="${pl(R.bag, 24)}" style="fill:none;stroke:${col(4)};stroke-width:1.8"/></g>
      ${K.edge([[290, 236], [290, 262], [466, 262]], {s:4, lbl:'blocos futuros $R^†$', lp:[378, 256]})}`;
  },
  chart(R){
    const T = R.T, N = R.N, bl = R.ks.map((_, j) => j * R.b).filter(v => v > 0);
    return {
      W:520, H:300, x:[48, N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'previsão', s:4},
      panels:[
        {h:.62, ylabel:'$y_t$', layers:[
          ...R.reps.slice(0, 6).map((s, j) => ({type:'line', pts:P(s, 48, T), s:2, n:2, col:col(j % 6), w:.8, c:'ghost', label:j ? undefined : 'réplicas'})),
          ...R.fcs.slice(0, 12).map((f, j) => ({type:'line', data:f, x0:T, s:3, n:3, w:.8, c:'ghost', label:j ? undefined : 'previsão por réplica'})),
          {type:'band', lo:R.lo95, hi:R.hi95, x0:T, s:4, n:4, op:.14},
          {type:'band', lo:R.lo80, hi:R.hi80, x0:T, s:4, n:4, op:.26, label:'leque 80/95%'},
          {type:'line', pts:P(R.y, 48, T), s:0, n:0, c:'obs thin', label:'observado'},
          {type:'line', data:R.one, x0:T, s:4, col:GREY, dash:true, w:1.4, label:'ajuste único'},
          {type:'dots', pts:P(R.y, T, N), s:4, c:'obs', label:'real'},
          {type:'line', data:R.bag, x0:T, s:4, n:4, w:2.2, label:'bagging'}
        ]},
        {h:.38, ylabel:'resto', zero:true, layers:[
          {type:'line', pts:P(R.R, 48, T), s:0, n:0, w:1.1, c:'thin', label:'$R_t$'},
          {type:'line', pts:P(R.Rs, 48, T), s:1, n:1, w:1.3, label:'$R^*$ (1 réplica)', hot:[1]},
          ...bl.filter(x => x > 48).map(x => ({type:'vline', x:x - .5, s:1, n:1, c:'only', hot:[1]}))
        ]}
      ],
      readouts:[
        {label:'bagging', v:R.mBag, dec:1, suf:'%', s:4},
        {label:'único', v:R.mOne, dec:1, suf:'%', s:4},
        {label:'cob. 80%', v:R.cov80, dec:0, suf:'%', s:4}
      ]
    };
  }
});
})();
