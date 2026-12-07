/* Laboratório · Espaço de estados e regimes
   Filtros (Kalman, modelos estruturais, DLM, BSTS/CausalImpact, partículas) e modelos de regime
   (Markov switching, SETAR). Cada LAB.add roda o modelo de verdade em JS sobre dados sintéticos
   determinísticos: diagrama técnico (K), fórmula, passos, execução (run) e gráfico. */
(function(){
'use strict';
const {K, M, tn} = LAB;
const f1 = LAB.f1, nf = LAB.nf, col = LAB.col;

/* ---------- utilidades locais ---------- */
/* pares [x, y] só com valores válidos (as camadas dots/bars do motor desenham null como 0) */
const pts = (a, x0 = 0) => a.map((v, i) => [x0 + i, v]).filter(p => p[1] != null && isFinite(p[1]));
/* faixa (lo..hi) dentro de uma área do diagrama */
function bandD(lo, hi, b){
  const n = lo.length, X = i => b.x + i / (n - 1) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; for (let i = 0; i < n; i++) d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(hi[i]));
  for (let i = n - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i]));
  return d + 'Z';
}
const bandEl = (d, s, n, op = .2) => `<path class="rc" d="${d}" data-s="${s}" data-h="" style="--bc:${col(n)};fill:var(--bc);fill-opacity:${op};stroke:none"/>`;
/* caixa com título e subtítulo matemáticos (sub/sobrescritos) e entrelinha folgada: o K.box
   aproxima demais as linhas quando ambas têm índices. o.gap = distância entre linhas de base */
function boxT(o){
  const base = K.box(Object.assign({}, o, {t:null, sub:null}));
  const all = (o.t ? [{s:o.t, c:'t1'}] : []).concat([].concat(o.sub || []).map(s => ({s, c:'t2'})));
  const gap = o.gap || 20, cx = o.x + o.w / 2, y1 = o.y + o.h / 2 - gap * (all.length - 1) / 2 + (o.dy ?? 3.5);
  const txt = all.map((l, i) => `<text class="${l.c}" x="${f1(cx)}" y="${f1(y1 + i * gap)}" text-anchor="middle">${LAB.tx(l.s)}</text>`).join('');
  const k = base.lastIndexOf('</g>');
  return base.slice(0, k) + txt + base.slice(k);
}
const dotEl = (x, y, r, s, n, op = 1, c) => `<circle class="ci solid" cx="${f1(x)}" cy="${f1(y)}" r="${r}" data-s="${s}" data-h="" style="--bc:${c || col(n)};fill-opacity:${op}"/>`;
/* aresta curva (caminho livre) com a mesma anatomia de K.edge: linha, seta, partícula e rótulo */
function cedge(d, tip, ang, o = {}){
  const s = o.s || 0, n = o.n ?? s, hot = o.hot ?? [n], L = 7.5, W = 3.6, [x, y] = tip;
  const ah = `<polygon class="ah" points="${f1(x)},${f1(y)} ${f1(x - L * Math.cos(ang) + W * Math.sin(ang))},${f1(y - L * Math.sin(ang) - W * Math.cos(ang))} ${f1(x - L * Math.cos(ang) - W * Math.sin(ang))},${f1(y - L * Math.sin(ang) + W * Math.cos(ang))}"/>`;
  const pt = o.flow === false ? '' : `<circle class="pt" r="3.1"><animateMotion dur="${o.dur || 1.8}s" begin="-${o.beg || 0}s" repeatCount="indefinite" path="${d}"/></circle>`;
  const lbl = o.lbl ? `<text class="el" x="${o.lp[0]}" y="${o.lp[1]}" text-anchor="${o.la || 'middle'}">${LAB.tx(o.lbl)}</text>` : '';
  return `<g class="ed ${o.dash ? 'dsh' : ''}" data-s="${s}" data-h="${[].concat(hot).join(' ')}" style="--bc:${o.col || col(n)}"><path class="ln" pathLength="1" d="${d}"/>${ah}${pt}${lbl}</g>`;
}
/* Nelder-Mead (minimização sem derivadas), determinístico */
function nelderMead(fn, x0, step, iters){
  const n = x0.length; let S = [x0.slice()];
  for (let i = 0; i < n; i++){ const x = x0.slice(); x[i] += step; S.push(x); }
  let fv = S.map(fn), ev = n + 1;
  for (let k = 0; k < iters; k++){
    const idx = fv.map((_, i) => i).sort((a, b) => fv[a] - fv[b]); S = idx.map(i => S[i]); fv = idx.map(i => fv[i]);
    if (Math.abs(fv[n] - fv[0]) < 1e-7) break;
    const c = Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const xr = c.map((v, j) => 2 * v - S[n][j]), fr = fn(xr); ev++;
    if (fr < fv[0]){ const xe = c.map((v, j) => 3 * v - 2 * S[n][j]), fe = fn(xe); ev++; if (fe < fr){ S[n] = xe; fv[n] = fe; } else { S[n] = xr; fv[n] = fr; } }
    else if (fr < fv[n - 1]){ S[n] = xr; fv[n] = fr; }
    else {
      const xc = c.map((v, j) => .5 * (v + S[n][j])), fc = fn(xc); ev++;
      if (fc < fv[n]){ S[n] = xc; fv[n] = fc; }
      else for (let i = 1; i <= n; i++){ S[i] = S[i].map((v, j) => .5 * (v + S[0][j])); fv[i] = fn(S[i]); ev++; }
    }
  }
  const i0 = fv.indexOf(Math.min(...fv)); return {x:S[i0], f:fv[i0], ev};
}
/* fatoração de Cholesky (matriz pequena, com jitter) */
function chol(A){
  const n = A.length, L = A.map(() => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++){
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-10)) : s / L[j][j];
  }
  return L;
}
const quant = (a, q) => M.quantile(a, q);

/* ===================================================================
   Filtro de Kalman · nível local (passeio aleatório + ruído)
   =================================================================== */
/* filtro do nível local; y pode ter null (faltante): a atualização é omitida */
function nivelLocal(y, s2e, s2h){
  const n = y.length, ap = [], Pp = [], v = [], F = [], Kg = [], af = [], Pf = [];
  let a = 0, P = 1e7, ll = 0, m = 0, ss = 0, slF = 0;
  for (let t = 0; t < n; t++){
    ap.push(a); Pp.push(P);
    if (y[t] == null){ v.push(null); F.push(null); Kg.push(0); }
    else {
      const f = P + s2e, vt = y[t] - a, k = P / f;
      v.push(vt); F.push(f); Kg.push(k);
      if (t > 0){ ll += -.5 * (Math.log(2 * Math.PI * f) + vt * vt / f); ss += vt * vt / f; slF += Math.log(f); m++; }
      a += k * vt; P *= 1 - k;
    }
    af.push(a); Pf.push(P); P += s2h;
  }
  return {ap, Pp, v, F, Kg, af, Pf, ll, m, ss, slF};
}

LAB.add({
  id:'kalman', ord:10, tipo:'estados', fam:'ss', apps:['operacoes','financas','macro'], topics:['state_space','kalman'],
  name:'Filtro de Kalman — nível local',
  title:'Prever, medir a surpresa, pesar pelo ganho e corrigir: o laço do filtro de Kalman, com a variância do estado ao lado',
  oque:'Um algoritmo recursivo que estima um estado não observado (aqui, o nível verdadeiro de uma medição ruidosa) a cada nova observação, carregando a média $a_t$ e a variância $P_t$ do estado.',
  quando:'Sensores ruidosos, séries com faltantes, nível que deriva devagar, e sempre que o modelo puder ser escrito em espaço de estados (ARIMA, ETS e modelos estruturais cabem nessa forma).',
  limite:'É ótimo só no caso linear e gaussiano; com dinâmica não linear ou ruído de caudas pesadas pede EKF, UKF ou partículas. As variâncias precisam ser estimadas, e a verossimilhança pode ser plana.',
  exec:'real',
  execNote:'Temperatura sintética de um processo: nível em passeio aleatório ($σ_η$ = 0,32) medido com ruído ($σ_ε$ = 1,0) e <b>6 leituras faltantes</b>. A razão $q=σ^2_η/σ^2_ε$ é estimada por <b>máxima verossimilhança</b> (grade em $q$, com $σ^2_ε$ concentrada) e o filtro roda período a período com esses valores.',
  summary:'Cada leitura passa pelo laço: a predição traz o estado anterior, a inovação mede a surpresa, o ganho decide quanto dela vira correção. A variância $P_t$ alimenta o ganho, que converge para o valor estacionário de Riccati, e sobe quando faltam dados.',
  run(){
    const r = M.rng(23), N = 100, g0 = 58, g1 = 63, se = 1.0, sh = .32;
    let mu = 20; const mut = [], y = [];
    for (let t = 0; t < N; t++){ mut.push(mu); const e = se * M.randn(r); y.push(t >= g0 && t <= g1 ? null : mu + e); mu += sh * M.randn(r); }
    /* MLE de q com σ²ε concentrada */
    const grid = [], llq = []; let best = null;
    for (let i = 0; i <= 160; i++){
      const lq = -3 + i * .025, q = Math.pow(10, lq), f = nivelLocal(y, 1, q);
      const s2 = f.ss / f.m, llc = -.5 * f.m * Math.log(2 * Math.PI * s2) - .5 * f.slF - .5 * f.m;
      grid.push(lq); llq.push(llc); if (!best || llc > best.llc) best = {lq, q, s2, llc};
    }
    const q = best.q, s2e = best.s2, s2h = q * s2e, KF = nivelLocal(y, s2e, s2h);
    const pbar = (q + Math.sqrt(q * q + 4 * q)) / 2, Kbar = pbar / (pbar + 1);
    const Fy = KF.Pp.map(p => p + s2e);
    let inn = 0, tot = 0; for (let t = 2; t < N; t++) if (y[t] != null){ tot++; if (Math.abs(y[t] - KF.ap[t]) <= 1.96 * Math.sqrt(Fy[t])) inn++; }
    const cov = 100 * inn / tot, rmse = Math.sqrt(M.mean(KF.af.slice(5).map((a, i) => (a - mut[i + 5]) ** 2)));
    const rmseY = Math.sqrt(M.mean(y.slice(5).map((v, i) => v == null ? null : (v - mut[i + 5]) ** 2).filter(v => v != null)));
    const T = N - 1, Tp = T - 1;
    return {N, g0, g1, y, mut, grid, llq, q, lq:best.lq, s2e, s2h, llmax:best.llc, pbar, Kbar, cov, rmse, rmseY, Fy, T, Tp, ...KF,
      nobs:y.filter(v => v != null).length, nmiss:g1 - g0 + 1, Kgap:KF.Kg[g1 + 1]};
  },
  steps:[
    {t:'Modelo e leituras', d:'nível local com lacuna', cap:'A temperatura verdadeira $μ_t$ deriva como passeio aleatório; o sensor a mede com ruído $ε_t$. Seis leituras se perderam. O filtro precisa separar o que é movimento do nível do que é ruído de medida.',
     live:R => `\\hat\\sigma^2_\\varepsilon=${tn(R.s2e, 3)},\\;\\hat\\sigma^2_\\eta=${tn(R.s2h, 3)}\\;(\\hat q=${tn(R.q, 3)}),\\;${R.nobs}\\text{ leituras},\\;${R.nmiss}\\text{ faltantes}`},
    {t:'Predição', d:'$a_{t|t-1}$ e $P_{t|t-1}$', cap:'O estado corrigido do período anterior passa pelo atraso $z^{-1}$ e pela transição ($T=1$ no nível local): a média fica igual e a variância cresce $σ^2_η$, porque o nível pode ter se movido.',
     live:R => `a_{T|T-1}=a_{T-1|T-1}=${tn(R.ap[R.T], 2)},\\quad P_{T|T-1}=${tn(R.Pf[R.Tp], 3)}+${tn(R.s2h, 3)}=${tn(R.Pp[R.T], 3)}`},
    {t:'Inovação', d:'$v_t$ e sua variância $F_t$', cap:'A inovação é a surpresa: leitura menos predição. Sua variância $F_t$ soma a incerteza do estado e a do sensor; a faixa ±1,96$\\sqrt{F_t}$ deve conter cerca de 95% das leituras. As inovações também formam a verossimilhança.',
     live:R => `v_T=${tn(R.y[R.T], 2)}-${tn(R.ap[R.T], 2)}=${tn(R.v[R.T], 3)},\\quad F_T=${tn(R.Pp[R.T], 3)}+${tn(R.s2e, 3)}=${tn(R.F[R.T], 3)}\\quad\\text{cobertura}=${tn(R.cov, 0)}\\%`},
    {t:'Ganho de Kalman', d:'$K_t=P_{t|t-1}/F_t$', cap:'O ganho é a fração da surpresa que vira correção. Começa perto de 1 (o filtro ainda não sabe nada), converge depressa e salta depois da lacuna, quando a incerteza acumulada faz o filtro confiar mais na leitura nova.',
     live:R => `K_T=\\dfrac{${tn(R.Pp[R.T], 3)}}{${tn(R.F[R.T], 3)}}=${tn(R.Kg[R.T], 3)},\\quad K_{${R.g1 + 2}}=${tn(R.Kgap, 3)}\\;\\text{(após a lacuna)}`},
    {t:'Atualização', d:'$a_{t|t}$ e $P_{t|t}$', cap:'A correção soma $K_tv_t$ à predição, e a variância encolhe pelo fator $(1-K_t)$. Na lacuna não há atualização: a média segue a predição e a banda se abre período a período.',
     live:R => `a_{T|T}=${tn(R.ap[R.T], 2)}+${tn(R.Kg[R.T], 3)}\\cdot(${tn(R.v[R.T], 3)})=${tn(R.af[R.T], 2)},\\quad P_{T|T}=${tn(R.Pf[R.T], 3)}`},
    {t:'Verossimilhança', d:'$\\hat q$ e ganho $K_\\infty$', cap:'As inovações independentes dão a log-verossimilhança, maximizada aqui numa grade de $q$. Com $q$ fixo, a recursão de Riccati converge para $P_\\infty$, e o ganho estacionário $K_\\infty$ é exatamente o α ótimo da suavização exponencial simples.',
     live:R => `\\hat q=${tn(R.q, 3)},\\;\\log L=${tn(R.llmax, 1)},\\quad P_\\infty=\\tfrac{q+\\sqrt{q^2+4q}}{2}\\,\\sigma^2_\\varepsilon=${tn(R.pbar * R.s2e, 3)},\\;K_\\infty=${tn(R.Kbar, 3)}`}
  ],
  live:R => `a_{T|T}=${tn(R.af[R.T], 2)}\\pm${tn(1.96 * Math.sqrt(R.Pf[R.T]), 2)},\\quad \\text{RMSE}(a_{t|t},\\mu_t)=${tn(R.rmse, 2)}\\;\\text{vs}\\;\\text{RMSE}(y_t,\\mu_t)=${tn(R.rmseY, 2)}`,
  formula:[
    [[0, 'y_t=\\mu_t+\\varepsilon_t,\\;\\;\\mu_{t+1}=\\mu_t+\\eta_t'], '\\quad', [1, 'a_{t|t-1}=a_{t-1|t-1},\\;\\;P_{t|t-1}=P_{t-1|t-1}+\\sigma^2_\\eta']],
    [[2, 'v_t=y_t-a_{t|t-1},\\;\\;F_t=P_{t|t-1}+\\sigma^2_\\varepsilon'], '\\quad', [3, 'K_t=P_{t|t-1}F_t^{-1}']],
    [[4, 'a_{t|t}=a_{t|t-1}+K_tv_t,\\;\\;P_{t|t}=(1-K_t)P_{t|t-1}'], '\\quad', [5, '\\log L=-\\tfrac12\\textstyle\\sum_t\\left(\\log F_t+v_t^2/F_t\\right)']]
  ],
  diagram(K, R){
    const N = R.N, t0 = 36, yv = R.y, lo = Math.min(...R.y.filter(v => v != null)) - .3, hi = Math.max(...R.y.filter(v => v != null)) + .3;
    /* janela da saída filtrada */
    const af = R.af.slice(t0), bl = af.map((a, i) => a - 1.96 * Math.sqrt(R.Pf[t0 + i])), bh = af.map((a, i) => a + 1.96 * Math.sqrt(R.Pf[t0 + i]));
    const yw = yv.slice(t0), lo2 = Math.min(...bl, ...yw.filter(v => v != null)) - .2, hi2 = Math.max(...bh, ...yw.filter(v => v != null)) + .2;
    const ob = {x:508, y:120, w:156, h:60, lo:lo2, hi:hi2}, nW = af.length;
    const odots = yw.map((v, i) => v == null ? '' : dotEl(ob.x + i / (nW - 1) * ob.w, ob.y + ob.h - (v - lo2) / (hi2 - lo2) * ob.h, 1.3, 4, 0, .45)).join('');
    /* glifo do ganho: K_t nos 40 primeiros períodos + K̄ */
    const kb = {x:510, y:224, w:126, h:52, lo:0, hi:1}, kk = R.Kg.slice(1, 70);
    const yK = kb.y + kb.h - R.Kbar * kb.h;
    /* glifo da verossimilhança */
    const lb = {x:512, y:36, w:148, h:40}, lmin = Math.min(...R.llq), lmax = Math.max(...R.llq);
    const xq = lb.x + (R.lq + 3) / 4 * lb.w, yq = lb.y + lb.h - (R.llmax - lmin) / (lmax - lmin) * lb.h;
    return `
      ${K.box({x:8, y:12, w:142, h:82, t:'nível local', sub:['$y_t = μ_t + ε_t$', '$μ_{t+1} = μ_t + η_t$', `$σ_ε$ = ${nf(Math.sqrt(R.s2e), 2)} · $σ_η$ = ${nf(Math.sqrt(R.s2h), 2)}`], s:0, n:0, c:'soft', badge:false})}
      ${K.txt(60, 112, 'leituras $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:120, w:104, h:60, s:0, n:0})}
      ${K.spark({x:14, y:128, w:92, h:44, data:yv, lo, hi, s:0, n:0})}
      ${K.rect(14 + R.g0 / (N - 1) * 92, 126, (R.g1 - R.g0) / (N - 1) * 92, 48, {s:0, n:0, rx:1})}
      ${K.txt(316, 48, 'MÉDIA DO ESTADO', {c:'th', s:1})}
      ${K.edge([[470, 150], [470, 72], [449, 72]], {s:1})}
      ${K.delay({x:411, y:59, s:1, n:1})}
      ${K.txt(430, 52, '$T = 1$', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[411, 72], [392, 72]], {s:1, noarrow:true})}
      ${K.circle(392, 72, 2.6, {s:1, n:1, c:'solid'})}
      ${K.txt(344, 64, '$a_{t|t-1}$', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[392, 72], [392, 138]], {s:4, n:1, hot:[4]})}
      ${K.txt(402, 128, '+', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[392, 72], [296, 72]], {s:2, n:1, hot:[2]})}
      ${K.box({x:256, y:59, w:40, h:26, t:'$Z$', rx:5, c:'dl', s:2, n:2, badge:false})}
      ${K.edge([[256, 72], [170, 72], [170, 138]], {s:2, lbl:'$ŷ_{t|t-1}$', lp:[178, 108], la:'start'})}
      ${K.txt(160, 130, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.edge([[112, 150], [158, 150]], {s:2, n:0, hot:[2], lbl:'$y_t$', lp:[135, 143]})}
      ${K.op({x:170, y:150, t:'Σ', s:2, n:2})}
      ${K.edge([[182, 150], [264, 150]], {s:3, n:2, hot:[2, 3], lbl:'$v_t$', lp:[223, 143]})}
      ${K.op({x:276, y:150, t:'×', s:3, n:3})}
      ${K.edge([[288, 150], [380, 150]], {s:4, n:3, hot:[3, 4], lbl:'$K_t v_t$', lp:[334, 143]})}
      ${K.op({x:392, y:150, t:'Σ', s:4, n:4})}
      ${K.edge([[404, 150], [500, 150]], {s:4, lbl:'$a_{t|t}$', lp:[437, 143]})}
      ${K.txt(586, 104, 'estado filtrado e banda de 95%', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:500, y:112, w:172, h:76, s:4, n:4})}
      ${bandEl(bandD(bl, bh, ob), 4, 4, .2)}
      ${odots}
      ${K.spark({...ob, data:af, s:4, n:4})}
      ${K.txt(36, 194, 'COVARIÂNCIA · RICCATI', {c:'th', a:'start', s:1})}
      ${boxT({x:20, y:206, w:92, h:44, t:'$P_{t|t-1}$', sub:'$P_{t-1|t-1} + σ^2_η$', s:1, n:1})}
      ${K.edge([[112, 228], [134, 228]], {s:2})}
      ${boxT({x:134, y:206, w:72, h:44, t:'$F_t$', sub:'$P_{t|t-1} + σ^2_ε$', s:2, n:2})}
      ${K.edge([[206, 228], [244, 228]], {s:3})}
      ${boxT({x:244, y:206, w:64, h:44, t:'$K_t$', sub:'$P_{t|t-1}/F_t$', s:3, n:3})}
      ${K.edge([[276, 206], [276, 162]], {s:3, lbl:'$K_t$', lp:[282, 190], la:'start'})}
      ${K.edge([[308, 228], [344, 228]], {s:4})}
      ${boxT({x:344, y:206, w:96, h:44, t:'$P_{t|t}$', sub:'$(1 - K_t) P_{t|t-1}$', s:4, n:4})}
      ${K.edge([[392, 250], [392, 260]], {s:4})}
      ${K.delay({x:373, y:260, s:1, n:1})}
      ${K.edge([[373, 273], [66, 273], [66, 250]], {s:1})}
      ${K.edge([[440, 228], [500, 228]], {s:5, dash:true, flow:false})}
      ${K.txt(586, 206, 'ganho $K_t$ → $K_∞$', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:500, y:214, w:172, h:72, s:3, n:3, badge:false})}
      ${K.line(kb.x, yK, kb.x + kb.w, yK, {s:5, n:5, c:'dsh', hot:[5]})}
      ${K.spark({...kb, data:kk, s:3, n:3})}
      ${K.gate({x:648, y:224, w:10, h:52, v:R.Kbar, s:5, n:5, hot:[5]})}
      ${K.txt(574, 282, `$K_∞$ = ${nf(R.Kbar, 2)}`, {c:'tmb', s:5, n:5})}
      ${K.box({x:500, y:12, w:172, h:74, s:5, n:5})}
      ${K.txt(508, 28, 'log $L(q)$', {c:'tm', a:'start', s:5})}
      ${K.txt(664, 28, `máx.: $q$ = ${nf(R.q, 3)}`, {c:'tmb', a:'end', s:5, n:5})}
      ${K.curve(K.sv(R.llq, lb), {s:5, n:5})}
      ${K.line(f1(xq), lb.y, f1(xq), lb.y + lb.h, {s:5, n:5, c:'dsh'})}
      ${K.circle(f1(xq), f1(yq), 3.2, {s:5, n:5, c:'solid'})}`;
  },
  chart(R){
    const N = R.N, s0 = 2, n = N - s0;
    const fl = R.ap.slice(s0).map((a, i) => a - 1.96 * Math.sqrt(R.Fy[s0 + i])), fh = R.ap.slice(s0).map((a, i) => a + 1.96 * Math.sqrt(R.Fy[s0 + i]));
    const al = R.af.slice(s0).map((a, i) => a - 1.96 * Math.sqrt(R.Pf[s0 + i])), ah = R.af.slice(s0).map((a, i) => a + 1.96 * Math.sqrt(R.Pf[s0 + i]));
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'hora',
      panels:[
        {h:.66, ylabel:'temperatura (°C)', layers:[
          {type:'region', from:R.g0 - .5, to:R.g1 + .5, s:0, n:0, text:'sem leitura'},
          {type:'band', lo:fl, hi:fh, x0:s0, s:2, n:2, op:.13, c:'only', label:'±1,96√$F_t$'},
          {type:'dots', pts:pts(R.y), s:0, c:'obs', r:1.9, label:'leituras $y_t$'},
          {type:'line', data:R.ap.slice(s0), x0:s0, s:1, n:1, w:1.3, c:'only', hot:[1], label:'predição $a_{t|t-1}$'},
          {type:'band', lo:al, hi:ah, x0:s0, s:4, n:4, op:.2, label:'95%'},
          {type:'line', data:R.af.slice(s0), x0:s0, s:4, n:4, w:2.2, hot:[4], label:'filtrado $a_{t|t}$'},
          {type:'scan', data:R.af.slice(s0), x0:s0, s:4, n:4}
        ]},
        {h:.34, y:[0, 1.04], ylabel:'ganho $K_t$', layers:[
          {type:'region', from:R.g0 - .5, to:R.g1 + .5, s:0, n:0},
          {type:'line', data:R.Kg.slice(1), x0:1, s:3, n:3, w:1.7, hot:[3]},
          {type:'hline', y:R.Kbar, s:5, n:5, text:`$K_∞$ = ${nf(R.Kbar, 2)} (Riccati)`}
        ]}
      ],
      readouts:[
        {label:'cobertura', v:R.cov, dec:0, suf:'%', s:2},
        {label:'$K_\\infty$', v:R.Kbar, dec:2, s:5},
        {label:'$\\hat q$', v:R.q, dec:3, s:5}
      ]
    };
  }
});

/* ===================================================================
   UCM · modelo estrutural: tendência local linear + ciclo + sazonal
   estado α = (μ, ν, ψ, ψ*, γ, γ₋₁, γ₋₂), trimestral (m = 4)
   =================================================================== */
function ucmModel(par){
  const c = par.rho * Math.cos(par.lam), s = par.rho * Math.sin(par.lam);
  const Tv = v => [v[0] + v[1], v[1], c * v[2] + s * v[3], -s * v[2] + c * v[3], -v[4] - v[5] - v[6], v[4], v[5]];
  const TtV = v => [v[0], v[0] + v[1], c * v[2] - s * v[3], s * v[2] + c * v[3], -v[4] + v[5], -v[4] + v[6], -v[4]];
  const Qd = [par.s2xi, par.s2ze, par.s2ka, par.s2ka, par.s2om, 0, 0];
  const TPT = P => { const C = P.map(Tv), A = C[0].map((_, i) => C.map(cj => cj[i])), B = A.map(Tv); for (let i = 0; i < 7; i++) B[i][i] += Qd[i]; return B; };
  return {Tv, TtV, TPT, c, s};
}
function ucmFilter(y, par, keep){
  const md = ucmModel(par), n = y.length, H = par.s2e, vc = par.s2ka / Math.max(1e-6, 1 - par.rho * par.rho);
  let a = [y[0], 0, 0, 0, 0, 0, 0], P = [1e6, 1e6, vc, vc, 1e6, 1e6, 1e6].map((d, i) => { const r = Array(7).fill(0); r[i] = d; return r; });
  let ll = 0, ss = 0, slF = 0, m = 0; const S = keep ? {a:[], P:[], v:[], F:[], Mv:[]} : null;
  for (let t = 0; t < n; t++){
    if (keep){ S.a.push(a); S.P.push(P); }
    const PZ = P.map(r => r[0] + r[2] + r[4]), F = PZ[0] + PZ[2] + PZ[4] + H, v = y[t] - a[0] - a[2] - a[4], Mv = PZ.map(q => q / F);
    if (t >= 5){ ll += -.5 * (Math.log(2 * Math.PI * F) + v * v / F); ss += v * v / F; slF += Math.log(F); m++; }
    if (keep){ S.v.push(v); S.F.push(F); S.Mv.push(Mv); }
    a = md.Tv(a.map((q, i) => q + Mv[i] * v)); P = md.TPT(P.map((r, i) => r.map((q, j) => q - Mv[i] * PZ[j])));
  }
  return {ll, ss, slF, m, S, a, P, md};
}
/* versão sem alocação (matrizes planas) só para a verossimilhança concentrada, usada no Nelder-Mead */
function ucmLL(y, par){
  const c = par.rho * Math.cos(par.lam), s = par.rho * Math.sin(par.lam), Q = [par.s2xi, par.s2ze, par.s2ka, par.s2ka, par.s2om, 0, 0];
  const P = new Float64Array(49), A = new Float64Array(49), a = new Float64Array(7), PZ = new Float64Array(7), vc = par.s2ka / Math.max(1e-6, 1 - par.rho * par.rho);
  [1e6, 1e6, vc, vc, 1e6, 1e6, 1e6].forEach((d, i) => P[i * 8] = d); a[0] = y[0];
  const Tap = (src, so, ss, dst, d0, ds) => {
    const v0 = src[so], v1 = src[so + ss], v2 = src[so + 2 * ss], v3 = src[so + 3 * ss], v4 = src[so + 4 * ss], v5 = src[so + 5 * ss], v6 = src[so + 6 * ss];
    dst[d0] = v0 + v1; dst[d0 + ds] = v1; dst[d0 + 2 * ds] = c * v2 + s * v3; dst[d0 + 3 * ds] = -s * v2 + c * v3; dst[d0 + 4 * ds] = -v4 - v5 - v6; dst[d0 + 5 * ds] = v4; dst[d0 + 6 * ds] = v5;
  };
  let ss = 0, slF = 0, m = 0;
  for (let t = 0; t < y.length; t++){
    for (let i = 0; i < 7; i++) PZ[i] = P[i * 7] + P[i * 7 + 2] + P[i * 7 + 4];
    const F = PZ[0] + PZ[2] + PZ[4] + par.s2e, v = y[t] - a[0] - a[2] - a[4];
    if (t >= 5){ ss += v * v / F; slF += Math.log(F); m++; }
    for (let i = 0; i < 7; i++){ a[i] += PZ[i] / F * v; for (let j = 0; j < 7; j++) P[i * 7 + j] -= PZ[i] * PZ[j] / F; }
    Tap(a, 0, 1, PZ, 0, 1); a.set(PZ);
    for (let j = 0; j < 7; j++) Tap(P, j, 7, A, j, 7);
    for (let i = 0; i < 7; i++) Tap(A, i * 7, 1, P, i * 7, 1);
    for (let i = 0; i < 7; i++) P[i * 8] += Q[i];
  }
  return {ss, slF, m};
}
/* suavizador de estados de Durbin-Koopman: α̂_t = a_t + P_t r_{t-1} */
function ucmSmooth(f){
  const S = f.S, n = S.a.length, out = Array(n); let r = Array(7).fill(0);
  for (let t = n - 1; t >= 0; t--){
    const w = f.md.TtV(r), u = S.v[t] / S.F[t] - M.dot(S.Mv[t], w);
    r = w.slice(); r[0] += u; r[2] += u; r[4] += u;
    out[t] = S.a[t].map((q, i) => q + M.dot(S.P[t][i], r));
  }
  return out;
}
const ucmPar = th => ({s2xi:Math.exp(th[0]), s2ze:Math.exp(th[1]), s2ka:Math.exp(th[2]), s2om:Math.exp(th[3]), s2e:1,
  rho:.99 / (1 + Math.exp(-th[4])), lam:2 * Math.PI / (6 + 54 / (1 + Math.exp(-th[5])))});

LAB.add({
  id:'ucm', ord:20, tipo:'estados', fam:'ss', apps:['macro','demanda','energia'], topics:['ucm'],
  name:'UCM — modelo estrutural de componentes',
  title:'Tendência, ciclo e sazonalidade como blocos de estado: cada um com seu atraso, seu ruído e sua leitura suavizada',
  oque:'A série é a soma de componentes não observados, cada um um pequeno sistema dinâmico: a tendência integra a inclinação, o ciclo gira e se amortece, a sazonalidade soma zero a cada ano.',
  quando:'Séries macro e de demanda em que a decomposição importa por si (tendência subjacente, posição no ciclo), com faltantes, quebras ou necessidade de previsão por componente.',
  limite:'Identificação delicada: ciclo e tendência disputam a baixa frequência, variâncias colapsam em zero e a verossimilhança tem máximos locais. Restringir o período do ciclo ajuda.',
  exec:'real',
  execNote:'Índice trimestral sintético (1998–2025) gerado por tendência local linear, ciclo amortecido (ρ = 0,94, período de 22 trimestres) e sazonal <i>dummy</i>. As <b>6 variâncias e parâmetros</b> são estimados por máxima verossimilhança (Nelder-Mead sobre o filtro de Kalman de 7 estados) com 100 trimestres; os componentes vêm do <b>suavizador</b> e os 12 finais são o teste.',
  summary:'Os três blocos de estado (tendência, ciclo e sazonal) formam uma só transição bloco-diagonal $T$; o filtro de Kalman com MLE estima as variâncias, o suavizador devolve cada componente e a previsão projeta cada bloco por sua própria dinâmica.',
  run(){
    const r = M.rng(41), N = 112, H = 12, T = N - H;
    const rho0 = .94, lam0 = 2 * Math.PI / 22;
    let mu = 100, nu = .3, ps = 1.2, pss = -.6, g = [1.8, -.4, -2.1];
    const y = [], mut = [], pst = [], gt = [];
    for (let t = 0; t < N; t++){
      const e = .35 * M.randn(r); mut.push(mu); pst.push(ps); gt.push(g[0]); y.push(mu + ps + g[0] + e);
      const ps2 = rho0 * (Math.cos(lam0) * ps + Math.sin(lam0) * pss) + .32 * M.randn(r), pss2 = rho0 * (-Math.sin(lam0) * ps + Math.cos(lam0) * pss) + .32 * M.randn(r);
      mu = mu + nu + .08 * M.randn(r); nu = nu + .012 * M.randn(r); ps = ps2; pss = pss2;
      g = [-(g[0] + g[1] + g[2]) + .05 * M.randn(r), g[0], g[1]];
    }
    const yt = y.slice(0, T);
    const nll = th => { if (th.slice(0, 4).some(v => v < -16 || v > 4)) return 1e9; const f = ucmLL(yt, ucmPar(th)); const s2 = f.ss / f.m; return -(-.5 * f.m * Math.log(2 * Math.PI * s2) - .5 * f.slF - .5 * f.m); };
    const opt = nelderMead(nll, [-2, -4, -1.5, -4, 1.5, -.6], 1.2, 260);
    const p0 = ucmPar(opt.x), s2 = (() => { const f = ucmFilter(yt, p0); return f.ss / f.m; })();
    const par = {s2xi:p0.s2xi * s2, s2ze:p0.s2ze * s2, s2ka:p0.s2ka * s2, s2om:p0.s2om * s2, s2e:s2, rho:p0.rho, lam:p0.lam};
    const f = ucmFilter(yt, par, true), sm = ucmSmooth(f);
    const muH = sm.map(a => a[0]), nuH = sm.map(a => a[1]), psH = sm.map(a => a[2]), gH = sm.map(a => a[4]);
    let a = f.a, P = f.P; const fc = [], fsd = [], fmu = [], fps = [], fg = [];
    for (let h = 0; h < H; h++){
      fc.push(a[0] + a[2] + a[4]); fmu.push(a[0]); fps.push(a[2]); fg.push(a[4]);
      const PZ = P.map(q => q[0] + q[2] + q[4]); fsd.push(Math.sqrt(PZ[0] + PZ[2] + PZ[4] + par.s2e));
      a = f.md.Tv(a); P = f.md.TPT(P);
    }
    const test = y.slice(T), mape = 100 * M.mean(test.map((v, i) => Math.abs(v - fc[i]) / v)), mase = M.mase(test, fc, yt, 4);
    const corC = (() => { const a1 = psH, b1 = pst.slice(0, T), ma = M.mean(a1), mb = M.mean(b1); return M.sum(a1.map((v, i) => (v - ma) * (b1[i] - mb))) / Math.sqrt(M.sum(a1.map(v => (v - ma) ** 2)) * M.sum(b1.map(v => (v - mb) ** 2))); })();
    const md = ucmModel(par), Tm = [0, 1, 2, 3, 4, 5, 6].map(j => { const e = Array(7).fill(0); e[j] = 1; return md.Tv(e); });
    const Tabs = [0, 1, 2, 3, 4, 5, 6].map(i => Tm.map(colj => Math.abs(colj[i])));
    const ll = -opt.f, per = 2 * Math.PI / par.lam, Tl = T - 1;
    return {N, H, T, y, mut, pst, gt, muH, nuH, psH, gH, fc, fsd, fmu, fps, fg, test, mape, mase, par, per, ll, ev:opt.ev, corC, Tabs, Tl,
      lo95:fc.map((v, i) => v - 1.96 * fsd[i]), hi95:fc.map((v, i) => v + 1.96 * fsd[i])};
  },
  steps:[
    {t:'Equação de medida', d:'$y_t=Z\\alpha_t+\\varepsilon_t$', cap:'A série observada é a soma de três componentes de estado e de um irregular. O vetor $Z$ escolhe, entre os 7 estados, os que entram na medida: nível, ciclo e sazonal corrente.',
     live:R => `y_T=${tn(R.y[R.Tl], 2)}=\\underbrace{${tn(R.muH[R.Tl], 2)}}_{\\mu}+\\underbrace{${tn(R.psH[R.Tl], 2)}}_{\\psi}+\\underbrace{${tn(R.gH[R.Tl], 2)}}_{\\gamma}+\\underbrace{${tn(R.y[R.Tl] - R.muH[R.Tl] - R.psH[R.Tl] - R.gH[R.Tl], 2)}}_{\\varepsilon}`},
    {t:'Tendência local linear', d:'dois integradores', cap:'A inclinação $ν_t$ é um passeio aleatório; o nível $μ_t$ a acumula. São dois integradores em cascata, cada um com um atraso $z^{-1}$ e um choque próprio. Com $σ_ζ$ pequeno, a tendência é suave (como no filtro HP).',
     live:R => `\\hat\\mu_T=${tn(R.muH[R.Tl], 2)},\\;\\hat\\nu_T=${tn(R.nuH[R.Tl], 3)}\\text{ por trimestre},\\quad \\hat\\sigma_\\xi=${tn(Math.sqrt(R.par.s2xi), 3)},\\;\\hat\\sigma_\\zeta=${tn(Math.sqrt(R.par.s2ze), 4)}`},
    {t:'Ciclo estocástico', d:'rotação amortecida $\\rho R(\\lambda_c)$', cap:'O ciclo é um par de estados que gira o ângulo $λ_c$ a cada trimestre e encolhe pelo fator $ρ$: uma oscilação que se amortece, reabastecida pelos choques $κ_t$. O período é $2π/λ_c$.',
     live:R => `\\hat\\rho=${tn(R.par.rho, 3)},\\;\\tfrac{2\\pi}{\\hat\\lambda_c}=${tn(R.per, 1)}\\text{ tri},\\;\\hat\\sigma_\\kappa=${tn(Math.sqrt(R.par.s2ka), 3)}\\quad\\text{corr}(\\hat\\psi,\\psi)=${tn(R.corC, 2)}`},
    {t:'Sazonalidade', d:'quatro trimestres somam zero', cap:'Na sazonal <i>dummy</i>, o próximo efeito é menos a soma dos três anteriores, mais um choque $ω_t$: o padrão anual pode evoluir devagar, mas sempre soma (quase) zero em um ano.',
     live:R => `\\hat\\gamma_{T-3..T}=(${[3, 2, 1, 0].map(k => tn(R.gH[R.Tl - k], 2)).join(';\\,')})\\;\\Rightarrow\\;\\textstyle\\sum=${tn(R.gH[R.Tl] + R.gH[R.Tl - 1] + R.gH[R.Tl - 2] + R.gH[R.Tl - 3], 2)},\\quad\\hat\\sigma_\\omega=${tn(Math.sqrt(R.par.s2om), 3)}`},
    {t:'Kalman, MLE e previsão', d:'suavizador e projeção', cap:'Os blocos formam uma transição $T$ bloco-diagonal de 7×7. O filtro de Kalman dá a verossimilhança, maximizada por Nelder-Mead; o suavizador volta no tempo e entrega cada componente; a previsão projeta cada bloco por sua dinâmica.',
     live:R => `\\log L=${tn(R.ll, 1)}\\;(${R.ev}\\text{ avaliações}),\\quad \\hat y_{T+1}=${tn(R.fc[0], 1)}\\;[${tn(R.lo95[0], 1)};\\,${tn(R.hi95[0], 1)}],\\;\\text{MAPE}=${tn(R.mape, 2)}\\%`}
  ],
  live:R => `\\text{MAPE}=${tn(R.mape, 2)}\\%,\\;\\text{MASE}_4=${tn(R.mase, 2)}\\quad\\text{ciclo: }\\hat\\rho=${tn(R.par.rho, 2)},\\;${tn(R.per, 1)}\\text{ tri}\\quad\\text{corr}(\\hat\\psi,\\psi)=${tn(R.corC, 2)}`,
  formula:[
    [[0, 'y_t=\\mu_t+\\psi_t+\\gamma_t+\\varepsilon_t'], '\\quad', [1, '\\mu_{t+1}=\\mu_t+\\nu_t+\\xi_t,\\;\\;\\nu_{t+1}=\\nu_t+\\zeta_t']],
    [[2, '\\begin{bmatrix}\\psi_{t+1}\\\\ \\psi^*_{t+1}\\end{bmatrix}=\\rho\\begin{bmatrix}\\cos\\lambda_c&\\sin\\lambda_c\\\\-\\sin\\lambda_c&\\cos\\lambda_c\\end{bmatrix}\\begin{bmatrix}\\psi_t\\\\ \\psi^*_t\\end{bmatrix}+\\kappa_t'], '\\quad', [3, '\\gamma_{t+1}=-\\textstyle\\sum_{j=0}^{2}\\gamma_{t-j}+\\omega_t']],
    [[4, '\\alpha_{t+1}=T\\alpha_t+\\eta_t,\\;\\;\\hat\\alpha_{t|n}=a_t+P_tr_{t-1}']]
  ],
  diagram(K, R){
    const T = R.T, yT = R.y.slice(0, T), f1v = LAB.f1;
    const yb = {x:550, y:106, w:80, h:48}, tail = R.y.slice(T - 32, T), lo = Math.min(...tail, ...R.lo95), hi = Math.max(...tail, ...R.hi95);
    const fb = {x:630, y:106, w:36, h:48, lo, hi};
    const zc = [1, 0, 1, 0, 1, 0, 0], zl = ['μ', 'ν', 'ψ', 'ψ*', 'γ', '$γ_{-1}$', '$γ_{-2}$'];
    const zg = K.grid({x:524, y:30, vals:[zc.map(v => v ? .55 : 0)], cw:18, ch:18, s:0, n:0});
    const Tg = K.grid({x:512, y:208, vals:R.Tabs.map(rw => rw.map(v => v ? .25 + .3 * Math.min(1, v) : 0)), cw:11, ch:11, s:4, n:4});
    const cyc = R.psH, gb = R.gH.slice(T - 16);
    return `
      ${K.plate({x:8, y:4, w:286, h:84, label:'tendência', s:1, c:'tint'})}
      ${K.edge([[14, 46], [46, 46]], {s:1, lbl:'$ζ_t$', lp:[28, 39]})}
      ${K.op({x:58, y:46, t:'+', s:1, n:1})}
      ${K.edge([[70, 46], [86, 46]], {s:1})}
      ${K.delay({x:86, y:33, s:1, n:1})}
      ${K.edge([[124, 46], [178, 46]], {s:1, lbl:'$ν_t$', lp:[156, 39]})}
      ${K.edge([[140, 46], [140, 74], [58, 74], [58, 58]], {s:1, flow:false})}
      ${K.circle(140, 46, 2.6, {s:1, n:1, c:'solid'})}
      ${K.edge([[190, 18], [190, 34]], {s:1, lbl:'$ξ_t$', lp:[198, 27], la:'start'})}
      ${K.op({x:190, y:46, t:'+', s:1, n:1})}
      ${K.edge([[202, 46], [216, 46]], {s:1})}
      ${K.delay({x:216, y:33, s:1, n:1})}
      ${K.edge([[254, 46], [312, 46]], {s:1, lbl:'$μ_t$', lp:[290, 39]})}
      ${K.edge([[268, 46], [268, 74], [190, 74], [190, 58]], {s:1, flow:false})}
      ${K.circle(268, 46, 2.6, {s:1, n:1, c:'solid'})}
      ${K.box({x:312, y:18, w:132, h:56, s:1, n:1})}
      ${K.spark({x:318, y:24, w:120, h:44, data:yT, s:1, n:0, hot:[]})}
      ${K.spark({x:318, y:24, w:120, h:44, data:R.muH, lo:Math.min(...yT), hi:Math.max(...yT), s:1, n:1, w2:2.2})}
      ${K.plate({x:8, y:94, w:286, h:96, label:'ciclo', s:2, c:'tint'})}
      ${K.edge([[14, 130], [46, 130]], {s:2, lbl:'$κ_t$', lp:[28, 123]})}
      ${K.op({x:58, y:130, t:'+', s:2, n:2})}
      ${K.edge([[70, 130], [86, 130]], {s:2})}
      ${K.delay({x:86, y:117, s:2, n:2})}
      ${K.edge([[124, 130], [312, 130]], {s:2, lbl:'$ψ_t$', lp:[160, 123]})}
      ${K.circle(200, 130, 2.6, {s:2, n:2, c:'solid'})}
      ${K.edge([[200, 130], [200, 168], [190, 168]], {s:2})}
      ${K.box({x:72, y:154, w:118, h:28, t:'$ρ R(λ_c)$', s:2, n:2, badge:false})}
      ${K.edge([[72, 168], [58, 168], [58, 142]], {s:2})}
      ${K.txt(250, 164, `${nf(R.per, 1)} tri`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(250, 178, `ρ = ${nf(R.par.rho, 2)}`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.box({x:312, y:102, w:132, h:56, s:2, n:2})}
      ${K.line(318, f1v(146 - (0 - Math.min(...cyc)) / (Math.max(...cyc) - Math.min(...cyc)) * 38), 438, f1v(146 - (0 - Math.min(...cyc)) / (Math.max(...cyc) - Math.min(...cyc)) * 38), {s:2, c:'dsh'})}
      ${K.spark({x:318, y:108, w:120, h:38, data:R.pst.slice(0, T), lo:Math.min(...cyc), hi:Math.max(...cyc), s:2, n:0, hot:[]})}
      ${K.spark({x:318, y:108, w:120, h:38, data:cyc, s:2, n:2, w2:2})}
      ${K.plate({x:8, y:196, w:286, h:98, label:'sazonal (m = 4)', s:3, c:'tint'})}
      ${K.edge([[14, 232], [46, 232]], {s:3, lbl:'$ω_t$', lp:[28, 225]})}
      ${K.op({x:58, y:232, t:'+', s:3, n:3})}
      ${K.edge([[70, 232], [86, 232]], {s:3})}
      ${K.delay({x:86, y:219, s:3, n:3})}
      ${K.edge([[124, 232], [312, 232]], {s:3, lbl:'$γ_t$', lp:[160, 225]})}
      ${K.circle(200, 232, 2.6, {s:3, n:3, c:'solid'})}
      ${K.edge([[200, 232], [200, 272], [190, 272]], {s:3})}
      ${K.box({x:72, y:258, w:118, h:28, t:'$−(γ_t + γ_{t-1} + γ_{t-2})$', s:3, n:3, badge:false})}
      ${K.edge([[72, 272], [58, 272], [58, 244]], {s:3})}
      ${K.box({x:312, y:204, w:132, h:56, s:3, n:3})}
      ${K.bars({x:318, y:210, w:120, h:44, data:gb, signed:true, s:3, n:3, gap:.3})}
      ${K.edge([[444, 46], [476, 46], [476, 118]], {s:1})}
      ${K.edge([[444, 130], [464, 130]], {s:2})}
      ${K.edge([[444, 232], [476, 232], [476, 142]], {s:3})}
      ${K.op({x:476, y:130, t:'Σ', s:0, n:0})}
      ${K.edge([[488, 130], [502, 130]], {s:0})}
      ${K.op({x:514, y:130, t:'+', s:0, n:0, r:10})}
      ${K.edge([[514, 98], [514, 120]], {s:0, lbl:'$ε_t$', lp:[521, 106], la:'start'})}
      ${K.edge([[524, 130], [544, 130]], {s:0})}
      ${K.box({x:544, y:100, w:128, h:60, s:0, n:0})}
      ${K.spark({...yb, data:tail, lo, hi, s:0, n:0})}
      ${bandEl(bandD(R.lo95, R.hi95, fb), 4, 4, .2)}
      ${K.curve(K.sv(R.fc, fb), {s:4, n:4})}
      ${K.line(630, 104, 630, 156, {s:4, c:'dsh'})}
      ${K.txt(586, 22, '$y_t = Z α_t + ε_t$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.txt(516, 43, '$Z$', {c:'tmb', a:'end', s:0, n:0})}
      ${zg}
      ${zl.map((t, i) => K.txt(533 + 18 * i, 62, t, {c:'tm', s:0})).join('')}
      ${K.edge([[608, 160], [608, 186]], {s:4, dash:true, flow:false})}
      ${K.box({x:500, y:186, w:172, h:104, s:4, n:4})}
      ${Tg}
      ${K.txt(550, 202, '$T$ (7 × 7)', {c:'tm', s:4})}
      ${K.txt(630, 212, 'Kalman', {c:'t1', s:4, n:4, hot:[4]})}
      ${K.txt(630, 227, '+ suavizador', {c:'t2', s:4})}
      ${K.txt(630, 249, `MLE · ${R.ev}`, {c:'tm', s:4})}
      ${K.txt(630, 266, 'log $L$', {c:'tm', s:4})}
      ${K.txt(630, 281, nf(R.ll, 1), {c:'tmb', s:4, n:4})}`;
  },
  chart(R){
    const T = R.T, N = R.N;
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'trimestre',
      xticks:[[8, '2000'], [28, '2005'], [48, '2010'], [68, '2015'], [88, '2020'], [108, '2025']],
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.5, ylabel:'índice', layers:[
          {type:'line', data:R.y.slice(0, T), s:0, n:0, c:'obs', w:1.4, label:'observado'},
          {type:'line', data:R.muH, s:1, n:1, w:2.2, hot:[1], label:'tendência $μ_t$'},
          {type:'band', lo:R.lo95, hi:R.hi95, x0:T, s:4, n:4, op:.18, label:'95%'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:1.9},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.2, hot:[4], label:'previsão'},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.25, ylabel:'ciclo $ψ_t$', layers:[
          {type:'hline', y:0, s:2, n:0, c:'ghost'},
          {type:'line', data:R.pst.slice(0, T), s:2, n:0, dash:true, w:1.2, col:'#5f6b77', label:'ciclo verdadeiro'},
          {type:'line', data:R.psH, s:2, n:2, w:1.9, hot:[2], label:'ciclo suavizado'},
          {type:'line', data:R.fps, x0:T, s:4, n:2, w:1.6, dash:true}
        ]},
        {h:.25, ylabel:'sazonal $γ_t$', layers:[
          {type:'line', data:R.gH, s:3, n:3, w:1.3, hot:[3], label:'sazonal'},
          {type:'line', data:R.fg, x0:T, s:4, n:3, w:1.3, dash:true}
        ]}
      ],
      readouts:[
        {label:'período', v:R.per, dec:1, suf:' tri', s:2},
        {label:'$\\hat\\rho$', v:R.par.rho, dec:2, s:2},
        {label:'MAPE', v:R.mape, dec:2, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   DLM · regressão com coeficiente em passeio aleatório (beta variável)
   =================================================================== */
/* Kalman para y_t = α + β_t x_t + ε, estado (α, β), Q = diag(0, q·σ²) — σ² = 1 na forma concentrada */
function dlmFilter(y, x, q, s2, keep){
  const n = y.length; let a = [0, 0], P = [[1e6, 0], [0, 1e6]], ll = 0, ss = 0, slF = 0, m = 0;
  const S = keep ? {ap:[], bp:[], af:[], bf:[], Pb:[], v:[], F:[], Kb:[]} : null;
  for (let t = 0; t < n; t++){
    P = [[P[0][0], P[0][1]], [P[1][0], P[1][1] + q * s2]];
    const z = [1, x[t]], Pz = [P[0][0] + P[0][1] * z[1], P[1][0] + P[1][1] * z[1]], F = Pz[0] + Pz[1] * z[1] + s2, v = y[t] - a[0] - a[1] * z[1];
    if (keep){ S.ap.push(a[0]); S.bp.push(a[1]); S.v.push(v); S.F.push(F); S.Kb.push(Pz[1] / F); }
    if (t >= 2){ ll += -.5 * (Math.log(2 * Math.PI * F) + v * v / F); ss += v * v / F; slF += Math.log(F); m++; }
    a = [a[0] + Pz[0] / F * v, a[1] + Pz[1] / F * v];
    P = [[P[0][0] - Pz[0] * Pz[0] / F, P[0][1] - Pz[0] * Pz[1] / F], [P[1][0] - Pz[1] * Pz[0] / F, P[1][1] - Pz[1] * Pz[1] / F]];
    if (keep){ S.af.push(a[0]); S.bf.push(a[1]); S.Pb.push(P[1][1]); }
  }
  return {ll, ss, slF, m, S};
}

LAB.add({
  id:'dlm', ord:30, tipo:'estados', fam:'ss', apps:['financas','macro','demanda'], topics:['tvp_regression'],
  name:'DLM — regressão com β variável no tempo',
  title:'O coeficiente vira estado: β passeia ao acaso e o filtro de Kalman o reestima a cada semana, com banda',
  oque:'Uma regressão cujo coeficiente é um estado latente que evolui como passeio aleatório; o filtro de Kalman funciona como mínimos quadrados recursivos com esquecimento controlado por $q$.',
  quando:'Relações que mudam devagar: beta de uma ação, elasticidade-preço, sensibilidade da inadimplência aos juros. Substitui a janela móvel por um esquecimento suave e com banda.',
  limite:'Com $q$ grande, $β_t$ absorve ruído e o ajuste em amostra engana; com regressores colineares as trajetórias ficam instáveis. A previsão de $β$ futuro é o último valor filtrado.',
  exec:'real',
  execNote:'Retornos semanais sintéticos de uma ação ($y_t$) contra o mercado ($x_t$), com <b>β verdadeiro em passeio aleatório</b> e uma alta gradual de risco. O filtro estima $(α, β_t)$ com inicialização difusa; $q=σ^2_η/σ^2_ε$ sai da <b>máxima verossimilhança</b> numa grade; a regressão fixa (MQO) é a referência.',
  summary:'A medida é uma regressão; a transição deixa o coeficiente passear. O filtro prevê, mede a surpresa, e corrige $β_t$ na direção de $x_t$: quanto maior $|x_t|$, mais a semana informa sobre β. O resultado acompanha a mudança que a regressão fixa só consegue tirar a média.',
  run(){
    const r = M.rng(57), N = 160, x = [], y = [], bt = []; let b = .75;
    for (let t = 0; t < N; t++){
      const xm = 2.1 * M.randn(r); x.push(xm); bt.push(b);
      y.push(.12 + b * xm + 1.6 * M.randn(r));
      b += .045 * M.randn(r) + (t > 70 && t < 120 ? .012 : 0);
    }
    const grid = [], llq = []; let best = null;
    for (let i = 0; i <= 120; i++){
      const lq = -5 + i * .04, q = Math.pow(10, lq), f = dlmFilter(y, x, q, 1), s2 = f.ss / f.m, llc = -.5 * f.m * Math.log(2 * Math.PI * s2) - .5 * f.slF - .5 * f.m;
      grid.push(lq); llq.push(llc); if (!best || llc > best.llc) best = {lq, q, s2, llc};
    }
    const q = best.q, s2 = best.s2, KF = dlmFilter(y, x, q, s2, true).S;
    /* MQO fixo na amostra toda e MQO recursivo (expansivo) para os erros 1 passo */
    const ols = M.ols(x.map(v => [1, v]), y);
    let sx = 0, sy = 0, sxx = 0, sxy = 0, cs = 0; const cssed = [], eR = [];
    for (let t = 0; t < N; t++){
      if (t >= 10){ const nn = t, bx = (nn * sxy - sx * sy) / (nn * sxx - sx * sx), ax = (sy - bx * sx) / nn, e = y[t] - ax - bx * x[t]; eR.push(e); cs += e * e - KF.v[t] * KF.v[t]; cssed.push(cs); } else cssed.push(null);
      sx += x[t]; sy += y[t]; sxx += x[t] * x[t]; sxy += x[t] * y[t];
    }
    const Cb = M.mean(KF.Pb.slice(-60)), W = q * s2, nef = 1 + Cb / W;
    /* janela móvel retangular com a mesma idade média dos dados (≈ 2·n_ef) */
    const win = Math.max(16, Math.min(80, Math.round(2 * nef))), roll = x.map((_, t) => {
      if (t < win - 1) return null; const xs = x.slice(t - win + 1, t + 1), ys = y.slice(t - win + 1, t + 1), mx = M.mean(xs), my = M.mean(ys);
      return M.sum(xs.map((v, i) => (v - mx) * (ys[i] - my))) / M.sum(xs.map(v => (v - mx) ** 2));
    });
    const rmseK = Math.sqrt(M.mean(KF.bf.slice(20).map((v, i) => (v - bt[i + 20]) ** 2))), rmseO = Math.sqrt(M.mean(bt.slice(20).map(v => (v - ols[1]) ** 2)));
    const Tt = N - 1;
    return {N, x, y, bt, grid, llq, q, lq:best.lq, s2, llmax:best.llc, ols, cssed, nef, win, roll, rmseK, rmseO, Tt, ...KF,
      bl:KF.bf.map((v, i) => v - 1.96 * Math.sqrt(KF.Pb[i])), bh:KF.bf.map((v, i) => v + 1.96 * Math.sqrt(KF.Pb[i]))};
  },
  steps:[
    {t:'Regressão', d:'$y_t=\\alpha+\\beta_t x_t+\\varepsilon_t$', cap:'O retorno da ação responde ao do mercado com sensibilidade $β_t$. A regressão fixa (MQO) estima um único β para os três anos: a média de uma relação que mudou.',
     live:R => `\\hat\\beta_{\\text{MQO}}=${tn(R.ols[1], 3)},\\;\\hat\\alpha=${tn(R.ols[0], 3)}\\quad \\beta_1=${tn(R.bt[0], 2)}\\;\\to\\;\\beta_T=${tn(R.bt[R.Tt], 2)}\\;\\text{(verdadeiros)}`},
    {t:'Transição', d:'$\\beta_{t+1}=\\beta_t+\\eta_t$', cap:'No modelo linear dinâmico o coeficiente é um estado: um passeio aleatório com variância $σ^2_η=q\\,σ^2_ε$. O intercepto é um estado com variância zero (fixo).',
     live:R => `\\beta_{t+1}=\\beta_t+\\eta_t,\\;\\;\\eta_t\\sim N(0,\\,${tn(R.q * R.s2, 4)}),\\quad \\sigma_\\eta=${tn(Math.sqrt(R.q * R.s2), 3)}\\text{ por semana}`},
    {t:'Inovação', d:'surpresa de 1 passo', cap:'A predição usa o β da semana anterior; a inovação é o retorno não explicado. Sua variância $F_t=x_t^⊤P_tx_t+σ^2_ε$ cresce com $|x_t|$. Abaixo, a soma acumulada de erros ao quadrado: MQO recursivo menos DLM.',
     live:R => `v_T=${tn(R.y[R.Tt], 2)}-(${tn(R.ap[R.Tt], 2)}+${tn(R.bp[R.Tt], 2)}\\cdot${tn(R.x[R.Tt], 2)})=${tn(R.v[R.Tt], 2)},\\;F_T=${tn(R.F[R.Tt], 2)}\\quad \\Delta\\text{SSE}=${tn(R.cssed[R.Tt], 0)}`},
    {t:'Ganho e correção', d:'$K_t=P_tx_t/F_t$', cap:'O ganho de β é proporcional a $x_t$: numa semana em que o mercado quase não se mexe, o retorno da ação nada diz sobre β, e o filtro mal corrige. A banda de 95% vem de $P_t$.',
     live:R => `K_{\\beta,T}=${tn(R.Kb[R.Tt], 3)},\\;\\hat\\beta_{T|T}=${tn(R.bp[R.Tt], 3)}+${tn(R.Kb[R.Tt], 3)}\\cdot${tn(R.v[R.Tt], 2)}=${tn(R.bf[R.Tt], 3)}\\;[${tn(R.bl[R.Tt], 2)};\\,${tn(R.bh[R.Tt], 2)}]`},
    {t:'Verossimilhança', d:'$\\hat q$ e memória efetiva', cap:'A razão $q$ é escolhida pela verossimilhança das inovações. Ela equivale a uma memória efetiva: o filtro pondera o passado como uma janela de ≈ $n_{ef}$ semanas, mas sem o corte abrupto da janela móvel.',
     live:R => `\\hat q=${tn(R.q, 4)},\\;\\log L=${tn(R.llmax, 1)},\\quad n_{\\text{ef}}\\approx 1+\\bar C/W=${tn(R.nef, 0)}\\text{ semanas}`}
  ],
  live:R => `\\text{RMSE}(\\hat\\beta_{t|t},\\beta_t)=${tn(R.rmseK, 3)}\\;\\text{vs}\\;\\text{RMSE}(\\hat\\beta_{\\text{MQO}},\\beta_t)=${tn(R.rmseO, 3)}\\quad\\Delta\\text{SSE}_T=${tn(R.cssed[R.Tt], 0)}`,
  formula:[
    [[0, 'y_t=\\alpha+\\beta_t\\,x_t+\\varepsilon_t'], '\\quad', [1, '\\beta_{t+1}=\\beta_t+\\eta_t,\\;\\eta_t\\sim N(0,q\\sigma^2_\\varepsilon)'], '\\quad', [2, 'v_t=y_t-z_t^\\top a_{t|t-1},\\;F_t=z_t^\\top P_tz_t+\\sigma^2_\\varepsilon']],
    [[3, 'K_t=P_tz_t/F_t,\\;\\;a_{t|t}=a_{t|t-1}+K_tv_t'], '\\quad', [4, '\\hat q=\\arg\\max\\,\\log L,\\;\\;n_{\\text{ef}}\\approx 1+C/W']]
  ],
  diagram(K, R){
    const s0 = 12, lb = {x:520, y:132, w:144, h:36}, lmin = Math.min(...R.llq), lmax = Math.max(...R.llq);
    const xq = lb.x + (R.lq + 5) / 4.8 * lb.w, yq = lb.y + lb.h - (R.llmax - lmin) / (lmax - lmin) * lb.h;
    const bb = {x:518, y:206, w:148, h:76, lo:Math.min(...R.bl.slice(s0), ...R.bt) - .05, hi:Math.max(...R.bh.slice(s0), ...R.bt) + .05};
    const bY = v => f1(bb.y + bb.h - (v - bb.lo) / (bb.hi - bb.lo) * bb.h);
    return `
      ${K.plate({x:8, y:8, w:310, h:148, label:'modelo (desconhecido)', s:0, c:'dash'})}
      ${K.txt(56, 38, 'mercado $x_t$', {c:'t2', s:0})}
      ${K.box({x:12, y:44, w:88, h:44, s:0, n:0})}
      ${K.spark({x:16, y:48, w:80, h:36, data:R.x.slice(-60), s:0, n:0})}
      ${K.edge([[100, 66], [170, 66]], {s:0})}
      ${K.op({x:182, y:66, t:'×', s:0, n:0})}
      ${K.edge([[194, 66], [228, 66]], {s:0, lbl:'$β_tx_t$', lp:[211, 59]})}
      ${K.op({x:240, y:66, t:'Σ', s:0, n:0})}
      ${K.edge([[240, 24], [240, 54]], {s:0, lbl:'$α + ε_t$', lp:[248, 34], la:'start'})}
      ${K.edge([[252, 66], [512, 66]], {s:0, lbl:'$y_t$', lp:[296, 59]})}
      ${K.circle(340, 66, 2.6, {s:2, n:0, c:'solid'})}
      ${K.edge([[130, 124], [170, 124]], {s:1, lbl:'$η_t$', lp:[146, 117]})}
      ${K.op({x:182, y:124, t:'+', s:1, n:1})}
      ${K.edge([[194, 124], [212, 124]], {s:1})}
      ${K.delay({x:212, y:111, s:1, n:1})}
      ${K.edge([[250, 124], [270, 124], [270, 100], [182, 100], [182, 78]], {s:1, lbl:'$β_t$', lp:[226, 94]})}
      ${K.edge([[270, 124], [270, 146], [182, 146], [182, 136]], {s:1, flow:false})}
      ${K.circle(270, 124, 2.6, {s:1, n:1, c:'solid'})}
      ${K.txt(592, 30, 'retorno da ação $y_t$', {c:'t2', s:0})}
      ${K.box({x:512, y:36, w:160, h:60, s:0, n:0, badge:false})}
      ${K.spark({x:518, y:42, w:148, h:48, data:R.y.slice(-60), s:0, n:0})}
      ${K.plate({x:8, y:164, w:492, h:130, label:'filtro de Kalman (MQ recursivos)', s:2, c:'tint'})}
      ${K.edge([[56, 88], [56, 228], [96, 228]], {s:2, n:0, hot:[2], lbl:'$x_t$', lp:[48, 150], la:'end'})}
      ${boxT({x:96, y:210, w:80, h:36, t:'$z_t^⊤ a_{t|t-1}$', s:2, n:2, badge:false})}
      ${K.edge([[176, 228], [328, 228]], {s:2, lbl:'$ŷ_{t|t-1}$', lp:[252, 221]})}
      ${K.edge([[340, 66], [340, 216]], {s:2, n:0, hot:[2]})}
      ${K.txt(352, 210, '+', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.txt(322, 246, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.op({x:340, y:228, t:'Σ', s:2, n:2})}
      ${K.edge([[352, 228], [382, 228]], {s:3, n:2, hot:[2, 3], lbl:'$v_t$', lp:[367, 221]})}
      ${K.op({x:394, y:228, t:'×', s:3, n:3})}
      ${boxT({x:352, y:172, w:84, h:30, t:'$K_t = P_tz_t/F_t$', s:3, n:3, badge:false})}
      ${K.edge([[394, 202], [394, 216]], {s:3})}
      ${K.edge([[406, 228], [434, 228]], {s:3})}
      ${K.op({x:446, y:228, t:'Σ', s:3, n:3})}
      ${K.edge([[458, 228], [512, 228]], {s:3, lbl:'$β_{t|t}$', lp:[494, 221]})}
      ${K.circle(474, 228, 2.6, {s:3, n:3, c:'solid'})}
      ${K.edge([[474, 228], [474, 246]], {s:3, flow:false})}
      ${K.delay({x:455, y:246, s:3, n:3})}
      ${K.edge([[474, 272], [474, 282], [136, 282], [136, 246]], {s:3})}
      ${K.circle(446, 282, 2.6, {s:3, n:3, c:'solid'})}
      ${K.edge([[446, 282], [446, 240]], {s:3, lbl:'$a_{t|t-1}$', lp:[440, 266], la:'end'})}
      ${K.txt(276, 274, 'predição: $T = I$, $P_{t|t-1} = P_{t-1|t-1} + Q$', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.box({x:512, y:106, w:160, h:70, s:4, n:4})}
      ${K.txt(520, 122, 'log $L(q)$', {c:'tm', a:'start', s:4})}
      ${K.txt(664, 122, `$q$ = ${nf(R.q, 4)}`, {c:'tmb', a:'end', s:4, n:4})}
      ${K.curve(K.sv(R.llq, lb), {s:4, n:4})}
      ${K.line(f1(xq), lb.y, f1(xq), lb.y + lb.h, {s:4, n:4, c:'dsh'})}
      ${K.circle(f1(xq), f1(yq), 3.2, {s:4, n:4, c:'solid'})}
      ${K.txt(592, 192, '$β_t$ verdadeiro e filtrado', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:512, y:198, w:160, h:92, s:3, n:3})}
      ${K.line(bb.x, bY(R.ols[1]), bb.x + bb.w, bY(R.ols[1]), {s:3, c:'dsh'})}
      ${bandEl(bandD(R.bl.slice(s0), R.bh.slice(s0), bb), 3, 3, .2)}
      ${K.spark({...bb, data:R.bt.slice(s0), s:3, n:0, hot:[]})}
      ${K.spark({...bb, data:R.bf.slice(s0), s:3, n:3, w2:2})}`;
  },
  chart(R){
    const N = R.N, s0 = 12;
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'semana',
      panels:[
        {h:.64, ylabel:'sensibilidade $β_t$', layers:[
          {type:'hline', y:R.ols[1], s:0, n:0, text:`MQO fixo: ${nf(R.ols[1], 2)}`},
          {type:'line', data:R.bt, s:1, n:1, dash:true, w:1.6, c:'obs', label:'$β_t$ verdadeiro'},
          {type:'line', pts:pts(R.roll), s:4, n:4, w:1.3, c:'ghost', label:`janela móvel ${R.win} sem.`},
          {type:'band', lo:R.bl.slice(s0), hi:R.bh.slice(s0), x0:s0, s:3, n:3, op:.2, label:'95%'},
          {type:'line', data:R.bf.slice(s0), x0:s0, s:3, n:3, w:2.2, hot:[3], label:'filtrado $β_{t|t}$'},
          {type:'scan', data:R.bf.slice(s0), x0:s0, s:3, n:3}
        ]},
        {h:.36, ylabel:'Σ($e^2_{MQO}$ − $v^2_t$)', layers:[
          {type:'hline', y:0, s:2, n:0, c:'ghost'},
          {type:'area', pts:pts(R.cssed), base:0, s:2, n:2, op:.15},
          {type:'line', pts:pts(R.cssed), s:2, n:2, w:1.6, hot:[2, 4], label:'vantagem acumulada do DLM'}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\beta_{\\text{MQO}}$', v:R.ols[1], dec:2, s:0},
        {label:'$\\hat\\beta_{T|T}$', v:R.bf[R.Tt], dec:2, s:3},
        {label:'$n_{ef}$', v:R.nef, dec:0, suf:' sem', s:4}
      ]
    };
  }
});

/* ===================================================================
   BSTS / CausalImpact · nível local + regressão em controles,
   média bayesiana sobre os subconjuntos de controles e contrafactual simulado
   =================================================================== */
/* Kalman para y_t = μ_t + β_S'x_{S,t} + ε, estado (μ, β_S): μ em passeio aleatório, β fixo */
function ciFilter(y, X, S, q, s2, nT){
  const m = 1 + S.length; let a = Array(m).fill(0); a[0] = y[0];
  let P = Array.from({length:m}, (_, i) => Array.from({length:m}, (_, j) => i === j ? 1e6 : 0));
  let ll = 0, ss = 0, slF = 0, cnt = 0; const pred = [];
  for (let t = 0; t < nT; t++){
    const z = [1, ...S.map(j => X[j][t])], Pz = P.map(r => M.dot(r, z)), F = M.dot(z, Pz) + s2, yh = M.dot(z, a), v = y[t] - yh;
    pred.push(yh);
    if (t >= 4){ ll += -.5 * (Math.log(2 * Math.PI * F) + v * v / F); ss += v * v / F; slF += Math.log(F); cnt++; }
    a = a.map((u, i) => u + Pz[i] / F * v); P = P.map((r, i) => r.map((p, j) => p - Pz[i] * Pz[j] / F));
    P[0][0] += q * s2;
  }
  return {ll, ss, slF, m:cnt, a, P, pred};
}

LAB.add({
  id:'bsts', ord:40, tipo:'estados', fam:'ss', apps:['causal','demanda','macro'], topics:['bsts','causal_impact'],
  name:'BSTS e CausalImpact — o contrafactual sintético',
  title:'Uma série estrutural treinada antes da intervenção projeta o que teria acontecido sem ela; a diferença é o efeito, com intervalo',
  oque:'Um modelo estrutural bayesiano (nível local + regressão em séries de controle com seleção <i>spike-and-slab</i>) ajustado no pré-período; no pós-período ele gera o contrafactual $\\tilde y_t$, e o efeito é $y_t-\\tilde y_t$.',
  quando:'Campanhas, mudanças de preço ou de política em que não houve experimento, mas existem séries de controle não afetadas (outras regiões, produtos, buscas) e um pré-período longo.',
  limite:'Depende de controles imunes à intervenção e de uma relação estável entre eles e a série tratada; outro choque simultâneo vira "efeito". Não substitui um experimento aleatorizado.',
  exec:'real',
  execNote:'Vendas semanais sintéticas ($y_t$) com três controles; só $x_1$ e $x_2$ entram de fato, e a partir da semana 70 uma campanha soma até +5 unidades. Para cada um dos <b>8 subconjuntos</b> de controles o filtro de Kalman estima $q$ e $σ^2_ε$ por MLE; a verossimilhança marginal é aproximada por BIC e a média de modelos dá as probabilidades de inclusão (o papel do <i>spike-and-slab</i>, aqui por enumeração exata, sem MCMC). O contrafactual vem de <b>600 trajetórias simuladas</b>.',
  summary:'O nível local e a regressão nos controles aprendem a série tratada antes da intervenção; a seleção bayesiana fica com os controles que explicam; as trajetórias simuladas dão o contrafactual com banda, e o efeito pontual e acumulado saem por diferença, com intervalo e probabilidade a posteriori.',
  run(){
    const r = M.rng(77), N = 100, t0 = 70, X = [[], [], []], y = [], eff = [];
    let l1 = 50, l2 = 30, l3 = 40, mu = 22;
    for (let t = 0; t < N; t++){
      l1 += .35 * M.randn(r); l2 += .25 * M.randn(r); l3 += .3 * M.randn(r); mu += .12 * M.randn(r);
      X[0].push(l1 + 2.2 * Math.sin(2 * Math.PI * t / 13) + .4 * M.randn(r));
      X[1].push(l2 + 1.6 * Math.cos(2 * Math.PI * t / 26) + .4 * M.randn(r));
      X[2].push(l3 + 1.8 * Math.sin(2 * Math.PI * t / 9 + 1) + .4 * M.randn(r));
      const e = t >= t0 ? 5 * (1 - Math.exp(-(t - t0 + 1) / 5)) : 0; eff.push(e);
      y.push(mu + 1.1 * X[0][t] + .7 * X[1][t] + .5 * M.randn(r) + e);
    }
    /* os 8 subconjuntos: MLE de q (grade) com σ² concentrada; BIC ≈ log verossimilhança marginal */
    const subs = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]], nEff = t0 - 4, mods = [];
    subs.forEach(S => {
      let best = null;
      for (let i = 0; i <= 40; i++){ const lq = -4 + i * .1, q = Math.pow(10, lq), f = ciFilter(y, X, S, q, 1, t0), s2 = f.ss / f.m, llc = -.5 * f.m * Math.log(2 * Math.PI * s2) - .5 * f.slF - .5 * f.m; if (!best || llc > best.llc) best = {q, s2, llc}; }
      mods.push({S, ...best, bic:best.llc - (S.length + 2) / 2 * Math.log(nEff)});
    });
    const bmax = Math.max(...mods.map(m => m.bic)); mods.forEach(m => m.w = Math.exp(m.bic - bmax)); const ws = M.sum(mods.map(m => m.w)); mods.forEach(m => m.w /= ws);
    const incl = [0, 1, 2].map(j => M.sum(mods.filter(m => m.S.includes(j)).map(m => m.w)));
    /* ajuste final de cada modelo e simulação do contrafactual */
    const rs = M.rng(5), NS = 600, H = N - t0, cf = Array.from({length:H}, () => []), cum = Array.from({length:H}, () => []), phi = Array.from({length:H}, () => []);
    const fit = Array(t0).fill(0), betaM = [0, 0, 0];
    let alloc = mods.map(m => Math.floor(m.w * NS)); let rest = NS - M.sum(alloc);
    mods.map((m, i) => [m.w * NS - alloc[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0){ alloc[i]++; rest--; } });
    mods.forEach((m, mi) => {
      const f = ciFilter(y, X, m.S, m.q, m.s2, t0); m.f = f;
      f.pred.forEach((v, t) => fit[t] += m.w * v);
      m.S.forEach((j, k) => betaM[j] += m.w * f.a[1 + k]);
      const L = chol(f.P), sh = Math.sqrt(m.q * m.s2), se = Math.sqrt(m.s2);
      for (let d = 0; d < alloc[mi]; d++){
        const zz = f.a.map(() => M.randn(rs)), al = f.a.map((u, i) => u + M.dot(L[i], zz));
        let muS = al[0], cs = 0;
        for (let h = 0; h < H; h++){
          if (h > 0) muS += sh * M.randn(rs);
          const t = t0 + h, yt = muS + m.S.reduce((s, j, k) => s + al[1 + k] * X[j][t], 0) + se * M.randn(rs);
          cf[h].push(yt); phi[h].push(y[t] - yt); cs += y[t] - yt; cum[h].push(cs);
        }
      }
    });
    const qs = (A, p) => A.map(a => quant(a, p));
    const cfM = cf.map(M.mean), cfL = qs(cf, .025), cfH = qs(cf, .975), phM = phi.map(M.mean), phL = qs(phi, .025), phH = qs(phi, .975);
    const cuM = cum.map(M.mean), cuL = qs(cum, .025), cuH = qs(cum, .975);
    const pPos = cum[H - 1].filter(v => v > 0).length / cum[H - 1].length;
    const effAvg = M.mean(phM), effRel = 100 * M.sum(phM) / M.sum(cfM), effTrue = M.mean(eff.slice(t0));
    const resid = y.slice(0, t0).map((v, t) => t >= 4 ? v - fit[t] : null);
    const best = mods.reduce((a, b) => a.w > b.w ? a : b);
    return {N, t0, H, X, y, eff, mods, incl, betaM, fit:fit.map((v, t) => t >= 4 ? v : null), resid, cfM, cfL, cfH, phM, phL, phH, cuM, cuL, cuH, pPos, effAvg, effRel, effTrue,
      best, bestLbl:best.S.length ? best.S.map(j => 'x_' + (j + 1)).join(',\\,') : '\\varnothing', Tl:N - 1};
  },
  steps:[
    {t:'Tratada e controles', d:'antes e depois de $t_0$', cap:'A série tratada (vendas) e três séries de controle que a campanha não atinge. Até a semana 70 elas andam juntas; depois, só a tratada recebe a intervenção.',
     live:R => `t_0=${R.t0},\\;\\text{pré}=${R.t0}\\text{ sem.},\\;\\text{pós}=${R.H}\\text{ sem.},\\quad \\bar y_{\\text{pré}}=${tn(M.mean(R.y.slice(0, R.t0)), 1)},\\;\\bar y_{\\text{pós}}=${tn(M.mean(R.y.slice(R.t0)), 1)}`},
    {t:'Modelo estrutural', d:'$\\mu_t+\\beta^\\top x_t$', cap:'Um nível local absorve o que os controles não explicam; a regressão liga a tratada aos controles. O filtro de Kalman ajusta tudo só com o pré-período.',
     live:R => `\\text{melhor modelo: }\\{${R.bestLbl}\\},\\;\\hat q=${tn(R.best.q, 4)},\\;\\hat\\sigma_\\varepsilon=${tn(Math.sqrt(R.best.s2), 3)}`},
    {t:'Spike-and-slab', d:'quais controles entram', cap:'Cada controle tem um indicador de inclusão $γ_j$. Aqui a média bayesiana é exata: os 8 subconjuntos são ajustados e ponderados pela verossimilhança marginal (aproximação BIC). O controle irrelevante fica de fora.',
     live:R => `P(\\gamma_j=1\\mid y):\\;${R.incl.map((p, j) => `x_${j + 1}\\!:${tn(p, 2)}`).join(',\\;')}\\quad \\bar\\beta=(${R.betaM.map(b => tn(b, 2)).join(';\\,')})`},
    {t:'Contrafactual', d:'$\\tilde y_t$ após $t_0$', cap:'Com os controles observados no pós-período, 600 trajetórias simuladas (estado, choques e modelo sorteados pelos pesos) dão o que as vendas teriam sido sem a campanha, com banda de 95%.',
     live:R => `\\tilde y_{t_0+1}=${tn(R.cfM[0], 1)}\\;[${tn(R.cfL[0], 1)};\\,${tn(R.cfH[0], 1)}],\\quad \\tilde y_T=${tn(R.cfM[R.H - 1], 1)}\\;[${tn(R.cfL[R.H - 1], 1)};\\,${tn(R.cfH[R.H - 1], 1)}]\\;\\text{vs}\\;y_T=${tn(R.y[R.Tl], 1)}`},
    {t:'Efeito pontual', d:'$\\phi_t=y_t-\\tilde y_t$', cap:'O efeito de cada semana é a distância entre o observado e o contrafactual. Antes de $t_0$ a mesma diferença é só resíduo e oscila em torno de zero: é o teste placebo embutido.',
     live:R => `\\bar\\phi=${tn(R.effAvg, 2)}\\;\\text{por semana}\\;\\;(\\text{verdadeiro: }${tn(R.effTrue, 2)}),\\quad \\phi_T=${tn(R.phM[R.H - 1], 2)}\\;[${tn(R.phL[R.H - 1], 2)};\\,${tn(R.phH[R.H - 1], 2)}]`},
    {t:'Efeito acumulado', d:'$\\Phi_t$ e probabilidade', cap:'Somando semana a semana, o efeito acumulado ganha um intervalo que considera a correlação entre os erros. A fração de trajetórias com $Φ_T>0$ é a probabilidade a posteriori de efeito positivo.',
     live:R => `\\Phi_T=${tn(R.cuM[R.H - 1], 1)}\\;[${tn(R.cuL[R.H - 1], 1)};\\,${tn(R.cuH[R.H - 1], 1)}],\\;\\text{relativo}=${tn(R.effRel, 1)}\\%,\\;P(\\Phi_T>0\\mid y)=${tn(R.pPos, 3)}`}
  ],
  live:R => `\\bar\\phi=${tn(R.effAvg, 2)}\\;(${tn(R.effRel, 1)}\\%),\\quad \\Phi_T=${tn(R.cuM[R.H - 1], 1)}\\;[${tn(R.cuL[R.H - 1], 1)};\\,${tn(R.cuH[R.H - 1], 1)}],\\quad P(\\Phi_T>0)=${tn(R.pPos, 3)}`,
  formula:[
    [[0, 'y_t,\\;\\mathbf x_t,\\;t_0'], '\\quad', [1, 'y_t=\\mu_t+\\boldsymbol\\beta^\\top\\mathbf x_t+\\varepsilon_t,\\;\\;\\mu_{t+1}=\\mu_t+\\eta_t'], '\\quad', [2, '\\gamma_j\\sim\\text{Bern}(\\pi),\\;\\;p(S\\mid y)\\propto e^{\\ell_S-\\frac{|S|}{2}\\log n}']],
    [[3, '\\tilde y_t\\sim p(\\tilde y_t\\mid y_{1:t_0},\\mathbf x_{1:t})'], '\\quad', [4, '\\phi_t=y_t-\\tilde y_t'], '\\quad', [5, '\\Phi_t=\\textstyle\\sum_{\\tau=t_0+1}^{t}\\phi_\\tau']]
  ],
  diagram(K, R){
    const N = R.N, t0 = R.t0, cs = [86, 138, 190], ys = [66, 118, 170];
    const ylo = Math.min(...R.y, ...R.cfL), yhi = Math.max(...R.y, ...R.cfH), cb = {x:432, y:106, w:234, h:64, lo:ylo, hi:yhi};
    const cfb = {x:cb.x + t0 / (N - 1) * cb.w, y:cb.y, w:(N - 1 - t0) / (N - 1) * cb.w, h:cb.h, lo:ylo, hi:yhi};
    const ub = {x:506, y:214, w:160, h:68, lo:Math.min(0, ...R.cuL), hi:Math.max(...R.cuH)};
    const zY = f1(ub.y + ub.h - (0 - ub.lo) / (ub.hi - ub.lo) * ub.h);
    const yb = {x:14, y:232, w:130, h:52};
    let ctr = '';
    [0, 1, 2].forEach(j => {
      const c = cs[j], on = R.incl[j] > .5;
      ctr += `${K.box({x:8, y:ys[j], w:76, h:40, s:0, n:0, badge:j === 0 ? undefined : false})}
        ${K.txt(14, ys[j] + 12, `$x_${j + 1}$`, {c:'tm', a:'start', s:0})}
        ${K.spark({x:28, y:ys[j] + 5, w:52, h:30, data:R.X[j], s:0, n:0})}
        ${K.edge([[84, c], [100, c]], {s:1, noarrow:true, flow:false})}
        ${K.circle(100, c, 2.4, {s:2, n:2})}${K.circle(126, c, 2.4, {s:2, n:2})}
        ${K.line(100, c, 124, on ? c : c - 10, {s:2, n:2, hot:[2]})}
        ${K.txt(113, c + 16, `p = ${nf(R.incl[j], 2)}`, {c:'tm', s:2, n:2, hot:[2]})}
        ${K.edge([[126, c], [146, c]], {s:1, flow:on})}
        ${K.op({x:158, y:c, t:'×', s:1, n:1})}
        ${K.txt(162, c - 17, `$β_${j + 1}$ = ${nf(Math.abs(R.betaM[j]) < .005 ? 0 : R.betaM[j], 2)}`, {c:'tm', s:2, n:2, hot:[2]})}`;
    });
    const bars = R.incl.map((p, j) => `${K.txt(446, 40 + 16 * j, `$x_${j + 1}$`, {c:'tm', a:'end', s:2})}${K.rect(454, 33 + 16 * j, Math.max(1, 150 * p), 9, {s:2, n:2, c:'solid', rx:2})}${K.txt(612, 41 + 16 * j, nf(p, 2), {c:'tmb', a:'start', s:2, n:2})}`).join('');
    return `
      ${K.edge([[14, 34], [46, 34]], {s:1, lbl:'$η_t$', lp:[28, 27]})}
      ${K.op({x:58, y:34, t:'+', s:1, n:1})}
      ${K.edge([[70, 34], [86, 34]], {s:1})}
      ${K.delay({x:86, y:21, s:1, n:1})}
      ${K.edge([[124, 34], [300, 34], [300, 126]], {s:1, lbl:'nível local $μ_t$', lp:[212, 27]})}
      ${K.circle(140, 34, 2.6, {s:1, n:1, c:'solid'})}
      ${K.edge([[140, 34], [140, 54], [58, 54], [58, 46]], {s:1, flow:false})}
      ${ctr}
      ${K.edge([[170, 86], [210, 86], [210, 126]], {s:1, flow:R.incl[0] > .5})}
      ${K.edge([[170, 138], [198, 138]], {s:1, flow:R.incl[1] > .5})}
      ${K.edge([[170, 190], [210, 190], [210, 150]], {s:1, flow:R.incl[2] > .5})}
      ${K.op({x:210, y:138, t:'Σ', s:1, n:1})}
      ${K.edge([[222, 138], [288, 138]], {s:1, lbl:'$β^⊤x_t$', lp:[255, 131]})}
      ${K.op({x:300, y:138, t:'Σ', s:1, n:1})}
      ${K.edge([[300, 172], [300, 150]], {s:1, lbl:'$ε_t$', lp:[308, 168], la:'start'})}
      ${K.edge([[312, 138], [424, 138]], {s:3, lbl:'$ỹ_t$', lp:[338, 131]})}
      ${K.box({x:424, y:8, w:248, h:76, s:2, n:2})}
      ${K.txt(548, 22, 'inclusão posterior $P(γ_j = 1 | y)$', {c:'t2', s:2, n:2, hot:[2]})}
      ${bars}
      ${K.txt(548, 94, 'contrafactual $ỹ_t$ e observado', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:424, y:100, w:248, h:76, s:3, n:3})}
      ${bandEl(bandD(R.cfL, R.cfH, cfb), 3, 3, .22)}
      ${K.spark({...cb, data:R.y, s:3, n:0, hot:[]})}
      ${K.curve(K.sv(R.cfM, cfb), {s:3, n:3, dash:true})}
      ${K.line(f1(cfb.x), 104, f1(cfb.x), 172, {s:3, c:'dsh'})}
      ${K.txt(79, 224, 'tratada $y_t$', {c:'t2', s:0})}
      ${K.box({x:8, y:228, w:142, h:60, s:0, n:0, badge:false})}
      ${K.spark({...yb, data:R.y, s:0, n:0})}
      ${K.line(f1(yb.x + t0 / (N - 1) * yb.w), 230, f1(yb.x + t0 / (N - 1) * yb.w), 286, {s:0, c:'dsh'})}
      ${K.circle(360, 138, 2.6, {s:4, n:3, c:'solid'})}
      ${K.edge([[360, 138], [360, 244]], {s:4, n:3, hot:[4]})}
      ${K.edge([[150, 256], [348, 256]], {s:4, n:0, hot:[4], lbl:'$y_t$', lp:[250, 249]})}
      ${K.op({x:360, y:256, t:'Σ', s:4, n:4})}
      ${K.txt(346, 248, '+', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.txt(372, 240, '−', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.edge([[372, 256], [408, 256]], {s:4, lbl:'$φ_t$', lp:[390, 249]})}
      ${K.op({x:420, y:256, t:'Σ', s:5, n:5})}
      ${K.delay({x:401, y:200, s:5, n:5})}
      ${K.edge([[420, 226], [420, 244]], {s:5})}
      ${K.edge([[452, 256], [452, 213], [439, 213]], {s:5, flow:false})}
      ${K.circle(452, 256, 2.6, {s:5, n:5, c:'solid'})}
      ${K.edge([[432, 256], [500, 256]], {s:5, lbl:'$Φ_t$', lp:[476, 249]})}
      ${K.txt(586, 200, 'efeito acumulado $Φ_t$ (95%)', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:500, y:206, w:172, h:84, s:5, n:5})}
      ${K.line(ub.x, zY, ub.x + ub.w, zY, {s:5, c:'dsh'})}
      ${bandEl(bandD(R.cuL, R.cuH, ub), 5, 5, .2)}
      ${K.spark({...ub, data:R.cuM, s:5, n:5, w2:2})}`;
  },
  chart(R){
    const N = R.N, t0 = R.t0;
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'semana',
      origin:{x:t0 - .5, label:'intervenção', s:0},
      panels:[
        {h:.46, ylabel:'vendas', layers:[
          {type:'region', from:0, to:t0 - .5, s:1, n:1, text:'pré-período: treino'},
          {type:'line', data:R.y, s:0, n:0, c:'obs', w:1.5, label:'observado'},
          {type:'line', data:R.fit, s:2, n:2, w:1.3, hot:[2], label:'ajuste (média de modelos)'},
          {type:'band', lo:R.cfL, hi:R.cfH, x0:t0, s:3, n:3, op:.2, label:'95%'},
          {type:'line', data:R.cfM, x0:t0, s:3, n:3, w:2, dash:true, label:'contrafactual $ỹ_t$'}
        ]},
        {h:.27, ylabel:'pontual $φ_t$', layers:[
          {type:'hline', y:0, s:4, n:0, c:'ghost'},
          {type:'line', data:R.resid, s:4, n:4, w:1.1, c:'ghost'},
          {type:'band', lo:R.phL, hi:R.phH, x0:t0, s:4, n:4, op:.2},
          {type:'line', data:R.eff.slice(t0), x0:t0, s:4, n:0, dash:true, w:1.2, col:'#5f6b77', label:'efeito verdadeiro'},
          {type:'line', data:R.phM, x0:t0, s:4, n:4, w:1.9, hot:[4]}
        ]},
        {h:.27, ylabel:'acumulado $Φ_t$', layers:[
          {type:'hline', y:0, s:5, n:0, c:'ghost'},
          {type:'band', lo:R.cuL, hi:R.cuH, x0:t0, s:5, n:5, op:.2},
          {type:'line', data:R.cuM, x0:t0, s:5, n:5, w:1.9, hot:[5]},
          {type:'scan', data:R.cuM, x0:t0, s:5, n:5}
        ]}
      ],
      readouts:[
        {label:'efeito médio', v:R.effAvg, dec:2, s:4},
        {label:'relativo', v:R.effRel, dec:1, suf:'%', s:5},
        {label:'$P(\\Phi_T>0)$', v:R.pPos, dec:3, s:5}
      ]
    };
  }
});

/* ===================================================================
   Filtro de partículas (bootstrap / SIR) · modelo de Kitagawa
   =================================================================== */
const kitF = (x, t) => .5 * x + 25 * x / (1 + x * x) + 8 * Math.cos(1.2 * t);

LAB.add({
  id:'particle', ord:50, tipo:'estados', fam:'ss', apps:['operacoes','financas'], topics:['nonlinear_filters'],
  name:'Filtro de partículas — propagar, ponderar, reamostrar',
  title:'Uma nuvem de 400 hipóteses segue o estado num modelo não linear em que a medida não revela o sinal; o EKF, linearizado, se perde',
  oque:'Representa a distribuição do estado por $N$ amostras (partículas): cada uma é propagada pela transição, recebe peso pela verossimilhança da observação, e as de peso desprezível são substituídas por cópias das boas.',
  quando:'Dinâmica ou medida não linear, ruído não gaussiano, posterior assimétrica ou bimodal: rastreamento, volatilidade estocástica, contagens, epidemias.',
  limite:'O custo cresce depressa com a dimensão do estado; com poucas partículas os pesos degeneram. Estimar parâmetros exige particle MCMC ou SMC².',
  exec:'real',
  execNote:'Modelo de Kitagawa (benchmark clássico) simulado por 60 passos. O filtro bootstrap roda aqui com <b>400 partículas</b> e reamostragem sistemática adaptativa (ESS < N/2). O EKF usa as mesmas equações, linearizadas por derivadas. A nuvem no gráfico é uma amostra de 24 partículas por passo, por quantis da posterior ponderada.',
  summary:'A cada passo a nuvem é empurrada pela transição não linear, pesada pela observação e renovada quando os pesos degeneram. Como $y_t=x_t^2/20$ não informa o sinal de $x_t$, a posterior às vezes tem dois picos, algo que nenhuma gaussiana (EKF, UKF) consegue carregar.',
  run(){
    const r = M.rng(91), Tn = 60, Np = 400, sv = Math.sqrt(10);
    let x = .1; const xs = [], ys = [];
    for (let t = 1; t <= Tn; t++){ x = kitF(x, t) + sv * M.randn(r); xs.push(x); ys.push(x * x / 20 + M.randn(r)); }
    const rp = M.rng(5); let P = Array.from({length:Np}, () => Math.sqrt(5) * M.randn(rp)), W = Array(Np).fill(1 / Np);
    const ess = [], res = [], mean = [], q05 = [], q95 = [], cloud = [], prior = [], snap = [];
    const wq = (xv, wv, ps) => { const o = xv.map((v, i) => [v, wv[i]]).sort((a, b) => a[0] - b[0]); let c = 0, k = 0; const out = []; ps.forEach(p => { while (k < o.length - 1 && c + o[k][1] < p){ c += o[k][1]; k++; } out.push(o[k][0]); }); return out; };
    const grid24 = Array.from({length:24}, (_, k) => (k + .5) / 24);
    for (let t = 0; t < Tn; t++){
      const prev = P.slice(), prop = P.map(p => kitF(p, t + 1) + sv * M.randn(rp));
      const lw = prop.map((p, i) => Math.log(W[i]) - .5 * (ys[t] - p * p / 20) ** 2), mx = Math.max(...lw);
      let w = lw.map(v => Math.exp(v - mx)); const sw = M.sum(w); w = w.map(v => v / sw);
      const e = 1 / M.sum(w.map(v => v * v)); ess.push(e);
      mean.push(M.sum(prop.map((p, i) => p * w[i]))); const qq = wq(prop, w, [.05, .95]); q05.push(qq[0]); q95.push(qq[1]);
      cloud.push(wq(prop, w, grid24)); prior.push(wq(prop, Array(Np).fill(1 / Np), grid24));
      let copies = null;
      if (e < Np / 2){
        const u0 = rp() / Np, cw = []; let c = 0; w.forEach(v => { c += v; cw.push(c); });
        const idx = []; let k = 0; for (let i = 0; i < Np; i++){ const u = u0 + i / Np; while (k < Np - 1 && cw[k] < u) k++; idx.push(k); }
        copies = Array(Np).fill(0); idx.forEach(k2 => copies[k2]++);
        P = idx.map(k2 => prop[k2]); W = Array(Np).fill(1 / Np); res.push(1);
      } else { P = prop; W = w; res.push(0); }
      snap.push({prev, prop, w, copies});
    }
    /* EKF */
    let a = 0, Pk = 5; const ekf = [];
    for (let t = 0; t < Tn; t++){
      const Fd = .5 + 25 * (1 - a * a) / (1 + a * a) ** 2; a = kitF(a, t + 1); Pk = Fd * Fd * Pk + 10;
      const Hd = a / 10, S = Hd * Hd * Pk + 1, Kk = Pk * Hd / S; a += Kk * (ys[t] - a * a / 20); Pk *= 1 - Kk * Hd; ekf.push(a);
    }
    /* instante ilustrado: posterior com massa nos dois sinais, com reamostragem e |x| afastado de 0 */
    let ts = 20, bs = -1;
    for (let t = 8; t < 54; t++){ if (!res[t] || Math.abs(xs[t]) < 5) continue; const sn = snap[t], mp = M.sum(sn.w.filter((_, i) => sn.prop[i] > 0)), sc = Math.min(mp, 1 - mp); if (sc > bs){ bs = sc; ts = t; } }
    const sn = snap[ts], nd = 64, di = Array.from({length:nd}, (_, k) => Math.floor((k + .5) * Np / nd));
    const D = di.map(i => ({x0:sn.prev[i], x1:sn.prop[i], w:sn.w[i], c:sn.copies ? sn.copies[i] : 1}));
    const wmax = Math.max(...D.map(d => d.w));
    const hist = Array(28).fill(0); sn.prop.forEach((p, i) => { const b = Math.max(0, Math.min(27, Math.floor((p + 28) / 2))); hist[b] += sn.w[i]; });
    const rmsePF = Math.sqrt(M.mean(mean.map((m, i) => (m - xs[i]) ** 2))), rmseEKF = Math.sqrt(M.mean(ekf.map((m, i) => (m - xs[i]) ** 2)));
    const inBand = xs.filter((v, i) => v >= q05[i] && v <= q95[i]).length / Tn * 100;
    const mpos = M.sum(sn.w.filter((_, i) => sn.prop[i] > 0));
    return {Tn, Np, xs, ys, ess, essN:ess.map(e => e / Np), res, nRes:M.sum(res), mean, q05, q95, cloud, prior, ekf, ts, D, wmax, hist, mpos, rmsePF, rmseEKF, inBand,
      essM:M.mean(ess), yts:ys[ts], root:Math.sqrt(Math.max(0, 20 * ys[ts]))};
  },
  steps:[
    {t:'Modelo não linear', d:'transição e medida', cap:'A transição dobra o estado de forma fortemente não linear perto de zero; a medida $y_t=x_t^2/20$ perde o sinal: $x=+12$ e $x=-12$ produzem a mesma leitura. É o caso em que o Kalman falha.',
     live:R => `x_{t^*}=${tn(R.xs[R.ts], 2)}\\;\\Rightarrow\\;y_{t^*}=${tn(R.yts, 2)}\\;\\Rightarrow\\;x=\\pm\\sqrt{20\\,y}=\\pm${tn(R.root, 2)}\\quad(t^*=${R.ts + 1})`},
    {t:'Propagar', d:'amostra da transição', cap:'Cada partícula é empurrada pela transição e recebe um choque sorteado: a nuvem anterior se espalha. Os fios ligam cada partícula de $t-1$ à sua descendente em $t$.',
     live:R => `x_t^{(i)}=f(x_{t-1}^{(i)})+v_t^{(i)},\\;\\;v\\sim N(0,10),\\quad i=1,\\dots,${R.Np}`},
    {t:'Ponderar', d:'$w\\propto p(y_t\\mid x)$', cap:'A leitura $y_t$ dá peso a cada partícula pela verossimilhança, que aqui tem dois picos simétricos. O tamanho amostral efetivo (ESS) mede quantas partículas ainda contam.',
     live:R => `\\text{ESS}_{t^*}=1/\\textstyle\\sum_i(w^{(i)})^2=${tn(R.ess[R.ts], 0)}\\;\\text{de}\\;${R.Np},\\quad P(x_{t^*}>0\\mid y_{1:t^*})=${tn(R.mpos, 2)}`},
    {t:'Reamostrar', d:'quando ESS < N/2', cap:'Quando o ESS cai abaixo da metade, a reamostragem sistemática copia as partículas pesadas e descarta as leves. As pilhas mostram quantas cópias cada uma recebeu; a nuvem volta a ter pesos iguais.',
     live:R => `\\text{reamostragens}=${R.nRes}\\;\\text{de}\\;${R.Tn}\\;\\text{passos},\\quad \\overline{\\text{ESS}}=${tn(R.essM, 0)}`},
    {t:'Estimar', d:'média, faixa e EKF', cap:'A média ponderada e os quantis 5–95% resumem a nuvem. O EKF, que lineariza $h(x)=x^2/20$ em torno da estimativa corrente, escolhe um sinal e às vezes erra feio.',
     live:R => `\\hat x_t=\\textstyle\\sum_i w^{(i)}x^{(i)}_t:\\;\\text{RMSE}_{\\text{PF}}=${tn(R.rmsePF, 2)}\\;\\text{vs}\\;\\text{RMSE}_{\\text{EKF}}=${tn(R.rmseEKF, 2)},\\quad\\text{cobertura 90\\%}=${tn(R.inBand, 0)}\\%`}
  ],
  live:R => `\\text{RMSE}_{\\text{PF}}=${tn(R.rmsePF, 2)}\\;\\text{vs}\\;\\text{RMSE}_{\\text{EKF}}=${tn(R.rmseEKF, 2)},\\quad\\overline{\\text{ESS}}=${tn(R.essM, 0)}/${R.Np},\\;${R.nRes}\\text{ reamostragens}`,
  formula:[
    [[0, 'x_t=\\tfrac{x_{t-1}}{2}+\\tfrac{25\\,x_{t-1}}{1+x_{t-1}^2}+8\\cos(1{,}2t)+v_t,\\;\\;y_t=\\tfrac{x_t^2}{20}+w_t']],
    [[1, 'x_t^{(i)}\\sim p(x_t\\mid x_{t-1}^{(i)})'], '\\quad', [2, 'w_t^{(i)}\\propto w_{t-1}^{(i)}\\,p(y_t\\mid x_t^{(i)}),\\;\\;\\text{ESS}=1\\big/\\textstyle\\sum_i(w_t^{(i)})^2']],
    [[3, '\\text{ESS}<\\tfrac N2\\;\\Rightarrow\\;x_t^{(i)}\\leftarrow x_t^{(A_i)},\\;A\\sim\\text{sistemática}(w)'], '\\quad', [4, '\\hat x_t=\\textstyle\\sum_i w_t^{(i)}x_t^{(i)}']]
  ],
  diagram(K, R){
    const X = v => 380 + Math.max(-28, Math.min(28, v)) * 5, S0 = 34, S1 = 102, S2 = 186, S3 = 262, D = R.D;
    const strip = (yy, s, lab) => `${K.line(240, yy, 520, yy, {s, c:'dsh'})}${K.line(380, yy - 3, 380, yy + 3, {s})}${K.txt(242, yy - 9, lab, {c:'tm', a:'start', s})}`;
    const lk = (s, n, inner, st = '') => `<g class="lk" data-s="${s}" data-h="${n}" style="--bc:${col(n)}${st}">${inner}</g>`;
    const anc = D.map(d => `<line x1="${f1(X(d.x0))}" y1="${S0 + 3}" x2="${f1(X(d.x1))}" y2="${S1 - 3}"/>`).join('');
    const surv = D.filter(d => d.c > 0).map(d => `<line x1="${f1(X(d.x1))}" y1="${S2 + 5}" x2="${f1(X(d.x1))}" y2="${S3 - 3}"/>`).join('');
    const d0 = D.map(d => dotEl(X(d.x0), S0, 2.1, 0, 0, .75)).join(''), d1 = D.map(d => dotEl(X(d.x1), S1, 2.1, 1, 1, .75)).join('');
    const d2 = D.map(d => dotEl(X(d.x1), S2, f1(1 + 5.2 * Math.sqrt(d.w / R.wmax)), 2, 2, d.c > 0 ? .7 : .25)).join('');
    const d3 = D.map(d => Array.from({length:Math.min(6, d.c)}, (_, j) => dotEl(X(d.x1), S3 - 4.4 * j, 1.9, 3, 3, .8)).join('')).join('');
    /* verossimilhança p(y|x) sobre a faixa S2 */
    const lik = Array.from({length:113}, (_, i) => { const xv = -28 + i * .5; return Math.exp(-.5 * (R.yts - xv * xv / 20) ** 2); });
    const likD = lik.map((v, i) => (i ? 'L' : 'M') + f1(X(-28 + i * .5)) + ' ' + f1(S2 - 4 - 36 * v)).join('');
    /* transição f(x) e medida h(x) */
    const fx = Array.from({length:101}, (_, i) => { const xv = -25 + i * .5; return .5 * xv + 25 * xv / (1 + xv * xv); });
    const hx = Array.from({length:101}, (_, i) => { const xv = -25 + i * .5; return xv * xv / 20; });
    const hb = {x:18, y:126, w:108, h:56, lo:0, hi:31.25}, yh = f1(hb.y + hb.h - R.yts / 31.25 * hb.h);
    const rx1 = f1(hb.x + (R.root + 25) / 50 * hb.w), rx2 = f1(hb.x + (-R.root + 25) / 50 * hb.w);
    const eb = {x:18, y:224, w:108, h:52}, hst = {x:544, y:30, w:122, h:66}, Xh = v => hst.x + (v + 28) / 56 * hst.w;
    const tb = {x:544, y:214, w:122, h:66, lo:-28, hi:28};
    return `
      ${K.box({x:8, y:8, w:128, h:92, s:0, n:0})}
      ${K.txt(72, 24, 'transição $f(x)$', {c:'t1', s:0})}
      ${K.line(18, 62, 126, 62, {s:0, c:'dsh'})}${K.line(72, 32, 72, 92, {s:0, c:'dsh'})}
      ${K.curve(K.sv(fx, {x:18, y:34, w:108, h:56, lo:-19, hi:19}), {s:0, n:0})}
      ${K.box({x:8, y:108, w:128, h:84, s:2, n:2})}
      ${K.txt(72, 122, 'medida $x^2/20$', {c:'t1', s:2})}
      ${K.curve(K.sv(hx, hb), {s:2, n:2})}
      ${K.line(18, yh, 126, yh, {s:2, n:2, c:'dsh', hot:[2]})}
      ${K.circle(rx1, yh, 3, {s:2, n:2, c:'solid'})}${K.circle(rx2, yh, 3, {s:2, n:2, c:'solid'})}
      ${K.txt(72, Math.min(+yh - 5, 176), `$y_t$ = ${nf(R.yts, 1)}`, {c:'tmb', s:2, n:2})}
      ${K.edge([[136, 148], [150, 148]], {s:2})}
      ${K.box({x:8, y:204, w:128, h:84, s:2, n:2, badge:false})}
      ${K.txt(72, 218, 'ESS / N por passo', {c:'tm', s:2})}
      ${K.line(eb.x, f1(eb.y + eb.h / 2), eb.x + eb.w, f1(eb.y + eb.h / 2), {s:3, n:3, c:'dsh', hot:[3]})}
      ${K.bars({...eb, data:R.essN, lo:0, hi:1, s:2, n:2, gap:.25})}
      ${K.txt(122, f1(eb.y + eb.h / 2 - 3), 'N/2', {c:'tmb', a:'end', s:3, n:3})}
      ${strip(S0, 0, '$x_{t-1}^{(i)}$')}${strip(S1, 1, 'propagadas')}${strip(S2, 2, 'pesos $w^{(i)}$')}${strip(S3, 3, 'reamostradas')}
      ${K.txt(380, S3 + 14, '0', {c:'tm', s:3})}${K.txt(246, S3 + 14, '−25', {c:'tm', s:3})}${K.txt(514, S3 + 14, '25', {c:'tm', s:3})}
      ${lk(1, 1, anc)}${d0}${d1}
      <path class="cv thin" pathLength="1" d="${likD}" data-s="2" data-h="2" style="--bc:${col(2)}"/>
      ${d2}${lk(3, 3, surv, ';stroke-dasharray:2 2')}${d3}
      ${K.circle(188, S0, 2.6, {s:0, n:0, c:'solid'})}${K.line(188, S0, 236, S0, {s:0, c:'dsh'})}
      ${K.edge([[188, S0], [188, 54]], {s:1})}
      ${boxT({x:150, y:54, w:76, h:30, t:'propagar', s:1, n:1})}
      ${K.edge([[188, 84], [188, S1], [188, 132]], {s:1, n:1, hot:[1, 2]})}
      ${K.circle(188, S1, 2.6, {s:1, n:1, c:'solid'})}${K.line(188, S1, 236, S1, {s:1, c:'dsh'})}
      ${boxT({x:150, y:132, w:76, h:32, t:'ponderar', s:2, n:2})}
      ${K.edge([[188, 164], [188, 210]], {s:2, n:2, hot:[2, 3]})}
      ${K.circle(188, S2, 2.6, {s:2, n:2, c:'solid'})}${K.line(188, S2, 236, S2, {s:2, c:'dsh'})}
      ${boxT({x:150, y:210, w:76, h:32, t:'reamostrar', s:3, n:3})}
      ${K.edge([[188, 242], [188, S3]], {s:3, noarrow:true})}
      ${K.circle(188, S3, 2.6, {s:3, n:3, c:'solid'})}${K.line(188, S3, 236, S3, {s:3, c:'dsh'})}
      ${K.box({x:536, y:8, w:136, h:112, s:3, n:3})}
      ${K.txt(604, 22, `posterior em $t^*$ = ${R.ts + 1}`, {c:'t2', s:3})}
      ${K.bars({...hst, data:R.hist, lo:0, hi:Math.max(...R.hist), s:3, n:3, gap:.15})}
      ${K.line(hst.x, hst.y + hst.h, hst.x + hst.w, hst.y + hst.h, {s:3})}
      ${K.line(f1(Xh(R.xs[R.ts])), hst.y - 2, f1(Xh(R.xs[R.ts])), hst.y + hst.h, {s:3, n:0, c:'dsh'})}
      ${K.txt(f1(Xh(R.xs[R.ts])), 110, 'verdadeiro', {c:'tm', s:3})}
      ${K.txt(604, 146, `ESS em $t^*$: ${nf(R.ess[R.ts], 0)} de ${R.Np}`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(604, 164, `$P(x > 0)$ = ${nf(R.mpos, 2)}`, {c:'tmb', s:2, n:2})}
      ${K.txt(604, 182, `${R.nRes} reamostragens em ${R.Tn}`, {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[520, S3], [536, S3]], {s:4})}
      ${K.txt(604, 206, 'estimativa × verdade', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:536, y:212, w:136, h:76, s:4, n:4})}
      ${K.spark({...tb, data:R.ekf.map(v => Math.max(-28, Math.min(28, v))), s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.xs, tb), {s:4, n:0, dash:true, c:'thin'})}
      ${K.spark({...tb, data:R.mean, s:4, n:4, w2:1.8})}`;
  },
  chart(R){
    const Tn = R.Tn, cl = [], pr = [];
    R.cloud.forEach((c, t) => c.forEach(v => cl.push([t + 1, v])));
    R.prior.forEach((c, t) => c.forEach(v => pr.push([t + 1, v])));
    return {
      W:520, H:300, x:[1, Tn], xlabel:'passo $t$',
      panels:[
        {h:.66, y:[-30, 30], ylabel:'estado $x_t$', layers:[
          {type:'dots', pts:pr, s:1, n:1, r:1.3, c:'solid only', col:'rgba(200,87,42,.35)', label:'propagadas'},
          {type:'band', lo:R.q05, hi:R.q95, x0:1, s:4, n:4, op:.14, label:'5–95%'},
          {type:'dots', pts:cl, s:3, n:3, r:1.3, c:'solid', col:'rgba(183,134,43,.45)', label:'nuvem posterior'},
          {type:'line', data:R.xs, x0:1, s:0, n:0, c:'obs', dash:true, w:1.5, label:'estado verdadeiro'},
          {type:'line', data:R.ekf, x0:1, s:4, n:0, w:1.2, col:'#5f6b77', c:'ghost', label:'EKF'},
          {type:'line', data:R.mean, x0:1, s:4, n:4, w:2.1, hot:[4], label:'média PF'},
          {type:'vline', x:R.ts + 1, s:2, n:2, text:'$t^*$'}
        ]},
        {h:.34, y:[0, 1.05], ylabel:'ESS / N', layers:[
          {type:'bars', data:R.essN, x0:1, s:2, n:2, wf:.7},
          {type:'hline', y:.5, s:3, n:3, text:'reamostra abaixo de N/2'}
        ]}
      ],
      readouts:[
        {label:'$\\overline{\\text{ESS}}$', v:R.essM, dec:0, s:2},
        {label:'RMSE PF', v:R.rmsePF, dec:2, s:4},
        {label:'RMSE EKF', v:R.rmseEKF, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   Markov switching · 2 regimes (Hamilton), EM + filtro de Hamilton + suavizador de Kim
   =================================================================== */
const npdf = (y, m, s) => Math.exp(-.5 * ((y - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
function hamilton(y, p){
  const n = y.length, P = p.P, xp = [], xf = [], eta = [], c = []; let prev = p.pi0;
  for (let t = 0; t < n; t++){
    const pr = t === 0 ? prev.slice() : [prev[0] * P[0][0] + prev[1] * P[1][0], prev[0] * P[0][1] + prev[1] * P[1][1]];
    const e = [npdf(y[t], p.mu[0], p.sg[0]), npdf(y[t], p.mu[1], p.sg[1])], u = [pr[0] * e[0], pr[1] * e[1]], s = u[0] + u[1];
    xp.push(pr); eta.push(e); c.push(s); prev = [u[0] / s, u[1] / s]; xf.push(prev);
  }
  return {xp, xf, eta, c, ll:M.sum(c.map(Math.log))};
}

LAB.add({
  id:'markov', ord:10, tipo:'estados', fam:'reg', apps:['macro','financas'], topics:['markov_switching'],
  name:'Markov switching — filtro de Hamilton',
  title:'Expansão e recessão como estados ocultos de uma cadeia de Markov: prever o regime, pesar pela densidade, normalizar',
  oque:'A média e a variância da série dependem de um regime discreto não observado $S_t$ que troca segundo uma matriz de transição $P$. O filtro de Hamilton calcula, período a período, a probabilidade de cada regime.',
  quando:'Ciclos de negócios, regimes de volatilidade, mudanças recorrentes (não uma quebra única): cenários expansão × recessão com probabilidades coerentes com a história.',
  limite:'Ótimos locais e troca de rótulos na estimação; testar o número de regimes é não padrão. Com regimes raros, $p_{22}$ é estimado com muita incerteza.',
  exec:'real',
  execNote:'Crescimento trimestral sintético (160 trimestres) gerado por um MS de 2 regimes ($p_{11}$ = 0,95, $p_{22}$ = 0,80). Médias, desvios e $P$ são estimados por <b>EM (Baum-Welch)</b>; com eles roda o <b>filtro de Hamilton</b> e o suavizador de Kim (forward-backward). As faixas cinza são as recessões verdadeiras, desconhecidas pelo modelo.',
  summary:'A cadeia de Markov prevê o regime de amanhã; as duas densidades dizem qual regime explica melhor o dado observado; o produto normalizado é a probabilidade filtrada, que volta pelo atraso para o próximo trimestre. O suavizador usa a amostra toda e data as recessões com precisão.',
  run(){
    const r = M.rng(19), N = 160, Pt = [[.95, .05], [.2, .8]], mu0 = [.8, -.7], sg0 = [.5, .9];
    let s = 0; const S = [], y = [];
    for (let t = 0; t < N; t++){ if (t > 0) s = r() < Pt[s][s] ? s : 1 - s; S.push(s); y.push(mu0[s] + sg0[s] * M.randn(r)); }
    /* EM (Baum-Welch) */
    let p = {mu:[M.quantile(y, .75), M.quantile(y, .2)], sg:[M.sd(y), M.sd(y)], P:[[.9, .1], [.3, .7]], pi0:[.5, .5]}, llOld = -Infinity, it = 0, H;
    for (it = 1; it <= 200; it++){
      H = hamilton(y, p);
      const bt = Array.from({length:N}, () => [1, 1]);
      for (let t = N - 2; t >= 0; t--){ const e = H.eta[t + 1], b = bt[t + 1]; for (let i = 0; i < 2; i++) bt[t][i] = (p.P[i][0] * e[0] * b[0] + p.P[i][1] * e[1] * b[1]) / H.c[t + 1]; }
      const g = H.xf.map((f, t) => { const u = [f[0] * bt[t][0], f[1] * bt[t][1]], z = u[0] + u[1]; return [u[0] / z, u[1] / z]; });
      const xi = [[0, 0], [0, 0]];
      for (let t = 0; t < N - 1; t++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) xi[i][j] += H.xf[t][i] * p.P[i][j] * H.eta[t + 1][j] * bt[t + 1][j] / H.c[t + 1];
      const P2 = xi.map(rw => { const z = rw[0] + rw[1]; return [rw[0] / z, rw[1] / z]; });
      const mu = [0, 1].map(j => M.sum(g.map((gg, t) => gg[j] * y[t])) / M.sum(g.map(gg => gg[j])));
      const sg = [0, 1].map(j => Math.sqrt(M.sum(g.map((gg, t) => gg[j] * (y[t] - mu[j]) ** 2)) / M.sum(g.map(gg => gg[j]))));
      p = {mu, sg, P:P2, pi0:g[0]}; p.sm = g;
      if (Math.abs(H.ll - llOld) < 1e-7) break; llOld = H.ll;
    }
    if (p.mu[0] < p.mu[1]){ p = {mu:[p.mu[1], p.mu[0]], sg:[p.sg[1], p.sg[0]], P:[[p.P[1][1], p.P[1][0]], [p.P[0][1], p.P[0][0]]], pi0:[p.pi0[1], p.pi0[0]], sm:p.sm.map(g => [g[1], g[0]])}; }
    H = hamilton(y, p);
    const pf = H.xf.map(v => v[1]), pp = H.xp.map(v => v[1]), ps = p.sm.map(v => v[1]);
    const acc = 100 * S.filter((v, t) => (ps[t] > .5) === (v === 1)).length / N, accF = 100 * S.filter((v, t) => (pf[t] > .5) === (v === 1)).length / N;
    let ts = 1; for (let t = 2; t < N; t++) if (pf[t] > .5 && pf[t - 1] < .5 && S[t] === 1){ ts = t; break; }
    const eps = []; let a0 = null; S.forEach((v, t) => { if (v === 1 && a0 === null) a0 = t; if ((v === 0 || t === N - 1) && a0 !== null){ eps.push([a0, v === 0 ? t - 1 : t]); a0 = null; } });
    return {N, y, S, p, pf, pp, ps, acc, accF, ll:H.ll, iters:it, ts, eps, D:[1 / (1 - p.P[0][0]), 1 / (1 - p.P[1][1])], nRec:S.filter(v => v === 1).length};
  },
  steps:[
    {t:'Cadeia de Markov', d:'regimes e matriz $P$', cap:'O regime oculto troca segundo probabilidades fixas: da expansão para a recessão com probabilidade $p_{12}$, e de volta com $p_{21}$. A persistência $p_{ii}$ define a duração esperada $1/(1-p_{ii})$.',
     live:R => `\\hat P=\\begin{bmatrix}${tn(R.p.P[0][0], 3)}&${tn(R.p.P[0][1], 3)}\\\\${tn(R.p.P[1][0], 3)}&${tn(R.p.P[1][1], 3)}\\end{bmatrix},\\quad \\mathbb E[D_1]=${tn(R.D[0], 1)},\\;\\mathbb E[D_2]=${tn(R.D[1], 1)}\\text{ tri}`},
    {t:'Densidade por regime', d:'$\\eta_{jt}$', cap:'Em cada regime o crescimento é normal com média e desvio próprios. Uma leitura negativa é muito mais provável sob a recessão: a razão entre as duas densidades é a evidência que o dado traz.',
     live:R => `\\hat\\mu_1=${tn(R.p.mu[0], 2)},\\;\\hat\\sigma_1=${tn(R.p.sg[0], 2)},\\;\\hat\\mu_2=${tn(R.p.mu[1], 2)},\\;\\hat\\sigma_2=${tn(R.p.sg[1], 2)}\\quad y_{t^*}=${tn(R.y[R.ts], 2)}`},
    {t:'Predição', d:'$\\xi_{t|t-1}=P^\\top\\xi_{t-1|t-1}$', cap:'A probabilidade filtrada do trimestre anterior passa pelo atraso e pela matriz de transição: antes de ver o dado, o filtro já sabe que recessões são raras e persistentes.',
     live:R => `\\xi_{t^*|t^*-1}=(${tn(1 - R.pp[R.ts], 3)};\\,${tn(R.pp[R.ts], 3)})\\quad (t^*=${R.ts + 1})`},
    {t:'Atualização', d:'Bayes e normalização', cap:'A predição é multiplicada, regime a regime, pela densidade do dado e normalizada para somar 1. O denominador é a contribuição do trimestre para a verossimilhança.',
     live:R => `\\xi_{t^*|t^*}=\\dfrac{(${tn(1 - R.pp[R.ts], 3)}\\cdot${tn(npdf(R.y[R.ts], R.p.mu[0], R.p.sg[0]), 3)};\\;${tn(R.pp[R.ts], 3)}\\cdot${tn(npdf(R.y[R.ts], R.p.mu[1], R.p.sg[1]), 3)})}{\\text{soma}}=(${tn(1 - R.pf[R.ts], 3)};\\,${tn(R.pf[R.ts], 3)})`},
    {t:'EM e suavizador', d:'Baum-Welch e Kim', cap:'O EM alterna o filtro (para frente), o suavizador (para trás) e a reestimação de $μ_j$, $σ_j$ e $P$ até a verossimilhança parar de subir. As probabilidades suavizadas usam a amostra toda.',
     live:R => `\\log L=${tn(R.ll, 2)}\\;(${R.iters}\\text{ iterações}),\\quad\\text{acerto: filtrada }${tn(R.accF, 0)}\\%,\\;\\text{suavizada }${tn(R.acc, 0)}\\%`}
  ],
  live:R => `\\hat p_{11}=${tn(R.p.P[0][0], 3)},\\;\\hat p_{22}=${tn(R.p.P[1][1], 3)},\\quad \\hat\\mu=(${tn(R.p.mu[0], 2)};\\,${tn(R.p.mu[1], 2)}),\\quad\\text{acerto do regime }${tn(R.acc, 0)}\\%`,
  formula:[
    [[0, 'P=\\begin{bmatrix}p_{11}&1-p_{11}\\\\1-p_{22}&p_{22}\\end{bmatrix}'], '\\quad', [1, '\\eta_{jt}=\\tfrac{1}{\\sigma_j}\\,\\phi\\!\\left(\\tfrac{y_t-\\mu_j}{\\sigma_j}\\right)'], '\\quad', [2, '\\xi_{t|t-1}=P^\\top\\xi_{t-1|t-1}']],
    [[3, '\\xi_{t|t}=\\dfrac{\\xi_{t|t-1}\\odot\\eta_t}{\\mathbf 1^\\top(\\xi_{t|t-1}\\odot\\eta_t)}'], '\\quad', [4, '\\log L=\\textstyle\\sum_t\\log\\mathbf 1^\\top(\\xi_{t|t-1}\\odot\\eta_t),\\;\\;\\xi_{t|T}\\text{ (Kim)}']]
  ],
  diagram(K, R){
    const p = R.p, ts = R.ts, cG = '#0b8a5f', cR = '#b03a48';
    const xr = [-3.4, 3], Xd = v => 22 + (v - xr[0]) / (xr[1] - xr[0]) * 226, base = 266, hD = 84;
    const pk = Math.max(npdf(p.mu[0], p.mu[0], p.sg[0]), npdf(p.mu[1], p.mu[1], p.sg[1]));
    const curve = j => Array.from({length:97}, (_, i) => { const v = xr[0] + i * (xr[1] - xr[0]) / 96; return (i ? 'L' : 'M') + f1(Xd(v)) + ' ' + f1(base - npdf(v, p.mu[j], p.sg[j]) / pk * hD); }).join('');
    const yv = R.y[ts], e1 = npdf(yv, p.mu[0], p.sg[0]), e2 = npdf(yv, p.mu[1], p.sg[1]);
    let ey1 = Math.min(base - 8, base - e1 / pk * hD + 4), ey2 = Math.min(base - 8, base - e2 / pk * hD - 4);
    if (Math.abs(ey1 - ey2) < 12){ const m = (ey1 + ey2) / 2, d = ey1 >= ey2 ? 6 : -6; ey1 = m + d; ey2 = m - d; if (Math.max(ey1, ey2) > base - 8){ const sh = Math.max(ey1, ey2) - (base - 8); ey1 -= sh; ey2 -= sh; } }
    const pr = [1 - R.pp[ts], R.pp[ts]], po = [1 - R.pf[ts], R.pf[ts]];
    const gp = (x, v, s, n) => v.map((q, i) => `${K.gate({x:x + 13 * i, y:162, w:9, h:30, v:q, s, n, col:i ? cR : cG})}${K.txt(x + 4.5 + 13 * i, 202, String(i + 1), {c:'tm', s})}`).join('');
    const PT = [[p.P[0][0], p.P[1][0]], [p.P[0][1], p.P[1][1]]];
    const cells = PT.map((rw, i) => rw.map((v, j) => K.txt(f1(325 + 30 * j), f1(152 + 22 * i), nf(v, 2), {c:'tm', s:2})).join('')).join('');
    const gb = {x:488, y:230, w:178, h:52}, X2 = t => gb.x + t / (R.N - 1) * gb.w;
    const recG = R.eps.map(([a, b]) => K.rect(f1(X2(a - .5)), gb.y, f1(Math.max(1, X2(b + .5) - X2(a - .5))), gb.h, {s:3, n:0, rx:0, c:'solid', style:'fill-opacity:.1', col:'#5f6b77'})).join('');
    const kb = {x:484, y:24, w:182, h:30};
    return `
      ${K.txt(136, 18, 'cadeia de Markov $S_t$', {c:'t2', s:0, n:0, hot:[0]})}
      ${cedge('M98 58 Q136 30 174 58', [174, 58], Math.atan2(28, 38), {s:0, lbl:`$p_{12}$ = ${nf(p.P[0][1], 2)}`, lp:[136, 38]})}
      ${cedge('M174 90 Q136 118 98 90', [98, 90], Math.atan2(-28, -38), {s:0, lbl:`$p_{21}$ = ${nf(p.P[1][0], 2)}`, lp:[136, 122], beg:.9})}
      ${cedge('M63 63 C30 44 30 104 63 85', [63, 85], Math.atan2(-19, 33), {s:0, col:cG, flow:false})}
      ${cedge('M209 63 C242 44 242 104 209 85', [209, 85], Math.atan2(-19, -33), {s:0, col:cR, flow:false})}
      ${K.txt(26, 78, nf(p.P[0][0], 2), {c:'tmb', s:0, n:0})}
      ${K.txt(250, 78, nf(p.P[1][1], 2), {c:'tmb', s:0, n:0})}
      ${K.op({x:82, y:74, r:22, t:'1', s:0, n:0, col:cG})}
      ${K.op({x:190, y:74, r:22, t:'2', s:0, n:0, col:cR})}
      ${K.txt(82, 110, 'expansão', {c:'t2', s:0})}
      ${K.txt(190, 110, 'recessão', {c:'t2', s:0})}
      ${K.box({x:8, y:140, w:254, h:150, s:1, n:1})}
      ${K.txt(135, 156, `densidades $η_{jt}$ em $t^*$ = ${ts + 1}`, {c:'t2', s:1})}
      ${K.line(22, base, 248, base, {s:1})}
      ${K.curve(curve(0), {s:1, n:1, col:cG})}${K.curve(curve(1), {s:1, n:1, col:cR})}
      ${K.line(f1(Xd(yv)), 166, f1(Xd(yv)), base, {s:1, n:1, c:'dsh', hot:[1]})}
      ${K.circle(f1(Xd(yv)), f1(base - e1 / pk * hD), 3.2, {s:1, c:'solid', col:cG})}
      ${K.circle(f1(Xd(yv)), f1(base - e2 / pk * hD), 3.2, {s:1, c:'solid', col:cR})}
      ${K.txt(f1(Xd(yv) + 6), f1(ey1), `$η_1$ ${nf(e1, 2)}`, {c:'tm', a:'start', s:1})}
      ${K.txt(f1(Xd(yv) + 6), f1(ey2), `$η_2$ ${nf(e2, 2)}`, {c:'tm', a:'start', s:1})}
      ${K.txt(f1(Xd(yv)), 176, `$y_t$ = ${nf(yv, 2)}`, {c:'tmb', a:'end', s:1, n:1})}
      ${[-3, 0, 3].map(v => K.txt(f1(Xd(v)), 280, nf(v, 0).replace('-', '−'), {c:'tm', s:1})).join('')}
      ${K.box({x:290, y:8, w:180, h:48, s:4, n:4})}
      ${K.txt(380, 26, 'EM (Baum-Welch)', {c:'t1', s:4, n:4, hot:[4]})}
      ${K.txt(380, 44, `${R.iters} iterações · log L = ${nf(R.ll, 1)}`, {c:'tm', s:4})}
      ${K.box({x:478, y:8, w:194, h:52, s:4, n:4, badge:false})}
      ${K.txt(664, 21, 'suavizada (Kim)', {c:'tm', a:'end', s:4})}
      ${K.spark({...kb, data:R.ps, lo:0, hi:1, s:4, n:4})}
      ${K.edge([[584, 150], [584, 78], [458, 78]], {s:2, n:3, hot:[2]})}
      ${K.delay({x:420, y:65, s:2, n:2})}
      ${K.edge([[420, 78], [276, 78], [276, 150], [296, 150]], {s:2, lbl:'$ξ_{t-1|t-1}$', lp:[348, 71]})}
      ${K.box({x:296, y:112, w:88, h:78, s:2, n:2})}
      ${K.txt(340, 128, '$P^⊤$', {c:'t1', s:2})}
      ${K.grid({x:310, y:137, vals:PT.map(rw => rw.map(v => .45 * v)), cw:30, ch:22, s:2, n:2})}
      ${cells}
      ${K.edge([[384, 150], [436, 150]], {s:2, lbl:'$ξ_{t|t-1}$', lp:[410, 143]})}
      ${gp(398, pr, 2, 2)}
      ${K.op({x:448, y:150, t:'⊙', s:3, n:3})}
      ${K.edge([[262, 232], [448, 232], [448, 162]], {s:3, n:1, hot:[1, 3], lbl:'$η_t$', lp:[380, 225]})}
      ${K.edge([[460, 150], [486, 150]], {s:3})}
      ${boxT({x:486, y:130, w:64, h:40, t:'÷ soma', sub:'$1^⊤(ξ ⊙ η)$', s:3, n:3, badge:false})}
      ${K.edge([[550, 150], [620, 150], [620, 208]], {s:3, lbl:'$ξ_{t|t}$', lp:[600, 143]})}
      ${K.circle(584, 150, 2.6, {s:3, n:3, c:'solid'})}
      ${gp(556, po, 3, 3)}
      ${K.txt(316, 214, 'FILTRO DE HAMILTON', {c:'th', s:2})}
      ${K.box({x:480, y:208, w:192, h:82, s:3, n:3, badge:false})}
      ${K.txt(488, 223, 'filtrada $P(S_t = 2 | y_{1:t})$', {c:'tm', a:'start', s:3})}
      ${recG}
      ${K.spark({...gb, data:R.pf, lo:0, hi:1, s:3, n:3})}`;
  },
  chart(R){
    const N = R.N, p = R.p;
    const regs = (s, lbl) => R.eps.map(([a, b], i) => ({type:'region', from:a - .5, to:b + .5, s, n:0, col:'#5f6b77', label:lbl && i === 0 ? 'recessão verdadeira' : undefined}));
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'trimestre',
      panels:[
        {h:.54, ylabel:'crescimento (% t/t)', layers:[
          ...regs(0, true),
          {type:'line', data:R.y, s:0, n:0, c:'obs', w:1.3, label:'$y_t$'},
          {type:'hline', y:p.mu[0], s:1, n:1, col:'#0b8a5f', text:`$μ_1$ = ${nf(p.mu[0], 2)}`},
          {type:'hline', y:p.mu[1], s:1, n:1, col:'#b03a48', text:`$μ_2$ = ${nf(p.mu[1], 2)}`}
        ]},
        {h:.46, y:[0, 1.04], ylabel:'$P(S_t$ = 2)', layers:[
          ...regs(0, false),
          {type:'line', data:R.pp, s:2, n:2, w:1.1, c:'only', label:'prevista $ξ_{t|t-1}$'},
          {type:'line', data:R.pf, s:3, n:3, w:1.7, hot:[3], label:'filtrada $ξ_{t|t}$'},
          {type:'line', data:R.ps, s:4, n:4, w:1.6, dash:true, label:'suavizada (Kim)'},
          {type:'hline', y:.5, s:3, n:0, c:'ghost'},
          {type:'scan', data:R.pf, s:3, n:3}
        ]}
      ],
      readouts:[
        {label:'$\\hat p_{11}$', v:p.P[0][0], dec:3, s:0},
        {label:'$\\hat p_{22}$', v:p.P[1][1], dec:3, s:0},
        {label:'acerto', v:R.acc, dec:0, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   SETAR(2;1,1) · limiar por grade de SSE, dois AR(1), teste sup-F por bootstrap
   =================================================================== */
/* soma de quadrados de duas regressões simples separadas no limiar, para todos os limiares candidatos */
function setarGrid(x, y, lo, hi){
  const n = x.length, o = x.map((v, i) => i).sort((a, b) => x[a] - x[b]);
  const xs = o.map(i => x[i]), ys = o.map(i => y[i]);
  const T = {n, sx:M.sum(xs), sy:M.sum(ys), sxx:M.sum(xs.map(v => v * v)), sxy:M.sum(xs.map((v, i) => v * ys[i])), syy:M.sum(ys.map(v => v * v))};
  const sse = c => { const sxx = c.sxx - c.sx * c.sx / c.n, sxy = c.sxy - c.sx * c.sy / c.n, syy = c.syy - c.sy * c.sy / c.n; return syy - sxy * sxy / sxx; };
  const sse0 = sse(T), out = []; let A = {n:0, sx:0, sy:0, sxx:0, sxy:0, syy:0};
  for (let k = 0; k < n - 1; k++){
    A = {n:A.n + 1, sx:A.sx + xs[k], sy:A.sy + ys[k], sxx:A.sxx + xs[k] * xs[k], sxy:A.sxy + xs[k] * ys[k], syy:A.syy + ys[k] * ys[k]};
    if (k + 1 < lo || k + 1 > hi || xs[k + 1] === xs[k]) continue;
    const B = {n:T.n - A.n, sx:T.sx - A.sx, sy:T.sy - A.sy, sxx:T.sxx - A.sxx, sxy:T.sxy - A.sxy, syy:T.syy - A.syy};
    out.push({r:xs[k], s:sse(A) + sse(B)});
  }
  return {sse0, out};
}
const ols1 = (x, y) => { const mx = M.mean(x), my = M.mean(y), b = M.sum(x.map((v, i) => (v - mx) * (y[i] - my))) / M.sum(x.map(v => (v - mx) ** 2)); return [my - b * mx, b]; };

LAB.add({
  id:'setar', ord:20, tipo:'estados', fam:'reg', apps:['macro','financas'], topics:['threshold_models'],
  name:'SETAR — dois regimes por limiar',
  title:'A própria série, defasada, decide o regime: um limiar escolhido por grade e um AR(1) diferente de cada lado',
  oque:'Um autorregressivo por partes: quando $y_{t-1}$ está abaixo do limiar $r$ vale um AR(1), acima vale outro. O regime é observável (ao contrário do Markov switching) e o limiar é estimado por mínimos quadrados.',
  quando:'Dinâmicas assimétricas: quedas rápidas e recuperações lentas (desemprego, produção), bandas de não arbitragem (câmbio real), políticas com gatilhos.',
  limite:'O limiar não é identificado sob linearidade: testes padrão não valem (use bootstrap). Previsões de vários passos exigem simulação, e cada regime extra multiplica parâmetros.',
  exec:'real',
  execNote:'Série sintética de 240 períodos gerada por um SETAR(2;1,1) com limiar 0 (regime baixo persistente, $φ$ = 0,85; regime alto com reversão, $φ$ = −0,45). Aqui o limiar é reestimado por <b>grade sobre os 70% centrais</b> de $y_{t-1}$, os dois AR(1) por MQO e a linearidade é testada com sup-F e <b>199 réplicas bootstrap</b> sob o AR(1) linear.',
  summary:'O atraso entrega $y_{t-1}$ ao comparador, que aciona a chave: cada lado do limiar tem a sua reta. A grade de SSE localiza o limiar, o MQO estima as duas retas, e o bootstrap do sup-F confirma que a não linearidade não é ruído.',
  run(){
    const r = M.rng(13), N = 240, burn = 60, yy = []; let v = 0;
    for (let t = 0; t < N + burn; t++){ v = (v <= 0 ? -.3 + .85 * v : .8 - .45 * v) + .7 * M.randn(r); yy.push(v); }
    const y = yy.slice(burn), x0 = y.slice(0, -1), x1 = y.slice(1), n = x1.length;
    const lo = Math.ceil(.15 * n), hi = Math.floor(.85 * n), G = setarGrid(x0, x1, lo, hi);
    const bst = G.out.reduce((a, b) => b.s < a.s ? b : a), rh = bst.r;
    const i1 = x0.map((v2, i) => i).filter(i => x0[i] <= rh), i2 = x0.map((v2, i) => i).filter(i => x0[i] > rh);
    const b1 = ols1(i1.map(i => x0[i]), i1.map(i => x1[i])), b2 = ols1(i2.map(i => x0[i]), i2.map(i => x1[i])), b0 = ols1(x0, x1);
    const supF = n * (G.sse0 - bst.s) / bst.s;
    /* bootstrap sob H0 (AR(1) linear) */
    const e0 = x1.map((v2, i) => v2 - b0[0] - b0[1] * x0[i]), rb = M.rng(3), B = 199; let ge = 0;
    for (let b = 0; b < B; b++){
      let z = y[0]; const zz = [z];
      for (let t = 1; t < y.length; t++){ z = b0[0] + b0[1] * z + e0[Math.floor(rb() * n)]; zz.push(z); }
      const g = setarGrid(zz.slice(0, -1), zz.slice(1), lo, hi), mn = Math.min(...g.out.map(o => o.s)), F = n * (g.sse0 - mn) / mn;
      if (F >= supF) ge++;
    }
    const pval = (1 + ge) / (B + 1);
    const xlo = Math.min(...x0), xhi = Math.max(...x0), fp = [b1[0] / (1 - b1[1]), b2[0] / (1 - b2[1])];
    const s1 = Math.sqrt(M.sum(i1.map(i => (x1[i] - b1[0] - b1[1] * x0[i]) ** 2)) / (i1.length - 2)), s2 = Math.sqrt(M.sum(i2.map(i => (x1[i] - b2[0] - b2[1] * x0[i]) ** 2)) / (i2.length - 2));
    const last = y[y.length - 1];
    return {N, y, x0, x1, n, grid:G.out, sse0:G.sse0, sseMin:bst.s, rh, b0, b1, b2, n1:i1.length, n2:i2.length, supF, pval, B, xlo, xhi, fp, s1, s2, last, ngrid:G.out.length,
      gain:100 * (1 - bst.s / G.sse0), reg:last <= rh ? 1 : 2};
  },
  steps:[
    {t:'Defasagem', d:'pares ($y_{t-1}$, $y_t$)', cap:'O atraso $z^{-1}$ entrega o valor anterior. No mapa de retorno, cada ponto liga um período ao seguinte: se a dinâmica fosse linear, a nuvem caberia numa reta só.',
     live:R => `n=${R.n}\\text{ pares},\\quad y_{t-1}\\in[${tn(R.xlo, 2)};\\,${tn(R.xhi, 2)}]`},
    {t:'Regra de regime', d:'$y_{t-1}\\le r$ ?', cap:'O comparador olha $y_{t-1}$ e aciona a chave. Como referência, o AR(1) linear ajusta uma única reta à nuvem inteira: é a hipótese nula do teste.',
     live:R => `\\text{AR(1) linear: }y_t=${tn(R.b0[0], 3)}+${tn(R.b0[1], 3)}\\,y_{t-1},\\;\\text{SSE}_0=${tn(R.sse0, 1)}`},
    {t:'Grade do limiar', d:'$\\hat r=\\arg\\min\\text{SSE}(r)$', cap:'Para cada limiar candidato (os 70% centrais de $y_{t-1}$, para haver dados nos dois lados), ajustam-se as duas retas e soma-se o erro. O mínimo da curva é o limiar estimado.',
     live:R => `${R.ngrid}\\text{ candidatos}:\\;\\hat r=${tn(R.rh, 3)},\\;\\text{SSE}(\\hat r)=${tn(R.sseMin, 1)}\\;(${tn(R.gain, 1)}\\%\\text{ abaixo do linear})`},
    {t:'Dois AR(1)', d:'MQO em cada regime', cap:'Abaixo do limiar a série é persistente (volta devagar ao seu nível); acima, reverte depressa e oscila. As duas retas têm inclinações de sinais opostos: uma assimetria que nenhum ARMA linear reproduz.',
     live:R => `y_t=\\begin{cases}${tn(R.b1[0], 2)}+${tn(R.b1[1], 2)}\\,y_{t-1}&(n=${R.n1})\\\\${tn(R.b2[0], 2)}${R.b2[1] < 0 ? '' : '+'}${tn(R.b2[1], 2)}\\,y_{t-1}&(n=${R.n2})\\end{cases}`},
    {t:'Linearidade e equilíbrio', d:'sup-F por bootstrap', cap:'Como $r$ não existe sob a nula, o sup-F não tem distribuição padrão: o bootstrap simula a série pelo AR(1) linear e refaz a grade. Cada regime tem o seu ponto fixo $y^*$ dentro do próprio domínio: a série fica presa ao equilíbrio baixo por longos trechos até um choque a levar ao alto.',
     live:R => `\\sup F=${tn(R.supF, 1)},\\;p_{\\text{boot}}=${tn(R.pval, 3)}\\;(B=${R.B}),\\quad y^*_1=${tn(R.fp[0], 2)},\\;y^*_2=${tn(R.fp[1], 2)}`}
  ],
  live:R => `\\hat r=${tn(R.rh, 2)},\\;\\hat\\phi_{11}=${tn(R.b1[1], 2)},\\;\\hat\\phi_{21}=${tn(R.b2[1], 2)},\\quad \\sup F=${tn(R.supF, 1)}\\;(p=${tn(R.pval, 3)})`,
  formula:[
    [[0, '(y_{t-1},\\,y_t)'], '\\quad', [1, 's_t=\\mathbb 1\\{y_{t-1}>r\\}'], '\\quad', [2, '\\hat r=\\arg\\min_{r}\\,\\text{SSE}_1(r)+\\text{SSE}_2(r)']],
    [[3, 'y_t=\\begin{cases}\\phi_{10}+\\phi_{11}y_{t-1}+\\varepsilon_t,&y_{t-1}\\le r\\\\ \\phi_{20}+\\phi_{21}y_{t-1}+\\varepsilon_t,&y_{t-1}>r\\end{cases}'], '\\quad', [4, 'F=n\\,\\tfrac{\\text{SSE}_0-\\text{SSE}(\\hat r)}{\\text{SSE}(\\hat r)}']]
  ],
  diagram(K, R){
    const cA = col(1), cB = col(5), sb = {x:16, y:32, w:104, h:52};
    const sv = R.grid.map(g => g.s), smin = Math.min(...sv), smax = Math.max(...sv), rx = g => sb.x + (g - R.grid[0].r) / (R.grid[R.grid.length - 1].r - R.grid[0].r) * sb.w;
    const sseD = R.grid.map((g, i) => (i ? 'L' : 'M') + f1(rx(g.r)) + ' ' + f1(sb.y + sb.h - (g.s - smin) / (smax - smin) * sb.h)).join('');
    const xm = f1(rx(R.rh)), ym = f1(sb.y + sb.h);
    const ob = {x:546, y:118, w:120, h:64}, ylo = Math.min(...R.y), yhi = Math.max(...R.y), yR = f1(ob.y + ob.h - (R.rh - ylo) / (yhi - ylo) * ob.h);
    const yw = R.y.slice(-80), dts = yw.map((v, i) => dotEl(ob.x + i / 79 * ob.w, ob.y + ob.h - (v - ylo) / (yhi - ylo) * ob.h, 1.5, 3, 3, .85, (i ? yw[i - 1] : v) <= R.rh ? cA : cB)).join('');
    const on = R.reg === 1 ? [396, 118] : [396, 182];
    const sg = v => v < 0 ? '−' + nf(-v, 2) : '+' + nf(v, 2);
    return `
      ${K.box({x:8, y:12, w:120, h:80, s:2, n:2})}
      ${K.txt(20, 26, 'SSE($r$)', {c:'tm', a:'start', s:2})}
      <path class="cv" pathLength="1" d="${sseD}" data-s="2" data-h="2" style="--bc:${col(2)}"/>
      ${K.line(xm, sb.y, xm, ym, {s:2, n:2, c:'dsh'})}
      ${K.circle(xm, f1(sb.y + sb.h), 3, {s:2, n:2, c:'solid'})}
      ${K.txt(122, 26, `$r$ = ${nf(R.rh, 2)}`, {c:'tmb', a:'end', s:2, n:2})}
      ${K.edge([[128, 52], [146, 52]], {s:2})}
      ${boxT({x:146, y:34, w:88, h:36, t:'$y_{t-1}$ ≤ $r$ ?', s:1, n:1})}
      ${K.edge([[234, 52], [440, 52], [440, 140]], {s:1, dash:true, flow:false, lbl:'chave do regime $s_t$', lp:[338, 45]})}
      ${K.delay({x:30, y:137, s:0, n:0})}
      ${K.edge([[68, 150], [190, 150]], {s:0, lbl:'$y_{t-1}$', lp:[124, 143]})}
      ${K.circle(190, 150, 2.6, {s:0, n:0, c:'solid'})}
      ${K.edge([[190, 150], [190, 70]], {s:1})}
      ${K.edge([[190, 150], [214, 150], [214, 118], [250, 118]], {s:3, col:cA})}
      ${K.edge([[214, 150], [214, 182], [250, 182]], {s:3, col:cB})}
      ${K.circle(214, 150, 2.6, {s:3, n:3, c:'solid'})}
      ${boxT({x:250, y:96, w:102, h:44, t:'regime 1', sub:`${nf(R.b1[0], 2)} ${sg(R.b1[1])}·$y_{t-1}$`, s:3, n:3, col:cA})}
      ${boxT({x:250, y:160, w:102, h:44, t:'regime 2', sub:`${nf(R.b2[0], 2)} ${sg(R.b2[1])}·$y_{t-1}$`, s:3, n:3, col:cB, badge:false})}
      ${K.edge([[352, 118], [392, 118]], {s:3, col:cA, flow:R.reg === 1})}
      ${K.edge([[352, 182], [392, 182]], {s:3, col:cB, flow:R.reg === 2})}
      ${K.circle(396, 118, 3.4, {s:1, n:1})}${K.circle(396, 182, 3.4, {s:1, n:1})}
      <path class="cv" pathLength="1" d="M440 150 L${on[0] + 3} ${on[1] + (R.reg === 1 ? 3 : -3)}" data-s="1" data-h="1" style="--bc:${col(1)}"/>
      ${K.circle(440, 150, 4, {s:1, n:1, c:'solid'})}
      ${K.txt(388, 104, '≤ r', {c:'tm', s:1})}${K.txt(388, 202, '> r', {c:'tm', s:1})}
      ${K.edge([[444, 150], [468, 150]], {s:3})}
      ${K.op({x:480, y:150, t:'Σ', s:3, n:3})}
      ${K.edge([[480, 186], [480, 162]], {s:3, lbl:'$ε_t$', lp:[488, 182], la:'start'})}
      ${K.edge([[492, 150], [540, 150]], {s:3, lbl:'$y_t$', lp:[516, 143]})}
      ${K.txt(606, 106, 'série $y_t$ por regime', {c:'t2', s:0})}
      ${K.box({x:540, y:112, w:132, h:76, s:0, n:0})}
      ${K.spark({...ob, data:yw, lo:ylo, hi:yhi, s:0, n:0, c:'thin'})}
      ${K.line(ob.x, yR, ob.x + ob.w, yR, {s:2, n:2, c:'dsh', hot:[2]})}
      ${dts}
      ${K.edge([[606, 188], [606, 262], [49, 262], [49, 163]], {s:0})}
      ${boxT({x:20, y:192, w:160, h:44, t:'teste de linearidade', sub:`sup-F ${nf(R.supF, 1)} · $p$ = ${nf(R.pval, 3)}`, s:4, n:4})}
      ${boxT({x:250, y:214, w:190, h:36, t:'pontos fixos $y^* = φ_0/(1-φ_1)$', sub:null, s:4, n:4, badge:false})}
      ${K.txt(345, 278, `regime 1: ${nf(R.fp[0], 2)} (${R.fp[0] <= R.rh ? "atrator" : "virtual"}) · regime 2: ${nf(R.fp[1], 2)} (${R.fp[1] > R.rh ? "atrator" : "virtual"})`, {c:'tm', s:4, n:4, hot:[4]})}`;
  },
  chart(R){
    const pad = (R.xhi - R.xlo) * .04, x0 = R.xlo - pad, x1 = R.xhi + pad, cA = col(1), cB = col(5);
    const P = R.x0.map((v, i) => [v, R.x1[i]]), PA = P.filter(q => q[0] <= R.rh), PB = P.filter(q => q[0] > R.rh);
    const ln = (b, a, c) => [[a, b[0] + b[1] * a], [c, b[0] + b[1] * c]];
    const fps = [R.fp[0] <= R.rh ? R.fp[0] : null, R.fp[1] > R.rh ? R.fp[1] : null];
    return {
      W:520, H:300, x:[x0, x1], xlabel:'$y_{t-1}$',
      panels:[
        {h:.66, ylabel:'$y_t$', layers:[
          {type:'line', pts:[[x0, x0], [x1, x1]], s:4, n:0, w:1, dash:true, col:'#8a96a3', label:'45°'},
          {type:'dots', pts:P, s:0, c:'obs only', r:1.9, label:'pares'},
          {type:'line', pts:ln(R.b0, x0, x1), s:1, n:1, w:1.4, dash:true, col:'#5f6b77', label:'AR(1) linear'},
          {type:'vline', x:R.rh, s:2, n:2, text:`$r$ = ${nf(R.rh, 2)}`},
          {type:'dots', pts:PA, s:3, r:2, c:'solid', col:cA, label:'regime 1'},
          {type:'dots', pts:PB, s:3, r:2, c:'solid', col:cB, label:'regime 2'},
          {type:'line', pts:ln(R.b1, x0, R.rh), s:3, w:2.4, col:cA, hot:[3]},
          {type:'line', pts:ln(R.b2, R.rh, x1), s:3, w:2.4, col:cB, hot:[3]},
          ...(fps[1] != null ? [{type:'pt', x:fps[1], y:fps[1], s:4, n:4, text:`$y^*_2$ = ${nf(fps[1], 2)}`}] : []),
          ...(fps[0] != null ? [{type:'pt', x:fps[0], y:fps[0], s:4, n:4, text:`$y^*_1$ = ${nf(fps[0], 2)}`}] : [])
        ]},
        {h:.34, ylabel:'SSE($r$)', layers:[
          {type:'line', pts:R.grid.map(g => [g.r, g.s]), s:2, n:2, w:1.7, hot:[2]},
          {type:'hline', y:R.sse0, s:1, n:1, c:'ghost', text:'linear'},
          {type:'pt', x:R.rh, y:R.sseMin, s:2, n:2, r:3.5, text:'mínimo'}
        ]}
      ],
      readouts:[
        {label:'$\\hat r$', v:R.rh, dec:2, s:2},
        {label:'$\\hat\\phi_{11}$', v:R.b1[1], dec:2, s:3, n:1},
        {label:'$\\hat\\phi_{21}$', v:R.b2[1], dec:2, s:3, n:5},
        {label:'$p$ bootstrap', v:R.pval, dec:3, s:4}
      ]
    };
  }
});

})();
